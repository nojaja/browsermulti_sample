import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getProjectWalkSurface } from '../../../src/domain/road/walkSurface';
import {
  extractTarGzToOpfs,
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { V4ChunkSceneStreamer } from '../../../src/map/storage/v4ChunkStreamer';
import { packV4MapTarGz } from '../../../src/map/storage/v4TarGz';
import { readTestMapProject, SLOPE_STREAM_TEST_MAP } from '../../helpers/map/testMaps';

/** 描いた路面と接地面の高さの許容差 [m]（タイヤ痕の浮かせ量 0.18m より小さくする） */
const TOLERANCE = 0.1;

/**
 * 真下へ光線を飛ばし、接地面に最も近い描画面との高さの差を返す
 * @param group シーン
 * @param x ワールド X
 * @param y ワールド Y
 * @param ground 接地面の高さ
 * @returns 高さの差の絶対値 [m]（何も無ければ Infinity）
 */
function gapToRenderedSurface(group: THREE.Group, x: number, y: number, ground: number): number {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 200, y), new THREE.Vector3(0, -1, 0));
  const hits = ray.intersectObject(group, true);
  return Math.min(Number.POSITIVE_INFINITY, ...hits.map((h) => Math.abs(h.point.y - ground)));
}

describe('坂道のマップの逐次読込', () => {
  beforeEach(() => setV4MapStorageAdapter(new InMemoryMapFsAdapter()));
  afterEach(() => resetV4MapStorageAdapter());

  it('読み込み範囲の境界でも、後から読み込んだチャンクでも、描いた車道の高さが接地面と一致する', async () => {
    const project = readTestMapProject(SLOPE_STREAM_TEST_MAP);
    const mapId = 'slope_stream_test';
    await extractTarGzToOpfs(mapId, packV4MapTarGz(project), 'cache');
    const surface = getProjectWalkSurface(project);
    const group = new THREE.Group();
    const streamer = new V4ChunkSceneStreamer(group, mapId, 'cache', {
      loadRadiusMeters: 150,
      unloadRadiusMeters: 2000,
      wholeMap: project,
    });
    /**
     * 東西の車道の各地点で、描いた路面と接地面の差を調べる
     * @param xs 調べる X の一覧
     * @returns 許容差を超えた地点
     */
    const findGaps = (xs: number[]): string[] => {
      group.updateMatrixWorld(true);
      return xs.flatMap((x) => {
        const ground = surface.heightAt(x, 97) ?? Number.NaN;
        const gap = gapToRenderedSurface(group, x, 97, ground);
        return gap <= TOLERANCE ? [] : [`x=${x} 接地面=${ground.toFixed(2)} 差=${gap.toFixed(2)}`];
      });
    };

    await streamer.initAt(300, 100);
    expect(streamer.getLoadedChunkKeys()).not.toContain('2,0');
    expect(findGaps([210, 250, 300, 350, 380, 395])).toEqual([]);

    streamer.update({ x: 700, y: 100 }, 1);
    await streamer.waitForPendingLoads();
    expect(findGaps([610, 650, 690, 720, 760, 790])).toEqual([]);
    streamer.dispose();
  });
});
