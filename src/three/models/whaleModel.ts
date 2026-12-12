import * as THREE from 'three';

export interface WhaleRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  jawPivot: THREE.Group;
  leftFlipper: THREE.Group;
  rightFlipper: THREE.Group;
  tailPivot: THREE.Group;
  flukePivot: THREE.Group;
}

/**
 * Friendly Pixar-style 3D Cartoon Blue Whale ("蓝鲸共舞") matching image_d1992a8c.png:
 * - Sunlit dappled royal-blue dorsal head & torso with bright pale-blue pleated throat/belly
 * - Expressive wide smiling lower jaw with soft pink tongue inside
 * - Big glossy dark eyes with crisp white underwater catchlights
 * - Articulated sweeping pectoral flippers & graceful articulated tail stock + flukes
 */
export function createWhaleModel(whaleSkinTex?: THREE.CanvasTexture): WhaleRig {
  const root = new THREE.Group();
  root.name = 'BlueWhaleCharacter';

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: whaleSkinTex ?? null,
    roughness: 0.28,
    metalness: 0.08,
  });
  if (!whaleSkinTex) {
    skinMat.color.setHex(0x1f62d6);
  }

  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    roughness: 0.42,
    metalness: 0.04,
  });
  const grooveMat = new THREE.MeshStandardMaterial({
    color: 0x8cc3f2,
    roughness: 0.5,
  });
  const mouthInnerMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d3d,
    roughness: 0.72,
  });
  const tongueMat = new THREE.MeshStandardMaterial({
    color: 0xf48da1,
    roughness: 0.42,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.1,
    metalness: 0.15,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Main streamlined upper whale dome & torso (facing +Z!)
  const upperHead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 22), skinMat);
  upperHead.scale.set(1.06, 0.74, 1.48);
  upperHead.position.set(0, 0.24, 0.42);
  upperHead.castShadow = true;
  bodyPivot.add(upperHead);

  // Mid torso tapering smoothly toward tail
  const midTorso = new THREE.Mesh(new THREE.SphereGeometry(0.92, 26, 20), skinMat);
  midTorso.scale.set(0.98, 0.88, 1.65);
  midTorso.position.set(0, 0.04, -0.58);
  midTorso.castShadow = true;
  bodyPivot.add(midTorso);

  // Pale underside belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.86, 22, 16), bellyMat);
  belly.scale.set(0.92, 0.52, 1.45);
  belly.position.set(0, -0.34, -0.42);
  bodyPivot.add(belly);

  // Cute small dorsal ridge fin on upper back
  const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 10), skinMat);
  dorsalFin.position.set(0, 0.82, -1.25);
  dorsalFin.rotation.x = -0.75;
  dorsalFin.scale.set(0.42, 1, 1.25);
  bodyPivot.add(dorsalFin);

  // Dark inner mouth cavity
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 14), mouthInnerMat);
  mouthCavity.scale.set(1.04, 0.48, 1.15);
  mouthCavity.position.set(0, -0.05, 0.82);
  bodyPivot.add(mouthCavity);

  // Articulated wide smiling lower jaw with pleated throat grooves & pink tongue!
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.14, 0.35);
  bodyPivot.add(jawPivot);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.88, 24, 16), bellyMat);
  lowerJaw.scale.set(1.04, 0.44, 1.38);
  lowerJaw.position.set(0, -0.14, 0.56);
  jawPivot.add(lowerJaw);

  // Characteristic blue whale throat pleats along lower jaw
  for (let i = -3; i <= 3; i++) {
    const pleat = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 1.05, 4, 8), grooveMat);
    pleat.rotation.x = Math.PI / 2;
    pleat.position.set(i * 0.17, -0.44 + Math.abs(i) * 0.035, 0.45);
    jawPivot.add(pleat);
  }

  // Cheerful rosy tongue resting inside lower jaw
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), tongueMat);
  tongue.scale.set(1.12, 0.34, 1.22);
  tongue.position.set(0, 0.06, 0.62);
  jawPivot.add(tongue);

  // Big friendly Pixar eyes with white specular glints
  for (const side of [-1, 1] as const) {
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
    eyeSocket.position.set(side * 0.88, 0.16, 0.78);
    bodyPivot.add(eyeSocket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), eyeMat);
    eye.position.set(side * 0.93, 0.16, 0.84);
    bodyPivot.add(eye);

    const glintBig = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), glintMat);
    glintBig.position.set(side * 1.01, 0.21, 0.9);
    const glintSmall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), glintMat);
    glintSmall.position.set(side * 1.0, 0.12, 0.93);
    bodyPivot.add(glintBig, glintSmall);
  }

  // Articulated Wide Sweeping Pectoral Flippers
  const createFlipper = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.84, -0.22, 0.05);

    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), skinMat);
    blade.scale.set(1.65, 0.16, 0.56);
    blade.position.set(side * 0.72, -0.08, -0.18);
    blade.rotation.y = side * -0.35;
    blade.rotation.z = side * -0.22;
    blade.castShadow = true;

    const paleUnder = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), bellyMat);
    paleUnder.scale.set(1.55, 0.1, 0.48);
    paleUnder.position.set(side * 0.72, -0.13, -0.18);
    paleUnder.rotation.y = side * -0.35;
    paleUnder.rotation.z = side * -0.22;

    pivot.add(blade, paleUnder);
    return pivot;
  };
  const leftFlipper = createFlipper(-1);
  const rightFlipper = createFlipper(1);
  bodyPivot.add(leftFlipper, rightFlipper);

  // Articulated Tapered Tail Stock + Wide Graceful Flukes
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.02, -1.78);
  bodyPivot.add(tailPivot);

  const tailStock = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.52, 1.45, 16), skinMat);
  tailStock.rotation.x = Math.PI / 2;
  tailStock.position.set(0, 0, -0.68);
  tailStock.castShadow = true;
  tailPivot.add(tailStock);

  const flukePivot = new THREE.Group();
  flukePivot.position.set(0, 0, -1.35);
  tailPivot.add(flukePivot);

  for (const side of [-1, 1] as const) {
    const fluke = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 10), skinMat);
    fluke.scale.set(1.48, 0.13, 0.72);
    fluke.position.set(side * 0.62, 0, -0.18);
    fluke.rotation.y = side * 0.42;
    fluke.castShadow = true;
    flukePivot.add(fluke);
  }

  return {
    root,
    bodyPivot,
    jawPivot,
    leftFlipper,
    rightFlipper,
    tailPivot,
    flukePivot,
  };
}
