const spoke = (turns: number, from: number, to: number) => {
  const a = turns * Math.PI * 2;
  return { x1: 100 + Math.sin(a) * from, y1: 100 - Math.cos(a) * from, x2: 100 + Math.sin(a) * to, y2: 100 - Math.cos(a) * to };
};

export function Analog({ date, showSeconds, label }: { date: Date; showSeconds: boolean; label: string }) {
  const s = date.getSeconds();
  const m = date.getMinutes() + s / 60;
  const h = (date.getHours() % 12) + m / 60;
  return (
    <svg className="analog" viewBox="0 0 200 200" role="timer" aria-label={label}>
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} {...spoke(i / 60, i % 5 ? 92 : 84, 96)} strokeWidth={i % 5 ? 0.8 : 3} className="tick" />
      ))}
      <line {...spoke(h / 12, -8, 52)} strokeWidth="8" className="hand" />
      <line {...spoke(m / 60, -10, 78)} strokeWidth="5" className="hand" />
      {showSeconds && <line {...spoke(s / 60, -16, 84)} strokeWidth="2" className="second" />}
      <circle cx="100" cy="100" r="6" />
    </svg>
  );
}
