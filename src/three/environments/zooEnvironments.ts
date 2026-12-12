import * as THREE from 'three';
import { createHorseModel, type HorsePalette, type HorseRig } from '../models/horseModel';

export interface ReefFishItem {
  group: THREE.Group;
  radius: number;
  baseY: number;
  speed: number;
  phase: number;
}

export interface ZooEnvironments {
  commonWorld: THREE.Group;
  zooGateGroup: THREE.Group;
  horseWorld: THREE.Group;
  peacockWorld: THREE.Group;
  whaleWorld: THREE.Group;
  dolphinWorld: THREE.Group;
  clouds: THREE.Group[];
  troughGrassMound: THREE.Mesh;
  feedingTroughPos: THREE.Vector3;
  grainDishMound: THREE.Mesh;
  grainDishPos: THREE.Vector3;
  herdHorses: { rig: HorseRig; baseOffset: THREE.Vector3; speedFactor: number; phase: number }[];
  prairieScrollGroup: THREE.Group;
  reefFish: ReefFishItem[];
  kelpBlades: THREE.Mesh[];
  poolWater: THREE.Mesh;
}

function createTree(trunkMat: THREE.Material, foliageColor: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 10), trunkMat);
  trunk.position.y = 0.9;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.82 });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat);
  c1.position.set(0, 2.25, 0);
  c1.scale.set(1.1, 0.92, 1.05);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 1), leafMat);
  c2.position.set(0.62, 1.9, 0.35);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), leafMat);
  c3.position.set(-0.58, 1.95, -0.28);
  g.add(c1, c2, c3);

  g.scale.setScalar(scale);
  return g;
}

function createFlowerCluster(x: number, z: number, petalColor: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.85 });
  const petalMat = new THREE.MeshStandardMaterial({ color: petalColor, roughness: 0.6 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });

  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * 0.14;
    const oz = ((i % 2) - 0.5) * 0.12;
    const h = 0.22 + (i % 2) * 0.08;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, h, 6), stemMat);
    stem.position.set(ox, h * 0.5, oz);
    const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), petalMat);
    bloom.position.set(ox, h + 0.03, oz);
    bloom.scale.set(1.2, 0.55, 1.2);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), centerMat);
    core.position.set(ox, h + 0.055, oz);
    g.add(stem, bloom, core);
  }
  return g;
}

function createCloud(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const puffs = [
    [0, 0, 0, 1.3],
    [-1.0, -0.15, 0.1, 0.95],
    [1.05, -0.1, -0.1, 1.0],
    [0.4, 0.45, 0, 0.85],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function createCoralCluster(x: number, y: number, z: number, color: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const h = 0.42 + (i % 3) * 0.22;
    const branch = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, h, 6, 8), mat);
    branch.position.set(Math.cos(a) * 0.18, h * 0.5, Math.sin(a) * 0.18);
    branch.rotation.z = -Math.cos(a) * 0.32;
    branch.rotation.x = Math.sin(a) * 0.32;
    g.add(branch);
  }
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.32, 1),
    new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.9 }),
  );
  rock.scale.set(1.3, 0.55, 1.2);
  g.add(rock);
  g.scale.setScalar(scale);
  return g;
}

function createReefFish(isClownfish: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyColor = isClownfish ? 0xff731d : 0xfacc15;
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bodyMat);
  body.scale.set(0.55, 0.85, 1.35);
  g.add(body);

  if (isClownfish) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.045, 10), stripeMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.scale.set(0.95, 1, 1.3);
    g.add(stripe);
  }

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 6), bodyMat);
  tail.rotation.x = Math.PI / 2;
  tail.scale.set(0.35, 1, 1);
  tail.position.z = -0.17;
  g.add(tail);

  return g;
}

export function createZooEnvironments(textures: {
  grassTex: THREE.CanvasTexture;
  woodTex: THREE.CanvasTexture;
  zooSignTex: THREE.CanvasTexture;
  oceanBannerTex: THREE.CanvasTexture;
}): ZooEnvironments {
  const commonWorld = new THREE.Group();
  const zooGateGroup = new THREE.Group();
  const horseWorld = new THREE.Group();
  const peacockWorld = new THREE.Group();
  const whaleWorld = new THREE.Group();
  const dolphinWorld = new THREE.Group();

  // === COMMON SUNLIT MEADOW & HORIZON HILLS ===
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grassTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  commonWorld.add(ground);

  // Soft distant green rolling hills ringing the horizon (no floating void!)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x62b052, roughness: 0.95 });
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const dist = 42 + (i % 3) * 8;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(14 + (i % 4) * 3, 18, 12), hillMat);
    hill.scale.set(1.5, 0.42, 1.2);
    hill.position.set(Math.cos(angle) * dist, -1.6, Math.sin(angle) * dist);
    commonWorld.add(hill);
  }

  // Fluffy Drifting Clouds
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const c = createCloud(1.3 + (i % 3) * 0.55);
    c.position.set(-28 + i * 7.5, 11 + (i % 3) * 2.4, -22 - (i % 4) * 6);
    commonWorld.add(c);
    clouds.push(c);
  }

  // === ZOO ENTRANCE ARCH (Intro & Hub Landmark) ===
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodTex, roughness: 0.78 });
  const signMat = new THREE.MeshStandardMaterial({ map: textures.zooSignTex, roughness: 0.65 });

  const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.4, 12), woodMat);
  leftPost.position.set(-3.2, 2.2, -3.4);
  leftPost.castShadow = true;
  const rightPost = leftPost.clone();
  rightPost.position.x = 3.2;

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.42, 0.48), woodMat);
  topBeam.position.set(0, 4.35, -3.4);
  topBeam.castShadow = true;

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.45, 0.24), signMat);
  signBoard.position.set(0, 3.65, -3.35);
  signBoard.castShadow = true;

  zooGateGroup.add(leftPost, rightPost, topBeam, signBoard);

  // Decorative path under arch
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xe6cfa8, roughness: 0.9 });
  const entryPath = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 0.04, 24), pathMat);
  entryPath.position.set(0, 0.02, -0.2);
  entryPath.scale.set(1.1, 1, 1.9);
  entryPath.receiveShadow = true;
  zooGateGroup.add(entryPath);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.88 });
  zooGateGroup.add(
    createTree(trunkMat, 0x4ca94c, 1.25).translateX(-5.8).translateZ(-4.5),
    createTree(trunkMat, 0x5cbd50, 1.1).translateX(6.1).translateZ(-4.2),
    createTree(trunkMat, 0x3d9444, 1.35).translateX(-8.5).translateZ(-8.5),
    createTree(trunkMat, 0x54b54a, 1.3).translateX(8.4).translateZ(-8.8),
  );

  // === HORSE PARADISE WORLD ===
  // Scrolling prairie props group (trees, flowers, wooden fences) for walking & prairie galloping!
  const prairieScrollGroup = new THREE.Group();
  horseWorld.add(prairieScrollGroup);

  // White/wood paddock rail fence along the background
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0xeadfce, roughness: 0.75 });
  for (let i = -8; i <= 8; i++) {
    const x = i * 3.2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.18), fenceWoodMat);
    post.position.set(x, 0.67, -5.8);
    post.castShadow = true;
    prairieScrollGroup.add(post);

    if (i < 8) {
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.11, 0.09), fenceWoodMat);
      railTop.position.set(x + 1.6, 1.05, -5.8);
      const railMid = railTop.clone();
      railMid.position.y = 0.58;
      prairieScrollGroup.add(railTop, railMid);
    }
  }

  // Lush broadleaf trees lining the meadow
  const treeColors = [0x4ba848, 0x5ec052, 0x3e9341, 0x69c75a];
  for (let i = 0; i < 14; i++) {
    const tx = -26 + i * 4.2 + (i % 2) * 1.1;
    const tz = -8.5 - (i % 3) * 3.2;
    const tree = createTree(trunkMat, treeColors[i % treeColors.length], 1.15 + (i % 3) * 0.25);
    tree.position.set(tx, 0, tz);
    prairieScrollGroup.add(tree);
  }

  // Cheerful wildflowers scattered across the meadow
  const flowerPalette = [0xf472b6, 0xfbbf24, 0xfb7185, 0xa78bfa, 0xffffff];
  for (let i = 0; i < 28; i++) {
    const fx = -20 + ((i * 3.7) % 40);
    const fz = -4.2 + ((i * 2.9) % 8.4);
    if (Math.abs(fx) < 2.4 && Math.abs(fz) < 1.8) continue; // keep center actor area clean
    prairieScrollGroup.add(createFlowerCluster(fx, fz, flowerPalette[i % flowerPalette.length]));
  }

  // Dedicated Wooden Feeding Trough for Horse "喂草料"
  const feedingTroughPos = new THREE.Vector3(0.25, 0, 1.35);
  const troughGroup = new THREE.Group();
  troughGroup.position.copy(feedingTroughPos);

  const troughBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.58), woodMat);
  troughBody.position.y = 0.42;
  troughBody.castShadow = true;
  troughBody.receiveShadow = true;
  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), woodMat);
      leg.position.set(sx, 0.22, sz);
      troughGroup.add(leg);
    }
  }
  const troughInner = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.12, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x59361a, roughness: 0.9 }),
  );
  troughInner.position.y = 0.58;

  // Fresh green grass mound inside trough (scales up when Bubble pours grass!)
  const troughGrassMound = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.42, 1),
    new THREE.MeshStandardMaterial({ color: 0x52c443, roughness: 0.8 }),
  );
  troughGrassMound.scale.set(1.15, 0.52, 0.65);
  troughGrassMound.position.set(0, 0.64, 0);
  troughGrassMound.visible = false;

  troughGroup.add(troughBody, troughInner, troughGrassMound);
  horseWorld.add(troughGroup);

  // Background Herd of 5 Different Colored Horses (grazing in normal play, galloping across prairie in success!)
  const herdPalettes: { palette: HorsePalette; offset: THREE.Vector3; speed: number }[] = [
    {
      palette: { coat: 0xf0eee9, mane: 0xd9d4c7, muzzle: 0xd6c8be, blaze: false }, // White stallion
      offset: new THREE.Vector3(-4.2, 0, -2.6),
      speed: 1.06,
    },
    {
      palette: { coat: 0xd8a156, mane: 0xf4e4ba, muzzle: 0xc28a46, blaze: true }, // Golden Palomino
      offset: new THREE.Vector3(3.8, 0, -3.1),
      speed: 0.98,
    },
    {
      palette: { coat: 0x3e2618, mane: 0x1b100a, muzzle: 0x2a180f, blaze: false }, // Dark Bay
      offset: new THREE.Vector3(-6.8, 0, -4.4),
      speed: 1.12,
    },
    {
      palette: { coat: 0xa54b27, mane: 0x4b2210, muzzle: 0x863b1c, blaze: true }, // Chestnut
      offset: new THREE.Vector3(6.4, 0, -4.8),
      speed: 1.02,
    },
    {
      palette: { coat: 0x7b4e2d, mane: 0x26150b, muzzle: 0x5c381f, blaze: true }, // Warm Bay
      offset: new THREE.Vector3(-1.4, 0, -4.6),
      speed: 0.95,
    },
  ];

  const herdHorses = herdPalettes.map((item, idx) => {
    const rig = createHorseModel(item.palette);
    rig.setTackVisible(false);
    rig.root.scale.setScalar(0.88 + (idx % 2) * 0.07);
    rig.root.position.copy(item.offset);
    rig.root.rotation.y = idx % 2 === 0 ? 0.6 : -0.7;
    horseWorld.add(rig.root);
    return {
      rig,
      baseOffset: item.offset.clone(),
      speedFactor: item.speed,
      phase: idx * 1.35,
    };
  });

  // === PEACOCK GARDEN WORLD ===
  // Stone courtyard patio + floral garden archway + blooming flower beds
  const patioMat = new THREE.MeshStandardMaterial({ color: 0xebe1cf, roughness: 0.86 });
  const patio = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.0, 0.05, 32), patioMat);
  patio.position.set(0, 0.025, 0);
  patio.receiveShadow = true;
  peacockWorld.add(patio);

  // Decorative garden archway behind peacock
  const archMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e7, roughness: 0.72 });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.8 });
  const archPillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 10), archMat);
  archPillarL.position.set(-2.3, 1.55, -3.2);
  archPillarL.castShadow = true;
  const archPillarR = archPillarL.clone();
  archPillarR.position.x = 2.3;
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.14, 10, 28, Math.PI), archMat);
  archTop.position.set(0, 3.05, -3.2);
  archTop.castShadow = true;
  peacockWorld.add(archPillarL, archPillarR, archTop);

  // Blooming rose garland along archway
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), vineMat);
    leaf.position.set(Math.cos(a) * 2.3, 3.05 + Math.sin(a) * 2.3, -3.12);
    const rose = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf472b6 : 0xfbbf24, roughness: 0.55 }),
    );
    rose.position.set(Math.cos(a) * 2.3, 3.05 + Math.sin(a) * 2.3, -2.96);
    peacockWorld.add(leaf, rose);
  }

  // Lush blooming garden shrubs & flowers around perimeter
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const r = 4.6 + (i % 2) * 0.8;
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.75 + (i % 3) * 0.18, 1),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x3ea856 : 0x2f8f4e, roughness: 0.84 }),
    );
    bush.position.set(Math.cos(angle) * r, 0.42, Math.sin(angle) * r - 0.6);
    bush.scale.set(1.2, 0.78, 1.1);
    bush.castShadow = true;
    peacockWorld.add(bush);
    peacockWorld.add(
      createFlowerCluster(
        Math.cos(angle) * (r - 0.7),
        Math.sin(angle) * (r - 0.7) - 0.5,
        flowerPalette[i % flowerPalette.length],
      ),
    );
  }

  peacockWorld.add(
    createTree(trunkMat, 0x4ca94c, 1.15).translateX(-6.5).translateZ(-5.2),
    createTree(trunkMat, 0x58ba54, 1.25).translateX(6.4).translateZ(-5.5),
    createTree(trunkMat, 0x3b8f48, 1.1).translateX(-4.6).translateZ(-8.2),
    createTree(trunkMat, 0x52b04e, 1.2).translateX(4.8).translateZ(-8.4),
  );

  // Dedicated Peacock Grain Feeding Area ("喂食谷物")
  const grainDishPos = new THREE.Vector3(0.05, 0, 1.05);
  const dishGroup = new THREE.Group();
  dishGroup.position.copy(grainDishPos);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.78 });
  const dishBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 18), stoneMat);
  dishBase.position.y = 0.06;
  dishBase.receiveShadow = true;
  const dishRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.05, 8, 20), stoneMat);
  dishRim.rotation.x = Math.PI / 2;
  dishRim.position.y = 0.12;

  const grainDishMound = new THREE.Mesh(
    new THREE.ConeGeometry(0.35, 0.18, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.62 }),
  );
  grainDishMound.position.y = 0.15;
  grainDishMound.visible = false;

  dishGroup.add(dishBase, dishRim, grainDishMound);
  peacockWorld.add(dishGroup);

  // === BLUE WHALE UNDERWATER CORAL WORLD ("蓝鲸共舞") ===
  const seabedMat = new THREE.MeshStandardMaterial({ color: 0x62b7d4, roughness: 0.92 });
  const seabed = new THREE.Mesh(new THREE.CircleGeometry(46, 36), seabedMat);
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = -1.25;
  seabed.receiveShadow = true;
  whaleWorld.add(seabed);

  // Shimmering translucent ocean surface canopy high overhead
  const surfaceCanopy = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 54),
    new THREE.MeshBasicMaterial({
      color: 0xcffafe,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  surfaceCanopy.rotation.x = Math.PI / 2;
  surfaceCanopy.position.y = 6.2;
  whaleWorld.add(surfaceCanopy);

  // Vibrant colorful coral reef ring along the ocean floor
  const coralColors = [0xfb7185, 0xfbbf24, 0xc084fc, 0x38bdf8, 0xf97316, 0x34d399];
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 4.2 + (i % 3) * 1.45;
    const coral = createCoralCluster(
      Math.cos(angle) * dist,
      -1.2,
      Math.sin(angle) * dist - 1.2,
      coralColors[i % coralColors.length],
      0.85 + (i % 4) * 0.28,
    );
    whaleWorld.add(coral);
  }

  // Swaying underwater kelp fronds
  const kelpBlades: THREE.Mesh[] = [];
  const kelpMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 1.6 - Math.PI * 0.8;
    const h = 1.6 + (i % 3) * 0.65;
    const blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, h, 4, 8), kelpMat);
    blade.position.set(Math.sin(a) * 5.6, -1.2 + h * 0.5, -3.2 - Math.cos(a) * 2.2);
    blade.scale.set(1.6, 1, 0.35);
    whaleWorld.add(blade);
    kelpBlades.push(blade);
  }

  // School of cheerful clownfish & yellow tangs swimming around the reef
  const reefFish: ReefFishItem[] = [];
  for (let i = 0; i < 10; i++) {
    const fish = createReefFish(i % 2 === 0);
    fish.scale.setScalar(0.85 + (i % 3) * 0.22);
    whaleWorld.add(fish);
    reefFish.push({
      group: fish,
      radius: 2.3 + (i % 4) * 0.72,
      baseY: -0.25 + (i % 5) * 0.45,
      speed: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.16),
      phase: i * 0.72,
    });
  }

  // === DOLPHIN SHOW OCEAN WORLD STADIUM ("海豚表演") ===
  // Deep turquoise stadium pool basin & gleaming water surface
  const poolFloor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 36),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.8 }),
  );
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.set(0.8, -0.85, -1.2);
  dolphinWorld.add(poolFloor);

  const poolWater = new THREE.Mesh(
    new THREE.CircleGeometry(13.8, 36),
    new THREE.MeshStandardMaterial({
      color: 0x16b8f3,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.84,
    }),
  );
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(0.8, 0.08, -1.2);
  poolWater.receiveShadow = true;
  dolphinWorld.add(poolWater);

  // Poolside trainer deck platform on the left where Bubble stands!
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xefe9de, roughness: 0.65 });
  const deckEdgeBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
  const deckEdgeWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });

  const trainerDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.68, 4.6), deckMat);
  trainerDeck.position.set(-2.35, 0.14, 0.85);
  trainerDeck.receiveShadow = true;
  trainerDeck.castShadow = true;
  dolphinWorld.add(trainerDeck);

  // Striped blue-and-white poolside bumper edging matching image_bf3bc065.png!
  for (let i = 0; i < 6; i++) {
    const bumper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.72, 10),
      i % 2 === 0 ? deckEdgeBlue : deckEdgeWhite,
    );
    bumper.rotation.x = Math.PI / 2;
    bumper.position.set(-0.66, 0.46, -1.0 + i * 0.74);
    dolphinWorld.add(bumper);
  }

  // Curved Ocean World stadium wall & glass-dome skylight ribs in background
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.6 });
  const stadiumWall = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 11.5, 2.2, 32, 1, true, Math.PI * 0.75, Math.PI * 1.15),
    wallMat,
  );
  stadiumWall.position.set(0.5, 1.0, -0.5);
  stadiumWall.material.side = THREE.DoubleSide;
  dolphinWorld.add(stadiumWall);

  // Overhead airy glass-dome ribs
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.4, metalness: 0.3 });
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(11.2, 0.14, 8, 28, Math.PI), ribMat);
    rib.position.set(0.5, 1.8, -0.5);
    rib.rotation.y = (i / 6) * Math.PI;
    dolphinWorld.add(rib);
  }

  // Prominent "Ocean World" stadium banner board
  const bannerBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 2.2, 0.18),
    new THREE.MeshStandardMaterial({ map: textures.oceanBannerTex, roughness: 0.45 }),
  );
  bannerBoard.position.set(-2.4, 3.3, -8.2);
  bannerBoard.rotation.y = 0.25;
  dolphinWorld.add(bannerBoard);

  return {
    commonWorld,
    zooGateGroup,
    horseWorld,
    peacockWorld,
    whaleWorld,
    dolphinWorld,
    clouds,
    troughGrassMound,
    feedingTroughPos,
    grainDishMound,
    grainDishPos,
    herdHorses,
    prairieScrollGroup,
    reefFish,
    kelpBlades,
    poolWater,
  };
}
