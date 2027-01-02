/**
 * Playful, cartoon-style procedural Web Audio API synthesizer for Wobble Animals.
 * - Single shared AudioContext unlocked safely on first user gesture
 * - Soft compressor/limiter so overlapping hits never clip or distort
 * - Cached noise buffer (zero allocations per explosion/slap)
 * - Per-sound cooldowns to prevent collision stacking/lag
 * - Live presets (Playful / Retro 8-Bit / Soft) + SFX & Music volume controls
 * - Optional cheerful looping toy-marimba / chiptune background melody
 */
import {
  type AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  sanitizeAudioSettings,
  shouldPlayWithCooldown,
  type SoundPreset,
} from './audioConfig';

// Cheerful 16-step C-major toy melody (MIDI notes; 0 = rest)
const MELODY_NOTES = [
  72, 0, 76, 0, 79, 0, 76, 74,
  72, 0, 69, 0, 72, 0, 0, 0,
  74, 0, 77, 0, 81, 0, 79, 77,
  76, 0, 74, 0, 72, 0, 0, 0,
];
const BASS_NOTES = [
  48, 0, 0, 0, 55, 0, 0, 0,
  45, 0, 0, 0, 52, 0, 0, 0,
  50, 0, 0, 0, 53, 0, 0, 0,
  55, 0, 52, 0, 48, 0, 0, 0,
];

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastPlayedMs = new Map<string, number>();
  private unlocked = false;

  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };

  // Looping background music state
  private musicTimerId: number | null = null;
  private musicShouldPlay = false;
  private musicStep = 0;

  public get muted(): boolean {
    return this.settings.muted;
  }

  public set muted(val: boolean) {
    this.setSettings({ ...this.settings, muted: val });
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public setSettings(next: AudioSettings): void {
    this.settings = sanitizeAudioSettings(next);
    this.applyGainValues();
    this.syncMusicLoop();
  }

  private applyGainValues(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const presetScale = this.settings.preset === 'soft' ? 0.65 : this.settings.preset === 'retro' ? 0.72 : 0.92;
    this.masterGain.gain.setTargetAtTime(this.settings.muted ? 0 : 1, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * presetScale, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.24 * presetScale, now, 0.04);
  }

  private initGraph(AC: typeof AudioContext): void {
    const ctx = new AC();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.14;

    const masterGain = ctx.createGain();
    const sfxGain = ctx.createGain();
    const musicGain = ctx.createGain();

    sfxGain.connect(compressor);
    musicGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Pre-allocate 1 second of reusable white noise once
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.ctx = ctx;
    this.compressor = compressor;
    this.masterGain = masterGain;
    this.sfxGain = sfxGain;
    this.musicGain = musicGain;
    this.noiseBuffer = buffer;
    this.applyGainValues();
  }

  /**
   * Called strictly from a real user click/keypress so browsers never emit autoplay warnings.
   */
  public unlock(): void {
    this.unlocked = true;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        try {
          this.initGraph(AC);
        } catch {
          return;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    this.syncMusicLoop();
  }

  private getReadySfx(key: string, cooldownMs = 60): { ctx: AudioContext; out: AudioNode; now: number; preset: SoundPreset } | null {
    if (!this.unlocked || this.settings.muted || this.settings.sfxVolume <= 0.001) return null;
    if (!this.ctx || !this.sfxGain) return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
      return null;
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!shouldPlayWithCooldown(this.lastPlayedMs, key, nowMs, cooldownMs)) {
      return null;
    }
    return { ctx: this.ctx, out: this.sfxGain, now: this.ctx.currentTime, preset: this.settings.preset };
  }

  private playTone(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      type: OscillatorType;
      startFreq: number;
      endFreq?: number;
      startTime: number;
      duration: number;
      gain: number;
      attack?: number;
      filterFreq?: number;
    },
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(25, opts.startFreq), opts.startTime);
    if (opts.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, opts.endFreq), opts.startTime + opts.duration);
    }
    const attack = opts.attack ?? 0.008;
    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(opts.gain, opts.startTime + attack);
    env.gain.exponentialRampToValueAtTime(0.0008, opts.startTime + opts.duration);

    if (opts.filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(opts.filterFreq, opts.startTime);
      osc.connect(filter);
      filter.connect(env);
    } else {
      osc.connect(env);
    }
    env.connect(out);
    osc.start(opts.startTime);
    osc.stop(opts.startTime + opts.duration + 0.02);
  }

  private playNoise(
    ctx: AudioContext,
    out: AudioNode,
    opts: {
      startTime: number;
      duration: number;
      gain: number;
      filterType: BiquadFilterType;
      startFreq: number;
      endFreq?: number;
      q?: number;
    },
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.frequency.setValueAtTime(opts.startFreq, opts.startTime);
    if (opts.endFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreq), opts.startTime + opts.duration);
    }
    if (opts.q !== undefined) filter.Q.value = opts.q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(opts.gain, opts.startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0008, opts.startTime + opts.duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(out);
    const offset = Math.random() * 0.25;
    src.start(opts.startTime, offset, opts.duration + 0.02);
  }

  private wave(preset: SoundPreset, playful: OscillatorType): OscillatorType {
    if (preset === 'retro') return 'square';
    if (preset === 'soft') return 'sine';
    return playful;
  }

  /** Cute soft rising "boing" pitch sweep */
  public playJump(): void {
    const r = this.getReadySfx('jump', 75);
    if (!r) return;
    const jitter = 0.94 + Math.random() * 0.12;
    const osc = r.ctx.createOscillator();
    const env = r.ctx.createGain();
    osc.type = this.wave(r.preset, 'sine');
    osc.frequency.setValueAtTime(195 * jitter, r.now);
    osc.frequency.exponentialRampToValueAtTime(510 * jitter, r.now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(425 * jitter, r.now + 0.18);
    env.gain.setValueAtTime(0.0001, r.now);
    env.gain.linearRampToValueAtTime(r.preset === 'retro' ? 0.08 : 0.14, r.now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0008, r.now + 0.19);
    osc.connect(env);
    env.connect(r.out);
    osc.start(r.now);
    osc.stop(r.now + 0.21);
  }

  /** Subtle soft muffled footstep tap scaled to movement speed */
  public playFootstep(speedRatio = 0.7): void {
    const r = this.getReadySfx('footstep', 145);
    if (!r) return;
    const clamped = Math.max(0.2, Math.min(1, speedRatio));
    const jitter = 0.88 + Math.random() * 0.24;
    this.playTone(r.ctx, r.out, {
      type: 'sine',
      startFreq: 115 * jitter,
      endFreq: 55 * jitter,
      startTime: r.now,
      duration: 0.055,
      gain: 0.042 * clamped,
      attack: 0.004,
      filterFreq: 340,
    });
    this.playNoise(r.ctx, r.out, {
      startTime: r.now,
      duration: 0.035,
      gain: 0.025 * clamped,
      filterType: 'lowpass',
      startFreq: 480 * jitter,
    });
  }

  /** Light comedic swoosh on dropkick launch */
  public playDropkickWhoosh(): void {
    const r = this.getReadySfx('dropkick_whoosh', 90);
    if (!r) return;
    this.playNoise(r.ctx, r.out, {
      startTime: r.now,
      duration: 0.22,
      gain: 0.12,
      filterType: 'bandpass',
      startFreq: 420,
      endFreq: 1450,
      q: 1.5,
    });
    this.playTone(r.ctx, r.out, {
      type: this.wave(r.preset, 'triangle'),
      startFreq: 240,
      endFreq: 460,
      startTime: r.now,
      duration: 0.15,
      gain: 0.07,
    });
  }

  /** Warm, funny weapon-specific and punch/dropkick impacts */
  public playHit(weaponKind: string | null, heavy: boolean): void {
    const key = weaponKind ? `hit_${weaponKind}` : heavy ? 'hit_heavy' : 'hit';
    const r = this.getReadySfx(key, 65);
    if (!r) return;
    const { ctx, out, now, preset } = r;
    const jitter = 0.93 + Math.random() * 0.14;

    if (weaponKind === 'pan') {
      // Bright, resonant metallic CLANG with comedic ring!
      this.playTone(ctx, out, {
        type: preset === 'retro' ? 'square' : 'triangle',
        startFreq: 560 * jitter,
        endFreq: 420 * jitter,
        startTime: now,
        duration: 0.36,
        gain: 0.18,
        attack: 0.004,
      });
      this.playTone(ctx, out, {
        type: 'sine',
        startFreq: 860 * jitter,
        endFreq: 810 * jitter,
        startTime: now,
        duration: 0.42,
        gain: 0.12,
        attack: 0.003,
      });
      this.playTone(ctx, out, {
        type: 'sine',
        startFreq: 1430 * jitter,
        endFreq: 1360 * jitter,
        startTime: now,
        duration: 0.24,
        gain: 0.07,
        attack: 0.002,
      });
      this.playNoise(ctx, out, {
        startTime: now,
        duration: 0.045,
        gain: 0.14,
        filterType: 'highpass',
        startFreq: 1800,
      });
      return;
    }

    if (weaponKind === 'dropkick') {
      // Heavy comedic swoosh + deep bass BONK!
      this.playNoise(ctx, out, {
        startTime: now,
        duration: 0.09,
        gain: 0.14,
        filterType: 'bandpass',
        startFreq: 1300,
        endFreq: 380,
        q: 1.4,
      });
      this.playTone(ctx, out, {
        type: this.wave(preset, 'sine'),
        startFreq: 215 * jitter,
        endFreq: 52,
        startTime: now + 0.015,
        duration: 0.22,
        gain: 0.26,
        attack: 0.005,
      });
      this.playTone(ctx, out, {
        type: 'triangle',
        startFreq: 360 * jitter,
        endFreq: 155,
        startTime: now + 0.015,
        duration: 0.12,
        gain: 0.12,
        attack: 0.004,
      });
      return;
    }

    if (weaponKind === 'hammer') {
      // Cartoon 1000T anvil BONK
      this.playTone(ctx, out, {
        type: preset === 'retro' ? 'square' : 'triangle',
        startFreq: 160 * jitter,
        endFreq: 42,
        startTime: now,
        duration: 0.28,
        gain: 0.28,
        attack: 0.004,
      });
      this.playNoise(ctx, out, {
        startTime: now,
        duration: 0.08,
        gain: 0.16,
        filterType: 'lowpass',
        startFreq: 950,
        endFreq: 180,
      });
      return;
    }

    if (weaponKind === 'taser') {
      const f = preset === 'soft' ? 480 : 720;
      this.playTone(ctx, out, { type: preset === 'soft' ? 'sine' : 'square', startFreq: f, endFreq: f * 0.52, startTime: now, duration: 0.055, gain: 0.09 });
      this.playTone(ctx, out, { type: preset === 'soft' ? 'sine' : 'square', startFreq: f * 1.15, endFreq: f * 0.6, startTime: now + 0.05, duration: 0.06, gain: 0.09 });
      this.playNoise(ctx, out, { startTime: now, duration: 0.11, gain: 0.07, filterType: 'bandpass', startFreq: 2600, q: 2.2 });
      return;
    }

    if (weaponKind === 'plunger') {
      // Goofy rubber suction boing
      this.playTone(ctx, out, { type: this.wave(preset, 'sine'), startFreq: 155, endFreq: 540, startTime: now, duration: 0.08, gain: 0.17 });
      this.playTone(ctx, out, { type: this.wave(preset, 'sine'), startFreq: 540, endFreq: 230, startTime: now + 0.08, duration: 0.16, gain: 0.15 });
      return;
    }

    if (weaponKind === 'racket') {
      // Bouncy string twang
      this.playTone(ctx, out, { type: this.wave(preset, 'triangle'), startFreq: 390 * jitter, endFreq: 185, startTime: now, duration: 0.18, gain: 0.18 });
      this.playNoise(ctx, out, { startTime: now, duration: 0.045, gain: 0.1, filterType: 'bandpass', startFreq: 1400, q: 1.8 });
      return;
    }

    if (weaponKind === 'bat' || weaponKind === 'shovel' || weaponKind === 'nunchucks' || weaponKind === 'lollipop') {
      const base = weaponKind === 'bat' ? 320 : weaponKind === 'shovel' ? 430 : weaponKind === 'lollipop' ? 490 : 270;
      this.playTone(ctx, out, {
        type: this.wave(preset, 'triangle'),
        startFreq: base * jitter,
        endFreq: base * 0.34,
        startTime: now,
        duration: 0.16,
        gain: 0.2,
      });
      this.playNoise(ctx, out, {
        startTime: now,
        duration: 0.05,
        gain: 0.09,
        filterType: 'bandpass',
        startFreq: 1100,
      });
      return;
    }

    if (weaponKind === 'crossbow' || weaponKind === 'boomerang') {
      this.playTone(ctx, out, {
        type: this.wave(preset, 'sine'),
        startFreq: weaponKind === 'crossbow' ? 580 : 340,
        endFreq: 150,
        startTime: now,
        duration: 0.15,
        gain: 0.15,
      });
      return;
    }

    // Standard Punch Hit: punchy low-end "thwack" + short crisp slap noise burst!
    this.playTone(ctx, out, {
      type: this.wave(preset, 'sine'),
      startFreq: (heavy ? 185 : 220) * jitter,
      endFreq: 56,
      startTime: now,
      duration: heavy ? 0.18 : 0.12,
      gain: heavy ? 0.22 : 0.17,
      attack: 0.004,
    });
    this.playNoise(ctx, out, {
      startTime: now,
      duration: heavy ? 0.065 : 0.042,
      gain: heavy ? 0.15 : 0.12,
      filterType: 'bandpass',
      startFreq: 1250 * jitter,
      endFreq: 520,
      q: 1.2,
    });
  }

  /** Funny descending dizzy slide-whistle + twinkling star chimes */
  public playKO(): void {
    const r = this.getReadySfx('ko', 120);
    if (!r) return;
    const { ctx, out, now, preset } = r;

    // Descending dizzy slide-whistle with gentle wobble vibrato
    const whistle = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const env = ctx.createGain();

    whistle.type = this.wave(preset, 'sine');
    whistle.frequency.setValueAtTime(920, now);
    whistle.frequency.exponentialRampToValueAtTime(250, now + 0.42);
    vib.type = 'sine';
    vib.frequency.value = 14;
    vibGain.gain.value = 28;
    vib.connect(vibGain);
    vibGain.connect(whistle.frequency);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(preset === 'retro' ? 0.08 : 0.12, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
    whistle.connect(env);
    env.connect(out);
    whistle.start(now);
    vib.start(now);
    whistle.stop(now + 0.47);
    vib.stop(now + 0.47);

    // Twinkling dizzy star chimes
    const stars = [1046.5, 1318.5, 1568, 1396.9];
    stars.forEach((freq, i) => {
      this.playTone(ctx, out, {
        type: 'sine',
        startFreq: freq,
        startTime: now + 0.18 + i * 0.07,
        duration: 0.22,
        gain: 0.065,
        attack: 0.005,
      });
    });
  }

  /** Quick squishy pop on grab */
  public playGrab(): void {
    const r = this.getReadySfx('grab', 65);
    if (!r) return;
    this.playTone(r.ctx, r.out, {
      type: this.wave(r.preset, 'sine'),
      startFreq: 210,
      endFreq: 560,
      startTime: r.now,
      duration: 0.075,
      gain: 0.13,
      attack: 0.006,
    });
  }

  /** Light air whoosh on throw */
  public playThrow(): void {
    const r = this.getReadySfx('throw', 65);
    if (!r) return;
    this.playNoise(r.ctx, r.out, {
      startTime: r.now,
      duration: 0.16,
      gain: 0.12,
      filterType: 'bandpass',
      startFreq: 520,
      endFreq: 1650,
      q: 1.4,
    });
    this.playTone(r.ctx, r.out, {
      type: this.wave(r.preset, 'triangle'),
      startFreq: 310,
      endFreq: 160,
      startTime: r.now,
      duration: 0.1,
      gain: 0.06,
    });
  }

  /** Cheerful pickup pop */
  public playPickup(): void {
    const r = this.getReadySfx('pickup', 65);
    if (!r) return;
    this.playTone(r.ctx, r.out, {
      type: this.wave(r.preset, 'triangle'),
      startFreq: 523.25,
      startTime: r.now,
      duration: 0.08,
      gain: 0.09,
    });
    this.playTone(r.ctx, r.out, {
      type: this.wave(r.preset, 'triangle'),
      startFreq: 698.46,
      startTime: r.now + 0.055,
      duration: 0.11,
      gain: 0.1,
    });
  }

  /** Deep punchy cartoon BOOM! */
  public playExplosion(): void {
    const r = this.getReadySfx('explosion', 120);
    if (!r) return;
    this.playTone(r.ctx, r.out, {
      type: 'sine',
      startFreq: 145,
      endFreq: 32,
      startTime: r.now,
      duration: 0.42,
      gain: 0.34,
      attack: 0.006,
    });
    this.playNoise(r.ctx, r.out, {
      startTime: r.now,
      duration: 0.48,
      gain: 0.28,
      filterType: 'lowpass',
      startFreq: 920,
      endFreq: 85,
    });
  }

  /** Soft rhythmic bomb fuse tick (higher/sharper near boom) */
  public playBombTick(urgent: boolean): void {
    const r = this.getReadySfx('bomb_tick', 80);
    if (!r) return;
    this.playTone(r.ctx, r.out, {
      type: r.preset === 'retro' ? 'square' : 'triangle',
      startFreq: urgent ? 1040 : 690,
      endFreq: urgent ? 620 : 420,
      startTime: r.now,
      duration: 0.05,
      gain: urgent ? 0.095 : 0.065,
      attack: 0.003,
    });
  }

  /** Clean cheerful 3-2-1-GO chimes */
  public playCountdown(isGo: boolean): void {
    const r = this.getReadySfx('countdown', 120);
    if (!r) return;
    const t = this.wave(r.preset, 'triangle');
    if (isGo) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(r.ctx, r.out, {
          type: t,
          startFreq: f,
          startTime: r.now + i * 0.045,
          duration: 0.32,
          gain: 0.11,
          attack: 0.006,
        });
      });
    } else {
      this.playTone(r.ctx, r.out, {
        type: t,
        startFreq: 523.25,
        startTime: r.now,
        duration: 0.18,
        gain: 0.12,
        attack: 0.006,
      });
    }
  }

  /** Rubber spring bumper boing */
  public playBumperBoing(): void {
    const r = this.getReadySfx('boing', 80);
    if (!r) return;
    const osc = r.ctx.createOscillator();
    const env = r.ctx.createGain();
    osc.type = this.wave(r.preset, 'sine');
    osc.frequency.setValueAtTime(185, r.now);
    osc.frequency.exponentialRampToValueAtTime(590, r.now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(290, r.now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(410, r.now + 0.22);
    env.gain.setValueAtTime(0.0001, r.now);
    env.gain.linearRampToValueAtTime(0.15, r.now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0008, r.now + 0.26);
    osc.connect(env);
    env.connect(r.out);
    osc.start(r.now);
    osc.stop(r.now + 0.28);
  }

  /** Short upbeat fanfare when a round or match ends */
  public playVictory(): void {
    const r = this.getReadySfx('victory', 200);
    if (!r) return;
    const t = this.wave(r.preset, 'triangle');
    const melody: Array<[number, number, number]> = [
      [523.25, 0.0, 0.12],
      [659.25, 0.1, 0.12],
      [783.99, 0.2, 0.12],
      [1046.5, 0.3, 0.42],
      [783.99, 0.3, 0.38],
      [659.25, 0.3, 0.38],
    ];
    for (const [freq, delay, dur] of melody) {
      this.playTone(r.ctx, r.out, {
        type: t,
        startFreq: freq,
        startTime: r.now + delay,
        duration: dur,
        gain: 0.11,
        attack: 0.008,
      });
    }
    this.playNoise(r.ctx, r.out, {
      startTime: r.now + 0.22,
      duration: 0.55,
      gain: 0.06,
      filterType: 'bandpass',
      startFreq: 1400,
      endFreq: 1850,
      q: 0.9,
    });
  }

  /** Cute tiny preview chirp when switching audio preset in popover */
  public playPresetPreview(): void {
    const r = this.getReadySfx('preview', 60);
    if (!r) return;
    const t = this.wave(r.preset, 'triangle');
    this.playTone(r.ctx, r.out, { type: t, startFreq: 523.25, startTime: r.now, duration: 0.09, gain: 0.12 });
    this.playTone(r.ctx, r.out, { type: t, startFreq: 783.99, startTime: r.now + 0.07, duration: 0.14, gain: 0.12 });
  }

  /** Toggle background looping toy melody (plays during active matches only) */
  public setMusicPlaying(play: boolean): void {
    this.musicShouldPlay = play;
    this.syncMusicLoop();
  }

  private syncMusicLoop(): void {
    const want =
      this.musicShouldPlay &&
      this.unlocked &&
      !this.settings.muted &&
      this.settings.musicVolume > 0.005;

    if (!want) {
      if (this.musicTimerId !== null) {
        window.clearInterval(this.musicTimerId);
        this.musicTimerId = null;
      }
      return;
    }

    if (this.musicTimerId !== null || typeof window === 'undefined') return;
    this.musicTimerId = window.setInterval(() => {
      this.tickMusicStep();
    }, 115); // ~130 BPM 8th-note toy groove
  }

  private tickMusicStep(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const idx = this.musicStep % MELODY_NOTES.length;
    this.musicStep += 1;

    const mel = MELODY_NOTES[idx];
    const bass = BASS_NOTES[idx];
    const preset = this.settings.preset;

    if (mel > 0) {
      this.playTone(this.ctx, this.musicGain, {
        type: preset === 'retro' ? 'square' : preset === 'soft' ? 'sine' : 'triangle',
        startFreq: midiToHz(mel),
        startTime: now,
        duration: preset === 'soft' ? 0.24 : 0.14,
        gain: preset === 'retro' ? 0.16 : 0.28,
        attack: 0.006,
        filterFreq: preset === 'soft' ? 1200 : preset === 'retro' ? 2200 : 2800,
      });
    }
    if (bass > 0) {
      this.playTone(this.ctx, this.musicGain, {
        type: preset === 'retro' ? 'triangle' : 'sine',
        startFreq: midiToHz(bass),
        startTime: now,
        duration: 0.24,
        gain: 0.34,
        attack: 0.008,
        filterFreq: 750,
      });
    }
  }

  public dispose(): void {
    this.musicShouldPlay = false;
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.compressor = null;
      this.noiseBuffer = null;
    }
  }
}
