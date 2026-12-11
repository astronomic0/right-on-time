import { ACCENTS, type Settings } from '../lib/settings';
import { wrap } from '../lib/dial';
import { Dial } from '../three/Dial';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { useShortcuts } from '../ui/useShortcuts';
import { Clock } from './Clock';

interface Props {
  settings: Settings;
  update: (change: (s: Settings) => Partial<Settings>) => void;
  color: string;
  body: string;
}

export function ClockView({ settings, update, color, body }: Props) {
  const accent = ACCENTS[settings.accent];
  const toggleSeconds = () => update((s) => ({ showSeconds: !s.showSeconds }));
  useShortcuts({ s: toggleSeconds });
  return (
    <>
      <main>
        <Clock {...settings} />
      </main>
      <div className="controls chrome">
        <Control caption={accent?.name ?? 'Theme color'}>
          <Dial
            label="Accent color"
            count={ACCENTS.length}
            value={Math.max(0, settings.accent)}
            valueText={accent?.name ?? 'Theme color'}
            color={color}
            body={body}
            onTurn={(steps) => update((s) => ({ accent: wrap(Math.max(0, s.accent) + steps, ACCENTS.length) }))}
          />
        </Control>
        <Control caption="Seconds">
          <PushButton label="Show seconds" on={settings.showSeconds} color={color} body={body} onToggle={toggleSeconds} />
        </Control>
      </div>
    </>
  );
}
