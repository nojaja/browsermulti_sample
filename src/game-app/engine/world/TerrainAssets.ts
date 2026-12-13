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

  /**
   * 地形アセット初期化
   *
   * 全地形キーに対応する空の THREE.Texture を生成し、必要に応じて非同期読み込みを開始する。
   * テクスチャ読み込み完了前でもマテリアル参照を安全に維持するため。
   * @param autoLoad コンストラクタで自動的に画像読み込みを開始するか
   */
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

  /**
   * 全地形テクスチャ読み込み
   *
   * 事前ビルド済み PNG 画像を非同期で読み込み、各 THREE.Texture へ割り当てる。
   * 重複リクエストを防ぎつつ全テクスチャのロード完了を待機可能にするため。
   * @returns 読み込み完了時に解決する Promise
   */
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
            /**
             * 画像読み込み完了ハンドラ
             *
             * 読み込んだ画像を対応するテクスチャへ設定し更新フラグを立てる。
             * 非同期ロード完了を Three.js へ通知するため。
             */
            img.onload = () => {
              const tex = this.textures.get(key);
              if (tex) {
                tex.image = img;
                tex.needsUpdate = true;
              }
              resolve();
            };
            /**
             * 画像読み込み失敗ハンドラ
             *
             * 読み込みエラー時にも Promise を解決して全体の初期化停止を防ぐ。
             * 一部アセット欠損時でも描画ループを継続可能にするため。
             * @returns 解決済み Promise
             */
            img.onerror = () => resolve();
            img.src = `./assets/terrain/${key}.png`;
          }),
      ),
    ).then(() => {
      this.ready = true;
    });

    return this.loadPromise;
  }

  /**
   * 地形テクスチャ取得
   *
   * 指定キーに対応する THREE.Texture インスタンスを返す。
   * チャンクレンダラーからキャッシュ済みテクスチャを高速に参照するため。
   * @param key 地形テクスチャキー
   * @returns 対応するテクスチャ、未登録の場合は undefined
   */
  getTexture(key: TerrainTextureKey | string): THREE.Texture | undefined {
    return this.textures.get(key);
  }
}
