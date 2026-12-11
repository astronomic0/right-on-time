import { useEffect } from 'react';
import { AlarmView } from './alarm/AlarmView';
import * as alarmModel from './alarm/model';
import { Ringer } from './alarm/Ringer';
import { useAlarms } from './alarm/useAlarms';
import { AtomicView } from './atomic/AtomicView';
import { ClockView } from './clock/ClockView';
import { ACCENTS, THEMES } from './lib/settings';
import { setSoundEnabled, sounds } from './lib/sound';
import { useDark } from './lib/useDark';
import { useIdle } from './lib/useIdle';
import { usePersisted } from './lib/usePersisted';
import { useSettings } from './lib/useSettings';
import { useSwipe } from './lib/useSwipe';
import { StopwatchView } from './stopwatch/StopwatchView';
import { TimerView } from './timer/TimerView';
import { useTimers } from './timer/useTimers';
import { useMenuBar } from './useMenuBar';
import { Burst } from './ui/Burst';
import { useShortcuts } from './ui/useShortcuts';
import { UpdateButton } from './UpdateButton';
import { WorldView } from './world/WorldView';

const THEME_NAMES = { system: 'Auto', light: 'Light', dark: 'Dark' };
const MODES = ['Clock', 'Atomic', 'Timer', 'Stopwatch', 'Alarm', 'World'] as const;
type Mode = (typeof MODES)[number];

export function App() {
  const [settings, update] = useSettings();
  const [mode, setMode] = usePersisted<Mode>('mode', (raw) => MODES.find((m) => m === raw) ?? 'Clock');
  const timers = useTimers();
  const alarms = useAlarms();
  useMenuBar(timers, alarms, settings);
  const dark = useDark(settings.theme);
  const idle = useIdle();
  const color = ACCENTS[settings.accent]!.color;
  const body = dark ? '#34343b' : '#e4e1da';

  setSoundEnabled(settings.sound);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.setProperty('--accent', color);
  }, [dark, color]);

  const go = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    sounds.tap();
  };
  const toggleHours = () => update((s) => ({ hour12: !s.hour12 }));
  const nextTheme = () => update((s) => ({ theme: THEMES[(THEMES.indexOf(s.theme) + 1) % THEMES.length]! }));
  const toggleSound = () => update((s) => ({ sound: !s.sound }));

  useShortcuts({
    h: toggleHours,
    t: nextTheme,
    m: toggleSound,
    escape: timers.silence,
    ...Object.fromEntries(MODES.map((name, i) => [String(i + 1), () => setMode(name)])),
  });
  useSwipe((direction) => {
    const next = MODES[MODES.indexOf(mode) + direction];
    if (next) go(next);
  });

  const text = (label: string, action: () => void, title: string) => (
    <button
      className="text"
      title={title}
      onClick={() => {
        action();
        sounds.tap();
      }}
    >
      {label}
    </button>
  );

  const shared = { color, body };
  return (
    <div className={idle && timers.ringing.length === 0 && mode !== 'Alarm' && mode !== 'World' ? 'app idle' : 'app'}>
      <header>
        <nav className="tabs chrome" aria-label="Mode">
          {MODES.map((name, i) => (
            <button key={name} className="text" aria-current={name === mode ? 'page' : undefined} title={`${name} (${i + 1})`} onClick={() => go(name)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      {mode === 'Clock' && <ClockView settings={settings} update={update} {...shared} />}
      {mode === 'Atomic' && <AtomicView settings={settings} update={update} {...shared} />}
      {mode === 'Timer' && <TimerView timers={timers} {...shared} />}
      {mode === 'Stopwatch' && <StopwatchView {...shared} />}
      {mode === 'Alarm' && <AlarmView alarms={alarms} settings={settings} update={update} />}
      {mode === 'World' && <WorldView hour12={settings.hour12} color={color} dark={dark} />}
      <footer className="chrome">
        <span className="version">v{__APP_VERSION__}</span>
        <UpdateButton />
        <nav>
          {text(settings.hour12 ? '12h' : '24h', toggleHours, '12 or 24 hour (H)')}
          {text(THEME_NAMES[settings.theme], nextTheme, 'Appearance (T)')}
          {text(settings.sound ? 'Clicks on' : 'Clicks off', toggleSound, 'Click sounds (M). Timers always ring.')}
        </nav>
      </footer>
      {alarms.ringing && (
        <Ringer
          key={alarms.ringing.id}
          alarm={alarms.ringing}
          hour12={settings.hour12}
          onSnooze={() => alarms.change(alarms.ringing!.id, alarmModel.snooze)}
          onDismiss={() => alarms.change(alarms.ringing!.id, alarmModel.dismiss)}
        />
      )}
      {timers.ringing.length > 0 && (
        <>
          <Burst key={timers.ringing.map((x) => x.id).join()} color={color} />
          <div className="alert" role="alert">
            <strong>Time’s up</strong>
            <button className="pill" onClick={timers.silence}>
              Silence (Esc)
            </button>
          </div>
        </>
      )}
    </div>
  );
}
