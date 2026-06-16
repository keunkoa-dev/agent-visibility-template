'use client';

import { cn } from '@/lib/utils';

interface PositionStatusBadgeProps {
  inRange: boolean;
  direction?: 'below' | 'above' | 'in-range';
  needsRebalance?: boolean;
  className?: string;
}

export function PositionStatusBadge({
  inRange,
  direction = 'in-range',
  needsRebalance = false,
  className,
}: PositionStatusBadgeProps) {
  if (needsRebalance) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
          'bg-warning/20 text-warning',
          className
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-warning animate-pulse" />
        Rebalance Needed
      </span>
    );
  }

  if (inRange) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
          'bg-success/20 text-success',
          className
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
        In Range
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        'bg-destructive/20 text-destructive',
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
      Out of Range {direction !== 'in-range' && `(${direction === 'below' ? 'Below' : 'Above'})`}
    </span>
  );
}
