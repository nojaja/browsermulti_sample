import * as THREE from 'three';

export interface SpriteStackMetaEntry {
  path: string;
  category: string;
  sliceW: number;
  sliceH: number;
  sliceCount: number;
}

export interface SpriteStackAtlasMeta {
  palette: string;
  projection: string;
  squashWorld: number;
  squashUiBake: number;
  assets: Record<string, SpriteStackMetaEntry>;
}

/**
 * 生成済み Sprite Stacking スライスシートの非同期ローダー & パーツ合成キャッシュ
 */
export class SpriteStackAssets {
  private meta: SpriteStackAtlasMeta | null = null;
  private textures = new Map<string, THREE.Texture>();
  private images = new Map<string, HTMLImageElement>();
  private composedCharTextures = new Map<string, THREE.Texture>();
  private loadPromise: Promise<void> | null = null;
  ready = false;

  loadAll(): Promise<void> {
    if (this.loadPromise) return this.loadPromise;
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      return Promise.resolve();
    }

    this.loadPromise = (async () => {
      try {
        const res = await fetch('./assets/assets_atlas_meta.json');
        if (!res.ok) return;
        const meta = (await res.json()) as SpriteStackAtlasMeta;
        this.meta = meta;

        const jobs: Promise<void>[] = [];
        for (const [key, entry] of Object.entries(meta.assets)) {
          jobs.push(this.loadTextureEntry(key, `./${entry.path}`));
        }

        // 全車種の黒焦げ差分テクスチャと破損差分テクスチャを先行ロード
        for (const [key, entry] of Object.entries(meta.assets)) {
          if (entry.category === 'vehicle' && key.startsWith('vehicles/')) {
            const vehId = key.slice('vehicles/'.length);
            jobs.push(
              this.loadTextureEntry(`vehicles/${vehId}_burned`, `./assets/vehicles/${vehId}_burned_slices.png`)
            );
          }
        }
        for (const dmgId of ['sedan', 'sports', 'police', 'truck']) {
          const base = meta.assets[`vehicles/${dmgId}`];
          if (base) {
            jobs.push(
              this.loadTextureEntry(`vehicles/${dmgId}_damaged`, `./assets/vehicles/${dmgId}_damaged_slices.png`)
            );
          }
        }

        await Promise.all(jobs);
        this.ready = true;
      } catch {
        // テスト環境・オフライン時はフォールバックジオメトリを維持
      }
    })();

    return this.loadPromise;
  }

  private loadTextureEntry(key: string, url: string): Promise<void> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const tex = new THREE.Texture(img);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        this.images.set(key, img);
        this.textures.set(key, tex);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = url;
    });
  }

  getMeta(key: string): SpriteStackMetaEntry | undefined {
    return this.meta?.assets[key];
  }

  getTexture(key: string): THREE.Texture | undefined {
    return this.textures.get(key);
  }

  /**
   * 人物素体(8層) + 歩行脚部(0..3層) + 武器腕部(4..5層) をオフスクリーン合成したスライスシートを返す
   */
  getComposedCharacterTexture(baseKey: string, walkIndex: number, weaponId: string): THREE.Texture | undefined {
    const cacheKey = `${baseKey}|w${walkIndex}|${weaponId}`;
    const cached = this.composedCharTextures.get(cacheKey);
    if (cached) return cached;

    const baseImg = this.images.get(baseKey);
    const meta = this.getMeta(baseKey);
    if (!baseImg || !meta || typeof document === 'undefined') {
      return this.textures.get(baseKey);
    }

    const canvas = document.createElement('canvas');
    canvas.width = meta.sliceW * meta.sliceCount;
    canvas.height = meta.sliceH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return this.textures.get(baseKey);
    ctx.imageSmoothingEnabled = false;

    // ベース素体 (8層)
    ctx.drawImage(baseImg, 0, 0);

    // 脚部差分 (z=0..3) 上書き
    const walkImg = this.images.get(`characters/walk_${walkIndex}`);
    if (walkImg && walkIndex !== 0) {
      ctx.clearRect(0, 0, meta.sliceW * 4, meta.sliceH);
      ctx.drawImage(walkImg, 0, 0);
    }

    // 腕・武器差分 (z=4..5) 合成
    const weaponImg = this.images.get(`characters/weapon_${weaponId}`);
    if (weaponImg) {
      ctx.drawImage(weaponImg, meta.sliceW * 4, 0);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.composedCharTextures.set(cacheKey, tex);
    return tex;
  }
}
