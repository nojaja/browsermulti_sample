/**
 * 道路沿いの街灯（道路照明。visual_update_daytime_tokyo_spec §10.8）
 *
 * 地上の道路の左右の歩道の、車道との境（縁石から歩道側へ 0.5m）に、30m 間隔で街灯を置く。
 * 左右は 15m ずらして互い違いにし、区間の両端（交差点側）12m には置かない。灯具は車道側を向く。
 * マップデータには保存せず、道路網から決定論的に作る。
 */

import { evenPositions } from '../math/cellGrid';
import { pointAtDistance, polylineLength } from '../road/centerline';
import { DECK_LIGHT_HEIGHT, type DeckLight } from '../road/deckFittings';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from '../road/profiles';
import { getCachedRoadLayout } from '../road/roadLayout';
import type { MapEdge, MapProject } from '../schema/mapSchema';
import { type GlowQuad, poolQuad } from '../vfx/nightLights';
import type { ShadowCaster } from './projectedShadow';

/** 街灯 1 本 */
export interface StreetLightPlacement {
  edgeId: string;
  side: 'left' | 'right';
  /** 中心線に沿った位置 [m]（区間の始まりから） */
  along: number;
  /** 柱の足元 */
  x: number;
  y: number;
  /** 足元の高さ [m] */
  z: number;
  /** 灯具の向き（車道側）[rad] */
  angle: number;
  /** 柱の高さ [m] */
  height: number;
  /** 腕の先（灯具の中心）の位置 */
  headX: number;
  headY: number;
  /** 照らす路面の四隅（高架の照明だけ。省略時は灯具の真下の地面を丸く照らす） */
  pool?: GlowQuad['corners'];
}

/** 間隔・両端の空き・左右のずれ [m] */
export const STREET_LIGHT_SPACING = 30;
export const STREET_LIGHT_END_MARGIN = 12;
export const STREET_LIGHT_STAGGER = 15;
/** 縁石から歩道側への位置 [m] */
export const STREET_LIGHT_CURB_INSET = 0.5;
/** 置く歩道の最小の幅 [m] */
export const STREET_LIGHT_MIN_SIDEWALK = 1.5;
/** 柱の高さ（信号機の柱と同じ）[m] */
export const STREET_LIGHT_HEIGHT = 5.6;
/** 柱の太さ・腕の長さと太さ・灯具の大きさ [m] */
export const STREET_LIGHT_POLE_WIDTH = 0.18;
export const STREET_LIGHT_ARM = 1.8;
export const STREET_LIGHT_ARM_WIDTH = 0.1;
export const STREET_LIGHT_LUMINAIRE_LENGTH = 0.7;
export const STREET_LIGHT_LUMINAIRE_WIDTH = 0.3;
export const STREET_LIGHT_LUMINAIRE_THICKNESS = 0.15;
/** 地図の配置物の街灯からこの距離以内には置かない [m] */
export const STREET_LIGHT_LAMP_CLEARANCE = 10;
/** 路面の光だまりの半径（柱の高さに対する割合）・色・浮かせる高さ */
export const STREET_LIGHT_POOL_RADIUS_RATIO = 1.75;
export const STREET_LIGHT_POOL_RGB: readonly [number, number, number] = [0.28, 0.27, 0.24];
export const STREET_LIGHT_POOL_AMBER_RGB: readonly [number, number, number] = [0.3, 0.22, 0.14];
export const STREET_LIGHT_POOL_LED_RGB: readonly [number, number, number] = [0.25, 0.3, 0.36];
const STREET_LIGHT_POOL_LIFT = 0.07;
/** 灯具の上面の発光面の色 */
const STREET_LIGHT_FACE_RGB: readonly [number, number, number] = [0.78, 0.72, 0.6];
const STREET_LIGHT_FACE_LED_RGB: readonly [number, number, number] = [0.74, 0.8, 0.88];

/**
 * 文字列（エッジID）から決定論的に 0〜1 のハッシュ値を返す
 * @param id 文字列
 * @returns 0〜1
 */
function edgeHash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967295;
}

/**
 * 1 つの辺の片側に街灯を並べる
 * @param edge 辺
 * @param base 中心線（交差点を除いた区間）
 * @param side 左右
 * @param groundAt 地面の高さ
 * @param out 出力先
 */
function pushSide(
  edge: MapEdge,
  base: Array<[number, number]>,
  side: 'left' | 'right',
  groundAt: (x: number, y: number) => number,
  out: StreetLightPlacement[],
): void {
  const pattern = side === 'left' ? edge.sidewalkLeft : edge.sidewalkRight;
  if ((SIDEWALK_WIDTH_METERS[pattern] ?? 0) < STREET_LIGHT_MIN_SIDEWALK) return;
  const len = polylineLength(base);
  const off = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + STREET_LIGHT_CURB_INSET;
  const sign = side === 'left' ? 1 : -1;
  const start = STREET_LIGHT_END_MARGIN + (side === 'right' ? STREET_LIGHT_STAGGER : 0);
  for (const s of evenPositions(start, len - STREET_LIGHT_END_MARGIN, STREET_LIGHT_SPACING)) {
    const { point, tangent } = pointAtDistance(base, s);
    const nx = -tangent[1] * sign;
    const ny = tangent[0] * sign;
    const x = point[0] + nx * off;
    const y = point[1] + ny * off;
    out.push({
      edgeId: edge.id,
      side,
      along: s,
      x,
      y,
      z: groundAt(x, y),
      angle: Math.atan2(-ny, -nx),
      height: STREET_LIGHT_HEIGHT,
      headX: x - nx * STREET_LIGHT_ARM,
      headY: y - ny * STREET_LIGHT_ARM,
    });
  }
}

/**
 * 地上の道路の歩道に沿って街灯を置く（決定論的）
 * @param project マップ
 * @param groundAt 地面の高さ（歩道の上面を含む）
 * @returns 街灯
 */
export function planStreetLights(
  project: MapProject,
  groundAt: (x: number, y: number) => number,
): StreetLightPlacement[] {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const lamps = (project.objects ?? []).filter((o) => o.kind === 'lamp');
  const clearSq = STREET_LIGHT_LAMP_CLEARANCE * STREET_LIGHT_LAMP_CLEARANCE;
  const out: StreetLightPlacement[] = [];
  for (const edge of project.edges) {
    if (edge.kind !== 'road' || edge.elevationMode !== 'ground') continue;
    const base = layout.edges.get(edge.id)?.base;
    if (!base || base.length < 2) continue;
    pushSide(edge, base, 'left', groundAt, out);
    pushSide(edge, base, 'right', groundAt, out);
  }
  return out.filter((l) => lamps.every((o) => (o.x - l.x) ** 2 + (o.y - l.y) ** 2 > clearSq));
}

/** 高架の照明の光だまりを、路面から浮かせる高さ [m] */
const DECK_POOL_LIFT = 0.2;

/**
 * 高架の照明柱を、街灯と同じ形にする（road_geometry_and_junction §9.8）
 * @param light 高架の照明柱
 * @returns 街灯
 */
export function deckStreetLight(light: DeckLight): StreetLightPlacement {
  const { x, y, angle } = light;
  const [a, b, c, d] = light.pool.map(([px, py, z]): [number, number, number] => [px, py, z + DECK_POOL_LIFT]);
  return {
    ...light,
    height: DECK_LIGHT_HEIGHT,
    headX: x + Math.cos(angle) * STREET_LIGHT_ARM,
    headY: y + Math.sin(angle) * STREET_LIGHT_ARM,
    pool: [a, b, c, d],
  };
}

/**
 * 柱の足元から向きに沿った直方体の断面（中心・長さ・幅）
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param angle 長さの向き
 * @param length 長さ
 * @param width 幅
 * @returns 4 隅
 */
function rect(cx: number, cy: number, angle: number, length: number, width: number): Array<[number, number]> {
  const ax = Math.cos(angle) * (length / 2);
  const ay = Math.sin(angle) * (length / 2);
  const nx = -Math.sin(angle) * (width / 2);
  const ny = Math.cos(angle) * (width / 2);
  return [
    [cx - ax - nx, cy - ay - ny],
    [cx + ax - nx, cy + ay - ny],
    [cx + ax + nx, cy + ay + ny],
    [cx - ax + nx, cy - ay + ny],
  ];
}

/** 街灯の部品（直方体） */
export interface StreetLightPart {
  polygon: Array<[number, number]>;
  /** 下端・上端の高さ（足元から）[m] */
  z0: number;
  z1: number;
  kind: 'pole' | 'arm' | 'luminaire';
}

/**
 * 街灯の部品（柱・腕・灯具）
 * @param l 街灯
 * @returns 部品
 */
export function streetLightParts(l: StreetLightPlacement): StreetLightPart[] {
  const h = l.height;
  const reach = STREET_LIGHT_ARM + STREET_LIGHT_LUMINAIRE_LENGTH / 2;
  const ux = Math.cos(l.angle);
  const uy = Math.sin(l.angle);
  return [
    { polygon: rect(l.x, l.y, l.angle, STREET_LIGHT_POLE_WIDTH, STREET_LIGHT_POLE_WIDTH), z0: 0, z1: h, kind: 'pole' },
    {
      polygon: rect(l.x + (ux * reach) / 2, l.y + (uy * reach) / 2, l.angle, reach, STREET_LIGHT_ARM_WIDTH),
      z0: h - STREET_LIGHT_ARM_WIDTH,
      z1: h,
      kind: 'arm',
    },
    {
      polygon: rect(l.headX, l.headY, l.angle, STREET_LIGHT_LUMINAIRE_LENGTH, STREET_LIGHT_LUMINAIRE_WIDTH),
      z0: h - STREET_LIGHT_LUMINAIRE_THICKNESS,
      z1: h + 0.02,
      kind: 'luminaire',
    },
  ];
}

/**
 * 街灯の影を落とす物体（柱と、宙に浮いた腕と灯具をまとめた板）
 * @param l 街灯
 * @returns 影を落とす物体
 */
export function streetLightShadowCasters(l: StreetLightPlacement): ShadowCaster[] {
  const [pole, arm, lum] = streetLightParts(l);
  // 腕と灯具をまとめた矩形（車道側へ伸びる細長い板）
  const reach = STREET_LIGHT_ARM + STREET_LIGHT_LUMINAIRE_LENGTH / 2;
  const ux = Math.cos(l.angle);
  const uy = Math.sin(l.angle);
  const head = rect(l.x + (ux * reach) / 2, l.y + (uy * reach) / 2, l.angle, reach, STREET_LIGHT_LUMINAIRE_WIDTH);
  return [
    { polygon: pole.polygon, height: pole.z1 },
    { polygon: head, baseHeight: lum.z0, height: arm.z1 },
  ];
}

/**
 * 街灯の夜の光（灯具の真下の路面の光だまりと、灯具の上面の発光面）
 * @param l 街灯
 * @param groundAt 地面の高さ
 * @returns 光る板
 */
export function streetLightGlowQuads(l: StreetLightPlacement, groundAt: (x: number, y: number) => number): GlowQuad[] {
  const isLed = edgeHash(l.edgeId) >= 0.45;
  const poolRgb = isLed ? STREET_LIGHT_POOL_LED_RGB : STREET_LIGHT_POOL_AMBER_RGB;
  const faceRgb = isLed ? STREET_LIGHT_FACE_LED_RGB : STREET_LIGHT_FACE_RGB;
  const pool: GlowQuad = l.pool
    ? { corners: l.pool, rgb: poolRgb, pool: true, fixed: true }
    : poolQuad(
        l.headX,
        l.headY,
        groundAt(l.headX, l.headY) + STREET_LIGHT_POOL_LIFT,
        l.height * STREET_LIGHT_POOL_RADIUS_RATIO,
        poolRgb,
      );
  const top = l.z + l.height + 0.03;
  const c = rect(l.headX, l.headY, l.angle, STREET_LIGHT_LUMINAIRE_LENGTH * 0.9, STREET_LIGHT_LUMINAIRE_WIDTH * 0.8);
  const face: GlowQuad = {
    corners: [
      [c[0][0], c[0][1], top],
      [c[1][0], c[1][1], top],
      [c[2][0], c[2][1], top],
      [c[3][0], c[3][1], top],
    ],
    rgb: faceRgb,
    pool: false,
  };
  return [pool, face];
}
