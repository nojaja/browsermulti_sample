import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { packTar, unpackTar } from '../../../src/domain/map/tar';
import {
  assembleMapProjectFromV4,
  splitMapProjectToV4,
  tarEntriesToV4Parts,
  v4PartsToTarEntries,
} from '../../../src/domain/map/v4ChunkArchive';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { packV4MapTarGz, unpackV4MapTarGz } from '../../../src/map/storage/v4TarGz';

/**
 * テスト用サンプルマッププロジェクトを生成する
 * @returns MapProject
 */
function createSampleProject(): MapProject {
  return {
    version: '3.0',
    id: 'test_v4_map',
    spec: {
      id: 'test_v4_map',
      name: 'テストv4マップ',
      description: 'チャンク分割テスト用',
      chunksX: 2,
      chunksY: 2,
      seed: 12345,
      hasCircularTrain: false,
      biomes: [
        {
          id: 'shibuya_neon',
          name: '渋谷',
          color: '#f43f5e',
          carDensity: 500,
          carMultiplier: 1,
        },
      ],
    },
    nodes: [
      { id: 'n1', x: 50, y: 50, z: 0 },
      { id: 'n2', x: 350, y: 350, z: 0 },
    ],
    edges: [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: 16 * 16 }, (_, i) => ({
      z: i >= 128 ? 4 : 0,
      slopeNorth: true,
      slopeEast: true,
      slopeSouth: true,
      slopeWest: true,
    })),
    objects: [
      { id: 'obj1', kind: 'lamp', x: 20, y: 20, z: 0, rotationRad: 0, heightMode: 'terrain' },
      { id: 'obj2', kind: 'vending', x: 250, y: 250, z: 4, rotationRad: 1.5, heightMode: 'terrain' },
    ],
    chunkBiomes: {
      '0,0': 'shibuya_neon',
      '1,1': 'shibuya_neon',
    },
    tileRoles: {
      '1,1': 'residential',
      '25,25': 'commercial',
    },
  };
}

describe('v4 tar / chunk archive', () => {
  it('tar のパックとアンパックで日本語テキスト・バイナリが完全に往復すること', () => {
    const entries = [
      { name: 'meta.json', data: new TextEncoder().encode(JSON.stringify({ name: '渋谷テスト' })) },
      { name: 'chunks/0_0.json', data: new Uint8Array([1, 2, 3, 4, 5, 255]) },
    ];
    const tarBytes = packTar(entries);
    expect(tarBytes.byteLength % 512).toBe(0);
    const restored = unpackTar(tarBytes);
    expect(restored).toHaveLength(2);
    expect(restored[0].name).toBe('meta.json');
    expect(new TextDecoder().decode(restored[0].data)).toBe('{"name":"渋谷テスト"}');
    expect(restored[1].name).toBe('chunks/0_0.json');
    expect(Array.from(restored[1].data)).toEqual([1, 2, 3, 4, 5, 255]);
  });

  it('MapProject をチャンク単位に分割し、再結合で元の構造を完全に復元できること', () => {
    const project = createSampleProject();
    const { meta, chunks } = splitMapProjectToV4(project, 1000);
    expect(meta.version).toBe('4.0');
    expect(meta.id).toBe('test_v4_map');
    expect(chunks).toHaveLength(4);

    const c00 = chunks.find((c) => c.cx === 0 && c.cy === 0);
    const c11 = chunks.find((c) => c.cx === 1 && c.cy === 1);
    expect(c00?.terrainCells).toHaveLength(64);
    expect(c00?.objects.map((o) => o.id)).toEqual(['obj1']);
    expect(c00?.tileRoles).toEqual({ '1,1': 'residential' });

    expect(c11?.terrainCells).toHaveLength(64);
    expect(c11?.objects.map((o) => o.id)).toEqual(['obj2']);
    expect(c11?.tileRoles).toEqual({ '25,25': 'commercial' });

    const assembled = assembleMapProjectFromV4(meta, chunks);
    expect(assembled.spec).toEqual(project.spec);
    expect(assembled.terrainCells).toHaveLength(256);
    expect(assembled.objects).toHaveLength(2);
    expect(assembled.tileRoles).toEqual(project.tileRoles);
  });

  it('tar.gz パックとアンパックで v4 マップが完全に往復すること', () => {
    const project = createSampleProject();
    const tarGz = packV4MapTarGz(project, 2000);
    expect(tarGz[0]).toBe(0x1f);
    expect(tarGz[1]).toBe(0x8b);

    const { meta, chunks } = unpackV4MapTarGz(tarGz);
    expect(meta.id).toBe('test_v4_map');
    expect(chunks).toHaveLength(4);

    const entries = v4PartsToTarEntries(meta, chunks);
    const roundtrip = tarEntriesToV4Parts(entries);
    expect(roundtrip.meta.id).toBe('test_v4_map');
    expect(roundtrip.chunks).toHaveLength(4);
  });

  it('HTTP 自動解凍などで生 tar バイナリが渡された場合も unpackV4MapTarGz で復元できること', () => {
    const project = createSampleProject();
    const { meta, chunks } = splitMapProjectToV4(project, 2000);
    const rawTar = packTar(v4PartsToTarEntries(meta, chunks));
    const restored = unpackV4MapTarGz(rawTar);
    expect(restored.meta.id).toBe('test_v4_map');
    expect(restored.chunks).toHaveLength(4);
  });

  it('実マップデータ (shibuya.json) を split -> tar.gz -> unpack -> assemble しても整合すること', () => {
    const shibuyaPath = path.resolve('assets/map/v3/shibuya.json');
    const raw = JSON.parse(fs.readFileSync(shibuyaPath, 'utf8')) as MapProject;
    const tarGz = packV4MapTarGz(raw);
    const { meta, chunks } = unpackV4MapTarGz(tarGz);
    expect(chunks).toHaveLength(raw.spec.chunksX * raw.spec.chunksY);
    const restored = assembleMapProjectFromV4(meta, chunks);
    expect(restored.nodes).toHaveLength(raw.nodes.length);
    expect(restored.edges).toHaveLength(raw.edges.length);
    expect(restored.terrainCells).toHaveLength(raw.terrainCells.length);
    expect(restored.objects ?? []).toHaveLength((raw.objects ?? []).length);
  });
});
