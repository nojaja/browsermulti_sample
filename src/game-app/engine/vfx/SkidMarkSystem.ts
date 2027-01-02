import * as THREE from 'three';
import { TileType } from '../../../map/MapData';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import { VEHICLES } from '../../game/constants';
import type { TireCoatCode, VehicleCategory } from '../../game/GameTypes';
import { FRONT_AXLE_RATIO, REAR_AXLE_RATIO } from '../../game/systems/vehicle/FrontWheelSteering';
import type { VehicleActor } from '../../game/VehicleActor';
import type { IWorldState } from '../../game/WorldTypes';

export type { TireCoatCode };

/** {@link SkidMarkSystem} がワールドに求めるもの（直接使う項目） */
export type SkidMarkSystemWorld = Pick<IWorldState, 'getGroundElevationAt' | 'getTileAtWorld'>;

export type SurfaceType = 'ASPHALT' | 'GRASS_DIRT' | 'WATER_PUDDLE' | 'BLOOD_POOL' | 'OIL_SLICK';
export type SkidColorType = 'GREY' | 'BROWN' | 'RED' | 'WHITE' | 'OIL_BLACK';

/** タイヤ痕を白線 (+0.15m) や点字ブロック (+0.132m) より上に描画するための路面オフセット [m] */
export const SKID_MARK_LIFT = 0.18;

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WheelTrailState {
  isEmitting: boolean;
  lastPos: Vec3;
  lastRight: Vec2;
  lastLeftEdge: Vec3;
  lastRightEdge: Vec3;
  lastAlpha: number;
  cumDist: number;
  coatType: SkidColorType | null;
  coatRemainingDist: number;
  coatMaxDist: number;
}

const COLOR_SPECS: Record<SkidColorType, { rgb: [number, number, number]; lifetime: number }> = {
  GREY: { rgb: [0.015, 0.02, 0.03], lifetime: 32.0 },
  BROWN: { rgb: [0.47, 0.25, 0.08], lifetime: 28.0 },
  RED: { rgb: [0.75, 0.08, 0.08], lifetime: 45.0 },
  WHITE: { rgb: [0.88, 0.91, 0.95], lifetime: 6.0 },
  OIL_BLACK: { rgb: [0.01, 0.01, 0.02], lifetime: 35.0 },
};

const COAT_CONFIG: Record<Exclude<TireCoatCode, 0>, { color: SkidColorType; maxDist: number }> = {
  1: { color: 'BROWN', maxDist: 10.0 },
  2: { color: 'RED', maxDist: 16.0 },
  3: { color: 'WHITE', maxDist: 12.0 },
};

const SKID_VERTEX_SHADER = /* glsl */ `
attribute vec4 aColor;
attribute vec2 aTiming;

varying vec2 vUv;
varying vec4 vColor;
varying vec2 vTiming;

void main() {
  vUv = uv;
  vColor = aColor;
  vTiming = aTiming;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKID_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uSkidAtlas;
uniform float uTime;
uniform float uUsePixelDither;

varying vec2 vUv;
varying vec4 vColor;
varying vec2 vTiming;

const mat4 BAYER_4X4 = mat4(
   0.0/16.0,  8.0/16.0,  2.0/16.0, 10.0/16.0,
  12.0/16.0,  4.0/16.0, 14.0/16.0,  6.0/16.0,
   3.0/16.0, 11.0/16.0,  1.0/16.0,  9.0/16.0,
  15.0/16.0,  7.0/16.0, 13.0/16.0,  5.0/16.0
);

void main() {
  float age = uTime - vTiming.x;
  float life = vTiming.y;
  if (age < 0.0 || age >= life) discard;

  float lifeRatio = age / life;
  float lifeFade = 1.0 - smoothstep(0.7, 1.0, lifeRatio);

  vec4 tex = texture2D(uSkidAtlas, vUv);
  float finalAlpha = tex.a * vColor.a * lifeFade;
  if (finalAlpha <= 0.02) discard;

  if (uUsePixelDither > 0.5 && lifeFade < 0.99) {
    int bx = int(mod(gl_FragCoord.x, 4.0));
    int by = int(mod(gl_FragCoord.y, 4.0));
    if (lifeFade < BAYER_4X4[by][bx]) discard;
    finalAlpha = tex.a * vColor.a;
  }

  gl_FragColor = vec4(tex.rgb * vColor.rgb, min(finalAlpha, 0.85));
}
`;

/**
 * スキッドマークアトラスのアルファ値算出
 * @param col アトラス列インデックス（0..3）
 * @param lx 列内ローカルX座標（0..7）
 * @param y テクスチャY座標
 * @returns アルファ値（0..255）
 * @remarks タイヤ種別ごとの溝・キャタピラ節・スプラッタ斑点パターンに応じたアルファ値を返す。
 */
function computeSkidAtlasAlpha(col: number, lx: number, y: number): number {
  if (lx === 0 || lx === 7) return 150;
  if (col === 1 && (lx === 3 || lx === 4)) return 95; // ダブルタイヤ溝
  if (col === 2 && y % 2 === 0) return 115; // キャタピラ節
  if (col === 3 && (lx + y) % 3 === 0) return 175; // スプラッタ斑点
  return 248;
}

/**
 * スキッドマーク用アトラスプロシージャルテクスチャ生成
 * @returns 生成された DataTexture
 * @remarks 通常タイヤ・太タイヤ・キャタピラ・スプラッタの4列を含むニアレストフィルタテクスチャを生成する。
 */
function createSkidAtlasTexture(): THREE.Texture {
  // 4列のアトラス（0: 通常タイヤ, 1: 太タイヤ, 2: キャタピラ, 3: 泥/血スプラッタ）
  const w = 32;
  const h = 8;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = Math.floor(x / 8); // 0..3
      const lx = x % 8;
      const idx = (y * w + x) * 4;
      data[idx + 0] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = computeSkidAtlasAlpha(col, lx, y);
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 4輪接地点ワールド座標算出
 *
 * 仕様 2.1 に基づき、車体中心・ヨー角から 4輪 (FL, FR, RL, RR) のワールド接地点を算出する。
 * 車種ごとのホイールベースとトレッド幅に応じた正確なタイヤ痕位置を得るため。
 * @param x 車体中心ワールド X 座標
 * @param y 車体中心ワールド Y 座標
 * @param angle 車体ヨー角（ラジアン）
 * @param lengthMeters 車体全長（メートル）
 * @param widthMeters 車体全幅（メートル）
 * @returns [FL, FR, RL, RR] の4輪ワールド座標タプル
 */
export function computeWheelPositions(
  x: number,
  y: number,
  angle: number,
  lengthMeters: number,
  widthMeters: number,
): [Vec2, Vec2, Vec2, Vec2] {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const frontX = lengthMeters * FRONT_AXLE_RATIO;
  const rearX = -lengthMeters * REAR_AXLE_RATIO;
  const halfTrack = widthMeters * 0.36;

  /**
   * ローカル座標からワールド座標への変換
   *
   * 車体ローカル座標 (lx, ly) を車体位置とヨー角で回転移動しワールド座標へ変換する。
   * 4輪の座標計算の重複をなくすため。
   * @param lx ローカル前後オフセット（メートル）
   * @param ly ローカル左右オフセット（メートル）
   * @returns ワールド平面座標
   */
  const toWorld = (lx: number, ly: number): Vec2 => ({
    x: x + cosA * lx - sinA * ly,
    y: y + sinA * lx + cosA * ly,
  });

  return [
    toWorld(frontX, -halfTrack), // FL
    toWorld(frontX, halfTrack), // FR
    toWorld(rearX, -halfTrack), // RL
    toWorld(rearX, halfTrack), // RR
  ];
}

/**
 * スリップ強度算出
 *
 * 仕様 2.2 に基づき、横滑り速度・制動ロック・ホイールスピン・汚れ付着からスリップ強度 I ∈ [0, 1] を算出する。
 * 複数のスリップ要因を統一的な不透明度・発色強度へ正規化するため。
 * @param latVel 横滑り速度（m/s）
 * @param isBrakeLock 制動ロック状態か
 * @param isWheelSpin ホイールスピン状態か
 * @param coatIntensity タイヤ汚れ付着強度（0..1）
 * @returns 正規化されたスリップ強度（0..1）
 */
export function computeSlipIntensity(
  latVel: number,
  isBrakeLock: boolean,
  isWheelSpin: boolean,
  coatIntensity: number,
): number {
  const vThresh = 2.2;
  const vMax = 12.0;
  const absLat = Math.abs(latVel);
  const iDrift = absLat <= vThresh ? 0 : Math.min(1, (absLat - vThresh) / (vMax - vThresh));
  const iBrake = isBrakeLock ? 0.8 : 0;
  const iSpin = isWheelSpin ? 0.75 : 0;
  const iCoat = Math.max(0, Math.min(1, coatIntensity));
  return Math.max(iDrift, iBrake, iSpin, iCoat);
}

/** タイヤの半幅 [m] とアトラスの横の範囲（毎フレーム全車両で引くため、作り直さない） */
interface TireAtlas {
  readonly halfWidth: number;
  readonly uStart: number;
  readonly uEnd: number;
}

const TIRE_HEAVY: TireAtlas = { halfWidth: 0.24, uStart: 0.25, uEnd: 0.5 };
const TIRE_TRAIN: TireAtlas = { halfWidth: 0.28, uStart: 0.5, uEnd: 0.75 };
const TIRE_COMPACT: TireAtlas = { halfWidth: 0.13, uStart: 0.0, uEnd: 0.25 };
const TIRE_STANDARD: TireAtlas = { halfWidth: 0.17, uStart: 0.0, uEnd: 0.25 };

/**
 * タイヤ幅・アトラス UV 取得
 *
 * 車両カテゴリに応じたタイヤ半幅とスキッドマークアトラスの UV 横範囲を返す。
 * トラックや普通車・コンパクトカーで適切なタイヤ幅とトレッドパターンを描き分けるため。
 * @param category 車両カテゴリ
 * @returns タイヤ半幅（メートル）とアトラス UV 範囲
 */
function getTireWidthAndAtlas(category: VehicleCategory): TireAtlas {
  if (category === 'truck' || category === 'firetruck' || category === 'swat') return TIRE_HEAVY;
  if (category === 'train') return TIRE_TRAIN;
  return category === 'compact' ? TIRE_COMPACT : TIRE_STANDARD;
}

/**
 * 仕様 3 / 5章: 単一動的クワッドストリップ（リボンメッシュ）＋ 固定長リングバッファによるタイヤ痕マネージャ
 */
export class SkidMarkSystem {
  private readonly maxSegments: number;
  private writeIndex = 0;
  private totalSegmentsPushed = 0;

  private readonly positions: Float32Array;
  private readonly uvs: Float32Array;
  private readonly colors: Float32Array;
  private readonly timings: Float32Array;
  private readonly geometry: THREE.BufferGeometry;
  readonly mesh: THREE.Mesh;

  private isDirty = false;
  private wheelStates = new Map<string, [WheelTrailState, WheelTrailState, WheelTrailState, WheelTrailState]>();

  /**
   * スキッドマークシステム初期化
   *
   * 固定長リングバッファ用の頂点・UV・カラー・タイミング配列とカスタムシェーダーメッシュを構築する。
   * 動的クワッドストリップをゼロ GC で高速に描画・フェードアウトさせるため。
   * @param maxSegments リングバッファの最大セグメント数
   * @param usePixelDither ピクセルディザリングフェードを有効にするか
   */
  constructor(maxSegments = 4096, usePixelDither = true) {
    this.maxSegments = maxSegments;
    const vertCount = maxSegments * 4;

    this.positions = new Float32Array(vertCount * 3);
    this.uvs = new Float32Array(vertCount * 2);
    this.colors = new Float32Array(vertCount * 4);
    this.timings = new Float32Array(vertCount * 2);

    const indices = vertCount <= 65535 ? new Uint16Array(maxSegments * 6) : new Uint32Array(maxSegments * 6);
    for (let i = 0; i < maxSegments; i++) {
      const v = i * 4;
      const idx = i * 6;
      indices[idx + 0] = v + 0;
      indices[idx + 1] = v + 1;
      indices[idx + 2] = v + 2;
      indices[idx + 3] = v + 2;
      indices[idx + 4] = v + 1;
      indices[idx + 5] = v + 3;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(this.uvs, 2));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 4));
    this.geometry.setAttribute('aTiming', new THREE.BufferAttribute(this.timings, 2));
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uSkidAtlas: { value: createSkidAtlasTexture() },
        uTime: { value: 0 },
        uUsePixelDither: { value: usePixelDither ? 1.0 : 0.0 },
      },
      vertexShader: SKID_VERTEX_SHADER,
      fragmentShader: SKID_FRAGMENT_SHADER,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = RENDER_LAYERS.DECAL.renderOrder;
  }

  /**
   * 頂点属性書き込み
   *
   * 指定頂点インデックスの位置・UV・RGBA カラー・生成時刻・寿命を型付き配列へ書き込む。
   * クワッド4頂点の属性書き込み処理を共通化し可読性を高めるため。
   * @param vIdx 頂点インデックス
   * @param pos ワールド 3D 座標
   * @param u テクスチャ U 座標
   * @param v テクスチャ V 座標
   * @param r 赤成分（0..1）
   * @param g 緑成分（0..1）
   * @param b 青成分（0..1）
   * @param a アルファ値（0..1）
   * @param spawnTime 生成時刻（秒）
   * @param lifetime 生存寿命（秒）
   */
  private writeVertex(
    vIdx: number,
    pos: Vec3,
    u: number,
    v: number,
    r: number,
    g: number,
    b: number,
    a: number,
    spawnTime: number,
    lifetime: number,
  ): void {
    const p3 = vIdx * 3;
    this.positions[p3 + 0] = pos.x;
    this.positions[p3 + 1] = pos.y;
    this.positions[p3 + 2] = pos.z;

    const u2 = vIdx * 2;
    this.uvs[u2 + 0] = u;
    this.uvs[u2 + 1] = v;

    const c4 = vIdx * 4;
    this.colors[c4 + 0] = r;
    this.colors[c4 + 1] = g;
    this.colors[c4 + 2] = b;
    this.colors[c4 + 3] = a;

    this.timings[u2 + 0] = spawnTime;
    this.timings[u2 + 1] = lifetime;
  }

  /**
   * リボンセグメント追加
   *
   * 1 セグメント（前フレームの左右端 -> 現フレームの左右端）をリングバッファへ書き込む。
   * 連続したタイヤ痕をギャップなく滑らかな帯状メッシュとして描画するため。
   * @param p0L 始点左側頂点座標
   * @param p0R 始点右側頂点座標
   * @param p1L 終点左側頂点座標
   * @param p1R 終点右側頂点座標
   * @param uStart アトラス U 開始座標
   * @param uEnd アトラス U 終了座標
   * @param v0 始点 V 座標
   * @param v1 終点 V 座標
   * @param r 赤成分（0..1）
   * @param g 緑成分（0..1）
   * @param b 青成分（0..1）
   * @param alpha0 始点アルファ値
   * @param alpha1 終点アルファ値
   * @param nowSec 現在時刻（秒）
   * @param lifetimeSec 表示寿命（秒）
   */
  pushSegment(
    p0L: Vec3,
    p0R: Vec3,
    p1L: Vec3,
    p1R: Vec3,
    uStart: number,
    uEnd: number,
    v0: number,
    v1: number,
    r: number,
    g: number,
    b: number,
    alpha0: number,
    alpha1: number,
    nowSec: number,
    lifetimeSec: number,
  ): void {
    const slot = this.writeIndex;
    const vBase = slot * 4;

    this.writeVertex(vBase + 0, p0L, uStart, v0, r, g, b, alpha0, nowSec, lifetimeSec);
    this.writeVertex(vBase + 1, p0R, uEnd, v0, r, g, b, alpha0, nowSec, lifetimeSec);
    this.writeVertex(vBase + 2, p1L, uStart, v1, r, g, b, alpha1, nowSec, lifetimeSec);
    this.writeVertex(vBase + 3, p1R, uEnd, v1, r, g, b, alpha1, nowSec, lifetimeSec);

    this.isDirty = true;
    this.writeIndex = (this.writeIndex + 1) % this.maxSegments;
    this.totalSegmentsPushed += 1;
  }

  /**
   * 空ホイール状態生成
   *
   * 未発行状態の WheelTrailState 初期オブジェクトを生成する。
   * 車両4輪の状態初期化時の定型記述を簡潔にするため。
   * @returns 初期化された WheelTrailState
   */
  private createEmptyWheelState(): WheelTrailState {
    return {
      isEmitting: false,
      lastPos: { x: 0, y: 0, z: 0 },
      lastRight: { x: 0, y: 0 },
      lastLeftEdge: { x: 0, y: 0, z: 0 },
      lastRightEdge: { x: 0, y: 0, z: 0 },
      lastAlpha: 0,
      cumDist: 0,
      coatType: null,
      coatRemainingDist: 0,
      coatMaxDist: 1,
    };
  }

  /**
   * 車両タイヤ痕更新
   *
   * 車両の 4 輪状態を評価し、接地中のスリップまたは汚れ付着に応じてタイヤ痕リボンセグメントを発行する。
   * 滞空時や爆発時にリボンを切断し、自然な軌跡途切れを表現するため。
   * @param v 対象車両エンティティ
   * @param world ワールド状態
   * @param nowSec 現在時刻（秒）
   */
  updateVehicleTrails(v: VehicleActor, world: SkidMarkSystemWorld, nowSec: number): void {
    const states = this.getOrCreateWheelStates(v.id);
    const speedSq = v.vx * v.vx + v.vy * v.vy;
    if (speedSq < 1e-4 && v.tireCoat === 0) {
      this.clearWheelEmitting(states);
      return;
    }

    // 滞空判定（Grounded チェック）または爆発済みなら全輪切断
    // 車両の高さを渡し、高架・取付道路の上でもその路面を接地面とする
    const groundZ = world.getGroundElevationAt(v.x, v.y, v.z);
    if (v.exploded || v.z > groundZ + 0.05) {
      this.clearWheelEmitting(states);
      return;
    }

    this.updateActiveVehicleWheelTrails(v, world, nowSec, states, speedSq);
  }

  /**
   * 全輪の発光フラグをリセットする
   * @param states 4輪のホイール状態配列
   */
  private clearWheelEmitting(states: WheelTrailState[]): void {
    for (const w of states) {
      w.isEmitting = false;
    }
  }

  /**
   * 接地走行中車両の4輪トレイルを更新する
   * @param v 対象車両
   * @param world ワールド状態
   * @param nowSec 現在時刻（秒）
   * @param states 4輪のホイール状態配列
   * @param speedSq 車速の2乗
   */
  private updateActiveVehicleWheelTrails(
    v: VehicleActor,
    world: SkidMarkSystemWorld,
    nowSec: number,
    states: WheelTrailState[],
    speedSq: number,
  ): void {
    const spec = VEHICLES[v.category];
    const atlas = getTireWidthAndAtlas(v.category);
    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const latVel = v.vx * rightX + v.vy * rightY;
    const curSpeed = Math.sqrt(speedSq);
    const isBrakeLock = (v.handbraking && curSpeed > 4.0) || (v.braking && curSpeed > 6.0);
    const isWheelSpin = v.throttleActive && curSpeed < 6.0 && spec.skidThreshold < 0.7;
    const strongSlide = Math.abs(latVel) > 5.0 || (v.braking && curSpeed > 8.0);
    const axleDist = spec.lengthMeters * 0.34;
    const trackHalf = spec.widthMeters * 0.42;

    for (let idx = 0; idx < 4; idx++) {
      const fSign = idx < 2 ? 1 : -1;
      const rSign = idx % 2 === 0 ? -1 : 1;
      const wx = v.x + fwdX * axleDist * fSign + rightX * trackHalf * rSign;
      const wy = v.y + fwdY * axleDist * fSign + rightY * trackHalf * rSign;
      this.updateSingleWheelTrailFast(
        v,
        world,
        nowSec,
        states[idx],
        wx,
        wy,
        idx >= 2,
        rightX,
        rightY,
        latVel,
        isBrakeLock,
        isWheelSpin,
        strongSlide,
        atlas,
      );
    }
  }

  /**
   * 車両別ホイール状態配列取得・初期化
   * @param vehicleId 車両ID
   * @returns 4輪分のホイール状態配列
   * @remarks 未登録車両の場合は4輪分の初期状態を生成してマップへ登録する。
   */
  private getOrCreateWheelStates(vehicleId: string): WheelTrailState[] {
    let states = this.wheelStates.get(vehicleId);
    if (!states) {
      states = [
        this.createEmptyWheelState(),
        this.createEmptyWheelState(),
        this.createEmptyWheelState(),
        this.createEmptyWheelState(),
      ];
      this.wheelStates.set(vehicleId, states);
    }
    return states;
  }

  /**
   * 単一ホイールトレイル更新（座標直接渡し版）
   * @param v 対象車両エンティティ
   * @param world ワールド状態
   * @param nowSec 現在時刻（秒）
   * @param w ホイールトレイル状態
   * @param wpX ホイールワールド X 座標
   * @param wpY ホイールワールド Y 座標
   * @param isRear 後輪かどうか
   * @param rightX 車体右方向ベクトル X
   * @param rightY 車体右方向ベクトル Y
   * @param latVel 横滑り速度
   * @param isBrakeLock 制動ロック状態か
   * @param isWheelSpin ホイールスピン状態か
   * @param strongSlide 強い横滑り・急制動状態か
   * @param atlas タイヤ幅・アトラス UV 情報
   * @param atlas.halfWidth タイヤ半幅（メートル）
   * @param atlas.uStart アトラス U 開始座標
   * @param atlas.uEnd アトラス U 終了座標
   */
  private updateSingleWheelTrailFast(
    v: VehicleActor,
    world: SkidMarkSystemWorld,
    nowSec: number,
    w: WheelTrailState,
    wpX: number,
    wpY: number,
    isRear: boolean,
    rightX: number,
    rightY: number,
    latVel: number,
    isBrakeLock: boolean,
    isWheelSpin: boolean,
    strongSlide: boolean,
    atlas: { halfWidth: number; uStart: number; uEnd: number },
  ): void {
    const tile = world.getTileAtWorld(wpX, wpY);

    this.applyWheelCoat(w, v.tireCoat, tile);
    const coatIntensity = this.decayWheelCoatXY(w, wpX, wpY);

    const slipEligible = v.skidding && (isRear || strongSlide);
    const slipIntensity = computeSlipIntensity(
      slipEligible ? Math.max(Math.abs(latVel), 4.0) : 0,
      slipEligible && isBrakeLock,
      slipEligible && isWheelSpin,
      coatIntensity,
    );

    const wheelGroundZ = world.getGroundElevationAt(wpX, wpY, v.z);
    const decalY = wheelGroundZ + SKID_MARK_LIFT;

    if (slipIntensity <= 0.02) {
      w.isEmitting = false;
      w.lastPos.x = wpX;
      w.lastPos.y = decalY;
      w.lastPos.z = wpY;
      return;
    }

    const dx = wpX - w.lastPos.x;
    const dy = wpY - w.lastPos.z; // Three.js ワールド座標系: (x, yOffset, y)
    const dist = w.isEmitting ? Math.hypot(dx, dy) : 0;
    if (w.isEmitting && dist > 1.5) {
      w.isEmitting = false;
    }

    const currPos: Vec3 = { x: wpX, y: decalY, z: wpY };
    if (!w.isEmitting) {
      this.beginWheelRibbon(w, currPos, rightX, rightY, atlas.halfWidth);
      this.drapeRibbonEdges(world, v.z, w.lastLeftEdge, w.lastRightEdge);
      return;
    }
    if (dist < 0.25) return;

    this.emitWheelSegment(v.z, world, w, currPos, dx, dy, dist, tile, slipIntensity, nowSec, atlas);
  }

  /**
   * タイヤ汚れ付着更新
   * @param w ホイール状態
   * @param tireCoat 車両側付着コート種別
   * @param tile 現在位置の路面タイル種別
   * @remarks 車両の付着汚れまたは公園・水辺タイルに応じてタイヤの汚れ色と持続距離を更新する。
   */
  private applyWheelCoat(w: WheelTrailState, tireCoat: VehicleActor['tireCoat'], tile: TileType): void {
    if (tireCoat !== 0) {
      const cfg = COAT_CONFIG[tireCoat];
      w.coatType = cfg.color;
      w.coatRemainingDist = cfg.maxDist;
      w.coatMaxDist = cfg.maxDist;
    } else if (tile === TileType.PARK) {
      w.coatType = 'BROWN';
      w.coatRemainingDist = COAT_CONFIG[1].maxDist;
      w.coatMaxDist = COAT_CONFIG[1].maxDist;
    } else if (tile === TileType.WATER) {
      w.coatType = 'WHITE';
      w.coatRemainingDist = COAT_CONFIG[3].maxDist;
      w.coatMaxDist = COAT_CONFIG[3].maxDist;
    }
  }

  /**
   * タイヤ汚れ距離減衰更新
   * @param w ホイール状態
   * @param wp 現在ホイール位置
   * @returns 減衰後の汚れ強度（0..1）
   * @remarks 移動距離に応じて残り汚れ距離を減衰させ、残量に基づく汚れ強度を返す。
   */
  /**
   * タイヤ汚れ距離減衰更新（座標直接渡し版）
   * @param w ホイール状態
   * @param wpX 現在ホイールX座標
   * @param wpY 現在ホイールY座標
   * @returns 減衰後の汚れ強度（0..1）
   */
  private decayWheelCoatXY(w: WheelTrailState, wpX: number, wpY: number): number {
    if (w.coatRemainingDist > 0 && w.lastPos.x !== 0) {
      const moveStep = Math.hypot(wpX - w.lastPos.x, wpY - w.lastPos.z);
      if (moveStep < 1.5) {
        w.coatRemainingDist = Math.max(0, w.coatRemainingDist - moveStep);
      }
      if (w.coatRemainingDist <= 0) {
        w.coatType = null;
      }
    }
    if (w.coatType !== null && w.coatMaxDist > 0) {
      return (w.coatRemainingDist / w.coatMaxDist) ** 1.5;
    }
    return 0;
  }

  /**
   * タイヤ痕リボン始点初期化
   * @param w ホイール状態
   * @param currPos 現在ワールド座標
   * @param rightX 車体右方向ベクトルX
   * @param rightY 車体右方向ベクトルY
   * @param halfWidth タイヤ半幅
   * @remarks 新しいタイヤ痕リボンの開始エッジと初期透明度を設定する。
   */
  private beginWheelRibbon(w: WheelTrailState, currPos: Vec3, rightX: number, rightY: number, halfWidth: number): void {
    w.isEmitting = true;
    w.lastPos = currPos;
    w.lastRight = { x: rightX, y: rightY };
    w.lastLeftEdge = {
      x: currPos.x - rightX * halfWidth,
      y: currPos.y,
      z: currPos.z - rightY * halfWidth,
    };
    w.lastRightEdge = {
      x: currPos.x + rightX * halfWidth,
      y: currPos.y,
      z: currPos.z + rightY * halfWidth,
    };
    w.lastAlpha = 0; // フェードイン始点
  }

  /**
   * タイヤ痕の左右の端を、それぞれの地点の路面の高さに合わせる
   * 横に傾いた路面（坂を横切る・斜めに走る）で片側だけ浮いたり埋まったりするのを防ぐ。
   * @param world ワールド状態
   * @param vehicleZ 車両の高さ（高架の上と下を区別する）
   * @param left 左端（書き換える）
   * @param right 右端（書き換える）
   */
  private drapeRibbonEdges(world: SkidMarkSystemWorld, vehicleZ: number, left: Vec3, right: Vec3): void {
    left.y = world.getGroundElevationAt(left.x, left.z, vehicleZ) + SKID_MARK_LIFT;
    right.y = world.getGroundElevationAt(right.x, right.z, vehicleZ) + SKID_MARK_LIFT;
  }

  /**
   * タイヤ痕リボンセグメント発行
   * @param vehicleZ 車両の高さ（高架の上と下を区別する）
   * @param world ワールド状態
   * @param w ホイール状態
   * @param currPos 現在ワールド座標
   * @param dx 前回位置からのX差分
   * @param dy 前回位置からのY差分
   * @param dist 移動距離
   * @param tile 路面タイル種別
   * @param slipIntensity スリップ強度
   * @param nowSec 現在時刻（秒）
   * @param atlas タイヤ幅・UVアトラス情報
   * @param atlas.halfWidth タイヤ半幅（メートル）
   * @param atlas.uStart アトラス U 開始座標
   * @param atlas.uEnd アトラス U 終了座標
   * @remarks 進行方向反転（Bowtie）を防止しつつ、色・透明度を算出してスキッドマークメッシュへセグメントを追加する。
   */
  private emitWheelSegment(
    vehicleZ: number,
    world: SkidMarkSystemWorld,
    w: WheelTrailState,
    currPos: Vec3,
    dx: number,
    dy: number,
    dist: number,
    tile: TileType,
    slipIntensity: number,
    nowSec: number,
    atlas: { halfWidth: number; uStart: number; uEnd: number },
  ): void {
    const dirX = dx / dist;
    const dirY = dy / dist;
    const segRightX = -dirY;
    const segRightY = dirX;

    // Bowtie（リボンねじれ）防止: 向きが反転したらストリップを切断して再始動
    if (segRightX * w.lastRight.x + segRightY * w.lastRight.y < 0) {
      w.isEmitting = false;
      return;
    }

    const p1L: Vec3 = {
      x: currPos.x - segRightX * atlas.halfWidth,
      y: currPos.y,
      z: currPos.z - segRightY * atlas.halfWidth,
    };
    const p1R: Vec3 = {
      x: currPos.x + segRightX * atlas.halfWidth,
      y: currPos.y,
      z: currPos.z + segRightY * atlas.halfWidth,
    };

    this.drapeRibbonEdges(world, vehicleZ, p1L, p1R);

    const colorType: SkidColorType = w.coatType ?? (tile === TileType.PARK ? 'BROWN' : 'GREY');
    const colorSpec = COLOR_SPECS[colorType];
    const [r, g, b] = colorSpec.rgb;
    const alpha1 =
      colorType === 'GREY' ? Math.min(0.85, 0.25 + slipIntensity * 0.6) : Math.min(0.72, slipIntensity * 0.72);

    const v0 = w.cumDist;
    const v1 = w.cumDist + dist;

    this.pushSegment(
      w.lastLeftEdge,
      w.lastRightEdge,
      p1L,
      p1R,
      atlas.uStart,
      atlas.uEnd,
      v0,
      v1,
      r,
      g,
      b,
      w.lastAlpha,
      alpha1,
      nowSec,
      colorSpec.lifetime,
    );

    w.lastPos = currPos;
    w.lastRight = { x: segRightX, y: segRightY };
    w.lastLeftEdge = p1L;
    w.lastRightEdge = p1R;
    w.lastAlpha = alpha1;
    w.cumDist = v1;
  }

  /**
   * GPU バッファ同期
   *
   * フレーム末尾に更新された属性と現在時刻を GPU へ反映する。
   * 複数車両のセグメント追加を1フレーム1回のアップロードにまとめて描画効率を高めるため。
   * @param nowSec 現在時刻（秒）
   */
  flushToGPU(nowSec: number): void {
    (this.mesh.material as THREE.ShaderMaterial).uniforms.uTime.value = nowSec;
    if (!this.isDirty) return;

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.uv.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aTiming.needsUpdate = true;

    this.isDirty = false;
  }

  /**
   * 累計発行セグメント数取得
   *
   * これまでにリングバッファへ追加された総セグメント数を返す。
   * テストでのタイヤ痕発生検証に利用するため。
   * @returns 累計セグメント数
   */
  getTotalSegmentsPushed(): number {
    return this.totalSegmentsPushed;
  }

  /**
   * リングバッファ書込位置取得
   *
   * 現在のリングバッファ書き込みカーソルインデックスを返す。
   * バッファ循環やテスト検証で現在位置を確認するため。
   * @returns 書き込みインデックス
   */
  getWriteIndex(): number {
    return this.writeIndex;
  }

  /**
   * 車両別ホイール状態取得
   *
   * 指定車両 ID に紐づく4輪のトレイル状態配列を返す。
   * テストやデバッグで各車輪の汚れ・発行状態を検査するため。
   * @param vehicleId 車両識別子
   * @returns 4輪のホイール状態配列、未登録の場合は undefined
   */
  getVehicleWheelStates(vehicleId: string): WheelTrailState[] | undefined {
    return this.wheelStates.get(vehicleId);
  }
}
