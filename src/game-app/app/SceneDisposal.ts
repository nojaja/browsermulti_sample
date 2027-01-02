import * as THREE from 'three';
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
  /** 信号の灯火（シーンのメッシュを参照しているので、一緒に手放す） */
  signalLights?: unknown;
}

/** 試合終了時に破棄する、画面側の描画リソース。 */
export interface ScreenResourceHolder {
  renderer: {
    dispose(): void;
    forceContextLoss?(): void;
    /** 描画器がマテリアルごとに持つ情報（差し込んだユニフォームを含む） */
    properties?: { get(material: unknown): unknown };
  } | null;
  postFx?: { dispose(): void } | null;
}

/**
 * 値の一覧からテクスチャだけを集める（テクスチャの配列のユニフォームは中身も調べる）
 * @param values 調べる値
 * @param out 集める先
 */
function collectTextures(values: Iterable<unknown>, out: Set<THREE.Texture>): void {
  for (const value of [...values].flat()) if (value instanceof THREE.Texture) out.add(value);
}

/**
 * シーンで使っているマテリアルとテクスチャを GPU から解放する
 * 描画器は使ったマテリアルとテクスチャに破棄の通知先を登録する。モジュール全体で使い回すものにこの登録が残ると、
 * 前の試合の描画器とキャンバスが丸ごとメモリに残り続ける。CPU 側の内容は残るので、次の試合でそのまま使える。
 * @param root 解放対象
 * @param properties 描画器がマテリアルごとに持つ情報（onBeforeCompile で差し込んだテクスチャを調べるため）
 */
function releaseGpuMaterials(
  root: THREE.Object3D,
  properties: NonNullable<ScreenResourceHolder['renderer']>['properties'],
): void {
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    const { material } = obj as Partial<THREE.Mesh>;
    for (const m of Array.isArray(material) ? material : [material]) if (m) materials.add(m);
  });
  const textures = new Set<THREE.Texture>();
  for (const material of materials) {
    const compiled = properties?.get(material) as { uniforms?: Record<string, THREE.IUniform> } | undefined;
    collectTextures(Object.values(material), textures);
    collectTextures(
      Object.values(compiled?.uniforms ?? {}).map((u) => u?.value),
      textures,
    );
  }
  for (const resource of [...textures, ...materials]) resource.dispose();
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
  if (target.scene) {
    releaseGpuGeometry(target.scene);
    releaseGpuMaterials(target.scene, renderer?.properties);
  }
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
  target.signalLights = null;
}
