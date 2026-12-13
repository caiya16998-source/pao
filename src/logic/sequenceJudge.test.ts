import assert from 'node:assert/strict';
import {
  BEAR_CONFIG,
  DOLPHIN_CONFIG,
  ELEPHANT_CONFIG,
  HORSE_CONFIG,
  PANDA_CONFIG,
  PEACOCK_CONFIG,
  WHALE_CONFIG,
  WOLF_CONFIG,
  type ActionId,
  type AnimalConfig,
} from '../data/gameConfig.ts';
import {
  canExecuteAction,
  evaluateEmotionStep,
  evaluateSequence,
  generatePermutations,
  recordAction,
  resetSequence,
} from './sequenceJudge.ts';

function runAnimalPermutationSuite(animal: AnimalConfig) {
  const actionIds = animal.actions.map((a) => a.id);
  const allPerms = generatePermutations(actionIds);
  assert.equal(allPerms.length, 6, `${animal.name} must have exactly 6 permutations`);

  let successCount = 0;
  let failureCount = 0;

  console.log(`\n=== ${animal.name} (${animal.id}) 6种排列组合测试 ===`);
  for (const perm of allPerms) {
    let seq: ActionId[] = resetSequence();
    assert.equal(seq.length, 0, 'Reset must clear sequence');

    for (let step = 0; step < perm.length; step++) {
      const action = perm[step];
      assert.equal(canExecuteAction(seq, action, animal), true, `Action ${action} should be allowed at step ${step}`);
      seq = recordAction(seq, action, animal);
      assert.equal(canExecuteAction(seq, action, animal), false, `Duplicate action ${action} must be blocked`);

      const midResult = evaluateSequence(seq, animal);
      if (step < 2) {
        assert.equal(midResult.status, 'pending', 'Must stay pending before all 3 actions complete');
        assert.equal(midResult.scene, null);
      }
    }

    const finalResult = evaluateSequence(seq, animal);
    const isExpectedSuccess = perm.every((id, i) => id === animal.correctSequence[i]);
    const labelStr = perm
      .map((id) => animal.actions.find((a) => a.id === id)?.name ?? id)
      .join(' → ');

    if (isExpectedSuccess) {
      assert.equal(finalResult.status, 'success');
      assert.equal(finalResult.scene, animal.successScene);
      successCount++;
      console.log(`  [PASS] ${labelStr} => 成功 (${finalResult.scene})`);
    } else {
      assert.equal(finalResult.status, 'failure');
      assert.equal(finalResult.scene, animal.failureScene);
      failureCount++;
      console.log(`  [PASS] ${labelStr} => 失败 (${finalResult.scene})`);
    }

    const cleared = resetSequence();
    assert.deepEqual(cleared, []);
    assert.equal(evaluateSequence(cleared, animal).status, 'pending');
  }

  assert.equal(successCount, 1, `${animal.name} must have strictly 1 winning permutation`);
  assert.equal(failureCount, 5, `${animal.name} must have strictly 5 failing permutations`);
}

function runEmotionBarSuite(animal: AnimalConfig) {
  const [s0, s1, s2] = animal.correctSequence;

  let r = evaluateEmotionStep(0, s1, animal);
  assert.equal(r.isCorrect, false);
  assert.equal(r.nextMood, 0);
  assert.equal(r.status, 'pending');

  r = evaluateEmotionStep(0, s0, animal);
  assert.equal(r.isCorrect, true);
  assert.equal(r.nextMood, 1);
  assert.equal(r.status, 'pending');

  r = evaluateEmotionStep(1, s2, animal);
  assert.equal(r.isCorrect, false);
  assert.equal(r.nextMood, 0);
  assert.equal(r.status, 'pending');

  r = evaluateEmotionStep(0, s0, animal);
  assert.equal(r.nextMood, 1);
  r = evaluateEmotionStep(1, s1, animal);
  assert.equal(r.nextMood, 2);
  assert.equal(r.status, 'pending');

  r = evaluateEmotionStep(2, s0, animal);
  assert.equal(r.isCorrect, false);
  assert.equal(r.nextMood, 1);
  assert.equal(r.status, 'pending');

  r = evaluateEmotionStep(1, s1, animal);
  assert.equal(r.nextMood, 2);
  r = evaluateEmotionStep(2, s2, animal);
  assert.equal(r.isCorrect, true);
  assert.equal(r.nextMood, 3);
  assert.equal(r.status, 'success');
  assert.equal(r.scene, animal.successScene);
}

const ALL_ANIMALS = [
  HORSE_CONFIG,
  PEACOCK_CONFIG,
  WHALE_CONFIG,
  DOLPHIN_CONFIG,
  PANDA_CONFIG,
  ELEPHANT_CONFIG,
  BEAR_CONFIG,
  WOLF_CONFIG,
];

for (const animal of ALL_ANIMALS) {
  runAnimalPermutationSuite(animal);
  runEmotionBarSuite(animal);
}

console.log('\n✅ 所有 8 个展区共 48 项排列组合 + 情绪条增减与满格胜利验收测试全部通过！');
