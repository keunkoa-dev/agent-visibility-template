'use client';

import { useState } from 'react';
import { Position, RangeConfig } from '@/lib/uniswap/types';
import { useRebalanceSimulation } from '@/hooks/use-rebalance-simulation';
import { useSmartRebalance } from '@/hooks/use-smart-rebalance';
import { useGasMonitor } from '@/hooks/use-gas-monitor';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GasMonitorDisplay } from '@/components/strategy/gas-monitor-display';
import { StrategySelector } from '@/components/strategy/strategy-selector';
import { cn } from '@/lib/utils';

interface RebalanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  position: Position;
  config: RangeConfig;
  uncollectedFeesUSD: number;
  onConfirm: () => Promise<void>;
  isLoading?: boolean;
}

export function RebalanceModal({
  open,
  onOpenChange,
  position,
  config,
  uncollectedFeesUSD,
  onConfirm,
  isLoading,
}: RebalanceModalProps) {
  const { simulate, simulation, isSimulating } = useRebalanceSimulation();
  const { analyzePosition, allStrategies, selectedStrategy, isExecuting, step } = useSmartRebalance();
  const { currentGasGwei, getRecommendation } = useGasMonitor();
  const [confirmed, setConfirmed] = useState(false);
  const [showStrategies, setShowStrategies] = useState(false);

  const handleOpenChange = async (newOpen: boolean) => {
    if (newOpen) {
      if (!simulation) {
        await simulate(position, uncollectedFeesUSD);
      }
      // Analyze position with smart rebalancing
      await analyzePosition(position, config);
    }
    onOpenChange(newOpen);
  };

  const handleConfirm = async () => {
    setConfirmed(true);
    await onConfirm();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Smart Rebalance</DialogTitle>
          <DialogDescription>
            AI-optimized rebalancing with multiple strategies, gas optimization, and zero-slippage protection
          </DialogDescription>
        </DialogHeader>

        {isSimulating || isExecuting ? (
          <div className="flex flex-col items-center justify-center py-8 gap-3">
            <div className="h-8 w-8 border-2 border-primary border-r-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">{step || 'Analyzing position...'}</p>
          </div>
        ) : (
          <Tabs defaultValue={showStrategies ? 'strategies' : 'summary'} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="strategies" onClick={() => setShowStrategies(true)}>
                Strategies
              </TabsTrigger>
              <TabsTrigger value="gas">Gas Monitor</TabsTrigger>
            </TabsList>

            {/* Summary Tab */}
            <TabsContent value="summary" className="space-y-4">
              {simulation && (
                <>
                  {/* Current Position */}
                  <Card className="p-4">
                    <h4 className="font-medium mb-3">Current Position</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Liquidity</span>
                        <span className="font-mono">{position.liquidity.toString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Uncollected Fees</span>
                        <span className="font-mono text-success">${uncollectedFeesUSD.toFixed(2)}</span>
                      </div>
                    </div>
                  </Card>

                  {/* New Range */}
                  <Card className="p-4">
                    <h4 className="font-medium mb-3">New Range</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Lower Bound</span>
                        <span className="font-mono">${config.lowerPrice.toFixed(6)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Upper Bound</span>
                        <span className="font-mono">${config.upperPrice.toFixed(6)}</span>
                      </div>
                    </div>
                  </Card>

                  {/* Recommended Strategy Badge */}
                  {selectedStrategy && (
                    <Card className={cn('p-4 border-primary/50', {
                      'border-success': selectedStrategy.riskLevel === 'low',
                    })}>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">Recommended Strategy</h4>
                        <Badge variant="secondary">{selectedStrategy.strategy.replace('-', ' ').toUpperCase()}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">{selectedStrategy.description}</p>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Gas Cost</p>
                          <p className="font-semibold">{selectedStrategy.estimatedGasGwei.toFixed(2)} Gwei</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Slippage</p>
                          <p className="font-semibold">{selectedStrategy.expectedSlippage.toFixed(3)}%</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Savings</p>
                          <p className={cn('font-semibold', selectedStrategy.costSavingsPercent > 0 ? 'text-success' : 'text-warning')}>
                            {selectedStrategy.costSavingsPercent > 0 ? '-' : '+'}
                            {Math.abs(selectedStrategy.costSavingsPercent).toFixed(0)}%
                          </p>
                        </div>
                      </div>
                    </Card>
                  )}

                  {/* Gas Estimation */}
                  <Card className={cn('p-4', simulation.profitabilityScore < 50 && 'border-warning')}>
                    <h4 className="font-medium mb-3">Gas Estimation</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Estimated Gas</span>
                        <span className="font-mono">{simulation.estimatedGasUnits.toLocaleString()} units</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Gas Price</span>
                        <span className="font-mono">{simulation.estimatedGasGwei} Gwei</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="text-muted-foreground font-medium">Total Cost</span>
                        <span className={cn('font-mono font-medium', {
                          'text-destructive': simulation.estimatedGasCostUSD > uncollectedFeesUSD * 0.5,
                        })}>
                          ${simulation.estimatedGasCostUSD.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </Card>

                  {/* Profitability Score */}
                  <Card className={cn('p-4', {
                    'border-success': simulation.profitabilityScore >= 75,
                    'border-warning': simulation.profitabilityScore < 50,
                  })}>
                    <h4 className="font-medium mb-3">Profitability Score</h4>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn('h-full transition-all', {
                                'bg-success': simulation.profitabilityScore >= 75,
                                'bg-primary': simulation.profitabilityScore >= 50,
                                'bg-warning': simulation.profitabilityScore < 50,
                              })}
                              style={{ width: `${simulation.profitabilityScore}%` }}
                            />
                          </div>
                        </div>
                        <span className="font-mono font-medium text-sm">{simulation.profitabilityScore}%</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {simulation.profitabilityScore >= 75
                          ? 'Highly profitable rebalance'
                          : simulation.profitabilityScore >= 50
                            ? 'Reasonably profitable'
                            : 'Low profitability - gas costs high'}
                      </p>
                    </div>
                  </Card>

                  {/* Warnings */}
                  {simulation.warnings.length > 0 && (
                    <Card className="p-4 border-warning">
                      <h4 className="font-medium mb-2 text-warning">Warnings</h4>
                      <ul className="space-y-1 text-sm text-muted-foreground">
                        {simulation.warnings.map((warning, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="text-warning">•</span>
                            <span>{warning}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  )}
                </>
              )}
            </TabsContent>

            {/* Strategies Tab */}
            <TabsContent value="strategies" className="space-y-4">
              {allStrategies.length > 0 && (
                <StrategySelector
                  position={position}
                  currentGasGwei={currentGasGwei}
                  volatilityPercent={0.1}
                  collectedFeesUSD={uncollectedFeesUSD}
                  onStrategySelect={() => {}}
                />
              )}
            </TabsContent>

            {/* Gas Monitor Tab */}
            <TabsContent value="gas">
              <GasMonitorDisplay />
              <p className="text-xs text-muted-foreground mt-3">{getRecommendation()}</p>
            </TabsContent>
          </Tabs>
        )}

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              setConfirmed(false);
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading || isExecuting || confirmed}
          >
            {confirmed ? 'Processing...' : 'Confirm Rebalance'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
