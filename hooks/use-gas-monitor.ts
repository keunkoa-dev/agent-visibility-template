'use client';

import { useCallback, useState, useEffect } from 'react';
import { fetchGasPrice, getGasMetrics, GasMetrics, predictBestRebalanceTime } from '@/lib/uniswap/gas-optimizer';

export interface GasMonitorState {
  currentGasGwei: number;
  averageGasGwei: number;
  trend: 'rising' | 'stable' | 'falling';
  isLowGasPeriod: boolean;
  recommendedWaitTime: number | null; // Seconds to wait for better gas
  nextCheckIn: number; // Seconds until next refresh
  lastUpdated: number;
  loading: boolean;
}

const initialState: GasMonitorState = {
  currentGasGwei: 2,
  averageGasGwei: 2,
  trend: 'stable',
  isLowGasPeriod: true,
  recommendedWaitTime: null,
  nextCheckIn: 30,
  lastUpdated: Date.now(),
  loading: true,
};

export function useGasMonitor(autoRefreshSeconds: number = 30) {
  const [state, setState] = useState<GasMonitorState>(initialState);

  // Fetch and analyze gas prices
  const updateGasMetrics = useCallback(async () => {
    try {
      const gasPrice = await fetchGasPrice();
      const metrics = await getGasMetrics();
      
      const currentGwei = Number(gasPrice.maxFeePerGas) / 1e9;
      
      // Determine if this is a low gas period
      const isLow = currentGwei < metrics.average24h * 0.8;
      
      // Predict next best rebalance time
      const prediction = predictBestRebalanceTime(metrics);
      const waitTime = prediction
        ? Math.floor((prediction.timestamp - Date.now()) / 1000)
        : null;
      
      setState(prev => ({
        ...prev,
        currentGasGwei: currentGwei,
        averageGasGwei: metrics.average24h,
        trend: metrics.trend,
        isLowGasPeriod: isLow,
        recommendedWaitTime: waitTime && waitTime > 0 ? waitTime : null,
        lastUpdated: Date.now(),
        loading: false,
      }));
    } catch (error) {
      console.error('[v0] Gas metrics update failed:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, []);

  // Set up auto-refresh
  useEffect(() => {
    updateGasMetrics();
    
    const interval = setInterval(() => {
      updateGasMetrics();
    }, autoRefreshSeconds * 1000);
    
    return () => clearInterval(interval);
  }, [updateGasMetrics, autoRefreshSeconds]);

  // Calculate time until next update
  useEffect(() => {
    const interval = setInterval(() => {
      setState(prev => ({
        ...prev,
        nextCheckIn: Math.max(0, autoRefreshSeconds - Math.floor((Date.now() - prev.lastUpdated) / 1000)),
      }));
    }, 1000);
    
    return () => clearInterval(interval);
  }, [autoRefreshSeconds]);

  // Get gas recommendation for display
  const getRecommendation = useCallback((): string => {
    const { currentGasGwei, averageGasGwei, trend } = state;
    
    if (currentGasGwei > averageGasGwei * 2) {
      return 'Gas very high - wait for better rates';
    }
    if (currentGasGwei > averageGasGwei * 1.5) {
      return 'Gas elevated - consider waiting';
    }
    if (currentGasGwei < averageGasGwei * 0.7) {
      return 'Great gas prices - rebalance now!';
    }
    if (trend === 'falling') {
      return 'Gas trending down - rebalance soon';
    }
    
    return 'Normal gas prices - safe to rebalance';
  }, [state]);

  return {
    ...state,
    refresh: updateGasMetrics,
    getRecommendation,
  };
}
