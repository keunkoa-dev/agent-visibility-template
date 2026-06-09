'use client';

import { useAccount, useBalance, useChainId } from 'wagmi';
import { base } from 'wagmi/chains';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function WalletStatus() {
  const { address, isConnected, connector } = useAccount();
  const { data: balance } = useBalance({ address, chainId: base.id });
  const chainId = useChainId();

  if (!isConnected || !address) {
    return null;
  }

  const isWrongNetwork = chainId !== base.id;

  return (
    <Card className={cn('p-4', isWrongNetwork && 'border-warning')}>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
            <p className="text-sm font-medium">{connector?.name}</p>
          </div>
          <Badge variant={isWrongNetwork ? 'destructive' : 'secondary'}>
            {isWrongNetwork ? 'Wrong Network' : 'Base'}
          </Badge>
        </div>

        <div className="font-mono text-xs text-muted-foreground">
          {address.slice(0, 6)}...{address.slice(-4)}
        </div>

        {balance && !isWrongNetwork && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Balance:</span>
            <span className="font-medium">
              {parseFloat(balance.formatted).toFixed(4)} {balance.symbol}
            </span>
          </div>
        )}

        {isWrongNetwork && (
          <p className="text-xs text-warning">
            Please switch to Base network to continue
          </p>
        )}
      </div>
    </Card>
  );
}
