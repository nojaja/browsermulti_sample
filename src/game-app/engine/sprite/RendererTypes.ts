import * as THREE from 'three';
import { VEHICLES } from '../../game/constants';
import type { VehicleCategory } from '../../game/GameTypes';
import type { SkidSize } from '../vfx/DecalParticlePool';
import type { SpriteStackAssets, SpriteStackMetaEntry } from './SpriteStackAssets';
import {
  createSpriteStackGeometry,
  createSpriteStackMaterial,
  resolveStackDisplaySize,
  type StackDisplaySize,
} from './SpriteStackMesh';

export const RENDER_CULL_RANGE_METERS = 160;

/** 描画機能の指定（visual_update_daytime_tokyo.md §12。省略した機能は無効） */
export interface SpriteStackRendererOptions {
  /** 車両の接地 AO（§3.4） */
  contactAo?: boolean;
  /** 煙のノイズ溶解と片側からの光（§8.1） */
  smokeShading?: boolean;
  /** 車両の煤・焦げ（§8.2） */
  vehicleSoot?: boolean;
  /** 衝突時の破片（§8.3） */
  collisionDebris?: boolean;
}

/**
 * 車両タイヤ痕サイズ取得
 *
 * 車両カテゴリに応じたタイヤ痕の幅・長さスケール区分を返す。
 * 大型車と小型車で路面に残るスキッドマークの太さを適切に変えるため。
 * @param category 車両カテゴリ
 * @returns タイヤ痕サイズ区分
 */
export function getVehicleSkidSize(category: VehicleCategory): SkidSize {
  return VEHICLES[category]?.skidSize ?? 'medium';
}

/**
 * 歩行・ダッシュ速度に応じたテクスチャアニメサイクルレート（Hz）を算出する。
 * ダッシュ走行時に腕振りが過剰に高速化しないよう上限を抑えている。
 * @param speed 移動速度（m/s）
 * @returns アニメーションサイクルレート（Hz）
 */
export function computeWalkCycleRate(speed: number): number {
  return Math.min(8.5, Math.max(5.5, speed * 1.15));
}

/**
 * 表示幅から決めた縮尺でのスタック表示サイズ（アイテム用）
 * @param meta スライスシートのメタ情報
 * @param pxToMeters 1px あたりの長さ [m]
 * @returns 表示サイズ（<id>.json の display で上書き可能）
 */
export function scaledDisplaySize(meta: SpriteStackMetaEntry, pxToMeters: number): StackDisplaySize {
  return resolveStackDisplaySize(meta, {
    widthMeters: meta.sliceW * pxToMeters,
    lengthMeters: meta.sliceH * pxToMeters,
    heightMeters: meta.sliceCount * pxToMeters,
  });
}

/**
 * 描画範囲外（カメラから 160m 超）かどうかを判定する
 * @param x 対象 X
 * @param y 対象 Y
 * @param camX カメラ中心 X
 * @param camY カメラ中心 Y
 * @param hasCam カメラ対象が存在するか
 * @returns 範囲外の場合 true
 */
export function isOutOfRenderRange(x: number, y: number, camX: number, camY: number, hasCam: boolean): boolean {
  return hasCam && (Math.abs(x - camX) > RENDER_CULL_RANGE_METERS || Math.abs(y - camY) > RENDER_CULL_RANGE_METERS);
}

/**
 * 描画範囲外（カメラから 160m 超）の場合にメッシュと影を非表示にして true を返す
 * @param x 対象 X
 * @param y 対象 Y
 * @param camX カメラ中心 X
 * @param camY カメラ中心 Y
 * @param hasCam カメラ対象が存在するか
 * @param mesh 対象メッシュ
 * @param shadow 対象影メッシュ
 * @returns 範囲外の場合 true
 */
export function hideIfOutOfRenderRange(
  x: number,
  y: number,
  camX: number,
  camY: number,
  hasCam: boolean,
  mesh: THREE.Object3D | undefined,
  shadow?: THREE.Object3D | undefined,
): boolean {
  if (!mesh || !isOutOfRenderRange(x, y, camX, camY, hasCam)) {
    return false;
  }
  mesh.visible = false;
  if (shadow) shadow.visible = false;
  return true;
}

/**
 * 表示物をグループから外し、その表示物だけが使う頂点データを GPU から解放する
 * three.js の描画器は破棄されない形状の頂点配列を持ち続けるため、外すだけでは現れて消えるたびに溜まっていく。
 * マテリアルは破棄しない（最後の 1 つを破棄するとシェーダも消え、次に現れたときに作り直しで止まるため）。
 * @param parent 表示物を持つグループ
 * @param object 外す表示物（他と共有する形状のメッシュには userData.sharedGeo を付けておく）
 */
export function removeAndReleaseGeometry(parent: THREE.Object3D, object: THREE.Object3D): void {
  parent.remove(object);
  object.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.sharedGeo) o.geometry.dispose();
  });
}

/**
 * スプライトスタックジオメトリの共有キャッシュおよびメッシュ差し替え管理クラス。
 */
export class StackGeometryCache {
  private readonly stackGeoCache = new Map<string, THREE.BufferGeometry>();

  /**
   * ジオメトリキャッシュの初期化。
   * @param assets スプライトスタックアセット管理
   */
  constructor(private readonly assets: SpriteStackAssets) {}

  /**
   * スプライトスタックジオメトリ取得・キャッシュ生成
   *
   * アセットキーと寸法パラメータをキーとして積層 BufferGeometry をキャッシュから取得または新規生成する。
   * 同一車種の複数車両やプロップでジオメトリを共有しメモリと生成コストを削減するため。
   * @param key アセット識別キー
   * @param size 表示サイズ（幅・奥行き・高さ [m]）
   * @param yBase 基準 Y オフセット
   * @returns キャッシュ済み BufferGeometry、メタ未ロード時は null
   */
  getOrCreate(key: string, size: StackDisplaySize, yBase = 0): THREE.BufferGeometry | null {
    const { widthMeters, lengthMeters, heightMeters } = size;
    const cacheKey = `${key}|${widthMeters}|${lengthMeters}|${heightMeters}|${yBase}`;
    const cached = this.stackGeoCache.get(cacheKey);
    if (cached) return cached;

    const meta = this.assets.getMeta(key);
    if (!meta) return null;

    const geo = createSpriteStackGeometry({
      sliceW: meta.sliceW,
      sliceH: meta.sliceH,
      sliceCount: meta.sliceCount,
      widthMeters,
      lengthMeters,
      heightMeters,
      yBase,
    });
    this.stackGeoCache.set(cacheKey, geo);
    return geo;
  }

  /**
   * 積層メッシュ差し替え装着
   *
   * グループ内のフォールバックボディを削除し、生成したスプライトスタックメッシュを追加する。
   * 車両・キャラクター・プロップの昇格処理でメッシュ差し替え手順を共通化するため。
   * @param g 対象メッシュグループ
   * @param geo 積層ジオメトリ
   * @param tex スライスシートテクスチャ
   * @param renderOrder 描画順序
   */
  attachStackMesh(g: THREE.Group, geo: THREE.BufferGeometry, tex: THREE.Texture, renderOrder: number): void {
    const bodyGroup = g.userData.bodyGroup as THREE.Group | undefined;
    if (bodyGroup) removeAndReleaseGeometry(g, bodyGroup);

    const stackMesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    stackMesh.renderOrder = renderOrder;
    stackMesh.userData.sharedGeo = true;
    g.add(stackMesh);
    g.userData.stackMesh = stackMesh;
  }

  /**
   * キャッシュ済み全ジオメトリを破棄する。
   */
  dispose(): void {
    for (const geo of this.stackGeoCache.values()) {
      geo.dispose();
    }
    this.stackGeoCache.clear();
  }
}
