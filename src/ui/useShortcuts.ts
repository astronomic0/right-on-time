import { useEffect } from 'react';
import { sounds } from '../lib/sound';

/** Single-key shortcuts. Ignored while typing, and Space is left to a focused button. */
export function useShortcuts(keys: Record<string, () => void>) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT') return;
      // Nothing else reacts while an alarm, a panel or a half-written alarm is on screen.
      if (document.querySelector('.ringer, .scrim, .editor')) return;
      if ((e.key === ' ' || e.key === 'Enter') && target.tagName === 'BUTTON') return;
      const action = keys[e.key.toLowerCase()];
      if (!action) return;
      e.preventDefault();
      action();
      sounds.tap();
    };
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  });
}
