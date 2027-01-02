/**
 * カラスの群れの描画（visual_update_daytime_tokyo.md §9.1）
 *
 * 鳥は 1 つの InstancedMesh（真上から見た板。翼を上げる・下げる・たたむの 3 コマを頂点シェーダで切り替える）、
 * 飛行中の地面の影はもう 1 つの InstancedMesh で描く（合わせて 2 ドローコール）。
 * 動きはドメイン（domain/vfx/crows.ts）に任せ、毎フレームは行列と属性を書くだけ（割り当てなし）。
 */

import * as THREE from 'three';
import { mulberry32 } from '../../../domain/math/prng';
import {
  CROW_FLAP_HZ,
  CROW_FLOCK_MAX,
  type CrowFlock,
  type CrowPerchFn,
  type CrowPose,
  type CrowRoost,
  type CrowThreat,
  createCrowFlocks,
  crowBirdPose,
  crowShadowOffset,
  type FindCrowThreat,
  hideCrowFlocks,
  selectCrowRoosts,
  settleCrowFlock,
  updateCrowFlock,
  wakeCrowFlocks,
} from '../../../domain/vfx/crows';
import { getLiveSun } from '../../../map/lighting/SunShadow';

/** 群れの数（止まり場の数） */
export const CROW_FLOCK_COUNT = 16;
/** 1 羽の板の大きさ（翼を広げた幅）[m] */
export const CROW_SPRITE_SIZE = 1.1;
/** テクスチャの 1 コマの画素数 */
export const CROW_TEXTURE_CELL = 32;
/** コマ数（翼を上げる・下げる・たたむ） */
export const CROW_TEXTURE_FRAMES = 3;
/** 影の濃さ */
export const CROW_SHADOW_OPACITY = 0.32;
/** 影を地面から浮かせる量 [m] */
const SHADOW_LIFT = 0.06;

/**
 * 楕円の中か
 * @param x 点 X
 * @param y 点 Y
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param rx 半径 X
 * @param ry 半径 Y
 * @returns 中なら true
 */
export function inEllipse(x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

/**
 * 翼の中か（コマごとの広げ方。u = 体の左右、v = 体の前後。どちらも -1..1）
 * @param u 左右
 * @param v 前後（+ が頭）
 * @param frame コマ
 * @returns 中なら true
 */
function inWing(u: number, v: number, frame: number): boolean {
  const au = Math.abs(u);
  if (frame === 2) return false;
  // 翼を上げたコマは横に大きく広げ、下げたコマは短く後ろへ流す
  const span = frame === 0 ? 0.98 : 0.7;
  const sweep = frame === 0 ? 0.05 : 0.22;
  const center = 0.08 - au * sweep;
  const chord = 0.2 * (1 - au / span) + 0.06;
  return au <= span && Math.abs(v - center) <= chord;
}

/**
 * 1 画素の不透明度（体・頭・尾・翼）
 * @param u 左右（-1..1）
 * @param v 前後（-1..1、+ が頭）
 * @param frame コマ
 * @returns 0 か 1
 */
function crowCoverage(u: number, v: number, frame: number): number {
  const body = inEllipse(u, v, 0, 0, 0.2, 0.42);
  const head = inEllipse(u, v, 0, 0.5, 0.13, 0.14);
  const tail = v < -0.3 && v > -0.78 && Math.abs(u) <= 0.08 + (-0.3 - v) * 0.35;
  return body || head || tail || inWing(u, v, frame) ? 1 : 0;
}

/**
 * カラスのテクスチャ（3 コマを横に並べる。黒に近い濃い色、背中に青みの艶）
 * @returns RGBA の画素
 */
export function createCrowTextureData(): Uint8Array<ArrayBuffer> {
  const w = CROW_TEXTURE_CELL * CROW_TEXTURE_FRAMES;
  const h = CROW_TEXTURE_CELL;
  const data = new Uint8Array(w * h * 4);
  for (let frame = 0; frame < CROW_TEXTURE_FRAMES; frame++) {
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < CROW_TEXTURE_CELL; px++) {
        const u = ((px + 0.5) / CROW_TEXTURE_CELL) * 2 - 1;
        const v = ((py + 0.5) / CROW_TEXTURE_CELL) * 2 - 1;
        const a = crowCoverage(u, v, frame);
        const sheen = inEllipse(u, v, 0, 0.05, 0.1, 0.25) ? 14 : 0;
        const i = (py * w + frame * CROW_TEXTURE_CELL + px) * 4;
        data[i] = 22 + sheen * 0.4;
        data[i + 1] = 23 + sheen * 0.6;
        data[i + 2] = 30 + sheen;
        data[i + 3] = a * 255;
      }
    }
  }
  return data;
}

let crowTexture: THREE.DataTexture | null = null;

/**
 * カラスのテクスチャ（共有）
 * @returns テクスチャ
 */
export function getCrowTexture(): THREE.DataTexture {
  if (!crowTexture) {
    crowTexture = new THREE.DataTexture(
      createCrowTextureData(),
      CROW_TEXTURE_CELL * CROW_TEXTURE_FRAMES,
      CROW_TEXTURE_CELL,
      THREE.RGBAFormat,
    );
    crowTexture.colorSpace = THREE.SRGBColorSpace;
    crowTexture.magFilter = THREE.NearestFilter;
    crowTexture.minFilter = THREE.LinearFilter;
    crowTexture.needsUpdate = true;
  }
  return crowTexture;
}

/** 頂点シェーダで使うコマの式（ドメインの crowFlapFrame と同じ） */
export const CROW_FRAME_GLSL = `float crowFrame = aCrow.x > 0.5 ? step(0.5, fract(uCrowTime * ${CROW_FLAP_HZ.toFixed(1)} + aCrow.y)) : 2.0;`;

/**
 * 板のマテリアルへコマ切り替えを差し込む
 * @param mat マテリアル
 * @param timeUniform 経過時間の uniform
 * @param timeUniform.value 経過時間 [s]
 * @param cacheKey プログラムのキャッシュキー
 */
function attachCrowFrameShader(mat: THREE.Material, timeUniform: { value: number }, cacheKey: string): void {
  /**
   * 頂点シェーダへコマ切り替えを差し込む
   * @param shader シェーダ
   */
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCrowTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uCrowTime;\nattribute vec2 aCrow;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\n${CROW_FRAME_GLSL}\nvMapUv.x = (vMapUv.x + crowFrame) / ${CROW_TEXTURE_FRAMES.toFixed(1)};`,
      );
  };
  /**
   * プログラムのキャッシュキー
   * @returns キー
   */
  mat.customProgramCacheKey = () => cacheKey;
}

/**
 * 水平な板（真上から見る。+V が頭 = ローカル +X）
 * @returns ジオメトリ
 */
export function createCrowGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(CROW_SPRITE_SIZE, CROW_SPRITE_SIZE);
  // XY 平面 → XZ 平面（上向き）。テクスチャの +V（頭）がローカル +X を向くよう回す
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * 車両・人物の位置を探す関数を作る元（描画側が毎フレーム与える）
 */
export interface CrowActorSource {
  /** 今のフレームの車両・人物の位置を集め直す（位置を写して使う探索元だけが持つ） */
  refresh?(): void;
  /**
   * 半径内で最寄りの車両・人物を探す
   * @param x 中心 X
   * @param y 中心 Y
   * @param radius 半径
   * @param out 出力先
   * @returns 見つかれば true
   */
  findNearest(x: number, y: number, radius: number, out: CrowThreat): boolean;
}

/**
 * カラスの群れの描画
 */
export class CrowFlockRenderer {
  readonly group = new THREE.Group();
  readonly birdMesh: THREE.InstancedMesh;
  readonly shadowMesh: THREE.InstancedMesh;
  readonly roosts: CrowRoost[];
  readonly flocks: CrowFlock[];
  private readonly timeUniform = { value: 0 };
  private readonly birdAnim: THREE.InstancedBufferAttribute;
  private readonly shadowAnim: THREE.InstancedBufferAttribute;
  private readonly rand: () => number;
  private readonly pose: CrowPose = { x: 0, y: 0, z: 0, heading: 0, flying: false, heightAboveGround: 0, groundZ: 0 };
  private readonly scratch: CrowThreat = { x: 0, y: 0 };
  private readonly dummy = new THREE.Object3D();
  private readonly find: FindCrowThreat;
  private source: CrowActorSource | null = null;
  /** 群れごとに、羽を止まらせた止まり場の番号（-1 = まだ。止まり場が変わったら求め直す） */
  private readonly settledRoost: Int32Array;
  private readonly perchAt: CrowPerchFn | null;
  private time = 0;
  /** 前のフレームで出る時間だったか（null = まだ更新していない） */
  private wasActive: boolean | null = null;

  /**
   * @param candidates 止まり場の候補
   * @param seed 乱数の種（マップごとに決まる値）
   * @param perchAt 1 羽ずつの止まる面の高さ（省略時は群れ全体が止まり場の高さに止まる）
   */
  constructor(candidates: readonly CrowRoost[], seed: number, perchAt?: CrowPerchFn) {
    this.roosts = selectCrowRoosts(candidates, CROW_FLOCK_COUNT, seed);
    this.flocks = createCrowFlocks(this.roosts, seed);
    this.settledRoost = new Int32Array(this.flocks.length).fill(-1);
    this.perchAt = perchAt ?? null;
    this.rand = mulberry32(seed ^ 0x7a11);
    const capacity = Math.max(1, this.roosts.length * CROW_FLOCK_MAX);
    const geo = createCrowGeometry();
    this.birdAnim = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
    this.shadowAnim = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
    const birdGeo = geo.clone();
    birdGeo.setAttribute('aCrow', this.birdAnim);
    const shadowGeo = geo.clone();
    shadowGeo.setAttribute('aCrow', this.shadowAnim);
    geo.dispose();

    const birdMat = new THREE.MeshLambertMaterial({ map: getCrowTexture(), alphaTest: 0.5, side: THREE.DoubleSide });
    attachCrowFrameShader(birdMat, this.timeUniform, 'crow-bird');
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      map: getCrowTexture(),
      transparent: true,
      opacity: CROW_SHADOW_OPACITY,
      depthWrite: false,
      fog: false,
    });
    attachCrowFrameShader(shadowMat, this.timeUniform, 'crow-shadow');

    this.birdMesh = new THREE.InstancedMesh(birdGeo, birdMat, capacity);
    this.birdMesh.name = 'crowBirds';
    this.shadowMesh = new THREE.InstancedMesh(shadowGeo, shadowMat, capacity);
    this.shadowMesh.name = 'crowShadows';
    for (const m of [this.birdMesh, this.shadowMesh]) {
      m.count = 0;
      m.frustumCulled = false;
      m.userData.noOcclusion = true;
    }
    this.group.add(this.shadowMesh, this.birdMesh);
    /**
     * 車両・人物の探索（描画側が与えた探索元へ渡す）
     * @param x 中心 X
     * @param y 中心 Y
     * @param r 半径
     * @param out 出力先
     * @returns 見つかれば true
     */
    this.find = (x, y, r, out) => this.source?.findNearest(x, y, r, out) ?? false;
  }

  /**
   * 時間帯の切り替え（時間外で始まれば画面外に、時間に入れば 0〜3 秒で現れる。§9.1）
   * @param active 出る時間か
   */
  private applyActivity(active: boolean): void {
    if (this.wasActive === null && !active) hideCrowFlocks(this.flocks);
    else if (this.wasActive === false && active) wakeCrowFlocks(this.flocks, this.rand);
    this.wasActive = active;
  }

  /**
   * 1 フレーム進めて描画用の行列を書く
   * @param dt 経過時間 [s]
   * @param source 車両・人物の位置
   * @param active 出る時間か（§9.1。午前。省略時は常に出る）
   */
  update(dt: number, source: CrowActorSource, active = true): void {
    this.source = source;
    this.time += dt;
    this.timeUniform.value = this.time;
    this.applyActivity(active);
    source.refresh?.();
    let birds = 0;
    let shadows = 0;
    for (let f = 0; f < this.flocks.length; f++) {
      const flock = this.flocks[f];
      updateCrowFlock(flock, this.roosts, this.find, dt, this.rand, this.scratch, active);
      const roost = this.roosts[flock.roost];
      this.settleIfMoved(f, flock, roost);
      for (const bird of flock.birds) {
        if (!crowBirdPose(flock, bird, roost, this.time, this.pose)) continue;
        this.writeInstance(this.birdMesh, this.birdAnim, birds++, this.pose.x, this.pose.z, this.pose.y, bird.phase);
        if (!this.pose.flying) continue;
        const off = crowShadowOffset(this.pose.heightAboveGround, this.scratch, getLiveSun());
        const sx = this.pose.x + off.x;
        const sy = this.pose.y + off.y;
        this.writeInstance(
          this.shadowMesh,
          this.shadowAnim,
          shadows++,
          sx,
          this.pose.groundZ + SHADOW_LIFT,
          sy,
          bird.phase,
        );
      }
    }
    this.finish(this.birdMesh, this.birdAnim, birds);
    this.finish(this.shadowMesh, this.shadowAnim, shadows);
  }

  /**
   * 群れが別の止まり場に着いていたら、1 羽ずつ足元の面に止まらせる（止まり場が変わったときだけ）
   * @param f 群れの番号
   * @param flock 群れ
   * @param roost 今の止まり場
   */
  private settleIfMoved(f: number, flock: CrowFlock, roost: CrowRoost | undefined): void {
    if (!this.perchAt || !roost || this.settledRoost[f] === flock.roost) return;
    settleCrowFlock(flock, roost, this.perchAt);
    this.settledRoost[f] = flock.roost;
  }

  /**
   * 1 インスタンスを書く
   * @param mesh 対象
   * @param anim 羽ばたきの属性
   * @param i 番号
   * @param x Three.js X
   * @param y Three.js Y（高さ）
   * @param z Three.js Z
   * @param phase 位相
   */
  private writeInstance(
    mesh: THREE.InstancedMesh,
    anim: THREE.InstancedBufferAttribute,
    i: number,
    x: number,
    y: number,
    z: number,
    phase: number,
  ): void {
    this.dummy.position.set(x, y, z);
    // ワールドの向き（X 右・Y 奥）→ Three.js（X 右・Z 奥）の Y 回転
    this.dummy.rotation.set(0, -this.pose.heading, 0);
    this.dummy.updateMatrix();
    mesh.setMatrixAt(i, this.dummy.matrix);
    anim.setXY(i, this.pose.flying ? 1 : 0, phase);
  }

  /**
   * 描く数を確定する
   * @param mesh 対象
   * @param anim 羽ばたきの属性
   * @param count 数
   */
  private finish(mesh: THREE.InstancedMesh, anim: THREE.InstancedBufferAttribute, count: number): void {
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    anim.needsUpdate = true;
  }

  /** 破棄 */
  dispose(): void {
    disposeBirdMeshes(this.birdMesh, this.shadowMesh);
  }
}

/**
 * 鳥の描画のメッシュ（ジオメトリとマテリアル）を破棄する
 * @param meshes メッシュ
 */
export function disposeBirdMeshes(...meshes: THREE.Mesh[]): void {
  for (const m of meshes) {
    m.geometry.dispose();
    (m.material as THREE.Material).dispose();
  }
}
