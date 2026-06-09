'use client';

import { useStrategySelector, StrategyAnalysis } from '@/hooks/use-strategy-selector';
import { Position } from '@/lib/uniswap/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface StrategySelectorProps {
  position: Position;
  currentGasGwei: number;
  volatilityPercent: number;
  collectedFeesUSD: number;
  onStrategySelect: (strategy: string) => void;
}

export function StrategySelector({
  position,
  currentGasGwei,
  volatilityPercent,
  collectedFeesUSD,
  onStrategySelect,
}: StrategySelectorProps) {
  const { analyzeStrategy, getStrategyTips, switchStrategy } = useStrategySelector();
  const [expanded, setExpanded] = useState(false);

  const analysis = analyzeStrategy(position, currentGasGwei, volatilityPercent, collectedFeesUSD);
  const tips = getStrategyTips(analysis);
  const rec = analysis.recommended;
  const prof = analysis.profitability;

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low':
        return 'bg-success/10 text-success border-success/30';
      case 'medium':
        return 'bg-warning/10 text-warning border-warning/30';
      case 'high':
        return 'bg-destructive/10 text-destructive border-destructive/30';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="space-y-3">
      {/* Recommended Strategy Card */}
      <Card className="border-primary/30 bg-card/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Recommended Strategy</CardTitle>
            <Badge variant="secondary">{rec.strategy.replace('-', ' ').toUpperCase()}</Badge>
          </div>
          <CardDescription className="text-xs">{rec.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-muted/50 p-2">
              <p className="text-xs text-muted-foreground">Est. Gas</p>
              <p className="text-sm font-semibold">{rec.estimatedGasGwei.toFixed(2)} Gwei</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-2">
              <p className="text-xs text-muted-foreground">Savings</p>
              <p className="text-sm font-semibold text-success">
                {rec.costSavingsPercent > 0 ? '-' : '+'}
                {Math.abs(rec.costSavingsPercent).toFixed(0)}%
              </p>
            </div>
            <div className="rounded-lg bg-muted/50 p-2">
              <p className="text-xs text-muted-foreground">Slippage</p>
              <p className="text-sm font-semibold">{rec.expectedSlippage.toFixed(3)}%</p>
            </div>
            <div className={`rounded-lg p-2 border ${getRiskColor(rec.riskLevel)}`}>
              <p className="text-xs font-medium">Risk: {rec.riskLevel.toUpperCase()}</p>
            </div>
          </div>

          {/* Profitability Analysis */}
          {prof.worthRebalancing ? (
            <div className="rounded-lg bg-success/5 border border-success/30 p-2">
              <p className="text-xs text-success font-semibold">
                Profitable: ${prof.profitUSD.toFixed(2)} profit ({prof.roi.toFixed(0)}% ROI)
              </p>
            </div>
          ) : (
            <div className="rounded-lg bg-warning/5 border border-warning/30 p-2">
              <p className="text-xs text-warning font-semibold">
                Not profitable yet: ${prof.estimatedGasUSD.toFixed(2)} gas vs ${prof.collectedFeesUSD.toFixed(2)} fees
              </p>
            </div>
          )}

          {/* Tips */}
          <div className="space-y-1 text-xs text-muted-foreground">
            {tips.slice(0, 2).map((tip, i) => (
              <p key={i}>• {tip}</p>
            ))}
          </div>

          {/* Action Button */}
          <Button
            className="w-full"
            onClick={() => {
              switchStrategy(rec.strategy);
              onStrategySelect(rec.strategy);
            }}
            disabled={!prof.worthRebalancing}
          >
            Use {rec.strategy.replace('-', ' ').toUpperCase()} Strategy
          </Button>

          {/* Expand to see other strategies */}
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => setExpanded(!expanded)}
          >
            <ChevronDown className={`w-4 h-4 mr-2 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            {expanded ? 'Hide' : 'Compare'} Other Strategies
          </Button>
        </CardContent>
      </Card>

      {/* Other Strategies Comparison */}
      {expanded && (
        <div className="space-y-2">
          {analysis.available
            .filter(s => s.strategy !== rec.strategy)
            .map(strategy => (
              <Card key={strategy.strategy} className="opacity-75 hover:opacity-100 transition-opacity">
                <CardContent className="pt-4 pb-3">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold text-sm">{strategy.strategy.replace('-', ' ').toUpperCase()}</h4>
                      <p className="text-xs text-muted-foreground mt-1">{strategy.description}</p>
                    </div>
                    <Badge variant="outline" className="ml-2">
                      {strategy.estimatedGasGwei.toFixed(1)} Gwei
                    </Badge>
                  </div>
                  <div className="flex gap-2 text-xs text-muted-foreground">
                    <span>Slippage: {strategy.expectedSlippage.toFixed(3)}%</span>
                    <span>•</span>
                    <span>Time: {strategy.executionTime}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => {
                      switchStrategy(strategy.strategy);
                      onStrategySelect(strategy.strategy);
                      setExpanded(false);
                    }}
                  >
                    Select This
                  </Button>
                </CardContent>
              </Card>
            ))}
        </div>
      )}
    </div>
  );
}
