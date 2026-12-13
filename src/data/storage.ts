import { ANIMAL_LIST, type AnimalId, type CharacterId } from './gameConfig';

export interface GameSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  volume: number; // 0 to 1
  selectedCharacter: CharacterId;
}

export type AnimalUnlockMap = Record<AnimalId, boolean>;

export interface ZooProgress {
  /** Union of unlocked animals across characters (backwards-compatible) */
  unlockedAnimals: AnimalUnlockMap;
  /** Per-character completion tracking so we know when BOTH Bubble & Langlang clear all 8 zones */
  unlockedByCharacter: Record<CharacterId, AnimalUnlockMap>;
  attempts: Record<AnimalId, number>;
  successes: Record<AnimalId, number>;
  /** Whether the grand dual-character finale reward has already been auto-celebrated */
  grandFinaleSeen: boolean;
}

const SETTINGS_KEY = 'paopao_zoo_settings_v1';
const PROGRESS_KEY = 'paopao_zoo_progress_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  bgmEnabled: true,
  sfxEnabled: true,
  volume: 0.72,
  selectedCharacter: 'bubble',
};

function createEmptyUnlockMap(): AnimalUnlockMap {
  return {
    horse: false,
    peacock: false,
    whale: false,
    dolphin: false,
    panda: false,
    elephant: false,
    bear: false,
    wolf: false,
  };
}

function normalizeUnlockMap(input?: Partial<Record<AnimalId, unknown>>): AnimalUnlockMap {
  return {
    horse: Boolean(input?.horse),
    peacock: Boolean(input?.peacock),
    whale: Boolean(input?.whale),
    dolphin: Boolean(input?.dolphin),
    panda: Boolean(input?.panda),
    elephant: Boolean(input?.elephant),
    bear: Boolean(input?.bear),
    wolf: Boolean(input?.wolf),
  };
}

function mergeUnlockMaps(a: AnimalUnlockMap, b: AnimalUnlockMap): AnimalUnlockMap {
  return {
    horse: a.horse || b.horse,
    peacock: a.peacock || b.peacock,
    whale: a.whale || b.whale,
    dolphin: a.dolphin || b.dolphin,
    panda: a.panda || b.panda,
    elephant: a.elephant || b.elephant,
    bear: a.bear || b.bear,
    wolf: a.wolf || b.wolf,
  };
}

export const DEFAULT_PROGRESS: ZooProgress = {
  unlockedAnimals: createEmptyUnlockMap(),
  unlockedByCharacter: {
    bubble: createEmptyUnlockMap(),
    langlang: createEmptyUnlockMap(),
  },
  attempts: {
    horse: 0,
    peacock: 0,
    whale: 0,
    dolphin: 0,
    panda: 0,
    elephant: 0,
    bear: 0,
    wolf: 0,
  },
  successes: {
    horse: 0,
    peacock: 0,
    whale: 0,
    dolphin: 0,
    panda: 0,
    elephant: 0,
    bear: 0,
    wolf: 0,
  },
  grandFinaleSeen: false,
};

export function getCharacterUnlockedCount(
  progress: ZooProgress,
  characterId: CharacterId,
): number {
  const map = progress.unlockedByCharacter[characterId];
  return ANIMAL_LIST.reduce((count, animal) => count + (map[animal.id] ? 1 : 0), 0);
}

export function isCharacterPerfectCleared(
  progress: ZooProgress,
  characterId: CharacterId,
): boolean {
  return getCharacterUnlockedCount(progress, characterId) >= ANIMAL_LIST.length;
}

export function isBothCharactersPerfectCleared(progress: ZooProgress): boolean {
  return (
    isCharacterPerfectCleared(progress, 'bubble') &&
    isCharacterPerfectCleared(progress, 'langlang')
  );
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : DEFAULT_SETTINGS.bgmEnabled,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_SETTINGS.volume,
      selectedCharacter:
        parsed.selectedCharacter === 'langlang' || parsed.selectedCharacter === 'bubble'
          ? parsed.selectedCharacter
          : DEFAULT_SETTINGS.selectedCharacter,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function loadProgress(): ZooProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const parsed = JSON.parse(raw) as Partial<ZooProgress>;
    const legacyUnlocked = normalizeUnlockMap(parsed.unlockedAnimals);
    // Migrate legacy saves seamlessly into Bubble (default character) if unlockedByCharacter wasn't present
    const bubbleMap = parsed.unlockedByCharacter?.bubble
      ? normalizeUnlockMap(parsed.unlockedByCharacter.bubble)
      : legacyUnlocked;
    const langlangMap = normalizeUnlockMap(parsed.unlockedByCharacter?.langlang);
    return {
      unlockedAnimals: mergeUnlockMaps(bubbleMap, langlangMap),
      unlockedByCharacter: {
        bubble: bubbleMap,
        langlang: langlangMap,
      },
      attempts: {
        horse: Number(parsed.attempts?.horse ?? 0),
        peacock: Number(parsed.attempts?.peacock ?? 0),
        whale: Number(parsed.attempts?.whale ?? 0),
        dolphin: Number(parsed.attempts?.dolphin ?? 0),
        panda: Number(parsed.attempts?.panda ?? 0),
        elephant: Number(parsed.attempts?.elephant ?? 0),
        bear: Number(parsed.attempts?.bear ?? 0),
        wolf: Number(parsed.attempts?.wolf ?? 0),
      },
      successes: {
        horse: Number(parsed.successes?.horse ?? 0),
        peacock: Number(parsed.successes?.peacock ?? 0),
        whale: Number(parsed.successes?.whale ?? 0),
        dolphin: Number(parsed.successes?.dolphin ?? 0),
        panda: Number(parsed.successes?.panda ?? 0),
        elephant: Number(parsed.successes?.elephant ?? 0),
        bear: Number(parsed.successes?.bear ?? 0),
        wolf: Number(parsed.successes?.wolf ?? 0),
      },
      grandFinaleSeen: Boolean(parsed.grandFinaleSeen),
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress: ZooProgress): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

export function clearProgress(): ZooProgress {
  const fresh = structuredClone(DEFAULT_PROGRESS);
  saveProgress(fresh);
  return fresh;
}
