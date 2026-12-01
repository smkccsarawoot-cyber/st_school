export interface SoundSettings {
  enabled: boolean;
  volume: number; // 0 to 1
  ambienceEnabled: boolean;
  sfxEnabled: boolean;
}

export class CampusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private schedulerTimer: number | null = null;
  private currentHour = 10.5;
  private isDisposed = false;

  private settings: SoundSettings = {
    enabled: true,
    volume: 0.6,
    ambienceEnabled: true,
    sfxEnabled: true,
  };

  private ensureContext(): AudioContext | null {
    if (this.isDisposed) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.enabled ? this.settings.volume : 0;
      this.masterGain.connect(this.ctx.destination);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.settings.ambienceEnabled ? 0.55 : 0;
      this.ambienceGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.sfxEnabled ? 0.85 : 0;
      this.sfxGain.connect(this.masterGain);

      this.setupWindBed();
      this.startNatureScheduler();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private setupWindBed() {
    if (!this.ctx || !this.ambienceGain) return;
    // 3-second looping soft pink-ish noise buffer for gentle campus breeze
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.16;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 420;
    this.windFilter.Q.value = 0.8;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.22;

    noise.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ambienceGain);
    noise.start();
  }

  private getNightFactor(): number {
    const h = ((this.currentHour % 24) + 24) % 24;
    if (h >= 19 || h <= 5) return 1;
    if (h > 16.5 && h < 19) return (h - 16.5) / 2.5;
    if (h > 5 && h < 7.5) return 1 - (h - 5) / 2.5;
    return 0;
  }

  private startNatureScheduler() {
    const loop = () => {
      if (this.isDisposed) return;
      if (
        this.ctx &&
        this.ctx.state === 'running' &&
        this.settings.enabled &&
        this.settings.ambienceEnabled
      ) {
        const night = this.getNightFactor();
        if (night < 0.55) {
          this.triggerBirdChirp(1 - night);
        } else {
          this.triggerNightCricket(night);
        }
      }
      const nextDelay = 1100 + Math.random() * 1900;
      this.schedulerTimer = window.setTimeout(loop, nextDelay);
    };
    this.schedulerTimer = window.setTimeout(loop, 800);
  }

  private triggerBirdChirp(dayWeight: number) {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);

    for (let i = 0; i < notes; i++) {
      const start = now + i * (0.11 + Math.random() * 0.05);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const baseFreq = 2100 + Math.random() * 1100;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, start + 0.045);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, start + 0.09);

      const peak = 0.032 * dayWeight;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);

      osc.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(start);
      osc.stop(start + 0.11);
    }
  }

  private triggerNightCricket(nightWeight: number) {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const pulses = 4;

    for (let i = 0; i < pulses; i++) {
      const start = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(3850 + (i % 2) * 120, start);

      const peak = 0.018 * nightWeight;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.042);

      osc.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(start);
      osc.stop(start + 0.048);
    }
  }

  /** Must be called on a user gesture if AudioContext hasn't started yet */
  public unlock() {
    this.ensureContext();
  }

  public updateSettings(next: Partial<SoundSettings>) {
    this.settings = { ...this.settings, ...next };
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.ambienceGain || !this.sfxGain) {
      if (this.settings.enabled) {
        this.ensureContext();
      }
      return;
    }

    const now = ctx.currentTime;
    const targetMaster = this.settings.enabled ? this.settings.volume : 0;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.05);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceEnabled ? 0.55 : 0, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxEnabled ? 0.85 : 0, now, 0.06);
  }

  public setTimeOfDay(hour: number) {
    this.currentHour = hour;
    if (!this.ctx || !this.windFilter || !this.windGain) return;
    const night = this.getNightFactor();
    const now = this.ctx.currentTime;
    // Slightly deeper, quieter breeze at night
    this.windFilter.frequency.setTargetAtTime(420 - night * 140, now, 0.25);
    this.windGain.gain.setTargetAtTime(0.24 - night * 0.08, now, 0.25);
  }

  /** Pleasant ascending marimba-like chime when selecting/zooming to a building */
  public playFocusChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.enabled || !this.settings.sfxEnabled) return;

    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99]; // C5 - E5 - G5 cheerful triad
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Soft descending chime when returning to overview */
  public playOverviewChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.enabled || !this.settings.sfxEnabled) return;

    const now = ctx.currentTime;
    const freqs = [659.25, 523.25]; // E5 -> C5
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /** Crisp subtle click when toggling controls or time presets */
  public playUiTick(pitch = 720) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.enabled || !this.settings.sfxEnabled) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.18, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Classic Thai school bell chime (เสียงออดโรงเรียน) */
  public playSchoolBell() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.enabled || !this.settings.sfxEnabled) return;

    const now = ctx.currentTime;
    const melody = [659.25, 523.25, 587.33, 392.0]; // Westminster-style school chime
    melody.forEach((f, idx) => {
      const t = now + idx * 0.26;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(f * 2.0, t);

      const overGain = ctx.createGain();
      overGain.gain.value = 0.25;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.58);
      overtone.stop(t + 0.58);
    });
  }

  public dispose() {
    this.isDisposed = true;
    if (this.schedulerTimer !== null) {
      clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
