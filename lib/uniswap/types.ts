import { TOKEN_METADATA } from '@/lib/contracts/addresses';
import { FeeTier } from '@/lib/contracts/addresses';

// Position data from on-chain
export interface PositionData {
  tokenId: bigint;
  token0: `0x${string}`;
  token1: `0x${string}`;
  fee: FeeTier;
  tickLower: number;
  tickUpper: number;
  liquidity: bigint;
  tokensOwed0: bigint;
  tokensOwed1: bigint;
}

// Extended position with derived data
export interface Position extends PositionData {
  poolAddress: `0x${string}`;
  token0Symbol: string;
  token1Symbol: string;
  token0Decimals: number;
  token1Decimals: number;
  priceLower: number;
  priceUpper: number;
}

// Pool state from on-chain
export interface PoolState {
  sqrtPriceX96: bigint;
  tick: number;
  liquidity: bigint;
  token0: `0x${string}`;
  token1: `0x${string}`;
  fee: number;
}

// Position status including range check
export interface PositionStatus {
  inRange: boolean;
  currentTick: number;
  currentPrice: number;
  positionInRangePercent: number;
  needsRebalance: boolean;
  direction: 'below' | 'above' | 'in-range';
}

// Range configuration stored locally
export interface RangeConfig {
  positionId: string; // tokenId as string
  lowerPrice: number;
  upperPrice: number;
  rebalanceMargin: number; // Extra buffer before rebalancing (e.g., 0.0002)
  autoRebalance: boolean;
  minRebalanceIntervalSeconds: number; // Min time between rebalances
  lastRebalanceTimestamp?: number;
  maxGasPrice?: bigint; // Skip rebalance if gas exceeds this
}

// Default range config for stablecoins
export const DEFAULT_RANGE_CONFIG: Omit<RangeConfig, 'positionId'> = {
  lowerPrice: 0.999,
  upperPrice: 1.001,
  rebalanceMargin: 0.0002,
  autoRebalance: false,
  minRebalanceIntervalSeconds: 3600, // 1 hour
};

// Activity log entry
export interface ActivityLogEntry {
  id: string;
  timestamp: number;
  positionId: string;
  action: 'check' | 'rebalance' | 'config_update' | 'error';
  details: string;
  txHash?: string;
}

// Get token metadata with fallback
export function getTokenMetadata(address: string) {
  const normalized = address.toLowerCase();
  const metadata = Object.entries(TOKEN_METADATA).find(
    ([addr]) => addr.toLowerCase() === normalized
  );
  
  if (metadata) {
    return metadata[1];
  }
  
  return {
    symbol: address.slice(0, 6) + '...',
    name: 'Unknown Token',
    decimals: 18,
    logo: '',
  };
}

// Format liquidity value for display
export function formatLiquidity(liquidity: bigint): string {
  const num = Number(liquidity);
  if (num >= 1e18) return (num / 1e18).toFixed(2) + 'Q';
  if (num >= 1e15) return (num / 1e15).toFixed(2) + 'P';
  if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return num.toFixed(2);
}

// Format fee tier for display
export function formatFeeTier(fee: number): string {
  return `${(fee / 10000).toFixed(2)}%`;
}
