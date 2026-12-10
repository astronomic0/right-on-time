import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { sounds } from '../lib/sound';
import { createScene, puck } from './scene';

interface Props {
  label: string;
  /** A latched button rests slightly lower and lights up. */
  on: boolean;
  color: string;
  body: string;
  onToggle: () => void;
}

export function PushButton({ label, on, color, body, onToggle }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [held, setHeld] = useState(false);
  const target = useRef(0);
  const view = useRef<{ paint(color: string, body: string, on: boolean): void } | null>(null);

  useEffect(() => {
    const element = canvas.current!;
    const cap = new THREE.MeshStandardMaterial({ roughness: 0.38 });
    const ring = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.25 });
    let depth = 0;
    let speed = 0;
    let button: THREE.Mesh;

    let handle: ReturnType<typeof createScene>;
    try {
      handle = createScene(element, () => {
        speed = (speed + (target.current - depth) * 0.3) * 0.62;
        depth += speed;
        const moving = Math.abs(speed) > 0.0004 || Math.abs(target.current - depth) > 0.0004;
        button.position.y = 0.2 - (moving ? depth : (depth = target.current));
        return moving;
      });
    } catch {
      element.classList.add('no-webgl');
      return;
    }

    button = puck(0.98, 0.55, 0.22, cap);
    handle.scene.add(puck(1.22, 0.24, 0.08, ring), button);
    view.current = {
      paint(c, b, latched) {
        ring.color.set(b);
        cap.color.set(latched ? c : b);
        handle.invalidate();
      },
    };
    return () => {
      view.current = null;
      handle.dispose();
    };
  }, []);

  useEffect(() => {
    target.current = held ? 0.3 : on ? 0.14 : 0;
    view.current?.paint(color, body, on);
  }, [held, on, color, body]);

  const press = () => {
    if (held) return;
    setHeld(true);
    sounds.press();
  };
  const release = () => {
    if (!held) return;
    setHeld(false);
    sounds.release();
  };

  return (
    <button
      className="push"
      aria-label={label}
      aria-pressed={on}
      onPointerDown={press}
      onPointerUp={release}
      onPointerLeave={release}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && press()}
      onKeyUp={release}
      onBlur={release}
      onClick={onToggle}
    >
      <canvas ref={canvas} />
    </button>
  );
}
