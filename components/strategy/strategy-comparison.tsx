'use client';

import { StrategyResult } from '@/lib/uniswap/rebalance-strategies';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

interface StrategyComparisonProps {
  strategies: StrategyResult[];
}

export function StrategyComparison({ strategies }: StrategyComparisonProps) {
  const getStrategyIcon = (risk: string) => {
    switch (risk) {
      case 'low':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      case 'medium':
        return <AlertCircle className="w-4 h-4 text-warning" />;
      default:
        return <Info className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStrategySavings = (savings: number) => {
    if (savings > 0) {
      return <span className="text-success font-semibold">Save {savings.toFixed(0)}%</span>;
    }
    if (savings < 0) {
      return <span className="text-warning font-semibold">+{Math.abs(savings).toFixed(0)}% cost</span>;
    }
    return <span className="text-muted-foreground">Baseline</span>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Strategy Comparison</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {strategies.map(strategy => (
            <div
              key={strategy.strategy}
              className="rounded-lg border border-border p-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {getStrategyIcon(strategy.riskLevel)}
                    <h4 className="font-semibold text-sm capitalize">
                      {strategy.strategy.replace('-', ' ')}
                    </h4>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{strategy.description}</p>
                </div>
                <Badge variant="outline" className="ml-2 flex-shrink-0">
                  {strategy.riskLevel}
                </Badge>
              </div>

              <div className="grid grid-cols-4 gap-2 text-xs mt-2">
                <div>
                  <p className="text-muted-foreground">Gas</p>
                  <p className="font-semibold">{strategy.estimatedGasGwei.toFixed(1)} Gwei</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Slippage</p>
                  <p className="font-semibold">{strategy.expectedSlippage.toFixed(3)}%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Time</p>
                  <p className="font-semibold">{strategy.executionTime}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Savings</p>
                  {getStrategySavings(strategy.costSavingsPercent)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
