import { useEffect, useRef } from 'react';
import type { Alarms } from './alarm/useAlarms';
import { clockParts } from './clock/format';
import * as session from './focus/model';
import type { FocusTools } from './focus/useFocus';
import { formatRemaining, formatSeconds } from './lib/duration';
import type { Settings } from './lib/settings';
import * as timer from './timer/model';
import type { Timers } from './timer/useTimers';

/** The focus session's place in the menu, which no timer can have. */
const FOCUS_ID = -1;

/** Mirrors timers into the Mac menu bar and keeps the Mac awake when asked. */
export function useMenuBar(timers: Timers, alarms: Alarms, focus: FocusTools, settings: Settings) {
  const running = timers.timers.filter((t) => t.endsAt !== null);
  const current = focus.session;
  const focusing = !!current && current.endsAt !== null;
  const countdowns = running.map((t) => timer.remainingAt(t, timers.now));
  if (focusing) countdowns.push(Math.max(0, session.remainingAt(current, focus.now)));
  const soonest = countdowns.sort((a, b) => a - b)[0];
  const next = alarms.next === null ? null : clockParts(new Date(alarms.next), settings.hour12);
  const awake = settings.keepAwake && (alarms.next !== null || focusing || running.some((t) => t.endsAt! > timers.now));

  useEffect(() => {
    window.desktop?.setTray({
      title: soonest === undefined ? '' : formatRemaining(soonest),
      timers: [
        ...(current ? [{ id: FOCUS_ID, label: `${session.phaseOf(current).name}${focusing ? '' : ' (paused)'}`, running: focusing }] : []),
        ...timers.timers
          .filter((t) => !timer.isFresh(t))
          .map((t) => ({ id: t.id, label: `${formatSeconds(t.duration / 1000)} timer${t.endsAt === null ? ' (paused)' : ''}`, running: t.endsAt !== null })),
      ],
      nextAlarm: next && `Next alarm ${next.hours}:${next.minutes}${next.period ? ` ${next.period}` : ''}`,
      ringing: timers.ringing.length > 0,
    });
  });

  useEffect(() => window.desktop?.setKeepAwake(awake), [awake]);

  const latest = useRef({ timers, focus });
  latest.current = { timers, focus };
  useEffect(
    () =>
      window.desktop?.onTrayAction((action) => {
        const { timers: t, focus: f } = latest.current;
        if (action.type !== 'silence' && action.id === FOCUS_ID) f.change(action.type === 'reset' ? session.stop : session.toggle);
        else if (action.type === 'silence') t.silence();
        else t.change(action.id, action.type === 'reset' ? timer.reset : (x, now) => (x.endsAt === null ? timer.start(x, now) : timer.pause(x, now)));
      }),
    [],
  );
}
