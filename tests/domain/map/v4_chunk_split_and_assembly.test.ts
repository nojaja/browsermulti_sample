import { describe, expect, it } from 'vitest';
import {
  assembleMapProjectFromV4,
  splitMapProjectToV4,
  tarEntriesToV4Parts,
  v4PartsToTarEntries,
  type V4MapChunkData,
} from '../../../src/domain/map/v4ChunkArchive';
import type { MapObjectPlacement, MapProject, TerrainCell } from '../../../src/domain/schema/mapSchema';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 横 3 × 縦 2 チャンク（地形 24×16 セル・配置 60×40 ブロック・600×400m）のマップ
 * @param patch 上書き
 * @returns マップ
 */
function project(patch: Partial<MapProject> = {}): MapProject {
  return { ...createTestMapProject({ chunksX: 3, chunksY: 2 }), ...patch };
}

/**
 * 高さだけのセル
 * @param z 高さ
 * @returns セル
 */
const cell = (z: number): TerrainCell => ({ z, slopeEast: true, slopeSouth: true });

/**
 * 街灯
 * @param id ID
 * @param x X
 * @param y Y
 * @returns 配置物
 */
const lamp = (id: string, x: number, y: number): MapObjectPlacement => ({
  id,
  kind: 'lamp',
  x,
  y,
  z: 0,
  rotationRad: 0,
  heightMode: 'terrain',
});

/**
 * 空のチャンク
 * @param cx 列
 * @param cy 行
 * @param patch 上書き
 * @returns チャンク
 */
const chunkOf = (cx: number, cy: number, patch: Partial<V4MapChunkData> = {}): V4MapChunkData => ({
  cx,
  cy,
  terrainCells: [],
  tileRoles: {},
  objects: [],
  ...patch,
});

describe('チャンクへの分割', () => {
  it('地形・タイルの役割・配置物を、位置の属するチャンクへ入れる', () => {
    const { chunks } = splitMapProjectToV4(
      project({
        terrainCells: Array.from({ length: 24 * 16 }, (_, i) => cell(i)),
        tileRoles: { '0,0': 'park', '19,20': 'plaza', '20,19': 'water', '59,39': 'office' },
        objects: [lamp('a', 199, 200), lamp('b', 200, 199), lamp('c', 599, 399)],
        chunkBiomes: { '1,0': 'neon' },
      }),
    );
    expect(chunks.map((c) => [c.cx, c.cy, c.biome])).toEqual([
      [0, 0, undefined],
      [1, 0, 'neon'],
      [2, 0, undefined],
      [0, 1, undefined],
      [1, 1, undefined],
      [2, 1, undefined],
    ]);
    // 先頭 = 行×24 + 列、2 行目の先頭はその 24 先
    expect(chunks.map((c) => [c.terrainCells.length, c.terrainCells[0].z, c.terrainCells[8].z])).toEqual([
      [64, 0, 24],
      [64, 8, 32],
      [64, 16, 40],
      [64, 192, 216],
      [64, 200, 224],
      [64, 208, 232],
    ]);
    expect(chunks.map((c) => Object.keys(c.tileRoles).join(' '))).toEqual(['0,0', '20,19', '', '19,20', '', '59,39']);
    expect(chunks.map((c) => c.objects.map((o) => o.id).join(' '))).toEqual(['', 'b', '', 'a', '', 'c']);
  });

  it('マップの外の役割と配置物は、最も近い端のチャンクへ入れる', () => {
    const { chunks } = splitMapProjectToV4(
      project({
        tileRoles: { '-1,-1': 'park', '60,40': 'plaza' },
        objects: [lamp('a', -5, -5), lamp('b', 600, 400), lamp('c', 5000, -5)],
      }),
    );
    expect(chunks.map((c) => Object.keys(c.tileRoles).join(' '))).toEqual(['-1,-1', '', '', '', '', '60,40']);
    expect(chunks.map((c) => c.objects.map((o) => o.id).join(' '))).toEqual(['a', '', 'c', '', '', 'b']);
  });

  it('大きさが 0 のマップも 1 チャンクとし、役割や配置物が無くてもよい', () => {
    const base = project({ terrainCells: [cell(5)], tileRoles: undefined, objects: undefined, chunkBiomes: undefined });
    const { chunks } = splitMapProjectToV4({ ...base, spec: { ...base.spec, chunksX: 0, chunksY: 0 } });
    expect(chunks).toEqual([chunkOf(0, 0, { terrainCells: [cell(5)] })]);
  });

  it('ID はマップの情報、マップ自体、untitled の順に決め、更新時刻を記録する', () => {
    /**
     * 書き出される ID
     * @param specId マップの情報の ID
     * @param id マップ自体の ID
     * @returns [ID, 情報の ID]
     */
    const ids = (specId: string, id?: string) => {
      const p = project({ id });
      const { meta } = splitMapProjectToV4({ ...p, spec: { ...p.spec, id: specId } }, 123);
      expect([meta.version, meta.updatedAt]).toEqual(['4.0', 123]);
      return [meta.id, meta.spec.id];
    };
    expect(ids('spec', 'own')).toEqual(['spec', 'spec']);
    expect(ids('', 'own')).toEqual(['own', 'own']);
    expect(ids('')).toEqual(['untitled', 'untitled']);
  });
});

describe('チャンクからの組み立て', () => {
  const { meta } = splitMapProjectToV4(project({ chunkBiomes: undefined }), 1);

  it('読み込んだチャンクだけを元の位置へ戻し、残りは高さ 0・全方向に傾きありで埋める', () => {
    const terrainCells = Array.from({ length: 64 }, (_, i) => cell(100 + i));
    const out = assembleMapProjectFromV4(meta, [
      chunkOf(1, 1, { terrainCells, tileRoles: { '20,20': 'park' }, objects: [lamp('a', 250, 250)], biome: 'neon' }),
      chunkOf(0, 0, { objects: [lamp('b', 1, 1)] }),
    ]);
    expect(out.terrainCells).toHaveLength(24 * 16);
    expect([200, 207, 224, 375].map((i) => out.terrainCells[i].z)).toEqual([100, 107, 108, 163]);
    expect(out.terrainCells[208]).toEqual({
      z: 0,
      slopeNorth: true,
      slopeEast: true,
      slopeSouth: true,
      slopeWest: true,
    });
    expect(out.terrainCells.filter((c) => c.z > 0)).toHaveLength(64);
    expect(out.tileRoles).toEqual({ '20,20': 'park' });
    expect(out.objects?.map((o) => o.id)).toEqual(['a', 'b']);
    expect(out.chunkBiomes).toEqual({ '1,1': 'neon' });
  });

  it('地形・役割・バイオームがどのチャンクにも無ければ、空または未指定にする', () => {
    const out = assembleMapProjectFromV4(meta, [chunkOf(0, 0)]);
    expect([out.version, out.id, out.terrainCells, out.tileRoles, out.chunkBiomes]).toEqual([
      '3.0',
      meta.id,
      [],
      undefined,
      undefined,
    ]);
  });

  it('バイオームは、チャンクの値を共通の表より優先する', () => {
    const chunkBiomes = { '0,0': 'old', '2,1': 'far' };
    const out = assembleMapProjectFromV4({ ...meta, chunkBiomes }, [chunkOf(0, 0, { biome: 'new' })]);
    expect(out.chunkBiomes).toEqual({ '0,0': 'new', '2,1': 'far' });
    expect(chunkBiomes['0,0']).toBe('old');
  });

  it('マップの外のチャンクの地形は捨てる', () => {
    const terrainCells = [cell(9)];
    const out = assembleMapProjectFromV4(meta, [chunkOf(0, 2, { terrainCells }), chunkOf(0, -1, { terrainCells })]);
    expect(out.terrainCells).toHaveLength(24 * 16);
    expect(out.terrainCells.every((c) => c.z === 0)).toBe(true);
    expect(Object.keys(out.terrainCells)).toHaveLength(24 * 16);
  });
});

describe('アーカイブの中のファイル', () => {
  const { meta } = splitMapProjectToV4(project(), 1);
  const parts = [chunkOf(2, 1, { biome: 'neon' }), chunkOf(0, 0)];

  it('情報とチャンクを別々のファイルにし、先頭の ./ の有無によらず読み戻す', () => {
    const entries = v4PartsToTarEntries(meta, parts);
    expect(entries.map((e) => e.name)).toEqual(['meta.json', 'chunks/2_1.json', 'chunks/0_0.json']);
    const prefixed = entries.map((e) => ({ ...e, name: `./${e.name}` }));
    for (const list of [entries, prefixed]) {
      const out = tarEntriesToV4Parts(list);
      expect(out.meta).toEqual(JSON.parse(JSON.stringify(meta)));
      expect(out.chunks).toEqual(parts);
    }
  });

  it('関係の無いファイルは読まず、情報が無ければ失敗する', () => {
    const data = new TextEncoder().encode('not json');
    const others = ['chunks/readme.txt', 'other/0_0.json', 'x./meta.json'].map((name) => ({ name, data }));
    const entries = v4PartsToTarEntries(meta, parts);
    expect(tarEntriesToV4Parts([...others, ...entries]).chunks).toHaveLength(2);
    expect(() => tarEntriesToV4Parts(entries.slice(1))).toThrow('meta.json is missing');
  });
});
