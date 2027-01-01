import * as THREE from 'three';
import {
  tireSparkRate,
  type VehicleDamageEffects,
  vehicleDamageEffects,
  vehicleHpRatio,
} from '../../../domain/vfx/vehicleDamageVfx';
import { computeVehicleSootAmount } from '../../../domain/vfx/vehicleSoot';
import { VEHICLES } from '../../game/constants';
import { getVehicleDamageStage } from '../../game/systems/vehicle/VehicleObbGeometry';
import type { VehicleActor } from '../../game/VehicleActor';
import type { DynamicLightPool } from '../lighting/DynamicLightPool';
import type { CombatVfxPool } from '../vfx/CombatVfxPool';
import {
  computeVehicleDentState,
  setVehicleSootSeed,
  updateVehicleDentUniforms,
  type VehicleDentUniforms,
} from '../vfx/VehicleDentVfx';
import type { SpriteStackAssets } from './SpriteStackAssets';
import { type StackDisplaySize } from './SpriteStackMesh';

/** 車体・砲塔の損傷表現と発煙・火花・炎を更新する。 */
export class VehicleDamageVisuals {
  /**
   * @param assets 積層画像
   * @param vfxPool 煙・火花・炎のプール
   * @param lightPool 炎の光源
   * @param vehicleSootEnabled 煤の描画設定
   */
  constructor(
    private readonly assets: SpriteStackAssets,
    private readonly vfxPool: CombatVfxPool,
    private readonly lightPool: DynamicLightPool,
    private readonly vehicleSootEnabled: boolean,
  ) {}

  private readonly vehicleDamageFx: VehicleDamageEffects = {
    tireSparks: false,
    smoke: false,
    darkSmoke: false,
    fire: false,
  };

  /**
   * 車両ダメージテクスチャ・フラッシュ・煙/炎演出更新
   * @param mesh 車両グループメッシュ
   * @param v 車両エンティティ
   * @param dt 経過時間（秒）
   * @remarks 車両の損傷段階に応じて差分テクスチャを切り替え、被弾発光やエンジン煙を発生させる。
   */
  updateVehicleDamageVisuals(mesh: THREE.Group, v: VehicleActor, dt: number): void {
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
  private syncVehicleDamageTexture(mesh: THREE.Group, stackMesh: THREE.Mesh, v: VehicleActor): void {
    if (!this.assets.ready) return;
    // 走行中の損傷は凹みシェーダと煤で表し、破損差分テクスチャは使わない（§8.4）。爆発後だけ黒焦げ差分にする
    const desiredState: 'burned' | 'normal' = v.exploded ? 'burned' : 'normal';
    if (mesh.userData.damageState === desiredState) return;

    const normalKey = (mesh.userData.assetKey as string | undefined) ?? `vehicles/${v.category}`;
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
  private syncVehicleDents(mesh: THREE.Group, stackMesh: THREE.Mesh, v: VehicleActor): void {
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
  private syncVehicleTurretDents(mesh: THREE.Group, v: VehicleActor, hpRatio: number): void {
    const turretPivot = mesh.userData.turretPivot as THREE.Group | undefined;
    const turretMesh = turretPivot?.userData.turretMesh as THREE.Mesh | undefined;
    const tSize = turretPivot?.userData.turretSize as StackDisplaySize | undefined;
    const tSliceCount = turretPivot?.userData.turretSliceCount as number | undefined;
    if (!turretMesh || !tSize || typeof tSliceCount !== 'number') return;
    const tUniforms = (turretMesh.material as THREE.Material).userData.dentUniforms as VehicleDentUniforms | undefined;
    if (!tUniforms) return;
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
  private syncVehicleDamageEmissive(stackMesh: THREE.Mesh, v: VehicleActor): void {
    if (!(stackMesh.material instanceof THREE.MeshLambertMaterial)) return;
    // 黒焦げ差分の画像が無い車種だけ、爆発後に暗い色を掛ける（画像を調べるのは爆発後だけ）
    const darken = v.exploded && !this.assets.getTexture(`vehicles/${v.category}_burned`);
    // 建物・高架の影の中では明るさ係数を掛ける
    const shade = (stackMesh.userData.shade as number | undefined) ?? 1;
    stackMesh.material.color.setHex(darken ? 0x27272a : 0xffffff).multiplyScalar(shade);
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
  private emitVehicleDamageVfx(mesh: THREE.Group, v: VehicleActor, dt: number): void {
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
  private emitVehicleTireSparks(mesh: THREE.Group, v: VehicleActor, dt: number): void {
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
}
