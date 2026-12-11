import { useState } from 'react';
import type { Settings } from '../lib/settings';
import { Analog } from './Analog';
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

export function Clock({ hour12, showSeconds, face, showDate }: Pick<Settings, 'hour12' | 'showSeconds' | 'face' | 'showDate'>) {
  const now = useNow();
  const t = clockParts(now, hour12);
  const label = `${t.hours}:${t.minutes}${showSeconds ? `:${t.seconds}` : ''}${t.period ? ` ${t.period}` : ''}`;
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const period = face !== 'analog' && t.period;
  return (
    <div className="clock">
      {face === 'analog' ? (
        <Analog date={now} showSeconds={showSeconds} label={label} />
      ) : face === 'stacked' ? (
        <div className={showSeconds ? 'time stacked with-seconds' : 'time stacked'} role="timer" aria-label={label}>
          <span aria-hidden="true" className="row">{digits(t.hours.padStart(2, '0'))}</span>
          <span aria-hidden="true" className="row accent">{digits(t.minutes)}</span>
          {showSeconds && <span aria-hidden="true" className="row seconds">{digits(t.seconds)}</span>}
        </div>
      ) : (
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
      )}
      {(showDate || period) && (
        <div className="date">
          {showDate && date}
          {period && <span className="period">{period}</span>}
        </div>
      )}
    </div>
  );
}
