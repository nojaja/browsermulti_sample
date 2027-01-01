import type * as THREE from 'three';
import { releaseGpuGeometry } from '../../map/V3SceneBuilder';
import type { ChunkRenderer } from '../engine/world/ChunkRenderer';
/** 破棄して null に戻す項目（WebGLRenderer は最後） */
const DISPOSABLE_KEYS = [
  'spriteRenderer',
  'crowRenderer',
  'pigeonRenderer',
  'knockableRenderer',
  'vehicleLightPools',
  'searchlight',
  'envRenderTarget',
  'postFx',
  'renderer',
] as const;

/** 試合終了時に破棄する描画リソースと参照。 */
export interface ThreeResourceHolder {
  spriteRenderer: { dispose(): void } | null;
  crowRenderer?: { dispose(): void } | null;
  pigeonRenderer?: { dispose(): void } | null;
  knockableRenderer?: { dispose(): void } | null;
  vehicleLightPools?: { dispose(): void } | null;
  searchlight?: { dispose(): void } | null;
  renderer: { dispose(): void; forceContextLoss?(): void } | null;
  envRenderTarget?: { dispose(): void } | null;
  postFx?: { dispose(): void } | null;
  scene: THREE.Scene | null;
  v3WorldGroup: THREE.Group | null;
  chunkRenderer: ChunkRenderer | null;
}

/**
 * 保持中の Three.js リソース（SpriteStackRenderer・シーンの頂点データ・WebGLRenderer）を解放し参照をクリアする
 * 使い回すマテリアルが前の試合の描画コンテキストを参照し続けるため、コンテキストごと明示して手放す
 * （手放さないと、試合を重ねるたびに前の試合の頂点データとテクスチャが GPU に残り、スマホのメモリ上限を超える）。
 * @param target 解放対象のリソース保持オブジェクト
 */
export function disposeThreeResources(target: ThreeResourceHolder): void {
  const { renderer } = target;
  if (target.scene) releaseGpuGeometry(target.scene);
  for (const key of DISPOSABLE_KEYS) {
    target[key]?.dispose();
    target[key] = null;
  }
  renderer?.forceContextLoss?.();
  target.scene = null;
  target.v3WorldGroup = null;
  target.chunkRenderer = null;
}
