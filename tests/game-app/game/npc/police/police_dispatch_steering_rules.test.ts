import { describe, expect, it, vi } from 'vitest';
import { hasLineOfSightInMap } from '../../../../../src/game-app/game/npc/police/PoliceDispatchRules';
import { PolicePursuit } from '../../../../../src/game-app/game/npc/police/PolicePursuit';
import { angleDiff } from '../../../../../src/game-app/game/npc/RoadNavigation';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import type { VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { TileType } from '../../../../../src/map/MapData';
import { addPursuer, type DispatchScene, dispatchScene } from '../../../../helpers/game/policeDispatchScene';

/**
 * 指定タイルを建物にする。
 * @param scene テストシーン
 * @param tx タイル X
 * @param ty タイル Y
 */
function building(scene: DispatchScene, tx: number, ty: number): void {
  scene.map.tiles[ty * scene.map.width + tx] = TileType.BUILDING;
}

/**
 * 乗員 AI を持たない追跡車を置き、既定の追尾ステップで動かす。
 * @param scene テストシーン
 * @param x X 座標
 * @param y Y 座標
 * @param angle 車両の向き
 * @returns 追跡車
 */
function plainPursuer(scene: DispatchScene, x: number, y: number, angle: number): VehicleActor {
  const car = addPursuer(scene, 'police', x, y);
  car.aiDriver = undefined;
  car.angle = angle;
  car.vx = 0;
  car.vy = 0;
  return car;
}

/**
 * 手配度 Lv.1 の未視認シーンを作る（プレイヤーは遠方、最後の犯行地点は指定位置）。
 * @param crimeX 犯行地点 X
 * @param crimeY 犯行地点 Y
 * @returns テストシーン
 */
function crimeScene(crimeX: number, crimeY: number): DispatchScene {
  const scene = dispatchScene(1);
  Object.assign(scene.target, { x: 150, y: 130, lastCrimeX: crimeX, lastCrimeY: crimeY });
  return scene;
}

/**
 * 東向き直線車線（y = 75）だけを持つ車線網をワールドへ設定する。
 * @param scene テストシーン
 * @returns nearestLane のモック
 */
function installLane(scene: DispatchScene) {
  const path = {
    id: 'east',
    points: [
      [0, 75],
      [160, 75],
    ],
    length: 160,
    cum: [0, 160],
  };
  const nearestLane = vi.fn((x: number) => ({ path, s: x }));
  Object.assign(scene.world, { laneNetwork: { nearestLane } });
  return nearestLane;
}

describe('視線判定のサンプリング', () => {
  it.each([
    [3, 62, 5, 62, true],
    [2, 2, 10, 2, true],
    [2, 2, 2, 10, true],
    [156, 16, 162, 16, false],
    [16, 136, 16, 142, false],
  ])('(%s, %s) から (%s, %s) の視線は %s', (x1, y1, x2, y2, visible) => {
    const scene = dispatchScene();
    building(scene, 1, 15);
    expect(hasLineOfSightInMap(scene.map, x1, y1, x2, y2)).toBe(visible);
  });
});

describe('警察車両・警官による視認', () => {
  it.each([
    { label: '警察以外の車両', x: 50, y: 60, wanted: 2, setup: { isPoliceNpc: false }, seen: false },
    { label: '大破した警察車両', x: 50, y: 60, wanted: 2, setup: { exploded: true }, seen: false },
    { label: '手配のない相手', x: 50, y: 60, wanted: 0, setup: {}, seen: false },
    { label: '40m ちょうど', x: 60, y: 20, wanted: 2, setup: {}, seen: false },
    { label: '30m の見通し', x: 60, y: 30, wanted: 2, setup: {}, seen: true },
    { label: '13.9m の遮蔽越し', x: 46.1, y: 60, wanted: 2, setup: {}, seen: true },
    { label: '14m の遮蔽越し', x: 46, y: 60, wanted: 2, setup: {}, seen: false },
  ])('$label は視認 $seen', ({ x, y, wanted, setup, seen }) => {
    const scene = dispatchScene(2);
    scene.target.wantedLevel = wanted;
    building(scene, 13, 15);
    Object.assign(addPursuer(scene, 'police', x, y), setup);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.dispatch.policeSpottingPlayer.get('target')).toBe(seen);
  });

  it.each([
    { label: '手配のない相手', x: 50, wanted: 0, seen: false },
    { label: '28m ちょうど', x: 32, wanted: 2, seen: false },
    { label: '20m の見通し', x: 60, wanted: 2, seen: true },
    { label: '11.9m の遮蔽越し', x: 48.1, wanted: 2, seen: true },
    { label: '12m の遮蔽越し', x: 48, wanted: 2, seen: false },
  ])('徒歩警官は $label で視認 $seen', ({ x, wanted, seen }) => {
    const scene = dispatchScene(wanted);
    building(scene, 13, 15);
    scene.spawnPed('cop', x, x === 60 ? 40 : 60).targetId = 'target';
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.dispatch.policeSpottingPlayer.get('target')).toBe(seen);
  });
});

describe('操作対象外の警察車両', () => {
  it.each([
    { label: '炎上中', setup: { hp: 0 }, throttle: false, braking: false },
    { label: '警察以外', setup: { isPoliceNpc: false }, throttle: true, braking: true },
    { label: '大破', setup: { exploded: true }, throttle: true, braking: true },
  ])('$label の車両は追跡操舵しない', ({ setup, throttle, braking }) => {
    const scene = dispatchScene(2);
    const car = addPursuer(scene, 'police', 30, 60);
    Object.assign(car, { vx: 3, vy: 1, throttleActive: true, braking: true });
    Object.assign(car, setup);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car).toMatchObject({ vx: 3, vy: 1, throttleActive: throttle, braking });
  });
});

describe('追跡状態の分岐', () => {
  it('未視認の Lv.1 は捜索に入る前にアンカー拘束を解く', () => {
    const scene = crimeScene(64, 95);
    const car = addPursuer(scene, 'police', 20, 100);
    car.isAnchorPinning = true;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.isAnchorPinning).toBe(false);
  });

  it('Lv.2 は未視認でも最後の犯行地点ではなくプレイヤーを追う', () => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { lastCrimeX: 20, lastCrimeY: 100, vehicleId: 'suspect', vx: 5 });
    const car = plainPursuer(scene, 20, 60, 0);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.dispatch.policeSpottingPlayer.get('target')).toBe(false);
    expect(car.angle).toBeCloseTo(0);
    expect(car.vx).toBeCloseTo(17);
  });

  it.each([
    // 距離・速度だけでは即時降車しない（police_wanted_ai_spec §3.2 の 7）
    { label: '追尾中に至近の停止車両', x: 55, vehicleId: 'suspect', vx: 0, ai: {}, deployed: false },
    { label: '追尾中に至近の徒歩', x: 55, vehicleId: null, vx: 5, ai: {}, deployed: false },
    {
      label: 'PIN_HOLD の降車カウント満了',
      x: 55,
      vehicleId: 'suspect',
      vx: 0,
      ai: { policeTacticalState: 'PIN_HOLD', policePinCountdown: 1 },
      deployed: true,
    },
    {
      label: 'PIN_HOLD 満了前に高速で離脱',
      x: 47,
      vehicleId: 'suspect',
      vx: 7,
      ai: { policeTacticalState: 'PIN_HOLD', policePinCountdown: 1 },
      deployed: false,
    },
    {
      label: 'PED_BRAKE_DISMOUNT の停車完了',
      x: 55,
      vehicleId: null,
      vx: 5,
      ai: { policeTacticalState: 'PED_BRAKE_DISMOUNT', policeStateTimer: 1 },
      deployed: true,
    },
    {
      label: 'PED_BRAKE_DISMOUNT 中に再乗車',
      x: 55,
      vehicleId: 'suspect',
      vx: 5,
      ai: { policeTacticalState: 'PED_BRAKE_DISMOUNT', policeStateTimer: 1 },
      deployed: false,
    },
  ] as const)('$label の相手には降車展開は $deployed', ({ x, vehicleId, vx, ai, deployed }) => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId, vx });
    const car = addPursuer(scene, 'police', x, 60);
    Object.assign(car.aiDriver!, ai);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.aiDriver?.crewDeployed).toBe(deployed);
  });

  it('パトカーや機動隊以外の車種は停止しても乗員を降ろさない', () => {
    const scene = dispatchScene(6);
    addPursuer(scene, 'land_roamer', 55, 60);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.spawnPed.mock.calls.filter((c) => c[0] !== 'soldier')).toHaveLength(0);
  });

  it('戦車以外のロードブロックは砲撃しない', () => {
    const scene = dispatchScene(3);
    addPursuer(scene, 'police', 50, 60).isRoadblock = true;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.damage).not.toHaveBeenCalled();
  });

  it.each([
    { dist: 16, released: false },
    { dist: 16.5, released: true },
  ])('降車済みの車両は $dist m 離れて走り去る相手を released=$released にする', ({ dist, released }) => {
    const scene = dispatchScene(2);
    scene.target.vx = 2.5;
    const car = addPursuer(scene, 'police', 60 - dist, 60);
    car.aiDriver!.crewDeployed = true;
    Object.assign(car, { braking: false, skidding: true });
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car).toMatchObject({ braking: true, skidding: false });
    expect(car.policeTargetId === null).toBe(released);
  });
});

describe('進入不可エリアにいる相手の待機', () => {
  it('前方 0.9 タイルが建物なら停止し、14m 以上離れて前方が空いていれば追跡を続ける', () => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { x: 102, y: 62 });
    building(scene, 25, 15);
    building(scene, 11, 15);
    building(scene, 15, 11);
    const holders = [
      [43.8, 62, 0],
      [40.5, 62, 0],
      [62, 43.8, Math.PI / 2],
      [62, 40.5, Math.PI / 2],
    ].map(([x, y, angle]) => {
      const car = addPursuer(scene, 'police', x, y);
      Object.assign(car, { angle, vx: 5, vy: 5, braking: false, skidding: true });
      return car;
    });
    const mover = addPursuer(scene, 'police', 88, 62);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    for (const car of holders) {
      expect(car).toMatchObject({ vx: 0, vy: 0, braking: true, skidding: false, aiDriver: { state: 'braking_stop' } });
    }
    expect(mover.aiDriver?.state).toBe('pursuing');
    expect(Math.hypot(mover.vx, mover.vy)).toBeGreaterThan(0);
  });
});

describe('既定の追尾ステップと障害物回避', () => {
  it.each([
    { level: 2, speed: 17 },
    { level: 3, speed: 19 },
  ])('Lv.$level は速度 $speed で正面の相手へ向かい、回避判定を通す', ({ level, speed }) => {
    const scene = dispatchScene(level);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    const car = plainPursuer(scene, 40, 60, 0);
    Object.assign(car, { braking: true, handbraking: true, skidding: true, isAnchorPinning: true });
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.avoidance).toHaveBeenCalledWith(car, 0.1, speed, 'suspect', false);
    expect(car).toMatchObject({
      braking: false,
      handbraking: false,
      skidding: false,
      isAnchorPinning: false,
      throttleActive: true,
    });
    expect(car.vx).toBeCloseTo(speed);
    expect(car.vy).toBeCloseTo(0);
  });

  it('回避を実行したフレームは追尾操舵を上書きしない', () => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    scene.avoidance.mockReturnValue(true);
    const car = plainPursuer(scene, 40, 60, 0);
    car.vx = 3;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect([car.vx, car.angle]).toEqual([3, 0]);
  });

  it.each([
    { label: '10m ちょうど', x: 50, angle: 0, called: false },
    { label: '大きく向きがずれている', x: 40, angle: -1, called: false },
  ])('$label では回避判定をしない', ({ x, angle, called }) => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    plainPursuer(scene, x, 60, angle);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.avoidance.mock.calls.length > 0).toBe(called);
  });

  it.each([
    { angle: 0, cur: 9, max: 20, skid: false },
    { angle: -1, cur: 0, max: 20, skid: false },
    { angle: -1, cur: 3, max: 20, skid: false },
    { angle: -1, cur: 3.5, max: 20, skid: true },
    { angle: -1, cur: 8, max: 10, skid: false },
    { angle: -1, cur: 8.5, max: 10, skid: true },
    { angle: -1, cur: 5, max: 10, skid: false },
  ])('向き $angle・速度 $cur・最高速 $max の急旋回の横滑りは $skid', ({ angle, cur, max, skid }) => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    scene.maxSpeed.mockReturnValue(max);
    const car = plainPursuer(scene, 40, 60, angle);
    car.vx = cur;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.skidding).toBe(skid);
  });

  it.each([
    { x: 58, damaged: true },
    { x: 57.8, damaged: false },
  ])('体当たりは 2.2m 未満で毎秒 25 のダメージ（x=$x）', ({ x, damaged }) => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    plainPursuer(scene, x, 60, 0);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    if (damaged) expect(scene.damage).toHaveBeenCalledWith('target', 2.5, null, KillCause.SUICIDE_OR_COP);
    else expect(scene.damage).not.toHaveBeenCalled();
  });
});

describe('犯行地点への急行', () => {
  it.each([
    { label: '大きく右へ', angle: -1, max: 20, nextAngle: -0.66, skid: true },
    { label: 'わずかに右へ', angle: -0.05, max: 20, nextAngle: 0.125, skid: false },
    { label: '低速車は大きく曲がっても', angle: -1, max: 9, nextAngle: -0.66, skid: false },
  ])('$label 向きを変える', ({ angle, max, nextAngle, skid }) => {
    const scene = crimeScene(64, 60);
    scene.maxSpeed.mockReturnValue(max);
    const car = plainPursuer(scene, 20, 60, angle);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.angle).toBeCloseTo(nextAngle);
    expect(car.skidding).toBe(skid);
    expect(scene.avoidance.mock.calls.length > 0).toBe(Math.abs(angle) <= 0.45);
  });

  it('回避モード中は向きが大きくずれていても回避を優先する', () => {
    const scene = crimeScene(64, 60);
    scene.avoidance.mockReturnValue(true);
    const car = addPursuer(scene, 'police', 20, 60);
    car.angle = -1;
    car.aiDriver!.avoidanceMode = 'detour';
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.avoidance).toHaveBeenCalledTimes(1);
    expect([car.angle, car.vx]).toEqual([-1, 0]);
  });

  it('12m ちょうどで低速の周辺捜索へ切り替える', () => {
    const scene = crimeScene(64, 95);
    const car = plainPursuer(scene, 52, 95, 0);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(Math.hypot(car.vx, car.vy)).toBeCloseTo(7);
  });
});

describe('犯行地点周辺の捜索', () => {
  /**
   * 捜索の目標角（犯行地点から 8m、時刻と車両 ID で回る点）へ向かう 1 フレーム後の向きを求める。
   * @param car 車両
   * @param car.x 車両 X 座標
   * @param car.y 車両 Y 座標
   * @param car.angle 車両の向き
   * @param crimeX 犯行地点 X
   * @param crimeY 犯行地点 Y
   * @param elapsed 経過時間
   * @param restricted 前方が進入不可か
   * @returns 期待する向き
   */
  function expectedSearchAngle(
    car: { x: number; y: number; angle: number },
    crimeX: number,
    crimeY: number,
    elapsed: number,
    restricted: boolean,
  ): number {
    const searchAngle = elapsed * 0.45 + '0'.charCodeAt(0);
    const aimX = restricted ? crimeX : crimeX + Math.cos(searchAngle) * 8;
    const aimY = restricted ? crimeY : crimeY + Math.sin(searchAngle) * 8;
    const diff = angleDiff(Math.atan2(aimY - car.y, aimX - car.x), car.angle);
    return car.angle + Math.max(-0.26, Math.min(0.26, diff * 3));
  }

  it('時刻と車両 ID で決まる点の方へ小さく曲がる', () => {
    const scene = crimeScene(61, 60);
    scene.world.elapsedSec = 2;
    const searchAngle = 2 * 0.45 + '0'.charCodeAt(0);
    const desired = Math.atan2(Math.sin(searchAngle) * 8, 1 + Math.cos(searchAngle) * 8);
    const start = { x: 60, y: 60, angle: desired + 0.05 };
    const car = plainPursuer(scene, 60, 60, start.angle);
    const expected = expectedSearchAngle(start, 61, 60, 2, false);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(expected).toBeCloseTo(desired - 0.1);
    expect(car.angle).toBeCloseTo(expected);
    expect(Math.hypot(car.vx, car.vy)).toBeCloseTo(7);
  });

  it.each([
    { label: '東 1 タイル先の建物（0.8 タイル先は空き）', x: 60, y: 62, angle: 0, wall: [16, 15], restricted: false },
    { label: '西隣の建物', x: 60, y: 62, angle: 0, wall: [14, 15], restricted: false },
    { label: '東 0.8 タイル先の建物', x: 62.5, y: 62, angle: 0, wall: [16, 15], restricted: true },
    { label: '南 1 タイル先の建物', x: 62, y: 60, angle: Math.PI / 2, wall: [15, 16], restricted: false },
    { label: '北隣の建物', x: 62, y: 60, angle: Math.PI / 2, wall: [15, 14], restricted: false },
    { label: '南 0.8 タイル先の建物', x: 62, y: 62.5, angle: Math.PI / 2, wall: [15, 16], restricted: true },
  ])('$label では前方進入不可=$restricted として目標を決める', ({ x, y, angle, wall, restricted }) => {
    const crimeX = x + Math.cos(angle);
    const crimeY = y + Math.sin(angle);
    const scene = crimeScene(crimeX, crimeY);
    scene.world.elapsedSec = 2;
    building(scene, wall[0], wall[1]);
    const car = plainPursuer(scene, x, y, angle);
    const expected = expectedSearchAngle({ x, y, angle }, crimeX, crimeY, 2, restricted);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.angle).toBeCloseTo(expected);
  });

  it('回避を実行したフレームは捜索操舵を上書きしない', () => {
    const scene = crimeScene(61, 60);
    scene.avoidance.mockReturnValue(true);
    const car = plainPursuer(scene, 60, 60, 0.3);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect([car.angle, car.vx]).toEqual([0.3, 0]);
  });
});

describe('車道から外れそうな緊急走行の車線復帰', () => {
  it.each([
    { label: '前方が車道', x: 40, y: 60, angle: 0, called: false },
    { label: '前方が西端列', x: -8, y: 60, angle: 0, called: false },
    { label: '前方が西端の外', x: -12, y: 60, angle: 0, called: true },
    { label: '前方が北端行', x: 40, y: -8, angle: Math.PI / 2, called: false },
    { label: '前方が東端列', x: 147, y: 60, angle: 0, called: false },
    { label: '前方が東端の外', x: 151, y: 60, angle: 0, called: true },
    { label: '前方が南端行', x: 60, y: 127, angle: Math.PI / 2, called: false },
  ])('$label なら車線検索=$called', ({ x, y, angle, called }) => {
    const scene = crimeScene(x + 40, y);
    const nearestLane = installLane(scene);
    plainPursuer(scene, x, y, angle);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(nearestLane.mock.calls.length > 0).toBe(called);
  });

  it.each([
    { dist: 28, called: false },
    { dist: 40, called: true },
  ])('前方が建物でも目標まで $dist m なら車線検索=$called', ({ dist, called }) => {
    const scene = crimeScene(40 + dist, 60);
    const nearestLane = installLane(scene);
    building(scene, 12, 15);
    plainPursuer(scene, 40, 60, 0);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(nearestLane.mock.calls.length > 0).toBe(called);
  });

  it('進行方向付きで車線が見つからなければ向きを問わず最寄り車線へ戻る', () => {
    const scene = crimeScene(100, 76);
    const nearestLane = installLane(scene);
    const fallback = nearestLane.getMockImplementation()!;
    nearestLane.mockReturnValueOnce(null as never).mockReturnValueOnce(null as never);
    nearestLane.mockImplementation(fallback);
    building(scene, 13, 19);
    const car = plainPursuer(scene, 45, 76, 0);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(Math.hypot(car.vx, car.vy)).toBeCloseTo(16);
  });

  it.each([
    { label: '車線上 1m', y: 76, angle: 0, nextAngle: 0, max: 20, skid: false },
    { label: '車線上 2.5m', y: 77.5, angle: 0, nextAngle: 0, max: 20, skid: false },
    { label: '車線から 4m', y: 79, angle: 0, nextAngle: -0.36, max: 20, skid: true },
    { label: 'わずかに左向き', y: 76, angle: 0.05, nextAngle: -0.125, max: 20, skid: false },
    { label: '大きく右向き', y: 76, angle: -1, nextAngle: -0.64, max: 20, skid: true },
    { label: '低速車の大きな右向き', y: 76, angle: -1, nextAngle: -0.64, max: 9, skid: false },
  ])('$label では車線方向へ向け直す', ({ y, angle, nextAngle, max, skid }) => {
    const scene = crimeScene(100, y);
    installLane(scene);
    scene.maxSpeed.mockReturnValue(max);
    building(scene, 13, Math.floor(y / 4));
    building(scene, 12, 16);
    const car = plainPursuer(scene, 45, y, angle);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.angle).toBeCloseTo(nextAngle);
    expect(car.skidding).toBe(skid);
  });

  it('視認中の追跡でも車線復帰したフレームは追尾操舵で上書きしない', () => {
    const scene = dispatchScene(3);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5, y: 75 });
    installLane(scene);
    building(scene, 8, 18);
    const car = addPursuer(scene, 'police', 25, 75);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.vx).toBeCloseTo(16);
    expect(car.vy).toBeCloseTo(0);
  });
});

describe('閾値ちょうどの分岐', () => {
  it('2.2m ちょうどの体当たりはダメージにしない', () => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { x: 2.2, vehicleId: 'suspect', vx: 5 });
    plainPursuer(scene, 0, 60, 0);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.damage).not.toHaveBeenCalled();
  });

  it('角度差 0.45 ちょうどの追尾は回避判定を通し、横滑りしない', () => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    const car = plainPursuer(scene, 40, 60, -0.45);
    car.vx = 9;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.avoidance).toHaveBeenCalledTimes(1);
    expect(car.skidding).toBe(false);
  });

  it('追跡速度 10 ちょうどの急旋回は低速時に横滑りしない', () => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    scene.maxSpeed.mockReturnValue(10 / 0.85);
    const car = plainPursuer(scene, 40, 60, -1);
    car.vx = 5;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.skidding).toBe(false);
  });

  it('角度差 0.45 ちょうどの急行は回避判定を通し、横滑りしない', () => {
    const scene = crimeScene(64, 60);
    const car = plainPursuer(scene, 20, 60, -0.45);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.avoidance).toHaveBeenCalledExactlyOnceWith(car, 0.1, 17, null, false);
    expect(car.skidding).toBe(false);
  });

  it('急行速度 8 ちょうどは大きく曲がっても横滑りしない', () => {
    const scene = crimeScene(64, 60);
    scene.maxSpeed.mockReturnValue(8 / 0.85);
    const car = plainPursuer(scene, 20, 60, -1);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.skidding).toBe(false);
  });

  it.each([
    { label: '角度差 0.45 ちょうど', angle: -0.45, max: 20 },
    { label: '車線復帰速度 8 ちょうど', angle: -1, max: 10 },
  ])('$label の車線復帰は横滑りしない', ({ angle, max }) => {
    const scene = crimeScene(100, 76);
    installLane(scene);
    scene.maxSpeed.mockReturnValue(max);
    for (const [tx, ty] of [
      [13, 19],
      [13, 17],
      [12, 16],
    ])
      building(scene, tx, ty);
    const car = plainPursuer(scene, 45, 76, angle);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(Math.hypot(car.vx, car.vy)).toBeCloseTo(max * 0.8);
    expect(car.skidding).toBe(false);
  });

  it('捜索中に大きく向きがずれていれば上限の速さで向きを変える', () => {
    const scene = crimeScene(61, 60);
    scene.world.elapsedSec = 2;
    const searchAngle = 2 * 0.45 + '0'.charCodeAt(0);
    const desired = Math.atan2(Math.sin(searchAngle) * 8, 1 + Math.cos(searchAngle) * 8);
    const car = plainPursuer(scene, 60, 60, desired - 1);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.angle).toBeCloseTo(desired - 1 + 0.26);
  });

  it('回避モード中の追跡車は向きが大きくずれていても回避判定を通す', () => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    const car = addPursuer(scene, 'police', 40, 60);
    car.angle = -1;
    car.aiDriver!.avoidanceMode = 'detour';
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.avoidance).toHaveBeenCalled();
  });

  it.each([
    { y: 32, label: '28m ちょうど' },
    { y: 30, label: '30m' },
  ])('徒歩警官は見通しがあっても $label 先は視認しない', ({ y }) => {
    const scene = dispatchScene(2);
    scene.spawnPed('cop', 60, y).targetId = 'target';
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(scene.dispatch.policeSpottingPlayer.get('target')).toBe(false);
  });
});

describe('追跡隊の編成', () => {
  it.each([
    { label: '警察以外の車両', props: { isPoliceNpc: false } },
    { label: '大破した警察車両', props: { exploded: true } },
  ])('$label は追跡隊に入れず、戦術ロールを割り当てない', ({ props }) => {
    const scene = dispatchScene(2);
    Object.assign(scene.target, { vehicleId: 'suspect', vx: 5 });
    const outsider = addPursuer(scene, 'police', 30, 60);
    Object.assign(outsider, props);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(outsider.aiDriver?.policeRole).toBeUndefined();
  });

  it('手配のない相手を追う車両には戦術ロールを割り当てない', () => {
    const scene = dispatchScene(0);
    const car = addPursuer(scene, 'police', 30, 60);
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(car.aiDriver?.policeRoleLockTimer).toBeUndefined();
  });
});

describe('後退での切り返し', () => {
  it('目標が左後方にあるときは右とは逆向きに切り返す', () => {
    const scene = dispatchScene(3);
    Object.assign(scene.target, { vx: 5, vehicleId: 'suspect' });
    const cruiser = addPursuer(scene, 'police', 65, 61);
    cruiser.aiDriver!.policeTacticalState = 'RECOVERY';
    scene.dispatch.updatePoliceAndMilitary(0.1);
    expect(cruiser.angle).toBeCloseTo(0.35);
    expect(cruiser.vx).toBeCloseTo(-10 * Math.cos(0.35));
    expect(cruiser.vy).toBeCloseTo(-10 * Math.sin(0.35));
  });
});

it('現場へ直接向かう車両は追跡状態に切り替わる', () => {
  const scene = crimeScene(64, 60);
  const car = addPursuer(scene, 'police', 20, 60);
  car.aiDriver!.state = 'leaving_scene';
  new PolicePursuit(scene.world, scene.manager).steerPoliceInvestigateCrimeScene(car, scene.target, 0.1);
  expect(car.aiDriver!.state).toBe('pursuing');
});
