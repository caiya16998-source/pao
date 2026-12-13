import {
  type ActionId,
  type AnimalConfig,
  type FailureSceneId,
  type SuccessSceneId,
} from '../data/gameConfig.ts';

export type JudgmentStatus = 'pending' | 'success' | 'failure';

export interface SequenceJudgmentResult {
  status: JudgmentStatus;
  scene: SuccessSceneId | FailureSceneId | null;
  executedCount: number;
  requiredCount: number;
}

/**
 * Checks whether an action can be executed in the current round:
 * - Action must belong to the animal's configured actions.
 * - Round must not have already completed all required steps.
 * - Each action may only be executed once per round.
 */
export function canExecuteAction(
  executedSequence: readonly ActionId[],
  actionId: ActionId,
  animal: AnimalConfig,
): boolean {
  const validAction = animal.actions.some((a) => a.id === actionId);
  if (!validAction) return false;
  if (executedSequence.length >= animal.correctSequence.length) return false;
  if (executedSequence.includes(actionId)) return false;
  return true;
}

/**
 * Immutably appends an action to the recorded execution sequence.
 */
export function recordAction(
  executedSequence: readonly ActionId[],
  actionId: ActionId,
  animal: AnimalConfig,
): ActionId[] {
  if (!canExecuteAction(executedSequence, actionId, animal)) {
    return [...executedSequence];
  }
  return [...executedSequence, actionId];
}

/**
 * Automatically evaluates once all 3 distinct actions have been performed.
 * Strict order equality against `animal.correctSequence` yields success;
 * the remaining 5 permutations yield failure.
 */
export function evaluateSequence(
  executedSequence: readonly ActionId[],
  animal: AnimalConfig,
): SequenceJudgmentResult {
  const requiredCount = animal.correctSequence.length;
  const executedCount = executedSequence.length;

  if (executedCount < requiredCount) {
    return {
      status: 'pending',
      scene: null,
      executedCount,
      requiredCount,
    };
  }

  const isExactMatch =
    executedCount === requiredCount &&
    animal.correctSequence.every((expected, idx) => executedSequence[idx] === expected);

  if (isExactMatch) {
    return {
      status: 'success',
      scene: animal.successScene,
      executedCount,
      requiredCount,
    };
  }

  return {
    status: 'failure',
    scene: animal.failureScene,
    executedCount,
    requiredCount,
  };
}

export interface EmotionStepResult {
  isCorrect: boolean;
  previousMood: number;
  nextMood: number;
  maxMood: number;
  status: JudgmentStatus;
  scene: SuccessSceneId | null;
}

/**
 * Evaluates a single interactive action against the animal's emotion meter:
 * - If the action matches the expected step at `currentMood`, emotion increases by 1.
 * - Otherwise, emotion decreases by 1 (clamped to 0).
 * - Reaching `maxMood` (full bar) triggers interaction success and photo capture!
 */
export function evaluateEmotionStep(
  currentMood: number,
  actionId: ActionId,
  animal: AnimalConfig,
): EmotionStepResult {
  const maxMood = animal.correctSequence.length;
  const clampedMood = Math.max(0, Math.min(currentMood, maxMood));

  if (clampedMood >= maxMood) {
    return {
      isCorrect: true,
      previousMood: maxMood,
      nextMood: maxMood,
      maxMood,
      status: 'success',
      scene: animal.successScene,
    };
  }

  const expectedAction = animal.correctSequence[clampedMood];
  if (actionId === expectedAction) {
    const nextMood = Math.min(maxMood, clampedMood + 1);
    const isFull = nextMood >= maxMood;
    return {
      isCorrect: true,
      previousMood: clampedMood,
      nextMood,
      maxMood,
      status: isFull ? 'success' : 'pending',
      scene: isFull ? animal.successScene : null,
    };
  }

  const nextMood = Math.max(0, clampedMood - 1);
  return {
    isCorrect: false,
    previousMood: clampedMood,
    nextMood,
    maxMood,
    status: 'pending',
    scene: null,
  };
}

/**
 * Clears the previous action sequence when starting a fresh challenge.
 */
export function resetSequence(): ActionId[] {
  return [];
}

/**
 * Generates all permutations of an array (used for exhaustive 6-order verification).
 */
export function generatePermutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [[...items]];
  const result: T[][] = [];
  for (let i = 0; i < items.length; i++) {
    const current = items[i];
    const remaining = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const perm of generatePermutations(remaining)) {
      result.push([current, ...perm]);
    }
  }
  return result;
}
