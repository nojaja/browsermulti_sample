/**
 * 縦ルーバー・看板・打ち放しコンクリートの窓枠の形と、柄ごとの立体の選び方（building_variety §5）
 */
import type {
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
} from '../../domain/placement/proceduralStructures';
import { isBlindWall } from '../../domain/placement/structures/blindSides';
import type { WallPattern } from '../../domain/placement/structures/StructureTypes';
import { BALCONY_DEPTH, balconyFaces } from './BalconyMesh';
import {
  boxCap,
  boxFaces,
  flat,
  pointAt,
  recessWalls,
  type ReliefFace,
  type ReliefStrip,
  upright,
  type Vec2,
} from './WallRelief';

/** 奥へ下げた壁の外周と、手前に置く面 */
export interface WallRelief {
  wallRing: Vec2[];
  faces: ReliefFace[];
}

/** 立体を置く層 */
interface Storeys {
  zBottom: number;
  floors: number;
  /** 階の高さ [m] */
  height: number;
  /** 棟ごとの種 */
  seed: number;
  /** 隣の棟に面した、窓のない側面か */
  isBlind: (normal: Vec2) => boolean;
}

/** 縦ルーバーの間隔・厚さと、階ごとの帯の高さ [m] */
const FIN_SPACING = 0.9;
const FIN_THICKNESS = 0.12;
const FIN_BAND_HEIGHT = 0.3;

/** 看板どうしの間、階の下端からの高さ、看板の高さ [m] */
const SIGN_GAP = 0.18;
const SIGN_BOTTOM = 0.3;
const SIGN_HEIGHT = 2.6;
/** 縦に通る看板を付ける最小の間口と、その幅 [m] */
const TOWER_SIGN_FRONTAGE = 5;
const TOWER_SIGN_WIDTH = 1.5;
/** これより広い段は、看板を 2 枚に分ける [m] */
const SIGN_SPLIT_WIDTH = 6;

/** 打ち放しの腰壁の高さ、柱の幅、柱の間隔 [m] */
const SPANDREL_HEIGHT = 0.95;
const PIER_WIDTH = 0.5;
const PIER_SPACING = 2.8;

/**
 * 階ごとの下端
 * @param at 層
 * @returns 標高
 */
function floorLevels(at: Storeys): number[] {
  return Array.from({ length: at.floors }, (_, i) => at.zBottom + i * at.height);
}

/**
 * 下げた範囲の両端をふさぐ壁
 * @param strip 範囲
 * @param at 層
 * @param kind 隣の棟に面していない端の塗り方
 * @returns 面
 */
function endWalls(strip: ReliefStrip, at: Storeys, kind: ReliefFace['kind']): ReliefFace[] {
  return strip.ends.flatMap(({ a, b, normal }) =>
    floorLevels(at).map((z) => upright(a, b, z, z + at.height, at.isBlind(normal) ? 'blind' : kind, 0.62)),
  );
}

/**
 * 縦ルーバー（層の下から上まで通る羽根と、階の境目の帯）
 * @param strip 範囲
 * @param at 層
 * @returns 面
 */
function louverFaces(strip: ReliefStrip, at: Storeys): ReliefFace[] {
  const zTop = at.zBottom + at.floors * at.height;
  const faces = endWalls(strip, at, 'plain');
  for (const edge of strip.fronts) {
    const count = Math.max(2, Math.round(edge.length / FIN_SPACING));
    for (let i = 0; i <= count; i++) {
      const from = ((edge.length - FIN_THICKNESS) * i) / count;
      const range = { from, to: from + FIN_THICKNESS, zBottom: at.zBottom, zTop, near: 0, far: strip.depth };
      faces.push(...boxFaces(edge, range, { kind: 'plain', shade: 0.8 }, 0.5));
    }
    const [a, b] = [pointAt(edge, 0, strip.depth * 0.7), pointAt(edge, edge.length, strip.depth * 0.7)];
    faces.push(...floorLevels(at).map((z) => upright(a, b, z, z + FIN_BAND_HEIGHT, 'plain', 0.36)));
  }
  return faces;
}

/**
 * 看板 1 段の横の区切り（縦に通る看板の幅を除いた範囲を、1〜2 枚に分ける）
 * @param from 範囲の始点 [m]
 * @param to 範囲の終点 [m]
 * @param seed 段ごとの種
 * @returns 看板ごとの [始点, 終点]
 */
function signColumns(from: number, to: number, seed: number): Array<[number, number]> {
  if (to - from < SIGN_SPLIT_WIDTH) return [[from, to]];
  const middle = from + (to - from) * [0.38, 0.5, 0.62][seed % 3];
  return [
    [from, middle - SIGN_GAP / 2],
    [middle + SIGN_GAP / 2, to],
  ];
}

/** 看板 1 枚の範囲と、柄を変える種 */
interface SignBoard {
  span: [number, number];
  zBottom: number;
  zTop: number;
  seed: number;
}

/**
 * 正面を覆う看板の割り付け（片側に縦に通る看板、残りは階ごとの看板）
 * @param length 間口 [m]
 * @param at 層
 * @returns 看板
 */
function layoutSigns(length: number, at: Storeys): SignBoard[] {
  const tower = length >= TOWER_SIGN_FRONTAGE ? TOWER_SIGN_WIDTH : 0;
  const rest = tower > 0 ? tower + SIGN_GAP : 0;
  const isTowerFirst = at.seed % 2 === 0;
  const [from, to] = isTowerFirst ? [rest, length] : [0, length - rest];
  const towerSpan: [number, number] = isTowerFirst ? [0, tower] : [length - tower, length];
  return floorLevels(at).flatMap((z, i) => {
    const zBottom = z + SIGN_BOTTOM;
    const boards = signColumns(from, to, at.seed + i).map((span, k) => ({
      span,
      zBottom,
      zTop: zBottom + SIGN_HEIGHT,
      seed: 1 + i * 2 + k,
    }));
    // 縦に通る看板は階ごとに区切って積む（1 階分に 1 文字を描く）
    return tower > 0 ? [...boards, { span: towerSpan, zBottom: z, zTop: z + at.height, seed: 0 }] : boards;
  });
}

/**
 * 正面を覆う看板
 * @param strip 範囲
 * @param at 層
 * @returns 面
 */
function signFaces(strip: ReliefStrip, at: Storeys): ReliefFace[] {
  const boards = strip.fronts.flatMap((edge) =>
    layoutSigns(edge.length, at).flatMap(({ span: [from, to], zBottom, zTop, seed }) => {
      const range = { from, to, zBottom, zTop, near: 0, far: strip.depth };
      return [
        ...boxFaces(edge, range, { kind: 'sign', shade: 1, seed }, 0.22),
        boxCap(edge, range, zTop, 0.5),
        boxCap(edge, range, zBottom, 0.16),
      ];
    }),
  );
  return [...endWalls(strip, at, 'plain'), ...boards];
}

/**
 * 打ち放しコンクリートの深い窓枠（階ごとの腰壁と、窓の両脇の柱）
 * @param strip 範囲
 * @param at 層
 * @returns 面
 */
function concreteFaces(strip: ReliefStrip, at: Storeys): ReliefFace[] {
  const faces = endWalls(strip, at, 'concrete');
  for (const edge of strip.fronts) {
    const bays = Math.max(1, Math.round(edge.length / PIER_SPACING));
    const width = Math.min(PIER_WIDTH, edge.length / 4);
    for (const z of floorLevels(at)) {
      const sill = z + SPANDREL_HEIGHT;
      faces.push(
        upright(edge.a, edge.b, z, sill, 'concrete'),
        boxCap(edge, { from: 0, to: edge.length, zBottom: z, zTop: sill, near: 0, far: strip.depth }, sill, 0.56),
      );
      for (let i = 0; i <= bays; i++) {
        const from = ((edge.length - width) * i) / bays;
        const range = { from, to: from + width, zBottom: sill, zTop: z + at.height, near: 0, far: strip.depth };
        faces.push(...boxFaces(edge, range, { kind: 'concrete', shade: 1 }, 0.36));
      }
    }
  }
  return faces;
}

/** 柄ごとの立体 */
interface ReliefSpec {
  /** 壁を下げる量の上限 [m] */
  depth: number;
  /** 背面は平らなままにするか */
  frontOnly?: boolean;
  faces: (strip: ReliefStrip, at: Storeys) => ReliefFace[];
}

const RELIEFS: Readonly<Partial<Record<WallPattern, ReliefSpec>>> = {
  balcony: {
    depth: BALCONY_DEPTH,
    /**
     * 階ごとのバルコニー
     * @param strip 範囲
     * @param at 層
     * @returns 面
     */
    faces: (strip, at) => floorLevels(at).flatMap((z) => balconyFaces(strip, z, at.height, at.isBlind)),
  },
  louver: { depth: 0.5, faces: louverFaces },
  signs: { depth: 0.4, frontOnly: true, faces: signFaces },
  concrete: { depth: 0.6, faces: concreteFaces },
};

/**
 * 層の壁の凹凸
 * @param b 建物記述子
 * @param layer 層記述子
 * @param ring 層の外周
 * @returns 奥へ下げた壁の外周と、手前に置く面（平らな柄では元の外周と空の列）
 */
export function planWallRelief(
  b: ProceduralBuildingDescriptor,
  layer: ProceduralBuildingLayer,
  ring: Vec2[],
): WallRelief {
  const spec = layer.wallPattern && RELIEFS[layer.wallPattern];
  if (!spec) return { wallRing: ring, faces: [] };
  const { wallRing, strips } = recessWalls(ring, b.facingRad, spec.depth, spec.frontOnly);
  const at: Storeys = {
    zBottom: layer.zBottom,
    floors: layer.repeatY,
    height: layer.height / layer.repeatY,
    seed: Math.abs(Math.round(b.x * 10) * 7 + Math.round(b.y * 10) * 13),
    /**
     * @param normal 外向きの法線
     * @returns 窓のない側面なら true
     */
    isBlind: (normal) => isBlindWall(b, ...normal),
  };
  const faces = strips.flatMap((strip) => spec.faces(strip, at));
  // 上の階が後退するときに、下げた範囲の上が抜けて見えないようにふさぐ
  if (layer.wallPattern !== 'balcony') {
    faces.push(...strips.map((strip) => flat(strip.ring, layer.zBottom + layer.height, 0.7)));
  }
  return { wallRing, faces };
}
