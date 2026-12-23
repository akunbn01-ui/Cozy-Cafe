/**
 * Lightweight zero-dependency Web Audio API synthesizer for cozy cafe SFX.
 */
export class CafeAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor(muted = false) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, volume: number, filterFreq = 2600): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(now);
  }

  public playPickup(): void {
    this.playTone(390, 560, 0.09, 'triangle', 0.14);
  }

  public playPlace(): void {
    this.playTone(260, 140, 0.08, 'triangle', 0.14);
  }

  public playPlate(): void {
    this.playTone(980, 1180, 0.09, 'sine', 0.1);
    this.playTone(1480, 1520, 0.11, 'sine', 0.08, 0.04);
  }

  public playSizzle(): void {
    this.playNoise(0.45, 0.08, 3600);
  }

  public playCookedDing(): void {
    this.playTone(880, 880, 0.25, 'sine', 0.14);
    this.playTone(1320, 1320, 0.35, 'sine', 0.11, 0.09);
  }

  public playBurnWarn(): void {
    this.playNoise(0.38, 0.12, 1600);
    this.playTone(220, 145, 0.24, 'sawtooth', 0.07);
  }

  public playServe(): void {
    this.playTone(523, 523, 0.12, 'triangle', 0.13);
    this.playTone(659, 659, 0.14, 'triangle', 0.13, 0.07);
    this.playTone(784, 784, 0.24, 'triangle', 0.14, 0.14);
  }

  public playCash(): void {
    this.playTone(1046, 1046, 0.14, 'sine', 0.13);
    this.playTone(1568, 1568, 0.3, 'sine', 0.12, 0.08);
  }

  public playDoorBell(): void {
    this.playTone(784, 784, 0.22, 'sine', 0.09);
    this.playTone(1046, 1046, 0.28, 'sine', 0.08, 0.12);
  }

  public playTrash(): void {
    this.playTone(190, 95, 0.14, 'triangle', 0.11);
  }

  public playFootstep(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(140 * jitter, 85 * jitter, 0.045, 'triangle', 0.045);
  }

  public playDayComplete(): void {
    this.playTone(523, 523, 0.18, 'triangle', 0.14, 0);
    this.playTone(659, 659, 0.18, 'triangle', 0.14, 0.12);
    this.playTone(784, 784, 0.2, 'triangle', 0.14, 0.24);
    this.playTone(1046, 1046, 0.42, 'triangle', 0.16, 0.36);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
