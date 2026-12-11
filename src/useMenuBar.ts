import { useEffect, useRef } from 'react';
import type { Alarms } from './alarm/useAlarms';
import { clockParts } from './clock/format';
import { formatRemaining, formatSeconds } from './lib/duration';
import type { Settings } from './lib/settings';
import * as timer from './timer/model';
import type { Timers } from './timer/useTimers';

/** Mirrors timers into the Mac menu bar and keeps the Mac awake when asked. */
export function useMenuBar(timers: Timers, alarms: Alarms, settings: Settings) {
  const running = timers.timers.filter((t) => t.endsAt !== null);
  const soonest = running.map((t) => timer.remainingAt(t, timers.now)).sort((a, b) => a - b)[0];
  const next = alarms.next === null ? null : clockParts(new Date(alarms.next), settings.hour12);
  const awake = settings.keepAwake && (alarms.next !== null || running.some((t) => t.endsAt! > timers.now));

  useEffect(() => {
    window.desktop?.setTray({
      title: soonest === undefined ? '' : formatRemaining(soonest),
      timers: timers.timers
        .filter((t) => !timer.isFresh(t))
        .map((t) => ({ id: t.id, label: `${formatSeconds(t.duration / 1000)} timer${t.endsAt === null ? ' (paused)' : ''}`, running: t.endsAt !== null })),
      nextAlarm: next && `Next alarm ${next.hours}:${next.minutes}${next.period ? ` ${next.period}` : ''}`,
      ringing: timers.ringing.length > 0,
    });
  });

  useEffect(() => window.desktop?.setKeepAwake(awake), [awake]);

  const latest = useRef(timers);
  latest.current = timers;
  useEffect(
    () =>
      window.desktop?.onTrayAction((action) => {
        const t = latest.current;
        if (action.type === 'silence') t.silence();
        else t.change(action.id, action.type === 'reset' ? timer.reset : (x, now) => (x.endsAt === null ? timer.start(x, now) : timer.pause(x, now)));
      }),
    [],
  );
}
