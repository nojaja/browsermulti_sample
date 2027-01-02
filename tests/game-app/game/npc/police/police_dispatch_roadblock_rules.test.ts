import { describe, expect, it } from 'vitest';
import { ROAD_ARROW_RIGHT, ROAD_ARROW_UP, TileType } from '../../../../../src/map/MapData';
import {
  type DispatchScene,
  dispatchScene,
  openParkScene,
  paintEastWestRoad,
  paintNorthSouthRoad,
  roadblockVehicles,
} from '../../../../helpers/game/policeDispatchScene';

/**
 * 公園だけのマップに手配プレイヤーを置き、ロードブロック配置の入力をそろえる。
 * @param level 手配度
 * @param x プレイヤー X 座標
 * @param y プレイヤー Y 座標
 * @param vx プレイヤー X 速度
 * @param vy プレイヤー Y 速度
 * @returns テストシーン
 */
function roadblockScene(level: number, x: number, y: number, vx: number, vy: number): DispatchScene {
  const scene = dispatchScene(level);
  openParkScene(scene);
  Object.assign(scene.target, { x, y, vx, vy });
  return scene;
}

/**
 * 1 フレーム進めてロードブロック車両の座標を返す。
 * @param scene テストシーン
 * @returns 各車両の [x, y]
 */
function deployRoadblock(scene: DispatchScene): number[][] {
  scene.dispatch.updatePoliceAndMilitary(0.1);
  return roadblockVehicles(scene).map((v) => [v.x, v.y]);
}

/**
 * 指定範囲のタイルを塗る。
 * @param scene テストシーン
 * @param tiles 対象タイル座標の配列
 * @param tile タイル種別
 * @param arrows 道路矢印
 */
function paintTiles(scene: DispatchScene, tiles: number[][], tile: number, arrows = 0): void {
  for (const [tx, ty] of tiles) {
    scene.map.tiles[ty * scene.map.width + tx] = tile;
    scene.map.roadArrows[ty * scene.map.width + tx] = arrows;
  }
}

describe('ロードブロック候補の探索範囲', () => {
  it.each([
    { label: '西端', x: 20, y: 60, vx: -5, vy: 0, ns: [0, 2], ew: [], expected: [[10, 62]], angle: 0 },
    { label: '東端', x: 140, y: 60, vx: 5, vy: 0, ns: [37, 39], ew: [], expected: [[150, 58]], angle: 0 },
    { label: '北端', x: 60, y: 20, vx: 0, vy: -5, ns: [], ew: [0, 2], expected: [[62, 10]], angle: Math.PI / 2 },
    { label: '南端', x: 60, y: 120, vx: 0, vy: 5, ns: [], ew: [32, 34], expected: [[58, 130]], angle: Math.PI / 2 },
  ])('$label では目標点をマップ内側に寄せて最寄りの車道に置く', ({ x, y, vx, vy, ns, ew, expected, angle }) => {
    const scene = roadblockScene(3, x, y, vx, vy);
    for (const tx of ns) paintNorthSouthRoad(scene.map, tx);
    for (const ty of ew) paintEastWestRoad(scene.map, ty);
    expect(deployRoadblock(scene)).toEqual(expected);
    expect(roadblockVehicles(scene)[0].angle).toBeCloseTo(angle);
  });

  it.each([
    { label: '前方 32m の車道を優先する', ns: [16, 18], expected: [[74, 62]] },
    { label: '10 タイル先の外周まで探す', ns: [28], expected: [[114, 58]] },
    { label: '同距離なら探索順で先の候補を選ぶ', ns: [19], expected: [[78, 58]] },
  ])('$label', ({ ns, expected }) => {
    const scene = roadblockScene(3, 40, 60, 5, 0);
    for (const tx of ns) paintNorthSouthRoad(scene.map, tx);
    expect(deployRoadblock(scene)).toEqual(expected);
  });

  it.each([
    { label: '外周の下辺', ew: [17], expected: [[70, 70]] },
    { label: '外周の上辺と同距離', ew: [16], expected: [[70, 66]] },
  ])('東西車道が $label にあるときは左から探索して最寄りを選ぶ', ({ ew, expected }) => {
    const scene = roadblockScene(3, 40, 60, 5, 0);
    for (const ty of ew) paintEastWestRoad(scene.map, ty);
    expect(deployRoadblock(scene)).toEqual(expected);
  });

  it('後方の候補には距離ペナルティを課して前方を選ぶ', () => {
    const scene = roadblockScene(3, 38, 60, 5, 0);
    paintNorthSouthRoad(scene.map, 9);
    paintNorthSouthRoad(scene.map, 25);
    expect(deployRoadblock(scene)).toEqual([[102, 58]]);
  });

  it('南進中も後方（同じ行）の候補にはペナルティを課して前方を選ぶ', () => {
    const scene = roadblockScene(3, 62, 38, 0, 5);
    paintEastWestRoad(scene.map, 9);
    paintEastWestRoad(scene.map, 25);
    expect(deployRoadblock(scene)).toEqual([[62, 102]]);
  });

  it('視界内の候補は選ばず、隣の候補に置く', () => {
    const scene = roadblockScene(3, 40, 60, 5, 0);
    paintNorthSouthRoad(scene.map, 18);
    scene.outside.mockImplementation((x: number, y: number) => !(x === 74 && y === 62));
    expect(deployRoadblock(scene)).toEqual([[74, 58]]);
  });

  it('車線の 1 本でも視界内なら配置しない', () => {
    const scene = roadblockScene(3, 40, 60, 5, 0);
    for (const tx of [17, 18, 19]) paintNorthSouthRoad(scene.map, tx);
    scene.outside.mockImplementation((x: number) => x !== 78);
    expect(deployRoadblock(scene)).toEqual([]);
  });

  it.each([
    { label: '低速時は向き', angle: 0, vx: -1 },
    { label: '速度 1 を超えると進行方向', angle: Math.PI, vx: 2 },
  ])('$label を基準に前方へ置く', ({ angle, vx }) => {
    const scene = roadblockScene(3, 40, 60, vx, 0);
    scene.target.angle = angle;
    paintNorthSouthRoad(scene.map, 18);
    expect(deployRoadblock(scene)).toEqual([[74, 62]]);
  });
});

describe('ロードブロックの車線構成', () => {
  it('南北 7 車線は両端と中央の 3 台を横一列に置く', () => {
    const scene = roadblockScene(3, 40, 60, 5, 0);
    for (let tx = 15; tx <= 21; tx++) paintNorthSouthRoad(scene.map, tx);
    expect(deployRoadblock(scene)).toEqual([
      [62, 62],
      [74, 62],
      [86, 62],
    ]);
    expect(roadblockVehicles(scene).map((v) => v.angle)).toEqual([0, 0, 0]);
  });

  it('東西 7 車線は両端と中央の 3 台を縦一列に置く', () => {
    const scene = roadblockScene(3, 60, 20, 0, 5);
    for (let ty = 10; ty <= 16; ty++) paintEastWestRoad(scene.map, ty);
    expect(deployRoadblock(scene)).toEqual([
      [62, 42],
      [62, 54],
      [62, 66],
    ]);
  });

  it.each([
    { label: '矢印なし', arrows: 0 },
    { label: '縦横両方の矢印', arrows: ROAD_ARROW_UP | ROAD_ARROW_RIGHT },
  ])('$label の道路は進行方向（北）から道路軸を決める', ({ arrows }) => {
    const scene = roadblockScene(3, 60, 60, 0, -5);
    const block: number[][] = [];
    for (let tx = 14; tx <= 16; tx++) for (let ty = 0; ty <= 10; ty++) block.push([tx, ty]);
    paintTiles(scene, block, TileType.ROAD, arrows);
    expect(deployRoadblock(scene)).toEqual([
      [58, 30],
      [62, 30],
      [66, 30],
    ]);
    expect(roadblockVehicles(scene)[0].angle).toBe(0);
  });

  it('東西矢印の道路は北進中でも道路を縦に塞ぐ', () => {
    const scene = roadblockScene(3, 60, 60, 0, -5);
    const block: number[][] = [];
    for (let tx = 14; tx <= 16; tx++) for (let ty = 0; ty <= 10; ty++) block.push([tx, ty]);
    paintTiles(scene, block, TileType.ROAD, ROAD_ARROW_RIGHT);
    expect(deployRoadblock(scene)).toEqual([
      [62, 18],
      [62, 30],
      [62, 42],
    ]);
  });
});

describe('ロードブロックの段階別構成と再配備', () => {
  it('Lv.3 はパトカーと拳銃の警官、Lv.6 は砲撃する戦車だけを置く', () => {
    const lv3 = roadblockScene(3, 40, 60, 5, 0);
    paintNorthSouthRoad(lv3.map, 18);
    paintTiles(lv3, [[19, 15]], TileType.SIDEWALK);
    deployRoadblock(lv3);
    expect(roadblockVehicles(lv3)[0]).toMatchObject({
      category: 'police',
      aiDriver: { role: 'police', useCarWeapon: false },
    });
    expect(lv3.spawnPed.mock.calls.map((c) => [c[0], c[4]])).toEqual([['cop', 'pistol']]);

    const lv6 = roadblockScene(6, 40, 60, 5, 0);
    paintNorthSouthRoad(lv6.map, 18);
    paintTiles(lv6, [[19, 15]], TileType.SIDEWALK);
    deployRoadblock(lv6);
    expect(roadblockVehicles(lv6)[0]).toMatchObject({
      category: 'tank',
      aiDriver: { role: 'military', useCarWeapon: true },
    });
    expect(lv6.spawnPed.mock.calls.filter((c) => c[0] !== 'soldier')).toEqual([]);
  });

  it('防衛人員の位置が視界内なら配置しない', () => {
    const scene = roadblockScene(3, 40, 60, 5, 0);
    paintNorthSouthRoad(scene.map, 18);
    paintTiles(scene, [[19, 15]], TileType.SIDEWALK);
    scene.outside.mockImplementation((x: number) => Math.abs(x - 76.4) > 1e-6);
    deployRoadblock(scene);
    expect(roadblockVehicles(scene)).toHaveLength(1);
    expect(scene.spawnPed).not.toHaveBeenCalled();
  });

  it('手配が解除された後に同じ段階へ戻ると再配備する', () => {
    const scene = roadblockScene(3, 40, 60, 5, 0);
    paintNorthSouthRoad(scene.map, 18);
    deployRoadblock(scene);
    scene.target.wantedLevel = 0;
    scene.dispatch.updatePoliceAndMilitary(0.1);
    scene.target.wantedLevel = 3;
    expect(deployRoadblock(scene)).toHaveLength(2);
  });

  it.each([
    { label: '西端の外', x: 40, y: 60, vx: -5, vy: 0, road: [0, -1], walk: [39, -1], defenders: 0 },
    { label: '西端の内側', x: 40, y: 60, vx: -5, vy: 0, road: [1, -1], walk: [0, -1], defenders: 1 },
    { label: '東端の外', x: 120, y: 60, vx: 5, vy: 0, road: [39, -1], walk: [0, -1], defenders: 0 },
    { label: '北端の外', x: 60, y: 40, vx: 0, vy: -5, road: [-1, 0], walk: [-1, 34], defenders: 0 },
    { label: '北端の内側', x: 60, y: 40, vx: 0, vy: -5, road: [-1, 1], walk: [-1, 0], defenders: 1 },
  ])('$label に立つ防衛人員の数は $defenders', ({ x, y, vx, vy, road, walk, defenders }) => {
    const scene = roadblockScene(3, x, y, vx, vy);
    if (road[0] >= 0) paintNorthSouthRoad(scene.map, road[0]);
    else paintEastWestRoad(scene.map, road[1]);
    const walkTiles: number[][] = [];
    if (walk[0] >= 0) for (let ty = 0; ty < 35; ty++) walkTiles.push([walk[0], ty]);
    else for (let tx = 0; tx < 40; tx++) walkTiles.push([tx, walk[1]]);
    paintTiles(scene, walkTiles, TileType.SIDEWALK);
    deployRoadblock(scene);
    expect(roadblockVehicles(scene)).toHaveLength(1);
    expect(scene.spawnPed).toHaveBeenCalledTimes(defenders);
  });
});
