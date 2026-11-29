import * as THREE from 'three';
import { EXPLOSION_SPECS } from '../game/constants';
import { ExplosionEvent } from '../game/WorldState';
import { RENDER_LAYERS } from './LightingShadowSystem';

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
  | 'water_splash';

interface ParticleSlot {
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
}

/**
 * パーティクルプールバッファ
 *
 * InstancedMesh ベースの固定長リングバッファにより、1種類のブレンディングモードのパーティクル群を管理する。
 * 加算合成と通常アルファ合成で描画ステートを分離し、ゼロ GC で高速描画するため。
 */
class ParticlePoolBuffer {
  readonly mesh: THREE.InstancedMesh;
  readonly posScaleAttr: THREE.InstancedBufferAttribute;
  readonly rotAlphaAttr: THREE.InstancedBufferAttribute;
  readonly uvRectAttr: THREE.InstancedBufferAttribute;
  readonly slots: ParticleSlot[];
  private cursor = 0;
  private activeCount = 0;
  private dummy = new THREE.Object3D();
  private color = new THREE.Color();

  /**
   * プールバッファ初期化
   *
   * 指定インスタンス数分の属性バッファと InstancedMesh を事前確保し、全スロットを非表示で初期化する。
   * 戦闘中の大量エフェクト発生時にメモリ割り当てやシェーダー再コンパイルを起こさないため。
   * @param maxInstances 最大同時インスタンス数
   * @param additive 加算合成を使用するか（false の場合は通常アルファ合成）
   */
  constructor(maxInstances: number, additive: boolean) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const posScale = new Float32Array(maxInstances * 4);
    const rotAlpha = new Float32Array(maxInstances * 4);
    const uvRect = new Float32Array(maxInstances * 4);

    this.posScaleAttr = new THREE.InstancedBufferAttribute(posScale, 4);
    this.rotAlphaAttr = new THREE.InstancedBufferAttribute(rotAlpha, 4);
    this.uvRectAttr = new THREE.InstancedBufferAttribute(uvRect, 4);
    this.posScaleAttr.setUsage(THREE.DynamicDrawUsage);
    this.rotAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.uvRectAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('aPosScale', this.posScaleAttr);
    geo.setAttribute('aRotAlpha', this.rotAlphaAttr);
    geo.setAttribute('aUvRect', this.uvRectAttr);

    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: additive ? 0.92 : 0.78,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, maxInstances);
    this.mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.slots = new Array<ParticleSlot>(maxInstances);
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
   * @param init 初期パラメータ（active と age を除く全フィールド）
   */
  allocate(init: Omit<ParticleSlot, 'active' | 'age'>): void {
    const max = this.slots.length;
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % max;
    const s = this.slots[idx];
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
  }

  /**
   * パーティクルプール更新
   * @param dt 経過時間（秒）
   * @description 全アクティブパーティクルの物理移動・寿命・描画属性を更新する。
   * ゼロGCを維持するため、事前確保した型付き配列とダミー行列を直接書き換える。
   */
  update(dt: number): void {
    let count = 0;
    let dirty = false;
    const psArr = this.posScaleAttr.array as Float32Array;
    const raArr = this.rotAlphaAttr.array as Float32Array;
    const uvArr = this.uvRectAttr.array as Float32Array;

    for (let i = 0; i < this.slots.length; i++) {
      const result = this.updateSlot(this.slots[i], i, dt, psArr, raArr, uvArr);
      if (result === 'active') {
        count++;
        dirty = true;
      } else if (result === 'expired') {
        dirty = true;
      }
    }

    this.activeCount = count;
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
      this.posScaleAttr.needsUpdate = true;
      this.rotAlphaAttr.needsUpdate = true;
      this.uvRectAttr.needsUpdate = true;
    }
  }

  /**
   * 単一パーティクルスロット更新
   * @param s 更新対象スロット
   * @param index スロットインデックス
   * @param dt 経過時間（秒）
   * @param psArr 位置・スケール属性配列
   * @param raArr 回転・アルファ属性配列
   * @param uvArr UV矩形属性配列
   * @returns 更新後の状態（'skip' | 'expired' | 'active'）
   * @description 1つのパーティクルスロットの遅延・寿命・物理積分・インスタンス属性を更新する。
   */
  private updateSlot(
    s: ParticleSlot,
    index: number,
    dt: number,
    psArr: Float32Array,
    raArr: Float32Array,
    uvArr: Float32Array
  ): 'skip' | 'expired' | 'active' {
    if (!s.active) return 'skip';

    if (s.delay > 0) {
      s.delay -= dt;
      return 'skip';
    }

    s.age += dt;
    if (s.age >= s.ttl) {
      s.active = false;
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(index, this.dummy.matrix);
      return 'expired';
    }

    this.stepSlotPhysics(s, dt);
    this.writeSlotAttributes(s, index, psArr, raArr, uvArr);
    return 'active';
  }

  /**
   * パーティクル物理ステップ更新
   * @param s 更新対象スロット
   * @param dt 経過時間（秒）
   * @description 速度積分・重力・地面バウンドおよび回転角を更新する。
   */
  private stepSlotPhysics(s: ParticleSlot, dt: number): void {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    if (s.gravity !== 0) {
      s.vz -= s.gravity * dt;
      if (s.z <= 0) {
        s.z = 0;
        s.vz = Math.abs(s.vz) * s.bounce;
        s.vx *= 0.75;
        s.vy *= 0.75;
      }
    }
    s.rotation += s.spin * dt;
  }

  /**
   * パーティクル描画属性書き込み
   * @param s 対象スロット
   * @param index スロットインデックス
   * @param psArr 位置・スケール属性配列
   * @param raArr 回転・アルファ属性配列
   * @param uvArr UV矩形属性配列
   * @description 経過時間に応じたイージングと透明度を計算し、InstancedMesh と属性配列へ書き込む。
   */
  private writeSlotAttributes(
    s: ParticleSlot,
    index: number,
    psArr: Float32Array,
    raArr: Float32Array,
    uvArr: Float32Array
  ): void {
    const t = Math.min(1, s.age / Math.max(0.001, s.ttl));
    const eased = s.kind === 'blast_ring' ? 1 - Math.pow(1 - t, 3) : t;
    const scale = s.startScale + (s.endScale - s.startScale) * eased;
    const alpha = s.startAlpha * (1 - t);

    this.dummy.position.set(s.x, RENDER_LAYERS.VFX.yOffset + s.z, s.y);
    const tiltX = s.horizontal ? -Math.PI / 2 : -Math.PI / 3;
    this.dummy.rotation.set(tiltX, 0, s.rotation);
    this.dummy.scale.set(scale, scale, 1);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(index, this.dummy.matrix);
    this.mesh.setColorAt(index, this.color.setHex(s.colorHex));

    const base = index * 4;
    psArr[base + 0] = s.x;
    psArr[base + 1] = s.y;
    psArr[base + 2] = s.z;
    psArr[base + 3] = scale;

    raArr[base + 0] = s.rotation;
    raArr[base + 1] = alpha;
    raArr[base + 2] = t;
    raArr[base + 3] = 1;

    uvArr[base + 0] = 0;
    uvArr[base + 1] = 0;
    uvArr[base + 2] = 1;
    uvArr[base + 3] = 1;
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

/**
 * 仕様 4.1節: 2プール分離型 InstancedMesh ゼロGC VFX パーティクルエンジン
 */
export class CombatVfxPool {
  readonly group = new THREE.Group();
  readonly additivePool: ParticlePoolBuffer;
  readonly alphaPool: ParticlePoolBuffer;

  /**
   * 加算合成メッシュ取得
   *
   * 閃光・火花・炎などの加算合成パーティクル用 InstancedMesh を返す。
   * 外部からの描画設定確認やテスト参照を簡潔にするため。
   * @returns 加算合成用 InstancedMesh
   */
  get additiveMesh(): THREE.InstancedMesh {
    return this.additivePool.mesh;
  }

  /**
   * アルファ合成メッシュ取得
   *
   * 煙・破片・水しぶきなどの通常アルファ合成パーティクル用 InstancedMesh を返す。
   * 外部からの描画設定確認やテスト参照を簡潔にするため。
   * @returns アルファ合成用 InstancedMesh
   */
  get alphaMesh(): THREE.InstancedMesh {
    return this.alphaPool.mesh;
  }

  /**
   * VFX プール初期化
   *
   * 加算合成用・通常アルファ合成用の2つのプールバッファを生成し、グループへ登録する。
   * 全エフェクトの描画管理を1つの THREE.Group にまとめるため。
   * @param maxPerPool 各プールの最大パーティクル数
   */
  constructor(maxPerPool = 2048) {
    this.additivePool = new ParticlePoolBuffer(maxPerPool, true);
    this.alphaPool = new ParticlePoolBuffer(maxPerPool, false);
    this.group.add(this.additivePool.mesh, this.alphaPool.mesh);
  }

  /**
   * 爆発エフェクト生成
   *
   * 中心白閃光・爆風リング・火炎・煙・破片を組み合わせた多層爆発エフェクトを生成する。
   * 爆発クラスと半径に応じた迫力ある段階的ビジュアルをゼロ GC で再生するため。
   * @param evt 爆発イベントデータ
   */
  spawnExplosion(evt: ExplosionEvent): void {
    const spec = EXPLOSION_SPECS[evt.explosionClass];
    const rMax = evt.radius || spec.radiusMeters;

    // ① 中心白閃光 (0〜80ms)
    this.additivePool.allocate({
      kind: 'core_flash',
      x: evt.x,
      y: evt.y,
      z: evt.z + 0.3,
      vx: 0,
      vy: 0,
      vz: 0,
      delay: 0,
      ttl: 0.08,
      startScale: 1.8,
      endScale: 3.4,
      rotation: 0,
      spin: 0,
      startAlpha: 1.0,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffffff,
    });

    // ② 衝撃波リング (0〜260ms)
    if (spec.hasRing) {
      this.additivePool.allocate({
        kind: 'blast_ring',
        x: evt.x,
        y: evt.y,
        z: evt.z + 0.05,
        vx: 0,
        vy: 0,
        vz: 0,
        delay: 0,
        ttl: 0.26,
        startScale: 0.6,
        endScale: rMax * 1.4,
        rotation: 0,
        spin: 0,
        startAlpha: 0.85,
        horizontal: true,
        gravity: 0,
        bounce: 0,
        colorHex: 0xfef9c3,
      });
    }

    // ③ 多層火球スプライト群 (20〜480ms)
    this.additivePool.allocate({
      kind: 'fireball',
      x: evt.x,
      y: evt.y,
      z: evt.z + 0.35,
      vx: 0,
      vy: 0,
      vz: 0.8,
      delay: 0.02,
      ttl: 0.44,
      startScale: 1.5,
      endScale: rMax * 0.55,
      rotation: 0,
      spin: 1.2,
      startAlpha: 0.95,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xf97316,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const dist = rMax * 0.22;
      this.additivePool.allocate({
        kind: 'fireball',
        x: evt.x + Math.cos(a) * dist,
        y: evt.y + Math.sin(a) * dist,
        z: evt.z + 0.25,
        vx: Math.cos(a) * 1.5,
        vy: Math.sin(a) * 1.5,
        vz: 1.1,
        delay: 0.02 + i * 0.02,
        ttl: 0.38,
        startScale: 1.0,
        endScale: rMax * 0.38,
        rotation: a,
        spin: -1.5,
        startAlpha: 0.9,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: i % 2 === 0 ? 0xfacc15 : 0xea580c,
      });
    }

    // ④ 黒煙プルーム (120〜1400ms)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: evt.x + Math.cos(a) * 0.9,
        y: evt.y + Math.sin(a) * 0.9,
        z: evt.z + 0.4,
        vx: Math.cos(a) * 1.2 + 0.4,
        vy: Math.sin(a) * 1.2,
        vz: 2.0 + (i % 3) * 0.5,
        delay: 0.12 + (i % 4) * 0.03,
        ttl: 1.1,
        startScale: 1.2,
        endScale: 3.8,
        rotation: a,
        spin: 0.6,
        startAlpha: 0.72,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0x1e293b,
      });
    }

    // ⑤ 飛散破片・火花 (0〜900ms)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spd = 6 + (i % 4) * 2.5;
      this.additivePool.allocate({
        kind: 'spark',
        x: evt.x,
        y: evt.y,
        z: evt.z + 0.3,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 4.5 + (i % 3) * 1.8,
        delay: 0,
        ttl: 0.65,
        startScale: 0.25,
        endScale: 0.08,
        rotation: a,
        spin: 0,
        startAlpha: 1.0,
        horizontal: false,
        gravity: 16,
        bounce: 0.4,
        colorHex: 0xfde047,
      });
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.2;
      const spd = 4.5 + i * 1.2;
      this.alphaPool.allocate({
        kind: 'debris',
        x: evt.x,
        y: evt.y,
        z: evt.z + 0.35,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 6.5,
        delay: 0,
        ttl: 0.85,
        startScale: 0.32,
        endScale: 0.26,
        rotation: a,
        spin: 6.0,
        startAlpha: 0.95,
        horizontal: false,
        gravity: 18,
        bounce: 0.4,
        colorHex: 0x334155,
      });
    }
  }

  /**
   * マズルフラッシュ生成
   *
   * 銃口前方位置に短寿命の発砲閃光パーティクルを配置する。
   * 消音武器の有無に応じてフラッシュの大きさと透明度を切り替えるため。
   * @param x 発射元 X 座標
   * @param y 発射元 Y 座標
   * @param angle 発射角度（ラジアン）
   * @param silenced サイレンサー装備中かどうか
   */
  spawnMuzzleFlash(x: number, y: number, angle: number, silenced = false): void {
    this.additivePool.allocate({
      kind: 'muzzle_flash',
      x: x + Math.cos(angle) * 0.7,
      y: y + Math.sin(angle) * 0.7,
      z: 0.65,
      vx: 0,
      vy: 0,
      vz: 0,
      delay: 0,
      ttl: 0.05,
      startScale: silenced ? 0.28 : 0.75,
      endScale: silenced ? 0.15 : 0.35,
      rotation: angle,
      spin: 0,
      startAlpha: silenced ? 0.25 : 0.95,
      horizontal: true,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfef08a,
    });
  }

  /**
   * 火花・塗装片生成
   *
   * 弾丸着弾や車両衝突時に飛び散る火花と、必要に応じた車体塗装片パーティクルを生成する。
   * 金属衝突と車両ダメージの視覚的フィードバックを強化するため。
   * @param x 発生 X 座標
   * @param y 発生 Y 座標
   * @param vx 初速 X 成分
   * @param vy 初速 Y 成分
   * @param paintHex 車体塗装片の色コード（省略時は塗装片なし）
   */
  spawnSpark(x: number, y: number, vx: number, vy: number, paintHex?: number): void {
    this.additivePool.allocate({
      kind: 'spark',
      x,
      y,
      z: 0.45,
      vx,
      vy,
      vz: 2.2,
      delay: 0,
      ttl: 0.18,
      startScale: 0.35,
      endScale: 0.1,
      rotation: Math.atan2(vy, vx),
      spin: 0,
      startAlpha: 0.95,
      horizontal: false,
      gravity: 14,
      bounce: 0.4,
      colorHex: 0xe0f2fe,
    });
    if (paintHex !== undefined) {
      this.alphaPool.allocate({
        kind: 'debris',
        x,
        y,
        z: 0.35,
        vx: vx * 0.7,
        vy: vy * 0.7,
        vz: 2.5,
        delay: 0,
        ttl: 0.32,
        startScale: 0.16,
        endScale: 0.12,
        rotation: 0,
        spin: 8,
        startAlpha: 0.9,
        horizontal: false,
        gravity: 16,
        bounce: 0.4,
        colorHex: paintHex,
      });
    }
  }

  /**
   * 血しぶきスパーク生成
   *
   * 人物被弾時に進行方向へ飛散する3方向の血しぶきパーティクルを生成する。
   * 銃撃の命中方向とヒット感を視認しやすくするため。
   * @param x 被弾 X 座標
   * @param y 被弾 Y 座標
   * @param dirX 飛散基準 X 方向単位ベクトル
   * @param dirY 飛散基準 Y 方向単位ベクトル
   */
  spawnBloodSpark(x: number, y: number, dirX: number, dirY: number): void {
    for (let k = -1; k <= 1; k++) {
      this.alphaPool.allocate({
        kind: 'blood_spark',
        x,
        y,
        z: 0.5,
        vx: dirX * 4.0 + k * 1.4,
        vy: dirY * 4.0 - k * 1.4,
        vz: 1.8,
        delay: 0,
        ttl: 0.25,
        startScale: 0.28,
        endScale: 0.12,
        rotation: Math.atan2(dirY, dirX),
        spin: 0,
        startAlpha: 0.92,
        horizontal: false,
        gravity: 12,
        bounce: 0.1,
        colorHex: 0xdc2626,
      });
    }
  }

  /**
   * 煙プルーム生成
   *
   * 上昇しながら拡散する白煙または黒煙パーティクルを生成する。
   * 車両の損傷度合いに応じて白煙と黒煙を使い分けるため。
   * @param x 発生 X 座標
   * @param y 発生 Y 座標
   * @param dark 黒煙にする場合は true
   */
  spawnSmoke(x: number, y: number, dark = false): void {
    this.alphaPool.allocate({
      kind: 'smoke_plume',
      x,
      y,
      z: 0.65,
      vx: 0,
      vy: 0,
      vz: 1.4,
      delay: 0,
      ttl: 0.6,
      startScale: 0.45,
      endScale: 1.5,
      rotation: 0,
      spin: 0.8,
      startAlpha: dark ? 0.68 : 0.45,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: dark ? 0x1e293b : 0xe2e8f0,
    });
  }

  /**
   * 炎パフ生成
   *
   * 炎上中の車両や火炎放射向けに短寿命の火炎パーティクルを生成する。
   * 継続的な燃焼状態を視覚的に表現するため。
   * @param x 発生 X 座標
   * @param y 発生 Y 座標
   */
  spawnFirePuff(x: number, y: number): void {
    this.additivePool.allocate({
      kind: 'fire_puff',
      x,
      y,
      z: 0.55,
      vx: 0,
      vy: 0,
      vz: 1.6,
      delay: 0,
      ttl: 0.28,
      startScale: 0.7,
      endScale: 1.2,
      rotation: 0,
      spin: 1.5,
      startAlpha: 0.9,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xf97316,
    });
  }

  /**
   * 放水スプラッシュ生成
   *
   * 消防車の放水ノズルから勢いよく噴射される水しぶきパーティクルを生成する。
   * 消火放水や吹き飛ばし攻撃の軌道を視認可能にするため。
   * @param x 放水元 X 座標
   * @param y 放水元 Y 座標
   * @param angle 放水角度（ラジアン）
   */
  spawnWaterSplash(x: number, y: number, angle: number): void {
    this.alphaPool.allocate({
      kind: 'water_splash',
      x: x + Math.cos(angle) * 2.5,
      y: y + Math.sin(angle) * 2.5,
      z: 0.5,
      vx: Math.cos(angle) * 14,
      vy: Math.sin(angle) * 14,
      vz: 0.4,
      delay: 0,
      ttl: 0.35,
      startScale: 0.4,
      endScale: 1.1,
      rotation: angle,
      spin: 0,
      startAlpha: 0.8,
      horizontal: false,
      gravity: 2,
      bounce: 0,
      colorHex: 0x7dd3fc,
    });
  }

  /**
   * 全 VFX プール更新
   *
   * 加算合成プールと通常アルファ合成プールの両方を経過時間分だけ更新する。
   * 呼び出し側が1回の update() で全エフェクトを進められるようにするため。
   * @param dt 経過時間（秒）
   */
  update(dt: number): void {
    this.additivePool.update(dt);
    this.alphaPool.update(dt);
  }

  /**
   * プール別アクティブ数取得
   *
   * 指定されたブレンディングプールの現在アクティブなパーティクル数を返す。
   * 描画統計やテスト検証のため。
   * @param pool 取得対象プール種別（'additive' または 'alpha'）
   * @returns アクティブパーティクル数
   */
  getActiveCount(pool: 'additive' | 'alpha'): number {
    return pool === 'additive' ? this.additivePool.getActiveCount() : this.alphaPool.getActiveCount();
  }

  /**
   * 指定 VFX 種別アクティブ判定
   *
   * 両プールのいずれかに指定種別のアクティブパーティクルが存在するかを返す。
   * エフェクトの再生状態を外部から簡易判定するため。
   * @param kind 判定対象の VFX 種別
   * @returns 1つ以上アクティブな場合は true
   */
  hasActiveKind(kind: VfxKind): boolean {
    return this.additivePool.hasActiveKind(kind) || this.alphaPool.hasActiveKind(kind);
  }
}
