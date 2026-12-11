import { useEffect, useRef, useState } from 'react';
import TickWorker from './tick.worker?worker&inline';
import { usePersisted } from '../lib/usePersisted';
import { sounds } from '../lib/sound';
import { advance, isRinging, parseTimers, type Timer } from './model';

/** Sound stops by itself after this; the screen keeps showing the timer. */
const RING_FOR = 2 * 60_000;

/** Lives at the top of the app, so timers ring whichever screen is showing. */
export function useTimers() {
  const [timers, setTimers] = usePersisted('timers', parseTimers);
  const [selected, setSelected] = useState(() => timers[0]!.id);
  const [now, setNow] = useState(Date.now);
  const running = timers.some((t) => t.endsAt !== null);

  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    // A worker keeps ticking when a browser tab is in the background.
    const worker = new TickWorker();
    worker.onmessage = () => setNow(Date.now());
    return () => worker.terminate();
  }, [running]);

  // Move sequences on to their next step.
  useEffect(() => {
    if (!timers.some((t) => advance(t, now) !== t)) return;
    sounds.step();
    setTimers((list) => list.map((t) => advance(t, now)));
  }, [timers, now, setTimers]);

  const ringing = timers.filter((t) => isRinging(t, now));
  const ringKey = ringing.map((t) => t.id).join();
  const previous = useRef('');

  useEffect(() => {
    const fresh = ringKey.split(',').some((id) => id && !previous.current.split(',').includes(id));
    previous.current = ringKey;
    if (!fresh) return;
    void window.desktop?.showWindow();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Timer done', { body: 'Right on Time', silent: true });
    }
  }, [ringKey]);

  const isAlarming = ringKey !== '';
  useEffect(() => {
    if (!isAlarming) return;
    const began = Date.now();
    sounds.ring();
    const interval = setInterval(() => {
      if (Date.now() - began > RING_FOR) clearInterval(interval);
      else sounds.ring();
    }, 1600);
    return () => clearInterval(interval);
  }, [isAlarming]);

  const change = (id: number, edit: (t: Timer, now: number) => Timer) => {
    const at = Date.now();
    setNow(at);
    setTimers((list) => list.map((t) => (t.id === id ? edit(t, at) : t)));
  };

  return {
    timers,
    setTimers,
    now,
    ringing,
    change,
    selected: timers.find((t) => t.id === selected) ?? timers[0]!,
    select: setSelected,
    silence: () => setTimers((list) => list.map((t) => (isRinging(t, Date.now()) ? { ...t, silenced: true } : t))),
  };
}

export type Timers = ReturnType<typeof useTimers>;
