import { type ActionId, type AnimalId, type CharacterId } from '../data/gameConfig';
import { ParticleSystem25D } from './particleSystem25D';
import { type SpriteSlotId } from './spriteManifest';
import { spriteRegistry } from './spriteProcessor';

export type SceneMode =
  | { kind: 'intro' }
  | { kind: 'select'; animal: AnimalId }
  | { kind: 'animal_idle'; animal: AnimalId }
  | { kind: 'animal_action'; animal: AnimalId; action: ActionId; startedAt: number }
  | { kind: 'animal_success'; animal: AnimalId; startedAt: number }
  | { kind: 'animal_failure'; animal: AnimalId; startedAt: number };

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  phase: number;
}

interface DrawActorOptions {
  slotId: SpriteSlotId;
  x: number;
  y: number; // Foot/ground anchor Y (or center Y if anchorY = 0.5)
  targetHeight: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
  flipX?: boolean;
  anchorY?: number; // 1 = bottom feet, 0.5 = center
  rimColor?: string;
  rimBlur?: number;
  filter?: string;
  alpha?: number;
  clipWaterY?: number; // Optional waterline Y clip for dolphins emerging from pool!
}

interface CubicPoint {
  x: number;
  y: number;
}

function evalCubicBezier(p0: CubicPoint, p1: CubicPoint, p2: CubicPoint, p3: CubicPoint, t: number): CubicPoint {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function evalCubicTangent(p0: CubicPoint, p1: CubicPoint, p2: CubicPoint, p3: CubicPoint, t: number): CubicPoint {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
}

/**
 * 2.5D Pseudo-3D Illustrated Sprite Animation Engine
 *
 * Replaces rough Three.js geometric primitives with high-definition transparent
 * storybook standee sprites driven by organic squash-and-stretch breathing,
 * elliptical contact shadows, atmospheric depth perspective, warm sunlit rim glow,
 * Bezier trajectories, 360-degree airborne spins, dynamic water ripples, and
 * backdrop parallax synchronization.
 */
export class Stage25DEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly onParallaxUpdate?: (offsetXPercent: number, scale: number) => void;
  private readonly particles = new ParticleSystem25D();
  private readonly ambientMotes: AmbientMote[] = [];
  private readonly shadowSprite: HTMLCanvasElement;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private modeTime = 0;
  private particleClock = 0;

  private mode: SceneMode = { kind: 'intro' };
  private character: CharacterId = 'bubble';
  private bearWearingScarf = false;
  private elephantHasRainbow = false;
  private elephantHasMud = false;
  private dolphinSplashState: [boolean, boolean] = [false, false];
  private dolphinLaunchState: [boolean, boolean] = [false, false];

  private lastParallaxX = 0;
  private lastParallaxScale = 1;
  private unsubscribeSprites: (() => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    onParallaxUpdate?: (offsetXPercent: number, scale: number) => void,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D Canvas context unavailable');
    }
    this.ctx = context;
    this.onParallaxUpdate = onParallaxUpdate;

    // Pre-render a single reusable 64x64 soft radial contact-shadow sprite once (avoids 240 gradient allocations/sec)
    this.shadowSprite = document.createElement('canvas');
    this.shadowSprite.width = 64;
    this.shadowSprite.height = 64;
    const sctx = this.shadowSprite.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(32, 32, 3, 32, 32, 32);
      grad.addColorStop(0, 'rgba(18, 30, 22, 1)');
      grad.addColorStop(0.58, 'rgba(18, 30, 22, 0.48)');
      grad.addColorStop(1, 'rgba(18, 30, 22, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 64, 64);
    }

    // Seed gentle ambient motes (sunlit pollen / underwater bubbles / Arctic snow)
    for (let i = 0; i < 36; i++) {
      this.ambientMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.8 + Math.random() * 3.6,
        speedX: (Math.random() - 0.5) * 0.024,
        speedY: 0.014 + Math.random() * 0.032,
        phase: Math.random() * Math.PI * 2,
      });
    }

    spriteRegistry.ensureInitialized();
    this.unsubscribeSprites = spriteRegistry.subscribe(() => {
      // Next RAF frame automatically picks up newly loaded / replaced sprites
    });

    this.handleResize();
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(canvas.parentElement);
    }
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    // Keep RAF paused while on Start Screen (`intro`) — resumes automatically when entering any zone
    this.syncAnimationLoop();
  }

  private isPlayMode(): boolean {
    return this.mode.kind !== 'intro' && this.mode.kind !== 'select';
  }

  private handleVisibilityChange = (): void => {
    this.syncAnimationLoop();
  };

  private syncAnimationLoop(): void {
    const shouldRun = this.isPlayMode() && !document.hidden;
    if (shouldRun && this.rafId === null) {
      this.lastTimestamp = performance.now();
      this.rafId = window.requestAnimationFrame(this.tick);
    } else if (!shouldRun && this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
      if (!this.isPlayMode()) {
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.emitParallax(0, 1);
      }
    }
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    // IMPORTANT: Use clientWidth/clientHeight (pre-transform layout dimensions), NEVER
    // getBoundingClientRect(), because CSS rotate(90deg) in .landscape-stage--rotated
    // swaps the post-transform bounding box width & height and would push characters off-screen!
    const rawW = parent && parent.clientWidth > 0 ? parent.clientWidth : window.innerWidth;
    const rawH = parent && parent.clientHeight > 0 ? parent.clientHeight : window.innerHeight;
    const nextW = Math.max(320, Math.round(rawW));
    const nextH = Math.max(240, Math.round(rawH));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    const targetCanvasW = Math.round(nextW * nextDpr);
    const targetCanvasH = Math.round(nextH * nextDpr);

    if (
      nextW === this.width &&
      nextH === this.height &&
      nextDpr === this.dpr &&
      this.canvas.width === targetCanvasW &&
      this.canvas.height === targetCanvasH
    ) {
      return;
    }

    this.width = nextW;
    this.height = nextH;
    this.dpr = nextDpr;
    this.canvas.width = targetCanvasW;
    this.canvas.height = targetCanvasH;
  };

  /**
   * Computes a responsive ground/deck Y coordinate.
   * On short mobile landscape screens (360–500px tall), lifts the ground plane
   * cleanly above the bottom emotion bar so characters & animals are never clipped.
   * Desktop and tablet heights (>= 520px) preserve the exact desktopRatio.
   */
  private getGroundY(desktopRatio: number, liftScale = 1): number {
    if (this.height < 520) {
      const compactFactor = clamp01((520 - this.height) / 160);
      return this.height * (desktopRatio - compactFactor * 0.075 * liftScale);
    }
    return this.height * desktopRatio;
  }

  public setCharacter(nextCharacter: CharacterId): void {
    this.character = nextCharacter;
    if (this.mode.kind !== 'intro' && this.mode.kind !== 'select') {
      spriteRegistry.preloadZoneSprites(this.mode.animal, this.character);
    }
  }

  public setMode(nextMode: SceneMode): void {
    const prevAnimal =
      this.mode.kind === 'intro' || this.mode.kind === 'select' ? null : this.mode.animal;
    const nextAnimal =
      nextMode.kind === 'intro' || nextMode.kind === 'select' ? null : nextMode.animal;

    if (prevAnimal !== nextAnimal) {
      this.resetAnimalProps();
    }

    this.mode = nextMode;
    this.modeTime = 0;
    this.particleClock = 0;
    this.dolphinSplashState = [false, false];
    this.dolphinLaunchState = [false, false];

    if (nextAnimal) {
      spriteRegistry.preloadZoneSprites(nextAnimal, this.character);
    }

    if (nextMode.kind === 'animal_action') {
      if (nextMode.animal === 'bear' && nextMode.action === 'tie_scarf') {
        this.bearWearingScarf = true;
      }
      if (nextMode.animal === 'elephant' && nextMode.action === 'mud_spa') {
        this.elephantHasMud = true;
      }
      if (nextMode.animal === 'elephant' && nextMode.action === 'water_rainbow') {
        this.elephantHasRainbow = true;
      }
    } else if (nextMode.kind === 'animal_success') {
      if (nextMode.animal === 'bear') this.bearWearingScarf = true;
      if (nextMode.animal === 'elephant') this.elephantHasRainbow = true;
    }

    this.handleResize();
    this.syncAnimationLoop();
  }

  public resetAnimalProps(): void {
    this.particles.clear();
    this.bearWearingScarf = false;
    this.elephantHasRainbow = false;
    this.elephantHasMud = false;
    this.dolphinSplashState = [false, false];
    this.dolphinLaunchState = [false, false];
    this.emitParallax(0, 1);
  }

  private emitParallax(offsetXPercent: number, scale: number): void {
    if (!this.onParallaxUpdate) return;
    if (
      Math.abs(offsetXPercent - this.lastParallaxX) > 0.03 ||
      Math.abs(scale - this.lastParallaxScale) > 0.0008
    ) {
      this.lastParallaxX = offsetXPercent;
      this.lastParallaxScale = scale;
      this.onParallaxUpdate(offsetXPercent, scale);
    }
  }

  private tick = (now: number): void => {
    if (!this.isPlayMode() || document.hidden) {
      this.rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;
    this.elapsed += dt;
    this.modeTime += dt;

    this.particles.update(dt);
    this.renderFrame(dt);

    this.rafId = window.requestAnimationFrame(this.tick);
  };

  /**
   * Matches the selected protagonist ('bubble' or 'langlang') to the exact biome-appropriate outfit:
   * - 马儿乐园 (horse)                -> 马术服 (equestrian)
   * - 孔雀花园 (peacock) / 熊猫竹林 (panda) -> 森林服 (forest)
   * - 大象草原 (elephant)             -> 草原服 (savanna)
   * - 蓝鲸共舞 (whale) / 海豚表演 (dolphin) -> 潜水服 (diver)
   * - 熊熊出没 (bear) / 雪地狼王 (wolf)     -> 雪地服 (parka)
   */
  private getHeroSlot(animal: AnimalId): SpriteSlotId {
    const isLang = this.character === 'langlang';
    switch (animal) {
      case 'horse':
        return isLang ? 'langlang_equestrian' : 'bubble_equestrian';
      case 'peacock':
      case 'panda':
        return isLang ? 'langlang_forest' : 'bubble_forest';
      case 'elephant':
        return isLang ? 'langlang_savanna' : 'bubble_savanna';
      case 'whale':
      case 'dolphin':
        return isLang ? 'langlang_diver' : 'bubble_diver';
      case 'bear':
      case 'wolf':
        return isLang ? 'langlang_parka' : 'bubble_parka';
    }
  }

  private getBiomeRimLight(animal: AnimalId): { color: string; blur: number } {
    switch (animal) {
      case 'horse':
      case 'elephant':
        return { color: 'rgba(255, 226, 148, 0.55)', blur: 18 };
      case 'peacock':
      case 'panda':
        return { color: 'rgba(255, 240, 178, 0.5)', blur: 16 };
      case 'whale':
      case 'dolphin':
        return { color: 'rgba(165, 243, 252, 0.55)', blur: 18 };
      case 'bear':
      case 'wolf':
        return { color: 'rgba(224, 242, 254, 0.62)', blur: 18 };
    }
  }

  /**
   * Draws an elliptical ground Contact Shadow anchored directly beneath a character's feet,
   * naturally shrinking and softening when the actor jumps/lifts off the ground.
   */
  private drawContactShadow(
    x: number,
    groundY: number,
    radiusX: number,
    radiusY: number,
    liftPx = 0,
    tint = 'rgba(20, 32, 18, 0.36)',
  ): void {
    const ctx = this.ctx;
    const heightScale = Math.max(0.35, 1 - liftPx / 260);
    const alphaScale = Math.max(0.16, 1 - liftPx / 210);
    const rx = Math.max(10, radiusX * heightScale);
    const ry = Math.max(4, radiusY * heightScale);

    // Extract base opacity cleanly without allocating radial gradients every frame
    const baseOpacity = tint.includes('0.18')
      ? 0.22
      : tint.includes('0.22')
        ? 0.26
        : tint.includes('0.28')
          ? 0.32
          : 0.38;

    ctx.save();
    ctx.globalAlpha = alphaScale * baseOpacity;
    ctx.drawImage(this.shadowSprite, x - rx, groundY - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  /**
   * Renders a 2.5D standee sprite with warm sunlight rim glow, squash-and-stretch,
   * rotation, optional atmospheric filter (for distant perspective), and optional waterline clipping.
   */
  private drawSpriteActor(opts: DrawActorOptions): { width: number; height: number } {
    const sprite = spriteRegistry.getSprite(opts.slotId);
    if (!sprite) return { width: 0, height: 0 };

    const aspect = sprite.width / Math.max(1, sprite.height);
    const drawH = opts.targetHeight;
    const drawW = drawH * aspect;
    const anchorY = opts.anchorY ?? 1;

    const ctx = this.ctx;
    ctx.save();

    if (opts.clipWaterY !== undefined) {
      ctx.beginPath();
      ctx.rect(0, 0, this.width, opts.clipWaterY);
      ctx.clip();
    }

    if (opts.alpha !== undefined) {
      ctx.globalAlpha = opts.alpha;
    }

    if (opts.filter) {
      ctx.filter = opts.filter;
    }

    // Warm sunlit edge rim glow so foreground characters fuse seamlessly with storybook backgrounds
    if (opts.rimColor && (opts.rimBlur ?? 0) > 0) {
      ctx.shadowColor = opts.rimColor;
      ctx.shadowBlur = opts.rimBlur ?? 16;
      ctx.shadowOffsetX = -2;
      ctx.shadowOffsetY = -2;
    }

    ctx.translate(opts.x, opts.y);
    if (opts.rotation) {
      ctx.rotate(opts.rotation);
    }
    const sx = (opts.scaleX ?? 1) * (opts.flipX ? -1 : 1);
    const sy = opts.scaleY ?? 1;
    ctx.scale(sx, sy);

    ctx.drawImage(sprite.source, -drawW * 0.5, -drawH * anchorY, drawW, drawH);
    ctx.restore();

    return { width: drawW, height: drawH };
  }

  /**
   * Computes smooth organic idle breathing (Squash & Stretch: scaleY in [0.98, 1.03]) + gentle sway.
   */
  private getBreathingPose(phaseOffset = 0, speed = 2.4): {
    scaleX: number;
    scaleY: number;
    sway: number;
  } {
    const wave = Math.sin(this.elapsed * speed + phaseOffset);
    // Smoothly oscillates scaleY between 0.98 and 1.03 as specified
    const scaleY = 1.005 + wave * 0.025;
    const scaleX = 1 / Math.sqrt(scaleY);
    const sway = Math.sin(this.elapsed * (speed * 0.58) + phaseOffset * 1.3) * 0.022;
    return { scaleX, scaleY, sway };
  }

  /**
   * Draws a charming floating storybook emotion bubble above an animal's head.
   */
  private drawEmoteBubble(
    x: number,
    y: number,
    kind: 'happy' | 'music' | 'sad' | 'sparkle',
    bobPhase = 0,
  ): void {
    const ctx = this.ctx;
    const floatY = y + Math.sin(this.elapsed * 4.5 + bobPhase) * 6;
    const popScale = Math.min(1, this.modeTime * 5.2);

    ctx.save();
    ctx.translate(x, floatY);
    ctx.scale(popScale, popScale);

    // Soft warm bubble body
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = kind === 'sad' ? '#eff6ff' : '#fffdf7';
    ctx.strokeStyle = kind === 'sad' ? '#60a5fa' : '#fb7185';
    ctx.lineWidth = 2.6;

    ctx.beginPath();
    ctx.roundRect(-28, -22, 56, 38, 18);
    ctx.fill();
    ctx.stroke();

    // Little pointer triangle
    ctx.beginPath();
    ctx.moveTo(-6, 15);
    ctx.lineTo(0, 24);
    ctx.lineTo(7, 15);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (kind === 'happy') {
      ctx.fillStyle = '#f43f5e';
      ctx.font = '700 20px "Fredoka", sans-serif';
      ctx.fillText('♥', -9, -2);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '700 17px "Fredoka", sans-serif';
      ctx.fillText('✦', 12, -4);
    } else if (kind === 'music') {
      ctx.fillStyle = '#8b5cf6';
      ctx.font = '700 20px "Fredoka", sans-serif';
      ctx.fillText('♫', 0, -2);
    } else if (kind === 'sparkle') {
      ctx.fillStyle = '#f59e0b';
      ctx.font = '700 20px "Fredoka", sans-serif';
      ctx.fillText('✨', 0, -2);
    } else {
      ctx.fillStyle = '#3b82f6';
      ctx.font = '700 19px "Fredoka", sans-serif';
      ctx.fillText('? 💧', 0, -2);
    }

    ctx.restore();
  }

  /**
   * Draws soft biome-native atmospheric overlays (sunlit dust motes, underwater light rays, Arctic snow).
   */
  private drawBiomeAtmosphere(animal: AnimalId, dt: number): void {
    const ctx = this.ctx;
    const isOcean = animal === 'whale';
    const isArctic = animal === 'bear' || animal === 'wolf';

    // Underwater sunlit god-rays for Blue Whale
    if (isOcean) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const bx = this.width * (0.16 + i * 0.24) + Math.sin(this.elapsed * 0.5 + i) * 28;
        const grad = ctx.createLinearGradient(bx, 0, bx + 90, this.height * 0.85);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
        grad.addColorStop(0.65, 'rgba(125, 211, 252, 0.06)');
        grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(bx - 28, 0);
        ctx.lineTo(bx + 44, 0);
        ctx.lineTo(bx + 150, this.height * 0.9);
        ctx.lineTo(bx + 18, this.height * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Gentle floating motes / underwater bubbles / falling Arctic snowflakes
    ctx.save();
    for (const m of this.ambientMotes) {
      if (isOcean) {
        m.y -= m.speedY * 0.9 * dt;
        m.x += Math.sin(this.elapsed * 1.4 + m.phase) * 0.008 * dt;
        if (m.y < -0.04) {
          m.y = 1.04;
          m.x = Math.random();
        }
      } else if (isArctic) {
        m.y += m.speedY * 2.1 * dt;
        m.x += (m.speedX * 1.2 + Math.sin(this.elapsed * 1.6 + m.phase) * 0.015) * dt;
        if (m.y > 1.04) {
          m.y = -0.04;
          m.x = Math.random();
        }
      } else {
        m.y -= m.speedY * 0.35 * dt;
        m.x += (m.speedX + Math.sin(this.elapsed * 0.9 + m.phase) * 0.006) * dt;
        if (m.y < -0.04) m.y = 1.04;
        if (m.x < -0.04) m.x = 1.04;
        if (m.x > 1.04) m.x = -0.04;
      }

      const px = m.x * this.width;
      const py = m.y * this.height;
      const pulse = 0.45 + 0.45 * Math.sin(this.elapsed * 2.2 + m.phase);

      if (isOcean) {
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.42 * pulse})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 1.25, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isArctic) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.78 * pulse})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 1.05, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Warm golden pollen / sunlight dust
        ctx.fillStyle = `rgba(255, 248, 200, ${0.48 * pulse})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderFrame(dt: number): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // Nothing drawn on the transparent stage while on the interactive Zoo Map StartScreen
    if (this.mode.kind === 'intro' || this.mode.kind === 'select') {
      this.emitParallax(0, 1);
      return;
    }

    const animal = this.mode.animal;

    // Subtle atmospheric depth layer behind characters
    this.drawBiomeAtmosphere(animal, dt);

    switch (animal) {
      case 'horse':
        this.renderHorseScene(dt);
        break;
      case 'dolphin':
        this.renderDolphinScene(dt);
        break;
      case 'peacock':
        this.renderPeacockScene(dt);
        break;
      case 'whale':
        this.renderWhaleScene(dt);
        break;
      case 'panda':
        this.renderPandaScene(dt);
        break;
      case 'elephant':
        this.renderElephantScene(dt);
        break;
      case 'bear':
        this.renderBearScene(dt);
        break;
      case 'wolf':
        this.renderWolfScene(dt);
        break;
    }

    // Render foreground particles cleanly over actors
    this.particles.render(ctx, 'foreground');
  }

  // =========================================================================
  // 1. HORSE RANCH (马儿乐园) — Distant Perspective Herd, Wooden Trough,
  //    Feeding Chew + Grass/Heart Particles, Brush Sparkles + Happy Bubble,
  //    Walk Bobbing + Parallax!
  // =========================================================================
  private renderHorseScene(dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const groundY = this.getGroundY(0.825);
    const rim = this.getBiomeRimLight('horse');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    // --- Distant Perspective Herd Horses (scaled down & softly desaturated to blend into pasture) ---
    const parallaxDrift =
      action === 'walk'
        ? Math.sin(this.modeTime * 0.85) * 2.2
        : isSuccess
          ? Math.sin(this.modeTime * 1.45) * 3.4
          : 0;
    const parallaxZoom = action === 'walk' ? 1.055 : isSuccess ? 1.08 : 1.0;
    this.emitParallax(-parallaxDrift, parallaxZoom);

    const herdShiftPx = -parallaxDrift * (w * 0.012);
    const farH1Y = h * 0.615;
    const farH2Y = h * 0.585;
    const farBreath1 = this.getBreathingPose(1.1, 1.9);
    const farBreath2 = this.getBreathingPose(2.7, 1.7);

    // Distant horse #1 (far-right sunlit pasture — GPU-accelerated atmospheric alpha, zero ctx.filter stall)
    const farX1 = w * 0.81 + herdShiftPx * 0.55;
    this.drawContactShadow(farX1, farH1Y, h * 0.07, h * 0.016, 0, 'rgba(26, 48, 22, 0.22)');
    this.drawSpriteActor({
      slotId: 'horse',
      x: farX1,
      y: farH1Y,
      targetHeight: h * 0.145,
      scaleX: farBreath1.scaleX,
      scaleY: farBreath1.scaleY,
      rotation: Math.sin(this.elapsed * 0.9) * 0.04,
      alpha: 0.78,
    });

    // Distant horse #2 (deeper mid-left meadow)
    const farX2 = w * 0.23 + herdShiftPx * 0.35;
    this.drawContactShadow(farX2, farH2Y, h * 0.056, h * 0.013, 0, 'rgba(26, 48, 22, 0.18)');
    this.drawSpriteActor({
      slotId: 'horse',
      x: farX2,
      y: farH2Y,
      targetHeight: h * 0.112,
      scaleX: farBreath2.scaleX,
      scaleY: farBreath2.scaleY,
      flipX: true,
      rotation: -0.05 + Math.sin(this.elapsed * 0.75 + 1.4) * 0.05,
      alpha: 0.68,
    });

    // --- Foreground Wooden Feeding Trough ---
    const troughX = w * 0.455 + (action === 'walk' || isSuccess ? herdShiftPx * 1.4 : 0);
    const troughY = groundY + h * 0.025;
    const troughHeight = h * 0.145;
    this.drawContactShadow(troughX, troughY + 2, h * 0.11, h * 0.024, 0, 'rgba(28, 42, 18, 0.34)');
    this.drawSpriteActor({
      slotId: 'horse_trough',
      x: troughX,
      y: troughY,
      targetHeight: troughHeight,
      rimColor: rim.color,
      rimBlur: 10,
    });

    // --- Main Character Base Kinematics ---
    const bBreath = this.getBreathingPose(0, 2.5);
    const hBreath = this.getBreathingPose(1.5, 2.2);

    let bubbleX = w * 0.305;
    let bubbleY = groundY;
    let bubbleRot = bBreath.sway;
    let bubbleSX = bBreath.scaleX;
    let bubbleSY = bBreath.scaleY;

    let horseX = w * 0.655;
    let horseY = groundY;
    let horseRot = hBreath.sway * 0.7;
    let horseSX = hBreath.scaleX;
    let horseSY = hBreath.scaleY;

    let showBrushProp = false;
    let showLeadRope = false;
    let showHappyBubble = false;

    if (action === 'feed') {
      // Smoothly move Horse closer to wooden trough, tilt forward & nod chewing!
      const moveProgress = easeInOutSine(Math.min(1, this.modeTime / 0.75));
      horseX = w * (0.655 - 0.088 * moveProgress);

      // Bubble leans slightly toward trough offering fresh grass
      bubbleX = w * (0.305 + 0.045 * moveProgress);
      bubbleRot = 0.08 * moveProgress + Math.sin(this.modeTime * 5) * 0.03;

      if (this.modeTime > 0.55) {
        const chewPhase = Math.sin((this.modeTime - 0.55) * 9.5);
        horseRot = -0.15 - chewPhase * 0.065; // Pitch forward & rhythmic head-nod chewing!
        horseSY = 0.96 + chewPhase * 0.03;
        horseSX = 1.03 - chewPhase * 0.02;

        this.particleClock += dt;
        if (this.particleClock > 0.22) {
          this.particleClock = 0;
          this.particles.spawnGrassChewBurst(troughX + h * 0.02, troughY - troughHeight * 0.78);
        }
      }
    } else if (action === 'brush') {
      // Bubble steps beside Horse grooming its mane with sparkling golden stars!
      const moveProgress = easeInOutSine(Math.min(1, this.modeTime / 0.65));
      bubbleX = w * (0.305 + 0.17 * moveProgress);
      horseX = w * 0.64;

      // Happy elastic mini-bounces on Horse!
      const bounce = Math.abs(Math.sin(this.modeTime * 5.8));
      horseY = groundY - bounce * (h * 0.028);
      horseSY = 0.98 + bounce * 0.055;
      horseSX = 1.02 - bounce * 0.03;
      horseRot = Math.sin(this.modeTime * 4.2) * 0.045;
      bubbleRot = Math.sin(this.modeTime * 6.5) * 0.05;

      showBrushProp = this.modeTime > 0.35;
      showHappyBubble = this.modeTime > 0.45;

      this.particleClock += dt;
      if (this.particleClock > 0.18) {
        this.particleClock = 0;
        this.particles.spawnSparkleStars(horseX - h * 0.08, groundY - h * 0.27, 4);
      }
    } else if (action === 'walk') {
      // Synchronized cheerful wave-like Walk Bobbing + background parallax!
      showLeadRope = true;
      const walkBobB = Math.abs(Math.sin(this.modeTime * 7.2));
      const walkBobH = Math.abs(Math.sin(this.modeTime * 7.2 - 0.55));
      const swayAdvance = Math.sin(this.modeTime * 1.1) * (w * 0.045);

      bubbleX = w * 0.33 + swayAdvance;
      bubbleY = groundY - walkBobB * (h * 0.036);
      bubbleRot = 0.055 + Math.sin(this.modeTime * 7.2) * 0.045;
      bubbleSY = 0.97 + walkBobB * 0.06;
      bubbleSX = 1.02 - walkBobB * 0.03;

      horseX = w * 0.625 + swayAdvance;
      horseY = groundY - walkBobH * (h * 0.044);
      horseRot = -0.04 + Math.sin(this.modeTime * 7.2 - 0.55) * 0.05;
      horseSY = 0.97 + walkBobH * 0.055;
      horseSX = 1.02 - walkBobH * 0.028;

      this.particleClock += dt;
      if (this.particleClock > 0.24) {
        this.particleClock = 0;
        this.particles.spawnDustPuff(horseX + h * 0.06, groundY);
        this.particles.spawnHearts((bubbleX + horseX) * 0.5, groundY - h * 0.34, 1, '#fb7185');
      }
    } else if (isSuccess) {
      // Joyful sunlit gallop celebration!
      showLeadRope = true;
      showHappyBubble = true;
      const gallopB = Math.abs(Math.sin(this.modeTime * 8.6));
      const gallopH = Math.abs(Math.sin(this.modeTime * 8.6 - 0.4));
      const surge = Math.sin(this.modeTime * 1.6) * (w * 0.055);

      bubbleX = w * 0.35 + surge;
      bubbleY = groundY - gallopB * (h * 0.052);
      bubbleRot = Math.sin(this.modeTime * 8.6) * 0.07;

      horseX = w * 0.62 + surge;
      horseY = groundY - gallopH * (h * 0.065);
      horseRot = -0.06 + Math.sin(this.modeTime * 8.6 - 0.4) * 0.075;

      this.particleClock += dt;
      if (this.particleClock > 0.16) {
        this.particleClock = 0;
        this.particles.spawnSparkleStars(horseX, groundY - h * 0.28, 3);
        this.particles.spawnDustPuff(horseX + h * 0.07, groundY);
      }
    } else if (isFailure) {
      // Gentle shy head-tilt & slight step back
      const t = Math.min(1, this.modeTime / 0.4);
      horseX = w * (0.655 + 0.03 * t);
      horseRot = 0.07 * Math.sin(this.modeTime * 4);
      bubbleRot = -0.05 * t;
    }

    const bubbleHeight = h * 0.36;
    const horseHeight = h * 0.41;

    // Select expressive official Horse pose per interaction state!
    let horseSlot: SpriteSlotId = 'horse';
    let horseFlipX = false;
    if (action === 'feed' && this.modeTime > 0.55) {
      horseSlot = 'horse_eat'; // Official head-down grazing horse!
      horseRot = Math.sin((this.modeTime - 0.55) * 8.5) * 0.035;
    } else if (action === 'walk' || isSuccess) {
      horseSlot = 'horse_run'; // Official spirited running/trotting horse!
      horseFlipX = false; // horse_run naturally faces right running forward!
    }

    // Ground Contact Shadows directly under Hero & Horse feet
    this.drawContactShadow(bubbleX, groundY + 4, bubbleHeight * 0.31, h * 0.028, groundY - bubbleY);
    this.drawContactShadow(horseX, groundY + 4, horseHeight * 0.48, h * 0.036, groundY - horseY);

    // Draw Horse first, then Hero
    this.drawSpriteActor({
      slotId: horseSlot,
      x: horseX,
      y: horseY,
      targetHeight: horseHeight,
      scaleX: horseSX,
      scaleY: horseSY,
      rotation: horseRot,
      flipX: horseFlipX,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    // Optional curved golden lead rope connecting Hero & Horse during walk/success
    if (showLeadRope) {
      const handX = bubbleX + bubbleHeight * 0.2;
      const handY = bubbleY - bubbleHeight * 0.46;
      const bridleX = horseX - horseHeight * 0.28;
      const bridleY = horseY - horseHeight * 0.62;
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo((handX + bridleX) * 0.5, Math.max(handY, bridleY) + 34, bridleX, bridleY);
      ctx.stroke();
      ctx.restore();
    }

    this.drawSpriteActor({
      slotId: this.getHeroSlot('horse'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: bubbleHeight,
      scaleX: bubbleSX,
      scaleY: bubbleSY,
      rotation: bubbleRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    // Illustrated grooming brush sweeping smoothly across Horse's mane
    if (showBrushProp) {
      const bx = horseX - horseHeight * 0.24 + Math.sin(this.modeTime * 7.5) * 28;
      const by = horseY - horseHeight * 0.68 + Math.cos(this.modeTime * 7.5) * 16;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-0.4 + Math.sin(this.modeTime * 7.5) * 0.32);
      ctx.shadowColor = 'rgba(253, 224, 71, 0.7)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-22, -10, 44, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-16, 7, 32, 9);
      ctx.restore();
    }

    if (showHappyBubble) {
      this.drawEmoteBubble(horseX - horseHeight * 0.28, horseY - horseHeight * 0.98, 'happy', 0.4);
    } else if (isFailure) {
      this.drawEmoteBubble(horseX - horseHeight * 0.26, horseY - horseHeight * 0.96, 'sad', 0);
    }
  }

  // =========================================================================
  // 2. DOLPHIN SHOW (海豚表演) — Two Dolphins, Bezier Parabolic Leaps,
  //    360° Mid-Air Spin Tricks, Dynamic White Water Ripples & Splashes!
  // =========================================================================
  private renderDolphinScene(dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const waterY = this.getGroundY(0.72, 0.72);
    const deckY = this.getGroundY(0.855, 1.05);
    const rim = this.getBiomeRimLight('dolphin');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    this.emitParallax(0, isSuccess ? 1.04 : 1.0);

    // Draw dynamic white elliptical water ripples right on the pool surface
    this.particles.render(ctx, 'water_ripples');

    // Bubble stands on the sunlit poolside deck on the left
    const bBreath = this.getBreathingPose(0.2, 2.5);
    const bubbleX = w * 0.195;
    let bubbleY = deckY;
    let bubbleRot = bBreath.sway;
    let bubbleSY = bBreath.scaleY;

    if (action === 'leap' || isSuccess) {
      const cheer = Math.abs(Math.sin(this.modeTime * 7));
      bubbleY = deckY - cheer * (h * 0.032);
      bubbleRot = Math.sin(this.modeTime * 6) * 0.07;
      bubbleSY = 0.99 + cheer * 0.05;
    } else if (action === 'whistle') {
      bubbleRot = 0.04 + Math.sin(this.modeTime * 10) * 0.025;
      this.particleClock += dt;
      if (this.particleClock > 0.36) {
        this.particleClock = 0;
        this.particles.spawnSoundWave(bubbleX + h * 0.08, bubbleY - h * 0.28, '#fde047', 96);
        this.particles.spawnSparkleStars(bubbleX + h * 0.08, bubbleY - h * 0.28, 2);
      }
    } else if (action === 'feed') {
      bubbleRot = 0.08 * Math.sin(this.modeTime * 4.5);
    }

    const dolphinHeight = h * 0.255;

    // --- Two Lively Dolphins ---
    for (let i = 0; i < 2; i++) {
      const isLeft = i === 0;
      const baseX = isLeft ? w * 0.49 : w * 0.745;
      let dx = baseX;
      let dy = waterY + h * 0.02;
      let dRot = Math.sin(this.elapsed * 2.5 + i * 1.8) * 0.08;
      let dSX = 1;
      let dSY = 1;
      // Official dolphin_cute.png naturally faces LEFT: flip left dolphin so both leap symmetrically inward!
      const flipX = isLeft;
      let clipY: number | undefined = waterY + 14;

      if (action === 'leap' || isSuccess) {
        // Sweeping Cubic Bezier parabolic leap out of the water + smooth 360° mid-air spin trick!
        clipY = undefined;
        const cycleDuration = 2.05;
        const phaseOffset = isLeft ? 0 : 0.28;
        const rawT = (this.modeTime + phaseOffset) % cycleDuration;
        const leapT = clamp01(rawT / 1.55);

        if (rawT < 1.55) {
          // Spawn launch splash & expanding white ripples right as dolphin bursts out of water
          if (leapT < 0.08 && !this.dolphinLaunchState[i]) {
            this.dolphinLaunchState[i] = true;
            this.dolphinSplashState[i] = false;
            this.particles.spawnWaterSplashAndRipple(
              isLeft ? w * 0.38 : w * 0.84,
              waterY,
              1.1,
            );
          }

          const p0: CubicPoint = { x: isLeft ? w * 0.38 : w * 0.84, y: waterY + 26 };
          const p1: CubicPoint = { x: isLeft ? w * 0.45 : w * 0.77, y: waterY - h * 0.48 };
          const p2: CubicPoint = { x: isLeft ? w * 0.62 : w * 0.6, y: waterY - h * 0.48 };
          const p3: CubicPoint = { x: isLeft ? w * 0.68 : w * 0.54, y: waterY + 28 };

          const pos = evalCubicBezier(p0, p1, p2, p3, leapT);
          const tan = evalCubicTangent(p0, p1, p2, p3, leapT);

          dx = pos.x;
          dy = pos.y;

          // Base trajectory tangent angle + full 360° mid-air spin trick during apex!
          const tangentAngle = isLeft
            ? Math.atan2(tan.y, tan.x)
            : Math.atan2(tan.y, -tan.x);
          const spinProgress = easeInOutSine(clamp01((leapT - 0.22) / 0.56));
          const spin360 = (isLeft ? 1 : -1) * spinProgress * Math.PI * 2;
          dRot = (isLeft ? tangentAngle : -tangentAngle) + spin360;

          // Dynamic trailing water sparkles during airborne arc
          if (Math.random() < 0.35) {
            this.particles.spawnSparkleStars(dx, dy, 1, ['#ffffff', '#bae6fd', '#fde047']);
          }

          // Spawn splash fountain & expanding white concentric water ripples upon water re-entry!
          if (leapT > 0.88 && !this.dolphinSplashState[i]) {
            this.dolphinSplashState[i] = true;
            this.dolphinLaunchState[i] = false;
            this.particles.spawnWaterSplashAndRipple(p3.x, waterY, 1.35);
          }

          // Clip gently only when submerged below waterline
          if (dy > waterY - 8) {
            clipY = waterY + 12;
          }
        } else {
          // Brief submerged recovery glide with surface ripples before next leap
          this.dolphinLaunchState[i] = false;
          dy = waterY + 46;
          clipY = waterY + 10;
        }
      } else if (action === 'whistle') {
        // Both dolphins stand upright tail-walking above water swaying rhythmically!
        const lift = easeInOutSine(Math.min(1, this.modeTime / 0.55));
        const sway = Math.sin(this.modeTime * 6.5 + i * Math.PI);
        dy = waterY + 14 - lift * (h * 0.14) + Math.abs(sway) * 8;
        dRot = (isLeft ? -0.52 : 0.52) + sway * 0.12;
        dSY = 1.03 + Math.sin(this.modeTime * 8 + i) * 0.03;
        dSX = 0.97;
        clipY = waterY + 16;

        if (Math.random() < 0.09) {
          this.particles.spawnWaterSplashAndRipple(dx, waterY, 0.65);
        }
      } else if (action === 'feed') {
        // Dolphins pop up joyfully catching flying silver fish!
        const pop = Math.abs(Math.sin(this.modeTime * 3.8 + i * 0.7));
        dy = waterY + 18 - pop * (h * 0.145);
        dRot = (isLeft ? -0.35 : 0.35) + Math.sin(this.modeTime * 6 + i) * 0.08;
        clipY = waterY + 16;

        if (pop > 0.88 && Math.random() < 0.25) {
          this.particles.spawnWaterSplashAndRipple(dx, waterY, 0.8);
          this.particles.spawnHearts(dx, dy - h * 0.12, 1, '#38bdf8');
        }
      } else if (isFailure) {
        // Cute shy splash & head tilt
        dy = waterY + 26 + Math.sin(this.modeTime * 4 + i) * 8;
        dRot = (isLeft ? 0.14 : -0.14) + Math.sin(this.modeTime * 5) * 0.06;
        clipY = waterY + 14;
      } else {
        // Gentle idle swimming bob in pool with periodic water shimmer ripples
        const breath = this.getBreathingPose(i * 1.7, 2.3);
        dy = waterY + 18 + Math.sin(this.elapsed * 2.4 + i * 2.1) * 12;
        dSX = breath.scaleX;
        dSY = breath.scaleY;
        dRot = (isLeft ? -0.18 : 0.18) + breath.sway * 1.4;
        clipY = waterY + 16;

        if (Math.random() < 0.014) {
          this.particles.spawn({
            kind: 'ripple',
            x: dx,
            y: waterY + 4,
            vx: 0,
            vy: 0,
            gravity: 0,
            life: 1.25,
            size: 16,
            endSize: 74,
            rotation: 0,
            vRot: 0,
            color: 'rgba(255,255,255,0.72)',
          });
        }
      }

      // Soft underwater reflection/shadow ellipse on the pool surface
      const airLift = Math.max(0, waterY - dy);
      this.drawContactShadow(
        dx,
        waterY + 10,
        dolphinHeight * 0.44,
        h * 0.022,
        airLift,
        'rgba(3, 60, 105, 0.26)',
      );

      this.drawSpriteActor({
        slotId: 'dolphin',
        x: dx,
        y: dy,
        targetHeight: dolphinHeight,
        scaleX: dSX,
        scaleY: dSY,
        rotation: dRot,
        flipX,
        anchorY: 0.56,
        rimColor: rim.color,
        rimBlur: rim.blur,
        clipWaterY: clipY,
      });
    }

    // Flying silver fish arc during `feed` action!
    if (action === 'feed') {
      const fishT = (this.modeTime * 0.85) % 1;
      const targetX = Math.floor(this.modeTime * 0.85) % 2 === 0 ? w * 0.49 : w * 0.745;
      const fx = bubbleX + 45 + (targetX - (bubbleX + 45)) * fishT;
      const fy = deckY - h * 0.26 - Math.sin(fishT * Math.PI) * (h * 0.24) + fishT * 30;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(-0.5 + fishT * 1.1);
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(-22, -7);
      ctx.lineTo(-22, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Translucent sunlit pool waterline shimmer strip for true 2.5D water immersion
    ctx.save();
    const shimmerGrad = ctx.createLinearGradient(0, waterY + 2, 0, waterY + 34);
    shimmerGrad.addColorStop(0, 'rgba(224, 242, 254, 0.35)');
    shimmerGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
    shimmerGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = shimmerGrad;
    ctx.fillRect(w * 0.25, waterY + 4, w * 0.75, 28);
    ctx.restore();

    // Draw Bubble on foreground poolside deck with contact shadow
    const bubbleHeight = h * 0.36;
    this.drawContactShadow(bubbleX, deckY + 4, bubbleHeight * 0.3, h * 0.025, deckY - bubbleY);
    this.drawSpriteActor({
      slotId: this.getHeroSlot('dolphin'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: bubbleHeight,
      scaleX: bBreath.scaleX,
      scaleY: bubbleSY,
      rotation: bubbleRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    if (isSuccess || action === 'whistle') {
      this.drawEmoteBubble(w * 0.62, waterY - h * 0.26, isSuccess ? 'happy' : 'sparkle', 0.2);
    } else if (isFailure) {
      this.drawEmoteBubble(w * 0.62, waterY - h * 0.18, 'sad', 0);
    }
  }

  // =========================================================================
  // 3. PEACOCK GARDEN (孔雀花园)
  // =========================================================================
  private renderPeacockScene(dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const groundY = this.getGroundY(0.83);
    const rim = this.getBiomeRimLight('peacock');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    this.emitParallax(0, isSuccess ? 1.04 : 1.0);

    const bBreath = this.getBreathingPose(0, 2.4);
    const pBreath = this.getBreathingPose(1.3, 2.2);

    let bubbleX = w * 0.32;
    let bubbleY = groundY;
    let bubbleRot = bBreath.sway;

    let peacockX = w * 0.635;
    let peacockY = groundY;
    let peacockRot = pBreath.sway;
    let peacockSX = pBreath.scaleX;
    let peacockSY = pBreath.scaleY;

    if (action === 'touch') {
      const m = easeInOutSine(Math.min(1, this.modeTime / 0.6));
      bubbleX = w * (0.32 + 0.12 * m);
      bubbleRot = 0.08 * m + Math.sin(this.modeTime * 5) * 0.03;
      peacockRot = -0.07 * m + Math.sin(this.modeTime * 4) * 0.03;
      this.particleClock += dt;
      if (this.particleClock > 0.26) {
        this.particleClock = 0;
        this.particles.spawnHearts(peacockX - h * 0.07, groundY - h * 0.3, 1, '#f472b6');
        this.particles.spawnPetalsOrLeaves(peacockX, groundY - h * 0.34, 2, false);
      }
    } else if (action === 'feed') {
      const peck = Math.abs(Math.sin(this.modeTime * 6.5));
      peacockX = w * 0.58;
      peacockRot = -0.14 * peck;
      peacockSY = 0.96 + (1 - peck) * 0.05;
      this.particleClock += dt;
      if (this.particleClock > 0.24) {
        this.particleClock = 0;
        this.particles.spawnSparkleStars(w * 0.49, groundY - h * 0.05, 3, ['#fde047', '#f59e0b', '#fef3c7']);
      }
    } else if (action === 'music') {
      const dance = Math.sin(this.modeTime * 6.2);
      peacockY = groundY - Math.abs(dance) * (h * 0.035);
      peacockRot = dance * 0.09;
      bubbleY = groundY - Math.abs(Math.sin(this.modeTime * 6.2 + 0.5)) * (h * 0.028);
      this.particleClock += dt;
      if (this.particleClock > 0.24) {
        this.particleClock = 0;
        this.particles.spawnNotes(bubbleX + h * 0.1, groundY - h * 0.26, 2);
      }
    } else if (isSuccess) {
      const sway = Math.sin(this.modeTime * 3.8);
      peacockY = groundY - Math.abs(sway) * (h * 0.025);
      peacockRot = sway * 0.05;
      bubbleY = groundY - Math.abs(Math.sin(this.modeTime * 6)) * (h * 0.032);
      this.particleClock += dt;
      if (this.particleClock > 0.2) {
        this.particleClock = 0;
        this.particles.spawnSparkleStars(peacockX, groundY - h * 0.28, 3, ['#2dd4bf', '#fde047', '#38bdf8']);
        this.particles.spawnPetalsOrLeaves(peacockX, groundY - h * 0.36, 2, false);
      }
    } else if (isFailure) {
      peacockX = w * (0.635 + 0.04 * Math.min(1, this.modeTime / 0.5));
      peacockRot = 0.06;
    }

    const bubbleHeight = h * 0.36;
    const peacockHeight = isSuccess ? h * 0.43 : action === 'feed' ? h * 0.28 : h * 0.36;
    const peacockSlot: SpriteSlotId = isSuccess
      ? 'peacock_open'
      : action === 'feed'
        ? 'peacock_peck'
        : 'peacock';

    // Subtle sunlit radial shimmer behind the official full open-tail peacock on Success!
    if (isSuccess) {
      const bloom = easeInOutSine(Math.min(1, this.modeTime / 0.75));
      const auraX = peacockX;
      const auraY = peacockY - peacockHeight * 0.52;
      ctx.save();
      const glow = ctx.createRadialGradient(auraX, auraY, 18, auraX, auraY, peacockHeight * 0.72 * bloom);
      glow.addColorStop(0, 'rgba(45, 212, 191, 0.34)');
      glow.addColorStop(0.55, 'rgba(250, 204, 21, 0.16)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(auraX, auraY, peacockHeight * 0.72 * bloom, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.drawContactShadow(bubbleX, groundY + 4, bubbleHeight * 0.3, h * 0.025, groundY - bubbleY);
    this.drawContactShadow(peacockX, groundY + 4, peacockHeight * 0.42, h * 0.028, groundY - peacockY);

    this.drawSpriteActor({
      slotId: peacockSlot,
      x: peacockX,
      y: peacockY,
      targetHeight: peacockHeight,
      scaleX: peacockSX,
      scaleY: peacockSY,
      rotation: action === 'feed' ? Math.sin(this.modeTime * 8) * 0.04 : peacockRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    this.drawSpriteActor({
      slotId: this.getHeroSlot('peacock'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: bubbleHeight,
      scaleX: bBreath.scaleX,
      scaleY: bBreath.scaleY,
      rotation: bubbleRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    if (action === 'touch' || isSuccess) {
      this.drawEmoteBubble(peacockX - peacockHeight * 0.2, peacockY - peacockHeight * 0.98, 'happy');
    } else if (action === 'music') {
      this.drawEmoteBubble(peacockX - peacockHeight * 0.2, peacockY - peacockHeight * 0.98, 'music');
    } else if (isFailure) {
      this.drawEmoteBubble(peacockX - peacockHeight * 0.2, peacockY - peacockHeight * 0.98, 'sad');
    }
  }

  // =========================================================================
  // 4. BLUE WHALE DANCE (蓝鲸共舞)
  // =========================================================================
  private renderWhaleScene(dt: number): void {
    const w = this.width;
    const h = this.height;
    const rim = this.getBiomeRimLight('whale');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    this.emitParallax(isSuccess ? Math.sin(this.modeTime * 0.7) * 2.2 : 0, isSuccess ? 1.05 : 1.0);

    const bBreath = this.getBreathingPose(0, 1.8);
    const wBreath = this.getBreathingPose(1.6, 1.5);

    let bubbleX = w * 0.27;
    let bubbleY = h * 0.56 + Math.sin(this.elapsed * 1.9) * 16;
    let bubbleRot = Math.sin(this.elapsed * 1.5) * 0.08;

    let whaleX = w * 0.64;
    let whaleY = h * 0.48 + Math.sin(this.elapsed * 1.5 + 1.2) * 18;
    let whaleRot = Math.sin(this.elapsed * 1.4) * 0.05;

    if (action === 'greet') {
      const m = easeInOutSine(Math.min(1, this.modeTime / 0.7));
      whaleX = w * (0.64 - 0.07 * m);
      bubbleRot = 0.14 * Math.sin(this.modeTime * 6);
      this.particleClock += dt;
      if (this.particleClock > 0.22) {
        this.particleClock = 0;
        this.particles.spawnBubbles(whaleX - h * 0.22, whaleY - h * 0.04, 3, false);
      }
    } else if (action === 'feed') {
      whaleX = w * (0.64 - 0.09 * Math.sin(Math.min(1, this.modeTime / 1.5) * Math.PI * 0.5));
      whaleY = h * 0.5 + Math.sin(this.modeTime * 4.5) * 20;
      this.particleClock += dt;
      if (this.particleClock > 0.18) {
        this.particleClock = 0;
        this.particles.spawnSparkleStars(w * 0.45, h * 0.52, 4, ['#fda4af', '#fb7185', '#fef08a']);
      }
    } else if (action === 'sing' || isSuccess) {
      // Graceful underwater figure-eight ballet!
      whaleX = w * 0.62 + Math.cos(this.modeTime * 1.4) * (w * 0.08);
      whaleY = h * 0.46 + Math.sin(this.modeTime * 2.8) * (h * 0.07);
      whaleRot = Math.cos(this.modeTime * 2.8) * 0.1;
      bubbleX = w * 0.29 + Math.cos(this.modeTime * 1.4 + 0.6) * (w * 0.05);
      bubbleY = h * 0.55 + Math.sin(this.modeTime * 2.8 + 0.6) * (h * 0.06);

      this.particleClock += dt;
      if (this.particleClock > 0.34) {
        this.particleClock = 0;
        this.particles.spawnSoundWave(whaleX - h * 0.2, whaleY, '#7dd3fc', 110);
        this.particles.spawnNotes(whaleX - h * 0.14, whaleY - h * 0.1, 2);
        this.particles.spawnBubbles(whaleX - h * 0.24, whaleY - h * 0.06, 2, false);
      }
    } else if (isFailure) {
      whaleX = w * (0.64 + 0.04 * Math.min(1, this.modeTime / 0.6));
      whaleRot = 0.08;
    }

    // Soft underwater caustic shadow cast far below on ocean floor
    this.drawContactShadow(whaleX, h * 0.87, h * 0.28, h * 0.032, h * 0.24, 'rgba(6, 42, 74, 0.28)');

    this.drawSpriteActor({
      slotId: 'whale',
      x: whaleX,
      y: whaleY,
      targetHeight: h * 0.36,
      scaleX: wBreath.scaleX,
      scaleY: wBreath.scaleY,
      rotation: whaleRot,
      anchorY: 0.5,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    this.drawSpriteActor({
      slotId: this.getHeroSlot('whale'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: h * 0.33,
      scaleX: bBreath.scaleX,
      scaleY: bBreath.scaleY,
      rotation: bubbleRot,
      anchorY: 0.5,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    if (isSuccess || action === 'sing') {
      this.drawEmoteBubble(whaleX - h * 0.12, whaleY - h * 0.22, 'music');
    } else if (isFailure) {
      this.drawEmoteBubble(whaleX - h * 0.12, whaleY - h * 0.2, 'sad');
    }
  }

  // =========================================================================
  // 5. PANDA BAMBOO GROVE (熊猫竹林)
  // =========================================================================
  private renderPandaScene(dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const groundY = this.getGroundY(0.835);
    const rim = this.getBiomeRimLight('panda');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    this.emitParallax(0, isSuccess ? 1.04 : 1.0);

    const bBreath = this.getBreathingPose(0, 2.3);
    const pBreath = this.getBreathingPose(1.2, 2.1);

    let bubbleX = w * 0.32;
    let bubbleY = groundY;
    let bubbleRot = bBreath.sway;

    let pandaX = w * 0.64;
    let pandaY = groundY;
    let pandaRot = pBreath.sway;
    let pandaSX = pBreath.scaleX;
    let pandaSY = pBreath.scaleY;
    let anchorY = 1;

    // Illustrated foreground bamboo stalk on Bubble's side (shakes during shake_bamboo!)
    const bambooShake = action === 'shake_bamboo' ? Math.sin(this.modeTime * 22) * 0.14 : Math.sin(this.elapsed * 1.4) * 0.025;
    ctx.save();
    ctx.translate(w * 0.18, groundY + 12);
    ctx.rotate(bambooShake);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -h * 0.56);
    ctx.stroke();
    // Bamboo nodes & leaves
    ctx.strokeStyle = '#bbf7d0';
    ctx.lineWidth = 3;
    for (let seg = 1; seg <= 4; seg++) {
      const sy = -seg * (h * 0.12);
      ctx.beginPath();
      ctx.moveTo(-10, sy);
      ctx.lineTo(6, sy);
      ctx.stroke();
    }
    ctx.fillStyle = '#4ade80';
    for (let lf = 0; lf < 5; lf++) {
      ctx.save();
      ctx.translate(-6, -h * (0.28 + lf * 0.065));
      ctx.rotate(lf % 2 === 0 ? 0.6 : -0.7);
      ctx.beginPath();
      ctx.ellipse(20, 0, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    if (action === 'shake_bamboo') {
      bubbleX = w * 0.25;
      bubbleRot = Math.sin(this.modeTime * 16) * 0.07;
      pandaY = groundY - Math.abs(Math.sin(this.modeTime * 5)) * (h * 0.028);
      this.particleClock += dt;
      if (this.particleClock > 0.16) {
        this.particleClock = 0;
        this.particles.spawnPetalsOrLeaves(w * 0.22, h * 0.34, 3, true);
        this.particles.spawnSparkleStars(w * 0.24, h * 0.38, 2, ['#bae6fd', '#ffffff', '#86efac']);
      }
    } else if (action === 'blow_bubbles') {
      const chase = Math.sin(this.modeTime * 4.2);
      pandaX = w * 0.62 + chase * (w * 0.055);
      pandaY = groundY - Math.abs(Math.sin(this.modeTime * 6.5)) * (h * 0.05);
      pandaRot = chase * 0.12;
      this.particleClock += dt;
      if (this.particleClock > 0.18) {
        this.particleClock = 0;
        this.particles.spawnBubbles(bubbleX + h * 0.1, groundY - h * 0.26, 3, true);
      }
    } else if (action === 'roll_barrel' || isSuccess) {
      // Joyful 360-degree somersault rolling panda!
      anchorY = 0.52;
      const rollPhase = this.modeTime * 1.65;
      pandaX = w * 0.62 + Math.sin(rollPhase) * (w * 0.11);
      pandaY = groundY - h * 0.175 - Math.abs(Math.sin(rollPhase * 2)) * (h * 0.035);
      pandaRot = rollPhase * 3.1; // Full smooth tumbling roll!
      bubbleY = groundY - Math.abs(Math.sin(this.modeTime * 6)) * (h * 0.03);
      this.particleClock += dt;
      if (this.particleClock > 0.18) {
        this.particleClock = 0;
        this.particles.spawnBubbles(bubbleX + h * 0.08, groundY - h * 0.25, 2, true);
        this.particles.spawnSparkleStars(pandaX, pandaY, 2);
      }
    } else if (isFailure) {
      pandaRot = Math.sin(this.modeTime * 4) * 0.08;
    }

    const bubbleHeight = h * 0.35;
    const pandaHeight = h * 0.35;
    const pandaSlot: SpriteSlotId =
      action === 'roll_barrel' || isSuccess
        ? 'panda_roll'
        : action === 'blow_bubbles'
          ? 'panda_happy'
          : 'panda';

    this.drawContactShadow(bubbleX, groundY + 4, bubbleHeight * 0.3, h * 0.025, groundY - bubbleY);
    this.drawContactShadow(
      pandaX,
      groundY + 4,
      pandaHeight * 0.38,
      h * 0.03,
      anchorY === 1 ? groundY - pandaY : Math.max(0, groundY - h * 0.175 - pandaY),
    );

    this.drawSpriteActor({
      slotId: pandaSlot,
      x: pandaX,
      y: pandaY,
      targetHeight: pandaHeight,
      scaleX: pandaSX,
      scaleY: pandaSY,
      rotation: pandaRot,
      anchorY,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    this.drawSpriteActor({
      slotId: this.getHeroSlot('panda'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: bubbleHeight,
      scaleX: bBreath.scaleX,
      scaleY: bBreath.scaleY,
      rotation: bubbleRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    if (isSuccess || action === 'blow_bubbles') {
      this.drawEmoteBubble(pandaX, groundY - pandaHeight * 1.02, 'happy');
    } else if (isFailure) {
      this.drawEmoteBubble(pandaX, groundY - pandaHeight * 1.0, 'sad');
    }
  }

  // =========================================================================
  // 6. ELEPHANT SAVANNA (大象草原)
  // =========================================================================
  private renderElephantScene(dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const groundY = this.getGroundY(0.835);
    const rim = this.getBiomeRimLight('elephant');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    this.emitParallax(0, isSuccess ? 1.04 : 1.0);

    const bBreath = this.getBreathingPose(0, 2.3);
    const eBreath = this.getBreathingPose(1.1, 1.9);

    let bubbleX = w * 0.29;
    let bubbleY = groundY;
    let bubbleRot = bBreath.sway;

    let elX = w * 0.66;
    let elY = groundY;
    let elRot = eBreath.sway * 0.6;
    let elSX = eBreath.scaleX;
    let elSY = eBreath.scaleY;

    if (action === 'ring_bell') {
      bubbleRot = Math.sin(this.modeTime * 14) * 0.08;
      const step = easeInOutSine(Math.min(1, this.modeTime / 0.8));
      elX = w * (0.66 - 0.055 * step);
      elY = groundY - Math.abs(Math.sin(this.modeTime * 5.2)) * (h * 0.026);
      this.particleClock += dt;
      if (this.particleClock > 0.32) {
        this.particleClock = 0;
        this.particles.spawnSoundWave(bubbleX + h * 0.11, groundY - h * 0.25, '#facc15', 92);
      }
    } else if (action === 'mud_spa') {
      elSY = 0.97 + Math.sin(this.modeTime * 6.5) * 0.04;
      elRot = Math.sin(this.modeTime * 5) * 0.05;
      this.particleClock += dt;
      if (this.particleClock > 0.22) {
        this.particleClock = 0;
        this.particles.spawnMudDrops(elX - h * 0.06, groundY - h * 0.22, 5);
        this.particles.spawnHearts(elX, groundY - h * 0.4, 1, '#fb923c');
      }
    } else if (action === 'water_rainbow' || isSuccess) {
      const cheer = Math.abs(Math.sin(this.modeTime * 5.6));
      elY = groundY - cheer * (h * 0.032);
      elRot = -0.05 + Math.sin(this.modeTime * 4) * 0.04;
      bubbleY = groundY - Math.abs(Math.sin(this.modeTime * 6.8)) * (h * 0.038);
      this.particleClock += dt;
      if (this.particleClock > 0.16) {
        this.particleClock = 0;
        this.particles.spawnSparkleStars(w * 0.48, h * 0.32, 3, ['#f43f5e', '#facc15', '#38bdf8', '#4ade80']);
      }
    } else if (isFailure) {
      elRot = 0.06 * Math.sin(this.modeTime * 4);
    }

    const bubbleHeight = h * 0.34;
    const elHeight = h * 0.43;

    // Radiant 7-band glowing Rainbow Water Spray Arc from Elephant's trunk!
    if (action === 'water_rainbow' || isSuccess || this.elephantHasRainbow) {
      const arcGrow = action === 'water_rainbow' ? easeInOutSine(Math.min(1, this.modeTime / 0.7)) : 1;
      const rainbowColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];
      const centerX = (bubbleX + elX) * 0.5;
      const centerY = groundY - elHeight * 0.42;
      const baseR = Math.max(120, (elX - bubbleX) * 0.56);

      ctx.save();
      ctx.globalAlpha = 0.68 * arcGrow;
      for (let c = 0; c < rainbowColors.length; c++) {
        ctx.strokeStyle = rainbowColors[c];
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseR - c * 7.5, Math.PI * (1 + (1 - arcGrow)), Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    this.drawContactShadow(bubbleX, groundY + 4, bubbleHeight * 0.3, h * 0.025, groundY - bubbleY);
    this.drawContactShadow(elX, groundY + 4, elHeight * 0.52, h * 0.038, groundY - elY);

    const isSpraying = action === 'water_rainbow' || isSuccess;
    this.drawSpriteActor({
      slotId: isSpraying ? 'elephant_spray' : 'elephant',
      x: elX,
      y: elY,
      targetHeight: elHeight,
      scaleX: elSX,
      scaleY: elSY,
      rotation: elRot,
      flipX: isSpraying, // elephant_spray naturally faces right -> flip left so raised trunk sprays toward hero!
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    // Subtle cute spa mud sheen overlay when mud_spa is active
    if (this.elephantHasMud && !isSuccess) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(elX + elHeight * 0.08, elY - elHeight * 0.52, elHeight * 0.16, elHeight * 0.08, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.drawSpriteActor({
      slotId: this.getHeroSlot('elephant'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: bubbleHeight,
      scaleX: bBreath.scaleX,
      scaleY: bBreath.scaleY,
      rotation: bubbleRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    if (isSuccess || action === 'mud_spa' || action === 'water_rainbow') {
      this.drawEmoteBubble(elX - elHeight * 0.25, elY - elHeight * 1.0, 'happy');
    } else if (isFailure) {
      this.drawEmoteBubble(elX - elHeight * 0.25, elY - elHeight * 1.0, 'sad');
    }
  }

  // =========================================================================
  // 7. POLAR BEAR ARCTIC STAGE (熊熊出没)
  // =========================================================================
  private renderBearScene(dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const groundY = this.getGroundY(0.835);
    const rim = this.getBiomeRimLight('bear');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    this.emitParallax(0, isSuccess ? 1.04 : 1.0);

    const bBreath = this.getBreathingPose(0, 2.3);
    const bearBreath = this.getBreathingPose(1.4, 2.0);

    let bubbleX = w * 0.31;
    let bubbleY = groundY;
    let bubbleRot = bBreath.sway;

    let bearX = w * 0.64;
    let bearY = groundY;
    let bearRot = bearBreath.sway;
    let bearSX = bearBreath.scaleX;
    let bearSY = bearBreath.scaleY;

    if (action === 'tie_scarf') {
      const m = easeInOutSine(Math.min(1, this.modeTime / 0.6));
      bubbleX = w * (0.31 + 0.1 * m);
      bearRot = Math.sin(this.modeTime * 5.2) * 0.07;
      bearY = groundY - Math.abs(Math.sin(this.modeTime * 5.2)) * (h * 0.025);
      this.particleClock += dt;
      if (this.particleClock > 0.24) {
        this.particleClock = 0;
        this.particles.spawnHearts(bearX, groundY - h * 0.38, 1, '#38bdf8');
        this.particles.spawnSparkleStars(bearX, groundY - h * 0.28, 2, ['#bae6fd', '#ffffff', '#fde047']);
      }
    } else if (action === 'snowball_toss') {
      bearY = groundY - Math.abs(Math.sin(this.modeTime * 5.5)) * (h * 0.028);
      bearRot = Math.sin(this.modeTime * 4) * 0.05;
      this.particleClock += dt;
      if (this.particleClock > 0.2) {
        this.particleClock = 0;
        this.particles.spawnSnowBurst(bearX, groundY - h * 0.36, 3);
      }
    } else if (action === 'ice_drum' || isSuccess) {
      const dance = Math.sin(this.modeTime * 6.8);
      bearY = groundY - Math.abs(dance) * (h * 0.048);
      bearRot = dance * 0.095;
      bubbleY = groundY - Math.abs(Math.sin(this.modeTime * 6.8 + 0.6)) * (h * 0.036);
      this.particleClock += dt;
      if (this.particleClock > 0.2) {
        this.particleClock = 0;
        this.particles.spawnNotes(w * 0.47, groundY - h * 0.16, 2);
        this.particles.spawnSnowBurst(bearX, groundY - h * 0.26, 2);
      }
    } else if (isFailure) {
      bearRot = 0.07 * Math.sin(this.modeTime * 4);
    }

    const bubbleHeight = h * 0.35;
    const bearHeight = h * 0.42;

    // Crystalline Ice Drum prop between Bubble and Bear
    const drumX = w * 0.47;
    const drumY = groundY + 4;
    const drumPulse = action === 'ice_drum' || isSuccess ? 1 + Math.abs(Math.sin(this.modeTime * 10)) * 0.08 : 1;
    this.drawContactShadow(drumX, drumY + 2, 42, 11, 0, 'rgba(14, 60, 105, 0.28)');
    ctx.save();
    ctx.translate(drumX, drumY - 26);
    ctx.scale(drumPulse, 2 - drumPulse);
    const iceGrad = ctx.createLinearGradient(0, -24, 0, 26);
    iceGrad.addColorStop(0, '#e0f2fe');
    iceGrad.addColorStop(0.5, '#7dd3fc');
    iceGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = iceGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-34, -22, 68, 48, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this.drawContactShadow(bubbleX, groundY + 4, bubbleHeight * 0.3, h * 0.025, groundY - bubbleY, 'rgba(15, 50, 90, 0.28)');
    this.drawContactShadow(bearX, groundY + 4, bearHeight * 0.38, h * 0.032, groundY - bearY, 'rgba(15, 50, 90, 0.28)');

    const bearIsWaving = action === 'ice_drum' || isSuccess;
    this.drawSpriteActor({
      slotId: bearIsWaving ? 'bear_wave' : 'bear',
      x: bearX,
      y: bearY,
      targetHeight: bearHeight,
      scaleX: bearSX,
      scaleY: bearSY,
      rotation: bearRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    // Cozy knitted blue scarf worn on Polar Bear after tie_scarf / during success!
    if (this.bearWearingScarf || isSuccess) {
      ctx.save();
      ctx.translate(bearX + (bearIsWaving ? 0 : -bearHeight * 0.14), bearY - bearHeight * (bearIsWaving ? 0.5 : 0.58));
      ctx.rotate(bearRot);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-bearHeight * 0.17, -9, bearHeight * 0.34, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(bearHeight * 0.04, 4, 16, 36, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Arcing fluffy snowball during snowball_toss!
    if (action === 'snowball_toss') {
      const t = clamp01(this.modeTime / 0.85);
      const sx =
        t < 1
          ? bubbleX + (bearX - bubbleX) * t
          : bearX + Math.sin(this.modeTime * 8) * 14;
      const sy =
        t < 1
          ? groundY - h * 0.26 - Math.sin(t * Math.PI) * (h * 0.26)
          : bearY - bearHeight * 0.96 - Math.abs(Math.sin(this.modeTime * 7)) * 18;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(186, 230, 253, 0.8)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sx, sy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    this.drawSpriteActor({
      slotId: this.getHeroSlot('bear'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: bubbleHeight,
      scaleX: bBreath.scaleX,
      scaleY: bBreath.scaleY,
      rotation: bubbleRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    if (isSuccess || action === 'ice_drum') {
      this.drawEmoteBubble(bearX, bearY - bearHeight * 1.04, 'happy');
    } else if (isFailure) {
      this.drawEmoteBubble(bearX, bearY - bearHeight * 1.02, 'sad');
    }
  }

  // =========================================================================
  // 8. SNOW WOLF VALLEY (雪地狼王)
  // =========================================================================
  private renderWolfScene(dt: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const groundY = this.getGroundY(0.835);
    const rim = this.getBiomeRimLight('wolf');
    const action = this.mode.kind === 'animal_action' ? this.mode.action : null;
    const isSuccess = this.mode.kind === 'animal_success';
    const isFailure = this.mode.kind === 'animal_failure';

    const dashActive = action === 'pull_sled' || isSuccess;
    const dashParallax = dashActive ? Math.sin(this.modeTime * 1.9) * 3.4 : 0;
    this.emitParallax(-dashParallax, dashActive ? 1.075 : 1.0);

    const bBreath = this.getBreathingPose(0, 2.3);
    const wBreath = this.getBreathingPose(1.5, 2.2);

    let bubbleX = w * 0.3;
    let bubbleY = groundY;
    let bubbleRot = bBreath.sway;

    let wolfX = w * 0.65;
    let wolfY = groundY;
    let wolfRot = wBreath.sway;
    let wolfSX = wBreath.scaleX;
    let wolfSY = wBreath.scaleY;

    if (action === 'light_lantern') {
      const m = easeInOutSine(Math.min(1, this.modeTime / 0.7));
      wolfX = w * (0.65 - 0.08 * m);
      bubbleRot = Math.sin(this.modeTime * 4) * 0.05;
      this.particleClock += dt;
      if (this.particleClock > 0.16) {
        this.particleClock = 0;
        this.particles.spawnFireflies(bubbleX + h * 0.12, groundY - h * 0.25, 3);
      }
    } else if (action === 'howl_duet') {
      wolfRot = 0.15 + Math.sin(this.modeTime * 5) * 0.05; // Head tilted proudly skyward howling!
      wolfSY = 1.04 + Math.sin(this.modeTime * 6) * 0.03;
      bubbleRot = -0.06 + Math.sin(this.modeTime * 5) * 0.04;
      this.particleClock += dt;
      if (this.particleClock > 0.3) {
        this.particleClock = 0;
        this.particles.spawnSoundWave(wolfX - h * 0.12, groundY - h * 0.34, '#bae6fd', 105);
        this.particles.spawnNotes(wolfX - h * 0.06, groundY - h * 0.38, 2);
      }
    } else if (dashActive) {
      // Thrilling Arctic sled dash with snow-spray & wooden sled!
      const stride = Math.abs(Math.sin(this.modeTime * 9.5));
      const surge = Math.sin(this.modeTime * 1.9) * (w * 0.055);
      bubbleX = w * 0.32 + surge;
      bubbleY = groundY - h * 0.055 - Math.abs(Math.sin(this.modeTime * 9.5 + 0.4)) * 9;
      bubbleRot = 0.06;

      wolfX = w * 0.63 + surge;
      wolfY = groundY - stride * (h * 0.058);
      wolfRot = -0.07 + Math.sin(this.modeTime * 9.5) * 0.08;
      wolfSX = 1.03;

      this.particleClock += dt;
      if (this.particleClock > 0.12) {
        this.particleClock = 0;
        this.particles.spawnSnowBurst(wolfX + h * 0.08, groundY, 4, -95);
        this.particles.spawnSnowBurst(bubbleX - h * 0.08, groundY, 3, -85);
      }
    } else if (isFailure) {
      wolfX = w * (0.65 + 0.04 * Math.min(1, this.modeTime / 0.5));
      wolfRot = 0.07;
    }

    const bubbleHeight = h * 0.34;
    const wolfHeight = h * 0.36;

    // Draw Wooden Snow Sled under Bubble during pull_sled / success!
    if (dashActive) {
      ctx.save();
      ctx.translate(bubbleX, groundY);
      // Curved wooden runners
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-78, 0);
      ctx.lineTo(66, 0);
      ctx.quadraticCurveTo(92, -4, 88, -28);
      ctx.stroke();
      // Sled wooden body
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-64, -36, 134, 24, 8);
      ctx.fill();
      ctx.stroke();
      // Harness rope to Snow Wolf
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(76, -24);
      ctx.quadraticCurveTo((wolfX - bubbleX) * 0.5, -10, wolfX - bubbleX - wolfHeight * 0.25, wolfY - groundY - wolfHeight * 0.45);
      ctx.stroke();
      ctx.restore();
    }

    this.drawContactShadow(bubbleX, groundY + 4, bubbleHeight * 0.34, h * 0.025, groundY - bubbleY, 'rgba(15, 45, 85, 0.28)');
    this.drawContactShadow(wolfX, groundY + 4, wolfHeight * 0.48, h * 0.032, groundY - wolfY, 'rgba(15, 45, 85, 0.28)');

    const wolfSlot: SpriteSlotId = dashActive
      ? 'wolf_leap'
      : action === 'howl_duet'
        ? 'wolf_howl'
        : 'wolf';
    // Official snow_wolf, wolf_howl & wolf_leap naturally face RIGHT:
    // flip left toward hero when idle/howling, keep facing right when dashing with sled!
    const wolfFlipX = !dashActive;

    this.drawSpriteActor({
      slotId: wolfSlot,
      x: wolfX,
      y: wolfY,
      targetHeight: action === 'howl_duet' ? h * 0.41 : wolfHeight,
      scaleX: wolfSX,
      scaleY: wolfSY,
      rotation: action === 'howl_duet' ? Math.sin(this.modeTime * 5) * 0.035 : wolfRot,
      flipX: wolfFlipX,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    this.drawSpriteActor({
      slotId: this.getHeroSlot('wolf'),
      x: bubbleX,
      y: bubbleY,
      targetHeight: bubbleHeight,
      scaleX: bBreath.scaleX,
      scaleY: bBreath.scaleY,
      rotation: bubbleRot,
      rimColor: rim.color,
      rimBlur: rim.blur,
    });

    // Glowing warm amber snow lantern during light_lantern or sled dash!
    if (action === 'light_lantern' || dashActive) {
      const lx = bubbleX + (dashActive ? 74 : h * 0.11);
      const ly = dashActive ? groundY - 46 : bubbleY - bubbleHeight * 0.56;
      const pulse = 0.85 + 0.15 * Math.sin(this.elapsed * 7);
      ctx.save();
      const aura = ctx.createRadialGradient(lx, ly, 4, lx, ly, 52 * pulse);
      aura.addColorStop(0, 'rgba(253, 224, 71, 0.92)');
      aura.addColorStop(0.45, 'rgba(251, 146, 60, 0.35)');
      aura.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(lx, ly, 52 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(lx - 10, ly - 14, 20, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (isSuccess || action === 'howl_duet') {
      this.drawEmoteBubble(wolfX, wolfY - wolfHeight * 1.02, action === 'howl_duet' ? 'music' : 'happy');
    } else if (isFailure) {
      this.drawEmoteBubble(wolfX, wolfY - wolfHeight * 1.02, 'sad');
    }
  }

  public dispose(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unsubscribeSprites?.();
    this.unsubscribeSprites = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.particles.clear();
  }
}
