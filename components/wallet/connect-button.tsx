'use client';

import { useAccount, useConnect, useChainId, useSwitchChain } from 'wagmi';
import { base } from 'wagmi/chains';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export function ConnectButton() {
  const { address, isConnected, isConnecting } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const [showWalletModal, setShowWalletModal] = useState(false);

  const isWrongNetwork = isConnected && chainId !== base.id;

  // Get wallet icons and descriptions
  const getWalletIcon = (name: string) => {
    switch (name.toLowerCase()) {
      case 'metaMask':
      case 'injected':
        return '🦊';
      case 'coinbase':
      case 'coinbasewallet':
        return '👛';
      case 'walletconnect':
        return '📱';
      default:
        return '💼';
    }
  };

  const getWalletDescription = (name: string) => {
    switch (name.toLowerCase()) {
      case 'metaMask':
      case 'injected':
        return 'Connect with MetaMask browser extension';
      case 'coinbase':
      case 'coinbasewallet':
        return 'Connect with Coinbase Wallet';
      case 'walletconnect':
        return 'Connect with WalletConnect on mobile or desktop';
      default:
        return `Connect with ${name}`;
    }
  };

  if (isConnected && address) {
    if (isWrongNetwork) {
      return (
        <Button
          onClick={() => switchChain({ chainId: base.id })}
          variant="destructive"
          className="font-mono"
        >
          Switch to Base
        </Button>
      );
    }

    return (
      <Button variant="outline" className="font-mono">
        <span className="mr-2 h-2 w-2 rounded-full bg-success" />
        {address.slice(0, 6)}...{address.slice(-4)}
      </Button>
    );
  }

  return (
    <>
      <Button
        onClick={() => setShowWalletModal(true)}
        disabled={isConnecting || isPending}
      >
        {isConnecting || isPending ? 'Connecting...' : 'Connect Wallet'}
      </Button>

      <Dialog open={showWalletModal} onOpenChange={setShowWalletModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Connect Your Wallet</DialogTitle>
            <DialogDescription>
              Choose a wallet to connect to Base network. WalletConnect works on mobile and desktop.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            {connectors.map((connector) => (
              <Card
                key={connector.uid}
                className={cn(
                  'p-4 cursor-pointer transition-all hover:border-primary hover:bg-card/80',
                  'border border-border'
                )}
                onClick={async () => {
                  connect({ connector });
                  setShowWalletModal(false);
                }}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{getWalletIcon(connector.name)}</span>
                  <div className="flex-1">
                    <p className="font-medium">{connector.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {getWalletDescription(connector.name)}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Don't have a wallet? 
            <a 
              href="https://metamask.io" 
              target="_blank" 
              rel="noopener noreferrer"
              className="ml-1 text-primary hover:underline"
            >
              Get MetaMask
            </a>
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
