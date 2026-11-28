import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ChunkRenderer } from '../src/engine/ChunkRenderer';
import { TerrainAssets } from '../src/engine/TerrainAssets';
import { WorldState } from '../src/game/WorldState';
import {
  compileCityMap,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../src/map/MapData';
import { generateDefaultTopology } from '../src/map/MapTopology';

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
        const i = ty * map.width + tx;
        if (map.stopLines[i] > 0 && map.crosswalks[i] > 0) {
          // 隣に対向車線の横断歩道タイルがあるか（南北道路の東西並び、または東西道路の南北並び）
          const arrow = map.roadArrows[i];
          if ((arrow & ROAD_ARROW_DOWN) !== 0 && (map.roadArrows[i - 1] & ROAD_ARROW_UP) !== 0 && map.crosswalks[i - 1] > 0) {
            // 北側横断歩道: 東側(DOWN)が進入側(stopLine=1)、西側(UP)は流出側(stopLine=0)
            expect(map.stopLines[i - 1]).toBe(0);
            checkedStopPairs++;
          }
          if ((arrow & ROAD_ARROW_RIGHT) !== 0 && (map.roadArrows[i + map.width] & ROAD_ARROW_LEFT) !== 0 && map.crosswalks[i + map.width] > 0) {
            // 西側横断歩道: 北側(RIGHT)が進入側(stopLine=1)、南側(LEFT)は流出側(stopLine=0)
            expect(map.stopLines[i + map.width]).toBe(0);
            checkedStopPairs++;
          }
        }
      }
    }
    expect(checkedStopPairs).toBeGreaterThan(0);
  });

  it('NPC車両は対向車線（右側）にいる場合、左側車線へ復帰するように操舵すること', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'tokyo',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const { map } = world;

    // 北側(RIGHT)と南側(LEFT)の2車線東西道路を探す
    let targetTy = -1;
    let targetTx = -1;
    for (let ty = 4; ty < map.height - 4; ty++) {
      for (let tx = 6; tx < map.width - 10; tx++) {
        const iTop = ty * map.width + tx;
        const iBot = (ty + 1) * map.width + tx;
        if (
          map.tiles[iTop] === TileType.ROAD &&
          map.tiles[iBot] === TileType.ROAD &&
          map.roadArrows[iTop] === ROAD_ARROW_RIGHT &&
          map.roadArrows[iBot] === ROAD_ARROW_LEFT &&
          map.crosswalks[iTop] === 0 &&
          map.crosswalks[iBot] === 0 &&
          map.medianTiles[iTop] === 0 &&
          map.medianTiles[iBot] === 0
        ) {
          targetTy = ty;
          targetTx = tx;
          break;
        }
      }
      if (targetTy >= 0) break;
    }
    expect(targetTy).toBeGreaterThan(0);

    // プレイヤーを遠くに退避
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 4;
    p1.y = 4;

    // 東向き (angle = 0) のNPC車両を、わざと南側の対向車線 (targetTy + 1) に配置
    const startX = (targetTx + 0.5) * map.tileSize;
    const startY = (targetTy + 1 + 0.5) * map.tileSize;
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
});
