import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import { createParticleMaterial } from './ParticleMaterial';

export type VfxKind =
  | 'core_flash'
  | 'blast_ring'
  | 'fireball'
  | 'smoke_plume'
  | 'spark'
  | 'debris'
  | 'muzzle_flash'
  | 'blood_spark'
  | 'fire_puff'
  | 'fire_plume'
  | 'water_splash';

const ATLAS_COLS = 8;
const ATLAS_ROWS = 4;

const ATLAS_CELL_MAP: Record<VfxKind, { row: number; col: number; frames: number }> = {
  fire_plume: { row: 0, col: 0, frames: 8 },
  fireball: { row: 1, col: 0, frames: 6 },
  core_flash: { row: 1, col: 6, frames: 1 },
  blast_ring: { row: 1, col: 7, frames: 1 },
  smoke_plume: { row: 2, col: 0, frames: 4 },
  fire_puff: { row: 2, col: 4, frames: 1 },
  muzzle_flash: { row: 2, col: 5, frames: 1 },
  spark: { row: 2, col: 6, frames: 1 },
  blood_spark: { row: 2, col: 7, frames: 1 },
  debris: { row: 3, col: 0, frames: 1 },
  water_splash: { row: 3, col: 1, frames: 1 },
};

/**
 * VFX種別の先頭フレームのアトラス UV 矩形 [u, v, w, h] を返す。
 * 連番フレームの送りは頂点シェーダが寿命進行度（vGpuT）とフレーム数（aRotAlpha.w）から行う。
 * @param kind VFX種別
 * @returns [u, v, w, h] 矩形配列
 */
function getAtlasUvRect(kind: VfxKind): [number, number, number, number] {
  const entry = ATLAS_CELL_MAP[kind];
  const w = 1 / ATLAS_COLS;
  const h = 1 / ATLAS_ROWS;
  const u = entry.col * w;
  const v = 1 - (entry.row + 1) * h;
  return [u, v, w, h];
}

/** 煙の板の印（aGpuExtra.w。0 = その他、1 = 炎柱、2 = 煙） */
const GPU_KIND_FIRE_PLUME = 1;
const GPU_KIND_SMOKE = 2;

/**
 * GPU に渡す板の種類の印
 * @param kind VFX種別
 * @returns 0 = その他、1 = 炎柱、2 = 煙
 */
function gpuKindFlag(kind: VfxKind): number {
  if (kind === 'fire_plume') return GPU_KIND_FIRE_PLUME;
  return kind === 'smoke_plume' ? GPU_KIND_SMOKE : 0;
}

/**
 * VFX の高さの基準（地面標高）を共有する文脈。
 * 渋谷など路面が高さ0でないマップでも、粒子を路面から出して路面で跳ねさせるため。
 */
export interface VfxHeightContext {
  /** 地点の地面標高を返す関数（未設定なら 0） */
  at: ((x: number, y: number) => number) | null;
  /** 設定中は at の代わりにこの標高を使う（車両由来の粒子は車両の高さを基準にする） */
  override: number | null;
}

/**
 * 粒子の基準標高を求める
 * @param ctx 高さ文脈
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 基準標高（m）
 */
export function resolveVfxBaseHeight(ctx: VfxHeightContext, x: number, y: number): number {
  if (ctx.override !== null) return ctx.override;
  return ctx.at ? ctx.at(x, y) : 0;
}

/** プール内で再利用する粒子の生成条件と経過状態。 */
export interface ParticleSlot {
  active: boolean;
  kind: VfxKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  delay: number;
  age: number;
  ttl: number;
  startScale: number;
  endScale: number;
  rotation: number;
  spin: number;
  startAlpha: number;
  horizontal: boolean;
  gravity: number;
  bounce: number;
  colorHex: number;
  /** 基準標高（床）。z はここからの相対高さ */
  groundY: number;
}

/**
 * パーティクルプールバッファ
 *
 * InstancedMesh ベースの固定長リングバッファにより、1種類のブレンディングモードのパーティクル群を管理する。
 * 加算合成と通常アルファ合成で描画ステートを分離し、ゼロ GC で高速描画するため。
 */
export class ParticlePoolBuffer {
  readonly mesh: THREE.InstancedMesh;
  readonly material: THREE.MeshBasicMaterial;
  readonly posScaleAttr: THREE.InstancedBufferAttribute;
  readonly rotAlphaAttr: THREE.InstancedBufferAttribute;
  readonly uvRectAttr: THREE.InstancedBufferAttribute;
  readonly velGravAttr: THREE.InstancedBufferAttribute;
  readonly timingAttr: THREE.InstancedBufferAttribute;
  readonly gpuExtraAttr: THREE.InstancedBufferAttribute;
  readonly slots: ParticleSlot[];
  private cursor = 0;
  /** 使用中（遅延待ちを含む）のスロット番号。前から liveCount 件が有効 */
  private readonly liveSlots: Int32Array;
  private liveCount = 0;
  private activeCount = 0;
  private gpuTime = 0;
  /** GPU に渡した開始時刻と寿命から求めた表示終了時刻の上限。 */
  private gpuEndTime = 0;
  private readonly timeUniform = { value: 0 };
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();

  /**
   * プールバッファ初期化
   *
   * 指定インスタンス数分の属性バッファと InstancedMesh を事前確保し、全スロットを非表示で初期化する。
   * 戦闘中の大量エフェクト発生時にメモリ割り当てやシェーダー再コンパイルを起こさないため。
   * @param maxInstances 最大同時インスタンス数
   * @param additive 加算合成を使用するか（false の場合は通常アルファ合成）
   * @param heightCtx 粒子の基準標高（地面標高）の文脈。2 つのプールで共有する
   */
  constructor(
    maxInstances: number,
    additive: boolean,
    private readonly heightCtx: VfxHeightContext = { at: null, override: null },
  ) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const posScale = new Float32Array(maxInstances * 4);
    const rotAlpha = new Float32Array(maxInstances * 4);
    const uvRect = new Float32Array(maxInstances * 4);

    this.posScaleAttr = new THREE.InstancedBufferAttribute(posScale, 4);
    this.rotAlphaAttr = new THREE.InstancedBufferAttribute(rotAlpha, 4);
    this.uvRectAttr = new THREE.InstancedBufferAttribute(uvRect, 4);
    this.velGravAttr = new THREE.InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
    this.timingAttr = new THREE.InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
    this.gpuExtraAttr = new THREE.InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
    this.posScaleAttr.setUsage(THREE.DynamicDrawUsage);
    this.rotAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.uvRectAttr.setUsage(THREE.DynamicDrawUsage);
    this.velGravAttr.setUsage(THREE.DynamicDrawUsage);
    this.timingAttr.setUsage(THREE.DynamicDrawUsage);
    this.gpuExtraAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('aPosScale', this.posScaleAttr);
    geo.setAttribute('aRotAlpha', this.rotAlphaAttr);
    geo.setAttribute('aUvRect', this.uvRectAttr);
    geo.setAttribute('aVelGrav', this.velGravAttr);
    geo.setAttribute('aTiming', this.timingAttr);
    geo.setAttribute('aGpuExtra', this.gpuExtraAttr);

    const mat = createParticleMaterial(additive, this.timeUniform);
    this.material = mat;

    this.mesh = new THREE.InstancedMesh(geo, mat, maxInstances);
    this.mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;

    this.slots = new Array<ParticleSlot>(maxInstances);
    this.liveSlots = new Int32Array(maxInstances);
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < maxInstances; i++) {
      this.slots[i] = {
        active: false,
        kind: 'spark',
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        delay: 0,
        age: 0,
        ttl: 0.1,
        startScale: 1,
        endScale: 1,
        rotation: 0,
        spin: 0,
        startAlpha: 1,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xffffff,
        groundY: 0,
      };
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.color.setHex(0xffffff));
    }
  }

  /**
   * パーティクルスロット割当
   *
   * リングバッファの次カーソル位置のスロットを上書き再利用して新規パーティクルを有効化する。
   * オブジェクト生成・破棄を完全に排除した O(1) 割り当てを実現するため。
   * @param init 初期パラメータ（active・age・groundY は割り当て時に決定）
   */
  allocate(init: Omit<ParticleSlot, 'active' | 'age' | 'groundY'>): void {
    const max = this.slots.length;
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % max;
    const s = this.slots[idx];
    if (!s.active) this.liveSlots[this.liveCount++] = idx;
    s.active = true;
    s.kind = init.kind;
    s.x = init.x;
    s.y = init.y;
    s.z = init.z;
    s.vx = init.vx;
    s.vy = init.vy;
    s.vz = init.vz;
    s.delay = init.delay;
    s.age = 0;
    s.ttl = init.ttl;
    s.startScale = init.startScale;
    s.endScale = init.endScale;
    s.rotation = init.rotation;
    s.spin = init.spin;
    s.startAlpha = init.startAlpha;
    s.horizontal = init.horizontal;
    s.gravity = init.gravity;
    s.bounce = init.bounce;
    s.colorHex = init.colorHex;
    s.groundY = resolveVfxBaseHeight(this.heightCtx, init.x, init.y);
    this.writeGpuSpawnAttributes(s, idx);
  }

  /**
   * GPU 駆動パーティクルの初期属性をスポーン時に 1 回だけ書き込む
   * @param s スロット
   * @param index スロットインデックス
   */
  private writeGpuSpawnAttributes(s: ParticleSlot, index: number): void {
    const base = index * 4;
    this.dummy.position.set(s.x, s.groundY + RENDER_LAYERS.VFX.yOffset + s.z, s.y);
    this.dummy.rotation.set(s.horizontal ? -Math.PI / 2 : -Math.PI / 3, 0, s.rotation);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(index, this.dummy.matrix);
    this.mesh.setColorAt(index, this.color.setHex(s.colorHex));
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    const vgArr = this.velGravAttr.array as Float32Array;
    vgArr[base + 0] = s.vx;
    vgArr[base + 1] = s.vz;
    vgArr[base + 2] = s.vy;
    vgArr[base + 3] = s.gravity;
    this.velGravAttr.needsUpdate = true;

    const tArr = this.timingAttr.array as Float32Array;
    tArr[base + 0] = this.gpuTime + s.delay;
    tArr[base + 1] = Math.max(0.001, s.ttl);
    tArr[base + 2] = s.startScale;
    tArr[base + 3] = s.endScale;
    // update より後の発生にも対応し、遅延粒子を含めて描画を再開する。
    this.mesh.visible = true;
    this.gpuEndTime = Math.max(this.gpuEndTime, tArr[base] + tArr[base + 1]);
    this.timingAttr.needsUpdate = true;

    const exArr = this.gpuExtraAttr.array as Float32Array;
    exArr[base + 0] = s.spin;
    exArr[base + 1] = s.startAlpha;
    exArr[base + 2] = (s.kind === 'blast_ring' ? 10 : 0) + Math.min(9.9, s.bounce);
    exArr[base + 3] = gpuKindFlag(s.kind);
    this.gpuExtraAttr.needsUpdate = true;

    const raArr = this.rotAlphaAttr.array as Float32Array;
    raArr[base + 3] = ATLAS_CELL_MAP[s.kind].frames;
    this.rotAlphaAttr.needsUpdate = true;

    const psArr = this.posScaleAttr.array as Float32Array;
    psArr[base + 0] = s.x;
    psArr[base + 1] = s.y;
    // z 成分は床の標高（GPU のバウンド判定に使う）
    psArr[base + 2] = s.groundY;
    psArr[base + 3] = Math.max(s.startScale, s.endScale);
    this.posScaleAttr.needsUpdate = true;

    const [u, v, w, h] = getAtlasUvRect(s.kind);
    const uvArr = this.uvRectAttr.array as Float32Array;
    uvArr[base + 0] = u;
    uvArr[base + 1] = v;
    uvArr[base + 2] = w;
    uvArr[base + 3] = h;
    this.uvRectAttr.needsUpdate = true;
  }

  /**
   * パーティクルプール更新
   * @param dt 経過時間（秒）
   * @remarks 全粒子は GPU 駆動（位置・拡縮・透明度・バウンドは頂点シェーダが uTime から求める）。
   * CPU 側は uTime を進め、遅延と寿命を数えてアクティブ数を更新するだけ。
   * 使用中のスロットだけを調べ、寿命が尽きた番号は一覧から詰めて除く。
   */
  update(dt: number): void {
    this.gpuTime += dt;
    this.timeUniform.value = this.gpuTime;
    let count = 0;
    let kept = 0;
    for (let i = 0; i < this.liveCount; i++) {
      const index = this.liveSlots[i];
      const slot = this.slots[index];
      if (this.updateSlot(slot, dt)) count++;
      if (slot.active) this.liveSlots[kept++] = index;
    }
    this.liveCount = kept;
    this.activeCount = count;
    // CPU の寿命が先に尽きても、単精度のシェーダー時刻で表示中なら描画を続ける。
    if (kept === 0 && Math.fround(this.gpuTime) >= this.gpuEndTime) this.mesh.visible = false;
  }

  /**
   * 単一パーティクルスロットの遅延・寿命を進める
   * @param s 更新対象スロット
   * @param dt 経過時間（秒）
   * @returns 遅延が明けて寿命内（表示中）なら true
   */
  private updateSlot(s: ParticleSlot, dt: number): boolean {
    if (s.delay > 0) {
      s.delay -= dt;
      return false;
    }

    s.age += dt;
    if (s.age >= s.ttl) {
      s.active = false;
      return false;
    }
    return true;
  }

  /**
   * 煙のノイズ溶解と片側からの光を有効・無効にする（define の切り替え。最初の描画より前に呼ぶ）
   * @param enabled 有効にするか
   */
  setSmokeShading(enabled: boolean): void {
    if (!this.material.defines) this.material.defines = {};
    const defines = this.material.defines;
    const current = 'SMOKE_SHADING' in defines;
    if (enabled === current) return;
    if (enabled) defines.SMOKE_SHADING = '';
    else delete defines.SMOKE_SHADING;
    this.material.needsUpdate = true;
  }

  /**
   * プールマテリアルへ VFX テクスチャアトラスを適用する。
   * @param tex VFX テクスチャアトラス
   */
  setTexture(tex: THREE.Texture | undefined): void {
    const mat = this.mesh.material as THREE.MeshBasicMaterial;
    const next = tex ?? null;
    if (mat.map !== next) {
      mat.map = next;
      mat.needsUpdate = true;
    }
  }

  /**
   * アクティブパーティクル数取得
   *
   * 直近の update() でアクティブと判定されたパーティクル数を返す。
   * パフォーマンス監視やテストでのエフェクト発生検証に利用するため。
   * @returns アクティブなパーティクル数
   */
  getActiveCount(): number {
    return this.activeCount;
  }

  /**
   * 指定種別アクティブ判定
   *
   * プール内に指定された VFX 種別のアクティブパーティクルが存在するかを判定する。
   * 特定エフェクトの発生有無をテストや制御ロジックから確認するため。
   * @param kind 判定対象の VFX 種別
   * @returns 1つ以上アクティブな場合は true
   */
  hasActiveKind(kind: VfxKind): boolean {
    for (let i = 0; i < this.slots.length; i++) {
      if (this.slots[i].active && this.slots[i].kind === kind) return true;
    }
    return false;
  }
}
