import type { Logger } from '../debug/logger';
import type { SavePreferences } from '../core/types';

type SoundName = 'step' | 'undo' | 'reset' | 'error' | 'success' | 'ui';

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicInterval: number | null = null;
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
    this.musicGain.gain.value = 0.16;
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
    const pattern = [196, 247, 220, 294];
    let index = 0;
    this.musicInterval = window.setInterval(() => {
      if (!this.context || !this.musicGain || !this.preferences.musicEnabled) {
        return;
      }
      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = pattern[index % pattern.length] ?? pattern[0] ?? 220;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      oscillator.connect(gain);
      gain.connect(this.musicGain);
      oscillator.start(now);
      oscillator.stop(now + 0.45);
      index += 1;
    }, 460);
    this.logger.info('audio', 'Запущен музыкальный луп.');
  }

  stopMusic(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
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
      soundEnabled: this.preferences.soundEnabled,
      musicEnabled: this.preferences.musicEnabled,
    };
  }
}
