'use client';

import { useReadContracts, useReadContract, useAccount } from 'wagmi';
import { UNISWAP_V3_ADDRESSES, getTickSpacing } from '@/lib/contracts/addresses';
import { NONFUNGIBLE_POSITION_MANAGER_ABI, UNISWAP_V3_FACTORY_ABI } from '@/lib/contracts/abis';
import { Position, PositionData, getTokenMetadata } from '@/lib/uniswap/types';
import { tickToPrice } from '@/lib/uniswap/tick-math';
import { useMemo } from 'react';

const positionManagerAddress = UNISWAP_V3_ADDRESSES.base.nonfungiblePositionManager;
const factoryAddress = UNISWAP_V3_ADDRESSES.base.factory;

export function usePositions() {
  const { address } = useAccount();

  // Get number of positions owned
  const { data: balance, isLoading: balanceLoading, refetch: refetchBalance } = useReadContract({
    address: positionManagerAddress,
    abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
    },
  });

  // Get all token IDs
  const tokenIdCalls = useMemo(() => {
    if (!address || !balance) return [];
    const count = Number(balance);
    return Array.from({ length: count }, (_, i) => ({
      address: positionManagerAddress,
      abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
      functionName: 'tokenOfOwnerByIndex' as const,
      args: [address, BigInt(i)] as const,
    }));
  }, [address, balance]);

  const { data: tokenIds, isLoading: tokenIdsLoading } = useReadContracts({
    contracts: tokenIdCalls,
    query: {
      enabled: tokenIdCalls.length > 0,
    },
  });

  // Get position data for each token ID
  const positionCalls = useMemo(() => {
    if (!tokenIds) return [];
    return tokenIds
      .filter((result) => result.status === 'success' && result.result !== undefined)
      .map((result) => ({
        address: positionManagerAddress,
        abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
        functionName: 'positions' as const,
        args: [result.result as bigint] as const,
      }));
  }, [tokenIds]);

  const { data: positionsData, isLoading: positionsLoading, refetch: refetchPositions } = useReadContracts({
    contracts: positionCalls,
    query: {
      enabled: positionCalls.length > 0,
    },
  });

  // Get pool addresses for each position
  const poolCalls = useMemo(() => {
    if (!positionsData) return [];
    return positionsData
      .filter((result) => result.status === 'success' && result.result !== undefined)
      .map((result) => {
        const [, , token0, token1, fee] = result.result as [
          bigint,
          string,
          `0x${string}`,
          `0x${string}`,
          number,
          number,
          number,
          bigint,
          bigint,
          bigint,
          bigint,
          bigint
        ];
        return {
          address: factoryAddress,
          abi: UNISWAP_V3_FACTORY_ABI,
          functionName: 'getPool' as const,
          args: [token0, token1, fee] as const,
        };
      });
  }, [positionsData]);

  const { data: poolAddresses, isLoading: poolsLoading } = useReadContracts({
    contracts: poolCalls,
    query: {
      enabled: poolCalls.length > 0,
    },
  });

  // Combine all data into Position objects
  const positions: Position[] = useMemo(() => {
    if (!tokenIds || !positionsData || !poolAddresses) return [];

    const validTokenIds = tokenIds
      .filter((result) => result.status === 'success')
      .map((result) => result.result as bigint);

    return positionsData
      .map((result, index) => {
        if (result.status !== 'success' || !result.result) return null;

        const [, , token0, token1, fee, tickLower, tickUpper, liquidity, , , tokensOwed0, tokensOwed1] =
          result.result as [
            bigint,
            string,
            `0x${string}`,
            `0x${string}`,
            number,
            number,
            number,
            bigint,
            bigint,
            bigint,
            bigint,
            bigint
          ];

        // Skip positions with zero liquidity (closed positions)
        if (liquidity === BigInt(0)) return null;

        const poolResult = poolAddresses[index];
        const poolAddress =
          poolResult?.status === 'success' ? (poolResult.result as `0x${string}`) : ('0x0' as `0x${string}`);

        const token0Meta = getTokenMetadata(token0);
        const token1Meta = getTokenMetadata(token1);

        const position: Position = {
          tokenId: validTokenIds[index],
          token0,
          token1,
          fee: fee as 100 | 500 | 3000 | 10000,
          tickLower,
          tickUpper,
          liquidity,
          tokensOwed0,
          tokensOwed1,
          poolAddress,
          token0Symbol: token0Meta.symbol,
          token1Symbol: token1Meta.symbol,
          token0Decimals: token0Meta.decimals,
          token1Decimals: token1Meta.decimals,
          priceLower: tickToPrice(tickLower),
          priceUpper: tickToPrice(tickUpper),
        };

        return position;
      })
      .filter((p): p is Position => p !== null);
  }, [tokenIds, positionsData, poolAddresses]);

  const isLoading = balanceLoading || tokenIdsLoading || positionsLoading || poolsLoading;

  const refetch = async () => {
    await refetchBalance();
    await refetchPositions();
  };

  return {
    positions,
    isLoading,
    positionCount: balance ? Number(balance) : 0,
    refetch,
  };
}
