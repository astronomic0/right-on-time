import { useEffect } from 'react';
import { Clock } from './clock/Clock';
import { ACCENTS, THEMES } from './lib/settings';
import { setSoundEnabled, sounds } from './lib/sound';
import { useDark } from './lib/useDark';
import { useIdle } from './lib/useIdle';
import { useSettings } from './lib/useSettings';
import { Dial } from './three/Dial';
import { PushButton } from './three/PushButton';
import { UpdateButton } from './UpdateButton';

const THEME_NAMES = { system: 'Auto', light: 'Light', dark: 'Dark' };

export function App() {
  const [settings, update] = useSettings();
  const dark = useDark(settings.theme);
  const idle = useIdle();
  const accent = ACCENTS[settings.accent]!;
  const body = dark ? '#34343b' : '#e4e1da';

  setSoundEnabled(settings.sound);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.setProperty('--accent', accent.color);
  }, [dark, accent]);

  const toggleSeconds = () => update((s) => ({ showSeconds: !s.showSeconds }));
  const toggleHours = () => update((s) => ({ hour12: !s.hour12 }));
  const nextTheme = () => update((s) => ({ theme: THEMES[(THEMES.indexOf(s.theme) + 1) % THEMES.length]! }));
  const toggleSound = () => update((s) => ({ sound: !s.sound }));

  useEffect(() => {
    const keys: Record<string, () => void> = { s: toggleSeconds, h: toggleHours, t: nextTheme, m: toggleSound };
    const down = (e: KeyboardEvent) => {
      const action = keys[e.key.toLowerCase()];
      if (!action || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      action();
      sounds.tap();
    };
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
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

  return (
    <div className={idle ? 'app idle' : 'app'}>
      <div className="drag" />
      <main>
        <Clock hour12={settings.hour12} showSeconds={settings.showSeconds} />
      </main>
      <div className="controls chrome">
        <figure>
          <Dial
            label="Accent color"
            count={ACCENTS.length}
            value={settings.accent}
            valueText={accent.name}
            color={accent.color}
            body={body}
            onChange={(i) => update(() => ({ accent: i }))}
          />
          <figcaption>{accent.name}</figcaption>
        </figure>
        <figure>
          <PushButton label="Show seconds" on={settings.showSeconds} color={accent.color} body={body} onToggle={toggleSeconds} />
          <figcaption>Seconds</figcaption>
        </figure>
      </div>
      <footer className="chrome">
        <span className="version">v{__APP_VERSION__}</span>
        <UpdateButton />
        <nav>
          {text(settings.hour12 ? '12h' : '24h', toggleHours, '12 or 24 hour (H)')}
          {text(THEME_NAMES[settings.theme], nextTheme, 'Appearance (T)')}
          {text(settings.sound ? 'Sound on' : 'Sound off', toggleSound, 'Sound (M)')}
        </nav>
      </footer>
    </div>
  );
}
