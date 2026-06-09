'use client';

import { useState, useEffect } from 'react';
import {
  getGlobalSettings,
  saveGlobalSettings,
  GlobalSettings,
} from '@/lib/uniswap/storage';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export function AutomationSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<GlobalSettings>({
    autoRebalanceEnabled: false,
    maxGasGwei: 50,
    refreshIntervalSeconds: 30,
  });
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    setSettings(getGlobalSettings());
  }, []);

  const handleChange = (updates: Partial<GlobalSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
    setHasChanges(true);
  };

  const handleSave = () => {
    saveGlobalSettings(settings);
    setHasChanges(false);
    toast({
      title: 'Settings Saved',
      description: 'Global automation settings have been updated.',
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Automation Settings</CardTitle>
        <CardDescription className="text-xs">
          Global controls for position monitoring and rebalancing
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Global Kill Switch */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm">Auto-Rebalance</Label>
            <p className="text-xs text-muted-foreground">
              Enable automatic rebalance prompts
            </p>
          </div>
          <Switch
            checked={settings.autoRebalanceEnabled}
            onCheckedChange={(checked) =>
              handleChange({ autoRebalanceEnabled: checked })
            }
          />
        </div>

        {/* Max Gas */}
        <div className="space-y-2">
          <Label className="text-sm">Max Gas Price (Gwei)</Label>
          <Input
            type="number"
            value={settings.maxGasGwei}
            onChange={(e) =>
              handleChange({ maxGasGwei: parseInt(e.target.value) || 50 })
            }
          />
          <p className="text-xs text-muted-foreground">
            Skip rebalance if gas exceeds this limit
          </p>
        </div>

        {/* Refresh Interval */}
        <div className="space-y-2">
          <Label className="text-sm">Refresh Interval (seconds)</Label>
          <Input
            type="number"
            value={settings.refreshIntervalSeconds}
            onChange={(e) =>
              handleChange({
                refreshIntervalSeconds: parseInt(e.target.value) || 30,
              })
            }
          />
          <p className="text-xs text-muted-foreground">
            How often to check position status
          </p>
        </div>

        {hasChanges && (
          <Button onClick={handleSave} className="w-full" size="sm">
            Save Settings
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
