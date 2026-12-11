import { useState } from 'react';
import { formatSeconds, parseDuration } from '../lib/duration';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import type { Step } from '../timer/model';
import { expand, MAX_ROUNDS, MAX_STEPS, nextId, parseSequences, parseTimerPresets, type Sequence } from './model';

interface Props {
  /** The length showing now, offered as a new preset. */
  current: number;
  onStart: (steps: Step[] | number) => void;
}

interface Draft {
  id: number;
  name: string;
  rounds: string;
  steps: { name: string; length: string }[];
}

export function TimerPresets({ current, onStart }: Props) {
  const [presets, setPresets] = usePersisted('timer-presets', parseTimerPresets);
  const [sequences, setSequences] = usePersisted('sequences', parseSequences);
  const [naming, setNaming] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [problem, setProblem] = useState('');

  const open = (s?: Sequence) => {
    setProblem('');
    setDraft(
      s
        ? { id: s.id, name: s.name, rounds: String(s.rounds), steps: s.steps.map((x) => ({ name: x.name, length: formatSeconds(x.duration / 1000) })) }
        : { id: nextId(sequences), name: '', rounds: '1', steps: [{ name: 'Work', length: '25:00' }, { name: 'Break', length: '5:00' }] },
    );
  };
  const save = () => {
    const d = draft!;
    const steps = d.steps.map((s) => ({ name: s.name.trim(), duration: parseDuration(s.length) }));
    const rounds = Number(d.rounds);
    if (steps.some((s) => s.duration === null)) return setProblem('Each step needs a length like 25, 1:30 or 1h 20m.');
    if (!Number.isInteger(rounds) || rounds < 1 || rounds > MAX_ROUNDS) return setProblem(`Rounds must be from 1 to ${MAX_ROUNDS}.`);
    const next: Sequence = { id: d.id, name: d.name.trim() || 'My sequence', rounds, steps: steps as Step[] };
    setSequences((list) => (list.some((s) => s.id === next.id) ? list.map((s) => (s.id === next.id ? next : s)) : [...list, next]));
    setDraft(null);
    sounds.press();
  };
  const step = (i: number, change: Partial<Draft['steps'][number]>) => setDraft((d) => ({ ...d!, steps: d!.steps.map((s, j) => (j === i ? { ...s, ...change } : s)) }));

  return (
    <>
      <div className="chips">
        {presets.map((p) => (
          <button
            key={p.id}
            className="chip"
            title={editing ? 'Delete preset' : 'Start this timer'}
            onClick={() => (editing ? setPresets((list) => list.filter((x) => x.id !== p.id)) : onStart(p.duration))}
          >
            {editing && '× '}
            {p.name} {formatSeconds(p.duration / 1000)}
          </button>
        ))}
        {sequences.map((s) => (
          <button key={`s${s.id}`} className="chip sequence" title={editing ? 'Edit sequence' : 'Start this sequence'} onClick={() => (editing ? open(s) : onStart(expand(s)))}>
            {editing ? '✎ ' : '▸ '}
            {s.name}
          </button>
        ))}
        {naming === null ? (
          <>
            <button className="chip quiet" onClick={() => setNaming('')}>
              + Save {formatSeconds(current / 1000)}
            </button>
            <button className="chip quiet" onClick={() => open()}>
              + Sequence
            </button>
            <button className="chip quiet" onClick={() => setEditing((e) => !e)}>
              {editing ? 'Done' : 'Edit'}
            </button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPresets((list) => [...list, { id: nextId(list), name: naming.trim() || 'Timer', duration: current }]);
              setNaming(null);
              sounds.press();
            }}
          >
            <input className="name small" autoFocus aria-label="Preset name" placeholder="Name, then Return" maxLength={20} value={naming} onChange={(e) => setNaming(e.target.value)} onBlur={() => setNaming(null)} />
          </form>
        )}
      </div>

      {draft && (
        <div className="scrim">
          <form
            className="sheet"
            role="dialog"
            aria-label="Sequence"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
          >
            <h2>Sequence</h2>
            <input className="name" autoFocus aria-label="Sequence name" placeholder="Name" maxLength={20} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            {draft.steps.map((s, i) => (
              <div className="chips left" key={i}>
                <input className="name small" aria-label={`Step ${i + 1} name`} placeholder="Step name" maxLength={20} value={s.name} onChange={(e) => step(i, { name: e.target.value })} />
                <input className="name small" aria-label={`Step ${i + 1} length`} placeholder="5:00" value={s.length} onChange={(e) => step(i, { length: e.target.value })} />
                {draft.steps.length > 1 && (
                  <button type="button" className="chip" aria-label={`Remove step ${i + 1}`} onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, j) => j !== i) })}>
                    ×
                  </button>
                )}
              </div>
            ))}
            <div className="chips left">
              {draft.steps.length < MAX_STEPS && (
                <button type="button" className="chip" onClick={() => setDraft({ ...draft, steps: [...draft.steps, { name: '', length: '1:00' }] })}>
                  + Step
                </button>
              )}
              <label className="sub">
                Rounds <input className="name tiny" inputMode="numeric" aria-label="Rounds" value={draft.rounds} onChange={(e) => setDraft({ ...draft, rounds: e.target.value })} />
              </label>
            </div>
            {problem && <p className="warn" role="alert">{problem}</p>}
            <div className="chips left">
              <button className="pill">Save</button>
              <button type="button" className="chip" onClick={() => setDraft(null)}>
                Cancel
              </button>
              {sequences.some((s) => s.id === draft.id) && (
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setSequences((list) => list.filter((s) => s.id !== draft.id));
                    setDraft(null);
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </>
  );
}
