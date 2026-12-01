import type * as THREE from 'three';
import { type PreviewCameraMode, PreviewCameraRig } from '../src/engine/PreviewCameraRig';

/** エディタ 3D 簡易プレビューの自由俯瞰初期高度（メートル） */
const EDITOR_FREE_HEIGHT = 260;
/** エディタ 3D 簡易プレビューの自由俯瞰最小高度（メートル） */
const EDITOR_MIN_FREE_HEIGHT = 60;
/** エディタ 3D 簡易プレビューの自由俯瞰最大高度（メートル） */
const EDITOR_MAX_FREE_HEIGHT = 800;

/**
 * エディタ 3D 簡易プレビュー用カメラリグ生成
 *
 * 実ゲームプレビューと共通の PreviewCameraRig を、従来の簡易プレビューの高度設定（初期 260m・60〜800m）で生成する。
 * 実ゲームプレビューと同じカメラモード切替をエディタ内でも提供するため。
 * @param aspect ビューポートのアスペクト比
 * @param mode 初期カメラモード
 * @returns カメラリグ
 */
export function createEditorPreviewCameraRig(aspect: number, mode: PreviewCameraMode = 'free'): PreviewCameraRig {
  return new PreviewCameraRig(aspect, mode, {
    freeHeight: EDITOR_FREE_HEIGHT,
    minFreeHeight: EDITOR_MIN_FREE_HEIGHT,
    maxFreeHeight: EDITOR_MAX_FREE_HEIGHT,
  });
}

/**
 * エディタ 3D 簡易プレビューのカメラ姿勢即時反映
 *
 * 2D 編集と共有するエディタの注視点とビューポートサイズをリグへ反映し、補間を即時収束させたカメラを返す。
 * エディタは常時描画ループを持たずオンデマンド描画のため。
 * @param rig エディタ用カメラリグ
 * @param camX 注視点ワールド X 座標
 * @param camY 注視点ワールド Y 座標
 * @param width ビューポート幅（ピクセル）
 * @param height ビューポート高さ（ピクセル）
 * @returns 描画に使用するカメラ
 */
export function renderEditorPreviewCamera(
  rig: PreviewCameraRig,
  camX: number,
  camY: number,
  width: number,
  height: number,
): THREE.PerspectiveCamera {
  rig.resize(width, height);
  rig.focusOn(camX, camY);
  rig.settle();
  return rig.getCamera();
}
