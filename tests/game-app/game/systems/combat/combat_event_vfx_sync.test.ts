import * as THREE from 'three';
import { describe, expect, it, type Mock, vi } from 'vitest';
import { CombatEventVfxSync } from '../../../../../src/game-app/engine/sprite/CombatEventVfxSync';
import type { WorldState } from '../../../../../src/game-app/game/WorldState';

/** 呼び出しを記録するだけの依存（メソッドは呼ばれた名前で自動生成） */
type Recorder = Record<string, Mock>;

/**
 * 呼ばれたメソッドを vi.fn で自動生成する記録用の依存を作る
 * @returns 記録用の依存
 */
function recorder(): Recorder {
  const fns: Recorder = {};
  return new Proxy(fns, {
    /**
     * メソッドを取り出す（なければ作る）
     * @param target 記録先
     * @param key メソッド名
     * @returns 記録用関数
     */
    get(target, key: string) {
      target[key] ??= vi.fn();
      return target[key];
    },
  });
}

/** テスト用の依存一式 */
interface Harness {
  sync: CombatEventVfxSync;
  group: THREE.Group;
  decals: Recorder;
  vfxPool: Recorder;
  explosionVfx: Recorder;
  muzzleVfx: Recorder;
  rocketTrailVfx: Recorder;
  molotovVfx: Recorder;
  flamethrowerVfx: Recorder;
  lightPool: Recorder;
  lightning: Recorder;
  actorMesh: THREE.Object3D;
}

/**
 * 依存を記録用にした同期を作る
 * @param collisionDebris 衝突破片を出すか
 * @returns 依存一式
 */
function harness(collisionDebris = true): Harness {
  const group = new THREE.Group();
  const [decals, vfxPool, explosionVfx, muzzleVfx, rocketTrailVfx, molotovVfx, flamethrowerVfx, lightPool, lightning] =
    Array.from({ length: 9 }, recorder);
  lightPool.getSortedActiveLights.mockReturnValue([]);
  const actorMesh = new THREE.Object3D();
  const characterVisuals = {
    /**
     * 人物メッシュ（p1 だけ持つ）
     * @param id 人物 ID
     * @returns メッシュ
     */
    getActorMesh: (id: string) => (id === 'p1' ? actorMesh : undefined),
  };
  const sync = new CombatEventVfxSync(
    group,
    decals as never,
    vfxPool as never,
    explosionVfx as never,
    muzzleVfx as never,
    rocketTrailVfx as never,
    molotovVfx as never,
    flamethrowerVfx as never,
    lightPool as never,
    lightning as never,
    characterVisuals as never,
    collisionDebris,
  );
  return {
    sync,
    group,
    decals,
    vfxPool,
    explosionVfx,
    muzzleVfx,
    rocketTrailVfx,
    molotovVfx,
    flamethrowerVfx,
    lightPool,
    lightning,
    actorMesh,
  };
}

/** 偽のワールドの中身 */
interface FakeWorld {
  projectiles: Record<string, unknown>[];
  hazards: Record<string, unknown>[];
  recentExplosions: Record<string, unknown>[];
  recentShots: Record<string, unknown>[];
  recentBloodSparks: Record<string, unknown>[];
  recentWaterJets: Record<string, unknown>[];
  recentSparks: Record<string, unknown>[];
  fireZones: Record<string, unknown>[];
  activeLightningArcs: unknown[];
  players: Map<string, Record<string, unknown>>;
}

/**
 * 偽のワールド（地面の高さは 2 + x/100）
 * @param over 上書き
 * @returns ワールド
 */
function world(over: Partial<FakeWorld> = {}): WorldState {
  return {
    projectiles: [],
    hazards: [],
    recentExplosions: [],
    recentShots: [],
    recentBloodSparks: [],
    recentWaterJets: [],
    recentSparks: [],
    fireZones: [],
    activeLightningArcs: [],
    players: new Map(),
    /**
     * 地面の高さ
     * @param x X
     * @returns 高さ
     */
    getGroundElevationAt: (x: number) => 2 + x / 100,
    ...over,
  } as unknown as WorldState;
}

/** 描画範囲外の距離 [m] */
const FAR = 1000;

/**
 * 行列の平行移動成分（Three.js 座標）
 * @param mesh インスタンス描画
 * @param i 番号
 * @returns [x, y, z]
 */
function instancePos(mesh: THREE.InstancedMesh, i: number): number[] {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  return [m.elements[12], m.elements[13], m.elements[14]];
}

describe('戦闘 VFX 同期の構成', () => {
  it('ハザード・弾丸の描画とポイントライト 6 灯を親へ追加し、オイルは地面に寝かせる', () => {
    const h = harness();
    expect(h.group.children).toHaveLength(8);
    expect(h.group.children[0]).toBe(h.sync.hazardGroup);
    expect(h.group.children[1]).toBe(h.sync.projectileGroup);
    expect(h.group.children.slice(2).every((c) => c instanceof THREE.PointLight)).toBe(true);
    expect(h.sync.hazardGroup.children).toEqual([h.sync.oilHazardInstanced, h.sync.mineHazardInstanced]);
    expect(h.sync.projectileGroup.children).toEqual([]);
    expect(h.sync.projectileSphereInstanced.instanceColor).not.toBeNull();
    const pos = h.sync.oilHazardGeo.getAttribute('position');
    expect(Math.abs(pos.getY(2))).toBeLessThan(1e-9);
    expect(pos.getZ(2)).toBeLessThan(-0.1);
  });

  it('破棄で共有ジオメトリとマテリアルを解放する', () => {
    const h = harness();
    const s = h.sync;
    const spies = [
      s.oilHazardGeo,
      s.mineHazardGeo,
      s.oilHazardMat,
      s.mineHazardMat,
      s.projectileSphereGeo,
      s.projectileSphereSharedMat,
    ].map((o) => vi.spyOn(o, 'dispose'));
    s.dispose();
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('弾丸の同期', () => {
  it('弾種ごとにロケット・火炎瓶・トレーサー・球へ振り分ける（火炎は描かない）', () => {
    const h = harness();
    const w = world({
      projectiles: [
        { id: 'r', x: 100, y: 5, z: 1, vx: 1, vy: 2, weaponId: 'rocket', explosionRadius: 4 },
        { id: 'm', x: 0, y: 0, weaponId: 'molotov', explosionRadius: 3 },
        { id: 'f', x: 0, y: 0, z: 1, vx: 0, vy: 0, weaponId: 'flamethrower', explosionRadius: 0 },
        { id: 't', x: 50, y: 7, vx: 3, vy: 4, weaponId: 'pistol', explosionRadius: 0 },
        { id: 'e', x: 100, y: 9, z: 0.5, vx: 0, vy: 0, weaponId: 'electro_gun', explosionRadius: 0 },
        { id: 'g', x: 0, y: 3, z: 2, vx: 0, vy: 0, weaponId: 'grenade', explosionRadius: 5 },
      ],
    });
    const sphere = h.sync.projectileSphereInstanced;
    const v0 = [sphere.instanceMatrix.version, sphere.instanceColor?.version ?? -1];
    h.sync.syncProjectiles(w, 0.1, 0, 0, false);
    expect(h.rocketTrailVfx.syncRockets).toHaveBeenCalledWith([{ id: 'r', x: 100, y: 5, z: 4, vx: 1, vy: 2 }], 0.1);
    expect(h.molotovVfx.syncProjectiles).toHaveBeenCalledWith([{ id: 'm', x: 0, y: 0, z: 0.6, groundZ: 2 }], 0.1);
    expect(h.muzzleVfx.syncTracers).toHaveBeenCalledWith([{ x: 50, y: 7, z: 2.5 + 0.9 - 0.15, vx: 3, vy: 4 }]);
    expect(h.sync.projectileGroup.children).toEqual([sphere]);
    expect(sphere.count).toBe(2);
    expect(sphere.visible).toBe(true);
    expect(sphere.instanceMatrix.version).toBeGreaterThan(v0[0]);
    expect(sphere.instanceColor?.version ?? -1).toBeGreaterThan(v0[1]);
    const m = new THREE.Matrix4();
    sphere.getMatrixAt(0, m);
    expect(m.elements[0]).toBeCloseTo(0.16, 6);
    expect(instancePos(sphere, 0)).toEqual([100, 3.5, 9]);
    sphere.getMatrixAt(1, m);
    expect(m.elements[0]).toBeCloseTo(0.35, 6);
    expect(instancePos(sphere, 1)).toEqual([0, 4, 3]);
    const c = new THREE.Color();
    sphere.getColorAt(0, c);
    expect(c.getHex()).toBe(0x38bdf8);
    sphere.getColorAt(1, c);
    expect(c.getHex()).toBe(0xf97316);
  });

  it('カメラ指定なしでは遠くの弾も描き、指定ありでは描かない', () => {
    const h = harness();
    const w = world({ projectiles: [{ id: 't', x: FAR, y: 0, vx: 0, vy: 0, weaponId: 'pistol', explosionRadius: 0 }] });
    h.sync.syncProjectiles(w, 0.1, 0, 0, false);
    expect(h.muzzleVfx.syncTracers.mock.calls[0][0]).toHaveLength(1);
    h.sync.syncProjectiles(w, 0.1, 0, 0, true);
    expect(h.muzzleVfx.syncTracers.mock.calls[1][0]).toHaveLength(0);
  });
});

describe('ハザードの同期', () => {
  it('オイルと地雷を路面の高さに置き、上限 256 を超えたオイルは地雷へ回さない', () => {
    const h = harness();
    const hazards = Array.from({ length: 257 }, (_, i) => ({ kind: 'oil', x: i === 0 ? 100 : 0, y: 4 }));
    hazards.push({ kind: 'mine', x: 0, y: 1 });
    const oil = h.sync.oilHazardInstanced;
    const mine = h.sync.mineHazardInstanced;
    h.sync.syncHazards(world({ hazards }), 0, 0, false);
    expect(oil.count).toBe(256);
    expect(oil.visible).toBe(true);
    expect(mine.count).toBe(1);
    expect(instancePos(oil, 0).map((v) => Number(v.toFixed(6)))).toEqual([100, 3.06, 4]);
    expect(instancePos(mine, 0).map((v) => Number(v.toFixed(6)))).toEqual([0, 2.06, 1]);
    const v = [oil.instanceMatrix.version, mine.instanceMatrix.version];
    h.sync.syncHazards(world({ hazards: [{ kind: 'oil', x: FAR, y: 0 }] }), 0, 0, true);
    expect([oil.count, mine.count, oil.visible, mine.visible]).toEqual([0, 0, false, false]);
    expect([oil.instanceMatrix.version, mine.instanceMatrix.version]).toEqual(v);
  });

  it('カメラ指定なしでは遠くのハザードも置く', () => {
    const h = harness();
    h.sync.syncHazards(world({ hazards: [{ kind: 'mine', x: FAR, y: 0 }] }), 0, 0, false);
    expect(h.sync.mineHazardInstanced.count).toBe(1);
  });
});

describe('爆発・発砲の同期', () => {
  it('手榴弾は小爆発（半径 0.65 倍・下限 3.2）、それ以外は焦げ跡と爆風、どちらも少し上に光を置く', () => {
    const h = harness();
    const big = { x: 100, y: 1, z: 5, radius: 10, detail: 'grenade' };
    const small = { x: 0, y: 1, z: 0, radius: 2, detail: 'grenade' };
    const car = { x: 0, y: 2, z: 1, radius: 6 };
    h.sync.syncCombatEvents(
      world({ recentExplosions: [big, small, car, { x: FAR, y: 0, z: 0, radius: 1 }] }),
      0,
      0,
      0,
      true,
    );
    expect(h.molotovVfx.spawnSmallExplosion.mock.calls.map((c) => c[0])).toEqual([
      { x: 100, y: 1, groundZ: 3, radius: 6.5, withPatches: false },
      { x: 0, y: 1, groundZ: 2, radius: 3.2, withPatches: false },
    ]);
    expect(h.decals.addScorchMark).toHaveBeenCalledWith(0, 2, 6, 2);
    expect(h.explosionVfx.spawn).toHaveBeenCalledWith(car);
    expect(h.vfxPool.spawnExplosionSecondary).toHaveBeenCalledWith(car);
    expect(h.lightPool.spawnLight.mock.calls.map((c) => c[0].z)).toEqual([5.3, 0.3, 1.3]);
  });

  it('素手は振りの演出とパンチの時間だけを出す', () => {
    const h = harness();
    h.sync.syncCombatEvents(
      world({ recentShots: [{ playerId: 'p1', x: 1, y: 2, angle: 0.5, weaponId: 'fist' }] }),
      0,
      0,
      0,
      false,
    );
    expect(h.vfxPool.spawnPunchSwing).toHaveBeenCalledWith(1, 2, 0.5);
    expect(h.actorMesh.userData.punchTimer).toBe(0.24);
    expect(h.lightPool.spawnLight).not.toHaveBeenCalled();
  });

  it('発砲の向きは発砲イベントを優先し、銃口の少し先に光を置く（ロケット以外は後方噴射なし）', () => {
    const h = harness();
    const players = new Map([['p1', { angle: 1.2 }]]);
    const shot = { playerId: 'p1', x: 100, y: 2, angle: 0.5, weaponId: 'pistol' };
    h.sync.syncCombatEvents(world({ recentShots: [shot], players }), 0, 0, 0, false);
    expect(h.muzzleVfx.spawnMuzzleFlash).toHaveBeenCalledWith({
      x: 100,
      y: 2,
      z: 3.65,
      angle: 0.5,
      weaponKind: 'pistol',
      silenced: false,
      scale: 1,
    });
    expect(h.vfxPool.spawnRocketBackblast).not.toHaveBeenCalled();
    expect(h.actorMesh.userData.recoilTimer).toBe(0.085);
    expect(h.lightPool.spawnLight).toHaveBeenCalledWith({
      x: 100 + Math.cos(0.5) * 0.75,
      y: 2 + Math.sin(0.5) * 0.75,
      z: 3.75,
      kind: 'muzzle',
      ttl: 0.075,
      intensity: 2.2,
      colorHex: 0xff8822,
    });
  });

  it('二丁拳銃は左右にずらした 2 つの閃光を少し開いた向きで出す', () => {
    const h = harness();
    const a = 0.7;
    h.sync.syncCombatEvents(
      world({ recentShots: [{ playerId: 'p2', x: 10, y: 20, angle: a, weaponId: 'dual_pistol' }] }),
      0,
      0,
      0,
      false,
    );
    const sideX = -Math.sin(a) * 0.22;
    const sideY = Math.cos(a) * 0.22;
    expect(h.muzzleVfx.spawnMuzzleFlash.mock.calls.map((c) => c[0])).toEqual(
      [-1, 1].map((sign) => ({
        x: 10 + sideX * sign,
        y: 20 + sideY * sign,
        z: 2.1 + 0.65,
        angle: a + sign * 0.05,
        weaponKind: 'pistol',
        silenced: false,
        scale: 1,
      })),
    );
  });
});

describe('火炎放射の連続放射', () => {
  /**
   * 火炎放射器を構えた人物
   * @param over 上書き
   * @returns 人物
   */
  function flamer(over: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      x: 100,
      y: 5,
      angle: 0.3,
      alive: true,
      vehicleId: null,
      activeWeaponIndex: 1,
      weapons: [{ id: 'pistol' }, { id: 'flamethrower' }],
      ...over,
    };
  }

  /**
   * 火炎放射の発砲を 1 回同期して放射タイマーを立てる
   * @param h 依存一式
   * @param w ワールド
   */
  function fire(h: Harness, w: WorldState): void {
    h.sync.syncCombatEvents(w, 0, 0, 0, false);
  }

  it('放射中は銃口から毎フレーム炎を出し、残り時間を減らして切れたら終える', () => {
    const h = harness();
    const players = new Map([['p1', flamer()]]);
    const w = world({ players, recentShots: [{ playerId: 'p1', x: 100, y: 5, weaponId: 'flamethrower' }] });
    fire(h, w);
    expect(h.actorMesh.userData.recoilTimer).toBe(0.05);
    const emitted: number[][] = [];
    h.flamethrowerVfx.emit.mockImplementation((o: THREE.Vector3, d: THREE.Vector3, dt: number, id: string) => {
      emitted.push([o.x, o.y, o.z, d.x, d.y, d.z, dt]);
      expect(id).toBe('p1');
    });
    const empty = world({ players });
    h.sync.syncFlamethrowerStream(empty, 0.05, 0, 0, false);
    h.sync.syncFlamethrowerStream(empty, 0.05, 0, 0, false);
    expect(h.flamethrowerVfx.endStream).not.toHaveBeenCalled();
    h.sync.syncFlamethrowerStream(empty, 0.05, 0, 0, false);
    expect(h.flamethrowerVfx.endStream).toHaveBeenCalledWith('p1');
    const c = Math.cos(0.3);
    const s = Math.sin(0.3);
    expect(emitted).toEqual([0, 1].map(() => [100 + c * 0.75, 3 + 0.65, 5 + s * 0.75, c, 0, s, 0.05]));
  });

  it('残り時間ちょうどで終える', () => {
    const h = harness();
    const players = new Map([['p1', flamer()]]);
    fire(h, world({ players, recentShots: [{ playerId: 'p1', x: 0, y: 0, weaponId: 'flamethrower' }] }));
    h.sync.syncFlamethrowerStream(world({ players }), 0.13, 0, 0, false);
    expect(h.flamethrowerVfx.emit).not.toHaveBeenCalled();
    expect(h.flamethrowerVfx.endStream).toHaveBeenCalledWith('p1');
  });

  it('車両に乗った・武器を持ち替えた人物は放射を終える（カメラ指定なしでは遠くでも続ける）', () => {
    for (const [over, ends] of [
      [{ vehicleId: 'car' }, true],
      [{ activeWeaponIndex: 0 }, true],
      [{ activeWeaponIndex: 5, weapons: [{ id: 'flamethrower' }] }, false],
      [{ x: FAR }, false],
    ] as const) {
      const h = harness();
      const players = new Map([['p1', flamer(over)]]);
      fire(h, world({ players, recentShots: [{ playerId: 'p1', x: 0, y: 0, weaponId: 'flamethrower' }] }));
      h.sync.syncFlamethrowerStream(world({ players }), 0.05, 0, 0, false);
      expect(h.flamethrowerVfx.endStream.mock.calls.length > 0).toBe(ends);
      expect(h.flamethrowerVfx.emit.mock.calls.length > 0).toBe(!ends);
    }
  });
});

describe('ポイントライトの同期', () => {
  it('明るい順の光を先頭から割り当て、余りは消す', () => {
    const h = harness();
    const lights = h.group.children.slice(2) as THREE.PointLight[];
    h.lightPool.getSortedActiveLights.mockReturnValue([
      { x: 1, y: 2, z: 3, colorHex: 0x123456, intensity: 2 },
      { x: 4, y: 5, z: 6, colorHex: 0xabcdef, intensity: 1 },
    ]);
    h.sync.syncDynamicPointLights(0, 0);
    expect(lights[0].position.toArray()).toEqual([1, 3, 2]);
    expect(lights[0].color.getHex()).toBe(0x123456);
    expect(lights[1].intensity).toBe(1);
    h.lightPool.getSortedActiveLights.mockReturnValue([{ x: 1, y: 2, z: 3, colorHex: 0x123456, intensity: 2 }]);
    h.sync.syncDynamicPointLights(0, 0);
    expect(lights.map((l) => l.intensity)).toEqual([2, 0, 0, 0, 0, 0]);
  });
});

describe('出血・放水・火花の同期', () => {
  it('出血は火花を出し、致命傷で焦げていなければ血だまりを置く。範囲外は出さない', () => {
    const h = harness();
    const w = world({
      recentBloodSparks: [
        { x: 100, y: 1, dirX: 1, dirY: 0, isFatal: true, isCharred: false },
        { x: 0, y: 2, dirX: 0, dirY: 1, isFatal: true, isCharred: true },
        { x: 0, y: 3, dirX: 0, dirY: 1, isFatal: false, isCharred: false },
        { x: FAR, y: 0, dirX: 0, dirY: 1, isFatal: true, isCharred: false },
      ],
      recentWaterJets: [
        { x: 1, y: 2, angle: 0.4 },
        { x: FAR, y: 0, angle: 0 },
      ],
    });
    h.sync.syncCombatEvents(w, 0, 0, 0, true);
    expect(h.vfxPool.spawnBloodSpark.mock.calls).toEqual([
      [100, 1, 1, 0],
      [0, 2, 0, 1],
      [0, 3, 0, 1],
    ]);
    expect(h.decals.addBloodPool.mock.calls).toEqual([[100, 1, 3]]);
    expect(h.vfxPool.spawnWaterSplash.mock.calls).toEqual([[1, 2, 0.4]]);
    expect(h.lightning.sync).toHaveBeenCalledWith([], 0);
  });

  it('弾の火花は衝突の強さがあっても単発の火花にし、衝突は破片も散らす。高さは毎回戻す', () => {
    const h = harness();
    const w = world({
      recentSparks: [
        { kind: 'bullet_spark', x: 1, y: 2, vx: 3, vy: 4, impact: 9, paintHex: 0x111111, z: 5 },
        { kind: 'crash', x: 5, y: 6, vx: 7, vy: 8, impact: 2 },
        { kind: 'crash', x: FAR, y: 0, vx: 0, vy: 0, impact: 2 },
      ],
    });
    h.sync.syncCombatEvents(w, 0, 0, 0, true);
    expect(h.vfxPool.spawnSpark.mock.calls).toEqual([[1, 2, 3, 4, 0x111111]]);
    expect(h.vfxPool.spawnImpactSparks.mock.calls).toEqual([[5, 6, 7, 8, 2, undefined]]);
    expect(h.vfxPool.spawnCrashDebris.mock.calls).toEqual([[5, 6, 7, 8, 2, 0x9ca3af]]);
    expect(h.vfxPool.setSpawnBaseHeight.mock.calls).toEqual([[5], [null], [null], [null]]);
  });
});

describe('延焼ゾーンの同期', () => {
  /**
   * 延焼ゾーン
   * @param id ID
   * @param source 発生元
   * @param x X
   * @returns ゾーン
   */
  function zone(id: string, source: string, x = 0): Record<string, unknown> {
    return { id, source, x, y: 1, radius: 2, ttl: 3, maxTtl: 4 };
  }

  it('火炎瓶のゾーンだけを描画範囲内で渡し、渡すサンプルは使い回して値を書き直す', () => {
    const h = harness();
    const seen: unknown[][] = [];
    h.molotovVfx.syncFireZones.mockImplementation((zones: unknown[]) => seen.push([...zones]));
    const z1 = zone('a', 'molotov', 100);
    const z2 = zone('b', 'molotov');
    const zones = [z1, zone('c', 'vehicle'), z2, zone('d', 'molotov', FAR)];
    h.sync.syncCombatEvents(world({ fireZones: zones }), 0, 0, 0, true);
    expect(seen[0]).toEqual([
      { id: 'a', x: 100, y: 1, groundZ: 3, radius: 2, ttl: 3, maxTtl: 4 },
      { id: 'b', x: 0, y: 1, groundZ: 2, radius: 2, ttl: 3, maxTtl: 4 },
    ]);
    const moved = { ...z1, id: 'e', x: 50, y: 9, radius: 5, ttl: 1, maxTtl: 6 };
    h.sync.syncCombatEvents(world({ fireZones: [moved, z2] }), 0, 0, 0, true);
    expect(seen[1][0]).toBe(seen[0][0]);
    expect(seen[1][1]).toBe(seen[0][1]);
    expect(seen[1][0]).toEqual({ id: 'e', x: 50, y: 9, groundZ: 2.5, radius: 5, ttl: 1, maxTtl: 6 });
  });

  it('炎の粒は 0.04 秒ごと、煙と光は 3 回に 1 回。火炎瓶のゾーンには粒を出さない', () => {
    const h = harness();
    const w = world({ fireZones: [zone('v', 'vehicle'), zone('m', 'molotov')] });
    /**
     * 1 フレーム同期する
     * @param dt 経過時間 [s]
     */
    const step = (dt: number): void => {
      h.sync.syncCombatEvents(w, dt, 0, 0, false);
    };
    step(0);
    step(0.039);
    step(0.001);
    step(0.04);
    step(0.04);
    expect(h.vfxPool.spawnFireZoneFlame.mock.calls).toEqual([
      [0, 1, 2, true],
      [0, 1, 2, false],
      [0, 1, 2, false],
      [0, 1, 2, true],
    ]);
    expect(h.lightPool.spawnLight.mock.calls.map((c) => c[0])).toEqual(
      [0, 1, 2, 3].map(() => ({ x: 0, y: 1, z: 2.7, kind: 'fire', ttl: 0.16 })),
    );
  });

  it('ゾーンがない間は粒の間隔を進めない', () => {
    const h = harness();
    h.sync.syncCombatEvents(world(), 0.04, 0, 0, false);
    h.sync.syncCombatEvents(world({ fireZones: [zone('v', 'vehicle')] }), 0, 0, 0, false);
    expect(h.vfxPool.spawnFireZoneFlame.mock.calls).toEqual([[0, 1, 2, true]]);
  });
});
