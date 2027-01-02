import type { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { getProjectStreetFront } from '../../../src/domain/placement/streetFront';
import { createKnockableProp } from '../../../src/domain/props/knockableProps';
import {
  buildMapKnockables,
  KNOCKABLE_RESET_SEC,
  KnockablePropSystem,
  type KnockingVehicle,
} from '../../../src/game-app/game/KnockablePropSystem';
import { readTestMapProject } from '../../helpers/map/testMaps';

/**
 * 東向きに走る車両（当たりに使う形だけ）
 * @param x X
 * @param y Y
 * @param speed 速さ [m/s]
 * @returns 車両
 */
function fakeVehicle(x: number, y: number, speed: number): KnockingVehicle {
  return {
    x,
    y,
    z: 0,
    angle: 0,
    vx: speed,
    vy: 0,
    isAlive: true,
    spec: { lengthMeters: 4.5, widthMeters: 1.8 },
    /**
     * 軌道車両か
     * @returns 常に false
     */
    isRailVehicle: () => false,
  };
}

/**
 * 見えている
 * @returns 常に false
 */
const visible = (): boolean => false;

/**
 * 軌道車両か
 * @returns 常に true
 */
const isRail = (): boolean => true;

describe('吹き飛ばせる配置物の当たり（各クライアントで計算。Phase 7 フィードバック）', () => {
  it('マップの工事現場のコーン・バリケードとスタンド看板から決定論的に作る（仮囲いは無い）', () => {
    const project = readTestMapProject('shibuya');
    const a = buildMapKnockables(project);
    expect(a).toEqual(buildMapKnockables(project));
    expect(new Set(a.map((p) => p.kind))).toEqual(new Set(['cone', 'barricade', 'standSign']));
    expect(a.filter((p) => p.kind === 'standSign')).toHaveLength(getProjectStreetFront(project).signs.length);
  });

  it('走る車両がぶつかると飛ぶが車両は減速しない。止まって誰にも見えなければ元へ戻る', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 10, 0, 0)], () => 0);
    const prop = sys.props[0];
    const v = fakeVehicle(7.6, 0, 15);
    sys.step(1 / 60, [v], visible);
    expect(prop.state).toBe('moving');
    expect(v.vx).toBe(15);
    for (let i = 0; i < 600; i++) sys.step(1 / 60, [], visible);
    expect(prop.state).toBe('resting');
    expect(prop.x).toBeGreaterThan(prop.homeX);
    const dt = 1 / 32;
    prop.restTimer = KNOCKABLE_RESET_SEC - dt;
    sys.step(0, [], () => true);
    expect(prop.state).toBe('resting');
    sys.step(dt, [], (x) => x !== prop.homeX);
    expect(prop.state).toBe('resting');
    sys.step(0, [], (x) => x === prop.homeX);
    expect(prop.state).toBe('resting');
    sys.step(0, [], () => true);
    expect(prop).toMatchObject({ state: 'home', x: 10, y: 0, restTimer: 0 });
    sys.step(dt, [v], visible);
    expect(prop.state).toBe('moving');
  });

  it('遅い車両・高さの違う車両では飛ばない', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 10, 0, 0)], () => 0);
    sys.step(1 / 60, [fakeVehicle(7.6, 0, 0.5)], visible);
    expect(sys.props[0].state).toBe('home');
    const high = fakeVehicle(7.6, 0, 15);
    high.z = 8;
    sys.step(1 / 60, [high], visible);
    expect(sys.props[0].state).toBe('home');
  });

  it.each([
    [1.95, 0, 0, 8.1, 0],
    [-1.95, 0, Math.PI, -8.1, 0],
    [0, 1.95, Math.PI / 2, 0, 8.1],
    [0, -1.95, -Math.PI / 2, 0, -8.1],
  ])('大型車 (%f, %f) の先端が隣の格子の配置物に触れれば飛ばす', (x, y, angle, propX, propY) => {
    const far = createKnockableProp(0, 'cone', 100, 100, 0);
    const sys = new KnockablePropSystem([far, createKnockableProp(1, 'cone', propX, propY, 0)], () => 0);
    const bus = { ...fakeVehicle(x, y, 0), angle, vx: 9 * Math.cos(angle), vy: 9 * Math.sin(angle) };
    sys.step(1 / 60, [{ ...bus, spec: { lengthMeters: 12, widthMeters: 3 } }], visible);
    expect(sys.props.map((p) => p.state)).toEqual(['home', 'moving']);
  });

  it.each([
    ['爆発した車両', { isAlive: false }, 0],
    ['軌道車両', { isRailVehicle: isRail }, 0],
    ['高く舞い上がった配置物', {}, 1.6],
  ])('%sでは飛ばない', (_label, over, lift) => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 10, 0, 0)], () => 0);
    sys.props[0].lift = lift;
    sys.step(1 / 60, [{ ...fakeVehicle(7.6, 0, 15), ...over }], visible);
    expect(sys.props[0].state).toBe('home');
  });

  it('地面の高さを基準に高さの差 2m までの車両だけが当たる', () => {
    const states = [7, 7.1].map((z) => {
      const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 10, 0, 0)], (x) => x / 2);
      sys.step(1 / 60, [{ ...fakeVehicle(7.6, 0, 15), z }], visible);
      return sys.props[0].state;
    });
    expect(states).toEqual(['moving', 'home']);
  });

  it('飛ばした配置物は元の場所から離れた先でも、また飛ばせる', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 10, 0, 0)], () => 0);
    const prop = sys.props[0];
    sys.step(1 / 60, [fakeVehicle(7.6, 0, 15)], visible);
    for (let i = 0; i < 600; i++) sys.step(1 / 60, [], visible);
    prop.x = 60;
    prop.y = 70;
    sys.step(1 / 60, [fakeVehicle(57.6, 70, 15)], visible);
    expect(prop.state).toBe('moving');
  });

  it('1 回に進める時間は 0.05 秒で頭打ちにする', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 10, 0, 0)], () => 0);
    sys.step(0, [fakeVehicle(7.6, 0, 15)], visible);
    const { vx } = sys.props[0];
    sys.step(3, [], visible);
    expect(sys.props[0].x).toBeCloseTo(10 + vx * 0.05, 10);
  });

  it('地形セルの無いマップ・マップなしでは空になる', () => {
    const project = readTestMapProject('shibuya');
    expect(KnockablePropSystem.fromProject(null).props).toEqual([]);
    expect(KnockablePropSystem.fromProject({ ...project, terrainCells: [] }).props).toEqual([]);
    expect(KnockablePropSystem.fromProject(project).props.length).toBeGreaterThan(0);
  });

  it('ゲームの進行に影響しない: ワールドの人の当たりを止めず、同期の内容にも入らない', async () => {
    const [{ WorldState }, { buildWorldSyncPayload }] = await Promise.all([
      import('../../../src/game-app/game/WorldState'),
      import('../../../src/game-app/net/PeerSync'),
    ]);
    const project = readTestMapProject('shibuya');
    const world = new WorldState(
      { mapId: 'shibuya', durationSec: 600, maxPlayers: 4, mode: 'ffa' } as unknown as ConstructorParameters<
        typeof WorldState
      >[0],
      { project },
    );
    const sign = buildMapKnockables(project).find((p) => p.kind === 'standSign');
    if (!sign) throw new Error('no sign');
    expect(world.isPointBlocked(sign.x, sign.y, 0.3)).toBe(false);
    expect(Object.keys(buildWorldSyncPayload(world))).not.toContain('props');
  });
});

describe('吹き飛ばせる配置物の描画', () => {
  it('種類ごとに 1 つの InstancedMesh で描き、行列は動いた配置物だけ書き直す', async () => {
    const [THREE, { KnockablePropRenderer }] = await Promise.all([
      import('three'),
      import('../../../src/game-app/engine/world/KnockablePropRenderer'),
    ]);
    const props = [
      createKnockableProp(0, 'cone', 10, 20, 0),
      createKnockableProp(1, 'barricade', 5, 5, Math.PI / 2, { length: 0.45, width: 2.4 }),
      createKnockableProp(2, 'cone', 30, 40, 0),
      createKnockableProp(3, 'standSign', 0, 0, 0, undefined, 1),
    ];
    const r = new KnockablePropRenderer(props, () => 2);
    const meshes = r.group.children as InstancedMesh[];
    expect(meshes.map((m) => m.name).sort()).toEqual(['knockable_barricade', 'knockable_cone', 'knockable_standSign']);
    const cones = meshes.find((m) => m.name === 'knockable_cone');
    if (!cones) throw new Error('no cones');
    expect(cones.count).toBe(2);
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    cones.getMatrixAt(1, m);
    p.setFromMatrixPosition(m);
    // ワールドの (x, y, 高さ) → Three.js の (x, 高さ, y)
    expect(p.toArray()).toEqual([30, 2, 40]);
    // バリケードの幅は拡大で合わせ、向き π/2 ならローカル Z（横）がワールドの -X を向く
    const bar = meshes.find((mm) => mm.name === 'knockable_barricade');
    bar?.getMatrixAt(0, m);
    const across = new THREE.Vector3(0, 0, 1).transformDirection(m);
    expect(across.x).toBeCloseTo(-1);
    expect(new THREE.Vector3(0, 0, 1).applyMatrix4(m).sub(p.setFromMatrixPosition(m)).length()).toBeCloseTo(2);
    expect(props.every((q) => !q.dirty)).toBe(true);
    const before = cones.instanceMatrix.version;
    r.update(props);
    expect(cones.instanceMatrix.version).toBe(before);
    props[2].x = 31;
    props[2].dirty = true;
    r.update(props);
    expect(cones.instanceMatrix.version).toBeGreaterThan(before);
    r.dispose();
  });
});
