import { useEffect, useRef } from 'react';
import type { City } from './cities';
import { drawLand } from './drawLand';
import { terminator } from './plan';
import { subsolarPoint } from './zones';

const W = 1000;
const H = 500;

interface Props {
  at: number;
  cities: City[];
  color: string;
  ocean: string;
  land: string;
}

/** A flat world map with the night side shaded. */
export function DayMap({ at, cities, color, ocean, land }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    const x = (lon: number) => ((lon + 180) / 360) * W;
    const y = (lat: number) => ((90 - lat) / 180) * H;

    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = land;
    drawLand(ctx, W, H);

    const sun = subsolarPoint(new Date(at));
    const dark = sun.lat >= 0 ? -90 : 90;
    // Three shades a little apart make the edge of night soft, like twilight.
    for (const reach of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(0, y(dark));
      for (let lon = -180; lon <= 180; lon += 2) ctx.lineTo(x(lon), y(terminator(lon, sun) + (dark < 0 ? reach : -reach)));
      ctx.lineTo(W, y(dark));
      ctx.fillStyle = 'rgba(0, 0, 12, 0.2)';
      ctx.fill();
    }

    const dot = (lon: number, lat: number, radius: number, fill: string) => {
      ctx.beginPath();
      ctx.arc(x(lon), y(lat), radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    dot(sun.lon, sun.lat, 20, 'rgba(255, 207, 51, 0.35)');
    dot(sun.lon, sun.lat, 10, '#ffcf33');

    ctx.font = '600 19px -apple-system, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const taken: [number, number, number][] = [];
    for (const c of cities) {
      dot(c.lon, c.lat, 8, '#fff');
      dot(c.lon, c.lat, 5, color);
      const width = ctx.measureText(c.name).width;
      const left = Math.min(x(c.lon) + 12, W - width - 4);
      const top = y(c.lat);
      // Names that would overlap are left off; the list below has every city.
      if (taken.some(([l, t, w]) => Math.abs(t - top) < 20 && left < l + w && l < left + width)) continue;
      taken.push([left, top, width]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.strokeText(c.name, left, top);
      ctx.fillStyle = '#fff';
      ctx.fillText(c.name, left, top);
    }
  });

  return <canvas ref={canvas} className="daymap" width={W} height={H} role="img" aria-label="World map showing where it is day and night" />;
}
