import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http } from 'viem';
import { base } from 'viem/chains';
import { UNISWAP_V3_POOL_ABI } from '@/lib/contracts/abis';
import { sqrtPriceX96ToPrice, tickToPrice } from '@/lib/uniswap/tick-math';

const client = createPublicClient({
  chain: base,
  transport: http(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const poolAddress = searchParams.get('pool');
  const decimals0 = parseInt(searchParams.get('decimals0') || '6');
  const decimals1 = parseInt(searchParams.get('decimals1') || '6');

  if (!poolAddress) {
    return NextResponse.json({ error: 'Pool address is required' }, { status: 400 });
  }

  try {
    const [slot0, liquidity] = await Promise.all([
      client.readContract({
        address: poolAddress as `0x${string}`,
        abi: UNISWAP_V3_POOL_ABI,
        functionName: 'slot0',
      }),
      client.readContract({
        address: poolAddress as `0x${string}`,
        abi: UNISWAP_V3_POOL_ABI,
        functionName: 'liquidity',
      }),
    ]);

    const [sqrtPriceX96, tick] = slot0;

    const currentPrice = sqrtPriceX96ToPrice(sqrtPriceX96, decimals0, decimals1);

    return NextResponse.json({
      sqrtPriceX96: sqrtPriceX96.toString(),
      tick: Number(tick),
      liquidity: liquidity.toString(),
      currentPrice,
      tickPrice: tickToPrice(Number(tick)),
    });
  } catch (error) {
    console.error('Error fetching pool state:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pool state', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}
