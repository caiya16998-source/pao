import { type ActionId, type AnimalId } from '../data/gameConfig';
import { type GameSettings } from '../data/storage';

type BgmMode = 'idle' | 'zoo' | 'gallop' | 'peacock_fanfare' | 'ocean_waltz' | 'dolphin_show';

class ZooSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: GameSettings = {
    bgmEnabled: true,
    sfxEnabled: true,
    volume: 0.72,
  };
  private bgmTimer: number | null = null;
  private hoofTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: BgmMode = 'idle';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    if (this.settings.bgmEnabled && this.bgmMode === 'idle') {
      this.startBgm('zoo');
    }
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
    if (!this.settings.bgmEnabled) {
      this.stopBgmLoopOnly();
    } else if (this.ctx && this.bgmMode !== 'idle' && this.bgmTimer === null) {
      this.startBgm(this.bgmMode);
    }
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.bgmGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.volume, now, 0.04);
    this.bgmGain.gain.setTargetAtTime(this.settings.bgmEnabled ? 0.24 : 0, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxEnabled ? 0.7 : 0, now, 0.04);
  }

  private playTone(
    freq: number,
    duration: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      delay?: number;
      target?: 'bgm' | 'sfx';
      slideTo?: number;
    } = {},
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain || !this.sfxGain) return;
    const isBgm = options.target === 'bgm';
    if (isBgm && !this.settings.bgmEnabled) return;
    if (!isBgm && !this.settings.sfxEnabled) return;

    const start = ctx.currentTime + (options.delay ?? 0);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = options.type ?? 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    if (options.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(options.slideTo, start + duration);
    }

    const peak = options.gain ?? 0.2;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(isBgm ? this.bgmGain : this.sfxGain);

    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  private playNoiseBurst(duration: number, filterFreq: number, gain = 0.14, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.sfxEnabled) return;

    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    const start = ctx.currentTime + delay;
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.001, start + duration);

    source.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);

    source.start(start);
  }

  public startBgm(mode: BgmMode): void {
    this.bgmMode = mode;
    this.stopBgmLoopOnly();
    this.stopHoofLoop();
    if (!this.settings.bgmEnabled) return;
    if (!this.ctx) return;

    this.bgmStep = 0;

    if (mode === 'zoo') {
      // Cheerful sunny C-major pentatonic zoo theme
      const melody = [523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 440.0, 587.33];
      const bass = [261.63, 196.0, 220.0, 196.0];
      const intervalMs = 460;
      const tick = () => {
        if (!this.settings.bgmEnabled) return;
        const note = melody[this.bgmStep % melody.length];
        this.playTone(note, 0.36, { type: 'sine', gain: 0.16, target: 'bgm' });
        if (this.bgmStep % 2 === 0) {
          const b = bass[(this.bgmStep / 2) % bass.length];
          this.playTone(b, 0.65, { type: 'triangle', gain: 0.12, target: 'bgm' });
        }
        this.bgmStep++;
      };
      tick();
      this.bgmTimer = window.setInterval(tick, intervalMs);
    } else if (mode === 'gallop') {
      // Joyful upbeat prairie riding music + rhythmic hoofbeats!
      const melody = [
        523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 783.99,
        587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25,
      ];
      const bass = [261.63, 329.63, 392.0, 293.66];
      const tick = () => {
        if (!this.settings.bgmEnabled) return;
        const idx = this.bgmStep % melody.length;
        this.playTone(melody[idx], 0.25, { type: 'triangle', gain: 0.2, target: 'bgm' });
        if (idx % 4 === 0) {
          this.playTone(bass[(idx / 4) % bass.length], 0.45, { type: 'sine', gain: 0.16, target: 'bgm' });
        }
        this.bgmStep++;
      };
      tick();
      this.bgmTimer = window.setInterval(tick, 240);
      this.startHoofLoop();
    } else if (mode === 'peacock_fanfare') {
      // Sparkling fairy-tale garden celebration waltz
      const melody = [659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 880.0, 1046.5, 1318.5, 1046.5];
      const tick = () => {
        if (!this.settings.bgmEnabled) return;
        const note = melody[this.bgmStep % melody.length];
        this.playTone(note, 0.42, { type: 'sine', gain: 0.18, target: 'bgm' });
        this.playTone(note * 0.5, 0.48, { type: 'triangle', gain: 0.09, target: 'bgm' });
        this.bgmStep++;
      };
      tick();
      this.bgmTimer = window.setInterval(tick, 320);
    } else if (mode === 'ocean_waltz') {
      // Dreamy shimmering underwater waltz for Blue Whale Dance
      const melody = [392.0, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 523.25, 659.25];
      const tick = () => {
        if (!this.settings.bgmEnabled) return;
        const note = melody[this.bgmStep % melody.length];
        this.playTone(note, 0.52, { type: 'sine', gain: 0.17, target: 'bgm' });
        if (this.bgmStep % 3 === 0) {
          this.playTone(note * 0.5, 0.75, { type: 'sine', gain: 0.11, target: 'bgm' });
        }
        this.bgmStep++;
      };
      tick();
      this.bgmTimer = window.setInterval(tick, 360);
    } else if (mode === 'dolphin_show') {
      // Upbeat sunny aquatic stadium fanfare for Dolphin Show
      const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 880.0, 1046.5, 1318.5];
      const tick = () => {
        if (!this.settings.bgmEnabled) return;
        const note = melody[this.bgmStep % melody.length];
        this.playTone(note, 0.28, { type: 'triangle', gain: 0.18, target: 'bgm' });
        if (this.bgmStep % 2 === 0) {
          this.playTone(261.63, 0.35, { type: 'sine', gain: 0.12, target: 'bgm' });
        }
        this.bgmStep++;
      };
      tick();
      this.bgmTimer = window.setInterval(tick, 250);
    }
  }

  private startHoofLoop(): void {
    this.stopHoofLoop();
    // Rhythmic 4-beat gallop hoofbeats: da-da-dum... da-da-dum...
    const playGallopStride = () => {
      if (!this.settings.sfxEnabled) return;
      this.playNoiseBurst(0.055, 290, 0.22, 0.0);
      this.playTone(120, 0.06, { type: 'triangle', gain: 0.15, delay: 0.0, slideTo: 72 });

      this.playNoiseBurst(0.055, 340, 0.18, 0.11);
      this.playTone(145, 0.055, { type: 'triangle', gain: 0.12, delay: 0.11, slideTo: 84 });

      this.playNoiseBurst(0.065, 250, 0.24, 0.22);
      this.playTone(108, 0.07, { type: 'triangle', gain: 0.16, delay: 0.22, slideTo: 65 });
    };
    playGallopStride();
    this.hoofTimer = window.setInterval(playGallopStride, 480);
  }

  public stopHoofLoop(): void {
    if (this.hoofTimer !== null) {
      window.clearInterval(this.hoofTimer);
      this.hoofTimer = null;
    }
  }

  private stopBgmLoopOnly(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public stopAll(): void {
    this.stopBgmLoopOnly();
    this.stopHoofLoop();
  }

  public playClick(): void {
    this.playTone(620, 0.08, { type: 'sine', gain: 0.18, slideTo: 780 });
  }

  public playActionSfx(animal: AnimalId, action: ActionId): void {
    if (!this.settings.sfxEnabled) return;
    if (animal === 'horse') {
      if (action === 'feed') {
        // Pouring grass rustle + cheerful chewing crunches
        this.playNoiseBurst(0.28, 950, 0.16, 0.05);
        for (let i = 0; i < 5; i++) {
          this.playNoiseBurst(0.11, 650 + (i % 2) * 180, 0.18, 0.7 + i * 0.42);
          this.playTone(340 + (i % 2) * 40, 0.08, { type: 'triangle', gain: 0.08, delay: 0.72 + i * 0.42 });
        }
      } else if (action === 'brush') {
        // Soft rhythmic grooming strokes + happy sparkle chimes
        for (let i = 0; i < 4; i++) {
          this.playNoiseBurst(0.24, 1400, 0.11, 0.3 + i * 0.65);
          this.playTone(587.33 + i * 65, 0.18, { type: 'sine', gain: 0.11, delay: 0.45 + i * 0.65 });
        }
      } else if (action === 'walk') {
        // Gentle walking hoof clips on lawn
        for (let i = 0; i < 7; i++) {
          const delay = 0.2 + i * 0.48;
          this.playNoiseBurst(0.06, i % 2 === 0 ? 310 : 380, 0.16, delay);
          this.playTone(i % 2 === 0 ? 150 : 185, 0.05, { type: 'triangle', gain: 0.1, delay, slideTo: 95 });
        }
      }
    } else if (animal === 'peacock') {
      if (action === 'touch') {
        // Gentle affectionate petting chimes
        const notes = [523.25, 659.25, 783.99, 880.0];
        notes.forEach((n, i) => {
          this.playTone(n, 0.34, { type: 'sine', gain: 0.14, delay: 0.35 + i * 0.52 });
        });
      } else if (action === 'feed') {
        // Pouring grain scatter + cute light pecking taps
        this.playNoiseBurst(0.24, 2400, 0.12, 0.1);
        for (let i = 0; i < 6; i++) {
          this.playTone(980 + (i % 3) * 120, 0.06, {
            type: 'sine',
            gain: 0.14,
            delay: 0.75 + i * 0.36,
            slideTo: 640,
          });
        }
      } else if (action === 'music') {
        // Playful mini music player dance melody!
        const dance = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99, 1046.5];
        dance.forEach((n, i) => {
          this.playTone(n, 0.24, { type: 'triangle', gain: 0.2, delay: 0.2 + i * 0.28 });
        });
      }
    } else if (animal === 'whale') {
      if (action === 'greet') {
        // Rising sparkling water bubbles + warm gentle whale greeting hum
        for (let i = 0; i < 6; i++) {
          this.playTone(420 + i * 95, 0.12, { type: 'sine', gain: 0.13, delay: 0.15 + i * 0.24, slideTo: 720 + i * 90 });
        }
        this.playTone(175, 0.85, { type: 'sine', gain: 0.18, delay: 0.6, slideTo: 245 });
      } else if (action === 'feed') {
        // Soft water current swoosh + cheerful underwater munch bubbles
        this.playNoiseBurst(0.32, 620, 0.14, 0.08);
        for (let i = 0; i < 5; i++) {
          this.playTone(320 + (i % 3) * 85, 0.14, { type: 'sine', gain: 0.14, delay: 0.5 + i * 0.42, slideTo: 580 });
        }
      } else if (action === 'sing') {
        // Resonant melodic whale song + sparkling harp notes
        this.playTone(196, 0.9, { type: 'sine', gain: 0.2, delay: 0.1, slideTo: 293.66 });
        this.playTone(293.66, 1.0, { type: 'sine', gain: 0.18, delay: 1.15, slideTo: 220 });
        const harp = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25];
        harp.forEach((n, i) => {
          this.playTone(n, 0.36, { type: 'sine', gain: 0.14, delay: 0.35 + i * 0.45 });
        });
      }
    } else if (animal === 'dolphin') {
      if (action === 'feed') {
        // Water splashes + playful happy dolphin squeaks!
        this.playNoiseBurst(0.22, 1100, 0.16, 0.25);
        this.playTone(1180, 0.14, { type: 'sine', gain: 0.16, delay: 0.45, slideTo: 1850 });
        this.playTone(1450, 0.16, { type: 'sine', gain: 0.16, delay: 0.95, slideTo: 2100 });
        this.playNoiseBurst(0.2, 950, 0.15, 1.35);
      } else if (action === 'whistle') {
        // Crisp trainer whistle trill!
        this.playTone(2480, 0.24, { type: 'sine', gain: 0.17, delay: 0.15, slideTo: 2620 });
        this.playTone(2680, 0.42, { type: 'sine', gain: 0.19, delay: 0.48, slideTo: 2540 });
        this.playTone(1600, 0.15, { type: 'sine', gain: 0.15, delay: 1.15, slideTo: 2250 });
      } else if (action === 'leap') {
        // Dramatic ascending splash + twin joyful dolphin chirps + landing splash!
        this.playNoiseBurst(0.28, 1300, 0.2, 0.35);
        this.playTone(1250, 0.2, { type: 'sine', gain: 0.18, delay: 0.55, slideTo: 2200 });
        this.playTone(1500, 0.2, { type: 'sine', gain: 0.18, delay: 0.9, slideTo: 2450 });
        this.playNoiseBurst(0.36, 850, 0.24, 1.75);
      }
    }
  }

  /**
   * Crisp two-stage mechanical SLR camera shutter sound ("咔嚓!")
   */
  public playCameraShutter(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.sfxEnabled) return;

    // Stage 1 ("咔"): crisp mirror release click
    this.playNoiseBurst(0.038, 2800, 0.42, 0.0);
    this.playTone(920, 0.032, { type: 'square', gain: 0.14, delay: 0.0, slideTo: 240 });

    // Stage 2 ("嚓"): second shutter curtain snap + bright sparkle pop
    this.playNoiseBurst(0.055, 3600, 0.48, 0.075);
    this.playTone(1350, 0.04, { type: 'triangle', gain: 0.16, delay: 0.075, slideTo: 320 });
    this.playTone(1567.98, 0.22, { type: 'sine', gain: 0.12, delay: 0.14 });
  }

  public playSuccessFanfare(animal: AnimalId): void {
    // Sparkling celebratory chime arpeggio
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((n, i) => {
      this.playTone(n, 0.45, { type: 'sine', gain: 0.2, delay: i * 0.09 });
    });
    const modeMap: Record<AnimalId, BgmMode> = {
      horse: 'gallop',
      peacock: 'peacock_fanfare',
      whale: 'ocean_waltz',
      dolphin: 'dolphin_show',
    };
    this.startBgm(modeMap[animal]);
  }

  public playFailureCue(): void {
    // Warm, gentle encouraging marimba sigh (never harsh)
    const notes = [523.25, 493.88, 440.0, 392.0];
    notes.forEach((n, i) => {
      this.playTone(n, 0.32, { type: 'sine', gain: 0.16, delay: i * 0.17 });
    });
  }
}

export const soundEngine = new ZooSoundEngine();
