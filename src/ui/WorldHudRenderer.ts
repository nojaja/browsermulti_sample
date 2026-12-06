import * as THREE from 'three';
import { FLOATING_SCORE_POOL_SIZE, type FloatingScorePool } from './FloatingScorePool';
import type { OrbitArrowPosition, WorldNameTag } from './RadarIndicator';

/**
 * 処理名: 方向矢印テクスチャ生成
 * 処理概要: 単一グレースケール＋黒縁取りのV字矢印テクスチャをCanvasから生成する。
 * 実装理由: マテリアルの color 指定で全プレイヤー色に動的リマップできるようにするため。
 * @returns 生成された CanvasTexture
 */
function createArrowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.clearRect(0, 0, 64, 64);

  // 鋭角 V 字矢印（上向き = +Y）
  ctx.beginPath();
  ctx.moveTo(32, 6);
  ctx.lineTo(54, 54);
  ctx.lineTo(32, 42);
  ctx.lineTo(10, 54);
  ctx.closePath();

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#000000';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

/**
 * 処理名: スコアスプライトテクスチャ生成
 * 処理概要: 縦グラデーションと黒縁取りを施したスコア数値の CanvasTexture を生成する。
 * 実装理由: 浮遊スコアポップアップの視認性と演出効果を高めるため。
 * @param amount 表示するスコア数値
 * @param topColor グラデーション上端の色
 * @param bottomColor グラデーション下端の色
 * @returns 生成された CanvasTexture
 */
function createScoreSpriteTexture(amount: number, topColor: string, bottomColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.clearRect(0, 0, 256, 96);

  const text = `${amount}`;
  ctx.font = '900 58px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const grad = ctx.createLinearGradient(0, 16, 0, 80);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);

  ctx.lineWidth = 10;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(text, 128, 48);
  ctx.fillStyle = grad;
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

export const NAMETAG_SPRITE_SCALE = {
  width: 9.0,
  height: 1.7,
} as const;

/**
 * 処理名: ネームタグテクスチャ生成
 * 処理概要: プレイヤー名を指定色＋黒縁取りで描画した CanvasTexture を生成する。
 * 実装理由: ワールド空間のプレイヤー頭上に視認性の高い名前表示を行うため。
 * @param name プレイヤー名
 * @param colorHex 文字色（HEX）
 * @returns 生成された CanvasTexture
 */
function createNameTagTexture(name: string, colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.clearRect(0, 0, 512, 96);

  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(name, 256, 48);
  ctx.fillStyle = colorHex;
  ctx.fillText(name, 256, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * 仕様 4.1 & 4.2: フローティングスコア・公転型方向矢印・ネームタグのワールド空間 Three.js レンダラー
 */
export class WorldHudRenderer {
  readonly group = new THREE.Group();
  private readonly scoreSprites: THREE.Sprite[] = [];
  private readonly scoreTexCache = new Map<string, THREE.CanvasTexture>();
  private readonly arrowMeshes: THREE.Mesh[] = [];
  private readonly arrowGeo = new THREE.PlaneGeometry(1.5, 1.5);
  private readonly arrowTex: THREE.CanvasTexture;
  private readonly nameSprites: THREE.Sprite[] = [];
  private readonly nameTexCache = new Map<string, THREE.CanvasTexture>();

  /**
   * 処理名: スプライトプール生成
   * 処理概要: 指定個数の非表示スプライトを生成し、レンダー順を設定してグループへ追加する。
   * 実装理由: スコア・ネームタグ用のスプライトを事前確保し描画時のGC発生を防ぐため。
   * @param count 生成するスプライト数
   * @param renderOrder 描画優先順位
   * @param target 格納先のスプライト配列
   */
  private createSpritePool(count: number, renderOrder: number, target: THREE.Sprite[]): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = renderOrder;
      target.push(sp);
      this.group.add(sp);
    }
  }

  constructor() {
    this.arrowTex = createArrowTexture();
    this.createSpritePool(FLOATING_SCORE_POOL_SIZE, 30, this.scoreSprites);

    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.arrowTex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.arrowGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.renderOrder = 25;
      this.arrowMeshes.push(mesh);
      this.group.add(mesh);
    }

    this.createSpritePool(8, 26, this.nameSprites);
  }

  /**
   * 処理名: ワールドHUD同期
   * 処理概要: 浮遊スコア・公転矢印・ネームタグの最新状態をThree.jsの各プールオブジェクトへ反映する。
   * 実装理由: 毎フレームのゲーム状態変化をワールド空間上のUIメッシュへ即時反映するため。
   * @param floatingPool 浮遊スコアプール
   * @param arrows 公転矢印位置配列
   * @param nameTags ワールドネームタグ配列
   * @param zoomScale カメラズーム状態に関わらず見かけサイズを一定に保つ補正倍率
   */
  sync(floatingPool: FloatingScorePool, arrows: OrbitArrowPosition[], nameTags: WorldNameTag[], zoomScale = 1.0): void {
    this.syncScoreSprites(floatingPool.getActiveItems());
    this.syncArrowMeshes(arrows, zoomScale);
    this.syncNameSprites(nameTags, zoomScale);
  }

  /**
   * 浮遊スコアポップアップ用スプライトの同期
   * アクティブなスコアスロットの位置・スケール・テクスチャをスプライトプールへ反映する。
   * syncメソッドの認知的複雑度を下げ、種別ごとの描画更新を独立させるために実装。
   * @param activeScores 表示中のスコアスロット一覧
   */
  private syncScoreSprites(activeScores: ReturnType<FloatingScorePool['getActiveItems']>): void {
    for (let i = 0; i < this.scoreSprites.length; i++) {
      const sp = this.scoreSprites[i];
      const slot = activeScores[i];
      if (!slot) {
        sp.visible = false;
        continue;
      }
      const cacheKey = `${slot.amount}_${slot.style.topColor}_${slot.style.bottomColor}`;
      let tex = this.scoreTexCache.get(cacheKey);
      if (!tex) {
        tex = createScoreSpriteTexture(slot.amount, slot.style.topColor, slot.style.bottomColor);
        this.scoreTexCache.set(cacheKey, tex);
      }
      const mat = sp.material as THREE.SpriteMaterial;
      if (mat.map !== tex) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
      mat.opacity = slot.alpha;

      // カメラ手前 (+Z / Three.js Y方向) に向かって飛び出す
      const liftY = slot.z + 1.2 + slot.scale * 1.4;
      sp.position.set(slot.x, liftY, slot.y);
      const w = 3.2 * slot.scale * slot.style.scaleMultiplier;
      const h = 1.2 * slot.scale * slot.style.scaleMultiplier;
      sp.scale.set(w, h, 1);
      sp.visible = true;
    }
  }

  /**
   * プレイヤー周囲の方向指示矢印メッシュの同期
   * 各矢印のワールド座標・回転角・透明度をメッシュプールへ反映する。
   * syncメソッドの認知的複雑度を下げ、責務を分離するために実装。
   * @param arrows 表示する矢印位置情報の配列
   * @param zoomScale カメラズーム補正倍率
   */
  private syncArrowMeshes(arrows: OrbitArrowPosition[], zoomScale = 1.0): void {
    for (let i = 0; i < this.arrowMeshes.length; i++) {
      const mesh = this.arrowMeshes[i];
      const a = arrows[i];
      if (!a || a.alpha <= 0.001) {
        mesh.visible = false;
        continue;
      }
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(a.colorHex);
      mat.opacity = a.alpha;
      mesh.position.set(a.worldX, 0.45, a.worldY);
      mesh.rotation.z = -a.angleRad - Math.PI / 2;
      mesh.scale.setScalar(a.scale * zoomScale);
      mesh.visible = true;
    }
  }

  /**
   * プレイヤー頭上ネームタグスプライトの同期
   * ネームタグ文字列と色のキャッシュテクスチャを適用し、座標と可視状態を更新する。
   * syncメソッドの認知的複雑度を下げ、種別ごとの描画更新を独立させるために実装。
   * @param nameTags 表示するネームタグ情報の配列
   * @param zoomScale カメラズーム補正倍率
   */
  private syncNameSprites(nameTags: WorldNameTag[], zoomScale = 1.0): void {
    for (let i = 0; i < this.nameSprites.length; i++) {
      const sp = this.nameSprites[i];
      const tag = nameTags[i];
      if (!tag) {
        sp.visible = false;
        continue;
      }
      const key = `${tag.name}_${tag.colorHex}`;
      let tex = this.nameTexCache.get(key);
      if (!tex) {
        tex = createNameTagTexture(tag.name, tag.colorHex);
        this.nameTexCache.set(key, tex);
      }
      const mat = sp.material as THREE.SpriteMaterial;
      if (mat.map !== tex) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
      sp.position.set(tag.worldX, tag.worldZ + 0.5, tag.worldY);
      sp.scale.set(NAMETAG_SPRITE_SCALE.width * zoomScale, NAMETAG_SPRITE_SCALE.height * zoomScale, 1);
      sp.visible = true;
    }
  }
}
