import { describe, expect, it } from 'vitest';
import {
  buildRelaySummary,
  type ConnectionErrorInfo,
  type ConnectionRole,
  type EvaluateDiagnosticsInput,
  evaluateConnectionDiagnostics,
  type PeerIceSnapshot,
} from '../../../src/game-app/net/ConnectionDiagnostics';

const CONNECTING = 0;
const OPEN = 1;
const RELAY = 'リレーサーバー接続';
const ICE = 'P2P 接続確立（ICE / NAT 越え）';
/** 手順の「状態 詳細」 */
const NOT_REACHED = 'pending 未到達';
const RELAY_OK = 'done 1/1 接続';
const RELAY_TRYING = 'active 0/1 接続';
const PEER_STEP = 'ホスト探索・P2P 接続';

const RELAY_ADVICE = [
  'ブラウザや回線のファイアウォール・企業/学校プロキシが WebSocket (wss://) を制限していないか確認してください。',
  '広告ブロッカーやセキュリティ拡張機能を一時停止して再試行してください。',
  '改善しない場合は別の回線（スマホのテザリングや別の Wi-Fi）へ切り替えてください。',
];
const NAT_ADVICE = [
  '無料・サーバーレス構成のため TURN サーバーを使用しておらず、対称型 NAT 環境同士では P2P 接続に失敗することがあります。',
  '可能であればホスト・ゲスト間で同一 Wi-Fi に接続するか、別の回線（テザリング等）をお試しください。',
  '1人＋Bot戦はオフラインでもいつでもプレイ可能です。',
];

/**
 * 状況を与えて診断する（既定はオンライン・リレー 1 本接続済み・相手なし・開始直後）
 * @param role 役割
 * @param over 既定から変える項目
 * @param relays リレーごとの readyState
 * @returns 診断結果
 */
function diagnose(role: ConnectionRole, over: Partial<EvaluateDiagnosticsInput> = {}, relays: number[] = [OPEN]) {
  return evaluateConnectionDiagnostics({
    role,
    roomId: 'ABCD',
    elapsedSec: 0,
    relaySockets: Object.fromEntries(relays.map((readyState, i) => [`wss://r${i}`, { readyState }])),
    peers: {},
    hostHelloReceived: false,
    disconnected: false,
    lastError: null,
    online: true,
    ...over,
  });
}

/**
 * 診断結果の手順を「状態 詳細」の一覧にする
 * @param diag 診断結果
 * @returns 手順ごとの文字列
 */
function stepTexts(diag: ReturnType<typeof diagnose>): string[] {
  return diag.steps.map((s) => (s.detail === undefined ? s.status : `${s.status} ${s.detail}`));
}

/**
 * 通信エラーを作る
 * @param code エラーコード
 * @returns エラー情報
 */
function failure(code: string): ConnectionErrorInfo {
  return { code, message: '理由' };
}

const NO_STALL = { stalledStage: null, stalledReason: null, advice: [] };

describe('接続診断: 手順の見出し', () => {
  it('ゲストは 4 段階、ホストは 3 段階で表示する', () => {
    expect(diagnose('guest').steps.map((s) => [s.id, s.label])).toEqual([
      ['init', 'シグナリング開始'],
      ['relay', RELAY],
      ['peer', PEER_STEP],
      ['channel', 'データチャネル確立・ロビー同期'],
    ]);
    expect(diagnose('host').steps.map((s) => [s.id, s.label])).toEqual([
      ['init', 'ルームID発行・招待準備'],
      ['relay', RELAY],
      ['guest', 'ゲスト接続待機・P2P 確立'],
    ]);
  });
});

describe('接続診断: リレーの状態', () => {
  it('接続中・接続済み・それ以外（切断中と切断済み）を数える', () => {
    const summary = buildRelaySummary({
      a: { readyState: 0 },
      b: { readyState: 1 },
      c: { readyState: 2 },
      d: { readyState: 3 },
      e: { readyState: 1 },
      f: { readyState: 1 },
    });
    expect(summary).toMatchObject({ total: 6, connecting: 1, open: 3, closed: 2 });
    expect(summary.urls.map((u) => u.state)).toEqual(['connecting', 'open', 'closing', 'closed', 'open', 'open']);
  });

  it.each([
    ['guest', '探索中', [NOT_REACHED, NOT_REACHED]],
    ['host', '接続中', ['pending リレー待ち']],
  ] as const)('%s: リレーが 1 本も無い間は接続中とする', (role, relayDetail, rest) => {
    const diag = diagnose(role, { elapsedSec: 4.9 }, []);
    expect(diag).toMatchObject({
      stage: 'relay_connecting',
      statusLabel: 'リレーサーバーへ接続中 (0/?)',
      elapsedSec: 4,
      ...NO_STALL,
    });
    expect(stepTexts(diag)).toEqual(['done', `active ${relayDetail}`, ...rest]);
  });

  it.each([
    ['guest', [NOT_REACHED, NOT_REACHED]],
    ['host', ['pending リレー待ち']],
  ] as const)('%s: 5 秒ちょうどから停滞とする', (role, rest) => {
    const diag = diagnose(role, { elapsedSec: 5 }, [CONNECTING, CONNECTING]);
    expect(diag).toMatchObject({
      stage: 'relay_connecting',
      statusLabel: 'リレーサーバーへ接続中 (0/2)',
      stalledStage: RELAY,
      stalledReason: 'リレーサーバーに 5 秒間接続できていません。',
      advice: RELAY_ADVICE,
    });
    expect(stepTexts(diag)).toEqual(['done', 'stalled 0/2 接続', ...rest]);
  });
});

describe('接続診断: 相手を待っている間', () => {
  it('ゲストは 8 秒ちょうどからホストの応答待ちを停滞とする', () => {
    const waiting = diagnose('guest', { elapsedSec: 7.9 }, [OPEN, CONNECTING]);
    expect(waiting).toMatchObject({ stage: 'waiting_peer', statusLabel: 'ホストの応答を待機中', ...NO_STALL });
    expect(stepTexts(waiting)).toEqual(['done', 'done 1/2 接続', 'active 応答待ち', NOT_REACHED]);

    const stalled = diagnose('guest', { elapsedSec: 8 });
    expect(stalled).toMatchObject({
      stage: 'waiting_peer',
      stalledStage: 'ホストからの応答待機',
      stalledReason: 'リレー接続は正常ですが、8 秒間ホストからの応答がありません。',
      advice: [
        '入力したルームID（または招待URL）がホスト側と一致しているか確認してください。',
        'ホストがロビー画面を開いたまま待機しているか、すでにルームを解散していないか確認してください。',
        '少し待っても変わらない場合は一度「ルームに参加」を押し直すか、ページを再読み込みしてください。',
      ],
    });
    expect(stepTexts(stalled)).toEqual(['done', RELAY_OK, 'stalled 応答待ち', NOT_REACHED]);
  });

  it('ホストは何秒待っても停滞にしない', () => {
    const diag = diagnose('host', { elapsedSec: 600 });
    expect(diag).toMatchObject({ stage: 'waiting_peer', statusLabel: 'ゲストからの接続を待機中', ...NO_STALL });
    expect(stepTexts(diag)).toEqual(['done', RELAY_OK, 'active ゲスト待機中']);
  });

  it('経過秒数は切り捨て、負の値は 0 にする', () => {
    expect(diagnose('host', { elapsedSec: 3.9 }).elapsedSec).toBe(3);
    expect(diagnose('host', { elapsedSec: -2 }).elapsedSec).toBe(0);
  });
});

describe('接続診断: P2P の交渉', () => {
  it.each<[PeerIceSnapshot]>([[{ iceConnectionState: 'checking' }], [{ connectionState: 'connecting' }]])(
    '%o は交渉中とし、10 秒ちょうどから停滞とする',
    (peer) => {
      const peers = { idle: {}, p: peer };
      const ice = peer.iceConnectionState ?? 'new';
      const host = diagnose('host', { elapsedSec: 9.9, peers });
      expect(host).toMatchObject({
        stage: 'peer_connecting',
        statusLabel: 'P2P 接続（ICE / NAT 越え）交渉中',
        ...NO_STALL,
      });
      expect(stepTexts(host)).toEqual(['done', RELAY_OK, 'active 2名 P2P 交渉中']);
      expect(stepTexts(diagnose('guest', { elapsedSec: 9.9, peers: { p: peer } }))).toEqual([
        'done',
        RELAY_OK,
        `active 交渉中 (${ice})`,
        NOT_REACHED,
      ]);

      const stalled = {
        stage: 'peer_connecting',
        stalledStage: ICE,
        stalledReason: 'P2P 接続の交渉が 10 秒以上停滞しています。',
        advice: NAT_ADVICE,
      };
      const hostStalled = diagnose('host', { elapsedSec: 10, peers });
      expect(hostStalled).toMatchObject(stalled);
      expect(stepTexts(hostStalled)[2]).toBe('stalled 2名 P2P 交渉中');
      const guestStalled = diagnose('guest', { elapsedSec: 10, peers: { p: peer } });
      expect(guestStalled).toMatchObject(stalled);
      expect(stepTexts(guestStalled)[2]).toBe(`stalled 交渉中 (${ice})`);
    },
  );

  it.each<[PeerIceSnapshot]>([[{ iceConnectionState: 'failed' }], [{ connectionState: 'failed' }]])(
    '%o はリレーの状態によらず接続失敗とする',
    (peer) => {
      const failed = {
        stage: 'error',
        statusLabel: '通信エラー・停止中',
        stalledStage: ICE,
        stalledReason: 'ICE 接続に失敗しました。回線の NAT 制限により直接通信できません。',
        advice: NAT_ADVICE,
      };
      const host = diagnose('host', { peers: { idle: {}, p: peer } }, [CONNECTING]);
      expect(host).toMatchObject(failed);
      expect(stepTexts(host)).toEqual(['done', RELAY_TRYING, 'error 接続失敗']);
      const guest = diagnose('guest', { peers: { p: peer } });
      expect(guest).toMatchObject(failed);
      expect(stepTexts(guest)).toEqual([
        'done',
        RELAY_OK,
        `error 交渉中 (${peer.iceConnectionState ?? 'new'})`,
        NOT_REACHED,
      ]);
    },
  );

  it('状態の分からない相手がいるだけなら、相手を待っている扱いのままにする', () => {
    const diag = diagnose('host', { peers: { p: {} } });
    expect(diag.stage).toBe('waiting_peer');
    expect(diag.peerSummary).toEqual({
      peerCount: 1,
      directConnected: 0,
      iceStates: [{ peerId: 'p', iceConnectionState: 'new', connectionState: 'new', direct: false }],
    });
    expect(stepTexts(diag)[2]).toBe('active 1名 P2P 交渉中');
  });
});

describe('接続診断: 接続済みと切断', () => {
  it('直接接続・ICE 接続・ICE 完了・接続済みのどれでもゲストを 1 名と数える', () => {
    const peers = {
      a: { direct: true },
      b: { iceConnectionState: 'connected' },
      c: { iceConnectionState: 'completed' },
      d: { connectionState: 'connected' },
      e: { iceConnectionState: 'disconnected', connectionState: 'closed' },
    };
    const diag = diagnose('host', { peers });
    expect(diag.peerSummary.iceStates.map((p) => p.direct)).toEqual([true, true, true, true, false]);
    expect(diag).toMatchObject({ stage: 'connected', statusLabel: 'ゲスト接続中 (4名)', ...NO_STALL });
    expect(stepTexts(diag)).toEqual(['done', RELAY_OK, 'done 4名 接続済み']);
  });

  it('ゲストはホストの応答を受け取って初めて接続済みになる', () => {
    const peers = { h: { direct: true } };
    expect(diagnose('guest', { peers }).stage).toBe('waiting_peer');
    const diag = diagnose('guest', { peers, hostHelloReceived: true });
    expect(diag).toMatchObject({ stage: 'connected', statusLabel: 'ホストに接続済み', ...NO_STALL });
    expect(stepTexts(diag)).toEqual(['done', RELAY_OK, 'done 直接接続済み', 'done 完了']);
  });

  it('ホストの応答の印はホスト側では接続済みの根拠にしない', () => {
    expect(diagnose('host', { hostHelloReceived: true }).stage).toBe('waiting_peer');
  });

  it('切断はエラーや接続済みより優先する', () => {
    const diag = diagnose('guest', { disconnected: true, hostHelloReceived: true, lastError: failure('relay-failed') });
    expect(diag).toMatchObject({
      stage: 'disconnected',
      statusLabel: 'ホストから切断されました',
      stalledStage: 'ホスト接続',
      stalledReason: 'ホストがルームから退出したか、通信が切断されました。',
      advice: [
        'ホストがまだロビーを開いている場合はルームIDを確認して再参加してください。',
        'タブを閉じた場合はホストに新しいルームの開設を依頼してください。',
      ],
    });
    expect(stepTexts(diag)).toEqual(['done', RELAY_OK, 'stalled 応答待ち', 'error 切断済み']);
  });

  it('オフラインは他のすべてより優先する', () => {
    const diag = diagnose('guest', { online: false, disconnected: true }, [CONNECTING]);
    expect(diag).toMatchObject({
      stage: 'error',
      stalledStage: 'ネットワーク（オフライン）',
      stalledReason: '端末がインターネットに接続されていません。',
      advice: ['インターネット接続（Wi-Fi / モバイルデータ通信）が有効になっているか確認してください。'],
    });
    expect(stepTexts(diag)).toEqual(['done', RELAY_TRYING, 'error 未到達', NOT_REACHED]);
  });
});

describe('接続診断: エラーの案内', () => {
  const handshake = {
    stalledStage: 'P2P ハンドシェイク',
    stalledReason: '接続認証または暗号化ハンドシェイクに失敗しました (理由)。',
    advice: [
      'ルームIDが正しいか確認し、ホスト・ゲスト双方でページを再読み込みしてください。',
      '同じバージョンのゲームで接続しているか確認してください。',
    ],
  };

  it.each([
    [
      'relay-failed',
      { stalledStage: RELAY, stalledReason: '公開リレーへの接続に失敗しました (理由)。', advice: RELAY_ADVICE },
      ['error 0/1 接続', NOT_REACHED, NOT_REACHED],
    ],
    [
      'peer-connect-failed',
      {
        stalledStage: ICE,
        stalledReason: '相手との直接 WebRTC 接続が確立できませんでした (理由)。',
        advice: NAT_ADVICE,
      },
      [RELAY_TRYING, 'error 未到達', NOT_REACHED],
    ],
    ['handshake-failed', handshake, [RELAY_TRYING, 'error 未到達', 'error 失敗']],
    ['decrypt-failed', handshake, [RELAY_TRYING, 'error 未到達', 'error 失敗']],
    [
      'room-full',
      {
        stalledStage: 'ルーム参加承認',
        stalledReason: 'ルームが満員のため参加できませんでした。',
        advice: ['ホストに最大ゲスト数の増加または空き待ちを依頼してください。'],
      },
      [RELAY_TRYING, NOT_REACHED, NOT_REACHED],
    ],
    [
      'mystery',
      {
        stalledStage: '通信エラー',
        stalledReason: '通信エラーが発生しました (mystery: 理由)。',
        advice: ['回線状況を確認し、ルームへの再接続またはページ再読み込みをお試しください。'],
      },
      [RELAY_TRYING, NOT_REACHED, NOT_REACHED],
    ],
  ])('%s', (code, expected, steps) => {
    const lastError = failure(code);
    const diag = diagnose('guest', { lastError }, [CONNECTING]);
    expect(diag).toMatchObject({ stage: 'error', statusLabel: '通信エラー・停止中', lastError, ...expected });
    expect(stepTexts(diag)).toEqual(['done', ...steps]);
  });

  it('ホストの P2P 接続エラーは待機の手順を失敗にし、他のエラーでは待機のままにする', () => {
    expect(stepTexts(diagnose('host', { lastError: failure('peer-connect-failed') }))[2]).toBe('error 接続失敗');
    expect(stepTexts(diagnose('host', { lastError: failure('room-full') }))[2]).toBe('active ゲスト待機中');
  });
});
