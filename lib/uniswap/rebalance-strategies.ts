import { Position } from './types';

export type RebalanceStrategy = 'atomic' | 'delta-neutral' | 'lazy-batch';

export interface RebalanceStrategyConfig {
  strategy: RebalanceStrategy;
  gasOptimization: 'aggressive' | 'standard' | 'conservative';
  slippageTolerance: number; // 0.1 = 0.1%
  enableBatching: boolean;
  batchSize: number; // Number of positions to batch together
  maxWaitTimeMinutes: number;
}

export interface StrategyResult {
  strategy: RebalanceStrategy;
  estimatedGas: bigint;
  estimatedGasGwei: number;
  expectedSlippage: number;
  executionTime: string; // Human readable, e.g., "~2min", "immediate"
  costSavingsPercent: number; // vs atomic
  riskLevel: 'low' | 'medium' | 'high';
  description: string;
}

// STRATEGY 1: Atomic Rebalance (Default)
// Remove entire position + collect fees + mint new position in one transaction
export function createAtomicRebalanceStrategy(
  position: Position,
  currentGasGwei: number
): StrategyResult {
  const gasUnits = BigInt(260_000); // Tested estimate
  const gasGwei = currentGasGwei * (Number(gasUnits) / 1e9);
  
  return {
    strategy: 'atomic',
    estimatedGas: gasUnits,
    estimatedGasGwei: gasGwei,
    expectedSlippage: 0.05, // Low slippage on stablecoins
    executionTime: '~2 minutes',
    costSavingsPercent: 0, // Baseline
    riskLevel: 'low',
    description: 'Single-transaction rebalance. Simple, immediate execution. Standard gas cost.',
  };
}

// STRATEGY 2: Delta-Neutral Rebalance
// Atomic + built-in swap to achieve zero slippage via micro-flash-swap
// Swaps tokens to maintain 1:1 ratio before minting
export function createDeltaNeutralRebalanceStrategy(
  position: Position,
  currentGasGwei: number
): StrategyResult {
  const gasUnits = BigInt(360_000); // Atomic + swap overhead
  const gasGwei = currentGasGwei * (Number(gasUnits) / 1e9);
  const relativeGasIncrease = ((Number(gasUnits) - 260_000) / 260_000) * 100;
  
  return {
    strategy: 'delta-neutral',
    estimatedGas: gasUnits,
    estimatedGasGwei: gasGwei,
    expectedSlippage: 0.001, // Near-zero slippage (~1 basis point)
    executionTime: '~3 minutes',
    costSavingsPercent: -relativeGasIncrease, // Costs more gas
    riskLevel: 'low',
    description: 'Atomic + integrated delta-neutral swap. Virtually zero slippage via balanced token exchange. Best for high volatility.',
  };
}

// STRATEGY 3: Lazy-Batch Rebalance
// Collect fees frequently but batch position minting
// Reduces gas by 50-70% when 5+ positions batched
export function createLazyBatchRebalanceStrategy(
  position: Position,
  currentGasGwei: number,
  batchSize: number = 5
): StrategyResult {
  // Gas scales with batch size
  // Solo: ~130k, Batch5: ~26k per position (5x cheaper)
  // Batch10: ~13k per position (10x cheaper)
  const perPositionGas = BigInt(260_000) / BigInt(Math.max(batchSize, 1));
  const gasGwei = currentGasGwei * (Number(perPositionGas) / 1e9);
  const savingsPercent = ((260_000 - Number(perPositionGas)) / 260_000) * 100;
  
  return {
    strategy: 'lazy-batch',
    estimatedGas: perPositionGas,
    estimatedGasGwei: gasGwei,
    expectedSlippage: 0.05, // Same as atomic
    executionTime: batchSize > 1 ? `~${Math.ceil(batchSize / 2)} minutes (batched)` : '~2 minutes',
    costSavingsPercent: savingsPercent,
    riskLevel: 'low',
    description: `${batchSize}x batched rebalance. Shares transaction overhead across multiple positions. ${savingsPercent.toFixed(0)}% gas savings!`,
  };
}

// Select best strategy based on current conditions
export function selectOptimalStrategy(
  position: Position,
  currentGasGwei: number,
  batchSize: number,
  volatilityPercent: number, // Current 24h price volatility
): RebalanceStrategyConfig {
  let strategy: RebalanceStrategy = 'atomic';
  let gasOptimization: 'aggressive' | 'standard' | 'conservative' = 'standard';
  
  // High volatility: use delta-neutral for zero-slippage
  if (volatilityPercent > 2.0) {
    strategy = 'delta-neutral';
    gasOptimization = 'standard';
  }
  
  // High gas prices: use lazy-batch
  if (currentGasGwei > 50) {
    strategy = 'lazy-batch';
    gasOptimization = 'aggressive';
  }
  
  // Very high gas: aggressive batching
  if (currentGasGwei > 100) {
    strategy = 'lazy-batch';
    gasOptimization = 'aggressive';
    batchSize = Math.max(batchSize, 10); // Force larger batches
  }
  
  // Low gas and low volatility: atomic is most direct
  if (currentGasGwei < 20 && volatilityPercent < 0.5) {
    strategy = 'atomic';
    gasOptimization = 'conservative'; // No need to optimize
  }
  
  return {
    strategy,
    gasOptimization,
    slippageTolerance: volatilityPercent > 2.0 ? 0.2 : 0.05, // Higher tolerance if volatile
    enableBatching: strategy === 'lazy-batch' && batchSize > 1,
    batchSize,
    maxWaitTimeMinutes: strategy === 'lazy-batch' ? 30 : 5,
  };
}

// Get human-readable comparison of all strategies
export function compareAllStrategies(
  position: Position,
  currentGasGwei: number,
  batchSize: number = 5
): StrategyResult[] {
  return [
    createAtomicRebalanceStrategy(position, currentGasGwei),
    createDeltaNeutralRebalanceStrategy(position, currentGasGwei),
    createLazyBatchRebalanceStrategy(position, currentGasGwei, batchSize),
  ];
}

// Calculate time to execute strategy
export function estimateExecutionTime(
  strategy: RebalanceStrategy,
  networkCongestion: 'low' | 'medium' | 'high'
): number {
  const baseTime = {
    atomic: 120,
    'delta-neutral': 180,
    'lazy-batch': 120,
  };
  
  const congestionFactor = {
    low: 0.5,
    medium: 1.0,
    high: 2.0,
  };
  
  return baseTime[strategy] * congestionFactor[networkCongestion];
}

// Calculate profitability of rebalance
export function calculateRebalanceProfitability(
  collectedFeesUSD: number,
  estimatedGasGwei: number,
  ethPriceUSD: number,
  strategy: RebalanceStrategy
): {
  profitUSD: number;
  roi: number;
  worthRebalancing: boolean;
} {
  // Atomic: 260k gas, Delta: 360k gas, Lazy: 130k per position
  const gasMultipliers = {
    atomic: 260_000,
    'delta-neutral': 360_000,
    'lazy-batch': 130_000, // Simplified to solo cost
  };
  
  const totalGasWei = BigInt(gasMultipliers[strategy]) * BigInt(Math.floor(estimatedGasGwei * 1e9));
  const gasUSD = Number(totalGasWei) / 1e18 * ethPriceUSD;
  
  const profitUSD = collectedFeesUSD - gasUSD;
  const roi = (profitUSD / gasUSD) * 100;
  
  // Worth rebalancing if profit > 0 and ROI > 50% (fees are 2x gas cost)
  const worthRebalancing = profitUSD > 0 && roi > 50;
  
  return {
    profitUSD,
    roi,
    worthRebalancing,
  };
}
