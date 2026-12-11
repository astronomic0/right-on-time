import dgram from 'node:dgram';
import { best, readReply, toNtp, type TimeSample, type TimeSync } from '../../src/shared/ntp';

const SERVERS = ['time.apple.com', 'time.google.com'];

function ask(host: string): Promise<TimeSample | null> {
  return new Promise((resolve) => {
    const socket = dgram.createSocket('udp4');
    let done = false;
    const finish = (sample: TimeSample | null) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      socket.close();
      resolve(sample);
    };
    const timeout = setTimeout(() => finish(null), 2000);
    socket.on('error', () => finish(null));
    socket.on('message', (reply) => finish(readReply(new DataView(reply.buffer, reply.byteOffset, reply.byteLength), sent, Date.now())));
    const packet = Buffer.alloc(48);
    packet[0] = 0x23; // version 4, client
    const sent = Date.now();
    const [seconds, fraction] = toNtp(sent);
    packet.writeUInt32BE(seconds, 40);
    packet.writeUInt32BE(fraction, 44);
    // Connected socket: only that server's replies are accepted.
    socket.connect(123, host, () => !done && socket.send(packet));
  });
}

export async function syncTime(): Promise<TimeSync | null> {
  for (const server of SERVERS) {
    const samples: (TimeSample | null)[] = [];
    for (let i = 0; i < 4; i++) {
      samples.push(await ask(server));
      if (!samples[0]) break;
    }
    const result = best(samples, server);
    if (result) return result;
  }
  return null;
}
