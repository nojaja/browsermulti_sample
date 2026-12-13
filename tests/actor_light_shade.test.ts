import { describe, expect, it } from 'vitest';
import { createShadowField, IN_SHADOW_BRIGHTNESS } from '../src/domain/placement/projectedShadow';
import { UNDER_VIADUCT_BRIGHTNESS, type UnderDeckField } from '../src/domain/road/viaductShade';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';

/**
 * テスト用ワールド
 * @returns ワールド
 */
function makeWorld(): WorldState {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 0,
    timeLimitSec: 0,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

/** x < 10 の範囲が建物の影 */
const shadowField = createShadowField([
  [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ],
]);

/** x < 30 の範囲の地上（高さ 50m 未満）が高架下 */
const underDeck: UnderDeckField = {
  segmentCount: 1,
  /**
   * 高架下か
   * @param x ワールド X
   * @param _y ワールド Y
   * @param z 高さ
   * @returns 高架下なら true
   */
  isUnderDeckAt: (x: number, _y: number, z: number) => x < 30 && z < 50,
  /**
   * 真上の床版の路面の高さ（車両・人物の減光では使わない）
   * @returns 無し
   */
  deckAbove: () => null,
};

/** 雲の影の係数（x < 60 で 0.8） */
const CLOUD = 0.8;

/**
 * 雲の影の係数
 * @param x ワールド X
 * @returns 係数
 */
const cloud = (x: number): number => (x < 60 ? CLOUD : 1);

describe('車両・人物の明るさ: 建物影 × 高架下 × 雲の影（visual_update_daytime_tokyo_spec §7.4・§7.5）', () => {
  it.each([
    ['建物影 + 高架下 + 雲の影', 5, IN_SHADOW_BRIGHTNESS * UNDER_VIADUCT_BRIGHTNESS * CLOUD],
    ['高架下 + 雲の影', 20, UNDER_VIADUCT_BRIGHTNESS * CLOUD],
    ['雲の影だけ', 50, CLOUD],
    ['日なた', 80, 1],
  ])('%s（x = %d）', (_label, x, expected) => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('sedan', x, 5, 0);
    const p = world.addPlayer('p1', 'A', false);
    p.x = x;
    p.y = 5;
    const r = new SpriteStackRenderer('noon');
    r.setShadowField(shadowField);
    r.setUnderDeckField(underDeck);
    r.setCloudShade(cloud);
    for (let i = 0; i < 90; i++) r.sync(world, 1 / 30, 'p1');
    expect(r.getActorShade(car.id)).toBeCloseTo(expected, 2);
    expect(r.getActorShade(p.id)).toBeCloseTo(expected, 2);
  });

  it('高架の上（床版の路面の高さ）を走る車両は高架下の暗さを受けない', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('sedan', 20, 5, 0);
    car.z = 60;
    const r = new SpriteStackRenderer('noon');
    r.setUnderDeckField(underDeck);
    for (let i = 0; i < 90; i++) r.sync(world, 1 / 30, 'none');
    expect(r.getActorShade(car.id)).toBeCloseTo(1, 2);
  });

  it('雲の影・高架下を外すと従来どおり建物影だけ', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('sedan', 5, 5, 0);
    const r = new SpriteStackRenderer('noon');
    r.setShadowField(shadowField);
    r.setUnderDeckField(null);
    r.setCloudShade(null);
    for (let i = 0; i < 90; i++) r.sync(world, 1 / 30, 'none');
    expect(r.getActorShade(car.id)).toBeCloseTo(IN_SHADOW_BRIGHTNESS, 2);
  });
});
