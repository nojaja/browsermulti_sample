import { describe, expect, it, vi } from 'vitest';
import { boardingLocalToWorld, computeDoorLayout } from '../../../../../src/domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../../../src/domain/vfx/vehicleDoors';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { PedestrianSpatialDodge } from '../../../../../src/game-app/game/npc/pedestrian/PedestrianSpatialDodge';
import type { INpcVehicleManager, IWorldState, NpcPedestrian, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';

/** isPointBlocked の呼び出し記録 */
interface BlockCall {
  x: number;
  y: number;
  radius: number;
  z: number | undefined;
}

/** フェイクワールドの通行不可判定 */
type BlockedFn = (x: number, y: number, radius: number, z?: number) => boolean;

/** テスト用のプレイヤー・ガード */
interface FakeActor {
  id: string;
  x: number;
  y: number;
  z?: number;
  alive?: boolean;
  vehicleId?: string | null;
  hp?: number;
}

/** setup に渡す初期状態 */
interface SetupOptions {
  /** 歩行NPC */
  peds?: NpcPedestrian[];
  /** 車両 */
  vehicles?: VehicleActor[];
  /** プレイヤー */
  players?: FakeActor[];
  /** ガード */
  guards?: FakeActor[];
  /** 通行不可判定（既定はすべて通行可） */
  blocked?: BlockedFn;
}

/** フェイク車両（taxi）の全長の半分 [m] */
const CAR_HALF_L = VEHICLES.taxi.lengthMeters / 2;
/** フェイク車両（taxi）の全幅の半分 [m] */
const CAR_HALF_W = VEHICLES.taxi.widthMeters / 2;
/** 車両の基準座標（接触テストの車両中心 X / Y） */
const CAR_AT = 30;
/** テスト用歩行NPCの半径（アクター回避の壁判定に使われる） */
const PED_RADIUS = 0.3;
/** 建物回避の前方確認で使われる半径 */
const FRONT_CHECK_RADIUS = 0.55;

/**
 * 半径が期待値と一致するかを誤差込みで判定する。
 * @param r 判定半径
 * @param expected 期待する半径
 * @returns 一致すれば true
 */
function isRadius(r: number, expected: number): boolean {
  return Math.abs(r - expected) < 1e-9;
}

/**
 * 建物回避の前方確認だけが塞がる判定。
 * @param _x X座標
 * @param _y Y座標
 * @param r 判定半径
 * @returns 塞がっていれば true
 */
function blockFrontOnly(_x: number, _y: number, r: number): boolean {
  return isRadius(r, FRONT_CHECK_RADIUS);
}

/**
 * すべての地点が塞がる判定。
 * @returns 常に true
 */
function blockAll(): boolean {
  return true;
}

/**
 * アクター回避の左右確認（歩行NPC半径）だけが塞がる判定。
 * @param _x X座標
 * @param _y Y座標
 * @param r 判定半径
 * @returns 塞がっていれば true
 */
function blockActorSideChecks(_x: number, _y: number, r: number): boolean {
  return isRadius(r, PED_RADIUS);
}

/**
 * アクター回避の左右確認のうち y < 10 側だけが塞がる判定。
 * @param _x X座標
 * @param y Y座標
 * @param r 判定半径
 * @returns 塞がっていれば true
 */
function blockActorSouthSide(_x: number, y: number, r: number): boolean {
  return isRadius(r, PED_RADIUS) && y < 10;
}

/**
 * 側面（+y）の押し出し位置は通れ、その先のノックバック位置だけが塞がる判定。
 * @param _x X座標
 * @param y Y座標
 * @returns 塞がっていれば true
 */
function blockBeyondSidePush(_x: number, y: number): boolean {
  return y > CAR_AT + CAR_HALF_W + 0.55;
}

/**
 * 前面（+x）の押し出し位置は塞がり、その先のノックバック位置は通れる判定。
 * @param x X座標
 * @returns 塞がっていれば true
 */
function blockFrontPush(x: number): boolean {
  return x < CAR_AT + CAR_HALF_L + 0.65;
}

/**
 * 前方確認は塞がり、回避候補は指定番目だけ空いている判定を作る。
 * @param free 空いている候補の番号（0 始まり）
 * @returns 通行不可判定
 */
function blockFrontAndCandidatesExcept(free: number): BlockedFn {
  let candIdx = -1;
  /**
   * 前方確認は常に塞がり、候補確認は呼び出し順で free 番目だけ通す。
   * @param _x X座標
   * @param _y Y座標
   * @param r 判定半径
   * @returns 塞がっていれば true
   */
  function blocked(_x: number, _y: number, r: number): boolean {
    if (isRadius(r, FRONT_CHECK_RADIUS)) return true;
    candIdx++;
    return candIdx !== free;
  }
  return blocked;
}

/**
 * 歩行NPCのフェイクを作る。
 * @param over 上書きするフィールド
 * @returns 歩行NPC
 */
function makePed(over: Partial<NpcPedestrian> = {}): NpcPedestrian {
  return {
    id: 'ped',
    x: 0,
    y: 0,
    z: 0,
    radius: PED_RADIUS,
    alive: true,
    hp: 100,
    angle: 0,
    downed: false,
    sourceVehicleId: null,
    vehicleRamCooldown: 0,
    avoidTimer: 0,
    avoidSide: undefined,
    ...over,
  } as unknown as NpcPedestrian;
}

/**
 * 車両のフェイクを作る（既定は taxi・静止・東向き）。
 * @param over 上書きするフィールド
 * @returns 車両
 */
function makeVehicle(over: Partial<VehicleActor> = {}): VehicleActor {
  return {
    id: 'car',
    category: 'taxi',
    x: 0,
    y: 0,
    z: 0,
    angle: 0,
    vx: 0,
    vy: 0,
    tireCoat: 0,
    driverId: 'driver',
    doorTimer: 0,
    ...over,
  } as unknown as VehicleActor;
}

/**
 * 回避処理だけを観測するフェイクのワールドと回避クラスを組み立てる。
 * @param opts 初期状態
 * @returns 回避クラスと観測用のフェイク
 */
function setup(opts: SetupOptions = {}) {
  const calls: BlockCall[] = [];
  const blocked = opts.blocked ?? (() => false);
  const vehicles = new Map<string, VehicleActor>();
  for (const v of opts.vehicles ?? []) vehicles.set(v.id, v);
  const players = new Map<string, FakeActor>();
  for (const p of opts.players ?? []) players.set(p.id, { alive: true, vehicleId: null, z: 0, ...p });
  const world = {
    players,
    guards: (opts.guards ?? []).map((g) => ({ hp: 100, ...g })),
    vehicles,
    recentVehicleRunOvers: [] as { x: number; y: number; speed: number }[],
    /**
     * 地面高度（平坦なので常に 0）。
     * @returns 地面高度
     */
    getGroundElevationAt(): number {
      return 0;
    },
    /**
     * 通行不可判定を記録してから判定関数へ委譲する。
     * @param x X座標
     * @param y Y座標
     * @param radius 判定半径
     * @param z 高さ
     * @returns 塞がっていれば true
     */
    isPointBlocked(x: number, y: number, radius: number, z?: number): boolean {
      calls.push({ x, y, radius, z });
      return blocked(x, y, radius, z);
    },
    moveActorOnFoot: vi.fn(),
    forceExitVehicle: vi.fn(),
  };
  const tryDispatchAmbulance = vi.fn();
  const ejectDriverForCarjack = vi.fn();
  const manager = {
    emergencyManager: { tryDispatchAmbulance },
    pedManager: { ejectDriverForCarjack },
  } as unknown as INpcVehicleManager;
  const damage = vi.fn((ped: NpcPedestrian, amount: number) => {
    ped.hp -= amount;
  });
  const dodge = new PedestrianSpatialDodge(world as unknown as IWorldState, manager, opts.peds ?? [], damage);
  return { dodge, world, calls, damage, tryDispatchAmbulance, ejectDriverForCarjack };
}

describe('PedestrianSpatialDodge: 車両空間グリッド', () => {
  it('車両は (全長+全幅)/2+2.5m の範囲が掛かる 8m セルにだけ登録される', () => {
    const car = makeVehicle({ x: 100, y: 100 });
    const { dodge } = setup({ vehicles: [car] });
    dodge.rebuildVehicleSpatialGrid();
    // pad=5.6m → 94.4〜105.6m → セル 11〜13（88〜112m）
    expect(dodge.vehicleCandidatesAt(100, 100)).toEqual([car]);
    expect(dodge.vehicleCandidatesAt(89, 100)).toEqual([car]);
    expect(dodge.vehicleCandidatesAt(110, 100)).toEqual([car]);
    expect(dodge.vehicleCandidatesAt(100, 89)).toEqual([car]);
    expect(dodge.vehicleCandidatesAt(100, 110)).toEqual([car]);
    expect(dodge.vehicleCandidatesAt(113, 100)).toEqual([]);
    expect(dodge.vehicleCandidatesAt(100, 113)).toEqual([]);
    expect(dodge.vehicleCandidatesAt(87, 100)).toEqual([]);
    expect(dodge.vehicleCandidatesAt(100, 87)).toEqual([]);
  });

  it('同じセルの複数車両を保持し、列車は登録しない', () => {
    const a = makeVehicle({ id: 'a', x: 100, y: 100 });
    const b = makeVehicle({ id: 'b', x: 101, y: 101 });
    const train = makeVehicle({ id: 't', category: 'train', x: 100, y: 100 });
    const { dodge } = setup({ vehicles: [a, b, train] });
    dodge.rebuildVehicleSpatialGrid();
    expect(dodge.vehicleCandidatesAt(100, 100)).toEqual([a, b]);
  });

  it('再構築で以前のセル登録が消える', () => {
    const car = makeVehicle({ x: 100, y: 100 });
    const { dodge } = setup({ vehicles: [car] });
    dodge.rebuildVehicleSpatialGrid();
    car.x = 300;
    dodge.rebuildVehicleSpatialGrid();
    expect(dodge.vehicleCandidatesAt(100, 100)).toEqual([]);
    expect(dodge.vehicleCandidatesAt(300, 100)).toEqual([car]);
  });

  it('vehicleTopFn は車体と接する位置で車両上面高さを返し、離れると null', () => {
    const car = makeVehicle({ x: 100, y: 100, z: 0.5 });
    const { dodge } = setup({ vehicles: [car] });
    dodge.rebuildVehicleSpatialGrid();
    expect(dodge.vehicleTopFn(100, 100)).toBeCloseTo(2.2);
    // 既定半径 0.4m: 車体表面から 0.3m は接触、0.5m は非接触
    expect(dodge.vehicleTopFn(100 + CAR_HALF_L + 0.3, 100)).toBeCloseTo(2.2);
    expect(dodge.vehicleTopFn(100 + CAR_HALF_L + 0.5, 100)).toBeNull();
    expect(dodge.vehicleTopFn(100 + CAR_HALF_L + 0.5, 100, 0.6)).toBeCloseTo(2.2);
    expect(dodge.vehicleTopFn(150, 150)).toBeNull();
  });
});

describe('PedestrianSpatialDodge: 車両と歩行者の接触', () => {
  /**
   * 東向きに走る車両の前面（+x 側）に歩行者を接触させる。
   * @param over 歩行者の上書き
   * @param vx 車両速度
   * @returns セットアップ結果
   */
  function frontHit(over: Partial<NpcPedestrian> = {}, vx = 10) {
    const car = makeVehicle({ x: 30, y: 30, vx });
    // 車体前面から 0.25m（半径 0.4 で 0.15m めり込み）
    const ped = makePed({ x: 30 + CAR_HALF_L + 0.25, y: 30, ...over });
    const env = setup({ peds: [ped], vehicles: [car] });
    return { ...env, car, ped };
  }

  it('走行車両に轢かれると押し出し・ノックバック・ダメージ・記録が行われる', () => {
    const { dodge, ped, car, damage, world, calls, tryDispatchAmbulance } = frontHit();
    dodge.checkVehiclePedestrianCollisions();
    expect(ped.x).toBeCloseTo(30 + CAR_HALF_L + 0.4 + 0.5);
    expect(ped.y).toBeCloseTo(30);
    expect(ped.vehicleRamCooldown).toBeCloseTo(0.45);
    expect(car.tireCoat).toBe(2);
    expect(damage).toHaveBeenCalledWith(ped, 48.75, 'driver');
    expect(world.recentVehicleRunOvers).toEqual([{ x: ped.x, y: ped.y, speed: 10 }]);
    expect(calls.map((c) => [c.x, c.y, c.radius])).toEqual([
      [expect.closeTo(30 + CAR_HALF_L + 0.4), expect.closeTo(30), 0.4],
      [expect.closeTo(30 + CAR_HALF_L + 0.4 + 0.5), expect.closeTo(30), 0.4],
    ]);
    expect(tryDispatchAmbulance).not.toHaveBeenCalled();
  });

  it('轢かれて HP が尽きると救急車を要請する', () => {
    const { dodge, ped, tryDispatchAmbulance } = frontHit({ hp: 10 });
    dodge.checkVehiclePedestrianCollisions();
    expect(tryDispatchAmbulance).toHaveBeenCalledWith(ped.x, ped.y);
  });

  it('側面（+y）で接触すると +y 方向へ押し出す', () => {
    const car = makeVehicle({ x: 30, y: 30, vy: 10 });
    const ped = makePed({ x: 30, y: 30 + CAR_HALF_W + 0.25 });
    const { dodge } = setup({ peds: [ped], vehicles: [car] });
    dodge.checkVehiclePedestrianCollisions();
    expect(ped.x).toBeCloseTo(30);
    expect(ped.y).toBeCloseTo(30 + CAR_HALF_W + 0.4 + 0.5);
  });

  it('ノックバック先が塞がっていれば押し出し位置に留まる', () => {
    const car = makeVehicle({ x: 30, y: 30, vy: 10 });
    const ped = makePed({ x: 30, y: 30 + CAR_HALF_W + 0.25 });
    const { dodge } = setup({ peds: [ped], vehicles: [car], blocked: blockBeyondSidePush });
    dodge.checkVehiclePedestrianCollisions();
    expect(ped.y).toBeCloseTo(30 + CAR_HALF_W + 0.4);
  });

  it('押し出し先が塞がっていれば押し出さない（ノックバックは行う）', () => {
    const ped = makePed({ x: 30 + CAR_HALF_L + 0.25, y: 30 });
    const { dodge } = setup({
      peds: [ped],
      vehicles: [makeVehicle({ x: 30, y: 30, vx: 10 })],
      blocked: blockFrontPush,
    });
    dodge.checkVehiclePedestrianCollisions();
    expect(ped.x).toBeCloseTo(30 + CAR_HALF_L + 0.25 + 0.5);
  });

  it('クールダウン中は押し出すだけでダメージを与えない', () => {
    const { dodge, ped, damage, car } = frontHit({ vehicleRamCooldown: 0.2 });
    dodge.checkVehiclePedestrianCollisions();
    expect(ped.x).toBeCloseTo(30 + CAR_HALF_L + 0.4);
    expect(ped.vehicleRamCooldown).toBeCloseTo(0.2);
    expect(damage).not.toHaveBeenCalled();
    expect(car.tireCoat).toBe(0);
  });

  it('停車中の車両に触れても押し出すだけでダメージもクールダウンも発生しない', () => {
    const { dodge, ped, damage } = frontHit({}, 0);
    dodge.checkVehiclePedestrianCollisions();
    expect(ped.x).toBeCloseTo(30 + CAR_HALF_L + 0.4);
    expect(ped.vehicleRamCooldown).toBe(0);
    expect(damage).not.toHaveBeenCalled();
  });

  it('接触していない走行車両はダメージを与えない', () => {
    const { dodge, ped, damage } = frontHit({ x: 30 + CAR_HALF_L + 0.6 });
    dodge.checkVehiclePedestrianCollisions();
    expect(ped.x).toBeCloseTo(30 + CAR_HALF_L + 0.6);
    expect(damage).not.toHaveBeenCalled();
  });

  it('自分が降りた車両・死亡した歩行者は判定しない。車両のいないセルの歩行者も無視する', () => {
    const car = makeVehicle({ x: 30, y: 30, vx: 10 });
    const own = makePed({ id: 'own', x: 32.4, y: 30, sourceVehicleId: 'car' });
    const dead = makePed({ id: 'dead', x: 32.4, y: 30, alive: false });
    const far = makePed({ id: 'far', x: 200, y: 200 });
    const { dodge, damage } = setup({ peds: [own, dead, far], vehicles: [car] });
    dodge.checkVehiclePedestrianCollisions();
    expect(own.x).toBeCloseTo(32.4);
    expect(dead.x).toBeCloseTo(32.4);
    expect(damage).not.toHaveBeenCalled();
  });

  it('同一 tick でグリッド構築済みなら再構築せず、判定後に構築済みフラグを下ろす', () => {
    const car = makeVehicle({ x: 30, y: 30, vx: 10 });
    const ped = makePed({ x: 32.4, y: 30 });
    const { dodge, world, damage } = setup({ peds: [ped] });
    dodge.rebuildVehicleSpatialGrid();
    world.vehicles.set(car.id, car);
    dodge.gridsBuiltForTick = true;
    dodge.checkVehiclePedestrianCollisions();
    expect(damage).not.toHaveBeenCalled();
    expect(dodge.gridsBuiltForTick).toBe(false);
    dodge.checkVehiclePedestrianCollisions();
    expect(damage).toHaveBeenCalledTimes(1);
  });
});

describe('PedestrianSpatialDodge: 建物の回避', () => {
  it('前方が塞がると +0.42π 側へ回避し、回避側とタイマーを設定する', () => {
    const ped = makePed({ x: 5, y: 5, z: 1 });
    const { dodge, calls } = setup({ blocked: blockFrontOnly });
    const angle = dodge.steerPedAroundObstaclesWithAngle(ped, 0.3, 5);
    expect(angle).toBeCloseTo(0.3 + 0.42 * Math.PI);
    expect(ped.avoidSide).toBe(1);
    expect(ped.avoidTimer).toBeCloseTo(0.55);
    expect(calls).toEqual([
      {
        x: expect.closeTo(5 + Math.cos(0.3) * 1.35),
        y: expect.closeTo(5 + Math.sin(0.3) * 1.35),
        radius: FRONT_CHECK_RADIUS,
        z: 1,
      },
      {
        x: expect.closeTo(5 + Math.cos(0.3 + 0.42 * Math.PI) * 1.4),
        y: expect.closeTo(5 + Math.sin(0.3 + 0.42 * Math.PI) * 1.4),
        radius: 0.45,
        z: 1,
      },
    ]);
  });

  it('目標が近いと前方確認距離は目標距離になる', () => {
    const ped = makePed({ x: 5, y: 5 });
    const { dodge, calls } = setup();
    dodge.steerPedAroundObstaclesWithAngle(ped, Math.PI / 2, 0.8);
    expect(calls[0]).toMatchObject({ x: expect.closeTo(5), y: expect.closeTo(5.8) });
  });

  it.each([
    { name: '既定（+側優先）', side: undefined, timer: 0, free: 1, expected: -0.42, side2: -1 },
    { name: '既定（+側優先）', side: undefined, timer: 0, free: 2, expected: 0.72, side2: 1 },
    { name: '既定（+側優先）', side: undefined, timer: 0, free: 3, expected: -0.72, side2: -1 },
    { name: 'タイマー切れの -側', side: -1, timer: 0, free: 0, expected: 0.42, side2: 1 },
    { name: '-側を維持中', side: -1, timer: 0.2, free: 0, expected: -0.42, side2: -1 },
    { name: '-側を維持中', side: -1, timer: 0.2, free: 1, expected: 0.42, side2: 1 },
    { name: '-側を維持中', side: -1, timer: 0.2, free: 2, expected: -0.72, side2: -1 },
    { name: '-側を維持中', side: -1, timer: 0.2, free: 3, expected: 0.72, side2: 1 },
    { name: '側未設定でタイマーのみ', side: undefined, timer: 0.2, free: 0, expected: 0.42, side2: 1 },
  ] as const)(
    '$name: 候補 $free 番目だけ空いていれば $expected π へ回避する',
    ({ side, timer, free, expected, side2 }) => {
      const ped = makePed({ x: 5, y: 5, avoidSide: side, avoidTimer: timer });
      const { dodge } = setup({ blocked: blockFrontAndCandidatesExcept(free) });
      const angle = dodge.steerPedAroundObstaclesWithAngle(ped, 0.3, 5);
      expect(angle).toBeCloseTo(0.3 + expected * Math.PI);
      expect(ped.avoidSide).toBe(side2);
    },
  );

  it('全候補が塞がると基本角を返す', () => {
    const ped = makePed({ x: 5, y: 5 });
    const { dodge } = setup({ blocked: blockAll });
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0.3, 5)).toBeCloseTo(0.3);
    expect(ped.avoidTimer).toBe(0);
  });

  it('目標距離 0.5m 未満は回避しない。0.5m ちょうどは回避する', () => {
    const ped = makePed({ x: 5, y: 5 });
    const { dodge } = setup({ blocked: blockFrontOnly });
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0.3, 0.4)).toBeCloseTo(0.3);
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0.3, 0.5)).toBeCloseTo(0.3 + 0.42 * Math.PI);
  });

  it('steerPedAroundObstacles は目標座標から角度と距離を求める', () => {
    const ped = makePed({ x: 5, y: 5 });
    const { dodge } = setup();
    expect(dodge.steerPedAroundObstacles(ped, 5, 8)).toBeCloseTo(Math.PI / 2);
    expect(dodge.steerPedAroundObstacles(ped, 2, 5)).toBeCloseTo(Math.PI);
  });
});

describe('PedestrianSpatialDodge: 車両の回避', () => {
  /**
   * 歩行者 (20,20) と指定車両で回避角を求める。
   * @param car 車両
   * @param baseAngle 目標方向角
   * @param goalDist 目標距離
   * @param exclude 除外車両ID
   * @returns 回避角
   */
  function steerVehicle(car: VehicleActor, baseAngle = 0, goalDist = 10, exclude: string | null = null) {
    const ped = makePed({ x: 20, y: 20 });
    const { dodge } = setup({ vehicles: [car] });
    dodge.rebuildVehicleSpatialGrid();
    return dodge.steerPedAroundObstaclesWithAngle(ped, baseAngle, goalDist, exclude);
  }

  it('前方の車両は表面距離 0.3m 超なら 0.52π、以下なら 0.62π だけ車両方向から逸らす', () => {
    expect(steerVehicle(makeVehicle({ x: 20 + CAR_HALF_L + 0.35, y: 20 }))).toBeCloseTo(-0.52 * Math.PI);
    expect(steerVehicle(makeVehicle({ x: 20 + CAR_HALF_L + 0.25, y: 20 }))).toBeCloseTo(-0.62 * Math.PI);
  });

  it('目標方向に近い側（右）を選ぶ', () => {
    expect(steerVehicle(makeVehicle({ x: 20 + CAR_HALF_L + 0.35, y: 20 }), 0.1)).toBeCloseTo(0.52 * Math.PI);
  });

  it('1.4m 先の先読み点が車体に掛かれば回避する（y 方向）', () => {
    // 車体の手前側面は歩行者から 1.3m（先読み点 1.4m は車体内）
    const car = makeVehicle({ x: 20, y: 20 + CAR_HALF_W + 1.3 });
    expect(steerVehicle(car, Math.PI / 2)).toBeCloseTo(Math.PI / 2 - 0.52 * Math.PI);
  });

  it('1.4m 先の先読み点が車体に掛かれば回避する（x 方向）', () => {
    const car = makeVehicle({ x: 20 + CAR_HALF_W + 1.3, y: 20, angle: Math.PI / 2 });
    expect(steerVehicle(car)).toBeCloseTo(-0.52 * Math.PI);
  });

  it('背後の車体に 0.25m 以内で接していれば回避する', () => {
    const car = makeVehicle({ x: 20 - CAR_HALF_L - 0.2, y: 20 });
    expect(steerVehicle(car)).toBeCloseTo(0.38 * Math.PI);
  });

  it('背後の車体から離れていれば回避しない', () => {
    expect(steerVehicle(makeVehicle({ x: 20 - CAR_HALF_L - 0.5, y: 20 }))).toBe(0);
  });

  it('車両中心が 3.2m 以上離れていれば対象外', () => {
    expect(steerVehicle(makeVehicle({ x: 23.3, y: 20 }))).toBe(0);
    const car = makeVehicle({ x: 20, y: 23.3, angle: Math.PI / 2 });
    expect(steerVehicle(car, Math.PI / 2)).toBe(Math.PI / 2);
  });

  it('目標距離より遠い車両中心は対象外', () => {
    expect(steerVehicle(makeVehicle({ x: 20 + CAR_HALF_L + 0.35, y: 20 }), 0, 1.0)).toBe(0);
  });

  it('除外車両・列車は回避しない', () => {
    expect(steerVehicle(makeVehicle({ x: 22.5, y: 20 }), 0, 10, 'car')).toBe(0);
    expect(steerVehicle(makeVehicle({ x: 22.5, y: 20, category: 'train' }))).toBe(0);
  });

  it('複数の遮蔽車両のうち中心が近い方を基準に回避する', () => {
    const near = makeVehicle({ id: 'near', x: 20, y: 20 + CAR_HALF_W + 0.1 });
    const front = makeVehicle({ id: 'front', x: 22.6, y: 20 });
    const ped = makePed({ x: 20, y: 20 });
    const { dodge } = setup({ vehicles: [front, near] });
    dodge.rebuildVehicleSpatialGrid();
    // near は真上（toVehAngle=π/2・表面 0.1m）
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0, 10)).toBeCloseTo(Math.PI / 2 - 0.62 * Math.PI);
  });
});

/** steerActor に渡す状態 */
interface SteerActorOptions {
  /** 他の歩行NPC */
  others?: NpcPedestrian[];
  /** プレイヤー */
  players?: FakeActor[];
  /** ガード */
  guards?: FakeActor[];
  /** 目標方向角 */
  baseAngle?: number;
  /** 目標距離 */
  goalDist?: number;
  /** 回避する歩行NPCの上書き */
  ped?: Partial<NpcPedestrian>;
  /** 通行不可判定 */
  blocked?: BlockedFn;
  /** 除外するアクターID */
  exclude?: string | null;
}

/**
 * 歩行者 (10,10) の前方アクター回避角を求める。
 * @param opts 他アクターと歩行者の状態
 * @returns 回避角と歩行者、isPointBlocked 呼び出し
 */
function steerActor(opts: SteerActorOptions) {
  const ped = makePed({ x: 10, y: 10, z: 0.5, ...opts.ped });
  const env = setup({
    peds: [ped, ...(opts.others ?? [])],
    players: opts.players,
    guards: opts.guards,
    blocked: opts.blocked,
  });
  env.dodge.rebuildActorSpatialGrid();
  const angle = env.dodge.steerPedAroundObstaclesWithAngle(
    ped,
    opts.baseAngle ?? 0,
    opts.goalDist ?? 5,
    null,
    opts.exclude ?? null,
  );
  return { angle, ped, calls: env.calls };
}

/**
 * 他の歩行NPCを作る。
 * @param id ID
 * @param x X座標
 * @param y Y座標
 * @returns 歩行NPC
 */
function other(id: string, x: number, y: number): NpcPedestrian {
  return makePed({ id, x, y });
}

describe('PedestrianSpatialDodge: 他アクターの回避', () => {
  it('左前方（相対角 > 0）の近いアクターは右（-側）へ 0.48π 避ける', () => {
    const { angle, ped, calls } = steerActor({ others: [other('a', 11, 10.2)] });
    expect(angle).toBeCloseTo(-0.48 * Math.PI);
    expect(ped.avoidSide).toBe(-1);
    expect(ped.avoidTimer).toBeCloseTo(0.45);
    expect(calls[1]).toEqual({
      x: expect.closeTo(10 + Math.cos(-0.48 * Math.PI) * 0.9),
      y: expect.closeTo(10 + Math.sin(-0.48 * Math.PI) * 0.9),
      radius: PED_RADIUS,
      z: 0.5,
    });
  });

  it.each([
    { label: '右前方（相対角 < 0）のアクター', y: 9.8 },
    { label: 'ほぼ正面（|相対角| < 0.08）のアクター', y: 10.05 },
  ])('$label は左（+側）へ避ける', ({ y }) => {
    expect(steerActor({ others: [other('a', 11, y)] }).angle).toBeCloseTo(0.48 * Math.PI);
  });

  it('1.3m 以上離れたアクターは 0.36π だけ避ける', () => {
    expect(steerActor({ others: [other('a', 12, 10.2)] }).angle).toBeCloseTo(-0.36 * Math.PI);
    expect(steerActor({ others: [other('a', 11.3, 10)] }).angle).toBeCloseTo(0.36 * Math.PI);
  });

  it('距離は直線距離で比べる（斜め前方 1.41m は遠い扱い）', () => {
    expect(steerActor({ others: [other('a', 11.35, 10.4)] }).angle).toBeCloseTo(-0.36 * Math.PI);
  });

  it('回避タイマー中は以前の回避側を維持する。タイマー切れなら相対角で決める', () => {
    const others = [other('a', 11, 10.2)];
    expect(steerActor({ others, ped: { avoidSide: 1, avoidTimer: 0.2 } }).angle).toBeCloseTo(0.48 * Math.PI);
    expect(steerActor({ others, ped: { avoidSide: 1, avoidTimer: 0 } }).angle).toBeCloseTo(-0.48 * Math.PI);
  });

  it('優先側が塞がり反対側が空いていれば反対側へ避ける', () => {
    const { angle, calls, ped } = steerActor({ others: [other('a', 11, 10.2)], blocked: blockActorSouthSide });
    expect(angle).toBeCloseTo(0.48 * Math.PI);
    expect(ped.avoidSide).toBe(1);
    expect(calls[2]).toEqual({
      x: expect.closeTo(10 + Math.cos(0.48 * Math.PI) * 0.9),
      y: expect.closeTo(10 + Math.sin(0.48 * Math.PI) * 0.9),
      radius: PED_RADIUS,
      z: 0.5,
    });
  });

  it('両側が塞がった路地では横へ避けず、そのまま直進してすれ違う', () => {
    const { angle, ped } = steerActor({ others: [other('a', 11, 10.2)], blocked: blockActorSideChecks });
    expect(angle).toBe(0);
    expect(ped.avoidTimer ?? 0).toBe(0);
  });

  it.each([
    // 基本角が北向きでも前方判定と相対角は進行方向基準で計算する
    { label: '北向き進行', base: Math.PI / 2, left: [9.8, 11], right: [10.2, 11] },
    // 斜め進行でも左右を正しく判定する
    { label: '斜め進行', base: Math.PI / 4, left: [10.4, 11], right: [11, 10.4] },
  ])('$label でも前方判定と左右は進行方向基準で判定する', ({ base, left, right }) => {
    // 進行方向の左前方 → 右（-側）へ
    expect(steerActor({ baseAngle: base, others: [other('a', left[0], left[1])] }).angle).toBeCloseTo(
      base - 0.48 * Math.PI,
    );
    // 進行方向の右前方 → 左（+側）へ
    expect(steerActor({ baseAngle: base, others: [other('a', right[0], right[1])] }).angle).toBeCloseTo(
      base + 0.48 * Math.PI,
    );
  });

  it('横に大きく外れたアクター・探索距離外のアクターは避けない', () => {
    expect(steerActor({ others: [other('a', 11.2, 11.5)] }).angle).toBe(0);
    expect(steerActor({ baseAngle: Math.PI / 4, others: [other('a', 12, 12)] }).angle).toBe(Math.PI / 4);
  });

  it('前方コーン（約 75.6°）の内側だけを対象にする', () => {
    // 相対角 72.5°（cos≈0.30）はコーン内
    const th = Math.acos(0.3);
    const inCone = other('a', 10 + Math.cos(th) * 0.9, 10 + Math.sin(th) * 0.9);
    expect(steerActor({ others: [inCone] }).angle).toBeCloseTo(-0.48 * Math.PI);
    // 相対角 80°（cos≈0.17）はコーン外
    const th2 = (80 * Math.PI) / 180;
    const outCone = other('a', 10 + Math.cos(th2) * 0.9, 10 + Math.sin(th2) * 0.9);
    expect(steerActor({ others: [outCone] }).angle).toBe(0);
  });

  it('探索距離は 目標距離+0.6m（上限 2.8m）', () => {
    expect(steerActor({ goalDist: 1.0, others: [other('a', 11.5, 10)] }).angle).toBeCloseTo(0.36 * Math.PI);
    expect(steerActor({ goalDist: 1.0, others: [other('a', 11.7, 10)] }).angle).toBe(0);
    expect(steerActor({ goalDist: 5, others: [other('a', 12.7, 10)] }).angle).toBeCloseTo(0.36 * Math.PI);
    expect(steerActor({ goalDist: 5, others: [other('a', 12.9, 10)] }).angle).toBe(0);
  });

  it('複数のアクターでは最寄りを基準にする', () => {
    const near = other('near', 11, 9.8);
    const far = other('far', 12, 10.2);
    expect(steerActor({ others: [near, far] }).angle).toBeCloseTo(0.48 * Math.PI);
    expect(steerActor({ others: [far, near] }).angle).toBeCloseTo(0.48 * Math.PI);
  });

  it('隣のグリッドセル（行・列）にいるアクターも検出する', () => {
    const north = steerActor({ ped: { x: 10, y: 7.9 }, baseAngle: Math.PI / 2, others: [other('a', 9.8, 9)] });
    expect(north.angle).toBeCloseTo(Math.PI / 2 - 0.48 * Math.PI);
    expect(steerActor({ ped: { x: 7.9, y: 10 }, others: [other('a', 9, 10.2)] }).angle).toBeCloseTo(-0.48 * Math.PI);
  });

  it('除外アクター・死亡NPC・自分自身は避けない', () => {
    expect(steerActor({ others: [other('a', 11, 10.2)], exclude: 'a' }).angle).toBe(0);
    const dead = other('a', 11, 10.2);
    dead.alive = false;
    expect(steerActor({ others: [dead] }).angle).toBe(0);
    expect(steerActor({ others: [] }).angle).toBe(0);
  });

  it('真後ろ・真横・同じ位置に重なったアクターは避けない', () => {
    for (const [x, y] of [
      [9, 10],
      [10, 10.5],
      [10, 10],
    ]) {
      expect(steerActor({ others: [other('a', x, y)] }).angle).toBe(0);
    }
  });

  it('格子を作った後に自分が動いても、前にいた自分の位置は避けない', () => {
    const ped = makePed({ x: 11, y: 10 });
    const { dodge } = setup({ peds: [ped] });
    dodge.rebuildActorSpatialGrid();
    ped.x = 10;
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0, 5)).toBe(0);
  });

  it('徒歩で地上にいる生存プレイヤーだけを避ける', () => {
    const base = { id: 'p1', x: 11, y: 10.2 };
    expect(steerActor({ players: [base] }).angle).toBeCloseTo(-0.48 * Math.PI);
    expect(steerActor({ players: [{ ...base, z: 0.99 }] }).angle).toBeCloseTo(-0.48 * Math.PI);
    expect(steerActor({ players: [{ ...base, alive: false }] }).angle).toBe(0);
    expect(steerActor({ players: [{ ...base, vehicleId: 'car' }] }).angle).toBe(0);
    expect(steerActor({ players: [{ ...base, z: 1.0 }] }).angle).toBe(0);
  });

  it('HP が残るガードだけを避ける', () => {
    expect(steerActor({ guards: [{ id: 'g', x: 11, y: 10.2, hp: 1 }] }).angle).toBeCloseTo(-0.48 * Math.PI);
    expect(steerActor({ guards: [{ id: 'g', x: 11, y: 10.2, hp: 0 }] }).angle).toBe(0);
  });

  it('同じセルの複数アクターをすべて保持し、再構築で古い位置を消す', () => {
    const a = other('a', 11, 10.2);
    const b = other('b', 11.2, 9.9);
    const ped = makePed({ x: 10, y: 10 });
    const { dodge } = setup({ peds: [ped, a, b] });
    dodge.rebuildActorSpatialGrid();
    // 最寄りは a（左前方）→ 右へ
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0, 5)).toBeCloseTo(-0.48 * Math.PI);
    a.x = 50;
    b.x = 50;
    ped.avoidTimer = 0;
    dodge.rebuildActorSpatialGrid();
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0, 5)).toBe(0);
    a.x = 11.2;
    a.y = 9.8;
    dodge.rebuildActorSpatialGrid();
    expect(dodge.steerPedAroundObstaclesWithAngle(ped, 0, 5)).toBeCloseTo(0.48 * Math.PI);
  });

  it('建物回避が成立すればアクターより優先する', () => {
    const { angle } = steerActor({ others: [other('a', 11, 10.2)], blocked: blockFrontOnly });
    expect(angle).toBeCloseTo(0.42 * Math.PI);
  });
});

describe('PedestrianSpatialDodge: 車両への接近と強制降車', () => {
  it('ドアから遠ければ運転席のドアの前へ秒速 6m で歩き false を返す', () => {
    const car = makeVehicle({ x: 50, y: 50, angle: 0.3 });
    const ped = makePed({ x: 46, y: 56 });
    const { dodge, world } = setup({ vehicles: [car] });
    dodge.rebuildVehicleSpatialGrid();
    const spec = VEHICLES[car.category];
    const { stand } = computeDoorLayout(spec, resolveVehicleDoors(spec)[0]);
    const { x: doorX, y: doorY } = boardingLocalToWorld(car, 1, stand);
    const expected = Math.atan2(doorY - 56, doorX - 46);
    expect(dodge.approachVehicleToEnter(ped, car, 0.5)).toBe(false);
    expect(ped.angle).toBeCloseTo(expected);
    expect(world.moveActorOnFoot).toHaveBeenCalledWith(
      ped,
      expect.closeTo(Math.cos(expected) * 3),
      expect.closeTo(Math.sin(expected) * 3),
      false,
    );
  });

  it('ドアまで 1.2m 以内、または車体まで 0.9m 以内なら乗り込み始め、座ると true を返す', () => {
    const car = makeVehicle({ x: 50, y: 50, driverId: 'npc_driver' });
    const { dodge, world, ejectDriverForCarjack } = setup({ vehicles: [car] });
    dodge.rebuildVehicleSpatialGrid();
    // ドア (50,51.4) から外側へ 1.1m（車体からは 1.55m）
    const byDoor = makePed({ x: 50, y: 52.5 });
    expect(dodge.approachVehicleToEnter(byDoor, car, 0.5)).toBe(false);
    expect(byDoor.boarding).toMatchObject({ kind: 'enter', vehicleId: car.id, side: 1, asPassenger: false });
    let seated = false;
    for (let i = 0; i < 40 && !seated; i++) seated = dodge.approachVehicleToEnter(byDoor, car, 0.05);
    expect(seated).toBe(true);
    // 乗っていた運転者は 1 度だけ引きずり出す
    expect(ejectDriverForCarjack.mock.calls).toEqual([[car, byDoor.id, null]]);
    // 車体前方 0.5m（ドアからは遠い）
    const byBody = makePed({ x: 50 + CAR_HALF_L + 0.5, y: 50 });
    expect(dodge.approachVehicleToEnter(byBody, car, 0.5)).toBe(false);
    expect(byBody.boarding?.phase).toBe('moveToDoor');
    expect(world.moveActorOnFoot).not.toHaveBeenCalled();
  });

  it('movePedTowards は回避角で指定速度だけ移動する', () => {
    const ped = makePed({ x: 0, y: 0 });
    const { dodge, world } = setup();
    dodge.movePedTowards(ped, 0, 10, 4, 0.25);
    expect(ped.angle).toBeCloseTo(Math.PI / 2);
    expect(world.moveActorOnFoot).toHaveBeenCalledWith(ped, expect.closeTo(0), expect.closeTo(1), false);
  });

  it.each([
    { dist: 2.4, surface: 5 },
    { dist: 5, surface: 1.1 },
    { dist: 2.0, surface: 3 },
  ])('車両中心 $dist m / 車体 $surface m なら扉を開けて運転者を引きずり出し始める', ({ dist, surface }) => {
    const car = makeVehicle({ x: 50, y: 50, doorTimer: 0 });
    const { dodge, world } = setup({ vehicles: [car] });
    const ped = makePed({ x: 50, y: 52.5 });
    expect(dodge.tryApproachCarDoorAndEject(ped, car, 'p1', dist, surface, 4, 0.1)).toBe(false);
    expect(ped.boarding).toMatchObject({ kind: 'enter', vehicleId: car.id, pullOnly: true, autonomous: true });
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
    expect(world.moveActorOnFoot).not.toHaveBeenCalled();
  });

  it('扉の前に立てなければ、その場で引きずり出すよう true を返す', () => {
    const car = makeVehicle({ x: 50, y: 50 });
    const { dodge } = setup({ vehicles: [car], blocked: vi.fn(() => true) });
    const ped = makePed({ x: 50, y: 52.5 });
    expect(dodge.tryApproachCarDoorAndEject(ped, car, 'p1', 1, 1, 4, 0.1)).toBe(true);
    expect(ped.boarding).toBeUndefined();
  });

  it('遠ければ運転席ドア（車体右側 1.1m）へ向かって移動し false を返す', () => {
    const car = makeVehicle({ x: 50, y: 50, angle: 0.3 });
    const ped = makePed({ x: 46, y: 58 });
    const { dodge, world } = setup({ vehicles: [car] });
    dodge.rebuildVehicleSpatialGrid();
    const doorX = 50 + Math.cos(0.3 + Math.PI / 2) * 1.1;
    const doorY = 50 + Math.sin(0.3 + Math.PI / 2) * 1.1;
    const expected = Math.atan2(doorY - 58, doorX - 46);
    expect(dodge.tryApproachCarDoorAndEject(ped, car, 'p1', 8, 6, 4, 0.5)).toBe(false);
    expect(ped.angle).toBeCloseTo(expected);
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
    expect(world.moveActorOnFoot).toHaveBeenCalledWith(
      ped,
      expect.closeTo(Math.cos(expected) * 2),
      expect.closeTo(Math.sin(expected) * 2),
      false,
    );
  });
});

/** 回避クラス内部のアクター空間グリッド（再構築の繰り返しで候補が溜まらないかを調べる） */
interface ActorGridInternals {
  actorGrid: Map<number, { items: Array<{ id: string }>; count: number }>;
  actorCandidatePool: Array<{ id: string }>;
}

describe('PedestrianSpatialDodge: アクター空間グリッドの再構築', () => {
  it('再構築を繰り返しても各アクターは 1 回だけ登録され、候補オブジェクトはプールから使い回す', () => {
    const peds = [makePed({ id: 'a', x: 5, y: 5 }), makePed({ id: 'b', x: 40, y: 5 })];
    const { dodge } = setup({ peds, players: [{ id: 'p', x: 5, y: 6 }], guards: [{ id: 'g', x: 80, y: 80 }] });
    const internals = dodge as unknown as ActorGridInternals;
    dodge.rebuildActorSpatialGrid();
    const firstPool = [...internals.actorCandidatePool];
    for (let frame = 0; frame < 3; frame++) {
      peds[1].x += 20;
      dodge.rebuildActorSpatialGrid();
    }
    const registered = [...internals.actorGrid.values()].flatMap((b) => b.items.slice(0, b.count).map((c) => c.id));
    expect(registered.sort()).toEqual(['a', 'b', 'g', 'p']);
    expect(internals.actorCandidatePool).toHaveLength(4);
    expect(internals.actorCandidatePool).toEqual(firstPool);
    for (const [i, cand] of internals.actorCandidatePool.entries()) expect(cand).toBe(firstPool[i]);
  });

  it('原点から遠い場所でも、探索距離 2.8m が掛かる 4m セルだけを調べる', () => {
    const ped = makePed({ id: 'a', x: 500, y: 900 });
    const { dodge } = setup({ peds: [ped] });
    dodge.rebuildActorSpatialGrid();
    const { actorGrid } = dodge as unknown as ActorGridInternals;
    let lookups = 0;
    /**
     * 調べたセルを数える。範囲の計算が壊れても空回りさせず、すぐ失敗させる
     * @returns 常に空のセル
     */
    actorGrid.get = () => {
      if (++lookups > 100) throw new Error('探索距離の外まで調べている');
      return undefined;
    };
    dodge.steerPedAroundObstaclesWithAngle(ped, 0, 10);
    expect(lookups).toBe(4);
  });
});
