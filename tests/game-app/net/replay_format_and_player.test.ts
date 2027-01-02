import { gzipSync, strToU8 } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import type { MatchConfig } from '../../../src/game-app/game/rules/GameRules';
import {
  buildReplayFileName,
  decodeReplayFile,
  encodeReplayFile,
  ReplayFileError,
} from '../../../src/game-app/net/ReplayFile';
import { REPLAY_SEEK_STEP_MS, ReplayPlayer } from '../../../src/game-app/net/ReplayPlayer';
import {
  buildReplayHeaderEvents,
  REPLAY_FORMAT,
  REPLAY_VERSION,
  type ReplayData,
  ReplayRecorder,
} from '../../../src/game-app/net/ReplayRecorder';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

const CONFIG: MatchConfig = testMatchConfig({ targetValue: 12000, timeLimitSec: 180, copsEnabled: true, maxWantedLevel: 3 });

/**
 * 指定バイト列の ArrayBuffer を作る
 * @param bytes 中身
 * @returns ArrayBuffer
 */
function buf(...bytes: number[]): ArrayBuffer {
  return new Uint8Array(bytes).buffer;
}

describe('リプレイ記録 ReplayRecorder (§2.2)', () => {
  it('イベントと状態をシミュレーション時刻付きで順に記録し、finish でリプレイデータにまとめる', () => {
    const rec = new ReplayRecorder('shibuya');
    for (const ev of buildReplayHeaderEvents(
      1234,
      CONFIG,
      [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }],
      1,
    )) {
      rec.recordEvent(ev);
    }
    rec.setTimeMs(50);
    rec.recordState(buf(1, 2, 3));
    rec.setTimeMs(100);
    rec.recordEvent({ type: 'world_sync', payload: { a: 1 } });

    const data = rec.finish(new Date('2026-12-09T03:04:05Z'));
    expect(data.format).toBe(REPLAY_FORMAT);
    expect(data.version).toBe(REPLAY_VERSION);
    expect(data.mapId).toBe('shibuya');
    expect(data.recordedAt).toBe('2026-12-09T03:04:05.000Z');
    expect(data.durationMs).toBe(100);
    expect(data.truncated).toBe(false);
    expect(data.frames.map((f) => [f.t, f.kind])).toEqual([
      [0, 'e'],
      [0, 'e'],
      [50, 's'],
      [100, 'e'],
    ]);
    // ヘッダは シード → 観戦者向け match_start
    expect(JSON.parse(data.frames[0].data as string)).toEqual({ type: 'match_seed', seed: 1234 });
    const start = JSON.parse(data.frames[1].data as string);
    expect(start).toMatchObject({ type: 'match_start', config: CONFIG, peerId: '', isSpectator: true, guestCount: 1 });
    expect(start.players).toHaveLength(1);
    expect(JSON.parse(data.frames[3].data as string)).toEqual({ type: 'world_sync', payload: { a: 1 } });
  });

  it('状態パケットの合計が上限を超えたら以後を記録せず truncated にする', () => {
    const rec = new ReplayRecorder('shibuya', 5);
    rec.recordState(buf(1, 2, 3));
    rec.recordState(buf(4, 5, 6));
    rec.recordEvent({ type: 'world_sync' });
    const data = rec.finish();
    expect(data.truncated).toBe(true);
    expect(data.frames).toHaveLength(1);
  });
});

describe('リプレイファイル (§2.4)', () => {
  const sample: ReplayData = {
    format: REPLAY_FORMAT,
    version: REPLAY_VERSION,
    recordedAt: '2026-12-09T03:04:05.000Z',
    mapId: 'shibuya',
    durationMs: 50,
    truncated: true,
    frames: [
      { t: 0, kind: 'e', data: '{"type":"match_seed","seed":1}' },
      { t: 50, kind: 's', data: buf(0, 255, 7, 128) },
    ],
  };

  it('gzip した JSON に書き出し、読み込むとバイナリも含めて元に戻る', () => {
    const bytes = encodeReplayFile(sample);
    expect(bytes[0]).toBe(0x1f); // gzip マジック
    expect(bytes[1]).toBe(0x8b);
    const back = decodeReplayFile(bytes);
    const { frames, ...metadata } = sample;
    expect(back).toMatchObject(metadata);
    expect(back.frames).toHaveLength(frames.length);
    expect(back.frames[0]).toEqual(sample.frames[0]);
    const st = back.frames[1];
    expect(st).toMatchObject({ t: 50, kind: 's' });
    expect(Array.from(new Uint8Array(st.data as ArrayBuffer))).toEqual([0, 255, 7, 128]);
  });

  it.each([
    ['gzip でない', strToU8('hello')],
    ['JSON でない', gzipSync(strToU8('not json'))],
    ['format 違い', gzipSync(strToU8(JSON.stringify({ format: 'x', version: 1, frames: [] })))],
    ['version 違い', gzipSync(strToU8(JSON.stringify({ format: REPLAY_FORMAT, version: 99, frames: [] })))],
    [
      'フレームの形が不正',
      gzipSync(strToU8(JSON.stringify({ format: REPLAY_FORMAT, version: REPLAY_VERSION, frames: [[0, 'x', 1]] }))),
    ],
  ])('%s ファイルは ReplayFileError', (_label, bytes) => {
    expect(() => decodeReplayFile(bytes)).toThrow(ReplayFileError);
  });

  it('ファイル名は tct-replay-YYYYMMDD-HHMMSS.tctreplay（ローカル時刻）', () => {
    expect(buildReplayFileName(new Date(2026, 11, 9, 7, 5, 3))).toBe('tct-replay-20261209-070503.tctreplay');
  });
});

describe('リプレイ再生 ReplayPlayer (§3.2)', () => {
  /**
   * 再生対象のリプレイデータ
   * @returns データ
   */
  function makeData(): ReplayData {
    return {
      format: REPLAY_FORMAT,
      version: REPLAY_VERSION,
      recordedAt: '',
      mapId: 'shibuya',
      durationMs: 200,
      truncated: false,
      frames: [
        { t: 0, kind: 'e', data: '{"type":"match_seed","seed":5}' },
        { t: 0, kind: 'e', data: '{"type":"match_start"}' },
        { t: 0, kind: 'e', data: '{"type":"world_sync","payload":{}}' },
        { t: 50, kind: 's', data: buf(9) },
        { t: 200, kind: 'e', data: '{"type":"match_end","payload":{}}' },
      ],
    };
  }

  it('擬似チャネルは常に open で、送信は捨てる', () => {
    const player = new ReplayPlayer(makeData());
    expect(player.eventChannel.readyState).toBe('open');
    expect(player.stateChannel.readyState).toBe('open');
    expect(player.stateChannel.binaryType).toBe('arraybuffer');
    expect(() => player.eventChannel.send('{"type":"player_ready"}')).not.toThrow();
  });

  it('開始時は match_start まで流し、以後は経過時間に応じて時刻が来たフレームを流す', () => {
    const player = new ReplayPlayer(makeData());
    const onEvent = vi.fn();
    const onState = vi.fn();
    player.eventChannel.onmessage = onEvent;
    player.stateChannel.onmessage = onState;
    /**
     * 流れたイベントの種別
     * @returns 種別（流れた順）
     */
    const events = (): string[] => onEvent.mock.calls.map(([ev]) => JSON.parse(ev.data).type);

    player.startHeader();
    expect(events()).toEqual(['match_seed', 'match_start']);

    player.advance(0);
    expect(events()).toEqual(['match_seed', 'match_start', 'world_sync']);
    player.advance(49);
    expect(onState).not.toHaveBeenCalled();
    player.advance(1);
    expect(onState.mock.calls.map(([ev]) => new Uint8Array(ev.data)[0])).toEqual([9]);
    expect(player.isFinished()).toBe(false);
    player.advance(1000);
    expect(events().at(-1)).toBe('match_end');
    expect(player.isFinished()).toBe(true);
    expect(player.timeMs).toBe(1050);

    player.advance(1);
    expect(onEvent).toHaveBeenCalledTimes(4);
    expect(onState).toHaveBeenCalledTimes(1);
  });

  it('match_start が無いヘッダーは全フレームで終了する', () => {
    const data = makeData();
    data.frames = [
      { t: 0, kind: 'e', data: 'invalid JSON' },
      { t: 10, kind: 's', data: buf(7) },
    ];
    const player = new ReplayPlayer(data);
    const onEvent = vi.fn();
    const onState = vi.fn();
    player.eventChannel.onmessage = onEvent;
    player.stateChannel.onmessage = onState;

    player.startHeader();
    expect(player.isFinished()).toBe(true);
    expect(onEvent).toHaveBeenCalledExactlyOnceWith({ data: 'invalid JSON' });
    expect(onState).toHaveBeenCalledExactlyOnceWith({ data: buf(7) });
  });

  it('seekBy / seekTo で参加者増減・最新状態バイナリ・world_sync を再構築し、一過性イベントはスキップする', () => {
    const snapA = new ArrayBuffer(18); // 18 % 12 === 6 -> スナップショット
    const snapB = new ArrayBuffer(30); // 30 % 12 === 6 -> スナップショット
    const radarA = new ArrayBuffer(8); // 8 % 12 !== 6 -> レーダー
    const data: ReplayData = {
      format: REPLAY_FORMAT,
      version: REPLAY_VERSION,
      recordedAt: '',
      mapId: 'shibuya',
      durationMs: 12000,
      truncated: false,
      frames: [
        { t: 0, kind: 'e', data: JSON.stringify({ type: 'match_seed', seed: 1 }) },
        {
          t: 0,
          kind: 'e',
          data: JSON.stringify({
            type: 'match_start',
            players: [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }],
          }),
        },
        { t: 1000, kind: 'e', data: JSON.stringify({ type: 'SCORE_POPUP', amount: 100 }) },
        { t: 2000, kind: 'e', data: JSON.stringify({ type: 'world_sync', payload: { seq: 1 } }) },
        { t: 2500, kind: 's', data: snapA },
        { t: 3000, kind: 's', data: radarA },
        {
          t: 4000,
          kind: 'e',
          data: JSON.stringify({
            type: 'player_joined',
            player: { id: 'p2', name: 'Guest', isBot: false, colorIndex: 1 },
          }),
        },
        { t: 6000, kind: 'e', data: JSON.stringify({ type: 'world_sync', payload: { seq: 2 } }) },
        { t: 6500, kind: 's', data: snapB },
        { t: 8000, kind: 'e', data: JSON.stringify({ type: 'PLAYER_LEFT', peerId: 'p2' }) },
        { t: 11000, kind: 'e', data: JSON.stringify({ type: 'match_end', payload: {} }) },
      ],
    };

    const player = new ReplayPlayer(data);
    player.startHeader();
    expect(player.getDurationMs()).toBe(12000);

    // 0 -> +5000ms (Ctrl+→)
    const s1 = player.seekBy(REPLAY_SEEK_STEP_MS);
    expect(s1.timeMs).toBe(5000);
    expect(s1.players.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(JSON.parse(s1.worldSyncJson ?? '{}').payload.seq).toBe(1);
    expect(s1.snapshotData).toBe(snapA);
    expect(s1.radarData).toBe(radarA);
    expect(s1.matchEndJson).toBeNull();

    // 5000 -> +5000ms = 10000ms
    const s2 = player.seekBy(REPLAY_SEEK_STEP_MS);
    expect(s2.timeMs).toBe(10000);
    expect(s2.players.map((p) => p.id)).toEqual(['p1']);
    expect(JSON.parse(s2.worldSyncJson ?? '{}').payload.seq).toBe(2);
    expect(s2.snapshotData).toBe(snapB);

    // 10000 -> -5000ms = 5000ms (Ctrl+← 巻き戻し)
    const s3 = player.seekBy(-REPLAY_SEEK_STEP_MS);
    expect(s3.timeMs).toBe(5000);
    expect(s3.players.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(s3.snapshotData).toBe(snapA);

    // 巻き戻し後の advance は 5000ms より後のフレームだけを流す
    const seen: string[] = [];
    /**
     * 再生されたイベント種別を記録する
     * @param ev 受信イベント
     */
    player.eventChannel.onmessage = (ev) => {
      seen.push(JSON.parse(ev.data).type);
    };
    player.advance(1500); // 6500ms まで
    expect(seen).toEqual(['world_sync']);

    // 下限 / 上限クランプと match_end 検出
    expect(player.seekTo(-9999).timeMs).toBe(0);
    const end = player.seekTo(99999);
    expect(end.timeMs).toBe(12000);
    expect(end.matchEndJson).not.toBeNull();
  });
});

describe('リプレイ再生 ReplayPlayer の境界条件', () => {
  /**
   * 指定フレームだけのリプレイデータ
   * @param frames フレーム列
   * @param durationMs 記録上の総時間
   * @returns データ
   */
  function dataOf(frames: ReplayData['frames'], durationMs = 1000): ReplayData {
    return {
      format: REPLAY_FORMAT,
      version: REPLAY_VERSION,
      recordedAt: '',
      mapId: 'shibuya',
      durationMs,
      truncated: false,
      frames,
    };
  }

  /**
   * イベントフレーム
   * @param t 時刻
   * @param msg JSON 化するメッセージ
   * @returns フレーム
   */
  function ev(t: number, msg: Record<string, unknown>): ReplayData['frames'][number] {
    return { t, kind: 'e', data: JSON.stringify(msg) };
  }

  const P1 = { id: 'p1', name: 'A', isBot: false, colorIndex: 0 };
  const P2 = { id: 'p2', name: 'B', isBot: false, colorIndex: 1 };

  it('総再生時間はフレームが無ければ記録時間、最終フレームが後ならその時刻', () => {
    expect(new ReplayPlayer(dataOf([], 300)).getDurationMs()).toBe(300);
    expect(new ReplayPlayer(dataOf([ev(0, { type: 'x' }), ev(800, { type: 'y' })], 300)).getDurationMs()).toBe(800);
  });

  it('シーク時の参加者は不正・無関係なイベントを無視し、重複参加や不在者の退出で崩れない', () => {
    const player = new ReplayPlayer(
      dataOf([
        ev(0, { type: 'match_start', players: [P1, P2] }),
        ev(10, { type: 'match_start' }),
        ev(20, { type: 'player_joined', player: P1 }),
        ev(30, { type: 'player_joined', player: 'p3' }),
        ev(40, { type: 'player_joined' }),
        ev(50, { type: 'chat', player: { ...P1, id: 'p4' }, peerId: 'p1' }),
        ev(60, { type: 'PLAYER_LEFT', peerId: 'ghost' }),
        { t: 70, kind: 'e', data: 'not json' },
        { t: 80, kind: 'e', data: 'null' },
      ]),
    );
    expect(player.seekTo(100).players).toEqual([P1, P2]);
  });

  it('同じ所を何度シークしても、イベントの JSON を読み解くのは 1 度だけで、結果は書き換えの影響を受けない', () => {
    const frames = [
      ev(0, { type: 'match_start', players: [P1] }),
      ev(10, { type: 'player_joined', player: P2 }),
      ev(20, { type: 'world_sync', payload: 1 }),
      ev(30, { type: 'PLAYER_LEFT', peerId: P1.id }),
    ];
    const player = new ReplayPlayer(dataOf(frames, 100));
    const parse = vi.spyOn(JSON, 'parse');
    try {
      const first = player.seekTo(20);
      expect(parse).toHaveBeenCalledTimes(3);
      expect(first.players).toEqual([P1, P2]);
      for (const p of first.players) p.id = '書き換え';
      expect(player.seekTo(20)).toMatchObject({ players: [P1, P2], worldSyncJson: frames[2].data });
      expect(player.seekTo(100).players).toEqual([P2]);
      expect(parse).toHaveBeenCalledTimes(4);
    } finally {
      parse.mockRestore();
    }
  });

  it('時刻が来ていないフレームがあれば、その後ろのフレームも流さない', () => {
    const player = new ReplayPlayer(dataOf([ev(100, { type: 'late' }), ev(50, { type: 'early' })]));
    const onEvent = vi.fn();
    player.eventChannel.onmessage = onEvent;
    player.advance(60);
    expect(onEvent).not.toHaveBeenCalled();
    expect(player.isFinished()).toBe(false);
  });

  it('シーク後の再生はヘッダーとシーク先までのフレームを流し直さない', () => {
    const frames = [ev(0, { type: 'match_seed' }), ev(500, { type: 'match_start' }), ev(600, { type: 'tick' })];
    const player = new ReplayPlayer(dataOf(frames));
    const seen: string[] = [];
    /**
     * 再生されたイベント種別を記録する
     * @param e 受信イベント
     */
    player.eventChannel.onmessage = (e) => {
      seen.push(JSON.parse(e.data).type);
    };
    player.startHeader();
    player.seekTo(100);
    player.advance(400);
    expect(seen).toEqual(['match_seed', 'match_start']);

    player.seekTo(600);
    player.advance(0);
    expect(seen).toEqual(['match_seed', 'match_start']);
    expect(player.isFinished()).toBe(true);
  });
});
