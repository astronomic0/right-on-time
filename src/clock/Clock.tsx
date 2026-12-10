import { useState } from 'react';
import { clockParts } from './format';
import { useNow } from './useNow';

/** One character that rolls when it changes. */
function Digit({ value }: { value: string }) {
  const [pair, setPair] = useState({ value, previous: '' });
  if (pair.value !== value) setPair({ value, previous: pair.value });
  return (
    <span className="digit">
      {pair.previous && (
        <span key={`out-${pair.value}`} className="digit-out">
          {pair.previous}
        </span>
      )}
      <span key={pair.value} className={pair.previous ? 'digit-in' : undefined}>
        {pair.value}
      </span>
    </span>
  );
}

const digits = (text: string) => [...text].map((c, i) => <Digit key={text.length - i} value={c} />);

export function Clock({ hour12, showSeconds }: { hour12: boolean; showSeconds: boolean }) {
  const now = useNow();
  const t = clockParts(now, hour12);
  const label = `${t.hours}:${t.minutes}${showSeconds ? `:${t.seconds}` : ''}${t.period ? ` ${t.period}` : ''}`;
  return (
    <div className="clock">
      <div className={showSeconds ? 'time with-seconds' : 'time'} role="timer" aria-label={label}>
        <span aria-hidden="true" className="row">
          {digits(t.hours)}
          <span className="colon">:</span>
          {digits(t.minutes)}
          {showSeconds && (
            <>
              <span className="colon">:</span>
              <span className="seconds">{digits(t.seconds)}</span>
            </>
          )}
        </span>
      </div>
      <div className="date">
        {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        {t.period && <span className="period">{t.period}</span>}
      </div>
    </div>
  );
}
