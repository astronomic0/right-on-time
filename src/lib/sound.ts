// Mechanical sound pack, synthesised so there are no audio files to ship.
let context: AudioContext | null = null;
let enabled = true;

export const setSoundEnabled = (on: boolean) => (enabled = on);

function audio(): AudioContext | null {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context.state === 'running' ? context : null;
}

/** A short burst of filtered noise: the "click" of one part striking another. */
function click(at: number, frequency: number, length: number, volume: number) {
  const ctx = context!;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 3;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(at);
}

function play(parts: [delay: number, frequency: number, length: number, volume: number][]) {
  if (!enabled) return;
  const ctx = audio();
  if (!ctx) return;
  for (const [delay, frequency, length, volume] of parts) click(ctx.currentTime + delay, frequency, length, volume);
}

export const sounds = {
  detent: () => play([[0, 3400 + Math.random() * 300, 0.018, 0.5]]),
  press: () => play([[0, 900, 0.05, 0.9], [0.006, 2600, 0.02, 0.4]]),
  release: () => play([[0, 1500, 0.035, 0.55]]),
  tap: () => play([[0, 2200, 0.02, 0.35]]),
};
