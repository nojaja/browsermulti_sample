import type { MapProject, TerrainCell } from '../../../src/domain/schema/mapSchema';
import { type EditorLayer, EditorLayerController } from '../../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../../src/editor/MapEditorStore';
import { createTestMapProject } from '../world/testMapProject';

/** map_architecture_and_editor.md の各編集レイヤーの操作（横 3 × 縦 2 チャンク = タイル 60×40・標高 24×16） */

export const BIOME_A = 'biome_a';

export const BIOME_B = 'biome_b';

export const FLAT = { slopeNorth: true, slopeEast: true, slopeSouth: true, slopeWest: true };

export type ProjectOptions = NonNullable<Parameters<typeof createTestMapProject>[0]>;

/**
 * 塗られていない 3×2 チャンクのマップで、指定レイヤーを開いたコントローラ
 * @param layer 編集レイヤー
 * @param options マップの指定
 * @param patch プロジェクトの上書き
 * @returns ストアとコントローラ
 */
export function open(layer: EditorLayer, options: ProjectOptions = {}, patch: Partial<MapProject> = {}) {
  const base = createTestMapProject({ chunksX: 3, chunksY: 2, ...options });
  const biomes = [BIOME_A, BIOME_B].map((id) => ({ ...base.spec.biomes[0], id }));
  const store = new MapEditorStore({
    ...base,
    spec: { ...base.spec, biomes },
    chunkBiomes: {},
    tileRoles: {},
    ...patch,
  });
  const ctrl = new EditorLayerController(store);
  ctrl.selection.setActiveLayer(layer);
  return { store, ctrl };
}

/**
 * 列と行が読み取れる高さのセル
 * @param gx 列
 * @param gy 行
 * @returns 高さが 列 + 行×100 のセル
 */
export function numberedCell(gx: number, gy: number): TerrainCell {
  return { z: gx + gy * 100, slopeEast: true, slopeSouth: true };
}
