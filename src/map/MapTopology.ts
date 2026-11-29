import { PLAYER_CONFIG } from '../game/constants';
import { MAPS, MapId } from './MapSpecs';
import {
  BiomeId,
  BiomeSpawnConfig,
  ElevatedNetwork,
  MedianStyle,
  RoadProfile,
  SidewalkPattern,
  TopologyAnchor,
  TopologyData,
  TopologyRoad,
  TopologyZone,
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
    gang_car_ratio: 120,
    gang_char_ratio: 140,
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
    gang_char_ratio: 150,
  },
  bay_warehouse: {
    car_density: 550,
    ped_density: 350,
    car_multiplier: 1.0,
    ped_multiplier: 1.0,
    bad_car_ratio: 550,
    gang_car_ratio: 150,
  },
};

function determineBiome(
  mapId: MapId,
  nx: number, // 0..1
  ny: number  // 0..1
): { biome: BiomeId; elevation: 0 | 1 | 2 } {
  if (mapId === 'shibuya') {
    if (nx < 0.35 && ny > 0.55) return { biome: 'bunkyo_hill', elevation: 2 };
    if (nx > 0.7 && ny < 0.35) return { biome: 'marunouchi_cbd', elevation: 1 };
    return { biome: 'shibuya_neon', elevation: 1 };
  }
  if (mapId === 'shinjuku') {
    if (nx < 0.45) return { biome: 'shinjuku_west', elevation: 2 };
    if (ny < 0.4) return { biome: 'bunkyo_hill', elevation: 2 };
    return { biome: 'shibuya_neon', elevation: 1 };
  }
  if (mapId === 'tokyo') {
    if (nx >= 0.32 && nx <= 0.62 && ny >= 0.32 && ny <= 0.68) {
      return { biome: 'imperial_moat', elevation: 0 };
    }
    if (nx > 0.62 && ny < 0.5) return { biome: 'akiba_rail', elevation: 1 };
    if (nx > 0.62 && ny >= 0.5) return { biome: 'bay_warehouse', elevation: 0 };
    if (nx < 0.32 && ny < 0.5) return { biome: 'bunkyo_hill', elevation: 2 };
    return { biome: 'marunouchi_cbd', elevation: 1 };
  }
  if (mapId === 'test_layers') {
    if (nx < 0.45 && ny < 0.45) return { biome: 'bay_warehouse', elevation: 0 };
    if (nx < 0.55 && ny >= 0.45) return { biome: 'akiba_rail', elevation: 1 };
    if (nx >= 0.55 && ny < 0.5) return { biome: 'bunkyo_hill', elevation: 2 };
    return { biome: 'marunouchi_cbd', elevation: 2 };
  }

  // yamanote_full: 山手線内 8 バイオーム配置
  if (nx >= 0.48 && nx <= 0.68 && ny >= 0.44 && ny <= 0.58) {
    return { biome: 'imperial_moat', elevation: 0 };
  }
  if (nx >= 0.68 && ny >= 0.42 && ny <= 0.62) {
    return { biome: 'marunouchi_cbd', elevation: 1 };
  }
  if (nx >= 0.58 && ny >= 0.68) {
    return { biome: 'bay_warehouse', elevation: 0 };
  }
  if (nx < 0.45 && ny >= 0.58) {
    // 渋谷谷底 (elevation 1) と周辺台地 (elevation 2)
    const inValley = nx >= 0.16 && nx <= 0.34 && ny >= 0.68 && ny <= 0.82;
    return { biome: 'shibuya_neon', elevation: inValley ? 1 : 2 };
  }
  if (nx < 0.45 && ny >= 0.28 && ny < 0.58) {
    return { biome: 'shinjuku_west', elevation: 2 };
  }
  if (nx >= 0.65 && ny >= 0.24 && ny < 0.44) {
    return { biome: 'akiba_rail', elevation: 1 };
  }
  if (nx >= 0.60 && ny < 0.24) {
    return { biome: 'ueno_shitamachi', elevation: 1 };
  }
  return { biome: 'bunkyo_hill', elevation: 2 };
}

function pickSidewalks(
  biome: BiomeId,
  profile: RoadProfile,
  edgeIndex: number
): { left: SidewalkPattern; right: SidewalkPattern } {
  if (biome === 'imperial_moat') {
    return { left: 'S5_WATERFRONT', right: 'S2_BOULEVARD' };
  }
  if (biome === 'bay_warehouse') {
    return {
      left: edgeIndex % 2 === 0 ? 'S5_WATERFRONT' : 'S1_STANDARD',
      right: 'S1_STANDARD',
    };
  }
  if (biome === 'marunouchi_cbd') {
    return { left: 'S2_BOULEVARD', right: 'S2_BOULEVARD' };
  }
  if (biome === 'shibuya_neon' || biome === 'shinjuku_west') {
    if (profile === 'R1_2L') {
      return { left: 'S1_STANDARD', right: 'S3_COMMERCIAL' };
    }
    return { left: 'S3_COMMERCIAL', right: 'S1_STANDARD' };
  }
  if (biome === 'akiba_rail' || biome === 'ueno_shitamachi') {
    if (profile === 'R1_2L') {
      return { left: 'S4_ARCADE', right: 'S1_STANDARD' };
    }
    return { left: 'S3_COMMERCIAL', right: 'S4_ARCADE' };
  }
  return {
    left: profile === 'R3_4L_MED' || profile === 'R4_6L_MED' ? 'S2_BOULEVARD' : 'S1_STANDARD',
    right: 'S1_STANDARD',
  };
}

/**
 * マップIDに応じた Layer 1 トポロジーデータ (tokyo_topology.json 互換) を生成する
 */
export function generateDefaultTopology(mapId: MapId): TopologyData {
  const spec = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const { width, height, hasCircularTrain } = spec;
  const tileMeters = PLAYER_CONFIG.tileSizeMeters;

  const margin = mapId === 'test_layers' ? 10 : hasCircularTrain ? 14 : 8;
  const pitch = mapId === 'test_layers' ? 18 : width >= 256 ? 24 : 20;

  const xs: number[] = [];
  for (let x = margin; x <= width - margin - 4; x += pitch) {
    xs.push(x);
  }
  const ys: number[] = [];
  for (let y = margin; y <= height - margin - 4; y += pitch) {
    ys.push(y);
  }

  const anchors: TopologyAnchor[] = [];
  const anchorGrid: string[][] = [];

  for (let r = 0; r < ys.length; r++) {
    const rowIds: string[] = [];
    for (let c = 0; c < xs.length; c++) {
      const gx = xs[c];
      const gy = ys[r];
      const nx = gx / width;
      const ny = gy / height;
      const { biome, elevation } = determineBiome(mapId, nx, ny);
      const id = `node_${c}_${r}`;
      const isMajor = (c + r) % 2 === 0;
      anchors.push({
        id,
        name: `${biome}_${c}_${r}`,
        gridPos: { x: gx, y: gy },
        elevation,
        biome,
        hasTrafficLight: isMajor,
      });
      rowIds.push(id);
    }
    anchorGrid.push(rowIds);
  }

  // エッジ候補を収集し、重要度スコアを算出してパーセンタイルで道路プロファイルを割り当てる
  interface RawEdge {
    id: string;
    from: TopologyAnchor;
    to: TopologyAnchor;
    score: number;
    isMidRing: boolean;
  }

  const anchorMap = new Map<string, TopologyAnchor>();
  for (const a of anchors) anchorMap.set(a.id, a);

  const rawEdges: RawEdge[] = [];
  const midC = Math.floor(xs.length / 2);
  const midR = Math.floor(ys.length / 2);

  for (let r = 0; r < ys.length; r++) {
    for (let c = 0; c < xs.length; c++) {
      const from = anchorMap.get(anchorGrid[r][c])!;
      if (c + 1 < xs.length) {
        const to = anchorMap.get(anchorGrid[r][c + 1])!;
        const isMainAxis = r === midR || r === 1 || r === ys.length - 2;
        const distCenter = Math.abs(r - midR) + Math.abs(c - midC);
        const score = (isMainAxis ? 10 : 0) + Math.max(0, 10 - distCenter) + (r % 3 === 0 ? 3 : 0);
        rawEdges.push({
          id: `road_h_${c}_${r}`,
          from,
          to,
          score,
          isMidRing: r === 1 || r === ys.length - 2,
        });
      }
      if (r + 1 < ys.length) {
        const to = anchorMap.get(anchorGrid[r + 1][c])!;
        const isMainAxis = c === midC || c === 1 || c === xs.length - 2;
        const distCenter = Math.abs(r - midR) + Math.abs(c - midC);
        const score = (isMainAxis ? 10 : 0) + Math.max(0, 10 - distCenter) + (c % 3 === 0 ? 3 : 0);
        rawEdges.push({
          id: `road_v_${c}_${r}`,
          from,
          to,
          score,
          isMidRing: c === 1 || c === xs.length - 2,
        });
      }
    }
  }

  // スコア降順ソートしてパーセンタイル割当 (R4: 8%, R3: 18%, R2: 28%, R1: 46%)
  const sorted = [...rawEdges].sort((a, b) => b.score - a.score);
  const profileById = new Map<string, RoadProfile>();
  const total = sorted.length;
  sorted.forEach((e, rank) => {
    const ratio = rank / Math.max(1, total);
    let profile: RoadProfile = 'R1_2L';
    if (ratio < 0.08) profile = 'R4_6L_MED';
    else if (ratio < 0.26) profile = 'R3_4L_MED';
    else if (ratio < 0.54) profile = 'R2_4L';
    profileById.set(e.id, profile);
  });

  const roads: TopologyRoad[] = rawEdges.map((e, i) => {
    const profile = profileById.get(e.id) ?? 'R1_2L';
    const hasMed = profile === 'R3_4L_MED' || profile === 'R4_6L_MED';
    let medianStyle: MedianStyle = 'none';
    if (hasMed) {
      if (e.from.biome === 'imperial_moat' || e.from.biome === 'marunouchi_cbd') {
        medianStyle = 'planted_trees';
      } else if (e.isMidRing && profile === 'R4_6L_MED') {
        medianStyle = 'expressway_pillars';
      } else {
        medianStyle = i % 2 === 0 ? 'guardrail_lights' : 'planted_trees';
      }
    }
    const { left, right } = pickSidewalks(e.from.biome, profile, i);
    return {
      id: e.id,
      from: e.from.id,
      to: e.to.id,
      roadProfile: profile,
      medianStyle,
      sidewalkLeft: left,
      sidewalkRight: right,
      elevation: e.from.elevation,
      overheadStructure: medianStyle === 'expressway_pillars' ? 'shuto_expwy_z3' : undefined,
      trafficDensity: profile === 'R4_6L_MED' ? 0.9 : profile === 'R3_4L_MED' ? 0.75 : profile === 'R2_4L' ? 0.6 : 0.35,
      routingStyle: 'orthogonal_auto',
    };
  });

  const elevatedNetworks: ElevatedNetwork[] = [];
  if (hasCircularTrain) {
    const railMargin = 3;
    elevatedNetworks.push({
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
    });
    // 中央線東西貫通高架
    const chuoY = Math.floor(height * 0.44);
    elevatedNetworks.push({
      id: 'jr_chuo_line',
      type: 'railway_line',
      elevationOffset: 2,
      waypoints: [
        [railMargin + 4, chuoY],
        [Math.floor(width * 0.5), chuoY],
        [width - railMargin - 5, chuoY],
      ],
    });
    // 首都高 C1 環状線
    const c1L = Math.floor(width * 0.25);
    const c1R = Math.floor(width * 0.78);
    const c1T = Math.floor(height * 0.32);
    const c1B = Math.floor(height * 0.68);
    elevatedNetworks.push({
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
    });
  } else if (mapId === 'shibuya' || mapId === 'shinjuku') {
    elevatedNetworks.push({
      id: 'shuto_local_line',
      type: 'expressway_2l',
      elevationOffset: 2,
      waypoints: [
        [4, Math.floor(height * 0.35)],
        [width - 5, Math.floor(height * 0.35)],
      ],
    });
  }

  const zones: TopologyZone[] = [];
  if (mapId === 'tokyo' || mapId === 'yamanote_full') {
    const x1 = Math.floor(width * (mapId === 'yamanote_full' ? 0.48 : 0.35));
    const x2 = Math.floor(width * (mapId === 'yamanote_full' ? 0.68 : 0.62));
    const y1 = Math.floor(height * (mapId === 'yamanote_full' ? 0.44 : 0.34));
    const y2 = Math.floor(height * (mapId === 'yamanote_full' ? 0.58 : 0.66));
    zones.push({
      id: 'imperial_palace',
      biome: 'imperial_moat',
      baseElevation: 0,
      polygon: [
        [x1, y1],
        [x2, y1],
        [x2, y2],
        [x1, y2],
      ],
    });
  }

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
