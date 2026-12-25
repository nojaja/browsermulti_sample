/**
 * 音量が 0 の間、音の枝を切り離して計算を止める（shadow_sfx_and_casual_controls §2.3）
 *
 * Web Audio は、音量が 0 でも出力につながっている限り、音源・フィルタの計算を続ける。
 */

/** 音量を 0 にしてから切り離すまでの時間 [s]（音量が十分に下がりきってから切る） */
const DETACH_DELAY_SEC = 0.8;

/**
 * 鳴らす必要があるときだけつなぐ接続
 */
export class GatedLink {
  private isAttached = false;
  private lastAudibleSec = 0;

  /**
   * @param source 音の枝の最後のノード
   * @param destination 出力先
   */
  constructor(
    private readonly source: AudioNode,
    private readonly destination: AudioNode,
  ) {}

  /**
   * 鳴らすならつなぎ、無音が続いたら切り離す
   * @param isAudible 音量が 0 より大きいか
   * @param now 現在時刻 [s]
   */
  update(isAudible: boolean, now: number): void {
    if (isAudible) {
      this.lastAudibleSec = now;
      if (!this.isAttached) this.source.connect(this.destination);
      this.isAttached = true;
    } else if (this.isAttached && now - this.lastAudibleSec > DETACH_DELAY_SEC) {
      this.source.disconnect(this.destination);
      this.isAttached = false;
    }
  }
}
