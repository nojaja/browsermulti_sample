import { CityMapData, TileType } from '../map/MapData';

/**
 * 仕様 3章: Zファイティング完全防止のための描画パス・深度オフセット規約
 * (1タイル = 4.0m だが高度オフセットはブロック換算 0.01〜0.04 相当を厳密維持)
 */
export const RENDER_LAYERS = {
  TERRAIN: { yOffset: 0.0, renderOrder: 1 },
  DECAL: { yOffset: 0.04, renderOrder: 2 },
  SHADOW: { yOffset: 0.08, renderOrder: 3 },
  VEHICLE: { yOffset: 0.12, renderOrder: 4 },
  PED: { yOffset: 0.16, renderOrder: 5 },
  XRAY: { yOffset: 0.16, renderOrder: 7 },
  VFX: { yOffset: 0.25, renderOrder: 8 },
} as const;

export type TimeOfDay = 'noon' | 'dusk' | 'night';

export interface TimeOfDayPalette {
  mode: TimeOfDay;
  skyHex: number;
  ambientHex: number;
  ambientIntensity: number;
  sunHex: number;
  sunIntensity: number;
  shadowTintRgb: [number, number, number]; // 青〜青紫シフト LUT
  enableHeadlights: boolean;
}

const TIME_PALETTES: Record<TimeOfDay, TimeOfDayPalette> = {
  noon: {
    mode: 'noon',
    skyHex: 0x0f172a,
    ambientHex: 0xffffff,
    ambientIntensity: 0.8,
    sunHex: 0xfffbeb,
    sunIntensity: 0.85,
    shadowTintRgb: [0.68, 0.74, 0.88],
    enableHeadlights: false,
  },
  dusk: {
    mode: 'dusk',
    skyHex: 0x1e1b2e,
    ambientHex: 0xc4b5fd,
    ambientIntensity: 0.45,
    sunHex: 0xfb923c,
    sunIntensity: 0.65,
    shadowTintRgb: [0.46, 0.48, 0.68],
    enableHeadlights: true,
  },
  night: {
    mode: 'night',
    skyHex: 0x050811,
    ambientHex: 0x64748b,
    ambientIntensity: 0.25,
    sunHex: 0x38bdf8,
    sunIntensity: 0.3,
    shadowTintRgb: [0.35, 0.40, 0.60],
    enableHeadlights: true,
  },
};

export function getTimeOfDayPalette(mode: TimeOfDay): TimeOfDayPalette {
  return TIME_PALETTES[mode];
}

/**
 * 仕様 1.2 / 2.2節 Layer 1: 建物による静的 LID Shading (0〜3 の4段階陰影レベル)
 * 太陽方向からのビル高さによる遮蔽を事前ベイクする
 */
export function computeBuildingLidShading(
  map: CityMapData,
  sunDir: { x: number; y: number } = { x: 1, y: 1 }
): Uint8Array {
  const levels = new Uint8Array(map.width * map.height);
  const len = Math.hypot(sunDir.x, sunDir.y) || 1;
  const dx = -sunDir.x / len; // 太陽と逆方向にあるビルをチェック
  const dy = -sunDir.y / len;

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const idx = ty * map.width + tx;
      if (map.tiles[idx] === TileType.BUILDING) {
        levels[idx] = 0;
        continue;
      }

      let maxShadow = 0;
      for (let step = 1; step <= 4; step++) {
        const sx = Math.round(tx + dx * step);
        const sy = Math.round(ty + dy * step);
        if (sx < 0 || sy < 0 || sx >= map.width || sy >= map.height) break;
        const sIdx = sy * map.width + sx;
        if (map.tiles[sIdx] === TileType.BUILDING) {
          const baseZ = map.baseElevations ? map.baseElevations[sIdx] : 0;
          const h = map.heights[sIdx] + baseZ * 0.5;
          if (h >= step * 1.5) {
            maxShadow = Math.max(maxShadow, step === 1 ? 3 : step === 2 ? 2 : 1);
          }
        }
      }
      levels[idx] = maxShadow;
    }
  }
  return levels;
}

/**
 * 仕様 2.2節 Layer 2: 動的ドロップシャドウ位置算出
 * p_shadow = p_xy + L_xy * (k0 + k1 * deltaH)
 */
export function computeDropShadowOffset(
  entityX: number,
  entityY: number,
  entityZ: number,
  groundZ = 0,
  sunDirXY: { x: number; y: number } = { x: 0.707, y: 0.707 }
): { x: number; y: number; groundY: number } {
  const deltaH = Math.max(0, entityZ - groundZ);
  const k0 = 0.28;
  const k1 = 0.55;
  const offset = k0 + k1 * deltaH;
  return {
    x: entityX + sunDirXY.x * offset,
    y: entityY + sunDirXY.y * offset,
    groundY: groundZ + RENDER_LAYERS.SHADOW.yOffset,
  };
}

/**
 * 仕様 2.2節 Layer 3: 6段階バンド量子化によるピクセルアート調光減衰
 */
export function quantizeLightBand(intensity: number): number {
  const clamped = Math.max(0, Math.min(1, intensity));
  if (clamped <= 0) return 0;
  return Math.ceil(Math.pow(clamped, 0.8) * 6.0) / 6.0;
}

/**
 * 仕様 2.2節 Layer 3: 2D 壁遮蔽判定（光源と目標点の間に BUILDING タイルがあるか）
 */
export function isLightOccludedByBuilding(
  map: CityMapData,
  originX: number,
  originY: number,
  targetX: number,
  targetY: number
): boolean {
  const dist = Math.hypot(targetX - originX, targetY - originY);
  if (dist < 0.1) return false;
  const stepSize = map.tileSize * 0.4;
  const steps = Math.ceil(dist / stepSize);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const wx = originX + (targetX - originX) * t;
    const wy = originY + (targetY - originY) * t;
    const tx = Math.floor(wx / map.tileSize);
    const ty = Math.floor(wy / map.tileSize);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    if (map.tiles[ty * map.width + tx] === TileType.BUILDING) {
      return true;
    }
  }
  return false;
}
