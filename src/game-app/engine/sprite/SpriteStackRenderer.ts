import * as THREE from 'three';
import type { ShadowField } from '../../../domain/placement/projectedShadow';
import type { UnderDeckField } from '../../../domain/road/viaductShade';
import { getWorldShadowMaterial } from '../../../map/WorldShadowBuilder';
import { RENDER_LAYERS, type TimeOfDay } from '../../../shared/LightingShadowSystem';
import type { WorldState } from '../../game/WorldState';
import { DynamicLightPool } from '../lighting/DynamicLightPool';
import { CombatVfxPool } from '../vfx/CombatVfxPool';
import { DecalParticlePool } from '../vfx/DecalParticlePool';
import { ExplosionVfxManager } from '../vfx/ExplosionVfx';
import { FlamethrowerVfx } from '../vfx/FlamethrowerVfx';
import { LightningRenderer } from '../vfx/LightningBolt';
import { MolotovVfxManager } from '../vfx/MolotovVfx';
import { MuzzleVfxManager } from '../vfx/MuzzleVfx';
import { RocketTrailVfx } from '../vfx/RocketTrailVfx';
import { SkidMarkSystem } from '../vfx/SkidMarkSystem';
import { ActorShadeTracker } from './ActorShadeTracker';
import { CharacterStackVisuals } from './CharacterStackVisuals';
import { CombatEventVfxSync } from './CombatEventVfxSync';
import {
  computeWalkCycleRate,
  getVehicleSkidSize,
  hideIfOutOfRenderRange,
  type SpriteStackRendererOptions,
  StackGeometryCache,
  scaledDisplaySize,
} from './RendererTypes';
import { SpriteStackAssets } from './SpriteStackAssets';
import { createSpriteStackMaterial } from './SpriteStackMesh';
import { VehicleStackVisuals } from './VehicleStackVisuals';

export { computeWalkCycleRate, getVehicleSkidSize, type SpriteStackRendererOptions };

const PICKUP_COLORS: Record<string, number> = {
  health: 0x22c55e,
  armor: 0x38bdf8,
  powerup: 0xc084fc,
};

const PICKUP_ITEM_IDS: Record<string, string> = {
  health: 'pickup_health',
  armor: 'pickup_armor',
  powerup: 'pickup_powerup',
  weapon: 'pickup_weapon',
};

/**
 * SpriteStackRenderer
 *
 * ワールド内の地形、道路、建物、キャラクター、車両、爆発・弾道VFXを Three.js シーンへ同期・描画するファサード。
 */
export class SpriteStackRenderer {
  readonly group = new THREE.Group();
  readonly decals: DecalParticlePool;
  readonly skidMarks: SkidMarkSystem;
  readonly assets = new SpriteStackAssets();
  readonly vfxPool = new CombatVfxPool(2048);
  readonly explosionVfx = new ExplosionVfxManager();
  readonly muzzleVfx = new MuzzleVfxManager();
  readonly rocketTrailVfx = new RocketTrailVfx();
  readonly molotovVfx = new MolotovVfxManager();
  readonly flamethrowerVfx = new FlamethrowerVfx(512);
  readonly lightPool = new DynamicLightPool(16);
  readonly lightningRenderer = new LightningRenderer();

  private readonly staticPropGroup = new THREE.Group();
  private readonly pickupMeshes = new Map<string, THREE.Object3D>();
  private readonly geoCache: StackGeometryCache;
  private readonly shadeTracker = new ActorShadeTracker();
  private readonly characterVisuals: CharacterStackVisuals;
  private readonly vehicleVisuals: VehicleStackVisuals;
  private readonly combatVfxSync: CombatEventVfxSync;
  private elevQueryWorld: WorldState | null = null;
  /**
   * 地形高度クエリの事前バインド関数（クロージャ生成回避用）
   * @param gx ワールド X 座標
   * @param gy ワールド Y 座標
   * @param refZ 基準の高さ（高架の上と下を区別する。省略時は地上）
   * @returns 地面高度（メートル）
   */
  private readonly boundGroundElevFn = (gx: number, gy: number, refZ?: number): number =>
    this.elevQueryWorld?.getGroundElevationAt(gx, gy, refZ) ?? 0;

  /**
   * レンダラー初期化
   *
   * デカール・タイヤ痕・VFX・ライティングの各サブシステムを初期化しグループへ登録する。
   * 時間帯に応じたヘッドライト有無を設定し、全描画レイヤーを一括管理するため。
   * @param timeOfDay 初期時間帯モード
   * @param maxDecals デカールプールの最大保持数
   * @param options 描画機能の指定（visual_update_daytime_tokyo_spec §12。省略時は無効）
   */
  constructor(timeOfDay: TimeOfDay = 'noon', maxDecals = 2048, options: SpriteStackRendererOptions = {}) {
    const contactAoEnabled = options.contactAo ?? false;
    const vehicleSootEnabled = options.vehicleSoot ?? false;
    const collisionDebrisEnabled = options.collisionDebris ?? false;
    const smokeShading = options.smokeShading ?? false;

    this.vfxPool.setSmokeShading(smokeShading);
    // 粒子は地点の地面標高を基準にする（渋谷の路面は標高 1.62m）
    this.vfxPool.setGroundHeightSource(this.boundGroundElevFn);
    this.decals = new DecalParticlePool(maxDecals);
    this.decals.setGroundHeightSource(this.boundGroundElevFn);
    this.skidMarks = new SkidMarkSystem(Math.max(4096, maxDecals));
    void this.assets.loadAll();

    this.geoCache = new StackGeometryCache(this.assets);
    this.characterVisuals = new CharacterStackVisuals(
      this.group,
      this.assets,
      this.geoCache,
      this.shadeTracker,
      this.vfxPool,
      this.lightPool,
    );
    this.vehicleVisuals = new VehicleStackVisuals(
      this.group,
      this.assets,
      this.geoCache,
      this.shadeTracker,
      this.vfxPool,
      this.lightPool,
      this.skidMarks,
      this.boundGroundElevFn,
      timeOfDay,
      contactAoEnabled,
      vehicleSootEnabled,
      smokeShading,
    );

    this.group.add(
      this.decals.mesh,
      this.skidMarks.mesh,
      this.staticPropGroup,
      this.vfxPool.group,
      this.explosionVfx.group,
      this.muzzleVfx.group,
      this.rocketTrailVfx.group,
      this.molotovVfx.group,
      this.flamethrowerVfx.group,
      this.lightningRenderer.group,
    );

    this.combatVfxSync = new CombatEventVfxSync(
      this.group,
      this.decals,
      this.vfxPool,
      this.explosionVfx,
      this.muzzleVfx,
      this.rocketTrailVfx,
      this.molotovVfx,
      this.flamethrowerVfx,
      this.lightPool,
      this.lightningRenderer,
      this.characterVisuals,
      collisionDebrisEnabled,
    );
  }

  /**
   * 時間帯の切り替え（回転灯の路面の光を夕方・夜に強める）
   * @param timeOfDay 新しい時間帯モード（noon / dusk / night）
   */
  setTimeOfDay(timeOfDay: TimeOfDay): void {
    this.vehicleVisuals.setTimeOfDay(timeOfDay);
  }

  /**
   * 静的プロップ配置
   *
   * 仕様 2.1 / 6節に基づき、静的プロップをワールド空間 Z 積層メッシュとして配置する。
   * 街灯や信号機・ベンチなどの固定配置物を共通パイプラインで立体描画するため。
   * @param propId プロップ識別子
   * @param x ワールド X 座標
   * @param z ワールド Z 高度
   * @param y ワールド Y 座標
   * @param angleRad 回転角度（ラジアン）
   * @param scaleMeters 最大辺の目標サイズ（メートル）
   * @returns 配置されたプロップメッシュ、アセット未ロード時は null
   */
  addStaticProp(propId: string, x: number, z: number, y: number, angleRad = 0, scaleMeters = 1.8): THREE.Mesh | null {
    const key = `props/${propId}`;
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return null;

    const pxToMeters = scaleMeters / Math.max(meta.sliceW, meta.sliceH);
    const geo = this.geoCache.getOrCreate(key, scaledDisplaySize(meta, pxToMeters), 0);
    if (!geo) return null;

    const mesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    mesh.position.set(x, z + RENDER_LAYERS.VEHICLE.yOffset, y);
    mesh.rotation.y = -angleRad;
    mesh.renderOrder = RENDER_LAYERS.VEHICLE.renderOrder;
    this.staticPropGroup.add(mesh);
    return mesh;
  }

  /**
   * 建物・高架の影の場を設定する（影の中の車両・人物を暗くする。shadow_sfx_and_casual_controls_spec §1.4）
   * @param field 影の場（無ければ null）
   */
  setShadowField(field: ShadowField | null): void {
    this.shadeTracker.setShadowField(field);
  }

  /**
   * 高架下の判定を設定する（高架下の車両・人物を UNDER_VIADUCT_BRIGHTNESS 倍に暗くする。visual_update_daytime_tokyo_spec §7.5）
   * @param field 高架下の判定（無ければ null）
   */
  setUnderDeckField(field: UnderDeckField | null): void {
    this.shadeTracker.setUnderDeckField(field);
  }

  /**
   * 雲の影の明るさ係数を返す関数を設定する（建物影の係数と掛け合わせる。visual_update_daytime_tokyo_spec §7.1・§7.4）
   * 毎フレーム呼ぶため、関数はアロケーションしないこと。
   * @param fn 地点の明るさ係数（無効なら null）
   */
  setCloudShade(fn: ((x: number, y: number) => number) | null): void {
    this.shadeTracker.setCloudShade(fn);
  }

  /**
   * 車両・人物の現在の明るさ係数（影の外 1、影の中 IN_SHADOW_BRIGHTNESS）
   * @param id 車両またはキャラクターの ID
   * @returns 明るさ係数
   */
  getActorShade(id: string): number {
    return this.shadeTracker.getActorShade(id);
  }

  /**
   * ピックアップオブジェクト生成
   *
   * アイテム種別に応じたフォールバックキューブを生成する（アセットロード後の昇格は syncPickups で行う）。
   * 武器や回復アイテムをマップ上で視認しやすく回転表示するため。
   * @param kind ピックアップ種別
   * @returns 構築されたピックアップグループ
   */
  private createPickupObject(kind: string): THREE.Group {
    const g = new THREE.Group();
    const color = PICKUP_COLORS[kind] ?? 0xfacc15;
    const fallback = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshBasicMaterial({ color }));
    g.add(fallback);
    g.userData.fallback = fallback;
    g.userData.kind = kind;
    return g;
  }

  /**
   * ピックアップスプライトスタック昇格
   *
   * フォールバックキューブを削除し、アイテム種別に対応するスライスシートメッシュへ差し替える。
   * アセット読み込み完了後にアイテムのドット絵立体表現を適用するため。
   * @param g ピックアップメッシュグループ
   */
  private upgradePickupToSpriteStack(g: THREE.Group): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const itemId = PICKUP_ITEM_IDS[g.userData.kind as string] ?? 'pickup_money';
    const key = `items/${itemId}`;
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return;

    const pxToMeters = 1.05 / Math.max(meta.sliceW, meta.sliceH);
    const geo = this.geoCache.getOrCreate(key, scaledDisplaySize(meta, pxToMeters), -0.35);
    if (!geo) return;

    g.remove(g.userData.fallback as THREE.Mesh);

    const stackMesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    stackMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
    g.add(stackMesh);
    g.userData.usingSpriteStack = true;
  }

  /**
   * ピックアップアイテム同期
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks マップ上の回復・武器・マネー等のピックアップの浮遊・回転を同期する。
   */
  private syncPickups(world: WorldState, camX: number, camY: number, hasCam: boolean): void {
    for (const pk of world.pickups) {
      if (hideIfOutOfRenderRange(pk.x, pk.y, camX, camY, hasCam, this.pickupMeshes.get(pk.id))) {
        continue;
      }
      let mesh = this.pickupMeshes.get(pk.id) as THREE.Group | undefined;
      if (!mesh) {
        mesh = this.createPickupObject(pk.kind);
        mesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
        this.pickupMeshes.set(pk.id, mesh);
        this.group.add(mesh);
      }
      this.upgradePickupToSpriteStack(mesh);
      if (pk.respawnTimer > 0) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      let pkGroundZ = mesh.userData.cachedGroundZ as number | undefined;
      if (pkGroundZ === undefined) {
        pkGroundZ = world.getGroundElevationAt(pk.x, pk.y);
        mesh.userData.cachedGroundZ = pkGroundZ;
      }
      mesh.position.set(pk.x, pkGroundZ + 0.7 + Math.sin(world.elapsedSec * 4) * 0.2, pk.y);
      mesh.rotation.y = world.elapsedSec * 2;
    }
  }

  /**
   * ワールド描画同期
   *
   * 車両・プレイヤー・歩行者・アイテム・弾丸・列車・戦闘イベント・VFX・タイヤ痕をすべて最新状態へ同期する。
   * ゲームループの毎フレーム描画更新の単一エントリーポイントとして機能させるため。
   * @param world 現在のワールド状態
   * @param dt 経過時間（秒）
   * @param localPlayerId ローカルプレイヤー ID
   */
  sync(world: WorldState, dt: number, localPlayerId = 'p1'): void {
    this.elevQueryWorld = world;
    if (this.assets.ready) {
      this.vfxPool.setAtlasTexture(this.assets.getTexture('vfx/combat_vfx_atlas'));
    }
    // プレイヤーのいない実ゲームプレビューでは、観測点（カメラの注視点）を基準に描画範囲を決める
    const camTarget = world.players.get(localPlayerId) ?? world.observer ?? undefined;
    const camX = camTarget?.x ?? 0;
    const camY = camTarget?.y ?? 0;
    const hasCam = camTarget !== undefined;

    this.vehicleVisuals.syncVehicles(world, dt, camX, camY, hasCam);
    this.characterVisuals.syncPlayers(world, localPlayerId, dt, camX, camY, hasCam);
    this.characterVisuals.syncPlayerCorpses(world, camX, camY, hasCam);
    this.characterVisuals.syncPedestrians(world, dt, camX, camY, hasCam);
    this.characterVisuals.syncOpenVehicleRiders(world, dt, camX, camY, hasCam);
    this.syncPickups(world, camX, camY, hasCam);
    this.combatVfxSync.syncProjectiles(world, dt, camX, camY, hasCam);
    this.combatVfxSync.syncHazards(world, camX, camY, hasCam);
    this.vehicleVisuals.syncTrain(world, camX, camY, hasCam);
    this.combatVfxSync.syncCombatEvents(world, dt, camX, camY, hasCam);
    this.combatVfxSync.syncFlamethrowerStream(world, dt, camX, camY, hasCam);
    this.vehicleVisuals.updateTireSmokes(dt);

    this.vfxPool.update(dt);
    this.explosionVfx.update(dt);
    this.muzzleVfx.update(dt);
    this.rocketTrailVfx.update(dt);
    this.molotovVfx.update(dt);
    this.flamethrowerVfx.update(dt, (wx, wy) => world.isPointBlocked(wx, wy, 0.15, world.getGroundElevationAt(wx, wy)));
    this.lightPool.update(dt, camX, camY);
    this.combatVfxSync.syncDynamicPointLights(camX, camY);
    this.skidMarks.flushToGPU(world.elapsedSec);
  }

  /**
   * アクティブタイヤ煙数取得
   *
   * 現在表示中のタイヤ煙インスタンス数を返す。
   * テストでのドリフト煙発生検証やデバッグ監視のため。
   * @returns アクティブなタイヤ煙の数
   */
  getActiveSmokeCount(): number {
    return this.vehicleVisuals.getActiveSmokeCount();
  }

  /**
   * アクティブ火花数取得
   *
   * 加算合成 VFX プール内で現在アクティブなパーティクル数を返す。
   * 衝突・銃撃エフェクトの発生数をテストから検証するため。
   * @returns アクティブな加算合成パーティクル数
   */
  getActiveSparkCount(): number {
    return this.vfxPool.getActiveCount('additive');
  }

  /**
   * 車両ドア開度取得
   *
   * 指定車両の運転席ドアピボットの現在の Y 軸回転角（ラジアン）を返す。
   * 乗り降り時のドア開閉アニメーションをテストから検証するため。
   * @param vehicleId 車両識別子
   * @returns ドア回転角度（ラジアン）
   */
  getVehicleDoorAngle(vehicleId: string): number {
    return this.vehicleVisuals.getVehicleDoorAngle(vehicleId);
  }

  /** @returns 弾丸グループ（テスト互換用） */
  get projectileGroup(): THREE.Group {
    return this.combatVfxSync.projectileGroup;
  }

  /** @returns ハザードグループ（テスト互換用） */
  get hazardGroup(): THREE.Group {
    return this.combatVfxSync.hazardGroup;
  }

  /** @returns オイルハザード InstancedMesh（テスト互換用） */
  get oilHazardInstanced(): THREE.InstancedMesh {
    return this.combatVfxSync.oilHazardInstanced;
  }

  /** @returns 地雷ハザード InstancedMesh（テスト互換用） */
  get mineHazardInstanced(): THREE.InstancedMesh {
    return this.combatVfxSync.mineHazardInstanced;
  }

  /** @returns 弾丸球 InstancedMesh（テスト互換用） */
  get projectileSphereInstanced(): THREE.InstancedMesh {
    return this.combatVfxSync.projectileSphereInstanced;
  }

  /** @returns オイルハザードジオメトリ（テスト互換用） */
  get oilHazardGeo(): THREE.BufferGeometry {
    return this.combatVfxSync.oilHazardGeo;
  }

  /** @returns 地雷ハザードジオメトリ（テスト互換用） */
  get mineHazardGeo(): THREE.BufferGeometry {
    return this.combatVfxSync.mineHazardGeo;
  }

  /** @returns オイルハザードマテリアル（テスト互換用） */
  get oilHazardMat(): THREE.Material {
    return this.combatVfxSync.oilHazardMat;
  }

  /** @returns 地雷ハザードマテリアル（テスト互換用） */
  get mineHazardMat(): THREE.Material {
    return this.combatVfxSync.mineHazardMat;
  }

  /** @returns 弾丸球ジオメトリ（テスト互換用） */
  get projectileSphereGeo(): THREE.BufferGeometry {
    return this.combatVfxSync.projectileSphereGeo;
  }

  /** @returns 弾丸球共有マテリアル（テスト互換用） */
  get projectileSphereSharedMat(): THREE.Material {
    return this.combatVfxSync.projectileSphereSharedMat;
  }

  /** @returns タイヤ煙メッシュ（テスト互換用） */
  get smokeMesh(): THREE.InstancedMesh {
    return this.vehicleVisuals.smokeMesh;
  }

  /** @returns タイヤ煙マテリアル（テスト互換用） */
  get smokeMat(): THREE.ShaderMaterial {
    return this.vehicleVisuals.smokeMat;
  }

  /** @returns タイヤ煙発生座標バッファ（テスト互換用） */
  get smokeOrigins(): Float32Array {
    return this.vehicleVisuals.smokeOrigins;
  }

  /** @returns 車両メッシュマップ（テスト互換用） */
  get vehicleMeshes(): Map<string, THREE.Group> {
    return this.vehicleVisuals.vehicleMeshes;
  }

  /** @returns 車両影マップ（テスト互換用） */
  get vehicleShadows(): Map<string, THREE.Mesh> {
    return this.vehicleVisuals.vehicleShadows;
  }

  /** @returns プレイヤーメッシュマップ（テスト互換用） */
  get playerMeshes(): Map<string, THREE.Group> {
    return this.characterVisuals.playerMeshes;
  }

  /** @returns プレイヤー影マップ（テスト互換用） */
  get playerShadows(): Map<string, THREE.Mesh> {
    return this.characterVisuals.playerShadows;
  }

  /** @returns 歩行者メッシュマップ（テスト互換用） */
  get pedestrianMeshes(): Map<string, THREE.Group> {
    return this.characterVisuals.pedestrianMeshes;
  }

  /** @returns 歩行者影マップ（テスト互換用） */
  get pedestrianShadows(): Map<string, THREE.Mesh> {
    return this.characterVisuals.pedestrianShadows;
  }

  /** @returns オープン車両搭乗者メッシュマップ（テスト互換用） */
  get openRiderMeshes(): Map<string, THREE.Group> {
    return this.characterVisuals.openRiderMeshes;
  }

  /**
   * レンダラーが保持する全 GPU リソース（ジオメトリ・マテリアル・VFXサブシステム）を解放する
   */
  dispose(): void {
    this.explosionVfx.dispose();
    this.muzzleVfx.dispose();
    this.rocketTrailVfx.dispose();
    this.molotovVfx.dispose();
    this.flamethrowerVfx.dispose();
    this.lightningRenderer.dispose();

    this.vfxPool.additiveMesh.geometry.dispose();
    (this.vfxPool.additiveMesh.material as THREE.Material).dispose();
    this.vfxPool.alphaMesh.geometry.dispose();
    (this.vfxPool.alphaMesh.material as THREE.Material).dispose();
    this.decals.mesh.geometry.dispose();
    (this.decals.mesh.material as THREE.Material).dispose();
    this.skidMarks.mesh.geometry.dispose();
    (this.skidMarks.mesh.material as THREE.Material).dispose();

    this.combatVfxSync.dispose();
    this.geoCache.dispose();

    const sharedShadowMat = getWorldShadowMaterial();
    this.disposeEntityMaps(sharedShadowMat);
    this.vehicleVisuals.disposeResources();
    this.characterVisuals.clear();
  }

  /**
   * 車両・プレイヤー・歩行者・ピックアップ・影メッシュ等の動的ジオメトリ・マテリアルを解放する
   * @param sharedShadowMat モジュール共有の影マテリアル（破棄対象から除外）
   */
  private disposeEntityMaps(sharedShadowMat: THREE.Material): void {
    const groups = [
      ...this.vehicleVisuals.collectOwnedGroups(),
      ...this.characterVisuals.collectOwnedGroups(),
      ...this.pickupMeshes.values(),
    ];
    for (const g of groups) {
      g.traverse((o) => {
        if (o instanceof THREE.Sprite) {
          o.material.dispose();
        } else if (o instanceof THREE.Mesh) {
          if (!o.userData.sharedGeo) o.geometry.dispose();
          if (!Array.isArray(o.material) && o.material !== sharedShadowMat) {
            o.material.dispose();
          }
        }
      });
    }
    for (const s of [...this.vehicleVisuals.collectOwnedShadows(), ...this.characterVisuals.collectOwnedShadows()]) {
      s.geometry.dispose();
    }
    this.pickupMeshes.clear();
  }
}
