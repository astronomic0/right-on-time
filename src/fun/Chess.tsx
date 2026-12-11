import { useEffect, useState, type ReactNode } from 'react';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { PushButton } from '../three/PushButton';
import { Control } from '../ui/Control';
import { useShortcuts } from '../ui/useShortcuts';
import * as model from './model';

const PRESETS: [minutes: number, increment: number][] = [[1, 0], [3, 2], [5, 0], [10, 5], [15, 10], [30, 0]];

/** Kept outside the component so a game survives looking at another screen. */
let kept: model.Game | null = null;

export function Chess({ tabs, color, body }: { tabs: ReactNode; color: string; body: string }) {
  const [config, setConfig] = usePersisted('chess', model.parseChess);
  const [game, setGame] = useState(() => kept ?? model.newGame(config));
  const [now, setNow] = useState(Date.now);
  const running = game.since !== null;
  kept = game;

  // Leaving the screen pauses the game.
  useEffect(() => () => void (kept = kept && model.pause(kept, Date.now())), []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setGame((g) => (g.turn !== null && g.since !== null && model.timeLeft(g, g.turn, t) === 0 ? model.pause(g, t) : g));
    }, 50);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (game.flagged !== null) sounds.ring();
  }, [game.flagged]);

  const press = (side: model.Side) => {
    const t = Date.now();
    const next = model.press(game, side, config, t);
    if (next === game) return;
    setNow(t);
    setGame(next);
    sounds.press();
  };
  const pause = () => {
    if (game.turn === null || game.flagged !== null) return press(1);
    const t = Date.now();
    setNow(t);
    setGame(running ? model.pause(game, t) : { ...game, since: t });
  };
  const reset = () => setGame(model.newGame(config));
  const choose = (next: model.ChessConfig) => {
    setConfig(next);
    setGame(model.newGame(next));
    sounds.tap();
  };
  useShortcuts({
    // Before the first move, Space starts the clock on the left.
    ' ': () => press(game.turn ?? 1),
    p: pause,
    r: reset,
  });

  const names = ['Left', 'Right'];
  const line =
    game.flagged !== null
      ? `${names[game.flagged]} is out of time.`
      : game.turn === null
        ? 'Black taps their side to start White’s clock.'
        : running
          ? 'Tap your side after you move.'
          : 'Paused. Tap or press P to carry on.';

  return (
    <>
      <main>
        <div className="stage fun">
          {tabs}
          <div className="board">
            {([0, 1] as const).map((side) => {
              const text = model.chessTime(model.timeLeft(game, side, now));
              return (
                <button
                  key={side}
                  className={`player${game.turn === side ? ' turn' : ''}${game.flagged === side ? ' flagged' : ''}`}
                  aria-label={`${names[side]} clock`}
                  // Keeps focus off the clock, so Space always ends the current turn.
                  onMouseDown={(e) => e.preventDefault()}
                  onPointerDown={() => press(side)}
                  onClick={(e) => e.detail === 0 && press(side)}
                >
                  <strong style={{ '--length': text.length } as React.CSSProperties}>{text}</strong>
                  <span>{game.moves[side]} {game.moves[side] === 1 ? 'move' : 'moves'}</span>
                </button>
              );
            })}
          </div>
          <div className="sub" aria-live="polite">{line}</div>
          {!running && (
            <div className="chips">
              {PRESETS.map(([minutes, increment]) => (
                <button
                  key={`${minutes}+${increment}`}
                  className={minutes === config.minutes && increment === config.increment ? 'chip active' : 'chip'}
                  title={`${minutes} minutes each, ${increment} seconds added per move. Starts a new game.`}
                  onClick={() => choose({ minutes, increment })}
                >
                  {minutes}+{increment}
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
      <div className="controls chrome">
        <Control caption={running ? 'Pause' : 'Start'}>
          <PushButton label={running ? 'Pause game' : 'Start game'} on={running} color={color} body={body} onToggle={pause} />
        </Control>
        <Control caption="New game">
          <PushButton label="New game" on={false} color={color} body={body} onToggle={reset} />
        </Control>
      </div>
    </>
  );
}
