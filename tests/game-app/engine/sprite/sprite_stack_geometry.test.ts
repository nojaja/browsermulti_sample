import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  createSpriteStackGeometry,
  createSpriteStackMaterial,
  resolveStackDisplaySize,
} from '../../../../src/game-app/engine/sprite/SpriteStackMesh';
import { SpriteStackRenderer } from '../../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

/**
 * 1×1 の白テクスチャ
 * @returns テクスチャ
 */
function whiteTexture(): THREE.Texture {
  return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
}

describe('ゲーム内スプライトスタックはカメラモードの実際の仰角で描く (実 3D の高さで積層)', () => {
  const geo = createSpriteStackGeometry({
    sliceW: 22,
    sliceH: 40,
    sliceCount: 14,
    widthMeters: 2.2,
    lengthMeters: 4.0,
    heightMeters: 1.4,
    yBase: 0.12,
  });

  it('スライス i は yBase + i × heightMeters / sliceCount の実際の高さに置く (1 スライス = 1px = 0.1m)', () => {
    const pos = geo.getAttribute('position');
    expect(pos.getY(0)).toBeCloseTo(0.12, 6);
    expect(pos.getY(13 * 4)).toBeCloseTo(0.12 + 13 * 0.1, 6);
    // 同一スライスの 4 頂点は同じ高さ
    expect(pos.getY(13 * 4 + 3)).toBeCloseTo(0.12 + 13 * 0.1, 6);
  });

  it('見た目用の頂点属性 (北への持ち上げ) は持たない', () => {
    expect(geo.getAttribute('stackLift')).toBeUndefined();
  });

  it('マテリアルは頂点シェーダーを書き換えず、カメラの射影 (標準=真上 / 航空写真=15°傾斜) をそのまま使う', () => {
    const mat = createSpriteStackMaterial(whiteTexture());
    expect(mat.onBeforeCompile.toString()).not.toContain('project_vertex');
    expect(mat.customProgramCacheKey()).not.toContain('stack');
    expect(mat.alphaTest).toBe(0.5);
  });
});

describe('resolveStackDisplaySize (表示サイズ: 既定はピクセル数、<id>.json の display で上書き)', () => {
  const meta = { sliceW: 22, sliceH: 40, sliceCount: 14 };

  it('display が無ければ 1px = 0.1m のピクセル数から決める', () => {
    expect(resolveStackDisplaySize(meta)).toEqual({ widthMeters: 2.2, lengthMeters: 4.0, heightMeters: 1.4 });
  });

  it('display の指定値だけを上書きする', () => {
    expect(resolveStackDisplaySize({ ...meta, display: { widthMeters: 1.9, lengthMeters: 4.3 } })).toEqual({
      widthMeters: 1.9,
      lengthMeters: 4.3,
      heightMeters: 1.4,
    });
  });

  it('カテゴリ固有の既定サイズ (人物・プロップ等) を渡した場合はそれを既定にし、display で上書きする', () => {
    const base = { widthMeters: 1.35, lengthMeters: 1.35, heightMeters: 0.675 };
    expect(resolveStackDisplaySize(meta, base)).toEqual(base);
    expect(resolveStackDisplaySize({ ...meta, display: { heightMeters: 1.7 } }, base)).toEqual({
      ...base,
      heightMeters: 1.7,
    });
  });
});

/** 表示サイズの上書き指定 */
type DisplayOverride = { widthMeters?: number; lengthMeters?: number };

describe('レンダラーの車両スタックは atlas メタの display で表示サイズを上書きする', () => {
  /**
   * police 1 台を同期した車両スタックの幅・全長・高さ
   * @param display - メタの表示サイズ上書き
   * @returns 形状の外接寸法 [m]
   */
  function vehicleStackSize(display?: DisplayOverride) {
    const renderer = new SpriteStackRenderer('noon');
    const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    const assets = renderer.assets as unknown as {
      ready: boolean;
      meta: unknown;
      textures: Map<string, THREE.Texture>;
    };
    assets.meta = {
      assets: {
        'vehicles/police': { path: 'p', category: 'vehicle', sliceW: 22, sliceH: 40, sliceCount: 15, display },
      },
    };
    assets.textures.set('vehicles/police', tex);
    assets.ready = true;
    const world = new WorldState(testMatchConfig({ targetValue: 0, timeLimitSec: 0 }));
    world.vehicles.clear();
    world.spawnVehicle('police', 80, 80, 0);
    renderer.sync(world, 1 / 60, 'none');
    const group = renderer.group.children.find(
      (c) => c.renderOrder === RENDER_LAYERS.VEHICLE.renderOrder,
    ) as THREE.Group;
    const stack = group.userData.stackMesh as THREE.Mesh;
    stack.geometry.computeBoundingBox();
    const size = stack.geometry.boundingBox?.getSize(new THREE.Vector3()) ?? new THREE.Vector3();
    // ローカル座標: X = 全長、Z = 幅、Y = 積層 (最上層の下面まで)
    return { lengthMeters: size.x, widthMeters: size.z };
  }

  it('display が無ければピクセル数 (22×40px → 2.2×4.0m)', () => {
    const s = vehicleStackSize();
    expect(s.widthMeters).toBeCloseTo(2.2, 6);
    expect(s.lengthMeters).toBeCloseTo(4.0, 6);
  });

  it('display があればその値 (1.9×4.4m)', () => {
    const s = vehicleStackSize({ widthMeters: 1.9, lengthMeters: 4.4 });
    expect(s.widthMeters).toBeCloseTo(1.9, 6);
    expect(s.lengthMeters).toBeCloseTo(4.4, 6);
  });
});
