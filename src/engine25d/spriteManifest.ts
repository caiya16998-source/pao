import { type AnimalId, type CharacterId } from '../data/gameConfig';
import { FALLBACK_EMPTY_SVG, FALLBACK_HORSE_TROUGH_SVG } from './fallbackIllustrations';

export type SpriteSlotId =
  // Bubble (泡泡) — 5 biome-matched outfits
  | 'bubble_equestrian'
  | 'bubble_forest'
  | 'bubble_savanna'
  | 'bubble_diver'
  | 'bubble_parka'
  // Langlang (郎朗) — 5 biome-matched outfits
  | 'langlang_equestrian'
  | 'langlang_forest'
  | 'langlang_savanna'
  | 'langlang_diver'
  | 'langlang_parka'
  // 8 Animals + Expressive Official Multi-Pose Action Standees
  | 'horse'
  | 'horse_eat'
  | 'horse_run'
  | 'peacock'
  | 'peacock_open'
  | 'peacock_peck'
  | 'whale'
  | 'dolphin'
  | 'panda'
  | 'panda_roll'
  | 'panda_happy'
  | 'elephant'
  | 'elephant_spray'
  | 'bear'
  | 'bear_wave'
  | 'wolf'
  | 'wolf_howl'
  | 'wolf_leap'
  // Foreground Prop
  | 'horse_trough';

export interface SpriteSlotSpec {
  id: SpriteSlotId;
  label: string;
  zoneLabel: string;
  /** Expected file path under public/assets/sprites/ */
  publicFileName: string;
  publicUrl: string;
  /** Optional SVG fallback illustration if public WebP is unavailable */
  fallbackSrc: string;
  /** Whether to show in the concise Settings Sprite Manager list */
  showInManager?: boolean;
}

export const SPRITE_SLOTS: SpriteSlotSpec[] = [
  // === 泡泡（5套场景专属服装） ===
  {
    id: 'bubble_equestrian',
    label: '泡泡 · 马术服',
    zoneLabel: '马儿乐园',
    publicFileName: 'bubble_equestrian.webp',
    publicUrl: '/assets/sprites/bubble_equestrian.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'bubble_forest',
    label: '泡泡 · 森林服',
    zoneLabel: '孔雀花园 / 熊猫竹林',
    publicFileName: 'bubble_forest.webp',
    publicUrl: '/assets/sprites/bubble_forest.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'bubble_savanna',
    label: '泡泡 · 草原服',
    zoneLabel: '大象草原',
    publicFileName: 'bubble_savanna.webp',
    publicUrl: '/assets/sprites/bubble_savanna.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'bubble_diver',
    label: '泡泡 · 潜水服',
    zoneLabel: '蓝鲸共舞 / 海豚表演',
    publicFileName: 'bubble_diver.webp',
    publicUrl: '/assets/sprites/bubble_diver.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'bubble_parka',
    label: '泡泡 · 雪地服',
    zoneLabel: '熊熊出没 / 雪地狼王',
    publicFileName: 'bubble_parka.webp',
    publicUrl: '/assets/sprites/bubble_parka.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },

  // === 郎朗（5套场景专属服装） ===
  {
    id: 'langlang_equestrian',
    label: '郎朗 · 马术服',
    zoneLabel: '马儿乐园',
    publicFileName: 'langlang_equestrian.webp',
    publicUrl: '/assets/sprites/langlang_equestrian.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'langlang_forest',
    label: '郎朗 · 森林服',
    zoneLabel: '孔雀花园 / 熊猫竹林',
    publicFileName: 'langlang_forest.webp',
    publicUrl: '/assets/sprites/langlang_forest.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'langlang_savanna',
    label: '郎朗 · 草原服',
    zoneLabel: '大象草原',
    publicFileName: 'langlang_savanna.webp',
    publicUrl: '/assets/sprites/langlang_savanna.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'langlang_diver',
    label: '郎朗 · 潜水服',
    zoneLabel: '蓝鲸共舞 / 海豚表演',
    publicFileName: 'langlang_diver.webp',
    publicUrl: '/assets/sprites/langlang_diver.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'langlang_parka',
    label: '郎朗 · 雪地服',
    zoneLabel: '熊熊出没 / 雪地狼王',
    publicFileName: 'langlang_parka.webp',
    publicUrl: '/assets/sprites/langlang_parka.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },

  // === 八大动物立绘 + 专属动作姿势 ===
  {
    id: 'horse',
    label: '棕色骏马（站立）',
    zoneLabel: '马儿乐园',
    publicFileName: 'horse_brown.webp',
    publicUrl: '/assets/sprites/horse_brown.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'horse_eat',
    label: '棕色骏马（低头吃草）',
    zoneLabel: '马儿乐园 · 喂草料',
    publicFileName: 'horse_eat.webp',
    publicUrl: '/assets/sprites/horse_eat.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'horse_run',
    label: '棕色骏马（奔跑）',
    zoneLabel: '马儿乐园 · 散步/庆祝',
    publicFileName: 'horse_run.webp',
    publicUrl: '/assets/sprites/horse_run.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'peacock',
    label: '蓝孔雀（漫步）',
    zoneLabel: '孔雀花园',
    publicFileName: 'peacock_royal.webp',
    publicUrl: '/assets/sprites/peacock_royal.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'peacock_open',
    label: '蓝孔雀（绚丽开屏）',
    zoneLabel: '孔雀花园 · 成功开屏',
    publicFileName: 'peacock_open.webp',
    publicUrl: '/assets/sprites/peacock_open.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'peacock_peck',
    label: '蓝孔雀（低头啄食）',
    zoneLabel: '孔雀花园 · 喂食谷物',
    publicFileName: 'peacock_peck.webp',
    publicUrl: '/assets/sprites/peacock_peck.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'whale',
    label: '温顺大蓝鲸',
    zoneLabel: '蓝鲸共舞',
    publicFileName: 'whale_blue.webp',
    publicUrl: '/assets/sprites/whale_blue.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'dolphin',
    label: '活泼宽吻海豚',
    zoneLabel: '海豚表演',
    publicFileName: 'dolphin_cute.webp',
    publicUrl: '/assets/sprites/dolphin_cute.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'panda',
    label: '大熊猫（萌态站立）',
    zoneLabel: '熊猫竹林',
    publicFileName: 'panda_cute.webp',
    publicUrl: '/assets/sprites/panda_cute.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'panda_roll',
    label: '大熊猫（打滚姿势）',
    zoneLabel: '熊猫竹林 · 滚木打滚',
    publicFileName: 'panda_roll.webp',
    publicUrl: '/assets/sprites/panda_roll.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'panda_happy',
    label: '大熊猫（奔跑欢呼）',
    zoneLabel: '熊猫竹林 · 追彩泡泡',
    publicFileName: 'panda_happy.webp',
    publicUrl: '/assets/sprites/panda_happy.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'elephant',
    label: '非洲草原大象',
    zoneLabel: '大象草原',
    publicFileName: 'elephant_savanna.webp',
    publicUrl: '/assets/sprites/elephant_savanna.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'elephant_spray',
    label: '非洲草原大象（扬鼻喷水）',
    zoneLabel: '大象草原 · 鼻喷彩虹',
    publicFileName: 'elephant_spray.webp',
    publicUrl: '/assets/sprites/elephant_spray.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'bear',
    label: '极地北极熊',
    zoneLabel: '熊熊出没',
    publicFileName: 'polar_bear.webp',
    publicUrl: '/assets/sprites/polar_bear.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'bear_wave',
    label: '极地北极熊（招手欢舞）',
    zoneLabel: '熊熊出没 · 冰鼓起舞',
    publicFileName: 'polar_bear_wave.webp',
    publicUrl: '/assets/sprites/polar_bear_wave.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'wolf',
    label: '雪地狼王（站立）',
    zoneLabel: '雪地狼王',
    publicFileName: 'snow_wolf.webp',
    publicUrl: '/assets/sprites/snow_wolf.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
    showInManager: true,
  },
  {
    id: 'wolf_howl',
    label: '雪地狼王（仰天对唱）',
    zoneLabel: '雪地狼王 · 呜嗷对唱',
    publicFileName: 'snow_wolf_howl.webp',
    publicUrl: '/assets/sprites/snow_wolf_howl.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'wolf_leap',
    label: '雪地狼王（雪原飞跃）',
    zoneLabel: '雪地狼王 · 驾雪橇冲',
    publicFileName: 'snow_wolf_leap.webp',
    publicUrl: '/assets/sprites/snow_wolf_leap.webp',
    fallbackSrc: FALLBACK_EMPTY_SVG,
  },
  {
    id: 'horse_trough',
    label: '草原木质草料槽',
    zoneLabel: '马儿乐园道具',
    publicFileName: 'horse_trough.webp',
    publicUrl: '/assets/sprites/horse_trough.webp',
    fallbackSrc: FALLBACK_HORSE_TROUGH_SVG,
    showInManager: true,
  },
];

export const SPRITE_SLOT_MAP: Record<SpriteSlotId, SpriteSlotSpec> = Object.fromEntries(
  SPRITE_SLOTS.map((s) => [s.id, s]),
) as Record<SpriteSlotId, SpriteSlotSpec>;

/**
 * Returns ONLY the exact sprite slots needed for a specific zone + protagonist,
 * enabling instant on-demand loading without downloading unused zones/outfits.
 */
export function getZoneSpriteSlots(animal: AnimalId, character: CharacterId): SpriteSlotId[] {
  const isLang = character === 'langlang';
  switch (animal) {
    case 'horse':
      return [
        isLang ? 'langlang_equestrian' : 'bubble_equestrian',
        'horse',
        'horse_eat',
        'horse_run',
        'horse_trough',
      ];
    case 'peacock':
      return [
        isLang ? 'langlang_forest' : 'bubble_forest',
        'peacock',
        'peacock_peck',
        'peacock_open',
      ];
    case 'whale':
      return [isLang ? 'langlang_diver' : 'bubble_diver', 'whale'];
    case 'dolphin':
      return [isLang ? 'langlang_diver' : 'bubble_diver', 'dolphin'];
    case 'panda':
      return [
        isLang ? 'langlang_forest' : 'bubble_forest',
        'panda',
        'panda_happy',
        'panda_roll',
      ];
    case 'elephant':
      return [
        isLang ? 'langlang_savanna' : 'bubble_savanna',
        'elephant',
        'elephant_spray',
      ];
    case 'bear':
      return [isLang ? 'langlang_parka' : 'bubble_parka', 'bear', 'bear_wave'];
    case 'wolf':
      return [
        isLang ? 'langlang_parka' : 'bubble_parka',
        'wolf',
        'wolf_howl',
        'wolf_leap',
      ];
  }
}

const OVERRIDES_STORAGE_KEY = 'paopao_zoo_sprite_overrides_v2';

export type SpriteOverrides = Partial<Record<SpriteSlotId, string>>;

export function loadSpriteOverrides(): SpriteOverrides {
  try {
    const raw = window.localStorage.getItem(OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: SpriteOverrides = {};
    for (const slot of SPRITE_SLOTS) {
      const val = parsed[slot.id];
      if (typeof val === 'string' && val.trim().length > 0) {
        clean[slot.id] = val.trim();
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveSpriteOverrides(overrides: SpriteOverrides): void {
  try {
    window.localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore localStorage quota overflow
  }
}
