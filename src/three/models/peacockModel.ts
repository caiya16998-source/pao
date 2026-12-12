import * as THREE from 'three';
import {
  createPeacockBodyTexture,
  createPeacockEmeraldBackTexture,
} from '../proceduralTextures';

export interface PeacockRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tailFanPivot: THREE.Group;
  feathers: THREE.Group[];
  eyelids: THREE.Group;
  openEyes: THREE.Group;
  setFanOpenAmount: (amount: number, shimmerTime?: number) => void;
  setBlink: (closed: boolean) => void;
}

/**
 * Rebuilt 3D Pixar-style Peacock matching Row 3 of image_bfbabb89.png:
 * - Luminous electric cobalt-blue scalloped feather texture on sinuous breast & arched neck
 * - Crisp snowy-white facial eye-mask framing large glossy amber-rimmed Pixar eyes
 * - 7-plume sky-blue & sapphire fanned crown crest + ivory-tan curved beak
 * - Bright lime-emerald & turquoise scalloped saddle back & layered wings
 * - Warm golden-ochre slender avian legs & 3-toed feet
 * - Dense 3-tier, 33-plume luminous iridescent radial tail fan + graceful folded trailing train
 */
export function createPeacockModel(
  featherTexture: THREE.CanvasTexture,
  maxAnisotropy = 4,
): PeacockRig {
  const root = new THREE.Group();
  root.name = 'PeacockModel';

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.64;
  root.add(bodyPivot);

  const cobaltBodyTex = createPeacockBodyTexture(maxAnisotropy);
  const emeraldBackTex = createPeacockEmeraldBackTexture(maxAnisotropy);

  const cobaltMat = new THREE.MeshPhysicalMaterial({
    map: cobaltBodyTex,
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.62,
    clearcoatRoughness: 0.22,
  });
  const emeraldWingMat = new THREE.MeshPhysicalMaterial({
    map: emeraldBackTex,
    roughness: 0.34,
    metalness: 0.2,
    clearcoat: 0.45,
  });
  const skyStemMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.32, metalness: 0.35 });
  const sapphireTipMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    roughness: 0.22,
    clearcoat: 0.7,
  });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe3c39b, roughness: 0.42 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xc99c5b, roughness: 0.58 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const eyeAmberMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1 });

  // === BODY & LIME-EMERALD BACK SADDLE (Row 3 exact color transition!) ===
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 18), cobaltMat);
  torso.scale.set(0.86, 0.94, 1.38);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Iridescent lime-emerald upper back mantle
  const backMantle = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    emeraldWingMat,
  );
  backMantle.position.set(0, 0.08, -0.06);
  backMantle.scale.set(0.88, 0.85, 1.28);
  bodyPivot.add(backMantle);

  // Layered Emerald-to-Cobalt Wings
  const buildWing = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.23, 0.04, 0.0);
    const wingMain = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), emeraldWingMat);
    wingMain.scale.set(0.32, 0.74, 1.56);
    wingMain.position.z = -0.06;
    wingMain.castShadow = true;
    const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 10), cobaltMat);
    wingTip.rotation.x = -Math.PI / 2 - 0.18;
    wingTip.position.set(side * 0.01, -0.05, -0.34);
    g.add(wingMain, wingTip);
    return g;
  };
  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);
  bodyPivot.add(leftWing, rightWing);

  // === GRACEFUL S-CURVED COBALT NECK & HEAD ===
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.14, 0.28);
  bodyPivot.add(neckPivot);

  const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.145, 0.32, 16), cobaltMat);
  neckLower.position.set(0, 0.14, 0.06);
  neckLower.rotation.x = 0.22;
  neckLower.castShadow = true;
  neckPivot.add(neckLower);

  const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.088, 0.32, 16), cobaltMat);
  neckUpper.position.set(0, 0.41, 0.08);
  neckUpper.rotation.x = -0.06;
  neckUpper.castShadow = true;
  neckPivot.add(neckUpper);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.58, 0.09);
  neckPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), cobaltMat);
  head.scale.set(0.92, 0.94, 1.12);
  head.castShadow = true;
  headPivot.add(head);

  // Iconic Crisp Snowy-White Facial Eye Mask (Row 3 signature look!)
  for (const side of [-1, 1] as const) {
    const upperMask = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), whiteMat);
    upperMask.scale.set(0.28, 0.72, 1.38);
    upperMask.position.set(side * 0.098, 0.015, 0.036);
    const lowerCheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), whiteMat);
    lowerCheek.scale.set(0.26, 0.52, 1.15);
    lowerCheek.position.set(side * 0.096, -0.032, 0.058);
    headPivot.add(upperMask, lowerCheek);
  }

  // Expressive Large Pixar Amber-Rimmed Eyes + Gentle Blink
  const openEyes = new THREE.Group();
  const eyelids = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const amberRing = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), eyeAmberMat);
    amberRing.position.set(side * 0.104, 0.022, 0.052);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), darkMat);
    pupil.position.set(side * 0.114, 0.022, 0.058);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), whiteMat);
    glint.position.set(side * 0.126, 0.034, 0.068);
    openEyes.add(amberRing, pupil, glint);

    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12, Math.PI), darkMat);
    lid.position.set(side * 0.112, 0.02, 0.058);
    lid.rotation.y = side * (Math.PI / 2);
    lid.rotation.z = Math.PI;
    eyelids.add(lid);
  }
  eyelids.visible = false;
  headPivot.add(openEyes, eyelids);

  // Curved Sculpted Ivory-Tan Beak
  const beakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.155, 12), beakMat);
  beakUpper.rotation.x = Math.PI / 2 + 0.16;
  beakUpper.position.set(0, -0.008, 0.168);
  const beakLower = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.115, 10), beakMat);
  beakLower.rotation.x = Math.PI / 2 + 0.04;
  beakLower.position.set(0, -0.032, 0.145);
  headPivot.add(beakUpper, beakLower);

  // Iconic 7-Plume Sky-Blue & Sapphire Fan Crown Crest (exact Row 3 crest!)
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.19;
    const h = 0.18 - Math.abs(i) * 0.012;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, h, 6), skyStemMat);
    stem.position.set(Math.sin(angle) * 0.05, 0.17 + Math.cos(angle) * 0.02, -0.03 - Math.abs(i) * 0.01);
    stem.rotation.z = -angle;
    stem.rotation.x = -0.22;

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), sapphireTipMat);
    tip.scale.set(0.9, 1.25, 0.7);
    tip.position.set(
      Math.sin(angle) * (0.05 + h * 0.56),
      0.17 + Math.cos(angle) * (0.02 + h * 0.52),
      -0.05 - Math.abs(i) * 0.01,
    );
    headPivot.add(stem, tip);
  }

  // === GOLDEN-OCHRE SLENDER LEGS & 3-TOED FEET ===
  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.105, -0.2, 0.02);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.44, 10), legMat);
    shin.position.y = -0.22;
    shin.castShadow = true;
    leg.add(shin);

    // Three slender avian toes
    for (const toeAngle of [-0.45, 0, 0.45]) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.085, 4, 6), legMat);
      toe.rotation.x = Math.PI / 2;
      toe.rotation.z = toeAngle;
      toe.position.set(Math.sin(toeAngle) * 0.03, -0.435, 0.045);
      leg.add(toe);
    }
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // === SPECTACULAR 3-TIER 33-PLUME IRIDESCENT TAIL FAN (Row 3 Showcase!) ===
  const tailFanPivot = new THREE.Group();
  tailFanPivot.position.set(0, 0.08, -0.34);
  bodyPivot.add(tailFanPivot);

  const featherMat = new THREE.MeshStandardMaterial({
    map: featherTexture,
    transparent: true,
    alphaTest: 0.16,
    side: THREE.DoubleSide,
    roughness: 0.3,
    metalness: 0.25,
  });

  const feathers: THREE.Group[] = [];
  const tiers = [
    { count: 15, len: 1.68, width: 0.36, maxSpread: 1.48, zOffset: -0.05 },
    { count: 11, len: 1.32, width: 0.32, maxSpread: 1.24, zOffset: 0.02 },
    { count: 7, len: 0.96, width: 0.28, maxSpread: 0.94, zOffset: 0.08 },
  ];

  let idxCounter = 0;
  for (const tier of tiers) {
    for (let i = 0; i < tier.count; i++) {
      const pivot = new THREE.Group();
      const normalized = tier.count > 1 ? (i / (tier.count - 1)) * 2 - 1 : 0; // -1..1
      const length = tier.len - Math.abs(normalized) * 0.18;

      const plane = new THREE.Mesh(new THREE.PlaneGeometry(tier.width, length), featherMat);
      plane.position.y = length * 0.5;
      plane.position.z = tier.zOffset - Math.abs(normalized) * 0.035;
      plane.castShadow = true;

      pivot.add(plane);
      pivot.userData = {
        targetAngleZ: normalized * tier.maxSpread,
        foldedAngleZ: normalized * 0.11,
        phase: idxCounter * 0.42,
      };
      tailFanPivot.add(pivot);
      feathers.push(pivot);
      idxCounter++;
    }
  }

  const setFanOpenAmount = (amount: number, shimmerTime = 0) => {
    const clamped = Math.max(0, Math.min(1, amount));
    // Folded: graceful sweeping emerald-gold trailing train behind peacock (Row 3 side view!)
    // Open: majestic vertical luminous radial fan (Row 3 front/back/pose views!)
    tailFanPivot.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.62, 0.08, clamped);

    for (let i = 0; i < feathers.length; i++) {
      const f = feathers[i];
      const targetZ = f.userData.targetAngleZ as number;
      const foldedZ = f.userData.foldedAngleZ as number;
      const phase = f.userData.phase as number;
      const shimmer = clamped > 0.15 ? Math.sin(shimmerTime * 4.8 + phase) * 0.032 * clamped : 0;
      f.rotation.z = THREE.MathUtils.lerp(foldedZ, targetZ, clamped) + shimmer;

      const scaleX = THREE.MathUtils.lerp(0.6, 1.08, clamped);
      const scaleY = THREE.MathUtils.lerp(0.76, 1.06, clamped);
      f.scale.set(scaleX, scaleY, 1);
    }
  };

  setFanOpenAmount(0, 0);

  const setBlink = (closed: boolean) => {
    openEyes.visible = !closed;
    eyelids.visible = closed;
  };

  return {
    root,
    bodyPivot,
    neckPivot,
    headPivot,
    leftLeg,
    rightLeg,
    leftWing,
    rightWing,
    tailFanPivot,
    feathers,
    eyelids,
    openEyes,
    setFanOpenAmount,
    setBlink,
  };
}
