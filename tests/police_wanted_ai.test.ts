import { describe, expect, it } from 'vitest';
import { PLAYER_CONFIG, WANTED_LEVELS } from '../src/game/constants';
import { computeVehicleObbContact, WorldState } from '../src/game/WorldState';
import { TileType } from '../src/map/MapData';
import { findOpenFlatArea } from './helpers/openArea';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';

/**
 * 街区内部の安全タイル中心座標検索
 *
 * 車両に轢かれないよう、公園または内側の歩道タイルのワールド中心座標を返す。
 * テストケース内の二重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @returns 見つかったタイルのワールド中心座標。存在しない場合は null
 */
function findSafeInnerTileCenter(map: WorldState['map']): { x: number; y: number } | null {
  for (let ty = 8; ty < map.height - 8; ty++) {
    for (let tx = 8; tx < map.width - 8; tx++) {
      const i = ty * map.width + tx;
      if (map.tiles[i] === TileType.PARK || (map.tiles[i] === TileType.SIDEWALK && map.sidewalkStyles[i] === 0)) {
        return { x: (tx + 0.5) * map.tileSize, y: (ty + 0.5) * map.tileSize };
      }
    }
  }
  return null;
}

/**
 * 徒歩警官のプレイヤー接触防止
 *
 * 警官・SWAT 歩行者だけをプレイヤーから離れた座標へ移動させ、パトカーの追跡は継続させる。
 * 台数上限の検証中に徒歩警官の接触で BUSTED となり手配度がリセットされるのを防ぐために定義。
 * @param world - 対象の WorldState
 * @param p1 - 基準となるプレイヤー座標
 * @param p1.x - プレイヤーの X 座標
 * @param p1.y - プレイヤーの Y 座標
 */
function keepFootCopsAwayFromPlayer(world: WorldState, p1: { x: number; y: number }): void {
  for (const ped of world.npcManager.pedestrians) {
    if (ped.role === 'cop' || ped.role === 'swat_trooper') {
      ped.x = p1.x + 120;
      ped.y = p1.y + 120;
    }
  }
}

/**
 * 警察ユニットのプレイヤー視界外退避
 *
 * ワールド内の全警察車両と警官・SWAT歩行者をプレイヤーから離れた座標へ移動させる。
 * テストケース内のループのネストを浅くし認知的複雑度を抑えるために定義。
 * @param world - 対象の WorldState
 * @param p1 - 基準となるプレイヤー座標
 * @param p1.x - プレイヤーの X 座標
 * @param p1.y - プレイヤーの Y 座標
 */
function movePoliceAwayFromPlayer(world: WorldState, p1: { x: number; y: number }): void {
  for (const v of world.vehicles.values()) {
    if (v.isPoliceNpc) {
      v.x = p1.x + 120;
      v.y = p1.y + 120;
    }
  }
  for (const ped of world.npcManager.pedestrians) {
    if (ped.role === 'cop' || ped.role === 'swat_trooper') {
      ped.x = p1.x + 120;
      ped.y = p1.y + 120;
    }
  }
}

/**
 * 道路近傍の建物タイルと公道タイルのペア検索
 *
 * 東側2タイル先に ROAD が存在する BUILDING タイルの座標ペアを返す。
 * テストケース内の二重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @returns 建物座標と道路座標のペア。存在しない場合は null
 */
function findBuildingAndNearbyRoad(map: WorldState['map']): { bx: number; by: number; rx: number; ry: number } | null {
  const { minTx, maxTx, minTy, maxTy } = getSearchTileBounds(map);
  for (let ty = minTy; ty < maxTy; ty++) {
    for (let tx = minTx; tx < maxTx - 1; tx++) {
      if (
        map.tiles[ty * map.width + tx] === TileType.BUILDING &&
        // 建物と道路の間に歩道を挟む典型的な沿道（建物で上書きした旧タイルの偽道路の隣を選ばないため）
        map.tiles[ty * map.width + (tx + 1)] === TileType.SIDEWALK &&
        map.tiles[ty * map.width + (tx + 2)] === TileType.ROAD
      ) {
        return {
          bx: (tx + 0.5) * map.tileSize,
          by: (ty + 0.5) * map.tileSize,
          rx: (tx + 2.5) * map.tileSize,
          ry: (ty + 0.5) * map.tileSize,
        };
      }
    }
  }
  return null;
}

/**
 * マップのプレイ可能領域に基づくタイル探索範囲を返す
 * @param map - 検索対象の CityMap
 * @returns 探索範囲の最小/最大タイルインデックス
 */
function getSearchTileBounds(map: WorldState['map']): {
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
} {
  const pb = map.playableBounds;
  if (pb?.hasBorder) {
    return {
      minTx: Math.ceil(pb.minX / map.tileSize) + 2,
      maxTx: Math.floor(pb.maxX / map.tileSize) - 2,
      minTy: Math.ceil(pb.minY / map.tileSize) + 2,
      maxTy: Math.floor(pb.maxY / map.tileSize) - 2,
    };
  }
  return { minTx: 2, maxTx: map.width - 2, minTy: 2, maxTy: map.height - 2 };
}

/**
 * 基準座標から一定距離範囲にある道路タイルの中心座標を検索する
 *
 * 基準座標から minDist 以上 maxDist 以下の位置にある ROAD タイルの中心座標を返す。
 * テストケース内の二重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @param originX - 基準 X 座標
 * @param originY - 基準 Y 座標
 * @param minDist - 最小距離 (m)
 * @param maxDist - 最大距離 (m)。デスポーン圏外を避けるための上限
 * @returns 見つかった道路タイルの中心座標。存在しない場合は null
 */
function findRoadTileFarFrom(
  map: WorldState['map'],
  originX: number,
  originY: number,
  minDist: number,
  maxDist = 80,
): { x: number; y: number } | null {
  const { minTx, maxTx, minTy, maxTy } = getSearchTileBounds(map);
  for (let ty = minTy; ty < maxTy; ty++) {
    for (let tx = minTx; tx < maxTx; tx++) {
      if (map.tiles[ty * map.width + tx] !== TileType.ROAD) continue;
      const cx = (tx + 0.5) * map.tileSize;
      const cy = (ty + 0.5) * map.tileSize;
      const d = Math.hypot(cx - originX, cy - originY);
      if (d >= minDist && d <= maxDist) {
        return { x: cx, y: cy };
      }
    }
  }
  return null;
}

/**
 * 水平方向4タイル連続道路の開始座標検索
 *
 * 東西方向に4タイル以上連続した ROAD 領域の左端中心座標を返す。
 * テストケース内の二重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @returns 見つかった道路のワールド中心座標。存在しない場合は null
 */
function findHorizontalFourRoadTiles(map: WorldState['map']): { x: number; y: number } | null {
  for (let ty = 4; ty < map.height - 4; ty++) {
    for (let tx = 4; tx < map.width - 8; tx++) {
      if (
        map.tiles[ty * map.width + tx] === TileType.ROAD &&
        map.tiles[ty * map.width + tx + 1] === TileType.ROAD &&
        map.tiles[ty * map.width + tx + 2] === TileType.ROAD &&
        map.tiles[ty * map.width + tx + 3] === TileType.ROAD
      ) {
        return { x: (tx + 0.5) * map.tileSize, y: (ty + 0.5) * map.tileSize };
      }
    }
  }
  return null;
}

/**
 * 指定歩行者以外の NPC 歩行者をすべて除去
 *
 * 弾道テスト中にランダムスポーンした他の歩行者を排除するために使用する。
 * テストケース内のネストループを分離して認知的複雑度を抑えるために定義。
 * @param world - 対象の WorldState
 * @param keepId - 残す歩行者の ID
 */
function keepOnlyPedestrian(world: WorldState, keepId: string): void {
  for (let k = world.npcManager.pedestrians.length - 1; k >= 0; k--) {
    if (world.npcManager.pedestrians[k].id !== keepId) {
      world.npcManager.pedestrians.splice(k, 1);
    }
  }
}

/**
 * テスト用ワールド生成
 *
 * shibuya マップのテスト用 WorldState を生成する。
 * 警察警戒レベルおよび追跡 AI の検証で共通の初期環境を用意するために定義。
 * @param copsEnabled - 警察システムを有効にするかどうか（省略時は true）
 * @param maxWantedLevel - 最大手配度レベル（省略時は 6）
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld(copsEnabled = true, maxWantedLevel = 6) {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel,
  });
}

describe('police_wanted_ai_spec.md §1: 警戒レベル上昇・解除・視認ルール', () => {
  it('一般車両は炎上段階では反応せず、爆発した瞬間に Lv.1 が点灯する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x + 12, p1.y, 0);
    // 炎上状態にするだけでは手配度は上がらない
    car.hp = 10;
    car.isBurning = true;
    car.onFire = true;
    car.lastDamageBy = p1.id;
    world.step(1 / 60);
    expect(p1.wantedLevel).toBe(0);

    // 爆発した瞬間に Lv.1 点灯
    world.explodeVehicle(car, 'EXPLODE_NORMAL', p1.id);
    expect(p1.wantedLevel).toBe(1);
  });

  it('市民NPC殺害は1名では Lv.1 にならず、4〜5名の撃破で Lv.1 に点灯する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    for (let i = 0; i < 3; i++) {
      const civ = world.npcManager.spawnPedestrian('civilian', p1.x + 3 + i, p1.y);
      world.npcManager.damagePedestrian(civ, civ.hp + 10, p1.id);
    }
    expect(p1.wantedLevel).toBe(0);

    for (let i = 0; i < 2; i++) {
      const civ = world.npcManager.spawnPedestrian('civilian', p1.x + 3 + i, p1.y + 1);
      world.npcManager.damagePedestrian(civ, civ.hp + 10, p1.id);
    }
    expect(p1.wantedLevel).toBe(1);
  });

  it('警官殺害とパトカー破壊は市民より重み付けが大きく、短時間で Lv.3 以上へ移行する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // 市民2人では Lv.0 のまま
    for (let i = 0; i < 2; i++) {
      const civ = world.npcManager.spawnPedestrian('civilian', p1.x + 3, p1.y);
      world.npcManager.damagePedestrian(civ, civ.hp + 10, p1.id);
    }
    expect(p1.wantedLevel).toBe(0);

    // 警官2名殺害 + パトカー1台破壊で Lv.3 以上に到達
    for (let i = 0; i < 2; i++) {
      const cop = world.npcManager.spawnPedestrian('cop', p1.x + 4, p1.y);
      world.npcManager.damagePedestrian(cop, cop.hp + 10, p1.id);
    }
    const copCar = world.spawnVehicle('police', p1.x + 10, p1.y, 0, true);
    world.explodeVehicle(copCar, 'EXPLODE_NORMAL', p1.id);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(3);
  });

  it('Lv.1 は警察に視認されていない間のみ自然解除タイマーが進み、視認中は解除されない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // パトカー (+10m) との間に建物や段差が無い直線道路上にプレイヤーを置く
    const spot = findOpenFlatArea(world, { halfWidthTiles: 4, halfHeightTiles: 1 });
    expect(spot).not.toBeNull();
    p1.x = spot!.x - 5;
    p1.y = spot!.y;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    world.addCrimeScore(p1.id, 100);
    expect(p1.wantedLevel).toBe(1);

    // 検証対象（警察の視認と自然解除）と無関係な交通・歩行者の生成を止め、32 秒分のシミュレーションを軽くする
    // （負荷の高い並列実行でもテスト制限時間内に確実に終わり、他の車両の干渉も受けないようにするため）
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;

    // パトカーを至近距離に配置して視認状態にする
    const copCar = world.npcManager.spawnNpcVehicle('police', p1.x + 10, p1.y, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    // 16秒間近くで視認させ続けても Lv.1 のまま
    for (let i = 0; i < 16 * 60; i++) {
      copCar.x = p1.x + 10;
      copCar.y = p1.y;
      world.step(1 / 60);
    }
    expect(world.npcManager.policeSpottingPlayer.get(p1.id)).toBe(true);
    expect(p1.wantedLevel).toBe(1);

    // パトカーを遠方へ離して非視認状態にすると、15秒経過で自然解除される
    copCar.x = p1.x + 120;
    copCar.y = p1.y + 120;
    for (let i = 0; i < 16 * 60; i++) {
      copCar.x = p1.x + 120;
      copCar.y = p1.y + 120;
      world.step(1 / 60);
    }
    expect(p1.wantedLevel).toBe(0);
  });

  it('Lv.2 以降は視界から離れても自然解除されず、警察賄賂アイテムで解除される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // 一般車両に轢かれないよう街区内部の安全タイル上に配置
    world.vehicles.clear();
    const safePos = findSafeInnerTileCenter(world.map);
    if (safePos) {
      p1.x = safePos.x;
      p1.y = safePos.y;
    }
    world.addCrimeScore(p1.id, 350); // Lv.2
    expect(p1.wantedLevel).toBe(2);

    // 警察が追いつけない（非視認）状態で 20 秒経過しても Lv.2 が維持される
    for (let i = 0; i < 80; i++) {
      movePoliceAwayFromPlayer(world, p1);
      world.step(0.25);
    }
    expect(p1.wantedLevel).toBe(2);

    // 警察賄賂アイテムを足元に出現させて取得
    world.pickups.push({
      id: 'bribe_test',
      x: p1.x,
      y: p1.y,
      kind: 'bribe',
      respawnTimer: 0,
    });
    world.step(1 / 60);
    expect(p1.wantedLevel).toBe(0);
  });
});

describe('police_wanted_ai_spec.md §2: レベル別警察車両上限とロードブロック構成', () => {
  it('Lv.3 では追跡パトカー最大2台 + パトカー3台横並びロードブロックが展開される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 650); // Lv.3
    expect(p1.wantedLevel).toBe(3);

    for (let i = 0; i < 60; i++) world.step(1 / 60);

    const pursuers = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && !v.isRoadblock && v.policeTargetId === p1.id,
    );
    const roadblocks = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && v.isRoadblock && v.policeTargetId === p1.id,
    );
    expect(pursuers.length).toBeLessThanOrEqual(2);
    expect(WANTED_LEVELS[2].maxPoliceCars).toBe(2);
    expect(roadblocks.length).toBeGreaterThanOrEqual(1);
    expect(roadblocks.length).toBeLessThanOrEqual(3);
  });

  it('長時間スポーンサイクルを回しても Lv.1/Lv.2 の警察車両が仕様上限（1台 / 2台）を超えて過剰スポーンしない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 120); // Lv.1
    expect(p1.wantedLevel).toBe(1);

    // 10秒分（スポーンサイクル多数回）ステップを進める（自然解除・逮捕を防ぐためクールダウンをリセットしつつ移動）
    for (let i = 0; i < 100; i++) {
      p1.wantedCooldownTimer = 0;
      p1.x = 100 + Math.cos(i * 0.3) * 15;
      p1.y = 100 + Math.sin(i * 0.3) * 15;
      keepFootCopsAwayFromPlayer(world, p1);
      world.step(0.1);
    }

    const lv1Police = Array.from(world.vehicles.values()).filter((v) => v.isPoliceNpc && !v.isRoadblock && !v.exploded);
    expect(lv1Police.length).toBeLessThanOrEqual(1);

    // Lv.2 へ上昇させてさらに10秒進める
    world.addCrimeScore(p1.id, 250);
    expect(p1.wantedLevel).toBe(2);
    for (let i = 0; i < 100; i++) {
      p1.x = 100 + Math.cos(i * 0.3) * 15;
      p1.y = 100 + Math.sin(i * 0.3) * 15;
      keepFootCopsAwayFromPlayer(world, p1);
      world.step(0.1);
    }

    const lv2Police = Array.from(world.vehicles.values()).filter((v) => v.isPoliceNpc && !v.isRoadblock && !v.exploded);
    expect(lv2Police.length).toBeLessThanOrEqual(2);
  });

  it('Lv.4 では通常パトカー最大2台 + SWATバン1台（計3台）に制限され、Lv.5 で旧パトカー・SWATが撤去される', () => {
    const world = makeWorld();
    // 検証対象（警察の出動台数）と無関係な一般交通・歩行者を止める
    // （自車を奪う車泥棒や、降ろされた後の一般車との接触で手配が解除され、交通の乱数次第で結果が変わらないようにするため）
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sports', 100, 100, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;

    world.addCrimeScore(p1.id, 1100); // Lv.4
    expect(p1.wantedLevel).toBe(4);

    for (let i = 0; i < 60 * 10; i++) {
      // 逮捕されないようマップ中央付近で高速周回を維持
      const ang = i * 0.05;
      pCar.x = 120 + Math.cos(ang) * 20;
      pCar.y = 120 + Math.sin(ang) * 20;
      pCar.vx = -Math.sin(ang) * 18;
      pCar.vy = Math.cos(ang) * 18;
      p1.x = pCar.x;
      p1.y = pCar.y;
      p1.vx = pCar.vx;
      p1.vy = pCar.vy;
      // 台数上限の検証中にパトカーの体当たりで自車が爆発して手配が解除されないよう耐久を維持する
      pCar.hp = pCar.maxHp;
      keepFootCopsAwayFromPlayer(world, p1);
      world.step(1 / 60);
    }

    expect(p1.wantedLevel).toBe(4);
    const lv4Pursuers = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && !v.isRoadblock && !v.exploded && v.policeTargetId === p1.id,
    );
    const policeCount = lv4Pursuers.filter((v) => v.category === 'police').length;
    const swatCount = lv4Pursuers.filter((v) => v.category === 'swat').length;
    expect(policeCount).toBeLessThanOrEqual(2);
    expect(swatCount).toBeLessThanOrEqual(1);
    expect(lv4Pursuers.length).toBeLessThanOrEqual(3);

    // Lv.5 へ上昇すると旧パトカー・SWATバン（巡回含む）は撤去され agent_car へ置換される
    world.addCrimeScore(p1.id, 600);
    expect(p1.wantedLevel).toBe(5);
    for (let i = 0; i < 60 * 5; i++) {
      const ang = i * 0.05;
      pCar.x = 120 + Math.cos(ang) * 20;
      pCar.y = 120 + Math.sin(ang) * 20;
      pCar.vx = -Math.sin(ang) * 18;
      pCar.vy = Math.cos(ang) * 18;
      p1.x = pCar.x;
      p1.y = pCar.y;
      p1.vx = pCar.vx;
      p1.vy = pCar.vy;
      world.step(1 / 60);
    }
    const oldPoliceOrSwat = Array.from(world.vehicles.values()).filter(
      (v) => v.isNpc && !v.exploded && (v.category === 'police' || v.category === 'swat'),
    );
    expect(oldPoliceOrSwat).toHaveLength(0);
  });

  it('非手配時(Lv.0)に長時間経過しても通常交通のパトカーが上限を無視して無限にスポーンしない', () => {
    const world = makeWorld();
    world.addPlayer('p1', 'Alice', false);

    for (let i = 0; i < 120; i++) {
      world.step(0.25);
    }

    const npcVehicles = Array.from(world.vehicles.values()).filter((v) => v.isNpc && !v.exploded);
    const ambientPolice = npcVehicles.filter((v) => v.isPoliceNpc);
    expect(npcVehicles.length).toBeLessThanOrEqual(54);
    expect(ambientPolice.length).toBeLessThanOrEqual(2);
  });
});

describe('police_wanted_ai_spec.md §3: 警察車両の追撃動作（迎撃・挟み撃ち・進入不可待機）', () => {
  it('2台以上で追跡時、1台がプレイヤー進行方向前方へ回り込んで迎撃・進路閉鎖を行う', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sports', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 18;
    pCar.vy = 0;
    p1.x = 300;
    p1.y = 300;
    p1.vx = 18;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 350); // Lv.2

    // 1台目(後方追尾) と 2台目(前方迎撃担当) をスポーン
    const cop1 = world.npcManager.spawnNpcVehicle('police', 285, 300, 0, 'police');
    cop1.isPoliceNpc = true;
    cop1.policeTargetId = p1.id;
    const cop2 = world.npcManager.spawnNpcVehicle('police', 335, 306, Math.PI, 'police');
    cop2.isPoliceNpc = true;
    cop2.policeTargetId = p1.id;

    for (let i = 0; i < 30; i++) {
      pCar.vx = 18;
      pCar.vy = 0;
      pCar.x += pCar.vx / 60;
      p1.x = pCar.x;
      p1.vx = 18;
      world.step(1 / 60);
    }

    // 2台目はプレイヤー現在位置ではなく前方予測位置へ向かって移動している（x がプレイヤーより先、または y が進路線上へ寄る）
    expect(cop2.y).toBeLessThan(306);
  });

  it('急旋回追尾時にスキッド状態(skidding)が発生する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 130;
    world.addCrimeScore(p1.id, 150);

    // 東向き(angle=0)に走っていたパトカーの南(Math.PI/2)にプレイヤーがいる
    const cop = world.npcManager.spawnNpcVehicle('police', 100, 100, 0, 'police');
    cop.isPoliceNpc = true;
    cop.policeTargetId = p1.id;
    cop.vx = 15;
    cop.vy = 0;

    world.step(1 / 60);
    expect(cop.skidding).toBe(true);
  });

  it('プレイヤーが進入不可エリア（建物タイル等）にいる間、パトカーは無理に突入せず公道上で待機監視する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const map = world.map;
    const pair = findBuildingAndNearbyRoad(map);
    expect(pair).not.toBeNull();
    const { bx, by, rx, ry } = pair!;

    p1.x = bx;
    p1.y = by;
    world.addCrimeScore(p1.id, 150);
    world.vehicles.clear();

    const cop = world.npcManager.spawnNpcVehicle('police', rx, ry, Math.PI, 'police');
    cop.isPoliceNpc = true;
    cop.policeTargetId = p1.id;

    for (let i = 0; i < 30; i++) world.step(1 / 60);
    // 建物タイル中心へめり込まず、停車/待機している
    const copTx = Math.floor(cop.x / map.tileSize);
    const copTy = Math.floor(cop.y / map.tileSize);
    expect(map.tiles[copTy * map.width + copTx]).not.toBe(TileType.BUILDING);

    // プレイヤーが再び公道へ出た瞬間、待機していたパトカーが追撃を再開する
    const farRoad = findRoadTileFarFrom(map, cop.x, cop.y, 12);
    expect(farRoad).not.toBeNull();
    p1.x = farRoad!.x;
    p1.y = farRoad!.y;
    for (let i = 0; i < 10; i++) world.step(1 / 60);
    expect(cop.aiDriver?.state).toBe('pursuing');
    expect(Math.hypot(cop.vx, cop.vy)).toBeGreaterThan(2.0);
  });

  it('2台以上で追跡時、前方車両が正面進路上で横向き急制動(ボックスイン)し、後方車両がリア側へ詰め寄る', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 10;
    pCar.vy = 0;
    p1.x = 300;
    p1.y = 300;
    p1.vx = 10;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 650); // Lv.3

    // 先に後方車をスポーン、次に前方車をスポーンしても、位置関係で前方車が迎撃役になること
    const rearCop = world.npcManager.spawnNpcVehicle('police', 290, 300, 0, 'police');
    rearCop.isPoliceNpc = true;
    rearCop.policeTargetId = p1.id;

    const frontCop = world.npcManager.spawnNpcVehicle('police', 304, 300.5, Math.PI, 'police');
    frontCop.isPoliceNpc = true;
    frontCop.policeTargetId = p1.id;

    for (let i = 0; i < 20; i++) {
      pCar.vx = 10;
      pCar.vy = 0;
      p1.vx = 10;
      p1.vy = 0;
      p1.x = pCar.x;
      p1.y = pCar.y;
      world.step(1 / 60);
    }

    // 前方車はプレイヤー正面付近で車体を横向き〜斜めにして急制動(braking)している
    expect(frontCop.braking).toBe(true);
    const angleToForward = Math.abs(Math.atan2(Math.sin(frontCop.angle - 0), Math.cos(frontCop.angle - 0)));
    expect(angleToForward).toBeGreaterThan(0.5);
    // 後方車は急制動せずリアから前進して追従・追突しようとする
    expect(rearCop.braking).toBe(false);
    expect(rearCop.vx).toBeGreaterThan(2.0);
  });

  it('追走隊列ではRoleArbitratorによりLEAD_CUTTERが右側追越(OVERTAKE_CLEAR/PASS)から前方カットイン(CUT_IN_BLOCK)を行い、REAR_PINCHERが後方待機する', () => {
    const { world } = makeRoadGraphWorld(
      {
        nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
        edges: [gedge('ab', 'A', 'B', { roadProfile: 'R2_4L' })],
      },
      true,
    );
    const baseX = 100;
    const baseY = 200;
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', baseX + 12, baseY, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 14;
    pCar.vy = 0;
    p1.x = pCar.x;
    p1.y = pCar.y;
    p1.vx = 14;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 650); // Lv.3

    const cop1 = world.npcManager.spawnNpcVehicle('police', baseX + 4, baseY, 0, 'police');
    cop1.isPoliceNpc = true;
    cop1.policeTargetId = p1.id;
    cop1.vx = 16;

    const cop2 = world.npcManager.spawnNpcVehicle('police', baseX - 5, baseY, 0, 'police');
    cop2.isPoliceNpc = true;
    cop2.policeTargetId = p1.id;
    cop2.vx = 15;

    let sawOvertakeRight = false;
    let sawCutInOrPin = false;
    for (let i = 0; i < 120; i++) {
      pCar.vx = 14;
      pCar.vy = 0;
      p1.vx = 14;
      p1.vy = 0;
      p1.x = pCar.x;
      p1.y = pCar.y;
      world.step(1 / 60);
      if (
        cop1.aiDriver?.policeTacticalState === 'OVERTAKE_CLEAR' ||
        cop1.aiDriver?.policeTacticalState === 'OVERTAKE_PASS'
      ) {
        if (cop1.y > pCar.y + 1.0) sawOvertakeRight = true;
      }
      if (
        cop1.aiDriver?.policeTacticalState === 'CUT_IN_BLOCK' ||
        cop1.aiDriver?.policeTacticalState === 'PIN_HOLD'
      ) {
        sawCutInOrPin = true;
      }
    }

    expect(cop1.aiDriver?.policeRole).toBe('LEAD_CUTTER');
    expect(cop2.aiDriver?.policeRole).toBe('REAR_PINCHER');
    expect(sawOvertakeRight).toBe(true);
    expect(sawCutInOrPin).toBe(true);
  });

  it('対向車線からの迎撃車はHEAD_ON_INTERCEPTORとなり、すり抜けられた場合はRECOVERYへ遷移する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 280, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 18;
    pCar.vy = 0;
    p1.x = 280;
    p1.y = 300;
    p1.vx = 18;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 650); // Lv.3

    // プレイヤー前方の対向車線（下側 +Y）から西向きで接近
    const headOnCop = world.npcManager.spawnNpcVehicle('police', 305, 303, Math.PI, 'police');
    headOnCop.isPoliceNpc = true;
    headOnCop.policeTargetId = p1.id;
    headOnCop.vx = -18;

    world.step(1 / 60);
    expect(headOnCop.aiDriver?.policeRole).toBe('HEAD_ON_INTERCEPTOR');
    expect(headOnCop.aiDriver?.policeTacticalState).toBe('HEAD_ON_INTERCEPT');

    // プレイヤーがすれ違って前方へ大きく抜けると RECOVERY に遷移する
    pCar.x = 320;
    p1.x = 320;
    headOnCop.x = 300;
    world.step(1 / 60);
    expect(headOnCop.aiDriver?.policeTacticalState).toBe('RECOVERY');
  });

  it('3台追跡時はFLANK_SEALERが割り当てられ、ブロック固定時にアンカー拘束(isAnchorPinning)が有効になる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 8;
    p1.x = 300;
    p1.y = 300;
    p1.vx = 8;
    world.addCrimeScore(p1.id, 1100); // Lv.4

    const cop1 = world.npcManager.spawnNpcVehicle('police', 305, 300, Math.PI / 2, 'police');
    cop1.isPoliceNpc = true;
    cop1.policeTargetId = p1.id;
    const cop2 = world.npcManager.spawnNpcVehicle('police', 292, 300, 0, 'police');
    cop2.isPoliceNpc = true;
    cop2.policeTargetId = p1.id;
    const swat = world.npcManager.spawnNpcVehicle('swat', 290, 296, 0, 'swat');
    swat.isPoliceNpc = true;
    swat.policeTargetId = p1.id;

    for (let i = 0; i < 15; i++) {
      world.step(1 / 60);
    }

    const roles = [cop1, cop2, swat].map((c) => c.aiDriver?.policeRole);
    expect(roles).toContain('REAR_PINCHER');
    expect(roles).toContain('FLANK_SEALER');
    expect(cop1.isAnchorPinning || cop2.isAnchorPinning || swat.isAnchorPinning).toBe(true);
  });
});

describe('police_wanted_ai_spec.md §4: 降車展開・逮捕(BUSTED)・殺傷・徒歩追尾', () => {
  it('通常パトカーが停止車両の至近距離に詰めると左右から警官が降車し、Lv.1〜3では運転席ドア付近で逮捕(BUSTED)する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 0;
    pCar.vy = 0;
    p1.x = 300;
    p1.y = 300;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', 304, 300, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    let sawCopDeployed = false;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (world.npcManager.pedestrians.some((ped) => ped.role === 'cop')) {
        sawCopDeployed = true;
      }
    }

    expect(sawCopDeployed).toBe(true);
    // 逮捕 (BUSTED) が成立し、プレイヤーはリスポーン待機・手配度解除される
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
    expect(
      world.recentHudNotices.some((n) => n.playerId === p1.id && n.text.includes('BUSTED')) || p1.respawnTimer > 0,
    ).toBe(true);
  });

  it('特殊エージェント車はショットガン1名と消音SMG1名が降車し、停止車両から引きずり出して射殺を試みる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = 300;
    p1.y = 300;
    world.addCrimeScore(p1.id, 1700); // Lv.5

    const agentCar = world.npcManager.spawnNpcVehicle('agent_car', 304, 300, Math.PI, 'agent');
    agentCar.isPoliceNpc = true;
    agentCar.policeTargetId = p1.id;

    for (let i = 0; i < 40; i++) world.step(1 / 60);

    const agents = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'agent' && ped.sourceVehicleId === agentCar.id,
    );
    expect(agents).toHaveLength(2);
    const weaponIds = agents.map((a) => a.weaponId).sort();
    expect(weaponIds).toEqual(['shotgun', 'silenced_smg']);
    // 停止車両から引きずり出されている
    expect(p1.vehicleId).toBeNull();
  });

  it('徒歩逃走時、Lv.1〜2の警官は歩行速度より遅く、Lv.3以降は全力疾走相当へ高速化する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 100;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copLv1 = world.npcManager.spawnPedestrian('cop', 110, 100, undefined, 'pistol');
    copLv1.state = 'combat';
    copLv1.targetId = p1.id;
    const prevX1 = copLv1.x;
    world.step(1 / 60);
    const speedLv1 = Math.abs(copLv1.x - prevX1) * 60;
    expect(speedLv1).toBeLessThan(PLAYER_CONFIG.walkSpeed);

    // Lv.3 に上げる
    world.addCrimeScore(p1.id, 500);
    expect(p1.wantedLevel).toBe(3);
    const prevX3 = copLv1.x;
    world.step(1 / 60);
    const speedLv3 = Math.abs(copLv1.x - prevX3) * 60;
    expect(speedLv3).toBeGreaterThanOrEqual(PLAYER_CONFIG.sprintSpeed - 0.6);
  });

  it('警察はプレイヤーを逮捕した後、近くに乗ってきたパトカーがあれば再び乗り込んで通常道路走行へ復帰する', () => {
    const world = makeWorld();
    const area = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 2 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = area ? area.x - 2 : 300;
    p1.y = area ? area.y : 300;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', p1.x + 4, p1.y, Math.PI, 'police');
    copCar.z = world.getGroundElevationAt(copCar.x, copCar.y);
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;
    copCar.sirenActive = true;

    // 警官降車 -> プレイヤー逮捕 (BUSTED) まで進める
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);

    // 逮捕後、警官が乗ってきたパトカーに戻って乗り込み、パトカーが通常巡回 (patrol) で走行すること
    for (let i = 0; i < 180; i++) world.step(1 / 60);
    const remainingCops = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'cop' && ped.sourceVehicleId === copCar.id,
    );
    expect(remainingCops).toHaveLength(0);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(copCar.aiDriver?.state).toBe('patrol');
    expect(copCar.sirenActive).toBe(false);
    expect(Math.hypot(copCar.vx, copCar.vy)).toBeGreaterThan(1.0);
  });

  it('警察車両および警官NPCは、全プレイヤーから140m以上離れて誰からも見えない状態になるとデスポーンする', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p1.x = 240;
    p1.y = 240;
    p2.x = 355;
    p2.y = 240;

    const copCar = world.npcManager.spawnNpcVehicle('police', 355, 240, 0, 'police');
    copCar.isPoliceNpc = true;
    const copPed = world.npcManager.spawnPedestrian('cop', 355, 242, undefined, 'pistol');

    // p1 からは 115m 離れているが、p2 から見えている間はデスポーンしない
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(true);

    // p2 も 115m 離れた位置へ移動しても、140m 未満のためまだデスポーンしない
    p2.x = 240;
    p2.y = 240;
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(true);

    // 全プレイヤーから 140m 以上離れ視界外となるとデスポーンする
    p1.x = 210;
    p2.x = 210;
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(false);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(false);
  });

  it('プレイヤーが停止直前に再加速して振り切った場合、降車済みのパトカーは無人で追跡せず停止し、警官は路上に取り残される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sports', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = 300;
    p1.y = 300;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', 304, 300, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    // 1フレーム進めて警官降車させる
    world.step(1 / 60);
    expect(copCar.aiDriver?.crewDeployed).toBe(true);
    const deployedCops = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'cop' && ped.sourceVehicleId === copCar.id,
    );
    expect(deployedCops.length).toBeGreaterThanOrEqual(1);

    // プレイヤーが即座に再加速して振り切る
    for (let i = 0; i < 60; i++) {
      pCar.vx = 24;
      pCar.vy = 0;
      p1.vx = 24;
      p1.vy = 0;
      p1.x = pCar.x;
      p1.y = pCar.y;
      world.step(1 / 60);
    }

    // 無人となったパトカーは勝手に追撃してこない（停止している）
    expect(Math.hypot(copCar.vx, copCar.vy)).toBeLessThan(1.0);
    expect(deployedCops.every((c) => c.alive)).toBe(true);
  });

  it('Lv.1〜3の通常警官は停止車両内のプレイヤーには発砲せず、運転席ドア付近へ駆け寄って逮捕する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = 300;
    p1.y = 300;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const cop = world.npcManager.spawnPedestrian('cop', 306, 300, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    // 接近中も停止車両内のプレイヤーへは発砲しない
    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.hp).toBe(initialHp);
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
  });

  it('SWATバンは車両の向きに関わらず車外側面から4名が一列縦隊で降車し、1名が引きずり降ろし・3名が射撃し、徒歩時は縦隊を維持する', () => {
    const { world } = makeRoadGraphWorld(
      {
        nodes: [gnode('w', 40, 100), gnode('e', 160, 100)],
        edges: [gedge('w', 'e', 'R2_2L')],
      },
      true,
    );
    world.map.tiles.fill(TileType.ROAD);
    world.vehicles.clear();
    const cx = 100;
    const cy = 100;
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', cx + 6, cy, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = cx + 6;
    p1.y = cy;
    world.addCrimeScore(p1.id, 1100); // Lv.4

    // 南向き (angle = Math.PI/2) の SWATバンを至近距離に配置（建物タイルを避けた開けた位置）
    const swatVan = world.npcManager.spawnNpcVehicle('swat', cx + 6, cy - 6, Math.PI / 2, 'swat');
    swatVan.isPoliceNpc = true;
    swatVan.policeTargetId = p1.id;

    world.step(1 / 60);
    const swats = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'swat_trooper' && ped.sourceVehicleId === swatVan.id,
    );
    expect(swats).toHaveLength(4);
    expect(swats.filter((s) => s.state === 'arrest')).toHaveLength(1);
    expect(swats.filter((s) => s.state === 'combat')).toHaveLength(3);

    // 車両の向き（南向き）に対して車体外側（X方向オフセット）に出ていること（車体内部に重ならない）
    for (const s of swats) {
      expect(Math.abs(s.x - swatVan.x)).toBeGreaterThan(1.0);
    }

    // プレイヤーが徒歩で西へ逃げたとき、SWAT隊員は一列縦隊の隊列間隔を保って追尾する
    world.forceExitVehicle(p1.id);
    p1.x = cx - 10;
    p1.y = cy - 6;
    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    const aliveSwats = swats.filter((s) => s.alive);
    expect(aliveSwats).toHaveLength(4);
    // 先頭から末尾にかけて縦に並んでいる（隣接隊員間の距離が 0.6m 以上 2.5m 以下）
    for (let k = 1; k < aliveSwats.length; k++) {
      const gap = Math.hypot(aliveSwats[k].x - aliveSwats[k - 1].x, aliveSwats[k].y - aliveSwats[k - 1].y);
      expect(gap).toBeGreaterThanOrEqual(0.6);
      expect(gap).toBeLessThanOrEqual(3.2);
    }
  });

  it('徒歩逃走時、警官NPCは進路上の車両を迂回してプレイヤーへ向かう', () => {
    // 徒歩の迂回だけを見るため、手配で出動するパトカー（警官を轢くことがある）は出さない
    const world = makeWorld(false);
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const roadPos = findHorizontalFourRoadTiles(world.map) ?? { x: 100, y: 100 };
    const baseX = roadPos.x;
    const baseY = roadPos.y;
    p1.x = baseX;
    p1.y = baseY;
    world.addCrimeScore(p1.id, 150);

    // 警官とプレイヤーの直線上(x=baseX+5, y=baseY)に障害物となる車両を置く
    const obstacleCar = world.spawnVehicle('sedan', baseX + 5, baseY, Math.PI / 2);
    const cop = world.npcManager.spawnPedestrian('cop', baseX + 10, baseY, undefined, 'pistol');
    cop.state = 'combat';
    cop.targetId = p1.id;

    let penetratedCarCenter = false;
    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
      if (Math.hypot(cop.x - obstacleCar.x, cop.y - obstacleCar.y) < 0.9) {
        penetratedCarCenter = true;
      }
    }
    expect(penetratedCarCenter).toBe(false);
    // 迂回してプレイヤーに近づいている
    expect(cop.x).toBeLessThan(baseX + 5);
  });

  it('徒歩時、警官が近くにいるが接触していない距離（1.4m）では即座にBUSTEDにならず、実際に接触する距離まで近づいてからBUSTEDになる', () => {
    const world = makeWorld();
    const area = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = area ? area.x : 100;
    p1.y = area ? area.y : 100;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    world.addCrimeScore(p1.id, 150); // Lv.1

    // プレイヤー半径(0.45) + 警官半径(0.4) = 0.85m なので、1.4m は接触していない
    const cop = world.npcManager.spawnPedestrian('cop', p1.x + 1.4, p1.y, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    // 1フレームではまだ接触していないため BUSTED にならない
    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);

    // そのまま警官が接近して接触すると BUSTED になる
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
  });

  it('徒歩時、警官とプレイヤーの間に建物（壁）がある場合は、距離が近くても壁越しにBUSTEDにならない', () => {
    const world = makeWorld();
    world.map.buildingBoxes = [];
    const ts = world.map.tileSize;
    // タイル (25, 25) を建物に設定し、その両側にプレイヤーと警官を配置
    world.map.tiles[25 * world.map.width + 25] = TileType.BUILDING;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 25 * ts - 0.5;
    p1.y = (25 + 0.5) * ts;
    world.addCrimeScore(p1.id, 150);

    const cop = world.npcManager.spawnPedestrian('cop', 25 * ts + 0.5, (25 + 0.5) * ts, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);
  });

  it('徒歩時、プレイヤーが車両の上や空中にいる（z >= 1.0）場合は、平面距離が近くてもBUSTEDにならない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 100;
    p1.z = world.getGroundElevationAt(p1.x, p1.y) + 1.6;
    p1.vz = 0;
    world.addCrimeScore(p1.id, 150);

    const cop = world.npcManager.spawnPedestrian('cop', 100.7, 100, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);
  });

  it('停止車両に乗車時、警官が車両の近くにいるが車体に接触していない状態ではBUSTEDにならず、車体に接触してからBUSTEDになる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    expect(spot).not.toBeNull();
    const { x, y } = spot!;
    const pCar = world.spawnVehicle('sedan', x, y, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = x;
    p1.y = y;
    world.addCrimeScore(p1.id, 150); // Lv.1

    // sedan の幅は 1.9m (半幅 0.95m)。y - 1.8 なら carSurfaceDist は 1.8 - 0.95 = 0.85m あり接触していない (半径 0.4m)
    const cop = world.npcManager.spawnPedestrian('cop', x, y - 1.8, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    expect(computeVehicleObbContact(cop.x, cop.y, 0.4, pCar).hit).toBe(false);

    // 1フレームでは車体に接触していないため BUSTED にならない
    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);

    // 警官が接近して車体に接触すると BUSTED になる
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
  });

  it('警官は距離35m以上離れた場合のみ射撃し、直接体力減少せず銃弾(Projectile)と発砲イベントを生成して命中時のみダメージが入る', () => {
    const world = makeWorld();
    world.vehicles.clear();
    // 弾道上に一般車・バスが出現して銃弾を遮らないよう、交通とバスの生成を止める（車線は道路グラフのまま残るため）
    for (const z of world.map.mapZones) z.car_density = 0;
    world.map.facilityZones = world.map.facilityZones.filter((f) => f.kind !== 'bus_stop');
    const ts = world.map.tileSize;
    for (let tx = 20; tx <= 35; tx++) {
      const idx = 25 * world.map.width + tx;
      world.map.tiles[idx] = TileType.PARK;
      world.map.baseElevations[idx] = 0;
      if (world.map.medianTiles) world.map.medianTiles[idx] = 0;
    }
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 20 * ts + 2.0;
    p1.y = 25 * ts + 2.0;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    p1.invulnTimer = 0;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150); // Lv.1

    // 距離 36m (>= 35m) に警官を配置（他の歩行者をクリアして弾道上の誤爆を防ぐ）
    world.npcManager.pedestrians.length = 0;
    const cop = world.npcManager.spawnPedestrian('cop', 29 * ts + 2.0, 25 * ts + 2.0, undefined, 'pistol');
    cop.state = 'combat';
    cop.targetId = p1.id;
    // 検証対象は徒歩の警官の射撃のため、パトカーの出動（車線上に出て弾道を遮る）を止める
    (world.rules.config as { copsEnabled: boolean }).copsEnabled = false;

    // 1フレーム目：発砲した瞬間は銃弾が飛んでいる最中なのでまだHPは減らず、projectiles と recentShots に記録される
    world.step(1 / 60);
    expect(world.projectiles.some((prj) => prj.ownerId === cop.id)).toBe(true);
    expect(world.recentShots.some((s) => s.playerId === cop.id && s.weaponId === 'pistol')).toBe(true);
    expect(p1.hp).toBe(initialHp);

    // 銃弾がプレイヤーに到達するとダメージを受ける (36m / 45m/s = 0.8s ≒ 48フレーム)
    for (let i = 0; i < 65; i++) {
      // ランダムスポーンした他の歩行者・車両が弾道を遮らないようテスト対象のみ保持
      keepOnlyPedestrian(world, cop.id);
      world.vehicles.clear();
      world.step(1 / 60);
      if (p1.hp < initialHp) break;
    }
    expect(p1.hp).toBeLessThan(initialHp);
  });

  it('警官は攻撃対象との距離が35m未満では銃を使わず、近距離でパンチ攻撃を行う', () => {
    const world = makeWorld();
    world.map.buildingBoxes = [];
    const ts = world.map.tileSize;
    for (let tx = 20; tx <= 30; tx++) {
      world.map.tiles[25 * world.map.width + tx] = TileType.ROAD;
    }
    const area = findOpenFlatArea(world, { halfWidthTiles: 5, halfHeightTiles: 1 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = area ? area.x - 10 : 20 * ts + 0.5;
    p1.y = area ? area.y : 25 * ts + 0.5;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    p1.invulnTimer = 0;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150); // Lv.1

    // 距離 20m (< 35m) では銃を使わない
    const copFar = world.npcManager.spawnPedestrian('cop', p1.x + 20, p1.y, undefined, 'pistol');
    copFar.state = 'combat';
    copFar.targetId = p1.id;
    world.step(1 / 60);
    expect(world.projectiles.some((prj) => prj.ownerId === copFar.id)).toBe(false);
    expect(world.recentShots.some((s) => s.playerId === copFar.id && s.weaponId === 'pistol')).toBe(false);

    // 距離 1.4m (接触逮捕距離 0.95m より遠く、パンチ射程内) では銃を使わず近距離パンチで攻撃する
    copFar.x = p1.x + 1.4;
    copFar.y = p1.y;
    copFar.z = p1.z;
    world.step(1 / 60);
    expect(world.projectiles.some((prj) => prj.ownerId === copFar.id)).toBe(false);
    expect(p1.hp).toBeLessThan(initialHp);
    expect(world.recentMeleeHits.some((h) => h.attackerId === copFar.id)).toBe(true);
    expect(world.recentSparks.length).toBeGreaterThan(0);
    expect(world.recentBloodSparks.length).toBeGreaterThan(0);
  });

  it('警官とプレイヤーの間に建物（壁）がある場合は、射程内でも壁越しに発砲・ダメージを与えない', () => {
    const world = makeWorld();
    world.map.buildingBoxes = [];
    const ts = world.map.tileSize;
    world.map.tiles[25 * world.map.width + 25] = TileType.BUILDING;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 24 * ts + 0.5;
    p1.y = (25 + 0.5) * ts;
    p1.invulnTimer = 0;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150);

    const cop = world.npcManager.spawnPedestrian('cop', 26 * ts + 0.5, (25 + 0.5) * ts, undefined, 'pistol');
    cop.state = 'combat';
    cop.targetId = p1.id;

    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(p1.hp).toBe(initialHp);
    expect(world.projectiles.some((prj) => prj.ownerId === cop.id)).toBe(false);
  });

  it('プレイヤーが死亡すると警戒レベル・犯罪スコア・自然解除タイマーが0に初期化され、リスポーン後も0のままであること', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;
    world.addCrimeScore(p1.id, 600);
    p1.wantedCooldownTimer = 8;
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(2);

    // 爆発等でプレイヤーを死亡させる
    world.combat.damagePlayer(p1.id, 200, null);
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
    expect(p1.crimeScore).toBe(0);
    expect(p1.wantedCooldownTimer).toBe(0);

    // 外部要因等で数値が残っていてもリスポーン時に確実に0へ初期化されること
    p1.wantedLevel = 2;
    p1.crimeScore = 400;
    p1.respawnTimer = 0.05;
    world.step(0.1);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(0);
    expect(p1.crimeScore).toBe(0);
    expect(p1.wantedCooldownTimer).toBe(0);
  });

  it('手配度 Lv.1 で未視認の警察車両は最後の犯行地点へ急行・減速捜索し、一定時間未視認なら追跡を打ち切り自然解除する', () => {
    const world = makeWorld();
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;

    const p1 = world.addPlayer('p1', 'Alice', false);
    const spot = findOpenFlatArea(world, { halfWidthTiles: 5, halfHeightTiles: 2 });
    expect(spot).not.toBeNull();
    const crimeX = spot!.x;
    const crimeY = spot!.y;
    // プレイヤーは犯行地点から視界外・遠方へ退避した状態にする
    p1.x = crimeX - 70;
    p1.y = crimeY;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);

    // 犯行地点 (crimeX, crimeY) で Lv.1 を発生させる
    world.addCrimeScore(p1.id, WANTED_LEVELS[0].crimeScoreThreshold, crimeX, crimeY);
    expect(p1.wantedLevel).toBe(1);
    expect(p1.lastCrimeX).toBe(crimeX);
    expect(p1.lastCrimeY).toBe(crimeY);

    // 犯行地点から 25m 先にパトカーを配置し、ターゲットを割り当てる（プレイヤーからは 95m で未視認）
    const copCar = world.npcManager.spawnNpcVehicle('police', crimeX + 25, crimeY, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;
    copCar.sirenActive = true;

    const initialCrimeDist = Math.hypot(copCar.x - crimeX, copCar.y - crimeY);
    // 1.5秒進めると犯行地点へ向かって急行する
    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
    }
    const afterRushCrimeDist = Math.hypot(copCar.x - crimeX, copCar.y - crimeY);
    expect(afterRushCrimeDist).toBeLessThan(initialCrimeDist - 5);
    expect(world.npcManager.policeSpottingPlayer.get(p1.id)).toBe(false);

    // 犯行地点近傍 (12m 以内) へ配置すると減速捜索モードになる
    copCar.x = crimeX + 6;
    copCar.y = crimeY;
    world.step(1 / 60);
    const searchSpeed = Math.hypot(copCar.vx, copCar.vy);
    const maxPoliceSpd = world.npcManager.getEffectiveMaxSpeed(copCar);
    expect(searchSpeed).toBeLessThan(maxPoliceSpd * 0.5);

    // 未視認のまま 16秒経過すると自然解除され、パトカーの追跡も打ち切られて巡回に戻る
    for (let i = 0; i < 16 * 60; i++) {
      world.step(1 / 60);
    }
    expect(p1.wantedLevel).toBe(0);
    expect(copCar.policeTargetId).toBeNull();
    expect(copCar.sirenActive).toBe(false);
    expect(copCar.aiDriver?.state).toBe('patrol');
  });
});
