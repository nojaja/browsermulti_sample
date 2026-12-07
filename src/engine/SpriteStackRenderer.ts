import * as THREE from 'three';
import {
  fillOrientedBoxShadowPositions,
  IN_SHADOW_BRIGHTNESS,
  type ShadowField,
} from '../../domain/placement/projectedShadow';
import { UNDER_VIADUCT_BRIGHTNESS, type UnderDeckField } from '../../domain/road/viaductShade';
import { tireSparkRate, type VehicleDamageEffects, vehicleDamageEffects } from '../../domain/vfx/vehicleDamageVfx';
import { computeVehicleSootAmount } from '../../domain/vfx/vehicleSoot';
import { type CharacterActor, PlayerActor } from '../game/CharacterActor';
import type { ActorRole } from '../game/config/actorConfig';
import { PLAYER_COLORS, VEHICLES, type VehicleCategory } from '../game/constants';
import { getVehicleDamageStage, type WorldState } from '../game/WorldState';
import { TileType } from '../map/MapData';
import { createRadialAlphaTexture } from '../map/ProceduralTextures';
import { getWorldShadowMaterial } from '../map/WorldShadowBuilder';
import type { CameraMode } from './CameraController';
import { CombatVfxPool } from './CombatVfxPool';
import { DecalParticlePool, type SkidSize } from './DecalParticlePool';
import { DynamicLightPool } from './DynamicLightPool';
import { ExplosionVfxManager } from './ExplosionVfx';
import { FlamethrowerVfx } from './FlamethrowerVfx';
import {
  CONTACT_AO_OPACITY,
  computeDropShadowOffset,
  computeVehicleContactAoTransform,
  getTimeOfDayPalette,
  RENDER_LAYERS,
  type TimeOfDay,
} from './LightingShadowSystem';
import { LightningRenderer } from './LightningBolt';
import { type MolotovFireZoneSample, type MolotovProjectileSample, MolotovVfxManager } from './MolotovVfx';
import { MuzzleVfxManager, type MuzzleWeaponKind, type TracerSample } from './MuzzleVfx';
import { type RocketProjectileSample, RocketTrailVfx } from './RocketTrailVfx';
import { createSirenGroundWash, createSirenLight, updateSirenVfx } from './SirenVfx';
import { SkidMarkSystem } from './SkidMarkSystem';
import { getSmokeShadingUniforms, SMOKE_SHADING_FRAGMENT_FUNCS } from './SmokeShading';
import { SpriteStackAssets, type SpriteStackMetaEntry } from './SpriteStackAssets';
import {
  createSpriteStackGeometry,
  createSpriteStackMaterial,
  resolveStackDisplaySize,
  type StackDisplaySize,
} from './SpriteStackMesh';
import {
  attachVehicleDentShader,
  computeVehicleDentState,
  setVehicleSootSeed,
  updateVehicleDentUniforms,
  type VehicleDentUniforms,
} from './VehicleDentVfx';
import { computeVehicleGroundPose } from './VehicleGroundPose';
import { resolveVehicleLightLayout, type VehicleLightLayout } from './VehicleLights';

const PED_SUIT_ASSET_KEY = 'characters/ped_suit';
/** 回転灯を付ける車両 */
const SIREN_CATEGORIES: ReadonlySet<VehicleCategory> = new Set<VehicleCategory>(['police', 'ambulance', 'firetruck']);
/** X-Ray シルエット: 幅・高さ・地面を調べる距離と方向数・地面からの隙間 [m] */
const XRAY_PLANE_WIDTH = 1.05;
const XRAY_PLANE_HEIGHT = 1.35;
const XRAY_GROUND_RING = 0.95;
const XRAY_GROUND_SAMPLES = 12;
const XRAY_GROUND_CLEARANCE = 0.1;
const XRAY_TOP = 1.35;
/** 車両の投影シャドウの最大頂点数（矩形 2 つの凸包） */
const VEHICLE_SHADOW_MAX_POINTS = 8;
/** 影の中・外へ明るさを補間する速さ [1/秒] */
const ACTOR_SHADE_RATE = 8;
/** 前照灯から光条の中心までの距離 [m]（光条の長さの半分） */
const HEADLIGHT_CONE_REACH = 4.2;
/** 前照灯 1 灯の光条の先端の半径 [m] */
const HEADLIGHT_CONE_RADIUS = 1.5;
/**
 * ヘッドライト用グラデーションボリュームコーンジオメトリを生成する
 * @returns 頂点カラーフェード付きコーンジオメトリ
 */
function createHeadlightBeamGeometry(): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(HEADLIGHT_CONE_RADIUS, HEADLIGHT_CONE_REACH * 2, 14, 1, true);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const halfH = HEADLIGHT_CONE_REACH;
  for (let i = 0; i < pos.count; i++) {
    // ConeGeometry の頂点(Y=+halfH)がランプ根元、底面(Y=-halfH)が先端
    const t = Math.max(0, Math.min(1, (pos.getY(i) + halfH) / (2 * halfH)));
    const fade = t * t * 0.95;
    colors[i * 3 + 0] = fade;
    colors[i * 3 + 1] = fade * 0.98;
    colors[i * 3 + 2] = fade * 0.85;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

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

const PLAYER_ASSET_IDS = [
  'characters/player_sky',
  'characters/player_rose',
  'characters/player_green',
  'characters/player_yellow',
  'characters/player_purple',
  'characters/player_orange',
] as const;

const WEAPON_PART_FALLBACK: Record<string, string> = {
  fist: 'fist',
  pistol: 'pistol',
  dual_pistol: 'dual_pistol',
  smg: 'smg',
  shotgun: 'shotgun',
  flamethrower: 'flamethrower',
  rocket: 'rocket',
  grenade: 'fist',
  molotov: 'fist',
};

const VEHICLE_SKID_SIZE: Record<VehicleCategory, SkidSize> = {
  compact: 'small',
  sedan: 'medium',
  sports: 'medium',
  police: 'medium',
  ambulance: 'big',
  swat: 'big',
  truck: 'huge',
  firetruck: 'huge',
  train: 'huge',
  bus: 'huge',
  taxi: 'medium',
  tv_van: 'big',
  agent_car: 'medium',
  tank: 'huge',
  apc: 'huge',
  land_roamer: 'big',
  armed_land_roamer: 'big',
  hansya_car: 'medium',
  // 提供車種は類似車種と同じ規模（宣伝トラック=truck、軽トラック=compact、郵便配達バン=tv_van、ハチロク=sports、EV宅配=tv_van、高級ミニバン=tv_van）
  adtruck: 'huge',
  kei_truck: 'small',
  postvan: 'big',
  ae86: 'medium',
  ev_delivery_truck: 'big',
  luxury_minivan: 'big',
};

/**
 * 車両タイヤ痕サイズ取得
 *
 * 車両カテゴリに応じたタイヤ痕の幅・長さスケール区分を返す。
 * 大型車と小型車で路面に残るスキッドマークの太さを適切に変えるため。
 * @param category 車両カテゴリ
 * @returns タイヤ痕サイズ区分
 */
export function getVehicleSkidSize(category: VehicleCategory): SkidSize {
  return VEHICLE_SKID_SIZE[category] ?? 'medium';
}

/**
 * Sprite Stacking (3D積層クワッド) ベースの車両・プレイヤー・アイテム・VFX レンダラ
 * - topdown_25d_engine_spec.md 2章: 3D ワールド空間 Z 積層クワッド (squash = 1.0)
 * - 仕様 2.2節 Layer 2: 車両・歩行者の動的ドロップシャドウ（滞空高度連動オフセット）
 * - 仕様 2.3節: X-Ray 自機シルエットパス（GreaterDepth）
 * - 仕様 3章: 厳密な renderOrder / yOffset 規約
 */
/**
 * 歩行・ダッシュ速度に応じたテクスチャアニメサイクルレート（Hz）を算出する。
 * ダッシュ走行時に腕振りが過剰に高速化しないよう上限を抑えている。
 * @param speed 移動速度（m/s）
 * @returns アニメーションサイクルレート（Hz）
 */
export function computeWalkCycleRate(speed: number): number {
  return Math.min(8.5, Math.max(5.5, speed * 1.15));
}

/**
 * 表示幅から決めた縮尺でのスタック表示サイズ（静的プロップ・アイテム用）
 * @param meta スライスシートのメタ情報
 * @param pxToMeters 1px あたりの長さ [m]
 * @returns 表示サイズ（<id>.json の display で上書き可能）
 */
function scaledDisplaySize(meta: SpriteStackMetaEntry, pxToMeters: number): StackDisplaySize {
  return resolveStackDisplaySize(meta, {
    widthMeters: meta.sliceW * pxToMeters,
    lengthMeters: meta.sliceH * pxToMeters,
    heightMeters: meta.sliceCount * pxToMeters,
  });
}

const RENDER_CULL_RANGE_METERS = 160;

/**
 * 描画範囲外（カメラから 160m 超）かどうかを判定する
 * @param x 対象 X
 * @param y 対象 Y
 * @param camX カメラ中心 X
 * @param camY カメラ中心 Y
 * @param hasCam カメラ対象が存在するか
 * @returns 範囲外の場合 true
 */
function isOutOfRenderRange(x: number, y: number, camX: number, camY: number, hasCam: boolean): boolean {
  return hasCam && (Math.abs(x - camX) > RENDER_CULL_RANGE_METERS || Math.abs(y - camY) > RENDER_CULL_RANGE_METERS);
}

/**
 * 描画範囲外（カメラから 160m 超）の場合にメッシュと影を非表示にして true を返す
 * @param x 対象 X
 * @param y 対象 Y
 * @param camX カメラ中心 X
 * @param camY カメラ中心 Y
 * @param hasCam カメラ対象が存在するか
 * @param mesh 対象メッシュ
 * @param shadow 対象影メッシュ
 * @returns 範囲外の場合 true
 */
function hideIfOutOfRenderRange(
  x: number,
  y: number,
  camX: number,
  camY: number,
  hasCam: boolean,
  mesh: THREE.Object3D | undefined,
  shadow?: THREE.Object3D | undefined,
): boolean {
  if (!mesh || !isOutOfRenderRange(x, y, camX, camY, hasCam)) {
    return false;
  }
  mesh.visible = false;
  if (shadow) shadow.visible = false;
  return true;
}

const MAX_TIRE_SMOKES = 256;
const TIRE_SMOKE_VERT = /* glsl */ `
uniform float uTime;
attribute vec3 aOrigin;
attribute vec2 aTiming;
varying float vAlpha;
#ifdef SMOKE_SHADING
varying vec2 vSmokeQ;
varying vec2 vSmokeSeed;
varying float vSmokeLife;
#endif

void main() {
  float spawnTime = aTiming.x;
  float maxTtl = aTiming.y;
  float elapsed = uTime - spawnTime;
  float progress = maxTtl > 0.0 ? elapsed / maxTtl : 1.0;

  if (spawnTime < 0.0 || progress < 0.0 || progress >= 1.0) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float scale = 1.0 + progress * 1.4;
  vec3 worldPos = vec3(
    aOrigin.x + position.x * scale,
    aOrigin.y + elapsed * 0.7 + position.y * scale,
    aOrigin.z + position.z * scale
  );
  vAlpha = max(0.0, 0.55 * (1.0 - progress));
#ifdef SMOKE_SHADING
  vSmokeQ = uv * 2.0 - 1.0;
  vSmokeSeed = fract(aOrigin.xz * vec2(0.1373, 0.0917) + spawnTime * 0.37);
  vSmokeLife = progress;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
}
`;

// 煙のノイズ溶解と片側からの光（visual_update_daytime_tokyo_spec §8.1）。水平な円板: 板の X = ワールド X、板の Y = 奥（−Z）、正面 = 上
const TIRE_SMOKE_FRAG = /* glsl */ `
varying float vAlpha;
#ifdef SMOKE_SHADING
varying vec2 vSmokeQ;
varying vec2 vSmokeSeed;
varying float vSmokeLife;
${SMOKE_SHADING_FRAGMENT_FUNCS}
#endif

void main() {
  float alpha = vAlpha;
  vec3 col = vec3(0.945, 0.961, 0.976);
#ifdef SMOKE_SHADING
  alpha *= smokeShadeAlpha(vSmokeQ, vSmokeSeed, vSmokeLife);
  col *= smokeShadeLight(vSmokeQ, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, -1.0), vec3(0.0, 1.0, 0.0));
#endif
  if (alpha <= 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

/** 描画機能の指定（visual_update_daytime_tokyo_spec §12。省略した機能は無効） */
export interface SpriteStackRendererOptions {
  /** 車両の接地 AO（§3.4） */
  contactAo?: boolean;
  /** 煙のノイズ溶解と片側からの光（§8.1） */
  smokeShading?: boolean;
  /** 車両の煤・焦げ（§8.2） */
  vehicleSoot?: boolean;
  /** 衝突時の破片（§8.3） */
  collisionDebris?: boolean;
}

/**
 * SpriteStackRenderer
 *
 * ワールド内の地形、道路、建物、キャラクター、車両、爆発・弾道VFXを Three.js シーンへ同期・描画する。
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
  private readonly dynamicPointLights: THREE.PointLight[] = [];
  private readonly flamethrowerEmitTimers = new Map<string, number>();
  private readonly flameOriginTmp = new THREE.Vector3();
  private readonly flameDirTmp = new THREE.Vector3();
  private lastSkidPos = new Map<string, { x: number; y: number }>();
  private vehicleMeshes = new Map<string, THREE.Group>();
  private vehicleShadows = new Map<string, THREE.Mesh>();
  /** 建物・高架の影の場（影の中の車両・人物を暗くする） */
  private shadowField: ShadowField | null = null;
  /** 高架下の判定（高架下の車両・人物を暗くする。visual_update_daytime_tokyo_spec §7.5） */
  private underDeckField: UnderDeckField | null = null;
  /** 地点の雲の影の明るさ係数（visual_update_daytime_tokyo_spec §7.1。無効なら null） */
  private cloudShadeAt: ((x: number, y: number) => number) | null = null;
  /** 車両・人物ごとの現在の明るさ係数 */
  private readonly actorShades = new Map<string, number>();
  private playerMeshes = new Map<string, THREE.Group>();
  private playerShadows = new Map<string, THREE.Mesh>();
  private playerCorpseMeshes = new Map<string, THREE.Group>();
  private pedestrianMeshes = new Map<string, THREE.Group>();
  private pedestrianShadows = new Map<string, THREE.Mesh>();
  private xrayMesh: THREE.Mesh;
  private cameraMode: CameraMode = 'aerial';
  private pickupMeshes = new Map<string, THREE.Object3D>();
  private projectileGroup = new THREE.Group();
  private hazardGroup = new THREE.Group();
  private explosionGroup = new THREE.Group();
  private smokeGroup = new THREE.Group();
  private sparkGroup = new THREE.Group();
  private staticPropGroup = new THREE.Group();
  private trainGroup: THREE.Group | null = null;
  private readonly smokeMesh: THREE.InstancedMesh;
  private readonly smokeMat: THREE.ShaderMaterial;
  private readonly smokeOrigins = new Float32Array(MAX_TIRE_SMOKES * 3);
  private readonly smokeTimings = new Float32Array(MAX_TIRE_SMOKES * 2);
  private readonly smokeOriginAttr: THREE.InstancedBufferAttribute;
  private readonly smokeTimingAttr: THREE.InstancedBufferAttribute;
  private smokeCursor = 0;
  private smokeElapsed = 0;
  private readonly oilHazardGeo = new THREE.CircleGeometry(1.1, 10);
  private readonly mineHazardGeo = new THREE.CylinderGeometry(0.35, 0.4, 0.2, 8);
  private readonly oilHazardMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  private readonly mineHazardMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  private readonly oilHazardInstanced: THREE.InstancedMesh;
  private readonly mineHazardInstanced: THREE.InstancedMesh;
  private readonly projectileSphereGeo = new THREE.SphereGeometry(1, 6, 6);
  private readonly projectileSphereSharedMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private readonly projectileSphereInstanced: THREE.InstancedMesh;
  private readonly tmpMatrix4 = new THREE.Matrix4();
  private readonly tmpColor = new THREE.Color();
  private readonly rocketSamplesBuf: RocketProjectileSample[] = [];
  private readonly molotovSamplesBuf: MolotovProjectileSample[] = [];
  private readonly tracerSamplesBuf: TracerSample[] = [];
  private readonly molotovZonesBuf: MolotovFireZoneSample[] = [];
  private readonly molotovZonePool: MolotovFireZoneSample[] = [];
  private enableHeadlights: boolean;
  private stackGeoCache = new Map<string, THREE.BufferGeometry>();
  private fireZoneVfxAccum = 0.04;
  private fireZoneSmokeCounter = 0;
  private readonly activeIdsBuf = new Set<string>();
  private elevQueryWorld: WorldState | null = null;
  /**
   * 地形高度クエリの事前バインド関数（クロージャ生成回避用）
   * @param gx ワールド X 座標
   * @param gy ワールド Y 座標
   * @returns 地面高度（メートル）
   */
  private readonly boundGroundElevFn = (gx: number, gy: number): number =>
    this.elevQueryWorld?.getGroundElevationAt(gx, gy) ?? 0;

  /**
   * レンダラー初期化
   *
   * デカール・タイヤ痕・VFX・ライティングの各サブシステムと X-Ray シルエットメッシュを初期化しグループへ登録する。
   * 時間帯に応じたヘッドライト有無を設定し、全描画レイヤーを一括管理するため。
   * @param timeOfDay 初期時間帯モード
   * @param maxDecals デカールプールの最大保持数
   * @param options 描画機能の指定（visual_update_daytime_tokyo_spec §12。省略時は無効）
   */
  constructor(timeOfDay: TimeOfDay = 'noon', maxDecals = 2048, options: SpriteStackRendererOptions = {}) {
    this.contactAoEnabled = options.contactAo ?? false;
    this.vehicleSootEnabled = options.vehicleSoot ?? false;
    this.collisionDebrisEnabled = options.collisionDebris ?? false;
    const smokeShading = options.smokeShading ?? false;
    this.vfxPool.setSmokeShading(smokeShading);
    // 粒子は地点の地面標高を基準にする（渋谷の路面は標高 1.62m）
    this.vfxPool.setGroundHeightSource(this.boundGroundElevFn);
    this.decals = new DecalParticlePool(maxDecals);
    this.skidMarks = new SkidMarkSystem(Math.max(4096, maxDecals));
    this.enableHeadlights = getTimeOfDayPalette(timeOfDay).enableHeadlights;
    void this.assets.loadAll();

    // 仕様 2.3節: X-Ray 自機シルエットパス (GreaterDepth で遮蔽時のみ描画)
    const xrayMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthTest: true,
      depthFunc: THREE.GreaterDepth,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    // 仕様 2.3節: X-Ray 自機シルエットパス (カメラ視線に正対する平面を GreaterDepth で描画)
    this.xrayMesh = new THREE.Mesh(new THREE.PlaneGeometry(XRAY_PLANE_WIDTH, XRAY_PLANE_HEIGHT), xrayMat);
    this.xrayMesh.renderOrder = RENDER_LAYERS.XRAY.renderOrder;
    this.xrayMesh.visible = false;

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
    for (let i = 0; i < MAX_TIRE_SMOKES; i++) {
      this.smokeTimings[i * 2] = -1;
      this.smokeTimings[i * 2 + 1] = 0.35;
    }
    const smokeGeo = new THREE.CircleGeometry(0.32, 8);
    smokeGeo.rotateX(-Math.PI / 2);
    this.smokeOriginAttr = new THREE.InstancedBufferAttribute(this.smokeOrigins, 3);
    this.smokeTimingAttr = new THREE.InstancedBufferAttribute(this.smokeTimings, 2);
    this.smokeOriginAttr.setUsage(THREE.DynamicDrawUsage);
    this.smokeTimingAttr.setUsage(THREE.DynamicDrawUsage);
    smokeGeo.setAttribute('aOrigin', this.smokeOriginAttr);
    smokeGeo.setAttribute('aTiming', this.smokeTimingAttr);
    this.smokeMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, ...getSmokeShadingUniforms() },
      defines: smokeShading ? { SMOKE_SHADING: '' } : {},
      vertexShader: TIRE_SMOKE_VERT,
      fragmentShader: TIRE_SMOKE_FRAG,
      transparent: true,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, this.smokeMat, MAX_TIRE_SMOKES);
    this.smokeMesh.frustumCulled = false;
    this.smokeMesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    const identityMat = new THREE.Matrix4();
    for (let i = 0; i < MAX_TIRE_SMOKES; i++) {
      this.smokeMesh.setMatrixAt(i, identityMat);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    this.smokeGroup.add(this.smokeMesh);

    this.group.add(
      this.decals.mesh,
      this.skidMarks.mesh,
      this.staticPropGroup,
      this.hazardGroup,
      this.projectileGroup,
      this.explosionGroup,
      this.smokeGroup,
      this.sparkGroup,
      this.vfxPool.group,
      this.explosionVfx.group,
      this.muzzleVfx.group,
      this.rocketTrailVfx.group,
      this.molotovVfx.group,
      this.flamethrowerVfx.group,
      this.lightningRenderer.group,
      this.xrayMesh,
    );

    for (let i = 0; i < 6; i++) {
      const pointLight = new THREE.PointLight(0xff8822, 0, 8.5, 2.0);
      this.dynamicPointLights.push(pointLight);
      this.group.add(pointLight);
    }
  }

  /**
   * 時間帯ライティングに応じたヘッドライト有効化フラグの即時切替
   * @param timeOfDay 新しい時間帯モード（noon / dusk / night）
   */
  setTimeOfDay(timeOfDay: TimeOfDay): void {
    this.enableHeadlights = getTimeOfDayPalette(timeOfDay).enableHeadlights;
    for (const mesh of this.vehicleMeshes.values()) {
      for (const cone of (mesh.userData.headlights as THREE.Mesh[] | undefined) ?? [])
        cone.visible = this.enableHeadlights;
    }
  }

  /**
   * スプライトスタックジオメトリ取得・キャッシュ生成
   *
   * アセットキーと寸法パラメータをキーとして積層 BufferGeometry をキャッシュから取得または新規生成する。
   * 同一車種の複数車両やプロップでジオメトリを共有しメモリと生成コストを削減するため。
   * @param key アセット識別キー
   * @param size 表示サイズ（幅・奥行き・高さ [m]）
   * @param yBase 基準 Y オフセット
   * @returns キャッシュ済み BufferGeometry、メタ未ロード時は null
   */
  private getOrCreateStackGeometry(key: string, size: StackDisplaySize, yBase = 0): THREE.BufferGeometry | null {
    const { widthMeters, lengthMeters, heightMeters } = size;
    const cacheKey = `${key}|${widthMeters}|${lengthMeters}|${heightMeters}|${yBase}`;
    const cached = this.stackGeoCache.get(cacheKey);
    if (cached) return cached;

    const meta = this.assets.getMeta(key);
    if (!meta) return null;

    const geo = createSpriteStackGeometry({
      sliceW: meta.sliceW,
      sliceH: meta.sliceH,
      sliceCount: meta.sliceCount,
      widthMeters,
      lengthMeters,
      heightMeters,
      yBase,
    });
    this.stackGeoCache.set(cacheKey, geo);
    return geo;
  }

  /**
   * 人物スタックの表示サイズ
   *
   * 幅 1.35m の枠に引き伸ばし、高さは同じピクセル縮尺（1 スライス = 1px）で積む。<id>.json の display で上書きできる。
   * @param key アセット識別キー
   * @param lengthMeters 奥行き [m]（立ち姿 1.35m / ダウン姿 1.68m）
   * @returns 表示サイズ（メタ未ロード時は高さ 0）
   */
  private characterDisplaySize(key: string, lengthMeters: number): StackDisplaySize {
    const meta = this.assets.getMeta(key);
    const widthMeters = 1.35;
    const base = { widthMeters, lengthMeters, heightMeters: meta ? (meta.sliceCount * widthMeters) / meta.sliceW : 0 };
    return meta ? resolveStackDisplaySize(meta, base) : base;
  }

  /**
   * 車両スプライトスタック昇格
   *
   * 仮のボックス積層メッシュで生成された車両グループを、ロード済みスライスシートのメッシュへ差し替える。
   * 非同期アセットロード完了前でも即座に車両を描画し、準備完了後に高精細モデルへ切り替えるため。
   * @param g 車両メッシュグループ
   * @param category 車両カテゴリ
   */
  private upgradeVehicleToSpriteStack(g: THREE.Group, category: VehicleCategory): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const key = `vehicles/${category}`;
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return;

    // 全アセット共通の 1px = STACK_METERS_PER_PX の正方ピクセルで描き、1 スライス = 1px 持ち上げる (SpriteCook 方式)
    // 表示サイズは絵のピクセル数（1px = 0.1m）が既定。<id>.json の display で上書きできる
    const size = resolveStackDisplaySize(meta);
    const geo = this.getOrCreateStackGeometry(key, size, RENDER_LAYERS.VEHICLE.yOffset);
    if (!geo) return;
    this.attachStackMesh(g, geo, tex, RENDER_LAYERS.VEHICLE.renderOrder);
    // 損傷象限と耐久比から凹み・歪みを描くシェーダ（collision_dent_shadow_and_vehicle_tuning_spec §2）
    const stackMesh = g.userData.stackMesh as THREE.Mesh;
    attachVehicleDentShader(stackMesh.material as THREE.MeshLambertMaterial, { soot: this.vehicleSootEnabled });
    g.userData.sliceCount = meta.sliceCount;
    g.userData.dentKey = '';
    this.placeVehicleLights(g, category, resolveVehicleLightLayout(meta.lights, size, RENDER_LAYERS.VEHICLE.yOffset));
    g.userData.displaySize = size;
    g.userData.usingSpriteStack = true;
    g.userData.damageState = 'normal';
  }

  /**
   * 積層メッシュ差し替え装着
   *
   * グループ内のフォールバックボディを削除し、生成したスプライトスタックメッシュを追加する。
   * 車両・キャラクター・プロップの昇格処理でメッシュ差し替え手順を共通化するため。
   * @param g 対象メッシュグループ
   * @param geo 積層ジオメトリ
   * @param tex スライスシートテクスチャ
   * @param renderOrder 描画順序
   */
  private attachStackMesh(g: THREE.Group, geo: THREE.BufferGeometry, tex: THREE.Texture, renderOrder: number): void {
    const bodyGroup = g.userData.bodyGroup as THREE.Group | undefined;
    if (bodyGroup) g.remove(bodyGroup);

    const stackMesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    stackMesh.renderOrder = renderOrder;
    g.add(stackMesh);
    g.userData.stackMesh = stackMesh;
  }

  /**
   * キャラクタースプライトスタック昇格
   *
   * フォールバック円柱メッシュのキャラクターグループを、立ち・ダウン状態のスプライトスタックメッシュへ差し替える。
   * アセット準備完了後にシームレスにピクセルアート積層表現へ移行するため。
   * @param g キャラクターメッシュグループ
   */
  private upgradeCharacterToSpriteStack(g: THREE.Group): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const baseKey = g.userData.baseKey as string | undefined;
    if (!baseKey) return;
    const tex = this.assets.getTexture(baseKey);
    if (!tex) return;

    const geo = this.getOrCreateStackGeometry(baseKey, this.characterDisplaySize(baseKey, 1.35), 0);
    if (!geo) return;
    this.attachStackMesh(g, geo, tex, RENDER_LAYERS.PED.renderOrder);

    const downedKey = `${baseKey}_downed`;
    const downedTex = this.assets.getTexture(downedKey);
    const downedGeo = downedTex
      ? this.getOrCreateStackGeometry(downedKey, this.characterDisplaySize(downedKey, 1.68), 0)
      : null;
    if (downedTex && downedGeo) {
      const downedMesh = new THREE.Mesh(downedGeo, createSpriteStackMaterial(downedTex));
      downedMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
      downedMesh.visible = false;
      g.add(downedMesh);
      g.userData.downedStackMesh = downedMesh;
    }

    g.userData.usingSpriteStack = true;
    g.userData.lastAppliedShade = undefined;
    this.applyCharacterDownedPose(g, Boolean(g.userData.isDowned));
  }

  /**
   * キャラクターダウン姿勢適用
   *
   * ダウン・死亡・スタン状態に応じて専用ダウンメッシュの表示切替またはフォールバックメッシュの90度倒伏を行う。
   * スプライトスタック版とフォールバック版の双方で静止した倒伏表現を維持するため。
   * @param g キャラクターメッシュグループ
   * @param downed ダウン状態かどうか
   */
  private applyCharacterDownedPose(g: THREE.Group, downed: boolean): void {
    g.userData.isDowned = downed;
    const stackMesh = g.userData.stackMesh as THREE.Mesh | undefined;
    const downedStackMesh = g.userData.downedStackMesh as THREE.Mesh | undefined;
    if (stackMesh && downedStackMesh) {
      stackMesh.visible = !downed;
      downedStackMesh.visible = downed;
      stackMesh.rotation.z = 0;
      stackMesh.position.y = 0;
      downedStackMesh.rotation.z = 0;
      downedStackMesh.position.y = 0;
      return;
    }

    const visual = (stackMesh as THREE.Object3D | undefined) ?? (g.userData.bodyGroup as THREE.Object3D | undefined);
    if (!visual) return;
    if (downed) {
      visual.rotation.z = Math.PI / 2;
      // 1.35m クワッドを90度倒した際に下端が地面(PED.yOffset)と重ならないよう半長分持ち上げる
      visual.position.y = 0.675;
    } else {
      visual.rotation.z = 0;
      visual.position.y = 0;
    }
  }

  /**
   * キャラクター合成テクスチャ更新
   *
   * 移動速度に応じた歩行フレームと装備武器の組み合わせが変わった場合のみ合成テクスチャを再割り当てする。
   * 毎フレームのマテリアル更新やキャンバス合成を回避し描画負荷を抑えるため。
   * @param mesh キャラクターメッシュグループ
   * @param speed 現在の移動速度（m/s）
   * @param weaponId 装備中武器 ID
   * @param elapsedSec ワールド経過時間（秒）
   */
  private updateCharacterTexture(mesh: THREE.Group, speed: number, weaponId: string, elapsedSec: number): void {
    if (mesh.userData.isDowned) return;
    const stackMesh = mesh.userData.stackMesh as THREE.Mesh | undefined;
    const baseKey = mesh.userData.baseKey as string | undefined;
    if (!stackMesh || !baseKey || !this.assets.ready) return;

    const walkRate = computeWalkCycleRate(speed);
    const walkIdx = speed > 0.4 ? Math.floor(elapsedSec * walkRate) % 4 : 0;
    const weaponKey = WEAPON_PART_FALLBACK[weaponId] ?? 'fist';
    const partKey = `${walkIdx}|${weaponKey}`;
    if (mesh.userData.partKey !== partKey) {
      const composed = this.assets.getComposedCharacterTexture(baseKey, walkIdx, weaponKey);
      if (composed) {
        const mat = stackMesh.material as THREE.MeshLambertMaterial;
        mat.map = composed;
        mat.needsUpdate = true;
      }
      mesh.userData.partKey = partKey;
    }
  }

  /**
   * アクター外見情報取得
   *
   * プレイヤーまたは NPC アクターの種別・ロールに応じたベースアセットキーとフォールバック色を返す。
   * プレイヤーと歩行者の描画初期化で外見解決ロジックを一元化するため。
   * @param actor キャラクターアクター
   * @returns ベースアセットキーとフォールバック色
   */
  private getActorAppearance(actor: CharacterActor): { baseKey: string; fallbackColor: string | number } {
    if (actor instanceof PlayerActor) {
      return {
        baseKey: PLAYER_ASSET_IDS[actor.colorIndex % PLAYER_ASSET_IDS.length],
        fallbackColor: PLAYER_COLORS[actor.colorIndex % PLAYER_COLORS.length],
      };
    }
    return this.getRoleAppearance(actor.role, actor.id);
  }

  /**
   * ロール別外見情報取得
   *
   * 警察・救急・消防・反社勢・一般市民などのロールと ID から適切なアセットキーと色を決定する。
   * 役職ごとの識別性と一般市民のバリエーションを確保するため。
   * @param role アクターロール
   * @param id アクター識別子
   * @returns ベースアセットキーとフォールバック色
   */
  private getRoleAppearance(role: ActorRole, id: string): { baseKey: string; fallbackColor: string | number } {
    if (role === 'cop' || role === 'swat_trooper' || role === 'soldier') {
      return { baseKey: 'characters/police_officer', fallbackColor: 0x1e3a8a };
    }
    if (role === 'paramedic') {
      return { baseKey: 'characters/ped_casual', fallbackColor: 0xf8fafc };
    }
    if (role === 'firefighter') {
      return { baseKey: PED_SUIT_ASSET_KEY, fallbackColor: 0xdc2626 };
    }
    if (role === 'hansya_member' || role === 'agent') {
      return { baseKey: PED_SUIT_ASSET_KEY, fallbackColor: 0x475569 };
    }
    const useSuit = id.charCodeAt(id.length - 1) % 2 === 0;
    return useSuit
      ? { baseKey: PED_SUIT_ASSET_KEY, fallbackColor: 0x475569 }
      : { baseKey: 'characters/ped_casual', fallbackColor: 0xf4f4f5 };
  }

  /**
   * アクター位置の地面高度をキャッシュ付きで取得する
   * @param actor キャラクターアクター
   * @param mesh キャラクターメッシュグループ
   * @param world ワールド状態
   * @returns 地面高度（メートル）
   */
  private resolveActorGroundZ(actor: CharacterActor, mesh: THREE.Group, world: WorldState): number {
    if (mesh.userData.lastGroundX === actor.x && mesh.userData.lastGroundY === actor.y) {
      return mesh.userData.lastGroundZ as number;
    }
    const groundZ = world.getGroundElevationAt(actor.x, actor.y);
    mesh.userData.lastGroundX = actor.x;
    mesh.userData.lastGroundY = actor.y;
    mesh.userData.lastGroundZ = groundZ;
    return groundZ;
  }

  /**
   * キャラクター表示状態同期
   *
   * 生存・搭乗・ダウン状態に応じてキャラクターメッシュと接地影の可視性・位置・向き・アニメーションを同期する。
   * プレイヤーと歩行者で共通のキャラクター描画同期処理を再利用するため。
   * @param actor キャラクターアクター
   * @param mesh キャラクターメッシュグループ
   * @param shadow 接地影メッシュ
   * @param world ワールド状態
   * @param isDownedDead 死亡ダウン状態として表示するか
   * @param dt 経過時間（秒）
   */
  private syncCharacterActorVisual(
    actor: CharacterActor,
    mesh: THREE.Group,
    shadow: THREE.Mesh | undefined,
    world: WorldState,
    isDownedDead: boolean,
    dt = 0,
  ): void {
    this.upgradeCharacterToSpriteStack(mesh);
    const isAliveOnFoot = actor.alive && actor.vehicleId === null;
    const isStunnedOrDowned = isAliveOnFoot && (actor.downed || actor.stunTimer > 0);
    const isDowned = isDownedDead || isStunnedOrDowned;
    const isVisible = isAliveOnFoot || isDownedDead;
    mesh.visible = isVisible;
    const groundZ = this.resolveActorGroundZ(actor, mesh, world);
    const showShadow = (isAliveOnFoot && !isStunnedOrDowned) || (isVisible && actor.z > groundZ + 0.05);
    if (shadow) shadow.visible = showShadow;
    if (!isVisible) return;

    this.applyCharacterShade(mesh, this.stepSinglePointShade(actor.id, actor.x, actor.y, actor.z, dt));
    const recoilOffset = this.stepCharacterRecoil(mesh, isDowned, dt);
    const punchProgress = this.stepCharacterPunch(mesh, actor.punchTimer, isDowned, dt);
    const punchForwardOffset = Math.sin(punchProgress * Math.PI) * 0.38;
    const netForward = punchForwardOffset - recoilOffset;
    const drawZ = isDownedDead ? Math.max(groundZ, actor.z) : actor.z;
    mesh.position.set(
      actor.x + Math.cos(actor.angle) * netForward,
      drawZ + RENDER_LAYERS.PED.yOffset,
      actor.y + Math.sin(actor.angle) * netForward,
    );
    mesh.rotation.y = -actor.angle;
    mesh.scale.setScalar(actor.invisTimer > 0 ? 0.85 : 1.0);
    this.applyCharacterDownedPose(mesh, isDowned);

    const activeWeaponId = actor.getActiveWeaponSlot().id;
    const speed = isDowned ? 0 : Math.hypot(actor.vx, actor.vy);
    const visualSpeed = punchProgress > 0 ? Math.max(speed, 2.0) : speed;
    this.updateCharacterTexture(mesh, visualSpeed, activeWeaponId, world.elapsedSec);
    this.applyCharacterWalkMotion(mesh, speed, isDowned, world.elapsedSec, punchProgress);
    this.syncActorShadow(shadow, actor, groundZ, showShadow);
    this.emitCharacterFireVfx(actor, mesh, dt);
  }

  /**
   * 炎上中のプレイヤー・NPC の体から延焼炎・動的ライトを発生させる。
   * @param actor 対象キャラクター
   * @param mesh キャラクターメッシュグループ
   * @param dt 経過時間（秒）
   */
  private emitCharacterFireVfx(actor: CharacterActor, mesh: THREE.Group, dt: number): void {
    if (!actor.alive || !actor.onFire || dt <= 0) {
      mesh.userData.fireVfxAccum = 0.07;
      return;
    }
    const prev = typeof mesh.userData.fireVfxAccum === 'number' ? mesh.userData.fireVfxAccum : 0.07;
    const accum = prev + dt;
    if (accum < 0.07) {
      mesh.userData.fireVfxAccum = accum;
      return;
    }
    mesh.userData.fireVfxAccum = accum % 0.07;
    this.vfxPool.spawnFireZoneFlame(actor.x, actor.y, 0.35, false);
    this.lightPool.spawnLight({ x: actor.x, y: actor.y, z: 0.8, kind: 'fire', ttl: 0.14 });
  }

  /**
   * 素手パンチモーションタイマーを更新し、0〜1 の進行度を返す。
   * @param mesh キャラクターメッシュグループ
   * @param actorPunchTimer アクター側のパンチ残時間（秒）
   * @param isDowned ダウン中かどうか
   * @param dt 経過時間（秒）
   * @returns パンチモーション進行度（0 = 非パンチ, 0〜1 = パンチ中）
   */
  private stepCharacterPunch(mesh: THREE.Group, actorPunchTimer: number, isDowned: boolean, dt: number): number {
    const prevTimer = typeof mesh.userData.punchTimer === 'number' ? mesh.userData.punchTimer : 0;
    const nextTimer = Math.max(actorPunchTimer, prevTimer > 0 ? Math.max(0, prevTimer - dt) : 0);
    mesh.userData.punchTimer = nextTimer;
    if (nextTimer <= 0 || isDowned) return 0;
    return Math.min(1, nextTimer / 0.24);
  }

  /**
   * 発砲リコイルタイマーを減算し、後方引き込みオフセット量を返す。
   * @param mesh キャラクターメッシュグループ
   * @param isDowned ダウン中かどうか
   * @param dt 経過時間（秒）
   * @returns 後方オフセット量（メートル）
   */
  private stepCharacterRecoil(mesh: THREE.Group, isDowned: boolean, dt: number): number {
    const recoilTimer = typeof mesh.userData.recoilTimer === 'number' ? mesh.userData.recoilTimer : 0;
    const nextRecoil = recoilTimer > 0 ? Math.max(0, recoilTimer - dt) : 0;
    mesh.userData.recoilTimer = nextRecoil;
    return nextRecoil > 0 && !isDowned ? Math.min(0.22, nextRecoil * 0.9) : 0;
  }

  /**
   * 歩行速度に応じた軽微な左右ステップ揺れと上下バウンドを適用する。
   * @param mesh キャラクターメッシュグループ
   * @param speed 移動速度（m/s）
   * @param isDowned ダウン中かどうか
   * @param elapsedSec ワールド経過秒
   * @param punchProgress パンチモーション進行度
   */
  private applyCharacterWalkMotion(
    mesh: THREE.Group,
    speed: number,
    isDowned: boolean,
    elapsedSec: number,
    punchProgress = 0,
  ): void {
    const stackMesh = mesh.userData.stackMesh as THREE.Mesh | undefined;
    if (!stackMesh || isDowned) return;
    if (punchProgress > 0) {
      const swing = Math.sin(punchProgress * Math.PI);
      stackMesh.rotation.z = -0.35 * swing;
      stackMesh.rotation.y = 0.55 * swing;
      stackMesh.position.y = 0.05 * swing;
      return;
    }
    if (speed > 0.4) {
      stackMesh.rotation.z = -0.26;
      stackMesh.rotation.y = Math.sin(elapsedSec * 10) * 0.06;
      stackMesh.position.y = Math.abs(Math.sin(elapsedSec * 10)) * 0.04;
    } else {
      stackMesh.rotation.z = 0;
      stackMesh.rotation.y = 0;
      stackMesh.position.y = 0;
    }
  }

  /**
   * キャラクター接地影同期
   * @param shadow 影メッシュ
   * @param actor キャラクターアクター
   * @param groundZ 地面標高
   * @param visible 表示フラグ
   * @description 歩行状態かつスタン中でない場合に接地影の座標を更新する。
   */
  private syncActorShadow(
    shadow: THREE.Mesh | undefined,
    actor: CharacterActor,
    groundZ: number,
    visible: boolean,
  ): void {
    if (!shadow || !visible) return;
    const sPos = computeDropShadowOffset(actor.x, actor.y, actor.z, groundZ);
    shadow.position.set(sPos.x, sPos.groundY, sPos.y);
    const heightAboveGround = Math.max(0, actor.z - groundZ);
    const shadowFactor = Math.max(0.4, 1 - (heightAboveGround / 18.0) * 0.5);
    shadow.scale.set(shadowFactor, shadowFactor, 1);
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
    const geo = this.getOrCreateStackGeometry(key, scaledDisplaySize(meta, pxToMeters), 0);
    if (!geo) return null;

    const mesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    mesh.position.set(x, z + RENDER_LAYERS.VEHICLE.yOffset, y);
    mesh.rotation.y = -angleRad;
    mesh.renderOrder = RENDER_LAYERS.VEHICLE.renderOrder;
    this.staticPropGroup.add(mesh);
    return mesh;
  }

  /**
   * 車両メッシュグループ生成
   *
   * 指定カテゴリの車両向けにフォールバック積層ボディ・サイレン・ブレーキランプ・運転席ドア・ヘッドライトを構築する。
   * テクスチャ読み込み前でも即座に描画でき、準備完了後にスプライトスタックへ昇格できるようにするため。
   * @param category 車両カテゴリ
   * @returns 構築された車両メッシュグループ
   */
  private createVehicleStack(category: VehicleCategory): THREE.Group {
    const spec = VEHICLES[category];
    const g = new THREE.Group();
    const bodyGroup = new THREE.Group();
    const layers = 6;
    const baseColor = new THREE.Color(spec.colorHex);

    for (let i = 0; i < layers; i++) {
      bodyGroup.add(this.createVehicleFallbackSlice(spec, baseColor, category, i));
    }
    g.add(bodyGroup);
    g.userData.bodyGroup = bodyGroup;
    g.userData.category = category;
    // 灯火はテクスチャ読み込み前は物理寸法の前面・後面・屋根に置き、スプライトスタック昇格時にメタの位置へ置き直す
    this.placeVehicleLights(g, category, resolveVehicleLightLayout(undefined, spec, 0));
    this.upgradeVehicleToSpriteStack(g, category);

    if (category !== 'train') {
      const damageMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.75 }),
      );
      damageMarker.position.set(spec.lengthMeters * 0.25, 1.5, 0);
      damageMarker.visible = false;
      g.userData.damageMarker = damageMarker;
      g.add(damageMarker);

      // 運転席側ドア開閉デルタ用ピボット (vehicle_physics_spec 5.3節)
      const doorPivot = new THREE.Group();
      doorPivot.position.set(spec.lengthMeters * 0.15, 0.58, spec.widthMeters * 0.5);
      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(spec.lengthMeters * 0.28, 0.42, 0.12),
        new THREE.MeshLambertMaterial({ color: baseColor.clone().multiplyScalar(0.9) }),
      );
      doorPanel.position.set(-spec.lengthMeters * 0.14, 0, 0);
      doorPivot.add(doorPanel);
      g.userData.driverDoor = doorPivot;
      g.add(doorPivot);
    }
    return g;
  }

  /**
   * 車両の灯火（回転灯・ブレーキランプ・ヘッドライト光条）の配置
   *
   * 既存の灯火を取り除き、灯火位置ごとに作り直す。回転灯は緊急車両だけ、ブレーキランプと光条は電車以外に付ける。
   * 灯火位置は 4面図と灯火マスクからアセットパイプラインが求め、atlas メタの lights に入っている。
   * @param g 車両グループ
   * @param category 車両カテゴリ
   * @param layout 灯火のローカル位置
   */
  private placeVehicleLights(g: THREE.Group, category: VehicleCategory, layout: VehicleLightLayout): void {
    const old = [
      ...((g.userData.sirenLights as THREE.Mesh[] | undefined) ?? []),
      ...((g.userData.brakeLights as THREE.Mesh[] | undefined) ?? []),
      ...((g.userData.headlights as THREE.Mesh[] | undefined) ?? []),
      ...(g.userData.sirenGroundWash ? [g.userData.sirenGroundWash as THREE.Mesh] : []),
    ];
    for (const m of old) {
      g.remove(m);
      m.traverse((o) => {
        if (o instanceof THREE.Sprite) o.material.dispose();
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    }
    g.userData.sirenLights = [];
    g.userData.brakeLights = [];
    g.userData.headlights = [];
    g.userData.sirenGroundWash = undefined;

    if (SIREN_CATEGORIES.has(category)) {
      // 回転灯 VFX（マゼンダ=回転式の対向光束、青=点滅式の放射グレア）と路面照射（env_water_grass_and_emergency_vfx_spec §5）
      g.userData.sirenLights = layout.siren.map((l) => {
        const light = createSirenLight(l);
        g.add(light);
        return light;
      });
      const wash = createSirenGroundWash();
      g.add(wash);
      g.userData.sirenGroundWash = wash;
    }
    if (category === 'train') return;

    // ブレーキランプ (vehicle_physics_spec 5.3節)。尾灯の範囲に重ねる
    g.userData.brakeLights = layout.tail.map((l) => {
      const brake = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(l.size.x, 0.05), Math.max(l.size.y, 0.05), Math.max(l.size.z, 0.05)),
        new THREE.MeshBasicMaterial({ color: 0xff1e42 }),
      );
      brake.position.copy(l.position);
      brake.visible = false;
      g.add(brake);
      return brake;
    });

    // Dusk / Night モード用ヘッドライト VFX（グラデーションボリュームビーム＋レンズ発光グレア）
    const headlightGeo = createHeadlightBeamGeometry();
    g.userData.headlights = layout.head.map((l) => {
      const cone = new THREE.Mesh(
        headlightGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfef9c3,
          vertexColors: true,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      cone.rotation.z = Math.PI / 2;
      cone.position.set(l.position.x + HEADLIGHT_CONE_REACH, l.position.y, l.position.z);
      const lensGlare = new THREE.Mesh(
        new THREE.CircleGeometry(0.24, 10),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      lensGlare.position.set(0, HEADLIGHT_CONE_REACH, 0);
      lensGlare.rotation.x = Math.PI / 2;
      cone.add(lensGlare);
      cone.visible = this.enableHeadlights;
      g.add(cone);
      return cone;
    });
  }

  /**
   * 車両フォールバック層メッシュ生成
   *
   * アセット未ロード時に使用する直方体スライス1層分のメッシュを生成する。
   * 上層キャビンを絞って車両らしいシルエットを仮表現するため。
   * @param spec 車両スペック定義
   * @param baseColor 車体基準色
   * @param category 車両カテゴリ
   * @param layerIdx 積層インデックス（0〜5）
   * @returns 1層分のボックスメッシュ
   */
  private createVehicleFallbackSlice(
    spec: (typeof VEHICLES)[VehicleCategory],
    baseColor: THREE.Color,
    category: VehicleCategory,
    layerIdx: number,
  ): THREE.Mesh {
    const isUpper = layerIdx >= 4;
    const shrink = isUpper ? 0.72 : 1.0;
    const widthScale = isUpper ? 0.82 : 1.0;
    const geo = new THREE.BoxGeometry(spec.lengthMeters * shrink, 0.24, spec.widthMeters * widthScale);
    const c = baseColor.clone().multiplyScalar(0.75 + layerIdx * 0.05);
    if (layerIdx === 4 && category !== 'truck') {
      c.setHex(0x1e293b);
    }
    const slice = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c }));
    slice.position.y = RENDER_LAYERS.VEHICLE.yOffset + layerIdx * 0.24;
    return slice;
  }

  /**
   * 車両接地影メッシュ生成
   *
   * 車両の全長・全幅に合わせた半透明の平面シャドウメッシュを生成する。
   * 車両の立体感と地面への接地感（ジャンプ時の浮遊感）を強調するため。
   * @returns 車両用ドロップシャドウメッシュ
   */
  private createVehicleShadow(): THREE.Mesh {
    // 車体の高さで投影した凸包（最大 8 頂点）を毎フレーム書き換える扇形（shadow_sfx_and_casual_controls_spec §1.2）
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VEHICLE_SHADOW_MAX_POINTS * 3), 3));
    const index: number[] = [];
    for (let i = 1; i + 1 < VEHICLE_SHADOW_MAX_POINTS; i++) index.push(0, i, i + 1);
    geo.setIndex(index);
    // 建物の影と共有のマテリアル（ステンシルで重なりを二重に濃くしない）
    const m = new THREE.Mesh(geo, getWorldShadowMaterial());
    m.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;
    m.frustumCulled = false;
    return m;
  }

  /** 車両の接地 AO を描くか（visual_update_daytime_tokyo_spec §3.4） */
  private readonly contactAoEnabled: boolean;
  /** 車両の煤・焦げを描くか（§8.2） */
  private readonly vehicleSootEnabled: boolean;
  /** 衝突時の破片を出すか（§8.3） */
  private readonly collisionDebrisEnabled: boolean;
  /** 耐久度に応じた演出の判定の書き込み先（毎フレームの割り当てを避ける） */
  private readonly vehicleDamageFx: VehicleDamageEffects = {
    tireSparks: false,
    smoke: false,
    darkSmoke: false,
    fire: false,
  };
  /** 車両の接地 AO の共有マテリアル（初回に生成） */
  private contactAoMaterial: THREE.MeshBasicMaterial | null = null;
  /** 車両の接地 AO の共有ジオメトリ（1m 四方の水平な板） */
  private contactAoGeometry: THREE.PlaneGeometry | null = null;

  /**
   * 車両の接地 AO（車体中心の真下の楕円の暗がり）を作る
   * 影メッシュ（原点・単位変換）の子にして、影と同じく表示・破棄されるようにする。ステンシルは使わない。
   * @returns 接地 AO メッシュ
   */
  private createVehicleContactAo(): THREE.Mesh {
    if (!this.contactAoMaterial || !this.contactAoGeometry) {
      const geo = new THREE.PlaneGeometry(1, 1);
      geo.rotateX(-Math.PI / 2);
      this.contactAoGeometry = geo;
      this.contactAoMaterial = new THREE.MeshBasicMaterial({
        color: 0x000000,
        map: createRadialAlphaTexture(32, (r) => (r < 1 ? 1 - r * r : 0)),
        transparent: true,
        opacity: CONTACT_AO_OPACITY,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
    }
    const m = new THREE.Mesh(this.contactAoGeometry, this.contactAoMaterial);
    m.name = 'vehicleContactAo';
    m.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;
    m.frustumCulled = false;
    return m;
  }

  private readonly vehicleShadowTmpX = new Float64Array(8);
  private readonly vehicleShadowTmpY = new Float64Array(8);

  /**
   * 車両の投影シャドウの頂点更新（足元の矩形を車体の下端・上端の高さ分ずらした凸包）
   * @param shadow 車両の影メッシュ
   * @param v 車両エンティティ
   * @param size 車両の表示サイズ
   * @param size.lengthMeters 車両の長さ（メートル）
   * @param size.widthMeters 車両の幅（メートル）
   * @param size.heightMeters 車両の高さ（メートル）
   * @param groundZ 足元の地面の高さ
   */
  private updateVehicleShadow(
    shadow: THREE.Mesh,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    size: { lengthMeters: number; widthMeters: number; heightMeters?: number },
    groundZ: number,
  ): void {
    const bottom = Math.max(0, v.z - groundZ);
    const top = bottom + (size.heightMeters ?? 1.5);
    fillOrientedBoxShadowPositions(
      this.vehicleShadowTmpX,
      this.vehicleShadowTmpY,
      v.x,
      v.y,
      v.angle,
      size.lengthMeters,
      size.widthMeters,
      bottom,
      top,
    );
    const pos = shadow.geometry.getAttribute('position') as THREE.BufferAttribute;
    const y = groundZ + RENDER_LAYERS.SHADOW.yOffset;
    for (let i = 0; i < VEHICLE_SHADOW_MAX_POINTS; i++) {
      pos.setXYZ(i, this.vehicleShadowTmpX[i], y, this.vehicleShadowTmpY[i]);
    }
    pos.needsUpdate = true;
    shadow.visible = true;
    const ao = shadow.userData.contactAo as THREE.Mesh | undefined;
    if (ao) {
      const t = computeVehicleContactAoTransform(v.x, v.y, v.angle, size.lengthMeters, size.widthMeters, groundZ);
      ao.position.set(t.x, t.y, t.z);
      ao.rotation.set(0, t.rotationY, 0);
      ao.scale.set(t.scaleX, 1, t.scaleZ);
    }
  }

  /**
   * 建物・高架の影の場を設定する（影の中の車両・人物を暗くする。shadow_sfx_and_casual_controls_spec §1.4）
   * @param field 影の場（無ければ null）
   */
  setShadowField(field: ShadowField | null): void {
    this.shadowField = field;
  }

  /**
   * 高架下の判定を設定する（高架下の車両・人物を UNDER_VIADUCT_BRIGHTNESS 倍に暗くする。visual_update_daytime_tokyo_spec §7.5）
   * @param field 高架下の判定（無ければ null）
   */
  setUnderDeckField(field: UnderDeckField | null): void {
    this.underDeckField = field;
  }

  /**
   * 雲の影の明るさ係数を返す関数を設定する（建物影の係数と掛け合わせる。visual_update_daytime_tokyo_spec §7.1・§7.4）
   * 毎フレーム呼ぶため、関数はアロケーションしないこと。
   * @param fn 地点の明るさ係数（無効なら null）
   */
  setCloudShade(fn: ((x: number, y: number) => number) | null): void {
    this.cloudShadeAt = fn;
  }

  /**
   * 影の場以外の明るさ係数（高架下 × 雲の影）
   * @param x ワールド X
   * @param y ワールド Y
   * @param z 高さ（標高）
   * @returns 係数
   */
  private ambientShadeAt(x: number, y: number, z: number): number {
    const under = this.underDeckField?.isUnderDeckAt(x, y, z) ? UNDER_VIADUCT_BRIGHTNESS : 1;
    return this.cloudShadeAt ? under * this.cloudShadeAt(x, y) : under;
  }

  /**
   * 車両・人物の現在の明るさ係数（影の外 1、影の中 IN_SHADOW_BRIGHTNESS）
   * @param id 車両またはキャラクターの ID
   * @returns 明るさ係数
   */
  getActorShade(id: string): number {
    return this.actorShades.get(id) ?? 1;
  }

  /**
   * 影割合（0〜1）から車両・人物の明るさ係数を更新して返す。
   * @param id 車両またはキャラクターの ID
   * @param coverage 影の割合 (0〜1)
   * @param ambient 影の場以外の係数（高架下 × 雲の影）
   * @param dt 経過時間 [秒]
   * @returns 更新後の明るさ係数
   */
  private advanceActorShade(id: string, coverage: number, ambient: number, dt: number): number {
    const target = (1 - (1 - IN_SHADOW_BRIGHTNESS) * coverage) * ambient;
    const cur = this.actorShades.get(id) ?? target;
    const next = cur + (target - cur) * Math.min(1, dt * ACTOR_SHADE_RATE);
    this.actorShades.set(id, next);
    return next;
  }

  /**
   * 単一点（人物用）の影サンプリングと明るさ係数更新（ゼロアロケーション）
   * @param id キャラクターの ID
   * @param x ワールド X
   * @param y ワールド Y
   * @param z 高さ（標高）
   * @param dt 経過時間 [秒]
   * @returns 更新後の明るさ係数
   */
  private stepSinglePointShade(id: string, x: number, y: number, z: number, dt: number): number {
    const field = this.shadowField;
    const coverage = field?.isShadowedAt(x, y) ? 1 : 0;
    return this.advanceActorShade(id, coverage, this.ambientShadeAt(x, y, z), dt);
  }

  /**
   * 3点（車両中心・前端・後端）の影サンプリングと明るさ係数更新（ゼロアロケーション）
   * @param id 車両の ID
   * @param x 車両中心 X
   * @param y 車両中心 Y
   * @param z 車両の高さ（標高）
   * @param fx 前後オフセット X
   * @param fy 前後オフセット Y
   * @param dt 経過時間 [秒]
   * @returns 更新後の明るさ係数
   */
  private stepVehicleShade(id: string, x: number, y: number, z: number, fx: number, fy: number, dt: number): number {
    const field = this.shadowField;
    const ambient = this.ambientShadeAt(x, y, z);
    if (!field) return this.advanceActorShade(id, 0, ambient, dt);
    let hits = 0;
    if (field.isShadowedAt(x, y)) hits++;
    if (field.isShadowedAt(x + fx, y + fy)) hits++;
    if (field.isShadowedAt(x - fx, y - fy)) hits++;
    return this.advanceActorShade(id, hits / 3, ambient, dt);
  }

  /**
   * キャラクターの積層マテリアルへ明るさ係数を掛ける（立ち・ダウンの両メッシュ）
   * @param mesh キャラクターメッシュグループ
   * @param shade 明るさ係数
   */
  private applyCharacterShade(mesh: THREE.Group, shade: number): void {
    const prevShade = mesh.userData.lastAppliedShade as number | undefined;
    if (prevShade !== undefined && Math.abs(prevShade - shade) < 1e-4) return;
    mesh.userData.lastAppliedShade = shade;
    let mats = mesh.userData.shadeMaterials as THREE.MeshLambertMaterial[] | undefined;
    if (!mats) {
      const collected: THREE.MeshLambertMaterial[] = [];
      mesh.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (m instanceof THREE.MeshLambertMaterial && m.map) collected.push(m);
      });
      mats = collected;
      mesh.userData.shadeMaterials = mats;
    }
    for (let i = 0; i < mats.length; i++) {
      mats[i].color.setScalar(shade);
    }
  }

  /**
   * キャラクターメッシュ生成
   *
   * フォールバック用の簡易人型メッシュを生成し、可能であれば即座にスプライトスタックへ昇格させる。
   * プレイヤー・歩行者・鬼ごっこターゲットの描画オブジェクト構築を共通化するため。
   * @param fallbackColor フォールバック時の胴体色
   * @param baseKey スプライトスタックベースアセットキー
   * @param isTagTarget 鬼ごっこターゲットリングを付与するか
   * @returns 構築されたキャラクターメッシュグループ
   */
  private createCharacterMesh(
    fallbackColor: THREE.ColorRepresentation,
    baseKey: string,
    isTagTarget = false,
  ): THREE.Group {
    const g = new THREE.Group();
    const bodyGroup = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 1.1, 8),
      new THREE.MeshLambertMaterial({ color: fallbackColor }),
    );
    body.position.y = 0.65;
    bodyGroup.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xfde68a }),
    );
    head.position.y = 1.35;
    bodyGroup.add(head);

    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.18, 0.18),
      new THREE.MeshLambertMaterial({ color: 0x0f172a }),
    );
    gun.position.set(0.45, 0.9, 0.15);
    bodyGroup.add(gun);

    g.add(bodyGroup);
    g.userData.bodyGroup = bodyGroup;
    g.userData.baseKey = baseKey;
    this.upgradeCharacterToSpriteStack(g);

    if (isTagTarget) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.7, 0.95, 16),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);
    }
    return g;
  }

  /**
   * ピックアップオブジェクト生成
   *
   * アイテム種別に応じたフォールバックキューブを生成し、アセットロード済みならスプライトスタックへ昇格させる。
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
    this.upgradePickupToSpriteStack(g);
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
    const kind = (g.userData.kind as string) ?? 'health';
    const itemId = PICKUP_ITEM_IDS[kind] ?? 'pickup_money';
    const key = `items/${itemId}`;
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return;

    const pxToMeters = 1.05 / Math.max(meta.sliceW, meta.sliceH);
    const geo = this.getOrCreateStackGeometry(key, scaledDisplaySize(meta, pxToMeters), -0.35);
    if (!geo) return;

    const fallback = g.userData.fallback as THREE.Mesh | undefined;
    if (fallback) g.remove(fallback);

    const stackMesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    stackMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
    g.add(stackMesh);
    g.userData.usingSpriteStack = true;
  }

  /**
   * キャラクター接地影メッシュ生成
   *
   * 歩行者・プレイヤー用の円形半透明ドロップシャドウメッシュを生成する。
   * 人物の足元位置を明確にし、見下ろし視点での距離感を掴みやすくするため。
   * @returns 円形ドロップシャドウメッシュ
   */
  private createPlayerShadow(): THREE.Mesh {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.6,
      depthTest: true,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;
    return m;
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
    const camTarget = localPlayerId ? world.players.get(localPlayerId) : undefined;
    const camX = camTarget?.x ?? 0;
    const camY = camTarget?.y ?? 0;
    const hasCam = camTarget !== undefined;

    this.syncVehicles(world, dt, camX, camY, hasCam);
    this.syncPlayers(world, localPlayerId, dt, camX, camY, hasCam);
    this.syncPlayerCorpses(world, camX, camY, hasCam);
    this.syncPedestrians(world, dt, camX, camY, hasCam);
    this.syncPickups(world, camX, camY, hasCam);
    this.syncProjectiles(world, dt, camX, camY, hasCam);
    this.syncHazards(world, camX, camY, hasCam);
    this.syncTrain(world, camX, camY, hasCam);
    this.syncCombatEvents(world, dt, camX, camY, hasCam);
    this.syncFlamethrowerStream(world, dt, camX, camY, hasCam);
    this.updateTireSmokes(dt);

    this.vfxPool.update(dt);
    this.explosionVfx.update(dt);
    this.muzzleVfx.update(dt);
    this.rocketTrailVfx.update(dt);
    this.molotovVfx.update(dt);
    this.flamethrowerVfx.update(dt, (wx, wy) => world.isPointBlocked(wx, wy, 0.15, world.getGroundElevationAt(wx, wy)));
    this.lightPool.update(dt, camX, camY);
    this.syncDynamicPointLights(camX, camY);
    this.skidMarks.flushToGPU(world.elapsedSec);
  }

  /**
   * 車両メッシュ・接地影・損傷表現同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description 全車両の位置・回転・ダメージ状態・ドア開閉・タイヤ痕・接地影を同期する。
   */
  private syncVehicles(world: WorldState, dt: number, camX: number, camY: number, hasCam: boolean): void {
    const activeVehicleIds = this.activeIdsBuf;
    activeVehicleIds.clear();
    for (const v of world.vehicles.values()) {
      if (v.isRailVehicle()) continue;
      activeVehicleIds.add(v.id);
      if (
        hideIfOutOfRenderRange(
          v.x,
          v.y,
          camX,
          camY,
          hasCam,
          this.vehicleMeshes.get(v.id),
          this.vehicleShadows.get(v.id),
        )
      ) {
        continue;
      }
      this.syncSingleVehicle(v, world, dt);
    }
    for (const [vehId, mesh] of this.vehicleMeshes.entries()) {
      if (activeVehicleIds.has(vehId)) continue;
      this.group.remove(mesh);
      this.vehicleMeshes.delete(vehId);
      this.lastSkidPos.delete(vehId);
      this.actorShades.delete(vehId);
      const shadow = this.vehicleShadows.get(vehId);
      if (shadow) {
        this.group.remove(shadow);
        this.vehicleShadows.delete(vehId);
      }
    }
  }

  /**
   * 単一車両ビジュアル同期
   * @param v 車両エンティティ
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @description 1台の車両のメッシュ生成・ダメージ差分・灯火・ドア・影・スキッド更新を行う。
   */
  private syncSingleVehicle(
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    world: WorldState,
    dt: number,
  ): void {
    let mesh = this.vehicleMeshes.get(v.id);
    let shadow = this.vehicleShadows.get(v.id);
    if (!mesh) {
      mesh = this.createVehicleStack(v.category);
      mesh.renderOrder = RENDER_LAYERS.VEHICLE.renderOrder;
      this.vehicleMeshes.set(v.id, mesh);
      this.group.add(mesh);

      shadow = this.createVehicleShadow();
      if (this.contactAoEnabled) {
        const ao = this.createVehicleContactAo();
        shadow.add(ao);
        shadow.userData.contactAo = ao;
      }
      this.vehicleShadows.set(v.id, shadow);
      this.group.add(shadow);
    }
    this.upgradeVehicleToSpriteStack(mesh, v.category);
    // 坂道では地面の傾きに合わせて描く（水平のままだと上り側の車体が地面に埋まる）
    const displaySize = (mesh.userData.displaySize as StackDisplaySize | undefined) ?? VEHICLES[v.category];
    const poseChanged =
      mesh.userData.lastPoseX !== v.x ||
      mesh.userData.lastPoseY !== v.y ||
      mesh.userData.lastPoseZ !== v.z ||
      mesh.userData.lastPoseAngle !== v.angle ||
      mesh.userData.lastPoseSize !== displaySize;
    if (poseChanged) {
      const pose = computeVehicleGroundPose(this.boundGroundElevFn, v.x, v.y, v.angle, displaySize, v.z);
      mesh.position.set(v.x, pose.y, v.y);
      // 向き (Y) → 縦の傾き (Z) → 横の傾き (X) の順にローカル軸で回す
      mesh.rotation.set(pose.roll, -v.angle, pose.pitch, 'YZX');
      mesh.userData.lastPoseX = v.x;
      mesh.userData.lastPoseY = v.y;
      mesh.userData.lastPoseZ = v.z;
      mesh.userData.lastPoseAngle = v.angle;
      mesh.userData.lastPoseSize = displaySize;
      if (shadow) this.updateVehicleShadow(shadow, v, displaySize, world.getGroundElevationAt(v.x, v.y));
    }
    mesh.visible = true;
    // 建物・高架の影の中なら暗くする（中心・前端・後端の 3 点の影の割合）
    const fx = Math.cos(v.angle) * displaySize.lengthMeters * 0.4;
    const fy = Math.sin(v.angle) * displaySize.lengthMeters * 0.4;
    const shade = this.stepVehicleShade(v.id, v.x, v.y, v.z, fx, fy, dt);
    const shadedStack = mesh.userData.stackMesh as THREE.Mesh | undefined;
    if (shadedStack) shadedStack.userData.shade = shade;

    // 車両由来の粒子は車両の高さ（路面標高）から出す
    this.vfxPool.setSpawnBaseHeight(v.z);
    this.updateVehicleDamageVisuals(mesh, v, dt);
    this.updateVehicleLightsAndDoor(mesh, v, world.elapsedSec);

    this.skidMarks.updateVehicleTrails(v, world, world.elapsedSec);
    this.emitVehicleTireSmoke(v, world);
    this.vfxPool.setSpawnBaseHeight(null);
  }

  /**
   * 車両ダメージテクスチャ・フラッシュ・煙/炎演出更新
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param dt 経過時間（秒）
   * @description 車両の損傷段階に応じて差分テクスチャを切り替え、被弾発光やエンジン煙を発生させる。
   */
  private updateVehicleDamageVisuals(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    dt: number,
  ): void {
    const stackMesh = mesh.userData.stackMesh as THREE.Mesh | undefined;
    if (stackMesh) {
      this.syncVehicleDamageTexture(mesh, stackMesh, v);
      this.syncVehicleDamageEmissive(stackMesh, v);
      this.syncVehicleDents(mesh, stackMesh, v);
    }
    this.emitVehicleDamageVfx(mesh, v, dt);
  }

  /**
   * 車両ダメージ差分テクスチャ同期
   * @param mesh 車両グループメッシュ
   * @param stackMesh SpriteStack メッシュ
   * @param v 車両エンティティ
   * @description 車両の破損・炎上状態に応じて通常/損傷/黒焦げテクスチャを切り替える。
   */
  private syncVehicleDamageTexture(
    mesh: THREE.Group,
    stackMesh: THREE.Mesh,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
  ): void {
    if (!this.assets.ready) return;
    // 走行中の損傷は凹みシェーダと煤で表し、破損差分テクスチャは使わない（§8.4）。爆発後だけ黒焦げ差分にする
    const desiredState: 'burned' | 'normal' = v.exploded ? 'burned' : 'normal';
    if (mesh.userData.damageState === desiredState) return;

    const suffix = desiredState === 'burned' ? '_burned' : '';
    const tex =
      this.assets.getTexture(`vehicles/${v.category}${suffix}`) ?? this.assets.getTexture(`vehicles/${v.category}`);
    if (tex) {
      const mat = stackMesh.material as THREE.MeshLambertMaterial;
      mat.map = tex;
      mat.needsUpdate = true;
    }
    mesh.userData.damageState = desiredState;
  }

  /**
   * 車両の凹み・歪みの更新（損傷象限ビット・耐久比・爆発が変わったときだけ uniform を書き換える）
   * @param mesh 車両グループメッシュ
   * @param stackMesh SpriteStack メッシュ
   * @param v 車両エンティティ
   */
  private syncVehicleDents(
    mesh: THREE.Group,
    stackMesh: THREE.Mesh,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
  ): void {
    const uniforms = (stackMesh.material as THREE.Material).userData.dentUniforms as VehicleDentUniforms | undefined;
    const size = mesh.userData.displaySize as StackDisplaySize | undefined;
    if (!uniforms || !size) return;
    // 煤・焦げ（visual_update_daytime_tokyo_spec §8.2）: 損傷段階と炎上状態から量を決める
    uniforms.uSoot.value = this.vehicleSootEnabled ? computeVehicleSootAmount(getVehicleDamageStage(v), v.onFire) : 0;
    const hpRatio = Number.isFinite(v.maxHp) && v.maxHp > 0 ? v.hp / v.maxHp : 1;
    const key = `${v.damageMask}|${Math.round(hpRatio * 50)}|${v.exploded}`;
    if (mesh.userData.dentKey === key) return;
    mesh.userData.dentKey = key;
    setVehicleSootSeed(uniforms, v.id);
    const state = computeVehicleDentState(v.damageMask, hpRatio, size.lengthMeters, size.widthMeters, v.exploded);
    updateVehicleDentUniforms(uniforms, state, mesh.userData.sliceCount as number, size.lengthMeters, size.widthMeters);
  }

  /**
   * 車両被弾フラッシュ・黒焦げ色調更新
   * @param stackMesh SpriteStack メッシュ
   * @param v 車両エンティティ
   * @description 被弾フラッシュタイマーまたは爆発状態に応じてマテリアルの発光色と乗算色を更新する。
   */
  private syncVehicleDamageEmissive(
    stackMesh: THREE.Mesh,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
  ): void {
    if (!(stackMesh.material instanceof THREE.MeshLambertMaterial)) return;
    const hasBurnedTex = Boolean(this.assets.getTexture(`vehicles/${v.category}_burned`));
    // 建物・高架の影の中では明るさ係数を掛ける
    const shade = (stackMesh.userData.shade as number | undefined) ?? 1;
    stackMesh.material.color.setHex(v.exploded && !hasBurnedTex ? 0x27272a : 0xffffff).multiplyScalar(shade);
    if (v.hitFlashTimer > 0) {
      stackMesh.material.emissive.setHex(0xfef08a);
      stackMesh.material.emissiveIntensity = 0.7;
      return;
    }
    stackMesh.material.emissive.setHex(0x000000);
    stackMesh.material.emissiveIntensity = 0;
  }

  /**
   * 車両エンジン損傷煙・炎パーティクル発生
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param dt 経過時間（秒）
   * @description ダメージ段階 2〜4 の未爆発車両のボンネット位置から煙または多層炎上VFX・動的ライトを発生させる。
   */
  private emitVehicleDamageVfx(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    dt: number,
  ): void {
    // 耐久度 1/3 未満でタイヤ付近の火花、1/4 未満で煙、0 か火が付くと炎上（§8.4）
    const fx = vehicleDamageEffects(v, this.vehicleDamageFx);
    if (fx.tireSparks) this.emitVehicleTireSparks(mesh, v, dt);
    if (!fx.smoke && !fx.fire) return;

    const hoodX = v.x + Math.cos(v.angle) * 1.1;
    const hoodY = v.y + Math.sin(v.angle) * 1.1;
    const isBurning = fx.fire;
    const interval = isBurning ? 0.035 : 0.08;
    const prevAccum = typeof mesh.userData.vfxEmitAccum === 'number' ? mesh.userData.vfxEmitAccum : interval;
    const accum = prevAccum + dt;
    if (accum < interval) {
      mesh.userData.vfxEmitAccum = accum;
      return;
    }
    mesh.userData.vfxEmitAccum = accum % interval;

    if (isBurning) {
      this.emitVehicleBurnEffect(mesh, hoodX, hoodY, v.vx, v.vy, dt, v.z);
      return;
    }
    this.vfxPool.spawnSmoke(hoodX, hoodY, fx.darkSmoke);
  }

  /**
   * 耐久度の低い車両の 4 輪のどれかから擦れた火花を出し続ける（§8.4）
   * @param mesh 車両グループメッシュ（発生間隔の蓄積を持つ）
   * @param v 車両エンティティ
   * @param dt 経過時間（秒）
   */
  private emitVehicleTireSparks(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    dt: number,
  ): void {
    const prev = typeof mesh.userData.tireSparkAccum === 'number' ? mesh.userData.tireSparkAccum : 0;
    let accum = prev + dt * tireSparkRate(Math.hypot(v.vx, v.vy));
    if (accum < 1) {
      mesh.userData.tireSparkAccum = accum;
      return;
    }
    const spec = VEHICLES[v.category];
    const cosA = Math.cos(v.angle);
    const sinA = Math.sin(v.angle);
    while (accum >= 1) {
      accum -= 1;
      // 4 輪のどれかの、車体の側面のすぐ外側（車体に隠れないように）
      const fwd = (Math.random() < 0.5 ? 1 : -1) * spec.lengthMeters * 0.32;
      const sign = Math.random() < 0.5 ? 1 : -1;
      const side = sign * (spec.widthMeters * 0.5 + 0.12);
      const nx = -sinA * sign;
      const ny = cosA * sign;
      this.vfxPool.spawnTireSpark(
        v.x + cosA * fwd + nx * Math.abs(side),
        v.y + sinA * fwd + ny * Math.abs(side),
        v.vx,
        v.vy,
        nx,
        ny,
      );
    }
    mesh.userData.tireSparkAccum = accum;
  }

  /**
   * 車両炎上時の多層炎・随伴黒煙・動的オレンジライト発生
   * @param mesh 車両グループメッシュ
   * @param hoodX ボンネット X 座標
   * @param hoodY ボンネット Y 座標
   * @param vx 車両 X 速度
   * @param vy 車両 Y 速度
   * @param dt 経過時間（秒）
   * @param baseZ 車両の高さ（路面標高）
   */
  private emitVehicleBurnEffect(
    mesh: THREE.Group,
    hoodX: number,
    hoodY: number,
    vx: number,
    vy: number,
    dt: number,
    baseZ: number,
  ): void {
    const smokeCounter = typeof mesh.userData.vfxSmokeCount === 'number' ? mesh.userData.vfxSmokeCount : 0;
    mesh.userData.vfxSmokeCount = smokeCounter + 1;
    this.vfxPool.spawnVehicleFire(hoodX, hoodY, vx, vy, smokeCounter % 3 === 0);

    const prevLight = typeof mesh.userData.fireLightAccum === 'number' ? mesh.userData.fireLightAccum : 0.08;
    const lightAccum = prevLight + dt;
    if (lightAccum >= 0.08) {
      mesh.userData.fireLightAccum = lightAccum % 0.08;
      this.lightPool.spawnLight({ x: hoodX, y: hoodY, z: baseZ + 0.9, kind: 'fire', ttl: 0.14 });
    } else {
      mesh.userData.fireLightAccum = lightAccum;
    }
  }

  /**
   * 車両灯火・ドアアニメーション更新
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param elapsedSec ワールド経過秒
   * @description ブレーキランプ、緊急車両サイレン灯、損傷マーカーおよび運転席ドアの開閉角を更新する。
   */
  private updateVehicleLightsAndDoor(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    elapsedSec: number,
  ): void {
    for (const brake of (mesh.userData.brakeLights as THREE.Mesh[] | undefined) ?? []) brake.visible = v.braking;

    this.updateVehicleSirenAndMarker(mesh, v, elapsedSec);
    this.updateVehicleDriverDoor(mesh, v.doorTimer);
  }

  /**
   * サイレン灯・損傷マーカー更新
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param elapsedSec ワールド経過秒
   * @description サイレン点滅色と発煙/炎上マーカーの可視性・色を更新する。
   */
  private updateVehicleSirenAndMarker(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    elapsedSec: number,
  ): void {
    const sirenLights = mesh.userData.sirenLights as THREE.Mesh[] | undefined;
    if (sirenLights && sirenLights.length > 0) {
      const wasActive = mesh.userData.lastSirenActive as boolean | undefined;
      if (v.sirenActive || wasActive !== false) {
        mesh.userData.lastSirenActive = v.sirenActive;
        // 日本式の赤一色（点滅式は左右交互ダブルフラッシュ、回転式は光束が回りカメラ側を向くとフレア）と路面照射
        updateSirenVfx(
          sirenLights,
          mesh.userData.sirenGroundWash as THREE.Mesh | undefined,
          mesh.rotation.y,
          elapsedSec,
          v.sirenActive,
          this.enableHeadlights,
        );
      }
    }

    const dmgMesh = mesh.userData.damageMarker as THREE.Mesh | undefined;
    if (!dmgMesh) return;
    dmgMesh.visible = false;
  }

  /**
   * 運転席ドア開閉アニメーション更新
   * @param mesh 車両グループメッシュ
   * @param doorTimer ドア開閉タイマー
   * @description 4段階ステップ量子化によるドア開閉角度を適用する。
   */
  private updateVehicleDriverDoor(mesh: THREE.Group, doorTimer: number): void {
    const doorPivot = mesh.userData.driverDoor as THREE.Group | undefined;
    if (!doorPivot) return;
    if (doorTimer <= 0) {
      doorPivot.rotation.y = 0;
      return;
    }
    const ratio = Math.min(1, doorTimer / 0.4);
    const step = Math.ceil(Math.sin(ratio * Math.PI) * 4) / 4;
    doorPivot.rotation.y = step * (Math.PI / 3);
  }

  /**
   * 車両スキッド時タイヤ煙発生
   * @param v 車両エンティティ
   * @param world ワールド状態
   * @description スキッド中の後輪位置から一定距離ごとにタイヤスモークを生成する。
   */
  private emitVehicleTireSmoke(
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    world: WorldState,
  ): void {
    if (v.exploded || !v.skidding) return;
    const last = this.lastSkidPos.get(v.id);
    const dist = last ? Math.hypot(v.x - last.x, v.y - last.y) : Infinity;
    if (dist < 0.65) return;

    this.lastSkidPos.set(v.id, { x: v.x, y: v.y });
    if (world.getTileAtWorld(v.x, v.y) === TileType.PARK) return;

    const spec = VEHICLES[v.category];
    const rearOffset = -spec.lengthMeters * 0.34;
    const trackHalf = spec.widthMeters * 0.36;
    const cosA = Math.cos(v.angle);
    const sinA = Math.sin(v.angle);
    const rx = v.x + cosA * rearOffset;
    const ry = v.y + sinA * rearOffset;

    this.spawnTireSmoke(rx - sinA * trackHalf, ry + cosA * trackHalf, v.z);
    this.spawnTireSmoke(rx + sinA * trackHalf, ry - cosA * trackHalf, v.z);
  }

  /**
   * プレイヤー・接地影・X-Ray メッシュ同期
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description 全プレイヤーのビジュアルとローカルプレイヤー用 X-Ray シルエットを同期する。
   */
  private syncPlayers(world: WorldState, localPlayerId: string, dt = 0, camX = 0, camY = 0, hasCam = false): void {
    for (const p of world.players.values()) {
      this.syncSinglePlayer(p, world, localPlayerId, dt, camX, camY, hasCam);
    }
  }

  /**
   * 単一プレイヤーのビジュアル・影・X-Ray 同期
   * @param p プレイヤーアクター
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  private syncSinglePlayer(
    p: PlayerActor,
    world: WorldState,
    localPlayerId: string,
    dt: number,
    camX: number,
    camY: number,
    hasCam: boolean,
  ): void {
    const mesh = this.playerMeshes.get(p.id);
    const shadow = this.playerShadows.get(p.id);
    if (p.loading || (p.id !== localPlayerId && isOutOfRenderRange(p.x, p.y, camX, camY, hasCam))) {
      this.hidePlayerVisual(mesh, shadow, p.id === localPlayerId);
      return;
    }
    let activeMesh = mesh;
    let activeShadow = shadow;
    if (!activeMesh) {
      const { baseKey, fallbackColor } = this.getActorAppearance(p);
      activeMesh = this.createCharacterMesh(fallbackColor, baseKey, p.isTagTarget);
      activeMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
      this.playerMeshes.set(p.id, activeMesh);
      this.group.add(activeMesh);

      activeShadow = this.createPlayerShadow();
      this.playerShadows.set(p.id, activeShadow);
      this.group.add(activeShadow);
    }
    this.syncCharacterActorVisual(p, activeMesh, activeShadow, world, !p.alive && p.respawnTimer > 0, dt);

    if (p.id === localPlayerId) {
      this.xrayMesh.visible = p.alive;
      this.placeXraySilhouette(world, p.x, p.y, p.z);
    }
  }

  /**
   * 非表示・範囲外・ロード中プレイヤーのメッシュと影を隠す
   * @param mesh キャラクターメッシュ
   * @param shadow キャラクター影メッシュ
   * @param isLocal ローカルプレイヤーか否か
   */
  private hidePlayerVisual(mesh: THREE.Group | undefined, shadow: THREE.Mesh | undefined, isLocal: boolean): void {
    if (mesh) mesh.visible = false;
    if (shadow) shadow.visible = false;
    if (isLocal) this.xrayMesh.visible = false;
  }

  /**
   * カメラモード（aerial / classic）を設定し、X-Ray 判定面の傾きへ反映する
   * @param mode カメラモード
   */
  setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  /**
   * X-Ray シルエットの配置
   * 下端は自機の周り（円柱の半径より少し外）の地面の最高点より上に置く。坂道では上り側の地面が足元より高く、
   * 円柱の下端が地面に埋まると、その地面が手前の遮蔽物として GreaterDepth を通り、遮蔽されていないのにシルエットが出るため。
   * カメラモード（aerial 15° / classic 0°）のチルト角に合わせて円柱を傾け、一部欠けを防ぐ。
   * @param world ワールド状態
   * @param x 自機のワールド X
   * @param y 自機のワールド Y
   * @param z 自機の足元の高さ
   */
  private placeXraySilhouette(world: WorldState, x: number, y: number, z: number): void {
    let ground = world.getGroundElevationAt(x, y);
    for (let i = 0; i < XRAY_GROUND_SAMPLES; i++) {
      const a = (i / XRAY_GROUND_SAMPLES) * Math.PI * 2;
      ground = Math.max(
        ground,
        world.getGroundElevationAt(x + Math.cos(a) * XRAY_GROUND_RING, y + Math.sin(a) * XRAY_GROUND_RING),
      );
    }
    const tiltRad = this.cameraMode === 'aerial' ? (15 * Math.PI) / 180 : 0;
    this.xrayMesh.rotation.set(-Math.PI / 2 + tiltRad, 0, 0);
    this.xrayMesh.scale.set(1, 1, 1);
    const halfSpanY = XRAY_PLANE_HEIGHT * 0.5 * Math.sin(tiltRad);
    const centerY = Math.max(z + XRAY_TOP - halfSpanY, ground + XRAY_GROUND_CLEARANCE + halfSpanY);
    this.xrayMesh.position.set(x, centerY, y);
  }

  /**
   * アクティブ ID に含まれないメッシュと影をグループから削除する
   * @param activeIds アクティブ ID 集合
   * @param meshes メッシュマップ
   * @param shadows 影マップ（任意）
   */
  private pruneInactiveMeshes<T extends THREE.Object3D>(
    activeIds: Set<string>,
    meshes: Map<string, T>,
    shadows?: Map<string, THREE.Mesh>,
  ): void {
    for (const [id, mesh] of meshes.entries()) {
      if (activeIds.has(id)) continue;
      this.group.remove(mesh);
      meshes.delete(id);
      this.actorShades.delete(id);
      const shadow = shadows?.get(id);
      if (shadows && shadow) {
        this.group.remove(shadow);
        shadows.delete(id);
      }
    }
  }

  /**
   * プレイヤー死体メッシュ同期
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description リスポーン後も一定時間残存するプレイヤー死体の表示と消去を同期する。
   */
  private syncPlayerCorpses(world: WorldState, camX: number, camY: number, hasCam: boolean): void {
    const activeCorpseIds = this.activeIdsBuf;
    activeCorpseIds.clear();
    for (const corpse of world.playerCorpses) {
      const owner = world.players.get(corpse.playerId);
      if (owner && !owner.alive && owner.respawnTimer > 0) continue;
      activeCorpseIds.add(corpse.id);
      if (hideIfOutOfRenderRange(corpse.x, corpse.y, camX, camY, hasCam, this.playerCorpseMeshes.get(corpse.id))) {
        continue;
      }
      let cMesh = this.playerCorpseMeshes.get(corpse.id);
      if (!cMesh) {
        const col = PLAYER_COLORS[corpse.colorIndex % PLAYER_COLORS.length];
        const baseKey = PLAYER_ASSET_IDS[corpse.colorIndex % PLAYER_ASSET_IDS.length];
        cMesh = this.createCharacterMesh(col, baseKey, false);
        cMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
        this.playerCorpseMeshes.set(corpse.id, cMesh);
        this.group.add(cMesh);
      }
      this.upgradeCharacterToSpriteStack(cMesh);
      cMesh.visible = true;
      const cGroundZ = corpse.z ?? world.getGroundElevationAt(corpse.x, corpse.y);
      cMesh.position.set(corpse.x, cGroundZ + RENDER_LAYERS.PED.yOffset, corpse.y);
      cMesh.rotation.y = -corpse.angle;
      this.applyCharacterDownedPose(cMesh, true);
      this.updateCharacterTexture(cMesh, 0, 'fist', world.elapsedSec);
    }
    this.pruneInactiveMeshes(activeCorpseIds, this.playerCorpseMeshes);
  }

  /**
   * NPC 歩行者メッシュ同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description 全NPC歩行者の表示・アニメーション・接地影・破棄を同期する。
   */
  private syncPedestrians(world: WorldState, dt = 0, camX = 0, camY = 0, hasCam = false): void {
    const activePedIds = this.activeIdsBuf;
    activePedIds.clear();
    for (const ped of world.npcManager.pedestrians) {
      activePedIds.add(ped.id);
      if (
        hideIfOutOfRenderRange(
          ped.x,
          ped.y,
          camX,
          camY,
          hasCam,
          this.pedestrianMeshes.get(ped.id),
          this.pedestrianShadows.get(ped.id),
        )
      ) {
        continue;
      }
      let mesh = this.pedestrianMeshes.get(ped.id);
      let shadow = this.pedestrianShadows.get(ped.id);
      if (!mesh) {
        const { baseKey, fallbackColor } = this.getActorAppearance(ped);
        mesh = this.createCharacterMesh(fallbackColor, baseKey, false);
        mesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
        this.pedestrianMeshes.set(ped.id, mesh);
        this.group.add(mesh);

        shadow = this.createPlayerShadow();
        this.pedestrianShadows.set(ped.id, shadow);
        this.group.add(shadow);
      }
      this.syncCharacterActorVisual(ped, mesh, shadow, world, ped.state === 'dead' && ped.timer > 0, dt);
    }
    this.pruneInactiveMeshes(activePedIds, this.pedestrianMeshes, this.pedestrianShadows);
  }

  /**
   * ピックアップアイテム同期
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description マップ上の回復・武器・マネー等のピックアップの浮遊・回転を同期する。
   */
  private syncPickups(world: WorldState, camX = 0, camY = 0, hasCam = false): void {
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
   * 弾丸描画スタイル解決
   * @param weaponId 武器ID
   * @param explosionRadius 爆発半径
   * @returns 描画色と球体半径
   * @description 武器種別と爆発有無に応じた弾丸メッシュの色・サイズを返す。
   */
  private resolveProjectileStyle(weaponId: string, explosionRadius: number): { color: number; radius: number } {
    if (weaponId === 'electro_gun') {
      return { color: 0x38bdf8, radius: 0.16 };
    }
    if (explosionRadius > 0) {
      return { color: 0xf97316, radius: 0.35 };
    }
    if (weaponId === 'flamethrower') {
      return { color: 0xf97316, radius: 0.24 };
    }
    return { color: 0xfef08a, radius: 0.16 };
  }

  /**
   * 弾丸メッシュ同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description 飛翔中の全弾丸を現在の座標・高度で再配置し、ロケット弾は専用VFXシステムへ同期する。
   */
  private syncProjectiles(world: WorldState, dt: number, camX = 0, camY = 0, hasCam = false): void {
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
      if (!this.projectileSphereInstanced.parent) {
        this.projectileGroup.add(this.projectileSphereInstanced);
      }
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
    const prjGroundZ = world.getGroundElevationAt(prj.x, prj.y);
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
    const { color, radius } = this.resolveProjectileStyle(prj.weaponId, prj.explosionRadius);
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
   * @description 設置されたオイル溜まりや地雷を InstancedMesh により最大2ドローコール・範囲外カリング付きで同期する。
   */
  private syncHazards(world: WorldState, camX = 0, camY = 0, hasCam = false): void {
    let oilCount = 0;
    let mineCount = 0;
    for (const h of world.hazards) {
      if (isOutOfRenderRange(h.x, h.y, camX, camY, hasCam)) continue;
      const hGroundZ = world.getGroundElevationAt(h.x, h.y);
      this.tmpMatrix4.makeTranslation(h.x, hGroundZ + RENDER_LAYERS.DECAL.yOffset + 0.02, h.y);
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
   * 山手線環状列車同期
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description 稼働中の環状列車の位置と向きを更新する（範囲外は非表示）。
   */
  private syncTrain(world: WorldState, camX = 0, camY = 0, hasCam = false): void {
    const train = world.getRailVehicle();
    if (!train?.active) return;
    if (isOutOfRenderRange(train.x, train.y, camX, camY, hasCam)) {
      if (this.trainGroup) this.trainGroup.visible = false;
      return;
    }
    if (!this.trainGroup) {
      this.trainGroup = this.createVehicleStack('train');
      this.group.add(this.trainGroup);
    }
    this.upgradeVehicleToSpriteStack(this.trainGroup, 'train');
    this.trainGroup.visible = true;
    const trGroundZ = world.getGroundElevationAt(train.x, train.y);
    this.trainGroup.position.set(train.x, trGroundZ + 0.4, train.y);
    this.trainGroup.rotation.y = -train.angle;
  }

  /**
   * 爆発・銃撃・出血・放水・炎・電撃・火花イベント同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @description フレーム内に発生した各種戦闘VFX・デカール・動的ライトを発行する。
   */
  private syncCombatEvents(world: WorldState, dt: number, camX = 0, camY = 0, hasCam = false): void {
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
   * @description 爆発発生時の焦げ跡デカール・爆風VFX・瞬間ポイントライトを発行する。
   */
  private syncExplosionEvents(world: WorldState, camX = 0, camY = 0, hasCam = false): void {
    for (const exp of world.recentExplosions) {
      if (isOutOfRenderRange(exp.x, exp.y, camX, camY, hasCam)) continue;
      const groundZ = world.getGroundElevationAt(exp.x, exp.y);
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
   * @description 素手以外の発砲イベントに対してプロシージャルマズルフラッシュと瞬間ライトを生成する。
   */
  private syncShotMuzzleEvents(world: WorldState, camX = 0, camY = 0, hasCam = false): void {
    for (const shot of world.recentShots) {
      if (isOutOfRenderRange(shot.x, shot.y, camX, camY, hasCam)) continue;
      this.emitSingleShotVfx(world, shot);
    }
  }

  /**
   * 単一発砲イベントに対するVFX・リコイル・動的ライトを発行する。
   * @param world ワールド状態
   * @param shot 発砲イベント
   */
  private emitSingleShotVfx(world: WorldState, shot: WorldState['recentShots'][number]): void {
    const shooter = world.players.get(shot.playerId);
    const angle = shot.angle ?? shooter?.angle ?? 0;
    const actorMesh = this.playerMeshes.get(shot.playerId) ?? this.pedestrianMeshes.get(shot.playerId);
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
    const groundZ = world.getGroundElevationAt(shot.x, shot.y);
    this.emitShotMuzzleFlash(shot.x, shot.y, groundZ, angle, silenced, cfg);
    if (shot.weaponId === 'rocket') {
      this.vfxPool.spawnRocketBackblast(shot.x, shot.y, angle);
    }
    if (actorMesh) actorMesh.userData.recoilTimer = cfg.recoilSec;
    this.lightPool.spawnLight({
      x: shot.x + Math.cos(angle) * 0.75,
      y: shot.y + Math.sin(angle) * 0.75,
      z: groundZ + 0.75,
      kind: 'muzzle',
      ttl: cfg.lightTtl,
      intensity: cfg.lightIntensity,
      colorHex: 0xff8822,
    });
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
    cfg: ReturnType<SpriteStackRenderer['resolveShotVfxConfig']>,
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
   * @description 射撃タイマーが残存するプレイヤーの銃口から毎フレーム高密度な炎パーティクルを放射する。
   */
  private syncFlamethrowerStream(world: WorldState, dt: number, camX = 0, camY = 0, hasCam = false): void {
    for (const [playerId, remaining] of this.flamethrowerEmitTimers.entries()) {
      const nextRemaining = remaining - dt;
      const shooter = world.players.get(playerId);
      const activeSlot = shooter ? (shooter.weapons[shooter.activeWeaponIndex] ?? shooter.weapons[0]) : undefined;
      if (
        nextRemaining <= 0 ||
        !shooter ||
        !shooter.alive ||
        shooter.vehicleId !== null ||
        activeSlot?.id !== 'flamethrower' ||
        isOutOfRenderRange(shooter.x, shooter.y, camX, camY, hasCam)
      ) {
        this.flamethrowerEmitTimers.delete(playerId);
        this.flamethrowerVfx.endStream(playerId);
        continue;
      }
      this.flamethrowerEmitTimers.set(playerId, nextRemaining);
      const dirX = Math.cos(shooter.angle);
      const dirZ = Math.sin(shooter.angle);
      const groundZ = world.getGroundElevationAt(shooter.x, shooter.y);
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
  private syncDynamicPointLights(camX: number, camY: number): void {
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
   * @description 出血・血溜まり・放水・延焼炎・電撃アーク・壁面火花を各VFXシステムへ発行する。
   */
  private syncBloodAndEnvEvents(world: WorldState, dt: number, camX = 0, camY = 0, hasCam = false): void {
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
      this.vfxPool.spawnBloodSpark(blood.x, blood.y, blood.dirX, blood.dirY);
      if (blood.isFatal && !blood.isCharred) {
        this.decals.addBloodPool(blood.x, blood.y, world.getGroundElevationAt(blood.x, blood.y));
      }
    }
    for (const jet of world.recentWaterJets) {
      if (isOutOfRenderRange(jet.x, jet.y, camX, camY, hasCam)) continue;
      this.vfxPool.spawnWaterSplash(jet.x, jet.y, jet.angle);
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
  private syncFireZoneVfx(world: WorldState, dt: number, camX = 0, camY = 0, hasCam = false): void {
    const molotovZones = this.molotovZonesBuf;
    molotovZones.length = 0;
    let poolIdx = 0;
    for (const fz of world.fireZones) {
      if (fz.source === 'molotov' && !isOutOfRenderRange(fz.x, fz.y, camX, camY, hasCam)) {
        const groundZ = world.getGroundElevationAt(fz.x, fz.y);
        let sample = this.molotovZonePool[poolIdx];
        if (!sample) {
          sample = {
            id: fz.id,
            x: fz.x,
            y: fz.y,
            groundZ,
            radius: fz.radius,
            ttl: fz.ttl,
            maxTtl: fz.maxTtl,
          };
          this.molotovZonePool.push(sample);
        } else {
          sample.id = fz.id;
          sample.x = fz.x;
          sample.y = fz.y;
          sample.groundZ = groundZ;
          sample.radius = fz.radius;
          sample.ttl = fz.ttl;
          sample.maxTtl = fz.maxTtl;
        }
        poolIdx++;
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
    this.emitFireZoneParticles(world.fireZones, emitSmoke, camX, camY, hasCam);
  }

  /**
   * 非火炎瓶の延焼ゾーンパーティクルと火炎ライトを範囲外カリング付きで発行する
   * @param fireZones 延焼ゾーン一覧
   * @param emitSmoke 煙を同時生成するか
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  private emitFireZoneParticles(
    fireZones: WorldState['fireZones'],
    emitSmoke: boolean,
    camX: number,
    camY: number,
    hasCam: boolean,
  ): void {
    for (const fz of fireZones) {
      if (isOutOfRenderRange(fz.x, fz.y, camX, camY, hasCam)) continue;
      if (fz.source !== 'molotov') {
        this.vfxPool.spawnFireZoneFlame(fz.x, fz.y, fz.radius, emitSmoke);
      }
      if (emitSmoke) {
        this.lightPool.spawnLight({ x: fz.x, y: fz.y, z: 0.7, kind: 'fire', ttl: 0.16 });
      }
    }
  }

  /**
   * タイヤ煙パーティクル GPU 時間更新
   * @param dt 経過時間（秒）
   * @description 経過時間を GPU シェーダ uniform へ渡す（毎フレームの CPU ループ・行列転送ゼロ）。
   */
  private updateTireSmokes(dt: number): void {
    this.smokeElapsed += dt;
    this.smokeMat.uniforms.uTime.value = this.smokeElapsed;
  }

  /**
   * タイヤ白煙生成
   *
   * ドリフトや急ブレーキ中のタイヤ位置に GPU インスタンスリングバッファへ白煙を登録する。
   * メッシュ・マテリアル生成や GC スパイクを完全に排除するため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param groundZ 路面標高（m）
   */
  private spawnTireSmoke(x: number, y: number, groundZ: number): void {
    const i = this.smokeCursor;
    this.smokeCursor = (this.smokeCursor + 1) % MAX_TIRE_SMOKES;
    const i3 = i * 3;
    const i2 = i * 2;
    this.smokeOrigins[i3] = x;
    this.smokeOrigins[i3 + 1] = groundZ + RENDER_LAYERS.VFX.yOffset;
    this.smokeOrigins[i3 + 2] = y;
    this.smokeTimings[i2] = this.smokeElapsed;
    this.smokeTimings[i2 + 1] = 0.35;
    this.smokeOriginAttr.needsUpdate = true;
    this.smokeTimingAttr.needsUpdate = true;
  }

  /**
   * アクティブタイヤ煙数取得
   *
   * 現在表示中のタイヤ煙インスタンス数を返す。
   * テストでのドリフト煙発生検証やデバッグ監視のため。
   * @returns アクティブなタイヤ煙の数
   */
  getActiveSmokeCount(): number {
    let count = 0;
    for (let i = 0; i < MAX_TIRE_SMOKES; i++) {
      const spawnTime = this.smokeTimings[i * 2];
      const maxTtl = this.smokeTimings[i * 2 + 1];
      if (spawnTime >= 0 && this.smokeElapsed - spawnTime < maxTtl) {
        count++;
      }
    }
    return count;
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
    const mesh = this.vehicleMeshes.get(vehicleId);
    const doorPivot = mesh?.userData.driverDoor as THREE.Group | undefined;
    return doorPivot ? doorPivot.rotation.y : 0;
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

    this.oilHazardGeo.dispose();
    this.mineHazardGeo.dispose();
    this.oilHazardMat.dispose();
    this.mineHazardMat.dispose();
    this.projectileSphereGeo.dispose();
    this.projectileSphereSharedMat.dispose();
    this.smokeMesh.geometry.dispose();
    this.smokeMat.dispose();
    this.xrayMesh.geometry.dispose();
    (this.xrayMesh.material as THREE.Material).dispose();

    for (const geo of this.stackGeoCache.values()) {
      geo.dispose();
    }
    this.stackGeoCache.clear();

    const sharedShadowMat = getWorldShadowMaterial();
    this.disposeEntityMaps(sharedShadowMat);
  }

  /**
   * 車両・プレイヤー・歩行者・ピックアップ・影メッシュ等の動的ジオメトリ・マテリアルを解放する
   * @param sharedShadowMat モジュール共有の影マテリアル（破棄対象から除外）
   */
  private disposeEntityMaps(sharedShadowMat: THREE.Material): void {
    const groups = [
      ...this.vehicleMeshes.values(),
      ...this.playerMeshes.values(),
      ...this.playerCorpseMeshes.values(),
      ...this.pedestrianMeshes.values(),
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
    for (const s of [
      ...this.vehicleShadows.values(),
      ...this.playerShadows.values(),
      ...this.pedestrianShadows.values(),
    ]) {
      s.geometry.dispose();
    }
    this.vehicleMeshes.clear();
    this.playerMeshes.clear();
    this.playerCorpseMeshes.clear();
    this.pedestrianMeshes.clear();
    this.pickupMeshes.clear();
    this.vehicleShadows.clear();
    this.playerShadows.clear();
    this.pedestrianShadows.clear();
  }
}
