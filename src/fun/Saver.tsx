import { useEffect, useRef } from 'react';
import { clockParts } from '../clock/format';
import { useNow } from '../clock/useNow';
import * as model from './model';

function Orbit({ date }: { date: Date }) {
  const s = date.getSeconds();
  const m = date.getMinutes() + s / 60;
  const h = (date.getHours() % 12) + m / 60;
  return (
    <svg className="orbit" viewBox="0 0 200 200">
      {[
        { r: 40, turns: h / 12, size: 11, name: 'hour' },
        { r: 66, turns: m / 60, size: 7, name: 'minute' },
        { r: 92, turns: s / 60, size: 3.5, name: 'second' },
      ].map(({ r, turns, size, name }) => (
        <g key={name} className={name}>
          <circle className="track" cx="100" cy="100" r={r} />
          <circle cx={100 + Math.sin(turns * Math.PI * 2) * r} cy={100 - Math.cos(turns * Math.PI * 2) * r} r={size} />
        </g>
      ))}
    </svg>
  );
}

export function SaverFace({ face, hour12 }: { face: model.Face; hour12: boolean }) {
  const now = useNow();
  const { hours, minutes, period } = clockParts(now, hour12);
  const time = `${hours}:${minutes}`;
  const gone = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
  if (face === 'Orbit') return <Orbit date={now} />;
  if (face === 'Words') return <div className="words">{model.timeInWords(now.getHours(), now.getMinutes())}</div>;
  if (face === 'Day')
    return (
      <div className="day">
        <strong>{Math.floor(gone * 100)}%</strong>
        <span className="track">
          <i style={{ width: `${gone * 100}%` }} />
        </span>
        <span>of today gone · {time} {period}</span>
      </div>
    );
  return (
    <div className="drift">
      <div>
        <strong>{time}</strong>
        <span>{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</span>
      </div>
    </div>
  );
}

/** Covers everything until a click, a key or a real mouse movement. */
export function Saver({ face, hour12, onClose }: { face: model.Face; hour12: boolean; onClose: () => void }) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    let from: [number, number] | null = null;
    const move = (e: PointerEvent) => {
      from ??= [e.screenX, e.screenY];
      // A nudge of the desk should not end it.
      if (Math.hypot(e.screenX - from[0], e.screenY - from[1]) > 40) close.current();
    };
    const stop = (e: Event) => {
      // The key or click that wakes the app must not also do something in it.
      e.preventDefault();
      e.stopPropagation();
      close.current();
    };
    const left = () => !document.fullscreenElement && close.current();
    addEventListener('pointermove', move);
    addEventListener('keydown', stop, true);
    addEventListener('click', stop, true);
    document.addEventListener('fullscreenchange', left);
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('keydown', stop, true);
      removeEventListener('click', stop, true);
      document.removeEventListener('fullscreenchange', left);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);

  return (
    <div className="saver" role="dialog" aria-label="Screensaver. Press any key to leave.">
      <SaverFace face={face} hour12={hour12} />
    </div>
  );
}
