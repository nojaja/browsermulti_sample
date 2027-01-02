import { generateDefaultWorldObjects } from '../domain/index';
import { DEFAULT_STATION_NAME } from '../domain/rail/railStations';
import {
  type MapObjectKind,
  type MapObjectPlacement,
  type MapSpecMeta,
  TERRAIN_CELLS_PER_CHUNK,
  TERRAIN_CELL_METERS,
} from '../domain/schema/mapSchema';
import { replaceFieldsCommand, replaceGraphCommand, updateByIdCommand } from './layers/EditCommands';
import {
  type ElevationPatch,
  clampGridRange,
  inGridRange,
  patchElevationSelection,
  patchTerrainCell,
  selectedBlockRange,
  selectedCellRange,
  summarizeTerrainRange,
} from './layers/GridSelection';
import {
  type GridRange,
  MAX_ELEVATION_METERS,
  type SelectedItemDetail,
  type TileBrushMode,
  type TileRole,
} from './layers/LayerTypes';
import type { MapEditorStore } from './MapEditorStore';

export type { SelectDragKind } from './EditorSelectionController';
import { EditorSelectionController } from './EditorSelectionController';

export {
  EDGE_KIND_COLORS,
  type EdgeKind,
  type EditorLayer,
  type ElevationBrushFillMode,
  type ElevationBrushShape,
  MAX_ELEVATION_METERS,
  type SelectedItemDetail,
  TILE_BRUSH_LABELS,
  TILE_ROLE_COLORS,
  type TileBrushMode,
  type TileRole,
  editorEdgeKind,
  elevationToGrayscaleCss,
  fromSchemaEdgeKind,
  newExpresswayFields,
} from './layers/LayerTypes';
export { type AssetDescription, describeAssetItem } from './layers/AssetCatalog';

/**
 * 2D 編集のレイヤー切り替えと各編集操作の振り分け、選択状態を管理する
 */
export class EditorLayerController {
  readonly selection: EditorSelectionController;
  /** @param store 編集操作と選択で共有するストア */
  constructor(private readonly store: MapEditorStore) {
    this.selection = new EditorSelectionController(store);
  }
  /**
   * タイルブラシの半径（ブロック数）
   * @returns 半径
   */
  getTileBrushRadius(): number {
    return this.selection.grid.getTileBrushRadius();
  }

  /**
   * タイルブラシの半径を 1〜8 の範囲で増減する
   * @param delta 増減量
   */
  adjustTileBrushRadius(delta: number): void {
    this.selection.grid.adjustTileBrushRadius(delta);
  }

  /**
   * タイルブラシのモード
   * @returns ブラシモード
   */
  getTileBrushMode(): TileBrushMode {
    return this.selection.grid.getTileBrushMode();
  }

  /**
   * タイルブラシのモードを設定する
   * @param mode ブラシモード
   */
  setTileBrushMode(mode: TileBrushMode): void {
    this.selection.grid.setTileBrushMode(mode);
  }

  /**
   * 塗るタイルロール
   * @returns タイルロール
   */
  getTileRole(): TileRole {
    return this.selection.grid.getTileRole();
  }

  /**
   * 塗るタイルロールを設定する
   * @param role タイルロール
   */
  setTileRole(role: TileRole): void {
    this.selection.grid.setTileRole(role);
  }

  /**
   * タイル（10m 配置ブロック）の列数
   * @returns 列数
   */
  getTileCols(): number {
    return this.selection.grid.getTileCols();
  }

  /**
   * タイル（10m 配置ブロック）の行数
   * @returns 行数
   */
  getTileRows(): number {
    return this.selection.grid.getTileRows();
  }

  /**
   * 指定ブロックのタイルロール（未設定・範囲外は park）
   * @param bx ブロック列
   * @param by ブロック行
   * @returns タイルロール
   */
  getTileRoleAt(bx: number, by: number): TileRole {
    return this.selection.grid.getTileRoleAt(bx, by);
  }

  /**
   * チャンクブラシの半径（チャンク数）
   * @returns 半径
   */
  getChunkBrushRadius(): number {
    return this.selection.grid.getChunkBrushRadius();
  }

  /**
   * チャンクブラシの半径を 1〜4 の範囲で増減する
   * @param delta 増減量
   */
  adjustChunkBrushRadius(delta: number): void {
    this.selection.grid.adjustChunkBrushRadius(delta);
  }

  /**
   * チャンクブラシのモード
   * @returns ブラシモード
   */
  getChunkBrushMode(): TileBrushMode {
    return this.selection.grid.getChunkBrushMode();
  }

  /**
   * チャンクブラシのモードを設定する
   * @param mode ブラシモード
   */
  setChunkBrushMode(mode: TileBrushMode): void {
    this.selection.grid.setChunkBrushMode(mode);
  }

  /**
   * 塗るバイオーム ID
   * @returns バイオーム ID
   */
  getActiveBiomeId(): string {
    return this.selection.grid.getActiveBiomeId();
  }

  /**
   * 塗るバイオーム ID を設定する
   * @param biomeId バイオーム ID
   */
  setActiveBiomeId(biomeId: string): void {
    this.selection.grid.setActiveBiomeId(biomeId);
  }

  /**
   * 既定のバイオーム ID（メタ情報の先頭バイオーム、無ければ shibuya_neon）
   * @returns バイオーム ID
   */
  getDefaultBiomeId(): string {
    return this.selection.grid.getDefaultBiomeId();
  }

  /**
   * 指定チャンクのバイオーム ID
   * @param cx チャンク列
   * @param cy チャンク行
   * @returns バイオーム ID
   */
  getChunkBiomeAt(cx: number, cy: number): string {
    return this.selection.grid.getChunkBiomeAt(cx, cy);
  }

  /**
   * タイル層: ブラシ半径内のブロックにロールを塗る
   * @param bx 中心ブロック列
   * @param by 中心ブロック行
   * @param role 塗るロール（省略時は現在のロール）
   * @returns 塗った場合は true
   */
  paintTileCell(bx: number, by: number, role?: TileRole): boolean {
    if (this.selection.getActiveLayer() !== 'tile') return false;
    return this.selection.grid.paintTileCell(bx, by, role);
  }

  /**
   * チャンク層: ブラシ半径内のチャンクにバイオームを塗る
   * @param cx 中心チャンク列
   * @param cy 中心チャンク行
   * @param biomeId 塗るバイオーム ID（省略時は現在のバイオーム）
   * @returns 塗った場合は true
   */
  paintChunkCell(cx: number, cy: number, biomeId?: string): boolean {
    if (this.selection.getActiveLayer() !== 'chunk') return false;
    return this.selection.grid.paintChunkCell(cx, cy, biomeId);
  }

  /**
   * タイル層: 矩形範囲のブロックに現在のロールを塗る
   * @param bx0 一端の列
   * @param by0 一端の行
   * @param bx1 他端の列
   * @param by1 他端の行
   * @returns 塗った場合は true
   */
  paintTileRect(bx0: number, by0: number, bx1: number, by1: number): boolean {
    if (this.selection.getActiveLayer() !== 'tile') return false;
    return this.selection.grid.paintTileRect(bx0, by0, bx1, by1);
  }

  /**
   * チャンク層: 矩形範囲のチャンクに現在のバイオームを塗る
   * @param cx0 一端の列
   * @param cy0 一端の行
   * @param cx1 他端の列
   * @param cy1 他端の行
   * @returns 塗った場合は true
   */
  paintChunkRect(cx0: number, cy0: number, cx1: number, cy1: number): boolean {
    if (this.selection.getActiveLayer() !== 'chunk') return false;
    return this.selection.grid.paintChunkRect(cx0, cy0, cx1, cy1);
  }

  /**
   * タイル層: 中心から半径内にブロック中心がある区画へ現在のロールを塗る（円錐塗りつぶし）
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @returns 塗った場合は true
   */
  paintTileCircle(wx: number, wy: number, radiusMeters: number): boolean {
    if (this.selection.getActiveLayer() !== 'tile') return false;
    return this.selection.grid.paintTileCircle(wx, wy, radiusMeters);
  }

  /**
   * チャンク層: 中心から半径内にチャンク中心がある区画へ現在のバイオームを塗る（円錐塗りつぶし）
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @returns 塗った場合は true
   */
  paintChunkCircle(wx: number, wy: number, radiusMeters: number): boolean {
    if (this.selection.getActiveLayer() !== 'chunk') return false;
    return this.selection.grid.paintChunkCircle(wx, wy, radiusMeters);
  }

  /**
   * タイル層: 起点と同じロールが続く領域を現在のロールで塗りつぶす
   * @param bx 起点列
   * @param by 起点行
   * @returns 塗ったブロック数
   */
  floodFillTile(bx: number, by: number): number {
    if (this.selection.getActiveLayer() !== 'tile') return 0;
    return this.selection.grid.floodFillTile(bx, by);
  }

  /**
   * チャンク層: 起点と同じバイオームが続く領域を現在のバイオームで塗りつぶす
   * @param cx 起点列
   * @param cy 起点行
   * @returns 塗ったチャンク数
   */
  floodFillChunk(cx: number, cy: number): number {
    if (this.selection.getActiveLayer() !== 'chunk') return 0;
    return this.selection.grid.floodFillChunk(cx, cy);
  }

  /**
   * タイル層: ワールド矩形に掛かるブロックを範囲選択する
   * @param wx0 一端 X
   * @param wy0 一端 Y
   * @param wx1 他端 X
   * @param wy1 他端 Y
   * @returns 範囲選択（グリッド外のみの場合は null）
   */
  selectTileRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.selection.getActiveLayer() !== 'tile') return null;
    this.selection.selectedItem = this.selection.grid.selectTileRange(wx0, wy0, wx1, wy1);
    return this.selection.selectedItem;
  }

  /**
   * チャンク層: ワールド矩形に掛かるチャンクを範囲選択する
   * @param wx0 一端 X
   * @param wy0 一端 Y
   * @param wx1 他端 X
   * @param wy1 他端 Y
   * @returns 範囲選択（グリッド外のみの場合は null）
   */
  selectChunkRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.selection.getActiveLayer() !== 'chunk') return null;
    this.selection.selectedItem = this.selection.grid.selectChunkRange(wx0, wy0, wx1, wy1);
    return this.selection.selectedItem;
  }

  /**
   * 標高層: ワールド矩形に掛かる地形セルを範囲選択する
   * @param wx0 一端 X
   * @param wy0 一端 Y
   * @param wx1 他端 X
   * @param wy1 他端 Y
   * @returns 範囲選択（グリッド外のみの場合は null）
   */
  selectElevationRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.selection.getActiveLayer() !== 'elevation') return null;
    const p = this.store.getProject();
    const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const r = clampGridRange(
      Math.floor(wx0 / TERRAIN_CELL_METERS),
      Math.floor(wy0 / TERRAIN_CELL_METERS),
      Math.floor(wx1 / TERRAIN_CELL_METERS),
      Math.floor(wy1 / TERRAIN_CELL_METERS),
      cols,
      p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK,
    );
    if (r.minX > r.maxX || r.minY > r.maxY) {
      this.selection.selectedItem = null;
      return null;
    }
    this.selection.selectedItem = {
      kind: 'elevation_range',
      minRx: r.minX,
      maxRx: r.maxX,
      minRy: r.minY,
      maxRy: r.maxY,
      ...summarizeTerrainRange(p.terrainCells, cols, r),
    };
    return this.selection.selectedItem;
  }

  /**
   * チャンク層: 選択中チャンク（単一・範囲）のバイオーム ID を変更する
   * @param biomeId 新しいバイオーム ID
   * @returns 変更した場合は true
   */
  updateSelectedChunkBiome(biomeId: string): boolean {
    const sel = this.selection.selectedItem;
    if (this.selection.getActiveLayer() !== 'chunk' || !sel) return false;
    if (sel.kind !== 'chunk_cell' && sel.kind !== 'chunk_range') return false;
    const range: GridRange =
      sel.kind === 'chunk_cell'
        ? { minX: sel.cx, maxX: sel.cx, minY: sel.cy, maxY: sel.cy }
        : { minX: sel.minCx, maxX: sel.maxCx, minY: sel.minCy, maxY: sel.maxCy };
    this.selection.grid.paintGridRange('chunkBiomes', range, biomeId);
    this.selection.selectedItem = sel.kind === 'chunk_cell' ? { ...sel, biomeId } : { ...sel, commonBiomeId: biomeId };
    return true;
  }

  /**
   * タイル層: 選択中ブロック（単一・範囲）のロールを変更する
   * @param role 新しいロール
   * @returns 変更した場合は true
   */
  updateSelectedTileRole(role: TileRole): boolean {
    const sel = this.selection.selectedItem;
    if (this.selection.getActiveLayer() !== 'tile' || !sel) return false;
    if (sel.kind !== 'tile_cell' && sel.kind !== 'tile_range') return false;
    this.selection.grid.paintGridRange('tileRoles', selectedBlockRange(sel), role);
    this.selection.selectedItem = sel.kind === 'tile_cell' ? { ...sel, role } : { ...sel, commonRole: role };
    return true;
  }

  /**
   * 標高層: 選択中地形セル（単一・範囲）の標高・傾斜フラグを変更する
   * @param patch 変更する属性
   * @param patch.z 標高 (m)（±MAX_ELEVATION_METERS に収める）
   * @param patch.slopeEast 東方向へ傾斜させるか
   * @param patch.slopeSouth 南方向へ傾斜させるか
   * @returns 変更した場合は true
   */
  updateSelectedElevation(patch: ElevationPatch): boolean {
    if (this.selection.getActiveLayer() !== 'elevation' || !this.selection.selectedItem) return false;
    const sel = this.selection.selectedItem;
    if (sel.kind !== 'elevation_cell' && sel.kind !== 'elevation_range') return false;
    const range = selectedCellRange(sel);
    const proj = this.store.getProject();
    const cols = proj.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const prevCells = proj.terrainCells;
    const clampedZ =
      patch.z !== undefined ? Math.max(-MAX_ELEVATION_METERS, Math.min(MAX_ELEVATION_METERS, patch.z)) : undefined;
    const nextCells = prevCells.map((c, idx) =>
      inGridRange(range, idx % cols, Math.floor(idx / cols)) ? patchTerrainCell(c, clampedZ, patch) : c,
    );
    this.store.applyCommand(replaceFieldsCommand({ terrainCells: prevCells }, { terrainCells: nextCells }));
    this.selection.selectedItem = patchElevationSelection(sel, clampedZ, patch);
    return true;
  }

  /**
   * 配置するオブジェクト種別を設定する
   * @param kind オブジェクト種別
   */
  setObjectKind(kind: MapObjectKind): void {
    this.selection.activeObjectKind = kind;
  }

  /**
   * 配置するオブジェクト種別
   * @returns オブジェクト種別
   */
  getObjectKind(): MapObjectKind {
    return this.selection.activeObjectKind;
  }

  /**
   * オブジェクト層: 指定座標にオブジェクトを配置する
   * @param wx 配置 X
   * @param wy 配置 Y
   * @param kind 種別（省略時は現在の種別）
   * @returns 配置したオブジェクト（オブジェクト層以外は null）
   */
  placeObject(wx: number, wy: number, kind?: MapObjectKind): MapObjectPlacement | null {
    if (this.selection.getActiveLayer() !== 'object') return null;
    const targetKind = kind ?? this.selection.activeObjectKind;
    const rx = Math.round(wx);
    const ry = Math.round(wy);
    const placement: MapObjectPlacement = {
      id: `obj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: targetKind,
      x: rx,
      y: ry,
      z: this.selection.getTerrainCellZAtWorld(rx, ry),
      rotationRad: 0,
      heightMode: 'terrain',
      ...(targetKind === 'pickup_weapon' ? { weaponId: 'pistol' } : {}),
      ...(targetKind === 'vehicle' ? { subKind: 'taxi' } : {}),
      ...(targetKind === 'subway_entrance' ? { stationName: DEFAULT_STATION_NAME } : {}),
    };
    this.store.applyCommand({
      /**
       * オブジェクトを追加する
       * @param p 適用前プロジェクト
       * @returns 適用後プロジェクト
       */
      execute: (p) => ({ ...p, objects: [...(p.objects ?? []), placement] }),
      /**
       * 追加したオブジェクトを取り除く
       * @param p 取り消し前プロジェクト
       * @returns 取り消し後プロジェクト
       */
      undo: (p) => ({ ...p, objects: (p.objects ?? []).filter((o) => o.id !== placement.id) }),
    });
    return placement;
  }

  /**
   * オブジェクト層: 選択中オブジェクトの属性（向き・高さモード・手動高さ・武器）を更新する
   * @param patch 更新する属性
   * @returns 更新した場合は true
   */
  updateSelectedObject(
    patch: Partial<
      Pick<MapObjectPlacement, 'rotationRad' | 'heightMode' | 'z' | 'weaponId' | 'subKind' | 'stationName'>
    >,
  ): boolean {
    if (this.selection.getActiveLayer() !== 'object' || this.selection.selectedItem?.kind !== 'object') return false;
    const sel = this.selection.selectedItem;
    const prevObj = (this.store.getProject().objects ?? []).find((o) => o.id === sel.id);
    if (!prevObj) return false;
    const snapshot = structuredClone(prevObj);
    const nextHeightMode = patch.heightMode ?? prevObj.heightMode ?? 'terrain';
    const nextZ =
      nextHeightMode === 'terrain'
        ? this.selection.getTerrainCellZAtWorld(prevObj.x, prevObj.y)
        : (patch.z ?? prevObj.z);
    const nextObj: MapObjectPlacement = {
      ...prevObj,
      rotationRad: patch.rotationRad ?? prevObj.rotationRad ?? 0,
      heightMode: nextHeightMode,
      z: nextZ,
      ...(patch.weaponId !== undefined ? { weaponId: patch.weaponId } : {}),
      ...(patch.subKind !== undefined ? { subKind: patch.subKind } : {}),
      ...(patch.stationName !== undefined ? { stationName: patch.stationName.trim() || undefined } : {}),
    };
    this.store.applyCommand(
      updateByIdCommand(
        'objects',
        sel.id,
        () => nextObj,
        () => snapshot,
      ),
    );
    this.selection.selectedItem = {
      ...sel,
      z: nextObj.z,
      rotationRad: nextObj.rotationRad ?? 0,
      heightMode: nextObj.heightMode ?? 'terrain',
      weaponId: nextObj.weaponId,
      subKind: nextObj.subKind,
      stationName: nextObj.stationName,
    };
    return true;
  }

  /**
   * オブジェクト層: 道路沿い・信号交差点のテンプレートロジックで手動オブジェクトを一括配置する
   * @returns 新規に追加したオブジェクト数
   */
  bulkPlaceDefaultObjects(): number {
    if (this.selection.getActiveLayer() !== 'object') return 0;
    const proj = this.store.getProject();
    const existing = proj.objects ?? [];
    const existingIds = new Set(existing.map((o) => o.id));
    const candidates = generateDefaultWorldObjects(proj).filter(
      (c) =>
        !existingIds.has(c.id) && !existing.some((e) => e.kind === c.kind && Math.hypot(e.x - c.x, e.y - c.y) <= 2.0),
    );
    if (candidates.length === 0) return 0;
    const addedIds = new Set(candidates.map((c) => c.id));
    this.store.applyCommand({
      /**
       * 一括配置オブジェクトを追加する
       * @param p 適用前プロジェクト
       * @returns 適用後プロジェクト
       */
      execute: (p) => ({ ...p, objects: [...(p.objects ?? []), ...candidates] }),
      /**
       * 一括配置オブジェクトを取り除く
       * @param p 取り消し前プロジェクト
       * @returns 取り消し後プロジェクト
       */
      undo: (p) => ({ ...p, objects: (p.objects ?? []).filter((o) => !addedIds.has(o.id)) }),
    });
    return candidates.length;
  }

  /**
   * 選択中の要素（ノード・エッジ・配置オブジェクト）を削除する
   * @returns 削除した場合は true
   */
  deleteSelected(): boolean {
    if (this.selection.getActiveLayer() === 'zone') return this.selection.zones.remove();
    if (this.selection.getActiveLayer() === 'tutorial') return this.selection.tutorial.remove();
    const sel = this.selection.selectedItem;
    if (!sel) return false;
    const proj = this.store.getProject();
    if (sel.kind === 'node') {
      const nextEdges = proj.edges.filter((e) => e.from !== sel.id && e.to !== sel.id);
      const connected = new Set(nextEdges.flatMap((e) => [e.from, e.to]));
      this.store.applyCommand(
        replaceGraphCommand(proj, {
          nodes: proj.nodes.filter((n) => n.id !== sel.id && connected.has(n.id)),
          edges: nextEdges,
        }),
      );
      this.selection.selectedItem = null;
      return true;
    }
    if (sel.kind === 'edge') {
      const nextEdges = proj.edges.filter((e) => e.id !== sel.id);
      const connected = new Set(nextEdges.flatMap((e) => [e.from, e.to]));
      this.store.applyCommand(
        replaceGraphCommand(proj, {
          nodes: proj.nodes.filter((n) => connected.has(n.id)),
          edges: nextEdges,
        }),
      );
      this.selection.selectedItem = null;
      return true;
    }
    if (sel.kind === 'object') {
      const removed = (proj.objects ?? []).find((o) => o.id === sel.id);
      if (!removed) return false;
      this.store.applyCommand({
        /**
         * 配置オブジェクトを削除する
         * @param p 適用前プロジェクト
         * @returns 適用後プロジェクト
         */
        execute: (p) => ({ ...p, objects: (p.objects ?? []).filter((o) => o.id !== sel.id) }),
        /**
         * 削除した配置オブジェクトを復元する
         * @param p 取り消し前プロジェクト
         * @returns 取り消し後プロジェクト
         */
        undo: (p) => ({ ...p, objects: [...(p.objects ?? []), removed] }),
      });
      this.selection.selectedItem = null;
      return true;
    }
    return false;
  }

  /**
   * 標高層: ブラシ範囲の標高を上げる（左ボタン）・下げる（右ボタン）
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param button 押されたボタン
   * @returns 適用した場合は true
   */
  applyElevationBrush(wx: number, wy: number, button: 'left' | 'right'): boolean {
    if (this.selection.getActiveLayer() !== 'elevation') return false;
    const sign = button === 'left' ? 1 : -1;
    return this.applyElevationBrushCells(
      wx,
      wy,
      (z, factor) => z + sign * this.selection.elevationBrush.getPeakDelta() * factor,
    );
  }

  /**
   * 標高層: ブラシ範囲の標高を一律に増減する
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param deltaZ 増減量 (m)
   * @returns 適用した場合は true
   */
  adjustElevationInBrush(wx: number, wy: number, deltaZ: number): boolean {
    if (this.selection.getActiveLayer() !== 'elevation') return false;
    return this.applyElevationBrushCells(wx, wy, (z) => z + deltaZ);
  }

  /**
   * 標高ブラシ範囲内のセル標高を一括更新する共通ヘルパー
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param nextZ 更新後標高を算出する関数
   * @returns 適用した場合は true
   */
  private applyElevationBrushCells(wx: number, wy: number, nextZ: (z: number, factor: number) => number): boolean {
    const proj = this.store.getProject();
    const cols = proj.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const prevCells = proj.terrainCells;
    const nextCells = this.selection.elevationBrush.paint(prevCells, cols, wx, wy, nextZ);
    this.selection.applyOrTransient(replaceFieldsCommand({ terrainCells: prevCells }, { terrainCells: nextCells }));
    return true;
  }

  /**
   * マップのチャンク数を 1〜16 の範囲で変更する（既存の地形は左上基準で保持し、拡張部は平坦な斜面セル）
   * @param nextChunksX 新しい X 方向チャンク数
   * @param nextChunksY 新しい Y 方向チャンク数
   */
  resizeMap(nextChunksX: number, nextChunksY: number): void {
    const cx = Math.max(1, Math.min(16, Math.round(nextChunksX)));
    const cy = Math.max(1, Math.min(16, Math.round(nextChunksY)));
    const proj = this.store.getProject();
    if (proj.spec.chunksX === cx && proj.spec.chunksY === cy) return;

    const oldCols = proj.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const newCols = cx * TERRAIN_CELLS_PER_CHUNK;
    const newRows = cy * TERRAIN_CELLS_PER_CHUNK;

    const nextCells = Array.from({ length: newCols * newRows }, (_, idx) => {
      const rx = idx % newCols;
      const ry = Math.floor(idx / newCols);
      const prev = rx < oldCols ? proj.terrainCells[ry * oldCols + rx] : undefined;
      return prev ? { ...prev } : { z: 0, slopeNorth: true, slopeEast: true, slopeSouth: true, slopeWest: true };
    });

    const prevSpec = structuredClone(proj.spec);
    this.store.applyCommand(
      replaceFieldsCommand(
        { spec: prevSpec, terrainCells: proj.terrainCells.map((c) => ({ ...c })) },
        { spec: { ...prevSpec, chunksX: cx, chunksY: cy }, terrainCells: nextCells },
      ),
    );
  }

  /**
   * メタ情報 (spec) を更新する（chunksX/Y が変わった場合は地形セルもリサイズする）
   * @param patch 更新する spec フィールド
   */
  updateMetaSpec(patch: Partial<MapSpecMeta>): void {
    const proj = this.store.getProject();
    const nextChunksX =
      patch.chunksX !== undefined ? Math.max(1, Math.min(16, Math.round(patch.chunksX))) : proj.spec.chunksX;
    const nextChunksY =
      patch.chunksY !== undefined ? Math.max(1, Math.min(16, Math.round(patch.chunksY))) : proj.spec.chunksY;
    if (nextChunksX !== proj.spec.chunksX || nextChunksY !== proj.spec.chunksY) {
      this.resizeMap(nextChunksX, nextChunksY);
    }
    const latest = this.store.getProject();
    const prevSpec = structuredClone(latest.spec);
    const nextSpec: MapSpecMeta = {
      ...prevSpec,
      ...patch,
      chunksX: nextChunksX,
      chunksY: nextChunksY,
    };
    this.store.applyCommand(
      replaceFieldsCommand({ spec: prevSpec, id: latest.id }, { spec: nextSpec, id: nextSpec.id ?? latest.id }),
    );
  }
}
