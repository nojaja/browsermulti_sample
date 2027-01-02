import { describe, expect, it, vi } from 'vitest';
import type { CrosswalkArea, LaneNetwork } from '../../../src/domain/road/laneNetwork';
import type { RoadSurfaceQuery } from '../../../src/domain/road/walkSurface';
import { HansyaSystem } from '../../../src/game-app/game/npc/HansyaSystem';
import {
  canCivilianFlee,
  canStartCrossing,
  decidePedestrianRoadWalk,
  isPedestrianGreen,
  startCivilianFlee,
  turnAlongSidewalk,
} from '../../../src/game-app/game/npc/pedestrian/PedestrianRoadRules';
import {
  chooseNextDirectionAngle,
  findTrafficLightAt,
  getSameDirectionLaneInfo,
  isDrivableRoadTile,
  isOutsidePlayableAndInvisible,
  isScramblePedestrianPhase,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from '../../../src/game-app/game/npc/RoadNavigation';
import type { IWorldState, NpcPedestrian } from '../../../src/game-app/game/WorldTypes';
import {
  type CityMapData,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
  type TrafficLightZone,
} from '../../../src/map/MapData';

const HALF_PI = Math.PI / 2;
const TILE = 4;

/**
 * 全面が公園の小さなタイルマップ
 * @param width - 横のタイル数
 * @param height - 縦のタイル数
 * @returns マップ
 */
function tileMap(width: number, height: number): CityMapData {
  const size = width * height;
  return {
    width,
    height,
    tileSize: TILE,
    tiles: new Uint8Array(size).fill(TileType.PARK),
    medianTiles: new Uint8Array(size),
    tunnelBlockers: new Uint8Array(size),
    stopLines: new Uint8Array(size),
    roadArrows: new Uint8Array(size),
    trafficLightZones: [],
  } as unknown as CityMapData;
}

/**
 * 原点の信号（周期 20 秒）
 * @param extra - 上書きする項目
 * @returns 信号
 */
function light(extra: Partial<TrafficLightZone> = {}): TrafficLightZone {
  return { id: 'tl', x: 0, y: 0, radius: 5, cycleSec: 20, phaseOffsetSec: 0, ...extra };
}

/**
 * 歩行者
 * @param extra - 上書きする項目
 * @returns 原点で東を向く市民
 */
function pedestrian(extra: Partial<NpcPedestrian> = {}): NpcPedestrian {
  return {
    id: 'p1',
    x: 0,
    y: 0,
    angle: 0,
    role: 'civilian',
    alive: true,
    downed: false,
    state: 'walk',
    crossingAngle: null,
    ...extra,
  } as unknown as NpcPedestrian;
}

/**
 * 横断歩道だけの車線ネットワーク
 * @param crosswalks - 横断歩道
 * @returns 車線ネットワーク
 */
function network(...crosswalks: CrosswalkArea[]): LaneNetwork {
  return { crosswalks } as unknown as LaneNetwork;
}

/**
 * 判定関数から作る車道・歩道の範囲（呼び出しを記録する）
 * @param isRoad - 車道か
 * @param isSidewalk - 歩道か
 * @returns 車道・歩道の範囲
 */
function surfaces(isRoad: (x: number, y: number) => boolean, isSidewalk: (x: number, y: number) => boolean) {
  return { isRoad: vi.fn(isRoad), isSidewalk: vi.fn(isSidewalk) } as unknown as RoadSurfaceQuery & {
    isRoad: ReturnType<typeof vi.fn>;
    isSidewalk: ReturnType<typeof vi.fn>;
  };
}

/**
 * 常に真
 * @returns true
 */
const always = (): boolean => true;
/**
 * 常に偽
 * @returns false
 */
const never = (): boolean => false;

describe('反社勢の縄張りと友好度', () => {
  const zone = { id: 'z', rect: { x: 10, y: 20, w: 30, h: 40 } };
  const system = new HansyaSystem({ map: { hansyaZones: [zone] } } as unknown as IWorldState);

  it.each([
    [10, 20, true],
    [39.9, 59.9, true],
    [25, 40, true],
    [9.9, 40, false],
    [40, 40, false],
    [25, 19.9, false],
    [25, 60, false],
  ])('(%d, %d) は縄張りの内側か: %s（左上の辺を含み、右下の辺を含まない）', (x, y, inside) => {
    expect(system.getHansyaZoneAt(x, y)).toBe(inside ? zone : null);
  });

  it('友好度は組ごとに保存し、-100〜100 に収める', () => {
    expect(system.getRespect('a', 'z')).toBe(0);
    system.setRespect('a', 'z', 35);
    system.setRespect('b', 'z', -250);
    system.setRespect('b', 'y', 250);
    expect([system.getRespect('a', 'z'), system.getRespect('b', 'z'), system.getRespect('b', 'y')]).toEqual([
      35, -100, 100,
    ]);
  });
});

describe('タイルの道路判定', () => {
  /** 範囲外の座標を配列の折り返しで拾うと道路・歩道・停止線に見えるよう、全面を同じ種類で埋める */
  const outside: Array<[number, number]> = [
    [-1, 1],
    [3, 1],
    [1, -1],
    [1, 2],
  ];

  it.each(outside)('マップ外のタイル (%d, %d) は、隣の行の内容を拾わない', (tx, ty) => {
    const map = tileMap(3, 2);
    map.tiles.fill(TileType.ROAD);
    map.stopLines.fill(1);
    map.tunnelBlockers.fill(1);
    const x = (tx + 0.5) * TILE;
    const y = (ty + 0.5) * TILE;
    expect(shouldAvoidSidewalk(map, x, y, false)).toBe(true);
    expect(shouldStopAtSignalOrStopLine(map, x, y, 0, 0, false, false)).toBe(false);
    expect(isTunnelBlockedForVehicle(map, x, y, 'taxi')).toBe(false);
    map.tunnelBlockers.fill(0);
    expect(isDrivableRoadTile(map, tx, ty)).toBe(false);
  });

  it('四隅のタイルはマップ内として扱う', () => {
    const map = tileMap(3, 2);
    map.tiles.fill(TileType.ROAD);
    for (const [tx, ty] of [
      [0, 0],
      [2, 0],
      [0, 1],
      [2, 1],
    ]) {
      expect(isDrivableRoadTile(map, tx, ty)).toBe(true);
      expect(shouldAvoidSidewalk(map, tx * TILE, ty * TILE, false)).toBe(false);
    }
  });

  it('歩道・停止線・トンネル・中央分離帯は、その座標のタイルだけで判定する', () => {
    const map = tileMap(3, 3);
    map.tiles.fill(TileType.ROAD);
    const idx = 1 * 3 + 2;
    map.tiles[idx] = TileType.SIDEWALK;
    map.stopLines[idx] = 1;
    map.tunnelBlockers[idx] = 1;
    const hit = [2.5 * TILE, 1.5 * TILE] as const;
    const miss = [1.5 * TILE, 2.5 * TILE] as const;
    expect(shouldAvoidSidewalk(map, ...hit, false)).toBe(true);
    expect(shouldAvoidSidewalk(map, ...miss, false)).toBe(false);
    expect(shouldStopAtSignalOrStopLine(map, ...hit, 0, 0, false, false)).toBe(true);
    expect(shouldStopAtSignalOrStopLine(map, ...hit, 0, 0, false, true)).toBe(false);
    expect(shouldStopAtSignalOrStopLine(map, ...miss, 0, 0, false, false)).toBe(false);
    expect(isTunnelBlockedForVehicle(map, ...hit, 'taxi')).toBe(true);
    expect(isTunnelBlockedForVehicle(map, ...miss, 'taxi')).toBe(false);
    map.tiles[idx] = TileType.ROAD;
    expect(isDrivableRoadTile(map, 2, 1)).toBe(false);
    map.tunnelBlockers[idx] = 0;
    expect(isDrivableRoadTile(map, 2, 1)).toBe(true);
    map.medianTiles[idx] = 1;
    expect(isDrivableRoadTile(map, 2, 1)).toBe(false);
  });
});

describe('交差点の進行方向', () => {
  it('矢印が無ければ、今の向きのまま進む', () => {
    expect(chooseNextDirectionAngle(0, 1.25, false, 0)).toBe(1.25);
    expect(chooseNextDirectionAngle(0, 1.25, true, 0.5)).toBe(1.25);
  });

  it('信号が無ければ、候補の並びによらず今の向きに最も近い方向を選ぶ', () => {
    const all = ROAD_ARROW_UP | ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN | ROAD_ARROW_LEFT;
    for (const angle of [0, HALF_PI, Math.PI, -HALF_PI]) {
      expect(chooseNextDirectionAngle(all, angle + 0.3, false, 0)).toBe(angle);
    }
    // 同じ近さなら先の候補
    expect(chooseNextDirectionAngle(ROAD_ARROW_DOWN | ROAD_ARROW_UP, 0, false, 0)).toBe(HALF_PI);
  });

  it('信号があれば、乱数の 92% を前と左右で等分し、残りを U ターンに割り当てる', () => {
    const all = ROAD_ARROW_UP | ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN | ROAD_ARROW_LEFT;
    /**
     * 東向きで交差点へ入る
     * @param r - 乱数
     * @returns 選んだ向き
     */
    const pick = (r: number): number => chooseNextDirectionAngle(all, 0, true, r);
    expect([-1, 0.3, 0.31, 0.61, 0.62, 0.919, 0.92, 2].map(pick)).toEqual([
      0,
      0,
      HALF_PI,
      HALF_PI,
      -HALF_PI,
      -HALF_PI,
      Math.PI,
      Math.PI,
    ]);
  });

  it('前と左右だけ・U ターンだけなら、候補を等分する', () => {
    const side = ROAD_ARROW_UP | ROAD_ARROW_DOWN;
    expect([0, 0.49, 0.5, 1].map((r) => chooseNextDirectionAngle(side, 0, true, r))).toEqual([
      HALF_PI,
      HALF_PI,
      -HALF_PI,
      -HALF_PI,
    ]);
    // 北東を向いて南と西へしか進めない（どちらも 135 度）
    const back = ROAD_ARROW_LEFT | ROAD_ARROW_UP;
    expect([0, 0.49, 0.5, 1].map((r) => chooseNextDirectionAngle(back, Math.PI / 4, true, r))).toEqual([
      Math.PI,
      Math.PI,
      -HALF_PI,
      -HALF_PI,
    ]);
  });
});

describe('信号とプレイ範囲', () => {
  it('スクランブルの歩行者専用フェーズは、周期の 70% ちょうどから始まる', () => {
    const scramble = light({ isScramble: true });
    expect([13.9, 14, 19.9, 20].map((t) => isScramblePedestrianPhase(scramble, t))).toEqual([false, true, true, false]);
    expect(isScramblePedestrianPhase(light(), 15)).toBe(false);
  });

  it('信号は、半径ちょうどまでの地点で見つかる', () => {
    const map = tileMap(1, 1);
    const tl = light({ x: 10, y: 20 });
    map.trafficLightZones.push(tl);
    expect(findTrafficLightAt(map, 13, 24)).toBe(tl);
    expect(findTrafficLightAt(map, 13.01, 24)).toBeNull();
  });

  it.each([
    [-1, 5, true],
    [11, 5, true],
    [5, -1, true],
    [5, 21, true],
    [0, 0, false],
    [10, 20, false],
  ])('(%d, %d) は境界の外か: %s（境界上は内側）', (x, y, expected) => {
    const isOutsideAllPlayersVisibility = vi.fn(always);
    const world = {
      map: { playableBounds: { minX: 0, maxX: 10, minY: 0, maxY: 20, hasBorder: true } },
      isOutsideAllPlayersVisibility,
    } as unknown as IWorldState;
    expect(isOutsidePlayableAndInvisible(world, x, y)).toBe(expected);
    isOutsideAllPlayersVisibility.mockReturnValue(false);
    expect(isOutsidePlayableAndInvisible(world, x, y)).toBe(false);
  });
});

/** 進行方向ごとの矢印と、左隣のタイルへのずれ */
const HEADINGS = [
  { label: '東', angle: 0, arrow: ROAD_ARROW_RIGHT, left: [0, -1] },
  { label: '南', angle: HALF_PI, arrow: ROAD_ARROW_DOWN, left: [1, 0] },
  { label: '西', angle: Math.PI, arrow: ROAD_ARROW_LEFT, left: [0, 1] },
  { label: '北', angle: -HALF_PI, arrow: ROAD_ARROW_UP, left: [-1, 0] },
] as const;

describe.each(HEADINGS)('$label向きの同方向車線', ({ angle, arrow, left }) => {
  const [leftDx, leftDy] = left;
  const CENTER = 10;

  /**
   * 中央のタイルから左へ steps 番目のタイルだけを同方向の車線にして調べる
   * @param steps - 左へのずれ（負は右）
   * @returns 車線の情報
   */
  function laneInfo(...steps: number[]) {
    const map = tileMap(21, 21);
    for (const s of steps) {
      const idx = (CENTER + leftDy * s) * 21 + CENTER + leftDx * s;
      map.tiles[idx] = TileType.ROAD;
      map.roadArrows[idx] = arrow;
    }
    return getSameDirectionLaneInfo(map, (CENTER + 0.5) * TILE, (CENTER + 0.5) * TILE, angle + 0.2);
  }

  /**
   * 左へ steps 番目のタイルの中心
   * @param steps - 左へのずれ（負は右）
   * @returns ワールド座標
   */
  function center(steps: number) {
    return { x: (CENTER + leftDx * steps + 0.5) * TILE, y: (CENTER + leftDy * steps + 0.5) * TILE };
  }

  it('左右に続く車線を数え、隣の車線の中心を返す', () => {
    expect(laneInfo(-2, -1, 0, 1, 2, 3, 5)).toEqual({
      onSameDirectionLane: true,
      hasLeftLane: true,
      leftLaneCenter: center(1),
      hasRightLane: true,
      rightLaneCenter: center(-1),
      laneCount: 6,
      laneIndexFromLeft: 3,
      leftDx,
      leftDy,
    });
  });

  it('単独の車線には左右の車線が無く、少し離れた車線も隣とはみなさない', () => {
    expect(laneInfo(0, 2, -2)).toMatchObject({
      onSameDirectionLane: true,
      hasLeftLane: false,
      leftLaneCenter: null,
      hasRightLane: false,
      rightLaneCenter: null,
      laneCount: 1,
      laneIndexFromLeft: 0,
    });
  });

  it('車線の外にいるときは、6 タイル先までで最も近い左の車線を探す', () => {
    expect(laneInfo(3, 5)).toMatchObject({
      onSameDirectionLane: false,
      hasLeftLane: true,
      leftLaneCenter: center(3),
      laneCount: 0,
    });
    expect(laneInfo(6).leftLaneCenter).toEqual(center(6));
    expect(laneInfo(7).leftLaneCenter).toBeNull();
    expect(laneInfo(1, 2, -1, -2)).toMatchObject({
      leftLaneCenter: center(1),
      rightLaneCenter: center(-1),
      laneCount: 0,
      laneIndexFromLeft: 0,
    });
  });

  it('続く車線は左右とも 6 本までしか数えない', () => {
    const steps = Array.from({ length: 17 }, (_, i) => i - 8);
    expect(laneInfo(...steps)).toMatchObject({ laneCount: 13, laneIndexFromLeft: 6 });
  });
});

describe('歩行者の横断', () => {
  /** 原点を南北に横切る横断歩道（東西の車道を渡る） */
  const crosswalk: CrosswalkArea = { x: 0, y: 0, angle: 0, width: 10, depth: 4 };
  /** 東西の車道を横切る歩行者が赤・青になる時刻 */
  const RED = 1;
  const GREEN = 11;

  /**
   * 原点に信号のあるマップ
   * @returns マップ
   */
  function signalMap(): CityMapData {
    const map = tileMap(1, 1);
    map.trafficLightZones.push(light({ radius: 100 }));
    return map;
  }

  it('信号が無ければ、いつでも渡れる', () => {
    expect(isPedestrianGreen(tileMap(1, 1), crosswalk, RED)).toBe(true);
    expect(isPedestrianGreen(signalMap(), crosswalk, RED)).toBe(false);
    expect(isPedestrianGreen(signalMap(), crosswalk, GREEN)).toBe(true);
  });

  it.each([
    ['南', HALF_PI - 0.4, HALF_PI],
    ['北', -HALF_PI + 0.4, HALF_PI + Math.PI],
  ])('車道上の横断歩道にいれば、進行方向に近い%sへ渡り切る', (_label, heading, expected) => {
    const ped = pedestrian({ angle: heading });
    expect(decidePedestrianRoadWalk(ped, network(crosswalk), surfaces(always, never), signalMap(), RED)).toBe(
      'continue',
    );
    expect(ped.angle).toBe(expected);
    expect(ped.crossingAngle).toBe(expected);
  });

  it('横断中は、横断歩道からも車道からも出たときだけ横断を終える', () => {
    /**
     * 横断中の歩行者の判断
     * @param y - 歩行者の Y
     * @param road - 車道の上か
     * @returns 判断後の横断の向き
     */
    const after = (y: number, road: boolean) => {
      const ped = pedestrian({ y, angle: 0, crossingAngle: HALF_PI });
      const decision = decidePedestrianRoadWalk(
        ped,
        network(crosswalk),
        surfaces(() => road, never),
        signalMap(),
        RED,
      );
      expect([decision, ped.angle]).toEqual(['continue', HALF_PI]);
      return ped.crossingAngle;
    };
    expect(after(5.4, false)).toBe(HALF_PI);
    expect(after(5.6, true)).toBe(HALF_PI);
    expect(after(5.6, false)).toBeNull();
  });

  it('次の一歩（1.1m 先）が車道でなければ、そのまま進む', () => {
    for (const angle of [0.5, -2]) {
      const area = surfaces(never, never);
      const ped = pedestrian({ x: 3, y: 4, angle });
      expect(decidePedestrianRoadWalk(ped, network(), area, signalMap(), RED)).toBe('continue');
      const [x, y] = area.isRoad.mock.calls[1];
      expect(x).toBeCloseTo(3 + Math.cos(angle) * 1.1, 9);
      expect(y).toBeCloseTo(4 + Math.sin(angle) * 1.1, 9);
    }
  });

  it.each([
    ['普通の横断歩道は 60 度まで', false, 1.0, 'continue'],
    ['普通の横断歩道は 60 度を超えると渡らない', false, 1.1, 'turn_along_sidewalk'],
    ['スクランブルは約 72 度まで', true, 1.2, 'continue'],
    ['スクランブルも約 72 度を超えると渡らない', true, 1.3, 'turn_along_sidewalk'],
  ])('%s', (_label, isScramble, tilt, expected) => {
    const ped = pedestrian({ angle: HALF_PI - tilt });
    const area = surfaces((x, y) => x !== 0 || y !== 0, always);
    const net = network({ ...crosswalk, isScramble });
    expect(decidePedestrianRoadWalk(ped, net, area, signalMap(), GREEN, 0.1, 0.1)).toBe(expected);
  });

  it('横断歩道の手前では、赤なら向きを合わせて待つ', () => {
    const ped = pedestrian({ y: -6, angle: HALF_PI - 0.2 });
    const area = surfaces((_x, y) => y > -5.5, always);
    expect(decidePedestrianRoadWalk(ped, network(crosswalk), area, signalMap(), RED)).toBe('wait');
    expect([ped.angle, ped.crossingAngle]).toEqual([HALF_PI, HALF_PI]);
  });

  it.each([
    [0, 2.75, 0],
    [HALF_PI, 0, 2.75],
    [Math.PI, -2.75, 0],
    [-HALF_PI, 0, -2.75],
  ])('横断待ち（向き %d）は、2.2m 先の横断歩道の信号を見る', (heading, x, y) => {
    const net = network({ x, y, angle: 0, width: 0, depth: 0 });
    const ped = pedestrian({ angle: 1, crossingAngle: heading });
    expect(canStartCrossing(ped, net, signalMap(), RED)).toBe(false);
    expect(canStartCrossing(ped, net, signalMap(), GREEN)).toBe(true);
    expect(canStartCrossing(ped, network(), signalMap(), RED)).toBe(true);
  });

  it.each([
    ['縦長', { x: 8, y: 8, angle: 0, width: 40, depth: 2 }, 0, 19],
    ['横長', { x: 8, y: 8, angle: 0, width: 2, depth: 40 }, 19, 0],
    ['負の座標', { x: -40, y: -40, angle: 0, width: 40, depth: 40 }, -19, -19],
  ])('%sの横断歩道は、どの端でも見つかる', (_label, cw, dx, dy) => {
    const net = network(cw);
    for (const [sx, sy] of [
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [0, 0],
    ]) {
      const ped = pedestrian({ x: cw.x + dx * sx, y: cw.y + dy * sy, angle: 1.5 });
      decidePedestrianRoadWalk(ped, net, surfaces(always, never), signalMap(), RED);
      expect(ped.angle).toBe(HALF_PI);
    }
  });

  it.each([
    [16.4, 8, 15.5, 8],
    [-0.4, 8, 0.5, 8],
    [8, 16.4, 8, 15.5],
    [8, -0.4, 8, 0.5],
  ])('範囲の外側 0.5m の余白が隣のセルに入っても見つかる (%d, %d)', (px, py, x, y) => {
    // 横断中の歩行者は、余白 0.5m の内側にいる間は横断を続ける
    const net = network({ x, y, angle: 0, width: 1, depth: 1 });
    const ped = pedestrian({ x: px, y: py, crossingAngle: 0 });
    decidePedestrianRoadWalk(ped, net, surfaces(never, never), signalMap(), RED);
    expect(ped.crossingAngle).toBe(0);
  });
});

describe('車道に出た歩行者', () => {
  it('最も近い歩道へ向かい、同じ近さなら東から時計回りに先の向きを選ぶ', () => {
    const ped = pedestrian({ x: 5, y: 5 });
    decidePedestrianRoadWalk(
      ped,
      network(),
      surfaces(always, (x) => x < 1.5),
      tileMap(1, 1),
      0,
    );
    // 4m 先は西の 3 方向が届く。先に調べる 7 番目の向き（157.5 度）
    expect(ped.angle).toBeCloseTo((7 / 16) * Math.PI * 2, 9);
  });

  it('ちょうど 22m 先の歩道まで探し、無ければ向きを変えない', () => {
    const near = pedestrian({ angle: 1 });
    decidePedestrianRoadWalk(
      near,
      network(),
      surfaces(always, (_x, y) => y > 21.99),
      tileMap(1, 1),
      0,
    );
    expect(near.angle).toBeCloseTo(HALF_PI, 9);
    const far = pedestrian({ angle: 1 });
    decidePedestrianRoadWalk(
      far,
      network(),
      surfaces(always, (_x, y) => y > 22.01),
      tileMap(1, 1),
      0,
    );
    expect(far.angle).toBe(1);
  });

  it('歩道が無ければ、最初に見つかった車道の外へ向かう', () => {
    const ped = pedestrian({ angle: 1 });
    decidePedestrianRoadWalk(
      ped,
      network(),
      surfaces((x, y) => y < 0.9 && x > -0.9, never),
      tileMap(1, 1),
      0,
    );
    expect(ped.angle).toBeCloseTo((3 / 16) * Math.PI * 2, 9);
  });

  it('同じ距離に歩道と車道の外があれば、歩道を選ぶ', () => {
    const ped = pedestrian({ angle: 1 });
    const area = surfaces(
      (_x, y) => y < 0.5,
      (_x, y) => y < -0.95,
    );
    decidePedestrianRoadWalk(ped, network(), area, tileMap(1, 1), 0);
    expect(ped.angle).toBeCloseTo((12 / 16) * Math.PI * 2, 9);
  });

  it.each([
    [0.34, 0, false],
    [0, 0.34, false],
    [-0.34, -0.34, false],
    [0.35, 0, true],
    [0, 0.35, true],
    [-0.35, 0, true],
    [0, -0.35, true],
  ])('前に探した場所から (%d, %d) 動いたとき、探し直すか: %s', (dx, dy, searchesAgain) => {
    const ped = pedestrian({ angle: 1 });
    const area = surfaces(always, (_x, y) => y > 1.9);
    decidePedestrianRoadWalk(ped, network(), area, tileMap(1, 1), 0);
    const found = ped.angle;
    area.isSidewalk.mockClear();
    ped.x += dx;
    ped.y += dy;
    ped.angle = 2;
    decidePedestrianRoadWalk(ped, network(), area, tileMap(1, 1), 0);
    expect(area.isSidewalk.mock.calls.length > 0).toBe(searchesAgain);
    if (!searchesAgain) expect(ped.angle).toBe(found);
    // 探し直したら、その場所を基準に覚え直す
    area.isSidewalk.mockClear();
    decidePedestrianRoadWalk(ped, network(), area, tileMap(1, 1), 0);
    expect(area.isSidewalk).not.toHaveBeenCalled();
  });

  it('行き先が見つからなかったことも覚え、向きを変えない', () => {
    const ped = pedestrian({ angle: 1 });
    const area = surfaces(always, never);
    decidePedestrianRoadWalk(ped, network(), area, tileMap(1, 1), 0);
    area.isSidewalk.mockClear();
    decidePedestrianRoadWalk(ped, network(), area, tileMap(1, 1), 0);
    expect(ped.angle).toBe(1);
    expect(area.isSidewalk).not.toHaveBeenCalled();
  });
});

describe('歩道沿いの向き変え', () => {
  it.each([
    ['ab', 1],
    ['abc', -1],
  ])('ID %s は決まった側を先に、1.65m 先を調べて曲がる', (id, side) => {
    for (const angle of [0, 0.7]) {
      const ped = pedestrian({ id, x: 3, y: 4, angle });
      const area = surfaces(never, never);
      turnAlongSidewalk(ped, area);
      const expected = angle + side * HALF_PI;
      expect(ped.angle).toBeCloseTo(expected, 9);
      const [x, y] = area.isRoad.mock.calls[0];
      expect(x).toBeCloseTo(3 + Math.cos(expected) * 1.65, 9);
      expect(y).toBeCloseTo(4 + Math.sin(expected) * 1.65, 9);
    }
  });

  it('先の側が車道か壁なら反対側へ、両方だめなら引き返す', () => {
    const byRoad = pedestrian({ id: 'ab' });
    turnAlongSidewalk(
      byRoad,
      surfaces((_x, y) => y > 0, never),
    );
    expect(byRoad.angle).toBeCloseTo(-HALF_PI, 9);
    const byWall = pedestrian({ id: 'ab' });
    turnAlongSidewalk(byWall, surfaces(never, never), (_x, y) => y > 0);
    expect(byWall.angle).toBeCloseTo(-HALF_PI, 9);
    const both = pedestrian({ id: 'ab', angle: 0.5 });
    turnAlongSidewalk(both, surfaces(always, never));
    expect(both.angle).toBe(0.5 + Math.PI);
  });
});

describe('市民の逃走', () => {
  it('危険から遠ざかる向きへ走り、横断と群衆の状態を消す', () => {
    const ped = pedestrian({ x: 3, y: 4, crossingAngle: 1, crowdTargetX: 1, crowdTargetY: 2 });
    startCivilianFlee(ped, 3, 9);
    expect(ped).toMatchObject({
      state: 'flee',
      angle: -HALF_PI,
      fleeOriginX: 3,
      fleeOriginY: 4,
      crossingAngle: null,
      crowdSignalId: null,
      crowdCrossing: null,
    });
    expect([ped.crowdTargetX, ped.crowdTargetY]).toEqual([undefined, undefined]);
  });

  it('危険がほぼ足元（1cm 以内）なら、向きを変えずに逃げる', () => {
    const ped = pedestrian({ x: 0.01, angle: 2 });
    startCivilianFlee(ped, 0, 0);
    expect(ped.angle).toBe(2);
    ped.x = 0.02;
    startCivilianFlee(ped, 0, 0);
    expect(ped.angle).toBe(0);
  });

  it.each<[string, Partial<NpcPedestrian>, boolean]>([
    ['歩いている市民', {}, true],
    ['横断待ちの市民', { state: 'wait_crosswalk' }, true],
    ['逃走中の市民', { state: 'flee' }, false],
    ['ミッションの対象', { missionOwnerId: 'player' }, false],
    ['警官', { role: 'cop' }, false],
    ['死亡した市民', { alive: false }, false],
    ['倒れている市民', { downed: true }, false],
  ])('%s が危険に反応するか', (_label, extra, expected) => {
    expect(canCivilianFlee(pedestrian(extra))).toBe(expected);
  });
});
