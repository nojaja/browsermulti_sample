import { describe, expect, it, vi } from 'vitest';
import {
  computePedestrianSignalGain,
  KOITO_1015_DEFAULT_PARAMS,
  PedestrianSignalScheduler,
  type PedestrianSignalSink,
} from '../../../../../src/game-app/engine/audio/PedestrianSignalAudio';

/**
 * 発音・遮断を記録するテスト用シンクを生成する
 * @returns 記録配列・モック関数・シンク本体
 */
function createRecordingSink() {
  const emitted: Array<{ token: string; side: string; gain: number }> = [];
  const emergencyMute = vi.fn();
  const sink: PedestrianSignalSink = {
    /**
     * 発音を記録する
     * @param token トークン
     * @param side スピーカー側
     * @param gain 音量
     */
    triggerToken(token, side, gain) {
      emitted.push({ token, side, gain });
    },
    emergencyMute,
  };
  return { emitted, emergencyMute, sink };
}

describe('コイト1015号 歩行者信号 異種鳴き交わしスケジューラ', () => {
  it('通常交差点（ピヨ青）: SPK_A ピヨ → 1.25s休止 → SPK_B ピヨピヨ → 1.25s休止 を交互に鳴らす', () => {
    const { emitted, sink } = createRecordingSink();
    const scheduler = new PedestrianSignalScheduler(sink);

    // 開始直後に SPK_A から PIYO_1 発音
    scheduler.update('tl_1', 'piyo', 0.3, 0.016);
    expect(emitted).toEqual([{ token: 'PIYO_1', side: 'A', gain: 0.3 }]);

    // PIYO_1 音長 (0.175s) + 休止 (1.25s) 経過で SPK_B から PIYO_2 発音
    scheduler.update('tl_1', 'piyo', 0.3, 0.18);
    expect(emitted).toHaveLength(1);
    scheduler.update('tl_1', 'piyo', 0.3, 1.26);
    expect(emitted).toEqual([
      { token: 'PIYO_1', side: 'A', gain: 0.3 },
      { token: 'PIYO_2', side: 'B', gain: 0.3 },
    ]);

    // PIYO_2 音長 (0.430s) + 休止 (1.25s) 経過で再び SPK_A から PIYO_1 発音
    scheduler.update('tl_1', 'piyo', 0.3, 0.44);
    expect(emitted).toHaveLength(2);
    scheduler.update('tl_1', 'piyo', 0.3, 1.26);
    expect(emitted).toHaveLength(3);
    expect(emitted[2]).toEqual({ token: 'PIYO_1', side: 'A', gain: 0.3 });
  });

  it('通常交差点（カッコー青）: SPK_A カッコー → 1.50s休止 → SPK_B カカッコー を交互に鳴らす', () => {
    const { emitted, sink } = createRecordingSink();
    const scheduler = new PedestrianSignalScheduler(sink);

    scheduler.update('tl_1', 'kakko', 0.3, 0.016);
    expect(emitted.map(({ token, side }) => ({ token, side }))).toEqual([{ token: 'KAKKO_1', side: 'A' }]);

    // KAKKO_1 音長 (0.115 + 0.370 + 0.240 = 0.725s) + 休止 (1.50s)
    scheduler.update('tl_1', 'kakko', 0.3, 0.73);
    expect(emitted).toHaveLength(1);
    scheduler.update('tl_1', 'kakko', 0.3, 1.51);
    expect(emitted.map(({ token, side }) => ({ token, side }))).toEqual([
      { token: 'KAKKO_1', side: 'A' },
      { token: 'KAKKO_2', side: 'B' },
    ]);
  });

  it('スクランブル交差点: ピヨ → ピヨピヨ → カッコー → カカッコー の 4 音巡回を行う', () => {
    const { emitted, sink } = createRecordingSink();
    const scheduler = new PedestrianSignalScheduler(sink);

    scheduler.update('tl_sc', 'scramble', 0.3, 0.016); // PIYO_1
    scheduler.update('tl_sc', 'scramble', 0.3, 0.18);
    scheduler.update('tl_sc', 'scramble', 0.3, KOITO_1015_DEFAULT_PARAMS.piyoRestSec + 0.01); // PIYO_2
    scheduler.update('tl_sc', 'scramble', 0.3, 0.44);
    scheduler.update('tl_sc', 'scramble', 0.3, KOITO_1015_DEFAULT_PARAMS.piyoRestSec + 0.01); // KAKKO_1
    scheduler.update('tl_sc', 'scramble', 0.3, 0.73);
    scheduler.update('tl_sc', 'scramble', 0.3, KOITO_1015_DEFAULT_PARAMS.kakkoRestSec + 0.01); // KAKKO_2
    scheduler.update('tl_sc', 'scramble', 0.3, 0.9);
    scheduler.update('tl_sc', 'scramble', 0.3, KOITO_1015_DEFAULT_PARAMS.kakkoRestSec + 0.01); // PIYO_1 に戻る

    expect(emitted.map(({ token, side }) => ({ token, side }))).toEqual([
      { token: 'PIYO_1', side: 'A' },
      { token: 'PIYO_2', side: 'B' },
      { token: 'KAKKO_1', side: 'A' },
      { token: 'KAKKO_2', side: 'B' },
      { token: 'PIYO_1', side: 'A' },
    ]);
  });

  it('青点滅・赤への移行時は emergencyMute で即時遮断し、可聴範囲外でも停止する', () => {
    const { emergencyMute, sink } = createRecordingSink();
    const scheduler = new PedestrianSignalScheduler(sink);

    scheduler.update('tl_1', 'piyo', 0.3, 0.016);
    expect(emergencyMute).not.toHaveBeenCalled();

    // 点滅(none)へ遷移した瞬間に即時遮断
    scheduler.update('tl_1', 'none', 0.3, 0.016);
    expect(emergencyMute).toHaveBeenCalledTimes(1);

    // 再度 none を渡しても二重に emergencyMute は呼ばない
    scheduler.update('tl_1', 'none', 0.3, 0.016);
    expect(emergencyMute).toHaveBeenCalledTimes(1);
  });

  it('距離減衰: 0m で最大音量、可聴距離 (55m) 以上で 0 を返す', () => {
    expect(computePedestrianSignalGain(0)).toBeCloseTo(0.12, 12);
    expect(computePedestrianSignalGain(27.5)).toBeCloseTo(computePedestrianSignalGain(0) * 0.5, 5);
    expect(computePedestrianSignalGain(55)).toBe(0);
    expect(computePedestrianSignalGain(100)).toBe(0);
    expect(computePedestrianSignalGain(Number.NaN)).toBe(0);
  });
});
