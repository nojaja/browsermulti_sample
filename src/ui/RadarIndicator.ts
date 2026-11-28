import { PLAYER_COLORS, PLAYER_CONFIG } from '../game/constants';

export interface RadarTargetInput {
  id: string;
  x: number;
  y: number;
  alive: boolean;
  invisTimer: number;
  colorIndex: number;
  isTagTarget: boolean;
}

export interface RadarIndicator {
  id: string;
  angleRad: number;
  distanceMeters: number;
  colorHex: string;
  isTagTarget: boolean;
}

export interface OrbitArrowPosition extends RadarIndicator {
  worldX: number;
  worldY: number;
  alpha: number;
  scale: number;
}

export interface NameTagInput {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  alive: boolean;
  invisTimer: number;
  colorIndex: number;
  inVehicle: boolean;
}

export interface WorldNameTag {
  id: string;
  name: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  colorHex: string;
  inVehicle: boolean;
}

/**
 * 自機周囲に表示する対戦相手方向矢印の算出
 * 透明化中 (invisTimer > 0) または死亡中の相手は非表示
 */
export function computeRadarIndicators(
  self: { id: string; x: number; y: number },
  others: RadarTargetInput[]
): RadarIndicator[] {
  const out: RadarIndicator[] = [];
  for (const o of others) {
    if (o.id === self.id || !o.alive || o.invisTimer > 0) continue;
    const dx = o.x - self.x;
    const dy = o.y - self.y;
    out.push({
      id: o.id,
      angleRad: Math.atan2(dy, dx),
      distanceMeters: Math.hypot(dx, dy),
      colorHex: PLAYER_COLORS[o.colorIndex % PLAYER_COLORS.length],
      isTagTarget: o.isTagTarget,
    });
  }
  return out;
}

/**
 * 仕様 4.2.3: 公転型方向矢印のワールド座標・近接フェード算出
 * 徒歩時 0.7 ブロック、車両乗車時 1.1 ブロック（1ブロック = 4.0m）
 */
export function computeOrbitArrowPositions(
  selfX: number,
  selfY: number,
  inVehicle: boolean,
  indicators: RadarIndicator[],
  proximityThresholdMeters = 6.0
): OrbitArrowPosition[] {
  const ringBlocks = inVehicle ? 1.1 : 0.7;
  const ringMeters = ringBlocks * PLAYER_CONFIG.tileSizeMeters;

  return indicators.map((ind) => {
    const worldX = selfX + ringMeters * Math.cos(ind.angleRad);
    const worldY = selfY + ringMeters * Math.sin(ind.angleRad);

    let alpha = 1.0;
    let scale = 1.0;
    if (ind.distanceMeters < proximityThresholdMeters) {
      const ratio = Math.max(0, ind.distanceMeters / Math.max(0.001, proximityThresholdMeters));
      alpha = Math.max(0.15, ratio);
      scale = 0.55 + 0.45 * ratio;
    }

    return {
      ...ind,
      worldX,
      worldY,
      alpha,
      scale,
    };
  });
}

/**
 * 仕様 3.4: エンティティ追従ネームタグ座標算出
 */
export function computeNameTags(selfId: string, players: NameTagInput[]): WorldNameTag[] {
  const out: WorldNameTag[] = [];
  for (const p of players) {
    if (p.id === selfId || !p.alive || p.invisTimer > 0) continue;
    out.push({
      id: p.id,
      name: p.name,
      worldX: p.x,
      worldY: p.y + (p.inVehicle ? 1.4 : 0.9),
      worldZ: p.z,
      colorHex: PLAYER_COLORS[p.colorIndex % PLAYER_COLORS.length],
      inVehicle: p.inVehicle,
    });
  }
  return out;
}
