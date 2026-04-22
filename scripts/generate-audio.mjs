import fs from 'node:fs';
import path from 'node:path';

const outputDir = path.resolve('assets/generated/audio');
fs.mkdirSync(outputDir, { recursive: true });

const sampleRate = 44_100;

const sounds = {
  step: renderTone({
    duration: 0.08,
    notes: [320, 420],
    waveform: 'triangle',
    volume: 0.2,
  }),
  success: renderTone({
    duration: 0.2,
    notes: [360, 520, 680],
    waveform: 'triangle',
    volume: 0.24,
  }),
  error: renderTone({
    duration: 0.16,
    notes: [170, 130],
    waveform: 'square',
    volume: 0.16,
  }),
  loop: renderLoop(),
};

for (const [name, samples] of Object.entries(sounds)) {
  const file = path.join(outputDir, `${name}.wav`);
  fs.writeFileSync(file, encodeWav(samples, sampleRate));
}

fs.writeFileSync(
  path.join(outputDir, 'manifest.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      sampleRate,
      files: Object.keys(sounds).map((name) => `${name}.wav`),
    },
    null,
    2,
  ),
);

console.log(`Сгенерировано аудио: ${Object.keys(sounds).join(', ')}`);

function renderTone({ duration, notes, waveform, volume }) {
  const total = Math.floor(sampleRate * duration);
  const samples = new Float32Array(total);
  for (let index = 0; index < total; index += 1) {
    const time = index / sampleRate;
    const progress = index / Math.max(1, total - 1);
    const envelope = Math.sin(Math.PI * progress) ** 1.5;
    const frequency = interpolateNotes(notes, progress);
    const phase = 2 * Math.PI * frequency * time;
    samples[index] = renderWave(phase, waveform) * envelope * volume;
  }
  return samples;
}

function renderLoop() {
  const seconds = 4.0;
  const total = Math.floor(sampleRate * seconds);
  const notes = [196, 247, 220, 294, 220, 247, 196, 165];
  const beat = total / notes.length;
  const samples = new Float32Array(total);

  for (let noteIndex = 0; noteIndex < notes.length; noteIndex += 1) {
    const start = Math.floor(noteIndex * beat);
    const end = Math.floor((noteIndex + 1) * beat);
    for (let index = start; index < end; index += 1) {
      const local = (index - start) / sampleRate;
      const progress = (index - start) / Math.max(1, end - start - 1);
      const env = Math.sin(Math.PI * progress) ** 2;
      const freq = notes[noteIndex];
      const body = Math.sin(2 * Math.PI * freq * local) * 0.12;
      const air = Math.sin(2 * Math.PI * freq * 2 * local) * 0.04;
      samples[index] += (body + air) * env;
    }
  }

  return samples;
}

function interpolateNotes(notes, progress) {
  if (notes.length === 1) {
    return notes[0];
  }
  const scaled = progress * (notes.length - 1);
  const leftIndex = Math.floor(scaled);
  const rightIndex = Math.min(notes.length - 1, leftIndex + 1);
  const local = scaled - leftIndex;
  return notes[leftIndex] + (notes[rightIndex] - notes[leftIndex]) * local;
}

function renderWave(phase, waveform) {
  if (waveform === 'square') {
    return Math.sign(Math.sin(phase));
  }
  if (waveform === 'triangle') {
    return (2 / Math.PI) * Math.asin(Math.sin(phase));
  }
  return Math.sin(phase);
}

function encodeWav(samples, rate) {
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const byteRate = rate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let index = 0; index < samples.length; index += 1) {
    const value = Math.max(-1, Math.min(1, samples[index] ?? 0));
    buffer.writeInt16LE(Math.floor(value * 32_767), 44 + index * 2);
  }

  return buffer;
}
