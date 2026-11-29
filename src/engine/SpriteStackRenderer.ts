import * as THREE from 'three';
import { PLAYER_COLORS, VEHICLES, VehicleCategory } from '../game/constants';
import { NpcPedRole } from '../game/npc/NpcTypes';
import { WorldState } from '../game/WorldState';
import { TileType } from '../map/MapData';
import { DecalParticlePool, SkidSize } from './DecalParticlePool';
import { SkidMarkSystem } from './SkidMarkSystem';
import {
  computeDropShadowOffset,
  getTimeOfDayPalette,
  RENDER_LAYERS,
  TimeOfDay,
} from './LightingShadowSystem';
import { SpriteStackAssets } from './SpriteStackAssets';
import { createSpriteStackGeometry, createSpriteStackMaterial } from './SpriteStackMesh';
import { CombatVfxPool } from './CombatVfxPool';
import { DynamicLightPool } from './DynamicLightPool';
import { LightningRenderer } from './LightningBolt';
import { getVehicleDamageStage } from '../game/WorldState';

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
  gang_car: 'medium',
};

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
export class SpriteStackRenderer {
  readonly group = new THREE.Group();
  readonly decals: DecalParticlePool;
  readonly skidMarks: SkidMarkSystem;
  readonly assets = new SpriteStackAssets();
  readonly vfxPool = new CombatVfxPool(2048);
  readonly lightPool = new DynamicLightPool(16);
  readonly lightningRenderer = new LightningRenderer();
  private lastSkidPos = new Map<string, { x: number; y: number }>();
  private vehicleMeshes = new Map<string, THREE.Group>();
  private vehicleShadows = new Map<string, THREE.Mesh>();
  private playerMeshes = new Map<string, THREE.Group>();
  private playerShadows = new Map<string, THREE.Mesh>();
  private playerCorpseMeshes = new Map<string, THREE.Group>();
  private pedestrianMeshes = new Map<string, THREE.Group>();
  private pedestrianShadows = new Map<string, THREE.Mesh>();
  private xrayMesh: THREE.Mesh;
  private pickupMeshes = new Map<string, THREE.Object3D>();
  private projectileGroup = new THREE.Group();
  private hazardGroup = new THREE.Group();
  private explosionGroup = new THREE.Group();
  private smokeGroup = new THREE.Group();
  private sparkGroup = new THREE.Group();
  private staticPropGroup = new THREE.Group();
  private trainGroup: THREE.Group | null = null;
  private activeSmokes: Array<{ mesh: THREE.Mesh; ttl: number; maxTtl: number }> = [];
  private enableHeadlights: boolean;
  private stackGeoCache = new Map<string, THREE.BufferGeometry>();

  constructor(timeOfDay: TimeOfDay = 'noon', maxDecals = 2048) {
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
    });
    this.xrayMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 10), xrayMat);
    this.xrayMesh.renderOrder = RENDER_LAYERS.XRAY.renderOrder;
    this.xrayMesh.visible = false;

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
      this.lightningRenderer.group,
      this.xrayMesh
    );
  }

  private getOrCreateStackGeometry(
    key: string,
    widthMeters: number,
    lengthMeters: number,
    heightMeters: number,
    yBase = 0
  ): THREE.BufferGeometry | null {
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

  private upgradeVehicleToSpriteStack(g: THREE.Group, category: VehicleCategory): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const key = `vehicles/${category}`;
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return;

    const spec = VEHICLES[category];
    const pxToMeters = spec.lengthMeters / meta.sliceH;
    const heightMeters = meta.sliceCount * pxToMeters * 1.15;
    const geo = this.getOrCreateStackGeometry(
      key,
      spec.widthMeters,
      spec.lengthMeters,
      heightMeters,
      RENDER_LAYERS.VEHICLE.yOffset
    );
    if (!geo) return;

    const bodyGroup = g.userData.bodyGroup as THREE.Group | undefined;
    if (bodyGroup) g.remove(bodyGroup);

    const stackMesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    stackMesh.renderOrder = RENDER_LAYERS.VEHICLE.renderOrder;
    g.add(stackMesh);
    g.userData.stackMesh = stackMesh;
    g.userData.usingSpriteStack = true;
    g.userData.damageState = 'normal';
  }

  private upgradeCharacterToSpriteStack(g: THREE.Group): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const baseKey = g.userData.baseKey as string | undefined;
    if (!baseKey) return;
    const tex = this.assets.getTexture(baseKey);
    if (!tex) return;

    const geo = this.getOrCreateStackGeometry(baseKey, 1.35, 1.35, 1.45, 0);
    if (!geo) return;

    const bodyGroup = g.userData.bodyGroup as THREE.Group | undefined;
    if (bodyGroup) g.remove(bodyGroup);

    const stackMesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    stackMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
    g.add(stackMesh);
    g.userData.stackMesh = stackMesh;

    const downedKey = `${baseKey}_downed`;
    const downedTex = this.assets.getTexture(downedKey);
    const downedGeo = downedTex
      ? this.getOrCreateStackGeometry(downedKey, 1.35, 1.68, 0.45, 0)
      : null;
    if (downedTex && downedGeo) {
      const downedMesh = new THREE.Mesh(downedGeo, createSpriteStackMaterial(downedTex));
      downedMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
      downedMesh.visible = false;
      g.add(downedMesh);
      g.userData.downedStackMesh = downedMesh;
    }

    g.userData.usingSpriteStack = true;
    this.applyCharacterDownedPose(g, Boolean(g.userData.isDowned));
  }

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

    const visual =
      (stackMesh as THREE.Object3D | undefined) ??
      (g.userData.bodyGroup as THREE.Object3D | undefined);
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

  private updateCharacterTexture(
    mesh: THREE.Group,
    speed: number,
    weaponId: string,
    elapsedSec: number
  ): void {
    if (mesh.userData.isDowned) return;
    const stackMesh = mesh.userData.stackMesh as THREE.Mesh | undefined;
    const baseKey = mesh.userData.baseKey as string | undefined;
    if (!stackMesh || !baseKey || !this.assets.ready) return;

    const walkIdx = speed > 0.4 ? Math.floor(elapsedSec * 8) % 4 : 0;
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

  private getPedestrianAppearance(role: NpcPedRole, id: string): { baseKey: string; fallbackColor: number } {
    if (role === 'cop' || role === 'swat_trooper' || role === 'soldier') {
      return { baseKey: 'characters/police_officer', fallbackColor: 0x1e3a8a };
    }
    if (role === 'paramedic') {
      return { baseKey: 'characters/ped_casual', fallbackColor: 0xf8fafc };
    }
    if (role === 'firefighter') {
      return { baseKey: 'characters/ped_suit', fallbackColor: 0xdc2626 };
    }
    if (role === 'gang_member' || role === 'agent') {
      return { baseKey: 'characters/ped_suit', fallbackColor: 0x475569 };
    }
    const useSuit = id.charCodeAt(id.length - 1) % 2 === 0;
    return useSuit
      ? { baseKey: 'characters/ped_suit', fallbackColor: 0x475569 }
      : { baseKey: 'characters/ped_casual', fallbackColor: 0xf4f4f5 };
  }

  /**
   * 静的プロップをワールド空間 Z 積層メッシュとして配置する (仕様 2.1 / 6節)
   */
  addStaticProp(propId: string, x: number, z: number, y: number, angleRad = 0, scaleMeters = 1.8): THREE.Mesh | null {
    const key = `props/${propId}`;
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return null;

    const pxToMeters = scaleMeters / Math.max(meta.sliceW, meta.sliceH);
    const geo = this.getOrCreateStackGeometry(
      key,
      meta.sliceW * pxToMeters,
      meta.sliceH * pxToMeters,
      meta.sliceCount * pxToMeters * 1.15,
      0
    );
    if (!geo) return null;

    const mesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    mesh.position.set(x, z + RENDER_LAYERS.VEHICLE.yOffset, y);
    mesh.rotation.y = -angleRad;
    mesh.renderOrder = RENDER_LAYERS.VEHICLE.renderOrder;
    this.staticPropGroup.add(mesh);
    return mesh;
  }

  private createVehicleStack(category: VehicleCategory): THREE.Group {
    const spec = VEHICLES[category];
    const g = new THREE.Group();
    const bodyGroup = new THREE.Group();
    const layers = 6;
    const baseColor = new THREE.Color(spec.colorHex);

    for (let i = 0; i < layers; i++) {
      const shrink = i >= 4 ? 0.72 : 1.0;
      const geo = new THREE.BoxGeometry(spec.lengthMeters * shrink, 0.24, spec.widthMeters * (i >= 4 ? 0.82 : 1.0));
      const c = baseColor.clone().multiplyScalar(0.75 + i * 0.05);
      if (i === 4 && category !== 'truck') {
        c.setHex(0x1e293b);
      }
      const mat = new THREE.MeshLambertMaterial({ color: c });
      const slice = new THREE.Mesh(geo, mat);
      slice.position.y = RENDER_LAYERS.VEHICLE.yOffset + i * 0.24;
      bodyGroup.add(slice);
    }
    g.add(bodyGroup);
    g.userData.bodyGroup = bodyGroup;
    g.userData.category = category;
    this.upgradeVehicleToSpriteStack(g, category);

    if (category === 'police' || category === 'ambulance' || category === 'firetruck') {
      const light = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.22, 0.9),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      light.position.y = 1.65;
      g.userData.sirenLight = light;
      g.add(light);
    }

    // ブレーキランプ (vehicle_physics_spec 5.3節)
    if (category !== 'train') {
      const brake = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.2, spec.widthMeters * 0.72),
        new THREE.MeshBasicMaterial({ color: 0xff1e42 })
      );
      brake.position.set(-spec.lengthMeters * 0.5, 0.55, 0);
      brake.visible = false;
      g.userData.brakeLight = brake;
      g.add(brake);

      const damageMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.75 })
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
        new THREE.MeshLambertMaterial({ color: baseColor.clone().multiplyScalar(0.9) })
      );
      doorPanel.position.set(-spec.lengthMeters * 0.14, 0, 0);
      doorPivot.add(doorPanel);
      g.userData.driverDoor = doorPivot;
      g.add(doorPivot);
    }

    // Dusk / Night モード用ヘッドライト光条
    if (this.enableHeadlights && category !== 'train') {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 8.5, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfef9c3,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      cone.rotation.z = Math.PI / 2;
      cone.position.set(spec.lengthMeters * 0.5 + 4.2, 0.35, 0);
      g.add(cone);
    }
    return g;
  }

  private createVehicleShadow(category: VehicleCategory): THREE.Mesh {
    const spec = VEHICLES[category];
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.55,
      depthTest: true,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(spec.lengthMeters * 1.02, spec.widthMeters * 1.02), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;
    return m;
  }

  private createCharacterMesh(
    fallbackColor: THREE.ColorRepresentation,
    baseKey: string,
    isTagTarget = false
  ): THREE.Group {
    const g = new THREE.Group();
    const bodyGroup = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 1.1, 8),
      new THREE.MeshLambertMaterial({ color: fallbackColor })
    );
    body.position.y = 0.65;
    bodyGroup.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xfde68a })
    );
    head.position.y = 1.35;
    bodyGroup.add(head);

    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.18, 0.18),
      new THREE.MeshLambertMaterial({ color: 0x0f172a })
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
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);
    }
    return g;
  }

  private createPickupObject(kind: string): THREE.Group {
    const g = new THREE.Group();
    const color =
      kind === 'health'
        ? 0x22c55e
        : kind === 'armor'
          ? 0x38bdf8
          : kind === 'powerup'
            ? 0xc084fc
            : 0xfacc15;
    const fallback = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.9, 0.9),
      new THREE.MeshBasicMaterial({ color })
    );
    g.add(fallback);
    g.userData.fallback = fallback;
    g.userData.kind = kind;
    this.upgradePickupToSpriteStack(g);
    return g;
  }

  private upgradePickupToSpriteStack(g: THREE.Group): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const kind = (g.userData.kind as string) ?? 'health';
    const itemId =
      kind === 'health'
        ? 'pickup_health'
        : kind === 'armor'
          ? 'pickup_armor'
          : kind === 'powerup'
            ? 'pickup_powerup'
            : kind === 'weapon'
              ? 'pickup_weapon'
              : 'pickup_money';
    const key = `items/${itemId}`;
    const tex = this.assets.getTexture(key);
    const meta = this.assets.getMeta(key);
    if (!tex || !meta) return;

    const pxToMeters = 1.05 / Math.max(meta.sliceW, meta.sliceH);
    const geo = this.getOrCreateStackGeometry(
      key,
      meta.sliceW * pxToMeters,
      meta.sliceH * pxToMeters,
      meta.sliceCount * pxToMeters * 1.15,
      -0.35
    );
    if (!geo) return;

    const fallback = g.userData.fallback as THREE.Mesh | undefined;
    if (fallback) g.remove(fallback);

    const stackMesh = new THREE.Mesh(geo, createSpriteStackMaterial(tex));
    stackMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
    g.add(stackMesh);
    g.userData.usingSpriteStack = true;
  }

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

  sync(world: WorldState, dt: number, localPlayerId = 'p1'): void {
    // 1. 車両・接地影同期
    const activeVehicleIds = new Set<string>();
    for (const v of world.vehicles.values()) {
      activeVehicleIds.add(v.id);
      let mesh = this.vehicleMeshes.get(v.id);
      let shadow = this.vehicleShadows.get(v.id);
      if (!mesh) {
        mesh = this.createVehicleStack(v.category);
        mesh.renderOrder = RENDER_LAYERS.VEHICLE.renderOrder;
        this.vehicleMeshes.set(v.id, mesh);
        this.group.add(mesh);

        shadow = this.createVehicleShadow(v.category);
        this.vehicleShadows.set(v.id, shadow);
        this.group.add(shadow);
      }
      this.upgradeVehicleToSpriteStack(mesh, v.category);
      mesh.position.set(v.x, v.z, v.y);
      mesh.rotation.y = -v.angle;
      mesh.visible = true;

      // Sprite Stack 破損・炎上・黒焦げ差分テクスチャ切替
      const stackMesh = mesh.userData.stackMesh as THREE.Mesh | undefined;
      if (stackMesh && this.assets.ready) {
        const desiredState = v.exploded || v.isBurning ? 'burned' : v.isSmoking ? 'damaged' : 'normal';
        if (mesh.userData.damageState !== desiredState) {
          const suffix = desiredState === 'normal' ? '' : `_${desiredState}`;
          const tex =
            this.assets.getTexture(`vehicles/${v.category}${suffix}`) ??
            this.assets.getTexture(`vehicles/${v.category}`);
          if (tex) {
            const mat = stackMesh.material as THREE.MeshLambertMaterial;
            mat.map = tex;
            mat.needsUpdate = true;
          }
          mesh.userData.damageState = desiredState;
        }
      }

      // ブレーキランプ・緊急灯火・発煙/炎上表現
      const brakeMesh = mesh.userData.brakeLight as THREE.Mesh | undefined;
      if (brakeMesh) brakeMesh.visible = v.braking;

      const sirenMesh = mesh.userData.sirenLight as THREE.Mesh | undefined;
      if (sirenMesh) {
        const mat = sirenMesh.material as THREE.MeshBasicMaterial;
        if (v.sirenActive) {
          mat.color.setHex(Math.floor(world.elapsedSec * 10) % 2 === 0 ? 0xef4444 : 0x3b82f6);
        } else {
          mat.color.setHex(0x991b1b);
        }
      }

      const dmgMesh = mesh.userData.damageMarker as THREE.Mesh | undefined;
      if (dmgMesh) {
        dmgMesh.visible = v.isSmoking || v.isBurning;
        if (dmgMesh.visible) {
          (dmgMesh.material as THREE.MeshBasicMaterial).color.setHex(v.isBurning ? 0xf97316 : 0x64748b);
        }
      }

      // 車両ダメージ段階 (Stage 0〜5)・被弾フラッシュ・残骸表現
      const stage = getVehicleDamageStage(v);
      const vehStackMesh = mesh.userData.stackMesh as THREE.Mesh | undefined;
      if (vehStackMesh && vehStackMesh.material instanceof THREE.MeshLambertMaterial) {
        if (v.hitFlashTimer > 0) {
          vehStackMesh.material.emissive.setHex(0xfef08a);
          vehStackMesh.material.emissiveIntensity = 0.7;
        } else if (v.exploded) {
          const hasBurnedTex = Boolean(this.assets.getTexture(`vehicles/${v.category}_burned`));
          vehStackMesh.material.color.setHex(hasBurnedTex ? 0xffffff : 0x27272a);
          vehStackMesh.material.emissive.setHex(0x000000);
          vehStackMesh.material.emissiveIntensity = 0;
        } else {
          vehStackMesh.material.color.setHex(0xffffff);
          vehStackMesh.material.emissive.setHex(0x000000);
          vehStackMesh.material.emissiveIntensity = 0;
        }
      }
      if (!v.exploded && (stage === 2 || stage === 3 || stage === 4)) {
        if (Math.random() < 0.35) {
          const hoodX = v.x + Math.cos(v.angle) * 1.1;
          const hoodY = v.y + Math.sin(v.angle) * 1.1;
          if (stage === 4 || v.onFire) {
            this.vfxPool.spawnFirePuff(hoodX, hoodY);
          } else {
            this.vfxPool.spawnSmoke(hoodX, hoodY, stage === 3);
          }
        }
      }

      // 4段階ステップでドア開閉アニメーション (vehicle_physics_spec 5.3節)
      const doorPivot = mesh.userData.driverDoor as THREE.Group | undefined;
      if (doorPivot) {
        if (v.doorTimer > 0) {
          const ratio = Math.min(1, v.doorTimer / 0.4);
          const step = Math.ceil(Math.sin(ratio * Math.PI) * 4) / 4;
          doorPivot.rotation.y = step * (Math.PI / 3);
        } else {
          doorPivot.rotation.y = 0;
        }
      }

      if (shadow) {
        const vGroundZ = world.getGroundElevationAt(v.x, v.y);
        const sPos = computeDropShadowOffset(v.x, v.y, v.z, vGroundZ);
        shadow.position.set(sPos.x, sPos.groundY, sPos.y);
        shadow.rotation.z = -v.angle;
        shadow.visible = true;
      }

      this.skidMarks.updateVehicleTrails(v, world, world.elapsedSec);

      if (!v.exploded && v.skidding) {
        const last = this.lastSkidPos.get(v.id);
        const dist = last ? Math.hypot(v.x - last.x, v.y - last.y) : Infinity;
        if (dist >= 0.65) {
          this.lastSkidPos.set(v.id, { x: v.x, y: v.y });
          const spec = VEHICLES[v.category];
          const rearOffset = -spec.lengthMeters * 0.34;
          const trackHalf = spec.widthMeters * 0.36;
          const cosA = Math.cos(v.angle);
          const sinA = Math.sin(v.angle);

          const rx = v.x + cosA * rearOffset;
          const ry = v.y + sinA * rearOffset;
          const lx1 = rx - sinA * trackHalf;
          const ly1 = ry + cosA * trackHalf;
          const lx2 = rx + sinA * trackHalf;
          const ly2 = ry - cosA * trackHalf;

          const tile = world.getTileAtWorld(v.x, v.y);
          if (tile !== TileType.PARK) {
            this.spawnTireSmoke(lx1, ly1);
            this.spawnTireSmoke(lx2, ly2);
          }
        }
      }
    }
    for (const [vehId, mesh] of this.vehicleMeshes.entries()) {
      if (!activeVehicleIds.has(vehId)) {
        this.group.remove(mesh);
        this.vehicleMeshes.delete(vehId);
        this.lastSkidPos.delete(vehId);
        const shadow = this.vehicleShadows.get(vehId);
        if (shadow) {
          this.group.remove(shadow);
          this.vehicleShadows.delete(vehId);
        }
      }
    }

    // 2. プレイヤー・接地影・X-Ray同期
    for (const p of world.players.values()) {
      let mesh = this.playerMeshes.get(p.id);
      let shadow = this.playerShadows.get(p.id);
      if (!mesh) {
        const col = PLAYER_COLORS[p.colorIndex % PLAYER_COLORS.length];
        const baseKey = PLAYER_ASSET_IDS[p.colorIndex % PLAYER_ASSET_IDS.length];
        mesh = this.createCharacterMesh(col, baseKey, p.isTagTarget);
        mesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
        this.playerMeshes.set(p.id, mesh);
        this.group.add(mesh);

        shadow = this.createPlayerShadow();
        this.playerShadows.set(p.id, shadow);
        this.group.add(shadow);
      }
      this.upgradeCharacterToSpriteStack(mesh);
      const isAliveOnFoot = p.alive && p.vehicleId === null;
      const isDownedDead = !p.alive && p.respawnTimer > 0;
      const isStunned = isAliveOnFoot && p.stunTimer > 0;
      const isDowned = isDownedDead || isStunned;
      const isVisible = isAliveOnFoot || isDownedDead;
      mesh.visible = isVisible;
      if (shadow) shadow.visible = isAliveOnFoot && !isStunned;

      if (isVisible) {
        mesh.position.set(p.x, p.z + RENDER_LAYERS.PED.yOffset, p.y);
        mesh.rotation.y = -p.angle;
        mesh.scale.setScalar(p.alive && p.invisTimer > 0 ? 0.85 : 1.0);
        this.applyCharacterDownedPose(mesh, isDowned);

        const activeWeaponId = p.weapons[p.activeWeaponIndex]?.id ?? 'fist';
        this.updateCharacterTexture(mesh, isDowned ? 0 : Math.hypot(p.vx, p.vy), activeWeaponId, world.elapsedSec);

        if (shadow && isAliveOnFoot && !isStunned) {
          const pGroundZ = world.getGroundElevationAt(p.x, p.y);
          const sPos = computeDropShadowOffset(p.x, p.y, p.z, pGroundZ);
          shadow.position.set(sPos.x, sPos.groundY, sPos.y);
        }
      }

      if (p.id === localPlayerId) {
        this.xrayMesh.visible = p.alive;
        this.xrayMesh.position.set(p.x, p.z + 0.7, p.y);
      }
    }

    // 2.2 倒れたプレイヤー死体同期（リスポーン後も死亡地点に20秒間残存）
    const activeCorpseIds = new Set<string>();
    for (const corpse of world.playerCorpses) {
      const owner = world.players.get(corpse.playerId);
      // オーナーがリスポーン待機中の間は playerMeshes 側で倒れた姿を描画するため重複表示しない
      if (owner && !owner.alive && owner.respawnTimer > 0) continue;
      activeCorpseIds.add(corpse.id);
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
      const cGroundZ = world.getGroundElevationAt(corpse.x, corpse.y);
      cMesh.position.set(corpse.x, cGroundZ + RENDER_LAYERS.PED.yOffset, corpse.y);
      cMesh.rotation.y = -corpse.angle;
      this.applyCharacterDownedPose(cMesh, true);
      this.updateCharacterTexture(cMesh, 0, 'fist', world.elapsedSec);
    }
    for (const [cid, cMesh] of this.playerCorpseMeshes.entries()) {
      if (!activeCorpseIds.has(cid)) {
        this.group.remove(cMesh);
        this.playerCorpseMeshes.delete(cid);
      }
    }

    // 2.5 NPC歩行者・接地影同期
    const activePedIds = new Set<string>();
    for (const ped of world.npcManager.pedestrians) {
      activePedIds.add(ped.id);
      let mesh = this.pedestrianMeshes.get(ped.id);
      let shadow = this.pedestrianShadows.get(ped.id);
      if (!mesh) {
        const { baseKey, fallbackColor } = this.getPedestrianAppearance(ped.role, ped.id);
        mesh = this.createCharacterMesh(fallbackColor, baseKey, false);
        mesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
        this.pedestrianMeshes.set(ped.id, mesh);
        this.group.add(mesh);

        shadow = this.createPlayerShadow();
        this.pedestrianShadows.set(ped.id, shadow);
        this.group.add(shadow);
      }
      this.upgradeCharacterToSpriteStack(mesh);
      const isDowned = ped.downed || ped.state === 'dead';
      const isVisible = ped.alive || (ped.state === 'dead' && ped.timer > 0);
      mesh.visible = isVisible;
      if (shadow) shadow.visible = ped.alive && !isDowned;

      if (isVisible) {
        const pedGroundZ = world.getGroundElevationAt(ped.x, ped.y);
        mesh.position.set(ped.x, pedGroundZ + RENDER_LAYERS.PED.yOffset, ped.y);
        mesh.rotation.y = -ped.angle;
        this.applyCharacterDownedPose(mesh, isDowned);
        this.updateCharacterTexture(mesh, isDowned ? 0 : Math.hypot(ped.vx, ped.vy), ped.weaponId, world.elapsedSec);

        if (shadow && ped.alive && !isDowned) {
          const sPos = computeDropShadowOffset(ped.x, ped.y, pedGroundZ, pedGroundZ);
          shadow.position.set(sPos.x, sPos.groundY, sPos.y);
        }
      }
    }
    for (const [pedId, mesh] of this.pedestrianMeshes.entries()) {
      if (!activePedIds.has(pedId)) {
        this.group.remove(mesh);
        this.pedestrianMeshes.delete(pedId);
        const shadow = this.pedestrianShadows.get(pedId);
        if (shadow) {
          this.group.remove(shadow);
          this.pedestrianShadows.delete(pedId);
        }
      }
    }

    // 3. ピックアップ同期
    for (const pk of world.pickups) {
      let mesh = this.pickupMeshes.get(pk.id) as THREE.Group | undefined;
      if (!mesh) {
        mesh = this.createPickupObject(pk.kind);
        mesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
        this.pickupMeshes.set(pk.id, mesh);
        this.group.add(mesh);
      }
      this.upgradePickupToSpriteStack(mesh);
      mesh.visible = pk.respawnTimer <= 0;
      const pkGroundZ = world.getGroundElevationAt(pk.x, pk.y);
      mesh.position.set(pk.x, pkGroundZ + 0.7 + Math.sin(world.elapsedSec * 4) * 0.2, pk.y);
      mesh.rotation.y = world.elapsedSec * 2;
    }

    // 4. 弾丸描画
    while (this.projectileGroup.children.length > 0) {
      this.projectileGroup.remove(this.projectileGroup.children[0]);
    }
    for (const prj of world.projectiles) {
      const color =
        prj.weaponId === 'electro_gun'
          ? 0x38bdf8
          : prj.weaponId === 'flamethrower' || prj.explosionRadius > 0
            ? 0xf97316
            : 0xfef08a;
      const radius = prj.explosionRadius > 0 ? 0.35 : prj.weaponId === 'flamethrower' ? 0.24 : 0.16;
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 6, 6),
        new THREE.MeshBasicMaterial({ color })
      );
      const prjGroundZ = world.getGroundElevationAt(prj.x, prj.y);
      m.position.set(prj.x, prjGroundZ + (prj.z ?? 0.9), prj.y);
      this.projectileGroup.add(m);
    }

    // 4.5 ハザード（オイル・地雷）描画
    while (this.hazardGroup.children.length > 0) {
      this.hazardGroup.remove(this.hazardGroup.children[0]);
    }
    for (const h of world.hazards) {
      const m = new THREE.Mesh(
        h.kind === 'oil' ? new THREE.CircleGeometry(1.1, 10) : new THREE.CylinderGeometry(0.35, 0.4, 0.2, 8),
        new THREE.MeshBasicMaterial({ color: h.kind === 'oil' ? 0x09090b : 0xef4444 })
      );
      if (h.kind === 'oil') m.rotation.x = -Math.PI / 2;
      const hGroundZ = world.getGroundElevationAt(h.x, h.y);
      m.position.set(h.x, hGroundZ + RENDER_LAYERS.DECAL.yOffset + 0.02, h.y);
      m.renderOrder = RENDER_LAYERS.DECAL.renderOrder;
      this.hazardGroup.add(m);
    }

    // 5. 山手線環状列車
    if (world.train.active) {
      if (!this.trainGroup) {
        this.trainGroup = this.createVehicleStack('train');
        this.group.add(this.trainGroup);
      }
      this.upgradeVehicleToSpriteStack(this.trainGroup, 'train');
      const trGroundZ = world.getGroundElevationAt(world.train.x, world.train.y);
      this.trainGroup.position.set(world.train.x, trGroundZ + 0.4, world.train.y);
      this.trainGroup.rotation.y = -world.train.angle;
    }

    // 6. 爆発多層エフェクト（ゼロGC InstancedMesh プール + 動的ポイントライト + 焦げ跡）
    for (const exp of world.recentExplosions) {
      this.decals.addScorchMark(exp.x, exp.y, exp.radius);
      this.vfxPool.spawnExplosion(exp);
      this.lightPool.spawnLight({
        x: exp.x,
        y: exp.y,
        z: exp.z + 0.3,
        kind: 'explosion',
        ttl: 0.45,
      });
    }

    // 6.5 銃撃マズルフラッシュ・血しぶき・血溜まり・放水・電撃アーク
    for (const shot of world.recentShots) {
      if (shot.weaponId === 'fist') continue;
      const shooter = world.players.get(shot.playerId);
      const angle = shot.angle ?? shooter?.angle ?? 0;
      this.vfxPool.spawnMuzzleFlash(shot.x, shot.y, angle, Boolean(shot.isSilenced));
      this.lightPool.spawnLight({
        x: shot.x,
        y: shot.y,
        z: 0.6,
        kind: 'muzzle',
        ttl: 0.08,
        intensity: shot.isSilenced ? 0.25 : 0.9,
      });
    }
    for (const blood of world.recentBloodSparks) {
      this.vfxPool.spawnBloodSpark(blood.x, blood.y, blood.dirX, blood.dirY);
      if (blood.isFatal && !blood.isCharred) {
        this.decals.addBloodPool(blood.x, blood.y);
      }
    }
    for (const jet of world.recentWaterJets) {
      this.vfxPool.spawnWaterSplash(jet.x, jet.y, jet.angle);
    }
    for (const fz of world.fireZones) {
      if (Math.random() < 0.45) {
        this.vfxPool.spawnFirePuff(fz.x, fz.y);
      }
    }
    this.lightningRenderer.sync(world.activeLightningArcs, dt);

    // 7. タイヤ煙（WHITE_SKID / スモーク）更新
    for (let i = this.activeSmokes.length - 1; i >= 0; i--) {
      const s = this.activeSmokes[i];
      s.ttl -= dt;
      const progress = 1 - s.ttl / s.maxTtl;
      s.mesh.scale.setScalar(1 + progress * 1.4);
      s.mesh.position.y += dt * 0.7;
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.55 * (1 - progress));
      if (s.ttl <= 0) {
        this.smokeGroup.remove(s.mesh);
        this.activeSmokes.splice(i, 1);
      }
    }

    // 8. 壁面擦過時の火花パーティクル + 塗装片 (SPARK)
    for (const sp of world.recentSparks) {
      this.vfxPool.spawnSpark(sp.x, sp.y, sp.vx, sp.vy, sp.paintHex);
    }

    const camTarget = localPlayerId ? world.players.get(localPlayerId) : undefined;
    this.vfxPool.update(dt);
    this.lightPool.update(dt, camTarget?.x ?? 0, camTarget?.y ?? 0);

    this.skidMarks.flushToGPU(world.elapsedSec);
  }

  private spawnTireSmoke(x: number, y: number): void {
    const puff = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 8),
      new THREE.MeshBasicMaterial({
        color: 0xf1f5f9,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    puff.rotation.x = -Math.PI / 2;
    puff.position.set(x, RENDER_LAYERS.VFX.yOffset, y);
    puff.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    this.smokeGroup.add(puff);
    this.activeSmokes.push({ mesh: puff, ttl: 0.35, maxTtl: 0.35 });
  }

  getActiveSmokeCount(): number {
    return this.activeSmokes.length;
  }

  getActiveSparkCount(): number {
    return this.vfxPool.getActiveCount('additive');
  }

  getVehicleDoorAngle(vehicleId: string): number {
    const mesh = this.vehicleMeshes.get(vehicleId);
    const doorPivot = mesh?.userData.driverDoor as THREE.Group | undefined;
    return doorPivot ? doorPivot.rotation.y : 0;
  }
}
