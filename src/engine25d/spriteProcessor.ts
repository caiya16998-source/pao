import { type AnimalId, type CharacterId } from '../data/gameConfig';
import {
  getZoneSpriteSlots,
  loadSpriteOverrides,
  saveSpriteOverrides,
  SPRITE_SLOT_MAP,
  SPRITE_SLOTS,
  type SpriteOverrides,
  type SpriteSlotId,
} from './spriteManifest';

export type SpriteSourceKind = 'custom' | 'public_png' | 'fallback';

export interface ProcessedSprite {
  id: SpriteSlotId;
  source: CanvasImageSource;
  width: number;
  height: number;
  sourceKind: SpriteSourceKind;
  /** Lightweight URL or lazily generated thumbnail data URL for Settings Sprite Manager */
  previewUrl: string;
}

type SpriteChangeListener = () => void;

const MAX_SPRITE_EDGE = 760;

/**
 * Loads an HTMLImageElement cleanly with async decoding and crossOrigin anonymous where safe.
 */
function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        reject(new Error('Image has zero dimensions'));
      }
    };
    img.onerror = () => reject(new Error(`Failed to load sprite: ${url}`));
    img.src = url;
  });
}

/**
 * Offscreen Canvas smart pure-white background remover + tight bounding-box cropper.
 * Used ONLY for custom uploaded images or non-transparent mattes — pre-cropped transparent
 * WebP sprites in `public/assets/sprites/` bypass this pixel scan completely for instant loads!
 */
export function processImageToTransparentSprite(img: HTMLImageElement): {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  previewDataUrl: string;
} {
  const scale = Math.min(1, MAX_SPRITE_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas: work, width: w, height: h, previewDataUrl: '' };
  }

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const sampleCoords: [number, number][] = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
    [Math.floor(w / 2), 0],
    [0, Math.floor(h / 2)],
    [w - 1, Math.floor(h / 2)],
  ];

  const isNearWhite = (idx: number, minLum: number, maxChroma: number): boolean => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a < 20) return false;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC >= minLum && maxC - minC <= maxChroma;
  };

  let whiteCornerHits = 0;
  let transparentCornerHits = 0;
  for (const [sx, sy] of sampleCoords) {
    const p = (sy * w + sx) * 4;
    if (data[p + 3] < 200) {
      transparentCornerHits++;
    } else if (isNearWhite(p, 228, 28)) {
      whiteCornerHits++;
    }
  }

  if (transparentCornerHits < 2 && whiteCornerHits >= 4) {
    const total = w * h;
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const trySeed = (x: number, y: number) => {
      const pos = y * w + x;
      if (bgMask[pos]) return;
      const p = pos * 4;
      if (isNearWhite(p, 224, 30)) {
        bgMask[pos] = 1;
        queue[tail++] = pos;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x, 0);
      trySeed(x, h - 1);
    }
    for (let y = 1; y < h - 1; y++) {
      trySeed(0, y);
      trySeed(w - 1, y);
    }

    while (head < tail) {
      const pos = queue[head++];
      const x = pos % w;
      const y = (pos - x) / w;

      if (x > 0) {
        const n = pos - 1;
        if (!bgMask[n] && isNearWhite(n * 4, 218, 34)) {
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x + 1 < w) {
        const n = pos + 1;
        if (!bgMask[n] && isNearWhite(n * 4, 218, 34)) {
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = pos - w;
        if (!bgMask[n] && isNearWhite(n * 4, 218, 34)) {
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y + 1 < h) {
        const n = pos + w;
        if (!bgMask[n] && isNearWhite(n * 4, 218, 34)) {
          bgMask[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    for (let pos = 0; pos < total; pos++) {
      if (bgMask[pos] === 1) {
        data[pos * 4 + 3] = 0;
      }
    }

    for (let pass = 0; pass < 2; pass++) {
      const fringePositions: number[] = [];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = y * w + x;
          const p = pos * 4;
          if (data[p + 3] === 0) continue;

          const hasTransparentNeighbor =
            data[(pos - 1) * 4 + 3] < 40 ||
            data[(pos + 1) * 4 + 3] < 40 ||
            data[(pos - w) * 4 + 3] < 40 ||
            data[(pos + w) * 4 + 3] < 40;

          if (!hasTransparentNeighbor) continue;

          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);

          if (lum > 205 && chroma < 42) {
            fringePositions.push(pos);
          }
        }
      }

      for (const pos of fringePositions) {
        const p = pos * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const keepFactor = Math.max(0, Math.min(1, (246 - lum) / 46));
        const nextAlpha = Math.round(data[p + 3] * keepFactor);
        data[p + 3] = nextAlpha;

        if (nextAlpha > 10 && nextAlpha < 235) {
          const inv = 255 / Math.max(90, nextAlpha);
          data[p] = Math.max(0, Math.min(255, Math.round(r - (255 - r) * 0.22 * (1 - keepFactor) * inv * 0.35)));
          data[p + 1] = Math.max(0, Math.min(255, Math.round(g - (255 - g) * 0.22 * (1 - keepFactor) * inv * 0.35)));
          data[p + 2] = Math.max(0, Math.min(255, Math.round(b - (255 - b) * 0.22 * (1 - keepFactor) * inv * 0.35)));
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 22) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return {
      canvas: work,
      width: w,
      height: h,
      previewDataUrl: work.toDataURL('image/png'),
    };
  }

  const pad = 4;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.drawImage(work, cx, cy, cw, ch, 0, 0, cw, ch);
  }

  const thumbCanvas = document.createElement('canvas');
  const thumbScale = Math.min(1, 140 / Math.max(cw, ch));
  thumbCanvas.width = Math.max(1, Math.round(cw * thumbScale));
  thumbCanvas.height = Math.max(1, Math.round(ch * thumbScale));
  const tctx = thumbCanvas.getContext('2d');
  if (tctx) {
    tctx.drawImage(cropped, 0, 0, thumbCanvas.width, thumbCanvas.height);
  }

  return {
    canvas: cropped,
    width: cw,
    height: ch,
    previewDataUrl: thumbCanvas.toDataURL('image/png'),
  };
}

class SpriteAssetRegistry {
  private sprites = new Map<SpriteSlotId, ProcessedSprite>();
  private loading = new Map<SpriteSlotId, Promise<ProcessedSprite | null>>();
  private overrides: SpriteOverrides = {};
  private listeners = new Set<SpriteChangeListener>();
  private initialized = false;

  public ensureInitialized(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.overrides = loadSpriteOverrides();
  }

  /**
   * Loads ONLY the 2–5 sprites needed for the currently entered zoo zone + protagonist.
   */
  public preloadZoneSprites(animal: AnimalId, character: CharacterId): void {
    this.ensureInitialized();
    for (const slotId of getZoneSpriteSlots(animal, character)) {
      if (!this.sprites.has(slotId)) {
        void this.loadSlot(slotId);
      }
    }
  }

  /**
   * Loads manager-visible sprites on demand ONLY when the user opens the Sprite Manager tab.
   */
  public preloadManagerSprites(): void {
    this.ensureInitialized();
    for (const slot of SPRITE_SLOTS) {
      if (slot.showInManager && !this.sprites.has(slot.id)) {
        void this.loadSlot(slot.id);
      }
    }
  }

  public subscribe(listener: SpriteChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitChange(): void {
    for (const fn of this.listeners) {
      fn();
    }
  }

  public getSprite(id: SpriteSlotId): ProcessedSprite | null {
    this.ensureInitialized();
    const cached = this.sprites.get(id);
    if (cached) return cached;
    // Automatically kick off lazy load on first draw request if not already loading
    if (!this.loading.has(id)) {
      void this.loadSlot(id);
    }
    return null;
  }

  public getAllOverrides(): SpriteOverrides {
    this.ensureInitialized();
    return { ...this.overrides };
  }

  public async setOverride(id: SpriteSlotId, urlOrDataUrl: string | null): Promise<void> {
    this.ensureInitialized();
    if (urlOrDataUrl && urlOrDataUrl.trim().length > 0) {
      this.overrides[id] = urlOrDataUrl.trim();
    } else {
      delete this.overrides[id];
    }
    saveSpriteOverrides(this.overrides);
    this.sprites.delete(id);
    this.loading.delete(id);
    await this.loadSlot(id);
  }

  public async resetAllOverrides(): Promise<void> {
    this.ensureInitialized();
    this.overrides = {};
    saveSpriteOverrides({});
    this.sprites.clear();
    this.loading.clear();
    await Promise.all(
      SPRITE_SLOTS.filter((s) => s.showInManager).map((s) => this.loadSlot(s.id)),
    );
  }

  public async reloadPublicSprites(): Promise<void> {
    this.ensureInitialized();
    this.sprites.clear();
    this.loading.clear();
    await Promise.all(
      SPRITE_SLOTS.filter((s) => s.showInManager).map((s) => this.loadSlot(s.id)),
    );
  }

  public loadSlot(id: SpriteSlotId): Promise<ProcessedSprite | null> {
    const existing = this.loading.get(id);
    if (existing) return existing;

    const spec = SPRITE_SLOT_MAP[id];
    const overrideUrl = this.overrides[id];

    const candidates: { url: string; kind: SpriteSourceKind; preCropped: boolean }[] = [];
    if (overrideUrl) {
      candidates.push({ url: overrideUrl, kind: 'custom', preCropped: false });
    }
    // Pre-cropped transparent WebP in public/assets/sprites/ (zero-copy fast path!)
    candidates.push({ url: spec.publicUrl, kind: 'public_png', preCropped: true });
    // Ultra-light inline SVG fallback
    candidates.push({ url: spec.fallbackSrc, kind: 'fallback', preCropped: true });

    const task = (async () => {
      for (const candidate of candidates) {
        try {
          const img = await loadImageElement(candidate.url);
          let entry: ProcessedSprite;
          if (candidate.preCropped) {
            // Fast path: already transparent & tightly cropped — zero offscreen canvas copy or getImageData!
            entry = {
              id,
              source: img,
              width: img.naturalWidth,
              height: img.naturalHeight,
              sourceKind: candidate.kind,
              previewUrl: candidate.url,
            };
          } else {
            // Custom upload/path: run automatic pure-white background removal + tight crop
            const processed = processImageToTransparentSprite(img);
            entry = {
              id,
              source: processed.canvas,
              width: processed.width,
              height: processed.height,
              sourceKind: candidate.kind,
              previewUrl: processed.previewDataUrl,
            };
          }
          this.sprites.set(id, entry);
          this.loading.delete(id);
          this.emitChange();
          return entry;
        } catch {
          // Try next candidate cleanly
        }
      }
      this.loading.delete(id);
      return null;
    })();

    this.loading.set(id, task);
    return task;
  }
}

export const spriteRegistry = new SpriteAssetRegistry();
