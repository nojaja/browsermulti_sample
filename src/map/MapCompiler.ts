import { WeaponId } from '../game/constants';
import { MAPS, MapId } from './MapSpecs';
import { DEFAULT_BIOME_SPAWNS } from './MapTopology';
import {
  BIOME_INDEX,
  BIOME_LIST,
  BiomeId,
  BiomeSpawnConfig,
  BlockArchetype,
  BlockOverrides,
  CityMapData,
  FacilityZone,
  GangZone,
  ManualPatches,
  MapBlockInfo,
  MapZone,
  MEDIAN_STYLE_CODE,
  PickupSpawn,
  Point2D,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  ROAD_PROFILE_WIDTH,
  RoadProfile,
  SIDEWALK_STYLE_CODE,
  SIDEWALK_WIDTH,
  TileType,
  TopologyAnchor,
  TopologyData,
  TrafficLightZone,
  TrainStationZones,
} from './MapTypes';

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BIOME_PREFERRED_ARCHETYPES: Record<BiomeId, BlockArchetype[]> = {
  imperial_moat: ['park_moat', 'courtyard'],
  marunouchi_cbd: ['courtyard', 'tower_deck', 'station_plaza'],
  shibuya_neon: ['dense_alley', 'station_plaza', 'parking_lot'],
  shinjuku_west: ['tower_deck', 'parking_lot', 'courtyard'],
  akiba_rail: ['dense_alley', 'rooftop_cluster', 'parking_lot'],
  bunkyo_hill: ['courtyard', 'park_moat', 'rooftop_cluster'],
  ueno_shitamachi: ['dense_alley', 'park_moat', 'rooftop_cluster'],
  bay_warehouse: ['pier_warehouse', 'parking_lot', 'courtyard'],
};

const BIOME_HEIGHT_RANGE: Record<BiomeId, [number, number]> = {
  imperial_moat: [0, 2],
  marunouchi_cbd: [6, 8],
  shibuya_neon: [4, 7],
  shinjuku_west: [7, 8],
  akiba_rail: [3, 6],
  bunkyo_hill: [2, 5],
  ueno_shitamachi: [2, 4],
  bay_warehouse: [2, 5],
};

function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * 道路セグメントのラスタライズと左右歩道・中央分離帯・矢印・アーケード屋根の生成
 */
function rasterizeRoadSegment(
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  roadWidth: number,
  medianCode: number,
  swLeftWidth: number,
  swLeftCode: number,
  swRightWidth: number,
  swRightCode: number,
  coreStartHalf: number,
  coreEndHalf: number,
  tiles: Uint8Array,
  heights: Uint8Array,
  sidewalkStyles: Uint8Array,
  medianTiles: Uint8Array,
  elevatedTiles: Uint8Array,
  elevatedHeights: Uint8Array,
  roadArrows: Uint8Array
): void {
  const idx = (tx: number, ty: number) => ty * width + tx;
  const inBounds = (tx: number, ty: number) => tx >= 0 && ty >= 0 && tx < width && ty < height;

  const isHorizontal = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  const halfNeg = Math.floor(roadWidth / 2);
  const halfPos = roadWidth - 1 - halfNeg;
  const hasMedian = (roadWidth === 5 || roadWidth === 7) && medianCode > 0;
  const setback = 2;

  if (isHorizontal) {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const dir = x1 >= x0 ? 1 : -1;
    for (let tx = minX; tx <= maxX; tx++) {
      // 歩道 (上側 = left if dir>0, 下側 = right if dir>0)
      const topSwW = dir > 0 ? swLeftWidth : swRightWidth;
      const topSwCode = dir > 0 ? swLeftCode : swRightCode;
      const botSwW = dir > 0 ? swRightWidth : swLeftWidth;
      const botSwCode = dir > 0 ? swRightCode : swLeftCode;

      for (let s = 1; s <= topSwW; s++) {
        const ty = y0 - halfNeg - s;
        if (inBounds(tx, ty) && tiles[idx(tx, ty)] !== TileType.ROAD) {
          tiles[idx(tx, ty)] = TileType.SIDEWALK;
          heights[idx(tx, ty)] = 0;
          sidewalkStyles[idx(tx, ty)] = topSwCode;
          if (topSwCode === SIDEWALK_STYLE_CODE.S4_ARCADE) {
            elevatedTiles[idx(tx, ty)] = 3;
            elevatedHeights[idx(tx, ty)] = 2;
          }
        }
      }
      for (let s = 1; s <= botSwW; s++) {
        const ty = y0 + halfPos + s;
        if (inBounds(tx, ty) && tiles[idx(tx, ty)] !== TileType.ROAD) {
          tiles[idx(tx, ty)] = TileType.SIDEWALK;
          heights[idx(tx, ty)] = 0;
          sidewalkStyles[idx(tx, ty)] = botSwCode;
          if (botSwCode === SIDEWALK_STYLE_CODE.S4_ARCADE) {
            elevatedTiles[idx(tx, ty)] = 3;
            elevatedHeights[idx(tx, ty)] = 2;
          }
        }
      }

      const distStart = Math.abs(tx - x0);
      const distEnd = Math.abs(tx - x1);
      const allowMedian =
        hasMedian && distStart > coreStartHalf + setback && distEnd > coreEndHalf + setback;

      for (let dy = -halfNeg; dy <= halfPos; dy++) {
        const ty = y0 + dy;
        if (!inBounds(tx, ty)) continue;
        const i = idx(tx, ty);
        tiles[i] = TileType.ROAD;
        heights[i] = 0;
        if (hasMedian && dy === 0) {
          if (allowMedian) {
            medianTiles[i] = medianCode;
          }
        } else if (dy < 0) {
          // 北側車線 (左側通行: 東向き = RIGHT)
          roadArrows[i] |= ROAD_ARROW_RIGHT;
        } else {
          // 南側車線 (左側通行: 西向き = LEFT)
          roadArrows[i] |= ROAD_ARROW_LEFT;
        }
      }
    }
  } else {
    const minY = Math.min(y0, y1);
    const maxY = Math.max(y0, y1);
    const dir = y1 >= y0 ? 1 : -1;
    for (let ty = minY; ty <= maxY; ty++) {
      const leftSwW = dir > 0 ? swRightWidth : swLeftWidth;
      const leftSwCode = dir > 0 ? swRightCode : swLeftCode;
      const rightSwW = dir > 0 ? swLeftWidth : swRightWidth;
      const rightSwCode = dir > 0 ? swLeftCode : swRightCode;

      for (let s = 1; s <= leftSwW; s++) {
        const tx = x0 - halfNeg - s;
        if (inBounds(tx, ty) && tiles[idx(tx, ty)] !== TileType.ROAD) {
          tiles[idx(tx, ty)] = TileType.SIDEWALK;
          heights[idx(tx, ty)] = 0;
          sidewalkStyles[idx(tx, ty)] = leftSwCode;
          if (leftSwCode === SIDEWALK_STYLE_CODE.S4_ARCADE) {
            elevatedTiles[idx(tx, ty)] = 3;
            elevatedHeights[idx(tx, ty)] = 2;
          }
        }
      }
      for (let s = 1; s <= rightSwW; s++) {
        const tx = x0 + halfPos + s;
        if (inBounds(tx, ty) && tiles[idx(tx, ty)] !== TileType.ROAD) {
          tiles[idx(tx, ty)] = TileType.SIDEWALK;
          heights[idx(tx, ty)] = 0;
          sidewalkStyles[idx(tx, ty)] = rightSwCode;
          if (rightSwCode === SIDEWALK_STYLE_CODE.S4_ARCADE) {
            elevatedTiles[idx(tx, ty)] = 3;
            elevatedHeights[idx(tx, ty)] = 2;
          }
        }
      }

      const distStart = Math.abs(ty - y0);
      const distEnd = Math.abs(ty - y1);
      const allowMedian =
        hasMedian && distStart > coreStartHalf + setback && distEnd > coreEndHalf + setback;

      for (let dx = -halfNeg; dx <= halfPos; dx++) {
        const tx = x0 + dx;
        if (!inBounds(tx, ty)) continue;
        const i = idx(tx, ty);
        tiles[i] = TileType.ROAD;
        heights[i] = 0;
        if (hasMedian && dx === 0) {
          if (allowMedian) {
            medianTiles[i] = medianCode;
          }
        } else if (dx < 0) {
          // 西側車線 (左側通行: 北向き = UP)
          roadArrows[i] |= ROAD_ARROW_UP;
        } else {
          // 東側車線 (左側通行: 南向き = DOWN)
          roadArrows[i] |= ROAD_ARROW_DOWN;
        }
      }
    }
  }
}

function drawElevatedLine(
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  elevType: number,
  elevHeight: number,
  elevatedTiles: Uint8Array,
  elevatedHeights: Uint8Array,
  alsoSetRailTile: boolean,
  tiles: Uint8Array
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const tx = Math.round(x0 + ((x1 - x0) * s) / steps);
    const ty = Math.round(y0 + ((y1 - y0) * s) / steps);
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
    const i = ty * width + tx;
    elevatedTiles[i] = elevType;
    elevatedHeights[i] = elevHeight;
    if (alsoSetRailTile) {
      tiles[i] = TileType.RAIL;
    }
  }
}

/**
 * 街区アーキタイプ 8 種のプロシージャル充填
 */
function fillBlockWithArchetype(
  block: MapBlockInfo,
  width: number,
  height: number,
  tiles: Uint8Array,
  heights: Uint8Array,
  sidewalkStyles: Uint8Array,
  elevatedTiles: Uint8Array,
  elevatedHeights: Uint8Array
): void {
  const { tileRect, archetype, biome, seed, heightBias } = block;
  const rng = createRng(seed);
  const [minH, maxH] = BIOME_HEIGHT_RANGE[biome];
  const idx = (tx: number, ty: number) => ty * width + tx;

  const xStart = tileRect.x;
  const yStart = tileRect.y;
  const xEnd = tileRect.x + tileRect.w;
  const yEnd = tileRect.y + tileRect.h;

  const pickH = (bias = 0) => {
    const raw = minH + Math.floor(rng() * (maxH - minH + 1)) + heightBias + bias;
    return Math.max(1, Math.min(10, raw));
  };

  for (let ty = yStart; ty < yEnd; ty++) {
    for (let tx = xStart; tx < xEnd; tx++) {
      if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
      const i = idx(tx, ty);
      if (tiles[i] === TileType.ROAD || sidewalkStyles[i] > 0 || tiles[i] === TileType.RAIL) {
        continue;
      }

      const lx = tx - xStart;
      const ly = ty - yStart;
      const w = tileRect.w;
      const h = tileRect.h;
      const isBorder = lx === 0 || ly === 0 || lx === w - 1 || ly === h - 1;
      const inCenter = lx >= 2 && lx <= w - 3 && ly >= 2 && ly <= h - 3;

      switch (archetype) {
        case 'park_moat': {
          if (biome === 'imperial_moat' && isBorder) {
            tiles[i] = TileType.WATER;
            heights[i] = 0;
          } else {
            tiles[i] = TileType.PARK;
            heights[i] = 0;
          }
          break;
        }
        case 'courtyard': {
          if (inCenter) {
            tiles[i] = lx === Math.floor(w / 2) && ly === Math.floor(h / 2) ? TileType.PARK : TileType.SIDEWALK;
            heights[i] = 0;
          } else if (lx === Math.floor(w / 2) && ly === 0) {
            // 進入ゲート
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
          } else {
            tiles[i] = TileType.BUILDING;
            heights[i] = pickH();
          }
          break;
        }
        case 'parking_lot': {
          if (lx === 0 && ly === 0) {
            // 料金所・管理棟
            tiles[i] = TileType.BUILDING;
            heights[i] = 2;
          } else {
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
          }
          break;
        }
        case 'dense_alley': {
          const isAlley = lx === Math.floor(w / 2) || ly === Math.floor(h / 2);
          if (isAlley) {
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
            if (lx === Math.floor(w / 2)) {
              elevatedTiles[i] = 3; // アーケード屋根
              elevatedHeights[i] = 2;
            }
          } else {
            tiles[i] = TileType.BUILDING;
            heights[i] = pickH(-1);
          }
          break;
        }
        case 'tower_deck': {
          const isTowerCore =
            lx >= Math.floor(w * 0.25) &&
            lx <= Math.floor(w * 0.75) &&
            ly >= Math.floor(h * 0.25) &&
            ly <= Math.floor(h * 0.75);
          if (isTowerCore) {
            tiles[i] = TileType.BUILDING;
            heights[i] = Math.max(7, pickH(2));
          } else {
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
            elevatedTiles[i] = 3; // 歩行者デッキ
            elevatedHeights[i] = 2;
          }
          break;
        }
        case 'station_plaza': {
          if (lx >= 1 && lx <= w - 2 && ly === 0) {
            tiles[i] = TileType.BUILDING;
            heights[i] = 3;
          } else {
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
          }
          break;
        }
        case 'pier_warehouse': {
          if (ly >= h - 2 && biome === 'bay_warehouse') {
            tiles[i] = TileType.WATER;
            heights[i] = 0;
          } else if (lx >= 1 && lx <= w - 2 && ly >= 1 && ly <= h - 3 && lx % 3 !== 0) {
            tiles[i] = TileType.BUILDING;
            heights[i] = 2;
          } else {
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
          }
          break;
        }
        case 'rooftop_cluster': {
          const isGap = lx === Math.floor(w / 2);
          if (isGap) {
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
            if (ly === Math.floor(h / 2)) {
              elevatedTiles[i] = 3; // 渡り廊下
              elevatedHeights[i] = 3;
            }
          } else {
            tiles[i] = TileType.BUILDING;
            heights[i] = 3 + Math.max(0, heightBias);
          }
          break;
        }
      }
    }
  }
}

/**
 * Layer 1 (Topology) + Layer 2 (BlockOverrides) + Layer 3 (ManualPatches) を
 * コンパイルして実行用の CityMapData を生成する。
 */
export function compileCityMap(
  topology: TopologyData,
  blockOverrides: BlockOverrides = { blocks: {} },
  manualPatches: ManualPatches = { patches: [] },
  mapId?: MapId
): CityMapData {
  const spec = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const resolvedMapId = mapId ?? spec.id;
  const width = topology.gridSize.width;
  const height = topology.gridSize.height;
  const chunkSize = topology.chunkSize || 16;
  const tileSize = topology.tileMeters || 4;
  const rng = createRng(spec.seed);

  const totalTiles = width * height;
  const tiles = new Uint8Array(totalTiles);
  const heights = new Uint8Array(totalTiles);
  const baseElevations = new Uint8Array(totalTiles);
  const slopeTiles = new Uint8Array(totalTiles);
  const elevatedTiles = new Uint8Array(totalTiles);
  const elevatedHeights = new Uint8Array(totalTiles);
  const medianTiles = new Uint8Array(totalTiles);
  const sidewalkStyles = new Uint8Array(totalTiles);
  const biomes = new Uint8Array(totalTiles);
  const crosswalks = new Uint8Array(totalTiles);
  const roadMask = new Uint8Array(totalTiles);
  const roadArrows = new Uint8Array(totalTiles);
  const stopLines = new Uint8Array(totalTiles);
  const tunnelBlockers = new Uint8Array(totalTiles);

  const idx = (tx: number, ty: number) => ty * width + tx;

  // 1. 基底高度とバイオームの初期割り当て (4x4 粗グリッドボロノイ高速近似)
  const anchors = topology.anchors;
  if (anchors.length > 0) {
    const step = 4;
    for (let cy = 0; cy < height; cy += step) {
      for (let cx = 0; cx < width; cx += step) {
        const px = cx + step * 0.5;
        const py = cy + step * 0.5;
        let best = anchors[0];
        let bestDist = Infinity;
        for (const a of anchors) {
          const d = (a.gridPos.x - px) ** 2 + (a.gridPos.y - py) ** 2;
          if (d < bestDist) {
            bestDist = d;
            best = a;
          }
        }
        const bIdx = BIOME_INDEX[best.biome];
        for (let dy = 0; dy < step && cy + dy < height; dy++) {
          for (let dx = 0; dx < step && cx + dx < width; dx++) {
            const i = idx(cx + dx, cy + dy);
            baseElevations[i] = best.elevation;
            biomes[i] = bIdx;
          }
        }
      }
    }
  }

  // ゾーン (皇居濠など) の上書き
  for (const z of topology.zones) {
    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;
    for (const [px, py] of z.polygon) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const bIdx = BIOME_INDEX[z.biome];
    for (let ty = Math.max(0, minY); ty <= Math.min(height - 1, maxY); ty++) {
      for (let tx = Math.max(0, minX); tx <= Math.min(width - 1, maxX); tx++) {
        if (pointInPolygon(tx + 0.5, ty + 0.5, z.polygon)) {
          const i = idx(tx, ty);
          baseElevations[i] = z.baseElevation;
          biomes[i] = bIdx;
        }
      }
    }
  }

  // 2. アンカーマップ & 短区間中央分離帯フォールバック
  const anchorById = new Map<string, TopologyAnchor>();
  for (const a of anchors) anchorById.set(a.id, a);

  const resolvedRoads = topology.roads.map((r) => {
    const a = anchorById.get(r.from);
    const b = anchorById.get(r.to);
    let profile: RoadProfile = r.roadProfile;
    let medianStyle = r.medianStyle;
    if (a && b) {
      const dist = Math.abs(a.gridPos.x - b.gridPos.x) + Math.abs(a.gridPos.y - b.gridPos.y);
      if (dist < 6 && (profile === 'R3_4L_MED' || profile === 'R4_6L_MED')) {
        profile = 'R2_4L';
        medianStyle = 'none';
      }
    }
    return { ...r, roadProfile: profile, medianStyle };
  });

  // 3. 交差点バウンディングボックス寸法算出
  const nodeBox = new Map<string, { wBox: number; hBox: number }>();
  for (const a of anchors) {
    nodeBox.set(a.id, { wBox: 2, hBox: 2 });
  }
  for (const r of resolvedRoads) {
    const a = anchorById.get(r.from);
    const b = anchorById.get(r.to);
    if (!a || !b) continue;
    const rw = ROAD_PROFILE_WIDTH[r.roadProfile];
    const isH = Math.abs(a.gridPos.x - b.gridPos.x) >= Math.abs(a.gridPos.y - b.gridPos.y);
    const boxA = nodeBox.get(a.id)!;
    const boxB = nodeBox.get(b.id)!;
    if (isH) {
      boxA.hBox = Math.max(boxA.hBox, rw);
      boxB.hBox = Math.max(boxB.hBox, rw);
    } else {
      boxA.wBox = Math.max(boxA.wBox, rw);
      boxB.wBox = Math.max(boxB.wBox, rw);
    }
  }

  // 4. 道路エッジのラスタライズ
  for (const r of resolvedRoads) {
    const a = anchorById.get(r.from);
    const b = anchorById.get(r.to);
    if (!a || !b) continue;
    const rw = ROAD_PROFILE_WIDTH[r.roadProfile];
    const medCode = MEDIAN_STYLE_CODE[r.medianStyle];
    const swLW = SIDEWALK_WIDTH[r.sidewalkLeft];
    const swLC = SIDEWALK_STYLE_CODE[r.sidewalkLeft];
    const swRW = SIDEWALK_WIDTH[r.sidewalkRight];
    const swRC = SIDEWALK_STYLE_CODE[r.sidewalkRight];

    const boxA = nodeBox.get(a.id)!;
    const boxB = nodeBox.get(b.id)!;
    const isH = Math.abs(a.gridPos.x - b.gridPos.x) >= Math.abs(a.gridPos.y - b.gridPos.y);
    const coreStartHalf = isH ? Math.ceil(boxA.wBox / 2) : Math.ceil(boxA.hBox / 2);
    const coreEndHalf = isH ? Math.ceil(boxB.wBox / 2) : Math.ceil(boxB.hBox / 2);

    if (a.gridPos.x === b.gridPos.x || a.gridPos.y === b.gridPos.y) {
      rasterizeRoadSegment(
        width,
        height,
        a.gridPos.x,
        a.gridPos.y,
        b.gridPos.x,
        b.gridPos.y,
        rw,
        medCode,
        swLW,
        swLC,
        swRW,
        swRC,
        coreStartHalf,
        coreEndHalf,
        tiles,
        heights,
        sidewalkStyles,
        medianTiles,
        elevatedTiles,
        elevatedHeights,
        roadArrows
      );
    } else {
      // L字折れ直交ルーティング
      const midX = b.gridPos.x;
      const midY = a.gridPos.y;
      rasterizeRoadSegment(
        width,
        height,
        a.gridPos.x,
        a.gridPos.y,
        midX,
        midY,
        rw,
        medCode,
        swLW,
        swLC,
        swRW,
        swRC,
        coreStartHalf,
        1,
        tiles,
        heights,
        sidewalkStyles,
        medianTiles,
        elevatedTiles,
        elevatedHeights,
        roadArrows
      );
      rasterizeRoadSegment(
        width,
        height,
        midX,
        midY,
        b.gridPos.x,
        b.gridPos.y,
        rw,
        medCode,
        swLW,
        swLC,
        swRW,
        swRC,
        1,
        coreEndHalf,
        tiles,
        heights,
        sidewalkStyles,
        medianTiles,
        elevatedTiles,
        elevatedHeights,
        roadArrows
      );
    }
  }

  // 5. 交差点コア・横断歩道・停止線・信号機ゾーンの合成
  const trafficLightZones: TrafficLightZone[] = [];
  for (const a of anchors) {
    const box = nodeBox.get(a.id)!;
    const minX = Math.max(1, a.gridPos.x - Math.floor(box.wBox / 2));
    const maxX = Math.min(width - 2, minX + box.wBox - 1);
    const minY = Math.max(1, a.gridPos.y - Math.floor(box.hBox / 2));
    const maxY = Math.min(height - 2, minY + box.hBox - 1);

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const i = idx(tx, ty);
        tiles[i] = TileType.ROAD;
        heights[i] = 0;
        medianTiles[i] = 0;
      }
    }

    // コア外周 1 タイル外側の道路タイルに横断歩道 & 進入車線側のみ停止線（左側通行）
    for (let tx = minX; tx <= maxX; tx++) {
      if (minY - 1 >= 0 && tiles[idx(tx, minY - 1)] === TileType.ROAD) {
        const i = idx(tx, minY - 1);
        crosswalks[i] = 1;
        if ((roadArrows[i] & ROAD_ARROW_DOWN) !== 0 || minX === maxX) {
          stopLines[i] = 1;
        }
      }
      if (maxY + 1 < height && tiles[idx(tx, maxY + 1)] === TileType.ROAD) {
        const i = idx(tx, maxY + 1);
        crosswalks[i] = 1;
        if ((roadArrows[i] & ROAD_ARROW_UP) !== 0 || minX === maxX) {
          stopLines[i] = 1;
        }
      }
    }
    for (let ty = minY; ty <= maxY; ty++) {
      if (minX - 1 >= 0 && tiles[idx(minX - 1, ty)] === TileType.ROAD) {
        const i = idx(minX - 1, ty);
        crosswalks[i] = 1;
        if ((roadArrows[i] & ROAD_ARROW_RIGHT) !== 0 || minY === maxY) {
          stopLines[i] = 1;
        }
      }
      if (maxX + 1 < width && tiles[idx(maxX + 1, ty)] === TileType.ROAD) {
        const i = idx(maxX + 1, ty);
        crosswalks[i] = 1;
        if ((roadArrows[i] & ROAD_ARROW_LEFT) !== 0 || minY === maxY) {
          stopLines[i] = 1;
        }
      }
    }

    if (a.hasTrafficLight) {
      trafficLightZones.push({
        id: `tl_${a.id}`,
        x: ((minX + maxX + 1) * 0.5) * tileSize,
        y: ((minY + maxY + 1) * 0.5) * tileSize,
        radius: Math.max(box.wBox, box.hBox) * tileSize * 0.75 + tileSize,
        cycleSec: 12,
        phaseOffsetSec: ((a.gridPos.x + a.gridPos.y) % 3) * 2,
      });
    }
  }

  // 6. 道路オートタイルビットマスク & 交差点内接続矢印 & スロープ生成
  for (let ty = 1; ty < height - 1; ty++) {
    for (let tx = 1; tx < width - 1; tx++) {
      const i = idx(tx, ty);
      if (tiles[i] !== TileType.ROAD) continue;

      let mask = 0;
      if (tiles[idx(tx, ty - 1)] === TileType.ROAD) mask |= 1;
      if (tiles[idx(tx + 1, ty)] === TileType.ROAD) mask |= 2;
      if (tiles[idx(tx, ty + 1)] === TileType.ROAD) mask |= 4;
      if (tiles[idx(tx - 1, ty)] === TileType.ROAD) mask |= 8;
      roadMask[i] = mask;

      if (roadArrows[i] === 0) {
        if (mask & 1) roadArrows[i] |= ROAD_ARROW_UP;
        if (mask & 2) roadArrows[i] |= ROAD_ARROW_RIGHT;
        if (mask & 4) roadArrows[i] |= ROAD_ARROW_DOWN;
        if (mask & 8) roadArrows[i] |= ROAD_ARROW_LEFT;
      }

      // 標高差のある道路境界にスロープを設定 (低い側のタイルに高い方角 1=N,2=E,3=S,4=W を記録)
      const e = baseElevations[i];
      if (tiles[idx(tx, ty - 1)] === TileType.ROAD && baseElevations[idx(tx, ty - 1)] > e) {
        slopeTiles[i] = 1;
      } else if (tiles[idx(tx + 1, ty)] === TileType.ROAD && baseElevations[idx(tx + 1, ty)] > e) {
        slopeTiles[i] = 2;
      } else if (tiles[idx(tx, ty + 1)] === TileType.ROAD && baseElevations[idx(tx, ty + 1)] > e) {
        slopeTiles[i] = 3;
      } else if (tiles[idx(tx - 1, ty)] === TileType.ROAD && baseElevations[idx(tx - 1, ty)] > e) {
        slopeTiles[i] = 4;
      }
    }
  }

  // 7. 街区抽出と 8 アーキタイプ充填 (同一アーキタイプ 3 連続防止)
  const blocks: MapBlockInfo[] = [];
  const uniqueXs = Array.from(new Set(anchors.map((a) => a.gridPos.x))).sort((a, b) => a - b);
  const uniqueYs = Array.from(new Set(anchors.map((a) => a.gridPos.y))).sort((a, b) => a - b);

  const prevRowArch: BlockArchetype[] = [];
  for (let r = 0; r < uniqueYs.length - 1; r++) {
    let prevArch: BlockArchetype | null = null;
    let sameRun = 0;

    for (let c = 0; c < uniqueXs.length - 1; c++) {
      // 道路と歩道を避けた内側矩形を探索
      let bx0 = uniqueXs[c] + 1;
      let bx1 = uniqueXs[c + 1] - 1;
      let by0 = uniqueYs[r] + 1;
      let by1 = uniqueYs[r + 1] - 1;

      const midY = Math.floor((by0 + by1) / 2);
      const midX = Math.floor((bx0 + bx1) / 2);
      const isRoadOrSw = (tx: number, ty: number) =>
        tiles[idx(tx, ty)] === TileType.ROAD || sidewalkStyles[idx(tx, ty)] > 0;
      while (bx0 < bx1 && isRoadOrSw(bx0, midY)) bx0++;
      while (bx1 > bx0 && isRoadOrSw(bx1, midY)) bx1--;
      while (by0 < by1 && isRoadOrSw(midX, by0)) by0++;
      while (by1 > by0 && isRoadOrSw(midX, by1)) by1--;

      const bw = bx1 - bx0 + 1;
      const bh = by1 - by0 + 1;
      if (bw < 3 || bh < 3) continue;

      const centerI = idx(Math.floor((bx0 + bx1) / 2), Math.floor((by0 + by1) / 2));
      const biome =
        (['imperial_moat', 'marunouchi_cbd', 'shibuya_neon', 'shinjuku_west', 'akiba_rail', 'bunkyo_hill', 'ueno_shitamachi', 'bay_warehouse'] as BiomeId[])[
          biomes[centerI]
        ] ?? 'shibuya_neon';

      const blockId = `blk_${resolvedMapId}_${c}_${r}`;
      const override = blockOverrides.blocks[blockId];
      const candidates = BIOME_PREFERRED_ARCHETYPES[override?.biome ?? biome];
      let archetype: BlockArchetype = override?.archetype ?? candidates[(c + r) % candidates.length];

      // 同一アーキタイプ 3 連続回避 (Layer 2 明示上書き以外)
      const lastBlockArch = blocks.length > 0 ? blocks[blocks.length - 1].archetype : null;
      const last2BlockArch = blocks.length > 1 ? blocks[blocks.length - 2].archetype : null;
      if (!override && ((archetype === prevArch && sameRun >= 1) || (archetype === lastBlockArch && archetype === last2BlockArch))) {
        archetype =
          candidates.find((cand) => cand !== prevArch && cand !== prevRowArch[c] && cand !== lastBlockArch) ??
          candidates.find((cand) => cand !== lastBlockArch) ??
          candidates[0];
      }
      if (archetype === prevArch) {
        sameRun++;
      } else {
        prevArch = archetype;
        sameRun = 1;
      }
      prevRowArch[c] = archetype;

      const blockInfo: MapBlockInfo = {
        id: blockId,
        biome: override?.biome ?? biome,
        archetype,
        seed: override?.seed ?? (spec.seed + c * 31 + r * 97),
        heightBias: override?.heightBias ?? 0,
        tileRect: { x: bx0, y: by0, w: bw, h: bh },
      };
      blocks.push(blockInfo);
      fillBlockWithArchetype(blockInfo, width, height, tiles, heights, sidewalkStyles, elevatedTiles, elevatedHeights);
    }
  }

  // 8. 立体インフラ (山手線外周・中央線・首都高)
  const trainLoopWaypoints: Point2D[] = [];
  for (const net of topology.elevatedNetworks) {
    const elevType = net.type === 'expressway_2l' ? 1 : 2;
    const isLoopRail = net.type === 'railway_loop' && net.isOuterBoundary;
    const pts = net.waypoints;
    for (let k = 0; k < pts.length; k++) {
      const [x0, y0] = pts[k];
      if (isLoopRail) {
        trainLoopWaypoints.push({ x: (x0 + 0.5) * tileSize, y: (y0 + 0.5) * tileSize });
      }
      const nextIdx = k + 1;
      if (nextIdx < pts.length || isLoopRail) {
        const [x1, y1] = pts[nextIdx % pts.length];
        drawElevatedLine(
          width,
          height,
          x0,
          y0,
          x1,
          y1,
          elevType,
          2 + net.elevationOffset,
          elevatedTiles,
          elevatedHeights,
          Boolean(isLoopRail),
          tiles
        );
      }
    }
  }

  // 9. Layer 3: 手動パッチ適用
  for (const p of manualPatches.patches) {
    if (p.x < 0 || p.y < 0 || p.x >= width || p.y >= height) continue;
    const i = idx(p.x, p.y);
    if (p.tile !== undefined) tiles[i] = p.tile;
    if (p.height !== undefined) heights[i] = p.height;
    if (p.baseElevation !== undefined) baseElevations[i] = p.baseElevation;
    if (p.elevatedTile !== undefined) elevatedTiles[i] = p.elevatedTile;
    if (p.medianTile !== undefined) medianTiles[i] = p.medianTile;
  }

  // 10. 塗装・修理ショップ & カークラッシャー配置
  const paintShops: Point2D[] = [];
  const crushers: Point2D[] = [];
  const placeFacility2x2 = (tx: number, ty: number, tileType: TileType): Point2D => {
    const cx = Math.max(2, Math.min(width - 4, tx));
    const cy = Math.max(2, Math.min(height - 4, ty));
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 2; dx++) {
        const i = idx(cx + dx, cy + dy);
        if (tiles[i] !== TileType.ROAD) {
          tiles[i] = tileType;
          heights[i] = 0;
        }
      }
    }
    return { x: (cx + 1) * tileSize, y: (cy + 1) * tileSize };
  };

  paintShops.push(placeFacility2x2(Math.min(width - 6, 18), Math.min(height - 6, 18), TileType.PAINT_SHOP));
  crushers.push(placeFacility2x2(Math.min(width - 6, 38), Math.min(height - 6, 18), TileType.CRUSHER));

  // 11. スポーン地点・車両・ピックアップ配置
  const spawnPoints: Point2D[] = [];
  const vehicleSpawns: Array<{ x: number; y: number; angle: number }> = [];
  const pickupSpawns: PickupSpawn[] = [];
  const weaponCycle: WeaponId[] = [
    'pistol',
    'smg',
    'shotgun',
    'dual_pistol',
    'flamethrower',
    'rocket',
    'grenade',
    'molotov',
  ];

  let pickupCounter = 0;
  const usedPickupTiles = new Set<number>();
  const tryAddPickupAt = (tx: number, ty: number) => {
    if (tx < 1 || ty < 1 || tx >= width - 1 || ty >= height - 1) return;
    const tileIdx = idx(tx, ty);
    if (usedPickupTiles.has(tileIdx)) return;
    const pt = tiles[tileIdx];
    if (pt !== TileType.SIDEWALK && pt !== TileType.PARK) return;
    usedPickupTiles.add(tileIdx);

    if (pickupCounter % 2 === 0) {
      pickupSpawns.push({
        id: `pk_${pickupCounter}`,
        x: (tx + 0.5) * tileSize,
        y: (ty + 0.5) * tileSize,
        kind: 'weapon',
        weaponId: weaponCycle[(pickupCounter / 2) % weaponCycle.length],
      });
    } else {
      const kind = pickupCounter % 6 === 1 ? 'armor' : pickupCounter % 6 === 3 ? 'health' : 'powerup';
      pickupSpawns.push({
        id: `pk_${pickupCounter}`,
        x: (tx + 0.5) * tileSize,
        y: (ty + 0.5) * tileSize,
        kind,
        powerupType: kind === 'powerup' ? 'invuln' : undefined,
      });
    }
    pickupCounter++;
  };

  for (const b of blocks) {
    // 街区周辺の歩道・公園をスポーン候補に
    const sx = Math.max(1, b.tileRect.x - 1);
    const sy = Math.max(1, b.tileRect.y - 1);
    const st = tiles[idx(sx, sy)];
    if (st === TileType.SIDEWALK || st === TileType.PARK) {
      spawnPoints.push({ x: (sx + 0.5) * tileSize, y: (sy + 0.5) * tileSize });
      usedPickupTiles.add(idx(sx, sy));
    }
    // ピックアップは街区の2箇所（右下角および右上角、不可時は左下角）に配置し出現ポイントを約2倍化
    const rx = Math.min(width - 2, b.tileRect.x + b.tileRect.w);
    const by = Math.min(height - 2, b.tileRect.y + b.tileRect.h);
    tryAddPickupAt(rx, by);
    const beforeCount = pickupCounter;
    tryAddPickupAt(rx, sy);
    if (pickupCounter === beforeCount) {
      tryAddPickupAt(sx, by);
    }
  }

  // 道路上の車両スポーン（駐車車両候補を増やすため 7 タイル間隔）
  for (let ty = 4; ty < height - 4; ty += 7) {
    for (let tx = 4; tx < width - 4; tx += 7) {
      const i = idx(tx, ty);
      if (tiles[i] === TileType.ROAD && medianTiles[i] === 0) {
        vehicleSpawns.push({
          x: (tx + 0.5) * tileSize,
          y: (ty + 0.5) * tileSize,
          angle: rng() < 0.5 ? 0 : Math.PI / 2,
        });
      }
    }
  }

  if (spawnPoints.length < 6) {
    for (let ty = 2; ty < height - 2 && spawnPoints.length < 6; ty += 4) {
      for (let tx = 2; tx < width - 2 && spawnPoints.length < 6; tx += 4) {
        const t = tiles[idx(tx, ty)];
        if (t === TileType.SIDEWALK || t === TileType.PARK || t === TileType.ROAD) {
          spawnPoints.push({ x: (tx + 0.5) * tileSize, y: (ty + 0.5) * tileSize });
        }
      }
    }
  }

  // 12. ゾーン & 駅設定
  const worldW = width * tileSize;
  const worldH = height * tileSize;
  const halfW = worldW / 2;
  const halfH = worldH / 2;

  const mapZones: MapZone[] = [
    {
      id: 'zone_nw',
      name: '商業・繁華街北西',
      rect: { x: 0, y: 0, w: halfW, h: halfH },
      car_density: 650,
      good_car_ratio: 350,
      bad_car_ratio: 400,
      police_car_ratio: 100,
      gang_car_ratio: 100,
      carthief_ratio: 50,
      ped_density: 600,
      mugger_ratio: 50,
      elvis_ratio: 20,
      gang_char_ratio: 100,
      police_ped_ratio: 80,
      gangId: 'gang_alpha',
    },
    {
      id: 'zone_ne',
      name: 'オフィス・高級街北東',
      rect: { x: halfW, y: 0, w: halfW, h: halfH },
      car_density: 700,
      good_car_ratio: 500,
      bad_car_ratio: 300,
      police_car_ratio: 120,
      gang_car_ratio: 30,
      carthief_ratio: 50,
      ped_density: 500,
      mugger_ratio: 30,
      elvis_ratio: 30,
      gang_char_ratio: 50,
      police_ped_ratio: 120,
    },
    {
      id: 'zone_sw',
      name: '下町・工業南西',
      rect: { x: 0, y: halfH, w: halfW, h: halfH },
      car_density: 550,
      good_car_ratio: 150,
      bad_car_ratio: 550,
      police_car_ratio: 60,
      gang_car_ratio: 160,
      carthief_ratio: 80,
      ped_density: 550,
      mugger_ratio: 100,
      elvis_ratio: 20,
      gang_char_ratio: 180,
      police_ped_ratio: 50,
      gangId: 'gang_beta',
    },
    {
      id: 'zone_se',
      name: '歓楽・湾岸南東',
      rect: { x: halfW, y: halfH, w: halfW, h: halfH },
      car_density: 600,
      good_car_ratio: 300,
      bad_car_ratio: 400,
      police_car_ratio: 80,
      gang_car_ratio: 140,
      carthief_ratio: 80,
      ped_density: 650,
      mugger_ratio: 80,
      elvis_ratio: 40,
      gang_char_ratio: 140,
      police_ped_ratio: 60,
      gangId: 'gang_gamma',
    },
  ];

  const facilityZones: FacilityZone[] = [
    { id: 'fac_police_1', kind: 'police_station', x: worldW * 0.25, y: worldH * 0.25, radius: 40 },
    { id: 'fac_fire_1', kind: 'fire_station', x: worldW * 0.75, y: worldH * 0.25, radius: 40 },
    { id: 'fac_hospital_1', kind: 'hospital', x: worldW * 0.25, y: worldH * 0.75, radius: 40 },
    { id: 'fac_church_1', kind: 'church', x: worldW * 0.5, y: worldH * 0.5, radius: 24 },
  ];
  for (let bIdx = 0; bIdx < Math.min(4, trafficLightZones.length); bIdx++) {
    const tl = trafficLightZones[bIdx];
    facilityZones.push({
      id: `fac_bus_${bIdx}`,
      kind: 'bus_stop',
      x: tl.x + tileSize * 2,
      y: tl.y,
      radius: 24,
    });
  }

  const gangZones: GangZone[] = [
    {
      id: 'gang_alpha',
      name: 'ザイバツ・コーポレーション',
      rect: { x: 0, y: 0, w: halfW, h: halfH },
      colorHex: 0x9333ea,
      hostileGangIds: ['gang_beta'],
      weapons: { basic: 'pistol', angry: 'smg', hate: 'rocket' },
    },
    {
      id: 'gang_beta',
      name: 'ヤクザ・シンジケート',
      rect: { x: 0, y: halfH, w: halfW, h: halfH },
      colorHex: 0x2563eb,
      hostileGangIds: ['gang_alpha', 'gang_gamma'],
      weapons: { basic: 'pistol', angry: 'shotgun', hate: 'flamethrower' },
    },
    {
      id: 'gang_gamma',
      name: 'ルーニー・ギャング',
      rect: { x: halfW, y: halfH, w: halfW, h: halfH },
      colorHex: 0x16a34a,
      hostileGangIds: ['gang_beta'],
      weapons: { basic: 'pistol', angry: 'dual_pistol', hate: 'molotov' },
    },
  ];

  const trainStations: TrainStationZones[] = [];
  if (spec.hasCircularTrain && trainLoopWaypoints.length >= 4) {
    const railMargin = 3;
    const corners = [
      [railMargin, railMargin],
      [width - 1 - railMargin, railMargin],
      [width - 1 - railMargin, height - 1 - railMargin],
      [railMargin, height - 1 - railMargin],
    ];
    for (const [cx, cy] of corners) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height) {
            tunnelBlockers[idx(nx, ny)] = 1;
          }
        }
      }
    }

    const topY = (railMargin + 0.5) * tileSize;
    const midX = worldW * 0.5;
    trainStations.push({
      id: 'station_north',
      name: '池袋駅',
      entry: { x: midX - 36, y: topY - 6, w: 20, h: 12 },
      stop: { x: midX - 4, y: topY - 6, w: 8, h: 12 },
      platform: { x: midX - 12, y: topY - 8, w: 24, h: 16 },
      exit: { x: midX + 16, y: topY - 6, w: 20, h: 12 },
    });

    const botY = (height - railMargin - 0.5) * tileSize;
    trainStations.push({
      id: 'station_south',
      name: '品川駅',
      entry: { x: midX + 16, y: botY - 6, w: 20, h: 12 },
      stop: { x: midX - 4, y: botY - 6, w: 8, h: 12 },
      platform: { x: midX - 12, y: botY - 8, w: 24, h: 16 },
      exit: { x: midX - 36, y: botY - 6, w: 20, h: 12 },
    });
  }

  const biomeSpawns = {} as Record<BiomeId, BiomeSpawnConfig>;
  for (const bId of BIOME_LIST) {
    biomeSpawns[bId] = {
      ...DEFAULT_BIOME_SPAWNS[bId],
      ...(topology.biomeSpawns?.[bId] ?? {}),
    };
  }

  return {
    id: resolvedMapId,
    width,
    height,
    chunkSize,
    tileSize,
    tiles,
    heights,
    baseElevations,
    slopeTiles,
    elevatedTiles,
    elevatedHeights,
    medianTiles,
    sidewalkStyles,
    biomes,
    crosswalks,
    roadMask,
    roadArrows,
    stopLines,
    tunnelBlockers,
    blocks,
    topology,
    blockOverrides,
    manualPatches,
    spawnPoints,
    vehicleSpawns,
    pickupSpawns,
    paintShops,
    crushers,
    trainLoopWaypoints,
    mapZones,
    biomeSpawns,
    facilityZones,
    trafficLightZones,
    gangZones,
    trainStations,
  };
}
