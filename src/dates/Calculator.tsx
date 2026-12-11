import { useNow } from '../clock/useNow';
import { usePersisted } from '../lib/usePersisted';
import { add, between, isDate, longDate, plural, today, type Unit } from './calendar';

const UNITS: Unit[] = ['days', 'weeks', 'months', 'years'];

interface Saved {
  from: string;
  to: string;
  start: string;
  amount: string;
  unit: Unit;
  back: boolean;
}

/** An empty date means "today", so a calculator left alone stays current. */
function parseSaved(raw: unknown): Saved {
  const s = (typeof raw === 'object' && raw ? raw : {}) as Partial<Saved>;
  const date = (value: unknown) => (isDate(value) ? value : '');
  return {
    from: date(s.from),
    to: date(s.to),
    start: date(s.start),
    amount: typeof s.amount === 'string' ? s.amount.slice(0, 5) : '30',
    unit: UNITS.find((u) => u === s.unit) ?? 'days',
    back: s.back === true,
  };
}

export function Calculator() {
  const [saved, setSaved] = usePersisted('date-calc', parseSaved);
  const now = today(useNow().getTime());
  const change = (part: Partial<Saved>) => setSaved((s) => ({ ...s, ...part }));
  const date = (label: string, key: 'from' | 'to' | 'start') => (
    <input className="name" type="date" aria-label={label} value={saved[key] || now} onChange={(e) => change({ [key]: e.target.value })} />
  );

  const gap = between(saved.from || now, saved.to || now);
  const long = [gap.years && plural(gap.years, 'year'), gap.months && plural(gap.months, 'month'), plural(gap.rest, 'day')].filter(Boolean).join(', ');
  const amount = Number(saved.amount);
  const result = Number.isInteger(amount) && amount >= 0 && saved.amount.trim() ? add(saved.start || now, saved.back ? -amount : amount, saved.unit) : '';

  return (
    <div className="panel">
      <section>
        <h3>Between two dates</h3>
        <div className="chips">
          {date('From', 'from')}
          <span className="joiner">to</span>
          {date('To', 'to')}
        </div>
        <output className="result">{plural(gap.days, 'day')}</output>
        <p className="sub">
          {long} · {plural(gap.weeks, 'week')} and {plural(gap.spareDays, 'day')} · {plural(gap.weekdays, 'weekday')}
        </p>
      </section>
      <section>
        <h3>Add or subtract</h3>
        <div className="chips">
          {date('Starting date', 'start')}
          <button className="chip" onClick={() => change({ back: !saved.back })} title="Switch between adding and subtracting">
            {saved.back ? '− minus' : '+ plus'}
          </button>
          <input className="name tiny" inputMode="numeric" aria-label="Amount" maxLength={5} value={saved.amount} onChange={(e) => change({ amount: e.target.value })} />
          <select className="name" aria-label="Unit" value={saved.unit} onChange={(e) => change({ unit: e.target.value as Unit })}>
            {UNITS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </div>
        <output className="result">{isDate(result) ? longDate(result) : 'Type a whole number'}</output>
      </section>
    </div>
  );
}
