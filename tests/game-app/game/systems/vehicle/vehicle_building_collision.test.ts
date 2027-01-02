import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BarrierZones } from '../../../../../src/domain/road/barrierZones';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';

// 近傍判定（ブロードフェーズ）が遠い車両・アクターの詳細判定を省くことを観測するため、OBB 接触判定を実装のまま監視する
vi.mock('../../../../../src/game-app/game/systems/vehicle/VehicleObbGeometry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../../../src/game-app/game/systems/vehicle/VehicleObbGeometry')>();
  return { ...actual, computeVehicleObbContact: vi.fn(actual.computeVehicleObbContact) };
});

// 期待値は車体 1.9m × 4.3m（標準セダン寸法）で検算した幾何値のため、車種データの寸法調整に
// 左右されないよう、このファイルではフィクスチャ車両（taxi）の車幅・車長を固定する
vi.mock('../../../../../src/game-app/game/constants', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../../../src/game-app/game/constants')>();
  const taxi = { ...actual.VEHICLES.taxi, widthMeters: 1.9, lengthMeters: 4.3 };
  return { ...actual, VEHICLES: { ...actual.VEHICLES, taxi } };
});

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュールの
// VehicleBuildingCollision を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ず監視付きの OBB 接触判定に結びつける。
vi.resetModules();
const { computeVehicleObbContact } = await import('../../../../../src/game-app/game/systems/vehicle/VehicleObbGeometry');
const { createColliderFixture, makeColliderVehicle } = await import('../../../../helpers/game/vehicleBuildingColliderFixture');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

const contactSpy = vi.mocked(computeVehicleObbContact);
const SEDAN = VEHICLES.taxi;
/** sedan の近傍判定半径（アクター半径を除く） */
const SEDAN_REACH = (SEDAN.lengthMeters + SEDAN.widthMeters) * 0.5;

/**
 * 指定行のタイルキー（"tx,ty"）を列挙する。
 * @param ty 行のタイルY
 * @param from 先頭タイルX
 * @param to 末尾タイルX（含む）
 * @returns タイルキー配列
 */
function tileRow(ty: number, from: number, to: number): string[] {
  const keys: string[] = [];
  for (let tx = from; tx <= to; tx++) keys.push(`${tx},${ty}`);
  return keys;
}

/**
 * 上側（+Y）に建物タイルの壁が横一列に並ぶフィクスチャで車両の建物衝突を解決する。
 * @param over 車両の初期状態
 * @returns 解決後の車両とフィクスチャ
 */
function resolveAgainstNorthWall(over: Partial<VehicleActor>) {
  const wall = tileRow(1, -1, 4);
  const v = makeColliderVehicle(over);
  const f = createColliderFixture({ blockedTiles: wall, buildingTiles: wall });
  f.collider.resolveVehicleBuildingCollisions(v);
  return { v, ...f };
}

/** 菱形（45° 回転正方形）の凸多角形建物 */
const DIAMOND = {
  minX: 6,
  maxX: 14,
  minY: 0,
  maxY: 8,
  polygon: [
    [10, 0],
    [14, 4],
    [10, 8],
    [6, 4],
  ] as ReadonlyArray<readonly [number, number]>,
};

beforeEach(() => {
  contactSpy.mockClear();
});

describe('VehicleBuildingCollider: プレイ可能境界クランプ', () => {
  const bounds = { hasBorder: true, minX: 0, maxX: 100, minY: 0, maxY: 100 };
  const pad = SEDAN.widthMeters * 0.5;

  /**
   * プレイヤー運転中の車両を境界クランプする。
   * @param over 車両の初期状態
   * @returns クランプ後の車両
   */
  function clamp(over: Partial<VehicleActor>): VehicleActor {
    const v = makeColliderVehicle({ driverId: 'p1', ...over });
    createColliderFixture({ playableBounds: bounds, playerIds: ['p1'] }).collider.clampPlayerVehicleToBounds(v);
    return v;
  }

  it('境界の外へ出た車両は車幅の半分だけ内側へ戻し、外向きの速度だけを打ち消す', () => {
    const low = clamp({ x: -5, y: -5, vx: -3, vy: 2 });
    expect([low.x, low.y, low.vx, low.vy]).toEqual([bounds.minX + pad, bounds.minY + pad, 0, 2]);
    const high = clamp({ x: 200, y: 200, vx: 4, vy: -2 });
    expect([high.x, high.y, high.vx, high.vy]).toEqual([bounds.maxX - pad, bounds.maxY - pad, 0, -2]);
    const inwardLow = clamp({ x: -5, y: 50, vx: 2 });
    expect([inwardLow.x, inwardLow.vx]).toEqual([bounds.minX + pad, 2]);
  });

  it('立入禁止の柵の内側へ入った車両は、柵の外へ押し戻して柵へ向かう速度だけを消す', () => {
    const pads: number[] = [];
    const barriers: BarrierZones = {
      lines: [],
      /** @returns 使わない */
      blocks: () => true,
      /** @inheritdoc */
      pushOut: (_x, _y, radius) => {
        pads.push(radius);
        return { x: 9, y: 50, nx: -1, ny: 0 };
      },
    };
    const f = createColliderFixture({ playerIds: ['p1'], barriers });
    const v = makeColliderVehicle({ driverId: 'p1', x: 11, y: 50, vx: 5, vy: 3 });
    f.collider.clampPlayerVehicleToBounds(v);
    expect([v.x, v.y, v.vx, v.vy, pads]).toEqual([9, 50, 0, 3, [pad]]);
    const leaving = makeColliderVehicle({ driverId: 'p1', x: 11, y: 50, vx: -5 });
    f.collider.clampPlayerVehicleToBounds(leaving);
    expect(leaving.vx).toBe(-5);
  });

  it('ちょうど境界上の車両は速度を保つ', () => {
    const v = clamp({ x: bounds.minX + pad, y: bounds.maxY - pad, vx: -3, vy: 4 });
    expect([v.x, v.y, v.vx, v.vy]).toEqual([bounds.minX + pad, bounds.maxY - pad, -3, 4]);
  });

  it('NPC・無人・未登録の運転者や境界無しのマップではクランプしない', () => {
    const outside = { x: -5, y: -5, vx: -3, vy: -3 };
    const npc = makeColliderVehicle({ ...outside, driverId: 'p1', isNpc: true });
    const nobody = makeColliderVehicle({ ...outside });
    const stranger = makeColliderVehicle({ ...outside, driverId: 'p9' });
    const f = createColliderFixture({ playableBounds: bounds, playerIds: ['p1'] });
    for (const v of [npc, nobody, stranger]) f.collider.clampPlayerVehicleToBounds(v);
    const borderless = makeColliderVehicle({ ...outside, driverId: 'p1' });
    createColliderFixture({
      playableBounds: { ...bounds, hasBorder: false },
      playerIds: ['p1'],
    }).collider.clampPlayerVehicleToBounds(borderless);
    for (const v of [npc, nobody, stranger, borderless]) expect([v.x, v.y, v.vx, v.vy]).toEqual([-5, -5, -3, -3]);
  });
});

describe('VehicleBuildingCollider: アクターの車外押し出し', () => {
  const RADIUS = 0.5;
  /** 車両右前角の斜め外側（OBB 表面から各軸 0.1m） */
  const CORNER = { x: SEDAN.lengthMeters * 0.5 + 0.1, y: SEDAN.widthMeters * 0.5 + 0.1 };

  /**
   * 原点・東向き sedan の右前角へ斜めにめり込んだアクターを押し出す。
   * @param pointBlocked 壁判定
   * @returns 押し出し後のアクター、押し出し候補座標、フィクスチャ
   */
  function pushFromCorner(pointBlocked?: (x: number, y: number) => boolean) {
    const car = makeColliderVehicle();
    const contact = computeVehicleObbContact(CORNER.x, CORNER.y, RADIUS, car);
    const cand = { x: CORNER.x + contact.nx * contact.penetration, y: CORNER.y + contact.ny * contact.penetration };
    const f = createColliderFixture({ vehicles: [car], pointBlocked });
    const actor = { ...CORNER };
    f.collider.resolveActorVehicleBlocking(actor, RADIUS);
    return { actor, cand, f };
  }

  it('壁が無ければ角から斜め外向きへ貫通量だけ押し出す', () => {
    const { actor, cand, f } = pushFromCorner();
    expect(cand.x).toBeGreaterThan(CORNER.x);
    expect(cand.y).toBeGreaterThan(CORNER.y);
    expect(actor).toEqual(cand);
    expect(f.log.pointQueries).toEqual([{ ...cand, radius: RADIUS }]);
  });

  it('押し出し先が壁なら軸ごとに空いている方向だけ動かす', () => {
    const { cand } = pushFromCorner();
    const onlyDiagonal = pushFromCorner((x, y) => x === cand.x && y === cand.y);
    expect(onlyDiagonal.actor).toEqual({ x: cand.x, y: CORNER.y });
    const xWall = pushFromCorner((x) => x === cand.x);
    expect(xWall.actor).toEqual({ x: CORNER.x, y: cand.y });
    const allWalls = pushFromCorner(() => true);
    expect(allWalls.actor).toEqual(CORNER);
  });

  it('接触していなければ壁判定もせず動かさない', () => {
    const car = makeColliderVehicle();
    const f = createColliderFixture({ vehicles: [car] });
    const actor = { x: SEDAN.lengthMeters * 0.5 + 0.6, y: 0 };
    f.collider.resolveActorVehicleBlocking(actor, RADIUS);
    expect(actor).toEqual({ x: SEDAN.lengthMeters * 0.5 + 0.6, y: 0 });
    expect(f.log.pointQueries).toEqual([]);
    expect(contactSpy).toHaveBeenCalledTimes(1);
  });

  it('車体の真横から入り込んだアクターは Y 方向へ押し出す', () => {
    const car = makeColliderVehicle();
    const f = createColliderFixture({ vehicles: [car] });
    const actor = { x: 0, y: SEDAN.widthMeters * 0.5 + 0.2 };
    f.collider.resolveActorVehicleBlocking(actor, RADIUS);
    expect(actor.x).toBe(0);
    expect(actor.y).toBeCloseTo(SEDAN.widthMeters * 0.5 + RADIUS, 9);
  });

  it('列車は押し出しの対象外', () => {
    const train = makeColliderVehicle({ category: 'train' });
    const f = createColliderFixture({ vehicles: [train] });
    const actor = { x: 1, y: 0.5 };
    f.collider.resolveActorVehicleBlocking(actor, RADIUS);
    expect(actor).toEqual({ x: 1, y: 0.5 });
  });

  it('車両の屋根より 0.1m 低い高さ以上のアクターは押し出さない', () => {
    const car = makeColliderVehicle();
    const f = createColliderFixture({ vehicles: [car] });
    const onRoof = { x: 1, y: 0.5 };
    f.collider.resolveActorVehicleBlocking(onRoof, RADIUS, SEDAN.heightMeters - 0.1);
    expect(onRoof).toEqual({ x: 1, y: 0.5 });
    const nearRoof = { x: 1, y: 0.5 };
    f.collider.resolveActorVehicleBlocking(nearRoof, RADIUS, SEDAN.heightMeters - 0.05);
    expect(nearRoof).toEqual({ x: 1, y: 0.5 });
    const belowRoof = { x: 1, y: 0.5 };
    f.collider.resolveActorVehicleBlocking(belowRoof, RADIUS, SEDAN.heightMeters - 0.2);
    expect(belowRoof).not.toEqual({ x: 1, y: 0.5 });
  });

  it('大きな半径のアクターは近傍判定半径にアクター半径を足した範囲まで判定する', () => {
    const car = makeColliderVehicle();
    const f = createColliderFixture({ vehicles: [car] });
    const actor = { x: SEDAN_REACH - 0.5, y: 0 };
    f.collider.resolveActorVehicleBlocking(actor, 2);
    expect(actor.x).toBeCloseTo(SEDAN.lengthMeters * 0.5 + 2, 9);
  });

  it('近傍判定半径の外にいるアクターは詳細判定を行わない（境界上は判定する）', () => {
    const car = makeColliderVehicle();
    const f = createColliderFixture({ vehicles: [car] });
    const bound = SEDAN_REACH + RADIUS;
    f.collider.resolveActorVehicleBlocking({ x: bound + 0.01, y: 0 }, RADIUS);
    f.collider.resolveActorVehicleBlocking({ x: 0, y: bound + 0.01 }, RADIUS);
    f.collider.resolveActorVehicleBlocking({ x: -bound - 0.01, y: bound + 0.01 }, RADIUS);
    expect(contactSpy).not.toHaveBeenCalled();
    f.collider.resolveActorVehicleBlocking({ x: bound, y: 0 }, RADIUS);
    f.collider.resolveActorVehicleBlocking({ x: 0, y: -bound }, RADIUS);
    expect(contactSpy).toHaveBeenCalledTimes(2);
  });
});

describe('VehicleBuildingCollider: X ソート済みアクターの一括押し出し', () => {
  /**
   * X 昇順のアクター配列を作る。
   * @param specs 各アクターの座標・半径
   * @returns ソート済みアクター配列
   */
  function sorted(specs: Array<{ x: number; y?: number; radius?: number }>) {
    return specs
      .map((s) => ({ ref: { x: s.x, y: s.y ?? 0 }, radius: s.radius ?? 0.5, z: 0 }))
      .sort((a, b) => a.ref.x - b.ref.x);
  }

  it('車両ごとに X 範囲内のアクターだけを詳細判定し、範囲外は二分探索で飛ばす', () => {
    const car = makeColliderVehicle();
    const f = createColliderFixture({ vehicles: [car] });
    const bound = SEDAN_REACH + 0.5;
    const xs = [-50, -40, -30, -20, -10, -bound - 0.01, -bound, -1, 0.5, bound, bound + 0.01, 10, 20, 30];
    const actors = sorted(xs.map((x) => ({ x, y: 3 })));
    f.collider.resolveSortedActorsVehicleBlocking(actors);
    const checkedXs = contactSpy.mock.calls.map((c) => c[0]);
    expect(checkedXs).toEqual([-bound, -1, 0.5, bound]);
  });

  it('Y 方向に近傍判定半径より離れたアクターは詳細判定しない（境界上は判定する）', () => {
    const car = makeColliderVehicle();
    const f = createColliderFixture({ vehicles: [car] });
    const bound = SEDAN_REACH + 0.5;
    f.collider.resolveSortedActorsVehicleBlocking(
      sorted([
        { x: -1, y: bound + 0.01 },
        { x: 0, y: -bound },
        { x: 1, y: -bound - 0.01 },
      ]),
    );
    expect(contactSpy.mock.calls.map((c) => [c[0], c[1]])).toEqual([[0, -bound]]);
  });

  it('最大のアクター半径で近傍範囲を広げ、めり込んだ大きなアクターを押し出す', () => {
    const car = makeColliderVehicle({ x: 20 });
    const f = createColliderFixture({ vehicles: [car] });
    const big = { x: 20 + SEDAN_REACH + 1, radius: 2 };
    const actors = sorted([big, { x: 0, radius: 0.3 }]);
    f.collider.resolveSortedActorsVehicleBlocking(actors);
    expect(actors[1].ref.x).toBeCloseTo(20 + SEDAN.lengthMeters * 0.5 + 2, 9);
  });

  it('最大半径は先頭以外のアクターからも拾う', () => {
    const car = makeColliderVehicle({ x: 20 });
    const f = createColliderFixture({ vehicles: [car] });
    const actors = sorted([
      { x: 0, radius: 0.3 },
      { x: 20 + SEDAN_REACH + 1, radius: 2 },
      { x: 40, radius: 0.3 },
    ]);
    f.collider.resolveSortedActorsVehicleBlocking(actors);
    expect(actors[1].ref.x).toBeCloseTo(20 + SEDAN.lengthMeters * 0.5 + 2, 9);
  });

  it('近傍範囲の X 端の判定には車長と車幅の和の半分を使う', () => {
    const car = makeColliderVehicle({ x: 0 });
    const f = createColliderFixture({ vehicles: [car] });
    const bound = SEDAN_REACH + 0.5;
    f.collider.resolveSortedActorsVehicleBlocking(sorted([{ x: -bound - 0.01 }, { x: bound + 0.01 }]));
    expect(contactSpy).not.toHaveBeenCalled();
  });

  it('X 範囲の外にあるアクターは Y 座標すら参照しない（二分探索で左側を飛ばし、右端で打ち切る）', () => {
    const car = makeColliderVehicle({ x: 0 });
    const f = createColliderFixture({ vehicles: [car] });
    const bound = SEDAN_REACH + 0.5;
    const yReads = new Map<number, number>();
    /**
     * Y 座標の参照回数を数えるアクターを作る。
     * @param x アクターのX座標
     * @returns ソート済み配列の要素
     */
    const watched = (x: number) => {
      const ref = {
        x,
        /** @returns Y座標（参照回数を記録する） */
        get y(): number {
          yReads.set(x, (yReads.get(x) ?? 0) + 1);
          return 3;
        },
      };
      return { ref, radius: 0.5, z: 0 };
    };
    const xs = [-40, -30, -20, -10, -bound - 0.01, 0.5, bound + 0.01, 10, 20];
    f.collider.resolveSortedActorsVehicleBlocking(xs.map(watched));
    expect([...yReads.keys()]).toEqual([0.5]);
  });

  it('列車と空のアクター配列では何もしない', () => {
    const train = makeColliderVehicle({ category: 'train' });
    const f = createColliderFixture({ vehicles: [train] });
    const actors = sorted([{ x: 1, y: 0.5 }]);
    f.collider.resolveSortedActorsVehicleBlocking(actors);
    f.collider.resolveSortedActorsVehicleBlocking([]);
    expect(actors[0].ref).toEqual({ x: 1, y: 0.5 });
    expect(contactSpy).not.toHaveBeenCalled();
  });
});

describe('VehicleBuildingCollider: 建物タイルとの SAT 衝突解決', () => {
  it('正面から壁へ突っ込んだ車両は貫通量+1mm 押し戻し、1.3 倍の反発・火花・前部損傷を受ける', () => {
    const v = makeColliderVehicle({ x: 6, y: 2, vx: 10 });
    const f = createColliderFixture({ blockedTiles: ['2,0'] });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(5.849, 9);
    expect([v.y, v.vx, v.vy, v.angle, v.hp, v.damageMask, v.hitFlashTimer]).toEqual([2, -3, 0, 0, 100, 2, 0.05]);
    expect(f.recentSparks).toHaveLength(1);
    const spark = f.recentSparks[0];
    expect(spark).toMatchObject({
      y: 2,
      vx: -5,
      vy: 0,
      paintHex: SEDAN.colorHex,
      kind: 'scrape_spark',
      impact: 10,
      z: 0,
    });
    expect(spark.x).toBeCloseTo(7.999, 9);
  });

  it('車体の AABB が覆うタイルだけを車体の高さ・位置・最大半幅で問い合わせる', () => {
    const v = makeColliderVehicle({ x: 6, y: 4.5, z: 1.25 });
    const f = createColliderFixture();
    f.collider.resolveVehicleBuildingCollisions(v);
    const tiles = f.log.tileQueries.map((q) => `${q.tx},${q.ty}`);
    expect(tiles).toEqual(['0,0', '1,0', '2,0', '0,1', '1,1', '2,1']);
    for (const q of f.log.tileQueries) {
      expect([q.z, q.x, q.y]).toEqual([1.25, 6, 4.5]);
      expect(q.radius).toBeCloseTo(SEDAN.lengthMeters * 0.5, 9);
    }
    expect(f.log.boxQueries).toHaveLength(1);
    const box = f.log.boxQueries[0];
    expect(box.minX).toBeCloseTo(3.85, 9);
    expect(box.maxX).toBeCloseTo(8.15, 9);
    expect(box.minY).toBeCloseTo(3.55, 9);
    expect(box.maxY).toBeCloseTo(5.45, 9);
    expect(box.z).toBe(1.25);
  });

  it('回転した車体は回転後の AABB で問い合わせる', () => {
    const v = makeColliderVehicle({ x: 6, y: 2.657, angle: 0.3 });
    const f = createColliderFixture();
    f.collider.resolveVehicleBuildingCollisions(v);
    const box = f.log.boxQueries[0];
    expect(box.minX).toBeCloseTo(3.6652823520516744, 9);
    expect(box.maxX).toBeCloseTo(8.334717647948326, 9);
    expect(box.minY).toBeCloseTo(1.1140618910087943, 9);
    expect(box.maxY).toBeCloseTo(4.199938108991206, 9);
    expect(f.log.tileQueries[0].radius).toBeCloseTo(2.3347176479483256, 9);
  });

  it('隣も建物の内部エッジ方向へは押し出さず、外壁側へ押し出す', () => {
    const seam = ['0,0', '0,1'];
    const v = makeColliderVehicle({ x: -1.15, y: 4, vx: 5 });
    const f = createColliderFixture({ blockedTiles: seam, buildingTiles: seam });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(-2.151, 9);
    expect(v.y).toBe(4);
  });

  it('同じ配置でも隣が建物でなければ最初に浅い Y 方向へ押し出す', () => {
    const v = makeColliderVehicle({ x: -1.15, y: 4 });
    const f = createColliderFixture({ blockedTiles: ['0,0', '0,1'] });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(-2.151, 9);
    expect(v.y).toBeCloseTo(4.951, 9);
  });

  it.each([
    {
      label: '隣が建物でも、この高さで塞がれていないタイル側で分離していれば押し出さない',
      at: { x: 10, y: 6.5 },
      buildingTiles: ['2,0', '2,1'],
    },
    { label: '四方を建物に囲まれた内部タイルとの重なりでは押し出さない', at: { x: 10, y: 2 }, buildingTiles: ['*'] },
  ])('$label', ({ at, buildingTiles }) => {
    const v = makeColliderVehicle(at);
    const f = createColliderFixture({ blockedTiles: ['2,0'], buildingTiles });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect([v.x, v.y]).toEqual([at.x, at.y]);
  });

  it('1e-4 以下のわずかな重なりは解決しない', () => {
    const v = makeColliderVehicle({ x: 8 - SEDAN.lengthMeters * 0.5 + 5e-5, y: 2, vx: 4 });
    const x0 = v.x;
    const f = createColliderFixture({ blockedTiles: ['2,0'] });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect([v.x, v.vx]).toEqual([x0, 4]);
  });

  it('壁から離れる向きに動いている車両は押し戻すだけで速度・向きを変えない', () => {
    const v = makeColliderVehicle({ x: 6, y: 2, vx: -5, vy: 1 });
    const f = createColliderFixture({ blockedTiles: ['2,0'] });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(5.849, 9);
    expect([v.vx, v.vy, v.damageMask]).toEqual([-5, 1, 0]);
    expect(f.recentSparks).toEqual([]);
  });

  it('静止した斜め向きの車両は押し戻されても向きを変えない', () => {
    const { v } = resolveAgainstNorthWall({ x: 6, y: 2.657, angle: 0.3 });
    expect(v.y).toBeCloseTo(2.4560618910087944, 9);
    expect([v.x, v.angle, v.vx, v.vy]).toEqual([6, 0.3, 0, 0]);
  });
});

describe('VehicleBuildingCollider: 壁沿いの姿勢誘導と擦過エフェクト', () => {
  it('斜めに壁へ当たると外壁の法線方向だけ押し戻し、進行方向側の接線へ 15% 向きを寄せる', () => {
    const { v, recentSparks } = resolveAgainstNorthWall({ x: 6, y: 2.657, angle: 0.3, vx: 8, vy: 5 });
    expect(v.x).toBe(6);
    expect(v.y).toBeCloseTo(2.4560618910087944, 9);
    expect(v.angle).toBeCloseTo(0.255, 12);
    expect([v.vx, v.vy, v.damageMask]).toEqual([8, -1.5, 2]);
    expect(recentSparks).toHaveLength(1);
    expect(recentSparks[0]).toMatchObject({ x: 6, vx: 4, vy: -2.5, impact: 5 });
    expect(recentSparks[0].y).toBeCloseTo(3.999, 9);
  });

  it('向きの補正は 1 回あたり 0.08rad に制限する', () => {
    const { v, recentSparks } = resolveAgainstNorthWall({ x: 6, y: 2.2, angle: 1.0, vx: 6, vy: 8 });
    expect(v.angle).toBeCloseTo(0.92, 12);
    expect(v.y).toBeCloseTo(1.6765501920882904, 9);
    expect(v.vy).toBeCloseTo(-2.4, 9);
    expect(recentSparks[0]).toMatchObject({ x: 6, vx: 3, vy: -4, impact: 8 });
  });

  it('負の向きへの補正も 0.08rad に制限する', () => {
    const { v } = resolveAgainstNorthWall({ x: 6, y: 2.2, angle: Math.PI - 1.0, vx: -6, vy: 8 });
    expect(v.angle).toBeCloseTo(Math.PI - 0.92, 12);
  });

  it('低速時は速度ではなく車体の向きを基準に接線方向を選ぶ', () => {
    const { v } = resolveAgainstNorthWall({ x: 6, y: 2.657, angle: 0.3, vx: -0.3, vy: 0.3 });
    expect(v.angle).toBeCloseTo(0.255, 12);
    expect(v.vx).toBeCloseTo(-0.3, 12);
    expect(v.vy).toBeCloseTo(-0.09, 12);
  });

  it('十分な速度があれば速度方向の接線を選び、車体の向きと逆なら向きを変えない', () => {
    const { v, recentSparks } = resolveAgainstNorthWall({ x: 6, y: 2.657, angle: 0.3, vx: -3, vy: 3 });
    expect([v.angle, v.vx]).toEqual([0.3, -3]);
    expect(v.vy).toBeCloseTo(-0.9, 12);
    // 法線衝撃速度がちょうど 3m/s では火花・損傷を出さない
    expect(recentSparks).toEqual([]);
    expect(v.damageMask).toBe(0);
  });

  it('角に斜めに当たると最も強い衝撃の接触点で火花を出す', () => {
    const corner = ['2,0', '2,1', '1,1', '0,1', '2,-1'];
    const v = makeColliderVehicle({ x: 6.2, y: 3.3, angle: 0.5, vx: 9, vy: 7 });
    const f = createColliderFixture({ blockedTiles: corner, buildingTiles: corner });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(5.656743230261705, 9);
    expect(v.y).toBeCloseTo(2.1345316582051095, 9);
    expect(v.angle).toBeCloseTo(0.425, 12);
    expect(v.vx).toBeCloseTo(-2.7, 9);
    expect(v.vy).toBeCloseTo(-2.1, 9);
    expect(v.damageMask).toBe(1);
    expect(f.recentSparks).toHaveLength(1);
    const spark = f.recentSparks[0];
    expect(spark.x).toBeCloseTo(7.999, 9);
    expect(spark.y).toBeCloseTo(2.1345316582051095, 9);
    expect(spark.vx).toBeCloseTo(-4.5, 9);
    expect(spark.vy).toBeCloseTo(-1.05, 9);
    expect(spark.impact).toBe(9);
  });

  it('12m/s を超える衝撃は 0.8 倍 × 車種の脆さだけ HP を減らす（ちょうど 12m/s は減らさない）', () => {
    const fast = makeColliderVehicle({
      category: 'compact',
      x: 8 - VEHICLES.compact.lengthMeters * 0.5 + 0.1,
      y: 2,
      vx: 20,
    });
    createColliderFixture({ blockedTiles: ['2,0'] }).collider.resolveVehicleBuildingCollisions(fast);
    expect(fast.hp).toBeCloseTo(100 - 20 * 0.8 * VEHICLES.compact.antiStrength, 9);
    const edge = makeColliderVehicle({
      category: 'compact',
      x: 8 - VEHICLES.compact.lengthMeters * 0.5 + 0.1,
      y: 2,
      vx: 12,
    });
    createColliderFixture({ blockedTiles: ['2,0'] }).collider.resolveVehicleBuildingCollisions(edge);
    expect(edge.hp).toBe(100);
  });

  it('エフェクト無効時は押し戻しと反発だけを行う', () => {
    const v = makeColliderVehicle({ x: 6, y: 2, vx: 20 });
    const f = createColliderFixture({ blockedTiles: ['2,0'] });
    f.collider.resolveVehicleBuildingCollisions(v, false);
    expect(v.x).toBeCloseTo(5.849, 9);
    expect([v.vx, v.hp, v.damageMask]).toEqual([-6, 100, 0]);
    expect(f.recentSparks).toEqual([]);
  });
});

describe('VehicleBuildingCollider: 建物ボックス・凸多角形', () => {
  it('凸多角形の建物は辺の法線方向へ押し出す', () => {
    const v = makeColliderVehicle({ x: 5.0, y: 4.5, angle: 0.2, vx: 6, vy: 1 });
    const f = createColliderFixture({ boxes: [DIAMOND] });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(4.349391296041926, 9);
    expect(v.y).toBeCloseTo(5.150608703958074, 9);
    expect(v.angle).toBeCloseTo(0.28, 12);
    expect(v.vx).toBeCloseTo(2.75, 9);
    expect(v.vy).toBeCloseTo(4.25, 9);
    const spark = f.recentSparks[0];
    expect(spark.x).toBeCloseTo(5.749292893218813, 9);
    expect(spark.y).toBeCloseTo(3.750707106781187, 9);
    expect(spark.vx).toBeCloseTo(0.5, 9);
    expect(spark.vy).toBeCloseTo(3, 9);
    expect(spark.impact).toBeCloseTo(3.5355339059327373, 9);
  });

  it('AABB は重なっても多角形の辺で分離していれば押し出さない', () => {
    for (const over of [
      { x: 6, y: 0.8, vx: 3 },
      { x: 6.5, y: 0.3, angle: -0.35, vx: 4, vy: -2 },
    ]) {
      const v = makeColliderVehicle(over);
      createColliderFixture({ boxes: [DIAMOND] }).collider.resolveVehicleBuildingCollisions(v);
      expect([v.x, v.y]).toEqual([over.x, over.y]);
    }
  });

  it('3 頂点の多角形（三角形）も多角形として判定する', () => {
    const v = makeColliderVehicle({ x: 7, y: 3.5 });
    const triangle = {
      minX: 8,
      maxX: 12,
      minY: 0,
      maxY: 4,
      polygon: [
        [8, 0],
        [12, 0],
        [12, 4],
      ] as ReadonlyArray<readonly [number, number]>,
    };
    createColliderFixture({ boxes: [triangle] }).collider.resolveVehicleBuildingCollisions(v);
    expect([v.x, v.y]).toEqual([7, 3.5]);
  });

  it('頂点が 3 未満の多角形は AABB として判定する', () => {
    const v = makeColliderVehicle({ x: 6, y: 2 });
    const degenerate = {
      minX: 8,
      maxX: 12,
      minY: 0,
      maxY: 4,
      polygon: [
        [8, 0],
        [12, 4],
      ] as ReadonlyArray<readonly [number, number]>,
    };
    createColliderFixture({ boxes: [degenerate] }).collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(5.849, 9);
  });

  it('多角形の重複頂点（長さ 0 の辺）は分離軸から除外する', () => {
    const v = makeColliderVehicle({ x: 5.0, y: 4.5, angle: 0.2 });
    const dup = {
      ...DIAMOND,
      polygon: [
        [10, 0],
        [14, 4],
        [14, 4],
        [10, 8],
        [6, 4],
      ] as ReadonlyArray<readonly [number, number]>,
    };
    createColliderFixture({ boxes: [dup] }).collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(4.349391296041926, 9);
    expect(v.y).toBeCloseTo(5.150608703958074, 9);
  });

  it('回転した車体と軸平行ボックスの重なりを車体の投影幅で解く', () => {
    const v = makeColliderVehicle({ x: 6.5, y: 0, angle: 0.4, vx: 5, vy: 1 });
    const f = createColliderFixture({ boxes: [{ minX: 8, maxX: 12, minY: -10, maxY: 10 }], buildingTiles: ['*'] });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(5.648771437700579, 9);
    expect(v.y).toBe(0);
    expect(v.angle).toBeCloseTo(0.48, 12);
    expect([v.vx, v.vy]).toEqual([-1.5, 1]);
    expect(f.recentSparks[0]).toMatchObject({ x: 7.999, y: 0, vx: -2.5, vy: 0.5, impact: 5 });
    const box = f.log.boxQueries[0];
    expect(box.minX).toBeCloseTo(4.149771437700579, 9);
    expect(box.maxX).toBeCloseTo(8.85022856229942, 9);
    expect(box.minY).toBeCloseTo(-1.7122573802663394, 9);
    expect(box.maxY).toBeCloseTo(1.7122573802663394, 9);
  });

  it('ボックス中心と車両中心が一致する軸では正の向きへ押し出す', () => {
    const v = makeColliderVehicle({ x: 2, y: 50 });
    createColliderFixture({
      boxes: [{ minX: 0, maxX: 4, minY: 0, maxY: 100 }],
    }).collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(2 + 4.151, 9);
    expect(v.y).toBe(50);
  });
});

describe('VehicleBuildingCollider: 衝突なし姿勢のキャッシュ', () => {
  it('前回解決後から位置・高さ・向きが変わらなければ再判定しない', () => {
    const v = makeColliderVehicle({ x: 6, y: 2 });
    const blocked: string[] = [];
    const f = createColliderFixture({ blockedTiles: blocked });
    f.collider.resolveVehicleBuildingCollisions(v);
    const queries = f.log.tileQueries.length;
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(f.log.tileQueries).toHaveLength(queries);
  });

  it('高さ・向き・位置のいずれかが変われば再判定し、キャッシュを最新の姿勢へ更新する', () => {
    const v = makeColliderVehicle({ x: 6, y: 2 });
    const f = createColliderFixture();
    f.collider.resolveVehicleBuildingCollisions(v);
    for (const change of [() => (v.z = 0.5), () => (v.angle = 0.1), () => (v.x = 6.5), () => (v.y = 2.5)]) {
      change();
      const before = f.log.tileQueries.length;
      f.collider.resolveVehicleBuildingCollisions(v);
      expect(f.log.tileQueries.length).toBeGreaterThan(before);
      const after = f.log.tileQueries.length;
      f.collider.resolveVehicleBuildingCollisions(v);
      expect(f.log.tileQueries).toHaveLength(after);
    }
  });
});

describe('VehicleBuildingCollider: 車体の回転軸での内部エッジ判定', () => {
  /** 法線成分がちょうど 0.25 になる車体角（sin(θ) = 0.25） */
  const QUARTER_SIN = Math.asin(0.25);
  /** タイル (2,1) の隣接タイル */
  const NEIGHBOR: Record<string, string> = { L: '1,1', R: '3,1', D: '2,0', U: '2,2' };

  /**
   * タイル (2,1) だけが塞がり、指定した隣接タイルが「建物だがこの高さでは塞がっていない」配置で衝突を解決する。
   * @param neighbors 建物扱いにする隣接方向（L/R/D/U の組み合わせ）
   * @param angle 車体角
   * @param x 車両X
   * @param y 車両Y
   * @returns 解決後の車両座標
   */
  function resolveNearTile(neighbors: string, angle: number, x: number, y: number): [number, number] {
    const v = makeColliderVehicle({ x, y, angle });
    const buildingTiles = ['2,1', ...[...neighbors].map((k) => NEIGHBOR[k])];
    createColliderFixture({ blockedTiles: ['2,1'], buildingTiles }).collider.resolveVehicleBuildingCollisions(v);
    return [v.x, v.y];
  }

  /**
   * 座標が期待値と一致することを確認する。
   * @param actual 実際の座標
   * @param expected 期待する座標
   */
  function expectPoint(actual: [number, number], expected: [number, number]): void {
    expect(actual[0]).toBeCloseTo(expected[0], 9);
    expect(actual[1]).toBeCloseTo(expected[1], 9);
  }

  it('左隣が建物なら左へは押し出さず、法線 X 成分がちょうど 0.25 の車体軸も内部エッジ判定から外す', () => {
    expectPoint(resolveNearTile('L', QUARTER_SIN, 6.4, 6), [5.778127081724073, 8.408503455940071]);
  });

  it('下隣が建物なら下へは押し出さず、法線 Y 成分がちょうど 0.25 の車体軸も内部エッジ判定から外す', () => {
    expectPoint(resolveNearTile('D', QUARTER_SIN, 10, 2.9), [6.308570810628721, 1.9468770817240728]);
  });

  it('右隣と下隣が建物なら、右寄りに重なった車両は上へ押し出す', () => {
    expectPoint(resolveNearTile('RD', 0.1, 13.6, 6), [13.6, 9.160895802804806]);
  });

  it('内部エッジ方向の軸で分離していれば押し出さない', () => {
    expectPoint(resolveNearTile('L', 0.6, 6.9, 8.4), [6.9, 8.4]);
  });
});

describe('VehicleBuildingCollider: 反復解決と壁沿い誘導の境界', () => {
  /** 東側に南北へ連続する建物タイルの壁 */
  const EAST_WALL = ['2,-1', '2,0', '2,1', '2,2'];

  /**
   * 東側の縦の壁に対して衝突を解決する。
   * @param over 車両の初期状態
   * @returns 解決後の車両
   */
  function resolveAgainstEastWall(over: Partial<VehicleActor>): VehicleActor {
    const v = makeColliderVehicle(over);
    createColliderFixture({
      blockedTiles: EAST_WALL,
      buildingTiles: EAST_WALL,
    }).collider.resolveVehicleBuildingCollisions(v);
    return v;
  }

  it('車長より狭い隙間では 1 ステップ 4 回までしか押し出しを繰り返さない', () => {
    const v = makeColliderVehicle({ x: 10, y: 2, vx: 6, vy: 1 });
    const f = createColliderFixture({ blockedTiles: ['1,0', '3,0'] });
    f.collider.resolveVehicleBuildingCollisions(v);
    expect(v.x).toBeCloseTo(9.849, 9);
    expect(v.vx).toBeCloseTo(-0.162, 9);
    expect(v.vy).toBe(1);
    // 火花は最初の（最も強い）衝撃の接触点で出す
    expect(f.recentSparks).toHaveLength(1);
    expect(f.recentSparks[0].x).toBeCloseTo(11.999, 9);
    expect(f.recentSparks[0].vx).toBeCloseTo(-2.181, 9);
    expect(f.recentSparks[0].impact).toBe(6);
  });

  it('壁へ真っすぐ当たって法線方向にだけ跳ね返った車両は向きを変えない', () => {
    const v = resolveAgainstEastWall({ x: 6.2, y: 6, angle: 0.3, vx: 10, vy: 0 });
    expect(v.x).toBeCloseTo(5.664282352051674, 9);
    expect([v.vx, v.vy, v.angle]).toEqual([-3, 0, 0.3]);
  });

  it('低速時は車体の向き（Y 成分も含む）を基準に壁沿いの向きを選ぶ', () => {
    const v = resolveAgainstEastWall({ x: 6.2, y: 6, angle: 0.3, vx: 0.3, vy: -0.2 });
    expect(v.angle).toBeCloseTo(0.38, 12);
    expect(v.vx).toBeCloseTo(-0.09, 12);
  });

  it('速度の大きさ（各成分の二乗和）が十分なら速度を基準にし、車体の向きと逆向きなら向きを変えない', () => {
    const v = resolveAgainstEastWall({ x: 6.2, y: 6, angle: -0.3, vx: 0.45, vy: 0.6 });
    expect(v.angle).toBeCloseTo(-0.3, 12);
    expect(v.vx).toBeCloseTo(-0.135, 12);
  });

  it('壁沿いの向きとの差が小さければ差の 15% だけ向きを寄せる', () => {
    const v = resolveAgainstEastWall({ x: 6.843, y: 6, angle: 1.37, vx: 0.3, vy: 0.1 });
    expect(v.angle).toBeCloseTo(1.4001194490192346, 12);
    expect(v.x).toBeCloseTo(6.639270441526535, 9);
  });
});

describe('VehicleBuildingCollider: 凸多角形の分離軸', () => {
  /**
   * 凸多角形の建物 1 つに対して衝突を解決する。
   * @param polygon 多角形頂点列
   * @param over 車両の初期状態
   * @returns 解決後の車両座標
   */
  function resolvePolygon(polygon: Array<[number, number]>, over: Partial<VehicleActor>): [number, number] {
    const xs = polygon.map((p) => p[0]);
    const ys = polygon.map((p) => p[1]);
    const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys), polygon };
    const v = makeColliderVehicle(over);
    createColliderFixture({ boxes: [box] }).collider.resolveVehicleBuildingCollisions(v);
    return [v.x, v.y];
  }

  /** 0.4m 角の細い柱 */
  const PILLAR: Array<[number, number]> = [
    [9.8, 1.8],
    [10.2, 1.8],
    [10.2, 2.2],
    [9.8, 2.2],
  ];
  /** 小さな三角形 */
  const TRIANGLE: Array<[number, number]> = [
    [9, 1],
    [11, 1.5],
    [9.5, 3],
  ];

  it.each([
    { label: '車体より細い柱は柱の幅だけの重なりとして押し出す', x: 8.8, expectedX: 7.649000000000001 },
    { label: '柱の重心上に車両中心がある軸では正の向きへ押し出す', x: 10, expectedX: 11.603999999999992 },
  ])('$label', ({ x, expectedX }) => {
    const at = resolvePolygon(PILLAR, { x, y: 2 });
    expect(at[0]).toBeCloseTo(expectedX, 9);
    expect(at[1]).toBe(2);
  });

  it('三角形は辺の法線方向も分離軸として押し出す', () => {
    const at = resolvePolygon(TRIANGLE, { x: 8.8, y: 2 });
    expect(at[0]).toBeCloseTo(7.549292893218816, 9);
    expect(at[1]).toBeCloseTo(0.049000000000000044, 9);
  });

  it('縦長の多角形の重心上にある車両は重なりの短い Y 軸の正の向きへ押し出す', () => {
    const at = resolvePolygon(
      [
        [0, 0],
        [4, 0],
        [4, 100],
        [0, 100],
      ],
      { x: 2, y: 50 },
    );
    expect(at[0]).toBe(2);
    expect(at[1]).toBeCloseTo(57.60400000000001, 9);
  });
});
