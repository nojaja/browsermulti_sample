import { describe, expect, it } from 'vitest';
import { WANTED_LEVELS } from '../../../../../src/game-app/game/constants';
import type { WorldState } from '../../../../../src/game-app/game/WorldState';
import { TileType } from '../../../../../src/map/MapData';
import { findOpenFlatArea } from '../../../../helpers/world/openArea';
import { gedge, gnode, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';
import { createShibuyaTestWorld } from '../../../../helpers/world/testMapProject';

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
 * テスト用ワールド生成
 *
 * shibuya マップのテスト用 WorldState を生成する。
 * 警察警戒レベルおよび追跡 AI の検証で共通の初期環境を用意するために定義。
 * @param copsEnabled - 警察システムを有効にするかどうか（省略時は true）
 * @param maxWantedLevel - 最大手配度レベル（省略時は 6）
 * @returns テスト用に初期化された WorldState インスタンス
 */

describe('police_wanted_ai_spec.md §1: 警戒レベル上昇・解除・視認ルール', () => {
  it('一般車両は炎上段階では反応せず、爆発した瞬間に Lv.1 が点灯する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('compact', p1.x + 12, p1.y, 0);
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    // パトカー (+12m) との間に建物や段差が無い直線道路上にプレイヤーを置く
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

    // パトカーを近距離に配置して視認状態にする（Lv.1〜2 の徒歩突撃停車距離 10.2m より外に置き、降車逮捕を起こさない。police_wanted_ai_spec §3.4）
    const copCar = world.npcManager.spawnNpcVehicle('police', p1.x + 12, p1.y, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    // 16秒間近くで視認させ続けても Lv.1 のまま
    for (let i = 0; i < 16 * 60; i++) {
      copCar.x = p1.x + 12;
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('compact', 300, 300, 0);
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
    const pCar = world.spawnVehicle('compact', baseX + 12, baseY, 0);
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
      if (cop1.aiDriver?.policeTacticalState === 'CUT_IN_BLOCK' || cop1.aiDriver?.policeTacticalState === 'PIN_HOLD') {
        sawCutInOrPin = true;
      }
    }

    expect(cop1.aiDriver?.policeRole).toBe('LEAD_CUTTER');
    expect(cop2.aiDriver?.policeRole).toBe('REAR_PINCHER');
    expect(sawOvertakeRight).toBe(true);
    expect(sawCutInOrPin).toBe(true);
  });

  it('対向車線からの迎撃車はHEAD_ON_INTERCEPTORとなり、すり抜けられた場合はRECOVERYへ遷移する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('compact', 280, 300, 0);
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
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('compact', 300, 300, 0);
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
