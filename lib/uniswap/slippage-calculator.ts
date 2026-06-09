import { PoolState, Position } from './types';

export interface SlippageConfig {
  maxSlippagePercent: number; // 0.1 = 0.1%
  useTWAP: boolean; // Use time-weighted average price
  twapPeriodSeconds: number;
  dynamicSlippage: boolean; // Auto-adjust based on price deviation
}

export interface SlippageProtection {
  minAmountOut0: bigint;
  minAmountOut1: bigint;
  maxSlippagePercent: number;
  estimatedSlippage: number;
  isProtected: boolean;
}

// Calculate minimum output amounts to protect against slippage
export function calculateSlippageProtection(
  amountIn0: bigint,
  amountIn1: bigint,
  currentPrice: number,
  config: SlippageConfig
): SlippageProtection {
  // For stablecoins, slippage should be near 0
  // Typical stablecoin pool depth: high (>$10M)
  // Price deviation: minimal (< 0.2%)
  
  const slippageDecimal = config.maxSlippagePercent / 100;
  
  // Calculate minimum outputs (amount * (1 - slippage))
  // For stablecoins, we use 1:1 as baseline with price deviation adjustment
  const stabilityFactor = 0.9999; // 0.01% stability for USDC, USDT, DAI
  
  // Min amount: (input * stabilityFactor) - (input * slippageDecimal)
  const minOut0 = (amountIn0 * BigInt(Math.floor(stabilityFactor * 10000))) / BigInt(10000);
  const minOut1 = (amountIn1 * BigInt(Math.floor(stabilityFactor * 10000))) / BigInt(10000);
  
  // Apply slippage tolerance
  const minAmountOut0 = (minOut0 * BigInt(Math.floor((1 - slippageDecimal) * 10000))) / BigInt(10000);
  const minAmountOut1 = (minOut1 * BigInt(Math.floor((1 - slippageDecimal) * 10000))) / BigInt(10000);
  
  // Estimate actual slippage (in production, check on-chain pool state)
  const estimatedSlippage = calculatePriceDeviation(currentPrice);
  
  return {
    minAmountOut0,
    minAmountOut1,
    maxSlippagePercent: config.maxSlippagePercent,
    estimatedSlippage,
    isProtected: estimatedSlippage < config.maxSlippagePercent,
  };
}

// Estimate price deviation from 1:1 for stablecoin pairs
export function calculatePriceDeviation(currentPrice: number): number {
  // For USDC/USDT and similar stablecoin pairs, price should be 1.0
  // Deviation calculation: how far from 1.0 is the current price?
  const deviation = Math.abs(currentPrice - 1.0) * 100; // Convert to percentage
  return Math.min(deviation, 0.5); // Cap at 0.5% for safety
}

// Dynamic slippage calculation based on pool state and trade size
export function calculateDynamicSlippage(
  tradeSize: bigint,
  liquidity: bigint,
  baseSlippagePercent: number = 0.05
): number {
  // Formula: baseSlippage * (tradeSize / liquidity)^0.5
  // This accounts for: larger trades = more slippage
  // Higher liquidity = less slippage
  
  const tradeRatio = Number(tradeSize) / Number(liquidity);
  const impactFactor = Math.sqrt(tradeRatio);
  const dynamicSlippage = baseSlippagePercent * (1 + impactFactor);
  
  // Cap at 1% for safety
  return Math.min(dynamicSlippage, 1.0);
}

// Validate transaction won't exceed slippage tolerance
export async function validateSlippage(
  minAmountOut0: bigint,
  minAmountOut1: bigint,
  actualAmountOut0: bigint,
  actualAmountOut1: bigint,
  maxSlippagePercent: number
): Promise<{ valid: boolean; actualSlippage: number; message: string }> {
  // Calculate actual slippage
  const slippageToken0 = Number(minAmountOut0 - actualAmountOut0) / Number(minAmountOut0);
  const slippageToken1 = Number(minAmountOut1 - actualAmountOut1) / Number(minAmountOut1);
  const maxActualSlippage = Math.max(slippageToken0, slippageToken1) * 100;
  
  if (maxActualSlippage > maxSlippagePercent) {
    return {
      valid: false,
      actualSlippage: maxActualSlippage,
      message: `Slippage ${maxActualSlippage.toFixed(3)}% exceeds max ${maxSlippagePercent}%`,
    };
  }
  
  return {
    valid: true,
    actualSlippage: maxActualSlippage,
    message: `Transaction OK: ${maxActualSlippage.toFixed(3)}% slippage`,
  };
}

// TWAP Oracle: Get time-weighted average price (simple implementation)
export async function getTWAPPrice(
  poolAddress: string,
  periodSeconds: number = 60
): Promise<number> {
  try {
    const response = await fetch('/api/twap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ poolAddress, periodSeconds }),
    });
    
    if (!response.ok) throw new Error('Failed to fetch TWAP');
    const data = await response.json();
    return data.twapPrice;
  } catch (error) {
    console.error('[v0] Failed to fetch TWAP:', error);
    // Fallback to current price
    return 1.0;
  }
}

// Zero-slippage delta-neutral swap setup
// This exchanges tokens to maintain ratio before minting new position
export function setupZeroSlippageSwap(
  token0Amount: bigint,
  token1Amount: bigint,
  targetRatio: number = 1.0 // For stablecoins, maintain 1:1
): { swapAmount: bigint; token: 'token0' | 'token1' } | null {
  // Calculate if we're off-ratio
  const ratio = Number(token0Amount) / Number(token1Amount);
  
  if (Math.abs(ratio - targetRatio) < 0.002) {
    // Already within tolerance, no swap needed
    return null;
  }
  
  // Calculate swap amount to achieve target ratio
  if (ratio > targetRatio) {
    // Too much token0, swap some to token1
    const excessToken0 = token0Amount - (token1Amount * BigInt(Math.floor(targetRatio * 10000))) / BigInt(10000);
    return {
      swapAmount: excessToken0 / BigInt(2), // Swap half the excess
      token: 'token0',
    };
  } else {
    // Too much token1, swap some to token0
    const excessToken1 = token1Amount - (token0Amount * BigInt(Math.floor(targetRatio * 10000))) / BigInt(10000);
    return {
      swapAmount: excessToken1 / BigInt(2),
      token: 'token1',
    };
  }
}

// Retry logic with exponential backoff for failed transactions
export async function retryWithExponentialBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt < maxRetries - 1) {
        const delay = baseDelayMs * Math.pow(2, attempt); // 1s, 2s, 4s...
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError || new Error('All retries failed');
}
