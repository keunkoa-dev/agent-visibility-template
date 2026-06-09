# WalletConnect Integration Guide

## Overview

WalletConnect est maintenant intégré dans l'application Stablecoin LP Manager. L'utilisateur peut se connecter de multiple façons :

- **MetaMask** (Browser Extension)
- **Coinbase Wallet** (Desktop App)
- **WalletConnect** (Mobile + Desktop)

## Configuration

### 1. Variables d'Environnement

L'app fonctionne avec une configuration par défaut, mais pour une meilleure expérience :

```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id_here
```

**Comment obtenir un Project ID:**
1. Va sur https://cloud.walletconnect.com/
2. Crée un compte
3. Crée un nouveau projet
4. Copie le Project ID
5. Ajoute-le à `.env.local` ou aux variables d'environnement Vercel

### 2. Configuration Wagmi

La config est dans `lib/wagmi-config.ts` :

- **Chaîne réseau**: Base mainnet (`mainnet.base.org`)
- **Connecteurs actifs**: 
  - MetaMask (Browser)
  - Coinbase Wallet
  - WalletConnect (Mobile/Desktop)

- **RPC URL**: `https://mainnet.base.org`
- **Storage**: Cookie-based pour SSR

## UI Components

### ConnectButton (`components/wallet/connect-button.tsx`)

Bouton principal qui affiche :
- "Connect Wallet" quand pas connecté
- Adresse courte + point vert quand connecté
- "Switch to Base" si mauvais réseau

Clique le bouton pour ouvrir une modale avec choix de portefeuille.

### WalletStatus (`components/wallet/wallet-status.tsx`)

Composant affichant:
- Nom du connecteur (MetaMask, Coinbase, WalletConnect)
- Statut de connexion (Connected/Wrong Network)
- Balance ETH sur Base
- Avertissement si mauvais réseau

## Features

✓ **Multi-Chain Support** - Base network avec fallback vers Ethereum
✓ **Network Switching** - Détecte si l'utilisateur est sur le mauvais réseau
✓ **Mobile Support** - WalletConnect fonctionne sur mobile via QR code
✓ **SSR Compatible** - Fonctionne avec Next.js 16 SSR
✓ **Dark Theme** - Interface dark DeFi-friendly

## User Flow

1. Utilisateur clique "Connect Wallet"
2. Modale s'ouvre avec options
3. Utilisateur sélectionne son portefeuille
4. Pour WalletConnect: QR code s'affiche
5. Utilisateur scanne avec son wallet mobile ou clique sur l'app desktop
6. Connexion établie
7. App affiche son adresse et balance

## Security

- **Pas de clés privées stockées** - Tout se fait via le portefeuille
- **Transactions signées localement** - par l'utilisateur dans son wallet
- **Cookie-based storage** - Sessions sécurisées
- **No embedded keys** - Configuration par défaut si pas de Project ID

## Testing

Pour tester localement :

```bash
# Dev server
pnpm dev

# Open http://localhost:3000
# Click "Connect Wallet"
# Select MetaMask or WalletConnect
```

## Troubleshooting

**Q: WalletConnect ne fonctionne pas?**
- A: Ajoute `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` à .env.local

**Q: Mauvais réseau détecté?**
- A: Le bouton affichera "Switch to Base" - clique dessus

**Q: Mobile ne fonctionne pas?**
- A: WalletConnect par défaut. Télécharge un wallet mobile (MetaMask, Trust Wallet, etc.) et rescanne le QR

## Wallets Supportés

### Desktop
- MetaMask
- Coinbase Wallet
- WalletConnect (via QR)

### Mobile
- MetaMask
- Trust Wallet
- Rainbow Wallet
- Coinbase Wallet
- Phantom
- Tous les wallets WalletConnect

## Prochaines Étapes

1. Ajoute `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` à Vercel Settings > Vars
2. Deploy sur Vercel
3. Test avec ton portefeuille préféré
