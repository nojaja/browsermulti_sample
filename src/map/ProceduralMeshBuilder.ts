import * as THREE from 'three';
import type {
  GrassClumpPlacement,
  ParkPadDescriptor,
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
  RetainingWallDescriptor,
  WaterShoreCurveDescriptor,
} from '../domain/index';
import { signedArea } from '../domain/math/bounds';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../domain/placement/projectedShadow';
import { buildFootprintRing, resolveLayerParts, resolvePartRing } from '../domain/placement/roofRings';
import { buildRooftopTriangles, type RoofTriangles } from '../domain/placement/rooftopMesh';
import { hasFlatRoof, type RooftopPlan, roofFinishOf } from '../domain/placement/rooftopPlan';
import { turnPoint } from '../domain/placement/rooftopRotation';
import { insetPolygonRingUniform, outwardEdgeNormal } from '../domain/placement/structures/PolygonOps';
import type { GroundCover } from '../domain/terrain/terrain';
import { drapeTriangle } from '../domain/terrain/terrainDrape';
import type { TerrainSurface } from '../domain/terrain/terrainSurface';
import { facadeStyle, type FacadeStyle, facadeTint, patternStyle, shapeFacadeRing, wallStyle } from './Facade';
import { applyWallTileRepeat } from './RetainingWallShader';
import { applyRoadDetail } from './RoadDetailShader';
import { applyRoofDetails, setRoofDetails } from './RoofDetailShader';
import { planWallRelief } from './WallPanels';
import { applyWindowGlow } from './WindowGlowShader';

/** 1 面分の UV 領域 */
export interface FaceUvRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

/** 建物モジュール 4面図 UV メタデータ */
export interface BuildingModuleFaces {
  front: FaceUvRect;
  right: FaceUvRect;
  back: FaceUvRect;
  left: FaceUvRect;
}

/** 建物アトラス全体のメタデータ */
export interface BuildingAtlasMeta {
  atlasWidth: number;
  atlasHeight: number;
  /** 窓マスクの画像（アトラスと同じ並び。白 = 窓。visual_update_daytime_tokyo_spec §10.2） */
  windowMask?: string;
  modules: Record<string, BuildingModuleFaces>;
}

/** 草スタック/シェル設定 */
export interface GrassSliceOptions {
  /** 描画するシェル層数 */
  sliceCount: number;
  widthMeters: number;
  heightMeters: number;
  /** 断面テクスチャに並ぶ断面の枚数（既定 16） */
  textureSliceCount?: number;
  /** 描画する草パッチの上限（省略時は無制限） */
  maxInstances?: number;
  /** 建物・高架の影の場（影の中の草パッチを暗くする。shadow_sfx_and_casual_controls_spec §1.4） */
  shadowField?: ShadowField;
}

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];
type Rgb = [number, number, number];

/** 擁壁のブロックの絵柄 1 枚（横 2 個 × 縦 4 段）の大きさ [m]。1 個は幅 2m・高さ 1m */
const WALL_TILE_METERS = 4;

const DEFAULT_UV: FaceUvRect = { u0: 0, v0: 0, u1: 1, v1: 1 };

/**
 * 位置・法線・UV・頂点カラーを蓄積して 1 つの BufferGeometry にまとめるビルダー
 */
class GeometryBufferBuilder {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  /** 外装を付けた壁の書き込み位置と柱間座標（書かない頂点は build でゼロのまま残る） */
  private readonly facadeWalls: Array<{ offset: number; values: number[] }> = [];

  /**
   * 直前の壁四角形に柱間座標を付け、天端や看板の頂点はゼロのまま残す。
   * @param style 外装の種類と色
   * @param width 壁の実幅（m）
   * @param bottom 壁の下端の標高（m）
   */
  markWall(style: FacadeStyle, width: number, bottom: number): void {
    const bays = Math.max(1, Math.round(width / style.pitch));
    const offset = (this.pos.length / 3 - 6) * 4;
    const { kind, tint } = style;
    // 上位 8 ビットは駅のみ基準面からの高さを 0.5 m 単位で保持し、上層でコンコースの再出現を防ぐ。
    const level =
      style.stationBase === undefined
        ? Math.round(bottom * 10) & 255
        : Math.max(0, Math.min(255, Math.round((bottom - style.stationBase) * 2)));
    const low = style.stationBase === undefined ? tint : Math.min(255, bays);
    const shade = low + (level << 8);
    const corners = [
      [0, 0],
      [bays, 0],
      [bays, 1],
      [0, 0],
      [bays, 1],
      [0, 1],
    ];
    this.facadeWalls.push({ offset, values: corners.flatMap(([bay, floor]) => [bay, floor, kind, shade]) });
  }

  /**
   * 1 枚の三角形を追加する
   * @param a 頂点 A
   * @param b 頂点 B
   * @param c 頂点 C
   * @param uva UV A
   * @param uvb UV B
   * @param uvc UV C
   * @param rgb 頂点カラー
   */
  pushTri(a: Vec3, b: Vec3, c: Vec3, uva: Vec2, uvb: Vec2, uvc: Vec2, rgb: Rgb): void {
    this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.uv.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1]);
    this.col.push(rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2], rgb[0], rgb[1], rgb[2]);
  }

  /**
   * 四角形（左下・右下・右上・左上）を 2 三角形として追加する
   * @param bl 左下
   * @param br 右下
   * @param tr 右上
   * @param tl 左上
   * @param rect UV 領域
   * @param rgb 頂点カラー
   */
  pushQuad(bl: Vec3, br: Vec3, tr: Vec3, tl: Vec3, rect: FaceUvRect, rgb: Rgb): void {
    this.pushTri(bl, br, tr, [rect.u0, rect.v0], [rect.u1, rect.v0], [rect.u1, rect.v1], rgb);
    this.pushTri(bl, tr, tl, [rect.u0, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1], rgb);
  }

  /**
   * 四角形（左下・右下・右上・左上）を地形メッシュと同じ NW-SE 対角線分割で追加する
   * @param bl 左下
   * @param br 右下
   * @param tr 右上
   * @param tl 左上
   * @param rect UV 領域
   * @param rgb 頂点カラー
   */
  pushQuadNwSe(bl: Vec3, br: Vec3, tr: Vec3, tl: Vec3, rect: FaceUvRect, rgb: Rgb): void {
    this.pushTri(tl, bl, br, [rect.u0, rect.v1], [rect.u0, rect.v0], [rect.u1, rect.v0], rgb);
    this.pushTri(tl, br, tr, [rect.u0, rect.v1], [rect.u1, rect.v0], [rect.u1, rect.v1], rgb);
  }

  /**
   * @returns 頂点があれば BufferGeometry、空なら null
   */
  build(): THREE.BufferGeometry | null {
    if (this.pos.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    if (this.facadeWalls.length) {
      const data = new Uint16Array((this.pos.length / 3) * 4);
      for (const wall of this.facadeWalls) data.set(wall.values, wall.offset);
      geo.setAttribute('facade', new THREE.BufferAttribute(data, 4));
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.computeVertexNormals();
    return geo;
  }
}

/**
 * 16進カラーを 0..1 RGB 配列へ変換する
 * @param hex 16進カラーコード
 * @param mul 明度乗数
 * @returns RGB 配列
 */
export function hexToRgb(hex: number, mul = 1.0): Rgb {
  const c = new THREE.Color(hex);
  return [Math.min(1, c.r * mul), Math.min(1, c.g * mul), Math.min(1, c.b * mul)];
}

/**
 * 軸平行箱の4隅 3D 座標を返す（見た目と物理フットプリントを常に一致させる）
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param z 標高
 * @returns 4隅の 3D 座標
 */
function boxCorners(cx: number, cy: number, w: number, d: number, z: number): [Vec3, Vec3, Vec3, Vec3] {
  const hw = w * 0.5;
  const hd = d * 0.5;
  return [
    [cx - hw, z, cy + hd],
    [cx + hw, z, cy + hd],
    [cx + hw, z, cy - hd],
    [cx - hw, z, cy - hd],
  ];
}

/**
 * モジュール ID に対応する4面 UV を解決し、facingRad に応じて面割り当てを回転する
 * @param meta アトラスメタデータ
 * @param moduleId モジュール ID
 * @param facingRad 建物の向き (rad)
 * @returns 回転済み 4面 UV 定義
 */
function resolveModuleFaces(meta: BuildingAtlasMeta | null, moduleId: string, facingRad = 0): BuildingModuleFaces {
  const found = meta?.modules[moduleId] ?? {
    front: DEFAULT_UV,
    right: DEFAULT_UV,
    back: DEFAULT_UV,
    left: DEFAULT_UV,
  };
  const steps = Math.round(facingRad / (Math.PI / 2)) % 4;
  // 1 周分を前に足し、負の向きでも添字が範囲に収まるようにする
  const arr = [found.front, found.right, found.back, found.left];
  const [front, right, back, left] = [...arr, ...arr, ...arr].slice(4 - steps);
  return { front, right, back, left };
}

/**
 * 水平リングの天面キャップ三角形を三角形ファンで出力する
 * @param builder ジオメトリビルダー
 * @param ring 2D 頂点リング
 * @param zHeight キャップのワールド Z 高さ
 * @param cuv UV 座標
 * @param rgb 頂点カラー
 */
function emitHorizontalRingCap(
  builder: GeometryBufferBuilder,
  ring: ReadonlyArray<Vec2>,
  zHeight: number,
  cuv: Vec2,
  rgb: Rgb,
): void {
  if (ring.length < 3) return;
  let cx = 0;
  let cy = 0;
  for (const p of ring) {
    cx += p[0];
    cy += p[1];
  }
  const center: Vec3 = [cx / ring.length, zHeight, cy / ring.length];
  for (let i = 0; i < ring.length; i++) {
    const p0 = ring[i];
    const p1 = ring[(i + 1) % ring.length];
    builder.pushTri(center, [p0[0], zHeight, p0[1]], [p1[0], zHeight, p1[1]], cuv, cuv, cuv, rgb);
  }
}

/**
 * 2D ポリゴン（時計回り/反時計回り）の角柱側面と上面を押し出して出力する
 * @param builder ジオメトリビルダー
 * @param ring 2D 頂点列 [x, y]
 * @param zb 底面標高
 * @param zt 上面標高
 * @param faces 4面 UV
 * @param rgb 本体色
 * @param capRgb 上面色
 * @param capUv 上面 UV
 * @param emitCap 上面を描くか
 * @param styleOf 外向きの法線から壁専用の外装を選ぶ関数（既存アトラスを使う面では undefined を返す）
 */
function emitPrismRing(
  builder: GeometryBufferBuilder,
  ring: Vec2[],
  zb: number,
  zt: number,
  faces: BuildingModuleFaces,
  rgb: Rgb,
  capRgb: Rgb,
  capUv: FaceUvRect,
  emitCap: boolean,
  styleOf: (normal: Vec2) => FacadeStyle | undefined,
): void {
  const isCcw = signedArea(ring) > 0;
  const faceArr = [faces.front, faces.right, faces.back, faces.left];
  for (let i = 0; i < ring.length; i++) {
    const p0 = ring[i];
    const p1 = ring[(i + 1) % ring.length];
    const uvRect = faceArr[i % 4];
    builder.pushQuad([p0[0], zb, p0[1]], [p1[0], zb, p1[1]], [p1[0], zt, p1[1]], [p0[0], zt, p0[1]], uvRect, rgb);
    const style = styleOf(outwardEdgeNormal(p0, p1, isCcw));
    if (style) builder.markWall(style, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), zb);
  }
  if (emitCap) {
    const cuv: Vec2 = [(capUv.u0 + capUv.u1) * 0.5, (capUv.v0 + capUv.v1) * 0.5];
    emitHorizontalRingCap(builder, ring, zt, cuv, capRgb);
  }
}

/**
 * 層の輪郭加工に使う外装スタイルを解決する（最上層も中層と揃える）
 * @param b 建物記述子
 * @param layer 層記述子
 * @param style 既存の壁外装スタイル
 * @returns 輪郭加工用スタイル
 */
function resolveShapeStyle(
  b: ProceduralBuildingDescriptor,
  layer: ProceduralBuildingLayer,
  style: FacadeStyle | undefined,
): FacadeStyle | undefined {
  if (layer.wallPattern) return undefined;
  if (style) return style;
  if (layer.role !== 'crown' || b.kind === 'station_complex' || b.layers.some((l) => l.wallPattern)) return undefined;
  return facadeStyle(b, { ...layer, role: 'mid', moduleId: 'mid_office' });
}

/**
 * 壁の凹凸（バルコニー・縦ルーバー・看板・打ち放しの窓枠）を出力し、奥へ下げた壁の外周を返す（building_variety §5.1）
 * @param builder ジオメトリビルダー
 * @param b 建物記述子
 * @param layer 層記述子
 * @param ring 層の外周
 * @returns 奥へ下げた壁の外周（平らな柄では元の外周）
 */
function emitWallRelief(
  builder: GeometryBufferBuilder,
  b: ProceduralBuildingDescriptor,
  layer: ProceduralBuildingLayer,
  ring: Vec2[],
): Vec2[] {
  const { wallRing, faces } = planWallRelief(b, layer, ring);
  const uv: Vec2 = [ROOFTOP_WHITE_RECT.u0, ROOFTOP_WHITE_RECT.v0];
  for (const { points, kind, shade, seed = 0 } of faces) {
    const rgb = hexToRgb(b.colorHex, kind === 'plain' ? shade : 1);
    for (let i = 2; i < points.length; i++) builder.pushTri(points[0], points[i - 1], points[i], uv, uv, uv, rgb);
    if (kind === 'plain') continue;
    const [p0, p1] = points;
    const style = patternStyle(kind, (facadeTint(b) + seed * 53) & 255);
    builder.markWall(style, Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), p0[1]);
  }
  return wallRing;
}

/**
 * 建物1層分の側面・天面ポリゴンを出力する
 * @param builder ジオメトリビルダー
 * @param b 建物記述子
 * @param layer 層記述子
 * @param meta アトラスメタデータ
 * @param roofFinishHex 屋上の防水面の色（最上層と、上の層が後退する層の上面だけ。指定時はアトラスの白い 1 点を参照する。visual_update_daytime_tokyo_spec §5.0）
 */
function emitBuildingLayer(
  builder: GeometryBufferBuilder,
  b: ProceduralBuildingDescriptor,
  layer: ProceduralBuildingLayer,
  meta: BuildingAtlasMeta | null,
  roofFinishHex: number | null = null,
): void {
  const faces = resolveModuleFaces(meta, layer.moduleId, b.facingRad);
  const rgb = hexToRgb(b.colorHex);
  const capRgb = roofFinishHex === null ? hexToRgb(b.roofColorHex, 0.9) : hexToRgb(roofFinishHex);
  const capUv = roofFinishHex === null ? resolveModuleFaces(meta, 'roof_tiles').front : ROOFTOP_WHITE_RECT;
  const segs = Math.max(1, layer.repeatY);
  const segH = layer.height / segs;
  const style = facadeStyle(b, layer);
  const shapeStyle = resolveShapeStyle(b, layer, style);
  const canShape = layer.zBottom > b.baseZ && (b.footprintShape === 'box' || b.footprintShape === 'rounded_barrel');

  /**
   * 壁の向きごとの外装
   * @param normal 外向きの法線
   * @returns 外装
   */
  const styleOf = (normal: Vec2): FacadeStyle | undefined => wallStyle(b, layer, style, normal);
  for (const part of resolveLayerParts(b, layer)) {
    const original = resolvePartRing(b, layer, part);
    const outline = shapeStyle && canShape ? shapeFacadeRing(original, shapeStyle.kind, shapeStyle.tint) : original;
    const ring = emitWallRelief(builder, b, layer, outline);
    for (let s = 0; s < segs; s++) {
      const zb = layer.zBottom + s * segH;
      emitPrismRing(builder, ring, zb, zb + segH, faces, rgb, capRgb, capUv, s === segs - 1, styleOf);
    }
  }
}

const texturedMatCache = new WeakMap<THREE.Texture, Map<string, THREE.MeshLambertMaterial>>();
const nullTexMatCache = new Map<string, THREE.MeshLambertMaterial>();

/**
 * テクスチャ・頂点カラー付き Lambert マテリアルを新規生成する（非キャッシュ版）
 * @param tex テクスチャ
 * @param extra 追加オプション
 * @returns マテリアル
 */
function createTexturedMat(
  tex: THREE.Texture | null,
  extra: THREE.MeshLambertMaterialParameters = {},
): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: tex, ...extra });
}

/**
 * テクスチャ・頂点カラー付き Lambert マテリアルをキャッシュ共有で取得または生成する
 * @param tex テクスチャ
 * @param extra 追加オプション
 * @returns 共有マテリアル
 */
function makeTexturedMat(
  tex: THREE.Texture | null,
  extra: THREE.MeshLambertMaterialParameters = {},
): THREE.MeshLambertMaterial {
  // 追加オプションは数値と真偽値だけなので、そのまま文字列にして鍵にする
  const key = JSON.stringify(extra);
  if (!tex) {
    let mat = nullTexMatCache.get(key);
    if (!mat) {
      mat = createTexturedMat(null, extra);
      nullTexMatCache.set(key, mat);
    }
    return mat;
  }
  let byKey = texturedMatCache.get(tex);
  if (!byKey) {
    byKey = new Map();
    texturedMatCache.set(tex, byKey);
  }
  let mat = byKey.get(key);
  if (!mat) {
    mat = createTexturedMat(tex, extra);
    byKey.set(key, mat);
  }
  return mat;
}

/**
 * 建物の袖看板を出力する
 * @param builder ジオメトリビルダー
 * @param b 建物記述子
 * @param signUv 看板の UV
 */
function emitProjectingSigns(
  builder: GeometryBufferBuilder,
  b: ProceduralBuildingDescriptor,
  signUv: FaceUvRect,
): void {
  for (const s of b.projectingSigns ?? []) {
    emitRotatedBox(
      builder,
      s.x,
      s.y,
      s.width,
      s.depth,
      s.zBottom,
      s.height,
      s.angleRad ?? 0,
      signUv,
      hexToRgb(s.colorHex),
    );
  }
}

/**
 * 上面が屋上として見える層か（最上層と、上の層が後退する層。building_variety §4）
 * @param layers 建物の層
 * @param index 層の番号
 * @returns 屋上なら true
 */
function isRoofLayer(layers: readonly ProceduralBuildingLayer[], index: number): boolean {
  const next = layers.at(index + 1);
  return index === layers.length - 1 || (next?.setbackMeters ?? 0) > (layers[index].setbackMeters ?? 0);
}

/**
 * 全プロシージャル建物の 5 層メッシュを 1 つの Mesh に結合して生成する
 * @param buildings 建物記述子配列
 * @param meta アトラスメタデータ（未ロード時は null）
 * @param atlasTex アトラステクスチャ（未ロード時は null）
 * @param opts 追加の指定
 * @param opts.roofFinish 陸屋根の上面を防水面の色で描くか（屋上設備が有効なとき。visual_update_daytime_tokyo_spec §5.0）
 * @returns 結合済み建物 Mesh（建物 0 件時は null）
 */
export function buildProceduralBuildingsMesh(
  buildings: ProceduralBuildingDescriptor[],
  meta: BuildingAtlasMeta | null,
  atlasTex: THREE.Texture | null,
  opts: { roofFinish?: boolean } = {},
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  const signUv = resolveModuleFaces(meta, 'crown_parapet').front;
  for (const b of buildings) {
    const finish = opts.roofFinish && hasFlatRoof(b) ? roofFinishOf(b).colorHex : null;
    for (const [i, layer] of b.layers.entries()) {
      emitBuildingLayer(builder, b, layer, meta, isRoofLayer(b.layers, i) ? finish : null);
    }
    emitProjectingSigns(builder, b, signUv);
  }
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, buildingWallMaterial(atlasTex));
}

/** 屋上専用の共有マテリアル（建物壁・擁壁と分離して roadDetail / windowGlow の混線を防ぐ） */
const roofMatCache = new WeakMap<THREE.Texture, THREE.MeshLambertMaterial>();
let nullTexRoofMat: THREE.MeshLambertMaterial | null = null;

/**
 * 屋上メッシュ用の共有マテリアルを取得または生成する
 * @param atlasTex アトラステクスチャ（未ロード時は null）
 * @returns 屋上専用マテリアル
 */
function buildingRoofMaterial(atlasTex: THREE.Texture | null): THREE.MeshLambertMaterial {
  if (!atlasTex) {
    if (!nullTexRoofMat) {
      nullTexRoofMat = createTexturedMat(null);
      applyRoadDetail(nullTexRoofMat, { grain: true, mottle: true, sparkle: false });
    }
    return nullTexRoofMat;
  }
  let mat = roofMatCache.get(atlasTex);
  if (!mat) {
    mat = createTexturedMat(atlasTex);
    applyRoadDetail(mat, { grain: true, mottle: true, sparkle: false });
    roofMatCache.set(atlasTex, mat);
  }
  return mat;
}

/**
 * 建物の壁のマテリアル（夕方・夜の窓の発光を差し込む。visual_update_daytime_tokyo_spec §10.2。昼は分岐で何もしない）
 * @param atlasTex アトラステクスチャ（未ロード時は null = 発光なし）
 * @returns マテリアル
 */
function buildingWallMaterial(atlasTex: THREE.Texture | null): THREE.MeshLambertMaterial {
  const mat = makeTexturedMat(atlasTex);
  if (atlasTex) applyWindowGlow(mat);
  return mat;
}

/**
 * 1 棟分の X-Ray 透過時断面キャップをビルダーへ追加する
 * @param builder ジオメトリビルダー
 * @param b 建物記述子
 */
function emitBuildingXrayCap(builder: GeometryBufferBuilder, b: ProceduralBuildingDescriptor): void {
  let topZ = b.baseZ;
  for (const l of b.layers) {
    topZ = Math.max(topZ, l.zBottom + l.height);
  }
  if (topZ <= b.baseZ + 0.3) return;
  const capZ = Math.min(topZ - 0.15, b.baseZ + 1.85);
  const cuv: Vec2 = [0.5, 0.5];
  const rgb = hexToRgb(b.colorHex, 0.85);
  if (b.footprintPolygon && b.footprintPolygon.length >= 3) {
    emitHorizontalRingCap(builder, insetPolygonRingUniform(b.footprintPolygon, 0.05), capZ, cuv, rgb);
    return;
  }
  const parts = b.collisionParts.length > 0 ? b.collisionParts : [{ x: b.x, y: b.y, w: b.w, d: b.d }];
  for (const p of parts) {
    const ring = buildFootprintRing(p.x, p.y, Math.max(0.8, p.w - 0.1), Math.max(0.8, p.d - 0.1), b.footprintShape);
    emitHorizontalRingCap(builder, ring, capZ, cuv, rgb);
  }
}

/**
 * X-Ray（See-Through）透過時にも建物の位置・輪郭を視認できるよう、プレイヤー高さ付近に断面キャップメッシュを生成する
 * 柱式橋脚・ラーメン橋脚の viaductPillarCapVertices と同様に noSeeThrough を付与して透過対象外とする。
 * @param buildings 建物記述子配列
 * @returns 断面キャップメッシュ（頂点が無い場合は null）
 */
export function buildProceduralBuildingsXrayCapsMesh(buildings: ProceduralBuildingDescriptor[]): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const b of buildings) {
    emitBuildingXrayCap(builder, b);
  }
  const geo = builder.build();
  if (!geo) return null;
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.userData.noSeeThrough = true;
  mesh.userData.noOcclusion = true;
  return mesh;
}

/**
 * 陸屋根の上の従来の構造物（stepped_crown の頂部の箱とアンテナ、flat_parapet の小箱）
 * 屋上設備があるときは、flat_parapet の小箱は描かず、stepped_crown の頂部の箱を塔屋（機械室。色は塔屋と同じ決め方）として描く（visual_update_daytime_tokyo_spec §5.1）
 * @param ctx 屋根出力コンテキスト
 * @param withEquipment 屋上設備を描くか
 */
function emitFlatRoofTop(ctx: RoofEmitCtx, withEquipment: boolean): void {
  const { builder, b, zBase: zTop, uv: roofUv, rgb } = ctx;
  if (b.roofShape === 'stepped_crown') {
    const crownUv = withEquipment ? ROOFTOP_WHITE_RECT : roofUv;
    const crownRgb = withEquipment ? hexToRgb(roofFinishOf(b).penthouseColorHex, 0.95) : rgb;
    emitBoxRoof(builder, b.x, b.y, b.w * 0.55, b.d * 0.55, zTop, b.roofHeight, crownUv, crownRgb);
    emitBoxRoof(builder, b.x, b.y, 0.25, 0.25, zTop + b.roofHeight, 2.5, roofUv, [0.85, 0.88, 0.92]);
    return;
  }
  if (withEquipment) return;
  emitBoxRoof(
    builder,
    b.x - b.w * 0.15,
    b.y + b.d * 0.1,
    Math.min(2.2, b.w * 0.25),
    Math.min(2.2, b.d * 0.25),
    zTop,
    Math.max(0.6, b.roofHeight * 2),
    roofUv,
    hexToRgb(0x94a3b8),
  );
}

interface RoofEmitCtx {
  builder: GeometryBufferBuilder;
  b: ProceduralBuildingDescriptor;
  zBase: number;
  uv: FaceUvRect;
  rgb: Rgb;
}

/**
 * 切妻屋根メッシュを出力する
 * @param ctx 屋根出力コンテキスト
 */
function emitGableRoof(ctx: RoofEmitCtx): void {
  const { builder, b, zBase, uv, rgb } = ctx;
  const [c0, c1, c2, c3] = boxCorners(b.x, b.y, b.w, b.d, zBase);
  const ridgeL: Vec3 = [b.x - b.w * 0.5, zBase + b.roofHeight, b.y];
  const ridgeR: Vec3 = [b.x + b.w * 0.5, zBase + b.roofHeight, b.y];
  builder.pushQuad(c0, c1, ridgeR, ridgeL, uv, rgb);
  builder.pushQuad(c2, c3, ridgeL, ridgeR, uv, rgb);
  builder.pushTri(c3, c0, ridgeL, [uv.u0, uv.v0], [uv.u1, uv.v0], [(uv.u0 + uv.u1) * 0.5, uv.v1], rgb);
  builder.pushTri(c1, c2, ridgeR, [uv.u0, uv.v0], [uv.u1, uv.v0], [(uv.u0 + uv.u1) * 0.5, uv.v1], rgb);
}

/**
 * 寄棟屋根メッシュを出力する
 * @param ctx 屋根出力コンテキスト
 */
function emitHipRoof(ctx: RoofEmitCtx): void {
  const { builder, b, zBase, uv, rgb } = ctx;
  const [c0, c1, c2, c3] = boxCorners(b.x, b.y, b.w, b.d, zBase);
  const [t0, t1, t2, t3] = boxCorners(b.x, b.y, b.w * 0.4, b.d * 0.4, zBase + b.roofHeight);
  builder.pushQuad(c0, c1, t1, t0, uv, rgb);
  builder.pushQuad(c1, c2, t2, t1, uv, rgb);
  builder.pushQuad(c2, c3, t3, t2, uv, rgb);
  builder.pushQuad(c3, c0, t0, t3, uv, rgb);
  builder.pushQuad(t0, t1, t2, t3, uv, rgb);
}

/**
 * 片流れ屋根メッシュを出力する
 * @param ctx 屋根出力コンテキスト
 */
function emitShedRoof(ctx: RoofEmitCtx): void {
  const { builder, b, zBase, uv, rgb } = ctx;
  const [c0, c1, c2, c3] = boxCorners(b.x, b.y, b.w, b.d, zBase);
  const t2: Vec3 = [c2[0], zBase + b.roofHeight, c2[2]];
  const t3: Vec3 = [c3[0], zBase + b.roofHeight, c3[2]];
  builder.pushQuad(c0, c1, t2, t3, uv, rgb);
  builder.pushQuad(c2, c3, t3, t2, uv, rgb);
  builder.pushTri(c1, c2, t2, [uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], rgb);
  builder.pushTri(c3, c0, t3, [uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u0, uv.v1], rgb);
}

/**
 * 箱型の屋根設備・セットバック段を出力する
 * @param builder ジオメトリビルダー
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param zBase 底面標高
 * @param h 高さ
 * @param uv 屋根 UV
 * @param rgb 色
 */
/**
 * 底面・天面の 4 頂点対から角柱の側面・天面ポリゴンを出力する
 * @param builder ジオメトリビルダー
 * @param bottom 底面4頂点
 * @param top 天面4頂点
 * @param uv テクスチャ UV
 * @param rgb 頂点カラー
 * @param includeBottom 底面も出力するか
 */
function emitQuadPrism(
  builder: GeometryBufferBuilder,
  bottom: [Vec3, Vec3, Vec3, Vec3],
  top: [Vec3, Vec3, Vec3, Vec3],
  uv: FaceUvRect,
  rgb: Rgb,
  includeBottom = false,
): void {
  const [b0, b1, b2, b3] = bottom;
  const [t0, t1, t2, t3] = top;
  builder.pushQuad(b0, b1, t1, t0, uv, rgb);
  builder.pushQuad(b1, b2, t2, t1, uv, rgb);
  builder.pushQuad(b2, b3, t3, t2, uv, rgb);
  builder.pushQuad(b3, b0, t0, t3, uv, rgb);
  builder.pushQuad(t0, t1, t2, t3, uv, rgb);
  if (includeBottom) {
    builder.pushQuad(b3, b2, b1, b0, uv, rgb);
  }
}

/**
 * 直方体型の屋根・看板ジオメトリを出力する
 * @param builder ジオメトリビルダー
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param zBase 底面標高
 * @param h 高さ
 * @param uv テクスチャ UV
 * @param rgb 頂点カラー
 */
function emitBoxRoof(
  builder: GeometryBufferBuilder,
  cx: number,
  cy: number,
  w: number,
  d: number,
  zBase: number,
  h: number,
  uv: FaceUvRect,
  rgb: Rgb,
): void {
  emitQuadPrism(builder, boxCorners(cx, cy, w, d, zBase), boxCorners(cx, cy, w, d, zBase + h), uv, rgb);
}

/**
 * 水平面で回転した箱型ジオメトリ（袖看板等）を出力する
 * @param builder ジオメトリビルダー
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w ローカル X 幅
 * @param d ローカル Y 奥行
 * @param zBase 底面標高
 * @param h 高さ
 * @param angleRad 水平回転角 (rad)
 * @param uv テクスチャ UV
 * @param rgb 頂点カラー
 */
function emitRotatedBox(
  builder: GeometryBufferBuilder,
  cx: number,
  cy: number,
  w: number,
  d: number,
  zBase: number,
  h: number,
  angleRad: number,
  uv: FaceUvRect,
  rgb: Rgb,
): void {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const b0: Vec3 = [cx + -hw * cos - hd * sin, zBase, cy + -hw * sin + hd * cos];
  const b1: Vec3 = [cx + hw * cos - hd * sin, zBase, cy + hw * sin + hd * cos];
  const b2: Vec3 = [cx + hw * cos - -hd * sin, zBase, cy + hw * sin + -hd * cos];
  const b3: Vec3 = [cx + -hw * cos - -hd * sin, zBase, cy + -hw * sin + -hd * cos];
  const t0: Vec3 = [b0[0], zBase + h, b0[2]];
  const t1: Vec3 = [b1[0], zBase + h, b1[2]];
  const t2: Vec3 = [b2[0], zBase + h, b2[2]];
  const t3: Vec3 = [b3[0], zBase + h, b3[2]];
  emitQuadPrism(builder, [b0, b1, b2, b3], [t0, t1, t2, t3], uv, rgb, true);
}

/** 屋根メッシュへ結合する屋上設備 */
export interface RooftopMeshInput {
  /** チャンク内の陸屋根の配置 */
  plans: RooftopPlan[];
  /** チャンクあたりの三角形の上限 */
  triangleBudget: number;
  /** パラペット・目地を描くか（Low は描かない。既定は描く） */
  parapets?: boolean;
}

/**
 * 屋上設備が参照するアトラスの白い 1 点（crown_parapet の上端の明るい帯、sRGB (220, 224, 230)）
 * 屋根の上面（roof_tiles の中央）は暗い目地の色なので、頂点カラーをそのまま見せるためにこちらを使う。
 */
export const ROOFTOP_WHITE_UV: Vec2 = [0.0195, 0.8635];
const ROOFTOP_WHITE_RECT: FaceUvRect = {
  u0: ROOFTOP_WHITE_UV[0],
  v0: ROOFTOP_WHITE_UV[1],
  u1: ROOFTOP_WHITE_UV[0],
  v1: ROOFTOP_WHITE_UV[1],
};

/**
 * 屋上設備の三角形（[x, 高さ, y]・三角形ごとの色）を屋根メッシュへ積む
 * @param builder ジオメトリビルダー
 * @param tris 三角形
 */
function pushRooftopTriangles(builder: GeometryBufferBuilder, tris: RoofTriangles): void {
  const uv = ROOFTOP_WHITE_UV;
  const p = tris.positions;
  const c = tris.colors;
  // 1 三角形 = 座標 9 個・色 3 個
  for (const t of Array.from({ length: p.length / 9 }).keys()) {
    const i = t * 9;
    builder.pushTri(
      [p[i], p[i + 1], p[i + 2]],
      [p[i + 3], p[i + 4], p[i + 5]],
      [p[i + 6], p[i + 7], p[i + 8]],
      uv,
      uv,
      uv,
      [c[t * 3], c[t * 3 + 1], c[t * 3 + 2]],
    );
  }
}

/**
 * 屋根の形ごとに 1 棟の屋根を積む
 * @param roofCtx 屋根の生成文脈
 * @param rooftop 屋上設備を描くか（陸屋根の小箱を省く）
 */
function emitRoofShape(roofCtx: RoofEmitCtx, rooftop: boolean): void {
  const shape = roofCtx.b.roofShape;
  if (shape === 'gable') emitGableRoof(roofCtx);
  else if (shape === 'hip') emitHipRoof(roofCtx);
  else if (shape === 'shed') emitShedRoof(roofCtx);
  else emitFlatRoofTop(roofCtx, rooftop);
}

/**
 * 陸屋根の防水床面へ屋上専用ディテールシェーダを乗せるオーバーレイを出力する
 * @param builder ジオメトリビルダー
 * @param input 屋上設備と上限
 * @returns 出力した防水面の頂点別の種類
 */
function emitRooftopSurfaceOverlays(builder: GeometryBufferBuilder, input: RooftopMeshInput): number[] {
  const whiteUv: Vec2 = [ROOFTOP_WHITE_RECT.u0, ROOFTOP_WHITE_RECT.v0];
  const surfaces: number[] = [];
  for (const plan of input.plans) {
    const capRgb = hexToRgb(plan.surfaceColorHex, 0.88);
    const kind = input.parapets === false ? 0 : roofSurfaceCode(plan);
    for (const ring of plan.rings) {
      if (ring.length < 3 || surfaces.length / 3 + ring.length > input.triangleBudget) continue;
      const turned = ring.map((p) => turnPoint(plan.turn, p));
      emitHorizontalRingCap(builder, turned, plan.z + 0.015, whiteUv, capRgb);
      surfaces.push(...Array<number>(ring.length * 3).fill(kind));
    }
  }
  return surfaces;
}

/**
 * 防水面ごとの継ぎ目の間隔と濃さを選ぶ。
 * @param plan 屋上計画
 * @returns 屋根シェーダ用の種類
 */
function roofSurfaceCode(plan: RooftopPlan): number {
  if (plan.surface === 'sheet') return 4;
  return plan.surface === 'concrete' ? 5 : 6;
}

/**
 * 全建物の屋根形状プリセットを 1 つの Mesh に結合して生成する
 * @param buildings 建物記述子配列
 * @param meta アトラスメタデータ
 * @param atlasTex アトラステクスチャ
 * @param rooftop 屋上設備（visual_update_daytime_tokyo_spec §5。指定時は陸屋根の小箱の代わりに、配置した設備・パラペットを同じメッシュへ結合し、影は userData.rooftopShadows に渡す）
 * @returns 結合済み屋根 Mesh（対象 0 件時は null）
 */
export function buildProceduralRoofsMesh(
  buildings: ProceduralBuildingDescriptor[],
  meta: BuildingAtlasMeta | null,
  atlasTex: THREE.Texture | null,
  rooftop?: RooftopMeshInput,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  const roofUv = resolveModuleFaces(meta, 'roof_tiles').front;

  for (const b of buildings) {
    const topLayer = b.layers[b.layers.length - 1];
    const zTop = topLayer ? topLayer.zBottom + topLayer.height : b.baseZ;
    const rgb = hexToRgb(b.roofColorHex);

    emitRoofShape({ builder, b, zBase: zTop, uv: roofUv, rgb }, Boolean(rooftop));
  }
  let tris: ReturnType<typeof buildRooftopTriangles> | undefined;
  let surfaces: number[] = [];
  if (rooftop) {
    surfaces = emitRooftopSurfaceOverlays(builder, rooftop);
    const remainingBudget = Math.max(0, rooftop.triangleBudget - surfaces.length / 3);
    tris = buildRooftopTriangles(rooftop.plans, remainingBudget, { parapets: rooftop.parapets, renderDetails: true });
    pushRooftopTriangles(builder, tris);
  }

  const geo = builder.build();
  if (!geo) return null;
  if (tris) setRoofDetails(geo, tris.positions.length / 9, tris.details ?? [], surfaces);
  const material = buildingRoofMaterial(atlasTex);
  applyRoofDetails(material);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'proceduralRoofs';
  // 屋上設備・パラペットの影は別メッシュ（buildRooftopShadowMesh）で描く（visual_update_daytime_tokyo_spec §10.6）
  if (tris) mesh.userData.rooftopShadows = tris.shadows;
  return mesh;
}

/**
 * パッド上のワールド座標から UV 座標を算出する
 * @param x ワールド X
 * @param y ワールド Y
 * @param uvRepeatMeters UV 1枚あたりのメートル数（0 以下なら [0, 0]）
 * @returns UV 座標
 */
export function resolvePadUv(x: number, y: number, uvRepeatMeters: number): Vec2 {
  return uvRepeatMeters > 0 ? [x / uvRepeatMeters, y / uvRepeatMeters] : [0, 0];
}

/**
 * 1 枚のパッドを地形メッシュへ密着させてビルダーへ追加する
 * @param builder ジオメトリビルダー
 * @param pad パッド記述子
 * @param surface 地形表面
 * @param surfaceOffset 地形からの高さオフセット [m]
 * @param uvRepeatMeters UV 1枚あたりのメートル数
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 */
function pushDrapedPad(
  builder: GeometryBufferBuilder,
  pad: ParkPadDescriptor,
  surface: TerrainSurface,
  surfaceOffset: number,
  uvRepeatMeters: number,
  cover?: GroundCover,
): void {
  const hw = pad.w * 0.5;
  const hd = pad.d * 0.5;
  const nw: Vec2 = [pad.x - hw, pad.y - hd];
  const sw: Vec2 = [pad.x - hw, pad.y + hd];
  const se: Vec2 = [pad.x + hw, pad.y + hd];
  const ne: Vec2 = [pad.x + hw, pad.y - hd];
  const draped: number[] = [];
  drapeTriangle(surface, nw, sw, se, surfaceOffset, draped);
  drapeTriangle(surface, nw, se, ne, surfaceOffset, draped);
  const visible = cover ? cover.cut(draped, false) : draped;
  const rgb = hexToRgb(pad.colorHex);
  for (let i = 0; i < visible.length; i += 9) pushGroundTriangle(builder, visible, i, uvRepeatMeters, rgb);
}

/**
 * 地面の三角形を、ワールド座標に固定した模様で積む
 * @param builder ジオメトリビルダー
 * @param v 頂点（x, 高さ, y）の並び
 * @param i 三角形の先頭
 * @param uvRepeatMeters UV 1 枚あたりのメートル数
 * @param rgb 頂点カラー
 */
function pushGroundTriangle(
  builder: GeometryBufferBuilder,
  v: ArrayLike<number>,
  i: number,
  uvRepeatMeters: number,
  rgb: Rgb,
): void {
  const [a, b, c] = [0, 3, 6].map((k): Vec3 => [v[i + k], v[i + k + 1], v[i + k + 2]]);
  const [ua, ub, uc] = [a, b, c].map((p) => resolvePadUv(p[0], p[2], uvRepeatMeters));
  builder.pushTri(a, b, c, ua, ub, uc, rgb);
}

/** 道路脇の斜面のうち、色のそろった三角形の並び（terrain_elevation_and_road_draping §6.5） */
export interface RoadsideSlopeTriangle {
  /** 頂点（x, 高さ, y を 3 頂点ずつ） */
  vertices: ArrayLike<number>;
  colorHex: number;
}

/**
 * 道路脇の斜面のメッシュ（広場・公園のパッドと同じ質感）
 * @param triangles 斜面の三角形
 * @param tex 広場の舗装の模様（芝の斜面は null）
 * @returns メッシュ（無ければ null）
 */
export function buildRoadsideSlopeMesh(
  triangles: readonly RoadsideSlopeTriangle[],
  tex: THREE.Texture | null,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const { vertices, colorHex } of triangles) {
    const rgb = hexToRgb(colorHex);
    for (let i = 0; i < vertices.length; i += 9) {
      pushGroundTriangle(builder, vertices, i, tex ? PLAZA_TEXTURE_METERS : 0, rgb);
    }
  }
  const geo = builder.build();
  if (!geo) return null;
  const mesh = new THREE.Mesh(geo, makeTexturedMat(tex, TILE_PAD_MAT_PARAMS));
  mesh.name = 'roadsideSlope';
  return mesh;
}

/**
 * 平面パッド群を 1 つの結合 Mesh として生成する共通ヘルパー
 * @param pads パッド記述子配列
 * @param tex テクスチャ（null 時は単色）
 * @param uvRepeatMeters UV 1枚あたりのメートル数（0 なら 0..1 固定）
 * @param matParams マテリアルパラメータ
 * @param surface 地形表面（指定時は歩道と同じく地形メッシュへ厳密密着させる）
 * @param surfaceOffset 地形密着時の高さオフセット [m]
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns 結合 Mesh（0 件時は null）
 */
function buildPadsMesh(
  pads: ParkPadDescriptor[],
  tex: THREE.Texture | null = null,
  uvRepeatMeters = 0,
  matParams: THREE.MeshLambertMaterialParameters = {},
  surface?: TerrainSurface,
  surfaceOffset = 0.12,
  cover?: GroundCover,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const pad of pads) {
    if (surface) {
      pushDrapedPad(builder, pad, surface, surfaceOffset, uvRepeatMeters, cover);
      continue;
    }
    const hw = pad.w * 0.5;
    const hd = pad.d * 0.5;
    const cSW: Vec3 = [pad.x - hw, pad.zSW ?? pad.z, pad.y + hd];
    const cSE: Vec3 = [pad.x + hw, pad.zSE ?? pad.z, pad.y + hd];
    const cNE: Vec3 = [pad.x + hw, pad.zNE ?? pad.z, pad.y - hd];
    const cNW: Vec3 = [pad.x - hw, pad.zNW ?? pad.z, pad.y - hd];
    const uvRect: FaceUvRect =
      uvRepeatMeters > 0
        ? {
            u0: (pad.x - hw) / uvRepeatMeters,
            v0: (pad.y - hd) / uvRepeatMeters,
            u1: (pad.x + hw) / uvRepeatMeters,
            v1: (pad.y + hd) / uvRepeatMeters,
          }
        : DEFAULT_UV;
    builder.pushQuadNwSe(cSW, cSE, cNE, cNW, uvRect, hexToRgb(pad.colorHex));
  }
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, makeTexturedMat(tex, matParams));
}

/** 広場の舗装の模様 1 枚の長さ [m] */
export const PLAZA_TEXTURE_METERS = 4;

/** 歩道と同高度（+0.12m）のタイルが歩道と重なった際に Z-fighting を防ぐためのマテリアル設定 */
export const TILE_PAD_MAT_PARAMS: THREE.MeshLambertMaterialParameters = {
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
};

/**
 * 公園・緑地の地面パッドを結合 Mesh として生成する
 * @param parkPads 公園パッド記述子配列
 * @param surface 地形表面（指定時は歩道と同じく地形メッシュへ厳密密着させる）
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns 公園パッド Mesh（0 件時は null）
 */
export function buildParkPadsMesh(
  parkPads: ParkPadDescriptor[],
  surface?: TerrainSurface,
  cover?: GroundCover,
): THREE.Mesh | null {
  return buildPadsMesh(parkPads, null, 0, TILE_PAD_MAT_PARAMS, surface, undefined, cover);
}

/**
 * 駅前広場風のタイル状舗装パッドを結合 Mesh として生成する
 * @param plazaPads 広場パッド記述子配列
 * @param plazaTex 広場タイル舗装テクスチャ
 * @param surface 地形表面（指定時は歩道と同じく地形メッシュへ厳密密着させる）
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns 広場 Mesh（0 件時は null）
 */
export function buildPlazaPadsMesh(
  plazaPads: ParkPadDescriptor[],
  plazaTex: THREE.Texture | null,
  surface?: TerrainSurface,
  cover?: GroundCover,
): THREE.Mesh | null {
  return buildPadsMesh(plazaPads, plazaTex, PLAZA_TEXTURE_METERS, TILE_PAD_MAT_PARAMS, surface, undefined, cover);
}

/**
 * 水域パッドを半透明の水面結合 Mesh として生成する
 * @param waterPads 水域パッド記述子配列
 * @returns 水域 Mesh（0 件時は null）
 */
export function buildWaterPadsMesh(waterPads: ParkPadDescriptor[]): THREE.Mesh | null {
  return buildPadsMesh(waterPads, null, 0, {
    transparent: true,
    opacity: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

/**
 * 擁壁の面を、ブロックの絵柄の枚数で数えた UV で追加する（高さが違ってもブロックの大きさは変わらない）
 * @param builder ジオメトリビルダー
 * @param corners 左下・右下・右上・左上
 * @param us 始点側と終点側の、壁に沿った距離 [m]
 * @param slant 高さ 1m あたりの、面に沿った長さ（垂直な壁は 1）
 * @param rgb 頂点カラー
 */
function pushBlockQuad(
  builder: GeometryBufferBuilder,
  corners: [Vec3, Vec3, Vec3, Vec3],
  us: Vec2,
  slant: number,
  rgb: Rgb,
): void {
  const [bl, br, tr, tl] = corners;
  const base = bl[1];
  const [uvBl, uvBr, uvTr, uvTl] = corners.map((p, i): Vec2 => {
    const along = i === 1 || i === 2 ? us[1] : us[0];
    // 段は標高にそろえ、隣の区間と水平につなげる
    return [along / WALL_TILE_METERS, (base + (p[1] - base) * slant) / WALL_TILE_METERS];
  });
  builder.pushTri(bl, br, tr, uvBl, uvBr, uvTr, rgb);
  builder.pushTri(bl, tr, tl, uvBl, uvTr, uvTl, rgb);
}

/**
 * 1 本の擁壁セグメントをビルダーへ追加する
 * @param builder ジオメトリビルダー
 * @param w 擁壁記述子
 * @param us 始点側と終点側の、壁に沿った距離 [m]
 */
function emitSingleRetainingWall(builder: GeometryBufferBuilder, w: RetainingWallDescriptor, us: Vec2): void {
  const wallRgb: Rgb = [0.95, 0.96, 0.98];
  const railRgb: Rgb = [0.75, 0.8, 0.85];
  const zb0 = w.zBottom;
  const zb1 = w.zBottom1 ?? w.zBottom;
  const zt0 = w.zTop;
  const zt1 = w.zTop1 ?? w.zTop;
  const b0: Vec3 = [w.x0 + w.batterX, zb0, w.y0 + w.batterY];
  const b1: Vec3 = [w.x1 + w.batterX, zb1, w.y1 + w.batterY];
  const t0: Vec3 = [w.x0, zt0, w.y0];
  const t1: Vec3 = [w.x1, zt1, w.y1];
  const height = Math.max(zt0 - zb0, zt1 - zb1);
  const slant = height > 0 ? Math.hypot(height, w.batterX, w.batterY) / height : 1;
  pushBlockQuad(builder, [b0, b1, t1, t0], us, slant, wallRgb);
  if (w.noRail) return;
  const r0: Vec3 = [w.x0, zt0 + 0.65, w.y0];
  const r1: Vec3 = [w.x1, zt1 + 0.65, w.y1];
  pushBlockQuad(builder, [t0, t1, r1, r0], us, 1, railRgb);
}

/**
 * 崖・急段差の擁壁と上部安全柵を結合 Mesh として生成する
 * @param walls 擁壁記述子配列
 * @param meta アトラスメタデータ
 * @param atlasTex アトラステクスチャ
 * @returns 擁壁 Mesh（0 件時は null）
 */
export function buildRetainingWallsMesh(
  walls: RetainingWallDescriptor[],
  meta: BuildingAtlasMeta | null,
  atlasTex: THREE.Texture | null,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  let along = 0;
  for (const [i, w] of walls.entries()) {
    const prev = walls[i - 1];
    // 前の区間の続きなら、ブロックの横の位置をつなげる。離れた壁は座標から決め、軸に沿う崖がセルをまたいでもそろえる
    const start = prev?.x1 === w.x0 && prev.y1 === w.y0 ? along : w.x0 + w.y0;
    along = start + Math.hypot(w.x1 - w.x0, w.y1 - w.y0);
    emitSingleRetainingWall(builder, w, [start, along]);
  }
  const geo = builder.build();
  if (!geo) return null;
  const mat = makeTexturedMat(atlasTex, {
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  if (atlasTex) applyWallTileRepeat(mat, resolveModuleFaces(meta, 'retaining_wall').front);
  return new THREE.Mesh(geo, mat);
}

/**
 * 1 本の S 字カーブ岸辺スロープをビルダーへ追加する
 * @param builder ジオメトリビルダー
 * @param c 岸辺カーブ記述子
 */
function emitShoreCurveSegment(builder: GeometryBufferBuilder, c: WaterShoreCurveDescriptor): void {
  const segments = 4;
  const grassRgb = hexToRgb(0x4d7c0f);
  const waterRgb = hexToRgb(0x0284c7);
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const s0 = 0.5 * (1 - Math.cos(t0 * Math.PI));
    const s1 = 0.5 * (1 - Math.cos(t1 * Math.PI));
    const z0 = c.zLand + (c.zWater - c.zLand) * s0;
    const z1 = c.zLand + (c.zWater - c.zLand) * s1;
    const d0 = c.widthMeters * t0;
    const d1 = c.widthMeters * t1;
    const p0: Vec3 = [c.x0 + c.dirX * d0, z0, c.y0 + c.dirY * d0];
    const p1: Vec3 = [c.x1 + c.dirX * d0, z0, c.y1 + c.dirY * d0];
    const p2: Vec3 = [c.x1 + c.dirX * d1, z1, c.y1 + c.dirY * d1];
    const p3: Vec3 = [c.x0 + c.dirX * d1, z1, c.y0 + c.dirY * d1];
    const tm = (s0 + s1) * 0.5;
    const rgb: Rgb = [
      grassRgb[0] * (1 - tm) + waterRgb[0] * tm,
      grassRgb[1] * (1 - tm) + waterRgb[1] * tm,
      grassRgb[2] * (1 - tm) + waterRgb[2] * tm,
    ];
    builder.pushQuad(p0, p1, p2, p3, DEFAULT_UV, rgb);
  }
}

/**
 * 水域と緑地を S 字カーブでなだらかに接続する岸辺スロープ結合 Mesh を生成する
 * @param curves 岸辺カーブ記述子配列
 * @returns 岸辺カーブ Mesh（0 件時は null）
 */
export function buildWaterShoreCurvesMesh(curves: WaterShoreCurveDescriptor[]): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const c of curves) emitShoreCurveSegment(builder, c);
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

/** GPU 風揺れ用経過時間 uniform */
export interface WindUniform {
  value: number;
}

/** 草シェルの層数（collision_dent_shadow_and_vehicle_tuning_spec §4） */
export const GRASS_SHELL_LAYERS = 4;
/** 1 チャンクで描く草パッチの上限（超過分は決定論的に間引く） */
export const GRASS_MAX_INSTANCES_PER_CHUNK = 1500;
/**
 * 草パッチのうち、実際に草が見えている範囲（板の幅・草の高さを 1 とし、位置は板の中心から）。
 * grass_shells.png の葉は断面の左上に寄り、上の 2 層はほぼ空なので、板の大きさより小さい。影はこの範囲に合わせる。
 */
export const GRASS_VISIBLE_SHAPE = {
  centerX: -0.22,
  centerZ: -0.21,
  diameter: 0.55,
  topRatio: 0.05 + 0.95 / 3,
} as const;
/** grass_shells.png に並ぶ断面の枚数 */
const GRASS_TEXTURE_SLICES = 16;
/** 間引いたときの水平スケール補正の上限 */
const GRASS_THINNING_MAX_SCALE = 1.6;

/**
 * 1 チャンクの草パッチを描画上限まで決定論的に間引く
 * 配列順に n / max 間隔で選び（乱数を使わず全体から均等に選ぶ）、被覆率の低下を和らげるため水平スケールを
 * min(1.6, sqrt(n / max)) 倍する。上限以下なら入力をそのまま返す。
 * @param clumps 草パッチ配置
 * @param maxCount 上限
 * @returns 描画する草パッチ（入力は書き換えない）
 */
export function selectGrassInstancesForBudget(clumps: GrassClumpPlacement[], maxCount: number): GrassClumpPlacement[] {
  const n = clumps.length;
  if (n <= maxCount || maxCount <= 0) return clumps;
  const step = n / maxCount;
  const scaleFix = Math.min(GRASS_THINNING_MAX_SCALE, Math.sqrt(step));
  const out: GrassClumpPlacement[] = [];
  // ここに来るのは n > maxCount のときだけなので回数は maxCount と同じ。上限 Infinity でも必ず n 回で止まる
  const count = Math.min(n, maxCount);
  for (let i = 0; i < count; i++) {
    const c = clumps[Math.floor(i * step)];
    out.push({ ...c, scale: c.scale * scaleFix });
  }
  return out;
}

/**
 * 全シェル層を 1 つにまとめたジオメトリ（層ごとの UV 断面・暗化カラー・高さ比 aShellT を頂点に持つ）
 * @param opts シェル層設定
 * @param textured 断面テクスチャを貼るか（無ければ緑の単色で暗化）
 * @returns 結合ジオメトリ
 */
function createMergedGrassShellGeometry(opts: GrassSliceOptions, textured: boolean): THREE.BufferGeometry {
  const layers = Math.max(1, opts.sliceCount);
  const texSlices = opts.textureSliceCount ?? GRASS_TEXTURE_SLICES;
  const hw = opts.widthMeters * 0.5;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const shellT: number[] = [];
  const index: number[] = [];
  for (let l = 0; l < layers; l++) {
    const t = layers <= 1 ? 0 : l / (layers - 1);
    const y = (0.05 + t * 0.95) * opts.heightMeters;
    const slice = Math.round(t * (texSlices - 1));
    const u0 = slice / texSlices;
    const u1 = (slice + 1) / texSlices;
    // 根元に影を残すため下層ほど暗くする
    const shade = 0.35 + 0.65 * t;
    const rgb: Rgb = textured ? [shade, shade, shade] : [0.25 * shade, 0.72 * shade, 0.25 * shade];
    const base = l * 4;
    pos.push(-hw, y, hw, hw, y, hw, hw, y, -hw, -hw, y, -hw);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    for (let k = 0; k < 4; k++) {
      col.push(rgb[0], rgb[1], rgb[2]);
      shellT.push(t);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // 水平な層の法線はすべて上向き
  const normal = new Float32Array(pos.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aShellT', new THREE.Float32BufferAttribute(shellT, 1));
  geo.setIndex(index);
  return geo;
}

/** シェル（水平な層の重なり）の風揺れの設定 */
export interface ShellSway {
  /** 位置による位相のずれ（X・Z 方向）[1/m] */
  phaseX: number;
  phaseZ: number;
  /** 揺れの速さ [rad/s] */
  speed: number;
  /** 最上層の揺れ幅（ジオメトリの単位） */
  amp: number;
  /** Z 方向の揺れの周期の比（X と揃わないようにする） */
  zRatio: number;
  /** プログラムキャッシュキー */
  cacheKey: string;
}

/** 草の風揺れ */
const GRASS_SWAY: ShellSway = {
  phaseX: 0.15,
  phaseZ: 0.15,
  speed: 2.2,
  amp: 0.14,
  zRatio: 0.85,
  cacheKey: 'grass-shell',
};

/**
 * シェルのマテリアルへ GPU 頂点シェーダの風揺れを組み込む（揺れ幅は層の高さ比 aShellT の 2 乗。草・公園の木で共有）
 * @param mat 対象マテリアル
 * @param windUniform 共有経過時間 uniform
 * @param sway 揺れの設定
 */
export function attachShellWindShader(mat: THREE.MeshLambertMaterial, windUniform: WindUniform, sway: ShellSway): void {
  mat.userData.gpuWindUniform = windUniform;
  /**
   * GLSL の浮動小数リテラル
   * @param v 値
   * @returns 文字列
   */
  const f = (v: number): string => v.toFixed(3);
  /**
   * 頂点シェーダへ風揺れ変位を注入する
   * @param shader Three.js シェーダパラメータ
   */
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nattribute float aShellT;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * ${f(sway.phaseX)} + instanceMatrix[3][2] * ${f(sway.phaseZ)} + uWindTime * ${f(sway.speed)};
          float wAmp = aShellT * aShellT * ${f(sway.amp)};
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * ${f(sway.zRatio)}) * wAmp;
        #endif`,
      );
  };
  /**
   * シェル用のプログラムキャッシュキー
   * @returns キャッシュキー
   */
  mat.customProgramCacheKey = () => sway.cacheKey;
}

const grassMaterialCache = new WeakMap<WindUniform, Map<THREE.Texture | null, THREE.MeshLambertMaterial>>();

/**
 * 風 uniform とテクスチャごとに 1 個の草シェルマテリアルを共有して返す（全チャンクで 1 プログラム）
 * @param shellTex 断面テクスチャ（無ければ null）
 * @param windUniform 共有経過時間 uniform
 * @returns マテリアル
 */
function getSharedGrassMaterial(shellTex: THREE.Texture | null, windUniform: WindUniform): THREE.MeshLambertMaterial {
  let byTex = grassMaterialCache.get(windUniform);
  if (!byTex) {
    byTex = new Map();
    grassMaterialCache.set(windUniform, byTex);
  }
  let mat = byTex.get(shellTex);
  if (!mat) {
    mat = createTexturedMat(shellTex, { vertexColors: true, alphaTest: 0.35, transparent: false });
    attachShellWindShader(mat, windUniform, GRASS_SWAY);
    byTex.set(shellTex, mat);
  }
  return mat;
}

/**
 * 建物・高架の影の中にある草パッチのインスタンスカラーを暗くする（影の外は白 = 元の色）
 * @param inst 草の InstancedMesh
 * @param clumps インスタンスと同じ順の草パッチ
 * @param field 影の場
 */
function applyGrassShadowShade(inst: THREE.InstancedMesh, clumps: GrassClumpPlacement[], field: ShadowField): void {
  const lit = new THREE.Color(1, 1, 1);
  const shaded = new THREE.Color(IN_SHADOW_BRIGHTNESS, IN_SHADOW_BRIGHTNESS, IN_SHADOW_BRIGHTNESS);
  clumps.forEach((c, i) => {
    inst.setColorAt(i, field.isShadowedAt(c.x, c.y) ? shaded : lit);
  });
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
}

/**
 * 多層シェルテクスチャリングによる草パッチを、全層を結合した InstancedMesh 1 個（1 ドローコール）で生成する
 * 根元ほど暗くし、葉先に向かって t^2 で GPU 頂点シェーダにより風になびく。パッチ数は opts.maxInstances まで間引く。
 * @param clumps 草パッチ配置配列
 * @param shellTex grass_shells.png テクスチャ（未ロード時は null）
 * @param opts シェル層設定
 * @param sharedWindUniform チャンク間で共有する風時間 uniform（省略時は新規作成）
 * @returns InstancedMesh を 1 個持つ Group（0 件時は null）
 */
export function buildGrassClumpGroup(
  clumps: GrassClumpPlacement[],
  shellTex: THREE.Texture | null,
  opts: GrassSliceOptions,
  sharedWindUniform?: WindUniform,
): THREE.Group | null {
  if (clumps.length === 0 || opts.sliceCount <= 0) return null;
  const selected = selectGrassInstancesForBudget(clumps, opts.maxInstances ?? Number.POSITIVE_INFINITY);
  const group = new THREE.Group();
  const windUniform = sharedWindUniform ?? { value: 0 };
  group.userData.gpuWindUniform = windUniform;
  const geo = createMergedGrassShellGeometry(opts, shellTex !== null);
  const inst = new THREE.InstancedMesh(geo, getSharedGrassMaterial(shellTex, windUniform), selected.length);
  const dummy = new THREE.Object3D();
  for (let idx = 0; idx < selected.length; idx++) {
    const c = selected[idx];
    dummy.position.set(c.x, c.z, c.y);
    dummy.rotation.set(0, c.rotationRad, 0);
    dummy.scale.set(c.scale, c.scaleY ?? c.scale, c.scale);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (opts.shadowField) applyGrassShadowShade(inst, selected, opts.shadowField);
  inst.computeBoundingSphere();
  group.add(inst);
  return group;
}
