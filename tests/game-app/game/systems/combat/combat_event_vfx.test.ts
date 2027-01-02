import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CombatEventVfxSync } from '../../../../../src/game-app/engine/sprite/CombatEventVfxSync';
import type { WorldState } from '../../../../../src/game-app/game/WorldState';
import { RENDER_LAYERS } from '../../../../../src/shared/LightingShadowSystem';

/** 地面の高さ */
const GROUND = 3;
/** 斜めの向き（cos・sin がどちらも 0 や 1 にならない） */
const ANGLE = 0.6;
const COS = Math.cos(ANGLE);
const SIN = Math.sin(ANGLE);
/** 範囲外（カメラから 160m 超） */
const FAR = { x: 999, y: 0 };

/**
 * 呼び出しの記録役だけの VFX と、必要な項目だけのワールド
 * @param debris 衝突の破片を出すか
 * @returns 同期・記録・ワールド
 */
function createHarness(debris = true) {
  const group = new THREE.Group();
  const calls = {
    decals: { addScorchMark: vi.fn(), addBloodPool: vi.fn() },
    pool: {
      spawnExplosionSecondary: vi.fn(),
      spawnPunchSwing: vi.fn(),
      spawnRocketBackblast: vi.fn(),
      spawnMuzzleFlash: vi.fn(),
      setSpawnBaseHeight: vi.fn(),
      spawnSpark: vi.fn(),
      spawnImpactSparks: vi.fn(),
      spawnCrashDebris: vi.fn(),
      spawnBloodSpark: vi.fn(),
      spawnWaterSplash: vi.fn(),
      spawnFireZoneFlame: vi.fn(),
    },
    explosion: { spawn: vi.fn() },
    muzzle: { syncTracers: vi.fn(), spawnMuzzleFlash: vi.fn() },
    rocket: { syncRockets: vi.fn() },
    molotov: { syncProjectiles: vi.fn(), spawnSmallExplosion: vi.fn(), syncFireZones: vi.fn() },
    flame: { emit: vi.fn(), endStream: vi.fn() },
    lights: { spawnLight: vi.fn(), getSortedActiveLights: vi.fn().mockReturnValue([]) },
    lightning: { sync: vi.fn() },
  };
  const actor = new THREE.Group();
  const characters = { getActorMesh: vi.fn((id: string) => (id === 'p' ? actor : undefined)) };
  const world = {
    projectiles: [] as unknown[],
    hazards: [] as unknown[],
    recentExplosions: [] as unknown[],
    recentShots: [] as unknown[],
    recentBloodSparks: [] as unknown[],
    recentWaterJets: [] as unknown[],
    recentSparks: [] as unknown[],
    fireZones: [] as unknown[],
    activeLightningArcs: [{ id: 'arc' }],
    players: new Map<string, unknown>(),
    getGroundElevationAt: vi.fn().mockReturnValue(GROUND),
  };
  const sync = new CombatEventVfxSync(
    group,
    calls.decals as never,
    calls.pool as never,
    calls.explosion as never,
    calls.muzzle as never,
    calls.rocket as never,
    calls.molotov as never,
    calls.flame as never,
    calls.lights as never,
    calls.lightning as never,
    characters as never,
    debris,
  );
  return {
    group,
    calls,
    actor,
    world,
    sync,
    /**
     * 自機が原点にいるときの戦闘イベントを処理する
     * @param dt 経過時間
     */
    events(dt = 0.01) {
      sync.syncCombatEvents(world as unknown as WorldState, dt, 0, 0, true);
    },
    /** 弾を処理する */
    projectiles() {
      sync.syncProjectiles(world as unknown as WorldState, 0.01, 0, 0, true);
    },
    /** 設置物を処理する */
    hazards() {
      sync.syncHazards(world as unknown as WorldState, 0, 0, true);
    },
    /**
     * 火炎放射を処理する
     * @param dt 経過時間
     */
    stream(dt: number) {
      sync.syncFlamethrowerStream(world as unknown as WorldState, dt, 0, 0, true);
    },
  };
}

let h: ReturnType<typeof createHarness>;
beforeEach(() => {
  h = createHarness();
});

/**
 * インスタンスの位置と大きさ
 * @param mesh メッシュ
 * @param i 番号
 * @returns 位置・大きさ
 */
function instance(mesh: THREE.InstancedMesh, i: number) {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  const p = new THREE.Vector3().setFromMatrixPosition(m).toArray();
  return { position: p.map((v) => Number(v.toFixed(4))), scale: Number(m.getMaxScaleOnAxis().toFixed(4)) };
}

describe('部品の組み立て', () => {
  it('設置物・弾のまとめと 6 個の点光源を足し、何も無い間は描かない', () => {
    expect(h.group.children).toEqual([
      h.sync.hazardGroup,
      h.sync.projectileGroup,
      ...h.group.children.filter((c) => c instanceof THREE.PointLight),
    ]);
    expect(h.group.children).toHaveLength(8);
    expect(h.sync.hazardGroup.children).toEqual([h.sync.oilHazardInstanced, h.sync.mineHazardInstanced]);
    for (const m of [h.sync.oilHazardInstanced, h.sync.mineHazardInstanced, h.sync.projectileSphereInstanced]) {
      expect(m).toMatchObject({ visible: false, count: 0, frustumCulled: false });
    }
    expect(h.sync.oilHazardGeo.getAttribute('normal').getY(0)).toBeCloseTo(1, 6);
    // 弾の色はインスタンスカラーで付けるので、材質は白
    expect(h.sync.projectileSphereSharedMat.color.getHex()).toBe(0xffffff);
    const c = new THREE.Color(0);
    h.sync.projectileSphereInstanced.getColorAt(0, c);
    expect(c.getHex()).toBe(0xffffff);
  });

  it('破棄で共有の形と材質を解放する', () => {
    const { sync } = h;
    const targets = [
      sync.oilHazardGeo,
      sync.mineHazardGeo,
      sync.projectileSphereGeo,
      sync.oilHazardMat,
      sync.mineHazardMat,
      sync.projectileSphereSharedMat,
    ];
    const spies = targets.map((t) => vi.spyOn(t, 'dispose'));
    sync.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});

describe('弾と設置物', () => {
  const prj = { id: 'a', x: 1, y: 2, vx: 3, vy: 4, explosionRadius: 0 };

  it('ロケット・火炎瓶・曳光弾はそれぞれの描画へ、電撃弾と爆発弾は球で描く', () => {
    h.world.projectiles.push(
      { ...prj, weaponId: 'rocket', z: 2, explosionRadius: 5 },
      { ...prj, weaponId: 'molotov', z: 2 },
      { ...prj, weaponId: 'molotov' },
      { ...prj, weaponId: 'flamethrower', explosionRadius: 1 },
      { ...prj, weaponId: 'pistol' },
      { ...prj, weaponId: 'electro_gun', z: 1 },
      { ...prj, weaponId: 'grenade', explosionRadius: 3 },
      { ...prj, ...FAR, weaponId: 'grenade', explosionRadius: 3 },
    );
    h.projectiles();
    const [rockets, rocketDt] = h.calls.rocket.syncRockets.mock.calls[0];
    expect(rockets).toEqual([{ id: 'a', x: 1, y: 2, z: 5, vx: 3, vy: 4 }]);
    expect(rocketDt).toBe(0.01);
    expect(h.calls.molotov.syncProjectiles.mock.calls[0]).toEqual([
      [
        { id: 'a', x: 1, y: 2, z: 2, groundZ: GROUND },
        { id: 'a', x: 1, y: 2, z: 0.6, groundZ: GROUND },
      ],
      0.01,
    ]);
    expect(h.calls.muzzle.syncTracers.mock.calls[0][0]).toEqual([{ x: 1, y: 2, z: 3.75, vx: 3, vy: 4 }]);
    const balls = h.sync.projectileSphereInstanced;
    expect(balls).toMatchObject({ count: 2, visible: true, parent: h.sync.projectileGroup });
    expect(instance(balls, 0)).toEqual({ position: [1, 4, 2], scale: 0.16 });
    expect(instance(balls, 1)).toEqual({ position: [1, 3.9, 2], scale: 0.35 });
    const c = new THREE.Color();
    balls.getColorAt(0, c);
    expect(c.getHex()).toBe(0x38bdf8);
    balls.getColorAt(1, c);
    expect(c.getHex()).toBe(0xf97316);
    expect(balls.instanceMatrix.version).toBe(1);
    expect(balls.instanceColor?.version).toBe(1);
    h.world.projectiles.length = 0;
    h.projectiles();
    expect(balls).toMatchObject({ count: 0, visible: false });
    expect(balls.instanceMatrix.version).toBe(1);
    expect(h.calls.rocket.syncRockets.mock.lastCall?.[0]).toEqual([]);
    expect(h.calls.molotov.syncProjectiles.mock.lastCall?.[0]).toEqual([]);
    expect(h.calls.muzzle.syncTracers.mock.lastCall?.[0]).toEqual([]);
  });

  it('球は 256 個、オイルと地雷もそれぞれ 256 個まで描く', () => {
    h.world.projectiles.push(
      ...Array.from({ length: 258 }, (_, i) => ({ ...prj, x: i / 10, weaponId: 'grenade', explosionRadius: 1 })),
    );
    h.projectiles();
    expect(h.sync.projectileSphereInstanced.count).toBe(256);
    for (const kind of ['oil', 'mine']) {
      h.world.hazards.push(...Array.from({ length: 258 }, (_, i) => ({ kind, x: i / 10, y: 7 })));
    }
    h.world.hazards.unshift({ kind: 'oil', ...FAR });
    h.hazards();
    for (const mesh of [h.sync.oilHazardInstanced, h.sync.mineHazardInstanced]) {
      expect(mesh).toMatchObject({ count: 256, visible: true });
      expect(mesh.instanceMatrix.version).toBe(1);
      expect(instance(mesh, 10).position).toEqual([1, GROUND + RENDER_LAYERS.DECAL.yOffset + 0.02, 7]);
    }
    h.world.hazards.length = 0;
    h.hazards();
    expect(h.sync.oilHazardInstanced).toMatchObject({ count: 0, visible: false });
    expect(h.sync.oilHazardInstanced.instanceMatrix.version).toBe(1);
  });
});

describe('爆発', () => {
  it('手榴弾は小さな爆発、それ以外は焦げ跡と爆風を出し、どちらも光らせる', () => {
    const base = { x: 5, y: 6, z: 4, radius: 10 };
    const car = { ...base, explosionClass: 'EXPLODE_LARGE' };
    h.world.recentExplosions.push({ ...base, detail: 'grenade' }, { ...base, radius: 2, detail: 'grenade' }, car, {
      ...car,
      ...FAR,
    });
    h.events();
    const small = { x: 5, y: 6, groundZ: GROUND, withPatches: false };
    expect(h.calls.molotov.spawnSmallExplosion.mock.calls).toEqual([
      [{ ...small, radius: 6.5 }],
      [{ ...small, radius: 3.2 }],
    ]);
    expect(h.calls.decals.addScorchMark.mock.calls).toEqual([[5, 6, 10, GROUND]]);
    expect(h.calls.explosion.spawn.mock.calls).toEqual([[car]]);
    expect(h.calls.pool.spawnExplosionSecondary.mock.calls).toEqual([[car]]);
    const light = { x: 5, y: 6, z: 4.3, kind: 'explosion', ttl: 0.45 };
    expect(h.calls.lights.spawnLight.mock.calls).toEqual([[light], [light], [light]]);
  });
});

describe('発砲', () => {
  /**
   * 1 発撃つ
   * @param shot 発砲
   */
  function shoot(shot: Record<string, unknown>): void {
    h.world.recentShots.push({ playerId: 'p', x: 10, y: 20, angle: ANGLE, ...shot });
    h.events();
  }

  it.each([
    // 武器, 消音, 種類, 閃光, 反動, 光の寿命, 光の強さ
    ['pistol', false, 'pistol', 1, 0.085, 0.075, 2.2],
    ['pistol', true, 'pistol', 1, 0.085, 0.075, 2.2],
    ['smg', false, 'machinegun', 1.05, 0.06, 0.06, 2.6],
    ['silenced_smg', true, 'machinegun', 1.05, 0.06, 0.06, 2.6],
    ['shotgun', false, 'machinegun', 1.3, 0.18, 0.09, 2.4],
  ])('%s（消音 %s）は銃口の閃光・反動・光を出す', (weaponId, isSilenced, weaponKind, scale, recoil, ttl, intensity) => {
    shoot({ weaponId, isSilenced });
    expect(h.calls.muzzle.spawnMuzzleFlash.mock.calls).toEqual([
      [{ x: 10, y: 20, z: 3.65, angle: ANGLE, weaponKind, silenced: isSilenced, scale }],
    ]);
    expect(h.actor.userData).toEqual({ recoilTimer: recoil });
    expect(h.calls.lights.spawnLight.mock.calls).toEqual([
      [{ x: 10 + COS * 0.75, y: 20 + SIN * 0.75, z: 3.75, kind: 'muzzle', ttl, intensity, colorHex: 0xff8822 }],
    ]);
    expect(h.calls.pool.spawnRocketBackblast).not.toHaveBeenCalled();
    expect(h.calls.pool.spawnMuzzleFlash).not.toHaveBeenCalled();
  });

  it('二丁拳銃は左右の銃口から少し開いて出す', () => {
    shoot({ weaponId: 'dual_pistol' });
    const flash = { z: 3.65, weaponKind: 'pistol', silenced: false, scale: 1 };
    const calls = h.calls.muzzle.spawnMuzzleFlash.mock.calls.map(([c]) => c);
    expect(calls).toHaveLength(2);
    for (const [i, sign] of [-1, 1].entries()) {
      expect(calls[i]).toMatchObject(flash);
      expect(calls[i].x).toBeCloseTo(10 - SIN * 0.22 * sign, 10);
      expect(calls[i].y).toBeCloseTo(20 + COS * 0.22 * sign, 10);
      expect(calls[i].angle).toBeCloseTo(ANGLE + 0.05 * sign, 10);
    }
    expect(h.actor.userData.recoilTimer).toBe(0.085);
    expect(h.calls.lights.spawnLight.mock.calls[0][0]).toMatchObject({ ttl: 0.075, intensity: 2.5 });
  });

  it.each([
    [false, 2.4],
    [true, 0.25],
  ])('ロケット（消音 %s）は後方の噴煙も出し、光の強さは %s', (isSilenced, intensity) => {
    shoot({ weaponId: 'rocket', isSilenced });
    expect(h.calls.pool.spawnMuzzleFlash.mock.calls).toEqual([[10, 20, ANGLE, isSilenced, 2.2]]);
    expect(h.calls.pool.spawnRocketBackblast.mock.calls).toEqual([[10, 20, ANGLE]]);
    expect(h.calls.muzzle.spawnMuzzleFlash).not.toHaveBeenCalled();
    expect(h.actor.userData.recoilTimer).toBe(0.28);
    expect(h.calls.lights.spawnLight.mock.calls[0][0]).toMatchObject({ ttl: 0.18, intensity });
  });

  it('戦車砲は砲口の高さで光り、砲身に重なる後方の噴煙は出さない', () => {
    shoot({ weaponId: 'rocket', muzzleHeight: 1.8 });
    expect(h.calls.pool.spawnMuzzleFlash.mock.calls).toEqual([[10, 20, ANGLE, false, 2.2, 1.8]]);
    expect(h.calls.pool.spawnRocketBackblast).not.toHaveBeenCalled();
    expect(h.actor.userData.recoilTimer).toBeUndefined();
  });

  it('素手は拳の軌跡だけを出し、向きが無ければ撃った人の向き、それも無ければ 0 にする', () => {
    h.world.players.set('p', { angle: 1.5 });
    shoot({ weaponId: 'fist' });
    shoot({ weaponId: 'fist', angle: undefined });
    h.world.recentShots.length = 0;
    shoot({ weaponId: 'fist', angle: undefined, playerId: 'x' });
    h.world.recentShots.length = 0;
    shoot({ weaponId: 'fist', ...FAR });
    expect(h.calls.pool.spawnPunchSwing.mock.calls).toEqual([
      [10, 20, ANGLE],
      [10, 20, ANGLE],
      [10, 20, 1.5],
      [10, 20, 0],
    ]);
    expect(h.actor.userData).toEqual({ punchTimer: 0.24 });
    expect(h.calls.lights.spawnLight).not.toHaveBeenCalled();
  });

  it('描かれていない人の発砲でも止まらない', () => {
    for (const weaponId of ['pistol', 'flamethrower']) shoot({ weaponId, playerId: 'x' });
    expect(h.calls.muzzle.spawnMuzzleFlash).toHaveBeenCalled();
    expect(h.actor.userData).toEqual({});
  });
});

describe('火炎放射', () => {
  /**
   * 火炎放射器を持つ人
   * @param patch 上書き
   * @returns 人
   */
  function shooter(patch: Record<string, unknown> = {}) {
    return {
      x: 10,
      y: 20,
      angle: ANGLE,
      alive: true,
      vehicleId: null,
      weapons: [{ id: 'flamethrower' }, { id: 'pistol' }],
      activeWeaponIndex: 0,
      ...patch,
    };
  }

  /** 1 回噴射する */
  function fire(): void {
    h.world.recentShots.push({ playerId: 'p', weaponId: 'flamethrower', x: 10, y: 20, angle: ANGLE });
    h.events();
    h.world.recentShots.length = 0;
  }

  it('噴射から 0.13 秒の間、手元の高さから向いている方へ炎を出し続ける', () => {
    h.world.players.set('p', shooter());
    fire();
    expect(h.actor.userData.recoilTimer).toBe(0.05);
    expect(h.calls.muzzle.spawnMuzzleFlash).not.toHaveBeenCalled();
    expect(h.calls.pool.spawnMuzzleFlash).not.toHaveBeenCalled();
    expect(h.calls.lights.spawnLight).not.toHaveBeenCalled();
    h.stream(0.06);
    const [origin, dir, dt, id] = h.calls.flame.emit.mock.calls[0];
    expect(origin.toArray()).toEqual([10 + COS * 0.75, 3.65, 20 + SIN * 0.75]);
    expect(dir.toArray()).toEqual([COS, 0, SIN]);
    expect([dt, id]).toEqual([0.06, 'p']);
    h.stream(0.06);
    expect(h.calls.flame.emit).toHaveBeenCalledTimes(2);
    expect(h.calls.flame.endStream).not.toHaveBeenCalled();
    h.stream(0.06);
    h.stream(0.06);
    expect(h.calls.flame.emit).toHaveBeenCalledTimes(2);
    expect(h.calls.flame.endStream.mock.calls).toEqual([['p']]);
  });

  it.each([
    ['いない', undefined],
    ['倒れた', { alive: false }],
    ['車に乗った', { vehicleId: 'car' }],
    ['持ち替えた', { activeWeaponIndex: 1 }],
    ['遠い', FAR],
  ])('撃った人が%sら止める', (_name, patch) => {
    if (patch) h.world.players.set('p', shooter(patch));
    fire();
    h.stream(0.01);
    expect(h.calls.flame.emit).not.toHaveBeenCalled();
    expect(h.calls.flame.endStream.mock.calls).toEqual([['p']]);
  });

  it('武器の番号が範囲外なら先頭の武器とみなし、武器が無ければ止める', () => {
    h.world.players.set('p', shooter({ activeWeaponIndex: 9 }));
    fire();
    h.stream(0.01);
    expect(h.calls.flame.emit).toHaveBeenCalledTimes(1);
    h.world.players.set('p', shooter({ weapons: [] }));
    h.stream(0.01);
    expect(h.calls.flame.endStream).toHaveBeenCalledTimes(1);
  });

  it('残り時間がちょうど 0 になったら止める', () => {
    h.world.players.set('p', shooter());
    fire();
    h.stream(0.13);
    expect(h.calls.flame.emit).not.toHaveBeenCalled();
  });
});

describe('高架の上の戦闘の表示', () => {
  const DECK = 20;

  it('弾・発砲・血・放水・炎は、真下の街ではなく起きた段に出す', () => {
    h.world.projectiles.push({ id: 'r', weaponId: 'rocket', x: 1, y: 2, z: 1, vx: 3, vy: 4, deckZ: DECK });
    h.projectiles();
    expect(h.calls.rocket.syncRockets.mock.calls[0][0][0].z).toBe(DECK + 1);

    h.world.recentShots.push({ playerId: 'p', weaponId: 'pistol', x: 0, y: 0, angle: 0, deckZ: DECK });
    h.world.recentBloodSparks.push({ x: 1, y: 2, dirX: 1, dirY: 0, isFatal: true, isCharred: false, deckZ: DECK });
    h.world.recentWaterJets.push({ x: 1, y: 2, angle: 0, rangeMeters: 14, deckZ: DECK });
    h.world.fireZones.push(
      { id: 'm', source: 'molotov', x: 1, y: 2, radius: 3, ttl: 1, maxTtl: 2, deckZ: DECK },
      { id: 'f', source: 'fire', x: 1, y: 2, radius: 3, ttl: 1, maxTtl: 2, deckZ: DECK },
    );
    h.events(0.05);
    expect(h.calls.muzzle.spawnMuzzleFlash.mock.calls[0][0].z).toBe(DECK + 0.65);
    expect(h.calls.decals.addBloodPool.mock.calls).toEqual([[1, 2, DECK]]);
    expect(h.calls.molotov.syncFireZones.mock.calls[0][0][0].groundZ).toBe(DECK);
    expect(h.calls.lights.spawnLight.mock.calls.map(([l]) => l.z)).toEqual([DECK + 0.75, DECK + 0.7, DECK + 0.7]);
    const bases = h.calls.pool.setSpawnBaseHeight.mock.calls.map(([z]) => z);
    expect(bases.filter((z) => z === DECK).length).toBeGreaterThanOrEqual(4);
    expect(bases.at(-1)).toBeNull();
  });

  it('火炎放射は撃つ人の足元の段から出す', () => {
    h.world.getGroundElevationAt.mockImplementation((_x, _y, z) => (z >= DECK - 1.5 ? DECK : GROUND));
    const weapons = [{ id: 'flamethrower' }];
    h.world.players.set('p', {
      alive: true,
      vehicleId: null,
      weapons,
      activeWeaponIndex: 0,
      x: 0,
      y: 0,
      z: DECK,
      angle: 0,
    });
    h.world.recentShots.push({ playerId: 'p', weaponId: 'flamethrower', x: 0, y: 0 });
    h.events();
    h.stream(0.01);
    expect(h.calls.flame.emit.mock.calls[0][0].y).toBeCloseTo(DECK + 0.65);
  });
});

describe('点光源', () => {
  it('光の一覧を先頭から割り当て、余った点光源は消す', () => {
    const lamps = h.group.children.filter((c) => c instanceof THREE.PointLight);
    for (const l of lamps) l.intensity = 9;
    h.calls.lights.getSortedActiveLights.mockReturnValue([
      { x: 1, y: 2, z: 3, colorHex: 0x123456, intensity: 4 },
      { x: 5, y: 6, z: 7, colorHex: 0x654321, intensity: 8 },
    ]);
    h.sync.syncDynamicPointLights(11, 12);
    expect(h.calls.lights.getSortedActiveLights).toHaveBeenCalledWith(11, 12);
    expect(lamps.map((l) => l.intensity)).toEqual([4, 8, 0, 0, 0, 0]);
    expect(lamps[1].position.toArray()).toEqual([5, 7, 6]);
    expect(lamps[1].color.getHex()).toBe(0x654321);
  });
});

describe('血・放水・火花・電撃', () => {
  it('血しぶきを出し、焦げていない致命傷だけ血だまりを残す。遠いものは出さない', () => {
    const blood = { x: 1, y: 2, dirX: 3, dirY: 4 };
    h.world.recentBloodSparks.push(
      { ...blood, isFatal: false },
      { ...blood, isFatal: true, isCharred: true },
      { ...blood, ...FAR, isFatal: true },
    );
    const jet = { x: 5, y: 6, angle: 0.5 };
    h.world.recentWaterJets.push(jet, { ...jet, ...FAR });
    h.events(0.02);
    expect(h.calls.pool.spawnBloodSpark.mock.calls).toEqual([
      [1, 2, 3, 4],
      [1, 2, 3, 4],
    ]);
    expect(h.calls.decals.addBloodPool).not.toHaveBeenCalled();
    expect(h.calls.pool.spawnWaterSplash.mock.calls).toEqual([[5, 6, 0.5]]);
    expect(h.calls.lightning.sync).toHaveBeenCalledWith(h.world.activeLightningArcs, 0.02);
    h.world.recentBloodSparks.push({ ...blood, isFatal: true });
    h.events();
    expect(h.calls.decals.addBloodPool.mock.calls).toEqual([[1, 2, GROUND]]);
  });

  it('弾の火花は 1 つ、衝突は強さに応じた火花と破片を、車両の高さから出す', () => {
    const sp = { x: 1, y: 2, vx: 3, vy: 4 };
    h.world.recentSparks.push(
      { ...sp, kind: 'bullet_spark', impact: 5, paintHex: 6 },
      { ...sp, kind: 'crash' },
      { ...sp, kind: 'crash', impact: 5, z: 8 },
      { ...sp, kind: 'crash', impact: 5, paintHex: 6 },
      { ...sp, ...FAR, kind: 'crash', impact: 5 },
    );
    h.events();
    const { pool } = h.calls;
    expect(pool.spawnSpark.mock.calls).toEqual([
      [1, 2, 3, 4, 6],
      [1, 2, 3, 4, undefined],
    ]);
    expect(pool.spawnImpactSparks.mock.calls).toEqual([
      [1, 2, 3, 4, 5, undefined],
      [1, 2, 3, 4, 5, 6],
    ]);
    expect(pool.spawnCrashDebris.mock.calls).toEqual([
      [1, 2, 3, 4, 5, 0x9ca3af],
      [1, 2, 3, 4, 5, 6],
    ]);
    expect(pool.setSpawnBaseHeight.mock.calls.flat()).toEqual([null, null, null, null, 8, null, null, null]);
    const off = createHarness(false);
    off.world.recentSparks.push({ ...sp, kind: 'crash', impact: 5 });
    off.events();
    expect(off.calls.pool.spawnImpactSparks).toHaveBeenCalledTimes(1);
    expect(off.calls.pool.spawnCrashDebris).not.toHaveBeenCalled();
  });
});

describe('燃えている路面', () => {
  const zone = { id: 'z', x: 1, y: 2, radius: 3, ttl: 4, maxTtl: 5 };

  it('火炎瓶の炎は専用の描画へ渡し、受け渡しの入れ物は使い回す', () => {
    const second = { ...zone, id: 'y', x: 6, y: 7, radius: 8, ttl: 9, maxTtl: 10 };
    h.world.fireZones.push(
      { ...zone, source: 'molotov' },
      { ...zone, source: 'gas' },
      { ...zone, ...FAR, source: 'molotov' },
      { ...second, source: 'molotov' },
    );
    const seen: unknown[][] = [];
    h.calls.molotov.syncFireZones.mockImplementation((zones: unknown[]) => seen.push([...zones]));
    h.events(0);
    expect(seen[0]).toEqual([
      { ...zone, groundZ: GROUND },
      { ...second, groundZ: GROUND },
    ]);
    h.world.fireZones.shift();
    h.world.getGroundElevationAt.mockReturnValue(1);
    h.events(0);
    expect(seen[1]).toEqual([{ ...second, groundZ: 1 }]);
    expect(seen[1][0]).toBe(seen[0][0]);
  });

  it('0.04 秒ごとに火炎瓶以外の炎を出し、3 回に 1 回は煙と光も出す。遠い炎は出さない', () => {
    const { pool, lights } = h.calls;
    // 炎が無い間は時間を貯めない
    h.events(0.03);
    h.world.fireZones.push(
      { ...zone, source: 'gas' },
      { ...zone, source: 'molotov' },
      { ...zone, ...FAR, source: 'gas' },
    );
    /**
     * 今までの炎（煙の有無）と光の数
     * @returns 数
     */
    const state = () => [pool.spawnFireZoneFlame.mock.calls.map((c) => c[3]), lights.spawnLight.mock.calls.length];
    h.events(0);
    expect(state()).toEqual([[true], 2]);
    expect(pool.spawnFireZoneFlame.mock.calls[0]).toEqual([1, 2, 3, true]);
    expect(lights.spawnLight.mock.calls[0]).toEqual([{ x: 1, y: 2, z: GROUND + 0.7, kind: 'fire', ttl: 0.16 }]);
    h.events(0.03);
    expect(state()).toEqual([[true], 2]);
    h.events(0.03);
    expect(state()).toEqual([[true, false], 2]);
    // 余りの 0.02 秒を持ち越す
    h.events(0.021);
    expect(state()).toEqual([[true, false, false], 2]);
    h.events(0.04);
    expect(state()).toEqual([[true, false, false, true], 4]);
  });
});
