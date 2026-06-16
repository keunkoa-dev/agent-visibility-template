'use client';

import { useState, useEffect, useMemo } from 'react';
import { ActivityLogEntry } from '@/lib/uniswap/types';
import { getActivityLog } from '@/lib/uniswap/storage';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type FilterType = 'all' | 'rebalance' | 'error' | 'config_update';

export function TransactionHistory() {
  const [log, setLog] = useState<ActivityLogEntry[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    const loadLog = () => {
      setLog(getActivityLog());
    };

    loadLog();

    if (autoRefresh) {
      const interval = setInterval(loadLog, 5000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const filteredLog = useMemo(() => {
    return filter === 'all'
      ? log
      : log.filter(entry => entry.action === filter);
  }, [log, filter]);

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getActionLabel = (action: ActivityLogEntry['action']) => {
    const labels: Record<string, string> = {
      check: 'Position Check',
      rebalance: 'Rebalance Executed',
      config_update: 'Configuration Updated',
      error: 'Error Occurred',
    };
    return labels[action] || action;
  };

  const getActionBadge = (action: ActivityLogEntry['action']) => {
    switch (action) {
      case 'rebalance':
        return <span className="px-2 py-1 rounded-full text-xs font-medium bg-success/10 text-success">Rebalance</span>;
      case 'error':
        return <span className="px-2 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive">Error</span>;
      case 'config_update':
        return <span className="px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">Config</span>;
      case 'check':
        return <span className="px-2 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">Check</span>;
    }
  };

  const stats = useMemo(() => {
    const rebalances = log.filter(e => e.action === 'rebalance').length;
    const errors = log.filter(e => e.action === 'error').length;
    return { rebalances, errors };
  }, [log]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="text-base">Transaction History</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.rebalances} rebalances • {stats.errors} errors
            </p>
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="rebalance">Rebalances</SelectItem>
              <SelectItem value="error">Errors</SelectItem>
              <SelectItem value="config_update">Config Updates</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {filteredLog.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground">
              {filter === 'all' ? 'No activity yet' : `No ${filter === 'rebalance' ? 'rebalances' : filter === 'error' ? 'errors' : 'config updates'} found`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Header Row */}
            <div className="hidden md:grid md:grid-cols-12 gap-3 text-xs font-medium text-muted-foreground px-2 pb-2 border-b">
              <div className="md:col-span-2">Time</div>
              <div className="md:col-span-2">Type</div>
              <div className="md:col-span-5">Details</div>
              <div className="md:col-span-3">Link</div>
            </div>

            {/* Rows */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredLog.map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    'p-3 rounded-lg border transition-colors hover:bg-muted/50',
                    entry.action === 'error' && 'border-destructive/30 bg-destructive/5',
                    entry.action === 'rebalance' && 'border-success/30 bg-success/5',
                  )}
                >
                  <div className="hidden md:grid md:grid-cols-12 gap-3 items-start">
                    <div className="md:col-span-2 text-xs text-muted-foreground">
                      {formatTimestamp(entry.timestamp)}
                    </div>
                    <div className="md:col-span-2">
                      {getActionBadge(entry.action)}
                    </div>
                    <div className="md:col-span-5 text-sm line-clamp-2">
                      {entry.details}
                    </div>
                    <div className="md:col-span-3">
                      {entry.txHash ? (
                        <a
                          href={`https://basescan.org/tx/${entry.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline font-medium"
                        >
                          View on BaseScan
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </div>

                  {/* Mobile View */}
                  <div className="md:hidden space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getActionBadge(entry.action)}
                        <span className="text-xs text-muted-foreground">
                          {formatTimestamp(entry.timestamp)}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-foreground">{entry.details}</p>
                    {entry.txHash && (
                      <a
                        href={`https://basescan.org/tx/${entry.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline"
                      >
                        View on BaseScan →
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
