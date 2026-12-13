import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ChunkRenderer } from '../src/game-app/engine/world/ChunkRenderer';
import { TerrainAssets } from '../src/game-app/engine/world/TerrainAssets';
import { WorldState } from '../src/game-app/game/WorldState';
import {
  compileCityMap,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../src/map/MapData';
import { generateDefaultTopology } from '../src/map/MapTopology';
import { createTestMapProject } from './helpers/testMapProject';
import { LANES_TEST_MAP } from './helpers/testMaps';

type CompiledCityMap = ReturnType<typeof compileCityMap>;

/**
 * 停止線と対向車線の整合性チェック
 *
 * 指定タイルが横断歩道かつ停止線を持つ場合に、対向車線側の横断歩道タイルに停止線が配置されていないことを検証する。
 * テスト内のネストした条件分岐を分離して認知的複雑度を抑えるために定義。
 * @param map - 検証対象の CityMap
 * @param tx - タイル X 座標
 * @param ty - タイル Y 座標
 * @returns 検証したペア数 (0〜2)
 */
function verifyStopLineOppositeLane(map: CompiledCityMap, tx: number, ty: number): number {
  const i = ty * map.width + tx;
  if (map.stopLines[i] <= 0 || map.crosswalks[i] <= 0) return 0;

  let checked = 0;
  const arrow = map.roadArrows[i];
  if ((arrow & ROAD_ARROW_DOWN) !== 0 && (map.roadArrows[i - 1] & ROAD_ARROW_UP) !== 0 && map.crosswalks[i - 1] > 0) {
    // 北側横断歩道: 東側(DOWN)が進入側(stopLine=1)、西側(UP)は流出側(stopLine=0)
    expect(map.stopLines[i - 1]).toBe(0);
    checked++;
  }
  if (
    (arrow & ROAD_ARROW_RIGHT) !== 0 &&
    (map.roadArrows[i + map.width] & ROAD_ARROW_LEFT) !== 0 &&
    map.crosswalks[i + map.width] > 0
  ) {
    // 西側横断歩道: 北側(RIGHT)が進入側(stopLine=1)、南側(LEFT)は流出側(stopLine=0)
    expect(map.stopLines[i + map.width]).toBe(0);
    checked++;
  }
  return checked;
}

/**
 * 連続8タイルの東向き直線車線判定
 *
 * 指定された開始座標から東方向8タイルが横断歩道・分離帯なしの東向き道路であるか判定する。
 * `findStraightEastLane` の多重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 判定対象のマップ
 * @param tx - 開始タイル X 座標
 * @param ty - 開始タイル Y 座標
 * @returns 条件を満たす場合 true
 */
function isStraightEastSegment(map: CompiledCityMap, tx: number, ty: number): boolean {
  for (let k = 0; k < 8; k++) {
    const i = ty * map.width + (tx + k);
    if (
      map.tiles[i] !== TileType.ROAD ||
      map.roadArrows[i] !== ROAD_ARROW_RIGHT ||
      map.crosswalks[i] > 0 ||
      map.medianTiles[i] > 0
    ) {
      return false;
    }
  }
  return true;
}

/**
 * 東向き直線車線の開始タイル検索
 *
 * 横断歩道や中央分離帯を含まない連続8タイルの東向き道路区間を探す。
 * テストケース内の多重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @returns 見つかった開始タイル座標。存在しない場合は null
 */
function findStraightEastLane(map: CompiledCityMap): { tx: number; ty: number } | null {
  for (let ty = 4; ty < map.height - 4; ty++) {
    for (let tx = 6; tx < map.width - 12; tx++) {
      if (isStraightEastSegment(map, tx, ty)) {
        return { tx, ty };
      }
    }
  }
  return null;
}

/**
 * 東向きから南向きへ曲がる交差点角タイルの検索
 *
 * 東向き進入から南向き車線へ右折（左側通行の外回り）可能な交差点タイルを探索する。
 * テストケース内の多重ループと条件式を分離して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @returns 見つかった交差点タイル座標。存在しない場合は null
 */
function findEastToSouthCornerTile(map: CompiledCityMap): { tx: number; ty: number } | null {
  for (let ty = 4; ty < map.height - 6; ty++) {
    for (let tx = 4; tx < map.width - 6; tx++) {
      const i = ty * map.width + tx;
      const iLeft = ty * map.width + (tx - 1);
      const iLeftNorth = (ty - 1) * map.width + (tx - 1);
      const iDown = (ty + 1) * map.width + tx;
      const iDown2 = (ty + 2) * map.width + tx;
      const iDownLeft = (ty + 1) * map.width + (tx + 1);
      if (
        map.tiles[i] === TileType.ROAD &&
        map.tiles[iLeft] === TileType.ROAD &&
        map.tiles[iDown] === TileType.ROAD &&
        map.tiles[iDown2] === TileType.ROAD &&
        (map.roadArrows[iLeft] & ROAD_ARROW_RIGHT) !== 0 &&
        (map.roadArrows[iLeftNorth] & ROAD_ARROW_RIGHT) === 0 &&
        (map.roadArrows[i] & ROAD_ARROW_DOWN) !== 0 &&
        map.roadArrows[iDown] === ROAD_ARROW_DOWN &&
        map.roadArrows[iDown2] === ROAD_ARROW_DOWN &&
        (map.roadArrows[iDownLeft] & ROAD_ARROW_DOWN) === 0
      ) {
        return { tx, ty };
      }
    }
  }
  return null;
}

describe('左側通行 (Left-Hand Traffic) 仕様', () => {
  it('東西道路は北側車線が東向き(RIGHT)、南側車線が西向き(LEFT)の左側通行になっていること', () => {
    const topo = generateDefaultTopology('tokyo');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'tokyo');

    // 横断歩道・交差点コア以外の純粋な東西道路区間を探す
    let foundHorizontal = false;
    for (let ty = 3; ty < map.height - 4; ty++) {
      for (let tx = 4; tx < map.width - 4; tx++) {
        const iTop = ty * map.width + tx;
        const iBot = (ty + 1) * map.width + tx;
        const iAbove = (ty - 1) * map.width + tx;
        const iBelow = (ty + 2) * map.width + tx;
        if (
          map.tiles[iTop] === TileType.ROAD &&
          map.tiles[iBot] === TileType.ROAD &&
          map.tiles[iAbove] !== TileType.ROAD &&
          map.tiles[iBelow] !== TileType.ROAD &&
          map.crosswalks[iTop] === 0 &&
          map.crosswalks[iBot] === 0 &&
          map.medianTiles[iTop] === 0 &&
          map.medianTiles[iBot] === 0
        ) {
          // 2タイル幅の東西道路: 北側(iTop)は東向き(RIGHT)、南側(iBot)は西向き(LEFT)
          expect(map.roadArrows[iTop] & ROAD_ARROW_RIGHT).toBeTruthy();
          expect(map.roadArrows[iTop] & ROAD_ARROW_LEFT).toBe(0);
          expect(map.roadArrows[iBot] & ROAD_ARROW_LEFT).toBeTruthy();
          expect(map.roadArrows[iBot] & ROAD_ARROW_RIGHT).toBe(0);
          foundHorizontal = true;
          break;
        }
      }
      if (foundHorizontal) break;
    }
    expect(foundHorizontal).toBe(true);
  });

  it('南北道路は西側車線が北向き(UP)、東側車線が南向き(DOWN)の左側通行になっていること', () => {
    const topo = generateDefaultTopology('tokyo');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'tokyo');

    let foundVertical = false;
    for (let ty = 4; ty < map.height - 4; ty++) {
      for (let tx = 3; tx < map.width - 4; tx++) {
        const iLeft = ty * map.width + tx;
        const iRight = ty * map.width + (tx + 1);
        const iWest = ty * map.width + (tx - 1);
        const iEast = ty * map.width + (tx + 2);
        if (
          map.tiles[iLeft] === TileType.ROAD &&
          map.tiles[iRight] === TileType.ROAD &&
          map.tiles[iWest] !== TileType.ROAD &&
          map.tiles[iEast] !== TileType.ROAD &&
          map.crosswalks[iLeft] === 0 &&
          map.crosswalks[iRight] === 0 &&
          map.medianTiles[iLeft] === 0 &&
          map.medianTiles[iRight] === 0
        ) {
          expect(map.roadArrows[iLeft] & ROAD_ARROW_UP).toBeTruthy();
          expect(map.roadArrows[iLeft] & ROAD_ARROW_DOWN).toBe(0);
          expect(map.roadArrows[iRight] & ROAD_ARROW_DOWN).toBeTruthy();
          expect(map.roadArrows[iRight] & ROAD_ARROW_UP).toBe(0);
          foundVertical = true;
          break;
        }
      }
      if (foundVertical) break;
    }
    expect(foundVertical).toBe(true);
  });

  it('停止線 (stopLines) は交差点の進入車線（左側通行側）のみに配置され、対向車線には配置されないこと', () => {
    const topo = generateDefaultTopology('tokyo');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'tokyo');

    let checkedStopPairs = 0;
    // 2タイル幅以上の横断歩道行で、進入側のみ stopLine=1、流出側は stopLine=0 であることを確認
    for (let ty = 2; ty < map.height - 2; ty++) {
      for (let tx = 2; tx < map.width - 2; tx++) {
        checkedStopPairs += verifyStopLineOppositeLane(map, tx, ty);
      }
    }
    expect(checkedStopPairs).toBeGreaterThan(0);
  });

  it('NPC車両は対向車線（右側）にいる場合、左側車線へ復帰するように操舵すること', () => {
    const project = createTestMapProject();
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    (world as unknown as { laneNetwork: null }).laneNetwork = null;
    const { map } = world;

    // 東西2車線道路を手動構築: ty=20 が東向き(RIGHT・左側車線)、ty=21 が西向き(LEFT・対向車線)
    const targetTy = 20;
    for (let tx = 10; tx < 40; tx++) {
      const iTop = targetTy * map.width + tx;
      const iBot = (targetTy + 1) * map.width + tx;
      map.tiles[iTop] = TileType.ROAD;
      map.tiles[iBot] = TileType.ROAD;
      map.roadArrows[iTop] = ROAD_ARROW_RIGHT;
      map.roadArrows[iBot] = ROAD_ARROW_LEFT;
      map.crosswalks[iTop] = 0;
      map.crosswalks[iBot] = 0;
      map.medianTiles[iTop] = 0;
      map.medianTiles[iBot] = 0;
    }

    const startX = 20 * map.tileSize + map.tileSize * 0.5;
    const startY = (targetTy + 1 + 0.5) * map.tileSize;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = startX;
    p1.y = startY + 35;

    // 東向き (angle = 0) のNPC車両を、わざと南側の対向車線 (targetTy + 1) に配置
    const npc = world.npcManager.spawnNpcVehicle('sedan', startX, startY, 0);
    npc.aiControlMode = 'physics';
    npc.vx = 8;

    for (let i = 0; i < 45; i++) {
      world.step(1 / 60);
    }

    // 左側車線（北側、Yが減少する方向）へ移動していること
    expect(npc.y).toBeLessThan(startY - 0.5);
  });

  it('ChunkRenderer の停止線レイヤーは進入車線（左側通行側）の数と一致し、不要な矢印標示レイヤーを持たないこと', () => {
    const assets = new TerrainAssets();
    expect(assets.getTexture('road_lane_arrow')).toBeUndefined();

    const topo = generateDefaultTopology('tokyo');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'tokyo');
    const renderer = new ChunkRenderer(map, 'noon', assets);

    expect(renderer.group.getObjectByName('road_lane_arrow_layer')).toBeUndefined();

    let expectedStopCount = 0;
    for (let i = 0; i < map.stopLines.length; i++) {
      if (map.stopLines[i] > 0) expectedStopCount++;
    }
    const stopLineLayer = renderer.group.getObjectByName('road_stop_line_layer') as THREE.InstancedMesh | undefined;
    expect(stopLineLayer).toBeInstanceOf(THREE.InstancedMesh);
    expect(stopLineLayer!.count).toBe(expectedStopCount);
  });

  it('NPC車両は各道路の車線数に合わせて走行し、レーン中心に沿って走ること（1車線・2車線・3車線・交差点旋回後）', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: LANES_TEST_MAP,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const { map } = world;
    const ts = map.tileSize;

    // プレイヤーを遠方に退避
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 4;
    p1.y = 4;

    // 1) 片側1車線(R1_2L)および片側2車線以上の東西道路で、レーン中心から1.2mズレた位置から走らせてもレーン中心に収束すること
    const foundLane = findStraightEastLane(map);
    expect(foundLane).not.toBeNull();

    const startX = (foundLane!.tx + 0.5) * ts;
    const laneCenterY = (foundLane!.ty + 0.5) * ts;
    p1.x = startX;
    p1.y = laneCenterY + 35;
    const npc = world.npcManager.spawnNpcVehicle('sedan', startX, laneCenterY + 1.2, 0);
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
    }
    expect(world.vehicles.has(npc.id)).toBe(true);
    // 車線の中心に沿っていること（車線は車線ネットワークの定義。npc_vehicle_ai_spec.md §7.1）
    expect(world.laneNetwork?.nearestLane(npc.x, npc.y, npc.angle)?.dist ?? Infinity).toBeLessThan(0.35);

    // 2) ダミーモード車両が交差点タイル進入直後に曲がっても、曲がった先の車線中心から大きくズレないこと
    world.vehicles.clear();
    const cornerTile = findEastToSouthCornerTile(map);
    if (cornerTile) {
      // 交差点の1タイル手前から東向きで進入し、交差点で南向きに曲がるケース
      const enterX = (cornerTile.tx - 0.5) * ts;
      const enterY = (cornerTile.ty + 0.5) * ts;
      p1.x = enterX;
      p1.y = enterY + 35;
      const turnNpc = world.npcManager.spawnNpcVehicle('sedan', enterX, enterY, 0);
      // 強制的に角で南向き(PI/2)に曲がる状況を模擬するため、交差点タイルの矢印を一時的にDOWNのみにするか直進不可にする
      const cornerIdx = cornerTile.ty * map.width + cornerTile.tx;
      const origArrow = map.roadArrows[cornerIdx];
      map.roadArrows[cornerIdx] = ROAD_ARROW_DOWN;
      for (let i = 0; i < 60; i++) {
        world.step(1 / 60);
      }
      map.roadArrows[cornerIdx] = origArrow;
      const turnTx = Math.floor(turnNpc.x / ts);
      const targetLaneCenterX = (turnTx + 0.5) * ts;
      expect(Math.abs(turnNpc.x - targetLaneCenterX)).toBeLessThan(0.45);
    }
  });
});
