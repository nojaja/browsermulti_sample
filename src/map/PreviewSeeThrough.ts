import * as THREE from 'three';
import {
  applySeeThroughToGroup,
  computeCutoutRadiusPx,
  computePlayerScreenState,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  type SeeThroughUniforms,
  updateSeeThroughUniforms,
} from './SeeThroughShader';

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
  /** 毎フレームの更新 */
  update(
    camera: THREE.Camera,
    group: THREE.Object3D,
    target: PreviewTarget,
    res: { w: number; h: number },
    dt: number,
  ): void;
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
     * 毎フレームの更新（遮蔽判定は 0.1 秒ごと）
     * @param camera 描画カメラ
     * @param group ワールド
     * @param target 自機の位置
     * @param res 描画バッファの大きさ
     * @param res.w 幅 [px]
     * @param res.h 高さ [px]
     * @param dt 経過時間 [秒]
     */
    update(camera, group, target, res, dt) {
      head.set(target.x, target.z + PREVIEW_HEAD_HEIGHT, target.y);
      timer -= dt;
      if (timer <= 0) {
        timer = OCCLUSION_CHECK_INTERVAL_SEC;
        occluded = detectCameraOcclusion(camPos.setFromMatrixPosition(camera.matrixWorld), head, group);
      }
      const { screenU, screenV, fragZ } = computePlayerScreenState(camera, head);
      const radiusPx = computeCutoutRadiusPx(camera, head, res.w);
      updateSeeThroughUniforms(
        uniforms,
        { screenU, screenV, fragZ, resW: res.w, resH: res.h, radiusPx, occluded, headWorldY: head.y },
        dt,
      );
    },
    /** 透かしをすぐに消す */
    disable() {
      uniforms.uOccludedFactor.value = 0;
      timer = 0;
    },
  };
}
