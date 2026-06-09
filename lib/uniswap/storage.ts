import { RangeConfig, ActivityLogEntry } from './types';

const STORAGE_KEYS = {
  RANGE_CONFIGS: 'uniswap-lp-manager:range-configs',
  ACTIVITY_LOG: 'uniswap-lp-manager:activity-log',
  GLOBAL_SETTINGS: 'uniswap-lp-manager:global-settings',
};

// Global settings
export interface GlobalSettings {
  autoRebalanceEnabled: boolean; // Global kill switch
  maxGasGwei: number;
  refreshIntervalSeconds: number;
}

const DEFAULT_GLOBAL_SETTINGS: GlobalSettings = {
  autoRebalanceEnabled: false,
  maxGasGwei: 50,
  refreshIntervalSeconds: 30,
};

// Save range config for a position
export function saveRangeConfig(config: RangeConfig): void {
  if (typeof window === 'undefined') return;
  
  const configs = getRangeConfigs();
  const index = configs.findIndex((c) => c.positionId === config.positionId);
  
  if (index >= 0) {
    configs[index] = config;
  } else {
    configs.push(config);
  }
  
  localStorage.setItem(STORAGE_KEYS.RANGE_CONFIGS, JSON.stringify(configs));
}

// Get all range configs
export function getRangeConfigs(): RangeConfig[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.RANGE_CONFIGS);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

// Get range config for a specific position
export function getRangeConfig(positionId: string): RangeConfig | null {
  const configs = getRangeConfigs();
  return configs.find((c) => c.positionId === positionId) || null;
}

// Delete range config
export function deleteRangeConfig(positionId: string): void {
  if (typeof window === 'undefined') return;
  
  const configs = getRangeConfigs();
  const filtered = configs.filter((c) => c.positionId !== positionId);
  localStorage.setItem(STORAGE_KEYS.RANGE_CONFIGS, JSON.stringify(filtered));
}

// Activity log functions
export function addActivityLogEntry(entry: Omit<ActivityLogEntry, 'id'>): void {
  if (typeof window === 'undefined') return;
  
  const log = getActivityLog();
  const newEntry: ActivityLogEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  };
  
  // Keep last 100 entries
  log.unshift(newEntry);
  if (log.length > 100) {
    log.pop();
  }
  
  localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(log));
}

export function getActivityLog(): ActivityLogEntry[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function clearActivityLog(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.ACTIVITY_LOG);
}

// Global settings
export function getGlobalSettings(): GlobalSettings {
  if (typeof window === 'undefined') return DEFAULT_GLOBAL_SETTINGS;
  
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.GLOBAL_SETTINGS);
    return stored ? { ...DEFAULT_GLOBAL_SETTINGS, ...JSON.parse(stored) } : DEFAULT_GLOBAL_SETTINGS;
  } catch {
    return DEFAULT_GLOBAL_SETTINGS;
  }
}

export function saveGlobalSettings(settings: Partial<GlobalSettings>): void {
  if (typeof window === 'undefined') return;
  
  const current = getGlobalSettings();
  const updated = { ...current, ...settings };
  localStorage.setItem(STORAGE_KEYS.GLOBAL_SETTINGS, JSON.stringify(updated));
}
