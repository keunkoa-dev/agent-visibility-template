'use client';

import { useReadContract } from 'wagmi';
import { UNISWAP_V3_POOL_ABI } from '@/lib/contracts/abis';
import { PoolState } from '@/lib/uniswap/types';
import { sqrtPriceX96ToPrice } from '@/lib/uniswap/tick-math';
import { useMemo } from 'react';

interface UsePoolStateOptions {
  poolAddress: `0x${string}`;
  decimals0?: number;
  decimals1?: number;
  enabled?: boolean;
}

export function usePoolState({ poolAddress, decimals0 = 6, decimals1 = 6, enabled = true }: UsePoolStateOptions) {
  const isValidAddress = poolAddress && poolAddress !== '0x0' && poolAddress !== '0x0000000000000000000000000000000000000000';

  const { data: slot0, isLoading: slot0Loading, refetch: refetchSlot0 } = useReadContract({
    address: poolAddress,
    abi: UNISWAP_V3_POOL_ABI,
    functionName: 'slot0',
    query: {
      enabled: enabled && isValidAddress,
      refetchInterval: 10000, // Refresh every 10 seconds
    },
  });

  const { data: liquidity, isLoading: liquidityLoading } = useReadContract({
    address: poolAddress,
    abi: UNISWAP_V3_POOL_ABI,
    functionName: 'liquidity',
    query: {
      enabled: enabled && isValidAddress,
    },
  });

  const poolState: PoolState | null = useMemo(() => {
    if (!slot0 || !isValidAddress) return null;

    const [sqrtPriceX96, tick] = slot0 as [bigint, number, number, number, number, number, boolean];

    return {
      sqrtPriceX96,
      tick,
      liquidity: liquidity || BigInt(0),
      token0: '0x0' as `0x${string}`, // Will be filled from position data
      token1: '0x0' as `0x${string}`,
      fee: 0,
    };
  }, [slot0, liquidity, isValidAddress]);

  const currentPrice = useMemo(() => {
    if (!poolState) return null;
    return sqrtPriceX96ToPrice(poolState.sqrtPriceX96, decimals0, decimals1);
  }, [poolState, decimals0, decimals1]);

  return {
    poolState,
    currentPrice,
    currentTick: poolState?.tick ?? null,
    isLoading: slot0Loading || liquidityLoading,
    refetch: refetchSlot0,
  };
}
