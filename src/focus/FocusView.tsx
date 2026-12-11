import { useState } from 'react';
import { formatRemaining } from '../lib/duration';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { useShortcuts } from '../ui/useShortcuts';
import * as model from './model';
import { spentText, summarize } from './stats';
import type { FocusTools } from './useFocus';

const TABS = ['pomodoro', 'intervals', 'stats'] as const;
type Tab = (typeof TABS)[number];
const TITLES: Record<Tab, string> = { pomodoro: 'Pomodoro', intervals: 'Intervals', stats: 'Stats' };

const FIELDS: Record<model.Plan, [key: model.NumberKey, label: string, unit: string][]> = {
  pomodoro: [['focus', 'Focus', 'min'], ['short', 'Break', 'min'], ['long', 'Long break', 'min'], ['every', 'Rounds', '']],
  intervals: [['work', 'Work', 'sec'], ['rest', 'Rest', 'sec'], ['rounds', 'Rounds', ''], ['prepare', 'Get ready', 'sec']],
};

function NumberField({ label, unit, field, value, onChange }: { label: string; unit: string; field: model.NumberKey; value: number; onChange: (n: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const [min, max] = model.LIMITS[field];
  return (
    <label className="field">
      {label}
      <input
        className="name tiny"
        inputMode="numeric"
        title={`${min} to ${max}`}
        value={typed ?? value}
        onChange={(e) => {
          setTyped(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() && model.inRange(field, n)) onChange(n);
        }}
        onBlur={() => setTyped(null)}
      />
      {unit}
    </label>
  );
}

function Stats({ focus }: { focus: FocusTools }) {
  const s = summarize(focus.log, focus.now);
  const most = Math.max(1, ...s.week.map((d) => d.focus + d.work));
  const tiles = [
    [spentText(s.today.focus), 'focus today'],
    [String(s.today.sessions), 'pomodoros today'],
    [spentText(s.today.work), 'workout today'],
    [String(s.streak), s.streak === 1 ? 'day streak' : 'days streak'],
  ];
  return (
    <>
      <div className="tally">
        {tiles.map(([value, label]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <ol className="bars" aria-label="Last seven days">
        {s.week.map((d) => (
          <li key={d.date.getTime()} title={`Focus ${spentText(d.focus)}, workout ${spentText(d.work)}`}>
            <span className="column">
              <i className="work" style={{ height: `${(d.work / most) * 100}%` }} />
              <i style={{ height: `${(d.focus / most) * 100}%` }} />
            </span>
            {d.date.toLocaleDateString([], { weekday: 'narrow' })}
          </li>
        ))}
      </ol>
      <div className="sub">
        All time: <i className="dot" /> {spentText(s.focus)} focus, <i className="dot work" /> {spentText(s.work)} workout
      </div>
      {focus.log.length > 0 && (
        <button className="chip quiet" onClick={() => confirm('Erase all focus and workout stats?') && focus.change((x) => ({ ...x, log: [] }))}>
          Clear stats
        </button>
      )}
    </>
  );
}

export function FocusView({ focus, color, body }: { focus: FocusTools; color: string; body: string }) {
  const [chosen, setTab] = usePersisted<Tab>('focus-tab', (raw) => TABS.find((t) => t === raw) ?? 'pomodoro');
  const { session, config, done } = focus;
  // While a session is on, the other kind of session is locked.
  const tab: Tab = session && chosen !== 'stats' ? session.plan : chosen;
  const plan = tab === 'stats' ? null : tab;
  const running = !!session && session.endsAt !== null;

  const toggle = () => {
    if (!plan) return;
    if (!running && !window.desktop && typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
    if (session) focus.change(model.toggle);
    else focus.start(plan);
  };
  const skip = () => session && plan && focus.change(model.skip);
  const stop = () => plan && focus.change(model.stop);
  useShortcuts({
    ' ': toggle,
    n: skip,
    r: stop,
    v: () => setTab(TABS[(TABS.indexOf(tab) + 1) % TABS.length]!),
  });

  let text = '';
  let line = '';
  if (plan) {
    const preview = model.phases(plan, config);
    text = session
      ? formatRemaining(Math.max(0, model.remainingAt(session, focus.now))).replace('+', '')
      : done === plan ? '0:00' : formatRemaining(preview[0]!.duration);
    if (session) {
      const [at, of] = model.round(session);
      const waiting = !running && session.remaining === model.phaseOf(session).duration;
      line = `${model.phaseOf(session).name} · ${at} of ${of}${waiting ? ' · press Start' : running ? '' : ' · paused'}`;
    } else if (done === plan) {
      line = plan === 'pomodoro' ? 'Set finished. Nicely done.' : 'Workout finished. Nicely done.';
    } else {
      const total = preview.reduce((sum, p) => sum + p.duration, 0);
      line = `${preview[0]!.name} first · ${spentText(total)} in all`;
    }
  }

  return (
    <>
      <main>
        <div className="stage">
          <div className="chips">
            {TABS.map((t) => (
              <button
                key={t}
                className={t === tab ? 'chip active' : 'chip'}
                disabled={!!session && t !== 'stats' && t !== session.plan}
                onClick={() => {
                  setTab(t);
                  sounds.tap();
                }}
              >
                {TITLES[t]}
              </button>
            ))}
          </div>
          {plan ? (
            <>
              <div className="big readout still" style={{ '--length': text.length } as React.CSSProperties}>
                {[...text].map((c, i) => (
                  <span key={i} className={c >= '0' && c <= '9' ? 'd' : 'colon'}>
                    {c}
                  </span>
                ))}
              </div>
              <div className="sub" aria-live="polite">{line}</div>
              {!session && (
                <div className="chips fields">
                  {FIELDS[plan].map(([key, label, unit]) => (
                    <NumberField key={key} field={key} label={label} unit={unit} value={config[key]} onChange={(n) => focus.setConfig((c) => ({ ...c, [key]: n }))} />
                  ))}
                  {plan === 'pomodoro' && (
                    <label className="field">
                      <input type="checkbox" checked={config.auto} onChange={(e) => focus.setConfig((c) => ({ ...c, auto: e.target.checked }))} />
                      Start each part by itself
                    </label>
                  )}
                </div>
              )}
            </>
          ) : (
            <Stats focus={focus} />
          )}
        </div>
      </main>
      {plan && (
        <div className="controls chrome">
          <Control caption={running ? 'Pause' : 'Start'}>
            <PushButton label={running ? 'Pause session' : 'Start session'} on={running} color={color} body={body} onToggle={toggle} />
          </Control>
          <Control caption="Skip">
            <PushButton label="Skip to the next part" on={false} color={color} body={body} onToggle={skip} />
          </Control>
          <Control caption="End">
            <PushButton label="End session" on={false} color={color} body={body} onToggle={stop} />
          </Control>
        </div>
      )}
    </>
  );
}
