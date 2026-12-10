import { useCallback, useEffect, useState } from 'react';
import { DEFAULTS, parseSettings, type Settings } from './settings';

const KEY = 'right-on-time.settings';

function initial(): Settings {
  const hour12 = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ?? true;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked in private browsing.
  }
  return parseSettings(raw, { ...DEFAULTS, hour12 });
}

export function useSettings() {
  const [settings, setSettings] = useState(initial);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Not being able to save is not worth breaking the clock over.
    }
  }, [settings]);
  const update = useCallback((change: (s: Settings) => Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...change(s) }));
  }, []);
  return [settings, update] as const;
}
