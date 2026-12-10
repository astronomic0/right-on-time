export interface ClockParts {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM' | null;
}

const two = (n: number) => String(n).padStart(2, '0');

export function clockParts(date: Date, hour12: boolean): ClockParts {
  const h = date.getHours();
  return {
    hours: hour12 ? String(h % 12 || 12) : two(h),
    minutes: two(date.getMinutes()),
    seconds: two(date.getSeconds()),
    period: hour12 ? (h < 12 ? 'AM' : 'PM') : null,
  };
}
