/** Seconds between 1900 (NTP's epoch) and 1970. */
const EPOCH = 2_208_988_800;

export interface TimeSample {
  /** Add this to the local clock to get true time, in ms. */
  offset: number;
  /** Network round trip in ms; half of it bounds the error. */
  delay: number;
}

export interface TimeSync {
  offset: number;
  uncertainty: number;
  source: string;
}

export const toNtp = (ms: number): [number, number] => [Math.floor(ms / 1000) + EPOCH, Math.floor(((ms % 1000) / 1000) * 2 ** 32)];

/** Reads a server reply. Null if it is not a valid answer to the request sent at `sent`. */
export function readReply(reply: DataView, sent: number, received: number): TimeSample | null {
  if (reply.byteLength < 48) return null;
  const stratum = reply.getUint8(1);
  const [seconds, fraction] = toNtp(sent);
  if ((reply.getUint8(0) & 7) !== 4 || stratum < 1 || stratum > 15 || reply.getUint8(0) >> 6 === 3) return null;
  if (reply.getUint32(24) !== seconds || reply.getUint32(28) !== fraction) return null;
  const time = (at: number) => (reply.getUint32(at) - EPOCH) * 1000 + reply.getUint32(at + 4) / 2 ** 32 * 1000;
  const arrived = time(32);
  const left = time(40);
  return { offset: (arrived - sent + (left - received)) / 2, delay: received - sent - (left - arrived) };
}

/** The quickest round trip is the most trustworthy sample. */
export function best(samples: (TimeSample | null)[], source: string): TimeSync | null {
  const [first] = samples.filter((s): s is TimeSample => s !== null).sort((a, b) => a.delay - b.delay);
  return first ? { offset: first.offset, uncertainty: Math.max(1, first.delay / 2), source } : null;
}
