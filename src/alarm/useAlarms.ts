import { useEffect, useState } from 'react';
import TickWorker from '../timer/tick.worker?worker&inline';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import * as model from './model';

const RING_FOR = 10 * 60_000;

/** Lives at the top of the app, so alarms ring whichever screen is showing. */
export function useAlarms() {
  const [alarms, setAlarms] = usePersisted('alarms', model.parseAlarms);
  const [now, setNow] = useState(Date.now);
  const armed = alarms.some((a) => a.enabled);

  useEffect(() => {
    if (!armed) return;
    const worker = new TickWorker();
    worker.onmessage = () => setNow(Date.now());
    return () => worker.terminate();
  }, [armed]);

  useEffect(() => {
    if (alarms.some((a) => model.settleMissed(a, now) !== a)) setAlarms((list) => list.map((a) => model.settleMissed(a, now)));
  }, [alarms, now, setAlarms]);

  const ringing = alarms.find((a) => model.isRinging(a, now)) ?? null;
  const ringingId = ringing?.id ?? null;
  const ringingSound = ringing?.sound;

  useEffect(() => {
    if (ringingId === null) return;
    void window.desktop?.showWindow();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Alarm', { body: 'Right on Time', silent: true });
    }
    const began = Date.now();
    sounds.ring(ringingSound);
    const interval = setInterval(() => {
      if (Date.now() - began > RING_FOR) clearInterval(interval);
      else sounds.ring(ringingSound);
    }, 1200);
    return () => clearInterval(interval);
  }, [ringingId, ringingSound]);

  const change = (id: number, edit: (a: model.Alarm, now: number) => model.Alarm) => {
    const at = Date.now();
    setNow(at);
    setAlarms((list) => list.map((a) => (a.id === id ? edit(a, at) : a)));
  };

  const upcoming = alarms.map(model.dueAt).filter((d): d is number => d !== null);
  return { alarms, setAlarms, change, ringing, next: upcoming.length ? Math.min(...upcoming) : null };
}

export type Alarms = ReturnType<typeof useAlarms>;
