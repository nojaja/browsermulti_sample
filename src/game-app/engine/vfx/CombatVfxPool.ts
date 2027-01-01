import * as THREE from 'three';
import { crashDebrisCount, debrisScatter, debrisSpeedFactor } from '../../../domain/vfx/collisionDebris';
import { CRASH_SPARK_SPREAD, crashSparkCount, crashSparkSpeed } from '../../../domain/vfx/vehicleDamageVfx';
import { EXPLOSION_SPECS } from '../../game/constants';
import type { ExplosionEvent } from '../../game/WorldTypes';
import { ParticlePoolBuffer, resolveVfxBaseHeight, type VfxHeightContext, type VfxKind } from './ParticlePoolBuffer';

export {
  ParticlePoolBuffer,
  resolveVfxBaseHeight,
  type ParticleSlot,
  type VfxHeightContext,
  type VfxKind,
} from './ParticlePoolBuffer';

/** 破片の飛ぶ向きの書き込み先（毎回のアロケーションを避ける） */
const debrisDir = { x: 0, y: 0 };

const EXPLOSION_FIREBALL_COUNTS: Record<ExplosionEvent['explosionClass'], number> = {
  EXPLODE_SMALL: 4,
  EXPLODE_NORMAL: 8,
  EXPLODE_LARGE: 12,
  EXPLODE_NO_RING: 6,
};

const EXPLOSION_SPARK_COUNTS: Record<ExplosionEvent['explosionClass'], number> = {
  EXPLODE_SMALL: 14,
  EXPLODE_NORMAL: 26,
  EXPLODE_LARGE: 36,
  EXPLODE_NO_RING: 16,
};

const EXPLOSION_DEBRIS_COUNTS: Record<ExplosionEvent['explosionClass'], number> = {
  EXPLODE_SMALL: 5,
  EXPLODE_NORMAL: 9,
  EXPLODE_LARGE: 12,
  EXPLODE_NO_RING: 6,
};

/**
 * 仕様 4.1節: 2プール分離型 InstancedMesh ゼロGC VFX パーティクルエンジン
 */
export class CombatVfxPool {
  readonly group = new THREE.Group();
  readonly additivePool: ParticlePoolBuffer;
  readonly alphaPool: ParticlePoolBuffer;
  /** 両プールで共有する高さの基準 */
  private readonly heightCtx: VfxHeightContext = { at: null, override: null };
  /** 生成中の爆発の、地面からの高さ */
  private explosionZ = 0;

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
    this.additivePool = new ParticlePoolBuffer(maxPerPool, true, this.heightCtx);
    this.alphaPool = new ParticlePoolBuffer(maxPerPool, false, this.heightCtx);
    this.group.add(this.additivePool.mesh, this.alphaPool.mesh);
  }

  /**
   * 地面標高の取得元を設定する（渋谷など路面が高さ0でないマップ用）
   * @param fn 地点の地面標高を返す関数。null で常に 0
   */
  setGroundHeightSource(fn: ((x: number, y: number) => number) | null): void {
    this.heightCtx.at = fn;
  }

  /**
   * 以後の生成で使う基準標高を固定する（車両由来の粒子を車両の高さから出すため）
   * @param z 基準標高（m）。null で地面標高に戻す
   */
  setSpawnBaseHeight(z: number | null): void {
    this.heightCtx.override = z;
  }

  /**
   * 爆発の高さを地面からの相対値にする（イベントの z は絶対標高、地面より下は地面に揃える）
   * @param evt 爆発イベント
   */
  private beginExplosion(evt: ExplosionEvent): void {
    const ground = resolveVfxBaseHeight(this.heightCtx, evt.x, evt.y);
    this.explosionZ = Math.max(0, evt.z - ground);
  }

  /**
   * 爆発エフェクト生成
   *
   * 中心白閃光・爆風リング・火炎・煙・破片を組み合わせた多層爆発エフェクトを生成する。
   * 爆発クラスと半径に応じた迫力ある段階的ビジュアルをゼロ GC で再生するため。
   * @param evt 爆発イベントデータ
   */
  spawnExplosion(evt: ExplosionEvent): void {
    this.beginExplosion(evt);
    const spec = EXPLOSION_SPECS[evt.explosionClass];
    const rMax = Math.max(evt.radius || 0, spec.radiusMeters * 0.8);

    // ① 中心白閃光 (0〜120ms, 2倍派手化)
    this.additivePool.allocate({
      kind: 'core_flash',
      x: evt.x,
      y: evt.y,
      z: this.explosionZ + 0.3,
      vx: 0,
      vy: 0,
      vz: 0,
      delay: 0,
      ttl: 0.12,
      startScale: 4.0,
      endScale: Math.max(6.8, rMax * 0.98),
      rotation: 0,
      spin: 0,
      startAlpha: 1.0,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfffbeb,
    });

    // ② 衝撃波リング (0〜320ms, 2倍派手化)
    if (spec.hasRing) {
      this.additivePool.allocate({
        kind: 'blast_ring',
        x: evt.x,
        y: evt.y,
        z: this.explosionZ + 0.05,
        vx: 0,
        vy: 0,
        vz: 0,
        delay: 0,
        ttl: 0.32,
        startScale: 1.2,
        endScale: rMax * 2.2,
        rotation: 0,
        spin: 0,
        startAlpha: 0.98,
        horizontal: true,
        gravity: 0,
        bounce: 0,
        colorHex: 0xfef9c3,
      });
    }

    // ③ 多層火球スプライト群 (20〜580ms)
    this.spawnExplosionFireballs(evt, rMax);

    // ④ 黒煙プルーム (120〜1500ms, 2倍派手化)
    this.spawnExplosionSmokePlumes(evt);

    // ⑤ 飛散破片・火花 (0〜950ms)
    this.spawnExplosionSparksAndDebris(evt);
  }

  /**
   * 爆発の二次エフェクト（黒煙プルーム・飛散破片・バウンス火花）を生成する。
   *
   * プロシージャルGLSL爆発VFX（火球・衝撃波・GPU火花・照り返し）と併用し、
   * 物理バウンスする破片と黒煙プルームのみをプールから発行するため。
   * @param evt 爆発イベントデータ
   */
  spawnExplosionSecondary(evt: ExplosionEvent): void {
    this.beginExplosion(evt);
    this.spawnExplosionSmokePlumes(evt);
    this.spawnExplosionDebris(evt);
    // 地面バウンス表現用の少数の物理火花を補助発行する
    const bounceSparks = Math.min(6, EXPLOSION_SPARK_COUNTS[evt.explosionClass]);
    this.spawnExplosionSparks(evt, bounceSparks);
  }

  /**
   * 爆発の黒煙プルーム群を生成する。
   * @param evt 爆発イベントデータ
   */
  private spawnExplosionSmokePlumes(evt: ExplosionEvent): void {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: evt.x + Math.cos(a) * 1.4,
        y: evt.y + Math.sin(a) * 1.4,
        z: this.explosionZ + 0.45,
        vx: Math.cos(a) * 1.8 + 0.4,
        vy: Math.sin(a) * 1.8,
        vz: 2.6 + (i % 3) * 0.6,
        delay: 0.12 + (i % 4) * 0.03,
        ttl: 1.4,
        startScale: 2.2,
        endScale: 6.8,
        rotation: a,
        spin: 0.6,
        startAlpha: 0.8,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0x1e293b,
      });
    }
  }

  /**
   * 爆発の多層火球スプライト群を生成する（2倍派手化）。
   * @param evt 爆発イベントデータ
   * @param rMax 最大爆風半径
   */
  private spawnExplosionFireballs(evt: ExplosionEvent, rMax: number): void {
    this.additivePool.allocate({
      kind: 'fireball',
      x: evt.x,
      y: evt.y,
      z: this.explosionZ + 0.45,
      vx: 0,
      vy: 0,
      vz: 1.1,
      delay: 0.015,
      ttl: 0.56,
      startScale: 3.6,
      endScale: Math.max(6.4, rMax * 1.15),
      rotation: 0,
      spin: 1.2,
      startAlpha: 1.0,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfef08a,
    });
    const subFireballCount = EXPLOSION_FIREBALL_COUNTS[evt.explosionClass];
    for (let i = 0; i < subFireballCount; i++) {
      const a = (i / subFireballCount) * Math.PI * 2 + 0.3;
      const dist = rMax * (i % 2 === 0 ? 0.24 : 0.36);
      this.additivePool.allocate({
        kind: 'fireball',
        x: evt.x + Math.cos(a) * dist,
        y: evt.y + Math.sin(a) * dist,
        z: this.explosionZ + 0.3 + (i % 2) * 0.25,
        vx: Math.cos(a) * 2.4,
        vy: Math.sin(a) * 2.4,
        vz: 1.5 + (i % 3) * 0.35,
        delay: 0.015 + i * 0.012,
        ttl: 0.48,
        startScale: 2.4,
        endScale: Math.max(4.4, rMax * 0.85),
        rotation: a,
        spin: i % 2 === 0 ? 1.5 : -1.6,
        startAlpha: 0.98,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: i % 2 === 0 ? 0xfacc15 : 0xf97316,
      });
    }
  }

  /**
   * 爆発の飛散火花と金属破片を生成する（2倍派手化）。
   * @param evt 爆発イベントデータ
   */
  private spawnExplosionSparksAndDebris(evt: ExplosionEvent): void {
    this.spawnExplosionSparks(evt, EXPLOSION_SPARK_COUNTS[evt.explosionClass]);
    this.spawnExplosionDebris(evt);
  }

  /**
   * 爆発の飛散火花を生成する。
   * @param evt 爆発イベントデータ
   * @param sparkCount 生成数
   */
  private spawnExplosionSparks(evt: ExplosionEvent, sparkCount: number): void {
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2;
      const spd = 7.5 + (i % 4) * 3.0;
      this.additivePool.allocate({
        kind: 'spark',
        x: evt.x,
        y: evt.y,
        z: this.explosionZ + 0.35,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 5.5 + (i % 3) * 2.0,
        delay: 0,
        ttl: 0.78,
        startScale: 0.58,
        endScale: 0.16,
        rotation: a,
        spin: 0,
        startAlpha: 1.0,
        horizontal: false,
        gravity: 16,
        bounce: 0.4,
        colorHex: i % 2 === 0 ? 0xfde047 : 0xfb923c,
      });
    }
  }

  /**
   * 爆発の金属破片を生成する。
   * @param evt 爆発イベントデータ
   */
  private spawnExplosionDebris(evt: ExplosionEvent): void {
    const debrisCount = EXPLOSION_DEBRIS_COUNTS[evt.explosionClass];
    for (let i = 0; i < debrisCount; i++) {
      const a = (i / debrisCount) * Math.PI * 2 + 0.2;
      const spd = 5.5 + (i % 4) * 1.4;
      this.alphaPool.allocate({
        kind: 'debris',
        x: evt.x,
        y: evt.y,
        z: this.explosionZ + 0.4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 7.2,
        delay: 0,
        ttl: 0.95,
        startScale: 0.56,
        endScale: 0.42,
        rotation: a,
        spin: 6.5,
        startAlpha: 0.98,
        horizontal: false,
        gravity: 18,
        bounce: 0.4,
        colorHex: 0x334155,
      });
    }
  }

  /**
   * 素手パンチスイング衝撃エフェクト生成
   * @param x 攻撃者 X 座標
   * @param y 攻撃者 Y 座標
   * @param angle パンチ方向（ラジアン）
   */
  spawnPunchSwing(x: number, y: number, angle: number): void {
    this.additivePool.allocate({
      kind: 'spark',
      x: x + Math.cos(angle) * 0.75,
      y: y + Math.sin(angle) * 0.75,
      z: 0.65,
      vx: Math.cos(angle) * 2.5,
      vy: Math.sin(angle) * 2.5,
      vz: 0,
      delay: 0,
      ttl: 0.14,
      startScale: 0.55,
      endScale: 0.12,
      rotation: angle,
      spin: 0,
      startAlpha: 0.85,
      horizontal: true,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfef9c3,
    });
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
   * @param scaleMultiplier フラッシュサイズ倍率
   * @param height 地面からの高さ [m]
   */
  spawnMuzzleFlash(x: number, y: number, angle: number, silenced = false, scaleMultiplier = 1.0, height = 0.65): void {
    this.additivePool.allocate({
      kind: 'muzzle_flash',
      x: x + Math.cos(angle) * 0.7,
      y: y + Math.sin(angle) * 0.7,
      z: height,
      vx: 0,
      vy: 0,
      vz: 0,
      delay: 0,
      ttl: 0.055,
      startScale: (silenced ? 0.28 : 0.75) * scaleMultiplier,
      endScale: (silenced ? 0.15 : 0.35) * scaleMultiplier,
      rotation: angle,
      spin: 0,
      startAlpha: silenced ? 0.25 : 0.95,
      horizontal: true,
      gravity: 0,
      bounce: 0,
      colorHex: scaleMultiplier > 1.2 ? 0xfb923c : 0xfef08a,
    });
  }

  /**
   * ロケットランチャー後方バックブラスト煙生成
   * @param x 発射元 X 座標
   * @param y 発射元 Y 座標
   * @param angle 発射角度（ラジアン）
   */
  spawnRocketBackblast(x: number, y: number, angle: number): void {
    const backAngle = angle + Math.PI;
    for (let i = -2; i <= 2; i++) {
      const spreadAngle = backAngle + i * 0.22;
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: x + Math.cos(backAngle) * 0.65,
        y: y + Math.sin(backAngle) * 0.65,
        z: 0.72,
        vx: Math.cos(spreadAngle) * (4.2 + Math.abs(i) * 0.6),
        vy: Math.sin(spreadAngle) * (4.2 + Math.abs(i) * 0.6),
        vz: 1.1,
        delay: 0,
        ttl: 0.62,
        startScale: 0.75,
        endScale: 2.5,
        rotation: spreadAngle,
        spin: i * 1.4,
        startAlpha: 0.85,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xe2e8f0,
      });
    }
    this.additivePool.allocate({
      kind: 'core_flash',
      x: x + Math.cos(backAngle) * 0.5,
      y: y + Math.sin(backAngle) * 0.5,
      z: 0.75,
      vx: Math.cos(backAngle) * 1.5,
      vy: Math.sin(backAngle) * 1.5,
      vz: 0.2,
      delay: 0,
      ttl: 0.14,
      startScale: 1.35,
      endScale: 2.2,
      rotation: backAngle,
      spin: 0,
      startAlpha: 0.95,
      horizontal: true,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfef08a,
    });
    for (let i = -2; i <= 2; i++) {
      const sparkAngle = backAngle + i * 0.16;
      this.additivePool.allocate({
        kind: 'spark',
        x: x + Math.cos(backAngle) * 0.45,
        y: y + Math.sin(backAngle) * 0.45,
        z: 0.7,
        vx: Math.cos(sparkAngle) * (6.5 + Math.abs(i) * 0.8),
        vy: Math.sin(sparkAngle) * (6.5 + Math.abs(i) * 0.8),
        vz: 0.7,
        delay: 0,
        ttl: 0.22,
        startScale: 0.62,
        endScale: 0.16,
        rotation: sparkAngle,
        spin: 0,
        startAlpha: 1.0,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: i === 0 ? 0xfef08a : 0xf97316,
      });
    }
  }

  /**
   * ロケット弾飛翔中の煙トレイル・尾部火花生成
   * @param x ロケット現在 X 座標
   * @param y ロケット現在 Y 座標
   * @param z ロケット現在 Z 高度
   * @param vx ロケット X 速度
   * @param vy ロケット Y 速度
   */
  spawnRocketTrail(x: number, y: number, z: number, vx: number, vy: number): void {
    const speed = Math.hypot(vx, vy) || 1;
    const dirX = vx / speed;
    const dirY = vy / speed;
    const tailX = x - dirX * 0.35;
    const tailY = y - dirY * 0.35;
    this.alphaPool.allocate({
      kind: 'smoke_plume',
      x: tailX,
      y: tailY,
      z,
      vx: -dirX * 1.2 + (Math.random() - 0.5) * 0.5,
      vy: -dirY * 1.2 + (Math.random() - 0.5) * 0.5,
      vz: 0.45,
      delay: 0,
      ttl: 0.38,
      startScale: 0.35,
      endScale: 1.15,
      rotation: Math.random() * Math.PI * 2,
      spin: 1.4,
      startAlpha: 0.68,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xe2e8f0,
    });
    this.additivePool.allocate({
      kind: 'spark',
      x: tailX,
      y: tailY,
      z,
      vx: -dirX * 2.5,
      vy: -dirY * 2.5,
      vz: 0,
      delay: 0,
      ttl: 0.08,
      startScale: 0.28,
      endScale: 0.08,
      rotation: Math.atan2(dirY, dirX),
      spin: 0,
      startAlpha: 0.95,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xf97316,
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
   * 衝突の強さに応じた数の火花を衝突箇所に散らす（visual_update_daytime_tokyo_spec §8.4）
   * @param x 衝突 X 座標
   * @param y 衝突 Y 座標
   * @param dirX 飛ばす向き X（長さは問わない。0 なら全方向）
   * @param dirY 飛ばす向き Y
   * @param impact 衝突速度 [m/秒]
   * @param paintHex 車体塗装片の色（省略時は塗装片なし）
   * @returns 散らした火花の数
   */
  spawnImpactSparks(x: number, y: number, dirX: number, dirY: number, impact: number, paintHex?: number): number {
    const count = crashSparkCount(impact);
    const hasDir = dirX !== 0 || dirY !== 0;
    const base = hasDir ? Math.atan2(dirY, dirX) : 0;
    const spread = hasDir ? CRASH_SPARK_SPREAD : Math.PI;
    for (let i = 0; i < count; i++) {
      const ang = base + (Math.random() * 2 - 1) * spread;
      const speed = crashSparkSpeed(impact, Math.random());
      this.additivePool.allocate({
        kind: 'spark',
        x,
        y,
        z: 0.3 + Math.random() * 0.4,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        vz: 1.5 + Math.random() * 3,
        delay: 0,
        ttl: 0.3 + Math.random() * 0.3,
        startScale: 0.5 + Math.random() * 0.3,
        endScale: 0.12,
        rotation: ang,
        spin: 0,
        startAlpha: 1,
        horizontal: false,
        gravity: 14,
        bounce: 0.4,
        colorHex: i % 3 === 0 ? 0xfff3c4 : 0xffa53d,
      });
    }
    if (count > 0 && paintHex !== undefined) this.spawnSpark(x, y, dirX * 0.3, dirY * 0.3, paintHex);
    return count;
  }

  /**
   * 耐久度の低い車両のタイヤ付近から擦れた火花を 1 つ出す（visual_update_daytime_tokyo_spec §8.4）
   * 車体に隠れないよう、車体の側面の外側から外向き（nx, ny）に飛ばす。
   * @param x 出す X 座標（車体の側面の外側）
   * @param y 出す Y 座標
   * @param vx 車両の速度 X
   * @param vy 車両の速度 Y
   * @param nx 外向き X（単位ベクトル）
   * @param ny 外向き Y
   */
  spawnTireSpark(x: number, y: number, vx: number, vy: number, nx: number, ny: number): void {
    const ang = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.6;
    const side = 1.5 + Math.random() * 2;
    this.additivePool.allocate({
      kind: 'spark',
      x,
      y,
      z: 0.12,
      vx: -vx * 0.25 + Math.cos(ang) * side,
      vy: -vy * 0.25 + Math.sin(ang) * side,
      vz: 1 + Math.random() * 1.6,
      delay: 0,
      ttl: 0.22 + Math.random() * 0.18,
      startScale: 0.42 + Math.random() * 0.2,
      endScale: 0.1,
      rotation: ang,
      spin: 0,
      startAlpha: 1,
      horizontal: false,
      gravity: 12,
      bounce: 0.35,
      colorHex: 0xffb347,
    });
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
    // 明るい昼の路面でも見えるよう、濃い灰色で大きく長く立ち上らせる（§8.4）。
    // 不透明度は寿命に比例して下がるため、初期値を 1 より大きくして寿命の半ばまで濃さを保つ
    this.alphaPool.allocate({
      kind: 'smoke_plume',
      x,
      y,
      z: 1.2,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      vz: 1.5,
      delay: 0,
      ttl: 1.6,
      startScale: 0.9,
      endScale: 2.8,
      rotation: Math.random() * Math.PI * 2,
      spin: 0.8,
      startAlpha: dark ? 2 : 1.7,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: dark ? 0x1f1f23 : 0x5f646b,
    });
  }

  /**
   * 倒れ込みの砂ぼこり生成
   *
   * 引きずり出された人が地面に倒れた位置へ、低く広がる短い砂ぼこりを出す（player_controls.md §5.5）。
   * @param x 発生 X 座標
   * @param y 発生 Y 座標
   */
  spawnLandingDust(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const dir = (i / 6) * Math.PI * 2;
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x,
        y,
        z: 0.15,
        vx: Math.cos(dir) * 1.6,
        vy: Math.sin(dir) * 1.6,
        vz: 0.2,
        delay: 0,
        ttl: 0.35,
        startScale: 0.25,
        endScale: 0.7,
        rotation: dir,
        spin: 0.6,
        startAlpha: 0.6,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xb8ab94,
      });
    }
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
      startScale: 0.75,
      endScale: 1.25,
      rotation: 0,
      spin: 1.5,
      startAlpha: 0.92,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffffff,
    });
  }

  /**
   * 車両炎上多層エフェクト生成
   *
   * 参考動画のように、ボンネットから白〜黄の高輝度コアと立ち昇る大型8フレーム炎柱、
   * 随伴黒煙・火の粉を複合生成し、車両速度に応じた後流ドリフトを付与する。
   * @param x ボンネット X 座標
   * @param y ボンネット Y 座標
   * @param vx 車両 X 速度
   * @param vy 車両 Y 速度
   * @param emitSmoke 随伴黒煙を同時発生させる場合は true
   */
  spawnVehicleFire(x: number, y: number, vx = 0, vy = 0, emitSmoke = false): void {
    const jitterX = (Math.random() - 0.5) * 0.45;
    const jitterY = (Math.random() - 0.5) * 0.45;

    // 1. ボンネット直上の高輝度コア炎（2倍ボリューム）
    this.additivePool.allocate({
      kind: 'fire_puff',
      x: x + jitterX * 0.4,
      y: y + jitterY * 0.4,
      z: 0.65,
      vx: vx * 0.25,
      vy: vy * 0.25,
      vz: 1.2,
      delay: 0,
      ttl: 0.24,
      startScale: 1.75,
      endScale: 2.55,
      rotation: (Math.random() - 0.5) * 0.5,
      spin: 0.8,
      startAlpha: 0.98,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xfff8dc,
    });

    // 2. 立ち昇る大型 8 フレームアニメーション主炎柱
    this.additivePool.allocate({
      kind: 'fire_plume',
      x: x + jitterX,
      y: y + jitterY,
      z: 1.05,
      vx: -vx * 0.16 + (Math.random() - 0.5) * 0.9,
      vy: -vy * 0.16 + (Math.random() - 0.5) * 0.9,
      vz: 4.2 + Math.random() * 1.2,
      delay: 0,
      ttl: 0.42,
      startScale: 2.3,
      endScale: 3.6,
      rotation: (Math.random() - 0.5) * 0.3,
      spin: (Math.random() - 0.5) * 0.5,
      startAlpha: 0.98,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffffff,
    });

    // 3. 厚みを出す副炎柱
    this.additivePool.allocate({
      kind: 'fire_plume',
      x: x - jitterX * 0.8 + (Math.random() - 0.5) * 0.4,
      y: y - jitterY * 0.8 + (Math.random() - 0.5) * 0.4,
      z: 0.9,
      vx: -vx * 0.18 + (Math.random() - 0.5) * 1.1,
      vy: -vy * 0.18 + (Math.random() - 0.5) * 1.1,
      vz: 3.5 + Math.random() * 1.0,
      delay: 0,
      ttl: 0.36,
      startScale: 1.75,
      endScale: 2.8,
      rotation: (Math.random() - 0.5) * 0.42,
      spin: (Math.random() - 0.5) * 0.6,
      startAlpha: 0.92,
      horizontal: false,
      gravity: 0,
      bounce: 0,
      colorHex: 0xffedd5,
    });

    // 4. 先端から勢いよく散る火の粉
    for (let i = 0; i < 2; i++) {
      if (Math.random() < 0.7) {
        this.additivePool.allocate({
          kind: 'spark',
          x: x + (Math.random() - 0.5) * 0.6,
          y: y + (Math.random() - 0.5) * 0.6,
          z: 1.25,
          vx: -vx * 0.22 + (Math.random() - 0.5) * 2.8,
          vy: -vy * 0.22 + (Math.random() - 0.5) * 2.8,
          vz: 3.8 + Math.random() * 2.0,
          delay: 0,
          ttl: 0.34,
          startScale: 0.38,
          endScale: 0.1,
          rotation: Math.random() * Math.PI,
          spin: 2.5,
          startAlpha: 0.98,
          horizontal: false,
          gravity: 2.5,
          bounce: 0,
          colorHex: 0xfde047,
        });
      }
    }

    // 5. 炎の輪郭を引き立てる随伴黒煙
    if (emitSmoke) {
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: x + jitterX,
        y: y + jitterY,
        z: 1.6,
        vx: -vx * 0.24 + (Math.random() - 0.5) * 0.8,
        vy: -vy * 0.24 + (Math.random() - 0.5) * 0.8,
        vz: 2.8,
        delay: 0,
        ttl: 0.72,
        startScale: 1.1,
        endScale: 2.8,
        rotation: Math.random() * Math.PI * 2,
        spin: 0.7,
        startAlpha: 0.62,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0x1e293b,
      });
    }
  }

  /**
   * 火炎瓶・路面延焼ゾーン (FireZone) 向け多層炎エフェクト生成
   *
   * 延焼半径内の複数点から車両炎上と同様の高輝度コア炎・8フレーム炎柱・火の粉・黒煙を立ち昇らせる。
   * @param x ゾーン中心 X 座標
   * @param y ゾーン中心 Y 座標
   * @param radius 延焼半径（メートル）
   * @param emitSmoke 随伴黒煙を発生させる場合は true
   */
  spawnFireZoneFlame(x: number, y: number, radius: number, emitSmoke = false): void {
    const spread = Math.max(0.4, radius * 0.65);
    for (let i = 0; i < 2; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * spread;
      const fx = x + Math.cos(ang) * dist;
      const fy = y + Math.sin(ang) * dist;

      this.additivePool.allocate({
        kind: 'fire_puff',
        x: fx,
        y: fy,
        z: 0.35,
        vx: 0,
        vy: 0,
        vz: 0.9,
        delay: 0,
        ttl: 0.24,
        startScale: 1.45,
        endScale: 2.1,
        rotation: (Math.random() - 0.5) * 0.5,
        spin: 0.8,
        startAlpha: 0.95,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xfff8dc,
      });

      this.additivePool.allocate({
        kind: 'fire_plume',
        x: fx,
        y: fy,
        z: 0.65,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        vz: 3.6 + Math.random() * 1.1,
        delay: 0,
        ttl: 0.4,
        startScale: 1.95,
        endScale: 3.1,
        rotation: (Math.random() - 0.5) * 0.32,
        spin: (Math.random() - 0.5) * 0.5,
        startAlpha: 0.96,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0xffffff,
      });
    }

    if (Math.random() < 0.6) {
      this.additivePool.allocate({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        z: 0.8,
        vx: (Math.random() - 0.5) * 2.4,
        vy: (Math.random() - 0.5) * 2.4,
        vz: 3.4 + Math.random() * 1.6,
        delay: 0,
        ttl: 0.32,
        startScale: 0.34,
        endScale: 0.1,
        rotation: Math.random() * Math.PI,
        spin: 2.2,
        startAlpha: 0.95,
        horizontal: false,
        gravity: 2.4,
        bounce: 0,
        colorHex: 0xfde047,
      });
    }

    if (emitSmoke) {
      this.alphaPool.allocate({
        kind: 'smoke_plume',
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        z: 1.25,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        vz: 2.4,
        delay: 0,
        ttl: 0.65,
        startScale: 0.95,
        endScale: 2.3,
        rotation: Math.random() * Math.PI * 2,
        spin: 0.6,
        startAlpha: 0.52,
        horizontal: false,
        gravity: 0,
        bounce: 0,
        colorHex: 0x1e293b,
      });
    }
  }

  /**
   * 煙のノイズ溶解と片側からの光を有効・無効にする（visual_update_daytime_tokyo_spec §8.1。煙はアルファ合成プールだけ）
   * @param enabled 有効にするか
   */
  setSmokeShading(enabled: boolean): void {
    this.alphaPool.setSmokeShading(enabled);
  }

  /**
   * 衝突時の破片（車体色の小片）を衝突の向きへ扇形に散らす（visual_update_daytime_tokyo_spec §8.3）
   * @param x 衝突点 X
   * @param y 衝突点 Y
   * @param dirX 飛ばす向き X（大きさは問わない。0 なら全方向）
   * @param dirY 飛ばす向き Y
   * @param impactSpeed 衝突速度 [m/秒]（弱い衝突では出さない）
   * @param paintHex 車体色
   * @returns 出した破片の数
   */
  spawnCrashDebris(x: number, y: number, dirX: number, dirY: number, impactSpeed: number, paintHex: number): number {
    const count = crashDebrisCount(impactSpeed);
    const speed = Math.min(7, 2.5 + impactSpeed * 0.18);
    const seed = Math.floor(x * 7 + y * 13);
    for (let i = 0; i < count; i++) {
      debrisScatter(i, count, dirX, dirY, seed, debrisDir);
      const k = debrisSpeedFactor(i, seed);
      this.alphaPool.allocate({
        kind: 'debris',
        x,
        y,
        z: 0.45,
        vx: debrisDir.x * speed * k,
        vy: debrisDir.y * speed * k,
        vz: 2.4 + (i % 3) * 0.5,
        delay: 0,
        ttl: 0.75,
        startScale: 0.5,
        endScale: 0.42,
        rotation: i * 1.7,
        spin: i % 2 === 0 ? 9 : -9,
        startAlpha: 1,
        horizontal: false,
        gravity: 16,
        bounce: 0.35,
        colorHex: paintHex,
      });
    }
    return count;
  }

  /**
   * 両プールへ VFX テクスチャアトラスを適用する。
   * @param tex VFX テクスチャアトラス
   */
  setAtlasTexture(tex: THREE.Texture | undefined): void {
    this.additivePool.setTexture(tex);
    this.alphaPool.setTexture(tex);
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
