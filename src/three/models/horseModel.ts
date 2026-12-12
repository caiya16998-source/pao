import * as THREE from 'three';
import { createHorseCoatTexture } from '../proceduralTextures';

export interface HorsePalette {
  coat: number;
  mane: number;
  muzzle: number;
  blaze?: boolean;
  whiteSocks?: boolean;
  hoof?: number;
}

export interface HorseLegRig {
  upper: THREE.Group;
  lower: THREE.Group;
}

export interface HorseRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  openEyes: THREE.Group;
  closedEyes: THREE.Group;
  maneTufts: THREE.Mesh[];
  tailPivot: THREE.Group;
  legs: {
    frontLeft: HorseLegRig;
    frontRight: HorseLegRig;
    backLeft: HorseLegRig;
    backRight: HorseLegRig;
  };
  tackGroup: THREE.Group;
  saddleSeatAnchor: THREE.Group;
  setEyesClosed: (closed: boolean) => void;
  setTackVisible: (visible: boolean) => void;
}

/**
 * Rebuilt 3D Pixar-style Horse matching Row 2 of image_bfbabb89.png:
 * - Warm glossy golden-chestnut coat with procedural silky fur shading
 * - Broad white vertical forehead-to-nose blaze & soft velvety rosy-beige muzzle with nostrils
 * - Expressive large glossy amber-brown cartoon eyes + cozy closed eyelids + chewing jaw with pink tongue
 * - Lush dark espresso-chestnut cascading mane locks, forelock & multi-strand flowing tail
 * - Crisp white fetlock ankle socks on all 4 legs above dark hooves
 * - Sleek dark-brown leather halter with gleaming brass O-rings + toggleable ZOO equestrian saddle
 */
export function createHorseModel(
  palette: HorsePalette,
  zooSaddlePadTexture?: THREE.CanvasTexture,
  maxAnisotropy = 4,
): HorseRig {
  const root = new THREE.Group();
  root.name = 'HorseModel';

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.14;
  root.add(bodyPivot);

  const coatTex = createHorseCoatTexture(palette.coat, maxAnisotropy);
  const coatMat = new THREE.MeshStandardMaterial({
    map: coatTex,
    roughness: 0.46,
    metalness: 0.05,
  });
  const maneMat = new THREE.MeshStandardMaterial({ color: palette.mane, roughness: 0.72, metalness: 0.04 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: palette.muzzle, roughness: 0.62 });
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x3b231b, roughness: 0.8 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe87b86, roughness: 0.4 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: palette.hoof ?? 0x26211e, roughness: 0.28, metalness: 0.14 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.56 });
  const eyeAmberMat = new THREE.MeshStandardMaterial({ color: 0x5c2e12, roughness: 0.12, metalness: 0.1 });
  const eyeDarkMat = new THREE.MeshStandardMaterial({ color: 0x160d08, roughness: 0.08, metalness: 0.12 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3f2313, roughness: 0.34, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6be5c, roughness: 0.22, metalness: 0.84 });

  // === SCULPTED MUSCULAR TORSO ===
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.84, 14, 22), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.scale.set(0.94, 1.05, 1.02);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  bodyPivot.add(barrel);

  // Broad muscular chest & withers
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 16), coatMat);
  chest.position.set(0, 0.05, 0.44);
  chest.scale.set(0.92, 1.05, 0.94);
  chest.castShadow = true;
  bodyPivot.add(chest);

  const withers = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), coatMat);
  withers.position.set(0, 0.24, 0.34);
  withers.scale.set(0.88, 0.85, 1.25);
  bodyPivot.add(withers);

  // Rounded powerful hindquarters
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), coatMat);
  rump.position.set(0, 0.04, -0.44);
  rump.scale.set(0.95, 1.04, 0.98);
  rump.castShadow = true;
  bodyPivot.add(rump);

  // === ARCHED NECK & EXPRESSIVE HEAD ===
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.16, 0.5);
  bodyPivot.add(neckPivot);

  const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.295, 0.52, 18), coatMat);
  neckLower.position.set(0, 0.22, 0.14);
  neckLower.rotation.x = 0.42;
  neckLower.castShadow = true;
  neckPivot.add(neckLower);

  const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.195, 0.42, 18), coatMat);
  neckUpper.position.set(0, 0.52, 0.28);
  neckUpper.rotation.x = 0.24;
  neckUpper.castShadow = true;
  neckPivot.add(neckUpper);

  // Lush layered dark espresso-chestnut mane cascading down the side (Row 2 exact look!)
  const maneTufts: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.092 - t * 0.018, 0.34, 9), maneMat);
    tuft.position.set(
      0.11 + Math.sin(t * Math.PI) * 0.05,
      0.14 + t * 0.62,
      -0.02 + t * 0.28,
    );
    tuft.rotation.set(-0.68, 0.2, -0.62 - t * 0.12);
    tuft.castShadow = true;
    neckPivot.add(tuft);
    maneTufts.push(tuft);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.72, 0.34);
  neckPivot.add(headPivot);

  // Sculpted equine cranium + rounded Pixar cheeks
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 16), coatMat);
  cranium.scale.set(0.88, 0.96, 1.12);
  cranium.castShadow = true;
  headPivot.add(cranium);

  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), coatMat);
    cheek.position.set(side * 0.095, -0.07, 0.03);
    headPivot.add(cheek);
  }

  // Tapered bridge of nose
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.158, 0.36, 16), coatMat);
  snout.rotation.x = Math.PI / 2 + 0.24;
  snout.position.set(0, -0.095, 0.24);
  snout.castShadow = true;
  headPivot.add(snout);

  // Velvety rosy-beige soft muzzle + dark nostrils (exact Row 2 detail!)
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 14), muzzleMat);
  noseTip.position.set(0, -0.14, 0.4);
  noseTip.scale.set(0.98, 0.88, 0.92);
  headPivot.add(noseTip);

  for (const side of [-1, 1] as const) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), nostrilMat);
    nostril.scale.set(0.75, 1.2, 0.6);
    nostril.position.set(side * 0.068, -0.12, 0.485);
    headPivot.add(nostril);
  }

  // Broad snowy-white vertical facial blaze (Row 2 hallmark!)
  if (palette.blaze !== false) {
    const blazeTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.31, 6, 12), whiteMat);
    blazeTop.position.set(0, 0.01, 0.22);
    blazeTop.rotation.x = 1.24;
    blazeTop.scale.set(1.18, 1.0, 0.45);
    headPivot.add(blazeTop);
  }

  // Articulated lower jaw + subtle pink tongue for joyful chewing
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.145, 0.14);
  const jawMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.2, 8, 12), muzzleMat);
  jawMesh.rotation.x = Math.PI / 2 + 0.2;
  jawMesh.position.set(0, -0.032, 0.14);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), tongueMat);
  tongue.scale.set(0.9, 0.4, 1.3);
  tongue.position.set(0, 0.005, 0.17);
  jawPivot.add(jawMesh, tongue);
  headPivot.add(jawPivot);

  // Flowing tousled forelock between ears
  const forelock1 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 9), maneMat);
  forelock1.position.set(0.02, 0.19, 0.12);
  forelock1.rotation.set(0.78, 0, -0.25);
  const forelock2 = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.2, 8), maneMat);
  forelock2.position.set(-0.04, 0.18, 0.11);
  forelock2.rotation.set(0.72, 0, 0.28);
  headPivot.add(forelock1, forelock2);

  // Sculpted expressive ears with soft inner pink-tan concavity
  const buildEar = (side: -1 | 1) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.11, 0.17, -0.02);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.21, 12), coatMat);
    outer.position.y = 0.085;
    outer.rotation.z = side * -0.16;
    outer.rotation.x = 0.12;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 8), muzzleMat);
    inner.position.set(side * -0.008, 0.075, 0.028);
    inner.rotation.z = side * -0.16;
    inner.rotation.x = 0.12;
    ear.add(outer, inner);
    return ear;
  };
  const leftEar = buildEar(-1);
  const rightEar = buildEar(1);
  headPivot.add(leftEar, rightEar);

  // Big soulful Pixar amber-brown eyes + cozy closed eyelids (Row 2 Expressions #1 & #2!)
  const openEyes = new THREE.Group();
  const closedEyes = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), whiteMat);
    sclera.position.set(side * 0.155, 0.04, 0.095);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), eyeAmberMat);
    iris.position.set(side * 0.173, 0.04, 0.11);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), eyeDarkMat);
    pupil.position.set(side * 0.19, 0.04, 0.122);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), whiteMat);
    glint.position.set(side * 0.196, 0.056, 0.132);
    const glintSmall = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), whiteMat);
    glintSmall.position.set(side * 0.195, 0.026, 0.135);
    openEyes.add(sclera, iris, pupil, glint, glintSmall);

    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 6, 14, Math.PI), eyeDarkMat);
    lid.position.set(side * 0.176, 0.036, 0.112);
    lid.rotation.y = side * (Math.PI / 2);
    lid.rotation.z = Math.PI;
    closedEyes.add(lid);
  }
  closedEyes.visible = false;
  headPivot.add(openEyes, closedEyes);

  // === FULL LUSH FLOWING TAIL ===
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.15, -0.77);
  bodyPivot.add(tailPivot);

  const tailRoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.36, 8, 12), maneMat);
  tailRoot.position.set(0, -0.18, -0.1);
  tailRoot.rotation.x = 0.4;
  tailRoot.castShadow = true;
  const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.56, 12), maneMat);
  tailMain.position.set(0, -0.54, -0.15);
  tailMain.rotation.x = Math.PI + 0.14;
  tailMain.castShadow = true;
  const tailLock = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.44, 10), maneMat);
  tailLock.position.set(0.05, -0.62, -0.18);
  tailLock.rotation.x = Math.PI + 0.06;
  tailPivot.add(tailRoot, tailMain, tailLock);

  // === 4 ARTICULATED LEGS WITH CRISP WHITE ANKLE SOCKS (Row 2 hallmark!) ===
  const useWhiteSocks = palette.whiteSocks !== false;
  const buildLeg = (x: number, z: number): HorseLegRig => {
    const upper = new THREE.Group();
    upper.position.set(x, -0.14, z);
    bodyPivot.add(upper);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.082, 0.52, 14), coatMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    upper.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), coatMat);
    knee.position.y = -0.49;
    upper.add(knee);

    const lower = new THREE.Group();
    lower.position.set(0, -0.49, 0);
    upper.add(lower);

    const shinUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.062, 0.25, 14), coatMat);
    shinUpper.position.y = -0.125;
    shinUpper.castShadow = true;
    lower.add(shinUpper);

    // Crisp white fetlock sock right above hoof (matching Row 2!)
    const sockMat = useWhiteSocks ? whiteMat : coatMat;
    const fetlockSock = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.068, 0.2, 14), sockMat);
    fetlockSock.position.y = -0.335;
    fetlockSock.castShadow = true;
    lower.add(fetlockSock);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.086, 0.115, 14), hoofMat);
    hoof.position.set(0, -0.465, 0.018);
    hoof.castShadow = true;
    lower.add(hoof);

    return { upper, lower };
  };

  const legs = {
    frontLeft: buildLeg(-0.2, 0.44),
    frontRight: buildLeg(0.2, 0.44),
    backLeft: buildLeg(-0.21, -0.44),
    backRight: buildLeg(0.21, -0.44),
  };

  // === SLEEK LEATHER HALTER / BRIDLE WITH BRASS RINGS (Always worn cleanly like Row 2!) ===
  const bridleGroup = new THREE.Group();
  const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 8, 18), leatherMat);
  noseband.position.set(0, -0.105, 0.285);
  noseband.rotation.x = 0.22;
  const browband = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.015, 8, 18, Math.PI), leatherMat);
  browband.position.set(0, 0.12, 0.04);
  browband.rotation.x = -0.3;
  const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.37), leatherMat);
  cheekL.position.set(-0.146, -0.02, 0.14);
  cheekL.rotation.x = 0.28;
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.146;
  const brassRingL = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 14), brassMat);
  brassRingL.rotation.y = Math.PI / 2;
  brassRingL.position.set(-0.148, -0.115, 0.31);
  const brassRingR = brassRingL.clone();
  brassRingR.position.x = 0.148;
  bridleGroup.add(noseband, browband, cheekL, cheekR, brassRingL, brassRingR);
  headPivot.add(bridleGroup);

  // === EQUESTRIAN SADDLE & NAVY ZOO SADDLE PAD (Shown during riding / walking) ===
  const tackGroup = new THREE.Group();
  bodyPivot.add(tackGroup);

  const saddlePadMat = zooSaddlePadTexture
    ? new THREE.MeshStandardMaterial({ map: zooSaddlePadTexture, roughness: 0.7 })
    : new THREE.MeshStandardMaterial({ color: 0x182b4d, roughness: 0.7 });

  const padTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.382, 0.382, 0.62, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    saddlePadMat,
  );
  padTop.rotation.x = Math.PI / 2;
  padTop.rotation.z = Math.PI;
  padTop.position.set(0, 0.02, 0.02);
  tackGroup.add(padTop);

  const leftPadFlap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.38, 0.54), saddlePadMat);
  leftPadFlap.position.set(-0.362, -0.05, 0.0);
  leftPadFlap.rotation.z = 0.08;
  const rightPadFlap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.38, 0.54), saddlePadMat);
  rightPadFlap.position.set(0.362, -0.05, 0.0);
  rightPadFlap.rotation.z = -0.08;
  tackGroup.add(leftPadFlap, rightPadFlap);

  const saddleSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), leatherMat);
  saddleSeat.position.set(0, 0.36, 0.02);
  saddleSeat.castShadow = true;
  const cantle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 14), leatherMat);
  cantle.position.set(0, 0.42, -0.18);
  cantle.rotation.x = 0.35;
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.12, 14), leatherMat);
  pommel.position.set(0, 0.41, 0.22);
  const girth = new THREE.Mesh(new THREE.TorusGeometry(0.368, 0.032, 8, 24), leatherMat);
  girth.position.set(0, 0.0, 0.06);
  tackGroup.add(saddleSeat, cantle, pommel, girth);

  for (const side of [-1, 1] as const) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.42, 0.03), leatherMat);
    strap.position.set(side * 0.375, 0.12, 0.06);
    const iron = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14), brassMat);
    iron.rotation.y = Math.PI / 2;
    iron.position.set(side * 0.375, -0.1, 0.06);
    tackGroup.add(strap, iron);
  }

  const saddleSeatAnchor = new THREE.Group();
  saddleSeatAnchor.position.set(0, 0.4, 0.02);
  bodyPivot.add(saddleSeatAnchor);

  const setEyesClosed = (closed: boolean) => {
    openEyes.visible = !closed;
    closedEyes.visible = closed;
  };

  const setTackVisible = (visible: boolean) => {
    tackGroup.visible = visible;
    // Keep sleek leather halter/bridle visible on main horse (just like Row 2!),
    // hidden only when explicitly a wild herd horse with no saddlePadTexture
    bridleGroup.visible = Boolean(zooSaddlePadTexture) || visible;
  };

  return {
    root,
    bodyPivot,
    neckPivot,
    headPivot,
    jawPivot,
    leftEar,
    rightEar,
    openEyes,
    closedEyes,
    maneTufts,
    tailPivot,
    legs,
    tackGroup,
    saddleSeatAnchor,
    setEyesClosed,
    setTackVisible,
  };
}
