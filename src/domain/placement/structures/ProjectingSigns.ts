/**
 * 建物の袖看板の位置と色
 */
import { signedArea } from '../../math/bounds';
import { insetPolygonRingUniform, outwardEdgeNormal } from './PolygonOps';
import { isNearAnyRoad, minDistToRoadSegments } from './RoadClearance';
import type { BuildingKind, ProceduralBuildingLayer, ProjectingSignDescriptor, RoadSegmentRef } from './StructureTypes';

const SIGN_COLORS = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xe2e8f0, 0xec4899] as const;

const SIGN_PROTRUDE_METERS = 1.0;

const SIGN_WALL_EMBED_METERS = 0.18;
/** 壁面から看板の中心までの距離 [m] */
const SIGN_CENTER_FROM_WALL = SIGN_PROTRUDE_METERS * 0.5 - SIGN_WALL_EMBED_METERS;
/** 看板を付けられる壁面の最小の長さ [m] */
const MIN_SIGN_WALL_LENGTH = 1.5;

/**
 * 縦並びの袖看板配列を生成する
 * @param sx 配置X
 * @param sy 配置Y
 * @param startZ 開始Z
 * @param angleRad 壁法線方向の回転角 (rad)
 * @param hash ハッシュ値
 * @returns 袖看板配列
 */
function createVerticalSignStack(
  sx: number,
  sy: number,
  startZ: number,
  angleRad: number,
  hash: number,
): ProjectingSignDescriptor[] {
  const stackCount = (hash >> 9) % 5 === 0 ? 1 : 2 + ((hash >> 10) % 2);
  const signH = 1.35;
  const gap = 0.25;
  const signs: ProjectingSignDescriptor[] = [];
  for (let i = 0; i < stackCount; i++) {
    signs.push({
      x: sx,
      y: sy,
      zBottom: startZ + i * (signH + gap),
      height: signH,
      width: SIGN_PROTRUDE_METERS,
      depth: 0.28,
      angleRad,
      colorHex: SIGN_COLORS[(hash >> (4 + i * 3)) % SIGN_COLORS.length],
    });
  }
  return signs;
}

/** 建物の壁面 1 枚 */
interface WallFace {
  /** 中央の X */
  mx: number;
  /** 中央の Y */
  my: number;
  /** 外向きの向き X（単位ベクトル） */
  nx: number;
  /** 外向きの向き Y */
  ny: number;
  /** 長さ [m] */
  length: number;
}

/** 看板を付ける位置と向き */
interface SignAnchor {
  sx: number;
  sy: number;
  angleRad: number;
}

/**
 * 多角形の敷地の壁面のうち、看板を付けられる長さのものを返す
 * @param poly 建物フットプリント多角形
 * @param insetMeters インセット量
 * @returns 壁面
 */
function polygonFaces(poly: ReadonlyArray<[number, number]>, insetMeters: number): WallFace[] {
  const ring = insetPolygonRingUniform(poly, insetMeters);
  const isCcw = signedArea(ring) >= 0;
  return ring
    .map((a, i): WallFace => {
      const b = ring[(i + 1) % ring.length];
      const [nx, ny] = outwardEdgeNormal(a, b, isCcw);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { mx: (a[0] + b[0]) * 0.5, my: (a[1] + b[1]) * 0.5, nx, ny, length };
    })
    .filter((face) => face.length >= MIN_SIGN_WALL_LENGTH);
}

/**
 * 複数の矩形からなるビル（テトロミノ型等）の壁面のうち、ほかの矩形に隠れていないものを返す
 * @param parts 矩形パーツ
 * @param insetMeters インセット量
 * @returns 壁面
 */
function exposedPartFaces(
  parts: ReadonlyArray<{ x: number; y: number; w: number; d: number }>,
  insetMeters: number,
): WallFace[] {
  const rects = parts.map((p) => ({
    x: p.x,
    y: p.y,
    hw: Math.max(1.2, p.w - insetMeters * 2) * 0.5,
    hd: Math.max(1.2, p.d - insetMeters * 2) * 0.5,
  }));
  const faces = rects.flatMap((r): WallFace[] => [
    { mx: r.x + r.hw, my: r.y, nx: 1, ny: 0, length: r.hd * 2 },
    { mx: r.x - r.hw, my: r.y, nx: -1, ny: 0, length: r.hd * 2 },
    { mx: r.x, my: r.y + r.hd, nx: 0, ny: 1, length: r.hw * 2 },
    { mx: r.x, my: r.y - r.hd, nx: 0, ny: -1, length: r.hw * 2 },
  ]);
  return faces.filter(({ mx, my, nx, ny }) => {
    const [px, py] = [mx + nx * 0.2, my + ny * 0.2];
    return !rects.some((r) => Math.abs(px - r.x) < r.hw - 0.05 && Math.abs(py - r.y) < r.hd - 0.05);
  });
}

/**
 * 道路に最も近い壁面に、看板を付ける位置を決める
 * @param faces 壁面の候補
 * @param hash 決定論ハッシュ（壁に沿って左・中央・右のどこに付けるか）
 * @param roadSegments 道路線分列
 * @returns 看板の位置（候補が無ければ null）
 */
function anchorOnNearestFace(
  faces: readonly WallFace[],
  hash: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): SignAnchor | null {
  if (faces.length === 0) return null;
  const dists = faces.map((face) => minDistToRoadSegments(face.mx, face.my, roadSegments));
  const { mx, my, nx, ny, length } = faces[dists.indexOf(Math.min(...dists))];
  const maxSlide = Math.max(0, length * 0.5 - 1.2);
  const slide = (((hash >> 11) % 3) - 1) * Math.min(1.5, maxSlide);
  return {
    sx: mx - ny * slide + nx * SIGN_CENTER_FROM_WALL,
    sy: my + nx * slide + ny * SIGN_CENTER_FROM_WALL,
    angleRad: Math.atan2(ny, nx),
  };
}

/**
 * 軸並行箱ビルの道路側壁面アンカー座標と外向き角度を算出する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 建物幅
 * @param d 建物奥行
 * @param facingRad 建物の向き
 * @param insetMeters インセット量
 * @param hash ハッシュ値
 * @returns 壁面アンカー情報
 */
function resolveAxisSignAnchor(
  bx: number,
  by: number,
  w: number,
  d: number,
  facingRad: number,
  insetMeters: number,
  hash: number,
): SignAnchor {
  const dirX = Math.round(Math.cos(facingRad));
  const dirY = Math.round(Math.sin(facingRad));
  const alongX = Math.abs(dirX) >= Math.abs(dirY);
  const nx = alongX ? Math.sign(dirX) || 1 : 0;
  const ny = alongX ? 0 : Math.sign(dirY) || 1;
  const wallDist = (alongX ? w : d) * 0.5 - insetMeters + SIGN_CENTER_FROM_WALL;
  const lateralSpan = Math.max(0.5, (alongX ? d : w) * 0.25);
  const offset = (((hash >> 11) % 3) - 1) * lateralSpan * 0.6;
  return {
    sx: bx + nx * wallDist + (alongX ? 0 : offset),
    sy: by + ny * wallDist + (alongX ? offset : 0),
    angleRad: Math.atan2(ny, nx),
  };
}

/**
 * 歩道に隣接する建物の低層階に縦並びの袖看板（新宿雑居ビル風）をランダム配置する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 建物幅
 * @param d 建物奥行
 * @param facingRad 建物の向き
 * @param kind 建物種別
 * @param layers 建物の層構成
 * @param hash ハッシュ値
 * @param roadSegments 道路線分列
 * @param footprintPolygon 斜め道路追従多角形（存在する場合）
 * @param collisionParts 複数矩形構成パーツ配列（存在する場合）
 * @returns 袖看板配列（非対象時は undefined）
 */
export function buildProjectingSigns(
  bx: number,
  by: number,
  w: number,
  d: number,
  facingRad: number,
  kind: BuildingKind,
  layers: ProceduralBuildingLayer[],
  hash: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
  footprintPolygon?: ReadonlyArray<[number, number]>,
  collisionParts?: ReadonlyArray<{ x: number; y: number; w: number; d: number }>,
): ProjectingSignDescriptor[] | undefined {
  if (kind === 'detached_house' || kind === 'warehouse') return undefined;
  const lower = layers.find((l) => l.role === 'lower');
  const baseLayer = lower ?? layers.find((l) => l.role === 'ground');
  if (!baseLayer || (hash >> 7) % 10 >= 8) return undefined;
  if (!isNearAnyRoad(bx, by, Math.max(w, d) * 0.5 + 18.0, roadSegments)) return undefined;

  const startZ = lower ? lower.zBottom + 0.25 : baseLayer.zBottom + baseLayer.height + 0.25;
  const { insetMeters } = baseLayer;
  const anchor =
    anchorOnNearestFace(polygonFaces(footprintPolygon ?? [], insetMeters), hash, roadSegments) ??
    anchorOnNearestFace(exposedPartFaces(collisionParts ?? [], insetMeters), hash, roadSegments) ??
    resolveAxisSignAnchor(bx, by, w, d, facingRad, insetMeters, hash);
  return createVerticalSignStack(anchor.sx, anchor.sy, startZ, anchor.angleRad, hash);
}
