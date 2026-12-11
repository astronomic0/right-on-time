import { useEffect } from 'react';
import changelog from '../../CHANGELOG.md?raw';
import { notesFor } from '../lib/changelog';

const SHORTCUTS: [keys: string, does: string][] = [
  ['1 – 9', 'Switch screen'],
  ['H', '12 or 24 hour'],
  ['T', 'Next theme'],
  [',', 'Open Style'],
  ['M', 'Clicks on or off'],
  ['?', 'This panel'],
  ['S', 'Seconds (Clock, Atomic)'],
  ['I', 'Milliseconds (Atomic)'],
  ['Space', 'Start or pause (Timer, Stopwatch, Focus, Fun)'],
  ['Return', 'Type a timer length'],
  ['R', 'Reset, end (Focus, Fun), sync (Atomic)'],
  ['L', 'Lap'],
  ['N', 'Skip a part (Focus)'],
  ['V', 'Next view (World, Focus, Dates, Fun)'],
  ['P', 'Pause a chess game'],
  ['B', 'Tap a tempo (Metronome)'],
  ['↑ ↓', 'Tempo (Metronome)'],
  ['Esc', 'Silence a timer, close a panel'],
];

export function HelpSheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose]);

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Help">
        <div className="sheet-head">
          <h2>Shortcuts</h2>
          <button className="pill" autoFocus onClick={onClose}>
            Done
          </button>
        </div>
        <dl className="shortcuts">
          {SHORTCUTS.map(([keys, does]) => (
            <div key={keys}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
        <h2>What’s new in {__APP_VERSION__}</h2>
        {notesFor(changelog, __APP_VERSION__).map((group) => (
          <section key={group.heading}>
            <h3>{group.heading}</h3>
            <ul className="news">
              {group.items.map((item) => (
                <li key={item.title + item.text}>
                  <strong>{item.title}</strong> {/* Every other piece sits between ** marks. */}
                  {item.text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
