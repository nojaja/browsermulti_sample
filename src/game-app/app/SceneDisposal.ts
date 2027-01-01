import type * as THREE from 'three';
import { releaseGpuGeometry } from '../../map/V3SceneBuilder';
import type { ChunkRenderer } from '../engine/world/ChunkRenderer';
/** シーン側の、破棄して null に戻す項目 */
const DISPOSABLE_KEYS = [
  'spriteRenderer',
  'crowRenderer',
  'pigeonRenderer',
  'knockableRenderer',
  'vehicleLightPools',
  'searchlight',
  'envRenderTarget',
] as const;

/** 試合終了時に破棄する、シーンの描画リソースと参照。 */
export interface SceneResourceHolder {
  spriteRenderer: { dispose(): void } | null;
  crowRenderer?: { dispose(): void } | null;
  pigeonRenderer?: { dispose(): void } | null;
  knockableRenderer?: { dispose(): void } | null;
  vehicleLightPools?: { dispose(): void } | null;
  searchlight?: { dispose(): void } | null;
  envRenderTarget?: { dispose(): void } | null;
  scene: THREE.Scene | null;
  v3WorldGroup: THREE.Group | null;
  chunkRenderer: ChunkRenderer | null;
}

/** 試合終了時に破棄する、画面側の描画リソース。 */
export interface ScreenResourceHolder {
  renderer: { dispose(): void; forceContextLoss?(): void } | null;
  postFx?: { dispose(): void } | null;
}

/**
 * 保持中の Three.js リソース（SpriteStackRenderer・シーンの頂点データ・WebGLRenderer）を解放し参照をクリアする
 * 使い回すマテリアルが前の試合の描画コンテキストを参照し続けるため、コンテキストごと明示して手放す
 * （手放さないと、試合を重ねるたびに前の試合の頂点データとテクスチャが GPU に残り、スマホのメモリ上限を超える）。
 * @param target シーンの描画リソースの保持者
 * @param screen 画面側の描画リソースの保持者（WebGLRenderer は最後に破棄する）
 */
export function disposeThreeResources(target: SceneResourceHolder, screen: ScreenResourceHolder): void {
  const { renderer } = screen;
  if (target.scene) releaseGpuGeometry(target.scene);
  for (const key of DISPOSABLE_KEYS) {
    target[key]?.dispose();
    target[key] = null;
  }
  screen.postFx?.dispose();
  screen.postFx = null;
  renderer?.dispose();
  screen.renderer = null;
  renderer?.forceContextLoss?.();
  target.scene = null;
  target.v3WorldGroup = null;
  target.chunkRenderer = null;
}
