// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CONTACT_AO_OPACITY,
  CONTACT_AO_SCALE,
  computeVehicleContactAoTransform,
  RENDER_LAYERS,
} from '../src/shared/LightingShadowSystem';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { WorldHudRenderer } from '../src/game-app/ui/WorldHudRenderer';

// visual_update_daytime_tokyo_spec §3.4
describe('computeVehicleContactAoTransform（車両の接地 AO の配置）', () => {
  it('車体中心の真下の地面に、車体の 1.1 倍の大きさで車の向きに合わせて置く', () => {
    const t = computeVehicleContactAoTransform(12, -7, 0.6, 4.5, 1.8, 2);
    expect(t.x).toBe(12);
    expect(t.z).toBe(-7);
    expect(t.y).toBeCloseTo(2 + RENDER_LAYERS.SHADOW.yOffset, 9);
    expect(t.rotationY).toBeCloseTo(-0.6, 9);
    expect(t.scaleX).toBeCloseTo(4.5 * CONTACT_AO_SCALE, 9);
    expect(t.scaleZ).toBeCloseTo(1.8 * CONTACT_AO_SCALE, 9);
    expect(CONTACT_AO_SCALE).toBeCloseTo(1.1, 9);
  });

  it('rotationY で回した板の長辺（ローカル X）は車の進行方向 (cos, sin) を向く', () => {
    const angle = 1.1;
    const t = computeVehicleContactAoTransform(0, 0, angle, 4, 2, 0);
    const axis = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, t.rotationY, 0));
    expect(axis.x).toBeCloseTo(Math.cos(angle), 9);
    expect(axis.z).toBeCloseTo(Math.sin(angle), 9);
  });
});

/**
 * 車両 1 台を置いたワールドで 1 フレーム同期したレンダラを返す
 * @param contactAo 接地 AO を有効にするか（undefined は既定）
 * @returns レンダラ
 */
function syncOneVehicle(contactAo: boolean | undefined): SpriteStackRenderer {
  const renderer =
    contactAo === undefined ? new SpriteStackRenderer('noon') : new SpriteStackRenderer('noon', 2048, { contactAo });
  const world = new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
  world.vehicles.clear();
  world.spawnVehicle('sedan', 80, 80, 0.4);
  world.addPlayer('p1', 'Tester', true);
  renderer.sync(world, 1 / 60, 'p1');
  return renderer;
}

/**
 * レンダラ内の接地 AO メッシュを集める
 * @param renderer レンダラ
 * @returns 接地 AO メッシュ
 */
function findContactAo(renderer: SpriteStackRenderer): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  renderer.group.traverse((o) => {
    if (o.name === 'vehicleContactAo') out.push(o as THREE.Mesh);
  });
  return out;
}

describe('SpriteStackRenderer の車両接地 AO', () => {
  it('contactAo 有効なら車両ごとに 1 枚、車体中心の真下に置く', () => {
    const renderer = syncOneVehicle(true);
    const ao = findContactAo(renderer);
    expect(ao).toHaveLength(1);
    const p = new THREE.Vector3();
    ao[0].getWorldPosition(p);
    expect(p.x).toBeCloseTo(80, 6);
    expect(p.z).toBeCloseTo(80, 6);
    const mat = ao[0].material as THREE.MeshBasicMaterial;
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.stencilWrite).toBe(false);
    expect(mat.opacity).toBeCloseTo(CONTACT_AO_OPACITY, 9);
  });

  it('無効・既定では作らない', () => {
    expect(findContactAo(syncOneVehicle(false))).toHaveLength(0);
    expect(findContactAo(syncOneVehicle(undefined))).toHaveLength(0);
  });
});

// visual_update_daytime_tokyo_spec §3.3: ワールド HUD は霧の対象外
describe('WorldHudRenderer は霧の影響を受けない', () => {
  it('全マテリアルが fog: false', () => {
    const hud = new WorldHudRenderer();
    let count = 0;
    hud.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m) return;
      count++;
      expect((m as THREE.MeshBasicMaterial).fog).toBe(false);
    });
    expect(count).toBeGreaterThan(0);
  });
});
