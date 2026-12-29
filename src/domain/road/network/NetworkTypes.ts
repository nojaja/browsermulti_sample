/**
 * 道路網の形状データと、組み立て中に使う出力先・寸法
 */
import { RAIL_TRACK_SPACING } from '../../rail/railLines';
import type { MapEdge, RetainingWallDescriptor } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { type Vec2, offsetPolyline } from '../centerline';
import type { DeckFittings } from '../deckFittings';
import type { ExpresswaySign } from '../expressway';
import type { DeckRef } from '../expresswayPillars';
import { ROAD_LANE_COUNT } from '../profiles';
import type { JunctionKind } from '../roadLayout';
import type { EdgeMarkingMeshes } from '../roadMarkings';
import type { ViaductBarrierSegment, ViaductDeckOutline, ViaductPillarBox } from '../viaductStructure';
import type { WallGuardrail } from './WallGuardrails';

export interface ProceduralRoadMeshData {
  layer1RoadVertices: Float32Array;
  /** 車道メッシュに含まれる道床の頂点配列の区間（開始位置、終了位置の組） */
  railBedRanges?: readonly [number, number][];
  layer1SidewalkVertices: Float32Array;
  /** 車道・歩道の三角形ごとに、地上の道路の路面なら 1（急斜面で地形から高く離れても高架とみなさない） */
  layer1RoadOnGround: Uint8Array;
  layer1SidewalkOnGround: Uint8Array;
  layer2LineVertices: Float32Array;
  /** 鉄道の枕木メッシュ頂点 */
  railSleeperVertices?: Float32Array;
  /** 鉄道の2本のレールメッシュ頂点 */
  railTrackVertices?: Float32Array;
  /** X-Ray透過時も橋脚位置を示すプレイヤー高さ付近の断面キャップ頂点 */
  viaductPillarCapVertices?: Float32Array;
  /** 地形に密着させた路面標示メッシュ（terrain_elevation_and_road_draping_spec §7） */
  layer3DecalVertices: Float32Array;
  /** 東京らしい白い路面標示（止まれ・矢印・菱形・ゼブラ。visual_update_daytime_tokyo_spec §4.2） */
  layer3MarkingVertices: Float32Array;
  /** 路面の色付き層（黒ずみ・マンホール・バス専用レーン。同 §4.4） */
  layer3TintVertices: Float32Array;
  /** 色付き層の頂点ごとの線形 RGB */
  layer3TintColors: Float32Array;
  /** 中央分離帯の植栽帯（同 §4.3） */
  medianPlanterVertices: Float32Array;
  /** 植栽帯の頂点ごとの線形 RGB */
  medianPlanterColors: Float32Array;
  /** 高架橋・取付道路の床版側面/裏面・壁高欄・橋脚メッシュ */
  viaductStructureVertices: Float32Array;
  viaductBarriers: ViaductBarrierSegment[];
  viaductPillars: ViaductPillarBox[];
  /** 高架・取付道路の床版の外形（visual_update_daytime_tokyo_spec §7.5） */
  viaductDecks: ViaductDeckOutline[];
  layer3DecalPlacements: Array<{ kind: string; x: number; y: number; z: number; angle: number; width?: number }>;
  intersectionCores: Array<{ nodeId: string; polygon: Array<[number, number]> }>;
  junctions: Array<{
    nodeId: string;
    kind: JunctionKind;
    arms: Array<{ edgeId: string; trim: number; angle: number; bent: boolean }>;
  }>;
  /** 道路横断面水平化により外縁と地形の間に生じたギャップを埋める擁壁 */
  retainingWalls: RetainingWallDescriptor[];
  /** 段差 65cm 未満の外縁から地面へなじませる斜面（terrain_elevation_and_road_draping §6.5） */
  roadsideSlopeVertices: Float32Array;
  /** 段差 65cm 以上の擁壁の上の白いガードレールと、その当たり判定（同 §6.6） */
  wallGuardrails: WallGuardrail[];
  guardrailBarriers: ViaductBarrierSegment[];
  /** 川の護岸の当たり判定（描画は viaductStructureVertices に含む。river_and_bridge §5） */
  riverBankWalls?: RetainingWallDescriptor[];
  /** 高速道路の標識（road_geometry_and_junction §9.7） */
  expresswaySigns?: ExpresswaySign[];
  /** 高架道路の防音壁と照明柱（無ければ省略。同 §9.8） */
  deckFittings?: DeckFittings;
  warnings: Array<{ code: string; nodeId?: string; edgeId?: string; x: number; y: number }>;
}

export type Decal = ProceduralRoadMeshData['layer3DecalPlacements'][number];

/** 道路の外縁の 1 区間 */
export interface RoadOutline {
  p0: Vec2;
  p1: Vec2;
  /** 外縁の上面の高さ */
  z0: number;
  z1: number;
  /** 道路の外が p0→p1 の左（法線 (-dy, dx) の側）なら 1、右なら -1 */
  side: 1 | -1;
}

/** 層の高さ（road_geometry_and_junction_spec §3） */
export const ROAD_SURFACE_OFFSET = 0.05;

export const SIDEWALK_SURFACE_OFFSET = 0.12;

export const LINE_SURFACE_OFFSET = 0.15;

export { MEDIAN_PROFILES } from '../roadLanes';

/** 地形の参照情報（省略時は平坦＝ノード標高補間） */
export interface TerrainRef {
  /** 高速道路の線の ID → 床版（上段の橋脚が下段をよけるための参照） */
  expresswayDecks?: ReadonlyMap<string, DeckRef>;
  /** 地形表面（地上の層はこれに密着させる。terrain_elevation_and_road_draping_spec §6） */
  surface?: TerrainSurface;
  /** 川底の標高（川の外は null。川が無ければ省略。river_and_bridge §4） */
  riverBedAt?: (x: number, y: number) => number | null;
  /** 縦断をならす高架（無ければ省略。road_geometry_and_junction §9.6） */
  deck?: DeckProfile;
}

/** 縦断をならす高架の情報 */
export interface DeckProfile {
  /** ならす高架がつながるノード */
  nodeIds: ReadonlySet<string>;
  /** 高架の高さの基準にする、ならした地面の標高 */
  groundAt: (p: Vec2) => number;
  /** 取付道路の地上側の口元（取付道路のエッジ ID → 口元。交差点が無ければ含めない） */
  landings: ReadonlyMap<string, RampLanding>;
}

/** 取付道路が地上の交差点に着く口元 */
export interface RampLanding {
  mouth: Vec2;
  halfWidth: number;
  /** 交差点の路面標高 */
  level: GroundNodeLevel;
}

/**
 * 中心線と逆向きに進んだオフセット点を直前の点に留める（急カーブ内側の折り返し防止）
 * @param center 中心線
 * @param edge オフセット線
 * @returns 補正後のオフセット線
 */
export function holdBackwards(center: Vec2[], edge: Vec2[]): Vec2[] {
  const out = edge.map((p): Vec2 => [p[0], p[1]]);
  for (let i = 1; i < out.length; i++) {
    const dx = out[i][0] - out[i - 1][0];
    const dy = out[i][1] - out[i - 1][1];
    const cx = center[i][0] - center[i - 1][0];
    const cy = center[i][1] - center[i - 1][1];
    if (dx * cx + dy * cy < 0) out[i] = out[i - 1];
  }
  return out;
}

/** 三角形頂点を [x, 高さ, y] で積むバッファ */
export class TriangleSink {
  readonly data: number[] = [];
  /** 三角形ごとに、地上の道路の路面なら 1（markOnGround を呼んだ所まで） */
  readonly onGround: number[] = [];

  /**
   * 前回の呼び出しより後に積んだ三角形が、地上の道路の路面かを記録する
   * @param isOnGround 三角形の重心 → 地上の道路の路面か
   */
  markOnGround(isOnGround: (x: number, y: number) => boolean): void {
    const { data, onGround } = this;
    for (let i = onGround.length * 9; i < data.length; i += 9) {
      const x = (data[i] + data[i + 3] + data[i + 6]) / 3;
      const y = (data[i + 2] + data[i + 5] + data[i + 8]) / 3;
      onGround.push(isOnGround(x, y) ? 1 : 0);
    }
  }

  /**
   * 三角形を 1 枚追加する
   * @param a 頂点 A
   * @param b 頂点 B
   * @param c 頂点 C
   * @param z 各頂点の高さ [A, B, C]
   */
  tri(a: Vec2, b: Vec2, c: Vec2, z: [number, number, number]): void {
    this.data.push(a[0], z[0], a[1], b[0], z[1], b[1], c[0], z[2], c[1]);
  }

  /**
   * 中心線の左右オフセット o0〜o1 の間を連続帯で埋める（§3）
   * @param pts 中心線
   * @param o0 一方の境界のオフセット
   * @param o1 他方の境界のオフセット
   * @param zOffset 路面からの高さ
   * @param z 境界点 p（中心線の i 番目に対応）の路面標高
   */
  ribbon(pts: Vec2[], o0: number, o1: number, zOffset: number, z: (p: Vec2, i: number) => number): void {
    if (pts.length < 2) return;
    const l = holdBackwards(pts, offsetPolyline(pts, o0));
    const r = holdBackwards(pts, offsetPolyline(pts, o1));
    for (let i = 0; i < pts.length - 1; i++) {
      const zl0 = z(l[i], i) + zOffset;
      const zl1 = z(l[i + 1], i + 1) + zOffset;
      const zr0 = z(r[i], i) + zOffset;
      const zr1 = z(r[i + 1], i + 1) + zOffset;
      this.tri(l[i], r[i], l[i + 1], [zl0, zr0, zl1]);
      this.tri(r[i], r[i + 1], l[i + 1], [zr0, zr1, zl1]);
    }
  }
}

/** メッシュ出力先 */
export interface Sinks {
  road: TriangleSink;
  sidewalk: TriangleSink;
  lines: TriangleSink;
  decals: TriangleSink;
  markings: EdgeMarkingMeshes;
  railBedRanges: [number, number][];
  railSleepers: TriangleSink;
  railTracks: TriangleSink;
  viaductVerts: number[];
  viaductBarriers: ViaductBarrierSegment[];
  viaductPillars: ViaductPillarBox[];
  viaductDecks: ViaductDeckOutline[];
  retainingWalls: RetainingWallDescriptor[];
  /** 地上の道路の外縁（すべての路面を積んだ後で、斜面と擁壁にする） */
  outlines: RoadOutline[];
}

/**
 * 空のメッシュ出力先を作る
 * @returns 出力先
 */
export function createSinks(): Sinks {
  return {
    road: new TriangleSink(),
    sidewalk: new TriangleSink(),
    lines: new TriangleSink(),
    decals: new TriangleSink(),
    markings: { white: [], tintVertices: [], tintColors: [], planterVertices: [], planterColors: [] },
    railBedRanges: [],
    railSleepers: new TriangleSink(),
    railTracks: new TriangleSink(),
    viaductVerts: [],
    viaductBarriers: [],
    viaductPillars: [],
    viaductDecks: [],
    retainingWalls: [],
    outlines: [],
  };
}

/**
 * 鉄道エッジの車線プロファイルに応じた道床半幅を算出する
 * @param roadProfile 道路/線路プロファイル
 * @returns 道床半幅 (m)
 */
export function computeRailBallastHalfWidth(roadProfile: MapEdge['roadProfile']): number {
  return ROAD_LANE_COUNT[roadProfile] * RAIL_TRACK_SPACING * 0.5 + 0.4;
}

/** 地上交差点の路面標高モデル */
export interface GroundNodeLevel {
  /** 任意XY座標における交差点路面標高を返す */
  zAt: (p: Vec2) => number;
}

/** 枝の中心線標高参照情報 */
export type EdgeCenterlineEntry = { pts: Vec2[]; centerZs: number[]; surfaceAt?: (p: Vec2) => number };
