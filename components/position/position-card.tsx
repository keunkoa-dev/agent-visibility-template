'use client';

import { useState } from 'react';
import { Position, formatLiquidity, formatFeeTier } from '@/lib/uniswap/types';
import { usePositionStatus } from '@/hooks/use-position-status';
import { useRebalance } from '@/hooks/use-rebalance';
import { RangeVisualizer } from './range-visualizer';
import { PositionStatusBadge } from './position-status';
import { RebalanceModal } from './rebalance-modal';
import { RangeConfigForm } from '@/components/config/range-config-form';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface PositionCardProps {
  position: Position;
  onRefetch?: () => void;
}

export function PositionCard({ position, onRefetch }: PositionCardProps) {
  const { status, config, isLoading } = usePositionStatus({ position });
  const { rebalance, isRebalancing, step } = useRebalance();
  const { toast } = useToast();
  const [rebalanceModalOpen, setRebalanceModalOpen] = useState(false);

  const uncollectedFeesUSD = 0; // In production, fetch actual USD value

  const handleRebalanceClick = () => {
    setRebalanceModalOpen(true);
  };

  const handleRebalanceConfirm = async () => {
    try {
      const result = await rebalance(position, config);
      toast({
        title: 'Rebalance Successful',
        description: result.message,
      });
      setRebalanceModalOpen(false);
      onRefetch?.();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Rebalance Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
      });
    }
  };

  const feeDisplay = formatFeeTier(position.fee);

  return (
    <Card
      className={cn(
        'transition-all hover:shadow-md',
        status?.needsRebalance && 'border-warning'
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Token pair icons placeholder */}
            <div className="flex -space-x-2">
              <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium border-2 border-background">
                {position.token0Symbol.slice(0, 2)}
              </div>
              <div className="h-8 w-8 rounded-full bg-accent/20 flex items-center justify-center text-xs font-medium border-2 border-background">
                {position.token1Symbol.slice(0, 2)}
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-balance">
                {position.token0Symbol}/{position.token1Symbol}
              </h3>
              <p className="text-xs text-muted-foreground">
                Fee: {feeDisplay} | ID: {position.tokenId.toString()}
              </p>
            </div>
          </div>
          {status && (
            <PositionStatusBadge
              inRange={status.inRange}
              direction={status.direction}
              needsRebalance={status.needsRebalance}
            />
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Liquidity info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <p className="text-muted-foreground">Liquidity</p>
            <p className="font-mono font-medium">{formatLiquidity(position.liquidity)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-muted-foreground">Current Price</p>
            <p className="font-mono font-medium">
              {isLoading ? '...' : status?.currentPrice.toFixed(6) ?? '-'}
            </p>
          </div>
        </div>

        {/* Range Visualization */}
        <RangeVisualizer position={position} />

        {/* Uncollected fees */}
        {(position.tokensOwed0 > BigInt(0) || position.tokensOwed1 > BigInt(0)) && (
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <p className="text-muted-foreground mb-1">Uncollected Fees</p>
            <div className="flex items-center gap-4 font-mono text-xs">
              <span>
                {position.token0Symbol}: {(Number(position.tokensOwed0) / Math.pow(10, position.token0Decimals)).toFixed(4)}
              </span>
              <span>
                {position.token1Symbol}: {(Number(position.tokensOwed1) / Math.pow(10, position.token1Decimals)).toFixed(4)}
              </span>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="gap-2 pt-3">
        <RangeConfigForm
          position={position}
          trigger={
            <Button variant="outline" size="sm" className="flex-1">
              Configure
            </Button>
          }
        />
        {status?.needsRebalance ? (
          <Button
            size="sm"
            className="flex-1"
            onClick={handleRebalanceClick}
            disabled={isRebalancing}
          >
            {isRebalancing ? `${step}...` : 'Rebalance Now'}
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            className="flex-1"
            onClick={handleRebalanceClick}
            disabled={isRebalancing || (status?.inRange ?? true)}
          >
            {isRebalancing ? `${step}...` : 'Manual Rebalance'}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          asChild
        >
          <a
            href={`https://app.uniswap.org/pool/${position.tokenId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View
          </a>
        </Button>

        <RebalanceModal
          open={rebalanceModalOpen}
          onOpenChange={setRebalanceModalOpen}
          position={position}
          config={config}
          uncollectedFeesUSD={uncollectedFeesUSD}
          onConfirm={handleRebalanceConfirm}
          isLoading={isRebalancing}
        />
      </CardFooter>
    </Card>
  );
}
