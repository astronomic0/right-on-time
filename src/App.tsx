import { useEffect, useState } from 'react';
import { AlarmView } from './alarm/AlarmView';
import * as alarmModel from './alarm/model';
import { Ringer } from './alarm/Ringer';
import { useAlarms } from './alarm/useAlarms';
import { AtomicView } from './atomic/AtomicView';
import { ClockView } from './clock/ClockView';
import { DatesView } from './dates/DatesView';
import { FocusView } from './focus/FocusView';
import { useFocus } from './focus/useFocus';
import { FunView } from './fun/FunView';
import { parseSaver } from './fun/model';
import { Saver } from './fun/Saver';
import { ACCENTS } from './lib/settings';
import { setSound, sounds } from './lib/sound';
import { useDark } from './lib/useDark';
import { useIdle } from './lib/useIdle';
import { usePersisted } from './lib/usePersisted';
import { useSettings } from './lib/useSettings';
import { useSwipe } from './lib/useSwipe';
import { parseLooks } from './presets/model';
import { StyleSheet } from './presets/StyleSheet';
import { StopwatchView } from './stopwatch/StopwatchView';
import { BUILT_IN, isDark, parseThemes, resolveTheme, textOn } from './theme/themes';
import { TimerView } from './timer/TimerView';
import { useTimers } from './timer/useTimers';
import { useMenuBar } from './useMenuBar';
import { Burst } from './ui/Burst';
import { HelpSheet } from './ui/HelpSheet';
import { useShortcuts } from './ui/useShortcuts';
import { UpdateButton } from './UpdateButton';
import { WorldView } from './world/WorldView';

const MODES = ['Clock', 'Atomic', 'Timer', 'Stopwatch', 'Alarm', 'World', 'Focus', 'Dates', 'Fun'] as const;
type Mode = (typeof MODES)[number];
/** Screens where the controls fade away when left alone. */
const FADES: Mode[] = ['Clock', 'Atomic', 'Timer', 'Stopwatch'];

export function App() {
  const [settings, update] = useSettings();
  const [mode, setMode] = usePersisted<Mode>('mode', (raw) => MODES.find((m) => m === raw) ?? 'Clock');
  const timers = useTimers();
  const alarms = useAlarms();
  const focus = useFocus();
  useMenuBar(timers, alarms, focus, settings);
  const systemDark = useDark();
  const [themes, setThemes] = usePersisted('themes', parseThemes);
  const [looks, setLooks] = usePersisted('looks', parseLooks);
  const [panel, setPanel] = useState<'style' | 'help' | null>(null);
  /** Which way the next screen slides in. */
  const [from, setFrom] = useState(1);
  const idle = useIdle();
  const [saver, setSaver] = usePersisted('saver', parseSaver);
  const [saving, setSaving] = useState(false);
  const away = useIdle(Math.max(1, saver.after) * 60_000);
  const alerting = timers.ringing.length > 0 || !!alarms.ringing;

  useEffect(() => {
    if (away && saver.after && mode === 'Clock' && !panel && !alerting) setSaving(true);
  }, [away]);
  // A ringing timer or alarm always comes first.
  useEffect(() => {
    if (alerting) setSaving(false);
  }, [alerting]);
  const startSaver = () => {
    setSaving(true);
    // Not available everywhere; covering the window is enough there.
    void document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const theme = resolveTheme(settings.theme, themes, systemDark);
  const color = ACCENTS[settings.accent]?.color ?? theme.accent;
  const body = theme.control;

  setSound(settings.sound, settings.pack);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = isDark(theme.bg) ? 'dark' : 'light';
    root.style.setProperty('--bg', theme.bg);
    root.style.setProperty('--ink', theme.ink);
    root.style.setProperty('--accent', color);
    root.style.setProperty('--on-accent', textOn(color));
  }, [theme.bg, theme.ink, color]);

  const show = (next: Mode) => {
    if (next === mode) return;
    setFrom(MODES.indexOf(next) > MODES.indexOf(mode) ? 1 : -1);
    setMode(next);
  };
  const go = (next: Mode) => {
    if (next === mode) return;
    show(next);
    sounds.tap();
  };
  const toggleHours = () => update((s) => ({ hour12: !s.hour12 }));
  const nextTheme = () =>
    update((s) => {
      const ids = ['system', ...BUILT_IN.map((t) => t.id), ...themes.map((t) => t.id)];
      return { theme: ids[(ids.indexOf(s.theme) + 1) % ids.length]!, accent: -1 };
    });
  const toggleSound = () => update((s) => ({ sound: !s.sound }));

  useShortcuts({
    h: toggleHours,
    t: nextTheme,
    m: toggleSound,
    ',': () => setPanel('style'),
    '?': () => setPanel('help'),
    escape: timers.silence,
    ...Object.fromEntries(MODES.map((name, i) => [String(i + 1), () => show(name)])),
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
    <div className={idle && timers.ringing.length === 0 && FADES.includes(mode) ? 'app idle' : 'app'}>
      <header>
        <nav className="tabs chrome" aria-label="Mode">
          {MODES.map((name, i) => (
            <button key={name} className="text" aria-current={name === mode ? 'page' : undefined} title={`${name} (${i + 1})`} onClick={() => go(name)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      <div key={mode} className="screen" style={{ '--from': from } as React.CSSProperties}>
        {mode === 'Clock' && <ClockView settings={settings} update={update} {...shared} />}
        {mode === 'Atomic' && <AtomicView settings={settings} update={update} {...shared} />}
        {mode === 'Timer' && <TimerView timers={timers} {...shared} />}
        {mode === 'Stopwatch' && <StopwatchView {...shared} />}
        {mode === 'Alarm' && <AlarmView alarms={alarms} settings={settings} update={update} />}
        {mode === 'World' && <WorldView hour12={settings.hour12} color={color} theme={theme} />}
        {mode === 'Focus' && <FocusView focus={focus} {...shared} />}
        {mode === 'Dates' && <DatesView hour12={settings.hour12} />}
        {mode === 'Fun' && <FunView hour12={settings.hour12} saver={saver} setSaver={setSaver} startSaver={startSaver} {...shared} />}
      </div>
      <footer className="chrome">
        <span className="version">v{__APP_VERSION__}</span>
        <UpdateButton />
        <nav>
          {text(settings.hour12 ? '12h' : '24h', toggleHours, '12 or 24 hour (H)')}
          {text('Style', () => setPanel('style'), 'Themes, faces, sounds and backup (,)')}
          {text(settings.sound ? 'Clicks on' : 'Clicks off', toggleSound, 'Click sounds (M). Timers always ring.')}
          {text('?', () => setPanel('help'), 'Shortcuts and what’s new (?)')}
        </nav>
      </footer>
      {panel === 'help' && <HelpSheet onClose={() => setPanel(null)} />}
      {panel === 'style' && (
        <StyleSheet
          settings={settings}
          update={update}
          theme={theme}
          themes={themes}
          setThemes={setThemes}
          looks={looks}
          setLooks={setLooks}
          onClose={() => setPanel(null)}
        />
      )}
      {saving && !alerting && <Saver face={saver.face} hour12={settings.hour12} onClose={() => setSaving(false)} />}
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
