/**
 * Lightweight zero-dependency Web Audio API synthesizer for cozy cafe SFX & lo-fi background music.
 */
const CHORD_PROGRESSION: Array<{ bass: number; notes: number[]; melody: number[] }> = [
  // Fmaj7
  { bass: 174.61, notes: [261.63, 329.63, 349.23, 440.0], melody: [523.25, 659.25, 587.33, 440.0] },
  // Em7
  { bass: 164.81, notes: [246.94, 293.66, 329.63, 392.0], melody: [493.88, 587.33, 523.25, 392.0] },
  // Dm7
  { bass: 146.83, notes: [220.0, 261.63, 293.66, 349.23], melody: [440.0, 523.25, 493.88, 349.23] },
  // Cmaj7
  { bass: 130.81, notes: [196.0, 246.94, 261.63, 329.63], melody: [392.0, 523.25, 493.88, 392.0] },
];

export class CafeAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicMuted = false;
  private musicPlaying = false;
  private musicPaused = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMaster: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  constructor(muted = false, musicMuted = false) {
    this.muted = muted;
    this.musicMuted = musicMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.syncMusicGain();
    if (!muted && this.musicPlaying && !this.musicPaused) {
      this.ensureCtx();
      this.ensureMusicLoop();
    }
  }

  private ensureCtx(): void {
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
    if (this.ctx && !this.musicMaster) {
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 920;
      this.musicFilter.Q.value = 0.7;

      this.musicMaster = this.ctx.createGain();
      this.musicMaster.gain.value = this.musicMuted || this.musicPaused ? 0.0001 : 0.065;

      this.musicFilter.connect(this.musicMaster);
      this.musicMaster.connect(this.ctx.destination);
    }
  }

  private syncMusicGain(): void {
    if (!this.ctx || !this.musicMaster) return;
    const now = this.ctx.currentTime;
    const target = !this.musicPlaying || this.musicMuted || this.musicPaused ? 0.0001 : 0.065;
    this.musicMaster.gain.cancelScheduledValues(now);
    this.musicMaster.gain.setTargetAtTime(target, now, 0.08);
  }

  public unlock(): void {
    if (this.muted && this.musicMuted) return;
    this.ensureCtx();
    if (this.musicPlaying && !this.musicPaused && !this.musicMuted) {
      this.ensureMusicLoop();
    }
  }

  public startMusic(): void {
    this.musicPlaying = true;
    this.musicPaused = false;
    this.syncMusicGain();
    if (!this.musicMuted) {
      this.ensureCtx();
      this.ensureMusicLoop();
    }
  }

  public setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    this.syncMusicGain();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.syncMusicGain();
  }

  private ensureMusicLoop(): void {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    this.playMusicBeat();
    // 800ms per beat (~75 BPM); 4 beats per chord
    this.musicTimer = window.setInterval(() => {
      this.playMusicBeat();
    }, 800);
  }

  private playMusicBeat(): void {
    if (
      !this.musicPlaying ||
      this.musicMuted ||
      this.musicPaused ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      !this.musicFilter
    ) {
      return;
    }

    const beatInBar = this.musicStep % 4;
    const chordIdx = Math.floor(this.musicStep / 4) % CHORD_PROGRESSION.length;
    const chord = CHORD_PROGRESSION[chordIdx];
    const now = this.ctx.currentTime;

    // On beat 0, swell a soft lo-fi chord pad + warm bass note
    if (beatInBar === 0) {
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(chord.bass * 0.5, now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.45, now + 0.14);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.0);
      bassOsc.connect(bassGain);
      bassGain.connect(this.musicFilter);
      bassOsc.start(now);
      bassOsc.stop(now + 3.08);

      chord.notes.forEach((freq, i) => {
        if (!this.ctx || !this.musicFilter) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        // Gentle strum delay + slight tape wobble
        const wobble = (i % 2 === 0 ? 1 : -1) * 0.8;
        osc.frequency.setValueAtTime(freq + wobble, now + i * 0.03);
        g.gain.setValueAtTime(0.0001, now + i * 0.03);
        g.gain.linearRampToValueAtTime(0.18, now + i * 0.03 + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.95);
        osc.connect(g);
        g.connect(this.musicFilter);
        osc.start(now + i * 0.03);
        osc.stop(now + 3.05);
      });
    }

    // Gentle Rhodes-like plucked melody note on beats 1, 2, 3 (sparse cozy breathing room)
    if (beatInBar === 1 || beatInBar === 3 || (beatInBar === 2 && chordIdx % 2 === 1)) {
      const mFreq = chord.melody[beatInBar % chord.melody.length];
      const mOsc = this.ctx.createOscillator();
      const mGain = this.ctx.createGain();
      mOsc.type = 'sine';
      mOsc.frequency.setValueAtTime(mFreq, now);
      mGain.gain.setValueAtTime(0.0001, now);
      mGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      mGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      mOsc.connect(mGain);
      mGain.connect(this.musicFilter);
      mOsc.start(now);
      mOsc.stop(now + 0.76);
    }

    // Subtle soft brush tick on beats 1 and 3
    if (beatInBar === 1 || beatInBar === 3) {
      this.playSoftBrush(now, 0.035);
    }

    this.musicStep++;
  }

  private playSoftBrush(now: number, volume: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const dur = 0.06;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicFilter);
    src.start(now);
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

  public playCombo(streak: number): void {
    const semitoneLift = Math.min(8, Math.max(0, streak - 2));
    const factor = Math.pow(2, semitoneLift / 12);
    this.playTone(659 * factor, 659 * factor, 0.11, 'triangle', 0.11);
    this.playTone(987 * factor, 987 * factor, 0.19, 'sine', 0.1, 0.06);
  }

  public playMissionComplete(): void {
    this.playTone(587, 587, 0.12, 'triangle', 0.13, 0);
    this.playTone(784, 784, 0.14, 'triangle', 0.13, 0.09);
    this.playTone(988, 988, 0.16, 'triangle', 0.14, 0.18);
    this.playTone(1175, 1175, 0.34, 'sine', 0.15, 0.28);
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
    this.stopMusic();
    this.musicMaster = null;
    this.musicFilter = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
