'use client';

import { useGasMonitor } from '@/hooks/use-gas-monitor';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingDown, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';

export function GasMonitorDisplay() {
  const { currentGasGwei, averageGasGwei, trend, isLowGasPeriod, recommendedWaitTime, nextCheckIn, getRecommendation } = useGasMonitor(30);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'rising':
        return <TrendingUp className="w-4 h-4 text-destructive" />;
      case 'falling':
        return <TrendingDown className="w-4 h-4 text-success" />;
      default:
        return <TrendingUp className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getGasStatus = () => {
    if (currentGasGwei < 20) return { label: 'LOW', color: 'bg-success/10 text-success border-success/30' };
    if (currentGasGwei < 50) return { label: 'NORMAL', color: 'bg-primary/10 text-primary border-primary/30' };
    if (currentGasGwei < 100) return { label: 'HIGH', color: 'bg-warning/10 text-warning border-warning/30' };
    return { label: 'CRITICAL', color: 'bg-destructive/10 text-destructive border-destructive/30' };
  };

  const status = getGasStatus();
  const recommendation = getRecommendation();

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Gas Monitor</CardTitle>
          <Badge className={`${status.color} border`}>{status.label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Current Gas Price */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <p className="text-xs text-muted-foreground">Current</p>
            <p className="text-2xl font-bold">{currentGasGwei.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">Gwei</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">24h Avg</p>
            <p className="text-lg font-semibold">{averageGasGwei.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">Gwei</p>
          </div>
          <div className="flex flex-col items-end justify-between">
            <div className="flex items-center gap-1">
              {getTrendIcon(trend)}
              <span className="text-xs font-semibold capitalize">{trend}</span>
            </div>
            <p className="text-xs text-muted-foreground">Trend</p>
          </div>
        </div>

        {/* Recommendation */}
        <div className="rounded-lg bg-muted/50 p-2">
          <p className="text-xs text-muted-foreground">Recommendation</p>
          <p className="text-sm font-medium">{recommendation}</p>
        </div>

        {/* Wait Recommendation */}
        {recommendedWaitTime && recommendedWaitTime > 0 && (
          <div className="rounded-lg bg-warning/5 border border-warning/30 p-2 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-warning">Wait for better rates</p>
              <p className="text-xs text-warning/80">
                Better gas in {Math.floor(recommendedWaitTime / 60)} min {recommendedWaitTime % 60} sec
              </p>
            </div>
          </div>
        )}

        {/* Low Gas Period Success */}
        {isLowGasPeriod && !recommendedWaitTime && (
          <div className="rounded-lg bg-success/5 border border-success/30 p-2 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-success">Excellent gas prices</p>
              <p className="text-xs text-success/80">This is a good time to rebalance</p>
            </div>
          </div>
        )}

        {/* Auto-refresh countdown */}
        <p className="text-xs text-muted-foreground text-center">
          Next update in {nextCheckIn}s
        </p>
      </CardContent>
    </Card>
  );
}
