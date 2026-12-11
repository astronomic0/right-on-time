/** What the menu bar item shows. The interface owns the timers; the menu bar mirrors them. */
export interface TrayState {
  title: string;
  timers: { id: number; label: string; running: boolean }[];
  nextAlarm: string | null;
  ringing: boolean;
}

export type TrayAction = { type: 'toggle' | 'reset'; id: number } | { type: 'silence' };
