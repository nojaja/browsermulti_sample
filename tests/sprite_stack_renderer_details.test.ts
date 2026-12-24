import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import type { WorldState } from '../src/game-app/game/WorldState';
import type { PickupEntity } from '../src/game-app/game/WorldTypes';
import { TileType } from '../src/map/MapTypes';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';
import { createMinimalTestWorld } from './helpers/testMapProject';

const ATLAS_KEY = 'vfx/combat_vfx_atlas';

/**
 * 絵の読み込みを差し替えた描画
 * @returns 描画・絵を読み終える操作
 */
function createRenderer() {
  const renderer = new SpriteStackRenderer('noon');
  const textures = new Map<string, THREE.Texture>();
  vi.spyOn(renderer.assets, 'getTexture').mockImplementation((key) => textures.get(key));
  vi.spyOn(renderer.assets, 'getMeta').mockImplementation((key) =>
    textures.has(key) ? { path: key, category: 'item', sliceW: 10, sliceH: 21, sliceCount: 3 } : undefined,
  );
  return {
    renderer,
    /**
     * 絵を読み終える
     * @param keys 絵の名前
     */
    load(...keys: string[]) {
      for (const k of keys) textures.set(k, new THREE.Texture());
      renderer.assets.ready = true;
    },
    textures,
  };
}

/**
 * アイテムだけのワールド
 * @param pickups アイテム
 * @returns ワールド
 */
function worldWith(...pickups: Array<Partial<PickupEntity>>): WorldState {
  const world = createMinimalTestWorld();
  world.vehicles.clear();
  world.pickups.length = 0;
  world.pickups.push(
    ...pickups.map((p, i) => ({ id: `k${i}`, kind: 'health', x: 0, y: 0, respawnTimer: 0, ...p }) as PickupEntity),
  );
  vi.spyOn(world, 'getGroundElevationAt').mockReturnValue(2);
  return world;
}

/**
 * 描いているアイテム
 * @param renderer 描画
 * @returns アイテムのグループ（置いた順）
 */
function pickupsOf(renderer: SpriteStackRenderer): THREE.Group[] {
  return renderer.group.children.filter((c) => c.userData.fallback) as THREE.Group[];
}

/**
 * グループの唯一のメッシュ
 * @param g グループ
 * @returns メッシュ
 */
function onlyMesh(g: THREE.Group): THREE.Mesh {
  expect(g.children).toHaveLength(1);
  return g.children[0] as THREE.Mesh;
}

describe('アイテムの描画', () => {
  it('絵が無い間は種類ごとの色の箱を、地面から浮かせて回しながら上下させる', () => {
    const { renderer } = createRenderer();
    const world = worldWith({ kind: 'health', x: 3, y: 4 }, { kind: 'armor' }, { kind: 'powerup' }, { kind: 'bribe' });
    world.elapsedSec = 0.3;
    renderer.sync(world, 0.01);
    const items = pickupsOf(renderer);
    expect(items.map((g) => (onlyMesh(g).material as THREE.MeshBasicMaterial).color.getHex())).toEqual([
      0x22c55e, 0x38bdf8, 0xc084fc, 0xfacc15,
    ]);
    expect(items[0].position.x).toBe(3);
    expect(items[0].position.y).toBeCloseTo(2.7 + Math.sin(1.2) * 0.2, 10);
    expect(items[0].position.z).toBe(4);
    expect(items[0].rotation.y).toBeCloseTo(0.6, 10);
    renderer.sync(world, 0.01);
    expect(pickupsOf(renderer)).toEqual(items);
  });

  it('取られて再出現を待つ間は隠し、戻ったら出す。地面の高さは最初の 1 回だけ調べる', () => {
    const { renderer } = createRenderer();
    const world = worldWith({ respawnTimer: 1 });
    renderer.sync(world, 0.01);
    const [item] = pickupsOf(renderer);
    expect(item.visible).toBe(false);
    world.pickups[0].respawnTimer = 0;
    renderer.sync(world, 0.01);
    expect(item.visible).toBe(true);
    vi.spyOn(world, 'getGroundElevationAt').mockReturnValue(50);
    renderer.sync(world, 0.01);
    expect(item.position.y).toBeLessThan(3);
  });

  it('自機から 160m を超えたアイテムは隠す。自機がいなければ隠さない', () => {
    const { renderer } = createRenderer();
    const world = worldWith({ x: 0, y: 0 });
    renderer.sync(world, 0.01);
    const [item] = pickupsOf(renderer);
    const player = world.addPlayer('p1', 'P', false);
    Object.assign(player, { x: 161, y: 0 });
    renderer.sync(world, 0.01, '');
    expect(item.visible).toBe(true);
    renderer.sync(world, 0.01);
    expect(item.visible).toBe(false);
    player.x = 100;
    renderer.sync(world, 0.01, 'p1');
    expect(item.visible).toBe(true);
  });

  it('絵を読み終えたら箱を種類ごとの絵へ 1 回だけ差し替え、絵が足りない種類は箱のまま残す', () => {
    const { renderer, load, textures } = createRenderer();
    const kinds = ['health', 'armor', 'powerup', 'weapon', 'bribe'] as const;
    const world = worldWith(...kinds.map((kind) => ({ kind }) as Partial<PickupEntity>), { kind: 'vehicle_weapon' });
    textures.set('items/pickup_health', new THREE.Texture());
    renderer.sync(world, 0.01);
    for (const g of pickupsOf(renderer)) expect(onlyMesh(g)).toBe(g.userData.fallback);
    load(...kinds.slice(1, 4).map((k) => `items/pickup_${k}`));
    renderer.sync(world, 0.01);
    const items = pickupsOf(renderer);
    const maps = items.map((g) => (onlyMesh(g).material as THREE.MeshLambertMaterial).map);
    for (const [i, kind] of kinds.slice(0, 4).entries()) expect(maps[i]).toBe(textures.get(`items/pickup_${kind}`));
    expect(maps.slice(4)).toEqual([null, null]);
    load('items/pickup_money');
    renderer.sync(world, 0.01);
    for (const g of items.slice(4)) {
      expect((onlyMesh(g).material as THREE.MeshLambertMaterial).map).toBe(textures.get('items/pickup_money'));
    }
    const mesh = onlyMesh(items[0]);
    expect(mesh.renderOrder).toBe(RENDER_LAYERS.PED.renderOrder);
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox as THREE.Box3;
    // 長い辺（全長 21px）が 1.05m、下端は中心の 0.35m 下
    expect(box.max.x - box.min.x).toBeCloseTo(1.05, 5);
    expect(box.max.z - box.min.z).toBeCloseTo(0.5, 5);
    expect(box.min.y).toBeCloseTo(-0.35, 5);
    renderer.sync(world, 0.01);
    expect(onlyMesh(items[0])).toBe(mesh);
  });

  it('破棄でアイテムの箱・スプライト・共有の形を解放する（共有の印が付いた形は残す）', () => {
    const { renderer } = createRenderer();
    renderer.sync(worldWith({}), 0.01);
    const [item] = pickupsOf(renderer);
    const box = onlyMesh(item);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
    const shared = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    shared.userData.sharedGeo = true;
    item.add(sprite, shared);
    const disposed: string[] = [];
    /**
     * 解放を記録する
     * @param name 名前
     * @param t 対象
     */
    const watch = (name: string, t: THREE.BufferGeometry | THREE.Material) => {
      (t as THREE.Material).addEventListener('dispose', () => disposed.push(name));
    };
    watch('box', box.geometry);
    watch('boxMat', box.material as THREE.Material);
    watch('sprite', sprite.material);
    watch('sharedGeo', shared.geometry);
    watch('sharedMat', shared.material);
    renderer.dispose();
    expect(disposed.sort()).toEqual(['box', 'boxMat', 'sharedMat', 'sprite']);
  });
});

describe('固定の配置物', () => {
  it('最も長い辺を指定の大きさに合わせ、向きと高さを付けて置く', () => {
    const { renderer, load } = createRenderer();
    expect(renderer.addStaticProp('lamp', 1, 2, 3)).toBeNull();
    load('props/lamp');
    const mesh = renderer.addStaticProp('lamp', 1, 2, 3, 0.5, 4.2);
    if (!mesh) throw new Error('配置物が無い');
    expect(mesh.position.toArray()).toEqual([1, 2 + RENDER_LAYERS.VEHICLE.yOffset, 3]);
    expect(mesh.rotation.y).toBe(-0.5);
    expect(renderer.group.getObjectById(mesh.id)).toBe(mesh);
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox as THREE.Box3;
    expect(box.max.x - box.min.x).toBeCloseTo(4.2, 5);
    const disposed = vi.fn();
    mesh.geometry.addEventListener('dispose', disposed);
    renderer.dispose();
    expect(disposed).toHaveBeenCalledTimes(1);
  });
});

describe('描画の組み立てと毎フレームの更新', () => {
  it('タイヤ痕は最低 4096 本を持ち、指定がそれより多ければ合わせる', () => {
    /**
     * 頂点数
     * @param n デカールの上限
     * @returns タイヤ痕の頂点数
     */
    const verts = (n: number) =>
      new SpriteStackRenderer('noon', n).skidMarks.mesh.geometry.getAttribute('position').count;
    expect(verts(16)).toBe(4096 * 4);
    expect(verts(5000)).toBe(5000 * 4);
  });

  it('全部の部品をまとめに入れ、粒子は今のワールドの地面の高さを基準にする', () => {
    const { renderer: r } = createRenderer();
    const parts = [
      r.decals.mesh,
      r.skidMarks.mesh,
      r.vfxPool.group,
      r.explosionVfx.group,
      r.muzzleVfx.group,
      r.rocketTrailVfx.group,
      r.molotovVfx.group,
      r.flamethrowerVfx.group,
      r.lightningRenderer.group,
    ];
    for (const p of parts) expect(r.group.children).toContain(p);
    r.sync(worldWith(), 0.01);
    r.vfxPool.spawnWaterSplash(0, 0, 0);
    const spawned = [...r.vfxPool.alphaPool.slots, ...r.vfxPool.additivePool.slots].filter((p) => p.active);
    expect(spawned.length).toBeGreaterThan(0);
    for (const p of spawned) expect(p.groundY).toBe(2);
  });

  it('絵を読み終えてから粒子の絵を渡し、各部品を経過時間ぶん進める', () => {
    const { renderer: r, load, textures } = createRenderer();
    const world = worldWith();
    Object.assign(world.addPlayer('p1', 'P', false), { x: 30, y: 40 });
    world.elapsedSec = 12;
    const atlas = vi.spyOn(r.vfxPool, 'setAtlasTexture');
    const spies = [r.vfxPool, r.explosionVfx, r.muzzleVfx, r.rocketTrailVfx, r.molotovVfx].map((v) =>
      vi.spyOn(v as { update(dt: number): void }, 'update'),
    );
    const lights = vi.spyOn(r.lightPool, 'update');
    const skid = vi.spyOn(r.skidMarks, 'flushToGPU');
    r.sync(world, 0.05);
    expect(atlas).not.toHaveBeenCalled();
    for (const s of spies) expect(s.mock.calls).toEqual([[0.05]]);
    expect(lights.mock.calls).toEqual([[0.05, 30, 40]]);
    expect(skid.mock.calls).toEqual([[12]]);
    load(ATLAS_KEY);
    r.sync(world, 0.05);
    expect(atlas.mock.calls).toEqual([[textures.get(ATLAS_KEY)]]);
  });

  it('タイヤ煙は時間が経つと消える', () => {
    const { renderer: r } = createRenderer();
    const world = worldWith();
    const car = world.spawnVehicle('taxi', 0, 0, 0);
    car.skidding = true;
    vi.spyOn(world, 'getTileAtWorld').mockReturnValue(TileType.ROAD);
    r.sync(world, 0.05);
    expect(r.getActiveSmokeCount()).toBe(2);
    world.vehicles.clear();
    r.sync(world, 30);
    r.sync(world, 30);
    expect(r.getActiveSmokeCount()).toBe(0);
  });
});
