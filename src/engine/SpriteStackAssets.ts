import * as THREE from 'three';
import type { VehicleLights } from './VehicleLights';

export interface SpriteStackMetaEntry {
  path: string;
  category: string;
  sliceW: number;
  sliceH: number;
  sliceCount: number;
  /** 表示サイズの上書き [m]（assets_src/<cat>/<id>/<id>.json の display） */
  display?: { widthMeters?: number; lengthMeters?: number; heightMeters?: number };
  /** 破損差分 (<id>_damaged_slices.png) を生成した車両か */
  hasDamaged?: boolean;
  /** 車両の灯火位置（4面図と灯火マスク <id>_lights.png から求めた、描画枠に対する割合） */
  lights?: VehicleLights;
}

/**
 * 車両の差分テクスチャ一覧
 * 全車両の黒焦げ差分と、atlas メタで hasDamaged の車両の破損差分を返す。
 * 車種を追加しても読み込み対象の固定リストを直さずに済むよう、メタだけから決める。
 * @param assets atlas メタのアセット一覧
 * @returns 読み込むテクスチャのキーと URL（黒焦げ差分 → 破損差分の順）
 */
export function listVehicleVariantTextures(
  assets: Record<string, SpriteStackMetaEntry>,
): Array<{ key: string; url: string }> {
  const vehicles = Object.entries(assets).filter(([key, e]) => e.category === 'vehicle' && key.startsWith('vehicles/'));
  const ids = vehicles.map(([key]) => key.slice('vehicles/'.length));
  return [
    ...ids.map((id) => ({ key: `vehicles/${id}_burned`, url: `./assets/vehicles/${id}_burned_slices.png` })),
    ...vehicles
      .filter(([, e]) => e.hasDamaged)
      .map(([key]) => key.slice('vehicles/'.length))
      .map((id) => ({ key: `vehicles/${id}_damaged`, url: `./assets/vehicles/${id}_damaged_slices.png` })),
  ];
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

  /**
   * 全スプライトアセット読み込み
   *
   * アトラスメタ JSON を取得し、全スライスシートおよび車両の破損・焼損差分画像を並列ロードする。
   * 描画開始前にテクスチャをキャッシュし、実行時のフレームドロップを防ぐため。
   * @returns 全アセット読み込み完了時に解決する Promise
   */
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

        // 全車種の黒焦げ差分テクスチャと、破損差分を持つ車種の破損差分テクスチャを先行ロード
        for (const { key, url } of listVehicleVariantTextures(meta.assets)) {
          jobs.push(this.loadTextureEntry(key, url));
        }

        // 戦闘 VFX テクスチャアトラスをロード
        jobs.push(this.loadTextureEntry('vfx/combat_vfx_atlas', './assets/vfx/combat_vfx_atlas.png'));

        await Promise.all(jobs);
        this.ready = true;
      } catch {
        // テスト環境・オフライン時はフォールバックジオメトリを維持
      }
    })();

    return this.loadPromise;
  }

  /**
   * 単一テクスチャエントリー読み込み
   *
   * 指定 URL から画像を読み込み、NearestFilter 設定済みの THREE.Texture としてキャッシュする。
   * ボクセル風ピクセルアートのドット感を維持したまま安全に非同期ロードするため。
   * @param key アセット識別キー
   * @param url 画像ファイル URL
   * @returns 読み込み完了（エラー時含む）時に解決する Promise
   */
  private loadTextureEntry(key: string, url: string): Promise<void> {
    return new Promise((resolve) => {
      const img = new Image();
      /**
       * 画像ロード完了ハンドラ
       *
       * 読み込んだ画像から NearestFilter 設定のテクスチャを生成してキャッシュへ登録する。
       * キャラクタ合成用の元画像も同時に保持するため。
       */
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
      /**
       * 画像ロード失敗ハンドラ
       *
       * 欠損アセットがあっても全体のロード処理を中断せず完了させる。
       * フォールバック表示へ安全に切り替えられるようにするため。
       * @returns 解決済み Promise
       */
      img.onerror = () => resolve();
      img.src = url;
    });
  }

  /**
   * アセットメタ情報取得
   *
   * 指定キーに対応するスライスサイズ・層数などのメタデータを返す。
   * メッシュ生成時に正確なジオメトリ寸法を計算するため。
   * @param key アセット識別キー
   * @returns メタデータエントリー、未登録の場合は undefined
   */
  getMeta(key: string): SpriteStackMetaEntry | undefined {
    return this.meta?.assets[key];
  }

  /**
   * テクスチャ取得
   *
   * キャッシュ済みの THREE.Texture を返す。
   * レンダラーから毎回ロード処理を意識せず参照するため。
   * @param key アセット識別キー
   * @returns テクスチャ、未読み込みの場合は undefined
   */
  getTexture(key: string): THREE.Texture | undefined {
    return this.textures.get(key);
  }

  /**
   * キャラクター合成テクスチャ取得
   *
   * 人物素体(8層) + 歩行脚部(0..3層) + 武器腕部(4..5層) をオフスクリーン合成したスライスシートを返す。
   * 歩行アニメと武器持ち替えの組み合わせごとに事前アセットを用意するコストを削減するため。
   * @param baseKey ベース素体アセットキー
   * @param walkIndex 歩行フレームインデックス
   * @param weaponId 装備武器 ID
   * @returns 合成済みテクスチャ、未ロード時はフォールバックテクスチャまたは undefined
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
    const weaponPartKey =
      weaponId === 'fist' && walkIndex !== 0 ? `characters/weapon_fist_w${walkIndex}` : `characters/weapon_${weaponId}`;
    const weaponImg = this.images.get(weaponPartKey) ?? this.images.get(`characters/weapon_${weaponId}`);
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
