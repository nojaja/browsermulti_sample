import * as THREE from 'three';
import { getLiveSun } from '../../../map/lighting/SunShadow';
import { computeDropShadowOffset, RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import { computePaletteUnit } from '../../game/ActorLook';
import { type BoardingState, isBeingDraggedOut } from '../../game/BoardingState';
import { type CharacterActor, PlayerActor } from '../../game/CharacterActor';
import type { ActorRole } from '../../game/config/actorConfig';
import { PLAYER_COLORS, VEHICLES } from '../../game/constants';
import type { VehicleActor } from '../../game/VehicleActor';
import type { WorldState } from '../../game/WorldState';
import type { DynamicLightPool } from '../lighting/DynamicLightPool';
import type { CombatVfxPool } from '../vfx/CombatVfxPool';
import type { ActorShadeTracker } from './ActorShadeTracker';
import {
  computeWalkCycleRate,
  hideIfOutOfRenderRange,
  isOutOfRenderRange,
  removeAndReleaseGeometry,
  type StackGeometryCache,
} from './RendererTypes';
import type { SpriteStackAssets } from './SpriteStackAssets';
import { createSpriteStackMaterial, resolveStackDisplaySize, type StackDisplaySize } from './SpriteStackMesh';

const PED_SUIT_ASSET_KEY = 'characters/ped_suit';
/** 人物のドロップシャドウの不透明度（昼。濃さ 0 の夜は半分。visual_update_daytime_tokyo.md §10.6） */
const PLAYER_SHADOW_OPACITY = 0.6;

const PLAYER_ASSET_KEY = 'characters/player';
/** 色番号（PLAYER_COLORS の順）ごとの player_palette.png の列。左端の列（元の色）は緑 */
const PLAYER_PALETTE_COLUMNS = [1, 2, 0, 3, 4, 5] as const;

/** 人物の外見（素体のアセットキー・読み込み前の胴体色・色違いを選ぶ値） */
interface CharacterAppearance {
  baseKey: string;
  fallbackColor: string | number;
  /** 色違いを選ぶ値（0 以上 1 未満。省略時は元の色） */
  paletteUnit?: number;
}

const WEAPON_PART_FALLBACK: Record<string, string> = {
  fist: 'fist',
  bike_grip: 'bike_grip',
  pistol: 'pistol',
  dual_pistol: 'dual_pistol',
  smg: 'smg',
  shotgun: 'shotgun',
  flamethrower: 'flamethrower',
  rocket: 'rocket',
  grenade: 'fist',
  molotov: 'fist',
};

/**
 * プレイヤーの色番号から外見を決める（本人と、リスポーン後に残る死体で共通）
 * @param colorIndex 色番号
 * @returns 人物の外見
 */
function getPlayerAppearance(colorIndex: number): CharacterAppearance {
  const column = PLAYER_PALETTE_COLUMNS[colorIndex % PLAYER_PALETTE_COLUMNS.length];
  return {
    baseKey: PLAYER_ASSET_KEY,
    fallbackColor: PLAYER_COLORS[colorIndex % PLAYER_COLORS.length],
    // 列の範囲の中央を指す（端では丸め誤差で隣の列になりうるため）
    paletteUnit: (column + 0.5) / PLAYER_PALETTE_COLUMNS.length,
  };
}

/** 人物が立っているか・倒れているか・見えるか */
interface ActorVisibility {
  /** 生きていて、車外で見えている */
  isAliveOnFoot: boolean;
  /** 生きたまま倒れている（ダウン・気絶） */
  isStunnedOrDowned: boolean;
  /** 倒れた姿で描く（死亡を含む） */
  isDowned: boolean;
  isVisible: boolean;
}

/**
 * プレイヤー・死体・歩行者メッシュおよびキャラクター接地影の生成・アニメーション同期を担当する。
 */
export class CharacterStackVisuals {
  readonly playerMeshes = new Map<string, THREE.Group>();
  readonly playerShadows = new Map<string, THREE.Mesh>();
  private readonly playerCorpseMeshes = new Map<string, THREE.Group>();
  readonly pedestrianMeshes = new Map<string, THREE.Group>();
  readonly pedestrianShadows = new Map<string, THREE.Mesh>();
  readonly openRiderMeshes = new Map<string, THREE.Group>();
  /** 足元の丸い影の形（全員で共有する） */
  private readonly shadowGeometry = new THREE.CircleGeometry(0.55, 12);
  private readonly sunDirTmp = { x: 0, y: 0 };
  private readonly shadowPosTmp = { x: 0, y: 0, groundY: 0 };
  private readonly visibilityTmp: ActorVisibility = {
    isAliveOnFoot: false,
    isStunnedOrDowned: false,
    isDowned: false,
    isVisible: false,
  };
  /** 同期の通し番号。今回描いたメッシュに付け、付いていないものを片付ける（毎フレーム ID の集合を作らない） */
  private syncFrame = 0;

  /**
   * キャラクタービジュアル同期クラスの初期化。
   * @param group 親シーン Three.Group
   * @param assets スプライトスタックアセット管理
   * @param geoCache ジオメトリキャッシュ
   * @param shadeTracker 明暗シェードトラッカー
   * @param vfxPool 戦闘 VFX プール
   * @param lightPool 動的ライトプール
   */
  constructor(
    private readonly group: THREE.Group,
    private readonly assets: SpriteStackAssets,
    private readonly geoCache: StackGeometryCache,
    private readonly shadeTracker: ActorShadeTracker,
    private readonly vfxPool: CombatVfxPool,
    private readonly lightPool: DynamicLightPool,
  ) {}

  /**
   * 指定プレイヤーまたは歩行者 ID に対応するメッシュグループを返す。
   * @param actorId アクター ID
   * @returns メッシュグループ（未生成時は undefined）
   */
  getActorMesh(actorId: string): THREE.Group | undefined {
    return this.playerMeshes.get(actorId) ?? this.pedestrianMeshes.get(actorId);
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
   * キャラクタースプライトスタック昇格
   *
   * フォールバック円柱メッシュのキャラクターグループを、立ち・ダウン状態のスプライトスタックメッシュへ差し替える。
   * アセット準備完了後にシームレスにピクセルアート積層表現へ移行するため。
   * @param g キャラクターメッシュグループ
   */
  private upgradeCharacterToSpriteStack(g: THREE.Group): void {
    if (g.userData.usingSpriteStack || !this.assets.ready) return;
    const baseKey = g.userData.baseKey as string;
    const paletteUnit = (g.userData.paletteUnit as number | undefined) ?? 0;
    const spriteKey = this.assets.resolvePaletteKey(baseKey, paletteUnit);
    const tex = this.assets.getTexture(spriteKey);
    if (!tex) return;

    const geo = this.geoCache.getOrCreate(baseKey, this.characterDisplaySize(baseKey, 1.35), 0);
    if (!geo) return;
    this.geoCache.attachStackMesh(g, geo, tex, RENDER_LAYERS.PED.renderOrder);
    g.userData.spriteKey = spriteKey;

    const downedKey = `${baseKey}_downed`;
    const downedTex = this.assets.getTexture(this.assets.resolvePaletteKey(downedKey, paletteUnit));
    const downedGeo = downedTex
      ? this.geoCache.getOrCreate(downedKey, this.characterDisplaySize(downedKey, 1.68), 0)
      : null;
    if (downedTex && downedGeo) {
      const downedMesh = new THREE.Mesh(downedGeo, createSpriteStackMaterial(downedTex));
      downedMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
      downedMesh.visible = false;
      downedMesh.userData.sharedGeo = true;
      g.add(downedMesh);
      g.userData.downedStackMesh = downedMesh;
    }

    g.userData.usingSpriteStack = true;
    g.userData.lastAppliedShade = undefined;
    g.userData.shadeMaterials = undefined;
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
    const spriteKey = mesh.userData.spriteKey as string;
    if (!stackMesh || !this.assets.ready) return;

    const walkRate = computeWalkCycleRate(speed);
    const walkIdx = speed > 0.4 ? Math.floor(elapsedSec * walkRate) % 4 : 0;
    const weaponKey = WEAPON_PART_FALLBACK[weaponId] ?? 'fist';
    const partKey = `${walkIdx}|${weaponKey}`;
    if (mesh.userData.partKey !== partKey) {
      const composed = this.assets.getComposedCharacterTexture(spriteKey, walkIdx, weaponKey);
      if (composed) {
        const mat = stackMesh.material as THREE.MeshLambertMaterial;
        // シェーダの構成を調べ直すのは、テクスチャが無い状態から付けるときだけでよい（歩行の絵は毎秒何度も替わる）
        if (!mat.map) mat.needsUpdate = true;
        mat.map = composed;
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
   * @returns 人物の外見
   */
  private getActorAppearance(actor: CharacterActor): CharacterAppearance {
    if (actor instanceof PlayerActor) return getPlayerAppearance(actor.colorIndex);
    return this.getRoleAppearance(actor.role, actor.id, actor.numericId);
  }

  /**
   * ロール別外見情報取得
   *
   * 警察・救急・消防・反社勢・一般市民などのロールと ID から適切なアセットキーと色を決定する。
   * 役職ごとの識別性と一般市民のバリエーションを確保するため。
   * @param role アクターロール
   * @param id アクター識別子
   * @param numericId ネットワーク同期用数値ID
   * @returns 人物の外見（色違いは一般市民だけ）
   */
  private getRoleAppearance(role: ActorRole, id: string, numericId?: number): CharacterAppearance {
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
    const paletteUnit = computePaletteUnit(id, numericId);
    return useSuit
      ? { baseKey: PED_SUIT_ASSET_KEY, fallbackColor: 0x475569, paletteUnit }
      : { baseKey: 'characters/ped_casual', fallbackColor: 0xf4f4f5, paletteUnit };
  }

  /**
   * アクターがいる段（高架の上なら床版）の地面高度をキャッシュ付きで取得する
   * @param actor キャラクターアクター
   * @param mesh キャラクターメッシュグループ
   * @param world ワールド状態
   * @returns 地面高度（メートル）
   */
  private resolveActorGroundZ(actor: CharacterActor, mesh: THREE.Group, world: WorldState): number {
    const cache = mesh.userData;
    if (cache.lastGroundX === actor.x && cache.lastGroundY === actor.y && cache.lastGroundActorZ === actor.z) {
      return cache.lastGroundZ as number;
    }
    const groundZ = world.getGroundElevationAt(actor.x, actor.y, actor.z);
    cache.lastGroundX = actor.x;
    cache.lastGroundY = actor.y;
    cache.lastGroundActorZ = actor.z;
    cache.lastGroundZ = groundZ;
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
    const ridingVeh = this.resolveOpenRidingVehicle(actor, world);
    if (ridingVeh) {
      this.syncOpenRidingActor(actor, ridingVeh, mesh, shadow, world, dt);
      return;
    }
    const { isAliveOnFoot, isStunnedOrDowned, isDowned, isVisible } = this.resolveVisibility(actor, isDownedDead);
    // 車内などで人物も影も描かない間は、移動しても接地高度を調べない。
    if (!isVisible) {
      this.hidePlayerVisual(mesh, shadow);
      return;
    }
    mesh.visible = true;
    const groundZ = this.resolveActorGroundZ(actor, mesh, world);
    const showShadow = (isAliveOnFoot && !isStunnedOrDowned) || actor.z > groundZ + 0.05;
    if (shadow) shadow.visible = showShadow;

    this.applyCharacterShade(mesh, this.shadeTracker.stepSinglePointShade(actor.id, actor.x, actor.y, actor.z, dt));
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
    mesh.rotation.set(0, -actor.angle, 0, 'YZX');
    mesh.scale.setScalar(actor.invisTimer > 0 ? 0.85 : 1.0);
    this.emitDragLandingDust(mesh, actor);
    this.applyCharacterDownedPose(mesh, isDowned);

    const activeWeaponId = actor.getActiveWeaponSlot().id;
    const speed = isDowned ? 0 : Math.hypot(actor.vx, actor.vy);
    // 扉を引く・掴むなど腕を伸ばす間は、パンチと同じく腕の出た歩行の絵を使う
    const isReaching = punchProgress > 0 || this.isReachingForDoor(actor);
    const visualSpeed = isReaching ? Math.max(speed, 2.0) : speed;
    this.updateCharacterTexture(mesh, visualSpeed, activeWeaponId, world.elapsedSec);
    this.applyCharacterWalkMotion(mesh, speed, isDowned, world.elapsedSec, punchProgress);
    this.applyBoardingPose(mesh, actor.boarding, isDowned);
    this.syncActorShadow(shadow, actor, groundZ, showShadow);
    this.emitCharacterFireVfx(actor, mesh, dt);
  }

  /**
   * 生存・乗車・ダウン・乗り降りの状態から、立っているか・倒れているか・見えるかを決める。
   * @param actor キャラクターアクター
   * @param isDownedDead 死亡ダウン状態として表示するか
   * @returns 表示の状態（使い回しのため、次の呼び出しまでに読み取る）
   */
  private resolveVisibility(actor: CharacterActor, isDownedDead: boolean): Readonly<ActorVisibility> {
    const isHidden = actor.boarding?.pose.hidden === true;
    const isAliveOnFoot = actor.alive && actor.vehicleId === null && !isHidden;
    // 引きずり出されている途中は、地面に着くまで倒れた姿にしない
    const canLie = !isBeingDraggedOut(actor.boarding);
    const isStunnedOrDowned = canLie && isAliveOnFoot && (actor.downed || actor.stunTimer > 0);
    const out = this.visibilityTmp;
    out.isAliveOnFoot = isAliveOnFoot;
    out.isStunnedOrDowned = isStunnedOrDowned;
    out.isDowned = (canLie && isDownedDead) || isStunnedOrDowned;
    out.isVisible = isAliveOnFoot || (isDownedDead && !isHidden);
    return out;
  }

  /**
   * 扉を引く・掴むなどで腕を伸ばしているか。
   * @param actor キャラクターアクター
   * @returns 伸ばしていれば true
   */
  private isReachingForDoor(actor: CharacterActor): boolean {
    return (actor.boarding?.pose.armReach ?? 0) > 0.25;
  }

  /**
   * 乗り降りの動作の前後の傾きと、腕を伸ばすときの上体のひねりを適用する（player_controls.md §5.5）。
   * @param mesh キャラクターメッシュグループ
   * @param boarding 乗り降りの進行状態
   * @param isDowned 倒れているか
   */
  private applyBoardingPose(mesh: THREE.Group, boarding: BoardingState | null | undefined, isDowned: boolean): void {
    if (!boarding) return;
    mesh.scale.multiplyScalar(boarding.pose.scale);
    const stackMesh = mesh.userData.stackMesh as THREE.Mesh | undefined;
    if (!stackMesh || isDowned || boarding.phase === 'moveToDoor') return;
    stackMesh.rotation.z = boarding.pose.lean;
    stackMesh.rotation.y = boarding.pose.armReach * 0.3 * boarding.side;
    stackMesh.position.y = 0;
  }

  /**
   * 引きずり出された人が地面に倒れた瞬間に砂ぼこりを出す。
   * @param mesh キャラクターメッシュグループ
   * @param actor 対象キャラクター
   */
  private emitDragLandingDust(mesh: THREE.Group, actor: CharacterActor): void {
    const beingDragged = isBeingDraggedOut(actor.boarding);
    const wasDragged = mesh.userData.beingDragged === true;
    mesh.userData.beingDragged = beingDragged;
    if (wasDragged && !beingDragged) this.vfxPool.spawnLandingDust(actor.x, actor.y);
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
    const accum = ((mesh.userData.fireVfxAccum as number | undefined) ?? 0.07) + dt;
    if (accum < 0.07) {
      mesh.userData.fireVfxAccum = accum;
      return;
    }
    mesh.userData.fireVfxAccum = accum % 0.07;
    this.vfxPool.setSpawnBaseHeight(actor.z);
    this.vfxPool.spawnFireZoneFlame(actor.x, actor.y, 0.35, false);
    this.vfxPool.setSpawnBaseHeight(null);
    this.lightPool.spawnLight({ x: actor.x, y: actor.y, z: actor.z + 0.8, kind: 'fire', ttl: 0.14 });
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
    const prevTimer = (mesh.userData.punchTimer as number | undefined) ?? 0;
    const nextTimer = Math.max(0, actorPunchTimer, prevTimer - dt);
    mesh.userData.punchTimer = nextTimer;
    return isDowned ? 0 : Math.min(1, nextTimer / 0.24);
  }

  /**
   * 発砲リコイルタイマーを減算し、後方引き込みオフセット量を返す。
   * @param mesh キャラクターメッシュグループ
   * @param isDowned ダウン中かどうか
   * @param dt 経過時間（秒）
   * @returns 後方オフセット量（メートル）
   */
  private stepCharacterRecoil(mesh: THREE.Group, isDowned: boolean, dt: number): number {
    const nextRecoil = Math.max(0, ((mesh.userData.recoilTimer as number | undefined) ?? 0) - dt);
    mesh.userData.recoilTimer = nextRecoil;
    return isDowned ? 0 : Math.min(0.22, nextRecoil * 0.9);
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
   * @remarks 歩行状態かつスタン中でない場合に接地影の座標を更新する。
   */
  private syncActorShadow(
    shadow: THREE.Mesh | undefined,
    actor: CharacterActor,
    groundZ: number,
    visible: boolean,
  ): void {
    if (!shadow || !visible) return;
    // 今の太陽の向き・長さ（時刻で動く。visual_update_daytime_tokyo.md §10.6）
    const sun = getLiveSun();
    this.sunDirTmp.x = sun.dirX;
    this.sunDirTmp.y = sun.dirY;
    const sPos = computeDropShadowOffset(
      actor.x,
      actor.y,
      actor.z,
      groundZ,
      this.sunDirTmp,
      sun.lengthPerMeter,
      this.shadowPosTmp,
    );
    shadow.position.set(sPos.x, sPos.groundY, sPos.y);
    const mat = shadow.material as THREE.MeshBasicMaterial;
    const opacity = PLAYER_SHADOW_OPACITY * (0.5 + 0.5 * sun.strength);
    mat.opacity = opacity;
    const heightAboveGround = Math.max(0, actor.z - groundZ);
    const shadowFactor = Math.max(0.4, 1 - (heightAboveGround / 18.0) * 0.5);
    shadow.scale.set(shadowFactor, shadowFactor, 1);
  }

  /**
   * キャラクターの積層マテリアルへ明るさ係数を掛ける（立ち・ダウンの両メッシュ）
   * @param mesh キャラクターメッシュグループ
   * @param shade 明るさ係数
   */
  private applyCharacterShade(mesh: THREE.Group, shade: number): void {
    const prevShade = (mesh.userData.lastAppliedShade as number | undefined) ?? Infinity;
    if (Math.abs(prevShade - shade) < 1e-4) return;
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
   * キャラクターメッシュグループ生成
   *
   * 絵を読み終えていれば積層の人物を、まだなら円柱と球の仮の体を組み立てる。
   * 人が現れるたびに、使わない仮の体を作って捨てないようにするため。
   * @param appearance 人物の外見
   * @param isTagTarget タグマッチの標的かどうか
   * @returns キャラクターメッシュグループ
   */
  private createCharacterMesh(appearance: CharacterAppearance, isTagTarget: boolean): THREE.Group {
    const g = new THREE.Group();
    g.userData.baseKey = appearance.baseKey;
    g.userData.paletteUnit = appearance.paletteUnit;
    this.upgradeCharacterToSpriteStack(g);
    if (!g.userData.usingSpriteStack) this.addFallbackBody(g, appearance.fallbackColor);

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
   * 絵を読み終えるまで見せる仮の体（胴・頭・銃）を付ける
   * @param g キャラクターメッシュグループ
   * @param fallbackColor 胴の色
   */
  private addFallbackBody(g: THREE.Group, fallbackColor: THREE.ColorRepresentation): void {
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
      opacity: PLAYER_SHADOW_OPACITY,
      depthTest: true,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this.shadowGeometry, mat);
    m.userData.sharedGeo = true;
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = RENDER_LAYERS.SHADOW.renderOrder;
    return m;
  }

  /**
   * プレイヤー・接地影の同期
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 全プレイヤーのビジュアルを同期する。
   */
  syncPlayers(world: WorldState, localPlayerId: string, dt = 0, camX = 0, camY = 0, hasCam = false): void {
    for (const p of world.players.values()) {
      this.syncSinglePlayer(p, world, localPlayerId, dt, camX, camY, hasCam);
    }
  }

  /**
   * 単一プレイヤーのビジュアル・影の同期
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
      this.hidePlayerVisual(mesh, shadow);
      return;
    }
    let activeMesh = mesh;
    let activeShadow = shadow;
    if (!activeMesh) {
      const appearance = this.getActorAppearance(p);
      activeMesh = this.createCharacterMesh(appearance, p.isTagTarget);
      activeMesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
      this.playerMeshes.set(p.id, activeMesh);
      this.group.add(activeMesh);

      activeShadow = this.createPlayerShadow();
      this.playerShadows.set(p.id, activeShadow);
      this.group.add(activeShadow);
    }
    this.syncCharacterActorVisual(p, activeMesh, activeShadow, world, !p.alive && p.respawnTimer > 0, dt);
  }

  /**
   * 非表示・範囲外・ロード中プレイヤーのメッシュと影を隠す
   * @param mesh キャラクターメッシュ
   * @param shadow キャラクター影メッシュ
   */
  private hidePlayerVisual(mesh: THREE.Group | undefined, shadow: THREE.Mesh | undefined): void {
    if (mesh) mesh.visible = false;
    if (shadow) shadow.visible = false;
  }

  /**
   * アクティブ ID に含まれないメッシュと影をグループから削除する
   * @param meshes メッシュマップ
   * @param shadows 影マップ（任意）
   */
  private pruneInactiveMeshes<T extends THREE.Object3D>(
    meshes: Map<string, T>,
    shadows?: Map<string, THREE.Mesh>,
  ): void {
    for (const [id, mesh] of meshes) {
      if (mesh.userData.syncFrame === this.syncFrame) continue;
      removeAndReleaseGeometry(this.group, mesh);
      meshes.delete(id);
      this.shadeTracker.deleteShade(id);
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
   * @remarks リスポーン後も一定時間残存するプレイヤー死体の表示と消去を同期する。
   */
  syncPlayerCorpses(world: WorldState, camX: number, camY: number, hasCam: boolean): void {
    this.syncFrame++;
    for (const corpse of world.playerCorpses) {
      const owner = world.players.get(corpse.playerId);
      if (owner && !owner.alive && owner.respawnTimer > 0) continue;
      let cMesh = this.playerCorpseMeshes.get(corpse.id);
      if (cMesh) cMesh.userData.syncFrame = this.syncFrame;
      if (hideIfOutOfRenderRange(corpse.x, corpse.y, camX, camY, hasCam, cMesh)) continue;
      if (!cMesh) {
        const appearance = getPlayerAppearance(corpse.colorIndex);
        cMesh = this.createCharacterMesh(appearance, false);
        cMesh.userData.syncFrame = this.syncFrame;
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
    this.pruneInactiveMeshes(this.playerCorpseMeshes);
  }

  /**
   * NPC 歩行者メッシュ同期
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   * @remarks 全NPC歩行者の表示・アニメーション・接地影・破棄を同期する。
   */
  syncPedestrians(world: WorldState, dt = 0, camX = 0, camY = 0, hasCam = false): void {
    this.syncFrame++;
    for (const ped of world.npcManager.pedestrians) {
      let mesh = this.pedestrianMeshes.get(ped.id);
      let shadow = this.pedestrianShadows.get(ped.id);
      if (mesh) mesh.userData.syncFrame = this.syncFrame;
      if (hideIfOutOfRenderRange(ped.x, ped.y, camX, camY, hasCam, mesh, shadow)) continue;
      if (!mesh) {
        const appearance = this.getActorAppearance(ped);
        mesh = this.createCharacterMesh(appearance, false);
        mesh.userData.syncFrame = this.syncFrame;
        mesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
        this.pedestrianMeshes.set(ped.id, mesh);
        this.group.add(mesh);

        shadow = this.createPlayerShadow();
        this.pedestrianShadows.set(ped.id, shadow);
        this.group.add(shadow);
      }
      this.syncCharacterActorVisual(ped, mesh, shadow, world, ped.state === 'dead' && ped.timer > 0, dt);
    }
    this.pruneInactiveMeshes(this.pedestrianMeshes, this.pedestrianShadows);
  }

  /**
   * キャラクターがオープン車両（搭乗者可視）へ乗車中であればその車両を返す。
   * @param actor キャラクターアクター
   * @param world ワールド状態
   * @returns 乗車中のオープン車両（該当しない場合は null）
   */
  private resolveOpenRidingVehicle(actor: CharacterActor, world: WorldState): VehicleActor | null {
    if (!actor.alive || actor.vehicleId === null || actor.boarding?.pose.hidden) return null;
    const veh = world.vehicles?.get(actor.vehicleId);
    if (!veh || veh.exploded || !VEHICLES[veh.category]?.openRider) return null;
    return veh;
  }

  /**
   * オープン車両の搭乗者立ち位置（ワールド座標）を算出する。
   * @param v 車両アクター
   * @returns 搭乗者の位置（x, y, z）
   */
  private computeOpenRiderPosition(v: VehicleActor): { x: number; y: number; z: number } {
    const offset = VEHICLES[v.category]?.riderOffset;
    const forward = offset?.forward ?? 0;
    const up = offset?.up ?? 0;
    const lean = v.leanAngle;
    const sideShift = Math.sin(lean) * up;
    return {
      x: v.x + Math.cos(v.angle) * forward - Math.sin(v.angle) * sideShift,
      y: v.y + Math.sin(v.angle) * forward + Math.cos(v.angle) * sideShift,
      z: v.z + Math.cos(lean) * up,
    };
  }

  /**
   * オープン車両に乗車中の実体キャラクター（プレイヤー・実体 NPC）をデッキ上へ同期する。
   * @param actor キャラクターアクター
   * @param veh 乗車中のオープン車両
   * @param mesh キャラクターメッシュグループ
   * @param shadow 接地影メッシュ
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   */
  private syncOpenRidingActor(
    actor: CharacterActor,
    veh: VehicleActor,
    mesh: THREE.Group,
    shadow: THREE.Mesh | undefined,
    world: WorldState,
    dt: number,
  ): void {
    mesh.visible = true;
    if (shadow) shadow.visible = false;
    const pos = this.computeOpenRiderPosition(veh);
    this.applyCharacterShade(mesh, this.shadeTracker.stepSinglePointShade(actor.id, pos.x, pos.y, pos.z, dt));
    mesh.position.set(pos.x, pos.z + RENDER_LAYERS.PED.yOffset, pos.y);
    mesh.rotation.set(veh.leanAngle, -veh.angle, 0, 'YZX');
    mesh.scale.setScalar(actor.invisTimer > 0 ? 0.85 : 1.0);
    this.applyCharacterDownedPose(mesh, false);
    const riderWeapon = VEHICLES[veh.category]?.riderPose === 'bike' ? 'bike_grip' : 'fist';
    this.updateCharacterTexture(mesh, 0, riderWeapon, world.elapsedSec);
    this.applyCharacterWalkMotion(mesh, 0, false, world.elapsedSec, 0);
    this.emitCharacterFireVfx(actor, mesh, dt);
  }

  /**
   * オープン車両の運転者がプレイヤーまたは実体歩行者として既に描画されているか判定する。
   * @param v 対象車両
   * @param world ワールド状態
   * @returns 実体キャラクターが運転中なら true
   */
  private hasEntityDriver(v: VehicleActor, world: WorldState): boolean {
    if (v.driverId === null) return false;
    if (world.players.has(v.driverId)) return true;
    return world.npcManager.pedestrians.some((ped) => ped.id === v.driverId && ped.vehicleId === v.id);
  }

  /**
   * オープン車両に乗っている NPC のメッシュを返す（人が替わったら作り直す）
   * 降りた後の歩行者と同じ外見になるように、乗っている本人の役割と ID で色を決める。
   * @param v 対象車両
   * @returns メッシュ
   */
  private ensureOpenRiderMesh(v: VehicleActor): THREE.Group {
    const rider = v.npcDriver ?? { role: 'civilian' as const, id: v.id, numericId: v.numericId };
    const current = this.openRiderMeshes.get(v.id);
    if (current?.userData.riderId === rider.id) return current;
    if (current) removeAndReleaseGeometry(this.group, current);
    const appearance = this.getRoleAppearance(rider.role, rider.id, rider.numericId);
    const mesh = this.createCharacterMesh(appearance, false);
    mesh.userData.riderId = rider.id;
    mesh.renderOrder = RENDER_LAYERS.PED.renderOrder;
    this.openRiderMeshes.set(v.id, mesh);
    this.group.add(mesh);
    return mesh;
  }

  /**
   * 仮想 NPC ドライバー（およびゲスト側で乗車中フラグのみ同期された車両）のオープン車両搭乗者を同期する。
   * @param world ワールド状態
   * @param dt 経過時間（秒）
   * @param camX カメラ注目 X
   * @param camY カメラ注目 Y
   * @param hasCam カメラ対象が存在するか
   */
  syncOpenVehicleRiders(world: WorldState, dt = 0, camX = 0, camY = 0, hasCam = false): void {
    this.syncFrame++;
    for (const v of world.vehicles.values()) {
      if (v.exploded || !VEHICLES[v.category]?.openRider) continue;
      const occupied = v.driverId !== null || v.lightsOccupied === true;
      if (!occupied || this.hasEntityDriver(v, world)) continue;
      const current = this.openRiderMeshes.get(v.id);
      if (current) current.userData.syncFrame = this.syncFrame;
      if (hideIfOutOfRenderRange(v.x, v.y, camX, camY, hasCam, current)) continue;
      this.syncSingleOpenRider(v, world.elapsedSec, dt);
    }
    this.pruneInactiveMeshes(this.openRiderMeshes);
  }

  /**
   * オープン車両 1 台分の搭乗者の位置・姿勢・陰影を反映する。
   * @param v 車両
   * @param elapsedSec 試合の経過時間（秒）
   * @param dt 経過時間（秒）
   */
  private syncSingleOpenRider(v: VehicleActor, elapsedSec: number, dt: number): void {
    const mesh = this.ensureOpenRiderMesh(v);
    mesh.userData.syncFrame = this.syncFrame;
    this.upgradeCharacterToSpriteStack(mesh);
    mesh.visible = true;
    const pos = this.computeOpenRiderPosition(v);
    this.applyCharacterShade(mesh, this.shadeTracker.stepSinglePointShade(v.id, pos.x, pos.y, pos.z, dt));
    mesh.position.set(pos.x, pos.z + RENDER_LAYERS.PED.yOffset, pos.y);
    mesh.rotation.set(v.leanAngle, -v.angle, 0, 'YZX');
    mesh.scale.setScalar(1.0);
    this.applyCharacterDownedPose(mesh, false);
    const riderWeapon = VEHICLES[v.category]?.riderPose === 'bike' ? 'bike_grip' : 'fist';
    this.updateCharacterTexture(mesh, 0, riderWeapon, elapsedSec);
    this.applyCharacterWalkMotion(mesh, 0, false, elapsedSec, 0);
  }

  /**
   * 管理中の全キャラクター・死体メッシュグループを収集する。
   * @returns メッシュグループ配列
   */
  collectOwnedGroups(): THREE.Group[] {
    return [
      ...this.playerMeshes.values(),
      ...this.playerCorpseMeshes.values(),
      ...this.pedestrianMeshes.values(),
      ...this.openRiderMeshes.values(),
    ];
  }

  /**
   * 管理中の全キャラクター影メッシュを収集する。
   * @returns 影メッシュ配列
   */
  collectOwnedShadows(): THREE.Mesh[] {
    return [...this.playerShadows.values(), ...this.pedestrianShadows.values()];
  }

  /**
   * 保持している全キャラクター・影マップをクリアする。
   */
  clear(): void {
    this.shadowGeometry.dispose();
    this.playerMeshes.clear();
    this.playerCorpseMeshes.clear();
    this.pedestrianMeshes.clear();
    this.openRiderMeshes.clear();
    this.playerShadows.clear();
    this.pedestrianShadows.clear();
  }
}
