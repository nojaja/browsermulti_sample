import { describe, expect, it, vi } from 'vitest';
import { PLAYER_VISIBILITY_RADIUS, type VehicleCategory } from '../../../../../src/game-app/game/constants';
import { selectPoliceVehicleCategory } from '../../../../../src/game-app/game/npc/police/PoliceDispatchRules';
import type { VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { addPursuer, type DispatchScene, dispatchScene } from '../../../../helpers/game/policeDispatchScene';

/** 迎撃車の既定スポーン半径（警察署の外） */
const SPAWN_RADIUS = PLAYER_VISIBILITY_RADIUS + 6;

/**
 * 追跡対象を持たない巡回パトカーを置く。
 * @param scene 対象シーン
 * @param category 車種
 * @param x X 座標
 * @param y Y 座標
 * @returns 巡回車両
 */
function addPatrol(scene: DispatchScene, category: VehicleCategory, x: number, y: number): VehicleActor {
  const vehicle = addPursuer(scene, category, x, y);
  vehicle.policeTargetId = null;
  return vehicle;
}

/**
 * 更新後に新規スポーンした（ロードブロック以外の）車両を返す。
 * @param scene 対象シーン
 * @param before 更新前のスポーン呼び出し回数
 * @returns 新規スポーン車両
 */
function spawnedInterceptors(scene: DispatchScene, before: number): VehicleActor[] {
  return scene.spawnVehicle.mock.results
    .slice(before)
    .map((r) => r.value as VehicleActor)
    .filter((v) => !v.isRoadblock);
}

describe('警察派遣の全体スイッチと手配度テーブル', () => {
  it('警察が無効なら車両の派遣も視認判定も行わない', () => {
    const scene = dispatchScene(3);
    scene.outside.mockReturnValue(true);
    (scene.world.rules.config as { copsEnabled: boolean }).copsEnabled = false;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.spawnVehicle).not.toHaveBeenCalled();
    expect(scene.dispatch.policeSpottingPlayer.size).toBe(0);
  });

  it('手配度が表の上限を超えても最高段階として扱い、旧警察車両を撤去する', () => {
    const scene = dispatchScene(7);
    const patrol = addPatrol(scene, 'police', 70, 60);
    expect(() => scene.dispatch.updatePoliceAndMilitary(0.1)).not.toThrow();
    expect(scene.world.vehicles.has(patrol.id)).toBe(false);
  });

  it('車両置換のない段階では許可外の巡回車を残す', () => {
    const scene = dispatchScene(3);
    const swat = addPatrol(scene, 'swat', 70, 60);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.world.vehicles.has(swat.id)).toBe(true);
    expect(swat.policeTargetId).toBeNull();
  });

  it('車両置換の段階では自分向けと未割り当ての旧車両だけを撤去する', () => {
    const scene = dispatchScene(5);
    const free = addPatrol(scene, 'police', 70, 60);
    const mine = addPursuer(scene, 'police', 200, 60);
    const others = addPursuer(scene, 'police', 70, 70);
    others.policeTargetId = 'other';
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect([free, mine, others].map((v) => scene.world.vehicles.has(v.id))).toEqual([false, false, true]);
  });
});

describe('巡回車の転用', () => {
  it('追跡中の車両が上限に達していれば巡回車を転用しない', () => {
    const scene = dispatchScene(1);
    addPursuer(scene, 'police', 210, 60);
    const patrol = addPatrol(scene, 'police', 70, 60);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(patrol.policeTargetId).toBeNull();
  });

  it('上限台数までしか転用しない', () => {
    const scene = dispatchScene(2);
    const patrols = [70, 75, 80].map((x) => addPatrol(scene, 'police', x, 60));
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(patrols.map((v) => v.policeTargetId)).toEqual(['target', 'target', null]);
  });

  it('ロードブロック・大破車・警察以外は追跡台数に数えない', () => {
    const scene = dispatchScene(1);
    addPursuer(scene, 'police', 210, 60).isRoadblock = true;
    addPursuer(scene, 'police', 210, 70).exploded = true;
    addPursuer(scene, 'taxi', 210, 80).isPoliceNpc = false;
    const patrol = addPatrol(scene, 'police', 70, 60);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(patrol.policeTargetId).toBe('target');
  });

  it.each([
    [139, 0, 'target'],
    [140, 0, null],
    [0, 139, 'target'],
    [0, 140, null],
  ])('対象から (%s, %s) の巡回車は転用後の追跡対象が %s', (dx, dy, expected) => {
    const scene = dispatchScene(1);
    const patrol = addPatrol(scene, 'police', 60 + dx, 60 + dy);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(patrol.policeTargetId).toBe(expected);
  });

  it('戦車を転用するときはサイレンを鳴らさない', () => {
    const scene = dispatchScene(6);
    const tank = addPatrol(scene, 'tank', 70, 60);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(tank).toMatchObject({ policeTargetId: 'target', sirenActive: false });
  });
});

describe('周辺警察車両の数と迎撃スポーン', () => {
  it.each([
    [50, 0, false],
    [100, 0, false],
    [140, 0, true],
    [150, 0, true],
    [0, 150, true],
    [0, 70, false],
  ])('降車済み巡回車が (%s, %s) にあるとき迎撃車の追加は %s', (dx, dy, spawns) => {
    const scene = dispatchScene(1);
    scene.outside.mockReturnValue(true);
    addPatrol(scene, 'police', 60 + dx, 60 + dy).aiDriver!.crewDeployed = true;
    const before = scene.spawnVehicle.mock.calls.length;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnedInterceptors(scene, before).length > 0).toBe(spawns);
  });

  it('警察以外・ロードブロック・大破車・他人を追う車両は周辺台数に数えない', () => {
    const scene = dispatchScene(1);
    scene.outside.mockReturnValue(true);
    const civilian = addPatrol(scene, 'taxi', 70, 60);
    civilian.isPoliceNpc = false;
    civilian.aiDriver!.crewDeployed = true;
    addPatrol(scene, 'police', 70, 65).isRoadblock = true;
    addPatrol(scene, 'police', 70, 70).exploded = true;
    addPursuer(scene, 'police', 70, 75).policeTargetId = 'other';
    const before = scene.spawnVehicle.mock.calls.length;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnedInterceptors(scene, before)).toHaveLength(1);
  });

  it('自分を追う車両と降車済み巡回車の合計が上限に達すると追加しない', () => {
    const scene = dispatchScene(2);
    scene.outside.mockReturnValue(true);
    addPursuer(scene, 'police', 70, 60);
    addPatrol(scene, 'police', 50, 60).aiDriver!.crewDeployed = true;
    const before = scene.spawnVehicle.mock.calls.length;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnedInterceptors(scene, before)).toHaveLength(0);
  });

  it('遠方でも自分を追う車両が上限に達していれば追加しない', () => {
    const scene = dispatchScene(1);
    scene.outside.mockReturnValue(true);
    addPursuer(scene, 'police', 210, 60);
    const before = scene.spawnVehicle.mock.calls.length;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(spawnedInterceptors(scene, before)).toHaveLength(0);
  });

  it.each([
    ['police_station', 65, 60, 6, PLAYER_VISIBILITY_RADIUS + 2],
    ['police_station', 60, 70, 10, PLAYER_VISIBILITY_RADIUS + 2],
    ['hospital', 60, 60, 10, SPAWN_RADIUS],
    ['police_station', 100, 60, 10, SPAWN_RADIUS],
  ])('%s (%s, %s, 半径 %s) の近くでは迎撃半径が %s', (kind, x, y, radius, expected) => {
    const scene = dispatchScene(1);
    scene.outside.mockReturnValue(true);
    (scene.map as { facilityZones: unknown[] }).facilityZones = [{ kind, x, y, radius }];
    scene.dispatch.updatePoliceAndMilitary(0.1);
    const [, sx, sy] = scene.spawnVehicle.mock.calls[0];
    expect(sx).toBeCloseTo(60 + expected);
    expect(sy).toBeCloseTo(60);
  });

  it.each([
    { label: '追跡車ありで移動中は進行方向', active: 1, vx: 0, vy: 3, elapsed: 0, angle: Math.PI / 2 },
    { label: '速度 2 ちょうどは時刻ベース', active: 1, vx: 0, vy: 2, elapsed: 2, angle: 3 },
    { label: '追跡車なしは時刻ベース', active: 0, vx: 0, vy: 3, elapsed: 0, angle: 0 },
  ])('$label の角度で迎撃車を出す', ({ active, vx, vy, elapsed, angle }) => {
    const scene = dispatchScene(2);
    scene.outside.mockReturnValue(true);
    scene.world.elapsedSec = elapsed;
    Object.assign(scene.target, { vx, vy });
    for (let i = 0; i < active; i++) addPursuer(scene, 'police', 210, 60 + i * 10);
    const before = scene.spawnVehicle.mock.calls.length;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    const [car] = spawnedInterceptors(scene, before);
    expect(scene.spawnVehicle.mock.calls[before][1]).toBeCloseTo(60 + Math.cos(angle) * SPAWN_RADIUS);
    expect(scene.spawnVehicle.mock.calls[before][2]).toBeCloseTo(60 + Math.sin(angle) * SPAWN_RADIUS);
    expect(car).toBeDefined();
  });

  it('視界外の候補が無ければ 8 方向だけ試して諦める', () => {
    const scene = dispatchScene(1);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.outside).toHaveBeenCalledTimes(8);
    expect(scene.spawnVehicle).not.toHaveBeenCalled();
  });

  it('4 番目の候補は基準角から 90 度の位置になる', () => {
    const scene = dispatchScene(1);
    scene.outside
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(false)
      .mockReturnValue(true);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    const [, x, y] = scene.spawnVehicle.mock.calls[0];
    expect(x).toBeCloseTo(60);
    expect(y).toBeCloseTo(60 + SPAWN_RADIUS);
  });

  it.each([
    { label: '東端', tx: 150, ty: 60, elapsed: 0, x: 152, y: 60 },
    { label: '南端', tx: 60, ty: 130, elapsed: Math.PI / 2, x: 60, y: 132 },
  ])('$label では迎撃位置をマップ内に収める', ({ tx, ty, elapsed, x, y }) => {
    const scene = dispatchScene(1);
    scene.outside.mockReturnValue(true);
    scene.world.elapsedSec = elapsed;
    Object.assign(scene.target, { x: tx, y: ty });
    scene.dispatch.updatePoliceAndMilitary(0.1);
    const [, sx, sy] = scene.spawnVehicle.mock.calls[0];
    expect(sx).toBeCloseTo(x);
    expect(sy).toBeCloseTo(y);
  });

  it('車線網があれば車線へ寄せ、寄せられない方向は飛ばす', () => {
    const scene = dispatchScene(1);
    scene.outside.mockReturnValue(true);
    const path = {
      id: 'lane-a',
      points: [
        [0, 100],
        [160, 100],
      ],
      length: 160,
      cum: [0, 160],
    };
    const nearestLane = vi.fn().mockReturnValueOnce(null).mockReturnValueOnce(null).mockReturnValue({ path, s: 80 });
    Object.assign(scene.world, { laneNetwork: { nearestLane } });
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(nearestLane.mock.calls[0]).toEqual([60 + SPAWN_RADIUS, 60, Math.PI, true]);
    expect(scene.spawnVehicle).toHaveBeenCalledTimes(1);
    const [, x, y, angle] = scene.spawnVehicle.mock.calls[0];
    expect([x, y, angle]).toEqual([80, 100, 0]);
    expect(scene.spawnVehicle.mock.results[0].value.aiDriver.laneId).toBe('lane-a');
  });
});

describe('迎撃車の車種選択（純粋関数）', () => {
  it.each([
    { pool: ['police', 'swat'], active: [], expected: 'police' },
    { pool: ['police', 'swat'], active: ['police', 'swat'], expected: 'police' },
    { pool: ['police', 'swat'], active: ['police', 'police'], expected: 'swat' },
    { pool: ['police', 'swat'], active: ['police', 'police', 'land_roamer'], expected: 'swat' },
    { pool: ['police', 'swat'], active: ['police', 'police', 'swat'], expected: 'police' },
    { pool: ['swat'], active: [], expected: 'swat' },
    { pool: ['police'], active: ['police', 'police'], expected: 'police' },
    { pool: ['land_roamer', 'apc', 'tank'], active: ['apc', 'apc'], expected: 'tank' },
  ] as { pool: VehicleCategory[]; active: VehicleCategory[]; expected: VehicleCategory }[])(
    '許可 $pool・追跡中 $active なら $expected',
    ({ pool, active, expected }) => {
      expect(
        selectPoliceVehicleCategory(
          pool,
          active.map((category) => ({ category })),
        ),
      ).toBe(expected);
    },
  );
});

describe('迎撃車の車種と乗員ロール', () => {
  it.each([
    { level: 4, active: [] as VehicleCategory[], category: 'police', role: 'police', siren: true },
    { level: 4, active: ['police'] as VehicleCategory[], category: 'police', role: 'police', siren: true },
    { level: 4, active: ['police', 'police'] as VehicleCategory[], category: 'swat', role: 'swat', siren: true },
    { level: 4, active: ['swat', 'swat'] as VehicleCategory[], category: 'police', role: 'police', siren: true },
    { level: 5, active: [] as VehicleCategory[], category: 'agent_car', role: 'agent', siren: true },
    {
      level: 6,
      active: ['land_roamer', 'apc'] as VehicleCategory[],
      category: 'tank',
      role: 'military',
      siren: false,
    },
  ])('Lv.$level で追跡車 $active のとき $category ($role) を出す', ({ level, active, category, role, siren }) => {
    const scene = dispatchScene(level);
    scene.outside.mockReturnValue(true);
    active.forEach((cat, i) => {
      addPursuer(scene, cat, 210, 40 + i * 10);
    });
    const before = scene.spawnVehicle.mock.calls.length;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    const [car] = spawnedInterceptors(scene, before);
    expect(car.category).toBe(category);
    expect(car.aiDriver?.role).toBe(role);
    expect(car.sirenActive).toBe(siren);
  });
});

describe('最高手配度の歩兵補充', () => {
  it('有効な兵員が 6 名いれば補充しない', () => {
    const scene = dispatchScene(6);
    scene.outside.mockReturnValue(true);
    for (let i = 0; i < 6; i++) scene.spawnPed('soldier', 15, 15).targetId = 'target';
    scene.spawnPed.mockClear();
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.spawnPed.mock.calls.filter((c) => c[0] === 'soldier')).toHaveLength(0);
  });

  it.each([
    { label: '時刻に応じた角度', px: 60, py: 60, elapsed: 1, x: 60 + Math.cos(2) * 30, y: 60 + Math.sin(2) * 30 },
    { label: '南端で折り返す', px: 60, py: 130, elapsed: Math.PI / 4, x: 60, y: 132 },
  ])('$label の位置に兵員を出す', ({ px, py, elapsed, x, y }) => {
    const scene = dispatchScene(6);
    scene.outside.mockReturnValue(true);
    Object.assign(scene.target, { x: px, y: py });
    scene.world.elapsedSec = elapsed;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    const soldier = scene.spawnPed.mock.calls.find((c) => c[0] === 'soldier');
    expect(soldier?.[1]).toBeCloseTo(x);
    expect(soldier?.[2]).toBeCloseTo(y);
  });
});
