import {
  RAIL_MIN_INTERIOR_ANGLE_DEG,
  generateDefaultWorldObjects,
  minRailAngleAroundNode,
  normalizeViaductHeight,
  resolveWorldObjects,
  splitEdgesAtCrossings,
  uniqueId,
} from '../domain/index';
import { isRailEdge } from '../domain/rail/railEdge';
import { DEFAULT_STATION_NAME } from '../domain/rail/railStations';
import { mergeEdgesAtNode } from '../domain/road/edgeMerge';
import { splitEdgeAtPoint } from '../domain/road/graphNormalize';
import { isGuardrailEdge } from '../domain/road/network/WallGuardrails';
import {
  CHUNK_METERS,
  type EdgeElevationMode,
  type MapEdge,
  type MapNode,
  type MapObjectKind,
  type MapObjectPlacement,
  type MapProject,
  type MapSpecMeta,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
  type RailStationForm,
  type RoadProfileId,
  type SidewalkPatternId,
  TERRAIN_CELLS_PER_CHUNK,
  TERRAIN_CELL_METERS,
} from '../domain/schema/mapSchema';
import { riverWidthOf } from '../domain/water/riverNetwork';
import {
  type ConnectorType,
  type GraphHoverTarget,
  type GraphItemRef,
  NEW_EDGE_ELEVATION_MODE,
  NEW_EDGE_ROAD_PROFILE,
  defaultConnectorControlPoints,
  edgeHandles,
} from './GraphEditOps';
import { replaceFieldsCommand, replaceGraphCommand, updateByIdCommand } from './layers/EditCommands';
import {
  acceptingNodeIds,
  edgeDetail,
  hitEdge,
  hitGraph,
  isDeckKind,
  nodeDetail,
  resolveEndpoint,
} from './layers/GraphPicking';
import {
  type ElevationPatch,
  clampGridRange,
  floodFillGrid,
  inGridRange,
  patchElevationSelection,
  patchTerrainCell,
  selectedBlockRange,
  selectedCellRange,
  summarizeTerrainRange,
} from './layers/GridSelection';
import {
  type DeckProfileChoice,
  type EdgeKind,
  type EditorLayer,
  type ElevationBrushFillMode,
  type ElevationBrushShape,
  type GridRange,
  MAX_ELEVATION_METERS,
  type RoadClassChoice,
  type SelectedItemDetail,
  type TileBrushMode,
  type TileRole,
  UNSET_TILE_ROLE,
  editorEdgeKind,
  newExpresswayFields,
  toSchemaEdgeKind,
} from './layers/LayerTypes';
import { TutorialEditor } from './layers/TutorialEditing';
import { ZoneEditor } from './layers/ZoneEditing';
import type { EditorCommand, MapEditorStore } from './MapEditorStore';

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

/** 選択・移動ドラッグの対象 */
type SelectDragTarget =
  | { type: 'handle'; edgeId: string; controlIndex: number; isVirtual: boolean }
  | { type: 'node'; nodeId: string; hitRadius: number }
  | { type: 'edge'; edgeId: string; startX: number; startY: number; origin: Pick<MapProject, 'nodes' | 'edges'> }
  | { type: 'zone' }
  | { type: 'item' };

/** beginSelectDrag の結果（handle: 操作点 / node: 接続点 / edge: 線全体 / zone: 区画 / item: その他の要素） */
export type SelectDragKind = SelectDragTarget['type'];

/** 線路と駅を切り替える項目 */
type StationFields = Pick<MapEdge, 'kind' | 'stationName' | 'stationForm'>;

/**
 * 指定のある項目だけを取り出す
 * @param patch 変更する属性
 * @returns 線路と駅を切り替える項目
 */
function definedStationFields(patch: Partial<StationFields>): Partial<StationFields> {
  const { kind, stationName, stationForm } = patch;
  return {
    ...(kind && { kind }),
    ...(stationName !== undefined && { stationName }),
    ...(stationForm && { stationForm }),
  };
}

/**
 * 線の種別に合わせて駅の項目をそろえる（駅なら既定値を補い、駅でなければ消す）
 * @param fields 線の種別と駅の項目
 * @returns そろえた項目
 */
function railKindFields(fields: StationFields): StationFields {
  const { kind, stationName = DEFAULT_STATION_NAME, stationForm = 'elevated' } = fields;
  return kind === 'station'
    ? { kind, stationName, stationForm }
    : { kind, stationName: undefined, stationForm: undefined };
}

/** 道路の種類・縦断・防音壁・照明柱・出入口の名前の変更 */
interface RoadClassPatch {
  roadClass?: RoadClassChoice;
  deckProfile?: DeckProfileChoice;
  soundWall?: boolean;
  deckLights?: boolean;
  interchangeName?: string;
}

/**
 * 道路の種類・縦断・出入口の名前の変更を、スキーマの項目にする（既定の選択は項目を消す）
 * @param patch 変更する属性
 * @returns 指定のある項目
 */
function roadClassFields(patch: RoadClassPatch): Partial<MapEdge> {
  const { roadClass, deckProfile, soundWall, deckLights, interchangeName } = patch;
  return {
    ...(roadClass && { roadClass: roadClass === 'expressway' ? roadClass : undefined }),
    ...(deckProfile && { deckProfile: deckProfile === 'smooth' ? deckProfile : undefined }),
    ...(soundWall !== undefined && { soundWall: soundWall || undefined }),
    ...(deckLights !== undefined && { deckLights: deckLights || undefined }),
    ...(interchangeName !== undefined && { interchangeName: interchangeName.trim() || undefined }),
  };
}

/**
 * 線が 2 つのノードを結ぶか
 * @param edge 線
 * @param a ノード ID
 * @param b ノード ID
 * @returns 向きに関係なく結ぶなら true
 */
function isJoining(edge: MapEdge, a: string, b: string): boolean {
  return (edge.from === a && edge.to === b) || (edge.from === b && edge.to === a);
}

/**
 * 2D 編集モードの 3 レイヤー分離 (graph / tile / elevation) と各種ブラシ・選択移動操作を制御する
 */
export class EditorLayerController {
  private activeLayer: EditorLayer = 'graph';
  private graphEdgeKind: EdgeKind = 'road';
  private graphConnectorType: ConnectorType = 'line';
  private selectDrag: SelectDragTarget | null = null;
  private tileBrushRadius = 1;
  private tileBrushMode: TileBrushMode = 'pen';
  private tileRole: TileRole = 'plaza';
  private chunkBrushRadius = 1;
  private chunkBrushMode: TileBrushMode = 'pen';
  private activeBiomeId = 'shibuya_neon';
  private elevationBrushShape: ElevationBrushShape = 'ellipse';
  private elevationBrushFillMode: ElevationBrushFillMode = 'gradient';
  private elevationBrushRadiusMeters = 50;
  private elevationBrushGridCells = 2;
  private elevationPeakDelta = 6;
  private activeObjectKind: MapObjectKind = 'pickup_weapon';
  private defaultNodeOverride: MapNode['override'] = undefined;
  private selectedItem: SelectedItemDetail | null = null;
  /** 区画レイヤーの編集 */
  readonly zones: ZoneEditor;
  readonly tutorial: TutorialEditor;

  /**
   * ストアを受け取り、タイルロール・チャンクバイオーム未定義のプロジェクトには空の表を用意する
   * @param store 編集対象ストア
   */
  constructor(private readonly store: MapEditorStore) {
    this.zones = new ZoneEditor(store);
    this.tutorial = new TutorialEditor(store);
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

  /** ドラッグ操作を開始する（以降の編集を 1 回の Undo 単位にまとめる） */
  beginDrag(): void {
    this.store.beginDragTransaction();
  }

  /**
   * ドラッグ操作を確定する
   * @returns 変更があり Undo 履歴に積んだ場合は true
   */
  commitDrag(): boolean {
    const target = this.getDragConnectTarget();
    const drag = this.selectDrag;
    if (target && drag?.type === 'node') this.mergeNodeInto(drag.nodeId, target.id);
    this.selectDrag = null;
    this.zones.endDrag();
    return this.store.commitDragTransaction();
  }

  /**
   * 処理名: 末端ドラッグの接続先
   *
   * 処理概要:
   * 接続点ドラッグ中、その点が未接続の末端（線 1 本だけが接続）なら、判定半径内で最も近い同じ種類の線のノードを返す
   *
   * 実装理由:
   * 末端を他の末端へ接触させて離すと接続する操作で、ホバー表示と確定時の接続先を一致させるため
   * @returns 接続先ノード（無い場合は null）
   */
  getDragConnectTarget(): GraphHoverTarget | null {
    const drag = this.selectDrag;
    if (drag?.type !== 'node') return null;
    const p = this.store.getProject();
    const attached = p.edges.filter((e) => e.from === drag.nodeId || e.to === drag.nodeId);
    const node = p.nodes.find((n) => n.id === drag.nodeId);
    if (attached.length !== 1 || !node) return null;
    const edge = attached[0];
    const other = edge.from === drag.nodeId ? edge.to : edge.from;
    const candidates = { nodes: p.nodes.filter((n) => n.id !== drag.nodeId && n.id !== other), edges: p.edges };
    const hit = hitGraph({ nodes: candidates.nodes, edges: [] }, node.x, node.y, drag.hitRadius);
    if (!hit || !acceptingNodeIds(candidates, editorEdgeKind(edge)).includes(hit.id)) return null;
    return hit;
  }

  /**
   * 処理名: ノードの統合
   * @param fromId 取り除くノード ID（接続していた線は intoId へ付け替える）
   * @param intoId 残すノード ID
   */
  private mergeNodeInto(fromId: string, intoId: string): void {
    this.store.applyTransient((proj) => ({
      ...proj,
      nodes: proj.nodes.filter((n) => n.id !== fromId),
      edges: proj.edges.map((e) => ({
        ...e,
        from: e.from === fromId ? intoId : e.from,
        to: e.to === fromId ? intoId : e.to,
      })),
    }));
    const sel = this.selectedItem;
    if (sel?.kind === 'node' && sel.id === fromId) {
      this.selectGraphItemById({ kind: 'node', id: intoId });
    } else if (sel?.kind === 'edge') {
      this.selectGraphItemById({ kind: 'edge', id: sel.id });
    }
  }

  /**
   * ドラッグ中は履歴に積まずに反映し、それ以外はコマンドとして適用する
   * @param cmd 編集コマンド
   */
  private applyOrTransient(cmd: EditorCommand): void {
    this.store.applyOrTransient(cmd);
  }

  /**
   * 現在の編集レイヤー
   * @returns 編集レイヤー
   */
  getActiveLayer(): EditorLayer {
    return this.activeLayer;
  }

  /**
   * 編集レイヤーを切り替える
   * @param layer 編集レイヤー
   */
  setActiveLayer(layer: EditorLayer): void {
    this.activeLayer = layer;
  }

  /**
   * 新規エッジの種別
   * @returns エッジ種別
   */
  getGraphEdgeKind(): EdgeKind {
    return this.graphEdgeKind;
  }

  /**
   * 新規エッジの種別を設定する
   * @param kind エッジ種別
   */
  setGraphEdgeKind(kind: EdgeKind): void {
    this.graphEdgeKind = kind;
  }

  /**
   * 新規エッジの描画方式
   * @returns 描画方式
   */
  getGraphConnectorType(): ConnectorType {
    return this.graphConnectorType;
  }

  /**
   * 新規エッジの描画方式（直線 / カギ線 / 曲線コネクタ）を設定する
   * @param type 描画方式
   */
  setGraphConnectorType(type: ConnectorType): void {
    this.graphConnectorType = type;
  }

  /**
   * 選択中エッジの描画方式・道路プロファイル・高さモード・カスタム高さを変更する
   * @param patch 変更する属性
   * @param patch.geometryType 描画方式（変更時は制御点を既定値で作り直す）
   * @param patch.roadProfile 道路プロファイル
   * @param patch.onewayDirection 1車線一方通行の進行方向
   * @param patch.elevationMode 高さモード
   * @param patch.viaductHeightMeters 高架高さ (m)
   * @param patch.customHeightMeters カスタム高さ (m)
   * @param patch.riverWidthMeters 川幅 (m)
   * @param patch.kind 線路と駅の切り替え（線路・駅のときだけ使う）
   * @param patch.stationName 駅名
   * @param patch.stationForm 駅の形
   * @param patch.roadClass 一般道と高速道路の切り替え
   * @param patch.deckProfile 高架道路の縦断
   * @param patch.soundWall 高架道路の防音壁の有無
   * @param patch.deckLights 高架道路・取付道路の照明柱の有無
   * @param patch.interchangeName 高速道路の出入口の名前
   * @param patch.sidewalkLeft 歩道の種類（始点から終点へ進むときの右手側）
   * @param patch.sidewalkRight 歩道の種類（同じく左手側）
   * @returns 変更した場合は true
   */
  updateSelectedEdge(patch: {
    geometryType?: ConnectorType;
    roadProfile?: RoadProfileId;
    onewayDirection?: 'forward' | 'backward';
    elevationMode?: EdgeElevationMode;
    viaductHeightMeters?: number;
    customHeightMeters?: number;
    riverWidthMeters?: number;
    kind?: MapEdge['kind'];
    stationName?: string;
    stationForm?: RailStationForm;
    roadClass?: RoadClassChoice;
    deckProfile?: DeckProfileChoice;
    soundWall?: boolean;
    deckLights?: boolean;
    interchangeName?: string;
    sidewalkLeft?: SidewalkPatternId;
    sidewalkRight?: SidewalkPatternId;
  }): boolean {
    if (this.activeLayer !== 'graph' || this.selectedItem?.kind !== 'edge') return false;
    const edgeId = this.selectedItem.id;
    const proj = this.store.getProject();
    const prevEdge = proj.edges.find((e) => e.id === edgeId);
    if (!prevEdge) return false;
    const snapshot = structuredClone(prevEdge);
    const nextElevationMode = patch.elevationMode ?? prevEdge.elevationMode;
    let nextViaductHeight = prevEdge.viaductHeightMeters;
    if (patch.viaductHeightMeters !== undefined) {
      nextViaductHeight = normalizeViaductHeight(patch.viaductHeightMeters);
    } else if (nextElevationMode === 'viaduct') {
      nextViaductHeight = normalizeViaductHeight(prevEdge.viaductHeightMeters);
    }
    const nextEdge: MapEdge = {
      ...prevEdge,
      roadProfile: patch.roadProfile ?? prevEdge.roadProfile,
      onewayDirection: patch.onewayDirection ?? prevEdge.onewayDirection,
      elevationMode: nextElevationMode,
      viaductHeightMeters: nextViaductHeight,
      customHeightMeters: patch.customHeightMeters ?? prevEdge.customHeightMeters,
      sidewalkLeft: patch.sidewalkLeft ?? prevEdge.sidewalkLeft,
      sidewalkRight: patch.sidewalkRight ?? prevEdge.sidewalkRight,
      ...(patch.riverWidthMeters === undefined ? {} : { riverWidthMeters: riverWidthOf(patch) }),
      ...(isRailEdge(prevEdge) ? railKindFields({ ...prevEdge, ...definedStationFields(patch) }) : {}),
      ...(prevEdge.kind === 'road' && roadClassFields(patch)),
    };
    const a = proj.nodes.find((n) => n.id === prevEdge.from);
    const b = proj.nodes.find((n) => n.id === prevEdge.to);
    if (patch.geometryType && patch.geometryType !== prevEdge.geometryType && a && b) {
      nextEdge.geometryType = patch.geometryType;
      nextEdge.controlPoints = defaultConnectorControlPoints(patch.geometryType, a, b);
    }

    this.store.applyCommand(
      updateByIdCommand(
        'edges',
        edgeId,
        () => nextEdge,
        () => snapshot,
      ),
    );

    this.selectedItem = edgeDetail(nextEdge);
    return true;
  }

  /**
   * 新規ノード配置時のデフォルト交差点種別を取得する
   * @returns 交差点バリエーション
   */
  getDefaultNodeOverride(): MapNode['override'] {
    return this.defaultNodeOverride;
  }

  /**
   * 新規ノード配置時のデフォルト交差点種別を設定する
   * @param override 交差点バリエーション
   */
  setDefaultNodeOverride(override: MapNode['override']): void {
    this.defaultNodeOverride = override;
  }

  /**
   * 選択中の交差点ノードの種別などを更新する
   * @param patch 更新フィールド
   * @param patch.override 交差点バリエーション
   * @returns 変更した場合は true
   */
  updateSelectedNode(patch: { override?: MapNode['override'] }): boolean {
    if (this.activeLayer !== 'graph' || this.selectedItem?.kind !== 'node') return false;
    const nodeId = this.selectedItem.id;
    const proj = this.store.getProject();
    const prevNode = proj.nodes.find((n) => n.id === nodeId);
    if (!prevNode) return false;
    const snapshot = structuredClone(prevNode);
    const lockNone = proj.edges.some(
      (e) => (isRailEdge(e) || isGuardrailEdge(e)) && (e.from === nodeId || e.to === nodeId),
    );
    const effectiveOverride = lockNone ? 'none' : patch.override;
    const nextNode: MapNode = { ...prevNode };
    if (effectiveOverride) {
      nextNode.override = effectiveOverride;
    } else {
      delete nextNode.override;
    }
    this.store.applyCommand(
      updateByIdCommand(
        'nodes',
        nodeId,
        () => nextNode,
        () => snapshot,
      ),
    );
    this.selectedItem = nodeDetail(proj.edges, nextNode);
    return true;
  }

  /**
   * グラフ層: 配置中にカーソルが当たっている既存のノード・線を調べる
   * @param wx カーソル X
   * @param wy カーソル Y
   * @param hitRadius 判定半径
   * @returns ノード（優先）または線と接続位置（無い場合・グラフ層以外は null）
   */
  findGraphHoverTarget(wx: number, wy: number, hitRadius = 16): GraphHoverTarget | null {
    if (this.activeLayer !== 'graph') return null;
    return hitGraph(this.store.getProject(), wx, wy, hitRadius, this.graphEdgeKind);
  }

  /**
   * ハサミ: カーソルの下にある線と、切る位置を調べる（線の種類は問わない）
   * @param wx カーソル X
   * @param wy カーソル Y
   * @param hitRadius 判定半径
   * @returns 線と切る位置（線が無い場合・端のすぐ近く・グラフ層以外は null）
   */
  findCutTarget(wx: number, wy: number, hitRadius = 16): GraphHoverTarget | null {
    if (this.activeLayer !== 'graph') return null;
    const p = this.store.getProject();
    const hit = hitEdge(p, wx, wy, hitRadius);
    return hit && splitEdgeAtPoint(p, hit.id, [hit.x, hit.y], 'cut') ? hit : null;
  }

  /**
   * ハサミ: カーソルの下にある線を 2 本に分け、できた接続点を選択する
   * @param wx カーソル X
   * @param wy カーソル Y
   * @param hitRadius 判定半径
   * @returns 分けた場合は true
   */
  cutEdgeAt(wx: number, wy: number, hitRadius = 16): boolean {
    const target = this.findCutTarget(wx, wy, hitRadius);
    if (!target) return false;
    const proj = this.store.getProject();
    const id = `n_${Date.now().toString(36)}_cut`;
    const split = splitEdgeAtPoint(proj, target.id, [target.x, target.y], id);
    if (!split) return false;
    // 分けただけで横断歩道などが増えないよう、交差点にはしない
    const nodes = split.nodes.map((n): MapNode => (n.id === split.nodeId ? { ...n, override: 'none' } : n));
    this.store.applyCommand(replaceGraphCommand(proj, { nodes, edges: split.edges }));
    this.selectGraphItemById({ kind: 'node', id: split.nodeId });
    return true;
  }

  /**
   * 選択中の接続点でつながる 2 本の線を 1 本に結合し、結合した線を選択する
   * @returns 結合した場合は true（つながる線が 2 本でない・種類が違う・輪になる場合は false）
   */
  mergeAtSelectedNode(): boolean {
    if (this.activeLayer !== 'graph' || this.selectedItem?.kind !== 'node') return false;
    const proj = this.store.getProject();
    const merged = mergeEdgesAtNode(proj, this.selectedItem.id);
    if (!merged) return false;
    this.store.applyCommand(replaceGraphCommand(proj, { nodes: merged.nodes, edges: merged.edges }));
    this.selectGraphItemById({ kind: 'edge', id: merged.edgeId });
    return true;
  }

  /**
   * 処理名: 〇〇配置の線ドラッグ確定
   *
   * 処理概要:
   * 始点・終点がノードに当たればそのノードへ、線に当たればその位置で線を分割して接続し、どちらでもなければ末端ノードを作る。
   * 線種・描画方式は配置モードの設定、太さは最小・標高モードは地上で固定する。ノード無し平面交差は交点ノードで分割する
   *
   * 実装理由:
   * 既存線へのホバー接続と接続無しの末端を 1 回の Undo で扱うため
   * @param startX 始点 X
   * @param startY 始点 Y
   * @param endX 終点 X
   * @param endY 終点 Y
   * @param hitRadius 既存ノード・線への接続判定半径
   * @returns 作成したエッジ（グラフ層以外・同一ノードの場合は null）
   */
  dragCreateEdge(startX: number, startY: number, endX: number, endY: number, hitRadius = 16): MapEdge | null {
    if (this.activeLayer !== 'graph') return null;

    const stamp = Date.now().toString(36);
    const proj = this.store.getProject();
    const kind = toSchemaEdgeKind(this.graphEdgeKind);
    const place = this.graphEdgeKind;
    const nodeOverride =
      isRailEdge({ kind }) || isGuardrailEdge({ kind }) || isDeckKind(place) ? 'none' : this.defaultNodeOverride;
    const start = resolveEndpoint(proj, startX, startY, hitRadius, `n_${stamp}_a`, place, nodeOverride);
    const end = resolveEndpoint(start, endX, endY, hitRadius, `n_${stamp}_b`, place, nodeOverride);
    if (start.nodeId === end.nodeId) return null;
    const a = end.nodes.find((n) => n.id === start.nodeId)!;
    const b = end.nodes.find((n) => n.id === end.nodeId)!;
    const newEdge: MapEdge = {
      id: `e_${stamp}`,
      from: a.id,
      to: b.id,
      geometryType: this.graphConnectorType,
      controlPoints: defaultConnectorControlPoints(this.graphConnectorType, a, b),
      elevationMode: isRailEdge({ kind }) ? 'viaduct' : NEW_EDGE_ELEVATION_MODE,
      roadProfile: NEW_EDGE_ROAD_PROFILE,
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
      ...railKindFields({ kind }),
      ...newExpresswayFields(place),
    };
    const section = kind === 'station' && end.edges.find((e) => isRailEdge(e) && isJoining(e, a.id, b.id));
    if (section) {
      // 既存の線路の上に駅を描いたら、線を重ねずにその区間を駅にする（rail_station §6）
      const station: MapEdge = { ...section, ...railKindFields({ kind }) };
      const edges = end.edges.map((e) => (e === section ? station : e));
      this.store.applyCommand(replaceGraphCommand(proj, { nodes: end.nodes, edges }));
      return station;
    }
    // 既存エッジとノード無しで同一平面交差する箇所には交点ノードを挿入して分割する
    // (road_geometry_and_junction_spec §7)。端点の接続分割も含めて 1 回の Undo で追加前へ戻す
    const normalized = splitEdgesAtCrossings(
      { nodes: end.nodes, edges: [...end.edges, newEdge] },
      { edgeIds: [newEdge.id] },
    );
    this.store.applyCommand(replaceGraphCommand(proj, normalized));

    // テストや呼び出し側が期待する EdgeKind 表記で返却しつつスキーマにも保存
    return { ...newEdge, kind: this.graphEdgeKind as MapEdge['kind'] };
  }

  /**
   * グラフ層: エッジの制御点ハンドルをドラッグして spline へ変換・曲率編集する
   * @param edgeId 対象エッジ ID
   * @param ctrlX 制御点 X
   * @param ctrlY 制御点 Y
   * @returns 変更した場合は true
   */
  dragSplineControlPoint(edgeId: string, ctrlX: number, ctrlY: number): boolean {
    if (this.activeLayer !== 'graph') return false;
    const prevEdge = this.store.getProject().edges.find((e) => e.id === edgeId);
    if (!prevEdge) return false;
    const snapshot = structuredClone(prevEdge);

    this.applyOrTransient(
      updateByIdCommand(
        'edges',
        edgeId,
        (e) => ({ ...e, geometryType: 'spline', controlPoints: [[Math.round(ctrlX), Math.round(ctrlY)]] }),
        () => snapshot,
      ),
    );
    return true;
  }

  /**
   * グラフ層: 操作点ハンドルのドラッグ（実操作点を移動し、半透明仮想点なら実操作点として挿入する）
   * @param edgeId 対象エッジ ID
   * @param wx カーソル X
   * @param wy カーソル Y
   * @param controlIndex 操作点インデックス（仮想点なら挿入位置）
   * @param isVirtual 半透明の仮想操作点かどうか
   * @returns 変更した場合は true
   */
  dragEdgeHandle(edgeId: string, wx: number, wy: number, controlIndex = 0, isVirtual = false): boolean {
    if (this.activeLayer !== 'graph') return false;
    const p = this.store.getProject();
    const edge = p.edges.find((e) => e.id === edgeId);
    if (!edge) return false;
    const snapshot = structuredClone(edge);
    const nextPoints = edge.controlPoints.map((pt): [number, number] => [pt[0], pt[1]]);
    const rounded: [number, number] = [Math.round(wx), Math.round(wy)];
    if (isVirtual) {
      const insertAt = Math.max(0, Math.min(nextPoints.length, controlIndex));
      nextPoints.splice(insertAt, 0, rounded);
    } else if (controlIndex >= 0 && controlIndex < nextPoints.length) {
      nextPoints[controlIndex] = rounded;
    } else {
      nextPoints.push(rounded);
    }
    this.applyOrTransient(
      updateByIdCommand(
        'edges',
        edgeId,
        (e) => ({ ...e, controlPoints: nextPoints }),
        () => snapshot,
      ),
    );
    return true;
  }

  /**
   * 処理名: 選択・移動ドラッグの開始
   *
   * 処理概要:
   * graph レイヤーでは操作点ハンドル → 選択中の線の端点（他の線と共有していれば切り離し用にノードを複製）→ 選択中の線本体 → 通常選択の順に判定する。
   * それ以外のレイヤーは通常選択し、ヒットすればドラッグを開始する
   *
   * 実装理由:
   * 線の選択有無で接続点・線の移動の振る舞いを切り替え、ドラッグ全体を 1 回の Undo にまとめるため
   * @param wx 押下 X
   * @param wy 押下 Y
   * @param hitRadius 判定半径
   * @returns ドラッグ対象の種類（何も無い場合は null）
   */
  beginSelectDrag(wx: number, wy: number, hitRadius = 18): SelectDragKind | null {
    if (this.activeLayer === 'zone') {
      this.selectDrag = this.zones.beginDrag(wx, wy, hitRadius) ? { type: 'zone' } : null;
    } else if (this.activeLayer === 'graph') {
      this.selectDrag = this.pickGraphDragTarget(wx, wy, hitRadius);
    } else {
      this.selectDrag = this.selectAtWorld(wx, wy, hitRadius) ? { type: 'item' } : null;
    }
    if (!this.selectDrag) return null;
    this.store.beginDragTransaction();
    if (this.selectDrag.type === 'node') this.detachSelectedEdgeEnd(this.selectDrag);
    return this.selectDrag.type;
  }

  /**
   * 処理名: グラフ操作点のヒット判定
   * @param p プロジェクト
   * @param wx 押下 X
   * @param wy 押下 Y
   * @param hitRadius 判定半径
   * @returns ヒットした操作点情報（無ければ null）
   */
  private pickGraphHandle(
    p: MapProject,
    wx: number,
    wy: number,
    hitRadius: number,
  ): Extract<SelectDragTarget, { type: 'handle' }> | null {
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    for (const e of p.edges) {
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (!a || !b) continue;
      for (const h of edgeHandles(e, a, b)) {
        if (Math.hypot(wx - h.x, wy - h.y) <= hitRadius * 0.8) {
          this.selectedItem = edgeDetail(e);
          return { type: 'handle', edgeId: e.id, controlIndex: h.index, isVirtual: h.isVirtual };
        }
      }
    }
    return null;
  }

  /**
   * 処理名: グラフ層のドラッグ対象判定
   * @param wx 押下 X
   * @param wy 押下 Y
   * @param hitRadius 判定半径
   * @returns ドラッグ対象（何も無い場合は null。選択状態も更新する）
   */
  private pickGraphDragTarget(wx: number, wy: number, hitRadius: number): SelectDragTarget | null {
    const p = this.store.getProject();
    const handleTarget = this.pickGraphHandle(p, wx, wy, hitRadius);
    if (handleTarget) return handleTarget;
    const sel = this.selectedItem;
    const selEdge = sel?.kind === 'edge' ? p.edges.find((e) => e.id === sel.id) : undefined;
    const hit = hitGraph(p, wx, wy, hitRadius);
    if (selEdge && hit?.kind === 'node' && (hit.id === selEdge.from || hit.id === selEdge.to)) {
      return { type: 'node', nodeId: hit.id, hitRadius };
    }
    if (selEdge && hit?.kind === 'edge' && hit.id === selEdge.id) {
      return { type: 'edge', edgeId: selEdge.id, startX: wx, startY: wy, origin: { nodes: p.nodes, edges: p.edges } };
    }
    const selected = this.selectAtWorld(wx, wy, hitRadius);
    if (selected?.kind === 'node') return { type: 'node', nodeId: selected.id, hitRadius };
    if (selected?.kind === 'edge') {
      return { type: 'edge', edgeId: selected.id, startX: wx, startY: wy, origin: { nodes: p.nodes, edges: p.edges } };
    }
    return null;
  }

  /**
   * 処理名: 選択中の線の端点切り離し
   *
   * 処理概要:
   * 線を選択した状態で端点をつかみ、その端点を他の線も使っている場合は、ノードを複製して選択中の線だけを付け替える
   *
   * 実装理由:
   * 「線を選択した状態で接続点を移動すると他の線との接続を切る」操作をドラッグ開始時に 1 度だけ行うため
   * @param target 接続点ドラッグの対象（複製した場合はノード ID を書き換える）
   */
  private detachSelectedEdgeEnd(target: Extract<SelectDragTarget, { type: 'node' }>): void {
    const sel = this.selectedItem;
    if (sel?.kind !== 'edge') return;
    const p = this.store.getProject();
    const shared = p.edges.some((e) => e.id !== sel.id && (e.from === target.nodeId || e.to === target.nodeId));
    const orig = p.nodes.find((n) => n.id === target.nodeId);
    if (!shared || !orig) return;
    const used = new Set(p.nodes.map((n) => n.id));
    const newId = uniqueId(`${orig.id}_d`, used, false);
    const edges = p.edges.map((e) => {
      if (e.id !== sel.id) return e;
      return { ...e, from: e.from === orig.id ? newId : e.from, to: e.to === orig.id ? newId : e.to };
    });
    this.store.applyTransient((proj) => ({ ...proj, nodes: [...proj.nodes, { ...orig, id: newId }], edges }));
    target.nodeId = newId;
    const detached = edges.find((e) => e.id === sel.id);
    if (detached) this.selectedItem = edgeDetail(detached);
  }

  /**
   * 選択・移動ドラッグの移動（操作点・接続点・線全体・その他の要素）
   * @param wx カーソル X
   * @param wy カーソル Y
   * @returns 変更した場合は true
   */
  updateSelectDrag(wx: number, wy: number): boolean {
    const t = this.selectDrag;
    if (!t) return false;
    if (t.type === 'handle') {
      const ok = this.dragEdgeHandle(t.edgeId, wx, wy, t.controlIndex, t.isVirtual);
      if (ok && t.isVirtual) {
        t.isVirtual = false;
      }
      return ok;
    }
    if (t.type === 'node') return this.moveNodeTo(t.nodeId, Math.round(wx), Math.round(wy));
    if (t.type === 'zone') return this.zones.updateDrag(wx, wy);
    if (t.type === 'item') return this.moveSelectedTo(wx, wy);
    this.translateEdge(t, Math.round(wx - t.startX), Math.round(wy - t.startY));
    return true;
  }

  /**
   * 処理名: 線全体の平行移動
   * @param t 線ドラッグの対象（ドラッグ開始時のノード・エッジを保持）
   * @param dx 移動量 X
   * @param dy 移動量 Y
   */
  private translateEdge(t: Extract<SelectDragTarget, { type: 'edge' }>, dx: number, dy: number): void {
    const edge = t.origin.edges.find((e) => e.id === t.edgeId);
    if (!edge) return;
    const ends = new Set([edge.from, edge.to]);
    const nodes = t.origin.nodes.map((n) => (ends.has(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n));
    const edges = t.origin.edges.map((e) =>
      e.id === edge.id
        ? { ...e, controlPoints: e.controlPoints.map(([x, y]): [number, number] => [x + dx, y + dy]) }
        : e,
    );
    this.applyOrTransient(replaceGraphCommand(this.store.getProject(), { nodes, edges }));
  }

  /**
   * 処理名: ノード移動
   * @param nodeId 対象ノード ID
   * @param nx 移動先 X
   * @param ny 移動先 Y
   * @returns 移動した場合は true
   */
  private moveNodeTo(nodeId: string, nx: number, ny: number): boolean {
    const p = this.store.getProject();
    if (!p.nodes.some((n) => n.id === nodeId)) return false;
    const nodes = p.nodes.map((n) => (n.id === nodeId ? { ...n, x: nx, y: ny } : n));
    const prevMin = minRailAngleAroundNode(p.nodes, p.edges, nodeId);
    const nextMin = minRailAngleAroundNode(nodes, p.edges, nodeId);
    if (nextMin < RAIL_MIN_INTERIOR_ANGLE_DEG && nextMin < prevMin - 1e-3) return false;
    this.applyOrTransient(replaceGraphCommand(p, { nodes, edges: p.edges }));
    const sel = this.selectedItem;
    if (sel?.kind === 'node' && sel.id === nodeId) this.selectedItem = { ...sel, x: nx, y: ny };
    return true;
  }

  /**
   * グラフ層: ID 指定でノード・エッジを選択する（静的検証パネルからの選択用）
   * @param ref 選択する要素
   * @returns 選択したアイテム（グラフ層以外・存在しない場合は null）
   */
  selectGraphItemById(ref: GraphItemRef): SelectedItemDetail | null {
    if (this.activeLayer !== 'graph') return null;
    const p = this.store.getProject();
    if (ref.kind === 'node') {
      const node = p.nodes.find((n) => n.id === ref.id);
      this.selectedItem = node ? nodeDetail(p.edges, node) : null;
    } else {
      const edge = p.edges.find((e) => e.id === ref.id);
      this.selectedItem = edge ? edgeDetail(edge) : null;
    }
    return this.selectedItem;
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
    if (this.activeLayer !== 'tile') return false;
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
    if (this.activeLayer !== 'chunk') return false;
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
    if (this.activeLayer !== 'tile') return false;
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
    if (this.activeLayer !== 'chunk') return false;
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
    if (this.activeLayer !== 'tile') return false;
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
    if (this.activeLayer !== 'chunk') return false;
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
    const prev = { ...(this.store.getProject()[field] ?? {}) };
    const next = { ...prev };
    for (let y = range.minY; y <= range.maxY; y++) {
      for (let x = range.minX; x <= range.maxX; x++) {
        if (Math.hypot((x + 0.5) * cellMeters - wx, (y + 0.5) * cellMeters - wy) <= radiusMeters) {
          next[`${x},${y}`] = value;
        }
      }
    }
    this.applyOrTransient(replaceFieldsCommand({ [field]: prev }, { [field]: next }));
    return true;
  }

  /**
   * 処理名: 範囲へのグリッド塗り
   * @param field 対象フィールド
   * @param range 塗る範囲（グリッド内にクランプ済み）
   * @param value 塗る値
   * @returns 常に true
   */
  private paintGridRange(field: 'tileRoles' | 'chunkBiomes', range: GridRange, value: string): boolean {
    const prev: Record<string, string> = this.store.getProject()[field] ?? {};
    const painted: Record<string, string> = {};
    for (let y = range.minY; y <= range.maxY; y++) {
      for (let x = range.minX; x <= range.maxX; x++) {
        painted[`${x},${y}`] = value;
      }
    }
    // 塗りのドラッグでは同じマスの上を何度も通るので、変わらないときは全マスの表を作り直さない
    const isUnchanged = Object.keys(painted).every((key) => prev[key] === value);
    if (isUnchanged && this.store.isInDragTransaction()) return true;
    const next = { ...prev, ...painted };
    this.applyOrTransient(replaceFieldsCommand({ [field]: prev }, { [field]: next }));
    return true;
  }

  /**
   * タイル層: 起点と同じロールが続く領域を現在のロールで塗りつぶす
   * @param bx 起点列
   * @param by 起点行
   * @returns 塗ったブロック数
   */
  floodFillTile(bx: number, by: number): number {
    if (this.activeLayer !== 'tile') return 0;
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    if (bx < 0 || by < 0 || bx >= cols || by >= rows) return 0;
    if (this.getTileRoleAt(bx, by) === this.tileRole) return 0;

    const prevRoles = { ...(this.store.getProject().tileRoles ?? {}) };
    const nextRoles = { ...prevRoles };
    const count = floodFillGrid(nextRoles, [bx, by], [cols, rows], this.tileRole, UNSET_TILE_ROLE);
    this.applyOrTransient(replaceFieldsCommand({ tileRoles: prevRoles }, { tileRoles: nextRoles }));
    return count;
  }

  /**
   * チャンク層: 起点と同じバイオームが続く領域を現在のバイオームで塗りつぶす
   * @param cx 起点列
   * @param cy 起点行
   * @returns 塗ったチャンク数
   */
  floodFillChunk(cx: number, cy: number): number {
    if (this.activeLayer !== 'chunk') return 0;
    const { chunksX, chunksY } = this.store.getProject().spec;
    if (cx < 0 || cy < 0 || cx >= chunksX || cy >= chunksY) return 0;
    if (this.getChunkBiomeAt(cx, cy) === this.activeBiomeId) return 0;

    const prevBiomes = { ...(this.store.getProject().chunkBiomes ?? {}) };
    const nextBiomes = { ...prevBiomes };
    const count = floodFillGrid(nextBiomes, [cx, cy], [chunksX, chunksY], this.activeBiomeId, this.getDefaultBiomeId());
    this.applyOrTransient(replaceFieldsCommand({ chunkBiomes: prevBiomes }, { chunkBiomes: nextBiomes }));
    return count;
  }

  /**
   * 標高ブラシの形状
   * @returns 形状
   */
  getElevationBrushShape(): ElevationBrushShape {
    return this.elevationBrushShape;
  }

  /**
   * 標高ブラシの形状を設定する
   * @param shape 形状
   */
  setElevationBrushShape(shape: ElevationBrushShape): void {
    this.elevationBrushShape = shape;
  }

  /**
   * 標高ブラシの塗り方
   * @returns 塗り方
   */
  getElevationBrushFillMode(): ElevationBrushFillMode {
    return this.elevationBrushFillMode;
  }

  /**
   * 標高ブラシの塗り方を設定する
   * @param fillMode 塗り方
   */
  setElevationBrushFillMode(fillMode: ElevationBrushFillMode): void {
    this.elevationBrushFillMode = fillMode;
  }

  /**
   * 矩形標高ブラシの一辺のセル数
   * @returns セル数
   */
  getElevationBrushGridCells(): number {
    return this.elevationBrushGridCells;
  }

  /**
   * 矩形標高ブラシの一辺のセル数を 1〜12 に収めて設定する
   * @param cells セル数
   */
  setElevationBrushGridCells(cells: number): void {
    this.elevationBrushGridCells = Math.max(1, Math.min(12, Math.round(cells)));
  }

  /**
   * 楕円標高ブラシの半径
   * @returns 半径 (m)
   */
  getElevationBrushRadiusMeters(): number {
    return this.elevationBrushRadiusMeters;
  }

  /**
   * 楕円標高ブラシの半径を地形セル幅〜300m に収めて設定する
   * @param radius 半径 (m)
   */
  setElevationBrushRadiusMeters(radius: number): void {
    this.elevationBrushRadiusMeters = Math.max(TERRAIN_CELL_METERS, Math.min(300, radius));
  }

  /**
   * 楕円標高ブラシの半径を増減する
   * @param delta 増減量 (m)
   */
  adjustElevationBrushRadiusMeters(delta: number): void {
    this.setElevationBrushRadiusMeters(this.elevationBrushRadiusMeters + delta);
  }

  /**
   * 現在の形状に応じて標高ブラシの大きさを増減する（矩形はセル数、楕円は 10m 単位）
   * @param stepDelta 増減ステップ
   */
  adjustElevationBrushSize(stepDelta: number): void {
    if (this.elevationBrushShape === 'rect') {
      this.setElevationBrushGridCells(this.elevationBrushGridCells + stepDelta);
    } else {
      this.adjustElevationBrushRadiusMeters(stepDelta * 10);
    }
  }

  /**
   * 矩形標高ブラシが覆う地形セル範囲
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @returns 地形セルの範囲（両端を含む）
   */
  getElevationRectGridBounds(wx: number, wy: number): { minRx: number; maxRx: number; minRy: number; maxRy: number } {
    const cx = Math.floor(wx / TERRAIN_CELL_METERS);
    const cy = Math.floor(wy / TERRAIN_CELL_METERS);
    const halfLow = Math.floor((this.elevationBrushGridCells - 1) / 2);
    const halfHigh = this.elevationBrushGridCells - 1 - halfLow;
    return {
      minRx: cx - halfLow,
      maxRx: cx + halfHigh,
      minRy: cy - halfLow,
      maxRy: cy + halfHigh,
    };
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
    if (this.activeLayer !== 'tile') return null;
    const r = clampGridRange(
      Math.floor(wx0 / PLACEMENT_BLOCK_METERS),
      Math.floor(wy0 / PLACEMENT_BLOCK_METERS),
      Math.floor(wx1 / PLACEMENT_BLOCK_METERS),
      Math.floor(wy1 / PLACEMENT_BLOCK_METERS),
      this.getTileCols(),
      this.getTileRows(),
    );
    if (r.minX > r.maxX || r.minY > r.maxY) {
      this.selectedItem = null;
      return null;
    }
    this.selectedItem = {
      kind: 'tile_range',
      minBx: r.minX,
      maxBx: r.maxX,
      minBy: r.minY,
      maxBy: r.maxY,
      commonRole: this.commonTileRole(r),
    };
    return this.selectedItem;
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
    if (this.activeLayer !== 'chunk') return null;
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
      this.selectedItem = null;
      return null;
    }
    this.selectedItem = {
      kind: 'chunk_range',
      minCx: r.minX,
      maxCx: r.maxX,
      minCy: r.minY,
      maxCy: r.maxY,
      commonBiomeId: this.commonGridVal(r, (x, y) => this.getChunkBiomeAt(x, y)),
    };
    return this.selectedItem;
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
   * 標高層: ワールド矩形に掛かる地形セルを範囲選択する
   * @param wx0 一端 X
   * @param wy0 一端 Y
   * @param wx1 他端 X
   * @param wy1 他端 Y
   * @returns 範囲選択（グリッド外のみの場合は null）
   */
  selectElevationRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.activeLayer !== 'elevation') return null;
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
      this.selectedItem = null;
      return null;
    }
    this.selectedItem = {
      kind: 'elevation_range',
      minRx: r.minX,
      maxRx: r.maxX,
      minRy: r.minY,
      maxRy: r.maxY,
      ...summarizeTerrainRange(p.terrainCells, cols, r),
    };
    return this.selectedItem;
  }

  /**
   * チャンク層: 選択中チャンク（単一・範囲）のバイオーム ID を変更する
   * @param biomeId 新しいバイオーム ID
   * @returns 変更した場合は true
   */
  updateSelectedChunkBiome(biomeId: string): boolean {
    const sel = this.selectedItem;
    if (this.activeLayer !== 'chunk' || !sel) return false;
    if (sel.kind !== 'chunk_cell' && sel.kind !== 'chunk_range') return false;
    const range: GridRange =
      sel.kind === 'chunk_cell'
        ? { minX: sel.cx, maxX: sel.cx, minY: sel.cy, maxY: sel.cy }
        : { minX: sel.minCx, maxX: sel.maxCx, minY: sel.minCy, maxY: sel.maxCy };
    this.paintGridRange('chunkBiomes', range, biomeId);
    this.selectedItem = sel.kind === 'chunk_cell' ? { ...sel, biomeId } : { ...sel, commonBiomeId: biomeId };
    return true;
  }

  /**
   * タイル層: 選択中ブロック（単一・範囲）のロールを変更する
   * @param role 新しいロール
   * @returns 変更した場合は true
   */
  updateSelectedTileRole(role: TileRole): boolean {
    const sel = this.selectedItem;
    if (this.activeLayer !== 'tile' || !sel) return false;
    if (sel.kind !== 'tile_cell' && sel.kind !== 'tile_range') return false;
    this.paintGridRange('tileRoles', selectedBlockRange(sel), role);
    this.selectedItem = sel.kind === 'tile_cell' ? { ...sel, role } : { ...sel, commonRole: role };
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
    if (this.activeLayer !== 'elevation' || !this.selectedItem) return false;
    const sel = this.selectedItem;
    if (sel.kind !== 'elevation_cell' && sel.kind !== 'elevation_range') return false;
    const range = selectedCellRange(sel);
    const proj = this.store.getProject();
    const cols = proj.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));
    const clampedZ =
      patch.z !== undefined ? Math.max(-MAX_ELEVATION_METERS, Math.min(MAX_ELEVATION_METERS, patch.z)) : undefined;
    const nextCells = proj.terrainCells.map((c, idx) =>
      inGridRange(range, idx % cols, Math.floor(idx / cols)) ? patchTerrainCell(c, clampedZ, patch) : c,
    );
    this.store.applyCommand(replaceFieldsCommand({ terrainCells: prevCells }, { terrainCells: nextCells }));
    this.selectedItem = patchElevationSelection(sel, clampedZ, patch);
    return true;
  }

  /**
   * 選択中アイテム
   * @returns 選択中アイテム（未選択は null）
   */
  getSelectedItem(): SelectedItemDetail | null {
    if (this.activeLayer === 'zone') return this.zones.getDetail();
    if (this.activeLayer === 'tutorial') return this.tutorial.getDetail();
    return this.selectedItem;
  }

  /**
   * 配置するオブジェクト種別を設定する
   * @param kind オブジェクト種別
   */
  setObjectKind(kind: MapObjectKind): void {
    this.activeObjectKind = kind;
  }

  /**
   * 配置するオブジェクト種別
   * @returns オブジェクト種別
   */
  getObjectKind(): MapObjectKind {
    return this.activeObjectKind;
  }

  /**
   * オブジェクト層: 指定座標にオブジェクトを配置する
   * @param wx 配置 X
   * @param wy 配置 Y
   * @param kind 種別（省略時は現在の種別）
   * @returns 配置したオブジェクト（オブジェクト層以外は null）
   */
  placeObject(wx: number, wy: number, kind?: MapObjectKind): MapObjectPlacement | null {
    if (this.activeLayer !== 'object') return null;
    const targetKind = kind ?? this.activeObjectKind;
    const rx = Math.round(wx);
    const ry = Math.round(wy);
    const placement: MapObjectPlacement = {
      id: `obj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: targetKind,
      x: rx,
      y: ry,
      z: this.getTerrainCellZAtWorld(rx, ry),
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
    if (this.activeLayer !== 'object' || this.selectedItem?.kind !== 'object') return false;
    const sel = this.selectedItem;
    const prevObj = (this.store.getProject().objects ?? []).find((o) => o.id === sel.id);
    if (!prevObj) return false;
    const snapshot = structuredClone(prevObj);
    const nextHeightMode = patch.heightMode ?? prevObj.heightMode ?? 'terrain';
    const nextZ =
      nextHeightMode === 'terrain' ? this.getTerrainCellZAtWorld(prevObj.x, prevObj.y) : (patch.z ?? prevObj.z);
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
    this.selectedItem = {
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
    if (this.activeLayer !== 'object') return 0;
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
    if (this.activeLayer === 'zone') return this.zones.remove();
    if (this.activeLayer === 'tutorial') return this.tutorial.remove();
    const sel = this.selectedItem;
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
      this.selectedItem = null;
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
      this.selectedItem = null;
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
      this.selectedItem = null;
      return true;
    }
    return false;
  }

  /**
   * 現在のレイヤーで指定座標のアイテムを選択する
   * @param wx クリック X
   * @param wy クリック Y
   * @param hitRadius ノード・エッジ・オブジェクトの判定半径
   * @returns 選択したアイテム（無い場合は null）
   */
  selectAtWorld(wx: number, wy: number, hitRadius = 18): SelectedItemDetail | null {
    const p = this.store.getProject();
    let selected: SelectedItemDetail | null;
    if (this.activeLayer === 'zone') {
      this.zones.selectAt(wx, wy);
      return this.zones.getDetail();
    }
    if (this.activeLayer === 'tutorial') {
      return this.tutorial.selectAt(wx, wy, hitRadius);
    }
    if (this.activeLayer === 'chunk') {
      selected = this.findChunkCellAt(p, wx, wy);
    } else if (this.activeLayer === 'tile') {
      selected = this.findTileCellAt(wx, wy);
    } else if (this.activeLayer === 'elevation') {
      selected = this.findElevationCellAt(p, wx, wy);
    } else if (this.activeLayer === 'object') {
      selected = this.findObjectAt(p, wx, wy, hitRadius);
    } else {
      // graph レイヤーのみノード・エッジを選択可能
      selected = this.findGraphItemAt(p, wx, wy, hitRadius);
    }
    this.selectedItem = selected;
    return selected;
  }

  /**
   * 処理名: チャンクセル選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @returns チャンクのバイオーム（範囲外は null）
   */
  private findChunkCellAt(p: MapProject, wx: number, wy: number): SelectedItemDetail | null {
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
  private findTileCellAt(wx: number, wy: number): SelectedItemDetail | null {
    const bx = Math.floor(wx / PLACEMENT_BLOCK_METERS);
    const by = Math.floor(wy / PLACEMENT_BLOCK_METERS);
    if (bx < 0 || by < 0 || bx >= this.getTileCols() || by >= this.getTileRows()) return null;
    return { kind: 'tile_cell', bx, by, role: this.getTileRoleAt(bx, by) };
  }

  /**
   * 処理名: 地形セル選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @returns 地形セルの標高・傾斜（範囲外は null）
   */
  private findElevationCellAt(p: MapProject, wx: number, wy: number): SelectedItemDetail | null {
    const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rows = p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK;
    const rx = Math.floor(wx / TERRAIN_CELL_METERS);
    const ry = Math.floor(wy / TERRAIN_CELL_METERS);
    if (rx < 0 || ry < 0 || rx >= cols || ry >= rows) return null;
    const cell = p.terrainCells[ry * cols + rx];
    return {
      kind: 'elevation_cell',
      rx,
      ry,
      z: cell?.z ?? 0,
      slopeNorth: cell?.slopeNorth ?? true,
      slopeEast: cell?.slopeEast ?? true,
      slopeSouth: cell?.slopeSouth ?? true,
      slopeWest: cell?.slopeWest ?? true,
    };
  }

  /**
   * 処理名: オブジェクト選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @param hitRadius 判定半径
   * @returns 最初にヒットした配置オブジェクト（無い場合は null）
   */
  private findObjectAt(p: MapProject, wx: number, wy: number, hitRadius: number): SelectedItemDetail | null {
    const obj = resolveWorldObjects(p).find((o) => Math.hypot(o.x - wx, o.y - wy) <= hitRadius);
    if (!obj) return null;
    return {
      kind: 'object',
      id: obj.id,
      objectKind: obj.kind,
      x: obj.x,
      y: obj.y,
      z: obj.z,
      rotationRad: obj.rotationRad ?? 0,
      heightMode: obj.heightMode ?? 'terrain',
      weaponId: obj.weaponId,
      subKind: obj.subKind,
      stationName: obj.stationName,
    };
  }

  /**
   * 処理名: ノード・エッジ選択
   * @param p プロジェクト
   * @param wx クリック X
   * @param wy クリック Y
   * @param hitRadius 判定半径
   * @returns ヒットしたノード（優先）またはエッジ（無い場合は null）
   */
  private findGraphItemAt(p: MapProject, wx: number, wy: number, hitRadius: number): SelectedItemDetail | null {
    const hit = hitGraph(p, wx, wy, hitRadius);
    if (hit?.kind === 'node') {
      const node = p.nodes.find((n) => n.id === hit.id)!;
      return nodeDetail(p.edges, node);
    }
    const edge = hit && p.edges.find((e) => e.id === hit.id);
    return edge ? edgeDetail(edge) : null;
  }

  /**
   * 選択中のノード・スタンプ・オブジェクトを指定座標へ移動する
   * @param wx 移動先 X
   * @param wy 移動先 Y
   * @returns 移動した場合は true
   */
  moveSelectedTo(wx: number, wy: number): boolean {
    if (this.activeLayer === 'tutorial') return this.tutorial.moveSelectedTo(wx, wy);
    const sel = this.selectedItem;
    if (!sel) return false;
    const nx = Math.round(wx);
    const ny = Math.round(wy);
    if (sel.kind === 'node') return this.moveNodeTo(sel.id, nx, ny);
    if (sel.kind !== 'object') return false;
    this.moveObject(sel, nx, ny);
    return true;
  }

  /**
   * 処理名: オブジェクトの移動
   * @param sel 選択中オブジェクト
   * @param nx 移動先 X
   * @param ny 移動先 Y
   */
  private moveObject(sel: Extract<SelectedItemDetail, { kind: 'object' }>, nx: number, ny: number): void {
    const prev = (this.store.getProject().objects ?? []).find((item) => item.id === sel.id);
    if (!prev) return;
    const oldPos = { x: prev.x, y: prev.y, z: prev.z };
    const nextZ = prev.heightMode === 'manual' ? prev.z : this.getTerrainCellZAtWorld(nx, ny);
    this.applyOrTransient(
      updateByIdCommand(
        'objects',
        sel.id,
        (item) => ({ ...item, x: nx, y: ny, z: nextZ }),
        (item) => ({ ...item, ...oldPos }),
      ),
    );
    this.selectedItem = { ...sel, x: nx, y: ny, z: nextZ };
  }

  /**
   * 標高ブラシ 1 回あたりの最大変化量を設定する
   * @param delta 変化量 (m)
   */
  setElevationPeakDelta(delta: number): void {
    this.elevationPeakDelta = delta;
  }

  /**
   * 処理名: 標高ブラシの影響度
   *
   * 処理概要:
   * 地形セル中心がブラシ内なら、平坦塗りは 1、グラデーションは中心からの距離に応じた 0〜1 を返す
   *
   * 実装理由:
   * 矩形・楕円の両ブラシで、セルごとの標高変化量を同じ式で求めるため
   * @param cellCenterX セル中心 X
   * @param cellCenterY セル中心 Y
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @returns 影響度（ブラシ外は 0）
   */
  private computeBrushFactor(cellCenterX: number, cellCenterY: number, wx: number, wy: number): number {
    if (this.elevationBrushShape === 'rect') {
      const bounds = this.getElevationRectGridBounds(wx, wy);
      const rx = Math.floor(cellCenterX / TERRAIN_CELL_METERS);
      const ry = Math.floor(cellCenterY / TERRAIN_CELL_METERS);
      if (rx < bounds.minRx || rx > bounds.maxRx || ry < bounds.minRy || ry > bounds.maxRy) return 0;
      if (this.elevationBrushFillMode === 'flat') return 1.0;
      const centerRx = (bounds.minRx + bounds.maxRx) * 0.5;
      const centerRy = (bounds.minRy + bounds.maxRy) * 0.5;
      const halfSpan = Math.max(0.5, this.elevationBrushGridCells * 0.5);
      const normDist = Math.max(Math.abs(rx - centerRx), Math.abs(ry - centerRy)) / halfSpan;
      return Math.max(0.15, Math.min(1.0, 1.0 - normDist));
    }
    const r = this.elevationBrushRadiusMeters;
    const dx = Math.abs(cellCenterX - wx);
    const dy = Math.abs(cellCenterY - wy);
    const normDist = Math.hypot(dx, dy) / r;
    if (normDist > 1.0) return 0;
    return this.elevationBrushFillMode === 'flat' ? 1.0 : 1.0 - normDist;
  }

  /**
   * 標高層: ブラシ範囲の標高を上げる（左ボタン）・下げる（右ボタン）
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param button 押されたボタン
   * @returns 適用した場合は true
   */
  applyElevationBrush(wx: number, wy: number, button: 'left' | 'right'): boolean {
    if (this.activeLayer !== 'elevation') return false;
    const sign = button === 'left' ? 1 : -1;
    return this.applyElevationBrushCells(wx, wy, (z, factor) => z + sign * this.elevationPeakDelta * factor);
  }

  /**
   * 標高層: ブラシ範囲の標高を一律に増減する
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param deltaZ 増減量 (m)
   * @returns 適用した場合は true
   */
  adjustElevationInBrush(wx: number, wy: number, deltaZ: number): boolean {
    if (this.activeLayer !== 'elevation') return false;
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
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));
    const nextCells = proj.terrainCells.map((c, idx) => {
      const rx = idx % cols;
      const ry = Math.floor(idx / cols);
      const cx = (rx + 0.5) * TERRAIN_CELL_METERS;
      const cy = (ry + 0.5) * TERRAIN_CELL_METERS;
      const factor = this.computeBrushFactor(cx, cy, wx, wy);
      if (factor <= 0) return c;
      return { ...c, z: Number(nextZ(c.z, factor).toFixed(2)) };
    });
    this.applyOrTransient(replaceFieldsCommand({ terrainCells: prevCells }, { terrainCells: nextCells }));
    return true;
  }

  /**
   * 指定座標を含む地形セルの標高（範囲外はクランプ）
   * @param wx ワールド X
   * @param wy ワールド Y
   * @returns 標高 (m)
   */
  getTerrainCellZAtWorld(wx: number, wy: number): number {
    const p = this.store.getProject();
    const cols = p.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rx = Math.max(0, Math.min(cols - 1, Math.floor(wx / TERRAIN_CELL_METERS)));
    const ry = Math.max(
      0,
      Math.min(p.spec.chunksY * TERRAIN_CELLS_PER_CHUNK - 1, Math.floor(wy / TERRAIN_CELL_METERS)),
    );
    return p.terrainCells[ry * cols + rx]?.z ?? 0;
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
