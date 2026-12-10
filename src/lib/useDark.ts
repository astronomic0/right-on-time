import { useEffect, useState } from 'react';
import type { Settings } from './settings';

/** Whether the app should look dark, following the Mac when set to "system". */
export function useDark(theme: Settings['theme']): boolean {
  const query = '(prefers-color-scheme: dark)';
  const [systemDark, setSystemDark] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const change = () => setSystemDark(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  return theme === 'system' ? systemDark : theme === 'dark';
}
