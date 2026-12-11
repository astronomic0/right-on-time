import { useEffect, useRef, useState, type ReactNode } from 'react';
import { audioContext, beat, sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { Dial } from '../three/Dial';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { useShortcuts } from '../ui/useShortcuts';
import * as model from './model';

export function Metronome({ tabs, color, body }: { tabs: ReactNode; color: string; body: string }) {
  const [config, setConfig] = usePersisted('metronome', model.parseMetronome);
  const [running, setRunning] = useState(false);
  const [lit, setLit] = useState(-1);
  const latest = useRef(config);
  latest.current = config;
  const arm = useRef<HTMLDivElement>(null);
  const taps = useRef<number[]>([]);
  const { bpm, beats } = config;

  // Clicks are booked slightly ahead on the audio clock, which keeps them even.
  useEffect(() => {
    if (!running) return;
    const ctx = audioContext();
    const booked: { at: number; length: number; number: number; sound: AudioScheduledSourceNode }[] = [];
    let next = ctx.currentTime + 0.08;
    let number = 0;
    let frame = 0;
    const book = () => {
      // A hidden browser tab only wakes about once a second, so book further ahead.
      const ahead = document.hidden ? 1.5 : 0.12;
      if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
      while (next < ctx.currentTime + ahead) {
        const length = 60 / latest.current.bpm;
        booked.push({ at: next, length, number, sound: beat(next, number % latest.current.beats === 0) });
        next += length;
        number++;
      }
      while (booked.length > 1 && booked[1]!.at < ctx.currentTime) booked.shift();
    };
    const draw = () => {
      const now = ctx.currentTime;
      const on = booked.findLast((b) => b.at <= now);
      if (on) {
        const swing = Math.cos(Math.PI * (on.number + Math.min(1, (now - on.at) / on.length)));
        arm.current?.style.setProperty('rotate', `${swing * -32}deg`);
        setLit(on.number % latest.current.beats);
      }
      frame = requestAnimationFrame(draw);
    };
    book();
    draw();
    const id = setInterval(book, 25);
    document.addEventListener('visibilitychange', book);
    return () => {
      clearInterval(id);
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', book);
      booked.forEach((b) => b.at > ctx.currentTime && b.sound.stop());
      arm.current?.style.removeProperty('rotate');
      setLit(-1);
    };
  }, [running]);

  const nudge = (by: number) => setConfig((c) => ({ ...c, bpm: model.clampBpm(c.bpm + by) }));
  const tap = () => {
    taps.current = model.addTap(taps.current, performance.now());
    const found = model.tappedBpm(taps.current);
    if (found) setConfig((c) => ({ ...c, bpm: found }));
  };
  const toggle = () => setRunning((on) => !on);
  useShortcuts({ ' ': toggle, b: tap, arrowup: () => nudge(1), arrowdown: () => nudge(-1) });

  return (
    <>
      <main>
        <div className="stage fun">
          {tabs}
          <div className="pendulum" aria-hidden="true">
            <div ref={arm}>
              <i />
            </div>
          </div>
          <div className="headline">
            <strong style={{ '--length': 3 } as React.CSSProperties}>{bpm}</strong>
            <span>beats a minute · {model.tempoName(bpm)}</span>
          </div>
          <div className="beats" aria-hidden="true">
            {Array.from({ length: beats }, (_, i) => (
              <i key={i} className={`${i === 0 ? 'first' : ''}${i === lit ? ' lit' : ''}`} />
            ))}
          </div>
          <div className="chips">
            <button className="chip" onClick={() => { nudge(-5); sounds.tap(); }}>−5</button>
            <button className="chip" onClick={() => { nudge(5); sounds.tap(); }}>+5</button>
            <label className="field">
              Beats in a bar
              <select className="name tiny" value={beats} onChange={(e) => setConfig((c) => ({ ...c, beats: Number(e.target.value) }))}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </main>
      <div className="controls chrome">
        <Control caption="Tempo">
          <Dial label="Tempo" count={40} value={bpm} valueText={`${bpm} beats a minute`} color={color} body={body} onTurn={nudge} />
        </Control>
        <Control caption={running ? 'Stop' : 'Start'}>
          <PushButton label={running ? 'Stop metronome' : 'Start metronome'} on={running} color={color} body={body} onToggle={toggle} />
        </Control>
        <Control caption="Tap tempo">
          <PushButton label="Tap tempo" on={false} color={color} body={body} onToggle={tap} />
        </Control>
      </div>
    </>
  );
}
