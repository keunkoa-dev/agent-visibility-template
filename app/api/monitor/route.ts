import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http } from 'viem';
import { base } from 'viem/chains';
import { UNISWAP_V3_POOL_ABI } from '@/lib/contracts/abis';
import { isTickInRange, priceToTick } from '@/lib/uniswap/tick-math';

const client = createPublicClient({
  chain: base,
  transport: http(),
});

interface PositionConfig {
  positionId: string;
  poolAddress: string;
  tickLower: number;
  tickUpper: number;
  lowerPrice: number;
  upperPrice: number;
  rebalanceMargin: number;
  autoRebalance: boolean;
  minRebalanceIntervalSeconds: number;
  lastRebalanceTimestamp?: number;
}

interface MonitorResult {
  positionId: string;
  inRange: boolean;
  needsRebalance: boolean;
  currentTick: number;
  currentPrice: number;
  reason?: string;
}

// This endpoint can be called by a Vercel Cron job
// Configure in vercel.json: { "crons": [{ "path": "/api/monitor", "schedule": "*/5 * * * *" }] }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { positions } = body as { positions: PositionConfig[] };

    if (!positions || !Array.isArray(positions)) {
      return NextResponse.json({ error: 'Positions array is required' }, { status: 400 });
    }

    const results: MonitorResult[] = [];

    for (const config of positions) {
      try {
        // Skip if auto-rebalance is disabled
        if (!config.autoRebalance) {
          results.push({
            positionId: config.positionId,
            inRange: true, // Assume in range if not monitoring
            needsRebalance: false,
            currentTick: 0,
            currentPrice: 0,
            reason: 'Auto-rebalance disabled',
          });
          continue;
        }

        // Fetch current pool state
        const slot0 = await client.readContract({
          address: config.poolAddress as `0x${string}`,
          abi: UNISWAP_V3_POOL_ABI,
          functionName: 'slot0',
        });

        const [, tick] = slot0;
        const currentTick = Number(tick);

        // Check if in range
        const inRange = isTickInRange(currentTick, config.tickLower, config.tickUpper);

        // Calculate if rebalance is needed (with margin)
        const marginTicks = Math.abs(priceToTick(1 + config.rebalanceMargin) - priceToTick(1));
        const lowerWithMargin = config.tickLower - marginTicks;
        const upperWithMargin = config.tickUpper + marginTicks;

        const beyondMargin = currentTick < lowerWithMargin || currentTick > upperWithMargin;

        // Check minimum interval
        const now = Date.now() / 1000;
        const canRebalance =
          !config.lastRebalanceTimestamp ||
          now - config.lastRebalanceTimestamp > config.minRebalanceIntervalSeconds;

        const needsRebalance = !inRange && beyondMargin && canRebalance;

        let reason = '';
        if (!inRange && !beyondMargin) {
          reason = 'Out of range but within margin buffer';
        } else if (!inRange && beyondMargin && !canRebalance) {
          reason = 'Rebalance interval not elapsed';
        }

        results.push({
          positionId: config.positionId,
          inRange,
          needsRebalance,
          currentTick,
          currentPrice: Math.pow(1.0001, currentTick),
          reason,
        });
      } catch (error) {
        results.push({
          positionId: config.positionId,
          inRange: false,
          needsRebalance: false,
          currentTick: 0,
          currentPrice: 0,
          reason: `Error: ${error instanceof Error ? error.message : 'Unknown'}`,
        });
      }
    }

    // Summary
    const needsRebalance = results.filter((r) => r.needsRebalance);
    const outOfRange = results.filter((r) => !r.inRange && !r.needsRebalance);

    return NextResponse.json({
      timestamp: Date.now(),
      total: results.length,
      needsRebalance: needsRebalance.length,
      outOfRangeWithinBuffer: outOfRange.length,
      inRange: results.filter((r) => r.inRange).length,
      results,
      // If any positions need rebalance, the client should prompt the user
      actionRequired: needsRebalance.length > 0,
      positionsRequiringAction: needsRebalance.map((r) => r.positionId),
    });
  } catch (error) {
    console.error('Monitor error:', error);
    return NextResponse.json(
      { error: 'Failed to monitor positions', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}

// GET endpoint for health check / cron trigger
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Monitor endpoint is healthy. Use POST with positions array to check positions.',
    timestamp: Date.now(),
  });
}
