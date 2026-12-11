import { useCallback, useEffect, useRef, useState } from 'react';
import { clockParts } from '../clock/format';
import type { Settings } from '../lib/settings';
import type { TimeSync } from '../shared/ntp';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { LiveTime } from '../ui/LiveTime';
import { useShortcuts } from '../ui/useShortcuts';
import { describeOffset, syncTime } from './sync';

const RESYNC = 10 * 60_000;

interface Props {
  settings: Settings;
  update: (change: (s: Settings) => Partial<Settings>) => void;
  color: string;
  body: string;
}

export function AtomicView({ settings, update, color, body }: Props) {
  const [sync, setSync] = useState<TimeSync | null>(null);
  const [busy, setBusy] = useState(true);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const result = await syncTime().catch(() => null);
    setSync(result);
    setBusy(false);
    inFlight.current = false;
  }, []);

  useEffect(() => {
    void refresh();
    const interval = setInterval(() => void refresh(), RESYNC);
    // The Mac clock may have drifted or been changed while we were away.
    const visible = () => !document.hidden && void refresh();
    document.addEventListener('visibilitychange', visible);
    addEventListener('online', visible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', visible);
      removeEventListener('online', visible);
    };
  }, [refresh]);

  const { atomicSeconds: seconds, atomicMillis: millis, hour12 } = settings;
  const toggleSeconds = () => update((s) => ({ atomicSeconds: !s.atomicSeconds }));
  const toggleMillis = () => update((s) => (s.atomicSeconds ? { atomicMillis: !s.atomicMillis } : { atomicSeconds: true, atomicMillis: true }));
  useShortcuts({ s: toggleSeconds, i: toggleMillis, r: () => void refresh() });

  const read = () => {
    const now = new Date(Date.now() + (sync?.offset ?? 0));
    const t = clockParts(now, hour12);
    let text = `${t.hours}:${t.minutes}`;
    if (seconds) text += `:${t.seconds}`;
    if (seconds && millis) text += `.${String(now.getMilliseconds()).padStart(3, '0')}`;
    return text;
  };

  return (
    <>
      <main>
        <div className="stage">
          <LiveTime read={read} />
          <div className="sub">
            {sync
              ? `${describeOffset(sync.offset)} · accurate to about ±${Math.round(sync.uncertainty)} ms · ${sync.source}`
              : busy
                ? 'Checking the time server…'
                : 'No time server reached. Showing this device’s own clock.'}
          </div>
          <button className="chip" onClick={() => void refresh()} disabled={busy}>
            {busy ? 'Syncing…' : 'Sync now'}
          </button>
        </div>
      </main>
      <div className="controls chrome">
        <Control caption="Seconds">
          <PushButton label="Show seconds" on={seconds} color={color} body={body} onToggle={toggleSeconds} />
        </Control>
        <Control caption="Milliseconds">
          <PushButton label="Show milliseconds" on={seconds && millis} color={color} body={body} onToggle={toggleMillis} />
        </Control>
      </div>
    </>
  );
}
