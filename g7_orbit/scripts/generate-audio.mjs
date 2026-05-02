import { mkdirSync, writeFileSync } from 'node:fs';

const sampleRate = 44100;

function writeWav(path, samples) {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  samples.forEach((sample, index) => {
    const clamped = Math.max(-1, Math.min(1, sample));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + index * 2);
  });
  writeFileSync(path, buffer);
}

function tone(freq, duration, volume = 0.25) {
  const count = Math.floor(sampleRate * duration);
  return Array.from({ length: count }, (_, index) => {
    const t = index / sampleRate;
    const env = Math.sin(Math.PI * Math.min(1, index / count));
    return Math.sin(Math.PI * 2 * freq * t) * volume * env;
  });
}

function sequence(notes) {
  return notes.flatMap(([freq, duration, volume]) => tone(freq, duration, volume));
}

mkdirSync('assets/audio', { recursive: true });
writeWav('assets/audio/turn.wav', sequence([[260, 0.09, 0.22], [350, 0.06, 0.14]]));
writeWav('assets/audio/hover.wav', tone(420, 0.05, 0.08));
writeWav('assets/audio/light.wav', sequence([[540, 0.12, 0.18], [680, 0.14, 0.12]]));
writeWav('assets/audio/complete.wav', sequence([[330, 0.15, 0.18], [420, 0.15, 0.18], [560, 0.25, 0.16]]));
writeWav('assets/audio/undo.wav', sequence([[260, 0.08, 0.16], [180, 0.08, 0.14]]));
writeWav('assets/audio/locked.wav', tone(120, 0.11, 0.16));
writeWav('assets/audio/button.wav', tone(360, 0.07, 0.12));
writeWav('assets/audio/music-loop.wav', sequence([[196, 0.7, 0.08], [247, 0.7, 0.08], [294, 0.7, 0.08], [370, 0.7, 0.07], [294, 0.7, 0.08], [247, 0.7, 0.07]]));
console.log('Audio generated');
