import * as THREE from 'three';

export const TERRAIN_TEXTURE_KEYS = [
  'ground_base',
  'road_asphalt',
  'building_window_noon',
  'building_window_night',
  'road_crosswalk',
  'road_stop_line',
  'road_lane_center_dashed',
  'road_lane_edge',
  'road_corner_curb',
] as const;

export type TerrainTextureKey = (typeof TERRAIN_TEXTURE_KEYS)[number];

/**
 * 事前ビルド済み (npm run assets:build) の道路・交差点・地形テクスチャローダー。
 * 実行時に Canvas 2D でテクスチャを生成せず、/assets/terrain/*.png を読み込む。
 */
export class TerrainAssets {
  private textures = new Map<string, THREE.Texture>();
  private loadPromise: Promise<void> | null = null;
  ready = false;

  constructor(autoLoad = true) {
    for (const key of TERRAIN_TEXTURE_KEYS) {
      const tex = new THREE.Texture();
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      if (key === 'ground_base') {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
      }
      this.textures.set(key, tex);
    }

    if (autoLoad) {
      void this.loadAll();
    }
  }

  loadAll(): Promise<void> {
    if (this.loadPromise) return this.loadPromise;
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      return Promise.resolve();
    }

    this.loadPromise = Promise.all(
      TERRAIN_TEXTURE_KEYS.map(
        (key) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              const tex = this.textures.get(key);
              if (tex) {
                tex.image = img;
                tex.needsUpdate = true;
              }
              resolve();
            };
            img.onerror = () => resolve();
            img.src = `./assets/terrain/${key}.png`;
          })
      )
    ).then(() => {
      this.ready = true;
    });

    return this.loadPromise;
  }

  getTexture(key: TerrainTextureKey | string): THREE.Texture | undefined {
    return this.textures.get(key);
  }
}
