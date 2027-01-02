// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  computeEditorOrbitDelta,
  createEditorPreviewCameraRig,
  pickPreviewGroundPoint,
  renderEditorPreviewCamera,
  resolveEditor3dDragMode,
} from '../../src/editor/EditorPreviewCamera';
import { CAMERA_TILT_RAD, CameraController, computeCameraPose } from '../../src/game-app/engine/camera/CameraController';
import { mountPreviewCameraModeSelect } from '../../src/shared/PreviewCameraModeSelect';
import {
  PREVIEW_CAMERA_MODE_OPTIONS,
  PREVIEW_FREE_TILT_RATIO,
  PreviewCameraRig,
  parsePreviewCameraMode,
} from '../../src/shared/PreviewCameraRig';

const FREE_CLASSIC = 'free-classic' as const;
const FREE_AERIAL = 'free-aerial' as const;
/** 表示順どおりの全カメラモード */
const ALL_MODES = ['classic', 'aerial', FREE_CLASSIC, FREE_AERIAL, 'free'];

/**
 * 指定フレーム数だけプレビューリグを静止状態で更新する
 * @param rig 対象リグ
 * @param frames 更新フレーム数
 */
function settle(rig: PreviewCameraRig, frames = 240): void {
  for (let i = 0; i < frames; i++) rig.update(1 / 60, 0, 0);
}

describe('ゲーム本体カメラ姿勢の純粋関数 computeCameraPose', () => {
  it('aerial は注視点からの距離を高度に保ったまま 15° チルトする', () => {
    const pose = computeCameraPose('aerial', 100, 200, 30);
    expect(pose.position.x).toBeCloseTo(100, 6);
    expect(pose.position.y).toBeCloseTo(30 * Math.cos(CAMERA_TILT_RAD), 6);
    expect(pose.position.z).toBeCloseTo(200 + 30 * Math.sin(CAMERA_TILT_RAD), 6);
    expect(pose.lookAt).toEqual({ x: 100, y: 0, z: 200 });
  });

  it('classic（標準）は真上高度 H・南へ 1.5m の固定オフセット', () => {
    const pose = computeCameraPose('classic', 100, 200, 30);
    expect(pose.position).toEqual({ x: 100, y: 30, z: 201.5 });
    expect(pose.lookAt).toEqual({ x: 100, y: 0, z: 200 });
  });

  it('CameraController.update の結果が computeCameraPose と一致する（ロジック単一ソース）', () => {
    for (const mode of ['aerial', 'classic'] as const) {
      const ctrl = new CameraController(16 / 9, mode);
      ctrl.snapTo(50, 60);
      for (let i = 0; i < 600; i++) ctrl.update(50, 60, 0, 0, false, 1 / 60);
      const pose = computeCameraPose(mode, 50, 60, 20.8 / 1.5);
      expect(ctrl.camera.position.x).toBeCloseTo(pose.position.x, 3);
      expect(ctrl.camera.position.y).toBeCloseTo(pose.position.y, 3);
      expect(ctrl.camera.position.z).toBeCloseTo(pose.position.z, 3);
    }
  });
});

describe('実ゲームプレビューのカメラモード (PreviewCameraRig)', () => {
  it('選択肢は ゲーム本体 2 種 + 自由俯瞰 3 種（標準角度 / 航空写真角度 / 従来斜め）の計 5 種', () => {
    expect(PREVIEW_CAMERA_MODE_OPTIONS.map((o) => o.value)).toEqual(ALL_MODES);
    const labels = PREVIEW_CAMERA_MODE_OPTIONS.map((o) => o.label);
    expect(labels[0]).toContain('標準');
    expect(labels[1]).toContain('航空写真');
    expect(labels[2]).toMatch(/自由俯瞰.*標準/);
    expect(labels[3]).toMatch(/自由俯瞰.*航空写真/);
    expect(labels[4]).toMatch(/自由俯瞰.*33°/);
  });

  it('parsePreviewCameraMode は不正値・未指定を従来互換の free へフォールバックする', () => {
    expect(parsePreviewCameraMode('aerial')).toBe('aerial');
    expect(parsePreviewCameraMode('classic')).toBe('classic');
    expect(parsePreviewCameraMode(FREE_CLASSIC)).toBe(FREE_CLASSIC);
    expect(parsePreviewCameraMode(FREE_AERIAL)).toBe(FREE_AERIAL);
    expect(parsePreviewCameraMode('free')).toBe('free');
    expect(parsePreviewCameraMode('unknown')).toBe('free');
    expect(parsePreviewCameraMode(null)).toBe('free');
  });

  it('既定の free モードは従来プレビューと同じ斜め俯瞰（FOV45・距離160・チルト atan(0.65)）で距離が一定', () => {
    const rig = new PreviewCameraRig(16 / 9);
    expect(rig.getMode()).toBe('free');
    rig.focusOn(300, 400);
    rig.update(1 / 60, 0, 0);
    const cam = rig.getCamera();
    const expectedTilt = Math.atan(PREVIEW_FREE_TILT_RATIO);
    expect(cam.fov).toBe(45);
    expect(rig.getHeight()).toBe(160);
    expect(cam.position.x).toBeCloseTo(300, 6);
    expect(cam.position.y).toBeCloseTo(160 * Math.cos(expectedTilt), 6);
    expect(cam.position.z).toBeCloseTo(400 + 160 * Math.sin(expectedTilt), 6);
    // チルトを変更してもカメラ〜注視点の距離（ズーム）が 160 のまま変わらないこと
    rig.orbitFree(0, 0.5);
    rig.update(1 / 60, 0, 0);
    const distAfterTilt = Math.hypot(cam.position.x - 300, cam.position.y, cam.position.z - 400);
    expect(distAfterTilt).toBeCloseTo(160, 4);
  });

  it('free モードではホイールズームで高度が 40〜800m の範囲で変化する', () => {
    const rig = new PreviewCameraRig(16 / 9);
    rig.zoom(100);
    expect(rig.getHeight()).toBeGreaterThan(160);
    for (let i = 0; i < 100; i++) rig.zoom(-100);
    expect(rig.getHeight()).toBe(40);
    for (let i = 0; i < 100; i++) rig.zoom(100);
    expect(rig.getHeight()).toBe(800);
  });

  it.each(['aerial', 'classic'] as const)('%s モードはゲーム本体 CameraController と同一の姿勢・FOV になる', (mode) => {
    const rig = new PreviewCameraRig(16 / 9, mode);
    rig.focusOn(120, 80);
    settle(rig);
    const game = new CameraController(16 / 9, mode);
    game.snapTo(120, 80);
    for (let i = 0; i < 240; i++) game.update(120, 80, 0, 0, false, 1 / 60);

    const cam = rig.getCamera();
    expect(cam.fov).toBe(game.camera.fov);
    expect(cam.far).toBe(game.camera.far);
    expect(cam.position.x).toBeCloseTo(game.camera.position.x, 4);
    expect(cam.position.y).toBeCloseTo(game.camera.position.y, 4);
    expect(cam.position.z).toBeCloseTo(game.camera.position.z, 4);
    expect(rig.getHeight()).toBeCloseTo(20.8 / 1.5, 3);
  });

  it('ゲーム準拠モードではホイールズームを無視し、移動速度に応じたゲーム同様のダイナミックズームを行う', () => {
    const rig = new PreviewCameraRig(16 / 9, 'aerial');
    rig.focusOn(0, 0);
    settle(rig);
    rig.zoom(-500);
    settle(rig, 1);
    expect(rig.getHeight()).toBeCloseTo(20.8 / 1.5, 1);
    for (let i = 0; i < 120; i++) rig.update(1 / 60, 1, 0);
    expect(rig.getHeight()).toBeGreaterThan(30);
    expect(rig.getCenter().x).toBeGreaterThan(0);
  });

  it('モード切替時に注視点を維持し、カメラが遠方からパンしない', () => {
    const rig = new PreviewCameraRig(16 / 9, 'free');
    rig.focusOn(500, 600);
    rig.update(1 / 60, 0, 0);
    rig.setMode('classic');
    rig.update(1 / 60, 0, 0);
    expect(rig.getMode()).toBe('classic');
    expect(rig.getCamera().position.x).toBeCloseTo(500, 3);
    expect(rig.getCamera().position.z).toBeCloseTo(601.5, 1);
    rig.setMode('free');
    rig.update(1 / 60, 0, 0);
    expect(rig.getCenter()).toEqual({ x: 500, y: 600 });
    expect(rig.getCamera().fov).toBe(45);
  });

  it.each([
    [FREE_CLASSIC, 'classic'],
    [FREE_AERIAL, 'aerial'],
  ] as const)('%s はゲーム本体 %s と同じカメラ角度・FOV で、高度のみホイールで自由に変更できる', (mode, gameMode) => {
    const rig = new PreviewCameraRig(16 / 9, mode);
    rig.focusOn(300, 400);
    rig.update(1 / 60, 0, 0);
    expect(rig.getHeight()).toBe(160);
    let pose = computeCameraPose(gameMode, 300, 400, 160);
    const cam = rig.getCamera();
    expect(cam.fov).toBe(48);
    expect(cam.far).toBe(3000);
    expect(cam.position.x).toBeCloseTo(pose.position.x, 6);
    expect(cam.position.y).toBeCloseTo(pose.position.y, 6);
    expect(cam.position.z).toBeCloseTo(pose.position.z, 6);

    rig.zoom(100);
    rig.update(1 / 60, 0, 0);
    const h = rig.getHeight();
    expect(h).toBeGreaterThan(160);
    pose = computeCameraPose(gameMode, 300, 400, h);
    expect(rig.getCamera().position.y).toBeCloseTo(pose.position.y, 6);
    expect(rig.getCamera().position.z).toBeCloseTo(pose.position.z, 6);
  });

  it('自由俯瞰系モード間の切替では高度を維持する', () => {
    const rig = new PreviewCameraRig(16 / 9, 'free');
    rig.zoom(100);
    const h = rig.getHeight();
    rig.setMode(FREE_AERIAL);
    expect(rig.getHeight()).toBe(h);
    rig.setMode(FREE_CLASSIC);
    expect(rig.getHeight()).toBe(h);
  });

  it('settle() で描画ループなしでもゲーム準拠モードの補間が即時収束する（エディタのオンデマンド描画用）', () => {
    const rig = new PreviewCameraRig(16 / 9, 'aerial');
    rig.focusOn(10, 20);
    rig.settle();
    const pose = computeCameraPose('aerial', 10, 20, 20.8 / 1.5);
    expect(rig.getHeight()).toBeCloseTo(20.8 / 1.5, 6);
    expect(rig.getCamera().position.y).toBeCloseTo(pose.position.y, 6);
    expect(rig.getCamera().position.z).toBeCloseTo(pose.position.z, 6);
    // ドラッグ等で注視点を変えた後も settle で即座に追従する
    rig.setCenter(110, 20);
    rig.settle();
    expect(rig.getCamera().position.x).toBeCloseTo(110, 6);
  });

  it('自由俯瞰の初期高度・ズーム範囲をオプションで指定できる', () => {
    const rig = new PreviewCameraRig(16 / 9, 'free', { freeHeight: 260, minFreeHeight: 60, maxFreeHeight: 800 });
    expect(rig.getHeight()).toBe(260);
    for (let i = 0; i < 100; i++) rig.zoom(-100);
    expect(rig.getHeight()).toBe(60);
  });

  it('キーボード移動で注視点が移動する（free モード）', () => {
    const rig = new PreviewCameraRig(16 / 9);
    rig.focusOn(100, 100);
    rig.update(0.5, 1, -1);
    expect(rig.getCenter().x).toBeGreaterThan(100);
    expect(rig.getCenter().y).toBeLessThan(100);
  });

  it('resize で全モードのカメラのアスペクト比を更新する', () => {
    const rig = new PreviewCameraRig(16 / 9);
    rig.resize(800, 800);
    expect(rig.getCamera().aspect).toBeCloseTo(1, 6);
    rig.setMode('aerial');
    expect(rig.getCamera().aspect).toBeCloseTo(1, 6);
  });
});

describe('プレビュー用カメラモード選択 UI', () => {
  it('select を生成し、変更時にリグのモードを切り替える', () => {
    const container = document.createElement('div');
    const rig = new PreviewCameraRig(16 / 9, 'aerial');
    const select = mountPreviewCameraModeSelect(container, rig);
    expect(container.contains(select)).toBe(true);
    expect(select.id).toBe('preview-camera-mode');
    expect(Array.from(select.options).map((o) => o.value)).toEqual(ALL_MODES);
    expect(select.value).toBe('aerial');
    // 既定では、見出しを付けて画面の右上に固定する
    const label = select.parentElement as HTMLElement;
    expect(label.firstChild?.textContent).toBe('カメラモード');
    expect([label.style.position, label.style.top, label.style.right]).toEqual(['fixed', '12px', '12px']);

    select.value = FREE_AERIAL;
    select.dispatchEvent(new Event('change'));
    expect(rig.getMode()).toBe(FREE_AERIAL);
  });

  it('選んだ後は、矢印キーでカメラを動かせるように選択欄からフォーカスを外す', () => {
    const container = document.body.appendChild(document.createElement('div'));
    const select = mountPreviewCameraModeSelect(container, new PreviewCameraRig(16 / 9));
    select.focus();
    expect(document.activeElement).toBe(select);
    select.dispatchEvent(new Event('change'));
    expect(document.activeElement).not.toBe(select);
    container.remove();
  });

  it('id と配置方式（エディタ内は absolute）を指定でき、変更時コールバックが呼ばれる', () => {
    const container = document.createElement('div');
    const rig = new PreviewCameraRig(16 / 9);
    const changed: string[] = [];
    const select = mountPreviewCameraModeSelect(container, rig, (m) => changed.push(m), {
      id: 'editor-camera-mode',
      position: 'absolute',
    });
    expect(select.id).toBe('editor-camera-mode');
    expect((select.parentElement as HTMLElement).style.position).toBe('absolute');
    select.value = 'classic';
    select.dispatchEvent(new Event('change'));
    expect(changed).toEqual(['classic']);
  });
});

describe('エディタ 3D 簡易プレビューのカメラ', () => {
  it('createEditorPreviewCameraRig は従来の簡易プレビュー設定（自由俯瞰・初期高度 260m・最小 60m）で生成する', () => {
    const rig = createEditorPreviewCameraRig(4 / 3);
    expect(rig.getMode()).toBe('free');
    expect(rig.getHeight()).toBe(260);
    for (let i = 0; i < 100; i++) rig.zoom(-100);
    expect(rig.getHeight()).toBe(60);
  });

  it('renderEditorPreviewCamera はエディタの注視点へ即時反映し、ゲーム準拠モードでも本体と同一姿勢を返す', () => {
    const rig = createEditorPreviewCameraRig(4 / 3);
    rig.setMode('classic');
    const cam = renderEditorPreviewCamera(rig, 550, 500, 800, 600);
    expect(cam.aspect).toBeCloseTo(800 / 600, 6);
    expect(cam.position.x).toBeCloseTo(550, 6);
    expect(cam.position.y).toBeCloseTo(20.8 / 1.5, 6);
    expect(cam.position.z).toBeCloseTo(501.5, 6);
  });

  it('free モードで orbitFree により方位角と俯角(0〜75°)を変更でき、getDragDeltaWorld が回転に追従する', () => {
    const rig = createEditorPreviewCameraRig(4 / 3);
    rig.focusOn(100, 200);
    rig.orbitFree(Math.PI / 2, 0.2);
    rig.settle();
    const cam = rig.getCamera();
    // 90°回転したためカメラは東側 (+X) から西側 (-X) を見る位置へ移動し、Z オフセットがほぼ 0 になる
    expect(cam.position.x).toBeGreaterThan(100);
    expect(cam.position.z).toBeCloseTo(200, 3);
    expect(cam.up.x).toBeCloseTo(-1, 5);
    expect(cam.up.z).toBeCloseTo(0, 5);

    // 俯角は 0〜75° にクランプされる
    rig.orbitFree(0, 10);
    expect(rig.getFreeOrbit().tiltRad).toBeCloseTo((75 * Math.PI) / 180, 5);
    rig.orbitFree(0, -10);
    expect(rig.getFreeOrbit().tiltRad).toBeCloseTo(0, 5);

    // 90°回転時は画面右ドラッグ (+dxPx) がワールド +Y 方向（カメラから見て右）のパンになる
    const delta = rig.getDragDeltaWorld(100, 0);
    expect(Math.abs(delta.dx)).toBeLessThan(1e-5);
    expect(delta.dy).toBeGreaterThan(0);
  });

  it('pickPreviewGroundPoint は画面上のマウス位置に対応する地上ワールド座標 (x, y) を返す', () => {
    const rig = createEditorPreviewCameraRig(4 / 3);
    const cam = renderEditorPreviewCamera(rig, 300, 400, 800, 600);
    cam.updateMatrixWorld();
    const center = pickPreviewGroundPoint(cam, 400, 300, { left: 0, top: 0, width: 800, height: 600 });
    expect(center).not.toBeNull();
    expect(center!.x).toBeCloseTo(300, 1);
    expect(center!.y).toBeCloseTo(400, 1);

    // 画面右上はワールド +X, -Y 方向になる
    const topRight = pickPreviewGroundPoint(cam, 600, 150, { left: 0, top: 0, width: 800, height: 600 });
    expect(topRight).not.toBeNull();
    expect(topRight!.x).toBeGreaterThan(300);
    expect(topRight!.y).toBeLessThan(400);

    // 地形高さがある場合はその高さの平面と交差する位置へ補正される
    const elevated = pickPreviewGroundPoint(cam, 400, 450, { left: 0, top: 0, width: 800, height: 600 }, () => 10);
    const flat = pickPreviewGroundPoint(cam, 400, 450, { left: 0, top: 0, width: 800, height: 600 });
    expect(elevated).not.toBeNull();
    expect(elevated!.y).toBeGreaterThan(flat!.y);
  });

  it('free モードでは左ドラッグで orbit（回転・チルト）、右ドラッグで pan（平行移動）し、resetFreeOrbit でホーム角度に戻る', () => {
    expect(resolveEditor3dDragMode(0, 'free')).toBe('orbit');
    expect(resolveEditor3dDragMode(2, 'free')).toBe('pan');
    expect(resolveEditor3dDragMode(0, 'aerial')).toBe('pan');
    expect(resolveEditor3dDragMode(2, 'classic')).toBe('pan');

    const rig = createEditorPreviewCameraRig(4 / 3, 'free');
    rig.orbitFree(Math.PI / 3, 0.25);
    expect(rig.getFreeOrbit().yawRad).not.toBe(0);
    rig.resetFreeOrbit();
    expect(rig.getFreeOrbit().yawRad).toBeCloseTo(0, 6);
    expect(rig.getFreeOrbit().tiltRad).toBeCloseTo(Math.atan(PREVIEW_FREE_TILT_RATIO), 6);

    // 画面上半分と下半分で左右ドラッグのヨー回転符号が切り替わり、下ドラッグでチルトが減る
    const topHalf = computeEditorOrbitDelta(10, 10, 100, 0, 600);
    const bottomHalf = computeEditorOrbitDelta(10, 10, 500, 0, 600);
    expect(topHalf.deltaYawRad).toBeGreaterThan(0);
    expect(bottomHalf.deltaYawRad).toBeLessThan(0);
    expect(topHalf.deltaTiltRad).toBeLessThan(0);
  });
});
