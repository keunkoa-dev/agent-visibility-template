import { Position } from './types';

export interface BatchRebalanceJob {
  jobId: string;
  positions: Position[];
  createdAt: number;
  scheduledFor: number;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  txHash?: string;
  error?: string;
}

export interface BatchMetrics {
  totalPositions: number;
  totalLiquidity: bigint;
  estimatedGasSavings: number; // percentage
  estimatedGasUnits: bigint;
  estimatedExecutionTimeMs: number;
}

// Batch queue for collecting rebalance jobs
class BatchRebalanceQueue {
  private queue: Map<string, Position[]> = new Map();
  private queueWindow = 30000; // 30 second window to batch
  private timer: NodeJS.Timeout | null = null;
  private minBatchSize = 3; // Minimum positions to trigger batch
  private onBatchReady: ((positions: Position[]) => Promise<void>) | null = null;

  addPosition(position: Position, callback?: (positions: Position[]) => Promise<void>) {
    const batchKey = `${position.token0}-${position.token1}`;
    
    if (!this.queue.has(batchKey)) {
      this.queue.set(batchKey, []);
    }
    
    const batch = this.queue.get(batchKey)!;
    batch.push(position);
    
    if (callback) {
      this.onBatchReady = callback;
    }
    
    // Check if batch is ready to execute
    if (batch.length >= this.minBatchSize) {
      this.executeBatch(batchKey);
    } else if (!this.timer) {
      // Wait for window to close or more positions to arrive
      this.timer = setTimeout(() => {
        if (batch.length > 1) {
          this.executeBatch(batchKey);
        }
        this.timer = null;
      }, this.queueWindow);
    }
  }

  private async executeBatch(batchKey: string) {
    const positions = this.queue.get(batchKey);
    if (!positions) return;
    
    this.queue.delete(batchKey);
    
    if (this.onBatchReady) {
      try {
        await this.onBatchReady(positions);
      } catch (error) {
        console.error('[v0] Batch execution failed:', error);
        // Re-queue on failure
        positions.forEach(pos => this.addPosition(pos, this.onBatchReady!));
      }
    }
  }

  getQueueStatus() {
    const totalPositions = Array.from(this.queue.values()).reduce((sum, batch) => sum + batch.length, 0);
    return {
      batches: this.queue.size,
      totalPositions,
      isActive: this.timer !== null,
    };
  }
}

// Global batch queue instance
const batchQueue = new BatchRebalanceQueue();

// Calculate metrics for batched rebalance
export function calculateBatchMetrics(positions: Position[]): BatchMetrics {
  if (positions.length === 0) {
    return {
      totalPositions: 0,
      totalLiquidity: BigInt(0),
      estimatedGasSavings: 0,
      estimatedGasUnits: BigInt(0),
      estimatedExecutionTimeMs: 0,
    };
  }

  // Base cost per position: 260k gas
  // Batched cost: ~130k per position (shared overhead)
  // Savings: (260k - 130k) / 260k = 50%
  
  const soloGasPerPosition = BigInt(260_000);
  const batchGasPerPosition = BigInt(130_000);
  
  const totalSoloGas = soloGasPerPosition * BigInt(positions.length);
  const totalBatchGas = batchGasPerPosition * BigInt(positions.length);
  const savingsPercent = ((Number(totalSoloGas) - Number(totalBatchGas)) / Number(totalSoloGas)) * 100;
  
  const totalLiquidity = positions.reduce(
    (sum, pos) => sum + pos.liquidity,
    BigInt(0)
  );
  
  // Execution time: base 120s + 30s per position (parallel processing reduces this)
  const executionTimeMs = 120_000 + positions.length * 15_000;
  
  return {
    totalPositions: positions.length,
    totalLiquidity,
    estimatedGasSavings: savingsPercent,
    estimatedGasUnits: totalBatchGas,
    estimatedExecutionTimeMs: executionTimeMs,
  };
}

// Build multicall for batched rebalance
export function buildBatchRebalanceMulticall(positions: Position[]) {
  // Structure calls in order:
  // 1. Multicall setup
  // 2. For each position: DecreaseLiquidity + Collect
  // 3. Approve tokens
  // 4. For each position: IncreaseLiquidity (new position)
  // 5. Cleanup
  
  const calls = [];
  
  // Group positions by token pair to optimize
  const positionsByPair = new Map<string, Position[]>();
  
  for (const pos of positions) {
    const pairKey = [pos.token0, pos.token1].sort().join('-');
    if (!positionsByPair.has(pairKey)) {
      positionsByPair.set(pairKey, []);
    }
    positionsByPair.get(pairKey)!.push(pos);
  }
  
  // Build calls per token pair
  for (const [pairKey, pairPositions] of positionsByPair) {
    // Decrease liquidity for all positions in pair
    for (const pos of pairPositions) {
      calls.push({
        target: 'NonfungiblePositionManager',
        function: 'decreaseLiquidity',
        params: {
          tokenId: pos.tokenId,
          liquidity: pos.liquidity,
          amount0Min: BigInt(0),
          amount1Min: BigInt(0),
          deadline: Math.floor(Date.now() / 1000) + 3600,
        },
      });
    }
    
    // Collect fees for all positions in pair
    for (const pos of pairPositions) {
      calls.push({
        target: 'NonfungiblePositionManager',
        function: 'collect',
        params: {
          tokenId: pos.tokenId,
          recipient: '0x0', // User address (filled at runtime)
          amount0Max: BigInt(2 ** 128 - 1),
          amount1Max: BigInt(2 ** 128 - 1),
        },
      });
    }
  }
  
  // Mint new positions
  for (const pos of positions) {
    calls.push({
      target: 'NonfungiblePositionManager',
      function: 'mint',
      params: {
        token0: pos.token0,
        token1: pos.token1,
        fee: pos.fee,
        tickLower: pos.tickLower,
        tickUpper: pos.tickUpper,
        amount0Desired: BigInt(0), // Calculated from collected amounts
        amount1Desired: BigInt(0),
        amount0Min: BigInt(0),
        amount1Min: BigInt(0),
        recipient: '0x0', // User address
        deadline: Math.floor(Date.now() / 1000) + 3600,
      },
    });
  }
  
  return calls;
}

// Schedule batch rebalance with time window
export function scheduleBatchRebalance(
  positions: Position[],
  delayMinutes: number = 0
): BatchRebalanceJob {
  const jobId = `batch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const scheduledFor = Date.now() + delayMinutes * 60000;
  
  return {
    jobId,
    positions,
    createdAt: Date.now(),
    scheduledFor,
    status: 'pending',
  };
}

// Estimate gas savings from batching
export function estimateGasSavings(
  numPositions: number,
  strategy: 'atomic' | 'lazy-batch' = 'lazy-batch'
): {
  soloGasUnits: bigint;
  batchGasUnits: bigint;
  savingsUnits: bigint;
  savingsPercent: number;
} {
  const soloGasPerPos = BigInt(260_000); // Atomic baseline
  const batchGasPerPos = strategy === 'lazy-batch' ? BigInt(130_000) : soloGasPerPos;
  
  const soloTotal = soloGasPerPos * BigInt(numPositions);
  const batchTotal = batchGasPerPos * BigInt(numPositions);
  const savings = soloTotal - batchTotal;
  const savingsPercent = (Number(savings) / Number(soloTotal)) * 100;
  
  return {
    soloGasUnits: soloTotal,
    batchGasUnits: batchTotal,
    savingsUnits: savings,
    savingsPercent,
  };
}

// Get queue instance
export function getBatchQueue() {
  return batchQueue;
}
