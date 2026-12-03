import * as THREE from 'three';
import type {
  DualWaterCellDescriptor,
  GrassClumpPlacement,
  ParkPadDescriptor,
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
  RetainingWallDescriptor,
  WaterShoreCurveDescriptor,
} from '../../domain/index';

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
  modules: Record<string, BuildingModuleFaces>;
}

/** 草スタック/シェル設定 */
export interface GrassSliceOptions {
  sliceCount: number;
  widthMeters: number;
  heightMeters: number;
}

type Vec3 = [number, number, number];
type Vec2 = [number, number];
type Rgb = [number, number, number];

const DEFAULT_UV: FaceUvRect = { u0: 0, v0: 0, u1: 1, v1: 1 };

/**
 * 位置・法線・UV・頂点カラーを蓄積して 1 つの BufferGeometry にまとめるビルダー
 */
class GeometryBufferBuilder {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];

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
   * @returns 頂点があれば BufferGeometry、空なら null
   */
  build(): THREE.BufferGeometry | null {
    if (this.pos.length === 0) return null;
    const geo = new THREE.BufferGeometry();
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
function hexToRgb(hex: number, mul = 1.0): Rgb {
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
  const steps = ((Math.round(facingRad / (Math.PI / 2)) % 4) + 4) % 4;
  if (steps === 0) return found;
  const arr = [found.front, found.right, found.back, found.left];
  return {
    front: arr[(4 - steps) % 4],
    right: arr[(5 - steps) % 4],
    back: arr[(6 - steps) % 4],
    left: arr[(7 - steps) % 4],
  };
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
): void {
  const faceArr = [faces.front, faces.right, faces.back, faces.left];
  for (let i = 0; i < ring.length; i++) {
    const p0 = ring[i];
    const p1 = ring[(i + 1) % ring.length];
    const uvRect = faceArr[i % 4];
    builder.pushQuad([p0[0], zb, p0[1]], [p1[0], zb, p1[1]], [p1[0], zt, p1[1]], [p0[0], zt, p0[1]], uvRect, rgb);
  }
  if (emitCap && ring.length >= 3) {
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const center: Vec3 = [cx, zt, cy];
    const cuv: Vec2 = [(capUv.u0 + capUv.u1) * 0.5, (capUv.v0 + capUv.v1) * 0.5];
    for (let i = 0; i < ring.length; i++) {
      const p0 = ring[i];
      const p1 = ring[(i + 1) % ring.length];
      builder.pushTri(center, [p0[0], zt, p0[1]], [p1[0], zt, p1[1]], cuv, cuv, cuv, capRgb);
    }
  }
}

/**
 * 形状種別に応じた 2D 外周リングを生成する
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param shape 平面形状
 * @returns 2D 頂点列
 */
function buildFootprintRing(cx: number, cy: number, w: number, d: number, shape: string): Vec2[] {
  const hw = w * 0.5;
  const hd = d * 0.5;
  if (shape === 'triangular') {
    return [
      [cx - hw, cy + hd],
      [cx + hw, cy + hd],
      [cx, cy - hd],
    ];
  }
  if (shape === 'rounded_barrel') {
    const r = Math.min(hw, hd) * 0.45;
    return [
      [cx - hw + r, cy + hd],
      [cx + hw - r, cy + hd],
      [cx + hw, cy + hd - r],
      [cx + hw, cy - hd + r],
      [cx + hw - r, cy - hd],
      [cx - hw + r, cy - hd],
      [cx - hw, cy - hd + r],
      [cx - hw, cy + hd - r],
    ];
  }
  return [
    [cx - hw, cy + hd],
    [cx + hw, cy + hd],
    [cx + hw, cy - hd],
    [cx - hw, cy - hd],
  ];
}

/**
 * 建物1層分の側面・天面ポリゴンを出力する
 * @param builder ジオメトリビルダー
 * @param b 建物記述子
 * @param layer 層記述子
 * @param meta アトラスメタデータ
 */
function emitBuildingLayer(
  builder: GeometryBufferBuilder,
  b: ProceduralBuildingDescriptor,
  layer: ProceduralBuildingLayer,
  meta: BuildingAtlasMeta | null,
): void {
  const faces = resolveModuleFaces(meta, layer.moduleId, b.facingRad);
  const rgb = hexToRgb(b.colorHex);
  const capRgb = hexToRgb(b.roofColorHex, 0.9);
  const capUv = resolveModuleFaces(meta, 'roof_tiles').front;
  const segs = Math.max(1, layer.repeatY);
  const segH = layer.height / segs;

  const parts =
    b.footprintShape.startsWith('tetromino_') && b.collisionParts.length > 0
      ? b.collisionParts
      : [{ x: b.x, y: b.y, w: b.w, d: b.d }];

  for (const part of parts) {
    const lw = Math.max(1.2, part.w - layer.insetMeters * 2);
    const ld = Math.max(1.2, part.d - layer.insetMeters * 2);
    const ring = buildFootprintRing(part.x, part.y, lw, ld, b.footprintShape);
    for (let s = 0; s < segs; s++) {
      const zb = layer.zBottom + s * segH;
      emitPrismRing(builder, ring, zb, zb + segH, faces, rgb, capRgb, capUv, s === segs - 1);
    }
  }
}

/**
 * テクスチャ・頂点カラー付き Lambert マテリアルを生成する
 * @param tex テクスチャ
 * @param extra 追加オプション
 * @returns マテリアル
 */
function makeTexturedMat(
  tex: THREE.Texture | null,
  extra: THREE.MeshLambertMaterialParameters = {},
): THREE.MeshLambertMaterial {
  const params: THREE.MeshLambertMaterialParameters = {
    vertexColors: true,
    side: THREE.DoubleSide,
    ...extra,
  };
  if (tex) params.map = tex;
  return new THREE.MeshLambertMaterial(params);
}

/**
 * 全プロシージャル建物の 5 層メッシュを 1 つの Mesh に結合して生成する
 * @param buildings 建物記述子配列
 * @param meta アトラスメタデータ（未ロード時は null）
 * @param atlasTex アトラステクスチャ（未ロード時は null）
 * @returns 結合済み建物 Mesh（建物 0 件時は null）
 */
export function buildProceduralBuildingsMesh(
  buildings: ProceduralBuildingDescriptor[],
  meta: BuildingAtlasMeta | null,
  atlasTex: THREE.Texture | null,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const b of buildings) {
    for (const layer of b.layers) {
      emitBuildingLayer(builder, b, layer, meta);
    }
  }
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, makeTexturedMat(atlasTex));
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
  const [b0, b1, b2, b3] = boxCorners(cx, cy, w, d, zBase);
  const [t0, t1, t2, t3] = boxCorners(cx, cy, w, d, zBase + h);
  builder.pushQuad(b0, b1, t1, t0, uv, rgb);
  builder.pushQuad(b1, b2, t2, t1, uv, rgb);
  builder.pushQuad(b2, b3, t3, t2, uv, rgb);
  builder.pushQuad(b3, b0, t0, t3, uv, rgb);
  builder.pushQuad(t0, t1, t2, t3, uv, rgb);
}

/**
 * 全建物の屋根形状プリセットを 1 つの Mesh に結合して生成する
 * @param buildings 建物記述子配列
 * @param meta アトラスメタデータ
 * @param atlasTex アトラステクスチャ
 * @returns 結合済み屋根 Mesh（対象 0 件時は null）
 */
export function buildProceduralRoofsMesh(
  buildings: ProceduralBuildingDescriptor[],
  meta: BuildingAtlasMeta | null,
  atlasTex: THREE.Texture | null,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  const roofUv = resolveModuleFaces(meta, 'roof_tiles').front;

  for (const b of buildings) {
    const topLayer = b.layers[b.layers.length - 1];
    const zTop = topLayer ? topLayer.zBottom + topLayer.height : b.baseZ;
    const rgb = hexToRgb(b.roofColorHex);

    const roofCtx: RoofEmitCtx = { builder, b, zBase: zTop, uv: roofUv, rgb };
    if (b.roofShape === 'gable') {
      emitGableRoof(roofCtx);
    } else if (b.roofShape === 'hip') {
      emitHipRoof(roofCtx);
    } else if (b.roofShape === 'shed') {
      emitShedRoof(roofCtx);
    } else if (b.roofShape === 'stepped_crown') {
      emitBoxRoof(builder, b.x, b.y, b.w * 0.55, b.d * 0.55, zTop, b.roofHeight, roofUv, rgb);
      emitBoxRoof(builder, b.x, b.y, 0.25, 0.25, zTop + b.roofHeight, 2.5, roofUv, [0.85, 0.88, 0.92]);
    } else {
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
  }

  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, makeTexturedMat(atlasTex));
}

/**
 * 平面パッド群を 1 つの結合 Mesh として生成する共通ヘルパー
 * @param pads パッド記述子配列
 * @param tex テクスチャ（null 時は単色）
 * @param uvRepeatMeters UV 1枚あたりのメートル数（0 なら 0..1 固定）
 * @param matParams マテリアルパラメータ
 * @returns 結合 Mesh（0 件時は null）
 */
function buildPadsMesh(
  pads: ParkPadDescriptor[],
  tex: THREE.Texture | null = null,
  uvRepeatMeters = 0,
  matParams: THREE.MeshLambertMaterialParameters = {},
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const pad of pads) {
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
    builder.pushQuad(cSW, cSE, cNE, cNW, uvRect, hexToRgb(pad.colorHex));
  }
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, makeTexturedMat(tex, matParams));
}

/**
 * 公園・緑地の地面パッドを結合 Mesh として生成する
 * @param parkPads 公園パッド記述子配列
 * @returns 公園パッド Mesh（0 件時は null）
 */
export function buildParkPadsMesh(parkPads: ParkPadDescriptor[]): THREE.Mesh | null {
  return buildPadsMesh(parkPads);
}

/**
 * 駅前広場風のタイル状舗装パッドを結合 Mesh として生成する
 * @param plazaPads 広場パッド記述子配列
 * @param plazaTex 広場タイル舗装テクスチャ
 * @returns 広場 Mesh（0 件時は null）
 */
export function buildPlazaPadsMesh(plazaPads: ParkPadDescriptor[], plazaTex: THREE.Texture | null): THREE.Mesh | null {
  return buildPadsMesh(plazaPads, plazaTex, 4.0);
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
 * 1 本の擁壁セグメントをビルダーへ追加する
 * @param builder ジオメトリビルダー
 * @param w 擁壁記述子
 * @param wallUv 壁 UV
 */
function emitSingleRetainingWall(builder: GeometryBufferBuilder, w: RetainingWallDescriptor, wallUv: FaceUvRect): void {
  const wallRgb: Rgb = [0.95, 0.96, 0.98];
  const railRgb: Rgb = [0.75, 0.8, 0.85];
  const b0: Vec3 = [w.x0 + w.batterX, w.zBottom, w.y0 + w.batterY];
  const b1: Vec3 = [w.x1 + w.batterX, w.zBottom, w.y1 + w.batterY];
  const t0: Vec3 = [w.x0, w.zTop, w.y0];
  const t1: Vec3 = [w.x1, w.zTop, w.y1];
  builder.pushQuad(b0, b1, t1, t0, wallUv, wallRgb);
  const r0: Vec3 = [w.x0, w.zTop + 0.65, w.y0];
  const r1: Vec3 = [w.x1, w.zTop + 0.65, w.y1];
  builder.pushQuad(t0, t1, r1, r0, wallUv, railRgb);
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
  const wallUv = resolveModuleFaces(meta, 'retaining_wall').front;
  for (const w of walls) emitSingleRetainingWall(builder, w, wallUv);
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, makeTexturedMat(atlasTex));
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
  if (curves.length === 0) return null;
  const builder = new GeometryBufferBuilder();
  for (const c of curves) emitShoreCurveSegment(builder, c);
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

interface DualSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  nx: number;
  ny: number;
}

/**
 * 四半円弧の境界セグメント列を生成する
 * @param cx 円弧中心 X
 * @param cy 円弧中心 Y
 * @param r 半径
 * @param a0 開始角
 * @param a1 終了角
 * @param outwardSign 法線向き (+1 or -1)
 * @returns 境界セグメント配列
 */
function buildArcSegments(
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  outwardSign: number,
): DualSegment[] {
  const steps = 3;
  const out: DualSegment[] = [];
  for (let i = 0; i < steps; i++) {
    const t0 = a0 + ((a1 - a0) * i) / steps;
    const t1 = a0 + ((a1 - a0) * (i + 1)) / steps;
    const tm = (t0 + t1) * 0.5;
    out.push({
      x0: cx + Math.cos(t0) * r,
      y0: cy + Math.sin(t0) * r,
      x1: cx + Math.cos(t1) * r,
      y1: cy + Math.sin(t1) * r,
      nx: Math.cos(tm) * outwardSign,
      ny: Math.sin(tm) * outwardSign,
    });
  }
  return out;
}

interface DualArcSpec {
  ox: number;
  oy: number;
  a0: number;
  a1: number;
  sign: number;
}

const DUAL_STRAIGHT_SPECS: Record<number, { x0: number; y0: number; x1: number; y1: number; nx: number; ny: number }> =
  {
    3: { x0: -1, y0: 0, x1: 1, y1: 0, nx: 0, ny: -1 },
    12: { x0: -1, y0: 0, x1: 1, y1: 0, nx: 0, ny: 1 },
    5: { x0: 0, y0: -1, x1: 0, y1: 1, nx: -1, ny: 0 },
    10: { x0: 0, y0: -1, x1: 0, y1: 1, nx: 1, ny: 0 },
  };

const DUAL_ARC_SPECS: Record<number, DualArcSpec[]> = {
  1: [{ ox: -1, oy: -1, a0: 0, a1: Math.PI / 2, sign: -1 }],
  14: [{ ox: -1, oy: -1, a0: 0, a1: Math.PI / 2, sign: 1 }],
  2: [{ ox: 1, oy: -1, a0: Math.PI / 2, a1: Math.PI, sign: -1 }],
  13: [{ ox: 1, oy: -1, a0: Math.PI / 2, a1: Math.PI, sign: 1 }],
  4: [{ ox: -1, oy: 1, a0: -Math.PI / 2, a1: 0, sign: -1 }],
  11: [{ ox: -1, oy: 1, a0: -Math.PI / 2, a1: 0, sign: 1 }],
  8: [{ ox: 1, oy: 1, a0: Math.PI, a1: (Math.PI * 3) / 2, sign: -1 }],
  7: [{ ox: 1, oy: 1, a0: Math.PI, a1: (Math.PI * 3) / 2, sign: 1 }],
  6: [
    { ox: 1, oy: -1, a0: Math.PI / 2, a1: Math.PI, sign: -1 },
    { ox: -1, oy: 1, a0: -Math.PI / 2, a1: 0, sign: -1 },
  ],
  9: [
    { ox: -1, oy: -1, a0: 0, a1: Math.PI / 2, sign: -1 },
    { ox: 1, oy: 1, a0: Math.PI, a1: (Math.PI * 3) / 2, sign: -1 },
  ],
};

/**
 * Dual-Grid 4bit マスク (1..14) に対応する境界セグメント列を返す
 * @param c Dual-Grid セル記述子
 * @returns 境界セグメント配列
 */
function resolveDualCellSegments(c: DualWaterCellDescriptor): DualSegment[] {
  const h = c.size * 0.5;
  const straight = DUAL_STRAIGHT_SPECS[c.mask];
  if (straight) {
    return [
      {
        x0: c.cx + straight.x0 * h,
        y0: c.cy + straight.y0 * h,
        x1: c.cx + straight.x1 * h,
        y1: c.cy + straight.y1 * h,
        nx: straight.nx,
        ny: straight.ny,
      },
    ];
  }
  const arcs = DUAL_ARC_SPECS[c.mask] ?? [];
  return arcs.flatMap((a) => buildArcSegments(c.cx + a.ox * h, c.cy + a.oy * h, h, a.a0, a.a1, a.sign));
}

/**
 * Dual-Grid 水域境界セル群から、緑地カーブ Mesh と広場護岸擁壁 Mesh を生成する
 * @param cells Dual-Grid 水域セル配列
 * @param meta アトラスメタデータ
 * @param atlasTex アトラステクスチャ
 * @returns 岸辺カーブ Mesh と護岸擁壁 Mesh
 */
export function buildDualWaterBoundaryMeshes(
  cells: DualWaterCellDescriptor[],
  meta: BuildingAtlasMeta | null,
  atlasTex: THREE.Texture | null,
): { shoreMesh: THREE.Mesh | null; wallMesh: THREE.Mesh | null } {
  const shoreBuilder = new GeometryBufferBuilder();
  const wallBuilder = new GeometryBufferBuilder();
  const wallUv = resolveModuleFaces(meta, 'retaining_wall').front;

  for (const c of cells) {
    for (const seg of resolveDualCellSegments(c)) {
      if (c.mode === 'park_curve') {
        emitShoreCurveSegment(shoreBuilder, {
          x0: seg.x0,
          y0: seg.y0,
          x1: seg.x1,
          y1: seg.y1,
          dirX: seg.nx,
          dirY: seg.ny,
          zLand: c.zLand,
          zWater: c.zWater,
          widthMeters: 2.5,
        });
      } else {
        emitSingleRetainingWall(
          wallBuilder,
          {
            x0: seg.x0,
            y0: seg.y0,
            x1: seg.x1,
            y1: seg.y1,
            zBottom: c.zWater - 0.04,
            zTop: c.zWater + 0.35,
            batterX: seg.nx * 0.25,
            batterY: seg.ny * 0.25,
          },
          wallUv,
        );
      }
    }
  }

  const shoreGeo = shoreBuilder.build();
  const wallGeo = wallBuilder.build();
  return {
    shoreMesh: shoreGeo
      ? new THREE.Mesh(shoreGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
      : null,
    wallMesh: wallGeo ? new THREE.Mesh(wallGeo, makeTexturedMat(atlasTex)) : null,
  };
}

/** GPU 風揺れ用経過時間 uniform */
export interface WindUniform {
  value: number;
}

/**
 * 草シェルマテリアルへ GPU 頂点シェーダ風揺れアニメーションを組み込む
 * @param mat 対象マテリアル
 * @param windUniform 共有経過時間 uniform
 * @param t2 高さ比率の2乗 (t^2)
 */
function attachGrassWindShader(mat: THREE.MeshLambertMaterial, windUniform: WindUniform, t2: number): void {
  mat.userData.gpuWindUniform = windUniform;
  /**
   * 頂点シェーダへ風揺れ変位を注入する
   * @param shader Three.js シェーダパラメータ
   */
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.uniforms.uWindAmp = { value: t2 * 0.14 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nuniform float uWindAmp;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * 0.15 + instanceMatrix[3][2] * 0.15 + uWindTime * 2.2;
          transformed.x += cos(wPhase) * uWindAmp;
          transformed.z += sin(wPhase * 0.85) * uWindAmp;
        #endif`,
      );
  };
}

/**
 * 多層シェルテクスチャリングによる草パッチ InstancedMesh グループを生成する
 * 根元ほど暗くし、葉先に向かって t^2 で GPU 頂点シェーダにより風になびく形状を構成する
 * @param clumps 草パッチ配置配列
 * @param shellTex grass_shells.png テクスチャ（未ロード時は null）
 * @param opts シェル層設定
 * @param sharedWindUniform チャンク間で共有する風時間 uniform（省略時は新規作成）
 * @returns シェル層ごとの InstancedMesh をまとめた Group（0 件時は null）
 */
export function buildGrassClumpGroup(
  clumps: GrassClumpPlacement[],
  shellTex: THREE.Texture | null,
  opts: GrassSliceOptions,
  sharedWindUniform?: WindUniform,
): THREE.Group | null {
  if (clumps.length === 0 || opts.sliceCount <= 0) return null;
  const group = new THREE.Group();
  const windUniform = sharedWindUniform ?? { value: 0 };
  group.userData.gpuWindUniform = windUniform;
  const dummy = new THREE.Object3D();

  for (let s = 0; s < opts.sliceCount; s++) {
    const t = opts.sliceCount <= 1 ? 0 : s / (opts.sliceCount - 1);
    const geo = new THREE.PlaneGeometry(opts.widthMeters, opts.widthMeters);
    geo.rotateX(-Math.PI / 2);
    const uvAttr = geo.getAttribute('uv');
    const u0 = s / opts.sliceCount;
    const u1 = (s + 1) / opts.sliceCount;
    for (let i = 0; i < uvAttr.count; i++) {
      const u = uvAttr.getX(i);
      uvAttr.setX(i, u0 + u * (u1 - u0));
    }
    uvAttr.needsUpdate = true;

    // 根元に影を残すため下層ほど暗くする
    const shade = 0.35 + 0.65 * t;
    const baseColor = shellTex
      ? new THREE.Color(shade, shade, shade)
      : new THREE.Color(0.25 * shade, 0.72 * shade, 0.25 * shade);
    const mat = makeTexturedMat(shellTex, {
      vertexColors: false,
      color: baseColor,
      alphaTest: 0.35,
      transparent: false,
    });
    attachGrassWindShader(mat, windUniform, t * t);

    const inst = new THREE.InstancedMesh(geo, mat, clumps.length);
    const hRatio = 0.05 + t * 0.95;
    for (let idx = 0; idx < clumps.length; idx++) {
      const c = clumps[idx];
      const sy = c.scaleY ?? c.scale;
      dummy.position.set(c.x, c.z + hRatio * opts.heightMeters * sy, c.y);
      dummy.rotation.set(0, c.rotationRad, 0);
      dummy.scale.set(c.scale, sy, c.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }
  return group;
}
