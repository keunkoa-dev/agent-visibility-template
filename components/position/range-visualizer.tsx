'use client';

import { Position } from '@/lib/uniswap/types';
import { usePositionStatus } from '@/hooks/use-position-status';
import { cn } from '@/lib/utils';

interface RangeVisualizerProps {
  position: Position;
  className?: string;
}

export function RangeVisualizer({ position, className }: RangeVisualizerProps) {
  const { status, isLoading } = usePositionStatus({ position });

  if (isLoading || !status) {
    return (
      <div className={cn('h-8 w-full rounded bg-muted animate-pulse', className)} />
    );
  }

  const { currentTick, positionInRangePercent, inRange, direction } = status;
  const { tickLower, tickUpper } = position;

  // Calculate visual positions
  // The range bar represents tickLower to tickUpper
  // Current tick position is shown as a marker
  const rangeWidth = tickUpper - tickLower;
  const padding = rangeWidth * 0.2; // 20% padding on each side for out-of-range visualization
  const visualStart = tickLower - padding;
  const visualEnd = tickUpper + padding;
  const visualWidth = visualEnd - visualStart;

  // Position of range bounds within visual area
  const rangeStartPercent = ((tickLower - visualStart) / visualWidth) * 100;
  const rangeEndPercent = ((tickUpper - visualStart) / visualWidth) * 100;
  const rangeWidthPercent = rangeEndPercent - rangeStartPercent;

  // Position of current tick marker
  const clampedTick = Math.max(visualStart, Math.min(visualEnd, currentTick));
  const tickPercent = ((clampedTick - visualStart) / visualWidth) * 100;

  return (
    <div className={cn('space-y-2', className)}>
      {/* Price labels */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{position.priceLower.toFixed(4)}</span>
        <span className="font-medium text-foreground">
          {status.currentPrice.toFixed(4)}
        </span>
        <span>{position.priceUpper.toFixed(4)}</span>
      </div>

      {/* Range bar */}
      <div className="relative h-6 w-full rounded-full bg-muted overflow-hidden">
        {/* Active range area */}
        <div
          className={cn(
            'absolute top-0 h-full rounded-full transition-colors',
            inRange ? 'bg-success/30' : 'bg-destructive/20'
          )}
          style={{
            left: `${rangeStartPercent}%`,
            width: `${rangeWidthPercent}%`,
          }}
        />

        {/* Range bounds */}
        <div
          className="absolute top-0 h-full w-0.5 bg-border"
          style={{ left: `${rangeStartPercent}%` }}
        />
        <div
          className="absolute top-0 h-full w-0.5 bg-border"
          style={{ left: `${rangeEndPercent}%` }}
        />

        {/* Current tick marker */}
        <div
          className={cn(
            'absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 transition-all',
            inRange
              ? 'bg-success border-success-foreground'
              : 'bg-destructive border-destructive-foreground'
          )}
          style={{
            left: `${tickPercent}%`,
            transform: 'translate(-50%, -50%)',
          }}
        />
      </div>

      {/* Status indicator */}
      <div className="flex items-center justify-center gap-2 text-xs">
        <div
          className={cn(
            'h-2 w-2 rounded-full',
            inRange ? 'bg-success' : 'bg-destructive'
          )}
        />
        <span className={cn(inRange ? 'text-success' : 'text-destructive')}>
          {inRange
            ? `In Range (${positionInRangePercent.toFixed(0)}%)`
            : `Out of Range (${direction === 'below' ? 'Below' : 'Above'})`}
        </span>
      </div>
    </div>
  );
}
