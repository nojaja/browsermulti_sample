import './ui/styles.css';
import { setupDaylightScene } from '../shared/DaylightScene';
import {
  parseGfxOverrides,
  resolveGraphicsFeatures,
  toPostFxOptions,
  toSceneFeatureOptions,
  toSpriteRendererOptions,
  toWorldLightOptions,
} from '../shared/GraphicsFeatures';
import { createPostFxPipeline } from '../shared/PostFxPipeline';
import { mountPreviewCameraModeSelect } from '../shared/PreviewCameraModeSelect';
import {
  PREVIEW_CAMERA_MODE_OPTIONS,
  PREVIEW_CAMERA_POSE_OPTIONS,
  PreviewCameraRig,
  parsePreviewCameraMode,
  parsePreviewCameraPose,
} from '../shared/PreviewCameraRig';
import { GameApp } from './app/GameApp';
import { createPreviewAudio } from './app/PreviewAudio';
import { PreviewMobs } from './app/PreviewMobs';
import { startV3PreviewMode } from './app/V3PreviewRunner';
import { FpsGraphOverlay } from './ui/FpsMonitor';

const root = document.getElementById('app');
if (root) {
  const params = new URLSearchParams(window.location.search);
  if (params.get('preview') === '1') {
    // カメラモード: ?cam=classic|aerial|free-classic|free-aerial|free（未指定は従来互換の自由俯瞰・斜め約33°）
    // 自由俯瞰系の初期高度: ?h=<m>（撮影スクリプト等で視野を固定するため。未指定は既定の 160m）
    const freeHeight = Number(params.get('h')) || undefined;
    // 追跡カメラの状態: ?pose=walk|vehicle|vmax（徒歩 / 乗車 / 乗車・最高速。ゲーム準拠モードのズームと先読み）
    const pose = parsePreviewCameraPose(params.get('pose'));
    const rig = new PreviewCameraRig(1, parsePreviewCameraMode(params.get('cam')), { freeHeight, pose });
    const poseLabel = PREVIEW_CAMERA_POSE_OPTIONS.find((o) => o.value === pose)?.label ?? pose;
    // 描画機能はレビュー用に High 相当を既定とし、?quality=low|medium|high で品質を、?gfx= で個別の機能を切り替える（visual_update_daytime_tokyo_spec §2.3）
    const previewQuality = params.get('quality') ?? 'high';
    const previewFeatures = resolveGraphicsFeatures(previewQuality, parseGfxOverrides(window.location.search));
    const previewAudio = createPreviewAudio();
    startV3PreviewMode(root, {
      /**
       * カメラリグ生成（アスペクト比を反映して共有インスタンスを返す）
       * @param aspect ビューポートのアスペクト比
       * @returns プレビューカメラリグ
       */
      createCameraRig: (aspect) => {
        rig.resize(aspect, 1);
        return rig;
      },
      /**
       * カメラモード選択 UI の配置
       * @param container 追加先の親要素
       */
      mountCameraControls: (container) => {
        mountPreviewCameraModeSelect(container, rig);
      },
      /**
       * HUD 表示用の現在カメラモード名取得
       * @returns カメラモードの表示ラベル
       */
      describeCameraMode: () =>
        `${PREVIEW_CAMERA_MODE_OPTIONS.find((o) => o.value === rig.getMode())?.label ?? rig.getMode()}（${poseLabel}）`,
      /**
       * FPS 計測＆遷移グラフオーバーレイの配置
       * @param container 追加先の親要素
       * @returns FPS オーバーレイ制御ハンドル
       */
      mountFpsMonitor: (container) =>
        new FpsGraphOverlay(container, { initiallyVisible: false, topPx: 52, rightPx: 12 }),
      sceneOptions: toSceneFeatureOptions(previewFeatures, previewQuality),
      worldLight: toWorldLightOptions(previewFeatures),
      /**
       * ゲーム本体と同じ描画環境（トーンマッピング・空・霧・環境マップ・光。visual_update_daytime_tokyo_spec §3.5）
       * @param renderer プレビューの描画器
       * @param scene プレビューのシーン
       * @returns 高さのかすみの更新
       */
      setupScene: (renderer, scene) => setupDaylightScene(renderer, scene, 'noon', previewFeatures.heightHaze),
      /**
       * ポストエフェクトの生成（品質と ?gfx=postFx: / bloom: に従う。visual_update_daytime_tokyo_spec §6）
       * @param renderer プレビューの描画器
       * @returns パイプライン（無効・非対応なら null）
       */
      createPostFx: (renderer) => createPostFxPipeline(renderer, toPostFxOptions(previewFeatures), 'noon'),
      /**
       * プレイヤー以外の Mob（NPC 車両・歩行者・列車・カラス・ハト）の生成
       * @param project プレビュー中のマップ
       * @returns Mob
       */
      createMobs: (project) =>
        new PreviewMobs(project, {
          sprite: toSpriteRendererOptions(previewFeatures),
          crowdWave: previewFeatures.crowdWave,
          cloudShadows: toWorldLightOptions(previewFeatures).cloudShadows,
          crows: previewFeatures.crows,
          pigeons: previewFeatures.pigeons,
          audio: previewAudio,
        }),
    }).catch((err) => {
      root.innerHTML = `<pre style="color:#ef4444;padding:24px;">Preview Error: ${String(err)}</pre>`;
      console.error(err);
    });
  } else {
    const app = new GameApp(root);
    app.start();
  }
}
