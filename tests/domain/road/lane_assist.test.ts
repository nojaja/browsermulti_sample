import { describe, expect, it, vi } from 'vitest';
import { getProjectLaneNetwork, lanePointAt, projectOnLane } from '../../../src/domain/road/laneNetwork';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { VehicleDriveController } from '../../../src/game-app/game/systems/vehicle/VehicleDriveAndWeapons';
import type { VehicleActor, IWorldState } from '../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { gedge, gnode, makeRoadGraphWorld } from '../../helpers/world/roadGraphWorld';
import { driveInput, makeDrivePlayer, makeDriveVehicle } from '../../helpers/game/vehicleDriveFixture';

const DT = 1 / 60;
const SPEED = 14;

/**
 * 東西 400m の道路 1 本のワールド
 * @param extra エッジの追加項目
 * @returns ワールドと、西から東へ進む左端の車線の中央の Y
 */
function eastRoad(extra: Partial<MapEdge> = {}) {
  const nodes = [gnode('W', 100, 300), gnode('E', 500, 300)];
  const { world, project } = makeRoadGraphWorld({ nodes, edges: [gedge('e', 'W', 'E', extra)] });
  const net = world.expresswayLanes?.deck ?? getProjectLaneNetwork(project);
  const lane = [...net.paths.values()].find((l) => l.fromNodeId === 'W' && l.laneIndex === 0)!;
  return { world: world as unknown as IWorldState, lane, laneY: lanePointAt(lane, 150).y };
}

/** 走らせ方 */
interface Run {
  /** 秒数 */
  sec: number;
  /** 舵の入力 */
  steer?: number;
  /** 追加の操作 */
  actions?: number;
  /** Bot か */
  isBot?: boolean;
  /** 速さ [m/s]（毎コマ保つ） */
  speed?: number;
}

/**
 * 運転操作だけを進める（速さは一定に保つ。物理の横滑りは含めない）
 * @param world ワールド
 * @param v 車両
 * @param run 走らせ方
 */
function drive(world: IWorldState, v: VehicleActor, run: Run): void {
  const ctrl = new VehicleDriveController(world);
  const p = makeDrivePlayer({ isBot: run.isBot ?? false, vehicleId: v.id });
  const speed = run.speed ?? SPEED;
  for (let t = 0; t < run.sec; t += DT) {
    v.vx = Math.cos(v.angle) * speed;
    v.vy = Math.sin(v.angle) * speed;
    ctrl.driveVehicle(p, v, driveInput(run.steer ?? 0, 0, run.actions ?? 0), DT);
    v.x += v.vx * DT;
    v.y += v.vy * DT;
  }
}

describe('車線維持の軽い補正（vehicle_physics §3.3.2）', () => {
  const road = eastRoad();

  it.each([-1.2, 1.2])('舵を離して走ると、中央から %f m ずれた車が車線の中央へ寄り、道なりの向きになる', (offset) => {
    const v = makeDriveVehicle({ x: 150, y: road.laneY + offset });
    drive(road.world, v, { sec: 5 });
    expect(Math.abs(v.y - road.laneY)).toBeLessThan(0.2);
    expect(Math.abs(v.angle)).toBeLessThan(0.03);
  });

  it('向きが少しずれていても、車線をはみ出さずに戻る', () => {
    const v = makeDriveVehicle({ x: 150, y: road.laneY, angle: 0.08 });
    let worst = 0;
    for (let i = 0; i < 40; i++) {
      drive(road.world, v, { sec: 0.1 });
      worst = Math.max(worst, Math.abs(v.y - road.laneY));
    }
    expect(worst).toBeLessThan(1);
    expect(Math.abs(v.y - road.laneY)).toBeLessThan(0.3);
  });

  it('緩いカーブを、舵を離したまま車線に沿って走れる', () => {
    const curve = eastRoad({ geometryType: 'spline', controlPoints: [[300, 380]] });
    const start = lanePointAt(curve.lane, 40);
    const v = makeDriveVehicle({ x: start.x, y: start.y, angle: start.heading });
    drive(curve.world, v, { sec: 20 });
    expect(v.x).toBeGreaterThan(300);
    expect(projectOnLane(curve.lane, v.x, v.y).dist).toBeLessThan(1);
  });

  it('高架の上では、その段の車線で補正する', () => {
    const deck = eastRoad({
      roadClass: 'expressway',
      roadProfile: 'R1_2L',
      onewayDirection: 'forward',
      elevationMode: 'viaduct',
      viaductHeightMeters: 10,
    });
    const z = deck.world.getGroundElevationAt(200, deck.laneY, 10);
    expect(z).toBeGreaterThan(5);
    const v = makeDriveVehicle({ x: 200, y: deck.laneY + 1, z });
    drive(deck.world, v, { sec: 5 });
    expect(Math.abs(v.y - deck.laneY)).toBeLessThan(0.2);
  });

  it('補正は弱い（向きを変える速さは毎秒 0.45 ラジアンまで）', () => {
    const v = makeDriveVehicle({ x: 150, y: road.laneY + 1.5 });
    drive(road.world, v, { sec: DT / 2 });
    expect(v.angle).toBeLessThan(0);
    expect(Math.abs(v.angle)).toBeLessThanOrEqual(0.45 * DT + 1e-9);
  });

  const untouched: Array<[string, Partial<VehicleActor>, Partial<Run>]> = [
    ['Bot の運転', {}, { isBot: true }],
    ['徐行', {}, { speed: 3 }],
    ['後退', {}, { speed: -8 }],
    ['ハンドブレーキ', {}, { actions: InputAction.JUMP_HANDBRAKE }],
    ['車線から外れた場所', { y: 340 }, {}],
    ['対向車線の逆走', { angle: Math.PI }, {}],
    ['道を横切る向き', { angle: 0.7 }, {}],
    ['戦車', { category: 'tank' }, {}],
  ];
  it.each(untouched)('%s では補正しない', (_name, over, run) => {
    const v = makeDriveVehicle({ x: 200, y: road.laneY + 1, ...over });
    const before = v.angle;
    drive(road.world, v, { sec: DT / 2, ...run });
    expect(v.angle).toBe(before);
  });

  it('舵を切っている間は、補正の有無で曲がり方が変わらない', () => {
    const turned = [false, true].map((isBot) => {
      const v = makeDriveVehicle({ x: 150, y: road.laneY + 1 });
      drive(road.world, v, { sec: 0.5, steer: 1, isBot });
      return v.angle;
    });
    expect(turned[0]).toBeGreaterThan(0.2);
    expect(turned[0]).toBeCloseTo(turned[1], 1);
  });

  it.each([
    ['坂の路面', 1, true],
    ['段差の下', 100, false],
  ])('曲がって車体の中心が動いた先が %s のとき、坂だけ高さを合わせ直す', (_name, grade, follows) => {
    const slope = { ...road.world, getGroundElevationAt: vi.fn((_x: number, y: number) => (y - 340) * -grade) };
    const v = makeDriveVehicle({ x: 200, y: 340, z: 0, vz: 0, vx: 10 });
    new VehicleDriveController(slope as unknown as IWorldState).driveVehicle(
      makeDrivePlayer(),
      v,
      driveInput(1, 0),
      DT,
    );
    const ground = slope.getGroundElevationAt(v.x, v.y);
    expect(ground).toBeLessThan(0);
    expect(v.z).toBe(follows ? ground : 0);
  });

  it('隣の車線へ舵を切って移ると、移った先の車線の中央へ寄る', () => {
    const v = makeDriveVehicle({ x: 130, y: road.laneY });
    const right = lanePointAt(
      [...road.world.laneNetwork!.paths.values()].find((l) => l.fromNodeId === 'W' && l.laneIndex === 1)!,
      150,
    ).y;
    drive(road.world, v, { sec: 0.12, steer: 1 });
    drive(road.world, v, { sec: 6 });
    expect(Math.abs(v.y - right)).toBeLessThan(0.3);
  });
});
