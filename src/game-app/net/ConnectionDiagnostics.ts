export type ConnectionRole = 'host' | 'guest';

export type ConnectionStage =
  | 'idle'
  | 'initializing'
  | 'relay_connecting'
  | 'waiting_peer'
  | 'peer_connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export type RelayEndpointState = 'connecting' | 'open' | 'closing' | 'closed';

export interface RelayEndpointStatus {
  url: string;
  state: RelayEndpointState;
}

export interface RelaySummary {
  total: number;
  open: number;
  connecting: number;
  closed: number;
  urls: RelayEndpointStatus[];
}

export interface PeerIceSnapshot {
  iceConnectionState?: string;
  connectionState?: string;
  direct?: boolean;
}

export interface PeerIceStatus {
  peerId: string;
  iceConnectionState: string;
  connectionState: string;
  direct: boolean;
}

export interface PeerSummary {
  peerCount: number;
  directConnected: number;
  iceStates: PeerIceStatus[];
}

export interface ConnectionErrorInfo {
  code: string;
  message: string;
  turnConfigured?: boolean;
}

export type ConnectionStepStatus = 'pending' | 'active' | 'done' | 'stalled' | 'error';

export interface ConnectionStep {
  id: string;
  label: string;
  status: ConnectionStepStatus;
  detail?: string;
}

export interface ConnectionDiagnostics {
  role: ConnectionRole;
  roomId: string;
  stage: ConnectionStage;
  statusLabel: string;
  elapsedSec: number;
  relaySummary: RelaySummary;
  peerSummary: PeerSummary;
  lastError: ConnectionErrorInfo | null;
  stalledStage: string | null;
  stalledReason: string | null;
  advice: string[];
  steps: ConnectionStep[];
}

export interface EvaluateDiagnosticsInput {
  role: ConnectionRole;
  roomId: string;
  elapsedSec: number;
  relaySockets: Record<string, { readyState: number }>;
  peers: Record<string, PeerIceSnapshot>;
  hostHelloReceived: boolean;
  disconnected: boolean;
  lastError: ConnectionErrorInfo | null;
  online: boolean;
}

interface DiagnosticsEvaluationOutcome {
  stage: ConnectionStage;
  stalledStage: string | null;
  stalledReason: string | null;
  advice: string[];
}

const RELAY_STALL_SEC = 5;
const GUEST_HOST_WAIT_STALL_SEC = 8;
const ICE_STALL_SEC = 10;

const STAGE_LABEL_RELAY = 'リレーサーバー接続';
const STAGE_LABEL_ICE = 'P2P 接続確立（ICE / NAT 越え）';

const RELAY_ADVICE = [
  'ブラウザや回線のファイアウォール・企業/学校プロキシが WebSocket (wss://) を制限していないか確認してください。',
  '広告ブロッカーやセキュリティ拡張機能を一時停止して再試行してください。',
  '改善しない場合は別の回線（スマホのテザリングや別の Wi-Fi）へ切り替えてください。',
];

const ICE_NAT_ADVICE = [
  '無料・サーバーレス構成のため TURN サーバーを使用しておらず、対称型 NAT 環境同士では P2P 接続に失敗することがあります。',
  '可能であればホスト・ゲスト間で同一 Wi-Fi に接続するか、別の回線（テザリング等）をお試しください。',
  '1人＋Bot戦はオフラインでもいつでもプレイ可能です。',
];

const HOST_WAIT_ADVICE = [
  '入力したルームID（または招待URL）がホスト側と一致しているか確認してください。',
  'ホストがロビー画面を開いたまま待機しているか、すでにルームを解散していないか確認してください。',
  '少し待っても変わらない場合は一度「ルームに参加」を押し直すか、ページを再読み込みしてください。',
];

/**
 * 処理名: WebSocket 状態変換
 * 処理概要: WebSocket の readyState 数値を可読なリレー状態文字列へ変換する。
 * 実装理由: Trystero の getRelaySockets() が返すソケット状態を UI と診断ロジックで統一して扱うため。
 * @param readyState WebSocket の readyState 値
 * @returns リレー接続状態
 */
export function mapWebSocketReadyState(readyState: number): RelayEndpointState {
  if (readyState === 0) return 'connecting';
  if (readyState === 1) return 'open';
  if (readyState === 2) return 'closing';
  return 'closed';
}

/**
 * 処理名: リレー集計サマリー構築
 * 処理概要: リレー URL ごとの WebSocket 状態マップから接続件数と一覧サマリーを生成する。
 * 実装理由: ホスト・ゲスト双方のロビーでリレー健全性を一目で確認できるようにするため。
 * @param sockets リレー URL をキーとするソケット互換オブジェクト
 * @returns 集計済みリレーサマリー
 */
export function buildRelaySummary(sockets: Record<string, { readyState: number }>): RelaySummary {
  const urls: RelayEndpointStatus[] = [];
  let open = 0;
  let connecting = 0;
  let closed = 0;

  for (const [url, sock] of Object.entries(sockets)) {
    const state = mapWebSocketReadyState(sock.readyState);
    urls.push({ url, state });
    if (state === 'open') {
      open += 1;
    } else if (state === 'connecting') {
      connecting += 1;
    } else {
      closed += 1;
    }
  }

  return { total: urls.length, open, connecting, closed, urls };
}

/**
 * 処理名: ピア ICE サマリー構築
 * 処理概要: 接続中または交渉中のピアマップから直接接続数と ICE 状態一覧を集計する。
 * 実装理由: P2P 交渉の停滞箇所を特定して NAT 越え失敗を案内するため。
 * @param peers ピア ID ごとの ICE スナップショット
 * @returns 集計済みピアサマリー
 */
function buildPeerSummary(peers: Record<string, PeerIceSnapshot>): PeerSummary {
  const iceStates: PeerIceStatus[] = [];
  let directConnected = 0;

  for (const [peerId, info] of Object.entries(peers)) {
    const ice = info.iceConnectionState ?? 'new';
    const conn = info.connectionState ?? 'new';
    const isDirect = Boolean(info.direct || ice === 'connected' || ice === 'completed' || conn === 'connected');
    if (isDirect) {
      directConnected += 1;
    }
    iceStates.push({ peerId, iceConnectionState: ice, connectionState: conn, direct: isDirect });
  }

  return { peerCount: iceStates.length, directConnected, iceStates };
}

/**
 * 処理名: エラーコード別対処法解決
 * 処理概要: Trystero の RoomError コードから停滞箇所ラベル・原因・対処方法リストを返す。
 * 実装理由: 発生したエラー種別に応じてユーザーが即座に行動できる日本語ガイダンスを提示するため。
 * @param error 捕捉されたエラー情報
 * @returns 停滞箇所ラベル・原因・対処方法
 */
function resolveErrorGuidance(error: ConnectionErrorInfo): DiagnosticsEvaluationOutcome {
  switch (error.code) {
    case 'relay-failed':
      return {
        stage: 'error',
        stalledStage: STAGE_LABEL_RELAY,
        stalledReason: `公開リレーへの接続に失敗しました (${error.message})。`,
        advice: RELAY_ADVICE,
      };
    case 'peer-connect-failed':
      return {
        stage: 'error',
        stalledStage: STAGE_LABEL_ICE,
        stalledReason: `相手との直接 WebRTC 接続が確立できませんでした (${error.message})。`,
        advice: ICE_NAT_ADVICE,
      };
    case 'handshake-failed':
    case 'decrypt-failed':
      return {
        stage: 'error',
        stalledStage: 'P2P ハンドシェイク',
        stalledReason: `接続認証または暗号化ハンドシェイクに失敗しました (${error.message})。`,
        advice: [
          'ルームIDが正しいか確認し、ホスト・ゲスト双方でページを再読み込みしてください。',
          '同じバージョンのゲームで接続しているか確認してください。',
        ],
      };
    case 'room-full':
      return {
        stage: 'error',
        stalledStage: 'ルーム参加承認',
        stalledReason: 'ルームが満員のため参加できませんでした。',
        advice: ['ホストに最大ゲスト数の増加または空き待ちを依頼してください。'],
      };
    default:
      return {
        stage: 'error',
        stalledStage: '通信エラー',
        stalledReason: `通信エラーが発生しました (${error.code}: ${error.message})。`,
        advice: ['回線状況を確認し、ルームへの再接続またはページ再読み込みをお試しください。'],
      };
  }
}

/**
 * 処理名: リレーステップ状態解決
 * 処理概要: リレー接続数と停滞箇所からリレーステップの状態を判定する。
 * 実装理由: ホスト・ゲストのステップ構築処理から重複とネスト三項演算子を除去するため。
 * @param stage 現在のステージ
 * @param relay リレーサマリー
 * @param stalledStage 停滞箇所ラベル
 * @returns ステップ状態
 */
function resolveRelayStepStatus(
  stage: ConnectionStage,
  relay: RelaySummary,
  stalledStage: string | null,
): ConnectionStepStatus {
  if (relay.open > 0) return 'done';
  const relayStalled = Boolean(stalledStage?.includes('リレー'));
  if (stage === 'error' && relayStalled) return 'error';
  if (relayStalled) return 'stalled';
  return 'active';
}

/**
 * 処理名: ゲスト P2P ステップ状態解決
 * 処理概要: 現在のステージと停滞箇所からゲストの P2P 接続ステップ状態を返す。
 * 実装理由: 認知的複雑度を抑え、ネストした条件演算子を使わずに状態を判定するため。
 * @param stage 現在のステージ
 * @param relay リレーサマリー
 * @param stalledStage 停滞箇所ラベル
 * @returns ステップ状態
 */
function resolveGuestPeerStepStatus(
  stage: ConnectionStage,
  relay: RelaySummary,
  stalledStage: string | null,
): ConnectionStepStatus {
  if (stage === 'connected') return 'done';
  const isPeerErr = Boolean(stalledStage?.includes('P2P') || stalledStage?.includes('オフライン'));
  if (stage === 'error' && isPeerErr) return 'error';
  if (stalledStage?.includes('P2P') || stalledStage?.includes('ホスト')) return 'stalled';
  if (relay.open > 0) return 'active';
  return 'pending';
}

/**
 * 処理名: ゲスト P2P ステップ詳細文言解決
 * 処理概要: 接続状態に応じた短い詳細文言を返す。
 * 実装理由: ゲストが探索中か交渉中かを一目で分かるようにするため。
 * @param stage 現在のステージ
 * @param relay リレーサマリー
 * @param peers ピアサマリー
 * @returns 詳細文言
 */
function resolveGuestPeerDetail(stage: ConnectionStage, relay: RelaySummary, peers: PeerSummary): string {
  if (stage === 'connected') return '直接接続済み';
  const hasIce = peers.peerCount > 0 || stage === 'peer_connecting';
  if (hasIce) return `交渉中 (${peers.iceStates[0]?.iceConnectionState ?? 'checking'})`;
  if (relay.open > 0) return '応答待ち';
  return '未到達';
}

/**
 * 処理名: ゲストチャネルステップ状態解決
 * 処理概要: データチャネル確立ステップの状態と詳細文言を返す。
 * 実装理由: ゲスト側ステップ構築のネストと複雑度を低減するため。
 * @param stage 現在のステージ
 * @param stalledStage 停滞箇所ラベル
 * @returns ステップ状態と詳細文言
 */
function resolveGuestChannelStep(
  stage: ConnectionStage,
  stalledStage: string | null,
): { status: ConnectionStepStatus; detail: string } {
  if (stage === 'connected') return { status: 'done', detail: '完了' };
  if (stage === 'disconnected') return { status: 'error', detail: '切断済み' };
  if (stage === 'error' && stalledStage?.includes('ハンドシェイク')) {
    return { status: 'error', detail: '失敗' };
  }
  return { status: 'pending', detail: '未到達' };
}

/**
 * 処理名: ゲスト側ステップ一覧生成
 * 処理概要: 現在の診断状態に基づきクライアント側の接続進捗ステップ配列を構築する。
 * 実装理由: ゲストがどの段階で待機・停滞しているかを視覚的に把握できるようにするため。
 * @param stage 現在のステージ
 * @param relay リレーサマリー
 * @param peers ピアサマリー
 * @param stalledStage 停滞箇所ラベル
 * @returns 進捗ステップ配列
 */
function buildGuestSteps(
  stage: ConnectionStage,
  relay: RelaySummary,
  peers: PeerSummary,
  stalledStage: string | null,
): ConnectionStep[] {
  const relayDetail = relay.total > 0 ? `${relay.open}/${relay.total} 接続` : '探索中';
  const channel = resolveGuestChannelStep(stage, stalledStage);
  return [
    { id: 'init', label: 'シグナリング開始', status: 'done' },
    {
      id: 'relay',
      label: STAGE_LABEL_RELAY,
      status: resolveRelayStepStatus(stage, relay, stalledStage),
      detail: relayDetail,
    },
    {
      id: 'peer',
      label: 'ホスト探索・P2P 接続',
      status: resolveGuestPeerStepStatus(stage, relay, stalledStage),
      detail: resolveGuestPeerDetail(stage, relay, peers),
    },
    {
      id: 'channel',
      label: 'データチャネル確立・ロビー同期',
      status: channel.status,
      detail: channel.detail,
    },
  ];
}

/**
 * 処理名: ホストゲスト待機ステップ状態解決
 * 処理概要: ホスト側のゲスト待機・P2P 確立ステップの状態と詳細文言を返す。
 * 実装理由: ホスト側ステップ構築のネストと複雑度を低減するため。
 * @param stage 現在のステージ
 * @param relay リレーサマリー
 * @param peers ピアサマリー
 * @param stalledStage 停滞箇所ラベル
 * @returns ステップ状態と詳細文言
 */
function resolveHostGuestStep(
  stage: ConnectionStage,
  relay: RelaySummary,
  peers: PeerSummary,
  stalledStage: string | null,
): { status: ConnectionStepStatus; detail: string } {
  if (peers.directConnected > 0) {
    return { status: 'done', detail: `${peers.directConnected}名 接続済み` };
  }
  const hasP2pStall = Boolean(stalledStage?.includes('P2P'));
  if (stage === 'error' && hasP2pStall) {
    return { status: 'error', detail: '接続失敗' };
  }
  if (hasP2pStall) {
    return { status: 'stalled', detail: `${peers.peerCount}名 P2P 交渉中` };
  }
  if (peers.peerCount > 0) {
    return { status: 'active', detail: `${peers.peerCount}名 P2P 交渉中` };
  }
  if (relay.open > 0) {
    return { status: 'active', detail: 'ゲスト待機中' };
  }
  return { status: 'pending', detail: 'リレー待ち' };
}

/**
 * 処理名: ホスト側ステップ一覧生成
 * 処理概要: 現在の診断状態に基づきホスト側の待機・接続進捗ステップ配列を構築する。
 * 実装理由: ホストがロビー画面上でリレー状態とゲスト接続状態を把握できるようにするため。
 * @param stage 現在のステージ
 * @param relay リレーサマリー
 * @param peers ピアサマリー
 * @param stalledStage 停滞箇所ラベル
 * @returns 進捗ステップ配列
 */
function buildHostSteps(
  stage: ConnectionStage,
  relay: RelaySummary,
  peers: PeerSummary,
  stalledStage: string | null,
): ConnectionStep[] {
  const relayDetail = relay.total > 0 ? `${relay.open}/${relay.total} 接続` : '接続中';
  const guest = resolveHostGuestStep(stage, relay, peers, stalledStage);
  return [
    { id: 'init', label: 'ルームID発行・招待準備', status: 'done' },
    {
      id: 'relay',
      label: STAGE_LABEL_RELAY,
      status: resolveRelayStepStatus(stage, relay, stalledStage),
      detail: relayDetail,
    },
    {
      id: 'guest',
      label: 'ゲスト接続待機・P2P 確立',
      status: guest.status,
      detail: guest.detail,
    },
  ];
}

/**
 * 処理名: 接続中・待機中ステータス文言決定
 * 処理概要: ロールとステージから簡潔な日本語ステータスラベルを返す。
 * 実装理由: 診断パネルヘッダーに現在の状態を一目で表示するため。
 * @param role ホストまたはゲスト
 * @param stage 現在のステージ
 * @param relay リレーサマリー
 * @param peers ピアサマリー
 * @returns ステータスラベル
 */
function resolveStatusLabel(
  role: ConnectionRole,
  stage: ConnectionStage,
  relay: RelaySummary,
  peers: PeerSummary,
): string {
  if (stage === 'error') return '通信エラー・停止中';
  if (stage === 'disconnected') return 'ホストから切断されました';
  if (stage === 'connected') {
    return role === 'host' ? `ゲスト接続中 (${peers.directConnected}名)` : 'ホストに接続済み';
  }
  if (stage === 'relay_connecting') return `リレーサーバーへ接続中 (${relay.open}/${relay.total || '?'})`;
  if (stage === 'peer_connecting') return 'P2P 接続（ICE / NAT 越え）交渉中';
  if (stage === 'waiting_peer') {
    return role === 'host' ? 'ゲストからの接続を待機中' : 'ホストの応答を待機中';
  }
  return '接続準備中';
}

/**
 * 処理名: 診断結果判定
 * 処理概要: オンライン状態・エラー・リレー・ICE・経過時間からステージと停滞案内を決定する。
 * 実装理由: evaluateConnectionDiagnostics の認知的複雑度を下げ、判定優先度を明確化するため。
 * @param input 診断入力
 * @param relaySummary リレーサマリー
 * @param peerSummary ピアサマリー
 * @returns 判定結果
 */
function resolveDiagnosticsOutcome(
  input: EvaluateDiagnosticsInput,
  relaySummary: RelaySummary,
  peerSummary: PeerSummary,
): DiagnosticsEvaluationOutcome {
  if (!input.online) {
    return {
      stage: 'error',
      stalledStage: 'ネットワーク（オフライン）',
      stalledReason: '端末がインターネットに接続されていません。',
      advice: ['インターネット接続（Wi-Fi / モバイルデータ通信）が有効になっているか確認してください。'],
    };
  }
  if (input.disconnected) {
    return {
      stage: 'disconnected',
      stalledStage: 'ホスト接続',
      stalledReason: 'ホストがルームから退出したか、通信が切断されました。',
      advice: [
        'ホストがまだロビーを開いている場合はルームIDを確認して再参加してください。',
        'タブを閉じた場合はホストに新しいルームの開設を依頼してください。',
      ],
    };
  }
  if (input.lastError) {
    return resolveErrorGuidance(input.lastError);
  }
  const connected =
    (input.role === 'guest' && input.hostHelloReceived) || (input.role === 'host' && peerSummary.directConnected > 0);
  if (connected) {
    return { stage: 'connected', stalledStage: null, stalledReason: null, advice: [] };
  }
  return resolvePendingOutcome(input, relaySummary, peerSummary);
}

/**
 * 処理名: リレー待機中判定
 * 処理概要: リレー未接続状態がしきい値を超えた場合に停滞案内を返す。
 * 実装理由: resolvePendingOutcome の認知的複雑度を下げるため。
 * @param elapsedSec 経過秒数
 * @returns リレー待機中の判定結果
 */
function resolveRelayPending(elapsedSec: number): DiagnosticsEvaluationOutcome {
  const stalled = elapsedSec >= RELAY_STALL_SEC;
  return {
    stage: 'relay_connecting',
    stalledStage: stalled ? STAGE_LABEL_RELAY : null,
    stalledReason: stalled ? `リレーサーバーに ${Math.floor(elapsedSec)} 秒間接続できていません。` : null,
    advice: stalled ? RELAY_ADVICE : [],
  };
}

/**
 * 処理名: ICE 交渉中判定
 * 処理概要: ICE 交渉中がしきい値を超えた場合に NAT 越え停滞案内を返す。
 * 実装理由: resolvePendingOutcome の認知的複雑度を下げるため。
 * @param elapsedSec 経過秒数
 * @returns ICE 交渉中の判定結果
 */
function resolveIcePending(elapsedSec: number): DiagnosticsEvaluationOutcome {
  const stalled = elapsedSec >= ICE_STALL_SEC;
  return {
    stage: 'peer_connecting',
    stalledStage: stalled ? STAGE_LABEL_ICE : null,
    stalledReason: stalled ? `P2P 接続の交渉が ${Math.floor(elapsedSec)} 秒以上停滞しています。` : null,
    advice: stalled ? ICE_NAT_ADVICE : [],
  };
}

/**
 * 処理名: 待機・交渉中ステージ判定
 * 処理概要: 接続完了前のリレー・ICE・ホスト応答待ちの停滞判定を行う。
 * 実装理由: 優先順位付きの条件分岐を小さく保ち、各しきい値判定をテストしやすくするため。
 * @param input 診断入力
 * @param relaySummary リレーサマリー
 * @param peerSummary ピアサマリー
 * @returns 待機中の判定結果
 */
function resolvePendingOutcome(
  input: EvaluateDiagnosticsInput,
  relaySummary: RelaySummary,
  peerSummary: PeerSummary,
): DiagnosticsEvaluationOutcome {
  const hasFailedIce = peerSummary.iceStates.some(
    (p) => p.iceConnectionState === 'failed' || p.connectionState === 'failed',
  );
  if (hasFailedIce) {
    return {
      stage: 'error',
      stalledStage: STAGE_LABEL_ICE,
      stalledReason: 'ICE 接続に失敗しました。回線の NAT 制限により直接通信できません。',
      advice: ICE_NAT_ADVICE,
    };
  }
  if (relaySummary.open === 0) return resolveRelayPending(input.elapsedSec);
  const hasCheckingIce = peerSummary.iceStates.some(
    (p) => p.iceConnectionState === 'checking' || p.connectionState === 'connecting',
  );
  if (hasCheckingIce) return resolveIcePending(input.elapsedSec);
  const hostWaitStalled = input.role === 'guest' && input.elapsedSec >= GUEST_HOST_WAIT_STALL_SEC;
  return {
    stage: 'waiting_peer',
    stalledStage: hostWaitStalled ? 'ホストからの応答待機' : null,
    stalledReason: hostWaitStalled
      ? `リレー接続は正常ですが、${Math.floor(input.elapsedSec)} 秒間ホストからの応答がありません。`
      : null,
    advice: hostWaitStalled ? HOST_WAIT_ADVICE : [],
  };
}

/**
 * 処理名: 通信診断評価
 * 処理概要: 現在のリレー・ピア・経過時間・エラー情報から通信状況、停滞箇所、対処方法を算出する。
 * 実装理由: ホスト・ゲスト双方の接続待機画面で共通の診断ロジックを利用し、停滞を正確に可視化するため。
 * @param input 診断評価の入力状態
 * @returns 算出された接続診断スナップショット
 */
export function evaluateConnectionDiagnostics(input: EvaluateDiagnosticsInput): ConnectionDiagnostics {
  const relaySummary = buildRelaySummary(input.relaySockets);
  const peerSummary = buildPeerSummary(input.peers);
  const outcome = resolveDiagnosticsOutcome(input, relaySummary, peerSummary);
  const steps =
    input.role === 'host'
      ? buildHostSteps(outcome.stage, relaySummary, peerSummary, outcome.stalledStage)
      : buildGuestSteps(outcome.stage, relaySummary, peerSummary, outcome.stalledStage);

  return {
    role: input.role,
    roomId: input.roomId,
    stage: outcome.stage,
    statusLabel: resolveStatusLabel(input.role, outcome.stage, relaySummary, peerSummary),
    elapsedSec: Math.max(0, Math.floor(input.elapsedSec)),
    relaySummary,
    peerSummary,
    lastError: input.lastError,
    stalledStage: outcome.stalledStage,
    stalledReason: outcome.stalledReason,
    advice: outcome.advice,
    steps,
  };
}
