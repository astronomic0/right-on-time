import { best, type TimeSample, type TimeSync } from '../shared/ntp';

const WEB_SOURCE = 'time.akamai.com';

async function askWeb(): Promise<TimeSample | null> {
  try {
    const sent = Date.now();
    const response = await fetch(`https://${WEB_SOURCE}/?ms`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(3000) });
    const server = Number((await response.text()).trim()) * 1000;
    const received = Date.now();
    if (!response.ok || !Number.isFinite(server) || server <= 0) return null;
    return { offset: server - (sent + received) / 2, delay: received - sent };
  } catch {
    return null;
  }
}

export async function syncTime(): Promise<TimeSync | null> {
  if (window.desktop) return window.desktop.syncTime();
  const samples: (TimeSample | null)[] = [];
  for (let i = 0; i < 4; i++) samples.push(await askWeb());
  return best(samples, WEB_SOURCE);
}

export function describeOffset(offset: number): string {
  const size = Math.abs(offset);
  if (size < 5) return 'Your clock is spot on';
  const amount = size < 1000 ? `${Math.round(size)} ms` : `${(size / 1000).toFixed(2)} s`;
  return `Your clock is ${amount} ${offset > 0 ? 'behind' : 'ahead'}`;
}
