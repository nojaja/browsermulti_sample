/** 再生中のループ 1 本分のノード */
export interface LoopHandle {
  key: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter?: BiquadFilterNode;
  panner?: StereoPannerNode;
}

/**
 * ループハンドル停止・解放
 *
 * LoopHandle に紐づく音源・フィルタ・パンナー・ゲインノードを安全に停止および切断する。
 * チャンネル停止時の例外処理とノード解放を一元化するため。
 * @feature audio
 * @test audio_engine_playback
 * @param handle 停止対象のループハンドル
 */
export function stopLoopHandle(handle: LoopHandle | null): void {
  if (!handle) return;
  try {
    handle.source.stop();
    handle.source.disconnect();
    handle.filter?.disconnect();
    handle.panner?.disconnect();
    handle.gain.disconnect();
  } catch {
    // ignore
  }
}
