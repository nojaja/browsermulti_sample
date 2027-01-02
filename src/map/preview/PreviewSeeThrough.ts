import * as THREE from 'three';
import { applySeeThroughToActors } from '../scene/ActorSeeThrough';
import {
  applySeeThroughToGroup,
  computeSeeThroughView,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  type SeeThroughUniforms,
  updateSeeThroughUniforms,
} from '../shaders/SeeThroughShader';

/**
 * 実ゲームプレビューの See-Through（X-Ray）
 * ゲーム本体（GameApp.updateCameraAndSeeThrough / updateV3SeeThrough）と同じ手順で、注視点を自機とみなして
 * カメラ → 自機の遮蔽を判定し、自機の周りの遮蔽物を Bayer ディザで抜く。撮影でも本体と同じ見え方を確かめるため。
 */

/** 自機の判定点の地面からの高さ [m]（本体と同じ） */
export const PREVIEW_HEAD_HEIGHT = 0.8;
/** 遮蔽判定の間隔 [秒]（本体と同じ） */
const OCCLUSION_CHECK_INTERVAL_SEC = 0.1;

/** 自機の位置（ワールド X・Y と地面の高さ Z） */
export interface PreviewTarget {
  x: number;
  y: number;
  z: number;
}

/** プレビューの See-Through */
export interface PreviewSeeThrough {
  /** 共有ユニフォーム */
  readonly uniforms: SeeThroughUniforms;
  /** ワールドの全メッシュへ透かしシェーダを付ける（シーンを組み直すたびに呼ぶ） */
  attach(group: THREE.Object3D): void;
  /** 動く物（車・人物・エフェクト）へ透かしシェーダを付ける（増えるので描画の直前に毎回呼ぶ） */
  attachActors(group: THREE.Object3D): void;
  /** 毎フレームの更新 */
  update(camera: THREE.Camera, group: THREE.Object3D, target: PreviewTarget, dt: number): void;
  /** 透かしをすぐに消す（自由俯瞰のカメラ。次の update で遮蔽を調べ直す） */
  disable(): void;
}

/**
 * プレビューの See-Through を作る
 * @returns See-Through
 */
export function createPreviewSeeThrough(): PreviewSeeThrough {
  const uniforms = createSeeThroughUniforms();
  const head = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  let timer = 0;
  let occluded: boolean;
  return {
    uniforms,
    /**
     * ワールドの全メッシュへ透かしシェーダを付ける
     * @param group ワールド
     */
    attach(group) {
      applySeeThroughToGroup(group, uniforms);
    },
    /**
     * 動く物へ透かしシェーダを付ける
     * @param group 車・人物・エフェクトのグループ
     */
    attachActors(group) {
      applySeeThroughToActors(group, uniforms);
    },
    /**
     * 毎フレームの更新（遮蔽判定は 0.1 秒ごと）
     * @param camera 描画カメラ
     * @param group ワールド
     * @param target 自機の位置
     * @param dt 経過時間 [秒]
     */
    update(camera, group, target, dt) {
      head.set(target.x, target.z + PREVIEW_HEAD_HEIGHT, target.y);
      timer -= dt;
      if (timer <= 0) {
        timer = OCCLUSION_CHECK_INTERVAL_SEC;
        occluded = detectCameraOcclusion(camPos.setFromMatrixPosition(camera.matrixWorld), head, group);
      }
      updateSeeThroughUniforms(uniforms, { ...computeSeeThroughView(camera, head), occluded }, dt);
    },
    /** 透かしをすぐに消す */
    disable() {
      uniforms.uOccludedFactor.value = 0;
      uniforms.uNearCutMeters.value = 0;
      timer = 0;
    },
  };
}
