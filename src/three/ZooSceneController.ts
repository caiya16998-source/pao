import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { type ActionId, type AnimalId } from '../data/gameConfig';
import { createZooEnvironments, type ZooEnvironments } from './environments/zooEnvironments';
import { createBubbleModel, type BubbleRig } from './models/bubbleModel';
import { createDolphinModel, type DolphinRig } from './models/dolphinModel';
import { createHorseModel, type HorseRig } from './models/horseModel';
import { createPeacockModel, type PeacockRig } from './models/peacockModel';
import { createWhaleModel, type WhaleRig } from './models/whaleModel';
import { ZooParticleSystem } from './particles';
import {
  createContactShadowTexture,
  createGrassMeadowTexture,
  createOceanBannerTexture,
  createPeacockFeatherTexture,
  createSkyBackdropTexture,
  createUnderwaterBackdropTexture,
  createWhaleSkinTexture,
  createWoodPlankTexture,
  createZooSaddlePadTexture,
  createZooSignTexture,
} from './proceduralTextures';

export type SceneMode =
  | { kind: 'intro' }
  | { kind: 'select' }
  | { kind: 'animal_idle'; animal: AnimalId }
  | { kind: 'animal_action'; animal: AnimalId; action: ActionId; startedAt: number }
  | { kind: 'animal_success'; animal: AnimalId; startedAt: number }
  | { kind: 'animal_failure'; animal: AnimalId; startedAt: number };

// Module-scoped pre-allocated math scratchpads (Zero-GC in animation loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3(0, 1.2, 0);
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ZooSceneController {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;

  private readonly skyTex: THREE.CanvasTexture;
  private readonly underwaterTex: THREE.CanvasTexture;
  private readonly skyFog: THREE.Fog;
  private readonly underwaterFog: THREE.Fog;

  private readonly bubble: BubbleRig;
  private readonly mainHorse: HorseRig;
  private readonly peacock: PeacockRig;
  private readonly whale: WhaleRig;
  private readonly dolphinA: DolphinRig;
  private readonly dolphinB: DolphinRig;
  private readonly env: ZooEnvironments;
  private readonly particles: ZooParticleSystem;

  // Dynamic leather lead rein connecting Bubble's hand to Horse's bridle during "牵马散步"
  private readonly leadRope: THREE.Mesh;
  // Soft contact shadows
  private readonly bubbleShadow: THREE.Mesh;
  private readonly horseShadow: THREE.Mesh;
  private readonly peacockShadow: THREE.Mesh;

  private mode: SceneMode = { kind: 'intro' };
  private modeElapsed = 0;
  private totalElapsed = 0;
  private particleEmitAccum = 0;
  private grassInTroughLevel = 0;
  private grainInDishLevel = 0;
  private bubbleMountedOnHorse = false;

  private frameId = 0;
  private disposed = false;
  private lastTimeMs = performance.now();

  private readonly onResizeBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;
  private readonly resizeObserver: ResizeObserver | null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.skyTex = createSkyBackdropTexture();
    this.underwaterTex = createUnderwaterBackdropTexture();
    this.skyFog = new THREE.Fog(0xdaf1ff, 26, 78);
    this.underwaterFog = new THREE.Fog(0x0b7cb8, 12, 34);
    this.scene.background = this.skyTex;
    this.scene.fog = this.skyFog;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    this.camera.position.set(0, 3.2, 8.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Mandatory RoomEnvironment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-Point Warm Pixar Storybook Sun + Bright Sky Hemisphere + Golden Rim Lighting
    const hemiLight = new THREE.HemisphereLight(0xc8ecff, 0x6ea854, 1.05);
    this.scene.add(hemiLight);

    const sunKey = new THREE.DirectionalLight(0xfff5dc, 1.72);
    sunKey.position.set(10, 16, 12);
    if (!this.isSoftwareGl) {
      sunKey.castShadow = true;
      sunKey.shadow.mapSize.set(1024, 1024);
      sunKey.shadow.camera.left = -14;
      sunKey.shadow.camera.right = 14;
      sunKey.shadow.camera.top = 14;
      sunKey.shadow.camera.bottom = -14;
      sunKey.shadow.bias = -0.0005;
      sunKey.shadow.normalBias = 0.02;
    }
    this.scene.add(sunKey);

    const rimLight = new THREE.DirectionalLight(0xd9f2ff, 0.68);
    rimLight.position.set(-9, 9, -10);
    this.scene.add(rimLight);

    // Procedural Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const grassTex = createGrassMeadowTexture(maxAniso);
    const woodTex = createWoodPlankTexture('#a46c3d', maxAniso);
    const zooSignTex = createZooSignTexture('ZOO', maxAniso);
    const saddlePadTex = createZooSaddlePadTexture(maxAniso);
    const featherTex = createPeacockFeatherTexture(maxAniso);
    const whaleSkinTex = createWhaleSkinTexture(maxAniso);
    const oceanBannerTex = createOceanBannerTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    // Environments
    this.env = createZooEnvironments({ grassTex, woodTex, zooSignTex, oceanBannerTex });
    this.scene.add(
      this.env.commonWorld,
      this.env.zooGateGroup,
      this.env.horseWorld,
      this.env.peacockWorld,
      this.env.whaleWorld,
      this.env.dolphinWorld,
    );

    // Hero 3D Characters
    this.bubble = createBubbleModel(maxAniso);
    this.mainHorse = createHorseModel(
      {
        coat: 0xb5531d,
        mane: 0x361a0e,
        muzzle: 0xe6b9ab,
        blaze: true,
        whiteSocks: true,
      },
      saddlePadTex,
      maxAniso,
    );
    this.peacock = createPeacockModel(featherTex, maxAniso);
    this.whale = createWhaleModel(whaleSkinTex);
    this.dolphinA = createDolphinModel(0x5b728e);
    this.dolphinB = createDolphinModel(0x6b829c);

    this.scene.add(
      this.bubble.root,
      this.mainHorse.root,
      this.peacock.root,
      this.whale.root,
      this.dolphinA.root,
      this.dolphinB.root,
    );

    // Lead rope mesh (visible during "牵马散步")
    this.leadRope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.55 }),
    );
    this.leadRope.visible = false;
    this.scene.add(this.leadRope);

    // Soft grounded contact shadows
    const makeShadowDisc = (radius: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(radius * 2, radius * 2),
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.52,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.032;
      this.scene.add(m);
      return m;
    };
    this.bubbleShadow = makeShadowDisc(0.55);
    this.horseShadow = makeShadowDisc(1.15);
    this.peacockShadow = makeShadowDisc(0.58);

    // Particles
    this.particles = new ZooParticleSystem();
    this.scene.add(this.particles.group);

    this.applySceneVisibility();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.onResizeBound = this.handleResize.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
    };
    this.onContextRestoredBound = () => {
      this.lastTimeMs = performance.now();
      this.scheduleNextFrame();
    };

    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    } else {
      this.resizeObserver = null;
    }

    this.lastTimeMs = performance.now();
    this.tick();
  }

  public setMode(nextMode: SceneMode): void {
    this.mode = nextMode;
    this.modeElapsed = 0;
    this.particleEmitAccum = 0;

    // Reset food mounds only when returning to idle after reset or changing animals
    if (nextMode.kind === 'intro' || nextMode.kind === 'select') {
      this.grassInTroughLevel = 0;
      this.grainInDishLevel = 0;
    }

    // Unmount Bubble if previously mounted on horse
    if (this.bubbleMountedOnHorse && !(nextMode.kind === 'animal_success' && nextMode.animal === 'horse')) {
      this.unmountBubbleFromHorse();
    }

    this.particles.clear();
    this.applySceneVisibility();
  }

  public resetAnimalProps(): void {
    this.grassInTroughLevel = 0;
    this.grainInDishLevel = 0;
    this.env.troughGrassMound.visible = false;
    this.env.grainDishMound.visible = false;
    this.particles.clear();
  }

  private mountBubbleOnHorse(): void {
    if (this.bubbleMountedOnHorse) return;
    this.bubbleMountedOnHorse = true;
    this.mainHorse.saddleSeatAnchor.add(this.bubble.root);
    this.bubble.root.position.set(0, -0.44, -0.02);
    this.bubble.root.rotation.set(0, 0, 0);
    this.bubble.setOutfit('equestrian');
    this.bubble.setExpression('excited');
    this.bubble.setProp('none');
    this.bubbleShadow.visible = false;
  }

  private unmountBubbleFromHorse(): void {
    if (!this.bubbleMountedOnHorse) return;
    this.bubbleMountedOnHorse = false;
    this.scene.add(this.bubble.root);
    this.bubble.root.position.set(0, 0, 0);
    this.bubble.root.rotation.set(0, 0, 0);
    this.bubble.setOutfit('safari');
    this.bubble.setExpression('smile');
    this.bubble.setProp('none');
    this.bubbleShadow.visible = true;
  }

  private applySceneVisibility(): void {
    const m = this.mode;
    const isIntroOrSelect = m.kind === 'intro' || m.kind === 'select';
    const isHorse = !isIntroOrSelect && m.animal === 'horse';
    const isPeacock = !isIntroOrSelect && m.animal === 'peacock';
    const isWhale = !isIntroOrSelect && m.animal === 'whale';
    const isDolphin = !isIntroOrSelect && m.animal === 'dolphin';

    this.scene.background = isWhale ? this.underwaterTex : this.skyTex;
    this.scene.fog = isWhale ? this.underwaterFog : this.skyFog;

    this.env.commonWorld.visible = isIntroOrSelect || isHorse || isPeacock;
    this.env.zooGateGroup.visible = isIntroOrSelect;
    this.env.horseWorld.visible = isHorse;
    this.env.peacockWorld.visible = isPeacock;
    this.env.whaleWorld.visible = isWhale;
    this.env.dolphinWorld.visible = isDolphin;

    this.mainHorse.root.visible = isIntroOrSelect || isHorse;
    this.horseShadow.visible = isIntroOrSelect || isHorse;

    this.peacock.root.visible = isIntroOrSelect || isPeacock;
    this.peacockShadow.visible = isIntroOrSelect || isPeacock;

    this.whale.root.visible = isWhale;
    this.dolphinA.root.visible = isDolphin;
    this.dolphinB.root.visible = isDolphin;

    this.leadRope.visible = false;

    // Default resets before animation frame refines them
    this.mainHorse.setEyesClosed(false);
    this.peacock.setBlink(false);
    this.bubble.setProp('none');

    if (m.kind === 'animal_success' && m.animal === 'horse') {
      this.mainHorse.setTackVisible(true);
      this.mountBubbleOnHorse();
    } else {
      this.unmountBubbleFromHorse();
      this.bubble.setOutfit(isWhale || isDolphin ? 'wetsuit' : 'safari');
      this.bubble.setExpression(m.kind === 'animal_failure' ? 'thinking' : 'smile');
      this.bubbleShadow.visible = !isWhale;
      this.bubbleShadow.position.y = isDolphin ? 0.495 : 0.032;
      // Show subtle bridle/tack when walking on reins, or clean natural horse in meadow
      this.mainHorse.setTackVisible(m.kind === 'animal_action' && m.animal === 'horse' && m.action === 'walk');
    }

    // Reset prairie scroll offset when not walking/galloping
    if (!(isHorse && (m.kind === 'animal_success' || (m.kind === 'animal_action' && m.action === 'walk')))) {
      this.env.prairieScrollGroup.position.x = 0;
    }
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private animateHorseGait(
    horse: HorseRig,
    t: number,
    style: 'idle' | 'walk' | 'gallop',
    phaseOffset = 0,
  ): void {
    const ph = t + phaseOffset;
    if (style === 'idle') {
      horse.bodyPivot.position.y = 1.12 + Math.sin(ph * 2.1) * 0.015;
      horse.bodyPivot.rotation.x = 0;
      horse.legs.frontLeft.upper.rotation.x = 0;
      horse.legs.frontLeft.lower.rotation.x = 0;
      horse.legs.frontRight.upper.rotation.x = 0;
      horse.legs.frontRight.lower.rotation.x = 0;
      horse.legs.backLeft.upper.rotation.x = 0;
      horse.legs.backLeft.lower.rotation.x = 0;
      horse.legs.backRight.upper.rotation.x = 0;
      horse.legs.backRight.lower.rotation.x = 0;
      horse.tailPivot.rotation.z = Math.sin(ph * 2.4) * 0.16;
      horse.tailPivot.rotation.x = 0;
      horse.leftEar.rotation.x = Math.sin(ph * 1.9) * 0.12;
      horse.rightEar.rotation.x = Math.cos(ph * 1.6) * 0.12;
      for (let i = 0; i < horse.maneTufts.length; i++) {
        horse.maneTufts[i].rotation.z = -0.38 + Math.sin(ph * 2.2 + i * 0.5) * 0.05;
      }
      return;
    }

    if (style === 'walk') {
      const w = ph * 5.2;
      horse.bodyPivot.position.y = 1.12 + Math.abs(Math.sin(w)) * 0.045;
      horse.bodyPivot.rotation.x = Math.sin(w) * 0.03;

      const setWalkLeg = (leg: HorseRig['legs']['frontLeft'], offset: number) => {
        const s = Math.sin(w + offset);
        leg.upper.rotation.x = s * 0.42;
        leg.lower.rotation.x = Math.max(0, -Math.cos(w + offset)) * 0.45;
      };
      setWalkLeg(horse.legs.frontLeft, 0);
      setWalkLeg(horse.legs.backRight, 0.4);
      setWalkLeg(horse.legs.frontRight, Math.PI);
      setWalkLeg(horse.legs.backLeft, Math.PI + 0.4);

      horse.neckPivot.rotation.x = Math.sin(w) * 0.06;
      horse.tailPivot.rotation.z = Math.sin(w * 0.8) * 0.2;
      horse.tailPivot.rotation.x = 0.12;
      return;
    }

    // Full joyful 4-beat prairie gallop!
    const g = ph * 10.5;
    horse.bodyPivot.position.y = 1.16 + Math.sin(g) * 0.13;
    horse.bodyPivot.rotation.x = Math.cos(g) * 0.11;

    // Front pair reaches forward, hind pair pushes dynamically
    const fl = Math.sin(g);
    const fr = Math.sin(g - 0.55);
    const bl = Math.sin(g + Math.PI - 0.35);
    const br = Math.sin(g + Math.PI - 0.9);

    horse.legs.frontLeft.upper.rotation.x = fl * 0.82;
    horse.legs.frontLeft.lower.rotation.x = Math.max(0, -Math.cos(g)) * 0.95;

    horse.legs.frontRight.upper.rotation.x = fr * 0.82;
    horse.legs.frontRight.lower.rotation.x = Math.max(0, -Math.cos(g - 0.55)) * 0.95;

    horse.legs.backLeft.upper.rotation.x = bl * 0.78;
    horse.legs.backLeft.lower.rotation.x = -Math.max(0, Math.cos(g + Math.PI - 0.35)) * 0.65;

    horse.legs.backRight.upper.rotation.x = br * 0.78;
    horse.legs.backRight.lower.rotation.x = -Math.max(0, Math.cos(g + Math.PI - 0.9)) * 0.65;

    // Flowing wind-swept neck, mane, and tail!
    horse.neckPivot.rotation.x = 0.08 + Math.sin(g - 0.4) * 0.11;
    horse.headPivot.rotation.x = -0.08 + Math.cos(g) * 0.06;
    horse.tailPivot.rotation.x = 0.72 + Math.sin(g * 1.4) * 0.15;
    horse.tailPivot.rotation.z = Math.sin(g * 0.7) * 0.16;
    horse.leftEar.rotation.x = 0.14 + Math.sin(g * 0.5) * 0.06;
    horse.rightEar.rotation.x = 0.14 - Math.sin(g * 0.5) * 0.06;

    for (let i = 0; i < horse.maneTufts.length; i++) {
      horse.maneTufts[i].rotation.x = -1.25 + Math.sin(g * 1.3 + i * 0.6) * 0.24;
      horse.maneTufts[i].rotation.z = -0.45 + Math.cos(g * 1.1 + i * 0.5) * 0.18;
    }
  }

  private resetBubblePose(): void {
    this.bubble.bodyPivot.position.set(0, 0, 0);
    this.bubble.bodyPivot.rotation.set(0, 0, 0);
    this.bubble.headGroup.rotation.set(0, 0, 0);
    this.bubble.leftArm.rotation.set(0, 0, 0.12);
    this.bubble.rightArm.rotation.set(0, 0, -0.12);
    this.bubble.leftLeg.rotation.set(0, 0, 0);
    this.bubble.rightLeg.rotation.set(0, 0, 0);
    this.bubble.leftBraid.rotation.set(0, 0, 0);
    this.bubble.rightBraid.rotation.set(0, 0, 0);
  }

  private updateScene(dt: number): void {
    this.totalElapsed += dt;
    this.modeElapsed += dt;
    const t = this.totalElapsed;
    const mt = this.modeElapsed;

    // Drift fluffy clouds gently across sky
    for (let i = 0; i < this.env.clouds.length; i++) {
      const c = this.env.clouds[i];
      c.position.x += dt * (0.28 + (i % 3) * 0.12);
      if (c.position.x > 36) c.position.x = -36;
    }

    const m = this.mode;

    // =========================================================================
    // 1. INTRO & ANIMAL SELECT HUB SCENE
    // =========================================================================
    if (m.kind === 'intro' || m.kind === 'select') {
      this.resetBubblePose();
      this.bubble.root.position.set(0, 0, 0.4);
      this.bubble.root.rotation.y = 0;
      this.bubble.bodyPivot.position.y = Math.sin(t * 3.2) * 0.025;
      // Bubble waves enthusiastically!
      this.bubble.rightArm.rotation.z = -2.4 + Math.sin(t * 6.5) * 0.35;
      this.bubble.leftArm.rotation.z = 0.25;
      this.bubble.headGroup.rotation.z = Math.sin(t * 2.2) * 0.06;

      // Horse stands gently on the left
      this.mainHorse.root.position.set(-2.35, 0, -0.6);
      this.mainHorse.root.rotation.y = 0.65;
      this.mainHorse.neckPivot.rotation.set(Math.sin(t * 1.4) * 0.05, 0, 0);
      this.mainHorse.headPivot.rotation.set(0, 0, 0);
      this.mainHorse.jawPivot.rotation.x = 0;
      this.animateHorseGait(this.mainHorse, t, 'idle');

      // Peacock stands gracefully on the right with subtle partial flourish
      this.peacock.root.position.set(2.15, 0, -0.4);
      this.peacock.root.rotation.y = -0.65;
      this.peacock.bodyPivot.position.y = 0.62 + Math.sin(t * 2.5) * 0.015;
      this.peacock.neckPivot.rotation.set(0, 0, Math.sin(t * 1.8) * 0.06);
      this.peacock.headPivot.rotation.set(0, Math.sin(t * 1.5) * 0.15, 0);
      this.peacock.setFanOpenAmount(0.18 + Math.sin(t * 1.1) * 0.06, t);

      if (m.kind === 'intro') {
        const sweep = Math.min(1, mt / 4.5);
        const eased = 1 - Math.pow(1 - sweep, 3);
        _camTargetPos.set(
          Math.sin(t * 0.28) * 1.2,
          THREE.MathUtils.lerp(4.8, 2.2, eased),
          THREE.MathUtils.lerp(11.8, 6.4, eased),
        );
        _camTargetLook.set(0, 1.45, -0.4);
      } else {
        _camTargetPos.set(Math.sin(t * 0.25) * 0.8, 2.35, 7.2);
        _camTargetLook.set(0, 1.35, -0.4);
      }
    }

    // =========================================================================
    // 2. HORSE PARADISE SCENES
    // =========================================================================
    else if (m.animal === 'horse') {
      // Background herd behavior
      const herdGalloping = m.kind === 'animal_success';
      for (const h of this.env.herdHorses) {
        if (herdGalloping) {
          // Herd gallops joyfully alongside Bubble across the sunny prairie!
          const cycleX = ((mt * 4.6 * h.speedFactor + h.baseOffset.x + 18) % 34) - 17;
          h.rig.root.position.set(cycleX, 0, h.baseOffset.z - 0.8);
          h.rig.root.rotation.y = Math.PI / 2; // Running to +X alongside Bubble!
          this.animateHorseGait(h.rig, t * h.speedFactor, 'gallop', h.phase);
        } else {
          // Grazing calmly in background pasture
          h.rig.root.position.copy(h.baseOffset);
          h.rig.root.rotation.y = h.phase > 2 ? 0.8 : -0.8;
          this.animateHorseGait(h.rig, t, 'idle', h.phase);
          h.rig.neckPivot.rotation.x = 0.52 + Math.sin(t * 1.8 + h.phase) * 0.14;
        }
      }

      // Grass mound in trough smoothly displays if fed
      if (this.grassInTroughLevel > 0.01) {
        this.env.troughGrassMound.visible = true;
        this.env.troughGrassMound.scale.set(
          1.15,
          0.18 + this.grassInTroughLevel * 0.42,
          0.65,
        );
      }

      if (m.kind === 'animal_idle') {
        this.resetBubblePose();
        this.bubble.root.position.set(-1.35, 0, 0.35);
        this.bubble.root.rotation.y = 0.95;
        this.bubble.bodyPivot.position.y = Math.sin(t * 2.8) * 0.018;

        this.mainHorse.root.position.set(1.05, 0, -0.15);
        this.mainHorse.root.rotation.y = -1.05;
        this.mainHorse.neckPivot.rotation.set(Math.sin(t * 1.3) * 0.04, 0, 0);
        this.mainHorse.headPivot.rotation.set(0, Math.sin(t * 0.9) * 0.08, 0);
        this.mainHorse.jawPivot.rotation.x = 0;
        this.animateHorseGait(this.mainHorse, t, 'idle');

        _camTargetPos.set(0.0, 2.25, 5.75);
        _camTargetLook.set(0.0, 1.15, 0.1);
      }

      // --- ACTION 1: 喂草料 (Feed Grass into Dedicated Trough) ---
      else if (m.kind === 'animal_action' && m.action === 'feed') {
        this.resetBubblePose();
        this.bubble.setProp('grassBasket');
        this.bubble.setExpression('smile');

        // Phase 0..1.1s: Bubble walks up to feeding trough with grass basket and pours grass
        // Phase 1.1..3.6s: Horse lowers head into trough, chews happily, wiggles ears & tail!
        const walkProgress = Math.min(1, mt / 0.95);
        this.bubble.root.position.set(
          THREE.MathUtils.lerp(-1.55, -0.62, walkProgress),
          0,
          THREE.MathUtils.lerp(0.35, 1.15, walkProgress),
        );
        this.bubble.root.rotation.y = 1.25;

        if (mt < 0.95) {
          const w = mt * 8;
          this.bubble.leftLeg.rotation.x = Math.sin(w) * 0.4;
          this.bubble.rightLeg.rotation.x = -Math.sin(w) * 0.4;
          this.bubble.rightArm.rotation.x = -0.65;
        } else if (mt < 1.55) {
          // Pouring fresh green grass into trough
          const pour = (mt - 0.95) / 0.6;
          this.grassInTroughLevel = Math.max(this.grassInTroughLevel, pour);
          this.bubble.rightArm.rotation.x = -1.05 - Math.sin(pour * Math.PI) * 0.35;
          this.bubble.rightArm.rotation.z = -0.35;
        } else {
          // Bubble watches happily and smiles wide!
          this.grassInTroughLevel = 1;
          this.bubble.setProp('none');
          this.bubble.setExpression('excited');
          this.bubble.bodyPivot.position.y = Math.abs(Math.sin(mt * 5.2)) * 0.05;
          this.bubble.leftArm.rotation.z = 0.55 + Math.sin(mt * 6) * 0.15;
          this.bubble.rightArm.rotation.z = -0.55 - Math.sin(mt * 6) * 0.15;
        }

        // Horse stands right by trough, lowers head to eat & chews happily!
        this.mainHorse.root.position.set(1.05, 0, 0.35);
        this.mainHorse.root.rotation.y = -0.78;
        this.animateHorseGait(this.mainHorse, t, 'idle');

        const eatFactor = THREE.MathUtils.smoothstep(mt, 1.05, 1.65);
        this.mainHorse.neckPivot.rotation.x = eatFactor * 0.72 + Math.sin(mt * 6.5) * 0.05 * eatFactor;
        this.mainHorse.headPivot.rotation.x = eatFactor * 0.18;
        // Chewing jaw + wagging ears & happy swishing tail
        this.mainHorse.jawPivot.rotation.x = eatFactor * (0.14 + Math.sin(mt * 14) * 0.14);
        this.mainHorse.leftEar.rotation.x = Math.sin(mt * 8) * 0.25 * eatFactor;
        this.mainHorse.rightEar.rotation.x = -Math.sin(mt * 8) * 0.25 * eatFactor;
        this.mainHorse.tailPivot.rotation.z = Math.sin(mt * 7.2) * 0.38;

        this.particleEmitAccum += dt;
        if (mt > 1.3 && this.particleEmitAccum > 0.24) {
          this.particleEmitAccum = 0;
          this.particles.spawn('heart', 0.3 + (Math.random() - 0.5) * 0.6, 1.35, 1.0, 0, 0.65, 0, 1.3);
        }

        _camTargetPos.set(-0.2, 2.05, 4.95);
        _camTargetLook.set(0.3, 1.05, 0.85);
      }

      // --- ACTION 2: 梳理鬃毛 (Brush Mane & Neck with Dedicated Horse Brush) ---
      else if (m.kind === 'animal_action' && m.action === 'brush') {
        this.resetBubblePose();
        this.bubble.setProp('horseBrush');
        this.bubble.setExpression('smile');

        this.mainHorse.root.position.set(0.65, 0, 0.0);
        this.mainHorse.root.rotation.y = -1.2;
        this.animateHorseGait(this.mainHorse, t, 'idle');
        // Horse closes eyes comfortably & lowers head slightly in bliss, swishing tail gently
        this.mainHorse.setEyesClosed(mt > 0.45);
        this.mainHorse.neckPivot.rotation.x = 0.26 + Math.sin(mt * 2.6) * 0.04;
        this.mainHorse.headPivot.rotation.z = Math.sin(mt * 2.2) * 0.06;
        this.mainHorse.jawPivot.rotation.x = 0;
        this.mainHorse.tailPivot.rotation.z = Math.sin(mt * 5.2) * 0.34;

        // Bubble stands close beside the horse's neck brushing smoothly
        this.bubble.root.position.set(-0.42, 0, 0.52);
        this.bubble.root.rotation.y = 1.1;
        this.bubble.rightArm.rotation.x = -1.25 + Math.sin(mt * 6.4) * 0.42;
        this.bubble.rightArm.rotation.z = -0.3 + Math.cos(mt * 6.4) * 0.2;
        // Left hand gently pats the horse's neck!
        this.bubble.leftArm.rotation.x = -0.85 + Math.sin(mt * 4.2) * 0.15;
        this.bubble.headGroup.rotation.z = Math.sin(mt * 3) * 0.08;

        this.particleEmitAccum += dt;
        if (this.particleEmitAccum > 0.16) {
          this.particleEmitAccum = 0;
          this.particles.spawn(
            Math.random() > 0.4 ? 'sparkle' : 'heart',
            0.25 + (Math.random() - 0.5) * 0.5,
            1.55 + (Math.random() - 0.5) * 0.35,
            0.25,
            (Math.random() - 0.5) * 0.2,
            0.65,
            0,
            1.2,
          );
        }

        _camTargetPos.set(-0.35, 1.95, 4.1);
        _camTargetLook.set(0.2, 1.32, 0.2);
      }

      // --- ACTION 3: 牵马散步 (Lead Horse on Reins across Sunny Green Lawn, Camera Tracking!) ---
      else if (m.kind === 'animal_action' && m.action === 'walk') {
        this.resetBubblePose();
        this.bubble.setProp('none');
        this.bubble.setExpression('excited');

        // Both Bubble and Horse walk steadily from left (-2.8) to right (+3.4) across the green lawn!
        const walkX = -2.6 + mt * 1.45;
        this.bubble.root.position.set(walkX + 1.45, 0, 0.45);
        this.bubble.root.rotation.y = Math.PI / 2;

        // Bubble natural happy walk cycle + holding rein behind with left arm
        const bw = mt * 6.8;
        this.bubble.leftLeg.rotation.x = Math.sin(bw) * 0.48;
        this.bubble.rightLeg.rotation.x = -Math.sin(bw) * 0.48;
        this.bubble.rightArm.rotation.x = -Math.sin(bw) * 0.38;
        this.bubble.leftArm.rotation.x = 0.62; // Holding rein reaching back to horse
        this.bubble.leftArm.rotation.z = 0.2;
        this.bubble.bodyPivot.position.y = Math.abs(Math.sin(bw)) * 0.04;
        this.bubble.headGroup.rotation.y = -0.35 + Math.sin(mt * 2.2) * 0.14; // Glancing back warmly at horse

        // Horse follows naturally beside/behind Bubble
        this.mainHorse.root.position.set(walkX - 0.25, 0, 0.05);
        this.mainHorse.root.rotation.y = Math.PI / 2;
        this.animateHorseGait(this.mainHorse, t, 'walk');

        // Position leather lead rein between Bubble's left hand and Horse's muzzle!
        _tmpVecA.set(walkX + 1.2, 0.72, 0.35);
        _tmpVecB.set(walkX + 0.65, 1.65, 0.05);
        const dist = _tmpVecA.distanceTo(_tmpVecB);
        this.leadRope.visible = true;
        this.leadRope.position.copy(_tmpVecA).add(_tmpVecB).multiplyScalar(0.5);
        this.leadRope.scale.set(1, dist, 1);
        this.leadRope.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          _tmpVecB.clone().sub(_tmpVecA).normalize(),
        );

        this.particleEmitAccum += dt;
        if (this.particleEmitAccum > 0.32) {
          this.particleEmitAccum = 0;
          this.particles.spawn('heart', walkX + 0.6, 1.85, 0.3, 0.2, 0.55, 0, 1.3);
        }

        // Camera smoothly tracks Bubble & Horse across the meadow with trees, flowers, fence & herd behind!
        _camTargetPos.set(walkX + 0.7, 2.15, 5.4);
        _camTargetLook.set(walkX + 0.55, 1.22, 0.15);
      }

      // --- SUCCESS SCENE: bubble_riding_horse (泡泡骑着马儿在草原上快乐奔跑!) ---
      else if (m.kind === 'animal_success') {
        // Endless sunlit meadow scrolling smoothly beneath the galloping horses!
        this.env.prairieScrollGroup.position.x = -((mt * 5.6) % 9.6);

        // Main brown stallion galloping energetically toward +X
        this.mainHorse.root.position.set(Math.sin(mt * 0.8) * 0.55, 0, 0.45);
        this.mainHorse.root.rotation.y = Math.PI / 2;
        this.animateHorseGait(this.mainHorse, t, 'gallop');

        // Bubble seated in professional equestrian gear, riding smoothly with the horse's rhythm!
        this.resetBubblePose();
        this.bubble.setOutfit('equestrian');
        this.bubble.setExpression('excited');
        // Seated equestrian posture: legs straddling saddle into stirrups, hands holding reins forward!
        this.bubble.leftLeg.rotation.set(-0.32, 0, -0.34);
        this.bubble.rightLeg.rotation.set(-0.32, 0, 0.34);
        this.bubble.leftArm.rotation.set(-0.85 + Math.sin(t * 10.5) * 0.08, 0, 0.12);
        this.bubble.rightArm.rotation.set(-0.85 + Math.sin(t * 10.5) * 0.08, 0, -0.12);
        // Gentle equestrian posting motion + braids fluttering in the prairie wind!
        this.bubble.bodyPivot.position.y = Math.abs(Math.sin(t * 10.5)) * 0.04;
        this.bubble.bodyPivot.rotation.x = 0.12 + Math.cos(t * 10.5) * 0.05;
        this.bubble.leftBraid.rotation.x = 0.85 + Math.sin(t * 14) * 0.22;
        this.bubble.rightBraid.rotation.x = 0.85 + Math.cos(t * 14) * 0.22;
        this.bubble.headGroup.rotation.y = Math.sin(mt * 0.9) * 0.16;

        // Celebration twinkling stars & sunlit hoof dust sparkles!
        this.particleEmitAccum += dt;
        if (this.particleEmitAccum > 0.11) {
          this.particleEmitAccum = 0;
          const hx = this.mainHorse.root.position.x;
          this.particles.spawn('dust', hx - 0.55, 0.14, 0.45 + (Math.random() - 0.5) * 0.5, -2.8, 0.55, 0, 0.85);
          this.particles.spawn(
            'star',
            hx + (Math.random() - 0.5) * 5.2,
            1.6 + Math.random() * 2.2,
            -1.2 + Math.random() * 2.6,
            -0.6,
            0.55,
            0,
            1.6,
          );
        }

        // Dynamic Cinematic Camera Choreography:
        // 0..3.2s: Energetic side tracking shot showcasing Bubble's equestrian helmet, navy blazer & ZOO saddle pad
        // 3.2..6.5s: Smooth 3/4 heroic front-side angle
        // 6.5s+: Slowly pulls back into a sweeping grand wide shot showing Bubble + colorful herd galloping across the prairie!
        if (mt < 3.2) {
          _camTargetPos.set(this.mainHorse.root.position.x + 0.5, 2.05, 4.75);
          _camTargetLook.set(this.mainHorse.root.position.x + 0.2, 1.55, 0.35);
        } else if (mt < 6.4) {
          const p = (mt - 3.2) / 3.2;
          _camTargetPos.set(
            THREE.MathUtils.lerp(0.6, 4.1, p),
            THREE.MathUtils.lerp(2.05, 2.45, p),
            THREE.MathUtils.lerp(4.75, 5.3, p),
          );
          _camTargetLook.set(0.1, 1.45, -0.3);
        } else {
          const pull = Math.min(1, (mt - 6.4) / 4.2);
          _camTargetPos.set(
            THREE.MathUtils.lerp(4.1, 1.8, pull),
            THREE.MathUtils.lerp(2.45, 4.1, pull),
            THREE.MathUtils.lerp(5.3, 11.4, pull),
          );
          _camTargetLook.set(0.0, 1.45, -1.6);
        }
      }

      // --- FAILURE SCENE: horse_failure (Gentle friendly horse + thinking Bubble) ---
      else if (m.kind === 'animal_failure') {
        this.resetBubblePose();
        this.bubble.setExpression('thinking');
        this.bubble.root.position.set(-1.35, 0, 0.45);
        this.bubble.root.rotation.y = 0.55;
        // Cute thinking pose: right hand raised near chin, slight head tilt
        this.bubble.rightArm.rotation.set(-1.55, 0, 0.42);
        this.bubble.headGroup.rotation.z = 0.16 + Math.sin(t * 1.8) * 0.04;
        this.bubble.thoughtBubble.position.y = 0.56 + Math.sin(t * 3.0) * 0.04;

        // Horse remains calm, gentle, and friendly
        this.mainHorse.root.position.set(1.1, 0, -0.1);
        this.mainHorse.root.rotation.y = -0.95;
        this.mainHorse.neckPivot.rotation.set(0.06 + Math.sin(t * 1.2) * 0.04, 0, 0);
        this.mainHorse.headPivot.rotation.set(0, Math.sin(t * 0.9) * 0.1, 0);
        this.mainHorse.jawPivot.rotation.x = 0;
        this.animateHorseGait(this.mainHorse, t, 'idle');

        _camTargetPos.set(-0.1, 2.15, 5.5);
        _camTargetLook.set(0.0, 1.15, 0.1);
      }
    }

    // =========================================================================
    // 3. PEACOCK GARDEN SCENES
    // =========================================================================
    else if (m.animal === 'peacock') {
      // Grain mound in dedicated feeding area
      if (this.grainInDishLevel > 0.01) {
        this.env.grainDishMound.visible = true;
        this.env.grainDishMound.scale.set(1, 0.25 + this.grainInDishLevel * 0.85, 1);
      }

      if (m.kind === 'animal_idle') {
        this.resetBubblePose();
        this.bubble.root.position.set(-1.15, 0, 0.35);
        this.bubble.root.rotation.y = 0.95;
        this.bubble.bodyPivot.position.y = Math.sin(t * 2.8) * 0.018;

        this.peacock.root.position.set(0.95, 0, 0.15);
        this.peacock.root.rotation.y = -0.95;
        this.peacock.bodyPivot.position.y = 0.62 + Math.sin(t * 2.4) * 0.014;
        this.peacock.bodyPivot.rotation.set(0, 0, 0);
        this.peacock.neckPivot.rotation.set(Math.sin(t * 1.8) * 0.05, 0, 0);
        this.peacock.headPivot.rotation.set(0, Math.sin(t * 1.2) * 0.12, 0);
        this.peacock.leftLeg.rotation.x = 0;
        this.peacock.rightLeg.rotation.x = 0;
        this.peacock.leftWing.rotation.z = 0;
        this.peacock.rightWing.rotation.z = 0;
        this.peacock.setFanOpenAmount(0, t);
        this.peacock.setBlink(Math.sin(t * 0.9) > 0.96);

        _camTargetPos.set(0, 1.9, 4.9);
        _camTargetLook.set(0, 0.95, 0.15);
      }

      // --- ACTION 1: 抚摸脑袋 (Bubble slowly approaches & gently pets Peacock's head) ---
      else if (m.kind === 'animal_action' && m.action === 'touch') {
        this.resetBubblePose();
        this.bubble.setExpression('smile');

        const approach = Math.min(1, mt / 0.9);
        this.bubble.root.position.set(
          THREE.MathUtils.lerp(-1.2, -0.18, approach),
          0,
          THREE.MathUtils.lerp(0.35, 0.25, approach),
        );
        this.bubble.root.rotation.y = 1.35;

        if (mt < 0.9) {
          const w = mt * 7;
          this.bubble.leftLeg.rotation.x = Math.sin(w) * 0.35;
          this.bubble.rightLeg.rotation.x = -Math.sin(w) * 0.35;
        } else {
          // Gentle loving petting stroke above Peacock's crown
          this.bubble.rightArm.rotation.x = -1.1 + Math.sin((mt - 0.9) * 5.2) * 0.18;
          this.bubble.rightArm.rotation.z = -0.25;
          this.bubble.headGroup.rotation.z = 0.08;
        }

        // Peacock stands calmly and gently blinks & sways its head affectionately!
        this.peacock.root.position.set(0.65, 0, 0.15);
        this.peacock.root.rotation.y = -1.35;
        this.peacock.bodyPivot.position.y = 0.62 + Math.sin(t * 2.5) * 0.012;
        this.peacock.bodyPivot.rotation.set(0, 0, 0);
        this.peacock.neckPivot.rotation.set(0.08, 0, Math.sin(mt * 3.8) * 0.14);
        this.peacock.headPivot.rotation.set(0.05, Math.sin(mt * 4.2) * 0.16, Math.sin(mt * 3.8) * 0.1);
        this.peacock.setBlink(mt > 0.95 && Math.sin(mt * 4.6) > 0.2);
        this.peacock.setFanOpenAmount(0.06, t);

        this.particleEmitAccum += dt;
        if (mt > 0.95 && this.particleEmitAccum > 0.22) {
          this.particleEmitAccum = 0;
          this.particles.spawn('heart', 0.45 + (Math.random() - 0.5) * 0.35, 1.45, 0.2, 0, 0.55, 0, 1.25);
        }

        _camTargetPos.set(0.15, 1.65, 3.65);
        _camTargetLook.set(0.25, 1.05, 0.2);
      }

      // --- ACTION 2: 喂食谷物 (Bubble pours grain into feeding dish, Peacock walks over & pecks) ---
      else if (m.kind === 'animal_action' && m.action === 'feed') {
        this.resetBubblePose();
        this.bubble.setProp('grainBasket');
        this.bubble.setExpression('smile');

        if (mt < 0.95) {
          const p = mt / 0.95;
          this.bubble.root.position.set(THREE.MathUtils.lerp(-1.15, -0.68, p), 0, THREE.MathUtils.lerp(0.35, 0.92, p));
          this.bubble.root.rotation.y = 1.25;
          this.bubble.rightArm.rotation.x = -0.95 - Math.sin(p * Math.PI) * 0.35;
          this.grainInDishLevel = Math.max(this.grainInDishLevel, p);
        } else {
          // Bubble steps slightly back and watches happily
          this.grainInDishLevel = 1;
          this.bubble.setProp('none');
          this.bubble.setExpression('excited');
          this.bubble.root.position.set(-0.92, 0, 0.82);
          this.bubble.root.rotation.y = 1.15;
          this.bubble.bodyPivot.position.y = Math.sin(mt * 4) * 0.02;
        }

        // Peacock calmly walks to the dedicated feeding area and pecks joyfully!
        const walkP = THREE.MathUtils.smoothstep(mt, 0.45, 1.45);
        this.peacock.root.position.set(
          THREE.MathUtils.lerp(1.05, 0.48, walkP),
          0,
          THREE.MathUtils.lerp(0.15, 0.98, walkP),
        );
        this.peacock.root.rotation.y = -1.25;

        if (mt < 1.45) {
          const pw = mt * 7.5;
          this.peacock.leftLeg.rotation.x = Math.sin(pw) * 0.35 * walkP;
          this.peacock.rightLeg.rotation.x = -Math.sin(pw) * 0.35 * walkP;
          this.peacock.neckPivot.rotation.x = 0.2;
        } else {
          // Cheerful grain pecking animation!
          this.peacock.leftLeg.rotation.x = 0;
          this.peacock.rightLeg.rotation.x = 0;
          const peckCycle = Math.abs(Math.sin((mt - 1.45) * 6.8));
          this.peacock.bodyPivot.rotation.x = 0.22 + peckCycle * 0.25;
          this.peacock.neckPivot.rotation.x = 0.45 + peckCycle * 0.62;
          this.peacock.headPivot.rotation.x = 0.25;
        }
        this.peacock.setFanOpenAmount(0.04, t);

        this.particleEmitAccum += dt;
        if (mt > 1.45 && this.particleEmitAccum > 0.28) {
          this.particleEmitAccum = 0;
          this.particles.spawn('sparkle', 0.1 + (Math.random() - 0.5) * 0.35, 0.45, 1.0, 0, 0.65, 0, 1.0);
        }

        _camTargetPos.set(-0.15, 1.78, 4.15);
        _camTargetLook.set(-0.05, 0.72, 0.85);
      }

      // --- ACTION 3: 播放音乐 (Bubble plays cute music player, Peacock sways & dances, Bubble claps!) ---
      else if (m.kind === 'animal_action' && m.action === 'music') {
        this.resetBubblePose();
        this.bubble.setExpression('excited');
        this.bubble.root.position.set(-1.1, 0, 0.42);
        this.bubble.root.rotation.y = 0.95;

        if (mt < 0.85) {
          // Bubble brings out the cute colorful music player
          this.bubble.setProp('musicPlayer');
          this.bubble.rightArm.rotation.x = -1.1;
          this.bubble.rightArm.rotation.z = -0.25;
        } else {
          // Music plays! Bubble claps joyfully to the beat!
          this.bubble.setProp('musicPlayer');
          const clap = Math.sin((mt - 0.85) * 9.5);
          this.bubble.leftArm.rotation.x = -1.15;
          this.bubble.leftArm.rotation.z = -0.35 + clap * 0.25;
          this.bubble.rightArm.rotation.x = -1.15;
          this.bubble.rightArm.rotation.z = 0.35 - clap * 0.25;
          this.bubble.bodyPivot.position.y = Math.abs(Math.sin(mt * 5.2)) * 0.06;
          this.bubble.headGroup.rotation.z = Math.sin(mt * 5.2) * 0.12;
        }

        // Peacock dances happily: sways left-right, bobs & gently twirls!
        const dance = Math.max(0, mt - 0.35);
        this.peacock.root.position.set(0.85 + Math.sin(dance * 3.8) * 0.28, 0, 0.15);
        this.peacock.root.rotation.y = -0.95 + Math.sin(dance * 2.4) * 0.85;
        this.peacock.bodyPivot.position.y = 0.62 + Math.abs(Math.sin(dance * 7.6)) * 0.08;
        this.peacock.bodyPivot.rotation.z = Math.sin(dance * 3.8) * 0.18;
        this.peacock.neckPivot.rotation.set(0, 0, Math.sin(dance * 5.2) * 0.22);
        this.peacock.leftWing.rotation.z = 0.22 + Math.abs(Math.sin(dance * 7.6)) * 0.28;
        this.peacock.rightWing.rotation.z = -0.22 - Math.abs(Math.sin(dance * 7.6)) * 0.28;
        this.peacock.setFanOpenAmount(0.22 + Math.abs(Math.sin(dance * 3.8)) * 0.12, t);

        // Colorful floating musical notes!
        this.particleEmitAccum += dt;
        if (this.particleEmitAccum > 0.16) {
          this.particleEmitAccum = 0;
          this.particles.spawn(
            'note',
            -0.5 + (Math.random() - 0.5) * 1.4,
            1.15 + Math.random() * 0.4,
            0.35,
            (Math.random() - 0.5) * 0.35,
            0.85,
            0,
            1.6,
          );
        }

        _camTargetPos.set(-0.05, 1.88, 4.65);
        _camTargetLook.set(0.05, 1.0, 0.22);
      }

      // --- SUCCESS SCENE: peacock_tail_display (Magnificent Iridescent Tail Fan + Push-In Camera!) ---
      else if (m.kind === 'animal_success') {
        this.resetBubblePose();
        this.bubble.setExpression('excited');
        this.bubble.root.position.set(-1.35, 0, 0.85);
        this.bubble.root.rotation.y = 0.9;

        // Bubble claps excitedly and bounces with joy!
        const clap = Math.sin(t * 10);
        this.bubble.leftArm.rotation.x = -1.2;
        this.bubble.leftArm.rotation.z = -0.35 + clap * 0.25;
        this.bubble.rightArm.rotation.x = -1.2;
        this.bubble.rightArm.rotation.z = 0.35 - clap * 0.25;
        this.bubble.bodyPivot.position.y = Math.abs(Math.sin(t * 5.5)) * 0.06;

        // Peacock stands center stage, unfurls giant shimmering blue/green/gold tail fan, and turns gracefully!
        const fanOpen = THREE.MathUtils.smoothstep(mt, 0.1, 1.8);
        this.peacock.root.position.set(0.45, 0, -0.15);
        this.peacock.root.rotation.y = -0.35 + Math.sin(mt * 0.85) * 0.52;
        this.peacock.bodyPivot.position.y = 0.64 + Math.sin(t * 3.5) * 0.025;
        this.peacock.bodyPivot.rotation.set(0, 0, Math.sin(t * 2.2) * 0.04);
        this.peacock.neckPivot.rotation.set(-0.08, 0, Math.sin(t * 2.4) * 0.06);
        this.peacock.headPivot.rotation.set(0, Math.sin(t * 1.8) * 0.14, 0);
        this.peacock.leftWing.rotation.z = 0.25 * fanOpen;
        this.peacock.rightWing.rotation.z = -0.25 * fanOpen;
        this.peacock.setFanOpenAmount(fanOpen, t);

        // Flowers, colorful feathers, and golden stars celebration particles!
        this.particleEmitAccum += dt;
        if (this.particleEmitAccum > 0.12) {
          this.particleEmitAccum = 0;
          const r = Math.random();
          const kind = r < 0.38 ? 'petal' : r < 0.7 ? 'feather' : 'star';
          this.particles.spawn(
            kind,
            (Math.random() - 0.5) * 4.8,
            2.6 + Math.random() * 1.4,
            -0.8 + Math.random() * 2.2,
            (Math.random() - 0.5) * 0.4,
            kind === 'star' ? 0.35 : -0.55,
            0,
            2.4,
          );
        }

        // Camera slowly pushes in to showcase blue, green, gold shimmering feathers!
        const pushIn = Math.min(1, mt / 3.8);
        const easedPush = 1 - Math.pow(1 - pushIn, 2);
        _camTargetPos.set(
          THREE.MathUtils.lerp(0.1, 0.35, easedPush) + Math.sin(mt * 0.45) * 0.45,
          THREE.MathUtils.lerp(2.1, 1.55, easedPush),
          THREE.MathUtils.lerp(5.2, 3.55, easedPush),
        );
        _camTargetLook.set(0.25, 1.25, -0.15);
      }

      // --- FAILURE SCENE: peacock_failure (Tail stays folded, Peacock strolls to far side, Bubble thinks) ---
      else if (m.kind === 'animal_failure') {
        this.resetBubblePose();
        this.bubble.setExpression('thinking');
        this.bubble.root.position.set(-1.25, 0, 0.45);
        this.bubble.root.rotation.y = 0.65;
        this.bubble.rightArm.rotation.set(-1.55, 0, 0.42);
        this.bubble.headGroup.rotation.z = 0.16 + Math.sin(t * 1.8) * 0.04;
        this.bubble.thoughtBubble.position.y = 0.56 + Math.sin(t * 3.0) * 0.04;

        // Peacock slowly walks to the far side of the garden with folded tail
        const stroll = Math.min(1, mt / 2.6);
        this.peacock.root.position.set(
          THREE.MathUtils.lerp(0.85, 2.75, stroll),
          0,
          THREE.MathUtils.lerp(0.15, -1.15, stroll),
        );
        this.peacock.root.rotation.y = stroll < 0.98 ? 1.05 : -0.7;
        const pw = mt * 5.2;
        const moving = stroll < 0.98 ? 1 : 0;
        this.peacock.leftLeg.rotation.x = Math.sin(pw) * 0.32 * moving;
        this.peacock.rightLeg.rotation.x = -Math.sin(pw) * 0.32 * moving;
        this.peacock.bodyPivot.rotation.set(0, 0, 0);
        this.peacock.neckPivot.rotation.set(0, 0, 0);
        this.peacock.setFanOpenAmount(0, t);

        _camTargetPos.set(0.1, 2.0, 5.25);
        _camTargetLook.set(0.35, 0.95, -0.1);
      }
    }

    // =========================================================================
    // 4. BLUE WHALE UNDERWATER DANCE SCENES ("蓝鲸共舞")
    // =========================================================================
    else if (m.animal === 'whale') {
      // Animate swaying underwater kelp & swimming reef fish
      for (let i = 0; i < this.env.kelpBlades.length; i++) {
        this.env.kelpBlades[i].rotation.z = Math.sin(t * 1.6 + i * 0.9) * 0.18;
      }
      for (const rf of this.env.reefFish) {
        const a = t * rf.speed + rf.phase;
        rf.group.position.set(
          Math.cos(a) * rf.radius,
          rf.baseY + Math.sin(t * 2.2 + rf.phase) * 0.16,
          Math.sin(a) * rf.radius - 0.8,
        );
        rf.group.rotation.y = -a + (rf.speed > 0 ? 0 : Math.PI);
      }

      // Natural graceful blue whale swimming undulation
      const animateWhaleSwim = (tempo: number, jawOpen: number) => {
        this.whale.bodyPivot.position.y = Math.sin(t * tempo) * 0.12;
        this.whale.bodyPivot.rotation.x = Math.cos(t * tempo) * 0.06;
        this.whale.tailPivot.rotation.x = Math.sin(t * tempo * 1.4 - 0.6) * 0.24;
        this.whale.flukePivot.rotation.x = Math.sin(t * tempo * 1.4 - 1.3) * 0.34;
        this.whale.leftFlipper.rotation.z = 0.18 + Math.sin(t * tempo) * 0.22;
        this.whale.rightFlipper.rotation.z = -0.18 - Math.sin(t * tempo) * 0.22;
        this.whale.jawPivot.rotation.x = jawOpen;
      };

      // Gentle ambient bubbles
      this.particleEmitAccum += dt;

      if (m.kind === 'animal_idle') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.root.position.set(-1.55, 0.52 + Math.sin(t * 2.1) * 0.12, 0.75);
        this.bubble.root.rotation.set(0.18, 0.65, -0.12);
        this.bubble.leftLeg.rotation.x = Math.sin(t * 3.8) * 0.28;
        this.bubble.rightLeg.rotation.x = -Math.sin(t * 3.8) * 0.28;
        this.bubble.leftArm.rotation.z = 0.65 + Math.sin(t * 2.5) * 0.18;
        this.bubble.rightArm.rotation.z = -0.65 - Math.sin(t * 2.5) * 0.18;
        this.bubble.leftBraid.rotation.z = -0.35 + Math.sin(t * 2.4) * 0.12;
        this.bubble.rightBraid.rotation.z = 0.35 - Math.sin(t * 2.4) * 0.12;

        this.whale.root.position.set(1.45, 1.05, -0.45);
        this.whale.root.rotation.set(0, -0.78, 0);
        this.whale.root.scale.setScalar(1.05);
        animateWhaleSwim(1.8, 0.12 + Math.sin(t * 1.5) * 0.05);

        if (this.particleEmitAccum > 0.26) {
          this.particleEmitAccum = 0;
          this.particles.spawn(
            'bubble',
            (Math.random() - 0.5) * 4.5,
            -0.6,
            (Math.random() - 0.5) * 2.0,
            0,
            0.95 + Math.random() * 0.45,
            0,
            2.6,
          );
        }

        _camTargetPos.set(0.0, 1.45, 5.85);
        _camTargetLook.set(0.1, 1.05, 0.0);
      }

      // --- ACTION 1: 挥手问好 (Bubble waves warmly underwater; whale swims closer & blows bubbles) ---
      else if (m.kind === 'animal_action' && m.action === 'greet') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setExpression('excited');

        const glide = Math.min(1, mt / 1.1);
        this.bubble.root.position.set(
          THREE.MathUtils.lerp(-1.55, -1.05, glide),
          0.62 + Math.sin(t * 2.4) * 0.12,
          0.85,
        );
        this.bubble.root.rotation.set(0.14, 0.72, -0.1);
        this.bubble.rightArm.rotation.z = -2.45 + Math.sin(mt * 8.5) * 0.38;
        this.bubble.leftArm.rotation.z = 0.85;
        this.bubble.leftLeg.rotation.x = Math.sin(t * 4.5) * 0.32;
        this.bubble.rightLeg.rotation.x = -Math.sin(t * 4.5) * 0.32;

        this.whale.root.position.set(
          THREE.MathUtils.lerp(1.75, 1.05, glide),
          1.12,
          THREE.MathUtils.lerp(-0.85, -0.15, glide),
        );
        this.whale.root.rotation.set(0.04, -0.62, Math.sin(mt * 2.2) * 0.08);
        animateWhaleSwim(2.2, 0.28 + Math.sin(mt * 4.2) * 0.08);

        if (this.particleEmitAccum > 0.12) {
          this.particleEmitAccum = 0;
          this.particles.spawn(
            'bubble',
            0.35 + (Math.random() - 0.5) * 0.9,
            1.15,
            0.4,
            (Math.random() - 0.5) * 0.3,
            1.25,
            0,
            2.1,
          );
          if (Math.random() > 0.55) {
            this.particles.spawn('heart', -0.1, 1.5, 0.5, 0, 0.65, 0, 1.3);
          }
        }

        _camTargetPos.set(-0.15, 1.35, 5.15);
        _camTargetLook.set(0.05, 1.05, 0.25);
      }

      // --- ACTION 2: 喂小磷虾 (Bubble scatters krill sparkles; whale opens happy wide jaw!) ---
      else if (m.kind === 'animal_action' && m.action === 'feed') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setExpression('smile');

        this.bubble.root.position.set(-1.35, 0.65 + Math.sin(t * 2.6) * 0.1, 0.8);
        this.bubble.root.rotation.set(0.16, 0.85, -0.08);
        this.bubble.rightArm.rotation.x = -1.25 + Math.sin(mt * 6.8) * 0.38;
        this.bubble.rightArm.rotation.z = -0.35;
        this.bubble.leftArm.rotation.z = 0.65;
        this.bubble.leftLeg.rotation.x = Math.sin(t * 4.2) * 0.26;
        this.bubble.rightLeg.rotation.x = -Math.sin(t * 4.2) * 0.26;

        const lunge = THREE.MathUtils.smoothstep(mt, 0.3, 1.4);
        this.whale.root.position.set(
          THREE.MathUtils.lerp(1.55, 0.95, lunge),
          1.05,
          THREE.MathUtils.lerp(-0.45, 0.12, lunge),
        );
        this.whale.root.rotation.set(0.05, -0.75, 0);
        const chew = 0.28 + Math.abs(Math.sin(mt * 5.2)) * 0.24;
        animateWhaleSwim(2.5, chew);

        if (this.particleEmitAccum > 0.1) {
          this.particleEmitAccum = 0;
          this.particles.spawn(
            'sparkle',
            -0.35 + (Math.random() - 0.5) * 0.8,
            1.15 + (Math.random() - 0.5) * 0.35,
            0.65,
            0.55,
            -0.12,
            -0.18,
            1.2,
          );
          if (mt > 1.2 && Math.random() > 0.6) {
            this.particles.spawn('heart', 0.4, 1.65, 0.3, 0, 0.72, 0, 1.3);
          }
        }

        _camTargetPos.set(-0.2, 1.45, 5.25);
        _camTargetLook.set(0.0, 1.05, 0.3);
      }

      // --- ACTION 3: 哼唱海歌 (Bubble sings underwater waltz; musical notes + bubbles rise!) ---
      else if (m.kind === 'animal_action' && m.action === 'sing') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setExpression('excited');

        this.bubble.root.position.set(
          -1.2 + Math.sin(mt * 1.8) * 0.32,
          0.75 + Math.sin(mt * 2.8) * 0.22,
          0.85,
        );
        this.bubble.root.rotation.set(0.22, 0.45 + Math.sin(mt * 1.6) * 0.25, Math.sin(mt * 2.2) * 0.16);
        this.bubble.leftArm.rotation.z = 1.65 + Math.sin(mt * 4.5) * 0.28;
        this.bubble.rightArm.rotation.z = -1.65 - Math.sin(mt * 4.5) * 0.28;
        this.bubble.leftLeg.rotation.x = Math.sin(mt * 4.5) * 0.35;
        this.bubble.rightLeg.rotation.x = -Math.sin(mt * 4.5) * 0.35;

        this.whale.root.position.set(
          1.2 + Math.cos(mt * 1.4) * 0.35,
          1.15 + Math.sin(mt * 2.1) * 0.24,
          -0.25 + Math.sin(mt * 1.4) * 0.3,
        );
        this.whale.root.rotation.set(Math.sin(mt * 2.1) * 0.12, -0.58 + Math.sin(mt * 1.2) * 0.25, 0.08);
        animateWhaleSwim(2.4, 0.24 + Math.sin(mt * 3.5) * 0.09);

        if (this.particleEmitAccum > 0.14) {
          this.particleEmitAccum = 0;
          this.particles.spawn(
            Math.random() > 0.45 ? 'note' : 'bubble',
            (Math.random() - 0.5) * 2.8,
            0.95 + Math.random() * 0.5,
            0.4,
            (Math.random() - 0.5) * 0.3,
            1.1,
            0,
            2.0,
          );
        }

        _camTargetPos.set(0.0, 1.5, 5.45);
        _camTargetLook.set(0.05, 1.15, 0.15);
      }

      // --- SUCCESS SCENE: bubble_whale_dance (Bubble swims joyfully outstretched beside smiling Blue Whale!) ---
      else if (m.kind === 'animal_success') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setExpression('excited');

        // Joyful horizontal underwater gliding dance matching image_d1992a8c.png!
        const sway = Math.sin(t * 1.6);
        this.bubble.root.position.set(-1.18 + sway * 0.18, 0.85 + Math.sin(t * 2.2) * 0.18, 0.95);
        this.bubble.root.rotation.set(0.32, 0.28 + sway * 0.16, -0.35 + Math.cos(t * 1.8) * 0.08);
        // Wide outstretched joyous arms & fluttering swim braids!
        this.bubble.leftArm.rotation.set(-0.25, 0, 1.75 + Math.sin(t * 3.6) * 0.18);
        this.bubble.rightArm.rotation.set(-0.25, 0, -1.75 - Math.sin(t * 3.6) * 0.18);
        this.bubble.leftLeg.rotation.x = 0.25 + Math.sin(t * 4.8) * 0.3;
        this.bubble.rightLeg.rotation.x = 0.25 - Math.sin(t * 4.8) * 0.3;
        this.bubble.leftBraid.rotation.z = -0.65 + Math.sin(t * 5.2) * 0.2;
        this.bubble.rightBraid.rotation.z = 0.65 - Math.sin(t * 5.2) * 0.2;

        this.whale.root.position.set(1.22 + sway * 0.22, 1.18 + Math.cos(t * 1.8) * 0.2, -0.15);
        this.whale.root.rotation.set(0.08 + Math.sin(t * 1.6) * 0.06, -0.46 + sway * 0.16, 0.06);
        this.whale.root.scale.setScalar(1.12);
        animateWhaleSwim(2.5, 0.34 + Math.sin(t * 2.8) * 0.08);

        if (this.particleEmitAccum > 0.09) {
          this.particleEmitAccum = 0;
          const kind = Math.random() < 0.62 ? 'bubble' : 'star';
          this.particles.spawn(
            kind,
            (Math.random() - 0.5) * 5.0,
            -0.3 + Math.random() * 1.6,
            -0.4 + Math.random() * 1.8,
            (Math.random() - 0.5) * 0.25,
            1.15 + Math.random() * 0.5,
            0,
            2.3,
          );
        }

        _camTargetPos.set(Math.sin(mt * 0.45) * 0.95, 1.38 + Math.sin(mt * 0.6) * 0.15, 4.95);
        _camTargetLook.set(0.05, 1.1, 0.25);
      }

      // --- FAILURE SCENE: whale_failure (Whale drifts softly near coral reef, Bubble thinks) ---
      else if (m.kind === 'animal_failure') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setExpression('thinking');
        this.bubble.root.position.set(-1.45, 0.58 + Math.sin(t * 1.8) * 0.09, 0.78);
        this.bubble.root.rotation.set(0.1, 0.55, 0);
        this.bubble.rightArm.rotation.set(-1.55, 0, 0.42);
        this.bubble.headGroup.rotation.z = 0.16 + Math.sin(t * 1.8) * 0.04;
        this.bubble.thoughtBubble.position.y = 0.56 + Math.sin(t * 3.0) * 0.04;

        const drift = Math.min(1, mt / 2.4);
        this.whale.root.position.set(
          THREE.MathUtils.lerp(1.4, 2.35, drift),
          THREE.MathUtils.lerp(1.05, 0.72, drift),
          THREE.MathUtils.lerp(-0.45, -1.35, drift),
        );
        this.whale.root.rotation.set(0, -1.05, 0);
        animateWhaleSwim(1.4, 0.06);

        if (this.particleEmitAccum > 0.35) {
          this.particleEmitAccum = 0;
          this.particles.spawn('bubble', 1.8, 0.9, -0.9, 0, 0.85, 0, 2.2);
        }

        _camTargetPos.set(0.0, 1.4, 5.75);
        _camTargetLook.set(0.2, 0.98, -0.1);
      }
    }

    // =========================================================================
    // 5. DOLPHIN SHOW OCEAN WORLD STADIUM SCENES ("海豚表演")
    // =========================================================================
    else if (m.animal === 'dolphin') {
      // Gentle water surface shimmer
      this.env.poolWater.position.y = 0.08 + Math.sin(t * 2.8) * 0.018;
      this.particleEmitAccum += dt;

      const animateDolphinBob = (d: DolphinRig, x: number, z: number, phase: number, upright = 0) => {
        d.root.position.set(x, 0.14 + Math.sin(t * 2.8 + phase) * 0.1 + upright * 0.62, z);
        d.root.rotation.set(-0.35 - upright * 0.72, -1.05 + Math.sin(t * 1.4 + phase) * 0.14, 0);
        d.tailPivot.rotation.x = Math.sin(t * 6.2 + phase) * 0.28;
        d.leftFlipper.rotation.z = 0.18 + Math.sin(t * 3.5 + phase) * 0.14;
        d.rightFlipper.rotation.z = -0.18 - Math.sin(t * 3.5 + phase) * 0.14;
        d.jawPivot.rotation.x = 0.12 + upright * 0.24;
      };

      const animateDolphinLeap = (d: DolphinRig, baseX: number, baseZ: number, cycle: number, height: number) => {
        // Smooth parabolic jump arc out of pool water and splash back in!
        const phase = cycle % 1;
        const arc = Math.sin(phase * Math.PI);
        const y = -0.65 + arc * (height + 0.65);
        const pitch = Math.cos(phase * Math.PI) * 1.12; // Nose up on ascent, nose down on dive!
        d.root.position.set(baseX + Math.sin(phase * Math.PI * 2) * 0.25, y, baseZ);
        d.root.rotation.set(-pitch, -0.82, Math.sin(phase * Math.PI) * 0.14);
        d.tailPivot.rotation.x = Math.sin(cycle * Math.PI * 6) * 0.36;
        d.jawPivot.rotation.x = 0.34;
        d.leftFlipper.rotation.z = 0.28;
        d.rightFlipper.rotation.z = -0.28;

        // Water splash bursts whenever crossing the pool surface!
        if (Math.abs(y - 0.1) < 0.22 && Math.random() < 0.55) {
          this.particles.spawn(
            'splash',
            baseX + (Math.random() - 0.5) * 0.65,
            0.16,
            baseZ + (Math.random() - 0.5) * 0.65,
            (Math.random() - 0.5) * 1.8,
            2.4 + Math.random() * 1.4,
            (Math.random() - 0.5) * 1.8,
            0.95,
          );
        }
      };

      const deckY = 0.48;

      if (m.kind === 'animal_idle') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setProp('fishBucket');
        this.bubble.root.position.set(-1.45, deckY, 0.95);
        this.bubble.root.rotation.set(0, 1.05, 0);
        this.bubble.bodyPivot.position.y = Math.sin(t * 2.8) * 0.015;

        animateDolphinBob(this.dolphinA, 0.72, 0.25, 0, 0);
        animateDolphinBob(this.dolphinB, 1.88, -0.35, 1.4, 0);

        _camTargetPos.set(-0.15, 2.35, 5.75);
        _camTargetLook.set(0.25, 1.2, 0.2);
      }

      // --- ACTION 1: 喂小鱼 (Bubble tosses silver fish from bucket, dolphins pop up cheerfully!) ---
      else if (m.kind === 'animal_action' && m.action === 'feed') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setProp('fishBucket');
        this.bubble.setExpression('excited');
        this.bubble.root.position.set(-1.25, deckY, 0.92);
        this.bubble.root.rotation.set(0, 1.15, 0);
        // Left hand tosses little fish toward the pool!
        this.bubble.leftArm.rotation.x = -1.25 + Math.sin(mt * 6.5) * 0.48;
        this.bubble.leftArm.rotation.z = 0.25;
        this.bubble.rightArm.rotation.z = -0.22;

        const rise = THREE.MathUtils.smoothstep(mt, 0.35, 1.15);
        animateDolphinBob(this.dolphinA, 0.65, 0.35, 0, rise * 0.85);
        animateDolphinBob(this.dolphinB, 1.75, -0.22, 1.2, rise * 0.85);

        if (this.particleEmitAccum > 0.14) {
          this.particleEmitAccum = 0;
          this.particles.spawn('sparkle', -0.25, 1.35, 0.55, 1.1, 0.35, -0.25, 0.9);
          this.particles.spawn(
            'splash',
            0.7 + Math.random() * 1.1,
            0.2,
            0.15,
            (Math.random() - 0.5) * 1.2,
            2.1,
            (Math.random() - 0.5) * 1.2,
            0.85,
          );
          if (mt > 1.1) {
            this.particles.spawn('heart', 1.1, 1.65, 0.1, 0, 0.65, 0, 1.2);
          }
        }

        _camTargetPos.set(-0.2, 2.25, 5.25);
        _camTargetLook.set(0.2, 1.25, 0.3);
      }

      // --- ACTION 2: 吹响口哨 (Bubble blows golden whistle, twin dolphins rise upright ready!) ---
      else if (m.kind === 'animal_action' && m.action === 'whistle') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setProp('whistle');
        this.bubble.setExpression('smile');
        this.bubble.root.position.set(-1.35, deckY, 0.95);
        this.bubble.root.rotation.set(0, 1.05, 0);
        // Right hand raises golden whistle to lips!
        this.bubble.rightArm.rotation.set(-1.75, 0, 0.42);
        this.bubble.leftArm.rotation.z = 0.45;
        this.bubble.headGroup.rotation.x = -0.06;

        const ready = THREE.MathUtils.smoothstep(mt, 0.25, 0.95);
        animateDolphinBob(this.dolphinA, 0.72, 0.25, 0, ready * 1.0);
        animateDolphinBob(this.dolphinB, 1.85, -0.28, 0.3, ready * 1.0);

        if (this.particleEmitAccum > 0.16) {
          this.particleEmitAccum = 0;
          this.particles.spawn('note', -0.95, 1.62, 1.05, 0.65, 0.55, -0.2, 1.4);
          this.particles.spawn(
            'splash',
            0.72 + Math.random() * 1.1,
            0.18,
            0.1,
            (Math.random() - 0.5) * 1.1,
            1.8,
            (Math.random() - 0.5) * 1.1,
            0.8,
          );
        }

        _camTargetPos.set(-0.2, 2.25, 5.3);
        _camTargetLook.set(0.2, 1.35, 0.25);
      }

      // --- ACTION 3: 举手指挥 (Bubble raises arm high, twin dolphins launch in synchronized high arc!) ---
      else if (m.kind === 'animal_action' && m.action === 'leap') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setProp('fishBucket');
        this.bubble.setExpression('excited');
        this.bubble.root.position.set(-1.42, deckY, 0.95);
        this.bubble.root.rotation.set(0, 0.95, 0);
        // Classic Dolphin Trainer salute pose matching image_bf3bc065.png!
        this.bubble.leftArm.rotation.set(-0.35, 0, 2.45 + Math.sin(mt * 5.5) * 0.12);
        this.bubble.rightArm.rotation.set(0, 0, -0.28);
        this.bubble.bodyPivot.position.y = Math.abs(Math.sin(mt * 4.5)) * 0.04;

        const leapCycle = mt * 0.58;
        animateDolphinLeap(this.dolphinA, 0.72, 0.15, leapCycle, 2.15);
        animateDolphinLeap(this.dolphinB, 1.98, -0.35, leapCycle + 0.08, 2.05);

        _camTargetPos.set(-0.1, 2.35, 5.65);
        _camTargetLook.set(0.45, 1.55, 0.15);
      }

      // --- SUCCESS SCENE: bubble_dolphin_show (Continuous joyous synchronized stadium dolphin leaps!) ---
      else if (m.kind === 'animal_success') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setProp('fishBucket');
        this.bubble.setExpression('excited');
        this.bubble.root.position.set(-1.42, deckY, 0.98);
        this.bubble.root.rotation.set(0, 0.85, 0);
        // Bubble holds silver fish bucket in right hand & raises left hand cheering toward leaping dolphins!
        this.bubble.leftArm.rotation.set(-0.28, 0, 2.52 + Math.sin(t * 6.0) * 0.18);
        this.bubble.rightArm.rotation.set(-0.1, 0, -0.32);
        this.bubble.bodyPivot.position.y = Math.abs(Math.sin(t * 5.2)) * 0.05;
        this.bubble.headGroup.rotation.y = 0.25 + Math.sin(t * 2.2) * 0.1;

        const showCycle = mt * 0.62;
        animateDolphinLeap(this.dolphinA, 0.75, 0.18, showCycle, 2.35);
        animateDolphinLeap(this.dolphinB, 2.05, -0.32, showCycle + 0.1, 2.25);

        if (this.particleEmitAccum > 0.11) {
          this.particleEmitAccum = 0;
          this.particles.spawn(
            Math.random() > 0.45 ? 'splash' : 'star',
            0.4 + Math.random() * 2.2,
            0.6 + Math.random() * 1.8,
            -0.3 + Math.random() * 1.2,
            (Math.random() - 0.5) * 1.4,
            1.6 + Math.random() * 1.0,
            (Math.random() - 0.5) * 1.2,
            1.4,
          );
        }

        _camTargetPos.set(-0.15 + Math.sin(mt * 0.45) * 0.65, 2.25, 5.45);
        _camTargetLook.set(0.35, 1.55, 0.15);
      }

      // --- FAILURE SCENE: dolphin_failure (Dolphins bob curiously in pool, Bubble thinks on deck) ---
      else if (m.kind === 'animal_failure') {
        this.resetBubblePose();
        this.bubble.setOutfit('wetsuit');
        this.bubble.setExpression('thinking');
        this.bubble.root.position.set(-1.45, deckY, 0.95);
        this.bubble.root.rotation.set(0, 0.72, 0);
        this.bubble.rightArm.rotation.set(-1.55, 0, 0.42);
        this.bubble.headGroup.rotation.z = 0.16 + Math.sin(t * 1.8) * 0.04;
        this.bubble.thoughtBubble.position.y = 0.56 + Math.sin(t * 3.0) * 0.04;

        animateDolphinBob(this.dolphinA, 0.95, 0.25, 0, 0);
        animateDolphinBob(this.dolphinB, 2.1, -0.38, 1.6, 0);
        this.dolphinA.root.rotation.z = Math.sin(t * 2.2) * 0.18;
        this.dolphinB.root.rotation.z = -Math.sin(t * 2.0) * 0.18;

        _camTargetPos.set(-0.1, 2.3, 5.65);
        _camTargetLook.set(0.25, 1.25, 0.2);
      }
    }

    // Update contact shadow positions
    if (!this.bubbleMountedOnHorse) {
      this.bubbleShadow.position.x = this.bubble.root.position.x;
      this.bubbleShadow.position.z = this.bubble.root.position.z;
    }
    this.horseShadow.position.x = this.mainHorse.root.position.x;
    this.horseShadow.position.z = this.mainHorse.root.position.z;
    this.peacockShadow.position.x = this.peacock.root.position.x;
    this.peacockShadow.position.z = this.peacock.root.position.z;

    // Update particles
    this.particles.update(dt);

    // Smooth exponential camera damping
    const dampLambda = 4.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, dampLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, dampLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, dampLambda, dt);

    _camCurrentLook.x = THREE.MathUtils.damp(_camCurrentLook.x, _camTargetLook.x, dampLambda, dt);
    _camCurrentLook.y = THREE.MathUtils.damp(_camCurrentLook.y, _camTargetLook.y, dampLambda, dt);
    _camCurrentLook.z = THREE.MathUtils.damp(_camCurrentLook.z, _camTargetLook.z, dampLambda, dt);
    this.camera.lookAt(_camCurrentLook);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = window.requestAnimationFrame(() => this.tick());
    }
  }

  private stopLoop(): void {
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastTimeMs) / 1000));
    this.lastTimeMs = now;

    this.updateScene(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    window.removeEventListener('resize', this.onResizeBound);
    this.resizeObserver?.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.particles.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((mat) => mat.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
