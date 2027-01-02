import * as THREE from 'three';
import { type FacadeStyle } from '../buildings/Facade';
/** 1 面分の UV 領域 */
export interface FaceUvRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export type Vec3 = [number, number, number];

export type Vec2 = [number, number];

export type Rgb = [number, number, number];

/**
 * 位置・法線・UV・頂点カラーを蓄積して 1 つの BufferGeometry にまとめるビルダー
 */
export class GeometryBufferBuilder {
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

export const DEFAULT_UV: FaceUvRect = { u0: 0, v0: 0, u1: 1, v1: 1 };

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
