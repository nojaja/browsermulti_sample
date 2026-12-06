import { MAPS, type MapId } from './MapSpecs';
import {
  type BiomeId,
  type BiomeSpawnConfig,
  type ElevatedNetwork,
  MAP_TILE_SIZE_METERS,
  type MedianStyle,
  type RoadProfile,
  type SidewalkPattern,
  type TopologyAnchor,
  type TopologyData,
  type TopologyRoad,
  type TopologyZone,
} from './MapTypes';

/**
 * バイオームごとのデフォルト車両・NPC出現量設定 (MAPファイルで上書き可能)
 */
export const DEFAULT_BIOME_SPAWNS: Record<BiomeId, BiomeSpawnConfig> = {
  imperial_moat: {
    car_density: 500,
    ped_density: 450,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
    police_car_ratio: 150,
    police_ped_ratio: 130,
  },
  marunouchi_cbd: {
    car_density: 850,
    ped_density: 800,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
    good_car_ratio: 500,
    police_car_ratio: 120,
  },
  shibuya_neon: {
    car_density: 850,
    ped_density: 950,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
    hansya_car_ratio: 120,
    hansya_char_ratio: 140,
  },
  shinjuku_west: {
    car_density: 800,
    ped_density: 850,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
  },
  akiba_rail: {
    car_density: 650,
    ped_density: 850,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
  },
  bunkyo_hill: {
    car_density: 450,
    ped_density: 500,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
  },
  ueno_shitamachi: {
    car_density: 600,
    ped_density: 750,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
    mugger_ratio: 90,
    hansya_char_ratio: 150,
  },
  bay_warehouse: {
    car_density: 550,
    ped_density: 350,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
    bad_car_ratio: 550,
    hansya_car_ratio: 150,
  },
};

interface BiomeElevation {
  biome: BiomeId;
  elevation: 0 | 1 | 2;
}

interface RawEdge {
  id: string;
  from: TopologyAnchor;
  to: TopologyAnchor;
  score: number;
  isMidRing: boolean;
}

const TRAFFIC_DENSITY_BY_PROFILE: Record<RoadProfile, number> = {
  R4_6L_MED: 0.9,
  R3_4L_MED: 0.75,
  R2_4L: 0.6,
  R1_2L: 0.35,
  R1_1L: 0.25,
};

/**
 * 渋谷マップバイオーム決定
 *
 * 正規化座標から渋谷エリアのバイオームと標高レベルを決定する。
 * 渋谷マップ固有の地形・市街地ゾーニングを宣言的に定義するため。
 * @param nx 正規化 X 座標（0..1）
 * @param ny 正規化 Y 座標（0..1）
 * @returns バイオーム ID と標高レベル
 */
function determineShibuyaBiome(nx: number, ny: number): BiomeElevation {
  if (nx < 0.35 && ny > 0.55) return { biome: 'bunkyo_hill', elevation: 2 };
  if (nx > 0.7 && ny < 0.35) return { biome: 'marunouchi_cbd', elevation: 1 };
  return { biome: 'shibuya_neon', elevation: 1 };
}

/**
 * 新宿マップバイオーム決定
 *
 * 正規化座標から新宿エリアのバイオームと標高レベルを決定する。
 * 新宿西口高層街区と周辺丘陵・繁華街の区分を表現するため。
 * @param nx 正規化 X 座標（0..1）
 * @param ny 正規化 Y 座標（0..1）
 * @returns バイオーム ID と標高レベル
 */
function determineShinjukuBiome(nx: number, ny: number): BiomeElevation {
  if (nx < 0.45) return { biome: 'shinjuku_west', elevation: 2 };
  if (ny < 0.4) return { biome: 'bunkyo_hill', elevation: 2 };
  return { biome: 'shibuya_neon', elevation: 1 };
}

/**
 * 東京マップバイオーム決定
 *
 * 正規化座標から東京駅・皇居周辺エリアのバイオームと標高レベルを決定する。
 * 皇居お堀・丸の内ビジネス街・秋葉原・湾岸倉庫の配置を再現するため。
 * @param nx 正規化 X 座標（0..1）
 * @param ny 正規化 Y 座標（0..1）
 * @returns バイオーム ID と標高レベル
 */
function determineTokyoBiome(nx: number, ny: number): BiomeElevation {
  if (nx >= 0.32 && nx <= 0.62 && ny >= 0.32 && ny <= 0.68) {
    return { biome: 'imperial_moat', elevation: 0 };
  }
  if (nx > 0.62) {
    return ny < 0.5 ? { biome: 'akiba_rail', elevation: 1 } : { biome: 'bay_warehouse', elevation: 0 };
  }
  if (nx < 0.32 && ny < 0.5) return { biome: 'bunkyo_hill', elevation: 2 };
  return { biome: 'marunouchi_cbd', elevation: 1 };
}

/**
 * テストレイヤーマップバイオーム決定
 *
 * 正規化座標からテスト用マップのバイオームと標高レベルを決定する。
 * 高低差や各バイオームの描画・接続挙動を検証するテスト配置のため。
 * @param nx 正規化 X 座標（0..1）
 * @param ny 正規化 Y 座標（0..1）
 * @returns バイオーム ID と標高レベル
 */
function determineTestLayersBiome(nx: number, ny: number): BiomeElevation {
  if (nx < 0.45 && ny < 0.45) return { biome: 'bay_warehouse', elevation: 0 };
  if (nx < 0.55 && ny >= 0.45) return { biome: 'akiba_rail', elevation: 1 };
  if (nx >= 0.55 && ny < 0.5) return { biome: 'bunkyo_hill', elevation: 2 };
  return { biome: 'marunouchi_cbd', elevation: 2 };
}

/**
 * 山手線西側バイオーム決定
 *
 * 山手線フルマップの西側領域におけるバイオームと標高レベルを決定する。
 * 渋谷の谷地形や新宿・文京の高台など東西分割で可読性を保つため。
 * @param nx 正規化 X 座標（0..1）
 * @param ny 正規化 Y 座標（0..1）
 * @returns バイオーム ID と標高レベル
 */
function determineYamanoteWestBiome(nx: number, ny: number): BiomeElevation {
  if (ny >= 0.58) {
    const inValley = nx >= 0.16 && nx <= 0.34 && ny >= 0.68 && ny <= 0.82;
    return { biome: 'shibuya_neon', elevation: inValley ? 1 : 2 };
  }
  if (ny >= 0.28) {
    return { biome: 'shinjuku_west', elevation: 2 };
  }
  return { biome: 'bunkyo_hill', elevation: 2 };
}

/**
 * 山手線東側バイオーム決定
 *
 * 山手線フルマップの東側領域におけるバイオームと標高レベルを決定する。
 * 皇居・丸の内・湾岸・秋葉原・上野など東側の都市圏配置を再現するため。
 * @param nx 正規化 X 座標（0..1）
 * @param ny 正規化 Y 座標（0..1）
 * @returns バイオーム ID と標高レベル
 */
function determineYamanoteEastBiome(nx: number, ny: number): BiomeElevation {
  if (nx >= 0.48 && nx <= 0.68 && ny >= 0.44 && ny <= 0.58) {
    return { biome: 'imperial_moat', elevation: 0 };
  }
  if (nx >= 0.68 && ny >= 0.42 && ny <= 0.62) {
    return { biome: 'marunouchi_cbd', elevation: 1 };
  }
  if (nx >= 0.58 && ny >= 0.68) {
    return { biome: 'bay_warehouse', elevation: 0 };
  }
  if (nx >= 0.65 && ny >= 0.24 && ny < 0.44) {
    return { biome: 'akiba_rail', elevation: 1 };
  }
  if (nx >= 0.6 && ny < 0.24) {
    return { biome: 'ueno_shitamachi', elevation: 1 };
  }
  return { biome: 'bunkyo_hill', elevation: 2 };
}

/**
 * 山手線フルマップバイオーム決定
 *
 * 正規化 X 座標の東西境界に応じて山手線西側または東側のバイオーム判定へ振り分ける。
 * 大規模マップのバイオーム判定ロジックを東西で整理して保守性を高めるため。
 * @param nx 正規化 X 座標（0..1）
 * @param ny 正規化 Y 座標（0..1）
 * @returns バイオーム ID と標高レベル
 */
function determineYamanoteBiome(nx: number, ny: number): BiomeElevation {
  return nx < 0.45 ? determineYamanoteWestBiome(nx, ny) : determineYamanoteEastBiome(nx, ny);
}

const BIOME_RESOLVERS: Record<MapId, (nx: number, ny: number) => BiomeElevation> = {
  shibuya: determineShibuyaBiome,
  shinjuku: determineShinjukuBiome,
  tokyo: determineTokyoBiome,
  test_layers: determineTestLayersBiome,
  yamanote_full: determineYamanoteBiome,
};

/**
 * バイオーム・標高決定
 * @param mapId マップID
 * @param nx 正規化X座標（0..1）
 * @param ny 正規化Y座標（0..1）
 * @returns バイオームIDと標高レベル
 * @description マップIDごとの地域定義に基づき、指定座標のバイオームと標高を返す。
 */
function determineBiome(mapId: MapId, nx: number, ny: number): BiomeElevation {
  const resolver = BIOME_RESOLVERS[mapId] ?? determineYamanoteBiome;
  return resolver(nx, ny);
}

/**
 * 歩道パターン選択
 * @param biome バイオームID
 * @param profile 道路プロファイル
 * @param edgeIndex エッジ連番
 * @returns 左右歩道パターン
 * @description バイオーム特性と道路幅員に応じて歩道左右の装飾パターンを決定する。
 */
function pickSidewalks(
  biome: BiomeId,
  profile: RoadProfile,
  edgeIndex: number,
): { left: SidewalkPattern; right: SidewalkPattern } {
  const fixedMap: Partial<Record<BiomeId, { left: SidewalkPattern; right: SidewalkPattern }>> = {
    imperial_moat: { left: 'S5_WATERFRONT', right: 'S2_BOULEVARD' },
    marunouchi_cbd: { left: 'S2_BOULEVARD', right: 'S2_BOULEVARD' },
  };
  if (fixedMap[biome]) return fixedMap[biome];

  if (biome === 'bay_warehouse') {
    return {
      left: edgeIndex % 2 === 0 ? 'S5_WATERFRONT' : 'S1_STANDARD',
      right: 'S1_STANDARD',
    };
  }
  const pairByBiome: Partial<Record<BiomeId, [SidewalkPattern, SidewalkPattern, SidewalkPattern, SidewalkPattern]>> = {
    shibuya_neon: ['S1_STANDARD', 'S3_COMMERCIAL', 'S3_COMMERCIAL', 'S1_STANDARD'],
    shinjuku_west: ['S1_STANDARD', 'S3_COMMERCIAL', 'S3_COMMERCIAL', 'S1_STANDARD'],
    akiba_rail: ['S4_ARCADE', 'S1_STANDARD', 'S3_COMMERCIAL', 'S4_ARCADE'],
    ueno_shitamachi: ['S4_ARCADE', 'S1_STANDARD', 'S3_COMMERCIAL', 'S4_ARCADE'],
  };
  const pair = pairByBiome[biome];
  if (pair) {
    return profile === 'R1_2L' ? { left: pair[0], right: pair[1] } : { left: pair[2], right: pair[3] };
  }
  const isBoulevard = profile === 'R3_4L_MED' || profile === 'R4_6L_MED';
  return { left: isBoulevard ? 'S2_BOULEVARD' : 'S1_STANDARD', right: 'S1_STANDARD' };
}

/**
 * グリッド配置パラメータ解決
 * @param mapId マップID
 * @param width マップ幅（タイル）
 * @param hasCircularTrain 環状線有無
 * @returns 外周マージンと交差点ピッチ
 * @description マップ種別に応じたアンカー生成用の余白と格子間隔を返す。
 */
function resolveGridParams(mapId: MapId, width: number, hasCircularTrain: boolean): { margin: number; pitch: number } {
  if (mapId === 'test_layers') {
    return { margin: 10, pitch: 18 };
  }
  return {
    margin: hasCircularTrain ? 14 : 8,
    pitch: width >= 256 ? 24 : 20,
  };
}

/**
 * トポロジーアンカー格子生成
 * @param mapId マップID
 * @param width マップ幅（タイル）
 * @param height マップ高さ（タイル）
 * @param xs X座標リスト
 * @param ys Y座標リスト
 * @returns アンカー配列・ID格子・IDマップ
 * @description 格子座標ごとにバイオーム・標高・信号有無を持つアンカーを生成する。
 */
function buildTopologyAnchors(
  mapId: MapId,
  width: number,
  height: number,
  xs: number[],
  ys: number[],
): {
  anchors: TopologyAnchor[];
  anchorGrid: string[][];
  anchorMap: Map<string, TopologyAnchor>;
} {
  const anchors: TopologyAnchor[] = [];
  const anchorGrid: string[][] = [];
  const anchorMap = new Map<string, TopologyAnchor>();

  for (let r = 0; r < ys.length; r++) {
    const rowIds: string[] = [];
    for (let c = 0; c < xs.length; c++) {
      const gx = xs[c];
      const gy = ys[r];
      const { biome, elevation } = determineBiome(mapId, gx / width, gy / height);
      const id = `node_${c}_${r}`;
      const anchor: TopologyAnchor = {
        id,
        name: `${biome}_${c}_${r}`,
        gridPos: { x: gx, y: gy },
        elevation,
        biome,
        hasTrafficLight: (c + r) % 2 === 0,
      };
      anchors.push(anchor);
      anchorMap.set(id, anchor);
      rowIds.push(id);
    }
    anchorGrid.push(rowIds);
  }

  return { anchors, anchorGrid, anchorMap };
}

/**
 * 生道路エッジ生成
 *
 * 幹線軸・中心距離・座標周期から重要度スコアを算出し、生道路エッジを構築する。
 * 後のパーセンタイル基準で道路幅員を割り当てるための重み付けを行う目的。
 * @param id エッジ識別子
 * @param from 始点アンカー
 * @param to 終点アンカー
 * @param isMainAxis 主要幹線軸上にあるか
 * @param distCenter グリッド中心からのマンハッタン距離
 * @param primaryCoord 主軸の格子インデックス
 * @param isMidRing 中間環状ライン上のエッジか
 * @returns スコア付きの生道路エッジ
 */
function buildRawEdge(
  id: string,
  from: TopologyAnchor,
  to: TopologyAnchor,
  isMainAxis: boolean,
  distCenter: number,
  primaryCoord: number,
  isMidRing: boolean,
): RawEdge {
  const score = (isMainAxis ? 10 : 0) + Math.max(0, 10 - distCenter) + (primaryCoord % 3 === 0 ? 3 : 0);
  return { id, from, to, score, isMidRing };
}

/**
 * 格子隣接エッジ追加
 * @param rawEdges 出力先エッジ配列
 * @param edgeId エッジID
 * @param from 始点アンカー
 * @param toId 終点アンカーID
 * @param isMain 幹線道路フラグ
 * @param distCenter 中心からの距離
 * @param lineIndex 行または列のインデックス
 * @param isRing 環状道路フラグ
 * @param anchorMap アンカーIDマップ
 */
function pushGridNeighborEdge(
  rawEdges: RawEdge[],
  edgeId: string,
  from: TopologyAnchor,
  toId: string,
  isMain: boolean,
  distCenter: number,
  lineIndex: number,
  isRing: boolean,
  anchorMap: Map<string, TopologyAnchor>,
): void {
  const to = anchorMap.get(toId);
  if (to) {
    rawEdges.push(buildRawEdge(edgeId, from, to, isMain, distCenter, lineIndex, isRing));
  }
}

/**
 * 格子セル隣接エッジ追加
 * @param rawEdges 出力先エッジ配列
 * @param r 行インデックス
 * @param c 列インデックス
 * @param xs X座標リスト
 * @param ys Y座標リスト
 * @param midR 中央行インデックス
 * @param midC 中央列インデックス
 * @param anchorGrid アンカーID格子
 * @param anchorMap アンカーIDマップ
 */
function collectCellRawEdges(
  rawEdges: RawEdge[],
  r: number,
  c: number,
  xs: number[],
  ys: number[],
  midR: number,
  midC: number,
  anchorGrid: string[][],
  anchorMap: Map<string, TopologyAnchor>,
): void {
  const from = anchorMap.get(anchorGrid[r][c]);
  if (!from) return;
  const distCenter = Math.abs(r - midR) + Math.abs(c - midC);

  if (c + 1 < xs.length) {
    pushGridNeighborEdge(
      rawEdges,
      `road_h_${c}_${r}`,
      from,
      anchorGrid[r][c + 1],
      r === midR || r === 1 || r === ys.length - 2,
      distCenter,
      r,
      r === 1 || r === ys.length - 2,
      anchorMap,
    );
  }

  if (r + 1 < ys.length) {
    pushGridNeighborEdge(
      rawEdges,
      `road_v_${c}_${r}`,
      from,
      anchorGrid[r + 1][c],
      c === midC || c === 1 || c === xs.length - 2,
      distCenter,
      c,
      c === 1 || c === xs.length - 2,
      anchorMap,
    );
  }
}

/**
 * 道路エッジ候補収集
 * @param xs X座標リスト
 * @param ys Y座標リスト
 * @param anchorGrid アンカーID格子
 * @param anchorMap アンカーIDマップ
 * @returns スコア付き生エッジ配列
 * @description 隣接するアンカー間の東西・南北エッジを収集し、幹線重要度スコアを算出する。
 */
function collectRawTopologyEdges(
  xs: number[],
  ys: number[],
  anchorGrid: string[][],
  anchorMap: Map<string, TopologyAnchor>,
): RawEdge[] {
  const rawEdges: RawEdge[] = [];
  const midC = Math.floor(xs.length / 2);
  const midR = Math.floor(ys.length / 2);

  for (let r = 0; r < ys.length; r++) {
    for (let c = 0; c < xs.length; c++) {
      collectCellRawEdges(rawEdges, r, c, xs, ys, midR, midC, anchorGrid, anchorMap);
    }
  }
  return rawEdges;
}

/**
 * 中央分離帯スタイル決定
 * @param edge 生エッジ
 * @param profile 道路プロファイル
 * @param index エッジ連番
 * @returns 中央分離帯スタイル
 * @description 複数車線分離帯付き道路に対し、バイオームや環状線位置に応じた分離帯スタイルを返す。
 */
function resolveMedianStyle(edge: RawEdge, profile: RoadProfile, index: number): MedianStyle {
  if (profile !== 'R3_4L_MED' && profile !== 'R4_6L_MED') {
    return 'none';
  }
  if (edge.from.biome === 'imperial_moat' || edge.from.biome === 'marunouchi_cbd') {
    return 'planted_trees';
  }
  if (edge.isMidRing && profile === 'R4_6L_MED') {
    return 'expressway_pillars';
  }
  return index % 2 === 0 ? 'guardrail_lights' : 'planted_trees';
}

/**
 * 単一トポロジー道路構築
 * @param edge 生エッジ
 * @param profile 割り当て済み道路プロファイル
 * @param index エッジ連番
 * @returns TopologyRoad オブジェクト
 * @description プロファイル・分離帯・歩道・交通密度を設定した道路定義を生成する。
 */
function buildTopologyRoad(edge: RawEdge, profile: RoadProfile, index: number): TopologyRoad {
  const medianStyle = resolveMedianStyle(edge, profile, index);
  const { left, right } = pickSidewalks(edge.from.biome, profile, index);
  return {
    id: edge.id,
    from: edge.from.id,
    to: edge.to.id,
    roadProfile: profile,
    medianStyle,
    sidewalkLeft: left,
    sidewalkRight: right,
    elevation: edge.from.elevation,
    overheadStructure: medianStyle === 'expressway_pillars' ? 'shuto_expwy_z3' : undefined,
    trafficDensity: TRAFFIC_DENSITY_BY_PROFILE[profile],
    routingStyle: 'orthogonal_auto',
  };
}

/**
 * パーセンタイル基準道路プロファイル割当
 *
 * 生道路エッジをスコア降順にソートし、上位割合に応じて道路プロファイルを割り当てる。
 * マップサイズに依存せず幹線道路と生活道路のバランスを一定に保つため。
 * @param rawEdges 生道路エッジ配列
 * @returns エッジ ID から道路プロファイルへのマップ
 */
function assignRoadProfilesByPercentile(rawEdges: RawEdge[]): Map<string, RoadProfile> {
  const sorted = [...rawEdges].sort((a, b) => b.score - a.score);
  const profileById = new Map<string, RoadProfile>();
  const total = Math.max(1, sorted.length);
  sorted.forEach((e, rank) => {
    const ratio = rank / total;
    let profile: RoadProfile = 'R1_2L';
    if (ratio < 0.08) profile = 'R4_6L_MED';
    else if (ratio < 0.26) profile = 'R3_4L_MED';
    else if (ratio < 0.54) profile = 'R2_4L';
    profileById.set(e.id, profile);
  });
  return profileById;
}

/**
 * 軸座標リスト生成
 *
 * 外周マージンから上限手前まで指定ピッチ間隔で格子座標を生成する。
 * X/Y 両軸のアンカー配置座標計算を共通化するため。
 * @param margin 外周マージン（タイル数）
 * @param limit 軸の最大長（タイル数）
 * @param pitch 交差点間隔（タイル数）
 * @returns 格子座標配列
 */
function buildAxisCoords(margin: number, limit: number, pitch: number): number[] {
  const coords: number[] = [];
  for (let v = margin; v <= limit - margin - 4; v += pitch) {
    coords.push(v);
  }
  return coords;
}

/**
 * 高架ネットワーク構築
 *
 * マップ種別と環状線の有無に応じて、JR 山手線・中央線や首都高などの高架路線を定義する。
 * 立体交差と都市交通のランドマークをトポロジーデータとして表現するため。
 * @param mapId マップ識別子
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @param hasCircularTrain 環状鉄道路線を含むか
 * @returns 高架ネットワーク定義配列
 */
function buildElevatedNetworks(
  mapId: MapId,
  width: number,
  height: number,
  hasCircularTrain: boolean,
): ElevatedNetwork[] {
  if (hasCircularTrain) {
    const railMargin = 3;
    const chuoY = Math.floor(height * 0.44);
    const c1L = Math.floor(width * 0.25);
    const c1R = Math.floor(width * 0.78);
    const c1T = Math.floor(height * 0.32);
    const c1B = Math.floor(height * 0.68);
    return [
      {
        id: 'jr_yamanote_loop',
        type: 'railway_loop',
        elevationOffset: 2,
        isOuterBoundary: true,
        waypoints: [
          [railMargin, railMargin],
          [width - 1 - railMargin, railMargin],
          [width - 1 - railMargin, height - 1 - railMargin],
          [railMargin, height - 1 - railMargin],
        ],
      },
      {
        id: 'jr_chuo_line',
        type: 'railway_line',
        elevationOffset: 2,
        waypoints: [
          [railMargin + 4, chuoY],
          [Math.floor(width * 0.5), chuoY],
          [width - railMargin - 5, chuoY],
        ],
      },
      {
        id: 'shuto_c1_loop',
        type: 'expressway_2l',
        elevationOffset: 2,
        waypoints: [
          [c1L, c1T],
          [c1R, c1T],
          [c1R, c1B],
          [c1L, c1B],
          [c1L, c1T],
        ],
        rampNodes: ['kasumigaseki_ramp', 'shibuya_ramp', 'ginza_ramp'],
      },
    ];
  }
  if (mapId === 'shibuya' || mapId === 'shinjuku') {
    return [
      {
        id: 'shuto_local_line',
        type: 'expressway_2l',
        elevationOffset: 2,
        waypoints: [
          [4, Math.floor(height * 0.35)],
          [width - 5, Math.floor(height * 0.35)],
        ],
      },
    ];
  }
  return [];
}

/**
 * トポロジーゾーン構築
 *
 * マップ種別に応じて皇居お堀などの特殊ポリゴンゾーン定義を生成する。
 * 道路グリッドとは独立した広域の地形・景観エリアを指定するため。
 * @param mapId マップ識別子
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @returns トポロジーゾーン配列
 */
function buildTopologyZones(mapId: MapId, width: number, height: number): TopologyZone[] {
  if (mapId !== 'tokyo' && mapId !== 'yamanote_full') return [];
  const isFull = mapId === 'yamanote_full';
  const x1 = Math.floor(width * (isFull ? 0.48 : 0.35));
  const x2 = Math.floor(width * (isFull ? 0.68 : 0.62));
  const y1 = Math.floor(height * (isFull ? 0.44 : 0.34));
  const y2 = Math.floor(height * (isFull ? 0.58 : 0.66));
  return [
    {
      id: 'imperial_palace',
      biome: 'imperial_moat',
      baseElevation: 0,
      polygon: [
        [x1, y1],
        [x2, y1],
        [x2, y2],
        [x1, y2],
      ],
    },
  ];
}

/**
 * デフォルトトポロジー生成
 *
 * マップ ID に応じた Layer 1 トポロジーデータ (tokyo_topology.json 互換) を生成する。
 * 外部アセットが存在しない場合やビルド時のベースラインとして標準都市構造を供給するため。
 * @param mapId マップ識別子
 * @returns 生成されたトポロジーデータ
 */
export function generateDefaultTopology(mapId: MapId): TopologyData {
  const spec = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const { width, height, hasCircularTrain } = spec;
  const tileMeters = MAP_TILE_SIZE_METERS;
  const { margin, pitch } = resolveGridParams(mapId, width, hasCircularTrain);

  const xs = buildAxisCoords(margin, width, pitch);
  const ys = buildAxisCoords(margin, height, pitch);

  const { anchors, anchorGrid, anchorMap } = buildTopologyAnchors(mapId, width, height, xs, ys);
  const rawEdges = collectRawTopologyEdges(xs, ys, anchorGrid, anchorMap);
  const profileById = assignRoadProfilesByPercentile(rawEdges);

  const roads: TopologyRoad[] = rawEdges.map((e, i) => buildTopologyRoad(e, profileById.get(e.id) ?? 'R1_2L', i));
  const elevatedNetworks = buildElevatedNetworks(mapId, width, height, hasCircularTrain);
  const zones = buildTopologyZones(mapId, width, height);

  const biomeSpawns: Record<BiomeId, BiomeSpawnConfig> = {
    imperial_moat: { ...DEFAULT_BIOME_SPAWNS.imperial_moat },
    marunouchi_cbd: { ...DEFAULT_BIOME_SPAWNS.marunouchi_cbd },
    shibuya_neon: { ...DEFAULT_BIOME_SPAWNS.shibuya_neon },
    shinjuku_west: { ...DEFAULT_BIOME_SPAWNS.shinjuku_west },
    akiba_rail: { ...DEFAULT_BIOME_SPAWNS.akiba_rail },
    bunkyo_hill: { ...DEFAULT_BIOME_SPAWNS.bunkyo_hill },
    ueno_shitamachi: { ...DEFAULT_BIOME_SPAWNS.ueno_shitamachi },
    bay_warehouse: { ...DEFAULT_BIOME_SPAWNS.bay_warehouse },
  };

  return {
    version: '2.0',
    gridSize: { width, height },
    chunkSize: 16,
    tileMeters,
    anchors,
    roads,
    elevatedNetworks,
    zones,
    biomeSpawns,
  };
}
