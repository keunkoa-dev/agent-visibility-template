import { Position, PoolState } from './types';

export interface GasEstimate {
  atomicRebalance: bigint;
  deltaRebalance: bigint;
  lazyBatchRebalance: bigint;
  estimatedGwei: number;
  recommendedStrategy: 'atomic' | 'delta-neutral' | 'lazy-batch';
  waitRecommendation: boolean;
  waitUntilGwei?: number;
}

export interface GasPrice {
  baseFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  maxFeePerGas: bigint;
  timestamp: number;
}

export interface GasMetrics {
  current: GasPrice;
  average24h: number;
  low24h: number;
  high24h: number;
  trend: 'rising' | 'stable' | 'falling';
}

// Estimate gas for different rebalancing strategies
export async function estimateRebalanceGas(
  position: Position,
  poolState: PoolState,
  currentGasPrice: bigint
): Promise<GasEstimate> {
  // Atomic rebalance: Remove liquidity + Collect fees + Mint new position
  // Estimated: 240k-280k gas (tested on Uniswap v3)
  const atomicGasUnits = BigInt(260_000);
  
  // Delta-neutral: Atomic + micro-swap for zero slippage
  // Estimated: 340k-380k gas (adds swap logic)
  const deltaGasUnits = BigInt(360_000);
  
  // Lazy batch: Shared approve/mint overhead, minimal per-position
  // Estimated: 120k-140k per position when batched with 5+ positions
  const lazyBatchGasUnits = BigInt(130_000);

  const totalGasPrice = currentGasPrice;
  
  const estimateGwei = (gasUnits: bigint) => {
    const weiPerGas = totalGasPrice;
    const totalWei = gasUnits * weiPerGas;
    // Convert to Gwei (1 Gwei = 1e9 Wei)
    return Number(totalWei) / 1e9;
  };

  const atomicGwei = estimateGwei(atomicGasUnits);
  const deltaGwei = estimateGwei(deltaGasUnits);
  const lazyGwei = estimateGwei(lazyBatchGasUnits);

  // Strategy recommendation logic
  let recommendedStrategy: 'atomic' | 'delta-neutral' | 'lazy-batch' = 'atomic';
  let waitRecommendation = false;
  let waitUntilGwei: number | undefined;

  // If gas is above 100 gwei, recommend waiting or lazy batch
  if (Number(currentGasPrice) > 100e9) {
    waitRecommendation = true;
    waitUntilGwei = 60; // Wait for 60 gwei or lower
    recommendedStrategy = 'lazy-batch'; // Use batch when waiting
  } else if (Number(currentGasPrice) > 50e9) {
    recommendedStrategy = 'lazy-batch'; // Use batch for medium gas
  } else {
    recommendedStrategy = 'atomic'; // Atomic is fine for low gas
  }

  return {
    atomicRebalance: atomicGasUnits,
    deltaRebalance: deltaGasUnits,
    lazyBatchRebalance: lazyBatchGasUnits,
    estimatedGwei: atomicGwei,
    recommendedStrategy,
    waitRecommendation,
    waitUntilGwei,
  };
}

// Fetch current gas price from network
export async function fetchGasPrice(): Promise<GasPrice> {
  try {
    // In production, fetch from Base network via RPC or API
    // Using Alchemy or Infura with /eth_gasPrice or /eth_feeHistory
    const response = await fetch('/api/gas-price');
    if (!response.ok) throw new Error('Failed to fetch gas price');
    
    const data = await response.json();
    return {
      baseFeePerGas: BigInt(data.baseFeePerGas),
      maxPriorityFeePerGas: BigInt(data.maxPriorityFeePerGas),
      maxFeePerGas: BigInt(data.maxFeePerGas),
      timestamp: Date.now(),
    };
  } catch (error) {
    console.error('[v0] Failed to fetch gas price:', error);
    // Fallback to reasonable defaults for Base (typically 0.1-2 gwei)
    const fallbackGwei = BigInt(1e9); // 1 gwei
    return {
      baseFeePerGas: fallbackGwei,
      maxPriorityFeePerGas: fallbackGwei,
      maxFeePerGas: fallbackGwei * BigInt(2),
      timestamp: Date.now(),
    };
  }
}

// Calculate if rebalance is worth the gas cost
export function isRebalanceWorthGas(
  feesCollectable: { token0: number; token1: number },
  estimatedGasGwei: number,
  ethPriceUsd: number
): boolean {
  // Estimate collected fees value (simplified - assumes USDC/USDT)
  const totalFeesUsd = feesCollectable.token0 + feesCollectable.token1;
  const gasValueUsd = estimatedGasGwei * ethPriceUsd / 1e9; // Gwei to ETH to USD
  
  // Rebalance only if fees > 2x gas cost (conservative threshold)
  return totalFeesUsd > gasValueUsd * 2;
}

// Monitor gas prices and predict best time to rebalance
export function predictBestRebalanceTime(
  metrics: GasMetrics
): { timestamp: number; reason: string } | null {
  const avgGwei = metrics.average24h;
  const currentGwei = Number(metrics.current.maxFeePerGas) / 1e9;
  
  // If current gas is below average and falling, it's a good time
  if (metrics.trend === 'falling' && currentGwei < avgGwei * 0.7) {
    return {
      timestamp: Date.now() + 5 * 60000, // Rebalance in 5 min
      reason: 'Gas prices are falling - good rebalance window',
    };
  }
  
  // If gas is spiking, wait for next low period
  if (currentGwei > metrics.high24h * 0.9) {
    return {
      timestamp: Date.now() + 3600000, // Wait 1 hour
      reason: 'Gas prices near 24h high - wait for dip',
    };
  }
  
  return null;
}

// Get historical gas data for 24h period
export async function getGasMetrics(): Promise<GasMetrics> {
  try {
    const response = await fetch('/api/gas-metrics');
    if (!response.ok) throw new Error('Failed to fetch gas metrics');
    
    return await response.json();
  } catch (error) {
    console.error('[v0] Failed to fetch gas metrics:', error);
    // Return safe defaults
    const oneGwei = 1e9;
    return {
      current: {
        baseFeePerGas: BigInt(oneGwei),
        maxPriorityFeePerGas: BigInt(oneGwei),
        maxFeePerGas: BigInt(oneGwei * 2),
        timestamp: Date.now(),
      },
      average24h: 2,
      low24h: 1,
      high24h: 5,
      trend: 'stable',
    };
  }
}
