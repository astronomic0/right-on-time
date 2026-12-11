import { useEffect, useState } from 'react';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import TickWorker from '../timer/tick.worker?worker&inline';
import { advance, begin, parseConfig, parseFocus, phaseOf, remainingAt, type Focus, type Plan } from './model';

/** Lives at the top of the app, so sessions carry on whichever screen is showing. */
export function useFocus() {
  const [state, setState] = usePersisted('focus', parseFocus);
  const [config, setConfig] = usePersisted('focus-config', parseConfig);
  const [now, setNow] = useState(Date.now);
  const { session } = state;
  const running = !!session && session.endsAt !== null;

  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const worker = new TickWorker();
    worker.onmessage = () => setNow(Date.now());
    return () => worker.terminate();
  }, [running]);

  useEffect(() => {
    const next = advance(state, now);
    if (next === state) return;
    setState(next);
    // Carrying on by itself gets a short chime; stopping to wait gets the bell.
    if (next.session && next.session.endsAt !== null) return sounds.step();
    sounds.ring();
    void window.desktop?.showWindow();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(next.session ? `${phaseOf(next.session).name} is next` : 'Session finished', { body: 'Right on Time', silent: true });
    }
  }, [state, now, setState]);

  // Intervals count you down through the last three seconds of each phase.
  const second = running && session.plan === 'intervals' ? Math.ceil(remainingAt(session, now) / 1000) : 0;
  useEffect(() => {
    if (second >= 1 && second <= 3) sounds.count();
  }, [second]);

  const change = (edit: (s: Focus, now: number) => Focus) => {
    const at = Date.now();
    setNow(at);
    setState((s) => edit(s, at));
  };

  return { ...state, config, setConfig, now, change, start: (plan: Plan) => change((s, at) => begin(s, plan, config, at)) };
}

export type FocusTools = ReturnType<typeof useFocus>;
