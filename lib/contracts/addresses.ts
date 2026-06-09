// Uniswap v3 contract addresses on Base
export const UNISWAP_V3_ADDRESSES = {
  base: {
    nonfungiblePositionManager: '0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1' as const,
    factory: '0x33128a8fC17869897dcE68Ed026d694621f6FDfD' as const,
    swapRouter: '0x2626664c2603336E57B271c5C0b26F421741e481' as const,
    quoter: '0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a' as const,
  },
} as const;

// Stablecoin addresses on Base
export const STABLECOIN_ADDRESSES = {
  base: {
    USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as const,
    USDbC: '0xd9aAEc86B65D86f6A7B5B1b0c42FFA531710b6CA' as const,
    DAI: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb' as const,
  },
} as const;

// Token metadata
export const TOKEN_METADATA: Record<string, { symbol: string; name: string; decimals: number; logo: string }> = {
  '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913': {
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    logo: 'https://assets.coingecko.com/coins/images/6319/thumb/USD_Coin_icon.png',
  },
  '0xd9aAEc86B65D86f6A7B5B1b0c42FFA531710b6CA': {
    symbol: 'USDbC',
    name: 'Bridged USDC',
    decimals: 6,
    logo: 'https://assets.coingecko.com/coins/images/6319/thumb/USD_Coin_icon.png',
  },
  '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb': {
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    decimals: 18,
    logo: 'https://assets.coingecko.com/coins/images/9956/thumb/Badge_Dai.png',
  },
};

// Fee tiers available in Uniswap v3
export const FEE_TIERS = {
  LOWEST: 100, // 0.01%
  LOW: 500, // 0.05%
  MEDIUM: 3000, // 0.30%
  HIGH: 10000, // 1.00%
} as const;

export type FeeTier = (typeof FEE_TIERS)[keyof typeof FEE_TIERS];

// Get tick spacing for a fee tier
export function getTickSpacing(fee: FeeTier): number {
  switch (fee) {
    case 100:
      return 1;
    case 500:
      return 10;
    case 3000:
      return 60;
    case 10000:
      return 200;
    default:
      return 60;
  }
}
