import * as THREE from 'three';
import { FLOATING_SCORE_POOL_SIZE, type FloatingScorePool } from './FloatingScorePool';
import { detectTouchDevice } from './orientation';
import type { OrbitArrowPosition, WorldNameTag } from './RadarIndicator';

/** ワールド空間のエイム用十字レティクル表示状態 */
export interface AimCrosshairState {
  worldX: number;
  worldY: number;
  worldZ: number;
  angleRad: number;
}

/**
 * 処理名: 近傍補間キャンバステクスチャ生成
 * 処理概要: 指定サイズの2Dキャンバスを生成してコールバックで描画し、NearestFilterのCanvasTextureを返す。
 * 実装理由: 十字クロスヘアと方向矢印のキャンバス生成・テクスチャ設定の重複を排除するため。
 * @param size キャンバス幅・高さ（px）
 * @param draw 2Dコンテキストへの描画コールバック
 * @returns 生成された CanvasTexture
 */
function createNearestCanvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.clearRect(0, 0, size, size);
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

/**
 * 処理名: エイム用十字テクスチャ生成
 * 処理概要: 黒縁取り＋高視認性カラーの十字クロスヘアテクスチャをCanvasから生成する。
 * 実装理由: 案Eのタッチ〜スワイプ中にどの角度を狙っているかをゲーム画面上で明確に示すため。
 * @returns 生成された CanvasTexture
 */
function createCrosshairTexture(): THREE.CanvasTexture {
  return createNearestCanvasTexture(64, (ctx) => {
    /**
     * 処理名: 十字パス描画
     * 処理概要: 指定色・線幅でエイム用十字線と外周リングをCanvasへ描画する。
     * @param stroke 線の色
     * @param width 線幅
     */
    const drawCross = (stroke: string, width: number) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, 6);
      ctx.lineTo(32, 22);
      ctx.moveTo(32, 42);
      ctx.lineTo(32, 58);
      ctx.moveTo(6, 32);
      ctx.lineTo(22, 32);
      ctx.moveTo(42, 32);
      ctx.lineTo(58, 32);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(32, 32, 13, 0, Math.PI * 2);
      ctx.stroke();
    };

    drawCross('#000000', 8);
    drawCross('#fde047', 4);

    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(32, 32, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

/**
 * 鋭角 V 字矢印のパスを Canvas コンテキストへ構築する。
 * @param ctx 2D 描画コンテキスト
 */
function traceArrowPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(32, 6);
  ctx.lineTo(54, 54);
  ctx.lineTo(32, 42);
  ctx.lineTo(10, 54);
  ctx.closePath();
}

/**
 * 処理名: 方向矢印テクスチャ生成
 * 処理概要: 単一グレースケール＋黒縁取りのV字矢印テクスチャをCanvasから生成する。
 * 実装理由: マテリアルの color 指定で全プレイヤー色に動的リマップできるようにするため。
 * @returns 生成された CanvasTexture
 */
function createArrowTexture(): THREE.CanvasTexture {
  return createNearestCanvasTexture(64, (ctx) => {
    traceArrowPath(ctx);

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });
}

/**
 * 処理名: 目的地用・縁のみ方向矢印テクスチャ生成
 * 処理概要: 塗りつぶし無しで縁だけを描画したV字矢印テクスチャをCanvasから生成する。
 * 実装理由: 他プレイヤー矢印（塗りつぶしあり）と一目で区別できるようにするため。
 * @returns 生成された CanvasTexture
 */
function createOutlineArrowTexture(): THREE.CanvasTexture {
  return createNearestCanvasTexture(64, (ctx) => {
    traceArrowPath(ctx);

    ctx.lineJoin = 'miter';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });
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

/** 控えておく得点のテクスチャの数（1 枚約 98KB。同時に出る数の 2 倍） */
const MAX_SCORE_TEXTURES = FLOATING_SCORE_POOL_SIZE * 2;

/** 自機の周りの方向矢印を描く高さ（Three.js Y）[m] */
export const ORBIT_ARROW_HEIGHT = 0.45;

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
  private readonly playerIndicatorScale = detectTouchDevice() ? 2 : 1;
  private readonly arrowGeo = new THREE.PlaneGeometry(1.5, 1.5);
  private readonly arrowTex: THREE.CanvasTexture;
  private readonly destinationArrowMesh: THREE.Mesh;
  private readonly destinationArrowTex: THREE.CanvasTexture;
  private readonly nameSprites: THREE.Sprite[] = [];
  private readonly nameTexCache = new Map<string, THREE.CanvasTexture>();
  private readonly aimCrosshairMesh: THREE.Mesh;
  private readonly aimCrosshairTex: THREE.CanvasTexture;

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
        // 高さのかすみ（霧）で HUD のコントラストを下げない（visual_update_daytime_tokyo_spec §3.3）
        fog: false,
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
        fog: false,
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

    this.destinationArrowTex = createOutlineArrowTexture();
    const destArrowMat = new THREE.MeshBasicMaterial({
      map: this.destinationArrowTex,
      transparent: true,
      fog: false,
      depthTest: false,
      depthWrite: false,
    });
    this.destinationArrowMesh = new THREE.Mesh(this.arrowGeo, destArrowMat);
    this.destinationArrowMesh.rotation.x = -Math.PI / 2;
    this.destinationArrowMesh.visible = false;
    this.destinationArrowMesh.renderOrder = 25;
    this.group.add(this.destinationArrowMesh);

    this.createSpritePool(8, 26, this.nameSprites);

    this.aimCrosshairTex = createCrosshairTexture();
    const aimMat = new THREE.MeshBasicMaterial({
      map: this.aimCrosshairTex,
      transparent: true,
      fog: false,
      depthTest: false,
      depthWrite: false,
    });
    this.aimCrosshairMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), aimMat);
    this.aimCrosshairMesh.rotation.x = -Math.PI / 2;
    this.aimCrosshairMesh.visible = false;
    this.aimCrosshairMesh.renderOrder = 27;
    this.group.add(this.aimCrosshairMesh);
  }

  /**
   * 処理名: ワールドHUD同期
   * 処理概要: 浮遊スコア・公転矢印・ネームタグ・エイム十字の最新状態をThree.jsの各プールオブジェクトへ反映する。
   * 実装理由: 毎フレームのゲーム状態変化をワールド空間上のUIメッシュへ即時反映するため。
   * @param floatingPool 浮遊スコアプール
   * @param arrows 公転矢印位置配列
   * @param nameTags ワールドネームタグ配列
   * @param zoomScale カメラズーム状態に関わらず見かけサイズを一定に保つ補正倍率
   * @param aimCrosshair タッチ照準中のエイム十字状態（非表示時は null/undefined）
   * @param destinationArrow 目的地方向矢印（縁のみ・非表示時は null/undefined）
   */
  sync(
    floatingPool: FloatingScorePool,
    arrows: OrbitArrowPosition[],
    nameTags: WorldNameTag[],
    zoomScale = 1.0,
    aimCrosshair?: AimCrosshairState | null,
    destinationArrow?: OrbitArrowPosition | null,
  ): void {
    this.syncScoreSprites(floatingPool.getActiveItems());
    this.syncArrowMeshes(arrows, zoomScale);
    this.syncDestinationArrow(destinationArrow ?? null, zoomScale);
    this.syncNameSprites(nameTags, zoomScale);
    this.syncAimCrosshair(aimCrosshair ?? null, zoomScale);
  }

  /**
   * 目的地方向矢印（縁のみ）の同期。
   * @param arrow 目的地矢印情報
   * @param zoomScale カメラズーム補正倍率
   */
  private syncDestinationArrow(arrow: OrbitArrowPosition | null, zoomScale: number): void {
    if (!arrow || arrow.alpha <= 0.001) {
      this.destinationArrowMesh.visible = false;
      return;
    }
    const mat = this.destinationArrowMesh.material as THREE.MeshBasicMaterial;
    mat.color.set(arrow.colorHex);
    mat.opacity = arrow.alpha;
    this.destinationArrowMesh.position.set(arrow.worldX, ORBIT_ARROW_HEIGHT, arrow.worldY);
    this.destinationArrowMesh.rotation.z = -arrow.angleRad - Math.PI / 2;
    this.destinationArrowMesh.scale.setScalar(arrow.scale * zoomScale * this.playerIndicatorScale * 1.15);
    this.destinationArrowMesh.visible = true;
  }

  /**
   * 処理名: エイム用十字メッシュ同期
   * 処理概要: タッチ照準中のエイム用十字の位置・回転・表示状態を更新する。
   * @param aimCrosshair エイム十字状態
   * @param zoomScale カメラズーム補正倍率
   */
  private syncAimCrosshair(aimCrosshair: AimCrosshairState | null, zoomScale: number): void {
    if (!aimCrosshair) {
      this.aimCrosshairMesh.visible = false;
      return;
    }
    this.aimCrosshairMesh.position.set(aimCrosshair.worldX, aimCrosshair.worldZ + 0.65, aimCrosshair.worldY);
    this.aimCrosshairMesh.rotation.z = -aimCrosshair.angleRad;
    this.aimCrosshairMesh.scale.setScalar(zoomScale);
    this.aimCrosshairMesh.visible = true;
  }

  /**
   * 得点のテクスチャ（同じ得点と色なら使い回す）
   * @param amount 得点
   * @param topColor 上端の色
   * @param bottomColor 下端の色
   * @returns テクスチャ
   */
  private scoreTexture(amount: number, topColor: string, bottomColor: string): THREE.CanvasTexture {
    const cacheKey = `${amount}_${topColor}_${bottomColor}`;
    const cached = this.scoreTexCache.get(cacheKey);
    if (cached) return cached;
    if (this.scoreTexCache.size >= MAX_SCORE_TEXTURES) this.releaseOldestScoreTexture();
    const tex = createScoreSpriteTexture(amount, topColor, bottomColor);
    this.scoreTexCache.set(cacheKey, tex);
    return tex;
  }

  /** 表示していない得点のテクスチャのうち、最も古い 1 枚を GPU から解放する（得点の種類だけ増え続けるのを防ぐ） */
  private releaseOldestScoreTexture(): void {
    for (const [key, tex] of this.scoreTexCache) {
      if (this.scoreSprites.some((sp) => sp.visible && sp.material.map === tex)) continue;
      tex.dispose();
      this.scoreTexCache.delete(key);
      return;
    }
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
      const mat = sp.material as THREE.SpriteMaterial;
      // シェーダの作り直しが要るのは、テクスチャが無い状態から付けるときだけ
      if (!mat.map) mat.needsUpdate = true;
      mat.map = this.scoreTexture(slot.amount, slot.style.topColor, slot.style.bottomColor);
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
   * 各矢印のワールド座標・回転角・透明度をメッシュプールへ反映し、タッチ端末ではサイズを2倍にする。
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
      mesh.position.set(a.worldX, ORBIT_ARROW_HEIGHT, a.worldY);
      mesh.rotation.z = -a.angleRad - Math.PI / 2;
      mesh.scale.setScalar(a.scale * zoomScale * this.playerIndicatorScale);
      mesh.visible = true;
    }
  }

  /**
   * プレイヤー頭上ネームタグスプライトの同期
   * ネームタグ文字列と色のキャッシュテクスチャを適用し、座標と可視状態を更新する。タッチ端末では幅と高さを2倍にする。
   * syncメソッドの認知的複雑度を下げ、種別ごとの描画更新を独立させるために実装。
   * @param nameTags 表示するネームタグ情報の配列
   * @param zoomScale カメラズーム補正倍率
   */
  private syncNameSprites(nameTags: WorldNameTag[], zoomScale = 1.0): void {
    const scale = zoomScale * this.playerIndicatorScale;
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
      sp.scale.set(NAMETAG_SPRITE_SCALE.width * scale, NAMETAG_SPRITE_SCALE.height * scale, 1);
      sp.visible = true;
    }
  }
}
