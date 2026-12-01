import {
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapProject,
  TERRAIN_CELLS_PER_CHUNK,
  type TerrainCell,
} from '../../domain/schema/mapSchema';
import { type CaseBuilder, radial } from '../road_patterns/roadPatternFixture';

/**
 * 標高（スロープ・崖）上の曲線道路・交差点パターンの比較用フィクスチャ
 *
 * 1 ケース = 1 チャンク（200m 四方）。注目点（交差点中心・カーブ頂点）はチャンク中心に置く。
 * チャンク中心は 25m 地形格子の格子点 (4,4) と一致する。
 * 地形は「格子点の標高 h(gi, gj)」で定義し、セル (i, j) の z = h(i, j)（セルの北西角）とする。
 * 既存マップ・エディタ既定と同じく slopeEast/slopeSouth は既定 true（崖ケースのみ false を含む）。
 */
export interface SlopePatternCase {
  /** ケース ID（ファイル名に使用） */
  id: string;
  /** 表示名 */
  title: string;
  /** 確認観点 */
  focus: string;
  /** 地形の説明 */
  terrain: string;
  /** 配置チャンク */
  cx: number;
  cy: number;
}

/** フィクスチャの横方向チャンク数（1 行 4 ケース） */
export const SLOPE_PATTERN_CHUNKS = 4;

/** 格子点の標高（チャンク中心からの格子オフセット dx, dy。1 = 25m） */
type HeightFn = (dx: number, dy: number) => number;
/** セルの境界フラグ（チャンク内セル番号 i, j） */
type FlagFn = (i: number, j: number) => { slopeEast: boolean; slopeSouth: boolean };

interface SlopeCaseDef {
  id: string;
  title: string;
  focus: string;
  terrain: string;
  height: HeightFn;
  flags?: FlagFn;
  build: (b: CaseBuilder) => void;
}

/**
 * x 方向の一様勾配（1 セルあたり step m）
 * @param step
 * @param base
 */
const rampX = (step: number, base = 6): HeightFn => (dx) => base + step * dx;
/**
 * y 方向の一様勾配
 * @param step
 * @param base
 */
const rampY = (step: number, base = 6): HeightFn => (_dx, dy) => base + step * dy;
/**
 * 斜め方向の一様勾配
 * @param step
 * @param base
 */
const rampDiag = (step: number, base = 6): HeightFn => (dx, dy) => base + (step * (dx + dy)) / 2;
/**
 * x=中心を頂とする尾根（y 方向に延びる）
 * @param top
 * @param step
 */
const ridgeAlongY = (top: number, step: number): HeightFn => (dx) => Math.max(0, top - step * Math.abs(dx));
/**
 * y=中心を頂とする尾根（x 方向に延びる）
 * @param top
 * @param step
 */
const ridgeAlongX = (top: number, step: number): HeightFn => (_dx, dy) => Math.max(0, top - step * Math.abs(dy));
/**
 * y=中心を底とする谷（x 方向に延びる）
 * @param step
 */
const valleyAlongX = (step: number): HeightFn => (_dx, dy) => step * Math.abs(dy);
/**
 * 1 格子点だけ持ち上げた突起（エディタで 1 タイルだけ標高を上げた状態）
 * @param h
 * @param px
 * @param py
 */
const singlePeak = (h: number, px = 0, py = 0): HeightFn => (dx, dy) => (dx === px && dy === py ? h : 0);
/**
 * ブラシで盛ったような丘（ガウス形、σ は格子単位）
 * @param h
 * @param sigma
 * @param ox
 * @param oy
 */
const hill =
  (h: number, sigma = 1.5, ox = 0, oy = 0): HeightFn =>
  (dx, dy) =>
    Math.round(h * Math.exp(-((dx - ox) ** 2 + (dy - oy) ** 2) / (2 * sigma * sigma)) * 100) / 100;
/**
 * 段丘（既存マップの 0 / 1.5 / 3m 段）。x≧edge 側が高い
 * @param h
 * @param edge
 */
const terrace = (h: number, edge = 0): HeightFn => (dx) => (dx >= edge ? h : 0);
/**
 * x=中心で 1 セル幅の崖（セル i=3 の東境界を非補間にする）
 * @param i
 */
const cliffAtCenterX: FlagFn = (i) => ({ slopeEast: i !== 3, slopeSouth: true });

const CASES: SlopeCaseDef[] = [
  {
    id: 'S01_straight_ramp_long',
    title: '直線・縦断勾配 6%',
    focus: '道路方向に一様な坂。平面なので破綻しないはずの基準ケース',
    terrain: 'x 方向 1.5m/セル',
    height: rampX(1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S02_straight_ramp_cross',
    title: '直線・横断勾配 6%',
    focus: '道路と直交する坂（横断方向の傾き）。平面なので基準ケース',
    terrain: 'y 方向 1.5m/セル',
    height: rampY(1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S03_straight_over_crest',
    title: '直線・峠越え（道路直交の尾根）',
    focus: '縦断方向の凸折れ目（セル境界）を道路が越える',
    terrain: 'x=中心を頂とする尾根 6m、両側 1.5m/セル',
    height: ridgeAlongY(6, 1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S04_straight_along_ridge',
    title: '直線・尾根筋（道路直下に尾根）',
    focus: '横断方向の凸折れ目が道路中心線の直下を通る（車道幅を 2 頂点で張るため弦が地形に潜る）',
    terrain: 'y=中心を頂とする尾根 6m、両側 1.5m/セル',
    height: ridgeAlongX(6, 1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S05_straight_terrace',
    title: '直線・段丘（0→1.5m）',
    focus: '既存マップに多い 0/1.5m 段のスロープを直線道路が上る',
    terrain: 'x≧中心が 1.5m（x=75〜100m で 0→1.5m のスロープ）',
    height: terrace(1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S06_straight_single_peak',
    title: '直線・1 タイル持ち上げ（3m）',
    focus: '1 タイルだけ標高を上げた四角錐状の突起を道路が通る（非平面セル）',
    terrain: '中心の格子点のみ 3m',
    height: singlePeak(3),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S07_straight_cliff',
    title: '直線・崖越え（3m 段差、非補間）',
    focus: '崖（slopeEast=false）を地上道路が横切る',
    terrain: 'x≧中心が 3m、x=中心で崖',
    height: terrace(3),
    flags: cliffAtCenterX,
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S08_straight_diag_hill',
    title: '斜め直線・丘越え（ブラシ丘 6m）',
    focus: 'エディタのブラシで盛った丘を斜めに越える（渋谷マップ相当の勾配）',
    terrain: '中心にガウス丘 6m（σ=1.5 セル）',
    height: hill(6),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [225, 45]),
  },
  {
    id: 'C01_spline_ramp',
    title: '緩やかなスプライン・縦断勾配 6%',
    focus: '曲線区間が一様な坂を上る（平面なので基準ケース）',
    terrain: 'x 方向 1.5m/セル',
    height: rampX(1.5),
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
    id: 'C02_spline90_hill',
    title: '急カーブ（約90°）・丘の中腹',
    focus: '曲線の内側と外側で標高が違う（横断方向の傾きが回転する）',
    terrain: 'ガウス丘 4.5m（中心 (+1,+1) セル）',
    height: hill(4.5, 1.5, 1, 1),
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
    id: 'C03_hairpin_steep',
    title: 'ヘアピン・急勾配 12%',
    focus: 'つづら折り（ヘアピン）を急斜面に置く。曲線外側の歩道・横断方向の傾き',
    terrain: 'y 方向 3m/セル',
    height: rampY(3, 12),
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
    id: 'C04_L_corner_terrace',
    title: '度数2の L 字・段丘の縁',
    focus: 'L 字の継ぎ目がスロープの折れ目（格子点）に乗る',
    terrain: 'x≧中心が 1.5m',
    height: terrace(1.5),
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
    id: 'J01_cross_ramp',
    title: '十字・縦断勾配 6%',
    focus: '平面の坂の上の交差点。横断歩道・停止線（水平な箱）の埋没',
    terrain: 'x 方向 1.5m/セル',
    height: rampX(1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270]),
  },
  {
    id: 'J02_cross_ramp_diag',
    title: '十字・斜め勾配',
    focus: '全枝が傾く平面の坂。交差点コアと枝の継ぎ目',
    terrain: '斜め方向（x+y）1.5m/セル',
    height: rampDiag(3, 12),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270]),
  },
  {
    id: 'J03_cross_single_peak',
    title: '十字・1 タイル持ち上げの頂点',
    focus: '交差点中心が四角錐の頂点。コアの三角形分割と地形の食い違い',
    terrain: '中心の格子点のみ 3m',
    height: singlePeak(3),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270]),
  },
  {
    id: 'J04_cross_ridge',
    title: '十字・尾根上（南北に尾根）',
    focus: '交差点を尾根が貫く（東西枝は峠越え、南北枝は尾根筋）',
    terrain: 'x=中心を頂とする尾根 4.5m',
    height: ridgeAlongY(4.5, 1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270]),
  },
  {
    id: 'J05_tee_valley',
    title: 'T字・谷底',
    focus: '谷筋（凹折れ目）上の T 字。地形が道路面より浮くか',
    terrain: 'y=中心を底とする谷 1.5m/セル',
    height: valleyAlongX(1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180]),
  },
  {
    id: 'J06_cross_cliff',
    title: '十字・崖上（3m 段差、非補間）',
    focus: '交差点の中心を崖が通る',
    terrain: 'x≧中心が 3m、x=中心で崖',
    height: terrace(3),
    flags: cliffAtCenterX,
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270]),
  },
  {
    id: 'J07_mixed_width_steep',
    title: '異幅十字・急勾配 12%',
    focus: '広幅（R4_6L_MED）×狭幅の交差点を急坂に置く。広い横断歩道の埋没',
    terrain: 'x 方向 3m/セル',
    height: rampX(3, 12),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 90, 180, 270], 70, ['R4_6L_MED', 'R1_2L', 'R4_6L_MED', 'R1_2L']),
  },
  {
    id: 'J08_curve_cross_hill',
    title: '曲線枝を含む十字・丘の中腹',
    focus: 'スプライン枝＋交差点を渋谷相当の丘（6m）の斜面に置く',
    terrain: 'ガウス丘 6m（中心 (+1,-1) セル）',
    height: hill(6, 1.5, 1, -1),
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
    id: 'J09_five_way_hilltop',
    title: '5叉路・丘の頂上',
    focus: '多枝交差点を丘の頂に置く（全枝が下り）',
    terrain: '中心にガウス丘 4.5m',
    height: hill(4.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [0, 72, 144, 216, 288]),
  },
  {
    id: 'J10_tee_terrace_edge',
    title: 'T字・段丘の縁（0→1.5m）',
    focus: '交差点がスロープ上端の折れ目に乗る（既存マップで頻出）',
    terrain: 'x≧中心が 1.5m',
    height: terrace(1.5),
    /**
     *
     * @param b
     */
    build: (b) => radial(b, [90, 180, 270]),
  },
  {
    id: 'S09_straight_cliff_diag',
    title: '斜め直線・崖越え（3m 段差、非補間）',
    focus: '斜めに崖を横切る道路。道路帯だけのスロープ化と、両脇の擁壁（階段状）',
    terrain: 'x≧中心が 3m、x=中心で崖',
    height: terrace(3),
    flags: cliffAtCenterX,
    /**
     * @param b ケースビルダー
     */
    build: (b) => radial(b, [225, 45]),
  },
  {
    id: 'S10_straight_cliff_steep',
    title: '直線・高い崖越え（6m 段差、非補間）',
    focus: '6m の崖をスロープ化すると勾配 24%（STEEP_CLIFF_RAMP）',
    terrain: 'x≧中心が 6m、x=中心で崖',
    height: terrace(6),
    flags: cliffAtCenterX,
    /**
     * @param b ケースビルダー
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'S11_mixed_flag_corner',
    title: '直線・崖とスロープが混在する角',
    focus: '南東だけ 3m。東西の境界は崖、南北の境界はスロープ（EC-ZN-05）。角を通る道路の密着と裂け目',
    terrain: '南東 4 分の 1 が 3m。x=中心（南側）は崖、y=中心（東側）はスロープ',
    /**
     * @param dx 格子 x
     * @param dy 格子 y
     * @returns 標高
     */
    height: (dx, dy) => (dx >= 0 && dy >= 0 ? 3 : 0),
    /**
     * @param i セル x
     * @param j セル y
     * @returns 境界フラグ
     */
    flags: (i, j) => ({ slopeEast: !(i === 3 && j >= 4), slopeSouth: true }),
    /**
     * @param b ケースビルダー
     */
    build: (b) => radial(b, [180, 0]),
  },
  {
    id: 'J11_cross_steep_hill',
    title: '十字・急な丘の中腹（12m）',
    focus: 'ねじれの大きいセル（渋谷マップ相当の急な丘）。地形メッシュの誤差と路面標示の密着',
    terrain: 'ガウス丘 12m（σ=1.2 セル、中心 (+1,0) セル）',
    height: hill(12, 1.2, 1, 0),
    /**
     * @param b ケースビルダー
     */
    build: (b) => radial(b, [0, 90, 180, 270]),
  },
];

/** ケース一覧（配置チャンク付き） */
export const SLOPE_PATTERN_CASES: SlopePatternCase[] = CASES.map((c, i) => ({
  id: c.id,
  title: c.title,
  focus: c.focus,
  terrain: c.terrain,
  cx: i % SLOPE_PATTERN_CHUNKS,
  cy: Math.floor(i / SLOPE_PATTERN_CHUNKS),
}));

/**
 * 全ケースを配置した MapProject を生成する（チャンクごとに地形が異なる）
 * @returns 比較用マッププロジェクト
 */
export function buildSlopePatternProject(): MapProject {
  const rows = Math.ceil(CASES.length / SLOPE_PATTERN_CHUNKS);
  const cols = SLOPE_PATTERN_CHUNKS * TERRAIN_CELLS_PER_CHUNK;
  const cellRows = rows * TERRAIN_CELLS_PER_CHUNK;
  const terrainCells: TerrainCell[] = Array.from({ length: cols * cellRows }, () => ({
    z: 0,
    slopeEast: true,
    slopeSouth: true,
  }));
  const nodes: MapNode[] = [];
  const edges: MapEdge[] = [];
  const half = TERRAIN_CELLS_PER_CHUNK / 2;

  CASES.forEach((def, idx) => {
    const meta = SLOPE_PATTERN_CASES[idx];
    for (let j = 0; j < TERRAIN_CELLS_PER_CHUNK; j++) {
      for (let i = 0; i < TERRAIN_CELLS_PER_CHUNK; i++) {
        const rx = meta.cx * TERRAIN_CELLS_PER_CHUNK + i;
        const ry = meta.cy * TERRAIN_CELLS_PER_CHUNK + j;
        terrainCells[ry * cols + rx] = {
          z: def.height(i - half, j - half),
          ...(def.flags ? def.flags(i, j) : { slopeEast: true, slopeSouth: true }),
        };
      }
    }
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
      // エディタと同じくノード標高は 0（路面標高は地形から解決される）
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
  });

  return {
    version: '3.0',
    id: 'slope_patterns',
    seed: 1,
    chunksX: SLOPE_PATTERN_CHUNKS,
    chunksY: rows,
    nodes,
    edges,
    zoningAreas: [],
    terrainCells,
    manualStamps: [],
    objects: [],
  };
}
