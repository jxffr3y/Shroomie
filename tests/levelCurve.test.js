import test from 'node:test';
import assert from 'node:assert/strict';
import { xpForLevel, progressFromTotal, normalizeLevelRecord } from '../src/utils/levelCurve.js';
test('level 100 threshold and boundaries', () => {
  const total = Array.from({length:100}, (_,i)=>xpForLevel(i)).reduce((a,b)=>a+b,0);
  assert.equal(total,859700);
  assert.equal(progressFromTotal(total-1).level,99);
  assert.deepEqual(progressFromTotal(total),{level:100,currentXp:0,xpNeeded:24050});
});
test('existing XP survives recalculation and repeat reads', () => {
  const old = {level:14,xp:637,totalXp:9982,lastMessage:123};
  const updated = normalizeLevelRecord(old);
  assert.deepEqual(updated,{level:17,xp:700,totalXp:9982,lastMessage:123});
  assert.deepEqual(normalizeLevelRecord(updated),updated);
});
test('missing legacy lifetime XP reconstructed', () => {
  assert.equal(normalizeLevelRecord({level:14,xp:637}).totalXp,9982);
});
