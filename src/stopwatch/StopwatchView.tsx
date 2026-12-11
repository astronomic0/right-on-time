import { useState } from 'react';
import { formatStopwatch } from '../lib/duration';
import { usePersisted } from '../lib/usePersisted';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { LiveTime } from '../ui/LiveTime';
import { useShortcuts } from '../ui/useShortcuts';
import * as model from './model';

export function StopwatchView({ color, body }: { color: string; body: string }) {
  const [watch, setWatch] = usePersisted('stopwatch', model.parseStopwatch);
  const [copied, setCopied] = useState<number | null>(null);
  const running = watch.startedAt !== null;
  const laps = model.laps(watch);

  const toggle = () => setWatch((s) => model.toggle(s, Date.now()));
  const lapOrReset = () => setWatch((s) => (s.startedAt === null ? model.ZERO : model.lap(s, Date.now())));
  const copy = () => {
    const rows = laps.map((l) => `${l.number}\t${formatStopwatch(l.split)}\t${formatStopwatch(l.total)}`);
    void navigator.clipboard.writeText(['Lap\tSplit\tTotal', ...rows].join('\n')).then(() => setCopied(laps.length));
  };

  useShortcuts({ ' ': toggle, l: () => running && lapOrReset(), r: () => !running && lapOrReset() });

  return (
    <>
      <main>
        <div className="stage">
          <LiveTime read={() => formatStopwatch(model.elapsed(watch, Date.now()))} />
          {laps.length > 0 && (
            <>
              <ol className="laps" reversed>
                {[...laps].reverse().map((l) => (
                  <li key={l.number} className={l.rank ?? ''}>
                    <span>
                      Lap {l.number}
                      {l.rank && ` · ${l.rank}`}
                    </span>
                    <span>{formatStopwatch(l.split)}</span>
                    <span>{formatStopwatch(l.total)}</span>
                  </li>
                ))}
              </ol>
              <button className="chip" onClick={copy}>
                {copied === laps.length ? 'Copied' : 'Copy laps'}
              </button>
            </>
          )}
        </div>
      </main>
      <div className="controls chrome">
        <Control caption={running ? 'Stop' : 'Start'}>
          <PushButton label={running ? 'Stop stopwatch' : 'Start stopwatch'} on={running} color={color} body={body} onToggle={toggle} />
        </Control>
        <Control caption={running ? 'Lap' : 'Reset'}>
          <PushButton label={running ? 'Record lap' : 'Reset stopwatch'} on={false} color={color} body={body} onToggle={lapOrReset} />
        </Control>
      </div>
    </>
  );
}
