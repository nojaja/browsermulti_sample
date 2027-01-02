import * as THREE from 'three';
import { cloudShadeFactor } from '../../domain/placement/cloudShadow';
import type { ShadowField } from '../../domain/placement/projectedShadow';
import type { UnderDeckField } from '../../domain/road/viaductShade';
import type { MapProject } from '../../domain/schema/mapSchema';
import type { CrowPerchFn, CrowRoost } from '../../domain/vfx/crows';
import type { TrafficSignalLights } from '../../map/roads/TrafficSignalMesh';
import type { AudioEngine } from '../engine/audio/AudioEngine';
import type { SpriteStackRendererOptions } from '../engine/sprite/RendererTypes';
import { SpriteStackRenderer } from '../engine/sprite/SpriteStackRenderer';
import { CrowFlockRenderer } from '../engine/world/CrowFlockRenderer';
import { PigeonFlockRenderer } from '../engine/world/PigeonFlockRenderer';
import { type MatchConfig } from '../game/rules/GameRules';
import { WorldState } from '../game/WorldState';
import { createCrowActorSource } from './CrowActorSource';
import { MatchAudioDirector } from './MatchAudioDirector';

/** シミュレーションの固定時間刻み [秒]（ゲーム本体と同じ） */
const STEP_SEC = 1 / 60;
/** 1 フレームで進める時間の上限 [秒]（タブが止まっていた後にまとめて進めない） */
const MAX_FRAME_SEC = 0.1;
/** デカールの最大数（ゲーム本体の中品質と同じ） */
const MAX_DECALS = 1024;

/** プレビューの Mob の描画機能 */
export interface PreviewMobsOptions {
  /** 車両・人物の描画機能 */
  sprite?: SpriteStackRendererOptions;
  /** スクランブル交差点の群衆の波を作るか */
  crowdWave?: boolean;
  /** 雲の影を車両・人物に掛けるか */
  cloudShadows?: boolean;
  /** カラスを出すか */
  crows?: boolean;
  /** ハトを出すか */
  pigeons?: boolean;
  /** 音響エンジン（省略時は鳴らさない。マップを作り直しても同じものを使う） */
  audio?: AudioEngine;
}

/** プレイヤーがいないことを表す ID（音の処理で、自機だけに鳴る音を選ばせない） */
const NO_PLAYER_ID = '';

/** 鳥の群れの描画 */
type BirdRenderer = CrowFlockRenderer | PigeonFlockRenderer;

/**
 * 爆発の画面の揺れ・陽炎は出さない（自機がいないため）
 * @returns なし
 */
const ignoreShock = (): void => undefined;

/**
 * 実ゲームプレビューの Mob（NPC 車両・歩行者・列車・カラス・ハト）と、その音
 * ゲーム本体と同じワールドをプレイヤー無しで動かし、カメラの注視点を観測点として周りに NPC を出す。
 */
export class PreviewMobs {
  readonly world: WorldState;
  /** Mob の描画グループ */
  readonly group = new THREE.Group();
  private readonly renderer: SpriteStackRenderer;
  private signalLights: TrafficSignalLights | null = null;
  private readonly birds: BirdRenderer[] = [];
  private readonly birdActors = createCrowActorSource(() => this.world);
  private readonly audioDirector: MatchAudioDirector | null;
  private readonly seed: number;
  private pendingSec = 0;
  private cloudTime = 0;

  /**
   * @param project プレビュー中のマップ
   * @param options 描画機能
   */
  constructor(
    project: MapProject,
    private readonly options: PreviewMobsOptions = {},
  ) {
    this.seed = project.spec.seed;
    this.audioDirector = options.audio ? new MatchAudioDirector(options.audio) : null;
    const config: MatchConfig = {
      mode: 'points',
      mapId: project.spec.id as MatchConfig['mapId'],
      targetValue: 0,
      timeLimitSec: 0,
      copsEnabled: true,
      maxWantedLevel: 6,
    };
    this.world = new WorldState(config, { project });
    this.world.crowdWaveEnabled = options.crowdWave ?? false;
    // アイテムはシーン側のマーカーが描く
    this.world.pickups.length = 0;
    this.renderer = new SpriteStackRenderer('noon', MAX_DECALS, options.sprite);
    this.group.add(this.renderer.group);
    if (options.cloudShadows) {
      this.renderer.setCloudShade((x, y) => cloudShadeFactor(x, y, this.cloudTime, 1));
    }
  }

  /**
   * シーンへ加え、建物・高架の影と信号機の灯をワールドのグループから受け取る
   * @param scene シーン
   * @param worldGroup 構築済みのワールドのグループ
   */
  attach(scene: THREE.Scene, worldGroup: THREE.Group): void {
    const data = worldGroup.userData;
    this.renderer.setShadowField((data.shadowField as ShadowField | undefined) ?? null);
    this.renderer.setUnderDeckField((data.underDeckField as UnderDeckField | undefined) ?? null);
    this.signalLights = (data.trafficSignalLights as TrafficSignalLights | undefined) ?? null;
    this.mountBirds(worldGroup);
    scene.add(this.group);
  }

  /**
   * カラス・ハトの群れを置く（止まり場の候補が無ければ置かない）
   * @param worldGroup 止まり場の候補を持つワールドのグループ
   */
  private mountBirds(worldGroup: THREE.Group): void {
    const candidates = worldGroup.userData.crowRoostCandidates as CrowRoost[] | undefined;
    if (!candidates || candidates.length === 0) return;
    const perchAt = worldGroup.userData.crowPerchAt as CrowPerchFn | undefined;
    if (this.options.crows) this.birds.push(new CrowFlockRenderer(candidates, this.seed, perchAt));
    if (this.options.pigeons) this.birds.push(new PigeonFlockRenderer(candidates, this.seed, perchAt));
    for (const b of this.birds) this.group.add(b.group);
  }

  /**
   * 1 フレーム進めて描画へ反映する
   * @param dt 経過時間 [秒]
   * @param focus カメラの注視点（NPC の補充の基準）
   * @param focus.x X
   * @param focus.y Y
   * @param cloudTime 雲の影の時刻 [秒]
   */
  update(dt: number, focus: { x: number; y: number }, cloudTime: number): void {
    const frameSec = Math.min(MAX_FRAME_SEC, dt);
    this.cloudTime = cloudTime;
    this.world.observer = { x: focus.x, y: focus.y };
    this.pendingSec += frameSec;
    // 進めないフレームで、前のティックの発砲・衝突などを二重に描かない
    this.world.clearTickEvents();
    while (this.pendingSec >= STEP_SEC) {
      this.world.step(STEP_SEC);
      this.audioDirector?.processHostAudioEvents(this.world, NO_PLAYER_ID, focus.x, focus.y, null, ignoreShock);
      this.pendingSec -= STEP_SEC;
    }
    this.audioDirector?.updateSpatialAmbienceForPlayer(this.world, focus, false, frameSec);
    this.renderer.sync(this.world, frameSec);
    // プレビューは昼固定なので、時間帯で入れ替わるカラス（午前）とハト（昼〜夕方）を両方とも出す
    for (const b of this.birds) b.update(frameSec, this.birdActors, true);
    this.signalLights?.update(this.world.elapsedSec);
  }

  /** シーンから外して GPU リソースを解放し、鳴り続けている音を止める */
  dispose(): void {
    this.group.removeFromParent();
    this.renderer.dispose();
    for (const b of this.birds) b.dispose();
    this.options.audio?.stopAllGameLoops();
  }
}
