import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { useShortcuts } from '../ui/useShortcuts';
import { Calculator } from './Calculator';
import { Countdowns } from './Countdowns';
import { SunMoon } from './SunMoon';

const TABS = ['Countdowns', 'Calculator', 'Sun and moon'] as const;

export function DatesView({ hour12 }: { hour12: boolean }) {
  const [tab, setTab] = usePersisted<(typeof TABS)[number]>('dates-tab', (raw) => TABS.find((t) => t === raw) ?? 'Countdowns');
  useShortcuts({ v: () => setTab((t) => TABS[(TABS.indexOf(t) + 1) % TABS.length]!) });

  return (
    <main>
      <div className="stage dates">
        <div className="chips">
          {TABS.map((t) => (
            <button
              key={t}
              className={t === tab ? 'chip active' : 'chip'}
              onClick={() => {
                setTab(t);
                sounds.tap();
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === 'Countdowns' && <Countdowns />}
        {tab === 'Calculator' && <Calculator />}
        {tab === 'Sun and moon' && <SunMoon hour12={hour12} />}
      </div>
    </main>
  );
}
