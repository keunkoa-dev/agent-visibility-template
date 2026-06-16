'use client';

import { useMemo } from 'react';
import { Position, PositionStatus, RangeConfig, DEFAULT_RANGE_CONFIG } from '@/lib/uniswap/types';
import { getRangeConfig } from '@/lib/uniswap/storage';
import { usePoolState } from './use-pool-state';
import {
  isTickInRange,
  getTickDistanceFromRange,
  getPositionInRangePercent,
  tickToPrice,
  priceToTick,
} from '@/lib/uniswap/tick-math';

interface UsePositionStatusOptions {
  position: Position;
  customConfig?: RangeConfig;
}

export function usePositionStatus({ position, customConfig }: UsePositionStatusOptions) {
  const { poolState, currentPrice, currentTick, isLoading } = usePoolState({
    poolAddress: position.poolAddress,
    decimals0: position.token0Decimals,
    decimals1: position.token1Decimals,
  });

  const config = useMemo(() => {
    if (customConfig) return customConfig;
    const saved = getRangeConfig(position.tokenId.toString());
    return saved || { ...DEFAULT_RANGE_CONFIG, positionId: position.tokenId.toString() };
  }, [customConfig, position.tokenId]);

  const status: PositionStatus | null = useMemo(() => {
    if (currentTick === null) return null;

    const inRange = isTickInRange(currentTick, position.tickLower, position.tickUpper);
    const { direction } = getTickDistanceFromRange(currentTick, position.tickLower, position.tickUpper);
    const positionInRangePercent = getPositionInRangePercent(currentTick, position.tickLower, position.tickUpper);

    // Calculate if rebalance is needed based on config
    // Only trigger rebalance if price has moved beyond the configured margin
    const marginTicks = Math.abs(priceToTick(1 + config.rebalanceMargin) - priceToTick(1));
    const lowerWithMargin = position.tickLower - marginTicks;
    const upperWithMargin = position.tickUpper + marginTicks;

    const needsRebalance =
      config.autoRebalance &&
      !inRange &&
      (currentTick < lowerWithMargin || currentTick > upperWithMargin);

    // Check minimum interval
    const now = Date.now() / 1000;
    const canRebalance =
      !config.lastRebalanceTimestamp ||
      now - config.lastRebalanceTimestamp > config.minRebalanceIntervalSeconds;

    return {
      inRange,
      currentTick,
      currentPrice: currentPrice || tickToPrice(currentTick),
      positionInRangePercent,
      needsRebalance: needsRebalance && canRebalance,
      direction,
    };
  }, [currentTick, currentPrice, position, config]);

  return {
    status,
    config,
    poolState,
    isLoading,
  };
}
