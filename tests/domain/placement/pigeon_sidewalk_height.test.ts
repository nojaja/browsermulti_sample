import { expect, it } from 'vitest';
import { createCrowPerchFn } from '../../../src/domain/placement/crowRoosts';
import { createPigeonFlocks, updatePigeonFlock } from '../../../src/domain/vfx/pigeons';
import { PigeonFlockRenderer } from '../../../src/game-app/engine/world/PigeonFlockRenderer';
import { RENDER_LAYERS } from '../../../src/shared/LightingShadowSystem';

describe('ハトの高さと描画順', () => {
  it('2. ハトは点字ブロックより上の描画順かつ歩道上の高さで描画される', () => {
    const roosts = [{ x: 10, y: 10, z: 0.17, groundZ: 0 }];
    const renderer = new PigeonFlockRenderer(roosts, 123);
    expect(renderer.birdMesh.renderOrder).toBe(RENDER_LAYERS.PED.renderOrder);
    renderer.dispose();

    // 目標点が歩道の外（車道）にあっても、ハト自身が歩道上にいる限り groundZ は点字ブロック（+0.162）より上に保たれる
    const flocks = createPigeonFlocks(roosts, 123);
    const bird = flocks[0].birds[0];
    bird.x = 10;
    bird.y = 10;
    bird.tx = 20; // 歩道外の目標点
    bird.ty = 20;
    bird.walkTimer = 1;
    /**
     * テスト用の地面高さ（常に 0）
     * @returns 0
     */
    const flatGround = () => 0;
    /**
     * テスト用の歩道範囲判定
     * @param x X 座標
     * @param y Y 座標
     * @returns 歩道内なら true
     */
    const inSidewalk = (x: number, y: number) => Math.hypot(x - 10, y - 10) < 3;
    /**
     * 脅威探索ダミー
     * @returns false
     */
    const noThreat = () => false;
    /**
     * 車両接触ダミー
     * @returns false
     */
    const noVehicle = () => false;
    /**
     * 固定乱数ダミー
     * @returns 0.5
     */
    const fixedRand = () => 0.5;
    const perchAt = createCrowPerchFn(flatGround, { isSidewalk: inSidewalk });
    updatePigeonFlock(
      flocks[0],
      roosts,
      { findThreat: noThreat, vehicleCovers: noVehicle },
      0.016,
      fixedRand,
      { x: 0, y: 0 },
      true,
      perchAt,
    );
    expect(bird.groundZ).toBeCloseTo(0.17, 6);
  });
});
