import * as THREE from 'three';
import { fillOrientedBoxShadowPositions } from '../../../domain/placement/projectedShadow';
import {
  buildRailArcLengths,
  findRailTrackById,
  projectTrainArcDistance,
  type RailTrack,
  sampleRailTrackAtDistance,
} from '../../../domain/rail/trainTracks';
import { computeDoorLayout, doorSwingAngle, stepDoorSwing } from '../../../domain/vfx/vehicleBoardingMotion';
import {
  tireSparkRate,
  type VehicleDamageEffects,
  vehicleDamageEffects,
  vehicleHpRatio,
} from '../../../domain/vfx/vehicleDamageVfx';
import { resolveVehicleDoors } from '../../../domain/vfx/vehicleDoors';
import { computeVehicleSootAmount } from '../../../domain/vfx/vehicleSoot';
import { TileType } from '../../../map/MapData';
import { createRadialAlphaTexture } from '../../../map/ProceduralTextures';
import { getLiveSun } from '../../../map/SunShadow';
import { getWorldShadowMaterial } from '../../../map/WorldShadowBuilder';
import {
  CONTACT_AO_OPACITY,
  computeVehicleContactAoTransform,
  getTimeOfDayPalette,
  RENDER_LAYERS,
  type TimeOfDay,
} from '../../../shared/LightingShadowSystem';
import { VEHICLES, type VehicleCategory } from '../../game/constants';
import { getVehicleDamageStage, type WorldState } from '../../game/WorldState';
import type { DynamicLightPool } from '../lighting/DynamicLightPool';
import { resolveVehicleLightLayout, type VehicleLightLayout } from '../lighting/VehicleLights';
import type { CombatVfxPool } from '../vfx/CombatVfxPool';
import { createSirenGroundWash, createSirenLight, updateSirenVfx } from '../vfx/SirenVfx';
import type { SkidMarkSystem } from '../vfx/SkidMarkSystem';
import { getSmokeShadingUniforms, SMOKE_SHADING_FRAGMENT_FUNCS } from '../vfx/SmokeShading';
import {
  attachVehicleDentShader,
  computeVehicleDentState,
  setVehicleSootSeed,
  updateVehicleDentUniforms,
  type VehicleDentUniforms,
} from '../vfx/VehicleDentVfx';
import type { ActorShadeTracker } from './ActorShadeTracker';
import { hideIfOutOfRenderRange, isOutOfRenderRange, type StackGeometryCache } from './RendererTypes';
import type { SpriteStackAssets } from './SpriteStackAssets';
import { resolveStackDisplaySize, type StackDisplaySize } from './SpriteStackMesh';
import { computeVehicleGroundPoseInto, type VehicleGroundPoseWithCenter } from './VehicleGroundPose';

/** 回転灯を付ける車両 */
const SIREN_CATEGORIES: ReadonlySet<VehicleCategory> = new Set<VehicleCategory>([
  'police',
  'agent_car',
  'swat',
  'ambulance',
  'firetruck',
]);
/** 車体の横揺れ 1m あたりの向きの揺れ [rad] */
const SWAY_YAW_PER_METER = 0.35;
/** タクシーの見た目バリアントアセットサフィックス */
const TAXI_VARIANT_KEYS = ['taxi_yellow', 'taxi_green', 'taxi_orange'] as const;

/**
 * 車両エンティティに対応するスプライトアセットキーを返す。
 * @param category 車両カテゴリ
 * @param variantIndex バリアント番号（taxi の 0〜2）
 * @returns `vehicles/<id>` 形式のアセットキー
 */
function resolveVehicleAssetKey(category: VehicleCategory, variantIndex = 0): string {
  if (category === 'taxi') {
    const idx = Math.abs(Math.trunc(variantIndex)) % TAXI_VARIANT_KEYS.length;
    return `vehicles/${TAXI_VARIANT_KEYS[idx]}`;
  }
  return `vehicles/${category}`;
}
/** 車両の投影シャドウの最大頂点数（矩形 2 つの凸包） */
const VEHICLE_SHADOW_MAX_POINTS = 8;
const MAX_TIRE_SMOKES = 256;
/** タイヤ白煙 1 つの寿命（秒）。全インスタンス共通なので生成時に一度だけ書き込む */
const TIRE_SMOKE_TTL = 0.35;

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

/**
 * 車両・列車のメッシュ生成、損傷/凹み/煤シェーダ、灯火・ドア・投影影・接地AO・タイヤ白煙を担当する。
 */
export class VehicleStackVisuals {
  readonly vehicleMeshes = new Map<string, THREE.Group>();
  readonly vehicleShadows = new Map<string, THREE.Mesh>();
  private readonly lastSkidPos = new Map<string, { x: number; y: number }>();
  private readonly activeIdsBuf = new Set<string>();
  private readonly poseScratch: VehicleGroundPoseWithCenter = { y: 0, pitch: 0, roll: 0, centerY: 0 };
  private trainGroup: THREE.Group | null = null;
  private trainConsists = new Map<string, THREE.Group[]>();
  private contactAoMaterial: THREE.MeshBasicMaterial | null = null;
  private contactAoGeometry: THREE.PlaneGeometry | null = null;
  private readonly vehicleShadowTmpX = new Float64Array(8);
  private readonly vehicleShadowTmpY = new Float64Array(8);
  private readonly vehicleDamageFx: VehicleDamageEffects = {
    tireSparks: false,
    smoke: false,
    darkSmoke: false,
    fire: false,
  };
  private enableHeadlights: boolean;

  private readonly smokeGroup = new THREE.Group();
  readonly smokeMesh: THREE.InstancedMesh;
  readonly smokeMat: THREE.ShaderMaterial;
  readonly smokeOrigins = new Float32Array(MAX_TIRE_SMOKES * 3);
  private readonly smokeTimings = new Float32Array(MAX_TIRE_SMOKES * 2);
  private readonly smokeOriginAttr: THREE.InstancedBufferAttribute;
  private readonly smokeTimingAttr: THREE.InstancedBufferAttribute;
  private smokeCursor = 0;
  private smokeElapsed = 0;

  /**
   * 車両ビジュアル管理クラスの初期化。
   * @param group 親シーン Three.Group
   * @param assets スプライトスタックアセット管理
   * @param geoCache ジオメトリキャッシュ
   * @param shadeTracker 明暗シェードトラッカー
   * @param vfxPool 戦闘 VFX プール
   * @param lightPool 動的ライトプール
   * @param skidMarks タイヤ痕システム
   * @param boundGroundElevFn 地形高度クエリ関数
   * @param timeOfDay 初期時間帯モード
   * @param contactAoEnabled 接地 AO 有効フラグ
   * @param vehicleSootEnabled 煤シェーダ有効フラグ
   * @param smokeShading 煙シェーディング有効フラグ
   */
  constructor(
    private readonly group: THREE.Group,
    private readonly assets: SpriteStackAssets,
    private readonly geoCache: StackGeometryCache,
    private readonly shadeTracker: ActorShadeTracker,
    private readonly vfxPool: CombatVfxPool,
    private readonly lightPool: DynamicLightPool,
    private readonly skidMarks: SkidMarkSystem,
    private readonly boundGroundElevFn: (gx: number, gy: number) => number,
    timeOfDay: TimeOfDay,
    private readonly contactAoEnabled: boolean,
    private readonly vehicleSootEnabled: boolean,
    smokeShading: boolean,
  ) {
    this.enableHeadlights = getTimeOfDayPalette(timeOfDay).enableHeadlights;

    for (let i = 0; i < MAX_TIRE_SMOKES; i++) {
      this.smokeTimings[i * 2] = -1;
      this.smokeTimings[i * 2 + 1] = TIRE_SMOKE_TTL;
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
    // インスタンス行列は InstancedMesh の生成時に単位行列で初期化される（位置はシェーダが aOrigin から決める）
    this.smokeMesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    this.smokeGroup.add(this.smokeMesh);
    this.group.add(this.smokeGroup);
  }

  /**
   * 時間帯の切り替え（回転灯の路面の光を夕方・夜に強める）
   * @param timeOfDay 新しい時間帯モード（noon / dusk / night）
   */
  setTimeOfDay(timeOfDay: TimeOfDay): void {
    this.enableHeadlights = getTimeOfDayPalette(timeOfDay).enableHeadlights;
  }

  /**
   * 車両スプライトスタック昇格
   *
   * 仮のボックス積層メッシュで生成された車両グループを、ロード済みスライスシートのメッシュへ差し替える。
   * 非同期アセットロード完了前でも即座に車両を描画し、準備完了後に高精細モデルへ切り替えるため。
   * @param g 車両メッシュグループ
   * @param category 車両カテゴリ
   * @param variantIndex 見た目バリアント番号（taxi の 0〜2）
   */
  private upgradeVehicleToSpriteStack(g: THREE.Group, category: VehicleCategory, variantIndex = 0): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const key = this.resolveLoadedVehicleAssetKey(category, variantIndex);
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return;

    // 全アセット共通の 1px = STACK_METERS_PER_PX の正方ピクセルで描き、1 スライス = 1px 持ち上げる (SpriteCook 方式)
    // 表示サイズは絵のピクセル数（1px = 0.1m）が既定。<id>.json の display で上書きできる
    const size = resolveStackDisplaySize(meta);
    const geo = this.geoCache.getOrCreate(key, size, RENDER_LAYERS.VEHICLE.yOffset);
    if (!geo) return;
    this.geoCache.attachStackMesh(g, geo, tex, RENDER_LAYERS.VEHICLE.renderOrder);
    // 損傷象限と耐久比から凹み・歪みを描くシェーダ（collision_dent_shadow_and_vehicle_tuning_spec §2）
    const stackMesh = g.userData.stackMesh as THREE.Mesh;
    attachVehicleDentShader(stackMesh.material as THREE.MeshLambertMaterial, { soot: this.vehicleSootEnabled });
    g.userData.sliceCount = meta.sliceCount;
    g.userData.assetKey = key;
    this.placeVehicleLights(g, category, resolveVehicleLightLayout(meta.lights, size, RENDER_LAYERS.VEHICLE.yOffset));
    g.userData.displaySize = size;
    g.userData.usingSpriteStack = true;
    g.userData.damageState = 'normal';
    this.attachVehicleTurretIfNeeded(g, category);
  }

  /**
   * 読み込み済みの車両アセットキーを決める。
   * バリアントのテクスチャ・メタが揃っていなければ車種の基本アセット（`vehicles/<category>`）を使い、
   * テクスチャ・メタ・ジオメトリ・損傷差分がすべて同じアセットを参照するようにする。
   * @param category 車両カテゴリ
   * @param variantIndex 見た目バリアント番号（taxi の 0〜2）
   * @returns 使用するアセットキー
   */
  private resolveLoadedVehicleAssetKey(category: VehicleCategory, variantIndex: number): string {
    const key = resolveVehicleAssetKey(category, variantIndex);
    if (this.assets.getTexture(key) && this.assets.getMeta(key)) return key;
    return `vehicles/${category}`;
  }

  /**
   * 車両スペックに分離砲塔定義がある場合、砲塔ピボットグループとスプライトスタックメッシュを生成して装着する。
   * @param g 車両メッシュグループ
   * @param category 車両カテゴリ
   */
  private attachVehicleTurretIfNeeded(g: THREE.Group, category: VehicleCategory): void {
    const turretSpec = VEHICLES[category]?.turret;
    if (!turretSpec || g.userData.turretPivot) return;
    const tTex = this.assets.getTexture(turretSpec.assetId);
    const tMeta = this.assets.getMeta(turretSpec.assetId);
    if (!tTex || !tMeta) return;

    const tSize = resolveStackDisplaySize(tMeta);
    const tGeo = this.geoCache.getOrCreate(turretSpec.assetId, tSize, RENDER_LAYERS.VEHICLE.yOffset);
    if (!tGeo) return;

    const pivot = new THREE.Group();
    const pivotY = turretSpec.turretZOffsetIncludedInFrame ? 0 : turretSpec.turretBaseUp;
    pivot.position.set(turretSpec.pivotFromHullCenter.forward, pivotY, turretSpec.pivotFromHullCenter.right);

    const turretHolder = new THREE.Group();
    turretHolder.position.set(
      turretSpec.turretImageCenterFromPivot.forward,
      0,
      turretSpec.turretImageCenterFromPivot.right,
    );
    this.geoCache.attachStackMesh(turretHolder, tGeo, tTex, RENDER_LAYERS.VEHICLE.renderOrder + 1);
    const turretMesh = turretHolder.userData.stackMesh as THREE.Mesh | undefined;
    if (turretMesh) {
      attachVehicleDentShader(turretMesh.material as THREE.MeshLambertMaterial, { soot: this.vehicleSootEnabled });
      pivot.userData.turretMesh = turretMesh;
      pivot.userData.turretAssetKey = turretSpec.assetId;
      pivot.userData.turretSize = tSize;
      pivot.userData.turretSliceCount = tMeta.sliceCount;
    }
    pivot.add(turretHolder);
    g.add(pivot);
    g.userData.turretPivot = pivot;
  }

  /**
   * 車両メッシュグループ生成
   *
   * 指定カテゴリの車両向けにフォールバック積層ボディ・サイレン・ブレーキランプ・運転席ドア・ヘッドライトを構築する。
   * テクスチャ読み込み前でも即座に描画でき、準備完了後にスプライトスタックへ昇格できるようにするため。
   * @param category 車両カテゴリ
   * @param variantIndex 見た目バリアント番号（taxi の 0〜2）
   * @returns 構築された車両メッシュグループ
   */
  createVehicleStack(category: VehicleCategory, variantIndex = 0): THREE.Group {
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
    this.upgradeVehicleToSpriteStack(g, category, variantIndex);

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
      const doorPivot = this.createDoorPivot(category, 0);
      // 閉じた扉は車体の絵に描かれているため、開くときだけ見せる
      doorPivot.visible = false;
      g.userData.driverDoor = doorPivot;
      g.add(doorPivot);
    }
    return g;
  }

  /**
   * 前ヒンジのドアを生成する
   * @param category 車両カテゴリ
   * @param door ドアの番号（VehicleSpec.doors の並び。0 = 運転席）
   * @returns ヒンジ位置を原点とするドア
   */
  private createDoorPivot(category: VehicleCategory, door: number): THREE.Group {
    const spec = VEHICLES[category];
    const target = resolveVehicleDoors(spec)[door];
    const layout = computeDoorLayout(spec, target);
    const pivot = new THREE.Group();
    pivot.position.set(
      layout.hinge.lx,
      RENDER_LAYERS.VEHICLE.yOffset + (target.bottom + target.top) / 2,
      layout.hinge.ly * target.side,
    );
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(layout.doorLen, target.top - target.bottom, 0.12),
      new THREE.MeshLambertMaterial({ color: new THREE.Color(spec.colorHex).multiplyScalar(0.9) }),
    );
    panel.position.set(-layout.doorLen / 2, 0, 0);
    pivot.add(panel);
    return pivot;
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
      ...(g.userData.sirenGroundWash ? [g.userData.sirenGroundWash as THREE.Mesh] : []),
    ];
    for (const m of old) {
      g.remove(m);
      m.traverse((o) => {
        if (o instanceof THREE.Sprite) o.material.dispose();
        if (!(o instanceof THREE.Mesh)) return;
        // 共有のジオメトリ（回転灯の板）は他の車両が使うので破棄しない
        if (!o.userData.sharedGeo) o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    }
    g.userData.sirenLights = [];
    g.userData.brakeLights = [];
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
    // 共有の影のマテリアルはシェーダで shadowH だけずらす。車両の影は今の太陽で投影済みなのでずらさない（§10.6）
    geo.setAttribute('shadowH', new THREE.BufferAttribute(new Float32Array(VEHICLE_SHADOW_MAX_POINTS), 1));
    const index: number[] = [];
    for (let i = 1; i + 1 < VEHICLE_SHADOW_MAX_POINTS; i++) index.push(0, i, i + 1);
    geo.setIndex(index);
    // 建物の影と共有のマテリアル（ステンシルで重なりを二重に濃くしない）
    const m = new THREE.Mesh(geo, getWorldShadowMaterial());
    m.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;
    m.frustumCulled = false;
    return m;
  }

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
        // 半径 1 より外は負になり、テクスチャ生成側で 0 に切り詰められる
        map: createRadialAlphaTexture(32, (r) => 1 - r * r),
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
      getLiveSun(),
    );
    const pos = shadow.geometry.getAttribute('position') as THREE.BufferAttribute;
    const y = groundZ + RENDER_LAYERS.SHADOW.yOffset;
    for (let i = 0; i < VEHICLE_SHADOW_MAX_POINTS; i++) {
      pos.setXYZ(i, this.vehicleShadowTmpX[i], y, this.vehicleShadowTmpY[i]);
    }
    pos.needsUpdate = true;
    const ao = shadow.userData.contactAo as THREE.Mesh | undefined;
    if (ao) {
      const t = computeVehicleContactAoTransform(v.x, v.y, v.angle, size.lengthMeters, size.widthMeters, groundZ);
      ao.position.set(t.x, t.y, t.z);
      ao.rotation.set(0, t.rotationY, 0);
      ao.scale.set(t.scaleX, 1, t.scaleZ);
    }
  }

  /**
   * 車両メッシュ・接地影・損傷表現同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 全車両の位置・回転・ダメージ状態・ドア開閉・タイヤ痕・接地影を同期する。
   */
  syncVehicles(world: WorldState, dt: number, camX: number, camY: number, hasCam: boolean): void {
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
      this.shadeTracker.deleteShade(vehId);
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
   * @remarks 1台の車両のメッシュ生成・ダメージ差分・灯火・ドア・影・スキッド更新を行う。
   */
  private syncSingleVehicle(
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    world: WorldState,
    dt: number,
  ): void {
    let mesh = this.vehicleMeshes.get(v.id);
    let shadow = this.vehicleShadows.get(v.id);
    if (!mesh) {
      mesh = this.createVehicleStack(v.category, v.variantIndex);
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
    this.upgradeVehicleToSpriteStack(mesh, v.category, v.variantIndex);
    const turretPivot = mesh.userData.turretPivot as THREE.Group | undefined;
    if (turretPivot) {
      turretPivot.rotation.y = -(v.turretAngle - v.angle);
    }
    // 坂道では地面の傾きに合わせて描く（水平のままだと上り側の車体が地面に埋まる）
    const displaySize = (mesh.userData.displaySize as StackDisplaySize | undefined) ?? VEHICLES[v.category];
    const poseChanged =
      mesh.userData.lastPoseX !== v.x ||
      mesh.userData.lastPoseY !== v.y ||
      mesh.userData.lastPoseZ !== v.z ||
      mesh.userData.lastPoseAngle !== v.angle ||
      mesh.userData.lastPoseSway !== v.bodySway ||
      mesh.userData.lastPoseSize !== displaySize;
    if (poseChanged) {
      const pose = computeVehicleGroundPoseInto(
        this.boundGroundElevFn,
        v.x,
        v.y,
        v.angle,
        displaySize,
        v.z,
        this.poseScratch,
      );
      // 乗り降りの体重移動・ドアの開閉で、車体を横へわずかに揺らす（player_controls.md §5.5）
      const sway = v.bodySway;
      mesh.position.set(v.x - Math.sin(v.angle) * sway, pose.y, v.y + Math.cos(v.angle) * sway);
      // 向き (Y) → 縦の傾き (Z) → 横の傾き (X) の順にローカル軸で回す
      mesh.rotation.set(pose.roll, -v.angle - sway * SWAY_YAW_PER_METER, pose.pitch, 'YZX');
      mesh.userData.lastPoseSway = sway;
      mesh.userData.lastPoseX = v.x;
      mesh.userData.lastPoseY = v.y;
      mesh.userData.lastPoseZ = v.z;
      mesh.userData.lastPoseAngle = v.angle;
      mesh.userData.lastPoseSize = displaySize;
      if (shadow) this.updateVehicleShadow(shadow, v, displaySize, pose.centerY);
    }
    mesh.visible = true;
    if (shadow) shadow.visible = true;
    // 建物・高架の影の中なら暗くする（中心・前端・後端の 3 点の影の割合）
    const fx = Math.cos(v.angle) * displaySize.lengthMeters * 0.4;
    const fy = Math.sin(v.angle) * displaySize.lengthMeters * 0.4;
    const shade = this.shadeTracker.stepVehicleShade(v.id, v.x, v.y, v.z, fx, fy, dt);
    const shadedStack = mesh.userData.stackMesh as THREE.Mesh | undefined;
    if (shadedStack) shadedStack.userData.shade = shade;
    const turretMeshForShade = (mesh.userData.turretPivot as THREE.Group | undefined)?.userData.turretMesh as
      | THREE.Mesh
      | undefined;
    if (turretMeshForShade) turretMeshForShade.userData.shade = shade;

    // 車両由来の粒子は車両の高さ（路面標高）から出す
    this.vfxPool.setSpawnBaseHeight(v.z);
    this.updateVehicleDamageVisuals(mesh, v, dt);
    this.updateVehicleLightsAndDoor(mesh, v, world.elapsedSec, dt);

    this.skidMarks.updateVehicleTrails(v, world, world.elapsedSec);
    this.emitVehicleTireSmoke(v, world);
    this.vfxPool.setSpawnBaseHeight(null);
  }

  /**
   * 車両ダメージテクスチャ・フラッシュ・煙/炎演出更新
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param dt 経過時間（秒）
   * @remarks 車両の損傷段階に応じて差分テクスチャを切り替え、被弾発光やエンジン煙を発生させる。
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
      const turretPivot = mesh.userData.turretPivot as THREE.Group | undefined;
      const turretMesh = turretPivot?.userData.turretMesh as THREE.Mesh | undefined;
      if (turretMesh) {
        this.syncVehicleDamageEmissive(turretMesh, v);
      }
    }
    this.emitVehicleDamageVfx(mesh, v, dt);
  }

  /**
   * 車両ダメージ差分テクスチャ同期
   * @param mesh 車両グループメッシュ
   * @param stackMesh SpriteStack メッシュ
   * @param v 車両エンティティ
   * @remarks 車両の破損・炎上状態に応じて通常/損傷/黒焦げテクスチャを切り替える。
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

    const normalKey =
      (mesh.userData.assetKey as string | undefined) ?? resolveVehicleAssetKey(v.category, v.variantIndex);
    // 黒焦げ差分が無い車種は通常テクスチャのまま（色調で焦げを表す）
    const burnedTex = v.exploded ? this.assets.getTexture(`${normalKey}_burned`) : undefined;
    const tex = burnedTex ?? this.assets.getTexture(normalKey);
    if (tex) {
      const mat = stackMesh.material as THREE.MeshLambertMaterial;
      mat.map = tex;
      mat.needsUpdate = true;
    }
    this.syncVehicleTurretDamageTexture(mesh, v.exploded);
    mesh.userData.damageState = desiredState;
  }

  /**
   * 車両の分離砲塔テクスチャを通常/黒焦げ状態に合わせて同期する。
   * @param mesh 車両グループメッシュ
   * @param exploded 爆発済みか
   */
  private syncVehicleTurretDamageTexture(mesh: THREE.Group, exploded: boolean): void {
    const turretPivot = mesh.userData.turretPivot as THREE.Group | undefined;
    const turretMesh = turretPivot?.userData.turretMesh as THREE.Mesh | undefined;
    const turretKey = turretPivot?.userData.turretAssetKey as string | undefined;
    if (!turretMesh || !turretKey) return;
    const tBurned = exploded ? this.assets.getTexture(`${turretKey}_burned`) : undefined;
    const tTex = tBurned ?? this.assets.getTexture(turretKey);
    if (!tTex) return;
    const tMat = turretMesh.material as THREE.MeshLambertMaterial;
    tMat.map = tTex;
    tMat.needsUpdate = true;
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
    const soot = this.vehicleSootEnabled ? computeVehicleSootAmount(getVehicleDamageStage(v), v.onFire) : 0;
    uniforms.uSoot.value = soot;
    const turretPivot = mesh.userData.turretPivot as THREE.Group | undefined;
    const turretMesh = turretPivot?.userData.turretMesh as THREE.Mesh | undefined;
    const tUniforms = turretMesh
      ? ((turretMesh.material as THREE.Material).userData.dentUniforms as VehicleDentUniforms | undefined)
      : undefined;
    if (tUniforms) tUniforms.uSoot.value = soot;
    const hpRatio = vehicleHpRatio(v.hp, v.maxHp);
    const key = (v.damageMask << 7) | (Math.round(hpRatio * 50) << 1) | (v.exploded ? 1 : 0);
    if (mesh.userData.dentKey === key) return;
    mesh.userData.dentKey = key;
    setVehicleSootSeed(uniforms, v.id);
    const state = computeVehicleDentState(v.damageMask, hpRatio, size.lengthMeters, size.widthMeters, v.exploded);
    updateVehicleDentUniforms(uniforms, state, mesh.userData.sliceCount as number, size.lengthMeters, size.widthMeters);
    this.syncVehicleTurretDents(mesh, v, hpRatio);
  }

  /**
   * 分離砲塔の凹み・歪み・煤シェーダ uniform を車体と同じ耐久度・損傷状態で更新する。
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param hpRatio 耐久度比（0〜1）
   */
  private syncVehicleTurretDents(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    hpRatio: number,
  ): void {
    const turretPivot = mesh.userData.turretPivot as THREE.Group | undefined;
    const turretMesh = turretPivot?.userData.turretMesh as THREE.Mesh | undefined;
    const tSize = turretPivot?.userData.turretSize as StackDisplaySize | undefined;
    const tSliceCount = turretPivot?.userData.turretSliceCount as number | undefined;
    if (!turretMesh || !tSize || typeof tSliceCount !== 'number') return;
    const tUniforms = (turretMesh.material as THREE.Material).userData.dentUniforms as VehicleDentUniforms | undefined;
    if (!tUniforms) return;
    tUniforms.uSoot.value = this.vehicleSootEnabled ? computeVehicleSootAmount(getVehicleDamageStage(v), v.onFire) : 0;
    setVehicleSootSeed(tUniforms, v.id);
    const tState = computeVehicleDentState(v.damageMask, hpRatio, tSize.lengthMeters, tSize.widthMeters, v.exploded);
    updateVehicleDentUniforms(tUniforms, tState, tSliceCount, tSize.lengthMeters, tSize.widthMeters);
  }

  /**
   * 車両被弾フラッシュ・黒焦げ色調更新
   * @param stackMesh SpriteStack メッシュ
   * @param v 車両エンティティ
   * @remarks 被弾フラッシュタイマーまたは爆発状態に応じてマテリアルの発光色と乗算色を更新する。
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
   * @remarks ダメージ段階 2〜4 の未爆発車両のボンネット位置から煙または多層炎上VFX・動的ライトを発生させる。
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
    const accum = prev + dt * tireSparkRate(Math.hypot(v.vx, v.vy));
    if (!Number.isFinite(accum)) return;
    const sparkCount = Math.floor(accum);
    mesh.userData.tireSparkAccum = accum - sparkCount;
    // 1 未満なら火花 0 個で蓄積だけ持ち越す
    if (sparkCount === 0) return;
    const spec = VEHICLES[v.category];
    const cosA = Math.cos(v.angle);
    const sinA = Math.sin(v.angle);
    for (let i = 0; i < sparkCount; i++) {
      // 4 輪のどれかの、車体の側面のすぐ外側（車体に隠れないように）
      const fwd = (Math.random() < 0.5 ? 1 : -1) * spec.lengthMeters * 0.32;
      // 車体の左側（進行方向の左手）か右側かの外向き法線
      const left = Math.random() < 0.5;
      const nx = left ? -sinA : sinA;
      const ny = left ? cosA : -cosA;
      const side = spec.widthMeters * 0.5 + 0.12;
      this.vfxPool.spawnTireSpark(v.x + cosA * fwd + nx * side, v.y + sinA * fwd + ny * side, v.vx, v.vy, nx, ny);
    }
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
   * @param dt 経過時間（秒）
   * @remarks ブレーキランプ、緊急車両サイレン灯、損傷マーカーおよび運転席ドアの開閉角を更新する。
   */
  private updateVehicleLightsAndDoor(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    elapsedSec: number,
    dt: number,
  ): void {
    for (const brake of (mesh.userData.brakeLights as THREE.Mesh[] | undefined) ?? []) brake.visible = v.braking;

    this.updateVehicleSirenAndMarker(mesh, v, elapsedSec);
    this.updateVehicleDoors(mesh, v, dt);
  }

  /**
   * サイレン灯・損傷マーカー更新
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param elapsedSec ワールド経過秒
   * @remarks サイレン点滅色と発煙/炎上マーカーの可視性・色を更新する。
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
   * ドア開閉アニメーション更新
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param dt 経過時間（秒）
   * @remarks 開閉の進みは描画側で持つ。ゲストは開いているかだけを受け取るため、ホストと同じ動きになる（player_controls.md §5.5）。
   */
  private updateVehicleDoors(
    mesh: THREE.Group,
    v: WorldState['vehicles'] extends Map<string, infer V> ? V : never,
    dt: number,
  ): void {
    const driverDoor = mesh.userData.driverDoor as THREE.Group | undefined;
    const prev = (mesh.userData.doorRatio as number | undefined) ?? 0;
    if (!driverDoor || (prev === 0 && v.doorTimer <= 0)) return;

    const swing = stepDoorSwing(prev, v.doorTimer, dt);
    // 閉まり始めたら扉を変えない（閉まりきる前に車両側の指定が既定へ戻るため）
    const openDoors = (swing.closing ? (mesh.userData.openDoors as number | undefined) : v.openDoors) || 1;
    mesh.userData.doorRatio = swing.ratio;
    mesh.userData.openDoors = openDoors;
    const angle = swing.ratio > 0 ? doorSwingAngle(swing) : 0;
    driverDoor.rotation.y = (openDoors & 1) !== 0 ? angle : 0;
    driverDoor.visible = driverDoor.rotation.y !== 0;
    resolveVehicleDoors(VEHICLES[v.category]).forEach(({ side }, door) => {
      if (door > 0) this.swingExtraDoor(mesh, v.category, door, (openDoors & (1 << door)) !== 0 ? angle * side : 0);
    });
  }

  /**
   * 運転席以外のドアの開閉。使うときに初めて作り、閉じている間は隠す
   * @param mesh 車両グループメッシュ
   * @param category 車両カテゴリ
   * @param door ドアの番号
   * @param angle 開き角 [rad]（0 = 閉）
   */
  private swingExtraDoor(mesh: THREE.Group, category: VehicleCategory, door: number, angle: number): void {
    const pivots = (mesh.userData.extraDoors ??= {}) as Record<number, THREE.Group>;
    if (!pivots[door]) {
      if (angle === 0) return;
      pivots[door] = this.createDoorPivot(category, door);
      mesh.add(pivots[door]);
    }
    pivots[door].visible = angle !== 0;
    pivots[door].rotation.y = angle;
  }

  /**
   * 車両スキッド時タイヤ煙発生
   * @param v 車両エンティティ
   * @param world ワールド状態
   * @remarks スキッド中の後輪位置から一定距離ごとにタイヤスモークを生成する。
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
   * 鉄道路線上の複数両編成（先頭車＋中間車×2＋後尾車）を同期する
   * @param world ワールド状態
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 稼働中の全列車の位置・向き・高架標高を更新する（範囲外は非表示）。
   */
  syncTrain(world: WorldState, camX = 0, camY = 0, hasCam = false): void {
    const activeIds = new Set<string>();
    for (const train of world.getRailVehicles()) {
      if (!train.active) continue;
      activeIds.add(train.id);
      this.syncTrainConsist(world, train, camX, camY, hasCam);
    }
    this.hideInactiveTrainConsists(activeIds);
    if (this.trainGroup) this.trainGroup.visible = false;
  }

  /**
   * 1 編成（先頭車＋中間車×2＋後尾車）のメッシュを軌道へ同期する
   * @param world ワールド状態
   * @param train 列車エンティティ
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  private syncTrainConsist(
    world: WorldState,
    train: ReturnType<WorldState['getRailVehicles']>[number],
    camX: number,
    camY: number,
    hasCam: boolean,
  ): void {
    const consistCategories = ['train', 'train_middle', 'train_middle', 'train'] as const;
    const cars = this.getOrCreateTrainConsist(train.id, consistCategories);
    const track = findRailTrackById(world.map.railTracks, world.map.trainLoopWaypoints, train.trackId);
    if (!track) {
      for (const c of cars) c.visible = false;
      return;
    }

    this.placeTrainConsistCars(world, train, track, cars, consistCategories, camX, camY, hasCam);
  }

  /**
   * 列車 ID に紐づく編成グループ配列を取得（未生成なら生成）する
   * @param trainId 列車 ID
   * @param categories 編成の車両カテゴリ配列
   * @returns 車両グループ配列
   */
  private getOrCreateTrainConsist(trainId: string, categories: readonly ('train' | 'train_middle')[]): THREE.Group[] {
    let cars = this.trainConsists.get(trainId);
    if (!cars) {
      cars = categories.map((cat) => {
        const g = this.createVehicleStack(cat);
        this.group.add(g);
        return g;
      });
      this.trainConsists.set(trainId, cars);
    }
    return cars;
  }

  /**
   * 編成内の各車両を軌道上の距離オフセットへ配置する
   * @param world ワールド状態
   * @param train 列車エンティティ
   * @param track 路線定義
   * @param cars 車両グループ配列
   * @param categories 車両カテゴリ配列
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  private placeTrainConsistCars(
    world: WorldState,
    train: ReturnType<WorldState['getRailVehicles']>[number],
    track: RailTrack,
    cars: THREE.Group[],
    categories: readonly ('train' | 'train_middle')[],
    camX: number,
    camY: number,
    hasCam: boolean,
  ): void {
    const carSpacing = 20.4;
    const { cumulative, totalLength } = buildRailArcLengths(track.points, track.closed);
    const headArc = projectTrainArcDistance(track, cumulative, train.x, train.y, train.waypointIndex, train.direction);
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const pose = sampleRailTrackAtDistance(
        track,
        cumulative,
        totalLength,
        headArc - train.direction * (i * carSpacing),
        train.direction,
      );
      if (!pose.inBounds || isOutOfRenderRange(pose.x, pose.y, camX, camY, hasCam)) {
        car.visible = false;
        continue;
      }
      this.upgradeVehicleToSpriteStack(car, categories[i]);
      car.visible = true;
      const elev = pose.z ?? train.elevationZ ?? world.getGroundElevationAt(pose.x, pose.y);
      car.position.set(pose.x, elev + 0.4, pose.y);
      car.rotation.y = i === cars.length - 1 ? -(pose.angle + Math.PI) : -pose.angle;
    }
  }

  /**
   * 非アクティブになった編成のメッシュを非表示にする
   * @param activeIds 現在アクティブな列車 ID 集合
   */
  private hideInactiveTrainConsists(activeIds: ReadonlySet<string>): void {
    for (const [id, cars] of this.trainConsists) {
      if (activeIds.has(id)) continue;
      for (const c of cars) c.visible = false;
    }
  }

  /**
   * タイヤ煙パーティクル GPU 時間更新
   * @param dt 経過時間（秒）
   * @remarks 経過時間を GPU シェーダ uniform へ渡す（毎フレームの CPU ループ・行列転送ゼロ）。
   */
  updateTireSmokes(dt: number): void {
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
      // 未使用（spawnTime = -1）のスロットは経過が寿命を超えているので数えない
      if (this.smokeElapsed - spawnTime < maxTtl) {
        count++;
      }
    }
    return count;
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
   * 管理中の全車両メッシュグループを収集する。
   * @returns 車両メッシュグループ配列
   */
  collectOwnedGroups(): THREE.Group[] {
    return [...this.vehicleMeshes.values()];
  }

  /**
   * 管理中の全車両影メッシュを収集する。
   * @returns 車両影メッシュ配列
   */
  collectOwnedShadows(): THREE.Mesh[] {
    return [...this.vehicleShadows.values()];
  }

  /**
   * タイヤ煙リソースと車両・影マップを破棄・クリアする。
   */
  disposeResources(): void {
    this.smokeMesh.geometry.dispose();
    this.smokeMat.dispose();
    this.vehicleMeshes.clear();
    this.vehicleShadows.clear();
  }
}
