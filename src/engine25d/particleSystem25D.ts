export type Particle25DKind =
  | 'grass'
  | 'heart'
  | 'star'
  | 'bubble'
  | 'splash'
  | 'ripple'
  | 'note'
  | 'petal'
  | 'mud'
  | 'snow'
  | 'soundWave'
  | 'dust'
  | 'firefly';

export interface Particle25D {
  kind: Particle25DKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  life: number;
  size: number;
  endSize: number;
  rotation: number;
  vRot: number;
  color: string;
  secondaryColor?: string;
  text?: string;
}

const NOTE_SYMBOLS = ['♪', '♫', '♬'];

export class ParticleSystem25D {
  private particles: Particle25D[] = [];
  private readonly maxParticles = 240;
  private overwriteCursor = 0;

  public clear(): void {
    this.particles.length = 0;
    this.overwriteCursor = 0;
  }

  public spawn(p: Omit<Particle25D, 'age'>): void {
    if (this.particles.length >= this.maxParticles) {
      this.particles[this.overwriteCursor] = { ...p, age: 0 };
      this.overwriteCursor = (this.overwriteCursor + 1) % this.maxParticles;
      return;
    }
    this.particles.push({ ...p, age: 0 });
  }

  public spawnGrassChewBurst(x: number, y: number): void {
    const greens = ['#4ade80', '#22c55e', '#86efac', '#a3e635'];
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI * (0.2 + Math.random() * 0.6);
      const spd = 65 + Math.random() * 95;
      this.spawn({
        kind: 'grass',
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        gravity: 210,
        life: 0.75 + Math.random() * 0.4,
        size: 8 + Math.random() * 6,
        endSize: 4,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        color: greens[i % greens.length],
      });
    }
    // Floating green heart particle requested for feeding grass!
    if (Math.random() < 0.72) {
      this.spawn({
        kind: 'heart',
        x: x + (Math.random() - 0.5) * 42,
        y: y - 10,
        vx: (Math.random() - 0.5) * 26,
        vy: -58 - Math.random() * 34,
        gravity: -12,
        life: 1.2 + Math.random() * 0.45,
        size: 13 + Math.random() * 6,
        endSize: 17,
        rotation: (Math.random() - 0.5) * 0.3,
        vRot: (Math.random() - 0.5) * 0.6,
        color: Math.random() < 0.65 ? '#34d399' : '#fb7185',
      });
    }
  }

  public spawnSparkleStars(x: number, y: number, count = 4, palette = ['#fde047', '#fef08a', '#fb923c', '#ffffff']): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 68;
      this.spawn({
        kind: 'star',
        x: x + (Math.random() - 0.5) * 46,
        y: y + (Math.random() - 0.5) * 38,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 26,
        gravity: -8,
        life: 0.7 + Math.random() * 0.5,
        size: 9 + Math.random() * 9,
        endSize: 2,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 4,
        color: palette[i % palette.length],
      });
    }
  }

  public spawnHearts(x: number, y: number, count = 2, color = '#fb7185'): void {
    for (let i = 0; i < count; i++) {
      this.spawn({
        kind: 'heart',
        x: x + (Math.random() - 0.5) * 36,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 30,
        vy: -54 - Math.random() * 36,
        gravity: -10,
        life: 1.15 + Math.random() * 0.45,
        size: 12 + Math.random() * 7,
        endSize: 18,
        rotation: (Math.random() - 0.5) * 0.25,
        vRot: (Math.random() - 0.5) * 0.5,
        color,
      });
    }
  }

  public spawnWaterSplashAndRipple(x: number, waterY: number, intensity = 1): void {
    // Dynamic expanding white concentric ripple rings on the water surface!
    for (let r = 0; r < 2; r++) {
      this.spawn({
        kind: 'ripple',
        x,
        y: waterY + r * 3,
        vx: 0,
        vy: 0,
        gravity: 0,
        life: 0.95 + r * 0.32,
        size: 16 + r * 12,
        endSize: (95 + r * 38) * intensity,
        rotation: 0,
        vRot: 0,
        color: '#ffffff',
      });
    }

    // Bursting white-blue water splash droplets arcing upward and falling back into the pool
    const dropletCount = Math.round(11 * intensity);
    for (let i = 0; i < dropletCount; i++) {
      const spread = -Math.PI * (0.14 + Math.random() * 0.72);
      const speed = (120 + Math.random() * 170) * intensity;
      this.spawn({
        kind: 'splash',
        x: x + (Math.random() - 0.5) * 28,
        y: waterY - 4,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed,
        gravity: 460,
        life: 0.55 + Math.random() * 0.42,
        size: 5 + Math.random() * 6,
        endSize: 2,
        rotation: 0,
        vRot: 0,
        color: i % 3 === 0 ? '#ffffff' : '#bae6fd',
        secondaryColor: '#38bdf8',
      });
    }
  }

  public spawnSoundWave(x: number, y: number, color = '#fde047', maxRadius = 86): void {
    this.spawn({
      kind: 'soundWave',
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: 0.85,
      size: 14,
      endSize: maxRadius,
      rotation: 0,
      vRot: 0,
      color,
    });
  }

  public spawnBubbles(x: number, y: number, count = 3, rainbow = false): void {
    const colors = rainbow
      ? ['#f9a8d4', '#93c5fd', '#86efac', '#fde047', '#c4b5fd']
      : ['#e0f2fe', '#bae6fd', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this.spawn({
        kind: 'bubble',
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 42 + (rainbow ? 36 : 0),
        vy: -46 - Math.random() * 52,
        gravity: -16,
        life: 1.5 + Math.random() * 0.9,
        size: 8 + Math.random() * 12,
        endSize: 13 + Math.random() * 12,
        rotation: 0,
        vRot: 0,
        color: colors[i % colors.length],
      });
    }
  }

  public spawnNotes(x: number, y: number, count = 2): void {
    const colors = ['#f472b6', '#fbbf24', '#38bdf8', '#a78bfa', '#34d399'];
    for (let i = 0; i < count; i++) {
      this.spawn({
        kind: 'note',
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 34,
        vy: -48 - Math.random() * 34,
        gravity: -6,
        life: 1.3 + Math.random() * 0.5,
        size: 18 + Math.random() * 8,
        endSize: 22,
        rotation: (Math.random() - 0.5) * 0.3,
        vRot: (Math.random() - 0.5) * 0.9,
        color: colors[Math.floor(Math.random() * colors.length)],
        text: NOTE_SYMBOLS[Math.floor(Math.random() * NOTE_SYMBOLS.length)],
      });
    }
  }

  public spawnPetalsOrLeaves(x: number, y: number, count = 3, isLeaf = false): void {
    const colors = isLeaf
      ? ['#4ade80', '#22c55e', '#86efac']
      : ['#f9a8d4', '#fbcfe8', '#fde68a', '#93c5fd'];
    for (let i = 0; i < count; i++) {
      this.spawn({
        kind: 'petal',
        x: x + (Math.random() - 0.5) * 70,
        y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 55,
        vy: 18 + Math.random() * 36,
        gravity: 24,
        life: 1.5 + Math.random() * 0.8,
        size: 7 + Math.random() * 6,
        endSize: 7,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 4,
        color: colors[i % colors.length],
      });
    }
  }

  public spawnMudDrops(x: number, y: number, count = 6): void {
    const colors = ['#92400e', '#78350f', '#b45309', '#a16207'];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.2 + Math.random() * 0.6);
      const spd = 85 + Math.random() * 110;
      this.spawn({
        kind: 'mud',
        x: x + (Math.random() - 0.5) * 26,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity: 340,
        life: 0.65 + Math.random() * 0.35,
        size: 6 + Math.random() * 6,
        endSize: 3,
        rotation: 0,
        vRot: 0,
        color: colors[i % colors.length],
      });
    }
  }

  public spawnSnowBurst(x: number, y: number, count = 5, vxBias = 0): void {
    for (let i = 0; i < count; i++) {
      this.spawn({
        kind: 'snow',
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 24,
        vx: vxBias + (Math.random() - 0.5) * 75,
        vy: -50 - Math.random() * 70,
        gravity: 120,
        life: 0.75 + Math.random() * 0.5,
        size: 4 + Math.random() * 6,
        endSize: 2,
        rotation: 0,
        vRot: 0,
        color: i % 2 === 0 ? '#ffffff' : '#dbeafe',
      });
    }
  }

  public spawnDustPuff(x: number, y: number): void {
    for (let i = 0; i < 2; i++) {
      this.spawn({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 22,
        y: y - 4,
        vx: -25 - Math.random() * 30,
        vy: -12 - Math.random() * 18,
        gravity: -6,
        life: 0.55 + Math.random() * 0.25,
        size: 8 + Math.random() * 6,
        endSize: 22,
        rotation: 0,
        vRot: 0,
        color: '#fef3c7',
      });
    }
  }

  public spawnFireflies(x: number, y: number, count = 3): void {
    for (let i = 0; i < count; i++) {
      this.spawn({
        kind: 'firefly',
        x: x + (Math.random() - 0.5) * 52,
        y: y + (Math.random() - 0.5) * 42,
        vx: (Math.random() - 0.5) * 28,
        vy: -22 - Math.random() * 28,
        gravity: -4,
        life: 1.1 + Math.random() * 0.7,
        size: 5 + Math.random() * 5,
        endSize: 2,
        rotation: 0,
        vRot: 0,
        color: '#fde68a',
      });
    }
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;

      if (p.kind === 'bubble' || p.kind === 'petal' || p.kind === 'heart') {
        p.x += Math.sin(p.age * 5.2 + i) * 18 * dt;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, layerFilter: 'water_ripples' | 'foreground'): void {
    for (const p of this.particles) {
      const isRipple = p.kind === 'ripple';
      if (layerFilter === 'water_ripples' && !isRipple) continue;
      if (layerFilter === 'foreground' && isRipple) continue;

      const t = Math.min(1, p.age / p.life);
      const alpha = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.86);
      const size = p.size + (p.endSize - p.size) * t;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      switch (p.kind) {
        case 'ripple': {
          // Expanding white elliptical water ripple ring
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.2, 4.2 * (1 - t));
          ctx.beginPath();
          ctx.ellipse(0, 0, size, size * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Subtle inner secondary echo ring
          if (size > 22) {
            ctx.globalAlpha = alpha * 0.55;
            ctx.lineWidth = Math.max(1, 2.2 * (1 - t));
            ctx.beginPath();
            ctx.ellipse(0, 0, size * 0.65, size * 0.18, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          break;
        }
        case 'soundWave': {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.4, 3.6 * (1 - t));
          ctx.beginPath();
          ctx.arc(0, 0, size, -Math.PI * 0.42, Math.PI * 0.42);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, size * 0.72, -Math.PI * 0.35, Math.PI * 0.35);
          ctx.stroke();
          break;
        }
        case 'grass': {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -size);
          ctx.quadraticCurveTo(size * 0.5, 0, 0, size * 0.8);
          ctx.quadraticCurveTo(-size * 0.5, 0, 0, -size);
          ctx.fill();
          break;
        }
        case 'petal': {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, size, size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'heart': {
          const s = size * 0.58;
          ctx.fillStyle = p.color;
          ctx.shadowColor = 'rgba(255,255,255,0.75)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.85);
          ctx.bezierCurveTo(-s * 1.35, 0, -s * 1.1, -s * 1.15, 0, -s * 0.38);
          ctx.bezierCurveTo(s * 1.1, -s * 1.15, s * 1.35, 0, 0, s * 0.85);
          ctx.fill();
          break;
        }
        case 'star': {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? size : size * 0.36;
            const a = (k * Math.PI) / 4;
            if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'bubble': {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Glossy crescent highlight
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.arc(-size * 0.34, -size * 0.34, size * 0.24, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'splash':
        case 'mud':
        case 'snow': {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.fill();
          if (p.kind === 'splash') {
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.beginPath();
            ctx.arc(-size * 0.25, -size * 0.25, size * 0.32, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'dust': {
          ctx.globalAlpha = alpha * 0.42;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'firefly': {
          ctx.fillStyle = p.color;
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'note': {
          ctx.font = `700 ${Math.round(size)}px "Fredoka", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#ffffff';
          ctx.strokeText(p.text ?? '♪', 0, 0);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text ?? '♪', 0, 0);
          break;
        }
      }

      ctx.restore();
    }
  }
}
