import { useEffect, useState, type ReactNode } from 'react';
import { formatRemaining } from '../lib/duration';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { useShortcuts } from '../ui/useShortcuts';
import * as model from './model';

export function Breathing({ tabs, color, body }: { tabs: ReactNode; color: string; body: string }) {
  const [config, setConfig] = usePersisted('breathing', model.parseBreathing);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const [finished, setFinished] = useState(false);
  const running = startedAt !== null;
  const elapsed = running ? Math.max(0, now - startedAt) / 1000 : 0;
  const at = running ? model.breathAt(config.pattern, config.minutes, elapsed) : null;
  const breath = at && !at.done ? at : null;

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const draw = () => {
      setNow(Date.now());
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const step = breath?.step;
  useEffect(() => {
    // The cue follows the click setting, so breathing can be silent.
    if (step !== undefined) sounds.release();
  }, [step]);

  useEffect(() => {
    if (!at?.done) return;
    setStartedAt(null);
    setFinished(true);
    sounds.step();
  }, [at?.done]);

  const toggle = () => {
    setFinished(false);
    setNow(Date.now());
    setStartedAt(running ? null : Date.now());
  };
  useShortcuts({ ' ': toggle, r: () => running && toggle() });

  const set = (change: Partial<typeof config>) => {
    setConfig((c) => ({ ...c, ...change }));
    setFinished(false);
    sounds.tap();
  };

  return (
    <>
      <main>
        <div className="stage fun">
          {tabs}
          <div className="lungs">
            <i style={{ scale: 0.45 + 0.55 * (breath?.full ?? 0.35) }} />
            {breath && <b>{breath.count}</b>}
          </div>
          <div className="result" aria-live="polite">{breath ? breath.name : finished ? 'Done' : 'Ready'}</div>
          {breath && <div className="sub">{formatRemaining((at!.length - elapsed) * 1000)} left</div>}
          {!running && (
            <>
              <div className="chips">
                {model.PATTERNS.map((p) => (
                  <button key={p.id} className={p.id === config.pattern ? 'chip active' : 'chip'} onClick={() => set({ pattern: p.id })}>
                    {p.name}
                  </button>
                ))}
              </div>
              <div className="chips">
                {model.LENGTHS.map((m) => (
                  <button key={m} className={m === config.minutes ? 'chip active' : 'chip'} onClick={() => set({ minutes: m })}>
                    {m} min
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
      <div className="controls chrome">
        <Control caption={running ? 'Stop' : 'Start'}>
          <PushButton label={running ? 'Stop breathing' : 'Start breathing'} on={running} color={color} body={body} onToggle={toggle} />
        </Control>
      </div>
    </>
  );
}
