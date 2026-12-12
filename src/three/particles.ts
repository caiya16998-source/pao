import * as THREE from 'three';

export type ParticleKind =
  | 'star'
  | 'heart'
  | 'note'
  | 'petal'
  | 'feather'
  | 'sparkle'
  | 'dust'
  | 'bubble'
  | 'splash';

interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  rotSpeed: number;
  active: boolean;
}

/**
 * Lightweight zero-GC particle pool for stars, hearts, musical notes,
 * flower petals, peacock feathers, hoof dust, underwater bubbles, and ocean splashes.
 */
export class ZooParticleSystem {
  public readonly group = new THREE.Group();
  private readonly pools: Record<ParticleKind, ParticleItem[]>;

  constructor() {
    const starGeo = new THREE.OctahedronGeometry(0.11, 0);
    const heartGeo = new THREE.SphereGeometry(0.085, 8, 8);
    const noteGeo = new THREE.TorusGeometry(0.08, 0.028, 6, 12);
    const petalGeo = new THREE.PlaneGeometry(0.16, 0.12);
    const featherGeo = new THREE.PlaneGeometry(0.16, 0.34);
    const sparkleGeo = new THREE.OctahedronGeometry(0.065, 0);
    const dustGeo = new THREE.SphereGeometry(0.09, 6, 6);
    const bubbleGeo = new THREE.SphereGeometry(0.095, 12, 10);
    const splashGeo = new THREE.SphereGeometry(0.075, 8, 8);

    const makePool = (
      count: number,
      geo: THREE.BufferGeometry,
      colors: number[],
      doubleSide = false,
      emissive = false,
      opacity = 0.95,
    ): ParticleItem[] => {
      const items: ParticleItem[] = [];
      for (let i = 0; i < count; i++) {
        const color = colors[i % colors.length];
        const mat = new THREE.MeshStandardMaterial({
          color,
          roughness: emissive ? 0.22 : 0.35,
          metalness: emissive ? 0.38 : 0.08,
          emissive: emissive ? new THREE.Color(color) : new THREE.Color(0x000000),
          emissiveIntensity: emissive ? 0.35 : 0,
          transparent: true,
          opacity,
          side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        this.group.add(mesh);
        items.push({
          mesh,
          vel: new THREE.Vector3(),
          age: 0,
          maxAge: 1,
          rotSpeed: 2,
          active: false,
        });
      }
      return items;
    };

    this.pools = {
      star: makePool(36, starGeo, [0xfacc15, 0xfde047, 0xfb923c, 0x38bdf8], false, true),
      heart: makePool(18, heartGeo, [0xf43f5e, 0xfb7185, 0xf472b6], false, true),
      note: makePool(20, noteGeo, [0x38bdf8, 0xf472b6, 0xfacc15, 0x34d399], false, true),
      petal: makePool(28, petalGeo, [0xf9a8d4, 0xfde047, 0xfda4af, 0xc4b5fd], true, false),
      feather: makePool(22, featherGeo, [0x0ea5e9, 0x10b981, 0xeab308, 0x06b6d4], true, true),
      sparkle: makePool(24, sparkleGeo, [0xfef08a, 0xffffff, 0x7dd3fc], false, true),
      dust: makePool(20, dustGeo, [0xd9e8b8, 0xfef3c7, 0xa7d47f], false, false),
      bubble: makePool(42, bubbleGeo, [0xe0f7ff, 0xbae6fd, 0xffffff], false, true, 0.72),
      splash: makePool(44, splashGeo, [0xffffff, 0xe0f2fe, 0x7dd3fc], false, true, 0.88),
    };
  }

  public spawn(
    kind: ParticleKind,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxAge = 1.6,
  ): void {
    const pool = this.pools[kind];
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) {
        p.active = true;
        p.age = 0;
        p.maxAge = maxAge;
        p.rotSpeed = (Math.random() - 0.5) * 5;
        p.mesh.position.set(x, y, z);
        p.vel.set(vx, vy, vz);
        p.mesh.scale.setScalar(1);
        p.mesh.visible = true;
        return;
      }
    }
  }

  public clear(): void {
    for (const key of Object.keys(this.pools) as ParticleKind[]) {
      for (const p of this.pools[key]) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  public update(dt: number): void {
    for (const key of Object.keys(this.pools) as ParticleKind[]) {
      const pool = this.pools[key];
      const isSplash = key === 'splash';
      const isBubble = key === 'bubble';
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.maxAge) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        if (isSplash) {
          p.vel.y -= 5.8 * dt;
        } else if (isBubble) {
          p.mesh.position.x += Math.sin(p.age * 5.2 + i) * 0.25 * dt;
        }
        p.mesh.position.x += p.vel.x * dt;
        p.mesh.position.y += p.vel.y * dt;
        p.mesh.position.z += p.vel.z * dt;
        p.mesh.rotation.y += p.rotSpeed * dt;
        p.mesh.rotation.x += p.rotSpeed * 0.6 * dt;

        const life = p.age / p.maxAge;
        const scale = life < 0.2 ? life / 0.2 : Math.max(0.01, 1 - (life - 0.2) / 0.8);
        p.mesh.scale.setScalar(scale);
      }
    }
  }

  public dispose(): void {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    for (const key of Object.keys(this.pools) as ParticleKind[]) {
      for (const p of this.pools[key]) {
        if (!disposedGeos.has(p.mesh.geometry)) {
          p.mesh.geometry.dispose();
          disposedGeos.add(p.mesh.geometry);
        }
        (p.mesh.material as THREE.Material).dispose();
      }
    }
  }
}
