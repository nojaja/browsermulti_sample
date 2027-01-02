import * as THREE from 'three';
import { expect, it } from 'vitest';
import { TireSmokePool } from '../../../../src/game-app/engine/sprite/TireSmokePool';

it('タイヤ煙が容量を超えると最古の枠だけを上書きし、各枠の寿命で消える', () => {
  const pool = new TireSmokePool(new THREE.Group(), false);
  const capacity = pool.smokeMesh.count;
  for (let i = 0; i < capacity; i++) pool.spawnTireSmoke(i, 0, 0);
  pool.updateTireSmokes(0.2);
  pool.spawnTireSmoke(500, 1, 2);
  expect(pool.smokeOrigins[0]).toBe(500);
  expect(pool.smokeOrigins[3]).toBe(1);
  expect(pool.getActiveSmokeCount()).toBe(capacity);
  pool.updateTireSmokes(0.2);
  expect(pool.getActiveSmokeCount()).toBe(1);
  pool.updateTireSmokes(0.2);
  expect(pool.getActiveSmokeCount()).toBe(0);
  pool.dispose();
});
