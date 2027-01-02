import { CHUNK_METERS, PLACEMENT_BLOCKS_PER_CHUNK, PLACEMENT_BLOCK_METERS } from '../../domain/schema/mapSchema';
import type { MapEditorStore } from '../MapEditorStore';
import { replaceFieldsCommand } from './EditCommands';
import { clampGridRange, floodFillGrid } from './GridSelection';
import {
  type GridRange,
  type SelectedItemDetail,
  type TileBrushMode,
  type TileRole,
  UNSET_TILE_ROLE,
} from './LayerTypes';

/** タイルとチャンクのブラシ、塗り、選択範囲の集計を担当する。レイヤーの判定と選択の保持は呼び出し側で行う。 */
export class GridEditor {
  private tileBrushRadius = 1;
  private tileBrushMode: TileBrushMode = 'pen';
  private tileRole: TileRole = 'plaza';
  private chunkBrushRadius = 1;
  private chunkBrushMode: TileBrushMode = 'pen';
  private activeBiomeId = 'shibuya_neon';

  /**
   * 未設定の格子を初期化し、先頭のバイオームをブラシに設定する。
   * @param store 編集対象のストア
   */
  constructor(private readonly store: MapEditorStore) {
    const p = store.getProject();
    if (!p.tileRoles || !p.chunkBiomes) {
      this.store.applyTransient((proj) => ({
        ...proj,
        tileRoles: proj.tileRoles ?? {},
        chunkBiomes: proj.chunkBiomes ?? {},
      }));
    }
    if (p.spec.biomes.length > 0) {
      this.activeBiomeId = p.spec.biomes[0].id;
    }
  }

  /**
   * タイルブラシの半径（ブロック数）
   * @returns 半径
   */
  getTileBrushRadius(): number {
    return this.tileBrushRadius;
  }

  /**
   * タイルブラシの半径を 1〜8 の範囲で増減する
   * @param delta 増減量
   */
  adjustTileBrushRadius(delta: number): void {
    this.tileBrushRadius = Math.max(1, Math.min(8, this.tileBrushRadius + delta));
  }

  /**
   * タイルブラシのモード
   * @returns ブラシモード
   */
  getTileBrushMode(): TileBrushMode {
    return this.tileBrushMode;
  }

  /**
   * タイルブラシのモードを設定する
   * @param mode ブラシモード
   */
  setTileBrushMode(mode: TileBrushMode): void {
    this.tileBrushMode = mode;
  }

  /**
   * 塗るタイルロール
   * @returns タイルロール
   */
  getTileRole(): TileRole {
    return this.tileRole;
  }

  /**
   * 塗るタイルロールを設定する
   * @param role タイルロール
   */
  setTileRole(role: TileRole): void {
    this.tileRole = role;
  }

  /**
   * タイル（10m 配置ブロック）の列数
   * @returns 列数
   */
  getTileCols(): number {
    return this.store.getProject().spec.chunksX * PLACEMENT_BLOCKS_PER_CHUNK;
  }

  /**
   * タイル（10m 配置ブロック）の行数
   * @returns 行数
   */
  getTileRows(): number {
    return this.store.getProject().spec.chunksY * PLACEMENT_BLOCKS_PER_CHUNK;
  }

  /**
   * 指定ブロックのタイルロール（未設定・範囲外は park）
   * @param bx ブロック列
   * @param by ブロック行
   * @returns タイルロール
   */
  getTileRoleAt(bx: number, by: number): TileRole {
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    if (bx < 0 || by < 0 || bx >= cols || by >= rows) return 'park';
    const role = this.store.getProject().tileRoles?.[`${bx},${by}`] as TileRole | undefined;
    return role ?? UNSET_TILE_ROLE;
  }

  /**
   * チャンクブラシの半径（チャンク数）
   * @returns 半径
   */
  getChunkBrushRadius(): number {
    return this.chunkBrushRadius;
  }

  /**
   * チャンクブラシの半径を 1〜4 の範囲で増減する
   * @param delta 増減量
   */
  adjustChunkBrushRadius(delta: number): void {
    this.chunkBrushRadius = Math.max(1, Math.min(4, this.chunkBrushRadius + delta));
  }

  /**
   * チャンクブラシのモード
   * @returns ブラシモード
   */
  getChunkBrushMode(): TileBrushMode {
    return this.chunkBrushMode;
  }

  /**
   * チャンクブラシのモードを設定する
   * @param mode ブラシモード
   */
  setChunkBrushMode(mode: TileBrushMode): void {
    this.chunkBrushMode = mode;
  }

  /**
   * 塗るバイオーム ID
   * @returns バイオーム ID
   */
  getActiveBiomeId(): string {
    return this.activeBiomeId;
  }

  /**
   * 塗るバイオーム ID を設定する
   * @param biomeId バイオーム ID
   */
  setActiveBiomeId(biomeId: string): void {
    this.activeBiomeId = biomeId;
  }

  /**
   * 既定のバイオーム ID（メタ情報の先頭バイオーム、無ければ shibuya_neon）
   * @returns バイオーム ID
   */
  getDefaultBiomeId(): string {
    return this.store.getProject().spec.biomes[0]?.id ?? 'shibuya_neon';
  }

  /**
   * 指定チャンクのバイオーム ID
   * @param cx チャンク列
   * @param cy チャンク行
   * @returns バイオーム ID
   */
  getChunkBiomeAt(cx: number, cy: number): string {
    const { chunksX, chunksY } = this.store.getProject().spec;
    const def = this.getDefaultBiomeId();
    if (cx < 0 || cy < 0 || cx >= chunksX || cy >= chunksY) return def;
    return this.store.getProject().chunkBiomes?.[`${cx},${cy}`] ?? def;
  }

  /**
   * タイル層: ブラシ半径内のブロックにロールを塗る
   * @param bx 中心ブロック列
   * @param by 中心ブロック行
   * @param role 塗るロール（省略時は現在のロール）
   * @returns 塗った場合は true
   */
  paintTileCell(bx: number, by: number, role?: TileRole): boolean {
    const r = this.tileBrushRadius - 1;
    return this.paintGridRange(
      'tileRoles',
      clampGridRange(bx - r, by - r, bx + r, by + r, this.getTileCols(), this.getTileRows()),
      role ?? this.tileRole,
    );
  }

  /**
   * チャンク層: ブラシ半径内のチャンクにバイオームを塗る
   * @param cx 中心チャンク列
   * @param cy 中心チャンク行
   * @param biomeId 塗るバイオーム ID（省略時は現在のバイオーム）
   * @returns 塗った場合は true
   */
  paintChunkCell(cx: number, cy: number, biomeId?: string): boolean {
    const r = this.chunkBrushRadius - 1;
    const { chunksX, chunksY } = this.store.getProject().spec;
    return this.paintGridRange(
      'chunkBiomes',
      clampGridRange(cx - r, cy - r, cx + r, cy + r, chunksX, chunksY),
      biomeId ?? this.activeBiomeId,
    );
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
    return this.paintGridRange(
      'tileRoles',
      clampGridRange(bx0, by0, bx1, by1, this.getTileCols(), this.getTileRows()),
      this.tileRole,
    );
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
    const { chunksX, chunksY } = this.store.getProject().spec;
    return this.paintGridRange('chunkBiomes', clampGridRange(cx0, cy0, cx1, cy1, chunksX, chunksY), this.activeBiomeId);
  }

  /**
   * タイル層: 中心から半径内にブロック中心がある区画へ現在のロールを塗る（円錐塗りつぶし）
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @returns 塗った場合は true
   */
  paintTileCircle(wx: number, wy: number, radiusMeters: number): boolean {
    return this.paintGridCircle(
      'tileRoles',
      PLACEMENT_BLOCK_METERS,
      this.getTileCols(),
      this.getTileRows(),
      wx,
      wy,
      radiusMeters,
      this.tileRole,
    );
  }

  /**
   * チャンク層: 中心から半径内にチャンク中心がある区画へ現在のバイオームを塗る（円錐塗りつぶし）
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @returns 塗った場合は true
   */
  paintChunkCircle(wx: number, wy: number, radiusMeters: number): boolean {
    const { chunksX, chunksY } = this.store.getProject().spec;
    return this.paintGridCircle(
      'chunkBiomes',
      CHUNK_METERS,
      chunksX,
      chunksY,
      wx,
      wy,
      radiusMeters,
      this.activeBiomeId,
    );
  }

  /**
   * 処理名: 円範囲へのグリッド塗り
   * @param field 対象フィールド
   * @param cellMeters セル一辺 (m)
   * @param cols 列数
   * @param rows 行数
   * @param wx 中心 X
   * @param wy 中心 Y
   * @param radiusMeters 半径 (m)
   * @param value 塗る値
   * @returns 常に true
   */
  private paintGridCircle(
    field: 'tileRoles' | 'chunkBiomes',
    cellMeters: number,
    cols: number,
    rows: number,
    wx: number,
    wy: number,
    radiusMeters: number,
    value: string,
  ): boolean {
    const r = Math.ceil(radiusMeters / cellMeters);
    const cx = Math.floor(wx / cellMeters);
    const cy = Math.floor(wy / cellMeters);
    const range = clampGridRange(cx - r, cy - r, cx + r, cy + r, cols, rows);
    return this.paintGridRange(
      field,
      range,
      value,
      (x, y) => Math.hypot((x + 0.5) * cellMeters - wx, (y + 0.5) * cellMeters - wy) <= radiusMeters,
    );
  }

  /**
   * 処理名: 範囲へのグリッド塗り
   * @param field 対象フィールド
   * @param range 塗る範囲（グリッド内にクランプ済み）
   * @param value 塗る値
   * @param includes 範囲内のマスを塗るかの判定（省略時はすべて塗る）
   * @returns 常に true
   */
  paintGridRange(
    field: 'tileRoles' | 'chunkBiomes',
    range: GridRange,
    value: string,
    includes: (x: number, y: number) => boolean = () => true,
  ): boolean {
    const prev: Record<string, string> = this.store.getProject()[field] ?? {};
    const painted: Record<string, string> = {};
    for (let y = range.minY; y <= range.maxY; y++) {
      for (let x = range.minX; x <= range.maxX; x++) {
        if (includes(x, y)) painted[`${x},${y}`] = value;
      }
    }
    // 塗りのドラッグでは同じマスの上を何度も通るので、変わらないときは全マスの表を作り直さない
    const isUnchanged = Object.keys(painted).every((key) => prev[key] === value);
    if (isUnchanged && this.store.isInDragTransaction()) return true;
    const next = { ...prev, ...painted };
    this.store.applyOrTransient(replaceFieldsCommand({ [field]: prev }, { [field]: next }));
    return true;
  }

  /**
   * タイル層: 起点と同じロールが続く領域を現在のロールで塗りつぶす
   * @param bx 起点列
   * @param by 起点行
   * @returns 塗ったブロック数
   */
  floodFillTile(bx: number, by: number): number {
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    if (bx < 0 || by < 0 || bx >= cols || by >= rows) return 0;
    if (this.getTileRoleAt(bx, by) === this.tileRole) return 0;

    const prevRoles = { ...(this.store.getProject().tileRoles ?? {}) };
    const nextRoles = { ...prevRoles };
    const count = floodFillGrid(nextRoles, [bx, by], [cols, rows], this.tileRole, UNSET_TILE_ROLE);
    this.store.applyOrTransient(replaceFieldsCommand({ tileRoles: prevRoles }, { tileRoles: nextRoles }));
    return count;
  }

  /**
   * チャンク層: 起点と同じバイオームが続く領域を現在のバイオームで塗りつぶす
   * @param cx 起点列
   * @param cy 起点行
   * @returns 塗ったチャンク数
   */
  floodFillChunk(cx: number, cy: number): number {
    const { chunksX, chunksY } = this.store.getProject().spec;
    if (cx < 0 || cy < 0 || cx >= chunksX || cy >= chunksY) return 0;
    if (this.getChunkBiomeAt(cx, cy) === this.activeBiomeId) return 0;

    const prevBiomes = { ...(this.store.getProject().chunkBiomes ?? {}) };
    const nextBiomes = { ...prevBiomes };
    const count = floodFillGrid(nextBiomes, [cx, cy], [chunksX, chunksY], this.activeBiomeId, this.getDefaultBiomeId());
    this.store.applyOrTransient(replaceFieldsCommand({ chunkBiomes: prevBiomes }, { chunkBiomes: nextBiomes }));
    return count;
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
    const r = clampGridRange(
      Math.floor(wx0 / PLACEMENT_BLOCK_METERS),
      Math.floor(wy0 / PLACEMENT_BLOCK_METERS),
      Math.floor(wx1 / PLACEMENT_BLOCK_METERS),
      Math.floor(wy1 / PLACEMENT_BLOCK_METERS),
      this.getTileCols(),
      this.getTileRows(),
    );
    if (r.minX > r.maxX || r.minY > r.maxY) {
      return null;
    }
    return {
      kind: 'tile_range',
      minBx: r.minX,
      maxBx: r.maxX,
      minBy: r.minY,
      maxBy: r.maxY,
      commonRole: this.commonTileRole(r),
    };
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
    const { chunksX, chunksY } = this.store.getProject().spec;
    const r = clampGridRange(
      Math.floor(wx0 / CHUNK_METERS),
      Math.floor(wy0 / CHUNK_METERS),
      Math.floor(wx1 / CHUNK_METERS),
      Math.floor(wy1 / CHUNK_METERS),
      chunksX,
      chunksY,
    );
    if (r.minX > r.maxX || r.minY > r.maxY) {
      return null;
    }
    return {
      kind: 'chunk_range',
      minCx: r.minX,
      maxCx: r.maxX,
      minCy: r.minY,
      maxCy: r.maxY,
      commonBiomeId: this.commonGridVal(r, (x, y) => this.getChunkBiomeAt(x, y)),
    };
  }

  /**
   * 処理名: 範囲内の共通グリッド値
   * @param r グリッド範囲
   * @param getter セル取得関数
   * @returns 全セルが同じ値ならその値、混在なら null
   */
  private commonGridVal(r: GridRange, getter: (x: number, y: number) => string): string | null {
    const first = getter(r.minX, r.minY);
    for (let y = r.minY; y <= r.maxY; y++) {
      for (let x = r.minX; x <= r.maxX; x++) {
        if (getter(x, y) !== first) return null;
      }
    }
    return first;
  }

  /**
   * 処理名: 範囲内の共通タイルロール
   * @param r ブロック範囲
   * @returns 全ブロックが同じロールならそのロール、混在なら null
   */
  private commonTileRole(r: GridRange): TileRole | null {
    return this.commonGridVal(r, (x, y) => this.getTileRoleAt(x, y)) as TileRole | null;
  }

  /**
   * 処理名: チャンクセル選択
   * @param wx クリック X
   * @param wy クリック Y
   * @returns チャンクのバイオーム（範囲外は null）
   */
  findChunkCellAt(wx: number, wy: number): SelectedItemDetail | null {
    const p = this.store.getProject();
    const cx = Math.floor(wx / CHUNK_METERS);
    const cy = Math.floor(wy / CHUNK_METERS);
    if (cx < 0 || cy < 0 || cx >= p.spec.chunksX || cy >= p.spec.chunksY) return null;
    return { kind: 'chunk_cell', cx, cy, biomeId: this.getChunkBiomeAt(cx, cy) };
  }

  /**
   * 処理名: タイルセル選択
   * @param wx クリック X
   * @param wy クリック Y
   * @returns ブロックのロール（範囲外は null）
   */
  findTileCellAt(wx: number, wy: number): SelectedItemDetail | null {
    const bx = Math.floor(wx / PLACEMENT_BLOCK_METERS);
    const by = Math.floor(wy / PLACEMENT_BLOCK_METERS);
    if (bx < 0 || by < 0 || bx >= this.getTileCols() || by >= this.getTileRows()) return null;
    return { kind: 'tile_cell', bx, by, role: this.getTileRoleAt(bx, by) };
  }
}
