import type { Logger } from '../debug/logger';
import type { SavePreferences } from '../core/types';

type SoundName = 'step' | 'undo' | 'reset' | 'error' | 'success' | 'ui';

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicInterval: number | null = null;
  private musicNextTime = 0;
  private musicStep = 0;
  private preferences: SavePreferences;
  private logger: Logger;
  private unlocked = false;

  constructor(preferences: SavePreferences, logger: Logger) {
    this.preferences = preferences;
    this.logger = logger;
  }

  setPreferences(preferences: SavePreferences): void {
    this.preferences = preferences;
    if (this.master) {
      this.master.gain.value = preferences.soundEnabled || preferences.musicEnabled ? 0.9 : 0;
    }
    if (!preferences.musicEnabled) {
      this.stopMusic();
    }
  }

  async unlock(): Promise<void> {
    if (this.unlocked) {
      return;
    }
    const Context = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) {
      return;
    }
    this.context = this.context ?? new Context();
    await this.context.resume();
    this.master = this.master ?? this.context.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.context.destination);
    this.musicGain = this.musicGain ?? this.context.createGain();
    this.musicGain.gain.value = 0.2;
    this.musicGain.connect(this.master);
    this.unlocked = true;
    this.logger.info('audio', 'Аудио разблокировано.');
  }

  play(sound: SoundName): void {
    if (!this.preferences.soundEnabled || !this.context || !this.master) {
      return;
    }
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.connect(gain);
    gain.connect(this.master);

    const soundMap: Record<SoundName, { type: OscillatorType; a: number; b: number; duration: number; gain: number }> = {
      step: { type: 'triangle', a: 320, b: 410, duration: 0.07, gain: 0.07 },
      undo: { type: 'sine', a: 300, b: 210, duration: 0.08, gain: 0.06 },
      reset: { type: 'sawtooth', a: 180, b: 110, duration: 0.1, gain: 0.05 },
      error: { type: 'square', a: 160, b: 130, duration: 0.14, gain: 0.06 },
      success: { type: 'triangle', a: 360, b: 560, duration: 0.16, gain: 0.07 },
      ui: { type: 'sine', a: 280, b: 360, duration: 0.06, gain: 0.04 },
    };

    const preset = soundMap[sound];
    oscillator.type = preset.type;
    oscillator.frequency.setValueAtTime(preset.a, now);
    oscillator.frequency.exponentialRampToValueAtTime(preset.b, now + preset.duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(preset.gain, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + preset.duration);
    oscillator.start(now);
    oscillator.stop(now + preset.duration + 0.02);
  }

  startMusic(): void {
    if (!this.preferences.musicEnabled || !this.context || !this.musicGain || this.musicInterval !== null) {
      return;
    }
    this.musicStep = 0;
    this.musicNextTime = this.context.currentTime + 0.08;
    this.scheduleMusic();
    this.musicInterval = window.setInterval(() => {
      this.scheduleMusic();
    }, 180);
    this.logger.info('audio', 'Запущен мягкий музыкальный луп.');
  }

  private scheduleMusic(): void {
    if (!this.context || !this.musicGain || !this.preferences.musicEnabled) {
      return;
    }

    const lookAheadSeconds = 1.35;
    const stepDuration = 60 / 76 / 2;
    while (this.musicNextTime < this.context.currentTime + lookAheadSeconds) {
      this.scheduleMusicStep(this.musicStep, this.musicNextTime, stepDuration);
      this.musicNextTime += stepDuration;
      this.musicStep += 1;
    }
  }

  private scheduleMusicStep(step: number, startTime: number, stepDuration: number): void {
    const cycleStep = step % 64;
    const chordIndex = Math.floor(cycleStep / 16) % MUSIC_CHORDS.length;
    const chord = MUSIC_CHORDS[chordIndex] ?? MUSIC_CHORDS[0];
    if (!chord) {
      return;
    }

    if (cycleStep % 16 === 0) {
      this.playPad(chord.pad, startTime, stepDuration * 18);
    }
    if (cycleStep % 8 === 0) {
      this.playBass(chord.root, startTime, stepDuration * 3.4);
    }

    const arpeggioNote = ARPEGGIO_PATTERN[cycleStep % ARPEGGIO_PATTERN.length];
    if (typeof arpeggioNote === 'number') {
      const note = chord.color[arpeggioNote % chord.color.length] ?? chord.color[0];
      if (note) {
        this.playPluck(note, startTime + stepDuration * 0.08, stepDuration * 1.35, cycleStep);
      }
    }

    const bellNote = BELL_PATTERN[cycleStep % BELL_PATTERN.length];
    if (typeof bellNote === 'number') {
      const note = chord.sparkles[bellNote % chord.sparkles.length] ?? chord.sparkles[0];
      if (note) {
        this.playBell(note, startTime + stepDuration * 0.18, stepDuration * 4.8, cycleStep);
      }
    }

    if (cycleStep === 30 || cycleStep === 62) {
      this.playBreath(startTime, stepDuration * 3.2);
    }
  }

  private playPad(frequencies: readonly number[], startTime: number, duration: number): void {
    if (!this.context || !this.musicGain) {
      return;
    }

    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, startTime);
    filter.frequency.linearRampToValueAtTime(1300, startTime + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(760, startTime + duration);
    filter.Q.value = 0.28;
    filter.connect(this.musicGain);

    frequencies.forEach((frequency, index) => {
      if (!this.context) {
        return;
      }
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = index % 2 === 0 ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(frequency, startTime);
      oscillator.detune.setValueAtTime(index % 2 === 0 ? -3 : 4, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.018, startTime + 1.2);
      gain.gain.linearRampToValueAtTime(0.014, startTime + duration * 0.62);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      oscillator.connect(gain);
      gain.connect(filter);
      oscillator.start(startTime);
      oscillator.stop(startTime + duration + 0.05);
    });
  }

  private playBass(frequency: number, startTime: number, duration: number): void {
    if (!this.context || !this.musicGain) {
      return;
    }

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(0.026, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.04);
  }

  private playPluck(frequency: number, startTime: number, duration: number, cycleStep: number): void {
    if (!this.context || !this.musicGain) {
      return;
    }

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    const panner = this.context.createStereoPanner();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, startTime);
    oscillator.detune.setValueAtTime(cycleStep % 4 === 0 ? 2 : -2, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600 + (cycleStep % 5) * 120, startTime);
    filter.Q.value = 0.6;
    panner.pan.setValueAtTime(((cycleStep % 8) - 3.5) / 8, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.028, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(this.musicGain);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.04);
  }

  private playBell(frequency: number, startTime: number, duration: number, cycleStep: number): void {
    if (!this.context || !this.musicGain) {
      return;
    }

    [1, 2.01].forEach((partial, index) => {
      if (!this.context || !this.musicGain) {
        return;
      }
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const panner = this.context.createStereoPanner();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency * partial, startTime);
      oscillator.detune.setValueAtTime(index === 0 ? 0 : 7, startTime);
      panner.pan.setValueAtTime(cycleStep % 16 < 8 ? -0.22 : 0.22, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(index === 0 ? 0.022 : 0.008, startTime + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      oscillator.connect(gain);
      gain.connect(panner);
      panner.connect(this.musicGain);
      oscillator.start(startTime);
      oscillator.stop(startTime + duration + 0.04);
    });
  }

  private playBreath(startTime: number, duration: number): void {
    if (!this.context || !this.musicGain) {
      return;
    }

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(146.83, startTime);
    oscillator.frequency.linearRampToValueAtTime(164.81, startTime + duration);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(560, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(0.012, startTime + duration * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.04);
  }

  stopMusic(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
      this.musicStep = 0;
      this.musicNextTime = 0;
      this.logger.info('audio', 'Музыка остановлена.');
    }
  }

  pauseAll(): void {
    this.stopMusic();
    this.context?.suspend().catch(() => undefined);
  }

  resumeAmbient(): void {
    this.context?.resume().catch(() => undefined);
    this.startMusic();
  }

  diagnostics(): Record<string, unknown> {
    return {
      unlocked: this.unlocked,
      hasContext: Boolean(this.context),
      contextState: this.context?.state ?? 'none',
      musicActive: this.musicInterval !== null,
      musicStep: this.musicStep,
      soundEnabled: this.preferences.soundEnabled,
      musicEnabled: this.preferences.musicEnabled,
    };
  }
}

const ARPEGGIO_PATTERN = [0, null, 2, 4, 1, null, 3, null, 2, 5, null, 4, 1, null, 3, null] as const;
const BELL_PATTERN = [null, null, null, 0, null, null, null, null, null, 1, null, null, null, null, 2, null] as const;

const MUSIC_CHORDS = [
  {
    root: 73.42,
    pad: [146.83, 220, 293.66, 369.99],
    color: [293.66, 369.99, 440, 554.37, 659.25, 739.99],
    sparkles: [739.99, 880, 1108.73],
  },
  {
    root: 82.41,
    pad: [164.81, 246.94, 329.63, 415.3],
    color: [329.63, 415.3, 493.88, 659.25, 739.99, 830.61],
    sparkles: [659.25, 830.61, 987.77],
  },
  {
    root: 92.5,
    pad: [185, 277.18, 369.99, 440],
    color: [277.18, 369.99, 440, 554.37, 659.25, 739.99],
    sparkles: [739.99, 880, 987.77],
  },
  {
    root: 98,
    pad: [196, 293.66, 369.99, 493.88],
    color: [293.66, 369.99, 493.88, 587.33, 659.25, 739.99],
    sparkles: [587.33, 739.99, 987.77],
  },
] as const;
