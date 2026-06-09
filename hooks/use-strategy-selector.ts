'use client';

import { useCallback, useState, useMemo } from 'react';
import {
  RebalanceStrategy,
  RebalanceStrategyConfig,
  compareAllStrategies,
  selectOptimalStrategy,
  StrategyResult,
  calculateRebalanceProfitability,
} from '@/lib/uniswap/rebalance-strategies';
import { Position } from '@/lib/uniswap/types';

export interface StrategyPreference {
  preferredStrategy: RebalanceStrategy;
  autoSelect: boolean;
  volatilityThreshold: number; // Switch to delta-neutral above this
  gasPriceThreshold: number; // Gwei - switch to lazy-batch above this
  minProfitUSD: number; // Only rebalance if profit exceeds this
  enableBatching: boolean;
}

export interface StrategyAnalysis {
  available: StrategyResult[];
  recommended: StrategyResult;
  profitability: {
    collectedFeesUSD: number;
    estimatedGasUSD: number;
    profitUSD: number;
    roi: number;
    worthRebalancing: boolean;
  };
}

export function useStrategySelector(ethPriceUSD: number = 2500) {
  const [preferences, setPreferences] = useState<StrategyPreference>({
    preferredStrategy: 'atomic',
    autoSelect: true,
    volatilityThreshold: 2.0,
    gasPriceThreshold: 50,
    minProfitUSD: 5,
    enableBatching: true,
  });

  // Analyze and recommend strategy
  const analyzeStrategy = useCallback(
    (
      position: Position,
      currentGasGwei: number,
      volatilityPercent: number,
      collectedFeesUSD: number
    ): StrategyAnalysis => {
      // Get all strategies
      const available = compareAllStrategies(position, currentGasGwei, 5);
      
      // Auto-select if enabled
      let recommended = available[0]; // Default to atomic
      
      if (preferences.autoSelect) {
        const config = selectOptimalStrategy(
          position,
          currentGasGwei,
          5,
          volatilityPercent
        );
        recommended = available.find(s => s.strategy === config.strategy) || available[0];
      } else {
        recommended = available.find(s => s.strategy === preferences.preferredStrategy) || available[0];
      }
      
      // Calculate profitability
      const estimatedGasGwei = recommended.estimatedGasGwei;
      const profitability = calculateRebalanceProfitability(
        collectedFeesUSD,
        estimatedGasGwei,
        ethPriceUSD,
        recommended.strategy
      );
      
      return {
        available,
        recommended,
        profitability: {
          collectedFeesUSD,
          estimatedGasUSD: profitability.roi > 0 ? (collectedFeesUSD - profitability.profitUSD) : 0,
          profitUSD: profitability.profitUSD,
          roi: profitability.roi,
          worthRebalancing: profitability.worthRebalancing && profitability.profitUSD > preferences.minProfitUSD,
        },
      };
    },
    [preferences, ethPriceUSD]
  );

  // Get strategy tips for user
  const getStrategyTips = useCallback((analysis: StrategyAnalysis): string[] => {
    const tips: string[] = [];
    const rec = analysis.recommended;
    
    switch (rec.strategy) {
      case 'atomic':
        tips.push('Atomic rebalance: Fast, single transaction');
        tips.push('Best when gas prices are low (<20 Gwei)');
        break;
        
      case 'delta-neutral':
        tips.push('Delta-neutral: Virtually zero slippage');
        tips.push('Ideal during high volatility periods');
        tips.push('Slightly higher gas cost but maximum safety');
        break;
        
      case 'lazy-batch':
        tips.push('Lazy-batch: 50-70% cheaper via position batching');
        tips.push(`Batches 5 positions together (savings: ${rec.costSavingsPercent.toFixed(0)}%)`);
        tips.push('Great for frequent rebalancing');
        break;
    }
    
    if (!analysis.profitability.worthRebalancing) {
      tips.push('⚠️ Current fees don\'t justify gas costs');
      tips.push('Wait for more fee accumulation or lower gas');
    }
    
    return tips;
  }, []);

  // Switch to different strategy
  const switchStrategy = useCallback((strategy: RebalanceStrategy) => {
    setPreferences(prev => ({
      ...prev,
      preferredStrategy: strategy,
      autoSelect: false,
    }));
  }, []);

  // Toggle auto-selection
  const toggleAutoSelect = useCallback(() => {
    setPreferences(prev => ({
      ...prev,
      autoSelect: !prev.autoSelect,
    }));
  }, []);

  // Update preferences
  const updatePreferences = useCallback((updates: Partial<StrategyPreference>) => {
    setPreferences(prev => ({ ...prev, ...updates }));
  }, []);

  return {
    preferences,
    analyzeStrategy,
    getStrategyTips,
    switchStrategy,
    toggleAutoSelect,
    updatePreferences,
  };
}
