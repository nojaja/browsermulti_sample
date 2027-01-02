import * as THREE from 'three';
import type { MissionMarkerKind } from '../../game/systems/mission/MissionMarkerFrame';
import { type GroundHeightFn, groundTiltQuaternion, sampleGroundSlope } from './groundSlope';

/** 発光型目的地マーカーの色 */
interface DestinationMarkerPalette {
  /** 発光コア（白飛び寄りの高明度色） */
  readonly core: string;
  /** ベース発光（画面上の矢印にも使う） */
  readonly primary: string;
  /** 減衰ハロー・地面反射 */
  readonly falloff: string;
}

/** 目的地の種類ごとの色（車を売る = ゴールデンイエロー、NPC を乗せる = スカイブルー、NPC を降ろす = マゼンタ） */
export const DESTINATION_MARKER_COLORS: Readonly<Record<MissionMarkerKind, DestinationMarkerPalette>> = {
  sell: { core: '#FFF8D6', primary: '#FFD447', falloff: '#F5A623' },
  pickup: { core: '#DDF6FF', primary: '#38BDF8', falloff: '#1D78E0' },
  dropoff: { core: '#FFE0F4', primary: '#FF5CB8', falloff: '#D12A8C' },
};

/** マーカーの状態 */
export type DestinationMarkerState = 'hidden' | 'spawn' | 'idle' | 'despawn_reached' | 'despawn_cancelled';

/** マーカースケール・配置定数 */
const DEFAULT_MARKER_SIZE = 7.0;
const PILLAR_HEIGHT = 11.5;
const GROUND_GLOW_Y_OFFSET = 0.022;
const GROUND_FRAME_Y_OFFSET = 0.038;
const CHEVRON_BASE_Y = 7.2;
/** 文字（乗車数/上限）の高さと大きさ [m] */
const LABEL_Y = 10.2;
const LABEL_SIZE = 7.5;
const LABEL_TEXTURE_SIZE = 256;
/** 水平の板を寝かせる回転 */
const FLAT_ON_GROUND = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
/** 枠が路面に埋まらないか調べる点（半辺に対する比） */
const DRAPE_SAMPLES: ReadonlyArray<readonly [number, number]> = [-1, -0.5, 0, 0.5, 1].flatMap((u) =>
  [-1, -0.5, 0, 0.5, 1].map((v) => [u, v] as const),
);
/** 枠を持ち上げる上限 [m]（これより高い隣は崖や擁壁の上とみなして合わせない） */
const MAX_DRAPE_LIFT = 1.0;
const SPAWN_DURATION_SEC = 0.34;
const DESPAWN_REACHED_DURATION_SEC = 0.32;
const DESPAWN_CANCELLED_DURATION_SEC = 0.22;
const MAX_SPARKLE_PARTICLES = 24;

/**
 * 0〜1 をクランプする。
 * @param v 入力値
 * @returns 0〜1 にクランプされた値
 */
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Ease Out Back イージング（出現時の気持ち良い弾み）。
 * @param t 正規化進行度（0〜1）
 * @returns イージング適用値
 */
function easeOutBack(t: number): number {
  const x = clamp01(t) - 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

/**
 * CanvasTexture 生成の共通ヘルパー。
 * @param size キャンバス幅・高さ
 * @param draw 描画コールバック
 * @returns 生成された CanvasTexture
 */
function createCanvasTex(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    draw(ctx, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * 接地面フレーム用テクスチャを生成する（Fake Bloom 外縁グロウ焼き込み済み）。
 * マテリアル color で Tint 切替できるよう白〜グレースケール輝度ベースで描く。
 * @returns 接地面フレーム CanvasTexture
 */
function createGroundFrameTexture(): THREE.CanvasTexture {
  return createCanvasTex(256, (ctx, s) => {
    const pad = 28;
    const inner = s - pad * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 28;
    ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
    ctx.shadowBlur = 18;
    ctx.strokeRect(pad, pad, inner, inner);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 10;
    ctx.shadowBlur = 8;
    ctx.strokeRect(pad, pad, inner, inner);

    // 4隅のアクセントブラケット（高輝度コア）
    const corner = 34;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 14;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    // 左上
    ctx.moveTo(pad, pad + corner);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + corner, pad);
    // 右上
    ctx.moveTo(s - pad - corner, pad);
    ctx.lineTo(s - pad, pad);
    ctx.lineTo(s - pad, pad + corner);
    // 右下
    ctx.moveTo(s - pad, s - pad - corner);
    ctx.lineTo(s - pad, s - pad);
    ctx.lineTo(s - pad - corner, s - pad);
    // 左下
    ctx.moveTo(pad + corner, s - pad);
    ctx.lineTo(pad, s - pad);
    ctx.lineTo(pad, s - pad - corner);
    ctx.stroke();
    ctx.restore();
  });
}

/**
 * 地面反射グロウ用テクスチャを生成する（柔らかい角丸/円形減衰）。
 * @returns 地面反射グロウ CanvasTexture
 */
function createGroundGlowTexture(): THREE.CanvasTexture {
  return createCanvasTex(128, (ctx, s) => {
    const c = s / 2;
    const grad = ctx.createRadialGradient(c, c, s * 0.08, c, c, s * 0.48);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.60)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.25)');
    grad.addColorStop(0.8, 'rgba(255, 255, 255, 0.06)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
  });
}

/**
 * 浮遊インジケーター（下向きV字シェブロン）用テクスチャを生成する（Fake Bloom 焼き込み済み）。
 * @returns シェブロン CanvasTexture
 */
function createChevronTexture(): THREE.CanvasTexture {
  return createCanvasTex(128, (ctx, s) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
    ctx.shadowBlur = 16;

    // 外側グロウ
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(26, 36);
    ctx.lineTo(s / 2, 86);
    ctx.lineTo(s - 26, 36);
    ctx.stroke();

    // コア
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(26, 36);
    ctx.lineTo(s / 2, 86);
    ctx.lineTo(s - 26, 36);
    ctx.stroke();
    ctx.restore();
  });
}

/**
 * 上昇パーティクル用の柔らかい発光円形テクスチャを生成する。
 * @returns スパークル CanvasTexture
 */
function createSparkleTexture(): THREE.CanvasTexture {
  return createCanvasTex(64, (ctx, s) => {
    const c = s / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.3, 'rgba(255, 255, 255, 0.75)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
  });
}

/**
 * マーカーに添える文字を描く（明るい路面の上でも読めるように黒で縁取る）
 * @param ctx 描画先
 * @param s 描画先の一辺 [px]
 * @param text 文字
 */
function drawLabel(ctx: CanvasRenderingContext2D, s: number, text: string): void {
  ctx.clearRect(0, 0, s, s);
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(text, s / 2, s / 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(text, s / 2, s / 2);
}

interface SparkleParticleData {
  x: number;
  y: number;
  z: number;
  age: number;
  life: number;
  speedY: number;
  phase: number;
  driftRadius: number;
}

/**
 * 発光型目的地マーカー（スクエア型）VFXレンダラー。
 * 単一インスタンスの座標移動・有効化／無効化（プーリング）で再利用する。
 * 5レイヤー構成:
 * 1. 接地面フレーム（Ground Frame）
 * 2. 光の四角柱（Light Pillar / UVスクロール・両面・垂直減衰）
 * 3. 上昇パーティクル（Sparkle Particles / 最大24粒）
 * 4. 浮遊インジケーター（Chevron Arrow / カメラ正対）
 * 5. 地面反射グロウ（Ground Fake Glow / リアルタイムライト不使用）
 */
export class DestinationMarkerVfx {
  readonly group = new THREE.Group();

  private readonly frameMesh: THREE.Mesh;
  private readonly frameMat: THREE.MeshBasicMaterial;
  private readonly glowMesh: THREE.Mesh;
  private readonly glowMat: THREE.MeshBasicMaterial;
  private readonly pillarMesh: THREE.Mesh;
  private readonly pillarMat: THREE.ShaderMaterial;
  private readonly chevronSprite: THREE.Sprite;
  private readonly chevronMat: THREE.SpriteMaterial;
  private readonly labelSprite: THREE.Sprite;
  private readonly labelMat: THREE.SpriteMaterial;
  private labelText: string | null = null;
  private readonly particlePoints: THREE.Points;
  private readonly particleMat: THREE.PointsMaterial;
  private readonly particlePositions: Float32Array;
  private readonly particles: SparkleParticleData[] = [];

  private state: DestinationMarkerState = 'hidden';
  private stateElapsed = 0;
  private idleTime = 0;
  private markerSize = DEFAULT_MARKER_SIZE;
  private kind: MissionMarkerKind = 'sell';
  private emitting = false;
  private particleSeed = 1337;
  private readonly tilt = new THREE.Quaternion();

  /**
   * マーカーの部品を作る
   * @param groundAt 接地面の高さ（渡すと枠と照り返しを坂の傾きに沿わせる）
   */
  constructor(private readonly groundAt: GroundHeightFn | null = null) {
    this.group.visible = false;

    const frameTex = createGroundFrameTexture();
    const glowTex = createGroundGlowTexture();
    const chevronTex = createChevronTexture();
    const sparkleTex = createSparkleTexture();

    // 5. 地面反射グロウ（フレーム直下のアンバー照り返し）
    this.glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      fog: false,
    });
    this.glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.glowMat);
    this.glowMesh.rotation.x = -Math.PI / 2;
    this.glowMesh.position.y = GROUND_GLOW_Y_OFFSET;
    this.glowMesh.renderOrder = 10;
    this.group.add(this.glowMesh);

    // 1. 接地面フレーム（正方形枠）
    this.frameMat = new THREE.MeshBasicMaterial({
      map: frameTex,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      fog: false,
    });
    this.frameMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.frameMat);
    this.frameMesh.rotation.x = -Math.PI / 2;
    this.frameMesh.position.y = GROUND_FRAME_Y_OFFSET;
    this.frameMesh.renderOrder = 12;
    this.group.add(this.frameMesh);

    // 2. 光の四角柱（上下キャップなし、両面描画、垂直減衰＋光筋UVスクロール）
    const pillarRadius = Math.SQRT1_2; // 内接四角形の1辺を 1.0 に合わせる
    const pillarGeo = new THREE.CylinderGeometry(pillarRadius, pillarRadius, PILLAR_HEIGHT, 4, 1, true);
    pillarGeo.rotateY(Math.PI / 4);
    pillarGeo.translate(0, PILLAR_HEIGHT / 2, 0);

    this.pillarMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color() },
        uCore: { value: new THREE.Color() },
        uTime: { value: 0 },
        uOpacity: { value: 0.42 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uCore;
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          // 接地側が高輝度、上空(+Y)へ滑らかに減衰
          float verticalFade = pow(1.0 - clamp(vUv.y, 0.0, 1.0), 1.8);
          // 接地境界のソフト化（ハードエッジ軽減）
          float bottomSoft = smoothstep(0.0, 0.04, vUv.y);
          // 縦方向の微細な光筋ノイズをUVスクロール
          float streakA = 0.5 + 0.5 * sin(vUv.x * 50.26548 + uTime * 2.2);
          float streakB = 0.5 + 0.5 * sin((vUv.y * 8.0 - uTime * 2.6) * 3.14159);
          float noise = 0.65 + 0.35 * (streakA * 0.6 + streakB * 0.4);
          // 上空へ向かうにつれホワイトコアからベースカラーへ
          vec3 coreMix = mix(uColor, uCore, pow(1.0 - clamp(vUv.y, 0.0, 1.0), 3.0) * 0.55);
          float alpha = verticalFade * bottomSoft * noise * uOpacity;
          gl_FragColor = vec4(coreMix * alpha, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      fog: false,
    });
    this.pillarMesh = new THREE.Mesh(pillarGeo, this.pillarMat);
    this.pillarMesh.position.y = GROUND_FRAME_Y_OFFSET;
    this.pillarMesh.renderOrder = 11;
    this.group.add(this.pillarMesh);

    // 3. 上昇パーティクル（最大24粒）
    this.particlePositions = new Float32Array(MAX_SPARKLE_PARTICLES * 3);
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleMat = new THREE.PointsMaterial({
      map: sparkleTex,
      size: 0.65,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      fog: false,
    });
    this.particlePoints = new THREE.Points(particleGeo, this.particleMat);
    this.particlePoints.renderOrder = 13;
    this.particlePoints.frustumCulled = false;
    this.group.add(this.particlePoints);

    for (let i = 0; i < MAX_SPARKLE_PARTICLES; i++) {
      this.particles.push({
        x: 0,
        y: -100,
        z: 0,
        age: 1,
        life: 1,
        speedY: 2.0,
        phase: 0,
        driftRadius: 0.35,
      });
    }

    // 4. 浮遊インジケーター（下向きシェブロン、カメラ正対スプライト）
    this.chevronMat = new THREE.SpriteMaterial({
      map: chevronTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      fog: false,
    });
    this.chevronSprite = new THREE.Sprite(this.chevronMat);
    this.chevronSprite.scale.set(2.8, 2.8, 1);
    this.chevronSprite.position.y = CHEVRON_BASE_Y;
    this.chevronSprite.renderOrder = 14;
    this.group.add(this.chevronSprite);

    // 6. 乗車数/上限の文字（バスだけ。建物に隠れても読めるように手前へ描く）
    this.labelMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false });
    this.labelSprite = new THREE.Sprite(this.labelMat);
    this.labelSprite.scale.set(LABEL_SIZE, LABEL_SIZE, 1);
    this.labelSprite.position.y = LABEL_Y;
    this.labelSprite.renderOrder = 15;
    this.labelSprite.visible = false;
    this.group.add(this.labelSprite);

    this.applyPalette();
    this.applyScale();
  }

  /**
   * 決定論的簡易PRNG（見た目演出用。ゲームロジック乱数には関与しない）。
   * @returns 0〜1 の疑似乱数
   */
  private nextVisualRand(): number {
    this.particleSeed = (this.particleSeed * 1664525 + 1013904223) >>> 0;
    return this.particleSeed / 0x100000000;
  }

  /**
   * 目的地の種類に応じてマーカー全体の色を切り替える（同じ種類なら何もしない）。
   * @param kind 目的地の種類
   */
  setKind(kind: MissionMarkerKind): void {
    if (kind === this.kind) return;
    this.kind = kind;
    this.applyPalette();
  }

  /**
   * マーカーに添える文字を切り替える（同じ文字なら描き直さない）
   * @param text 文字（出さないなら null）
   */
  setLabel(text: string | null): void {
    if (text === this.labelText) return;
    this.labelText = text;
    this.labelSprite.visible = text !== null;
    if (text === null) return;
    this.labelMat.map?.dispose();
    this.labelMat.map = createCanvasTex(LABEL_TEXTURE_SIZE, (ctx, s) => drawLabel(ctx, s, text));
    this.labelMat.needsUpdate = true;
  }

  /**
   * 現在の種類の色を全レイヤーへ反映する。
   */
  private applyPalette(): void {
    const { core, primary, falloff } = DESTINATION_MARKER_COLORS[this.kind];
    this.frameMat.color.set(primary);
    this.pillarMat.uniforms.uColor.value.set(primary);
    // シェーダの中で混ぜる色は、色空間を変換しない値のまま使う
    this.pillarMat.uniforms.uCore.value.setStyle(core, THREE.LinearSRGBColorSpace);
    this.glowMat.color.set(falloff);
    this.chevronMat.color.set(core);
    this.particleMat.color.set(core);
  }

  /**
   * 枠と照り返しを接地面に沿わせる
   * 坂では水平の枠の片側が路面に埋まり、反対側が浮くため、傾けたうえで路面に埋まらない高さまで上げる。
   * @param x ワールド X
   * @param y ワールド Y
   * @param z 目的地の高さ
   * @param yawRad 水平回転角（rad）
   */
  private drapeOnGround(x: number, y: number, z: number, yawRad: number): void {
    const { groundAt } = this;
    if (!groundAt) return;
    const half = this.markerSize / 2;
    const world = sampleGroundSlope(groundAt, x, y, half, z);
    const c = Math.cos(yawRad);
    const s = Math.sin(yawRad);
    // マーカー自身の向きから見た勾配（group がヨー回転しているため）
    const local = { slopeX: world.slopeX * c + world.slopeY * s, slopeY: world.slopeY * c - world.slopeX * s };
    let lift = 0;
    for (const [u, v] of DRAPE_SAMPLES) {
      const lx = u * half;
      const ly = v * half;
      const rise = groundAt(x + lx * c - ly * s, y + lx * s + ly * c, z) - z;
      const gap = rise - (local.slopeX * lx + local.slopeY * ly);
      if (gap <= MAX_DRAPE_LIFT) lift = Math.max(lift, gap);
    }
    groundTiltQuaternion(local, this.tilt).multiply(FLAT_ON_GROUND);
    this.frameMesh.quaternion.copy(this.tilt);
    this.glowMesh.quaternion.copy(this.tilt);
    this.frameMesh.position.y = GROUND_FRAME_Y_OFFSET + lift;
    this.glowMesh.position.y = GROUND_GLOW_Y_OFFSET + lift;
  }

  /**
   * 指定ワールド座標・水平角にマーカーを表示（出現演出開始）する。
   * @param worldX ゲームワールドX座標
   * @param worldY ゲームワールドY座標（Three.js Z軸）
   * @param worldZ ゲームワールド標高（Three.js Y軸）
   * @param yawRad 水平回転角（rad）
   * @param sizeMeters 正方形の一辺（m）
   */
  show(worldX: number, worldY: number, worldZ: number, yawRad = 0, sizeMeters = DEFAULT_MARKER_SIZE): void {
    this.group.position.set(worldX, worldZ, worldY);
    this.group.rotation.y = -yawRad;
    this.markerSize = sizeMeters;
    this.state = 'spawn';
    this.stateElapsed = 0;
    this.emitting = true;
    this.group.visible = true;
    this.resetParticles();
    this.applyScale();
    this.drapeOnGround(worldX, worldY, worldZ, yawRad);
  }

  /**
   * 現在の表示座標・向きだけを更新する（再出現演出を起こさない）。
   * @param worldX ゲームワールドX座標
   * @param worldY ゲームワールドY座標（Three.js Z軸）
   * @param worldZ ゲームワールド標高（Three.js Y軸）
   * @param yawRad 水平回転角（rad）
   */
  setTransform(worldX: number, worldY: number, worldZ: number, yawRad = 0): void {
    const { position, rotation } = this.group;
    // 毎フレーム呼ばれるため、動いていなければ接地面を調べ直さない
    if (position.x === worldX && position.y === worldZ && position.z === worldY && rotation.y === -yawRad) return;
    position.set(worldX, worldZ, worldY);
    rotation.y = -yawRad;
    this.drapeOnGround(worldX, worldY, worldZ, yawRad);
  }

  /**
   * 消滅演出を開始し、終了後に非表示化する。
   * @param reason 到達（フラッシュ拡散）またはキャンセル（素早いフェード）
   */
  hide(reason: 'reached' | 'cancelled' = 'cancelled'): void {
    if (this.state === 'hidden' || this.state === 'despawn_reached' || this.state === 'despawn_cancelled') {
      return;
    }
    this.emitting = false;
    this.stateElapsed = 0;
    this.state = reason === 'reached' ? 'despawn_reached' : 'despawn_cancelled';
  }

  /**
   * 現在表示中（出現・常駐・消滅演出中）かどうかを返す。
   * @returns 表示中なら true
   */
  isActive(): boolean {
    return this.state !== 'hidden';
  }

  /**
   * 現在の状態名を返す。
   * @returns マーカー状態
   */
  getState(): DestinationMarkerState {
    return this.state;
  }

  /**
   * 毎フレームアニメーション更新。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    if (this.state === 'hidden') return;
    const safeDt = Math.max(0, Math.min(0.1, dt));
    this.stateElapsed += safeDt;
    this.idleTime += safeDt;
    this.pillarMat.uniforms.uTime.value = this.idleTime;

    if (this.state === 'spawn') {
      this.updateSpawnState();
    } else if (this.state === 'idle') {
      this.updateIdleState();
    } else if (this.state === 'despawn_reached') {
      this.updateDespawnReachedState();
    } else {
      this.updateDespawnCancelledState();
    }

    this.updateParticles(safeDt);
  }

  /**
   * 出現アニメーション（0.34秒）。
   */
  private updateSpawnState(): void {
    const t = clamp01(this.stateElapsed / SPAWN_DURATION_SEC);
    const frameScale = this.markerSize * easeOutBack(t);
    this.frameMesh.scale.set(frameScale, frameScale, 1);
    this.frameMat.opacity = t;
    this.glowMesh.scale.set(frameScale * 1.45, frameScale * 1.45, 1);
    this.glowMat.opacity = 0.34 * t;

    const pillarH = 0.1 + 0.9 * t;
    this.pillarMesh.scale.set(this.markerSize * 0.92, pillarH, this.markerSize * 0.92);
    this.pillarMat.uniforms.uOpacity.value = 0.42 * t;

    const dropOffset = (1 - t) * (1 - t) * 4.5;
    this.chevronSprite.position.y = CHEVRON_BASE_Y + dropOffset;
    this.chevronMat.opacity = t;
    this.particleMat.opacity = 0.9 * t;

    if (t >= 1) {
      this.state = 'idle';
      this.stateElapsed = 0;
    }
  }

  /**
   * 常駐ループアニメーション（周期約1.8秒の脈動・ボビング）。
   */
  private updateIdleState(): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.idleTime * ((Math.PI * 2) / 1.8));
    const frameScale = this.markerSize * (0.97 + 0.06 * pulse);
    this.frameMesh.scale.set(frameScale, frameScale, 1);
    this.frameMat.opacity = 0.78 + 0.22 * pulse;

    const glowScale = this.markerSize * (1.42 + 0.12 * pulse);
    this.glowMesh.scale.set(glowScale, glowScale, 1);
    this.glowMat.opacity = 0.28 + 0.1 * pulse;

    this.pillarMesh.scale.set(this.markerSize * 0.92, 1.0, this.markerSize * 0.92);
    this.pillarMat.uniforms.uOpacity.value = 0.36 + 0.08 * pulse;

    const bob = Math.sin(this.idleTime * 3.1) * 0.65;
    this.chevronSprite.position.y = CHEVRON_BASE_Y + bob;
    this.chevronMat.opacity = 0.92 + 0.08 * pulse;
    this.particleMat.opacity = 0.9;
  }

  /**
   * 到達時の消滅アニメーション（フラッシュ拡散＋光柱が上へ抜ける）。
   */
  private updateDespawnReachedState(): void {
    const t = clamp01(this.stateElapsed / DESPAWN_REACHED_DURATION_SEC);
    const expand = this.markerSize * (1.0 + 0.48 * t);
    const fade = 1 - t;
    this.frameMesh.scale.set(expand, expand, 1);
    // 開始直後に一瞬フラッシュさせてから拡散フェードアウト
    this.frameMat.opacity = t < 0.2 ? 1.0 : fade / 0.8;

    this.glowMesh.scale.set(expand * 1.45, expand * 1.45, 1);
    this.glowMat.opacity = 0.4 * fade;

    this.pillarMesh.scale.set(this.markerSize * (0.92 + 0.25 * t), 1.0 + 0.8 * t, this.markerSize * (0.92 + 0.25 * t));
    this.pillarMat.uniforms.uOpacity.value = 0.48 * fade;

    this.chevronSprite.position.y = CHEVRON_BASE_Y + t * 3.5;
    this.chevronMat.opacity = fade;
    this.particleMat.opacity = 0.9 * fade;

    if (t >= 1) {
      this.finishHide();
    }
  }

  /**
   * キャンセル時の消滅アニメーション（フラッシュを抑えて素早くフェードアウト）。
   */
  private updateDespawnCancelledState(): void {
    const t = clamp01(this.stateElapsed / DESPAWN_CANCELLED_DURATION_SEC);
    const fade = 1 - t;
    this.frameMat.opacity = 0.85 * fade;
    this.glowMat.opacity = 0.3 * fade;
    this.pillarMat.uniforms.uOpacity.value = 0.38 * fade;
    this.chevronMat.opacity = 0.9 * fade;
    this.particleMat.opacity = 0.85 * fade;

    if (t >= 1) {
      this.finishHide();
    }
  }

  /**
   * 非表示状態へ完全に遷移する。
   */
  private finishHide(): void {
    this.state = 'hidden';
    this.stateElapsed = 0;
    this.emitting = false;
    this.group.visible = false;
  }

  /**
   * メッシュの基本スケールを適用する。
   */
  private applyScale(): void {
    this.frameMesh.scale.set(this.markerSize, this.markerSize, 1);
    this.glowMesh.scale.set(this.markerSize * 1.45, this.markerSize * 1.45, 1);
    this.pillarMesh.scale.set(this.markerSize * 0.92, 1, this.markerSize * 0.92);
  }

  /**
   * 全パーティクルを底面付近に分散初期化する。
   */
  private resetParticles(): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      this.respawnParticle(p);
      // 出現直後からある程度散らばって見えるよう初期ageを分散
      p.age = this.nextVisualRand() * p.life * 0.7;
      p.y = (p.age / p.life) * (PILLAR_HEIGHT * 0.78);
    }
    this.flushParticlePositions();
  }

  /**
   * 単一パーティクルを底面範囲内のランダム位置へ再放出する。
   * @param p パーティクルデータ
   */
  private respawnParticle(p: SparkleParticleData): void {
    const half = this.markerSize * 0.44;
    p.x = (this.nextVisualRand() * 2 - 1) * half;
    p.z = (this.nextVisualRand() * 2 - 1) * half;
    p.y = 0.15;
    p.age = 0;
    p.life = 1.1 + this.nextVisualRand() * 1.1;
    p.speedY = 2.6 + this.nextVisualRand() * 2.4;
    p.phase = this.nextVisualRand() * Math.PI * 2;
    p.driftRadius = 0.2 + this.nextVisualRand() * 0.45;
  }

  /**
   * パーティクル位置を揺らぎ付きで上昇更新する。
   * @param dt 経過時間（秒）
   */
  private updateParticles(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        if (this.emitting) {
          this.respawnParticle(p);
        } else {
          p.y = -100;
          continue;
        }
      }
      p.y += p.speedY * dt;
      const sway = Math.sin(this.idleTime * 2.2 + p.phase) * p.driftRadius * dt;
      p.x += sway;
      p.z += Math.cos(this.idleTime * 1.9 + p.phase) * p.driftRadius * dt;
    }
    this.flushParticlePositions();
  }

  /**
   * パーティクルバッファへ現在座標を書き込む。
   */
  private flushParticlePositions(): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const base = i * 3;
      this.particlePositions[base] = p.x;
      this.particlePositions[base + 1] = p.y;
      this.particlePositions[base + 2] = p.z;
    }
    const attr = this.particlePoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    attr.needsUpdate = true;
  }

  /**
   * リソースを解放する。
   */
  dispose(): void {
    this.frameMesh.geometry.dispose();
    this.frameMat.map?.dispose();
    this.frameMat.dispose();
    this.glowMesh.geometry.dispose();
    this.glowMat.map?.dispose();
    this.glowMat.dispose();
    this.pillarMesh.geometry.dispose();
    this.pillarMat.dispose();
    this.chevronMat.map?.dispose();
    this.chevronMat.dispose();
    this.labelMat.map?.dispose();
    this.labelMat.dispose();
    this.particlePoints.geometry.dispose();
    this.particleMat.map?.dispose();
    this.particleMat.dispose();
  }
}
