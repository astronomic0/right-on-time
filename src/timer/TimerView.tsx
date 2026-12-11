import { useState } from 'react';
import { formatRemaining, formatSeconds, parseDuration } from '../lib/duration';
import { sounds } from '../lib/sound';
import { TimerPresets } from '../presets/TimerPresets';
import { Dial } from '../three/Dial';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { useShortcuts } from '../ui/useShortcuts';
import * as model from './model';
import type { Timers } from './useTimers';

const MAX_TIMERS = 6;

export function TimerView({ timers: t, color, body }: { timers: Timers; color: string; body: string }) {
  const timer = t.selected;
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const running = timer.endsAt !== null;
  const left = model.remainingAt(timer, t.now);
  const text = formatRemaining(left);
  const step = timer.steps?.[timer.index ?? 0];

  const askToNotify = () => {
    if (!window.desktop && typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
  };
  const toggle = () => {
    if (!running) askToNotify();
    t.change(timer.id, running ? model.pause : model.start);
  };
  const reset = () => t.change(timer.id, model.reset);
  const edit = () => {
    setInvalid(false);
    setDraft('');
  };
  const submit = () => {
    if (!draft?.trim()) return setDraft(null);
    const duration = parseDuration(draft);
    if (duration === null) return setInvalid(true);
    t.change(timer.id, (x) => model.setDuration(x, duration));
    setDraft(null);
    sounds.tap();
  };
  const add = () => {
    const id = Math.max(...t.timers.map((x) => x.id)) + 1;
    t.setTimers((list) => [...list, model.create(id)]);
    t.select(id);
  };
  const remove = () => {
    const rest = t.timers.filter((x) => x.id !== timer.id);
    t.setTimers(rest);
    t.select(rest[0]!.id);
  };

  /** One tap sets and starts. An untouched timer is reused; otherwise a new one is added. */
  const startPreset = (what: model.Step[] | number) => {
    const reuse = model.isFresh(timer) || t.timers.length >= MAX_TIMERS;
    const id = reuse ? timer.id : Math.max(...t.timers.map((x) => x.id)) + 1;
    const next = model.start(typeof what === 'number' ? model.create(id, what) : model.fromSteps(id, what), Date.now());
    t.setTimers((list) => (reuse ? list.map((x) => (x.id === id ? next : x)) : [...list, next]));
    t.select(id);
    askToNotify();
    sounds.press();
  };

  useShortcuts({ ' ': toggle, r: reset, enter: edit });

  return (
    <>
      <main>
        <div className="stage">
          {draft === null ? (
            <button className={`big readout ${left <= 0 ? 'over' : ''}`} style={{ '--length': text.length } as React.CSSProperties} onClick={edit} title="Click to type a time">
              {[...text].map((c, i) => (
                <span key={i} className={c >= '0' && c <= '9' ? 'd' : 'colon'}>
                  {c}
                </span>
              ))}
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <input
                autoFocus
                className={invalid ? 'big entry invalid' : 'big entry'}
                aria-label="Timer length"
                placeholder="25:00"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setInvalid(false);
                }}
                onBlur={() => setDraft(null)}
                onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
              />
            </form>
          )}
          <div className="sub">
            {draft !== null ? 'Try 25, 1:30 or 1h 20m, then press Return' : left <= 0 ? 'Time is up. Counting up.' : step ? `${step.name || 'Step'} · ${(timer.index ?? 0) + 1} of ${timer.steps!.length}` : `of ${formatSeconds(timer.duration / 1000)}`}
          </div>
          <div className="chips">
            {t.timers.length > 1 &&
              t.timers.map((x) => (
                <button key={x.id} className={x.id === timer.id ? 'chip active' : 'chip'} onClick={() => t.select(x.id)}>
                  {x.endsAt !== null && '● '}
                  {formatRemaining(model.remainingAt(x, t.now))}
                </button>
              ))}
            {t.timers.length < MAX_TIMERS && (
              <button className="chip" onClick={add}>
                + Timer
              </button>
            )}
            {t.timers.length > 1 && (
              <button className="chip" onClick={remove}>
                Remove
              </button>
            )}
          </div>
          <TimerPresets current={timer.duration} onStart={startPreset} />
        </div>
      </main>
      <div className="controls chrome">
        <Control caption="Minutes">
          <Dial
            label="Timer minutes"
            count={30}
            value={Math.round(timer.duration / 60_000)}
            valueText={formatSeconds(timer.duration / 1000)}
            color={color}
            body={body}
            onTurn={(steps) => !running && !timer.steps && t.change(timer.id, (x) => model.nudge(x, steps))}
          />
        </Control>
        <Control caption={running ? 'Pause' : 'Start'}>
          <PushButton label={running ? 'Pause timer' : 'Start timer'} on={running} color={color} body={body} onToggle={toggle} />
        </Control>
        <Control caption="Reset">
          <PushButton label="Reset timer" on={false} color={color} body={body} onToggle={reset} />
        </Control>
      </div>
    </>
  );
}
