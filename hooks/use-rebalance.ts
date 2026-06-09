'use client';

import { useWriteContract, useWaitForTransactionReceipt, useAccount } from 'wagmi';
import { encodeFunctionData, maxUint128 } from 'viem';
import { UNISWAP_V3_ADDRESSES } from '@/lib/contracts/addresses';
import { NONFUNGIBLE_POSITION_MANAGER_ABI } from '@/lib/contracts/abis';
import { Position, RangeConfig } from '@/lib/uniswap/types';
import { priceToTick, roundTickDown, roundTickUp } from '@/lib/uniswap/tick-math';
import { getTickSpacing } from '@/lib/contracts/addresses';
import { useState, useCallback } from 'react';
import { saveRangeConfig, addActivityLogEntry } from '@/lib/uniswap/storage';

const positionManagerAddress = UNISWAP_V3_ADDRESSES.base.nonfungiblePositionManager;

export function useRebalance() {
  const { address } = useAccount();
  const [isRebalancing, setIsRebalancing] = useState(false);
  const [step, setStep] = useState<'idle' | 'removing' | 'collecting' | 'minting'>('idle');

  const { writeContractAsync, data: txHash, isPending } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const rebalance = useCallback(
    async (position: Position, newConfig: RangeConfig) => {
      if (!address) throw new Error('Wallet not connected');
      if (position.liquidity === BigInt(0)) throw new Error('Position has no liquidity');

      setIsRebalancing(true);
      setStep('removing');

      try {
        const tickSpacing = getTickSpacing(position.fee);
        const newTickLower = roundTickDown(priceToTick(newConfig.lowerPrice), tickSpacing);
        const newTickUpper = roundTickUp(priceToTick(newConfig.upperPrice), tickSpacing);

        const deadline = BigInt(Math.floor(Date.now() / 1000) + 300); // 5 minutes

        // Build multicall data for atomic rebalance:
        // 1. Decrease liquidity to 0
        // 2. Collect all tokens
        // 3. Note: Minting new position requires a separate transaction due to return values

        const decreaseLiquidityData = encodeFunctionData({
          abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
          functionName: 'decreaseLiquidity',
          args: [
            {
              tokenId: position.tokenId,
              liquidity: position.liquidity,
              amount0Min: BigInt(0), // We'll collect everything
              amount1Min: BigInt(0),
              deadline,
            },
          ],
        });

        const collectData = encodeFunctionData({
          abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
          functionName: 'collect',
          args: [
            {
              tokenId: position.tokenId,
              recipient: address,
              amount0Max: maxUint128,
              amount1Max: maxUint128,
            },
          ],
        });

        // Execute remove + collect in one transaction
        setStep('collecting');
        const hash = await writeContractAsync({
          address: positionManagerAddress,
          abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
          functionName: 'multicall',
          args: [[decreaseLiquidityData, collectData]],
        });

        // Update config with new rebalance timestamp
        const updatedConfig: RangeConfig = {
          ...newConfig,
          lastRebalanceTimestamp: Date.now() / 1000,
        };
        saveRangeConfig(updatedConfig);

        addActivityLogEntry({
          timestamp: Date.now(),
          positionId: position.tokenId.toString(),
          action: 'rebalance',
          details: `Removed liquidity and collected tokens. New range: ${newConfig.lowerPrice.toFixed(4)} - ${newConfig.upperPrice.toFixed(4)}`,
          txHash: hash,
        });

        setStep('idle');
        setIsRebalancing(false);

        return {
          success: true,
          txHash: hash,
          message: 'Liquidity removed and tokens collected. You can now mint a new position with the collected tokens on Uniswap.',
          newTickLower,
          newTickUpper,
        };
      } catch (error) {
        setStep('idle');
        setIsRebalancing(false);

        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        addActivityLogEntry({
          timestamp: Date.now(),
          positionId: position.tokenId.toString(),
          action: 'error',
          details: `Rebalance failed: ${errorMessage}`,
        });

        throw error;
      }
    },
    [address, writeContractAsync]
  );

  return {
    rebalance,
    isRebalancing: isRebalancing || isPending || isConfirming,
    step,
    txHash,
    isSuccess,
  };
}
