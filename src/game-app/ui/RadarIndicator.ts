import { CHUNK_METERS } from '../../domain/schema/mapSchema';
import { PLAYER_COLORS, PLAYER_CONFIG } from '../game/constants';

/** 遠距離方向矢印のサイズ・透明度減衰を開始する距離（メートル） */
const FAR_FADE_START_METERS = 50;
/** 遠距離方向矢印が完全透明（非表示）になる距離（2チャンク分 = 400m） */
const FAR_FADE_END_METERS = CHUNK_METERS * 2;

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
  /** 画面の端へ移動中なら、その端の位置（ワールド）と進み具合（0 = 公転の位置、1 = 端。ScreenPointer の transition） */
  edgeWorldX?: number;
  edgeWorldY?: number;
  edgeBlend?: number;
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
 * 処理名: レーダー方向インジケータ算出
 * 処理概要: 自機から見た他プレイヤーの角度・距離・色・タッグ状態を算出する（死亡・透明化中は除外）。
 * 実装理由: 画面外や遠方の対戦相手の位置関係を公転矢印で把握できるようにするため。
 * @param self 自機の位置情報
 * @param self.id 自機プレイヤーID
 * @param self.x 自機X座標
 * @param self.y 自機Y座標
 * @param others 他プレイヤー情報配列
 * @returns 表示対象となる方向インジケータ配列
 */
export function computeRadarIndicators(
  self: { id: string; x: number; y: number },
  others: RadarTargetInput[],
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
 * 処理名: 公転方向矢印位置算出
 * 処理概要: 自機周囲のリング半径（徒歩0.7ブロック/車両1.1ブロック）上の矢印座標と近接フェードを算出する。
 * 実装理由: 近い相手ほど矢印を小さく半透明にして視界の邪魔にならないようにするため。
 * @param selfX 自機X座標
 * @param selfY 自機Y座標
 * @param inVehicle 車両乗車中か否か
 * @param indicators 方向インジケータ配列
 * @param proximityThresholdMeters 近接フェードを開始する距離（メートル）
 * @returns ワールド座標・透明度・スケール付きの公転矢印配列
 */
export function computeOrbitArrowPositions(
  selfX: number,
  selfY: number,
  inVehicle: boolean,
  indicators: RadarIndicator[],
  proximityThresholdMeters = 6.0,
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
    } else if (ind.distanceMeters > FAR_FADE_START_METERS) {
      const farRatio = Math.min(
        1,
        (ind.distanceMeters - FAR_FADE_START_METERS) / Math.max(1, FAR_FADE_END_METERS - FAR_FADE_START_METERS),
      );
      alpha = Math.max(0, 1 - farRatio);
      scale = Math.max(0.35, 1 - 0.65 * farRatio);
    }

    const t = ind.edgeBlend ?? 0;
    if (t > 0) {
      return {
        ...ind,
        worldX: worldX + ((ind.edgeWorldX ?? worldX) - worldX) * t,
        worldY: worldY + ((ind.edgeWorldY ?? worldY) - worldY) * t,
        alpha: alpha + (1 - alpha) * t,
        scale: scale + (1 - scale) * t,
      };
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
 * 処理名: ワールドネームタグ算出
 * 処理概要: 他プレイヤーの頭上表示位置とカラーを算出しネームタグ情報配列を返す。
 * 実装理由: 自機以外かつ生存・非透明状態のプレイヤー頭上へ名前を表示するため。
 * @param selfId 自機プレイヤーID
 * @param players 対象プレイヤー情報配列
 * @returns 描画用ワールドネームタグ配列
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
