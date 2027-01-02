import { loadV4MapProject } from '../../map/MapData';
import { packOpfsMapAsTarGz } from '../../map/storage/opfsMapStorage';
import { encodeMapTransferMessages, MapTransferReceiver } from '../net/MapTransferProtocol';
import type { PeerMessageChannel } from '../net/RoomSignaling';
import type { HostSessionEntry } from './screens/LobbyScreens';

/** マップ配布の可否と要求先の確認に必要な接続情報。 */
interface MapTransferContext {
  getMatchInProgress: () => boolean;
  getGuestEventChannel: () => Pick<PeerMessageChannel<string>, 'readyState' | 'send'> | null;
}

/** 試合中またはマップ未検出のためホストが配布を見送り、ロビー待機を指示した場合のエラー */
export class MapWaitLobbyError extends Error {
  readonly mapId: string;
  readonly reason: string;

  /**
   * MapWaitLobbyError を生成する
   * @param mapId 対象マップ ID
   * @param reason ロビー待機となった理由
   */
  constructor(mapId: string, reason: string) {
    super(`Map "${mapId}" transfer deferred (${reason}); waiting in lobby.`);
    this.name = 'MapWaitLobbyError';
    this.mapId = mapId;
    this.reason = reason;
  }
}

/** 対戦接続ごとのマップの事前取得、配布要求、送受信を管理する。 */
export class MatchMapTransfer {
  private readonly receiver = new MapTransferReceiver();

  /**
   * 接続ごとに独立した転送待ち一覧を用意する。
   * @param ctx 試合状態とゲスト側の送信先
   */
  constructor(private readonly ctx: MapTransferContext) {}

  /**
   * ゲスト側でマップ転送への応答を処理する。
   * @param msg 受信したイベント
   * @returns マップ転送の応答であれば true
   */
  handleGuestMessage(msg: Record<string, unknown>): boolean {
    return this.receiver.handleMessage(msg);
  }

  /**
   * ゲスト側: ホストへ map_request を送り tar.gz データを取得する（待機通知を受けた場合は MapWaitLobbyError）
   * @param mapId マップ ID
   * @returns tar.gz バイト列
   */
  async requestMapFromHost(mapId: string): Promise<Uint8Array> {
    const ch = this.ctx.getGuestEventChannel();
    if (!ch || ch.readyState !== 'open') {
      throw new Error('Guest event channel is not open for map transfer');
    }
    const result = await this.receiver.waitForMap(mapId, (json) => ch.send(json));
    if (result.waitLobby) {
      throw new MapWaitLobbyError(mapId, result.reason);
    }
    return result.data;
  }

  /**
   * ロビー設定で通知されたマップを試合開始前に事前取得する
   * @param mapId マップ ID
   */
  prefetchGuestMapIfAvailable(mapId?: string): void {
    if (!mapId || typeof fetch !== 'function') return;
    void loadV4MapProject(mapId, {
      /**
       * 404 時にホストへマップ配布を要求する
       * @param id マップ ID
       * @returns tar.gz バイト列
       */
      onNotFound: (id) => this.requestMapFromHost(id),
    }).catch(() => {});
  }

  /**
   * ホスト側でゲストからの map_request を処理し、試合中の途中参加者には待機を通知する
   * @param hostSession 要求元ゲストのセッション
   * @param mapId 要求されたマップ ID
   */
  async handleHostMapRequest(hostSession: HostSessionEntry, mapId: string): Promise<void> {
    const ch = hostSession.session.eventChannel;
    if (ch.readyState !== 'open') return;
    if (this.ctx.getMatchInProgress() && hostSession.joinedMidGame) {
      ch.send(JSON.stringify({ type: 'map_wait_lobby', mapId, reason: 'match_in_progress' }));
      return;
    }
    const tarGz = await this.resolveMapTarGzForHost(mapId);
    if (!tarGz) {
      if (ch.readyState === 'open') {
        ch.send(JSON.stringify({ type: 'map_wait_lobby', mapId, reason: 'not_found' }));
      }
      return;
    }
    for (const payload of encodeMapTransferMessages(mapId, tarGz)) {
      if (ch.readyState !== 'open') return;
      ch.send(payload);
    }
  }

  /**
   * ホスト配布用に OPFS または静的配信から tar.gz を解決する
   * @param mapId マップ ID
   * @returns tar.gz バイト列（未存在時は null）
   */
  private async resolveMapTarGzForHost(mapId: string): Promise<Uint8Array | null> {
    try {
      let tarGz = await packOpfsMapAsTarGz(mapId);
      if (!tarGz) {
        await loadV4MapProject(mapId).catch(() => null);
        tarGz = await packOpfsMapAsTarGz(mapId);
      }
      return tarGz;
    } catch {
      return null;
    }
  }
}
