'use client';

import { useAccount } from 'wagmi';
import { usePositions } from '@/hooks/use-positions';
import { useMonitorAgent } from '@/hooks/use-monitor-agent';
import { useGasMonitor } from '@/hooks/use-gas-monitor';
import { ConnectButton } from '@/components/wallet/connect-button';
import { WalletStatus } from '@/components/wallet/wallet-status';
import { PositionList } from '@/components/position/position-list';
import { StatsOverview } from '@/components/dashboard/stats-overview';
import { ActivityLog } from '@/components/dashboard/activity-log';
import { TransactionHistory } from '@/components/dashboard/transaction-history';
import { AutomationSettings } from '@/components/config/automation-settings';
import { GasMonitorDisplay } from '@/components/strategy/gas-monitor-display';
import { Button } from '@/components/ui/button';

export default function Home() {
  const { isConnected } = useAccount();
  const { positions, isLoading, refetch } = usePositions();
  const { isMonitoring, lastCheck } = useMonitorAgent();

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                <svg
                  className="h-5 w-5 text-primary-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="font-semibold text-balance">Stablecoin LP Manager</h1>
                <p className="text-xs text-muted-foreground">Base Network</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {isConnected && isMonitoring && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                  <span>Monitoring</span>
                  {lastCheck && (
                    <span className="text-muted-foreground/50">
                      (Last: {new Date(lastCheck).toLocaleTimeString()})
                    </span>
                  )}
                </div>
              )}
              {isConnected && (
                <Button variant="ghost" size="sm" onClick={() => refetch()}>
                  <svg
                    className="h-4 w-4 mr-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Refresh
                </Button>
              )}
              <ConnectButton />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {!isConnected ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="rounded-full bg-muted p-6 mb-6">
              <svg
                className="h-12 w-12 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold mb-2 text-balance">Connect Your Wallet</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
              Connect your wallet to view and manage your Uniswap v3 stablecoin liquidity positions on Base network.
            </p>
            <ConnectButton />

            {/* Features */}
            <div className="grid gap-6 md:grid-cols-3 mt-16 max-w-4xl">
              <div className="rounded-lg border border-border bg-card p-6 text-left">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="font-semibold mb-2">Real-time Monitoring</h3>
                <p className="text-sm text-muted-foreground">
                  Track your positions in real-time with visual range indicators showing when you&apos;re in or out of range.
                </p>
              </div>

              <div className="rounded-lg border border-border bg-card p-6 text-left">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                </div>
                <h3 className="font-semibold mb-2">Smart Configuration</h3>
                <p className="text-sm text-muted-foreground">
                  Set ultra-tight stablecoin ranges with built-in presets and custom parameters for your strategy.
                </p>
              </div>

              <div className="rounded-lg border border-border bg-card p-6 text-left">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
                <h3 className="font-semibold mb-2">Conservative Rebalancing</h3>
                <p className="text-sm text-muted-foreground">
                  Intelligent rebalance triggers with margin buffers and interval limits to minimize gas costs.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Stats Overview */}
            <StatsOverview />

            {/* Main Grid */}
            <div className="grid gap-8 lg:grid-cols-4">
              {/* Positions */}
              <div className="lg:col-span-3 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Your Positions</h2>
                  <a
                    href="https://app.uniswap.org/add"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    + New Position
                  </a>
                </div>
                <PositionList
                  positions={positions}
                  isLoading={isLoading}
                  onRefetch={refetch}
                />
              </div>

              {/* Sidebar */}
              <div className="space-y-4">
                <WalletStatus />
                <GasMonitorDisplay />
                <AutomationSettings />
                <TransactionHistory />
                <ActivityLog />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-auto">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
            <p>Uniswap v3 Stablecoin LP Manager</p>
            <div className="flex items-center gap-4">
              <a
                href="https://basescan.org"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                BaseScan
              </a>
              <a
                href="https://app.uniswap.org"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                Uniswap
              </a>
              <a
                href="https://docs.uniswap.org"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                Docs
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
