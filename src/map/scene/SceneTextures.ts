/**
 * シーン全体で共有するテクスチャの読み込み
 */
import * as THREE from 'three';
import type { BuildingAtlasMeta } from '../geometry/ProceduralMeshBuilder';
import { setWindowMaskTexture } from '../shaders/WindowGlowShader';

const sharedTextureLoader = new THREE.TextureLoader();

let cachedBuildingAtlasPromise: Promise<{ meta: BuildingAtlasMeta | null; tex: THREE.Texture | null }> | null = null;

let cachedGrassShellTex: THREE.Texture | null = null;

let cachedPlazaTex: THREE.Texture | null = null;

/**
 * ピクセルアート調テクスチャのフィルタと色空間を設定する
 * @param tex 対象テクスチャ
 * @returns 設定済みテクスチャ
 */
function configurePixelTexture(tex: THREE.Texture): THREE.Texture {
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 4面図建物アトラス (building_atlas.png + building_atlas_meta.json) を読み込んでキャッシュする
 * @returns メタデータとテクスチャ（取得不可時は null）
 */
export function loadBuildingAtlas(): Promise<{ meta: BuildingAtlasMeta | null; tex: THREE.Texture | null }> {
  if (!cachedBuildingAtlasPromise) {
    cachedBuildingAtlasPromise = (async () => {
      try {
        // fetch の無い環境では呼び出しが例外になり、下の catch で「アトラス無し」になる
        const res = await fetch('./assets/buildings/building_atlas_meta.json');
        if (!res.ok) return { meta: null, tex: null };
        const meta = (await res.json()) as BuildingAtlasMeta;
        const tex = configurePixelTexture(sharedTextureLoader.load('./assets/buildings/building_atlas.png'));
        // 夜の窓の発光の位置（アトラスと同じ並び。visual_update_daytime_tokyo.md §10.2）
        if (meta.windowMask) {
          setWindowMaskTexture(
            configurePixelTexture(sharedTextureLoader.load(`./assets/buildings/${meta.windowMask}`)),
          );
        }
        return { meta, tex };
      } catch {
        return { meta: null, tex: null };
      }
    })();
  }
  return cachedBuildingAtlasPromise;
}

/**
 * 草シェル断面テクスチャ (grass_shells.png) を取得する
 * @returns テクスチャ（ブラウザ外では null）
 */
export function getGrassShellTexture(): THREE.Texture | null {
  if (typeof Image === 'undefined') return null;
  if (!cachedGrassShellTex) {
    cachedGrassShellTex = configurePixelTexture(sharedTextureLoader.load('./assets/terrain/grass_shells.png'));
  }
  return cachedGrassShellTex;
}

/**
 * 駅前広場タイル舗装テクスチャ (plaza_pavement.png) を取得する
 * @returns テクスチャ（ブラウザ外では null）
 */
export function getPlazaTexture(): THREE.Texture | null {
  if (typeof Image === 'undefined') return null;
  if (!cachedPlazaTex) {
    cachedPlazaTex = configurePixelTexture(sharedTextureLoader.load('./assets/terrain/plaza_pavement.png'));
    cachedPlazaTex.wrapS = THREE.RepeatWrapping;
    cachedPlazaTex.wrapT = THREE.RepeatWrapping;
  }
  return cachedPlazaTex;
}
