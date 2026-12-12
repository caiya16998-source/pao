import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createGrassMeadowTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#7fd15e');
  grad.addColorStop(0.5, '#6ec352');
  grad.addColorStop(1, '#5fb548');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft warm sunlit patches
  for (let i = 0; i < 48; i++) {
    const x = (i * 137) % 512;
    const y = (i * 211) % 512;
    const r = 28 + (i % 5) * 16;
    const patch = ctx.createRadialGradient(x, y, 2, x, y, r);
    patch.addColorStop(0, i % 2 === 0 ? 'rgba(182, 240, 122, 0.28)' : 'rgba(62, 142, 48, 0.18)');
    patch.addColorStop(1, 'rgba(110, 195, 82, 0)');
    ctx.fillStyle = patch;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized grass blades & tiny clover highlights
  for (let i = 0; i < 720; i++) {
    const x = (i * 73 + (i % 7) * 19) % 512;
    const y = (i * 149 + (i % 11) * 13) % 512;
    const len = 8 + (i % 8);
    ctx.strokeStyle = i % 3 === 0 ? '#9be876' : i % 3 === 1 ? '#4e9c3b' : '#7dd05c';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + ((i % 5) - 2) * 1.4, y - len);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, 14, 14, maxAnisotropy);
}

export function createWoodPlankTexture(baseColor = '#b47842', maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 36; i++) {
    const y = i * 7.2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(65, 34, 12, 0.14)' : 'rgba(255, 232, 192, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 4, 170, y - Math.cos(i) * 4, 256, y);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

export function createZooSignTexture(text = 'ZOO', maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cf924c';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#7c4c1e';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 172);

  const drawPaw = (cx: number, cy: number) => {
    ctx.fillStyle = '#6c3e16';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    const toes = [
      [-18, -8],
      [-6, -16],
      [8, -16],
      [20, -7],
    ];
    for (const [dx, dy] of toes) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawPaw(82, 96);
  drawPaw(430, 96);

  ctx.fillStyle = '#5c310e';
  ctx.font = 'bold 96px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 102);

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Green & gold ZOO paw chest patch matching Row 1 of reference sheet!
 */
export function createZooChestBadgeTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#24472c';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 112);

  // Golden paw
  ctx.fillStyle = '#f2d072';
  ctx.beginPath();
  ctx.ellipse(64, 58, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [44, 41],
    [57, 33],
    [71, 33],
    [84, 41],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, 6.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f8e39d';
  ctx.font = 'bold 30px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZOO', 64, 96);

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * High-resolution Pixar-style painted face textures for Bubble ("泡泡")
 * matching the 4 expressions in Row 1 of image_bfbabb89.png!
 */
export function createBubbleFaceTexture(
  expression: 'smile' | 'excited' | 'thinking',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Soft luminous peach skin tone with warm subsurface cheek glow
  const skinGrad = ctx.createRadialGradient(256, 236, 40, 256, 256, 270);
  skinGrad.addColorStop(0, '#ffe1ca');
  skinGrad.addColorStop(0.6, '#fbd1b3');
  skinGrad.addColorStop(1, '#efb792');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Rosy toddler cheeks
  for (const cx of [174, 338]) {
    const blush = ctx.createRadialGradient(cx, 286, 4, cx, 286, 44);
    blush.addColorStop(0, 'rgba(244, 132, 132, 0.52)');
    blush.addColorStop(0.6, 'rgba(244, 132, 132, 0.2)');
    blush.addColorStop(1, 'rgba(244, 132, 132, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx, 286, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive eyebrows
  ctx.strokeStyle = '#3f2518';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  if (expression === 'thinking') {
    // Cute gentle puzzled brows
    ctx.beginPath();
    ctx.moveTo(166, 206);
    ctx.quadraticCurveTo(196, 198, 224, 214);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(288, 214);
    ctx.quadraticCurveTo(316, 198, 346, 206);
    ctx.stroke();
  } else {
    const lift = expression === 'excited' ? -8 : 0;
    ctx.beginPath();
    ctx.moveTo(164, 208 + lift);
    ctx.quadraticCurveTo(198, 192 + lift, 228, 206 + lift);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(284, 206 + lift);
    ctx.quadraticCurveTo(314, 192 + lift, 348, 208 + lift);
    ctx.stroke();
  }

  // Eyes
  if (expression === 'excited') {
    // Joyful laughing crescent eyes (^ ^) straight from Reference Row 1 Expression #2!
    ctx.strokeStyle = '#24150e';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (const cx of [198, 314]) {
      ctx.beginPath();
      ctx.arc(cx, 260, 26, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      // Tiny lower laugh-cheek crease
      ctx.strokeStyle = 'rgba(210, 128, 108, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, 272, 22, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#24150e';
      ctx.lineWidth = 10;
    }
  } else {
    // Big sparkling Pixar cartoon eyes
    for (const cx of [198, 314]) {
      const cy = 248;
      // Soft eyelid shadow
      ctx.fillStyle = 'rgba(175, 110, 82, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 4, 32, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sclera
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 29, 27, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rich warm dark-brown iris
      const irisGrad = ctx.createRadialGradient(cx, cy + 4, 4, cx, cy, 21);
      irisGrad.addColorStop(0, '#6a3c20');
      irisGrad.addColorStop(0.55, '#3b1e0f');
      irisGrad.addColorStop(1, '#1a0d07');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(cx + (expression === 'thinking' ? 3 : 0), cy + 1, 20.5, 0, Math.PI * 2);
      ctx.fill();

      // Deep pupil
      ctx.fillStyle = '#0f0704';
      ctx.beginPath();
      ctx.arc(cx + (expression === 'thinking' ? 3 : 0), cy + 1, 10.5, 0, Math.PI * 2);
      ctx.fill();

      // Dual glossy Pixar catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 6, cy - 7, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 8, cy + 7, 3.0, 0, Math.PI * 2);
      ctx.fill();

      // Upper lash line
      ctx.strokeStyle = '#21120a';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 28.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  }

  // Cute mouth expressions
  if (expression === 'excited') {
    // Wide joyful open laugh with pearly top teeth & pink tongue!
    ctx.fillStyle = '#c84b59';
    ctx.beginPath();
    ctx.moveTo(216, 312);
    ctx.quadraticCurveTo(256, 316, 296, 312);
    ctx.quadraticCurveTo(290, 360, 256, 360);
    ctx.quadraticCurveTo(222, 360, 216, 312);
    ctx.closePath();
    ctx.fill();

    // Top row tiny teeth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(226, 314, 60, 12, 5);
    ctx.fill();

    // Rosy tongue
    ctx.fillStyle = '#f2848f';
    ctx.beginPath();
    ctx.ellipse(256, 348, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'thinking') {
    // Cute thoughtful slightly curved pout (Expression #4)
    ctx.strokeStyle = '#c96c6c';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(234, 326);
    ctx.quadraticCurveTo(256, 318, 278, 326);
    ctx.stroke();
  } else {
    // Sweet warm confident smile (Expression #1)
    ctx.strokeStyle = '#cf6d6d';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(224, 318);
    ctx.quadraticCurveTo(256, 342, 288, 318);
    ctx.stroke();
    // Subtle rosy lower lip tint
    ctx.fillStyle = 'rgba(232, 134, 134, 0.35)';
    ctx.beginPath();
    ctx.ellipse(256, 333, 18, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Glossy sunlit chestnut horse coat CanvasTexture with fine directional fur sheen
 */
export function createHorseCoatTexture(hexColor: number, maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const base = new THREE.Color(hexColor);
  const lighter = base.clone().offsetHSL(0.01, 0.05, 0.09);
  const darker = base.clone().offsetHSL(-0.01, 0.03, -0.09);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, `#${lighter.getHexString()}`);
  grad.addColorStop(0.55, `#${base.getHexString()}`);
  grad.addColorStop(1, `#${darker.getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fine silky coat hair streaks
  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 224, 178, 0.11)' : 'rgba(54, 22, 8, 0.1)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12, y + 3);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
}

/**
 * Iridescent cobalt-blue & sapphire feathered texture for Peacock body & neck
 */
export function createPeacockBodyTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#1d5ee6');
  grad.addColorStop(0.5, '#0b44c2');
  grad.addColorStop(1, '#082d8f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Overlapping luminous scalloped micro-feathers
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 10; col++) {
      const cx = col * 28 + (row % 2) * 14;
      const cy = row * 17;
      ctx.strokeStyle = row % 3 === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(96, 165, 250, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
}

/**
 * Lime-emerald scalloped wing/saddle texture matching Row 3 of reference sheet!
 */
export function createPeacockEmeraldBackTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#a3e635');
  grad.addColorStop(0.45, '#22c55e');
  grad.addColorStop(0.8, '#0ea5e9');
  grad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < 9; col++) {
      const cx = col * 30 + (row % 2) * 15;
      const cy = row * 19;
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
    }
  }

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

export function createZooSaddlePadTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#182b4d';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  for (let i = -256; i < 512; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.strokeStyle = '#e6c26e';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 216, 216);

  ctx.fillStyle = '#f8efd4';
  ctx.beginPath();
  ctx.ellipse(128, 104, 28, 16, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(154, 82, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(108, 114, 7, 24);
  ctx.fillRect(142, 112, 7, 26);

  ctx.fillStyle = '#f5d77f';
  ctx.font = 'bold 54px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZOO', 128, 184);

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Luminous multi-ring iridescent Peacock Tail Plume Texture matching Row 3!
 */
export function createPeacockFeatherTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 512);

  // Feathery emerald-lime & turquoise fronds fanning out from golden rachis
  for (let y = 85; y < 495; y += 8) {
    const t = (y - 60) / 440;
    const spread = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 92 + 16;
    ctx.strokeStyle = y < 220 ? '#34d399' : y < 350 ? '#22c55e' : '#16a34a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(128 - spread * 0.55, y - 14, 128 - spread, y - 34);
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(128 + spread * 0.55, y - 14, 128 + spread, y - 34);
    ctx.stroke();
  }

  // Luminous feather tip halo
  const tipGrad = ctx.createRadialGradient(128, 122, 12, 128, 122, 92);
  tipGrad.addColorStop(0, '#fde047');
  tipGrad.addColorStop(0.55, '#4ade80');
  tipGrad.addColorStop(0.85, '#10b981');
  tipGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = tipGrad;
  ctx.beginPath();
  ctx.ellipse(128, 122, 86, 102, 0, 0, Math.PI * 2);
  ctx.fill();

  // Central golden stem (rachis)
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 504);
  ctx.lineTo(128, 145);
  ctx.stroke();

  // Iconic Concentric Ocellus (Gold -> Lime -> Cyan -> Royal Blue -> Deep Indigo Heart)
  const drawEllipse = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEllipse(128, 118, 66, 80, '#f59e0b');
  drawEllipse(128, 122, 54, 66, '#84cc16');
  drawEllipse(128, 126, 44, 52, '#06b6d4');
  drawEllipse(128, 134, 30, 35, '#1d4ed8');
  drawEllipse(128, 140, 18, 21, '#1e1b4b');
  // Sparkling specular cyan glint
  drawEllipse(118, 128, 7, 9, '#bae6fd');

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 44, 24, 0.42)');
  grad.addColorStop(0.6, 'rgba(20, 44, 24, 0.16)');
  grad.addColorStop(1, 'rgba(20, 44, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.38, '#7dd3fc');
  grad.addColorStop(0.72, '#cceeff');
  grad.addColorStop(1, '#fffbeb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createUnderwaterBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#b9f5ff');
  grad.addColorStop(0.16, '#38d3f2');
  grad.addColorStop(0.48, '#0298d6');
  grad.addColorStop(0.82, '#0369a1');
  grad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  // Soft sunlit ocean surface rays
  ctx.fillStyle = 'rgba(224, 249, 255, 0.16)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 12, 0);
    ctx.lineTo(i * 12 + 8, 0);
    ctx.lineTo(i * 12 + 22, 340);
    ctx.lineTo(i * 12 + 6, 340);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Luminous dappled underwater caustic royal-blue whale skin texture
 */
export function createWhaleSkinTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1f6be0');
  grad.addColorStop(0.45, '#1954bd');
  grad.addColorStop(0.82, '#2d7be8');
  grad.addColorStop(1, '#93d5ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dappled pale mottling characteristic of blue whales
  for (let i = 0; i < 64; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 420;
    const rx = 14 + (i % 5) * 9;
    const ry = 8 + (i % 4) * 5;
    ctx.fillStyle = 'rgba(147, 213, 255, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 6) * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit underwater caustic web shimmering across dorsal back
  ctx.strokeStyle = 'rgba(204, 245, 255, 0.42)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const cx = (i * 113 + 35) % 512;
    const cy = (i * 71 + 20) % 260;
    const r = 24 + (i % 4) * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.35, r * 0.65, (i % 5) * 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Crisp white ZOO paw badge printed on Bubble's royal-blue wetsuit
 */
export function createWetsuitBadgeTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#15429e';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(64, 56, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [43, 39],
    [56, 30],
    [72, 30],
    [85, 39],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, 6.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 31px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZOO', 64, 96);

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Ocean World stadium banner texture matching Dolphin Show backdrop
 */
export function createOceanBannerTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.55, '#0ea5e9');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  // Jumping dolphin emblem silhouette
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(125, 118, 42, Math.PI * 0.9, Math.PI * 1.95);
  ctx.quadraticCurveTo(175, 118, 125, 134);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px Fredoka, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ocean', 198, 96);
  ctx.fillText('World', 198, 162);

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

