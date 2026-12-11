import { useEffect, useRef } from 'react';

/** Time that changes every frame, written straight to the page to stay smooth. */
export function LiveTime({ read, className = '' }: { read: () => string; className?: string }) {
  const element = useRef<HTMLDivElement>(null);
  const latest = useRef(read);
  latest.current = read;
  useEffect(() => {
    let frame = 0;
    let shown = '';
    const draw = () => {
      const text = latest.current();
      const node = element.current!;
      if (text !== shown) {
        shown = text;
        node.style.setProperty('--length', String(text.length));
        node.setAttribute('aria-label', text);
        // Only digits and separators ever reach here.
        node.innerHTML = [...text].map((c) => `<span aria-hidden="true" class="${c >= '0' && c <= '9' ? 'd' : 'colon'}">${c}</span>`).join('');
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <div ref={element} role="timer" className={`big live ${className}`} />;
}
