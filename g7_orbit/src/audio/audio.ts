import { logger } from '../logging/logger';

type AudioName = 'turn' | 'hover' | 'light' | 'complete' | 'undo' | 'locked' | 'button';

export class AudioService {
  private context?: AudioContext;
  private master?: GainNode;
  private musicGain?: GainNode;
  private musicTimer?: number;
  private soundEnabled = true;
  private musicEnabled = true;
  private paused = false;

  configure(sound: boolean, music: boolean): void {
    this.soundEnabled = sound;
    this.musicEnabled = music;
    if (!music) this.stopMusic();
    if (music && !this.paused) this.startMusic();
  }

  async unlock(): Promise<void> {
    this.ensureContext();
    if (this.context?.state === 'suspended') await this.context.resume();
  }

  play(name: AudioName): void {
    if (!this.soundEnabled || this.paused) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(this.master!);
    gain.gain.setValueAtTime(0.0001, now);
    const oscillator = ctx.createOscillator();
    oscillator.type = name === 'complete' ? 'triangle' : 'sine';
    const [frequency, duration, volume] = this.tone(name);
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(80, frequency * 1.35), now + duration);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  startMusic(): void {
    if (!this.musicEnabled || this.paused || this.musicTimer) return;
    const ctx = this.ensureContext();
    const notes = [196, 247, 294, 370, 294, 247];
    let step = 0;
    const playNote = () => {
      if (!this.musicEnabled || this.paused) return;
      const now = ctx.currentTime;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(notes[step % notes.length], now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      oscillator.connect(gain);
      gain.connect(this.musicGain!);
      oscillator.start(now);
      oscillator.stop(now + 0.85);
      step += 1;
    };
    playNote();
    this.musicTimer = window.setInterval(playNote, 900);
  }

  stopMusic(): void {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = undefined;
  }

  pause(): void {
    this.paused = true;
    this.stopMusic();
    void this.context?.suspend().catch((error) => logger.warn('audio', 'pause failed', error));
  }

  resume(): void {
    if (this.paused === false) return;
    this.paused = false;
    void this.context?.resume().catch((error) => logger.warn('audio', 'resume failed', error));
    this.startMusic();
  }

  private tone(name: AudioName): [number, number, number] {
    switch (name) {
      case 'turn':
        return [260, 0.13, 0.09];
      case 'hover':
        return [420, 0.05, 0.025];
      case 'light':
        return [540, 0.2, 0.08];
      case 'complete':
        return [330, 0.55, 0.12];
      case 'undo':
        return [220, 0.12, 0.07];
      case 'locked':
        return [120, 0.1, 0.06];
      case 'button':
        return [360, 0.08, 0.05];
    }
  }

  private ensureContext(): AudioContext {
    if (!this.context) {
      const ctx = new AudioContext();
      this.context = ctx;
      this.master = ctx.createGain();
      this.musicGain = ctx.createGain();
      this.master.gain.value = 0.7;
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.master);
      this.master.connect(ctx.destination);
    }
    return this.context;
  }
}
