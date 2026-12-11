import { lazy, Suspense, useState } from 'react';
import { clockParts } from '../clock/format';
import { useNow } from '../clock/useNow';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { isDark, type Theme } from '../theme/themes';
import { useShortcuts } from '../ui/useShortcuts';
import { CITIES, MAX_CITIES, parseCities, type City } from './cities';
import { Planner } from './Planner';
import { compare } from './zones';

// The 3D globe and its map load the first time they are wanted.
const Globe = lazy(() => import('./Globe').then((m) => ({ default: m.Globe })));

const VIEWS = ['Grid', 'List', 'Globe', 'Plan'] as const;
const HOME = Intl.DateTimeFormat().resolvedOptions().timeZone;

function Face({ hour, minute }: { hour: number; minute: number }) {
  const hand = (turns: number, length: number, width: number, className = '') => (
    <line x1="50" y1="50" x2={50 + Math.sin(turns * Math.PI * 2) * length} y2={50 - Math.cos(turns * Math.PI * 2) * length} strokeWidth={width} className={className} />
  );
  return (
    <svg viewBox="0 0 100 100" className={hour >= 6 && hour < 18 ? 'face day' : 'face night'} aria-hidden="true">
      <circle cx="50" cy="50" r="47" />
      {hand(((hour % 12) + minute / 60) / 12, 24, 7)}
      {hand(minute / 60, 37, 4, 'minute')}
    </svg>
  );
}

export function WorldView({ hour12, color, theme }: { hour12: boolean; color: string; theme: Theme }) {
  const [names, setNames] = usePersisted('cities', (raw) => parseCities(raw, HOME));
  const [view, setView] = usePersisted<(typeof VIEWS)[number]>('world-view', (raw) => VIEWS.find((v) => v === raw) ?? 'Grid');
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState<string>();
  const [dragged, setDragged] = useState<string>();
  const now = useNow();
  const cities = names.map((n) => CITIES.find((c) => c.name === n)!);

  const read = (c: City) => {
    const info = compare(now, c.zone, HOME);
    const t = clockParts(new Date(2000, 0, 1, info.hour, info.minute), hour12);
    return { ...info, time: `${t.hours}:${t.minutes}`, period: t.period };
  };

  const matches = query.trim()
    ? CITIES.filter((c) => !names.includes(c.name) && c.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 5)
    : [];
  const add = (c: City) => {
    setNames((list) => [...list, c.name]);
    setFocus(c.name);
    setQuery('');
    sounds.press();
  };
  const remove = (name: string) => {
    setNames((list) => list.filter((n) => n !== name));
    sounds.tap();
  };
  const moveTo = (target: string) => {
    if (!dragged || dragged === target) return;
    setNames((list) => {
      const rest = list.filter((n) => n !== dragged);
      rest.splice(list.indexOf(target), 0, dragged);
      return rest;
    });
  };

  useShortcuts({ v: () => setView((v) => VIEWS[(VIEWS.indexOf(v) + 1) % VIEWS.length]!) });

  const removeButton = (c: City) => (
    <button className="remove" aria-label={`Remove ${c.name}`} onClick={() => remove(c.name)}>
      ×
    </button>
  );

  return (
    <>
      <main>
        <div className="stage world">
          <div className="chips" role="group" aria-label="View">
            {VIEWS.map((v) => (
              <button key={v} className={v === view ? 'chip active' : 'chip'} onClick={() => setView(v)} title="V">
                {v}
              </button>
            ))}
          </div>
          {cities.length === 0 && <p className="sub">Search below to add a city.</p>}
          {view === 'Grid' && (
            <div className="grid">
              {cities.map((c) => {
                const r = read(c);
                return (
                  <div key={c.name} className="tile" draggable onDragStart={() => setDragged(c.name)} onDragEnter={() => moveTo(c.name)} onDragOver={(e) => e.preventDefault()} onDragEnd={() => setDragged(undefined)}>
                    {removeButton(c)}
                    <Face hour={r.hour} minute={r.minute} />
                    <strong>
                      {r.time}
                      {r.period && <small> {r.period}</small>}
                    </strong>
                    <span>{c.name}</span>
                    <em>
                      {r.day} · {r.difference}
                    </em>
                  </div>
                );
              })}
            </div>
          )}
          {view === 'List' && (
            <ul className="cities">
              {cities.map((c) => {
                const r = read(c);
                return (
                  <li key={c.name}>
                    <span>
                      <strong>{c.name}</strong>
                      <em>
                        {r.day} · {r.difference}
                      </em>
                    </span>
                    <b>
                      {r.time}
                      {r.period && <small> {r.period}</small>}
                    </b>
                    {removeButton(c)}
                  </li>
                );
              })}
            </ul>
          )}
          {view === 'Plan' && <Planner now={now.getTime()} home={HOME} cities={cities} hour12={hour12} color={color} theme={theme} />}
          {view === 'Globe' && (
            <>
              <Suspense fallback={<div className="globe" />}>
                <Globe cities={cities} focus={cities.find((c) => c.name === focus) ?? cities[0]} color={color} dark={isDark(theme.bg)} ocean={theme.ocean} land={theme.land} label={(c) => `${c.name} ${read(c).time}`} />
              </Suspense>
              <div className="chips">
                {cities.map((c) => (
                  <button key={c.name} className="chip" onClick={() => setFocus(c.name)}>
                    {c.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
      <div className="note chrome">
        {names.length >= MAX_CITIES ? (
          `${MAX_CITIES} cities is the most. Remove one to add another.`
        ) : (
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (matches[0]) add(matches[0]);
            }}
          >
            {matches.length > 0 && (
              <div className="chips">
                {matches.map((c) => (
                  <button key={c.name} type="button" className="chip" onClick={() => add(c)}>
                    + {c.name}
                  </button>
                ))}
              </div>
            )}
            <input className="name" aria-label="Add a city" placeholder="Add a city…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </form>
        )}
      </div>
    </>
  );
}
