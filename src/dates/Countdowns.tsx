import { useState } from 'react';
import { useNow } from '../clock/useNow';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { nextId } from '../presets/model';
import { isDate, longDate, today } from './calendar';
import { inOrder, MAX_EVENTS, parseEvents, type Occasion } from './events';

export function Countdowns() {
  const [events, setEvents] = usePersisted('events', parseEvents);
  const [draft, setDraft] = useState<Occasion | null>(null);
  const [problem, setProblem] = useState('');
  const now = useNow().getTime();

  const open = (e?: Occasion) => {
    setProblem('');
    setDraft(e ?? { id: nextId(events), name: '', date: today(now), time: '', yearly: false });
  };
  const change = (part: Partial<Occasion>) => setDraft((d) => ({ ...d!, ...part }));

  if (draft) {
    const existing = events.some((e) => e.id === draft.id);
    return (
      <form
        className="editor panel"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isDate(draft.date)) return setProblem('Pick a full date.');
          const next = { ...draft, name: draft.name.trim() || 'Event' };
          setEvents((list) => (existing ? list.map((x) => (x.id === next.id ? next : x)) : [...list, next]));
          setDraft(null);
          sounds.press();
        }}
        onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
      >
        <input className="name" autoFocus aria-label="Event name" placeholder="What are you counting to?" maxLength={30} value={draft.name} onChange={(e) => change({ name: e.target.value })} />
        <div className="chips">
          <input className="name" type="date" aria-label="Date" value={draft.date} onChange={(e) => change({ date: e.target.value })} />
          <input className="name" type="time" aria-label="Time (optional)" value={draft.time} onChange={(e) => change({ time: e.target.value })} />
        </div>
        <label className="field">
          <input type="checkbox" checked={draft.yearly} onChange={(e) => change({ yearly: e.target.checked })} />
          Every year
        </label>
        {problem && <p className="warn" role="alert">{problem}</p>}
        <div className="chips">
          <button className="pill">Save</button>
          <button type="button" className="chip" onClick={() => setDraft(null)}>
            Cancel
          </button>
          {existing && (
            <button
              type="button"
              className="chip"
              onClick={() => {
                setEvents((list) => list.filter((x) => x.id !== draft.id));
                setDraft(null);
              }}
            >
              Delete
            </button>
          )}
        </div>
      </form>
    );
  }

  const [first, ...rest] = inOrder(events, now);
  return (
    <div className="panel">
      {first ? (
        <button className="headline" onClick={() => open(first.event)} title="Edit">
          <strong style={{ '--length': Math.max(6, first.value.length) } as React.CSSProperties}>{first.value}</strong>
          <span>
            {first.event.name} · {longDate(first.date)}
          </span>
        </button>
      ) : (
        <p className="sub">Count down to a birthday, a trip or a deadline.</p>
      )}
      <ul className="events">
        {rest.map((x) => (
          <li key={x.event.id} className={x.past ? 'past' : ''}>
            <button onClick={() => open(x.event)} title="Edit">
              <span>
                <strong>{x.event.name}</strong>
                <em>{longDate(x.date)}</em>
              </span>
              <b>{x.value}</b>
            </button>
          </li>
        ))}
      </ul>
      {events.length < MAX_EVENTS && (
        <button className="chip" onClick={() => open()}>
          + New countdown
        </button>
      )}
    </div>
  );
}
