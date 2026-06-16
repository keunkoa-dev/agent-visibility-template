'use client';

import { useState, useCallback } from 'react';
import { Position } from '@/lib/uniswap/types';

export interface RebalanceSimulation {
  estimatedGasUnits: number;
  estimatedGasCostUSD: number;
  estimatedGasGwei: string;
  currentGasPrice: bigint;
  profitabilityScore: number; // 0-100, higher = more profitable
  warnings: string[];
}

export function useRebalanceSimulation() {
  const [simulation, setSimulation] = useState<RebalanceSimulation | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const simulate = useCallback(async (position: Position, uncollectedFeesUSD: number) => {
    setIsSimulating(true);
    try {
      // Simulate gas cost estimation
      // Base gas: ~200k for decreaseLiquidity + collect
      const baseGasUnits = 200000;
      
      // Additional gas based on liquidity complexity
      const complexityMultiplier = Math.log(Number(position.liquidity) / 1e18 + 1);
      const estimatedGasUnits = Math.ceil(baseGasUnits * (1 + complexityMultiplier * 0.1));

      // Get current gas price estimate (in production, fetch from base)
      const currentGasPrice = BigInt('100000000'); // 0.1 Gwei fallback
      const gasCostWei = BigInt(estimatedGasUnits) * currentGasPrice;
      const gasCostETH = Number(gasCostWei) / 1e18;
      
      // Estimate ETH/USD at ~2500 (adjust based on market)
      const ethPrice = 2500;
      const gasCostUSD = gasCostETH * ethPrice;

      // Calculate profitability
      const profitMargin = uncollectedFeesUSD - gasCostUSD;
      const profitabilityScore = Math.max(
        0,
        Math.min(100, (profitMargin / Math.max(1, uncollectedFeesUSD)) * 100)
      );

      const warnings: string[] = [];
      if (gasCostUSD > uncollectedFeesUSD * 0.5) {
        warnings.push('Gas costs are high relative to uncollected fees');
      }
      if (estimatedGasUnits > 400000) {
        warnings.push('Estimated gas usage is high - transaction may fail');
      }

      const result: RebalanceSimulation = {
        estimatedGasUnits,
        estimatedGasCostUSD: Math.round(gasCostUSD * 100) / 100,
        estimatedGasGwei: (Number(currentGasPrice) / 1e9).toFixed(2),
        currentGasPrice,
        profitabilityScore: Math.round(profitabilityScore),
        warnings,
      };

      setSimulation(result);
      return result;
    } finally {
      setIsSimulating(false);
    }
  }, []);

  const reset = useCallback(() => {
    setSimulation(null);
  }, []);

  return {
    simulate,
    reset,
    simulation,
    isSimulating,
  };
}
