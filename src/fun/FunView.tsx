import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { useShortcuts } from '../ui/useShortcuts';
import { Breathing } from './Breathing';
import { Chess } from './Chess';
import { Metronome } from './Metronome';
import * as model from './model';
import { SaverFace } from './Saver';

const TABS = ['Chess', 'Metronome', 'Breathing', 'Screensaver'] as const;

interface Props {
  color: string;
  body: string;
  hour12: boolean;
  saver: model.SaverConfig;
  setSaver: (next: model.SaverConfig) => void;
  startSaver: () => void;
}

function SaverTab({ tabs, color, body, hour12, saver, setSaver, startSaver }: Props & { tabs: React.ReactNode }) {
  useShortcuts({ ' ': startSaver });
  const set = (change: Partial<model.SaverConfig>) => {
    setSaver({ ...saver, ...change });
    sounds.tap();
  };
  return (
    <>
      <main>
        <div className="stage fun">
          {tabs}
          <div className="preview">
            <SaverFace face={saver.face} hour12={hour12} />
          </div>
          <div className="chips">
            {model.FACES.map((face) => (
              <button key={face} className={face === saver.face ? 'chip active' : 'chip'} onClick={() => set({ face })}>
                {face}
              </button>
            ))}
          </div>
          <div className="chips left">
            <span className="field">Start by itself on the Clock screen</span>
            {model.WAITS.map((after) => (
              <button key={after} className={after === saver.after ? 'chip active' : 'chip'} onClick={() => set({ after })}>
                {after ? `${after} min` : 'Never'}
              </button>
            ))}
          </div>
        </div>
      </main>
      <div className="controls chrome">
        <Control caption="Full screen">
          <PushButton label="Start the screensaver" on={false} color={color} body={body} onToggle={startSaver} />
        </Control>
      </div>
    </>
  );
}

export function FunView(props: Props) {
  const [tab, setTab] = usePersisted<(typeof TABS)[number]>('fun-tab', (raw) => TABS.find((t) => t === raw) ?? 'Chess');
  useShortcuts({ v: () => setTab((t) => TABS[(TABS.indexOf(t) + 1) % TABS.length]!) });
  const tabs = (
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
  );
  const shared = { tabs, color: props.color, body: props.body };
  if (tab === 'Chess') return <Chess {...shared} />;
  if (tab === 'Metronome') return <Metronome {...shared} />;
  if (tab === 'Breathing') return <Breathing {...shared} />;
  return <SaverTab tabs={tabs} {...props} />;
}
