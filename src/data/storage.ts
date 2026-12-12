import { type AnimalId } from './gameConfig';

export interface GameSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  volume: number; // 0 to 1
}

export interface ZooProgress {
  unlockedAnimals: Record<AnimalId, boolean>;
  attempts: Record<AnimalId, number>;
  successes: Record<AnimalId, number>;
}

const SETTINGS_KEY = 'paopao_zoo_settings_v1';
const PROGRESS_KEY = 'paopao_zoo_progress_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  bgmEnabled: true,
  sfxEnabled: true,
  volume: 0.72,
};

export const DEFAULT_PROGRESS: ZooProgress = {
  unlockedAnimals: {
    horse: false,
    peacock: false,
    whale: false,
    dolphin: false,
  },
  attempts: {
    horse: 0,
    peacock: 0,
    whale: 0,
    dolphin: 0,
  },
  successes: {
    horse: 0,
    peacock: 0,
    whale: 0,
    dolphin: 0,
  },
};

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
    return {
      unlockedAnimals: {
        horse: Boolean(parsed.unlockedAnimals?.horse),
        peacock: Boolean(parsed.unlockedAnimals?.peacock),
        whale: Boolean(parsed.unlockedAnimals?.whale),
        dolphin: Boolean(parsed.unlockedAnimals?.dolphin),
      },
      attempts: {
        horse: Number(parsed.attempts?.horse ?? 0),
        peacock: Number(parsed.attempts?.peacock ?? 0),
        whale: Number(parsed.attempts?.whale ?? 0),
        dolphin: Number(parsed.attempts?.dolphin ?? 0),
      },
      successes: {
        horse: Number(parsed.successes?.horse ?? 0),
        peacock: Number(parsed.successes?.peacock ?? 0),
        whale: Number(parsed.successes?.whale ?? 0),
        dolphin: Number(parsed.successes?.dolphin ?? 0),
      },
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
