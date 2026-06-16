'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useAccount } from 'wagmi';
import { usePositions } from './use-positions';
import { getRangeConfigs, getGlobalSettings, addActivityLogEntry } from '@/lib/uniswap/storage';
import { useToast } from '@/hooks/use-toast';

interface MonitorResult {
  positionId: string;
  inRange: boolean;
  needsRebalance: boolean;
  currentTick: number;
  currentPrice: number;
  reason?: string;
}

interface MonitorResponse {
  actionRequired: boolean;
  positionsRequiringAction: string[];
  results: MonitorResult[];
}

export function useMonitorAgent() {
  const { address, isConnected } = useAccount();
  const { positions, isLoading } = usePositions();
  const { toast } = useToast();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastCheck, setLastCheck] = useState<number | null>(null);

  const checkPositions = useCallback(async () => {
    if (!isConnected || !address || positions.length === 0) return;

    const globalSettings = getGlobalSettings();
    if (!globalSettings.autoRebalanceEnabled) return;

    const rangeConfigs = getRangeConfigs();

    // Build position configs for the API
    const positionConfigs = positions
      .map((position) => {
        const config = rangeConfigs.find((c) => c.positionId === position.tokenId.toString());
        if (!config || !config.autoRebalance) return null;

        return {
          positionId: position.tokenId.toString(),
          poolAddress: position.poolAddress,
          tickLower: position.tickLower,
          tickUpper: position.tickUpper,
          lowerPrice: config.lowerPrice,
          upperPrice: config.upperPrice,
          rebalanceMargin: config.rebalanceMargin,
          autoRebalance: config.autoRebalance,
          minRebalanceIntervalSeconds: config.minRebalanceIntervalSeconds,
          lastRebalanceTimestamp: config.lastRebalanceTimestamp,
        };
      })
      .filter((p) => p !== null);

    if (positionConfigs.length === 0) return;

    try {
      const response = await fetch('/api/monitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ positions: positionConfigs }),
      });

      if (!response.ok) throw new Error('Monitor request failed');

      const data: MonitorResponse = await response.json();
      setLastCheck(Date.now());

      // Log check
      addActivityLogEntry({
        timestamp: Date.now(),
        positionId: 'all',
        action: 'check',
        details: `Checked ${positionConfigs.length} positions. ${data.positionsRequiringAction.length} need attention.`,
      });

      // Notify if action required
      if (data.actionRequired && data.positionsRequiringAction.length > 0) {
        toast({
          title: 'Rebalance Required',
          description: `${data.positionsRequiringAction.length} position(s) need rebalancing. Check your positions.`,
          variant: 'default',
        });
      }

      return data;
    } catch (error) {
      console.error('Monitor check failed:', error);
      addActivityLogEntry({
        timestamp: Date.now(),
        positionId: 'all',
        action: 'error',
        details: `Monitor check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }, [isConnected, address, positions, toast]);

  // Start/stop monitoring based on connection and settings
  useEffect(() => {
    if (!isConnected || isLoading) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setIsMonitoring(false);
      return;
    }

    const globalSettings = getGlobalSettings();
    if (!globalSettings.autoRebalanceEnabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setIsMonitoring(false);
      return;
    }

    // Initial check
    checkPositions();

    // Set up interval
    const intervalMs = globalSettings.refreshIntervalSeconds * 1000;
    intervalRef.current = setInterval(checkPositions, intervalMs);
    setIsMonitoring(true);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isConnected, isLoading, checkPositions]);

  return {
    isMonitoring,
    lastCheck,
    checkNow: checkPositions,
  };
}
