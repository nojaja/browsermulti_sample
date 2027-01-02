import { afterAll, describe, expect, it, vi } from 'vitest';
import { parkingLocalToWorld } from '../../../../../src/domain/placement/parkingLots';
import type { MapProject } from '../../../../../src/domain/schema/mapSchema';
import type { VehicleCategory } from '../../../../../src/game-app/game/constants';

/** テストで差し替えるパーキング一覧（プロジェクト → パーキング） */
const parkingOverrides = new WeakMap<object, unknown>();

vi.mock('../../../../../src/domain/placement/streetFront', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../../../src/domain/placement/streetFront')>();
  return {
    ...actual,
    /**
     * 差し替えが登録されたプロジェクトだけ固定のパーキングを返す。
     * @param project マッププロジェクト
     * @returns パーキング一覧
     */
    getProjectParkingLots: (project: MapProject) =>
      parkingOverrides.get(project) ?? actual.getProjectParkingLots(project),
  };
});

// isolate:false では他ファイルが読み込んだ本物の streetFront が残るため、モジュールを読み直して差し替えを確実に効かせる
vi.resetModules();
const {
  computeVehicleMissionReward,
  isVehicleEligibleForMission,
  isVehicleSpecEligibleForMission,
  resolveMissionModeForVehicle,
} = await import('../../../../../src/game-app/game/systems/mission/MissionRules');
const { isInsidePlayableArea, pickForwardRoadDestination, pickMissionDestination, pickTaxiPickupPoint } =
  await import('../../../../../src/game-app/game/systems/mission/MissionDestinations');
const { candidateProbes, makeHubNetwork, makeLane, makeLaneNetwork, makeMissionPort } =
  await import('../../../../helpers/game/missionPortFixture');
afterAll(() => {
  vi.resetModules();
});

/**
 * 道路・地形を持たない最小のマッププロジェクトを作る。
 * @returns マッププロジェクト
 */
function makeEmptyProject(): MapProject {
  return {
    version: '3.0',
    spec: { name: 'empty', description: '', chunksX: 2, chunksY: 2, seed: 1, hasCircularTrain: false, biomes: [] },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
  } as unknown as MapProject;
}

/**
 * 候補点だけからなる前方目的地を、指定の乱数で選ぶ。
 * @param points 候補点
 * @param start 現在位置
 * @param heading 進行方向（rad）
 * @param random 乱数値
 * @returns 選ばれた点（無ければ null）
 */
function pickForwardAmong(
  points: Array<[number, number]>,
  start: [number, number] = [0, 0],
  heading = 0,
  random = 0,
): [number, number] | null {
  const { port } = makeMissionPort({ laneNetwork: makeHubNetwork(points), randoms: [random] });
  const picked = pickForwardRoadDestination(port, start[0], start[1], heading);
  return picked ? [picked.x, picked.y] : null;
}

describe('車両ミッション: 対象車両とモード', () => {
  it('対象外車両はモードを持たず、対象車両はカテゴリに応じたモードになる', () => {
    expect(resolveMissionModeForVehicle('police')).toBeNull();
    expect(resolveMissionModeForVehicle('train')).toBeNull();
    expect(resolveMissionModeForVehicle('taxi')).toBe('taxi');
    expect(resolveMissionModeForVehicle('bus')).toBe('bus');
    expect(resolveMissionModeForVehicle('adtruck')).toBe('adtruck');
    expect(resolveMissionModeForVehicle('compact')).toBe('delivery');
  });

  it('未定義カテゴリ・法執行車両・線路走行車両は対象外になる', () => {
    expect(isVehicleEligibleForMission('no_such_vehicle' as VehicleCategory)).toBe(false);
    expect(isVehicleEligibleForMission('land_roamer')).toBe(false);
    expect(isVehicleEligibleForMission('train_middle')).toBe(false);
    expect(isVehicleEligibleForMission('hansya_car')).toBe(true);
  });
});

describe('車両ミッション: 車両スペックの対象判定', () => {
  it('法執行車両と、線路走行・砲撃・銃座を持つ車両は対象外', () => {
    expect(isVehicleSpecEligibleForMission({ specialAction: 'none' })).toBe(true);
    expect(isVehicleSpecEligibleForMission({ specialAction: 'armored' })).toBe(true);
    expect(isVehicleSpecEligibleForMission({ specialAction: 'none', isLawEnforcement: true })).toBe(false);
    expect(isVehicleSpecEligibleForMission({ specialAction: 'rail' })).toBe(false);
    expect(isVehicleSpecEligibleForMission({ specialAction: 'cannon' })).toBe(false);
    expect(isVehicleSpecEligibleForMission({ specialAction: 'turret' })).toBe(false);
  });
});

describe('車両ミッション: 報酬計算', () => {
  it.each<[VehicleCategory, number]>([
    ['compact', 620],
    ['sports', 960],
    ['ae86', 850],
    ['taxi', 850],
    ['bus', 1100],
    ['truck', 970],
    ['adtruck', 740],
    ['postvan', 820],
    ['kei_truck', 620],
    ['hansya_car', 930],
    ['tv_van', 750],
  ])('%s の 200m・無傷の報酬は %d', (category, expected) => {
    expect(computeVehicleMissionReward({ category, vehicleHpRatio: 1, distanceMeters: 200 })).toBe(expected);
  });

  it('未定義カテゴリは倍率 1・基本ボーナス 150 で計算する', () => {
    const category = 'no_such_vehicle' as VehicleCategory;
    expect(computeVehicleMissionReward({ category, vehicleHpRatio: 1, distanceMeters: 200 })).toBe(650);
  });

  it('耐久度は 0〜1 に丸めて 25%〜100% の倍率にし、報酬は最低 100 になる', () => {
    /**
     * コンパクトカーの報酬を返す
     * @param vehicleHpRatio 耐久度比
     * @param distanceMeters 距離
     * @returns 報酬
     */
    const at = (vehicleHpRatio: number, distanceMeters: number) =>
      computeVehicleMissionReward({ category: 'compact', vehicleHpRatio, distanceMeters });
    expect(at(0.5, 200)).toBe(390);
    expect(at(2, 200)).toBe(620);
    expect(at(-1, 1000)).toBe(660);
    expect(at(Number.NaN, 1000)).toBe(660);
    expect(at(0, 0)).toBe(100);
  });

  it('距離は非有限・負数を 0 とみなし、最低 250 の距離基礎額を持つ', () => {
    /**
     * コンパクトカー・無傷の報酬を返す
     * @param distanceMeters 距離
     * @returns 報酬
     */
    const at = (distanceMeters: number) =>
      computeVehicleMissionReward({ category: 'compact', vehicleHpRatio: 1, distanceMeters });
    expect(at(Number.NaN)).toBe(370);
    expect(at(Number.POSITIVE_INFINITY)).toBe(370);
    expect(at(-500)).toBe(370);
    expect(at(100)).toBe(370);
    expect(at(120)).toBe(420);
  });
});

describe('車両ミッション: セーフエリア判定', () => {
  const bounds = { minX: 0, maxX: 100, minY: 10, maxY: 50, hasBorder: true };

  it('境界未定義なら常に内側とみなす', () => {
    expect(isInsidePlayableArea(Number.NaN, 0, null)).toBe(true);
  });

  it('非有限座標は外側とみなす', () => {
    expect(isInsidePlayableArea(Number.NaN, 30, bounds)).toBe(false);
    expect(isInsidePlayableArea(50, Number.NaN, bounds)).toBe(false);
    expect(isInsidePlayableArea(Number.POSITIVE_INFINITY, 30, bounds)).toBe(false);
  });

  it('余白を含む境界線上は内側、わずかに越えると外側になる', () => {
    expect(isInsidePlayableArea(50, 30, bounds, 2)).toBe(true);
    expect(isInsidePlayableArea(2, 30, bounds, 2)).toBe(true);
    expect(isInsidePlayableArea(1.99, 30, bounds, 2)).toBe(false);
    expect(isInsidePlayableArea(98, 30, bounds, 2)).toBe(true);
    expect(isInsidePlayableArea(98.01, 30, bounds, 2)).toBe(false);
    expect(isInsidePlayableArea(50, 12, bounds, 2)).toBe(true);
    expect(isInsidePlayableArea(50, 11.99, bounds, 2)).toBe(false);
    expect(isInsidePlayableArea(50, 48, bounds, 2)).toBe(true);
    expect(isInsidePlayableArea(50, 48.01, bounds, 2)).toBe(false);
  });

  it('余白の既定値は 0', () => {
    expect(isInsidePlayableArea(0, 10, bounds)).toBe(true);
    expect(isInsidePlayableArea(-0.01, 10, bounds)).toBe(false);
    expect(isInsidePlayableArea(100, 50, bounds)).toBe(true);
    expect(isInsidePlayableArea(100.01, 50, bounds)).toBe(false);
  });
});

describe('車両ミッション: 配達目的地の選定', () => {
  it('タイルの道路・歩道の中心を行優先で候補にし、乱数で選ぶ', () => {
    const fx = makeMissionPort({ rows: ['RS', 'RR', 'xS'] });
    expect(pickMissionDestination(fx.port, -1000, -1000, 0)).toEqual({ x: 5, y: 5, yaw: 0, kind: 'road' });
    expect(candidateProbes(fx.blockedCalls)).toEqual([
      [5, 5],
      [15, 5],
      [5, 15],
      [15, 15],
      [15, 25],
    ]);
    fx.randoms[0] = 0.25;
    expect(pickMissionDestination(fx.port, -1000, -1000, 0)).toEqual({ x: 15, y: 5, yaw: 0, kind: 'sidewalk' });
    fx.randoms[0] = 1;
    expect(pickMissionDestination(fx.port, -1000, -1000, 0)).toEqual({ x: 15, y: 25, yaw: 0, kind: 'sidewalk' });
  });

  it('大きなマップでは約 40 分割の間引き間隔でタイルを見る', () => {
    const fx = makeMissionPort({ rows: ['R'.repeat(80)] });
    pickMissionDestination(fx.port, -1000, -1000, 0);
    const probes = candidateProbes(fx.blockedCalls);
    expect(probes).toHaveLength(40);
    expect(probes.slice(0, 3)).toEqual([
      [5, 5],
      [25, 5],
      [45, 5],
    ]);
  });

  it('最小距離ちょうどの候補は採用し、それより近い候補は除外する', () => {
    const fx = makeMissionPort({ rows: ['RS', 'RR'] });
    pickMissionDestination(fx.port, 5, 5, 10);
    expect(candidateProbes(fx.blockedCalls)).toEqual([
      [15, 5],
      [5, 15],
      [15, 15],
    ]);
  });

  it('最小距離の既定値は 1 チャンク（200m）', () => {
    const fx = makeMissionPort({ rows: ['RRR'], tileSize: 100 });
    expect(pickMissionDestination(fx.port, 50, 50)).toEqual({ x: 250, y: 50, yaw: 0, kind: 'road' });
  });

  it('ふさがっている候補は選ばない。候補が無ければ null', () => {
    const fx = makeMissionPort({ rows: ['RS'] });
    /**
     * x=5 の候補だけふさぐ
     * @param x X座標
     * @returns ふさがっていれば true
     */
    fx.blocked.fn = (x) => x === 5;
    expect(pickMissionDestination(fx.port, -1000, -1000, 0)).toEqual({ x: 15, y: 5, yaw: 0, kind: 'sidewalk' });
    /** @returns 常にふさがっている */
    fx.blocked.fn = () => true;
    expect(pickMissionDestination(fx.port, -1000, -1000, 0)).toBeNull();
    expect(pickMissionDestination(makeMissionPort({ rows: ['x'] }).port, 0, 0, 0)).toBeNull();
  });

  it('境界線のあるセーフエリアでは余白 6.5m の内側だけを候補にする', () => {
    const bordered = makeMissionPort({
      rows: ['RS', 'RR'],
      bounds: { minX: 0, maxX: 40, minY: 0, maxY: 40, hasBorder: true },
    });
    pickMissionDestination(bordered.port, -1000, -1000, 0);
    expect(candidateProbes(bordered.blockedCalls)).toEqual([[15, 15]]);

    const open = makeMissionPort({
      rows: ['RS', 'RR'],
      bounds: { minX: 0, maxX: 40, minY: 0, maxY: 40, hasBorder: false },
    });
    pickMissionDestination(open.port, -1000, -1000, 0);
    expect(candidateProbes(open.blockedCalls)).toHaveLength(4);
  });

  it('車線は 4 分割程度に間引いた点を前後の点から求めた向き付きで候補にする', () => {
    const laneNetwork = makeLaneNetwork([
      makeLane('turn', [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ]),
      makeLane(
        'long',
        Array.from({ length: 8 }, (_, i) => [100 + i * 10, 0] as [number, number]),
      ),
      makeLane(
        'odd',
        Array.from({ length: 9 }, (_, i) => [300 + i * 10, 0] as [number, number]),
      ),
      makeLane('pair', [
        [500, 0],
        [500, 10],
      ]),
      makeLane('dot', [[600, 0]]),
      makeLane(
        'conn',
        [
          [700, 0],
          [710, 0],
        ],
        null,
        null,
        'connector',
      ),
    ]);
    const fx = makeMissionPort({ laneNetwork });
    pickMissionDestination(fx.port, -1000, -1000, 0);
    expect(candidateProbes(fx.blockedCalls)).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [100, 0],
      [120, 0],
      [140, 0],
      [160, 0],
      [300, 0],
      [320, 0],
      [340, 0],
      [360, 0],
      [380, 0],
      [500, 0],
      [500, 10],
    ]);
    /**
     * 乱数値で選ばれた候補の向きを返す
     * @param random 乱数値
     * @returns 向き（rad）
     */
    const yawAt = (random: number) => {
      fx.randoms[0] = random;
      return pickMissionDestination(fx.port, -1000, -1000, 0)?.yaw;
    };
    expect(yawAt(0)).toBeCloseTo(0, 9);
    expect(yawAt(1.5 / 15)).toBeCloseTo(Math.PI / 4, 9);
    expect(yawAt(2.5 / 15)).toBeCloseTo((3 * Math.PI) / 4, 9);
    expect(yawAt(3.5 / 15)).toBeCloseTo(Math.PI, 9);
    expect(yawAt(14.5 / 15)).toBeCloseTo(Math.PI / 2, 9);
  });

  it('パーキングの駐車枠をワールド座標の候補として最初に並べる', () => {
    const project = makeEmptyProject();
    parkingOverrides.set(project, [
      { x: 100, y: 200, w: 20, d: 10, facingRad: 0.3, stalls: [{ localX: 2, localY: 3 }] },
    ]);
    const fx = makeMissionPort({ project, rows: ['R'] });
    const picked = pickMissionDestination(fx.port, -1000, -1000, 0);
    const [wx, wy] = parkingLocalToWorld(110, 205, 0.3, 2, 3);
    expect(picked).toEqual({ x: wx, y: wy, yaw: 0.3, kind: 'parking' });
    expect(candidateProbes(fx.blockedCalls)).toEqual([
      [wx, wy],
      [5, 5],
    ]);
  });
});

describe('車両ミッション: タクシー乗車地点の選定', () => {
  /**
   * 指定点を候補に持つタクシー用ポートを作る。
   * @param points 道路候補点
   * @param rows タイル列
   * @returns テストポート
   */
  function taxiPort(points: Array<[number, number]>, rows: string[] = ['x']) {
    return makeMissionPort({ rows, laneNetwork: makeLaneNetwork([makeLane('l', points)]) });
  }

  it('30〜58m の帯にある道路候補だけを境界込みで選ぶ', () => {
    const fx = taxiPort([
      [29.99, 0],
      [30, 0],
      [0, 58],
      [0, 58.01],
    ]);
    expect(pickTaxiPickupPoint(fx.port, 0, 0)).toMatchObject({ x: 30, y: 0, kind: 'road' });
    expect(candidateProbes(fx.blockedCalls)).toEqual([
      [30, 0],
      [0, 58],
    ]);
    fx.randoms[0] = 1;
    expect(pickTaxiPickupPoint(fx.port, 0, 0)).toMatchObject({ x: 0, y: 58 });
  });

  it('タクシー位置からの距離で帯を判定する', () => {
    const fx = taxiPort([
      [130, 100],
      [100, 100],
    ]);
    expect(pickTaxiPickupPoint(fx.port, 100, 100)).toMatchObject({ x: 130, y: 100 });
    expect(candidateProbes(fx.blockedCalls)).toEqual([[130, 100]]);
  });

  it('歩道タイルやふさがった地点は選ばない', () => {
    const fx = taxiPort([], ['xxxSR']);
    expect(pickTaxiPickupPoint(fx.port, 0, 5)).toMatchObject({ x: 45, y: 5, kind: 'road' });
    /** @returns 常にふさがっている */
    fx.blocked.fn = () => true;
    expect(pickTaxiPickupPoint(fx.port, 0, 5)).toBeNull();
  });

  it('境界線のあるセーフエリアでは余白の内側だけを選ぶ', () => {
    const points: Array<[number, number]> = [
      [40, 3],
      [40, 20],
    ];
    const bordered = makeMissionPort({
      laneNetwork: makeLaneNetwork([makeLane('l', points)]),
      bounds: { minX: -100, maxX: 100, minY: 0, maxY: 100, hasBorder: true },
    });
    expect(pickTaxiPickupPoint(bordered.port, 0, 0)).toMatchObject({ x: 40, y: 20 });
    const open = makeMissionPort({
      laneNetwork: makeLaneNetwork([makeLane('l', points)]),
      bounds: { minX: -100, maxX: 100, minY: 0, maxY: 100, hasBorder: false },
    });
    expect(pickTaxiPickupPoint(open.port, 0, 0)).toMatchObject({ x: 40, y: 3 });
  });

  it('全プレイヤーの視界外の候補を優先し、無ければ視界内から選ぶ', () => {
    const fx = taxiPort([
      [35, 0],
      [45, 0],
      [55, 0],
    ]);
    /**
     * x > 40 を全プレイヤーの視界外とする
     * @param x X座標
     * @returns 視界外なら true
     */
    fx.port.isOutsideAllPlayersVisibility = (x) => x > 40;
    expect(pickTaxiPickupPoint(fx.port, 0, 0)).toMatchObject({ x: 45 });
    fx.randoms[0] = 1;
    expect(pickTaxiPickupPoint(fx.port, 0, 0)).toMatchObject({ x: 55 });
    /** @returns 常に視界内 */
    fx.port.isOutsideAllPlayersVisibility = () => false;
    fx.randoms[0] = 0;
    expect(pickTaxiPickupPoint(fx.port, 0, 0)).toMatchObject({ x: 35 });
  });

  it('候補が無ければ null', () => {
    expect(pickTaxiPickupPoint(taxiPort([[0, 0]]).port, 0, 0)).toBeNull();
  });
});

describe('車両ミッション: ADトラックの前方目的地', () => {
  it('前方 110〜380m・内積 0.35 以上の候補を、それ以外より優先する', () => {
    const ref: [number, number] = [60, 0];
    expect(pickForwardAmong([ref, [110, 0]])).toEqual([110, 0]);
    expect(pickForwardAmong([ref, [380, 0]])).toEqual([380, 0]);
    expect(pickForwardAmong([ref, [109.9, 0]])).toEqual(ref);
    expect(pickForwardAmong([ref, [380.1, 0]])).toEqual(ref);
    expect(pickForwardAmong([ref, [72, 180]])).toEqual([72, 180]);
    expect(pickForwardAmong([ref, [40, 196]])).toEqual(ref);
    expect(pickForwardAmong([ref, [-200, 0]])).toEqual(ref);
  });

  it('内積がちょうど 0.35 の候補は前方とみなす', () => {
    const edge: [number, number] = [70, Math.sqrt(35100)];
    expect((edge[0] * 1) / Math.hypot(edge[0], edge[1])).toBe(0.35);
    expect(pickForwardAmong([[60, 0], edge])).toEqual(edge);
  });

  it('進行方向ベクトルとの内積で前方を判定する', () => {
    const ref: [number, number] = [-60, -60];
    expect(pickForwardAmong([ref, [100, 100]], [0, 0], Math.PI / 4)).toEqual([100, 100]);
    expect(pickForwardAmong([ref, [100, -100]], [0, 0], Math.PI / 4)).toEqual(ref);
    expect(pickForwardAmong([ref, [-100, 100]], [0, 0], Math.PI / 4)).toEqual(ref);
  });

  it('現在位置からの相対位置で判定する', () => {
    expect(
      pickForwardAmong(
        [
          [1060, 500],
          [1200, 500],
        ],
        [1000, 500],
      ),
    ).toEqual([1200, 500]);
    expect(
      pickForwardAmong(
        [
          [1000, 560],
          [1000, 700],
        ],
        [1000, 500],
        Math.PI / 2,
      ),
    ).toEqual([1000, 700]);
  });

  it('40m 未満の候補は除外し、前方候補が無ければ残りから選ぶ', () => {
    expect(
      pickForwardAmong([
        [39.9, 0],
        [40, 0],
      ]),
    ).toEqual([40, 0]);
    expect(pickForwardAmong([[39.9, 0]])).toBeNull();
    expect(
      pickForwardAmong(
        [
          [60, 0],
          [70, 0],
        ],
        [0, 0],
        0,
        1,
      ),
    ).toEqual([70, 0]);
    expect(
      pickForwardAmong(
        [
          [110, 0],
          [120, 0],
        ],
        [0, 0],
        0,
        1,
      ),
    ).toEqual([120, 0]);
  });

  it('40m 以上離れた候補が無ければ null', () => {
    const { port } = makeMissionPort({ laneNetwork: makeHubNetwork([[39.9, 0]]) });
    expect(pickForwardRoadDestination(port, 0, 0, 0)).toBeNull();
  });

  it('ふさがった候補は除外する', () => {
    const { port, blocked } = makeMissionPort({
      laneNetwork: makeHubNetwork([
        [60, 0],
        [110, 0],
      ]),
    });
    /**
     * x=110 の候補だけふさぐ
     * @param x X座標
     * @returns ふさがっていれば true
     */
    blocked.fn = (x) => x === 110;
    expect(pickForwardRoadDestination(port, 0, 0, 0)).toMatchObject({ x: 60, y: 0 });
  });

  it('境界線のあるセーフエリアでは余白の内側だけを候補にする', () => {
    const laneNetwork = makeHubNetwork([
      [60, 3],
      [60, 20],
    ]);
    const bordered = makeMissionPort({
      laneNetwork,
      bounds: { minX: -10000, maxX: 10000, minY: 0, maxY: 10000, hasBorder: true },
    });
    expect(pickForwardRoadDestination(bordered.port, 0, 0, 0)).toMatchObject({ x: 60, y: 20 });
    const open = makeMissionPort({
      laneNetwork,
      bounds: { minX: -10000, maxX: 10000, minY: 0, maxY: 10000, hasBorder: false },
    });
    expect(pickForwardRoadDestination(open.port, 0, 0, 0)).toMatchObject({ x: 60, y: 3 });
  });

  it('次に進める車線がエリア内に続く車線だけを候補にする（Uターン・接続路・行き止まり・エリア外を除く）', () => {
    const laneNetwork = makeLaneNetwork(
      [
        makeLane(
          'ok',
          [
            [100, 0],
            [101, 0],
          ],
          'A',
          'B',
        ),
        makeLane(
          'BC',
          [
            [9000, 0],
            [9001, 0],
          ],
          'B',
          'C',
        ),
        makeLane(
          'uturn',
          [
            [200, 0],
            [201, 0],
          ],
          'D',
          'E',
        ),
        makeLane(
          'ED',
          [
            [9000, 0],
            [9001, 0],
          ],
          'E',
          'D',
        ),
        makeLane(
          'viaConnector',
          [
            [300, 0],
            [301, 0],
          ],
          'F',
          'G',
        ),
        makeLane(
          'GH',
          [
            [9000, 0],
            [9001, 0],
          ],
          'G',
          'H',
          'connector',
        ),
        makeLane(
          'noTo',
          [
            [400, 0],
            [401, 0],
          ],
          'I',
          null,
        ),
        makeLane(
          'missingTo',
          [
            [500, 0],
            [501, 0],
          ],
          'J',
          'ZZ',
        ),
        makeLane(
          'nextOpen',
          [
            [600, 0],
            [601, 0],
          ],
          'K',
          'L',
        ),
        makeLane(
          'Lnull',
          [
            [9000, 0],
            [9001, 0],
          ],
          'L',
          null,
        ),
        makeLane(
          'toOutside',
          [
            [700, 0],
            [701, 0],
          ],
          'M',
          'OUT',
        ),
        makeLane(
          'OUTx',
          [
            [9000, 0],
            [9001, 0],
          ],
          'OUT',
          'N',
        ),
        makeLane(
          'nextOutside',
          [
            [800, 0],
            [801, 0],
          ],
          'P',
          'Q',
        ),
        makeLane(
          'QOUT',
          [
            [9000, 0],
            [9001, 0],
          ],
          'Q',
          'OUT',
        ),
        makeLane('short', [[900, 0]], 'A', 'B'),
        makeLane(
          'connector',
          [
            [950, 0],
            [951, 0],
          ],
          'A',
          'B',
          'connector',
        ),
      ],
      {
        A: [0, 0],
        B: [100, 0],
        C: [200, 0],
        D: [0, 50],
        E: [200, 50],
        F: [0, 60],
        G: [300, 60],
        H: [400, 60],
        I: [0, 70],
        K: [0, 80],
        L: [600, 80],
        M: [0, 90],
        OUT: [20000, 0],
        N: [100, 100],
        P: [0, 95],
        Q: [800, 95],
      },
    );
    const fx = makeMissionPort({
      laneNetwork,
      bounds: { minX: -1000, maxX: 10000, minY: -1000, maxY: 10000, hasBorder: false },
    });
    pickForwardRoadDestination(fx.port, 0, 0, 0);
    expect(candidateProbes(fx.blockedCalls)).toEqual([
      [100, 0],
      [101, 0],
    ]);
  });

  it('候補が無ければ null', () => {
    expect(pickForwardRoadDestination(makeMissionPort({ rows: ['x'] }).port, 0, 0, 0)).toBeNull();
    expect(pickForwardRoadDestination(makeMissionPort({ laneNetwork: makeLaneNetwork([]) }).port, 0, 0, 0)).toBeNull();
  });
});

describe('車両ミッション: ADトラックのタイル道路候補（車線ネットワーク無し）', () => {
  /**
   * タイル列から前方候補として調べられた座標を返す。
   * @param rows タイル列
   * @param bounds セーフエリア境界
   * @returns 候補座標
   */
  function tileProbes(
    rows: string[],
    bounds: { minX: number; maxX: number; minY: number; maxY: number; hasBorder: boolean } | null = null,
  ) {
    const fx = makeMissionPort({ rows, bounds });
    pickForwardRoadDestination(fx.port, -1000, -1000, 0);
    return candidateProbes(fx.blockedCalls);
  }

  it('エリア内の道路が 2 方向以上に繋がる道路タイルだけを候補にする', () => {
    expect(tileProbes(['....', '.RR.', '.R..'])).toEqual([[15, 15]]);
    expect(tileProbes(['.R.', 'RR.', '...'])).toEqual([[15, 15]]);
  });

  it('歩道タイルは道路に挟まれていても候補にしない', () => {
    expect(tileProbes(['SR', 'R.'])).toEqual([]);
  });

  it('マップの左右端を越えた隣接タイルは数えない', () => {
    expect(tileProbes(['R..R', 'R...'])).toEqual([]);
    expect(tileProbes(['...R', 'R..R'])).toEqual([]);
  });

  it('隣接タイルの中心がセーフエリア外なら数えない', () => {
    expect(tileProbes(['RR', 'R.'])).toEqual([[5, 5]]);
    expect(tileProbes(['RR', 'R.'], { minX: -100, maxX: 12, minY: -100, maxY: 100, hasBorder: false })).toEqual([]);
    expect(tileProbes(['RR', 'R.'], { minX: -100, maxX: 100, minY: -100, maxY: 12, hasBorder: false })).toEqual([]);
  });

  it('境界線のあるセーフエリアでは余白込みで隣接タイルを判定する', () => {
    const rows = ['....', '.RR.', '.R..', '....'];
    expect(tileProbes(rows, { minX: 0, maxX: 30, minY: 0, maxY: 40, hasBorder: false })).toEqual([[15, 15]]);
    expect(tileProbes(rows, { minX: 0, maxX: 30, minY: 0, maxY: 40, hasBorder: true })).toEqual([]);
  });

  it('大きなマップでは約 40 分割の間引き間隔でタイルを見る', () => {
    const probes = tileProbes(['R'.repeat(80), 'R'.repeat(80)]);
    expect(probes).toHaveLength(40);
    expect(probes.slice(0, 2)).toEqual([
      [5, 5],
      [25, 5],
    ]);
  });
});
