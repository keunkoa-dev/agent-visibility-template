'use client';

import { useCallback, useState, useEffect } from 'react';
import { Position, RangeConfig } from '@/lib/uniswap/types';
import {
  estimateRebalanceGas,
  fetchGasPrice,
  isRebalanceWorthGas,
  GasEstimate,
} from '@/lib/uniswap/gas-optimizer';
import {
  calculateSlippageProtection,
  setupZeroSlippageSwap,
  retryWithExponentialBackoff,
  SlippageConfig,
  SlippageProtection,
} from '@/lib/uniswap/slippage-calculator';
import {
  RebalanceStrategy,
  RebalanceStrategyConfig,
  compareAllStrategies,
  selectOptimalStrategy,
  StrategyResult,
} from '@/lib/uniswap/rebalance-strategies';

export interface SmartRebalanceState {
  position: Position | null;
  strategy: RebalanceStrategy;
  gasEstimate: GasEstimate | null;
  slippageProtection: SlippageProtection | null;
  isExecuting: boolean;
  step: string;
  error: string | null;
  allStrategies: StrategyResult[];
  selectedStrategy: StrategyResult | null;
}

const initialState: SmartRebalanceState = {
  position: null,
  strategy: 'atomic',
  gasEstimate: null,
  slippageProtection: null,
  isExecuting: false,
  step: '',
  error: null,
  allStrategies: [],
  selectedStrategy: null,
};

export function useSmartRebalance() {
  const [state, setState] = useState<SmartRebalanceState>(initialState);

  // Analyze position and recommend optimal strategy
  const analyzePosition = useCallback(
    async (position: Position, config: RangeConfig) => {
      try {
        setState(prev => ({ ...prev, step: 'Fetching gas prices...', error: null }));
        
        const gasPrice = await fetchGasPrice();
        const gasEstimate = await estimateRebalanceGas(position, {} as any, gasPrice.maxFeePerGas);
        
        setState(prev => ({ ...prev, gasEstimate, step: 'Calculating slippage...' }));
        
        // Mock slippage config
        const slippageConfig: SlippageConfig = {
          maxSlippagePercent: 0.05,
          useTWAP: true,
          twapPeriodSeconds: 60,
          dynamicSlippage: true,
        };
        
        const slippageProtection = calculateSlippageProtection(
          position.liquidity,
          position.liquidity,
          1.0,
          slippageConfig
        );
        
        setState(prev => ({ ...prev, slippageProtection, step: 'Selecting optimal strategy...' }));
        
        // Compare all strategies
        const allStrategies = compareAllStrategies(position, Number(gasPrice.maxFeePerGas) / 1e9, 5);
        const optimalStrategy = selectOptimalStrategy(position, Number(gasPrice.maxFeePerGas) / 1e9, 5, 0.1);
        const selected = allStrategies.find(s => s.strategy === optimalStrategy.strategy);
        
        setState(prev => ({
          ...prev,
          position,
          strategy: optimalStrategy.strategy,
          allStrategies,
          selectedStrategy: selected || null,
          step: 'Ready',
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Analysis failed';
        setState(prev => ({ ...prev, error: message, step: 'Error' }));
      }
    },
    []
  );

  // Execute rebalance with selected strategy
  const executeRebalance = useCallback(
    async (
      position: Position,
      config: RangeConfig,
      strategy: RebalanceStrategy = 'atomic'
    ) => {
      try {
        setState(prev => ({ ...prev, isExecuting: true, step: 'Validating...', error: null }));
        
        // Step 1: Validate slippage protection
        setState(prev => ({ ...prev, step: 'Validating slippage...' }));
        if (state.slippageProtection && !state.slippageProtection.isProtected) {
          throw new Error('Slippage tolerance exceeded');
        }
        
        // Step 2: Strategy-specific logic
        setState(prev => ({ ...prev, step: `Executing ${strategy} rebalance...` }));
        
        switch (strategy) {
          case 'atomic':
            await retryWithExponentialBackoff(
              () => executeAtomicRebalance(position, config),
              3,
              1000
            );
            break;
            
          case 'delta-neutral':
            setState(prev => ({ ...prev, step: 'Setting up delta-neutral swap...' }));
            const swap = setupZeroSlippageSwap(position.liquidity, position.liquidity, 1.0);
            if (swap) {
              setState(prev => ({ ...prev, step: 'Executing swap...' }));
              // Execute swap logic here
            }
            await retryWithExponentialBackoff(
              () => executeAtomicRebalance(position, config),
              3,
              1000
            );
            break;
            
          case 'lazy-batch':
            setState(prev => ({ ...prev, step: 'Queuing for batch execution...' }));
            // Batch logic handled separately
            break;
        }
        
        setState(prev => ({
          ...prev,
          isExecuting: false,
          step: 'Rebalance complete',
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Rebalance failed';
        setState(prev => ({
          ...prev,
          isExecuting: false,
          error: message,
          step: 'Error',
        }));
        throw error;
      }
    },
    [state.slippageProtection]
  );

  return {
    ...state,
    analyzePosition,
    executeRebalance,
    reset: () => setState(initialState),
  };
}

// Helper to execute atomic rebalance
async function executeAtomicRebalance(
  position: Position,
  config: RangeConfig
): Promise<void> {
  // In production: Build and execute Uniswap v3 calls
  // 1. DecreaseLiquidity
  // 2. Collect fees
  // 3. Mint new position
  console.log('[v0] Executing atomic rebalance for position', position.tokenId);
  
  // Simulate transaction
  return new Promise(resolve => setTimeout(resolve, 2000));
}
