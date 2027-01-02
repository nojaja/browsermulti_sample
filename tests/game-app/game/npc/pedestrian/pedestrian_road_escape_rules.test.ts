import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PED_WALK_SPEED } from '../../../../../src/game-app/game/config/npcConfig';
import {
  isPedestrianAirborne,
  isPedestrianOnRoad,
  PED_ROAD_ESCAPE_SPEED,
  PedestrianRoadEscape,
} from '../../../../../src/game-app/game/npc/pedestrian/PedestrianRoadEscape';
import type { IWorldState, NpcPedestrian } from '../../../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../../../src/map/MapData';

/** 歩行者のうち、車道からの退避に使う項目 */
type Walker = Pick<NpcPedestrian, 'x' | 'y' | 'z' | 'vz' | 'angle' | 'crossingAngle' | 'jump'>;

/** 地面の標高 [m] */
const GROUND = 2;

/**
 * 地面に立つ歩行者を作る
 * @param over 変える項目
 * @returns 歩行者
 */
function walker(over: Partial<Walker> = {}): NpcPedestrian {
  const ped: Walker = { x: 0, y: 0, z: GROUND, vz: 0, angle: 0, crossingAngle: null, jump: vi.fn(() => true), ...over };
  return ped as NpcPedestrian;
}

/**
 * y が 5m より北だけが車道のワールドを作る
 * @returns ワールド
 */
function roadWorld(): IWorldState {
  const roadSurfaces = {
    isRoad: vi.fn((_x: number, y: number) => y < 5),
    isSidewalk: vi.fn((_x: number, y: number) => y >= 5),
  };
  return { roadSurfaces, getGroundElevationAt: vi.fn(() => GROUND) } as unknown as IWorldState;
}

describe('車道の上にいるかの判定', () => {
  it('路面の範囲があれば、それで決める', () => {
    const world = roadWorld();
    expect([4.9, 5].map((y) => isPedestrianOnRoad(walker({ y }), world))).toEqual([true, false]);
  });

  it('路面の範囲が無ければ、足元のタイルで決める（マップの外は車道ではない）', () => {
    // 3 × 2 タイル（1 辺 10m）で、下の行の右端だけが車道
    const tiles = [0, 0, 0, 0, 0, 0].map((_, i) => (i === 5 ? TileType.ROAD : TileType.SIDEWALK));
    const world = { map: { tiles, tileSize: 10, width: 3, height: 2 } } as unknown as IWorldState;
    /**
     * その位置が車道か
     * @param x X 座標
     * @param y Y 座標
     * @returns 車道なら true
     */
    const at = (x: number, y: number) => isPedestrianOnRoad(walker({ x, y }), world);
    expect([at(20, 10), at(29.9, 19.9)]).toEqual([true, true]);
    expect([at(19.9, 10), at(20, 9.9)]).toEqual([false, false]);
    const roads = { map: { tiles: tiles.map(() => TileType.ROAD), tileSize: 10, width: 3, height: 2 } };
    const outside = [
      [-0.1, 5],
      [30, 5],
      [5, -0.1],
      [5, 20],
    ];
    for (const [x, y] of outside)
      expect(isPedestrianOnRoad(walker({ x, y }), roads as unknown as IWorldState)).toBe(false);
    expect(isPedestrianOnRoad(walker(), roads as unknown as IWorldState)).toBe(true);
    expect(isPedestrianOnRoad(walker(), {} as IWorldState)).toBe(false);
    expect(isPedestrianOnRoad(walker(), { map: {} } as unknown as IWorldState)).toBe(false);
  });
});

describe('空中にいるかの判定', () => {
  it('上向きの速さがあるか、地面から 0.35m を超えて離れていれば空中とみなす', () => {
    const world = roadWorld();
    expect(isPedestrianAirborne(walker(), world)).toBe(false);
    expect(isPedestrianAirborne(walker({ vz: 0.1 }), world)).toBe(true);
    expect(isPedestrianAirborne(walker({ vz: -1 }), world)).toBe(false);
    expect([0.35, 0.36].map((h) => isPedestrianAirborne(walker({ z: GROUND + h }), world))).toEqual([false, true]);
  });

  it('地面の標高が分からなければ 0m とみなす', () => {
    expect([0.3, 0.4].map((z) => isPedestrianAirborne(walker({ z }), {} as IWorldState))).toEqual([false, true]);
  });
});

describe('車道で動けなくなった歩行者の退避', () => {
  let world: IWorldState;
  let escape: PedestrianRoadEscape;

  beforeEach(() => {
    world = roadWorld();
    escape = new PedestrianRoadEscape(world);
  });

  /**
   * 0.25 秒ずつ、動かずに時間を進める
   * @param ped 歩行者
   * @param steps 回数
   */
  const waitStill = (ped: NpcPedestrian, steps: number): void => {
    for (let i = 0; i < steps; i++) escape.updateAfterMove(ped, 0.25);
  };

  it('車道では速く歩き、決めた向きへ横断している間は普通に歩く', () => {
    expect(escape.resolveWalkSpeed(walker({ y: 6 }))).toBe(PED_WALK_SPEED);
    expect(escape.resolveWalkSpeed(walker())).toBe(PED_ROAD_ESCAPE_SPEED);
    expect(escape.resolveWalkSpeed(walker({ crossingAngle: undefined }))).toBe(PED_ROAD_ESCAPE_SPEED);
    expect(escape.resolveWalkSpeed(walker({ crossingAngle: 0 }))).toBe(PED_WALK_SPEED);
    // 引き返しの途中は、横断の向きがあっても急ぐ
    const turning = walker({ crossingAngle: 0 });
    waitStill(turning, 2);
    expect(escape.resolveWalkSpeed(turning)).toBe(PED_ROAD_ESCAPE_SPEED);
  });

  it('0.5 秒の間に 0.8m 進めなければ引き返し、0.95 秒の間は向きを保つ', () => {
    const ped = walker({ angle: 0.5 });
    waitStill(ped, 1);
    expect(ped.angle).toBe(0.5);
    expect(escape.isEscapeLocked(ped)).toBe(false);
    waitStill(ped, 1);
    expect(ped.angle).toBeCloseTo(0.5 + Math.PI, 9);
    expect(ped.crossingAngle).toBeNull();
    expect(ped.jump).not.toHaveBeenCalled();
    expect(escape.isEscapeLocked(ped)).toBe(true);
    // 0.8m ずつ進めば、引き返しは繰り返さない
    for (const [y, locked] of [
      [-0.8, true],
      [-1.6, false],
    ] as const) {
      ped.y = y;
      escape.updateAfterMove(ped, 0.5);
      expect(escape.isEscapeLocked(ped)).toBe(locked);
    }
    expect(ped.angle).toBeCloseTo(0.5 + Math.PI, 9);
  });

  it('横断中に引き返すときは、横断の向きも変える', () => {
    const ped = walker({ angle: 1, crossingAngle: 1 });
    waitStill(ped, 2);
    expect(ped.crossingAngle).toBe(ped.angle);
    const undecided = walker({ crossingAngle: undefined });
    waitStill(undecided, 2);
    expect(undecided.crossingAngle).toBeUndefined();
  });

  it('引き返しても動けなければ、横断をやめて歩道の方へ跳ぶ', () => {
    const ped = walker({ angle: 1, crossingAngle: 1 });
    waitStill(ped, 4);
    expect(ped.angle).toBeCloseTo(Math.PI / 2, 6);
    expect(ped.crossingAngle).toBeNull();
    expect(ped.jump).toHaveBeenCalledTimes(1);
    expect(escape.isEscapeLocked(ped)).toBe(true);
  });

  it('跳んだ後は 1.05 秒の間、もう跳ばない', () => {
    const ped = walker();
    waitStill(ped, 4);
    waitStill(ped, 4);
    expect(ped.jump).toHaveBeenCalledTimes(1);
    waitStill(ped, 2);
    expect(ped.jump).toHaveBeenCalledTimes(2);
  });

  it('落ちている途中は跳ばない', () => {
    const ped = walker({ vz: -1 });
    waitStill(ped, 4);
    expect(ped.jump).not.toHaveBeenCalled();
  });

  it('路面の範囲が分からないマップでは、向きを変えずに跳ぶ', () => {
    const tiles = [TileType.ROAD];
    const map = { tiles, tileSize: 10, width: 1, height: 1 };
    escape = new PedestrianRoadEscape({ map } as unknown as IWorldState);
    const ped = walker({ z: 0, angle: 1 });
    waitStill(ped, 4);
    expect(ped.angle).toBeCloseTo(1 + Math.PI, 9);
    expect(ped.jump).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['2m 進めば数え直し、次に動けないときは引き返しから始める', { x: 1.2, y: -1.6 }, 0],
    ['1.9m では数え直さず、次は跳ぶ', { x: 0, y: -1.9 }, 1],
  ])('%s', (_label, to, jumps) => {
    const ped = walker();
    waitStill(ped, 2);
    Object.assign(ped, to);
    waitStill(ped, 1);
    // 1.9m の側は、ここで 0.5 秒の区切りを迎えて測り直す
    waitStill(ped, 3);
    expect(ped.jump).toHaveBeenCalledTimes(jumps);
  });

  it('空中では測り直し、歩道に出るか状態を消せば最初からに戻る', () => {
    const ped = walker();
    waitStill(ped, 1);
    ped.z = GROUND + 1;
    waitStill(ped, 1);
    expect(escape.isEscapeLocked(ped)).toBe(true);
    ped.z = GROUND;
    waitStill(ped, 1);
    expect(ped.angle).toBe(0);
    waitStill(ped, 1);
    expect(ped.angle).toBeCloseTo(Math.PI, 9);

    ped.y = 6;
    waitStill(ped, 1);
    expect(escape.isEscapeLocked(ped)).toBe(false);
    ped.y = 0;
    waitStill(ped, 2);
    expect(ped.jump).not.toHaveBeenCalled();
    expect(escape.isEscapeLocked(ped)).toBe(true);
    escape.reset(ped);
    expect(escape.isEscapeLocked(ped)).toBe(false);
  });
});
