import * as THREE from 'three';

export interface DolphinRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  jawPivot: THREE.Group;
  leftFlipper: THREE.Group;
  rightFlipper: THREE.Group;
  tailPivot: THREE.Group;
}

/**
 * Sleek smiling 3D Cartoon Bottlenose Dolphin ("海豚表演") matching image_bf3bc065.png:
 * - Glossy slate-blue-silver dorsal skin & luminous pearl-white underside
 * - Cheerful curved rostrum with articulated laughing lower jaw & pink mouth interior
 * - Sculpted curved dorsal fin, expressive dark eyes, pectoral flippers, and articulated tail flukes
 */
export function createDolphinModel(tintHex = 0x647892): DolphinRig {
  const root = new THREE.Group();
  root.name = 'DolphinCharacter';

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const dorsalMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    roughness: 0.16,
    metalness: 0.14,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf1f6fb,
    roughness: 0.2,
    metalness: 0.06,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0xe68899,
    roughness: 0.45,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    roughness: 0.08,
    metalness: 0.18,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Streamlined hydro-dynamic torso (facing +Z)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), dorsalMat);
  torso.scale.set(0.84, 0.88, 2.35);
  torso.position.set(0, 0.05, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Pearl-white ventral belly contour
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), bellyMat);
  belly.scale.set(0.76, 0.56, 2.05);
  belly.position.set(0, -0.14, 0.06);
  bodyPivot.add(belly);

  // Rounded forehead melon
  const melon = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), dorsalMat);
  melon.scale.set(0.88, 0.86, 1.15);
  melon.position.set(0, 0.12, 0.78);
  bodyPivot.add(melon);

  // Upper beak / rostrum
  const upperRostrum = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 8, 12), dorsalMat);
  upperRostrum.rotation.x = Math.PI / 2 - 0.08;
  upperRostrum.scale.set(1.25, 1.0, 0.75);
  upperRostrum.position.set(0, 0.04, 1.18);
  bodyPivot.add(upperRostrum);

  // Articulated smiling lower jaw
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.02, 0.92);
  bodyPivot.add(jawPivot);

  const lowerRostrum = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.3, 8, 12), bellyMat);
  lowerRostrum.rotation.x = Math.PI / 2 + 0.06;
  lowerRostrum.scale.set(1.18, 1.0, 0.72);
  lowerRostrum.position.set(0, -0.05, 0.24);
  jawPivot.add(lowerRostrum);

  const innerMouth = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mouthMat);
  innerMouth.scale.set(1.05, 0.45, 1.7);
  innerMouth.position.set(0, -0.01, 0.18);
  jawPivot.add(innerMouth);

  // Expressive friendly dark eyes with crisp white glint
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), eyeMat);
    eye.position.set(side * 0.23, 0.12, 0.92);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), glintMat);
    glint.position.set(side * 0.268, 0.145, 0.95);
    bodyPivot.add(eye, glint);
  }

  // Iconic curved dorsal fin
  const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 10), dorsalMat);
  dorsalFin.position.set(0, 0.5, -0.14);
  dorsalFin.rotation.x = -0.58;
  dorsalFin.scale.set(0.36, 1.0, 1.25);
  dorsalFin.castShadow = true;
  bodyPivot.add(dorsalFin);

  // Swept pectoral flippers
  const makeFlipper = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.28, -0.14, 0.32);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), dorsalMat);
    fin.scale.set(1.55, 0.16, 0.62);
    fin.position.set(side * 0.24, -0.08, -0.08);
    fin.rotation.y = side * -0.45;
    fin.rotation.z = side * -0.38;
    fin.castShadow = true;
    pivot.add(fin);
    return pivot;
  };
  const leftFlipper = makeFlipper(-1);
  const rightFlipper = makeFlipper(1);
  bodyPivot.add(leftFlipper, rightFlipper);

  // Articulated arched tail peduncle & crescent tail flukes
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.0, -0.82);
  bodyPivot.add(tailPivot);

  const peduncle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 0.78, 14), dorsalMat);
  peduncle.rotation.x = Math.PI / 2;
  peduncle.position.set(0, -0.02, -0.36);
  peduncle.castShadow = true;
  tailPivot.add(peduncle);

  for (const side of [-1, 1] as const) {
    const fluke = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), dorsalMat);
    fluke.scale.set(1.45, 0.14, 0.62);
    fluke.position.set(side * 0.26, -0.03, -0.78);
    fluke.rotation.y = side * 0.45;
    fluke.castShadow = true;
    tailPivot.add(fluke);
  }

  return {
    root,
    bodyPivot,
    jawPivot,
    leftFlipper,
    rightFlipper,
    tailPivot,
  };
}
