import assert from 'node:assert/strict';
import {
  DOLPHIN_CONFIG,
  HORSE_CONFIG,
  PEACOCK_CONFIG,
  WHALE_CONFIG,
  type ActionId,
  type AnimalConfig,
} from '../data/gameConfig.ts';
import {
  canExecuteAction,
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

runAnimalPermutationSuite(HORSE_CONFIG);
runAnimalPermutationSuite(PEACOCK_CONFIG);
runAnimalPermutationSuite(WHALE_CONFIG);
runAnimalPermutationSuite(DOLPHIN_CONFIG);

console.log('\n✅ 所有 4 个展区共 24 项排列组合与动作配置验收测试全部通过！');
