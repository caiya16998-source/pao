import { type ActionId, type AnimalId } from '../data/gameConfig';
import { type GameSettings } from '../data/storage';

export type TrackKey =
  | 'opening_fanfare'
  | 'map_theme_loop'
  | 'interaction_loop'
  | 'celebration_theme_loop'
  | 'success_fanfare'
  | 'zone_enter_stinger'
  | 'peacock_music_clip'
  | 'zoo_jingle_15s';

const TRACK_URLS: Record<TrackKey, string> = {
  opening_fanfare: '/assets/audio/opening_fanfare.mp3',
  map_theme_loop: '/assets/audio/map_theme_loop.mp3',
  interaction_loop: '/assets/audio/interaction_loop.mp3',
  celebration_theme_loop: '/assets/audio/celebration_theme_loop.mp3',
  success_fanfare: '/assets/audio/success_fanfare.mp3',
  zone_enter_stinger: '/assets/audio/zone_enter_stinger.mp3',
  peacock_music_clip: '/assets/audio/peacock_music_clip.mp3',
  zoo_jingle_15s: '/assets/audio/zoo_jingle_15s.mp3',
};

export type BgmSceneState =
  | { kind: 'idle' }
  | { kind: 'opening' }
  | { kind: 'map' }
  | { kind: 'zone'; animal: AnimalId }
  | { kind: 'celebration'; animal: AnimalId };

interface ActiveTrackHandle {
  key: TrackKey;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

class ZooSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmBusGain: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private biomeFilter: BiquadFilterNode | null = null;
  private stingerGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private settings: GameSettings = {
    bgmEnabled: true,
    sfxEnabled: true,
    volume: 0.75,
    selectedCharacter: 'bubble',
  };

  private readonly bufferCache = new Map<TrackKey, AudioBuffer>();
  private readonly loadingPromises = new Map<TrackKey, Promise<AudioBuffer | null>>();

  private activeBgm: ActiveTrackHandle | null = null;
  private activeStinger: ActiveTrackHandle | null = null;
  private sceneState: BgmSceneState = { kind: 'idle' };
  private bgmGeneration = 0;
  private hasPlayedOpening = false;

  private pendingTransitionTimer: number | null = null;
  private duckRestoreTimer: number | null = null;
  private hoofTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmBusGain = this.ctx.createGain();
      this.bgmDuckGain = this.ctx.createGain();
      this.biomeFilter = this.ctx.createBiquadFilter();
      this.stingerGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      // Default neutral transparent EQ on the BGM biome filter
      this.biomeFilter.type = 'allpass';
      this.biomeFilter.frequency.value = 1000;
      this.biomeFilter.Q.value = 0.7;
      this.bgmDuckGain.gain.value = 1.0;

      // Signal routing:
      // BGM tracks -> biomeFilter -> bgmDuckGain -> bgmBusGain -> masterGain
      this.biomeFilter.connect(this.bgmDuckGain);
      this.bgmDuckGain.connect(this.bgmBusGain);
      this.bgmBusGain.connect(this.masterGain);

      // Stingers & Fanfares -> stingerGain -> masterGain
      this.stingerGain.connect(this.masterGain);

      // Procedural Foley SFX -> sfxGain -> masterGain
      this.sfxGain.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async loadTrack(key: TrackKey): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(key);
    if (cached) return cached;

    const existing = this.loadingPromises.get(key);
    if (existing) return existing;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = fetch(TRACK_URLS[key])
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bufferCache.set(key, decoded);
        this.loadingPromises.delete(key);
        return decoded;
      })
      .catch(() => {
        this.loadingPromises.delete(key);
        return null;
      });

    this.loadingPromises.set(key, promise);
    return promise;
  }

  private preloadEssentialTracks(): void {
    // Stage 1 (Start Screen): load only the immediate opening fanfare, map loop, and crisp zone-enter stinger
    void this.loadTrack('opening_fanfare');
    void this.loadTrack('map_theme_loop');
    void this.loadTrack('zone_enter_stinger');
  }

  private preloadZoneTracks(animal: AnimalId): void {
    // Stage 2 (On Zone Entry): warm only the tracks needed during active gameplay
    void this.loadTrack('interaction_loop');
    void this.loadTrack('success_fanfare');
    if (animal === 'peacock') {
      void this.loadTrack('peacock_music_clip');
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.preloadEssentialTracks();

    if (this.settings.bgmEnabled && this.sceneState.kind === 'idle') {
      if (!this.hasPlayedOpening) {
        this.playOpeningSequence();
      } else {
        this.enterMapScene();
      }
    }
  }

  public updateSettings(next: GameSettings): void {
    const wasBgmEnabled = this.settings.bgmEnabled;
    this.settings = { ...next };
    this.applyVolumes();

    if (!this.settings.bgmEnabled) {
      this.stopBgmAndStingers(0.25);
      this.stopHoofLoop();
    } else if (!wasBgmEnabled && this.ctx && this.sceneState.kind !== 'idle') {
      // Resume the appropriate track for the current scene
      const st = this.sceneState;
      if (st.kind === 'opening') {
        this.playOpeningSequence();
      } else if (st.kind === 'map') {
        this.enterMapScene();
      } else if (st.kind === 'zone') {
        this.enterAnimalZone(st.animal, false);
      } else if (st.kind === 'celebration') {
        this.startLoopTrack('celebration_theme_loop', 0.8);
      }
    }
  }

  private applyVolumes(): void {
    if (
      !this.ctx ||
      !this.masterGain ||
      !this.bgmBusGain ||
      !this.stingerGain ||
      !this.sfxGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.volume, now, 0.04);
    this.bgmBusGain.gain.setTargetAtTime(this.settings.bgmEnabled ? 0.42 : 0, now, 0.08);
    this.stingerGain.gain.setTargetAtTime(this.settings.bgmEnabled ? 0.62 : 0, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxEnabled ? 0.72 : 0, now, 0.04);
  }

  /**
   * Subtly shapes the real-time acoustic EQ of the background music to match each zoo biome.
   */
  private applyBiomeAcoustic(animal: AnimalId | null): void {
    if (!this.ctx || !this.biomeFilter) return;
    const now = this.ctx.currentTime;

    if (animal === 'whale') {
      // Dreamy underwater immersion: gentle warm low-pass rolloff
      this.biomeFilter.type = 'lowpass';
      this.biomeFilter.frequency.setTargetAtTime(2550, now, 0.35);
      this.biomeFilter.Q.setTargetAtTime(0.85, now, 0.35);
    } else if (animal === 'peacock') {
      // Airy bright flower garden shimmer
      this.biomeFilter.type = 'highshelf';
      this.biomeFilter.frequency.setTargetAtTime(5200, now, 0.35);
      this.biomeFilter.gain.setTargetAtTime(2.6, now, 0.35);
    } else if (animal === 'dolphin') {
      // Vibrant sunlit aquatic stadium presence
      this.biomeFilter.type = 'peaking';
      this.biomeFilter.frequency.setTargetAtTime(3000, now, 0.35);
      this.biomeFilter.Q.setTargetAtTime(0.9, now, 0.35);
      this.biomeFilter.gain.setTargetAtTime(2.0, now, 0.35);
    } else if (animal === 'horse' || animal === 'elephant') {
      // Warm open sunlit ranch & savanna acoustic
      this.biomeFilter.type = 'lowshelf';
      this.biomeFilter.frequency.setTargetAtTime(220, now, 0.35);
      this.biomeFilter.gain.setTargetAtTime(1.5, now, 0.35);
    } else if (animal === 'panda') {
      // Natural warm bamboo grove midrange clarity
      this.biomeFilter.type = 'peaking';
      this.biomeFilter.frequency.setTargetAtTime(1450, now, 0.35);
      this.biomeFilter.Q.setTargetAtTime(0.85, now, 0.35);
      this.biomeFilter.gain.setTargetAtTime(1.8, now, 0.35);
    } else if (animal === 'bear' || animal === 'wolf') {
      // Crisp icy crystalline high sparkle for Arctic Ice Pavilion
      this.biomeFilter.type = 'highshelf';
      this.biomeFilter.frequency.setTargetAtTime(6200, now, 0.35);
      this.biomeFilter.gain.setTargetAtTime(3.2, now, 0.35);
    } else {
      // Clean full-range studio mix for Map & Opening Fanfare
      this.biomeFilter.type = 'allpass';
      this.biomeFilter.frequency.setTargetAtTime(1000, now, 0.25);
      this.biomeFilter.Q.setTargetAtTime(0.7, now, 0.25);
      this.biomeFilter.gain.setTargetAtTime(0, now, 0.25);
    }
  }

  /**
   * Smooth sidechain-style BGM ducking so action SFX, camera shutter, and fanfares stay crystal clear.
   */
  private duckBgm(targetGain: number, holdMs: number, releaseSec = 0.45): void {
    if (!this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setTargetAtTime(targetGain, now, 0.08);

    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
    }
    this.duckRestoreTimer = window.setTimeout(() => {
      this.duckRestoreTimer = null;
      if (!this.ctx || !this.bgmDuckGain) return;
      this.bgmDuckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, releaseSec * 0.35);
    }, holdMs);
  }

  private clearPendingTransition(): void {
    if (this.pendingTransitionTimer !== null) {
      window.clearTimeout(this.pendingTransitionTimer);
      this.pendingTransitionTimer = null;
    }
  }

  private fadeOutHandle(handle: ActiveTrackHandle | null, fadeSec: number): void {
    if (!handle || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      handle.gain.gain.cancelScheduledValues(now);
      handle.gain.gain.setValueAtTime(Math.max(0.0001, handle.gain.gain.value), now);
      handle.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      handle.source.stop(now + fadeSec + 0.05);
    } catch {
      // Source may already have ended
    }
  }

  private stopBgmAndStingers(fadeSec = 0.3): void {
    this.bgmGeneration++;
    this.clearPendingTransition();
    this.fadeOutHandle(this.activeBgm, fadeSec);
    this.activeBgm = null;
    this.fadeOutHandle(this.activeStinger, Math.min(fadeSec, 0.2));
    this.activeStinger = null;
  }

  /**
   * Crossfades to a gapless looping studio MP3 track on the BGM bus.
   * Uses MP3 encoder-padding-compensated loop bounds for sample-accurate zero-click looping.
   */
  private startLoopTrack(key: TrackKey, fadeSec = 0.75): void {
    if (!this.settings.bgmEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.biomeFilter) return;

    // Already smoothly playing this exact loop
    if (this.activeBgm && this.activeBgm.key === key) return;

    const gen = ++this.bgmGeneration;
    void this.loadTrack(key).then((buffer) => {
      if (!buffer || !this.ctx || !this.biomeFilter) return;
      if (gen !== this.bgmGeneration || !this.settings.bgmEnabled) return;

      const prev = this.activeBgm;
      const now = this.ctx.currentTime;

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      // Compensate for ~26ms MP3 frame padding so our equal-power pre-crossfaded seam loops gaplessly
      source.loopStart = 0.032;
      source.loopEnd = Math.max(0.5, buffer.duration - 0.048);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(1.0, now + fadeSec);

      source.connect(gain);
      gain.connect(this.biomeFilter);
      source.start(now, 0.032);

      this.activeBgm = { key, source, gain };
      this.fadeOutHandle(prev, fadeSec);
    });
  }

  /**
   * Plays a one-shot studio musical stinger / fanfare on the Stinger or SFX bus.
   */
  private playStingerTrack(
    key: TrackKey,
    options: {
      bus?: 'stinger' | 'sfx';
      duckBgmTo?: number;
      fadeInSec?: number;
      gainScale?: number;
      onAlmostEnded?: () => void;
      leadOutSec?: number;
    } = {},
  ): void {
    const bus = options.bus ?? 'stinger';
    if (bus === 'stinger' && !this.settings.bgmEnabled) return;
    if (bus === 'sfx' && !this.settings.sfxEnabled) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.stingerGain || !this.sfxGain) return;

    const gen = this.bgmGeneration;
    void this.loadTrack(key).then((buffer) => {
      if (!buffer || !this.ctx || !this.stingerGain || !this.sfxGain) return;
      if (bus === 'stinger' && !this.settings.bgmEnabled) return;
      if (bus === 'sfx' && !this.settings.sfxEnabled) return;
      if (bus === 'stinger' && gen !== this.bgmGeneration) return;

      // Replace any active stinger cleanly
      if (bus === 'stinger' && this.activeStinger) {
        this.fadeOutHandle(this.activeStinger, 0.18);
        this.activeStinger = null;
      }

      const now = this.ctx.currentTime;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const gain = this.ctx.createGain();
      const targetVol = options.gainScale ?? 1.0;
      const fadeIn = options.fadeInSec ?? 0.015;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetVol, now + fadeIn);

      source.connect(gain);
      gain.connect(bus === 'stinger' ? this.stingerGain : this.sfxGain);
      source.start(now, 0.026);

      const handle: ActiveTrackHandle = { key, source, gain };
      if (bus === 'stinger') {
        this.activeStinger = handle;
        source.onended = () => {
          if (this.activeStinger === handle) {
            this.activeStinger = null;
          }
        };
      }

      const playMs = Math.max(200, (buffer.duration - 0.05) * 1000);
      if (options.duckBgmTo !== undefined) {
        this.duckBgm(options.duckBgmTo, Math.max(200, playMs - 350));
      }

      if (options.onAlmostEnded) {
        this.clearPendingTransition();
        const leadMs = (options.leadOutSec ?? 1.1) * 1000;
        this.pendingTransitionTimer = window.setTimeout(() => {
          this.pendingTransitionTimer = null;
          if (gen === this.bgmGeneration) {
            options.onAlmostEnded?.();
          }
        }, Math.max(300, playMs - leadMs));
      }
    });
  }

  // === HIGH-LEVEL SCENE MUSIC CHOREOGRAPHY ===

  /**
   * Grand 25s Zoo Opening Fanfare (片头序曲), automatically crossfading into the Map Hub Theme.
   */
  public playOpeningSequence(): void {
    this.hasPlayedOpening = true;
    this.sceneState = { kind: 'opening' };
    this.stopHoofLoop();
    this.stopBgmAndStingers(0.35);
    this.applyBiomeAcoustic(null);

    if (!this.settings.bgmEnabled) return;
    this.playStingerTrack('opening_fanfare', {
      bus: 'stinger',
      gainScale: 0.92,
      leadOutSec: 1.4,
      onAlmostEnded: () => {
        if (this.sceneState.kind === 'opening') {
          this.sceneState = { kind: 'map' };
          this.startLoopTrack('map_theme_loop', 1.4);
        }
      },
    });
  }

  /**
   * Zoo Map Hub Theme (大地图纯音乐无缝循环).
   */
  public enterMapScene(): void {
    this.hasPlayedOpening = true;
    this.sceneState = { kind: 'map' };
    this.stopHoofLoop();
    this.clearPendingTransition();
    if (this.activeStinger) {
      this.fadeOutHandle(this.activeStinger, 0.35);
      this.activeStinger = null;
    }
    this.applyBiomeAcoustic(null);
    this.startLoopTrack('map_theme_loop', 0.85);
  }

  /**
   * Enters one of the 4 playable animal zones with a crisp entrance flourish & biome-shaped interaction BGM.
   */
  public enterAnimalZone(animal: AnimalId, withEntranceStinger = true): void {
    this.hasPlayedOpening = true;
    this.sceneState = { kind: 'zone', animal };
    this.stopHoofLoop();
    this.clearPendingTransition();
    this.applyBiomeAcoustic(animal);
    this.preloadZoneTracks(animal);

    if (this.activeStinger) {
      this.fadeOutHandle(this.activeStinger, 0.2);
      this.activeStinger = null;
    }

    // Start the seamless interaction BGM immediately, ducked gently under the bright entrance stinger
    this.startLoopTrack('interaction_loop', withEntranceStinger ? 1.1 : 0.7);
    if (withEntranceStinger) {
      this.playStingerTrack('zone_enter_stinger', {
        bus: 'stinger',
        duckBgmTo: 0.28,
        gainScale: 0.86,
      });
    }
  }

  /**
   * Optional joyful 15s Zoo Jingle when opening the Encyclopedia with all animals unlocked.
   */
  public playEncyclopediaCelebration(): void {
    if (!this.settings.bgmEnabled) return;
    this.playStingerTrack('zoo_jingle_15s', {
      bus: 'stinger',
      duckBgmTo: 0.14,
      gainScale: 0.88,
    });
  }

  // === PROCEDURAL FOLEY SFX ENGINE (Layered cleanly over Studio BGM) ===

  private playTone(
    freq: number,
    duration: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      delay?: number;
      slideTo?: number;
    } = {},
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.sfxEnabled) return;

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
    env.connect(this.sfxGain);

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

  private startHoofLoop(): void {
    this.stopHoofLoop();
    const playGallopStride = () => {
      if (!this.settings.sfxEnabled) return;
      this.playNoiseBurst(0.055, 290, 0.19, 0.0);
      this.playTone(120, 0.06, { type: 'triangle', gain: 0.13, delay: 0.0, slideTo: 72 });

      this.playNoiseBurst(0.055, 340, 0.15, 0.11);
      this.playTone(145, 0.055, { type: 'triangle', gain: 0.1, delay: 0.11, slideTo: 84 });

      this.playNoiseBurst(0.065, 250, 0.21, 0.22);
      this.playTone(108, 0.07, { type: 'triangle', gain: 0.14, delay: 0.22, slideTo: 65 });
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

  public stopAll(): void {
    this.stopBgmAndStingers(0.2);
    this.stopHoofLoop();
    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
  }

  public playClick(): void {
    this.playTone(640, 0.075, { type: 'sine', gain: 0.16, slideTo: 840 });
  }

  public playActionSfx(animal: AnimalId, action: ActionId): void {
    if (!this.settings.sfxEnabled) return;

    // Gentle BGM ducking during active Foley so animal sounds & sparkles shine
    if (animal === 'peacock' && action === 'music') {
      // Studio clipped joyful dance hook from Bubbles Zoo 15s Jingle!
      this.playStingerTrack('peacock_music_clip', {
        bus: 'sfx',
        duckBgmTo: 0.14,
        gainScale: 0.92,
      });
      return;
    }

    this.duckBgm(0.55, 2800);

    if (animal === 'horse') {
      if (action === 'feed') {
        this.playNoiseBurst(0.28, 950, 0.16, 0.05);
        for (let i = 0; i < 5; i++) {
          this.playNoiseBurst(0.11, 650 + (i % 2) * 180, 0.18, 0.7 + i * 0.42);
          this.playTone(340 + (i % 2) * 40, 0.08, {
            type: 'triangle',
            gain: 0.08,
            delay: 0.72 + i * 0.42,
          });
        }
      } else if (action === 'brush') {
        for (let i = 0; i < 4; i++) {
          this.playNoiseBurst(0.24, 1400, 0.11, 0.3 + i * 0.65);
          this.playTone(587.33 + i * 65, 0.18, {
            type: 'sine',
            gain: 0.11,
            delay: 0.45 + i * 0.65,
          });
        }
      } else if (action === 'walk') {
        for (let i = 0; i < 7; i++) {
          const delay = 0.2 + i * 0.48;
          this.playNoiseBurst(0.06, i % 2 === 0 ? 310 : 380, 0.16, delay);
          this.playTone(i % 2 === 0 ? 150 : 185, 0.05, {
            type: 'triangle',
            gain: 0.1,
            delay,
            slideTo: 95,
          });
        }
      }
    } else if (animal === 'peacock') {
      if (action === 'touch') {
        const notes = [523.25, 659.25, 783.99, 880.0];
        notes.forEach((n, i) => {
          this.playTone(n, 0.34, { type: 'sine', gain: 0.14, delay: 0.35 + i * 0.52 });
        });
      } else if (action === 'feed') {
        this.playNoiseBurst(0.24, 2400, 0.12, 0.1);
        for (let i = 0; i < 6; i++) {
          this.playTone(980 + (i % 3) * 120, 0.06, {
            type: 'sine',
            gain: 0.14,
            delay: 0.75 + i * 0.36,
            slideTo: 640,
          });
        }
      }
    } else if (animal === 'whale') {
      if (action === 'greet') {
        for (let i = 0; i < 6; i++) {
          this.playTone(420 + i * 95, 0.12, {
            type: 'sine',
            gain: 0.13,
            delay: 0.15 + i * 0.24,
            slideTo: 720 + i * 90,
          });
        }
        this.playTone(175, 0.85, { type: 'sine', gain: 0.19, delay: 0.6, slideTo: 245 });
      } else if (action === 'feed') {
        this.playNoiseBurst(0.32, 620, 0.14, 0.08);
        for (let i = 0; i < 5; i++) {
          this.playTone(320 + (i % 3) * 85, 0.14, {
            type: 'sine',
            gain: 0.14,
            delay: 0.5 + i * 0.42,
            slideTo: 580,
          });
        }
      } else if (action === 'sing') {
        this.playTone(196, 0.9, { type: 'sine', gain: 0.21, delay: 0.1, slideTo: 293.66 });
        this.playTone(293.66, 1.0, { type: 'sine', gain: 0.19, delay: 1.15, slideTo: 220 });
        const harp = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25];
        harp.forEach((n, i) => {
          this.playTone(n, 0.36, { type: 'sine', gain: 0.14, delay: 0.35 + i * 0.45 });
        });
      }
    } else if (animal === 'dolphin') {
      if (action === 'feed') {
        this.playNoiseBurst(0.22, 1100, 0.16, 0.25);
        this.playTone(1180, 0.14, { type: 'sine', gain: 0.16, delay: 0.45, slideTo: 1850 });
        this.playTone(1450, 0.16, { type: 'sine', gain: 0.16, delay: 0.95, slideTo: 2100 });
        this.playNoiseBurst(0.2, 950, 0.15, 1.35);
      } else if (action === 'whistle') {
        this.playTone(2480, 0.24, { type: 'sine', gain: 0.17, delay: 0.15, slideTo: 2620 });
        this.playTone(2680, 0.42, { type: 'sine', gain: 0.19, delay: 0.48, slideTo: 2540 });
        this.playTone(1600, 0.15, { type: 'sine', gain: 0.15, delay: 1.15, slideTo: 2250 });
      } else if (action === 'leap') {
        this.playNoiseBurst(0.28, 1300, 0.2, 0.35);
        this.playTone(1250, 0.2, { type: 'sine', gain: 0.18, delay: 0.55, slideTo: 2200 });
        this.playTone(1500, 0.2, { type: 'sine', gain: 0.18, delay: 0.9, slideTo: 2450 });
        this.playNoiseBurst(0.36, 850, 0.24, 1.75);
      }
    } else if (animal === 'panda') {
      if (action === 'shake_bamboo') {
        // Hollow bamboo clacks + rustling leaves + sparkling dew chimes
        for (let i = 0; i < 4; i++) {
          this.playNoiseBurst(0.16, 2600, 0.12, 0.1 + i * 0.42);
          this.playTone(460 + (i % 2) * 110, 0.11, {
            type: 'triangle',
            gain: 0.16,
            delay: 0.15 + i * 0.42,
            slideTo: 360,
          });
          this.playTone(1280 + i * 160, 0.14, { type: 'sine', gain: 0.11, delay: 0.3 + i * 0.42 });
        }
      } else if (action === 'blow_bubbles') {
        // Airy blow + playful ascending soap bubble pops
        this.playNoiseBurst(0.32, 1800, 0.1, 0.05);
        for (let i = 0; i < 7; i++) {
          this.playTone(520 + i * 130, 0.11, {
            type: 'sine',
            gain: 0.15,
            delay: 0.35 + i * 0.34,
            slideTo: 1080 + i * 140,
          });
        }
      } else if (action === 'roll_barrel') {
        // Wooden barrel rumble + cheerful boing bounces
        for (let i = 0; i < 5; i++) {
          this.playNoiseBurst(0.18, 340, 0.15, 0.12 + i * 0.52);
          this.playTone(220 + (i % 2) * 70, 0.22, {
            type: 'sine',
            gain: 0.16,
            delay: 0.22 + i * 0.52,
            slideTo: 480 + (i % 2) * 90,
          });
        }
      }
    } else if (animal === 'elephant') {
      if (action === 'ring_bell') {
        // Bright harmonic brass bell rings
        for (let i = 0; i < 4; i++) {
          const d = 0.12 + i * 0.56;
          this.playTone(1046.5, 0.45, { type: 'sine', gain: 0.17, delay: d });
          this.playTone(2093.0, 0.28, { type: 'sine', gain: 0.09, delay: d });
          this.playTone(1567.98, 0.32, { type: 'triangle', gain: 0.08, delay: d + 0.02 });
        }
      } else if (action === 'mud_spa') {
        // Splashy cooling mud pats + happy warm low elephant rumble
        for (let i = 0; i < 5; i++) {
          this.playNoiseBurst(0.18, 520 + (i % 2) * 160, 0.19, 0.15 + i * 0.48);
          this.playTone(140, 0.28, { type: 'triangle', gain: 0.12, delay: 0.35 + i * 0.48, slideTo: 185 });
        }
      } else if (action === 'water_rainbow') {
        // Joyful elephant trumpet + sparkling water spray + rainbow harp glissando
        this.playTone(320, 0.55, { type: 'sawtooth', gain: 0.11, delay: 0.12, slideTo: 690 });
        this.playNoiseBurst(0.95, 2200, 0.15, 0.45);
        const rainbow = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5];
        rainbow.forEach((f, i) => {
          this.playTone(f, 0.32, { type: 'sine', gain: 0.13, delay: 0.55 + i * 0.18 });
        });
      }
    } else if (animal === 'bear') {
      if (action === 'tie_scarf') {
        // Soft fabric swoosh + cozy warm bell chord
        this.playNoiseBurst(0.28, 1200, 0.12, 0.1);
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((f, i) => {
          this.playTone(f, 0.46, { type: 'sine', gain: 0.13, delay: 0.45 + i * 0.16 });
        });
      } else if (action === 'snowball_toss') {
        // Snow crunch + upward toss whoosh + playful bounce chimes
        this.playNoiseBurst(0.18, 2800, 0.14, 0.08);
        this.playTone(360, 0.34, { type: 'sine', gain: 0.14, delay: 0.25, slideTo: 880 });
        for (let i = 0; i < 4; i++) {
          this.playTone(720 + (i % 2) * 180, 0.15, {
            type: 'triangle',
            gain: 0.15,
            delay: 0.78 + i * 0.42,
            slideTo: 1060,
          });
        }
      } else if (action === 'ice_drum') {
        // Crystalline marimba-like melodic ice block drum rhythm
        const melody = [523.25, 659.25, 783.99, 659.25, 880.0, 1046.5, 783.99, 1046.5];
        melody.forEach((f, i) => {
          this.playTone(f, 0.28, { type: 'sine', gain: 0.17, delay: 0.15 + i * 0.34 });
          this.playTone(f * 2, 0.14, { type: 'triangle', gain: 0.07, delay: 0.15 + i * 0.34 });
        });
      }
    } else if (animal === 'wolf') {
      if (action === 'light_lantern') {
        // Match spark click + warm glowing magical harmonic hum
        this.playNoiseBurst(0.08, 3400, 0.18, 0.08);
        this.playTone(440, 0.9, { type: 'sine', gain: 0.14, delay: 0.25, slideTo: 659.25 });
        this.playTone(880, 0.75, { type: 'sine', gain: 0.11, delay: 0.45, slideTo: 1318.5 });
      } else if (action === 'howl_duet') {
        // Cute Bubble "woo-ao" glide + resonant majestic snow wolf howl answer
        this.playTone(580, 0.55, { type: 'sine', gain: 0.14, delay: 0.12, slideTo: 860 });
        this.playTone(860, 0.48, { type: 'sine', gain: 0.13, delay: 0.68, slideTo: 640 });
        this.playTone(260, 0.75, { type: 'triangle', gain: 0.17, delay: 1.25, slideTo: 480 });
        this.playTone(480, 0.85, { type: 'triangle', gain: 0.15, delay: 2.0, slideTo: 310 });
      } else if (action === 'pull_sled') {
        // Snow runner swish + jingling sleigh harness bells + brisk paw strides
        this.playNoiseBurst(0.85, 2100, 0.14, 0.1);
        for (let i = 0; i < 6; i++) {
          const d = 0.2 + i * 0.46;
          this.playTone(1760 + (i % 2) * 320, 0.16, { type: 'sine', gain: 0.12, delay: d });
          this.playNoiseBurst(0.1, 1600, 0.12, d + 0.1);
        }
      }
    }
  }

  /**
   * Crisp two-stage mechanical SLR camera shutter sound ("咔嚓!")
   */
  public playCameraShutter(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.settings.sfxEnabled) return;

    this.playNoiseBurst(0.038, 2800, 0.46, 0.0);
    this.playTone(920, 0.032, { type: 'square', gain: 0.15, delay: 0.0, slideTo: 240 });

    this.playNoiseBurst(0.055, 3600, 0.52, 0.075);
    this.playTone(1350, 0.04, { type: 'triangle', gain: 0.17, delay: 0.075, slideTo: 320 });
    this.playTone(1567.98, 0.24, { type: 'sine', gain: 0.13, delay: 0.14 });
  }

  /**
   * Studio 10s Victory Reward Fanfare -> seamless crossfade into Full Celebration Theme Song!
   */
  public playSuccessFanfare(animal: AnimalId): void {
    this.sceneState = { kind: 'celebration', animal };
    this.stopHoofLoop();
    this.stopBgmAndStingers(0.4);
    this.applyBiomeAcoustic(animal === 'whale' ? 'dolphin' : null);

    // Pre-warm the full celebration theme while the 10s fanfare plays
    void this.loadTrack('celebration_theme_loop');

    if (animal === 'horse') {
      this.startHoofLoop();
    }

    if (!this.settings.bgmEnabled) return;
    this.playStingerTrack('success_fanfare', {
      bus: 'stinger',
      gainScale: 0.96,
      leadOutSec: 1.2,
      onAlmostEnded: () => {
        if (this.sceneState.kind === 'celebration') {
          this.startLoopTrack('celebration_theme_loop', 1.25);
        }
      },
    });
  }

  /**
   * Bright ascending sparkle chime when a correct action raises the animal's emotion meter (+1).
   */
  public playMoodUpCue(moodLevel: number): void {
    const base = moodLevel >= 2 ? 659.25 : 523.25;
    const notes = [base, base * 1.25, base * 1.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.24, { type: 'sine', gain: 0.18, delay: i * 0.08 });
    });
  }

  public playFailureCue(): void {
    // Gently duck BGM while playing warm encouraging marimba cadence
    this.duckBgm(0.35, 1150, 0.5);
    const notes = [523.25, 493.88, 440.0, 392.0];
    notes.forEach((n, i) => {
      this.playTone(n, 0.32, { type: 'sine', gain: 0.17, delay: i * 0.17 });
    });
  }
}

export const soundEngine = new ZooSoundEngine();
