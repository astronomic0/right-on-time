import { useEffect, useRef, useState } from 'react';
import { clockParts } from '../clock/format';
import { sounds } from '../lib/sound';
import type { Alarm } from './model';

const HOLD = 3000;
const sum = () => [12 + Math.floor(Math.random() * 60), 13 + Math.floor(Math.random() * 30)] as const;

/** The full-screen alarm. Snoozing is always one click; turning it off may take more. */
export function Ringer({ alarm, hour12, onSnooze, onDismiss }: { alarm: Alarm; hour12: boolean; onSnooze: () => void; onDismiss: () => void }) {
  const [a, b] = useState(sum)[0];
  const [answer, setAnswer] = useState('');
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  const t = clockParts(new Date(2000, 0, 1, alarm.hour, alarm.minute), hour12);

  const hold = () => {
    if (holding) return;
    setHolding(true);
    sounds.press();
    timer.current = window.setTimeout(onDismiss, HOLD);
  };
  const letGo = () => {
    setHolding(false);
    clearTimeout(timer.current);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="ringer" role="alertdialog" aria-label="Alarm">
      <div className="ring-time">
        {t.hours}:{t.minutes}
        {t.period && <small> {t.period}</small>}
      </div>
      <div className="ring-label">{alarm.label || 'Alarm'}</div>
      {alarm.challenge === 'maths' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (Number(answer) === a + b) onDismiss();
            else setAnswer('');
          }}
        >
          <label>
            {a} + {b} =
            <input autoFocus inputMode="numeric" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          </label>
          <button className="pill">Turn off</button>
        </form>
      ) : alarm.challenge === 'hold' ? (
        <button
          className={holding ? 'pill hold holding' : 'pill hold'}
          onPointerDown={hold}
          onPointerUp={letGo}
          onPointerLeave={letGo}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && hold()}
          onKeyUp={letGo}
          onBlur={letGo}
        >
          Hold to turn off
        </button>
      ) : (
        <button className="pill" autoFocus onClick={onDismiss}>
          Turn off
        </button>
      )}
      <button className="chip" onClick={onSnooze}>
        Snooze 9 minutes
      </button>
    </div>
  );
}
