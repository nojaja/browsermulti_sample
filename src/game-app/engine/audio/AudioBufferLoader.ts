import { AUDIO_ASSET_PATHS, isBgmKey } from './audioConfig';

/** 音源の取得とデコードをまとめ、同じ音源への並行要求を共有する。 */
export class AudioBufferLoader {
  readonly buffers = new Map<string, AudioBuffer>();
  readonly rawAudioCache = new Map<string, ArrayBuffer>();
  /** 読み込み中の音源（同じ音源を二重にデコードしないため） */
  private readonly inflightLoads = new Map<string, Promise<boolean>>();
  /**
   * 音源の生バイト列を事前フェッチしてメモリキャッシュする
   * @param key 音声アセットキー
   * @returns 取得した ArrayBuffer（失敗時は null）
   */
  async prefetchRawBuffer(key: string): Promise<ArrayBuffer | null> {
    const cached = this.rawAudioCache.get(key);
    if (cached) return cached;
    const urlOrUrls = AUDIO_ASSET_PATHS[key];
    if (!urlOrUrls) return null;
    const candidates = Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls];
    for (const url of candidates) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const arr = await res.arrayBuffer();
        this.rawAudioCache.set(key, arr);
        return arr;
      } catch {
        // 次の候補フォーマットを試行（fetch の無い環境もここで失敗扱いになる）
      }
    }
    return null;
  }

  /**
   * 音源 1 件の取得・デコード
   * 候補 URL を順に試し、最初に成功したものをバッファへキャッシュする。
   * @param key 音声アセットキー
   * @param ctx 初期化済みの音声環境（初期化前は null）
   * @returns 読み込めたら true
   */
  loadBuffer(key: string, ctx: AudioContext | null): Promise<boolean> {
    if (this.buffers.has(key)) return Promise.resolve(true);
    if (!ctx || !AUDIO_ASSET_PATHS[key]) return Promise.resolve(false);
    const load = this.inflightLoads.get(key) ?? this.fetchAndDecode(key, ctx);
    this.inflightLoads.set(key, load);
    return load;
  }

  /**
   * 音源 1 件を取得してデコードし、バッファへ入れる（loadBuffer から、読み込み中でないときだけ呼ぶ）
   * 圧縮された元データは、手放して読み直すことのある曲（bgm/*）の分だけ残す。
   * @param key 音声アセットキー
   * @param ctx デコードに使う AudioContext
   * @returns 読み込めたら true
   */
  private async fetchAndDecode(key: string, ctx: AudioContext): Promise<boolean> {
    try {
      const raw = await this.prefetchRawBuffer(key);
      if (!raw) return false;
      const rawForDecode = typeof raw.slice === 'function' ? raw.slice(0) : raw;
      this.buffers.set(key, await ctx.decodeAudioData(rawForDecode));
      if (!isBgmKey(key)) this.rawAudioCache.delete(key);
      return true;
    } catch {
      return false;
    } finally {
      this.inflightLoads.delete(key);
    }
  }
}
