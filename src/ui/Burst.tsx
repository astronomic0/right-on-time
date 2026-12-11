import { useEffect, useRef } from 'react';

/** A spray of particles, different every time. */
export function Burst({ color }: { color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const element = canvas.current!;
    const ctx = element.getContext('2d')!;
    const { innerWidth: w, innerHeight: h } = window;
    element.width = w;
    element.height = h;
    const parts = Array.from({ length: 160 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 6 + Math.random() * 16;
      return { x: w / 2, y: h * 0.4, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, size: 3 + Math.random() * 7 };
    });
    let frame = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      let alive = false;
      for (const p of parts) {
        if (p.life <= 0) continue;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy = p.vy * 0.95 + 0.35;
        p.life -= 0.014;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6);
        ctx.stroke();
      }
      if (alive) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [color]);
  return <canvas ref={canvas} className="burst" aria-hidden="true" />;
}
