import * as THREE from 'three';
import {
  createBubbleFaceTexture,
  createWetsuitBadgeTexture,
  createZooChestBadgeTexture,
} from '../proceduralTextures';

export type BubbleExpression = 'smile' | 'excited' | 'thinking';
export type BubbleOutfit = 'safari' | 'equestrian' | 'wetsuit';
export type BubbleProp =
  | 'none'
  | 'grassBasket'
  | 'horseBrush'
  | 'grainBasket'
  | 'musicPlayer'
  | 'fishBucket'
  | 'whistle';

export interface BubbleRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftBraid: THREE.Group;
  rightBraid: THREE.Group;
  safariHat: THREE.Group;
  equestrianHelmet: THREE.Group;
  safariTorso: THREE.Group;
  equestrianTorso: THREE.Group;
  wetsuitTorso: THREE.Group;
  safariLegsVisual: { left: THREE.Group; right: THREE.Group };
  equestrianLegsVisual: { left: THREE.Group; right: THREE.Group };
  wetsuitLegsVisual: { left: THREE.Group; right: THREE.Group };
  props: {
    grassBasket: THREE.Group;
    horseBrush: THREE.Group;
    grainBasket: THREE.Group;
    musicPlayer: THREE.Group;
    fishBucket: THREE.Group;
    whistle: THREE.Group;
  };
  thoughtBubble: THREE.Group;
  setOutfit: (outfit: BubbleOutfit) => void;
  setExpression: (expr: BubbleExpression) => void;
  setProp: (prop: BubbleProp) => void;
}

/**
 * Rebuilt 3D Pixar-style cartoon Bubble ("泡泡") matching Row 1 of image_bfbabb89.png:
 * - Adorable 3-head chibi toddler proportions with large expressive painted face & cute 3D button nose
 * - Warm chestnut-brown hair, wispy bangs, high twin braided pigtails with coral hair ties (bare-headed in safari mode!)
 * - Sand-khaki short-sleeve ranger shirt with folded collar, chest pockets, green/gold ZOO paw patch,
 *   dark brown leather belt, walkie-talkie, cuffed khaki cargo shorts, and laced chocolate-brown ankle boots
 * - Full professional Navy Equestrian outfit + black helmet + white breeches + tall boots for horse riding success!
 */
export function createBubbleModel(maxAnisotropy = 4): BubbleRig {
  const root = new THREE.Group();
  root.name = 'BubbleCharacter';

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfad2b4, roughness: 0.56, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.46, metalness: 0.06 });
  const hairTieMat = new THREE.MeshStandardMaterial({ color: 0xef5366, roughness: 0.4 });
  const khakiMat = new THREE.MeshStandardMaterial({ color: 0xd8c398, roughness: 0.78 });
  const khakiTrimMat = new THREE.MeshStandardMaterial({ color: 0xb99f72, roughness: 0.82 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x4b2c17, roughness: 0.48 });
  const bootBrownMat = new THREE.MeshStandardMaterial({ color: 0x4b2b18, roughness: 0.42, metalness: 0.05 });
  const bootSoleMat = new THREE.MeshStandardMaterial({ color: 0x24160e, roughness: 0.78 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xf4ead7, roughness: 0.85 });

  // Equestrian outfit materials (for bubble_riding_horse)
  const navyJacketMat = new THREE.MeshStandardMaterial({ color: 0x162442, roughness: 0.65 });
  const whiteBreechesMat = new THREE.MeshStandardMaterial({ color: 0xf6f7f9, roughness: 0.72 });
  const blackBootMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.2, metalness: 0.14 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0x1b202b, roughness: 0.3, metalness: 0.2 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xe8c15a, roughness: 0.26, metalness: 0.78 });

  const zooBadgeTex = createZooChestBadgeTexture(maxAnisotropy);
  const zooBadgeMat = new THREE.MeshStandardMaterial({ map: zooBadgeTex, roughness: 0.5 });

  // Ocean World Royal-Blue & Cyan Wetsuit Materials (matching image_d1992a8c & image_bf3bc065!)
  const wetsuitBlueMat = new THREE.MeshStandardMaterial({ color: 0x15429e, roughness: 0.42, metalness: 0.06 });
  const wetsuitCyanMat = new THREE.MeshStandardMaterial({ color: 0x22c8e8, roughness: 0.38, metalness: 0.06 });
  const wetsuitBeltMat = new THREE.MeshStandardMaterial({ color: 0x2a3950, roughness: 0.48 });
  const wetsuitBadgeTex = createWetsuitBadgeTexture(maxAnisotropy);
  const wetsuitBadgeMat = new THREE.MeshStandardMaterial({ map: wetsuitBadgeTex, roughness: 0.42 });

  // Painted Pixar-style face textures for each expression
  const faceTextures: Record<BubbleExpression, THREE.CanvasTexture> = {
    smile: createBubbleFaceTexture('smile', maxAnisotropy),
    excited: createBubbleFaceTexture('excited', maxAnisotropy),
    thinking: createBubbleFaceTexture('thinking', maxAnisotropy),
  };
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTextures.smile,
    roughness: 0.54,
    metalness: 0.0,
  });

  // === SAFARI RANGER TORSO (Row 1 exact match: sand-khaki shirt, collar, 2 pockets, ZOO paw patch, belt, walkie) ===
  const safariTorso = new THREE.Group();
  const sChest = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.215, 0.38, 20), khakiMat);
  sChest.position.y = 0.74;
  sChest.castShadow = true;
  safariTorso.add(sChest);

  // Soft tailored shirt collar flaps
  for (const side of [-1, 1] as const) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.03), khakiTrimMat);
    flap.position.set(side * 0.068, 0.915, 0.145);
    flap.rotation.z = side * -0.35;
    flap.rotation.y = side * -0.22;
    safariTorso.add(flap);
  }
  const sCollarNeck = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 16), khakiMat);
  sCollarNeck.rotation.x = Math.PI / 2;
  sCollarNeck.position.y = 0.935;
  safariTorso.add(sCollarNeck);

  // Two front chest pockets + ZOO paw patch on Bubble's left chest (viewer right!)
  const rightPocket = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.088, 0.022), khakiTrimMat);
  rightPocket.position.set(-0.082, 0.79, 0.172);
  safariTorso.add(rightPocket);

  const leftPocket = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.092, 0.024), zooBadgeMat);
  leftPocket.position.set(0.084, 0.79, 0.174);
  safariTorso.add(leftPocket);

  // Center shirt placket buttons
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), khakiTrimMat);
    b.position.set(0, 0.84 - i * 0.075, 0.184 + i * 0.008);
    safariTorso.add(b);
  }

  // Leather belt with brass buckle & walkie-talkie clipped to waist
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.218, 0.055, 20), beltMat);
  belt.position.y = 0.56;
  safariTorso.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.03), goldTrimMat);
  buckle.position.set(0, 0.56, 0.214);
  safariTorso.add(buckle);

  const walkie = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.105, 0.042), blackBootMat);
  walkie.position.set(-0.205, 0.585, 0.085);
  safariTorso.add(walkie);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.095, 6), blackBootMat);
  antenna.position.set(-0.218, 0.675, 0.085);
  safariTorso.add(antenna);

  // Shorts hip section
  const shortsPelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.14, 20), khakiMat);
  shortsPelvis.position.y = 0.48;
  shortsPelvis.castShadow = true;
  safariTorso.add(shortsPelvis);

  bodyPivot.add(safariTorso);

  // === EQUESTRIAN TORSO (Navy Riding Blazer + White Shirt Collar + Gold Buttons + Gold ZOO Crest) ===
  const equestrianTorso = new THREE.Group();
  const eJacket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.44, 20), navyJacketMat);
  eJacket.position.y = 0.72;
  eJacket.castShadow = true;
  equestrianTorso.add(eJacket);

  const eShirt = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 12), whiteBreechesMat);
  eShirt.rotation.x = Math.PI;
  eShirt.position.set(0, 0.87, 0.145);
  equestrianTorso.add(eShirt);

  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), goldTrimMat);
    btn.position.set(0, 0.76 - i * 0.07, 0.198 + i * 0.008);
    equestrianTorso.add(btn);
  }
  const eCrest = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.082, 0.018), goldTrimMat);
  eCrest.position.set(0.082, 0.8, 0.184);
  equestrianTorso.add(eCrest);

  equestrianTorso.visible = false;
  bodyPivot.add(equestrianTorso);

  // === OCEAN WETSUIT TORSO (Royal-Blue Suit + Bright Cyan Side Panels + White ZOO Paw + Trainer Whistle!) ===
  const wetsuitTorso = new THREE.Group();
  const wChest = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.21, 0.42, 20), wetsuitBlueMat);
  wChest.position.y = 0.72;
  wChest.castShadow = true;
  wetsuitTorso.add(wChest);

  const wCollar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 8, 16), wetsuitBlueMat);
  wCollar.rotation.x = Math.PI / 2;
  wCollar.position.y = 0.93;
  wetsuitTorso.add(wCollar);

  // Bright cyan ergonomic wetsuit side panels
  for (const side of [-1, 1] as const) {
    const cyanPanel = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.24, 6, 10), wetsuitCyanMat);
    cyanPanel.position.set(side * 0.145, 0.72, 0.085);
    cyanPanel.scale.set(0.75, 1.0, 0.55);
    wetsuitTorso.add(cyanPanel);
  }

  // White paw + ZOO chest print
  const wBadge = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.098, 0.022), wetsuitBadgeMat);
  wBadge.position.set(0.062, 0.8, 0.174);
  wetsuitTorso.add(wBadge);

  // Dark trainer belt + silver buckle + walkie
  const wBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.206, 0.212, 0.056, 20), wetsuitBeltMat);
  wBelt.position.y = 0.56;
  wetsuitTorso.add(wBelt);
  const wBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.058, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.6 }),
  );
  wBuckle.position.set(0, 0.56, 0.21);
  wetsuitTorso.add(wBuckle);

  // Golden trainer whistle on lanyard hanging over chest
  const wLanyard = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.007, 6, 16, Math.PI), wetsuitBeltMat);
  wLanyard.position.set(0, 0.86, 0.145);
  wLanyard.rotation.x = 0.45;
  wLanyard.rotation.z = Math.PI;
  const wNeckWhistle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.055, 10), goldTrimMat);
  wNeckWhistle.position.set(0.0, 0.72, 0.195);
  wetsuitTorso.add(wLanyard, wNeckWhistle);

  const wPelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.215, 0.14, 20), wetsuitBlueMat);
  wPelvis.position.y = 0.48;
  wPelvis.castShadow = true;
  wetsuitTorso.add(wPelvis);

  wetsuitTorso.visible = false;
  bodyPivot.add(wetsuitTorso);

  // === HEAD GROUP (Large adorable Pixar toddler head!) ===
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.09, 14), skinMat);
  neck.position.y = 0.03;
  headGroup.add(neck);

  // Main head sphere with UV-oriented painted Pixar face on +Z!
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.285, 32, 24), faceMat);
  head.position.y = 0.3;
  head.rotation.y = -Math.PI / 2; // Align sphere UV seam to back (-Z), center of texture directly on +Z face!
  head.scale.set(0.98, 0.97, 1.04); // Subtle adorable wide chubby toddler cheeks
  head.castShadow = true;
  headGroup.add(head);

  // Cute 3D button nose sticking softly out
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), skinMat);
  nose.position.set(0, 0.28, 0.282);
  nose.scale.set(1.1, 0.88, 0.85);
  headGroup.add(nose);

  // Soft ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 10), skinMat);
    ear.position.set(side * 0.278, 0.285, -0.01);
    ear.scale.set(0.68, 1.05, 0.85);
    headGroup.add(ear);
  }

  // Lush chestnut-brown hair dome & feathery front bangs (matching Row 1!)
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.298, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat,
  );
  hairBack.position.set(0, 0.315, -0.025);
  hairBack.rotation.x = -0.32;
  hairBack.castShadow = true;
  headGroup.add(hairBack);

  // Side crown hair volumes
  for (const side of [-1, 1] as const) {
    const sideHair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), hairMat);
    sideHair.position.set(side * 0.21, 0.36, -0.08);
    sideHair.scale.set(0.8, 1.15, 1.1);
    headGroup.add(sideHair);
  }

  // Feathery parted toddler bangs across forehead
  const bangSpecs = [
    [-0.17, 0.45, 0.19, 0.45, 0.24, 0.085],
    [-0.10, 0.48, 0.23, 0.26, 0.26, 0.09],
    [-0.03, 0.49, 0.245, 0.08, 0.28, 0.075],
    [0.05, 0.485, 0.242, -0.14, 0.27, 0.085],
    [0.12, 0.465, 0.22, -0.32, 0.24, 0.09],
    [0.18, 0.43, 0.18, -0.5, 0.22, 0.085],
  ];
  for (const [bx, by, bz, rz, rx, len] of bangSpecs) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, len, 5, 8), hairMat);
    strand.position.set(bx, by, bz);
    strand.rotation.set(rx, 0, rz);
    headGroup.add(strand);
  }

  // Twin High Braided Pigtails with coral elastic hair ties (exact Row 1 silhouette!)
  const createBraid = (side: -1 | 1) => {
    const braid = new THREE.Group();
    braid.position.set(side * 0.27, 0.34, -0.06);

    // Top coral hair band
    const topTie = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.014, 8, 14), hairTieMat);
    topTie.rotation.y = Math.PI / 2;
    braid.add(topTie);

    // Sculpted interlocking braid segments
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.044 - i * 0.0045, 10, 8), hairMat);
      seg.position.set(
        side * (0.035 + i * 0.024),
        -0.035 - i * 0.055,
        -0.01 - i * 0.012,
      );
      seg.scale.set(0.95, 1.15, 0.88);
      seg.castShadow = true;
      braid.add(seg);
    }

    // Bottom coral tie + cute wispy braid tassel tip
    const bottomTie = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.01, 6, 12), hairTieMat);
    bottomTie.position.set(side * 0.145, -0.285, -0.062);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.085, 8), hairMat);
    tip.position.set(side * 0.165, -0.335, -0.068);
    tip.rotation.z = side * 0.35;
    tip.rotation.x = Math.PI;
    braid.add(bottomTie, tip);

    return braid;
  };
  const leftBraid = createBraid(-1);
  const rightBraid = createBraid(1);
  headGroup.add(leftBraid, rightBraid);

  // Cute thought bubble for failure state
  const thoughtBubble = new THREE.Group();
  thoughtBubble.position.set(0.36, 0.62, 0.08);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const dot1 = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), cloudMat);
  const dot2 = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), cloudMat);
  dot2.position.set(0.055, 0.075, 0);
  const mainCloud = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), cloudMat);
  mainCloud.position.set(0.13, 0.21, 0);
  mainCloud.scale.set(1.15, 0.95, 0.65);
  const qMark = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 12, Math.PI * 1.3), goldTrimMat);
  qMark.position.set(0.13, 0.23, 0.072);
  const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), goldTrimMat);
  qDot.position.set(0.13, 0.165, 0.072);
  thoughtBubble.add(dot1, dot2, mainCloud, qMark, qDot);
  thoughtBubble.visible = false;
  headGroup.add(thoughtBubble);

  // Keep safariHat group empty/hidden by default to faithfully match Row 1 bare-headed look!
  const safariHat = new THREE.Group();
  safariHat.visible = false;
  headGroup.add(safariHat);

  // Professional Black Children's Equestrian Helmet (shown ONLY in horse riding success scene!)
  const equestrianHelmet = new THREE.Group();
  equestrianHelmet.position.set(0, 0.37, -0.01);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.312, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    helmetMat,
  );
  dome.castShadow = true;
  equestrianHelmet.add(dome);
  const ventStripe = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.011, 8, 24, Math.PI), goldTrimMat);
  ventStripe.rotation.y = Math.PI / 2;
  ventStripe.position.y = 0.04;
  equestrianHelmet.add(ventStripe);
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.022, 16, 1, false, -0.8, 1.6),
    helmetMat,
  );
  visor.position.set(0, -0.005, 0.16);
  visor.rotation.x = 0.22;
  equestrianHelmet.add(visor);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.01, 6, 18, Math.PI), blackBootMat);
  strap.rotation.z = Math.PI;
  strap.position.set(0, -0.07, 0.04);
  equestrianHelmet.add(strap);
  equestrianHelmet.visible = false;
  headGroup.add(equestrianHelmet);

  // === ARMS (Rolled khaki short sleeves + bare cute forearms OR Navy long sleeves + black gloves) ===
  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.225, 0.875, 0);

    const safariSleeve = new THREE.Group();
    const sSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.1, 6, 12), khakiMat);
    sSleeve.position.y = -0.065;
    sSleeve.castShadow = true;
    const sCuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 6, 14), khakiTrimMat);
    sCuff.rotation.x = Math.PI / 2;
    sCuff.position.y = -0.125;
    safariSleeve.add(sSleeve, sCuff);
    pivot.add(safariSleeve);

    const eqSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 6, 12), navyJacketMat);
    eqSleeve.position.y = -0.145;
    eqSleeve.castShadow = true;
    eqSleeve.visible = false;
    pivot.add(eqSleeve);

    const wetsuitSleeve = new THREE.Group();
    const wsUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 12), wetsuitBlueMat);
    wsUpper.position.y = -0.09;
    wsUpper.castShadow = true;
    const wsTrim = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.012, 6, 12), wetsuitCyanMat);
    wsTrim.rotation.x = Math.PI / 2;
    wsTrim.position.y = -0.16;
    wetsuitSleeve.add(wsUpper, wsTrim);
    wetsuitSleeve.visible = false;
    pivot.add(wetsuitSleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.16, 6, 12), skinMat);
    forearm.position.y = -0.215;
    forearm.castShadow = true;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
    hand.position.y = -0.32;
    pivot.add(hand);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), blackBootMat);
    glove.position.y = -0.32;
    glove.visible = false;
    pivot.add(glove);

    pivot.userData = { safariSleeve, eqSleeve, wetsuitSleeve, forearm, hand, glove };
    return pivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPivot.add(leftArm, rightArm);

  // === LEGS (Row 1 exact match: khaki shorts cuff + bare calves + rolled socks + chocolate laced boots!) ===
  const buildLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.105, 0.48, 0);

    // Safari Shorts + Bare Calf + Laced Brown Ankle Boots
    const safariVis = new THREE.Group();
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.17, 14), khakiMat);
    shortLeg.position.y = -0.075;
    shortLeg.castShadow = true;
    const shortCuff = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 14), khakiTrimMat);
    shortCuff.rotation.x = Math.PI / 2;
    shortCuff.position.y = -0.155;

    const bareLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.16, 12), skinMat);
    bareLeg.position.y = -0.23;
    bareLeg.castShadow = true;

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.056, 0.045, 12), sockMat);
    sock.position.y = -0.295;

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.058, 0.145, 14), bootBrownMat);
    bootShaft.position.y = -0.375;
    bootShaft.castShadow = true;

    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.09, 6, 12), bootBrownMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.position.set(0, -0.435, 0.042);
    bootFoot.castShadow = true;

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, 0.195), bootSoleMat);
    bootSole.position.set(0, -0.468, 0.038);

    safariVis.add(shortLeg, shortCuff, bareLeg, sock, bootShaft, bootFoot, bootSole);
    pivot.add(safariVis);

    // Equestrian White Breeches + Tall Glossy Black Leather Riding Boots
    const eqVis = new THREE.Group();
    const eBreeches = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.16, 6, 12), whiteBreechesMat);
    eBreeches.position.y = -0.12;
    eBreeches.castShadow = true;
    const eBootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.26, 14), blackBootMat);
    eBootShaft.position.y = -0.32;
    eBootShaft.castShadow = true;
    const eBootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.095, 6, 12), blackBootMat);
    eBootFoot.rotation.x = Math.PI / 2;
    eBootFoot.position.set(0, -0.445, 0.045);
    eqVis.add(eBreeches, eBootShaft, eBootFoot);
    eqVis.visible = false;
    pivot.add(eqVis);

    // Ocean Wetsuit Full Royal-Blue Leg + Cyan Side Stripe + Bare Swim Feet
    const wetsuitVis = new THREE.Group();
    const wLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.054, 0.34, 14), wetsuitBlueMat);
    wLeg.position.y = -0.175;
    wLeg.castShadow = true;
    const wStripe = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.3, 0.046), wetsuitCyanMat);
    wStripe.position.set(side * 0.062, -0.17, 0);
    const wAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.08, 10), skinMat);
    wAnkle.position.y = -0.38;
    const wFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.08, 6, 10), skinMat);
    wFoot.rotation.x = Math.PI / 2;
    wFoot.position.set(0, -0.435, 0.04);
    wetsuitVis.add(wLeg, wStripe, wAnkle, wFoot);
    wetsuitVis.visible = false;
    pivot.add(wetsuitVis);

    return { pivot, safariVis, eqVis, wetsuitVis };
  };

  const lLegBuilt = buildLeg(-1);
  const rLegBuilt = buildLeg(1);
  const leftLeg = lLegBuilt.pivot;
  const rightLeg = rLegBuilt.pivot;
  bodyPivot.add(leftLeg, rightLeg);

  // === INTERACTION PROPS ===
  const basketMat = new THREE.MeshStandardMaterial({ color: 0xc28a48, roughness: 0.85 });
  const freshGrassMat = new THREE.MeshStandardMaterial({ color: 0x4fc43d, roughness: 0.76 });
  const goldenGrainMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.62 });

  // 1. Fresh Grass Basket
  const grassBasket = new THREE.Group();
  const gbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.125, 0.15, 14), basketMat);
  const gbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.017, 6, 16, Math.PI), basketMat);
  gbHandle.position.y = 0.075;
  grassBasket.add(gbBody, gbHandle);
  for (let i = 0; i < 9; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.15, 6), freshGrassMat);
    const angle = (i / 9) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 0.068, 0.105, Math.sin(angle) * 0.068);
    blade.rotation.set(Math.sin(angle) * 0.3, 0, -Math.cos(angle) * 0.3);
    grassBasket.add(blade);
  }
  grassBasket.position.set(0, -0.42, 0.1);
  grassBasket.visible = false;
  rightArm.add(grassBasket);

  // 2. Dedicated Horse Grooming Brush
  const horseBrush = new THREE.Group();
  const brushBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, 0.038, 0.165),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.48 }),
  );
  const bristles = new THREE.Mesh(
    new THREE.BoxGeometry(0.078, 0.044, 0.145),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 }),
  );
  bristles.position.y = -0.038;
  horseBrush.add(brushBack, bristles);
  horseBrush.position.set(0, -0.35, 0.07);
  horseBrush.visible = false;
  rightArm.add(horseBrush);

  // 3. Grain Basket for Peacock
  const grainBasket = new THREE.Group();
  const grBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.13, 14), basketMat);
  const grMound = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 8), goldenGrainMat);
  grMound.scale.set(1, 0.45, 1);
  grMound.position.y = 0.06;
  const grHandle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 6, 16, Math.PI), basketMat);
  grHandle.position.y = 0.06;
  grainBasket.add(grBody, grMound, grHandle);
  grainBasket.position.set(0, -0.4, 0.09);
  grainBasket.visible = false;
  rightArm.add(grainBasket);

  // 4. Cute Small Portable Music Player
  const musicPlayer = new THREE.Group();
  const mpBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.145, 0.088),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.34 }),
  );
  const mpSpeakerL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 }),
  );
  mpSpeakerL.rotation.x = Math.PI / 2;
  mpSpeakerL.position.set(-0.048, 0, 0.046);
  const mpSpeakerR = mpSpeakerL.clone();
  mpSpeakerR.position.x = 0.048;
  const mpHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.058, 0.012, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 }),
  );
  mpHandle.position.y = 0.072;
  musicPlayer.add(mpBody, mpSpeakerL, mpSpeakerR, mpHandle);
  musicPlayer.position.set(0, -0.36, 0.11);
  musicPlayer.visible = false;
  rightArm.add(musicPlayer);

  // 5. Silver Trainer Fish Bucket for Dolphin Show ("喂小鱼")
  const fishBucket = new THREE.Group();
  const metalBucketMat = new THREE.MeshStandardMaterial({
    color: 0xd1d9e2,
    roughness: 0.28,
    metalness: 0.72,
  });
  const fishSilverMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.55,
  });
  const fbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.21, 16), metalBucketMat);
  fbBody.castShadow = true;
  const fbRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.012, 6, 18), metalBucketMat);
  fbRim.rotation.x = Math.PI / 2;
  fbRim.position.y = 0.105;
  const fbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.01, 6, 16, Math.PI), metalBucketMat);
  fbHandle.position.y = 0.105;
  fishBucket.add(fbBody, fbRim, fbHandle);
  for (let i = 0; i < 4; i++) {
    const fish = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 8), fishSilverMat);
    const a = (i / 4) * Math.PI * 2;
    fish.position.set(Math.cos(a) * 0.048, 0.125, Math.sin(a) * 0.048);
    fish.rotation.z = Math.cos(a) * 0.35;
    fish.rotation.x = Math.sin(a) * 0.35;
    fishBucket.add(fish);
  }
  fishBucket.position.set(0, -0.44, 0.06);
  fishBucket.visible = false;
  rightArm.add(fishBucket);

  // 6. Golden Trainer Whistle held in right hand ("吹响口哨")
  const whistle = new THREE.Group();
  const whBody = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.075, 12), goldTrimMat);
  whBody.rotation.x = Math.PI / 2;
  const whTip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.024, 0.05), goldTrimMat);
  whTip.position.set(0, 0.008, -0.045);
  whistle.add(whBody, whTip);
  whistle.position.set(0, -0.33, 0.06);
  whistle.visible = false;
  rightArm.add(whistle);

  const setOutfit = (outfit: BubbleOutfit) => {
    const isSafari = outfit === 'safari';
    const isEq = outfit === 'equestrian';
    const isWetsuit = outfit === 'wetsuit';

    safariTorso.visible = isSafari;
    safariHat.visible = false;
    equestrianTorso.visible = isEq;
    equestrianHelmet.visible = isEq;
    wetsuitTorso.visible = isWetsuit;

    lLegBuilt.safariVis.visible = isSafari;
    rLegBuilt.safariVis.visible = isSafari;
    lLegBuilt.eqVis.visible = isEq;
    rLegBuilt.eqVis.visible = isEq;
    lLegBuilt.wetsuitVis.visible = isWetsuit;
    rLegBuilt.wetsuitVis.visible = isWetsuit;

    for (const arm of [leftArm, rightArm]) {
      const ud = arm.userData;
      ud.safariSleeve.visible = isSafari;
      ud.eqSleeve.visible = isEq;
      ud.wetsuitSleeve.visible = isWetsuit;
      ud.forearm.visible = !isEq;
      ud.hand.visible = !isEq;
      ud.glove.visible = isEq;
    }
  };

  const setExpression = (expr: BubbleExpression) => {
    faceMat.map = faceTextures[expr];
    faceMat.needsUpdate = true;
    thoughtBubble.visible = expr === 'thinking';
  };

  const setProp = (prop: BubbleProp) => {
    grassBasket.visible = prop === 'grassBasket';
    horseBrush.visible = prop === 'horseBrush';
    grainBasket.visible = prop === 'grainBasket';
    musicPlayer.visible = prop === 'musicPlayer';
    fishBucket.visible = prop === 'fishBucket';
    whistle.visible = prop === 'whistle';
  };

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftBraid,
    rightBraid,
    safariHat,
    equestrianHelmet,
    safariTorso,
    equestrianTorso,
    wetsuitTorso,
    safariLegsVisual: { left: lLegBuilt.safariVis, right: rLegBuilt.safariVis },
    equestrianLegsVisual: { left: lLegBuilt.eqVis, right: rLegBuilt.eqVis },
    wetsuitLegsVisual: { left: lLegBuilt.wetsuitVis, right: rLegBuilt.wetsuitVis },
    props: { grassBasket, horseBrush, grainBasket, musicPlayer, fishBucket, whistle },
    thoughtBubble,
    setOutfit,
    setExpression,
    setProp,
  };
}
