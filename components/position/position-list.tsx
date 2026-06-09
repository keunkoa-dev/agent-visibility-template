'use client';

import { Position } from '@/lib/uniswap/types';
import { PositionCard } from './position-card';
import { Spinner } from '@/components/ui/spinner';

interface PositionListProps {
  positions: Position[];
  isLoading: boolean;
  onRefetch?: () => void;
}

export function PositionList({ positions, isLoading, onRefetch }: PositionListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Spinner className="h-8 w-8" />
          <p>Loading positions...</p>
        </div>
      </div>
    );
  }

  if (positions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="rounded-full bg-muted p-4 mb-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-8 w-8 text-muted-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
        </div>
        <h3 className="font-semibold text-lg mb-1">No Positions Found</h3>
        <p className="text-muted-foreground text-sm max-w-sm">
          You don&apos;t have any Uniswap v3 liquidity positions on Base network. 
          Create a position on Uniswap to get started.
        </p>
        <a
          href="https://app.uniswap.org/add"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 text-sm text-primary hover:underline"
        >
          Create Position on Uniswap
        </a>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {positions.map((position) => (
        <PositionCard
          key={position.tokenId.toString()}
          position={position}
          onRefetch={onRefetch}
        />
      ))}
    </div>
  );
}
