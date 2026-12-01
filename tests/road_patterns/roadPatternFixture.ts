import {
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapProject,
  type RoadProfileId,
  TERRAIN_CELLS_PER_CHUNK,
} from '../../domain/schema/mapSchema';
import { splitEdgesAtCrossings } from '../../domain/road/graphNormalize';

/**
 * 曲線道路・交差点パターンの比較用フィクスチャ
 *
 * 1 ケース = 1 チャンク（200m 四方）に配置し、注目点（交差点中心・カーブ頂点）を必ずチャンク中心に置く。
 * 実ゲームプレビューの BroadcastChannel 連携（focusCx/focusCy → チャンク中心へフォーカス）だけで
 * 本体コードに手を入れずに「標準」カメラで撮影できるようにするため。
 */
export interface RoadPatternCase {
  /** ケース ID（ファイル名に使用） */
  id: string;
  /** 表示名 */
  title: string;
  /** 確認観点 */
  focus: string;
  /** 配置チャンク */
  cx: number;
  cy: number;
}

/** フィクスチャの横方向チャンク数（1 行 4 ケース） */
export const ROAD_PATTERN_CHUNKS = 4;

export interface CaseBuilder {
  node(id: string, dx: number, dy: number): void;
  edge(id: string, from: string, to: string, opts?: Partial<MapEdge>): void;
  /** チャンク中心からの相対座標をワールド座標へ変換する */
  at(dx: number, dy: number): [number, number];
}

interface CaseDef {
  id: string;
  title: string;
  focus: string;
  build: (b: CaseBuilder) => void;
  /** エディタのエッジ確定時と同じグラフ正規化（交点ノード挿入）を適用する */
  editorNormalize?: boolean;
}

/**
 * 中心から角度 deg（0=東, 90=南）方向へ len 進んだ相対座標
 * @param deg
 * @param len
 */
export function polar(deg: number, len: number): [number, number] {
  const r = (deg * Math.PI) / 180;
  return [Math.round(Math.cos(r) * len * 10) / 10, Math.round(Math.sin(r) * len * 10) / 10];
}

/**
 * 中心ノードから放射状に直線アームを張る
 * @param b
 * @param angles
 * @param len
 * @param profiles
 */
export function radial(b: CaseBuilder, angles: number[], len = 70, profiles?: RoadProfileId[]): void {
  b.node('c', 0, 0);
  angles.forEach((deg, i) => {
    const [x, y] = polar(deg, len);
    b.node(`a${i}`, x, y);
    b.edge(`e${i}`, 'c', `a${i}`, profiles ? { roadProfile: profiles[i] } : {});
  });
}

const CASES: CaseDef[] = [
  {
    id: 'X01_cross',
    title: '直線十字（R2_4L×4）',
    focus: '基本の4枝交差点。歩道・車線・横断歩道の重なり',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270]),
  },
  {
    id: 'X02_tee',
    title: 'T字（R2_4L×3）',
    focus: '3枝交差点のコア形状と、突き当たり側の歩道',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180]),
  },
  {
    id: 'X03_acute_y',
    title: '鋭角Y字（25°）',
    focus: '狭角の2枝が重なる区間の破綻（ACUTE_INTERSECTION）',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0, 25]),
  },
  {
    id: 'X04_five_way',
    title: '5叉路（72°間隔）',
    focus: '多枝交差点のコア多角形',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 72, 144, 216, 288]),
  },
  {
    id: 'X05_mixed_width',
    title: '異幅十字（R4_6L_MED×R1_2L）',
    focus: '幅の違う道路同士。狭い側のコア・停止線位置',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270], 70, ['R4_6L_MED', 'R1_2L', 'R4_6L_MED', 'R1_2L']),
  },
  {
    id: 'X06_skew_60',
    title: '斜め交差（60°/120°）',
    focus: '直交しない4枝交差点の口元と横断歩道の向き',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 60, 180, 240]),
  },
  {
    id: 'C01_gentle_spline',
    title: '緩やかなスプライン単独',
    focus: '曲線区間の外側の隙間・内側の重なり（セグメント継ぎ目）',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('w', -70, 20);
      b.node('e', 70, 20);
      b.edge('s', 'w', 'e', { geometryType: 'spline', controlPoints: [b.at(0, -20)] });
    },
  },
  {
    id: 'C02_sharp_spline_90',
    title: '急カーブ（約90°スプライン）',
    focus: '曲率半径が道路幅に近い曲線の内側の折り返し',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('s', -56, 19);
      b.node('n', 19, -56);
      b.edge('s1', 's', 'n', { geometryType: 'spline', controlPoints: [b.at(19, 19)] });
    },
  },
  {
    id: 'C03_hairpin_spline',
    title: 'ヘアピン（約150°スプライン）',
    focus: '極端な曲率での自己交差・SHARP_CURVE 警告',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('l', -20, 50);
      b.node('r', 20, 50);
      b.edge('h', 'l', 'r', { geometryType: 'spline', controlPoints: [b.at(0, -50)] });
    },
  },
  {
    id: 'C04_polyline_corner',
    title: '折れ線（制御点で45°屈曲）',
    focus: 'line + controlPoints の角でのマイター欠け',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('w', -70, 0);
      b.node('ne', 50, -50);
      b.edge('p', 'w', 'ne', { controlPoints: [b.at(0, 0)] });
    },
  },
  {
    id: 'C05_degree2_corner_90',
    title: '度数2ノードでのL字（直線×2）',
    focus: '2エッジがノードで90°折れる継ぎ目（コア未生成）',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('c', 0, 0);
      b.node('w', -70, 0);
      b.node('n', 0, -70);
      b.edge('e0', 'w', 'c');
      b.edge('e1', 'c', 'n');
    },
  },
  {
    id: 'C06_degree2_s_curve',
    title: '度数2ノードでのS字（スプライン×2）',
    focus: '接線連続な2スプラインの継ぎ目',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('c', 0, 0);
      b.node('w', -70, 30);
      b.node('e', 70, -30);
      b.edge('s0', 'w', 'c', { geometryType: 'spline', controlPoints: [b.at(-30, 30)] });
      b.edge('s1', 'c', 'e', { geometryType: 'spline', controlPoints: [b.at(30, -30)] });
    },
  },
  {
    id: 'C07_curve_into_cross',
    title: '曲線枝を含む十字',
    focus: 'スプライン枝の接線方向と交差点コア（弦方向）のずれ',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('c', 0, 0);
      b.node('e', 70, 0);
      b.node('w', -70, 0);
      b.node('n', 55, -65);
      b.node('s', -55, 65);
      b.edge('ee', 'c', 'e');
      b.edge('ew', 'c', 'w');
      b.edge('en', 'c', 'n', { geometryType: 'spline', controlPoints: [b.at(0, -55)] });
      b.edge('es', 'c', 's', { geometryType: 'spline', controlPoints: [b.at(0, 55)] });
    },
  },
  {
    id: 'C08_curved_tee',
    title: '曲線同士のT字',
    focus: '全枝がスプラインの3枝交差点',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('c', 0, 0);
      b.node('a', -60, 45);
      b.node('d', 60, 45);
      b.node('n', 30, -65);
      b.edge('ea', 'c', 'a', { geometryType: 'spline', controlPoints: [b.at(-40, 0)] });
      b.edge('ed', 'c', 'd', { geometryType: 'spline', controlPoints: [b.at(40, 0)] });
      b.edge('en', 'c', 'n', { geometryType: 'spline', controlPoints: [b.at(0, -40)] });
    },
  },
  {
    id: 'X07_unnoded_crossing',
    title: 'ノード無しの平面交差',
    focus: '交差点ノードを置かずにエッジ同士が交差（自動交差点化の有無）。修正後はエディタ確定時と同じ正規化を適用',
    editorNormalize: true,
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('w', -70, 0);
      b.node('e', 70, 0);
      b.node('n', 0, -70);
      b.node('s', 0, 70);
      b.edge('h', 'w', 'e');
      b.edge('v', 'n', 's');
    },
  },
  {
    id: 'X08_close_dogleg',
    title: '近接T字2連（20m間隔のクランク）',
    focus: '短いエッジで隣接する交差点同士の干渉',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('l', -10, 0);
      b.node('r', 10, 0);
      b.node('w', -70, 0);
      b.node('e', 70, 0);
      b.node('n', -10, -70);
      b.node('s', 10, 70);
      b.edge('ew', 'w', 'l');
      b.edge('mid', 'l', 'r');
      b.edge('ee', 'r', 'e');
      b.edge('en', 'l', 'n');
      b.edge('es', 'r', 's');
    },
  },
  {
    id: 'X09_shallow_narrow',
    title: '浅角度の分岐（R4_6L_MED 本線 × R1_2L 20°）',
    focus: '車線数の少ない側を手前でL字に曲げて十分な交差角で接続するか',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0, -20], 70, ['R4_6L_MED', 'R4_6L_MED', 'R1_2L']),
  },
  {
    id: 'X10_midblock_crossing',
    title: '単路の度数2ノード（歩行者横断）',
    focus: '直線上の度数2ノードを小交差点（歩行者横断信号・横断歩道）として扱うか',
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'C09_waypoint_bend',
    title: '経由点（_wp_）での45°屈曲',
    focus: '変換由来の経由点は横断歩道を出さず滑らかに曲がるか',
    /**
     *
     * @param b
     */
    build: (b) => {
      b.node('n_wp_1', 0, 0);
      b.node('w', -70, 0);
      b.node('ne', 50, -50);
      b.edge('e0', 'w', 'n_wp_1');
      b.edge('e1', 'n_wp_1', 'ne');
    },
  },
];

/** ケース一覧（配置チャンク付き） */
export const ROAD_PATTERN_CASES: RoadPatternCase[] = CASES.map((c, i) => ({
  id: c.id,
  title: c.title,
  focus: c.focus,
  cx: i % ROAD_PATTERN_CHUNKS,
  cy: Math.floor(i / ROAD_PATTERN_CHUNKS),
}));

/**
 * 全ケースを配置した平坦地形の MapProject を生成する
 * @returns 比較用マッププロジェクト
 */
export function buildRoadPatternProject(): MapProject {
  const nodes: MapNode[] = [];
  const edges: MapEdge[] = [];
  CASES.forEach((def, i) => {
    const meta = ROAD_PATTERN_CASES[i];
    const nodeStart = nodes.length;
    const edgeStart = edges.length;
    const ox = meta.cx * CHUNK_METERS + CHUNK_METERS / 2;
    const oy = meta.cy * CHUNK_METERS + CHUNK_METERS / 2;
    /**
     *
     * @param id
     */
    const pid = (id: string) => `${def.id}__${id}`;
    def.build({
      /**
       *
       * @param dx
       * @param dy
       */
      at: (dx, dy) => [ox + dx, oy + dy],
      /**
       *
       * @param id
       * @param dx
       * @param dy
       */
      node: (id, dx, dy) => nodes.push({ id: pid(id), x: ox + dx, y: oy + dy, z: 0, hasTrafficLight: false }),
      /**
       *
       * @param id
       * @param from
       * @param to
       * @param opts
       */
      edge: (id, from, to, opts = {}) =>
        edges.push({
          id: pid(id),
          kind: 'road',
          from: pid(from),
          to: pid(to),
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: opts.roadProfile === 'R4_6L_MED' ? 'planted_trees' : 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
          ...opts,
        }),
    });
    if (def.editorNormalize) {
      const out = splitEdgesAtCrossings({ nodes: nodes.slice(nodeStart), edges: edges.slice(edgeStart) });
      nodes.splice(nodeStart, nodes.length - nodeStart, ...out.nodes);
      edges.splice(edgeStart, edges.length - edgeStart, ...out.edges);
    }
  });

  const rows = Math.ceil(CASES.length / ROAD_PATTERN_CHUNKS);
  const cols = ROAD_PATTERN_CHUNKS * TERRAIN_CELLS_PER_CHUNK;
  const cellRows = rows * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    id: 'road_patterns',
    seed: 1,
    chunksX: ROAD_PATTERN_CHUNKS,
    chunksY: rows,
    nodes,
    edges,
    zoningAreas: [],
    terrainCells: Array.from({ length: cols * cellRows }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    manualStamps: [],
    objects: [],
  };
}

/**
 * ケースに属するノード・エッジを抽出する
 * @param project フィクスチャプロジェクト
 * @param caseId ケース ID
 * @returns ケース内のノードとエッジ
 */
export function pickCase(project: MapProject, caseId: string): { nodes: MapNode[]; edges: MapEdge[] } {
  const prefix = `${caseId}__`;
  return {
    nodes: project.nodes.filter((n) => n.id.startsWith(prefix)),
    edges: project.edges.filter((e) => e.id.startsWith(prefix)),
  };
}
