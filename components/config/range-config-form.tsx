'use client';

import { useState } from 'react';
import { Position, RangeConfig, DEFAULT_RANGE_CONFIG } from '@/lib/uniswap/types';
import { saveRangeConfig, getRangeConfig, addActivityLogEntry } from '@/lib/uniswap/storage';
import { getStablecoinRangePreset, RangePreset } from '@/lib/uniswap/tick-math';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

interface RangeConfigFormProps {
  position: Position;
  onSave?: (config: RangeConfig) => void;
  trigger?: React.ReactNode;
}

const PRESETS: { label: string; value: RangePreset }[] = [
  { label: 'Ultra-Tight (0.05%)', value: 'ultra-tight' },
  { label: 'Tight (0.1%)', value: 'tight' },
  { label: 'Normal (0.5%)', value: 'normal' },
  { label: 'Wide (1%)', value: 'wide' },
];

export function RangeConfigForm({ position, onSave, trigger }: RangeConfigFormProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const existingConfig = getRangeConfig(position.tokenId.toString());
  const [config, setConfig] = useState<RangeConfig>(
    existingConfig || {
      ...DEFAULT_RANGE_CONFIG,
      positionId: position.tokenId.toString(),
    }
  );

  const handlePresetSelect = (preset: RangePreset) => {
    const { lowerPrice, upperPrice } = getStablecoinRangePreset(preset);
    setConfig((prev) => ({
      ...prev,
      lowerPrice,
      upperPrice,
    }));
  };

  const handleSave = () => {
    // Validate
    if (config.lowerPrice >= config.upperPrice) {
      toast({
        variant: 'destructive',
        title: 'Invalid Range',
        description: 'Lower price must be less than upper price.',
      });
      return;
    }

    if (config.lowerPrice <= 0 || config.upperPrice <= 0) {
      toast({
        variant: 'destructive',
        title: 'Invalid Range',
        description: 'Prices must be positive.',
      });
      return;
    }

    saveRangeConfig(config);
    addActivityLogEntry({
      timestamp: Date.now(),
      positionId: position.tokenId.toString(),
      action: 'config_update',
      details: `Updated range config: ${config.lowerPrice.toFixed(4)} - ${config.upperPrice.toFixed(4)}, Auto-rebalance: ${config.autoRebalance ? 'ON' : 'OFF'}`,
    });

    toast({
      title: 'Configuration Saved',
      description: 'Your range configuration has been saved.',
    });

    onSave?.(config);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button variant="outline" size="sm">Configure Range</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Range Configuration</DialogTitle>
          <DialogDescription>
            Configure the target price range and automation settings for this position.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Presets */}
          <div className="space-y-2">
            <Label>Quick Presets</Label>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((preset) => (
                <Button
                  key={preset.value}
                  variant="outline"
                  size="sm"
                  onClick={() => handlePresetSelect(preset.value)}
                  className="text-xs"
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="lowerPrice">Lower Price</Label>
              <Input
                id="lowerPrice"
                type="number"
                step="0.0001"
                value={config.lowerPrice}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    lowerPrice: parseFloat(e.target.value) || 0,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="upperPrice">Upper Price</Label>
              <Input
                id="upperPrice"
                type="number"
                step="0.0001"
                value={config.upperPrice}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    upperPrice: parseFloat(e.target.value) || 0,
                  }))
                }
              />
            </div>
          </div>

          {/* Rebalance Margin */}
          <div className="space-y-2">
            <Label htmlFor="margin">Rebalance Margin</Label>
            <div className="flex items-center gap-2">
              <Input
                id="margin"
                type="number"
                step="0.0001"
                value={config.rebalanceMargin}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    rebalanceMargin: parseFloat(e.target.value) || 0,
                  }))
                }
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground">
                ({(config.rebalanceMargin * 100).toFixed(2)}%)
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Extra buffer before triggering rebalance to avoid unnecessary transactions.
            </p>
          </div>

          {/* Min Interval */}
          <div className="space-y-2">
            <Label htmlFor="interval">Min Rebalance Interval</Label>
            <div className="flex items-center gap-2">
              <Input
                id="interval"
                type="number"
                value={Math.floor(config.minRebalanceIntervalSeconds / 60)}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    minRebalanceIntervalSeconds: (parseInt(e.target.value) || 60) * 60,
                  }))
                }
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground">minutes</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Minimum time between rebalances to prevent excessive gas costs.
            </p>
          </div>

          {/* Auto Rebalance Toggle */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="autoRebalance" className="cursor-pointer">
                Auto-Rebalance
              </Label>
              <p className="text-xs text-muted-foreground">
                Automatically prompt for rebalance when position goes out of range.
              </p>
            </div>
            <Switch
              id="autoRebalance"
              checked={config.autoRebalance}
              onCheckedChange={(checked) =>
                setConfig((prev) => ({ ...prev, autoRebalance: checked }))
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save Configuration</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
