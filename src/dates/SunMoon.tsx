import { useState } from 'react';
import { clockParts } from '../clock/format';
import { useNow } from '../clock/useNow';
import { usePersisted } from '../lib/usePersisted';
import { CITIES, defaultCities } from '../world/cities';
import { wallTime } from '../world/zones';
import { isDate, parts, today } from './calendar';
import { moonLit, moonName, moonPhase, nextMoon, sunTimes } from './sky';

const HOME = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The lit part of the moon: half the rim, closed by the edge of the shadow. */
function Moon({ phase }: { phase: number }) {
  const waxing = phase < 0.5;
  const bulge = Math.cos(phase * 2 * Math.PI) * 46;
  const path = `M50 4 A46 46 0 0 ${waxing ? 1 : 0} 50 96 A${Math.abs(bulge)} 46 0 0 ${bulge > 0 === waxing ? 0 : 1} 50 4`;
  return (
    <svg viewBox="0 0 100 100" className="moon" aria-hidden="true">
      <circle cx="50" cy="50" r="46" />
      <path d={path} />
    </svg>
  );
}

export function SunMoon({ hour12 }: { hour12: boolean }) {
  const [name, setName] = usePersisted('sun-city', (raw) => CITIES.find((c) => c.name === raw)?.name ?? defaultCities(HOME)[0]!);
  const [picked, setPicked] = useState('');
  const now = useNow().getTime();
  const city = CITIES.find((c) => c.name === name)!;
  // "Today" is the date in the chosen city, which may differ from here.
  const date = isDate(picked) ? picked : today(wallTime(new Date(now), city.zone).getTime() + new Date(now).getTimezoneOffset() * 60_000);
  const [y, m, d] = parts(date);
  const sun = sunTimes(y, m, d, city.lat, city.lon);
  const moonAt = picked ? sun.noon : now;
  const phase = moonPhase(moonAt);

  const time = (at: number) => {
    const wall = wallTime(new Date(Math.round(at / 60_000) * 60_000), city.zone);
    const t = clockParts(new Date(2000, 0, 1, wall.getUTCHours(), wall.getUTCMinutes()), hour12);
    return `${t.hours}:${t.minutes}${t.period ? ` ${t.period}` : ''}`;
  };
  const day = (at: number) => new Date(at).toLocaleDateString([], { timeZone: city.zone, day: 'numeric', month: 'short' });
  const length = sun.kind === 'normal' ? Math.round((sun.set - sun.rise) / 60_000) : sun.kind === 'always-up' ? 24 * 60 : 0;

  return (
    <div className="panel">
      <div className="chips">
        <select className="name" aria-label="City" value={name} onChange={(e) => setName(e.target.value)}>
          {CITIES.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <input className="name" type="date" aria-label="Date" value={date} onChange={(e) => setPicked(e.target.value)} />
        <button className="chip" disabled={!picked} onClick={() => setPicked('')}>
          Today
        </button>
      </div>
      <div className="tally three">
        <div>
          <strong>{sun.kind === 'normal' ? time(sun.rise) : '–'}</strong>
          <span>sunrise</span>
        </div>
        <div>
          <strong>{sun.kind === 'normal' ? time(sun.set) : '–'}</strong>
          <span>sunset</span>
        </div>
        <div>
          <strong>
            {Math.floor(length / 60)}h {length % 60}m
          </strong>
          <span>of daylight</span>
        </div>
      </div>
      <p className="sub">
        {sun.kind === 'always-up' ? 'The sun does not set on this day.' : sun.kind === 'always-down' ? 'The sun does not rise on this day.' : `Sun highest at ${time(sun.noon)}`} · times in {city.name}
      </p>
      <div className="lunar">
        <Moon phase={phase} />
        <div>
          <strong>{moonName(phase)}</strong>
          <span>{Math.round(moonLit(phase) * 100)}% lit</span>
          <span>
            Next full {day(nextMoon(moonAt, 0.5))} · next new {day(nextMoon(moonAt, 0))}
          </span>
        </div>
      </div>
    </div>
  );
}
