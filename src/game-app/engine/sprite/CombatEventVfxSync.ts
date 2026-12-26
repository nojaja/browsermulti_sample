import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import type { WorldState } from '../../game/WorldState';
import type { DynamicLightPool } from '../lighting/DynamicLightPool';
import type { CombatVfxPool } from '../vfx/CombatVfxPool';
import type { DecalParticlePool } from '../vfx/DecalParticlePool';
import type { ExplosionVfxManager } from '../vfx/ExplosionVfx';
import type { FlamethrowerVfx } from '../vfx/FlamethrowerVfx';
import { groundTiltQuaternion, sampleGroundSlope } from '../vfx/groundSlope';
import type { LightningRenderer } from '../vfx/LightningBolt';
import type { MolotovFireZoneSample, MolotovProjectileSample, MolotovVfxManager } from '../vfx/MolotovVfx';
import type { MuzzleVfxManager, MuzzleWeaponKind, TracerSample } from '../vfx/MuzzleVfx';
import type { RocketProjectileSample, RocketTrailVfx } from '../vfx/RocketTrailVfx';
import type { CharacterStackVisuals } from './CharacterStackVisuals';
import { isOutOfRenderRange } from './RendererTypes';

/** 路面の危険物（オイル・地雷）を坂に沿わせるときに高さを調べる、中心からの距離 [m] */
const HAZARD_SLOPE_HALF_METERS = 1.1;

/**
 * 弾丸・ハザード・爆発・マズルフラッシュ・火炎放射・火災ゾーン・火花/出血デカールおよび動的ポイントライトの同期を担当する。
 */
export class CombatEventVfxSync {
  readonly projectileGroup = new THREE.Group();
  readonly hazardGroup = new THREE.Group();
  private readonly dynamicPointLights: THREE.PointLight[] = [];
  private readonly flamethrowerEmitTimers = new Map<string, number>();
  private readonly flameOriginTmp = new THREE.Vector3();
  private readonly flameDirTmp = new THREE.Vector3();
  readonly oilHazardGeo = new THREE.CircleGeometry(1.1, 10);
  readonly mineHazardGeo = new THREE.CylinderGeometry(0.35, 0.4, 0.2, 8);
  readonly oilHazardMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  readonly mineHazardMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  readonly oilHazardInstanced: THREE.InstancedMesh;
  readonly mineHazardInstanced: THREE.InstancedMesh;
  readonly projectileSphereGeo = new THREE.SphereGeometry(1, 6, 6);
  readonly projectileSphereSharedMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  readonly projectileSphereInstanced: THREE.InstancedMesh;
  private readonly tmpMatrix4 = new THREE.Matrix4();
  private readonly tmpHazardTilt = new THREE.Quaternion();
  private readonly tmpColor = new THREE.Color();
  private readonly rocketSamplesBuf: RocketProjectileSample[] = [];
  private readonly molotovSamplesBuf: MolotovProjectileSample[] = [];
  private readonly tracerSamplesBuf: TracerSample[] = [];
  private readonly molotovZonesBuf: MolotovFireZoneSample[] = [];
  private readonly molotovZonePool: MolotovFireZoneSample[] = [];
  private fireZoneVfxAccum = 0.04;
  private fireZoneSmokeCounter = 0;

  /**
   * 戦闘イベント VFX シンクの初期化。
   * @param group 親シーン Three.Group
   * @param decals デカールプール
   * @param vfxPool 戦闘 VFX プール
   * @param explosionVfx 爆発 VFX マネージャ
   * @param muzzleVfx マズルフラッシュ VFX マネージャ
   * @param rocketTrailVfx ロケットトレイル VFX
   * @param molotovVfx 火炎瓶 VFX マネージャ
   * @param flamethrowerVfx 火炎放射器 VFX
   * @param lightPool 動的ライトプール
   * @param lightningRenderer 電撃レンダラ
   * @param characterVisuals キャラクタービジュアル管理
   * @param collisionDebrisEnabled 衝突破片有効フラグ
   */
  constructor(
    group: THREE.Group,
    private readonly decals: DecalParticlePool,
    private readonly vfxPool: CombatVfxPool,
    private readonly explosionVfx: ExplosionVfxManager,
    private readonly muzzleVfx: MuzzleVfxManager,
    private readonly rocketTrailVfx: RocketTrailVfx,
    private readonly molotovVfx: MolotovVfxManager,
    private readonly flamethrowerVfx: FlamethrowerVfx,
    private readonly lightPool: DynamicLightPool,
    private readonly lightningRenderer: LightningRenderer,
    private readonly characterVisuals: CharacterStackVisuals,
    private readonly collisionDebrisEnabled: boolean,
  ) {
    this.oilHazardGeo.rotateX(-Math.PI / 2);
    this.oilHazardInstanced = new THREE.InstancedMesh(this.oilHazardGeo, this.oilHazardMat, 256);
    this.oilHazardInstanced.frustumCulled = false;
    this.oilHazardInstanced.renderOrder = RENDER_LAYERS.DECAL.renderOrder;
    this.oilHazardInstanced.count = 0;
    this.oilHazardInstanced.visible = false;
    this.mineHazardInstanced = new THREE.InstancedMesh(this.mineHazardGeo, this.mineHazardMat, 256);
    this.mineHazardInstanced.frustumCulled = false;
    this.mineHazardInstanced.renderOrder = RENDER_LAYERS.DECAL.renderOrder;
    this.mineHazardInstanced.count = 0;
    this.mineHazardInstanced.visible = false;
    this.hazardGroup.add(this.oilHazardInstanced, this.mineHazardInstanced);

    this.projectileSphereInstanced = new THREE.InstancedMesh(
      this.projectileSphereGeo,
      this.projectileSphereSharedMat,
      256,
    );
    this.projectileSphereInstanced.frustumCulled = false;
    this.projectileSphereInstanced.count = 0;
    this.projectileSphereInstanced.visible = false;
    this.tmpColor.setHex(0xffffff);
    this.projectileSphereInstanced.setColorAt(0, this.tmpColor);

    group.add(this.hazardGroup, this.projectileGroup);

    for (let i = 0; i < 6; i++) {
      const pointLight = new THREE.PointLight(0xff8822, 0, 8.5, 2.0);
      this.dynamicPointLights.push(pointLight);
      group.add(pointLight);
    }
  }

  /**
   * 弾丸描画スタイル解決
   * @param weaponId 武器ID
   * @returns 描画色と球体半径
   * @remarks 球で描くのは電撃弾と爆発弾だけ（火炎・トレーサー弾は呼び出し前に振り分け済み）。電撃弾は青い小球、それ以外は橙の大球。
   */
  private resolveProjectileStyle(weaponId: string): { color: number; radius: number } {
    if (weaponId === 'electro_gun') {
      return { color: 0x38bdf8, radius: 0.16 };
    }
    return { color: 0xf97316, radius: 0.35 };
  }

  /**
   * 弾丸メッシュ同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 飛翔中の全弾丸を現在の座標・高度で再配置し、ロケット弾は専用VFXシステムへ同期する。
   */
  syncProjectiles(world: WorldState, dt: number, camX: number, camY: number, hasCam: boolean): void {
    const rocketSamples = this.rocketSamplesBuf;
    const molotovSamples = this.molotovSamplesBuf;
    const tracerSamples = this.tracerSamplesBuf;
    rocketSamples.length = 0;
    molotovSamples.length = 0;
    tracerSamples.length = 0;
    let sphereIdx = 0;

    for (const prj of world.projectiles) {
      if (isOutOfRenderRange(prj.x, prj.y, camX, camY, hasCam)) continue;
      sphereIdx = this.collectProjectileVisual(world, prj, rocketSamples, molotovSamples, tracerSamples, sphereIdx);
    }
    this.projectileSphereInstanced.count = sphereIdx;
    this.projectileSphereInstanced.visible = sphereIdx > 0;
    if (sphereIdx > 0) {
      if (!this.projectileSphereInstanced.parent) this.projectileGroup.add(this.projectileSphereInstanced);
      this.projectileSphereInstanced.instanceMatrix.needsUpdate = true;
      if (this.projectileSphereInstanced.instanceColor) {
        this.projectileSphereInstanced.instanceColor.needsUpdate = true;
      }
    }
    this.muzzleVfx.syncTracers(tracerSamples);
    this.rocketTrailVfx.syncRockets(rocketSamples, dt);
    this.molotovVfx.syncProjectiles(molotovSamples, dt);
  }

  /**
   * 個別弾丸の種別に応じた描画サンプルまたはインスタンスを振り分ける。
   * @param world ワールド状態
   * @param prj 弾丸エンティティ
   * @param rocketSamples ロケットサンプル配列
   * @param molotovSamples 火炎瓶サンプル配列
   * @param tracerSamples トレーサーサンプル配列
   * @param sphereIdx 球インスタンス利用インデックス
   * @returns 更新後の球インスタンス利用インデックス
   */
  private collectProjectileVisual(
    world: WorldState,
    prj: WorldState['projectiles'][number],
    rocketSamples: RocketProjectileSample[],
    molotovSamples: MolotovProjectileSample[],
    tracerSamples: TracerSample[],
    sphereIdx: number,
  ): number {
    const prjGroundZ = prj.deckZ ?? world.getGroundElevationAt(prj.x, prj.y);
    const prjZ = prjGroundZ + (prj.z ?? 0.9);
    if (prj.weaponId === 'rocket') {
      rocketSamples.push({ id: prj.id, x: prj.x, y: prj.y, z: prjZ, vx: prj.vx, vy: prj.vy });
      return sphereIdx;
    }
    if (prj.weaponId === 'molotov') {
      molotovSamples.push({ id: prj.id, x: prj.x, y: prj.y, z: prj.z ?? 0.6, groundZ: prjGroundZ });
      return sphereIdx;
    }
    if (prj.weaponId === 'flamethrower') return sphereIdx;
    if (prj.explosionRadius <= 0 && prj.weaponId !== 'electro_gun') {
      tracerSamples.push({ x: prj.x, y: prj.y, z: prjZ - 0.15, vx: prj.vx, vy: prj.vy });
      return sphereIdx;
    }
    if (sphereIdx >= 256) return sphereIdx;
    const { color, radius } = this.resolveProjectileStyle(prj.weaponId);
    this.tmpMatrix4.makeScale(radius, radius, radius);
    this.tmpMatrix4.setPosition(prj.x, prjZ, prj.y);
    this.projectileSphereInstanced.setMatrixAt(sphereIdx, this.tmpMatrix4);
    this.tmpColor.setHex(color);
    this.projectileSphereInstanced.setColorAt(sphereIdx, this.tmpColor);
    return sphereIdx + 1;
  }

  /**
   * 路面ハザード（オイル・地雷）同期
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 設置されたオイル溜まりや地雷を InstancedMesh により最大2ドローコール・範囲外カリング付きで同期する。
   */
  syncHazards(world: WorldState, camX: number, camY: number, hasCam: boolean): void {
    let oilCount = 0;
    let mineCount = 0;
    for (const h of world.hazards) {
      if (isOutOfRenderRange(h.x, h.y, camX, camY, hasCam)) continue;
      const hGroundZ = world.getGroundElevationAt(h.x, h.y, h.z);
      const slope = sampleGroundSlope(
        (x, y, refZ) => world.getGroundElevationAt(x, y, refZ),
        h.x,
        h.y,
        HAZARD_SLOPE_HALF_METERS,
        h.z,
      );
      this.tmpMatrix4
        .makeRotationFromQuaternion(groundTiltQuaternion(slope, this.tmpHazardTilt))
        .setPosition(h.x, hGroundZ + RENDER_LAYERS.DECAL.yOffset + 0.02, h.y);
      if (h.kind === 'oil' && oilCount < 256) {
        this.oilHazardInstanced.setMatrixAt(oilCount++, this.tmpMatrix4);
      } else if (h.kind !== 'oil' && mineCount < 256) {
        this.mineHazardInstanced.setMatrixAt(mineCount++, this.tmpMatrix4);
      }
    }
    this.flushInstancedMesh(this.oilHazardInstanced, oilCount);
    this.flushInstancedMesh(this.mineHazardInstanced, mineCount);
  }

  /**
   * InstancedMesh の表示インスタンス数と GPU 行列バッファ更新フラグを反映する
   * @param mesh 対象 InstancedMesh
   * @param count 表示インスタンス数
   */
  private flushInstancedMesh(mesh: THREE.InstancedMesh, count: number): void {
    mesh.count = count;
    mesh.visible = count > 0;
    if (count > 0) mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * 爆発・銃撃・出血・放水・炎・電撃・火花イベント同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks フレーム内に発生した各種戦闘VFX・デカール・動的ライトを発行する。
   */
  syncCombatEvents(world: WorldState, dt: number, camX: number, camY: number, hasCam: boolean): void {
    this.syncExplosionEvents(world, camX, camY, hasCam);
    this.syncShotMuzzleEvents(world, camX, camY, hasCam);
    this.syncBloodAndEnvEvents(world, dt, camX, camY, hasCam);
  }

  /**
   * 爆発エフェクト・デカール・動的ライト同期
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 爆発発生時の焦げ跡デカール・爆風VFX・瞬間ポイントライトを発行する。
   */
  private syncExplosionEvents(world: WorldState, camX: number, camY: number, hasCam: boolean): void {
    for (const exp of world.recentExplosions) {
      if (isOutOfRenderRange(exp.x, exp.y, camX, camY, hasCam)) continue;
      // 爆発の高さを渡し、高架の上の爆発の焦げ跡はその路面に置く
      const groundZ = world.getGroundElevationAt(exp.x, exp.y, exp.z);
      if (exp.detail === 'grenade') {
        this.molotovVfx.spawnSmallExplosion({
          x: exp.x,
          y: exp.y,
          groundZ,
          radius: Math.max(3.2, exp.radius * 0.65),
          withPatches: false,
        });
      } else {
        this.decals.addScorchMark(exp.x, exp.y, exp.radius, groundZ);
        this.explosionVfx.spawn(exp);
        this.vfxPool.spawnExplosionSecondary(exp);
      }
      this.lightPool.spawnLight({
        x: exp.x,
        y: exp.y,
        z: exp.z + 0.3,
        kind: 'explosion',
        ttl: 0.45,
      });
    }
  }

  /**
   * 武器IDに応じた発砲VFX・リコイルパラメータを解決する。
   * サイレンサー付き武器でも通常武器と同等の発砲VFX・照り返し強度を使用する。
   * @param weaponId 武器ID
   * @param isSilenced 消音武器フラグ
   * @returns プロシージャルフラッシュ種別・二丁拳銃フラグ・マズルフラッシュ倍率・リコイル時間・ライト寿命・ライト強度
   */
  private resolveShotVfxConfig(
    weaponId: string,
    isSilenced: boolean,
  ): {
    muzzleKind: MuzzleWeaponKind | null;
    dualBarrel: boolean;
    flashScale: number;
    recoilSec: number;
    lightTtl: number;
    lightIntensity: number;
  } {
    const presets: Record<
      string,
      {
        muzzleKind: MuzzleWeaponKind | null;
        dualBarrel?: boolean;
        flashScale: number;
        recoilSec: number;
        lightTtl: number;
        loudIntensity: number;
        silencedIntensity?: number;
      }
    > = {
      rocket: {
        muzzleKind: null,
        flashScale: 2.2,
        recoilSec: 0.28,
        lightTtl: 0.18,
        loudIntensity: 2.4,
        silencedIntensity: 0.25,
      },
      flamethrower: {
        muzzleKind: null,
        flashScale: 0,
        recoilSec: 0.05,
        lightTtl: 0,
        loudIntensity: 0,
      },
      dual_pistol: {
        muzzleKind: 'pistol',
        dualBarrel: true,
        flashScale: 1.0,
        recoilSec: 0.085,
        lightTtl: 0.075,
        loudIntensity: 2.5,
      },
      smg: {
        muzzleKind: 'machinegun',
        flashScale: 1.05,
        recoilSec: 0.06,
        lightTtl: 0.06,
        loudIntensity: 2.6,
      },
      silenced_smg: {
        muzzleKind: 'machinegun',
        flashScale: 1.05,
        recoilSec: 0.06,
        lightTtl: 0.06,
        loudIntensity: 2.6,
      },
      shotgun: {
        muzzleKind: 'machinegun',
        flashScale: 1.3,
        recoilSec: 0.18,
        lightTtl: 0.09,
        loudIntensity: 2.4,
      },
    };
    const preset = presets[weaponId] ?? {
      muzzleKind: 'pistol' as const,
      flashScale: 1.0,
      recoilSec: 0.085,
      lightTtl: 0.075,
      loudIntensity: 2.2,
    };
    return {
      muzzleKind: preset.muzzleKind,
      dualBarrel: Boolean(preset.dualBarrel),
      flashScale: preset.flashScale,
      recoilSec: preset.recoilSec,
      lightTtl: preset.lightTtl,
      lightIntensity:
        isSilenced && preset.silencedIntensity !== undefined ? preset.silencedIntensity : preset.loudIntensity,
    };
  }

  /**
   * 銃撃マズルフラッシュ・発光同期
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 素手以外の発砲イベントに対してプロシージャルマズルフラッシュと瞬間ライトを生成する。
   */
  private syncShotMuzzleEvents(world: WorldState, camX: number, camY: number, hasCam: boolean): void {
    for (const shot of world.recentShots) {
      if (isOutOfRenderRange(shot.x, shot.y, camX, camY, hasCam)) continue;
      this.emitAtLevel(shot.deckZ, () => this.emitSingleShotVfx(world, shot));
    }
  }

  /**
   * 粒子を、起きた段の床の高さから出す
   * @param deckZ 床版の高さ [m]（街で起きたものは undefined で、地点の地面から出す）
   * @param emit 粒子を出す処理
   */
  private emitAtLevel(deckZ: number | undefined, emit: () => void): void {
    if (deckZ === undefined) {
      emit();
      return;
    }
    this.vfxPool.setSpawnBaseHeight(deckZ);
    emit();
    this.vfxPool.setSpawnBaseHeight(null);
  }

  /**
   * 単一発砲イベントに対するVFX・リコイル・動的ライトを発行する。
   * @param world ワールド状態
   * @param shot 発砲イベント
   */
  private emitSingleShotVfx(world: WorldState, shot: WorldState['recentShots'][number]): void {
    const shooter = world.players.get(shot.playerId);
    const angle = shot.angle ?? shooter?.angle ?? 0;
    const actorMesh = this.characterVisuals.getActorMesh(shot.playerId);
    if (shot.weaponId === 'fist') {
      if (actorMesh) actorMesh.userData.punchTimer = 0.24;
      this.vfxPool.spawnPunchSwing(shot.x, shot.y, angle);
      return;
    }
    const silenced = Boolean(shot.isSilenced);
    const cfg = this.resolveShotVfxConfig(shot.weaponId, silenced);
    if (shot.weaponId === 'flamethrower') {
      this.flamethrowerEmitTimers.set(shot.playerId, 0.13);
      if (actorMesh) actorMesh.userData.recoilTimer = cfg.recoilSec;
      return;
    }
    const groundZ = shot.deckZ ?? world.getGroundElevationAt(shot.x, shot.y);
    if (shot.muzzleHeight === undefined) {
      this.emitHandheldShotVfx(shot, groundZ, angle, cfg, actorMesh);
    } else {
      // 車載砲は砲口の高さで光らせる。後方への噴煙は砲身に重なるので出さない
      this.vfxPool.spawnMuzzleFlash(shot.x, shot.y, angle, silenced, cfg.flashScale, shot.muzzleHeight);
    }
    this.lightPool.spawnLight({
      x: shot.x + Math.cos(angle) * 0.75,
      y: shot.y + Math.sin(angle) * 0.75,
      z: groundZ + (shot.muzzleHeight ?? 0.75),
      kind: 'muzzle',
      ttl: cfg.lightTtl,
      intensity: cfg.lightIntensity,
      colorHex: 0xff8822,
    });
  }

  /**
   * 手持ちの武器の発砲炎・後方への噴煙・反動の動作を発行する。
   * @param shot 発砲イベント
   * @param groundZ 地面標高
   * @param angle 発射角度（ラジアン）
   * @param cfg 解決済み発砲VFX設定
   * @param actorMesh 撃った人のメッシュ（無ければ反動の動作を付けない）
   */
  private emitHandheldShotVfx(
    shot: WorldState['recentShots'][number],
    groundZ: number,
    angle: number,
    cfg: ReturnType<CombatEventVfxSync['resolveShotVfxConfig']>,
    actorMesh: ReturnType<CharacterStackVisuals['getActorMesh']>,
  ): void {
    this.emitShotMuzzleFlash(shot.x, shot.y, groundZ, angle, Boolean(shot.isSilenced), cfg);
    if (shot.weaponId === 'rocket') this.vfxPool.spawnRocketBackblast(shot.x, shot.y, angle);
    if (actorMesh) actorMesh.userData.recoilTimer = cfg.recoilSec;
  }

  /**
   * 武器種別に応じたマズルフラッシュ（プロシージャルGLSLまたはアトラスVFX）を発生する。
   * @param x 発砲位置 X 座標
   * @param y 発砲位置 Y 座標
   * @param groundZ 地面標高
   * @param angle 発射角度（ラジアン）
   * @param silenced 消音武器フラグ
   * @param cfg 解決済み発砲VFX設定
   */
  private emitShotMuzzleFlash(
    x: number,
    y: number,
    groundZ: number,
    angle: number,
    silenced: boolean,
    cfg: ReturnType<CombatEventVfxSync['resolveShotVfxConfig']>,
  ): void {
    if (cfg.muzzleKind) {
      if (cfg.dualBarrel) {
        const sideX = -Math.sin(angle) * 0.22;
        const sideY = Math.cos(angle) * 0.22;
        for (const sign of [-1, 1] as const) {
          this.muzzleVfx.spawnMuzzleFlash({
            x: x + sideX * sign,
            y: y + sideY * sign,
            z: groundZ + 0.65,
            angle: angle + sign * 0.05,
            weaponKind: cfg.muzzleKind,
            silenced,
            scale: cfg.flashScale,
          });
        }
        return;
      }
      this.muzzleVfx.spawnMuzzleFlash({
        x,
        y,
        z: groundZ + 0.65,
        angle,
        weaponKind: cfg.muzzleKind,
        silenced,
        scale: cfg.flashScale,
      });
      return;
    }
    this.vfxPool.spawnMuzzleFlash(x, y, angle, silenced, cfg.flashScale);
  }

  /**
   * 火炎放射器の連続放射ストリーム同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 射撃タイマーが残存するプレイヤーの銃口から毎フレーム高密度な炎パーティクルを放射する。
   */
  syncFlamethrowerStream(world: WorldState, dt: number, camX: number, camY: number, hasCam: boolean): void {
    for (const [playerId, remaining] of this.flamethrowerEmitTimers.entries()) {
      const nextRemaining = remaining - dt;
      const shooter = world.players.get(playerId);
      if (
        nextRemaining <= 0 ||
        !shooter ||
        !shooter.alive ||
        shooter.vehicleId !== null ||
        (shooter.weapons[shooter.activeWeaponIndex] ?? shooter.weapons[0])?.id !== 'flamethrower' ||
        isOutOfRenderRange(shooter.x, shooter.y, camX, camY, hasCam)
      ) {
        this.flamethrowerEmitTimers.delete(playerId);
        this.flamethrowerVfx.endStream(playerId);
        continue;
      }
      this.flamethrowerEmitTimers.set(playerId, nextRemaining);
      const dirX = Math.cos(shooter.angle);
      const dirZ = Math.sin(shooter.angle);
      const groundZ = world.getGroundElevationAt(shooter.x, shooter.y, shooter.z);
      this.flameOriginTmp.set(shooter.x + dirX * 0.75, groundZ + 0.65, shooter.y + dirZ * 0.75);
      this.flameDirTmp.set(dirX, 0, dirZ);
      this.flamethrowerVfx.emit(this.flameOriginTmp, this.flameDirTmp, dt, playerId);
    }
  }

  /**
   * 動的ポイントライトをシーン内の THREE.PointLight プールへ同期する。
   * @param camX カメラ基準 X 座標
   * @param camY カメラ基準 Y 座標
   */
  syncDynamicPointLights(camX: number, camY: number): void {
    const active = this.lightPool.getSortedActiveLights(camX, camY);
    for (let i = 0; i < this.dynamicPointLights.length; i++) {
      const pt = this.dynamicPointLights[i];
      if (i < active.length) {
        const src = active[i];
        pt.position.set(src.x, src.z, src.y);
        pt.color.setHex(src.colorHex);
        pt.intensity = src.intensity;
      } else {
        pt.intensity = 0;
      }
    }
  }

  /**
   * 出血・放水・炎・電撃・火花イベント同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 出血・血溜まり・放水・延焼炎・電撃アーク・壁面火花を各VFXシステムへ発行する。
   */
  private syncBloodAndEnvEvents(world: WorldState, dt: number, camX: number, camY: number, hasCam: boolean): void {
    this.emitBloodAndWaterEvents(world, camX, camY, hasCam);
    this.syncFireZoneVfx(world, dt, camX, camY, hasCam);
    this.lightningRenderer.sync(world.activeLightningArcs, dt);
    for (const sp of world.recentSparks) {
      if (isOutOfRenderRange(sp.x, sp.y, camX, camY, hasCam)) continue;
      this.emitSparkEvent(sp);
    }
  }

  /**
   * 火花・衝突の破片イベントを VFX へ発行する（破片は visual_update_daytime_tokyo_spec §8.3）
   * @param sp 火花イベント
   */
  private emitSparkEvent(sp: WorldState['recentSparks'][number]): void {
    // 車両の衝突は車両の高さ（路面標高）から出す
    this.vfxPool.setSpawnBaseHeight(sp.z ?? null);
    if (sp.kind === 'bullet_spark' || sp.impact === undefined) {
      this.vfxPool.spawnSpark(sp.x, sp.y, sp.vx, sp.vy, sp.paintHex);
    } else {
      // 壁・建物・車両との衝突: 衝突の強さに応じた数の火花を衝突箇所に散らす（§8.4）
      this.vfxPool.spawnImpactSparks(sp.x, sp.y, sp.vx, sp.vy, sp.impact, sp.paintHex);
      if (this.collisionDebrisEnabled) {
        this.vfxPool.spawnCrashDebris(sp.x, sp.y, sp.vx, sp.vy, sp.impact, sp.paintHex ?? 0x9ca3af);
      }
    }
    this.vfxPool.setSpawnBaseHeight(null);
  }

  /**
   * 出血・血溜まり・放水イベントを範囲外カリング付きで発行する
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  private emitBloodAndWaterEvents(world: WorldState, camX: number, camY: number, hasCam: boolean): void {
    for (const blood of world.recentBloodSparks) {
      if (isOutOfRenderRange(blood.x, blood.y, camX, camY, hasCam)) continue;
      this.emitAtLevel(blood.deckZ, () => {
        this.vfxPool.spawnBloodSpark(blood.x, blood.y, blood.dirX, blood.dirY);
      });
      if (blood.isFatal && !blood.isCharred) {
        this.decals.addBloodPool(blood.x, blood.y, blood.deckZ ?? world.getGroundElevationAt(blood.x, blood.y));
      }
    }
    for (const jet of world.recentWaterJets) {
      if (isOutOfRenderRange(jet.x, jet.y, camX, camY, hasCam)) continue;
      this.emitAtLevel(jet.deckZ, () => this.vfxPool.spawnWaterSplash(jet.x, jet.y, jet.angle));
    }
  }

  /**
   * 火炎瓶・路面延焼ゾーン (FireZone) の多層炎上VFX・動的ライト同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  private syncFireZoneVfx(world: WorldState, dt: number, camX: number, camY: number, hasCam: boolean): void {
    const molotovZones = this.molotovZonesBuf;
    molotovZones.length = 0;
    for (const fz of world.fireZones) {
      if (fz.source === 'molotov' && !isOutOfRenderRange(fz.x, fz.y, camX, camY, hasCam)) {
        const groundZ = fz.deckZ ?? world.getGroundElevationAt(fz.x, fz.y);
        const sample = (this.molotovZonePool[molotovZones.length] ??= {} as MolotovFireZoneSample);
        sample.id = fz.id;
        sample.x = fz.x;
        sample.y = fz.y;
        sample.groundZ = groundZ;
        sample.radius = fz.radius;
        sample.ttl = fz.ttl;
        sample.maxTtl = fz.maxTtl;
        molotovZones.push(sample);
      }
    }
    this.molotovVfx.syncFireZones(molotovZones);

    if (world.fireZones.length === 0) return;
    const interval = 0.04;
    this.fireZoneVfxAccum += dt;
    if (this.fireZoneVfxAccum < interval) return;
    this.fireZoneVfxAccum %= interval;

    const emitSmoke = this.fireZoneSmokeCounter % 3 === 0;
    this.fireZoneSmokeCounter++;
    this.emitFireZoneParticles(world, emitSmoke, camX, camY, hasCam);
  }

  /**
   * 非火炎瓶の延焼ゾーンパーティクルと火炎ライトを範囲外カリング付きで発行する
   * @param world ワールド状態
   * @param emitSmoke 煙を同時生成するか
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  private emitFireZoneParticles(
    world: WorldState,
    emitSmoke: boolean,
    camX: number,
    camY: number,
    hasCam: boolean,
  ): void {
    for (const fz of world.fireZones) {
      if (isOutOfRenderRange(fz.x, fz.y, camX, camY, hasCam)) continue;
      if (fz.source !== 'molotov') {
        this.emitAtLevel(fz.deckZ, () => this.vfxPool.spawnFireZoneFlame(fz.x, fz.y, fz.radius, emitSmoke));
      }
      if (emitSmoke) {
        const groundZ = fz.deckZ ?? world.getGroundElevationAt(fz.x, fz.y);
        this.lightPool.spawnLight({ x: fz.x, y: fz.y, z: groundZ + 0.7, kind: 'fire', ttl: 0.16 });
      }
    }
  }

  /**
   * ハザードおよび弾丸インスタンスの共有ジオメトリ・マテリアルを解放する。
   */
  dispose(): void {
    this.oilHazardGeo.dispose();
    this.mineHazardGeo.dispose();
    this.oilHazardMat.dispose();
    this.mineHazardMat.dispose();
    this.projectileSphereGeo.dispose();
    this.projectileSphereSharedMat.dispose();
  }
}
