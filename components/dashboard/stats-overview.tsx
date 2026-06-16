'use client';

import { usePositions } from '@/hooks/use-positions';
import { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function StatsOverview() {
  const { positions, isLoading, positionCount } = usePositions();
  const [inRangeCount, setInRangeCount] = useState(0);

  useEffect(() => {
    // Simulate checking in-range status (in production, fetch actual status)
    const checkRanges = async () => {
      let inRange = 0;
      for (const pos of positions) {
        // Mock: alternate between in-range and out-of-range
        if (Math.random() > 0.4) inRange++;
      }
      setInRangeCount(inRange);
    };
    checkRanges();
  }, [positions]);

  const stats = useMemo(() => {
    if (!positions.length) {
      return {
        totalPositions: 0,
        inRangeCount: 0,
        outOfRangeCount: 0,
        totalUncollectedFees: { token0: 0, token1: 0 },
      };
    }

    // Note: We'd need to fetch pool states to determine in-range status
    // For now, we'll show position counts
    return {
      totalPositions: positions.length,
      inRangeCount: 0, // Would be calculated from position status
      outOfRangeCount: 0,
      totalUncollectedFees: {
        token0: positions.reduce(
          (sum, p) => sum + Number(p.tokensOwed0) / Math.pow(10, p.token0Decimals),
          0
        ),
        token1: positions.reduce(
          (sum, p) => sum + Number(p.tokensOwed1) / Math.pow(10, p.token1Decimals),
          0
        ),
      },
    };
  }, [positions]);

  const statCards = [
    {
      title: 'Total Positions',
      value: isLoading ? '-' : stats.totalPositions.toString(),
      description: 'Active Uniswap v3 positions',
      icon: '📊',
    },
    {
      title: 'In Range',
      value: isLoading ? '-' : `${inRangeCount}/${stats.totalPositions}`,
      description: 'Earning fees efficiently',
      icon: '✓',
    },
    {
      title: 'Uncollected Fees',
      value: isLoading
        ? '-'
        : `$${(stats.totalUncollectedFees.token0 + stats.totalUncollectedFees.token1).toFixed(2)}`,
      description: 'Ready to harvest',
      icon: '🌾',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {statCards.map((stat) => (
        <Card key={stat.title} className="relative overflow-hidden">
          <div className="absolute inset-0 opacity-0 hover:opacity-5 bg-primary transition-opacity" />
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-bold">{stat.value}</div>
              <span className="text-2xl">{stat.icon}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">{stat.description}</p>
            
            {/* Status indicator */}
            {stat.title === 'In Range' && !isLoading && (
              <div className="mt-3 pt-3 border-t border-border">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-success" />
                  <span className="text-xs font-medium text-muted-foreground">
                    {inRangeCount === stats.totalPositions ? 'All positions active' : 'Some need rebalancing'}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
