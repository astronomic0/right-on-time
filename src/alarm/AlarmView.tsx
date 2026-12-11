import { useState } from 'react';
import { clockParts } from '../clock/format';
import { PACKS, type Settings } from '../lib/settings';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { nextId } from '../presets/model';
import * as model from './model';
import type { Alarms } from './useAlarms';

interface Props {
  alarms: Alarms;
  settings: Settings;
  update: (change: (s: Settings) => Partial<Settings>) => void;
}

const blank = (id: number): model.Alarm => ({
  id, hour: 7, minute: 0, days: Array(7).fill(false), label: '', challenge: 'none', enabled: true, since: Date.now(), snoozedUntil: null, missed: null,
});
const two = (n: number) => String(n).padStart(2, '0');

function when(due: number, hour12: boolean) {
  const date = new Date(due);
  const t = clockParts(date, hour12);
  const day = date.toDateString() === new Date().toDateString() ? 'today' : date.toLocaleDateString(undefined, { weekday: 'long' });
  return `${day} at ${t.hours}:${t.minutes}${t.period ? ` ${t.period}` : ''}`;
}

export function AlarmView({ alarms, settings, update }: Props) {
  const [draft, setDraft] = useState<model.Alarm | null>(null);
  const [presets, setPresets] = usePersisted('alarm-presets', model.parseAlarms);
  const hour12 = settings.hour12;
  const sorted = [...alarms.alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));

  const askToNotify = () => {
    if (!window.desktop && typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
  };
  const save = () => {
    const armed = model.arm(draft!, Date.now());
    alarms.setAlarms((list) => (list.some((a) => a.id === armed.id) ? list.map((a) => (a.id === armed.id ? armed : a)) : [...list, armed]));
    setDraft(null);
    askToNotify();
    sounds.press();
  };
  const remove = () => {
    alarms.setAlarms((list) => list.filter((a) => a.id !== draft!.id));
    setDraft(null);
  };
  const edit = (change: Partial<model.Alarm>) => setDraft((d) => ({ ...d!, ...change }));

  if (draft) {
    return (
      <main>
        <form
          className="stage editor"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
        >
          <input
            type="time"
            className="alarm-time"
            aria-label="Alarm time"
            required
            autoFocus
            value={`${two(draft.hour)}:${two(draft.minute)}`}
            onChange={(e) => {
              const [hour, minute] = e.target.value.split(':').map(Number);
              if (Number.isInteger(hour) && Number.isInteger(minute)) edit({ hour, minute });
            }}
          />
          <input className="name" aria-label="Name" placeholder="Name (optional)" maxLength={40} value={draft.label} onChange={(e) => edit({ label: e.target.value })} />
          <div className="chips" role="group" aria-label="Repeat on">
            {model.DAY_NAMES.map((name, i) => (
              <button key={name} type="button" className={draft.days[i] ? 'chip active' : 'chip'} aria-pressed={draft.days[i]} onClick={() => edit({ days: draft.days.map((d, j) => (j === i ? !d : d)) })}>
                {name}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="To turn it off">
            <span className="sub">To turn off:</span>
            {model.CHALLENGES.map((c) => (
              <button key={c.id} type="button" className={draft.challenge === c.id ? 'chip active' : 'chip'} aria-pressed={draft.challenge === c.id} onClick={() => edit({ challenge: c.id })}>
                {c.name}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Sound">
            <span className="sub">Sound:</span>
            {[undefined, ...PACKS].map((p) => (
              <button
                key={p ?? 'default'}
                type="button"
                className={draft.sound === p ? 'chip active' : 'chip'}
                aria-pressed={draft.sound === p}
                onClick={() => {
                  edit({ sound: p });
                  sounds.ring(p);
                }}
              >
                {p ? p[0]!.toUpperCase() + p.slice(1) : 'App sound'}
              </button>
            ))}
          </div>
          <div className="chips">
            <span className="sub">Presets:</span>
            {presets.map((p) => (
              <span key={p.id} className="pair">
                <button type="button" className="chip" onClick={() => edit({ hour: p.hour, minute: p.minute, days: p.days, label: p.label, challenge: p.challenge, sound: p.sound })}>
                  {p.label || 'Preset'} {two(p.hour)}:{two(p.minute)}
                </button>
                <button type="button" className="chip" aria-label="Delete preset" onClick={() => setPresets((list) => list.filter((x) => x.id !== p.id))}>
                  ×
                </button>
              </span>
            ))}
            <button type="button" className="chip" onClick={() => setPresets((list) => [...list, { ...draft, id: nextId(list) }])}>
              + Save as preset
            </button>
          </div>
          <div className="chips">
            <button className="pill">Save</button>
            <button type="button" className="chip" onClick={() => setDraft(null)}>
              Cancel
            </button>
            {alarms.alarms.some((a) => a.id === draft.id) && (
              <button type="button" className="chip" onClick={remove}>
                Delete
              </button>
            )}
          </div>
        </form>
      </main>
    );
  }

  return (
    <>
      <main>
        <div className="stage">
          <div className="sub">{alarms.next ? `Next alarm ${when(alarms.next, hour12)}` : 'No alarms are on'}</div>
          <ul className="alarms">
            {sorted.map((a) => {
              const t = clockParts(new Date(2000, 0, 1, a.hour, a.minute), hour12);
              return (
                <li key={a.id} className={a.enabled ? '' : 'off'}>
                  <button className="alarm" onClick={() => setDraft({ ...a })} title="Edit">
                    <strong>
                      {t.hours}:{t.minutes}
                      {t.period && <small> {t.period}</small>}
                    </strong>
                    <span>
                      {[a.label, model.describeDays(a.days)].filter(Boolean).join(' · ')}
                      {a.snoozedUntil && ' · snoozing'}
                      {a.missed && ` · missed ${when(a.missed, hour12)}`}
                    </span>
                  </button>
                  <button
                    className="switch"
                    role="switch"
                    aria-checked={a.enabled}
                    aria-label={`Alarm ${t.hours}:${t.minutes}`}
                    onClick={() => {
                      alarms.change(a.id, a.enabled ? model.disarm : model.arm);
                      if (!a.enabled) askToNotify();
                      sounds.press();
                    }}
                  />
                </li>
              );
            })}
          </ul>
          <button className="pill" onClick={() => setDraft(blank(Math.max(0, ...alarms.alarms.map((a) => a.id)) + 1))}>
            + New alarm
          </button>
        </div>
      </main>
      <div className="note chrome">
        {window.desktop ? (
          <label>
            <input type="checkbox" checked={settings.keepAwake} onChange={() => update((s) => ({ keepAwake: !s.keepAwake }))} />
            Keep this Mac awake while an alarm or timer is set. Closing the lid or quitting still stops them.
          </label>
        ) : (
          'On the web, alarms ring only while this page is open and the computer is awake.'
        )}
      </div>
    </>
  );
}
