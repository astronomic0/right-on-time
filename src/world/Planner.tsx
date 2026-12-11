import { lazy, Suspense, useState } from 'react';
import { clockParts } from '../clock/format';
import { sounds } from '../lib/sound';
import type { Theme } from '../theme/themes';
import type { City } from './cities';
import { bestHours, dayStart, HOUR, hourKind, minuteAt, STEP } from './plan';
import { compare, wallTime } from './zones';

// The map data loads the first time it is wanted.
const DayMap = lazy(() => import('./DayMap').then((m) => ({ default: m.DayMap })));

interface Props {
  now: number;
  home: string;
  cities: City[];
  hour12: boolean;
  color: string;
  theme: Theme;
}

export function Planner({ now, home, cities, hour12, color, theme }: Props) {
  const [offset, setOffset] = useState(0);
  /** Minutes after midnight here. Null follows the clock. */
  const [picked, setPicked] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const start = dayStart(now, offset);
  const current = new Date(now);
  const minute = picked ?? current.getHours() * 60 + current.getMinutes();
  const at = start + minute * 60_000;

  const time = (zone: string, when = at) => {
    const wall = wallTime(new Date(when), zone);
    const t = clockParts(new Date(2000, 0, 1, wall.getUTCHours(), wall.getUTCMinutes()), hour12);
    return `${t.hours}:${t.minutes}${t.period ? ` ${t.period}` : ''}`;
  };
  const date = new Date(at).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  const rows = [{ name: 'You', zone: home }, ...cities.filter((c) => c.zone !== home)];

  const best = bestHours(start, rows.map((r) => r.zone));
  const range = ([from, to]: [number, number]) => `${time(home, start + from * HOUR)} to ${time(home, start + to * HOUR)}`;
  const summary =
    rows.length < 2
      ? 'Add a city in another time zone to compare.'
      : best.kind === 'work'
        ? `Office hours for everyone: ${best.runs.map(range).join(', ')} your time`
        : best.kind === 'awake'
          ? `No shared office hours. Everyone is awake ${best.runs.map(range).join(', ')} your time`
          : 'No hour suits everyone on this day.';

  const drag = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const next = minuteAt((e.clientX - box.left) / box.width);
    if (next === picked) return;
    setPicked(next);
    sounds.detent();
  };
  const turnDay = (by: number) => {
    setPicked(minute - (minute % STEP));
    setOffset((o) => o + by);
    sounds.tap();
  };
  const copy = async () => {
    const lines = rows.map((r) => {
      const day = compare(new Date(at), r.zone, home).day;
      return `${r.name === 'You' ? home.split('/').pop()!.replace(/_/g, ' ') : r.name}: ${time(r.zone)}${day === 'Today' ? '' : ` (${day === 'Tomorrow' ? 'next day' : 'day before'})`}`;
    });
    try {
      await navigator.clipboard.writeText([date, ...lines].join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The clipboard can be refused; there is nothing to fall back to.
    }
    sounds.tap();
  };

  return (
    <div className="planner">
      <div className="chips">
        <button className="chip" aria-label="Day before" onClick={() => turnDay(-1)}>
          ‹
        </button>
        <span className="when">{date}</span>
        <button className="chip" aria-label="Day after" onClick={() => turnDay(1)}>
          ›
        </button>
        <button
          className="chip"
          disabled={picked === null && offset === 0}
          onClick={() => {
            setPicked(null);
            setOffset(0);
            sounds.tap();
          }}
        >
          Now
        </button>
        <button className="chip" onClick={copy}>
          {copied ? 'Copied' : 'Copy times'}
        </button>
      </div>
      <Suspense fallback={<div className="daymap" />}>
        <DayMap at={at} cities={cities} color={color} ocean={theme.ocean} land={theme.land} />
      </Suspense>
      <input
        type="range"
        className="scrub"
        aria-label="Time of day"
        aria-valuetext={time(home)}
        min={0}
        max={24 * 60 - STEP}
        step={STEP}
        value={Math.min(minute, 24 * 60 - STEP)}
        onChange={(e) => {
          setPicked(Number(e.target.value));
          sounds.detent();
        }}
      />
      <ul className="strips">
        {rows.map((r) => {
          const day = compare(new Date(at), r.zone, home).day;
          return (
            <li key={r.name}>
              <span className="who">{r.name}</span>
              <div
                className="strip"
                title="Bright is office hours (9 to 5), dim is awake (7 AM to 10 PM), grey is night. Drag to change the time."
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag(e);
                }}
                onPointerMove={(e) => e.buttons === 1 && drag(e)}
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <i key={h} className={hourKind(start + h * HOUR, r.zone)} />
                ))}
                <b style={{ left: `${(minute / (24 * 60)) * 100}%` }} />
              </div>
              <span className="then">
                {time(r.zone)}
                {day !== 'Today' && <small> {day === 'Tomorrow' ? '+1' : '−1'}</small>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="sub">{summary}</p>
    </div>
  );
}
