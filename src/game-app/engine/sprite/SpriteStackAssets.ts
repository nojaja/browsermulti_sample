import * as THREE from 'three';
import type { VehicleLights } from '../lighting/VehicleLights';

export interface SpriteStackMetaEntry {
  path: string;
  category: string;
  sliceW: number;
  sliceH: number;
  sliceCount: number;
  /** 表示サイズの上書き [m]（assets_src/<cat>/<id>/<id>.json の display） */
  display?: { widthMeters?: number; lengthMeters?: number; heightMeters?: number };
  /** 車両の灯火位置（4面図と灯火マスク <id>_lights.png から求めた、描画枠に対する割合） */
  lights?: VehicleLights;
  /** カラーパレットの列数（元の色を含む。パレットの無いスプライトは省略） */
  paletteColumns?: number;
  /** 色違いの人物で、共通の歩行の脚を塗り替える色（`#rrggbb` → `#rrggbb`） */
  partColors?: Record<string, string>;
}

/**
 * 画素列の色を対応表に従って置き換える（対応表に無い色と透明画素はそのまま）
 * @param data RGBA の画素列（直接書き換える）
 * @param colors 元の色 → 置き換え後の色（`#rrggbb`）
 */
export function recolorPixels(data: Uint8ClampedArray, colors: Record<string, string>): void {
  const table = new Map(
    Object.entries(colors).map(([from, to]) => [parseInt(from.slice(1), 16), parseInt(to.slice(1), 16)]),
  );
  for (let i = 0; i < data.length; i += 4) {
    const next = data[i + 3] > 0 ? table.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) : undefined;
    if (next === undefined) continue;
    data[i] = next >> 16;
    data[i + 1] = (next >> 8) & 0xff;
    data[i + 2] = next & 0xff;
  }
}

/**
 * 車両の差分テクスチャ一覧
 * 全車両の黒焦げ差分を返す（破損差分は廃止し、凹みシェーダで表す。visual_update_daytime_tokyo.md §8.4）。
 * 車種を追加しても読み込み対象の固定リストを直さずに済むよう、メタだけから決める。
 * @param assets atlas メタのアセット一覧
 * @returns 読み込むテクスチャのキーと URL
 */
export function listVehicleVariantTextures(
  assets: Record<string, SpriteStackMetaEntry>,
): Array<{ key: string; url: string }> {
  const vehicles = Object.entries(assets).filter(
    ([key, e]) =>
      (e.category === 'vehicle' || e.category === 'vehicle_variant' || e.category === 'vehicle_part') &&
      key.startsWith('vehicles/'),
  );
  const ids = vehicles.map(([key]) => key.slice('vehicles/'.length));
  return ids.map((id) => ({ key: `vehicles/${id}_burned`, url: `./assets/vehicles/${id}_burned_slices.png` }));
}

export interface SpriteStackAtlasMeta {
  palette: string;
  projection: string;
  squashWorld: number;
  squashUiBake: number;
  assets: Record<string, SpriteStackMetaEntry>;
}

/**
 * 画像 URL に付ける版のクエリ。画像の内容が変わったときだけ変わるので、同じ版の画像はブラウザのキャッシュから読める
 * @returns `?v=<版>`（版が分からなければ空文字）
 */
function versionQuery(): string {
  const version = typeof __SPRITE_ASSET_VERSION__ === 'string' ? __SPRITE_ASSET_VERSION__ : '';
  return version ? `?v=${version}` : '';
}

/**
 * 生成済み Sprite Stacking スライスシートの非同期ローダー & パーツ合成キャッシュ
 * 画像と合成済みの絵は試合をまたいで使い回せる。試合の終わりには releaseGpu で GPU 側だけを手放す。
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
   * 読めないものが残ったときは、次の呼び出し（次の試合）で足りない分だけを読み直す。
   * @returns 全アセット読み込み完了時に解決する Promise
   */
  loadAll(): Promise<void> {
    if (this.loadPromise) return this.loadPromise;
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      return Promise.resolve();
    }

    this.loadPromise = (async () => {
      try {
        const res = await fetch('./assets/assets_atlas_meta.json', { cache: 'no-cache' });
        if (!res.ok) {
          this.loadPromise = null;
          return;
        }
        const meta = (await res.json()) as SpriteStackAtlasMeta;
        this.meta = meta;

        const query = versionQuery();
        const sources = [
          ...Object.entries(meta.assets).map(([key, entry]) => ({ key, url: `./${entry.path}` })),
          // 全車種の黒焦げ差分テクスチャを先行ロード
          ...listVehicleVariantTextures(meta.assets),
          // 戦闘 VFX テクスチャアトラス
          { key: 'vfx/combat_vfx_atlas', url: './assets/vfx/combat_vfx_atlas.png' },
        ];
        const queue = sources
          .filter(({ key }) => !this.textures.has(key))
          .map(
            ({ key, url }) =>
              () =>
                this.loadTextureEntry(key, url + query),
          );

        // CDN への同時大量リクエストによる 503 を防ぐため並列数を制限して読み込む
        const concurrency = 6;
        let cursor = 0;
        const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
          while (cursor < queue.length) {
            const idx = cursor++;
            await queue[idx]();
          }
        });
        await Promise.all(workers);
        this.ready = true;
        if (sources.some(({ key }) => !this.textures.has(key))) this.loadPromise = null;
      } catch {
        this.loadPromise = null;
        // テスト環境・オフライン時はフォールバックジオメトリを維持
      }
    })();

    return this.loadPromise;
  }

  /**
   * 単一テクスチャエントリー読み込み
   *
   * 指定 URL から画像を読み込み、NearestFilter 設定済みの THREE.Texture としてキャッシュする。
   * 一時的なネットワーク/503 エラーに備えて 1 回だけリトライし、それでも失敗した場合はフォールバックへ進む。
   * @param key アセット識別キー
   * @param url 画像ファイル URL
   * @param retriesLeft 残りリトライ回数
   * @returns 読み込み完了（エラー時含む）時に解決する Promise
   */
  private loadTextureEntry(key: string, url: string, retriesLeft = 1): Promise<void> {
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
       * リトライ可能なら短い待機後に再試行し、上限到達時も全体のロード処理を中断せず完了させる。
       */
      img.onerror = () => {
        if (retriesLeft > 0) {
          setTimeout(() => {
            void this.loadTextureEntry(key, url, retriesLeft - 1).then(resolve);
          }, 150);
          return;
        }
        resolve();
      };
      img.src = url;
    });
  }

  /**
   * GPU に送ったテクスチャを手放す（読み込んだ画像と合成済みの絵は残し、次の試合の描画器へ送り直す）
   * 手放さないと、テクスチャの破棄リスナー経由で前の試合の描画器がメモリに残り続ける。
   */
  releaseGpu(): void {
    for (const tex of [...this.textures.values(), ...this.composedCharTextures.values()]) tex.dispose();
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
   * 色違いのアセットキーを選ぶ
   *
   * カラーパレットの列を均等に割り当て、元の色（左端の列）なら元のキー、それ以外は `<key>_c<列>` を返す。
   * @param key 元のアセット識別キー
   * @param unit 色を選ぶ値（0 以上 1 未満）
   * @returns 色違いのキー（パレットが無い・テクスチャが読めていない場合は元のキー）
   */
  resolvePaletteKey(key: string, unit: number): string {
    const column = Math.floor(unit * (this.getMeta(key)?.paletteColumns ?? 1));
    const variantKey = `${key}_c${column}`;
    return column > 0 && this.getTexture(variantKey) && this.getMeta(variantKey) ? variantKey : key;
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

    // ベース素体
    ctx.drawImage(baseImg, 0, 0);
    this.compositeWalkLegs(ctx, meta, walkIndex);

    // 腕・武器差分の合成（胴体開始層 = 下半分直上へ配置）
    const weaponStartSlice = Math.floor(meta.sliceCount / 2);
    const weaponPartKey =
      weaponId === 'fist' && walkIndex !== 0 ? `characters/weapon_fist_w${walkIndex}` : `characters/weapon_${weaponId}`;
    const weaponImg = this.images.get(weaponPartKey) ?? this.images.get(`characters/weapon_${weaponId}`);
    if (weaponImg) {
      ctx.drawImage(weaponImg, meta.sliceW * weaponStartSlice, 0);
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

  /**
   * 歩行脚部差分を素体スライスシートの下層へ上書き合成する。
   * @param ctx オフスクリーンキャンバス描画コンテキスト
   * @param meta ベース素体メタ情報
   * @param walkIndex 歩行フレームインデックス
   */
  private compositeWalkLegs(ctx: CanvasRenderingContext2D, meta: SpriteStackMetaEntry, walkIndex: number): void {
    if (walkIndex === 0) return;
    const walkKey = `characters/walk_${walkIndex}`;
    const walkImg = this.images.get(walkKey);
    if (!walkImg) return;
    const walkMeta = this.getMeta(walkKey);
    const walkSlices =
      walkMeta && walkMeta.sliceCount < meta.sliceCount ? walkMeta.sliceCount : Math.floor(meta.sliceCount / 2);
    const walkWidth = meta.sliceW * walkSlices;
    ctx.clearRect(0, 0, walkWidth, meta.sliceH);
    ctx.drawImage(walkImg, 0, 0);
    if (meta.partColors) {
      const legs = ctx.getImageData(0, 0, walkWidth, meta.sliceH);
      recolorPixels(legs.data, meta.partColors);
      ctx.putImageData(legs, 0, 0);
    }
  }
}
