import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NpcPedestrianActor } from '../../src/game-app/game/CharacterActor';
import { StandardVehicle } from '../../src/game-app/game/VehicleActor';
import { makeScene } from '../helpers/rendering/rendererStackFixture';

/** 1 回に出現・消滅させる車両と歩行者の数 */
const COUNT = 20;

/**
 * 車両と歩行者を 1 組ずつ場面へ加える
 * @param s 場面
 * @param round 何回目の出現か
 */
function spawn(s: ReturnType<typeof makeScene>, round: number): void {
  for (let i = 0; i < COUNT; i++) {
    const car = new StandardVehicle('taxi', `car-${round}-${i}`, 100 + i, 10 + i, 12, 0);
    s.world.vehicles.set(car.id, car);
    s.world.npcManager.pedestrians.push(
      new NpcPedestrianActor({
        id: `ped-${round}-${i}`,
        numericId: i,
        x: 10 + i,
        y: 14,
        z: 3,
        role: 'civilian',
      } as never),
    );
  }
}

/**
 * 車両と歩行者の表示を 1 回同期する
 * @param s 場面
 */
function sync(s: ReturnType<typeof makeScene>): void {
  s.cars.syncVehicles(s.world, 1 / 60, 0, 0, false);
  s.characters.syncPedestrians(s.world, 1 / 60);
}

/**
 * 場面に今ある形状を集める
 * @param s 場面
 * @returns 形状の集合
 */
function geometriesOf(s: ReturnType<typeof makeScene>): Set<THREE.BufferGeometry> {
  const found = new Set<THREE.BufferGeometry>();
  s.scene.traverse((o) => {
    if (o instanceof THREE.Mesh) found.add(o.geometry as THREE.BufferGeometry);
  });
  return found;
}

describe('車両・歩行者の出現と消滅', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([false, true])('現れて消えるたびに使い捨ての形状を解放し、共有の形状は残す（絵の準備 %s）', (ready) => {
    const s = makeScene();
    for (const key of ['characters/ped_casual', 'characters/ped_suit']) s.textures.set(key, new THREE.Texture());
    s.assets.ready = ready;
    s.world.vehicles.clear();
    sync(s);
    const resident = geometriesOf(s);
    const disposed = new Set<THREE.BufferGeometry>();
    const held: number[] = [];
    const seen = new Set<THREE.BufferGeometry>();
    for (let round = 0; round < 4; round++) {
      spawn(s, round);
      sync(s);
      for (const geo of geometriesOf(s)) {
        if (resident.has(geo) || seen.has(geo)) continue;
        seen.add(geo);
        geo.addEventListener('dispose', () => disposed.add(geo));
      }
      s.world.vehicles.clear();
      s.world.npcManager.pedestrians.length = 0;
      sync(s);
      held.push(seen.size - disposed.size);
    }
    console.log({ ready, held });
    // 残るのは共有の形状だけなので、出現を繰り返しても増えない
    expect(new Set(held).size).toBe(1);
    expect(held[0]).toBeLessThan(10);
  });

  it('絵を読み終えた後は、使わない仮の体を作らない', () => {
    const s = makeScene();
    for (const key of ['characters/ped_casual', 'characters/ped_suit']) s.textures.set(key, new THREE.Texture());
    s.assets.ready = true;
    s.world.vehicles.clear();
    spawn(s, 0);
    const started = performance.now();
    sync(s);
    console.log(`${COUNT} 組の出現 ${(performance.now() - started).toFixed(2)}ms`);
    for (const mesh of [...s.cars.vehicleMeshes.values(), ...s.characters.pedestrianMeshes.values()]) {
      expect(mesh.userData.usingSpriteStack).toBe(true);
      expect(mesh.userData.bodyGroup).toBeUndefined();
    }
  });
});
