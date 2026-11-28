import { MAPS, MapId, PLAYER_CONFIG, WeaponId } from '../game/constants';

export enum TileType {
  SIDEWALK = 0,
  ROAD = 1,
  BUILDING = 2,
  PARK = 3,
  WATER = 4,
  RAIL = 5,
  PAINT_SHOP = 6,
  CRUSHER = 7,
}

export interface Point2D {
  x: number; // world meters
  y: number; // world meters
}

export interface PickupSpawn {
  id: string;
  x: number;
  y: number;
  kind: 'weapon' | 'armor' | 'health' | 'powerup' | 'vehicle_weapon';
  weaponId?: WeaponId;
  vehicleWeapon?: 'machine_gun' | 'oil_slick' | 'mine';
  powerupType?: 'invuln' | 'invis' | 'electro' | 'gang';
}

export const ROAD_ARROW_UP = 1;
export const ROAD_ARROW_RIGHT = 2;
export const ROAD_ARROW_DOWN = 4;
export const ROAD_ARROW_LEFT = 8;

export interface ZoneRect {
  x: number; // world meters
  y: number; // world meters
  w: number; // world meters
  h: number; // world meters
}

export interface MapZone {
  id: string;
  name: string;
  rect: ZoneRect;
  car_density: number;
  good_car_ratio: number;
  bad_car_ratio: number;
  police_car_ratio: number;
  gang_car_ratio: number;
  carthief_ratio: number;
  ped_density: number;
  mugger_ratio: number;
  elvis_ratio: number;
  gang_char_ratio: number;
  police_ped_ratio: number;
  gangId?: string;
}

export type FacilityZoneKind =
  | 'police_station'
  | 'fire_station'
  | 'hospital'
  | 'bus_stop'
  | 'church';

export interface FacilityZone {
  id: string;
  kind: FacilityZoneKind;
  x: number;
  y: number;
  radius: number;
}

export interface TrafficLightZone {
  id: string;
  x: number;
  y: number;
  radius: number;
  cycleSec: number;
  phaseOffsetSec: number;
}

export interface GangZone {
  id: string;
  name: string;
  rect: ZoneRect;
  colorHex: number;
  hostileGangIds: string[];
  weapons: {
    basic: WeaponId;
    angry: WeaponId;
    hate: WeaponId;
  };
}

export interface TrainStationZones {
  id: string;
  name: string;
  entry: ZoneRect;
  stop: ZoneRect;
  platform: ZoneRect;
  exit: ZoneRect;
}

export interface CityMapData {
  id: MapId;
  width: number;
  height: number;
  tileSize: number;
  tiles: Uint8Array;
  heights: Uint8Array;
  roadMask: Uint8Array;
  roadArrows: Uint8Array;
  stopLines: Uint8Array;
  tunnelBlockers: Uint8Array;
  spawnPoints: Point2D[];
  vehicleSpawns: Array<{ x: number; y: number; angle: number }>;
  pickupSpawns: PickupSpawn[];
  paintShops: Point2D[];
  crushers: Point2D[];
  trainLoopWaypoints: Point2D[];
  mapZones: MapZone[];
  facilityZones: FacilityZone[];
  trafficLightZones: TrafficLightZone[];
  gangZones: GangZone[];
  trainStations: TrainStationZones[];
}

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

/**
 * 仕様 (yamanote_map_generation_spec.md & master_game_spec.md) に基づく
 * 決定論的 2.5D 都市マップ生成
 */
export function generateCityMap(mapId: MapId): CityMapData {
  const spec = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const { width, height, seed, hasCircularTrain } = spec;
  const tileSize = PLAYER_CONFIG.tileSizeMeters;
  const rng = createRng(seed);

  const tiles = new Uint8Array(width * height);
  const heights = new Uint8Array(width * height);
  const roadMask = new Uint8Array(width * height);

  const idx = (tx: number, ty: number) => ty * width + tx;

  // 1. 道路グリッドの間隔（最小街区12タイル以上を確保: ピッチ 14〜16）
  const roadPitch = 14;
  const isRoadAxis = (v: number, max: number) => {
    if (v <= 2 || v >= max - 3) return false;
    const mod = (v - 4) % roadPitch;
    return mod === 0 || mod === 1; // 2車線道路 (2タイル幅)
  };
  const isSidewalkNextToRoad = (v: number, max: number) => {
    if (v <= 1 || v >= max - 2) return false;
    const mod = (v - 4) % roadPitch;
    return mod === roadPitch - 1 || mod === 2;
  };

  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const i = idx(tx, ty);
      const insideMargin = tx >= 3 && ty >= 3 && tx < width - 3 && ty < height - 3;
      const rx = insideMargin && isRoadAxis(tx, width);
      const ry = insideMargin && isRoadAxis(ty, height);

      if (rx || ry) {
        tiles[i] = TileType.ROAD;
        heights[i] = 0;
      } else if (
        isSidewalkNextToRoad(tx, width) ||
        isSidewalkNextToRoad(ty, height) ||
        tx <= 3 ||
        ty <= 3 ||
        tx >= width - 4 ||
        ty >= height - 4
      ) {
        tiles[i] = TileType.SIDEWALK;
        heights[i] = 0;
      } else {
        // 街区内部: 公園/中庭 か ビル
        const blockX = Math.floor((tx - 4) / roadPitch);
        const blockY = Math.floor((ty - 4) / roadPitch);
        const isParkBlock = (blockX + blockY * 3) % 7 === 0;
        if (isParkBlock) {
          tiles[i] = TileType.PARK;
          heights[i] = 0;
        } else {
          // 街区中心に中庭を少し残す
          const lx = (tx - 4) % roadPitch;
          const ly = (ty - 4) % roadPitch;
          if (lx >= 6 && lx <= 8 && ly >= 6 && ly <= 8 && rng() < 0.5) {
            tiles[i] = TileType.SIDEWALK;
            heights[i] = 0;
          } else {
            tiles[i] = TileType.BUILDING;
            const baseH = mapId === 'shinjuku' ? 4 + Math.floor(rng() * 6) : 2 + Math.floor(rng() * 5);
            heights[i] = baseH;
          }
        }
      }
    }
  }

  // 2. 東京マップ: 皇居お濠（WATER）を中央部に生成（道路タイルは橋として維持）
  if (mapId === 'tokyo') {
    const cx = Math.floor(width / 2);
    const cy = Math.floor(height / 2);
    for (let ty = cy - 10; ty <= cy + 10; ty++) {
      for (let tx = cx - 14; tx <= cx + 14; tx++) {
        const i = idx(tx, ty);
        if (tiles[i] === TileType.ROAD) continue;
        const dx = Math.abs(tx - cx);
        const dy = Math.abs(ty - cy);
        if (dx >= 10 || dy >= 7) {
          tiles[i] = TileType.WATER;
          heights[i] = 0;
        } else {
          tiles[i] = TileType.PARK;
          heights[i] = 0;
        }
      }
    }
  }

  // 3. 山手線全域マップ: 外周環状軌道 (RAIL) とウェイポイント
  const trainLoopWaypoints: Point2D[] = [];
  if (hasCircularTrain) {
    const margin = 2;
    for (let tx = margin; tx < width - margin; tx++) {
      tiles[idx(tx, margin)] = TileType.RAIL;
      tiles[idx(tx, height - 1 - margin)] = TileType.RAIL;
    }
    for (let ty = margin; ty < height - margin; ty++) {
      tiles[idx(margin, ty)] = TileType.RAIL;
      tiles[idx(width - 1 - margin, ty)] = TileType.RAIL;
    }
    trainLoopWaypoints.push(
      { x: (margin + 0.5) * tileSize, y: (margin + 0.5) * tileSize },
      { x: (width - margin - 0.5) * tileSize, y: (margin + 0.5) * tileSize },
      { x: (width - margin - 0.5) * tileSize, y: (height - margin - 0.5) * tileSize },
      { x: (margin + 0.5) * tileSize, y: (height - margin - 0.5) * tileSize }
    );
  }

  // 4. 道路オートタイルビットマスク (N=1, E=2, S=4, W=8) & 緑矢印・停止線
  const roadArrows = new Uint8Array(width * height);
  const stopLines = new Uint8Array(width * height);
  const tunnelBlockers = new Uint8Array(width * height);
  const trafficLightZones: TrafficLightZone[] = [];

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

      const rx = isRoadAxis(tx, width);
      const ry = isRoadAxis(ty, height);
      const mx = (tx - 4) % roadPitch;
      const my = (ty - 4) % roadPitch;

      let arrows = 0;
      if (rx) {
        // 縦道路: 左車線(mx=0)=上(UP), 右車線(mx=1)=下(DOWN)
        if (mx === 0 && (mask & 1)) arrows |= ROAD_ARROW_UP;
        if (mx === 1 && (mask & 4)) arrows |= ROAD_ARROW_DOWN;
      }
      if (ry) {
        // 横道路: 上車線(my=0)=左(LEFT), 下車線(my=1)=右(RIGHT)
        if (my === 0 && (mask & 8)) arrows |= ROAD_ARROW_LEFT;
        if (my === 1 && (mask & 2)) arrows |= ROAD_ARROW_RIGHT;
      }
      // マップ端などで主方向に行けない場合は通行可能な方向へ接続してループを保証
      if (arrows === 0) {
        if (mask & 1) arrows |= ROAD_ARROW_UP;
        if (mask & 2) arrows |= ROAD_ARROW_RIGHT;
        if (mask & 4) arrows |= ROAD_ARROW_DOWN;
        if (mask & 8) arrows |= ROAD_ARROW_LEFT;
      }
      roadArrows[i] = arrows;

      // 交差点中心 (mx===0 && my===0) に信号機ゾーンを配置
      if (rx && ry && mx === 0 && my === 0) {
        const cx = (tx + 1) * tileSize;
        const cy = (ty + 1) * tileSize;
        // 交差点手前タイルに停止線を設定
        if (ty - 1 >= 0 && tiles[idx(tx, ty - 1)] === TileType.ROAD) {
          stopLines[idx(tx, ty - 1)] = 1;
        }
        if (tx + 2 < width && tiles[idx(tx + 2, ty)] === TileType.ROAD) {
          stopLines[idx(tx + 2, ty)] = 1;
        }
        if (ty + 2 < height && tiles[idx(tx + 1, ty + 2)] === TileType.ROAD) {
          stopLines[idx(tx + 1, ty + 2)] = 1;
        }
        if (tx - 1 >= 0 && tiles[idx(tx - 1, ty + 1)] === TileType.ROAD) {
          stopLines[idx(tx - 1, ty + 1)] = 1;
        }
        // 半数以上の主要交差点に信号機を配置（残りは信号なし直進優先交差点）
        if (((tx + ty) / roadPitch) % 2 === 0 || trafficLightZones.length < 4) {
          trafficLightZones.push({
            id: `tl_${tx}_${ty}`,
            x: cx,
            y: cy,
            radius: tileSize * 2.5,
            cycleSec: 12,
            phaseOffsetSec: ((tx + ty) % 3) * 2,
          });
        }
      }
    }
  }

  // 5. 塗装・修理ショップ配置（道路に隣接する街区角）
  const paintShops: Point2D[] = [];
  const shopTx = Math.min(width - 6, 20);
  const shopTy = Math.min(height - 6, 20);
  for (let dy = 0; dy < 2; dy++) {
    for (let dx = 0; dx < 2; dx++) {
      const i = idx(shopTx + dx, shopTy + dy);
      tiles[i] = TileType.PAINT_SHOP;
      heights[i] = 0;
    }
  }
  paintShops.push({
    x: (shopTx + 1) * tileSize,
    y: (shopTy + 1) * tileSize,
  });

  // 5.5 カークラッシャー配置（道路に隣接する街区角）
  const crushers: Point2D[] = [];
  const crushTx = Math.min(width - 6, 34);
  const crushTy = Math.min(height - 6, 20);
  for (let dy = 0; dy < 2; dy++) {
    for (let dx = 0; dx < 2; dx++) {
      const i = idx(crushTx + dx, crushTy + dy);
      tiles[i] = TileType.CRUSHER;
      heights[i] = 0;
    }
  }
  crushers.push({
    x: (crushTx + 1) * tileSize,
    y: (crushTy + 1) * tileSize,
  });

  // 6. スポーン地点・車両・ピックアップ配置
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
  for (let ty = 6; ty < height - 6; ty += roadPitch) {
    for (let tx = 6; tx < width - 6; tx += roadPitch) {
      // 歩道角をスポーン候補に
      if (tiles[idx(tx, ty)] === TileType.SIDEWALK || tiles[idx(tx, ty)] === TileType.PARK) {
        spawnPoints.push({ x: (tx + 0.5) * tileSize, y: (ty + 0.5) * tileSize });
      }
      // 道路上に初期車両
      const roadTx = tx - 2;
      const roadTy = ty - 2;
      if (roadTx > 4 && roadTy > 4 && tiles[idx(roadTx, roadTy)] === TileType.ROAD) {
        vehicleSpawns.push({
          x: (roadTx + 0.5) * tileSize,
          y: (roadTy + 0.5) * tileSize,
          angle: rng() < 0.5 ? 0 : Math.PI / 2,
        });
      }
      // ピックアップアイテム
      if (pickupCounter % 2 === 0) {
        const wId = weaponCycle[(pickupCounter / 2) % weaponCycle.length];
        pickupSpawns.push({
          id: `pk_${pickupCounter}`,
          x: (tx + 1.5) * tileSize,
          y: (ty + 0.5) * tileSize,
          kind: 'weapon',
          weaponId: wId,
        });
      } else {
        const kind = pickupCounter % 6 === 1 ? 'armor' : pickupCounter % 6 === 3 ? 'health' : 'powerup';
        pickupSpawns.push({
          id: `pk_${pickupCounter}`,
          x: (tx + 1.5) * tileSize,
          y: (ty + 0.5) * tileSize,
          kind,
          powerupType: kind === 'powerup' ? 'invuln' : undefined,
        });
      }
      pickupCounter++;
    }
  }

  // スポーン地点が不足した場合の保険
  if (spawnPoints.length < 6) {
    for (let k = 0; k < 6; k++) {
      spawnPoints.push({
        x: (5 + k * 4) * tileSize,
        y: 5 * tileSize,
      });
    }
  }

  // 7. MAP_ZONE / 機能ゾーン / 勢力ゾーン / 駅ゾーン生成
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
      good_car_ratio: 0.35,
      bad_car_ratio: 0.40,
      police_car_ratio: 0.1,
      gang_car_ratio: 0.1,
      carthief_ratio: 0.05,
      ped_density: 600,
      mugger_ratio: 0.05,
      elvis_ratio: 0.02,
      gang_char_ratio: 0.1,
      police_ped_ratio: 0.08,
      gangId: 'gang_alpha',
    },
    {
      id: 'zone_ne',
      name: 'オフィス・高級街北東',
      rect: { x: halfW, y: 0, w: halfW, h: halfH },
      car_density: 700,
      good_car_ratio: 0.5,
      bad_car_ratio: 0.3,
      police_car_ratio: 0.12,
      gang_car_ratio: 0.03,
      carthief_ratio: 0.05,
      ped_density: 500,
      mugger_ratio: 0.03,
      elvis_ratio: 0.03,
      gang_char_ratio: 0.05,
      police_ped_ratio: 0.12,
    },
    {
      id: 'zone_sw',
      name: '下町・工業南西',
      rect: { x: 0, y: halfH, w: halfW, h: halfH },
      car_density: 550,
      good_car_ratio: 0.15,
      bad_car_ratio: 0.55,
      police_car_ratio: 0.06,
      gang_car_ratio: 0.16,
      carthief_ratio: 0.08,
      ped_density: 550,
      mugger_ratio: 0.1,
      elvis_ratio: 0.02,
      gang_char_ratio: 0.18,
      police_ped_ratio: 0.05,
      gangId: 'gang_beta',
    },
    {
      id: 'zone_se',
      name: '歓楽・湾岸南東',
      rect: { x: halfW, y: halfH, w: halfW, h: halfH },
      car_density: 600,
      good_car_ratio: 0.3,
      bad_car_ratio: 0.4,
      police_car_ratio: 0.08,
      gang_car_ratio: 0.14,
      carthief_ratio: 0.08,
      ped_density: 650,
      mugger_ratio: 0.08,
      elvis_ratio: 0.04,
      gang_char_ratio: 0.14,
      police_ped_ratio: 0.06,
      gangId: 'gang_gamma',
    },
  ];

  const facilityZones: FacilityZone[] = [
    { id: 'fac_police_1', kind: 'police_station', x: worldW * 0.25, y: worldH * 0.25, radius: 40 },
    { id: 'fac_fire_1', kind: 'fire_station', x: worldW * 0.75, y: worldH * 0.25, radius: 40 },
    { id: 'fac_hospital_1', kind: 'hospital', x: worldW * 0.25, y: worldH * 0.75, radius: 40 },
    { id: 'fac_church_1', kind: 'church', x: worldW * 0.5, y: worldH * 0.5, radius: 24 },
  ];
  // 道路交差点周辺にバス停ゾーンを複数配置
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
  if (hasCircularTrain && trainLoopWaypoints.length >= 4) {
    const margin = 2;
    // トンネル入口（外周コーナー付近）の遮断設定
    const corners = [
      [margin, margin],
      [width - 1 - margin, margin],
      [width - 1 - margin, height - 1 - margin],
      [margin, height - 1 - margin],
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

    // 北辺と南辺に駅を配置
    const topY = (margin + 0.5) * tileSize;
    const midX = worldW * 0.5;
    trainStations.push({
      id: 'station_north',
      name: '池袋駅',
      entry: { x: midX - 36, y: topY - 6, w: 20, h: 12 },
      stop: { x: midX - 4, y: topY - 6, w: 8, h: 12 },
      platform: { x: midX - 12, y: topY - 8, w: 24, h: 16 },
      exit: { x: midX + 16, y: topY - 6, w: 20, h: 12 },
    });

    const botY = (height - margin - 0.5) * tileSize;
    trainStations.push({
      id: 'station_south',
      name: '品川駅',
      entry: { x: midX + 16, y: botY - 6, w: 20, h: 12 },
      stop: { x: midX - 4, y: botY - 6, w: 8, h: 12 },
      platform: { x: midX - 12, y: botY - 8, w: 24, h: 16 },
      exit: { x: midX - 36, y: botY - 6, w: 20, h: 12 },
    });
  }

  return {
    id: mapId,
    width,
    height,
    tileSize,
    tiles,
    heights,
    roadMask,
    roadArrows,
    stopLines,
    tunnelBlockers,
    spawnPoints,
    vehicleSpawns,
    pickupSpawns,
    paintShops,
    crushers,
    trainLoopWaypoints,
    mapZones,
    facilityZones,
    trafficLightZones,
    gangZones,
    trainStations,
  };
}
