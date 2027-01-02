import * as THREE from 'three';
import { getV4MapOpfsScope } from '../../map/MapData';
import { type SeeThroughUniforms, applySeeThroughToGroup } from '../../map/shaders/SeeThroughShader';
import { applyWorldLightToGroup, getWorldLightUniforms } from '../../map/shaders/WorldLightShader';
import { hasOpfsMap } from '../../map/storage/opfsMapStorage';
import { type ExtraLoadArea, V4ChunkSceneStreamer } from '../../map/storage/v4ChunkStreamer';
import { getCachedV3MapProject } from '../../map/V3RuntimeBridge';
import { populateV3SceneGroup, updateV3SceneCulling } from '../../map/V3SceneBuilder';
import { toWorldLightOptions } from '../../shared/GraphicsFeatures';
import { CameraController } from '../engine/camera/CameraController';
import { WorldState } from '../game/WorldState';
import { detectTouchDevice } from '../ui/orientation';
import { resolveChunkStreamRadii } from './chunkStreamRadii';
import type { GameSceneLighting } from './GameSceneLighting';
import type { GameSession } from './GameSession';
/** スポーンの寄りを始めるマップの中心で読み込む半径 [m]（高さ 180m から見える範囲） */
const SPAWN_VIEW_LOAD_RADIUS = 200;

/**
 * マップの中心
 * @param world ワールド状態
 * @returns 中心のワールド座標 [m]
 */
export function mapCenterOf(world: WorldState): { x: number; y: number } {
  // map の width・height はタイル数
  const { width, height, tileSize } = world.map;
  return { x: (width * tileSize) / 2, y: (height * tileSize) / 2 };
}

/**
 * スポーンの寄りを始めるときに画面へ映る範囲
 * @param world ワールド状態
 * @returns 読み込む範囲
 */
function spawnViewAreaOf(world: WorldState): ExtraLoadArea {
  return { ...mapCenterOf(world), radius: SPAWN_VIEW_LOAD_RADIUS };
}

/** マップの初回構築・ストリーミング範囲・破棄を管理する。 */
export class GameSceneChunks {
  private v4ChunkStreamer: V4ChunkSceneStreamer | null = null;

  /**
   * @param session フォーカスするプレイヤーと観戦状態
   * @param lighting 自由視点と開始時ズームの状態
   */
  constructor(
    private readonly session: Pick<GameSession, 'world' | 'localPlayerId' | 'isSpectator'>,
    private readonly lighting: Pick<GameSceneLighting, 'spawnZoomArmed' | 'freeCamera'>,
  ) {}
  /**
   * 処理名: v3 ワールドの読み込みと表示範囲の更新
   * 処理概要: 自機（フリーカメラ中はその注視点）の周りを読み込む。寄っている間は画面の中央の周りを描き、
   * 寄りを始めるマップの中心も、倒れてから寄り終わるまで読み込んだままにする。
   * @param worldGroup ワールドのグループ
   * @param world ワールド状態
   * @param cameraCtrl カメラ
   * @param head 自機の判定点（ワールド座標）
   */
  updateV3Chunks(worldGroup: THREE.Group, world: WorldState, cameraCtrl: CameraController, head: THREE.Vector3): void {
    const isFree = this.lighting.freeCamera.isActive();
    const focus = isFree ? this.lighting.freeCamera.getCenter() : { x: head.x, y: head.z };
    const isZooming = !isFree && cameraCtrl.isSpawnZooming();
    const cullCenter = isZooming ? { x: cameraCtrl.getCenterX(), y: cameraCtrl.getCenterY() } : focus;
    if (!this.v4ChunkStreamer) {
      updateV3SceneCulling(worldGroup, cullCenter.x, cullCenter.y, world.elapsedSec);
      return;
    }
    const extraArea = isZooming || this.lighting.spawnZoomArmed ? spawnViewAreaOf(world) : null;
    this.v4ChunkStreamer.update(focus, world.elapsedSec, { cullCenter, extraArea });
  }

  /**
   * OPFS 規定チャンクストリーミングまたは一括構築で初期 v3 シーンを生成する
   * @param targetGroup 構築先グループ
   * @param world ワールド状態
   * @param v3Project v3/v4 マッププロジェクト
   * @param seeThrough See-Through ユニフォーム
   * @param worldLight ワールドライト設定
   * @param sceneOptions シーン構築オプション
   */
  async buildV3InitialScene(
    targetGroup: THREE.Group,
    world: WorldState,
    v3Project: NonNullable<ReturnType<typeof getCachedV3MapProject>>,
    seeThrough: SeeThroughUniforms,
    worldLight: ReturnType<typeof toWorldLightOptions>,
    sceneOptions: Parameters<typeof populateV3SceneGroup>[2],
  ): Promise<void> {
    const focusPlayer =
      this.session.world?.players.get(this.session.localPlayerId) ??
      Array.from(this.session.world?.players.values() ?? [])[0];
    const { x: initX, y: initY } = focusPlayer ?? mapCenterOf(world);
    const scope = getV4MapOpfsScope(world.map.id);
    if (await hasOpfsMap(world.map.id, scope)) {
      const streamer = new V4ChunkSceneStreamer(targetGroup, world.map.id, scope, {
        ...resolveChunkStreamRadii(detectTouchDevice()),
        wholeMap: v3Project,
        sceneOptions,
        /**
         * 動的ロードされたチャンクへワールドライトと See-Through シェーダを適用する
         * @param added 新規追加されたチャンクエントリ配列
         */
        onChunksAdded: (added) => {
          for (const entry of added) {
            applyWorldLightToGroup(entry.group, getWorldLightUniforms(), worldLight);
            applySeeThroughToGroup(entry.group, seeThrough);
          }
        },
      });
      this.v4ChunkStreamer = streamer;
      await streamer.initAt(initX, initY, this.session.isSpectator ? null : spawnViewAreaOf(world));
      return;
    }
    await populateV3SceneGroup(targetGroup, v3Project, sceneOptions);
  }

  /** 読み込み済みのチャンクを試合終了時に解放する。 */
  dispose(): void {
    this.v4ChunkStreamer?.dispose();
    this.v4ChunkStreamer = null;
  }
}
