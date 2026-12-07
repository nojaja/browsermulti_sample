import './ui/styles.css';
import { GameApp } from './app/GameApp';
import { parseGfxOverrides, resolveGraphicsFeatures, toRoadSurfaceOptions } from './engine/GraphicsFeatures';
import { PREVIEW_CAMERA_MODE_OPTIONS, PreviewCameraRig, parsePreviewCameraMode } from './engine/PreviewCameraRig';
import { startV3PreviewMode } from './map/V3PreviewRunner';
import { FpsGraphOverlay } from './ui/FpsMonitor';
import { mountPreviewCameraModeSelect } from './ui/PreviewCameraModeSelect';

const root = document.getElementById('app');
if (root) {
  const params = new URLSearchParams(window.location.search);
  if (params.get('preview') === '1') {
    // カメラモード: ?cam=classic|aerial|free-classic|free-aerial|free（未指定は従来互換の自由俯瞰・斜め約33°）
    // 自由俯瞰系の初期高度: ?h=<m>（撮影スクリプト等で視野を固定するため。未指定は既定の 160m）
    const freeHeight = Number(params.get('h')) || undefined;
    const rig = new PreviewCameraRig(1, parsePreviewCameraMode(params.get('cam')), { freeHeight });
    // 描画機能はレビュー用に High 相当を既定とし、?gfx= で個別に切り替える（visual_update_daytime_tokyo_spec §2.3）
    const previewFeatures = resolveGraphicsFeatures('high', parseGfxOverrides(window.location.search));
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
        PREVIEW_CAMERA_MODE_OPTIONS.find((o) => o.value === rig.getMode())?.label ?? rig.getMode(),
      /**
       * FPS 計測＆遷移グラフオーバーレイの配置
       * @param container 追加先の親要素
       * @returns FPS オーバーレイ制御ハンドル
       */
      mountFpsMonitor: (container) =>
        new FpsGraphOverlay(container, { initiallyVisible: false, topPx: 52, rightPx: 12 }),
      sceneOptions: { footprintAo: previewFeatures.footprintAo, roadSurface: toRoadSurfaceOptions(previewFeatures) },
    }).catch((err) => {
      root.innerHTML = `<pre style="color:#ef4444;padding:24px;">Preview Error: ${String(err)}</pre>`;
      console.error(err);
    });
  } else {
    const app = new GameApp(root);
    app.start();
  }
}
