/**
 * ハトの群れの描画（visual_update_daytime_tokyo.md §9.5）
 *
 * 鳥と轢かれた鳥の羽根は 1 つの InstancedMesh（真上から見た板。翼を上げる・下げる・たたむ・羽根の 4 コマ）、
 * 飛んでいる鳥の地面の影はもう 1 つの InstancedMesh で描く（合わせて 2 ドローコール）。
 * 動きはドメイン（domain/vfx/pigeons.ts）に任せ、毎フレームは行列とコマを書くだけ（割り当てなし）。
 */

import * as THREE from 'three';
import { mulberry32 } from '../../../domain/math/prng';
import { type CrowPerchFn, type CrowRoost, type CrowThreat, crowShadowOffset } from '../../../domain/vfx/crows';
import {
  createPigeonFlocks,
  type FeatherPose,
  featherPose,
  hidePigeonFlocks,
  PIGEON_FEATHER_COUNT,
  PIGEON_FLOCK_COUNT,
  PIGEON_FLOCK_MAX,
  type PigeonFlock,
  type PigeonPose,
  type PigeonWorld,
  pigeonPose,
  selectPigeonRoosts,
  updatePigeonFlock,
  wakePigeonFlocks,
} from '../../../domain/vfx/pigeons';
import { getLiveSun } from '../../../map/lighting/SunShadow';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import { type CrowActorSource, disposeBirdMeshes, inEllipse } from './CrowFlockRenderer';

/** ハトを轢く車両の探索も持つ探索元（visual_update_daytime_tokyo.md §9.5） */
export interface BirdActorSource extends CrowActorSource {
  /** 今のフレームの車両・人物の位置と走っている車両を集め直す（1 フレームに 1 回） */
  refresh(): void;
  /**
   * その点が走っている車両の下か（refresh で集めた車両）
   * @param x 点 X
   * @param y 点 Y
   * @returns 轢くなら true
   */
  vehicleCovers(x: number, y: number): boolean;
}

/** 1 羽の板の大きさ [m] */
export const PIGEON_SPRITE_SIZE = 0.62;
/** 羽根の板の大きさの割合 */
const FEATHER_SCALE = 0.4;
/** テクスチャの 1 コマの画素数・コマ数 */
export const PIGEON_TEXTURE_CELL = 32;
export const PIGEON_TEXTURE_FRAMES = 4;
/** 羽根のコマ */
const FEATHER_FRAME = 3;
/** 影の濃さ・地面から浮かせる量 [m] */
const SHADOW_OPACITY = 0.3;
const SHADOW_LIFT = 0.06;

/** 画素の色（sRGB 0〜255 と不透明度。テクスチャへそのまま書く） */
export type PigeonRgba = readonly [number, number, number, number];
const BODY: PigeonRgba = [138, 145, 158, 255];
const HEAD: PigeonRgba = [84, 90, 102, 255];
const NECK: PigeonRgba = [92, 128, 110, 255];
const BAR: PigeonRgba = [40, 42, 48, 255];
const TAIL: PigeonRgba = [70, 74, 84, 255];
const FEATHER: PigeonRgba = [214, 218, 224, 255];
const SHAFT: PigeonRgba = [120, 124, 132, 255];
/** 透明な画素 */
const CLEAR: PigeonRgba = [0, 0, 0, 0];

/**
 * 翼の中か（u = 体の左右、v = 体の前後。どちらも -1..1）
 * @param u 左右
 * @param v 前後（+ が頭）
 * @param frame コマ（0 上げる・1 下げる）
 * @returns 中なら true
 */
function inWing(u: number, v: number, frame: number): boolean {
  const au = Math.abs(u);
  const span = frame === 0 ? 0.98 : 0.68;
  const center = 0.05 - au * (frame === 0 ? 0.08 : 0.25);
  const chord = 0.22 * (1 - au / span) + 0.05;
  return au <= span && Math.abs(v - center) <= chord;
}

/**
 * 鳥のコマの 1 画素の色（null は透明）
 * @param u 左右
 * @param v 前後
 * @param frame コマ（0〜2）
 * @returns 色
 */
function birdPixel(u: number, v: number, frame: number): PigeonRgba | null {
  if (inEllipse(u, v, 0, 0.52, 0.12, 0.13)) return HEAD;
  if (inEllipse(u, v, 0, 0.36, 0.15, 0.1)) return NECK;
  // 翼の黒い 2 本線（たたんだ翼は体の上の 2 本線）
  if (frame < 2 && inWing(u, v, frame)) return wingBar(u, v, frame) ? BAR : BODY;
  if (inEllipse(u, v, 0, 0, 0.22, 0.42)) return foldedBar(u, v, frame) ? BAR : BODY;
  return tailPixel(u, v);
}

/**
 * 広げた翼の 2 本線か
 * @param u 左右
 * @param v 前後
 * @param frame コマ
 * @returns 線の上か
 */
function wingBar(u: number, v: number, frame: number): boolean {
  return onBar(u, v, frame, -0.02) || onBar(u, v, frame, -0.12);
}

/**
 * 尾の 1 画素の色（先端は黒い帯）。体の楕円の外でだけ呼ぶ
 * （尾は v = -0.3 から後ろへ広がる台形。-0.3 より前の部分は幅が 0.1 以下で、必ず体の楕円の中に隠れる）
 * @param u 左右
 * @param v 前後
 * @returns 色（尾の外は null）
 */
function tailPixel(u: number, v: number): PigeonRgba | null {
  if (v <= -0.75 || Math.abs(u) > 0.1 + (-0.3 - v) * 0.3) return null;
  return v < -0.62 ? BAR : TAIL;
}

/**
 * 翼の黒い線の上か
 * @param u 左右
 * @param v 前後
 * @param frame コマ
 * @param k 線の位置
 * @returns 線の上か
 */
function onBar(u: number, v: number, frame: number, k: number): boolean {
  return Math.abs(v - (k - Math.abs(u) * (frame === 0 ? 0.08 : 0.25))) < 0.035;
}

/**
 * たたんだ翼の体の上の 2 本線か（地上のコマだけ）
 * @param u 左右
 * @param v 前後
 * @param frame コマ
 * @returns 線の上か
 */
function foldedBar(u: number, v: number, frame: number): boolean {
  return frame === 2 && Math.abs(u) > 0.05 && (onBar(u, v, frame, -0.05) || onBar(u, v, frame, -0.15));
}

/**
 * 羽根の軸の半幅（u 単位）。画素中心の最小 |u| は 1/セル数（32 画素で 0.031）なので、
 * 中央 2 列が入るようにそれより大きく 2 列目（0.094）より小さくする
 */
const SHAFT_HALF_WIDTH = 0.05;

/**
 * 羽根のコマの 1 画素の色（細長い羽根と軸）
 * @param u 左右
 * @param v 前後
 * @returns 色
 */
function featherPixel(u: number, v: number): PigeonRgba | null {
  if (!inEllipse(u, v, 0, 0, 0.22, 0.8)) return null;
  return Math.abs(u) < SHAFT_HALF_WIDTH ? SHAFT : FEATHER;
}

/**
 * ハトのテクスチャの 1 画素の色（u = 体の左右、v = 体の前後で + が頭。どちらも -1..1）
 * @param u 左右
 * @param v 前後
 * @param frame コマ（0 翼を上げる・1 下げる・2 たたむ・3 羽根）
 * @returns 色（透明は null）
 */
export function pigeonPixel(u: number, v: number, frame: number): PigeonRgba | null {
  return frame === FEATHER_FRAME ? featherPixel(u, v) : birdPixel(u, v, frame);
}

/**
 * ハトのテクスチャ（4 コマを横に並べる）
 * @returns RGBA の画素
 */
export function createPigeonTextureData(): Uint8Array<ArrayBuffer> {
  const cell = PIGEON_TEXTURE_CELL;
  const w = cell * PIGEON_TEXTURE_FRAMES;
  const data = new Uint8Array(w * cell * 4);
  for (let frame = 0; frame < PIGEON_TEXTURE_FRAMES; frame++) paintFrame(data, frame);
  return data;
}

/**
 * テクスチャの 1 コマを塗る
 * @param data RGBA の画素（4 コマ横並び）
 * @param frame コマ
 */
function paintFrame(data: Uint8Array, frame: number): void {
  const cell = PIGEON_TEXTURE_CELL;
  const w = cell * PIGEON_TEXTURE_FRAMES;
  for (let py = 0; py < cell; py++) {
    for (let px = 0; px < cell; px++) {
      const u = ((px + 0.5) / cell) * 2 - 1;
      const v = ((py + 0.5) / cell) * 2 - 1;
      // set は範囲外への書き込みを RangeError にする（添字の誤りを黙って捨てない）
      data.set(pigeonPixel(u, v, frame) ?? CLEAR, (py * w + frame * cell + px) * 4);
    }
  }
}

let pigeonTexture: THREE.DataTexture | null = null;

/**
 * ハトのテクスチャ（共有）
 * @returns テクスチャ
 */
function getPigeonTexture(): THREE.DataTexture {
  if (!pigeonTexture) {
    const t = new THREE.DataTexture(
      createPigeonTextureData(),
      PIGEON_TEXTURE_CELL * PIGEON_TEXTURE_FRAMES,
      PIGEON_TEXTURE_CELL,
      THREE.RGBAFormat,
    );
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    pigeonTexture = t;
  }
  return pigeonTexture;
}

/**
 * 板のマテリアルへ、インスタンスごとのコマの切り替えを差し込む
 * @param mat マテリアル
 * @param cacheKey プログラムのキャッシュキー
 */
function attachFrameShader(mat: THREE.Material, cacheKey: string): void {
  /**
   * 頂点シェーダへコマ切り替えを差し込む
   * @param shader シェーダ
   */
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFrame;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + aFrame) / ${PIGEON_TEXTURE_FRAMES.toFixed(1)};`,
      );
  };
  /**
   * プログラムのキャッシュキー
   * @returns キー
   */
  mat.customProgramCacheKey = () => cacheKey;
}

/**
 * 水平な板（真上から見る。テクスチャの +V（頭）がローカル +X）
 * @returns ジオメトリ
 */
function createPlaneGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(PIGEON_SPRITE_SIZE, PIGEON_SPRITE_SIZE);
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * ハトの群れの描画
 */
export class PigeonFlockRenderer {
  readonly group = new THREE.Group();
  readonly birdMesh: THREE.InstancedMesh;
  readonly shadowMesh: THREE.InstancedMesh;
  readonly roosts: CrowRoost[];
  readonly flocks: PigeonFlock[];
  private readonly birdFrame: THREE.InstancedBufferAttribute;
  private readonly shadowFrame: THREE.InstancedBufferAttribute;
  private readonly rand: () => number;
  private readonly pose: PigeonPose = {
    x: 0,
    y: 0,
    z: 0,
    heading: 0,
    flying: false,
    frame: 2,
    heightAboveGround: 0,
    groundZ: 0,
  };
  private readonly feather: FeatherPose = { x: 0, y: 0, z: 0, heading: 0 };
  private readonly scratch: CrowThreat = { x: 0, y: 0 };
  private readonly dummy = new THREE.Object3D();
  private readonly world: PigeonWorld;
  private readonly perchAt: CrowPerchFn | null;
  private source: BirdActorSource | null = null;
  private wasActive: boolean | null = null;
  private time = 0;
  private birds = 0;
  private shadows = 0;

  /**
   * @param candidates 止まり場の候補（カラスと同じ。地上のものだけ使う）
   * @param seed 乱数の種（マップごとに決まる値）
   * @param perchAt 1 羽ずつの止まる面の高さ
   */
  constructor(candidates: readonly CrowRoost[], seed: number, perchAt?: CrowPerchFn) {
    this.roosts = selectPigeonRoosts(candidates, PIGEON_FLOCK_COUNT, seed);
    this.flocks = createPigeonFlocks(this.roosts, seed);
    this.perchAt = perchAt ?? null;
    this.rand = mulberry32(seed ^ 0x2b1d);
    const birdCap = Math.max(1, this.roosts.length * PIGEON_FLOCK_MAX * (1 + PIGEON_FEATHER_COUNT));
    const shadowCap = Math.max(1, this.roosts.length * PIGEON_FLOCK_MAX);
    const geo = createPlaneGeometry();
    this.birdFrame = new THREE.InstancedBufferAttribute(new Float32Array(birdCap), 1);
    this.shadowFrame = new THREE.InstancedBufferAttribute(new Float32Array(shadowCap), 1);
    const birdGeo = geo.clone();
    birdGeo.setAttribute('aFrame', this.birdFrame);
    const shadowGeo = geo.clone();
    shadowGeo.setAttribute('aFrame', this.shadowFrame);
    geo.dispose();

    const birdMat = new THREE.MeshLambertMaterial({ map: getPigeonTexture(), alphaTest: 0.5, side: THREE.DoubleSide });
    attachFrameShader(birdMat, 'pigeon-bird');
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      map: getPigeonTexture(),
      transparent: true,
      opacity: SHADOW_OPACITY,
      depthWrite: false,
      fog: false,
    });
    attachFrameShader(shadowMat, 'pigeon-shadow');
    this.birdMesh = new THREE.InstancedMesh(birdGeo, birdMat, birdCap);
    this.birdMesh.name = 'pigeons';
    this.birdMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
    this.shadowMesh = new THREE.InstancedMesh(shadowGeo, shadowMat, shadowCap);
    this.shadowMesh.name = 'pigeonShadows';
    this.shadowMesh.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;
    for (const m of [this.birdMesh, this.shadowMesh]) {
      m.count = 0;
      m.frustumCulled = false;
      m.userData.noOcclusion = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    this.group.add(this.shadowMesh, this.birdMesh);
    this.world = {
      /**
       * 半径内の最寄りの車両・人物
       * @param x 中心 X
       * @param y 中心 Y
       * @param r 半径
       * @param out 出力先
       * @returns 見つかれば true
       */
      findThreat: (x, y, r, out) => this.source?.findNearest(x, y, r, out) ?? false,
      /**
       * 走る車両の下か
       * @param x 点 X
       * @param y 点 Y
       * @returns 轢くなら true
       */
      vehicleCovers: (x, y) => this.source?.vehicleCovers(x, y) ?? false,
    };
  }

  /**
   * 時間帯の切り替え（時間外で始まれば画面外に、時間に入れば 0〜3 秒で現れる）
   * @param active 出る時間か
   */
  private applyActivity(active: boolean): void {
    if (this.wasActive === null && !active) hidePigeonFlocks(this.flocks);
    else if (this.wasActive === false && active) wakePigeonFlocks(this.flocks, this.rand);
    this.wasActive = active;
  }

  /**
   * 1 フレーム進めて描画用の行列を書く
   * @param dt 経過時間 [s]
   * @param source 車両・人物の位置と轢く車両
   * @param active 出る時間か（§9.5。昼〜夕方）
   */
  update(dt: number, source: BirdActorSource, active: boolean): void {
    this.source = source;
    this.time += dt;
    this.applyActivity(active);
    source.refresh();
    this.birds = 0;
    this.shadows = 0;
    for (const flock of this.flocks) {
      updatePigeonFlock(flock, this.roosts, this.world, dt, this.rand, this.scratch, active, this.perchAt);
      if (flock.state === 'away') continue;
      for (const b of flock.birds) this.writeBird(b);
    }
    this.finish(this.birdMesh, this.birdFrame, this.birds);
    this.finish(this.shadowMesh, this.shadowFrame, this.shadows);
  }

  /**
   * 1 羽（轢かれた鳥は羽根）と、飛んでいれば影を書く
   * @param b 鳥
   */
  private writeBird(b: PigeonFlock['birds'][number]): void {
    if (b.state === 'dead') {
      this.writeFeathers(b);
      return;
    }
    if (!pigeonPose(b, this.time, this.pose)) return;
    const p = this.pose;
    this.write(this.birdMesh, this.birdFrame, this.birds++, p.x, p.z, p.y, p.heading, p.frame, 1);
    if (!p.flying) return;
    const off = crowShadowOffset(p.heightAboveGround, this.scratch, getLiveSun());
    this.write(
      this.shadowMesh,
      this.shadowFrame,
      this.shadows++,
      p.x + off.x,
      p.groundZ + SHADOW_LIFT,
      p.y + off.y,
      p.heading,
      p.frame,
      1,
    );
  }

  /**
   * 轢かれた鳥の羽根を書く
   * @param b 鳥
   */
  private writeFeathers(b: PigeonFlock['birds'][number]): void {
    for (let k = 0; k < PIGEON_FEATHER_COUNT; k++) {
      const f = this.feather;
      if (!featherPose(b, k, b.t, f)) return;
      this.write(this.birdMesh, this.birdFrame, this.birds++, f.x, f.z, f.y, f.heading, FEATHER_FRAME, FEATHER_SCALE);
    }
  }

  /**
   * 1 インスタンスを書く
   * @param mesh 対象
   * @param frameAttr コマの属性
   * @param i 番号
   * @param x Three.js X
   * @param y Three.js Y（高さ）
   * @param z Three.js Z
   * @param heading 向き
   * @param frame コマ
   * @param scale 大きさの割合
   */
  private write(
    mesh: THREE.InstancedMesh,
    frameAttr: THREE.InstancedBufferAttribute,
    i: number,
    x: number,
    y: number,
    z: number,
    heading: number,
    frame: number,
    scale: number,
  ): void {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(0, -heading, 0);
    this.dummy.scale.setScalar(scale);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(i, this.dummy.matrix);
    frameAttr.setX(i, frame);
  }

  /**
   * 描く数を確定する
   * @param mesh 対象
   * @param frameAttr コマの属性
   * @param count 数
   */
  private finish(mesh: THREE.InstancedMesh, frameAttr: THREE.InstancedBufferAttribute, count: number): void {
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    frameAttr.needsUpdate = true;
  }

  /** 破棄 */
  dispose(): void {
    disposeBirdMeshes(this.birdMesh, this.shadowMesh);
  }
}
