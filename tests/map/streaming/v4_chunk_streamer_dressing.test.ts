import * as THREE from 'three';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { buildingGroundWalls, type StreetDressingPlan } from '../../../src/domain/placement/streetDressing';
import { getProjectStreetFront } from '../../../src/domain/placement/streetFront';
import {
  extractTarGzToOpfs,
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { V4ChunkSceneStreamer } from '../../../src/map/storage/v4ChunkStreamer';
import { packV4MapTarGz } from '../../../src/map/storage/v4TarGz';
import { readTestMapProject } from '../../helpers/map/testMaps';

beforeEach(() => setV4MapStorageAdapter(new InMemoryMapFsAdapter()));
afterEach(() => resetV4MapStorageAdapter());

it('一部のチャンクだけ読み込んで始めても、日除け・のぼり旗は全域のデータどおりで、建物の無い所には置かない', async () => {
  const project = readTestMapProject('shibuya');
  await extractTarGzToOpfs('dressing_test', packV4MapTarGz(project), 'cache');
  const group = new THREE.Group();
  const streamer = new V4ChunkSceneStreamer(group, 'dressing_test', 'cache', {
    loadRadiusMeters: 100,
    wholeMap: project,
    sceneOptions: { streetDressing: true },
  });
  await streamer.initAt(100, 100);
  expect(streamer.getLoadedChunkKeys()).toEqual(['0,0']);

  const plan = (group.userData.v3StreamCache as { streetDressing: StreetDressingPlan }).streetDressing;
  expect(plan.awnings.length).toBeGreaterThan(10);
  expect(plan).toEqual(getProjectStreetFront(project));

  const walls = buildProceduralEnvironment(project).buildings.flatMap(buildingGroundWalls);
  const detached = plan.awnings.filter(
    (a) =>
      !walls.some((w) => {
        const dx = a.x - w.a[0];
        const dy = a.y - w.a[1];
        const along = (dx * (w.b[0] - w.a[0]) + dy * (w.b[1] - w.a[1])) / w.length;
        return Math.abs(dx * w.nx + dy * w.ny) < 0.05 && along >= 0 && along <= w.length;
      }),
  );
  expect(detached).toEqual([]);
  streamer.dispose();
});
