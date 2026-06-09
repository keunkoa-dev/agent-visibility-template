import { http, createConfig, createStorage, cookieStorage } from 'wagmi';
import { base } from 'wagmi/chains';
import { coinbaseWallet, injected, walletConnect, metaMask } from 'wagmi/connectors';

// Get WalletConnect project ID from env (user can add it later)
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'default-lp-manager-project';

const appMetadata = {
  name: 'Stablecoin LP Manager',
  description: 'Automated Uniswap v3 stablecoin liquidity position management on Base',
  url: typeof window !== 'undefined' ? window.location.origin : 'https://app.example.com',
  icons: ['https://avatars.githubusercontent.com/u/37784886'],
};

export const wagmiConfig = createConfig({
  chains: [base],
  connectors: [
    injected({
      target: 'metaMask',
    }),
    metaMask({
      dappMetadata: appMetadata,
    }),
    coinbaseWallet({
      appName: appMetadata.name,
      appLogoUrl: appMetadata.icons[0],
    }),
    walletConnect({
      projectId,
      metadata: appMetadata,
      showQrModal: true,
      qrModalOptions: {
        themeMode: 'dark',
        explorerRecommendedWalletIds: [
          'c57ca95b47569778a828d19178114f4db953f50d97c7bd17de97e82f3ff18f95', // MetaMask
          '4622a2b2d6af1c9844944291e5e8351865a7a411f5ef1618a6cb28bdc53c151', // Trust Wallet
          'ecc4036f814562b41a5268adc86270ffa1aac82979936558fdf85628916b4e14', // Phantom
          '0b415b934778e0e922a965b15c9ac5e1d4156f48903020cc8ff91223318b8b02', // Rainbow
        ],
      },
    }),
  ],
  storage: createStorage({
    storage: cookieStorage,
  }),
  ssr: true,
  transports: {
    [base.id]: http('https://mainnet.base.org'),
  },
});

declare module 'wagmi' {
  interface Register {
    config: typeof wagmiConfig;
  }
}

// Export metadata and config for other components
export { appMetadata };
export const baseChainConfig = {
  chainId: base.id,
  chainName: base.name,
  rpcUrl: 'https://mainnet.base.org',
  blockExplorerUrl: 'https://basescan.org',
};
