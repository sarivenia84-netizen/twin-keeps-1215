export type SoundName = 'click' | 'miss' | 'hit' | 'complete';

export class SoundEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private volume = 0.45;
  enabled = true;

  unlock(): void {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!this.context) {
      this.context = new window.AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) this.unlock();
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.015);
    }
  }

  play(name: SoundName): void {
    if (!this.enabled || !this.context || !this.master) return;
    if (this.context.state === 'suspended') void this.context.resume();
    switch (name) {
      case 'click':
        this.tone(360, 0, 0.055, 'sine', 0.12);
        this.tone(520, 0.035, 0.05, 'sine', 0.08);
        break;
      case 'miss':
        this.tone(150, 0, 0.13, 'triangle', 0.16, 95);
        break;
      case 'hit':
        this.tone(660, 0, 0.13, 'sine', 0.16);
        this.tone(990, 0.08, 0.2, 'sine', 0.13);
        break;
      case 'complete':
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          this.tone(frequency, index * 0.11, 0.32, 'sine', 0.15);
        });
        break;
    }
  }

  private tone(frequency: number, delay: number, duration: number, type: OscillatorType, volume: number, endFrequency?: number): void {
    if (!this.context || !this.master) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }
}
