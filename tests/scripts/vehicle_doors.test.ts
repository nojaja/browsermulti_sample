import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { aggregateGameData } from '../../scripts/lib/game_data.mjs';
import {
  buildVehicleDoors,
  classifyDoorColor,
  resolveDisplayHeight,
  resolveSpriteConfig,
} from '../../scripts/lib/sprite_source.mjs';
import {
  type Canvas,
  composeFourViewSheet,
  createCanvas,
  fillRect,
  writePng,
} from '../../scripts/lib/sprite_stack_pipeline.mjs';
import {
  DEFAULT_DOOR_HEIGHTS,
  openDoorSide,
  orderVehicleDoors,
  resolveVehicleDoors,
  type VehicleDoor,
} from '../../src/domain/vfx/vehicleDoors';
import { PlayerActor } from '../../src/game-app/game/CharacterActor';
import { parseVehicleSpecs } from '../../src/game-app/game/config/gameConfig';
import { VEHICLES, type VehicleCategory } from '../../src/game-app/game/constants';
import {
  beginEnter,
  beginExit,
  type BoardingOptions,
  type BoardingWorld,
} from '../../src/game-app/game/systems/vehicle/VehicleBoarding';
import { createVehicleActor, type VehicleActor } from '../../src/game-app/game/VehicleActor';
import { doorExitPoint, runBoarding } from '../helpers/game/boarding';

type Rgba = [number, number, number, number];
/** 塗り: ビュー上の x・y・幅・高さ・色 */
type Paint = [number, number, number, number, Rgba];
/** ビューごとの塗り */
interface DoorPaint {
  top?: Paint[];
  side?: Paint[];
  front?: Paint[];
}
const BODY: Rgba = [200, 200, 210, 255];
const CREW: Rgba = [0, 255, 0, 255];
const PASSENGER: Rgba = [0, 255, 255, 255];
/** 箱型車両の寸法 [px] */
const W = 10;
const L = 40;
const H = 12;
const COOK = resolveSpriteConfig('vehicles', undefined);

/**
 * 箱型車両のシート。塗りを渡すと車体の無いマスクにする
 * @param paint ビューごとの塗り（省略すると車体）
 * @returns シート
 */
function sheet(paint?: DoorPaint): Canvas {
  /**
   * 1 ビューを作る
   * @param w 幅
   * @param h 高さ
   * @param rects 塗り
   * @returns ビュー
   */
  const view = (w: number, h: number, rects: Paint[] = []): Canvas => {
    const c = createCanvas(w, h);
    for (const [x, y, rw, rh, color] of paint ? rects : ([[0, 0, w, h, BODY]] as Paint[])) {
      fillRect(c, x, y, rw, rh, color);
    }
    return c;
  };
  return composeFourViewSheet({
    top: view(W, L, paint?.top),
    side: view(L, H, paint?.side),
    front: view(W, H, paint?.front),
    back: view(W, H),
  });
}

/**
 * 塗りから扉を求める
 * @param paint ビューごとの塗り
 * @returns 扉
 */
const doorsOf = (paint: DoorPaint) => buildVehicleDoors(sheet(), COOK, sheet(paint));

describe('灯火マスクの扉の塗り (asset_procurement §2.4)', () => {
  it('緑は乗員用、シアンは乗客専用で、灯火の色と半透明は扉にしない', () => {
    expect(classifyDoorColor(CREW)).toBe('crew');
    expect(classifyDoorColor(PASSENGER)).toBe('passenger');
    const others: Rgba[] = [
      [255, 255, 0, 255],
      [255, 0, 0, 255],
      [0, 0, 255, 255],
      [255, 0, 255, 255],
      [0, 255, 120, 255],
      [0, 255, 0, 100],
    ];
    expect(others.map(classifyDoorColor)).toEqual(others.map(() => null));
  });

  it('側面図の塗りは左右両側の扉になり、1px 空けた塗りは別の扉になる', () => {
    const doors = doorsOf({
      side: [
        [10, 3, 8, 5, CREW],
        [19, 0, 6, 6, CREW],
      ],
    });
    // 高さは扉ごとの塗りの下端と上端（車高 12px に対する割合）
    const front = { bottom: expect.closeTo(4 / 12, 9), top: 0.75 };
    const rear = { bottom: 0.5, top: 1 };
    expect(doors).toEqual([
      { side: 1, hinge: 0.25, length: 0.2, ...front, use: 'crew' },
      { side: -1, hinge: 0.25, length: 0.2, ...front, use: 'crew' },
      { side: 1, hinge: expect.closeTo(0.025, 9), length: 0.15, ...rear, use: 'crew' },
      { side: -1, hinge: expect.closeTo(0.025, 9), length: 0.15, ...rear, use: 'crew' },
    ]);
  });

  it('上面図の扉の高さは、正面図の同じ側に同じ色で塗った範囲になる', () => {
    const doors = doorsOf({
      top: [
        [0, 32, 2, 4, CREW],
        [8, 34, 2, 4, PASSENGER],
      ],
      front: [
        [0, 3, 1, 6, CREW],
        [9, 6, 1, 6, PASSENGER],
      ],
    });
    expect(doors).toMatchObject([
      { side: 1, bottom: 0.25, top: 0.75 },
      { side: -1, bottom: 0, top: 0.5 },
    ]);
  });

  it('描画枠を固定した車両の高さは、枠の高さと持ち上げ量に合わせる', () => {
    const framed = resolveSpriteConfig('vehicles', {
      sprite: { frame: { sliceW: 14, sliceH: 44, sliceCount: 20, zOffset: 2 } },
    });
    const doors = buildVehicleDoors(sheet(), framed, sheet({ side: [[10, 3, 8, 5, CREW]] }));
    expect(doors?.[0]).toMatchObject({ bottom: expect.closeTo(0.3, 9), top: expect.closeTo(0.55, 9) });
    expect(resolveDisplayHeight(sheet(), framed)).toBeCloseTo(2);
    expect(resolveDisplayHeight(sheet(), COOK)).toBeCloseTo(1.2);
    expect(resolveDisplayHeight(sheet(), { ...COOK, display: { heightMeters: 3 } })).toBe(3);
  });

  it('上面図の塗りは塗った側だけの扉になる（前方が下、左が車体の右側）', () => {
    const doors = doorsOf({
      top: [
        [0, 32, 2, 4, CREW],
        [8, 34, 2, 4, PASSENGER],
        [8, 10, 2, 6, PASSENGER],
      ],
    });
    // 先頭は、より前に乗客用の扉があっても運転席の扉
    expect(doors).toEqual([
      { side: 1, hinge: 0.4, length: 0.1, use: 'crew' },
      { side: -1, hinge: 0.45, length: 0.1, use: 'passenger' },
      { side: -1, hinge: expect.closeTo(-0.1, 9), length: 0.15, use: 'passenger' },
    ]);
  });

  it('6 枚まで塗れる。塗りが無ければ null、枚数が範囲外・運転席が無いときはエラー', () => {
    /**
     * 側面図に扉を等間隔で並べる
     * @param n 枚数
     * @returns 塗り
     */
    const row = (n: number): Paint[] => Array.from({ length: n }, (_, i) => [4 + i * 6, 3, 5, 5, CREW]);
    expect(doorsOf({ side: row(3) })).toHaveLength(6);
    expect(() => doorsOf({ side: row(4) })).toThrow('2〜6 枚');
    expect(() => doorsOf({ top: [[0, 30, 2, 4, CREW]] })).toThrow('2〜6 枚');
    expect(() => doorsOf({ side: [[4, 3, 5, 5, PASSENGER]] })).toThrow('運転席');
    expect(doorsOf({})).toBeNull();
    expect(buildVehicleDoors(sheet(), COOK, null)).toBeNull();
  });

  it('集約したゲームパラメータに、全長を掛けた位置 [m] で入る。塗りの誤りは車両名付きで知らせる', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'doors-'));
    const dir = path.join(root, 'vehicles', 'box');
    fs.mkdirSync(dir, { recursive: true });
    fs.mkdirSync(path.join(root, 'config'));
    for (const name of ['game', 'npc']) fs.writeFileSync(path.join(root, 'config', `${name}.json`), '{}');
    fs.writeFileSync(path.join(dir, 'box.json'), JSON.stringify({ spec: { lengthMeters: 4 } }));
    writePng(path.join(dir, 'box_4view.png'), sheet());
    const mask = path.join(dir, 'box_lights.png');
    writePng(mask, sheet({ side: [[10, 3, 8, 5, CREW]] }));
    expect(aggregateGameData(root).vehicles.box.doors).toEqual(['right 1 0.8 0.4 0.9 crew', 'left 1 0.8 0.4 0.9 crew']);
    // 高さを塗っていない扉は、下端・上端を省く
    writePng(
      mask,
      sheet({
        top: [
          [0, 32, 2, 4, CREW],
          [8, 32, 2, 4, CREW],
        ],
      }),
    );
    expect(aggregateGameData(root).vehicles.box.doors).toEqual(['right 1.6 0.4 crew', 'left 1.6 0.4 crew']);
    writePng(mask, sheet({ side: [[10, 3, 8, 5, PASSENGER]] }));
    expect(() => aggregateGameData(root)).toThrow('vehicles/box: 右側に乗員用の扉');
    fs.rmSync(root, { recursive: true });
  });
});

/** 4 ドア車（運転席・助手席・右後席・左後席） */
const FOUR: VehicleDoor[] = [
  { ...DEFAULT_DOOR_HEIGHTS, side: 1, hingeX: 1, length: 1, use: 'crew' },
  { ...DEFAULT_DOOR_HEIGHTS, side: -1, hingeX: 1, length: 1, use: 'crew' },
  { ...DEFAULT_DOOR_HEIGHTS, side: 1, hingeX: -0.2, length: 0.8, use: 'crew' },
  { ...DEFAULT_DOOR_HEIGHTS, side: -1, hingeX: -0.2, length: 0.8, use: 'crew' },
];
/** バス（運転席・左の前扉・左の中扉） */
const BUS: VehicleDoor[] = [
  { ...DEFAULT_DOOR_HEIGHTS, side: 1, hingeX: 4.9, length: 0.9, use: 'crew' },
  { ...DEFAULT_DOOR_HEIGHTS, side: -1, hingeX: 4.5, length: 0.9, use: 'passenger' },
  { ...DEFAULT_DOOR_HEIGHTS, side: -1, hingeX: 0.3, length: 0.9, use: 'passenger' },
];

describe('使う扉の順番 (player_controls §5.5)', () => {
  it.each([
    ['運転者は運転席、塞がれていれば助手席', FOUR, { asPassenger: false }, [0, 1]],
    ['助手席から乗った運転者は助手席から降りる', FOUR, { asPassenger: false, last: 1 }, [1, 0]],
    ['乗客は左の後席から。運転席は最後', FOUR, { asPassenger: true }, [3, 1, 2, 0]],
    ['右から乗る乗客は右の後席から', FOUR, { asPassenger: true, side: 1 }, [2, 0, 3, 1]],
    ['右の後席に乗った乗客は右の後席から降りる', FOUR, { asPassenger: true, last: 2 }, [2, 0, 3, 1]],
    ['バスの運転者は、右が塞がれていれば左の前扉', BUS, { asPassenger: false }, [0, 1]],
    ['バスの乗客は乗客用の扉だけを前から使う', BUS, { asPassenger: true }, [1, 2]],
    ['中扉から乗った乗客は中扉から降りる', BUS, { asPassenger: true, side: -1, last: 2 }, [2, 1]],
  ] as const)('%s', (_label, doors, want, expected) => {
    expect(orderVehicleDoors(doors, want)).toEqual(expected);
  });

  it('扉の指定が無い車両は、寸法から左右 1 枚ずつ決める', () => {
    const doors = resolveVehicleDoors({ lengthMeters: 10, widthMeters: 3 });
    expect(doors.map((d) => d.side)).toEqual([1, -1]);
    expect(doors[0]).toMatchObject({ hingeX: 3.1, length: 1.4 });
    expect(resolveVehicleDoors({ lengthMeters: 10, widthMeters: 3, doors: BUS })).toBe(BUS);
  });

  it('開いている扉の側は、右が 1 枚でもあれば右', () => {
    expect([0, 0b0001, 0b1000, 0b1100].map((bits) => openDoorSide(FOUR, bits))).toEqual([1, 1, -1, 1]);
  });
});

describe('乗った扉から降りる (player_controls §5.5)', () => {
  /**
   * 車 1 台と人 1 人のワールド
   * @param category 車種
   * @returns ワールド・車・人
   */
  function setup(category: VehicleCategory): { world: BoardingWorld; car: VehicleActor; actor: PlayerActor } {
    const car = createVehicleActor(category, 'car', undefined, 50, 50, 0);
    const half = VEHICLES[category].widthMeters / 2;
    const actor = new PlayerActor({ id: 'p', name: 'P', isBot: false, colorIndex: 0, x: 50, y: 50 - half - 0.6 });
    const world = {
      vehicles: new Map([[car.id, car]]),
      isPointBlocked: vi.fn(() => false),
      getGroundElevationAt: vi.fn(() => 0),
    } as unknown as BoardingWorld;
    return { world, car, actor };
  }

  /**
   * 右側を塞いで助手席から乗り、塞ぎを外して降りる
   * @param opts 始め方
   * @param category 車種
   * @returns 乗った扉・降りた扉
   */
  function enterAndExit(category: VehicleCategory, opts: BoardingOptions): { inDoor?: number; outDoor?: number } {
    const { world, car, actor } = setup(category);
    vi.mocked(world.isPointBlocked).mockImplementation((_x, y) => y > 50);
    beginEnter(world, actor, car, opts);
    const inDoor = actor.boarding?.door;
    runBoarding(world, actor);
    vi.mocked(world.isPointBlocked).mockReturnValue(false);
    beginExit(world, actor, car, opts);
    return { inDoor, outDoor: actor.boarding?.door };
  }

  it('助手席から乗った運転者は、運転席側が空いていても助手席から降りる', () => {
    const { inDoor, outDoor } = enterAndExit('taxi', {});
    expect(VEHICLES.taxi.doors?.[inDoor ?? -1]).toMatchObject({ side: -1 });
    expect(outDoor).toBe(inDoor);
  });

  it('乗った扉の外が塞がれているときだけ、他の扉から降りる', () => {
    const { world, car, actor } = setup('taxi');
    actor.usedDoor = { vehicleId: car.id, door: 1 };
    vi.mocked(world.isPointBlocked).mockImplementation((_x, y) => y < 50);
    beginExit(world, actor, car);
    expect(actor.boarding?.door).toBe(0);
  });

  it('乗客は、乗り込んだ扉から降りる（降りる人が作り直されても同じ）', () => {
    const { world, car, actor } = setup('bus');
    const opts = { asPassenger: true, side: -1 } as const;
    beginEnter(world, actor, car, opts);
    const door = actor.boarding?.door ?? -1;
    expect(VEHICLES.bus.doors?.[door]).toMatchObject({ side: -1, use: 'passenger' });
    runBoarding(world, actor);
    expect(car.openDoors).toBe(1 << door);
    const alighting = setup('bus').actor;
    beginExit(world, alighting, car, opts);
    expect(alighting.boarding?.door).toBe(door);
  });

  it('扉の外の立ち位置は、塗った扉の位置に付いて回る', () => {
    const { car } = setup('bus');
    const door = VEHICLES.bus.doors?.[0];
    const stand = doorExitPoint(car, 1);
    expect(stand.x - 50).toBeLessThan(door?.hingeX ?? 0);
    expect(stand.x - 50).toBeGreaterThan((door?.hingeX ?? 0) - (door?.length ?? 0) - 0.1);
  });
});

describe('車両ごとの扉のデータ', () => {
  it('生成データの表記から扉の配置へ戻し、形式の誤りは車両名付きで知らせる', () => {
    /**
     * 扉だけを変えた車両を読み込む
     * @param doors 扉の表記
     * @returns 扉の配置
     */
    const parse = (doors: unknown) => parseVehicleSpecs({ taxi: { colorHex: '#ffffff', doors } }).taxi.doors;
    expect(parse(['right 2.1 0.8 0.9 2 crew', 'left -0.5 1 passenger'])).toEqual([
      { side: 1, hingeX: 2.1, length: 0.8, bottom: 0.9, top: 2, use: 'crew' },
      { side: -1, hingeX: -0.5, length: 1, ...DEFAULT_DOOR_HEIGHTS, use: 'passenger' },
    ]);
    expect(() => parse(['up 1 1 crew'])).toThrow('vehicles/taxi: doors の形式');
    expect(() => parse(['right 1 1 0.5 crew'])).toThrow('vehicles/taxi: doors の形式');
    expect(() => parse('right 1 1 crew')).toThrow('vehicles/taxi: doors は配列');
  });

  const withDoors = Object.values(VEHICLES).filter((v) => v.doors);

  it.each(withDoors.map((v) => [v.category, v] as const))('%s の扉は車体の中に収まり、先頭が運転席', (_id, v) => {
    const doors = resolveVehicleDoors(v);
    expect(doors.length).toBeGreaterThanOrEqual(2);
    expect(doors.length).toBeLessThanOrEqual(6);
    expect(doors[0]).toMatchObject({ side: 1, use: 'crew' });
    for (const d of doors) {
      expect(d.hingeX).toBeLessThan(v.lengthMeters / 2);
      expect(d.hingeX - d.length).toBeGreaterThan(-v.lengthMeters / 2);
      expect(d.length).toBeGreaterThan(0.5);
      expect(d.bottom).toBeGreaterThan(0);
      expect(d.top - d.bottom).toBeGreaterThan(0.5);
    }
  });

  it('タクシーは 4 枚、バスは運転席と左の乗客用 2 枚', () => {
    expect(VEHICLES.taxi.doors).toHaveLength(4);
    expect(VEHICLES.bus.doors?.map((d) => [d.side, d.use])).toEqual([
      [1, 'crew'],
      [-1, 'passenger'],
      [-1, 'passenger'],
    ]);
  });
});
