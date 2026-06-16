// Uniswap V3 tick math utilities for stablecoin positions

/**
 * Convert a price to a tick
 * price = 1.0001^tick
 * tick = log(price) / log(1.0001)
 */
export function priceToTick(price: number): number {
  return Math.floor(Math.log(price) / Math.log(1.0001));
}

/**
 * Convert a tick to a price
 * price = 1.0001^tick
 */
export function tickToPrice(tick: number): number {
  return Math.pow(1.0001, tick);
}

/**
 * Round tick down to nearest tick spacing
 */
export function roundTickDown(tick: number, tickSpacing: number): number {
  return Math.floor(tick / tickSpacing) * tickSpacing;
}

/**
 * Round tick up to nearest tick spacing
 */
export function roundTickUp(tick: number, tickSpacing: number): number {
  return Math.ceil(tick / tickSpacing) * tickSpacing;
}

/**
 * Get the tick range for a price range with proper tick spacing
 */
export function getPriceRangeTicks(
  lowerPrice: number,
  upperPrice: number,
  tickSpacing: number
): { tickLower: number; tickUpper: number } {
  const rawLowerTick = priceToTick(lowerPrice);
  const rawUpperTick = priceToTick(upperPrice);

  return {
    tickLower: roundTickDown(rawLowerTick, tickSpacing),
    tickUpper: roundTickUp(rawUpperTick, tickSpacing),
  };
}

/**
 * Convert sqrtPriceX96 to human-readable price
 * sqrtPriceX96 = sqrt(price) * 2^96
 */
export function sqrtPriceX96ToPrice(sqrtPriceX96: bigint, decimals0: number, decimals1: number): number {
  const Q96 = BigInt(2) ** BigInt(96);
  const sqrtPrice = Number(sqrtPriceX96) / Number(Q96);
  const price = sqrtPrice * sqrtPrice;
  // Adjust for decimal differences
  const decimalAdjustment = Math.pow(10, decimals0 - decimals1);
  return price * decimalAdjustment;
}

/**
 * Convert price to sqrtPriceX96
 */
export function priceToSqrtPriceX96(price: number, decimals0: number, decimals1: number): bigint {
  const Q96 = BigInt(2) ** BigInt(96);
  const decimalAdjustment = Math.pow(10, decimals1 - decimals0);
  const adjustedPrice = price * decimalAdjustment;
  const sqrtPrice = Math.sqrt(adjustedPrice);
  return BigInt(Math.floor(sqrtPrice * Number(Q96)));
}

/**
 * Check if a tick is within a range
 */
export function isTickInRange(currentTick: number, tickLower: number, tickUpper: number): boolean {
  return currentTick >= tickLower && currentTick < tickUpper;
}

/**
 * Calculate how far the current tick is from the range bounds (as percentage)
 */
export function getTickDistanceFromRange(
  currentTick: number,
  tickLower: number,
  tickUpper: number
): { inRange: boolean; distancePercent: number; direction: 'below' | 'above' | 'in-range' } {
  if (currentTick < tickLower) {
    const distanceTicks = tickLower - currentTick;
    const rangeSize = tickUpper - tickLower;
    return {
      inRange: false,
      distancePercent: (distanceTicks / rangeSize) * 100,
      direction: 'below',
    };
  } else if (currentTick >= tickUpper) {
    const distanceTicks = currentTick - tickUpper;
    const rangeSize = tickUpper - tickLower;
    return {
      inRange: false,
      distancePercent: (distanceTicks / rangeSize) * 100,
      direction: 'above',
    };
  } else {
    return {
      inRange: true,
      distancePercent: 0,
      direction: 'in-range',
    };
  }
}

/**
 * Get price bounds for stablecoin range presets
 */
export type RangePreset = 'ultra-tight' | 'tight' | 'normal' | 'wide';

export function getStablecoinRangePreset(preset: RangePreset): { lowerPrice: number; upperPrice: number } {
  switch (preset) {
    case 'ultra-tight':
      return { lowerPrice: 0.9995, upperPrice: 1.0005 }; // 0.05% deviation
    case 'tight':
      return { lowerPrice: 0.999, upperPrice: 1.001 }; // 0.1% deviation
    case 'normal':
      return { lowerPrice: 0.995, upperPrice: 1.005 }; // 0.5% deviation
    case 'wide':
      return { lowerPrice: 0.99, upperPrice: 1.01 }; // 1% deviation
    default:
      return { lowerPrice: 0.999, upperPrice: 1.001 };
  }
}

/**
 * Format tick as price with specified decimal places
 */
export function formatTickAsPrice(tick: number, decimals: number = 6): string {
  const price = tickToPrice(tick);
  return price.toFixed(decimals);
}

/**
 * Calculate position in range as percentage (0-100%)
 * Returns where the current tick sits within the range
 */
export function getPositionInRangePercent(currentTick: number, tickLower: number, tickUpper: number): number {
  if (currentTick <= tickLower) return 0;
  if (currentTick >= tickUpper) return 100;
  return ((currentTick - tickLower) / (tickUpper - tickLower)) * 100;
}
