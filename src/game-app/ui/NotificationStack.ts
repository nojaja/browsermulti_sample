export interface VehicleBannerState {
  text: string;
  ttl: number;
}

export interface CenterNoticeItem {
  id: number;
  text: string;
  kind: 'kill' | 'pickup' | 'busted' | 'biome';
  ttl: number;
}

export interface ChatMessageItem {
  id: number;
  senderId: string;
  senderName: string;
  colorHex: string;
  text: string;
  ttl: number;
}

export interface NotificationLayoutState {
  vehicleBanner: VehicleBannerState | null;
  centerNotices: CenterNoticeItem[];
  wastedVisible: boolean;
  chatMessages: ChatMessageItem[];
}

/** 同時に残す中央通知の最大数 */
const MAX_CENTER_NOTICES = 4;

/** 同時に残すチャットの最大行数 */
const MAX_CHAT_MESSAGES = 6;

/**
 * 残り時間を減らし、期限切れを除いた一覧を返す
 * @param items 通知の一覧
 * @param dt フレーム経過時間（秒）
 * @returns 残っている通知
 */
function tickDown<T extends { ttl: number }>(items: readonly T[], dt: number): T[] {
  return items.map((item) => ({ ...item, ttl: item.ttl - dt })).filter((item) => item.ttl > 0);
}

/** 死亡時中央オーバーレイ文言 */
export const WASTED_OVERLAY_TEXT = 'おだぶつだ！';

/**
 * 仕様 3.3 & 1: 上部中央通知スタック（車両名プレートバナー・キルログ／アイテム取得・おだぶつだ！）と左下チャットログ
 */
export class NotificationStack {
  private vehicleBanner: VehicleBannerState | null = null;
  private centerNotices: CenterNoticeItem[] = [];
  private chatMessages: ChatMessageItem[] = [];
  private wastedVisible = false;
  private nextId = 1;

  /**
   * 処理名: 車両バナー表示
   * 処理概要: 乗車した車両名を一定時間表示するバナー状態を設定する。
   * 実装理由: プレイヤーがどの車両に乗ったかを画面上部へ分かりやすく表示するため。
   * @param vehicleName 表示する車両名
   * @param durationSec 表示継続時間（秒）
   */
  showVehicleBanner(vehicleName: string, durationSec = 2.6): void {
    this.vehicleBanner = { text: vehicleName, ttl: durationSec };
  }

  /**
   * 処理名: 中央通知追加
   * 処理概要: キルログやアイテム取得通知を先頭に追加し、最大4件を超えた古い通知を切り捨てる。
   * 実装理由: 重要なイベント通知を最新4件に絞って視認性を維持するため。
   * @param text 通知テキスト
   * @param kind 通知種別（kill / pickup / busted / biome）
   * @param durationSec 表示継続時間（秒）
   */
  pushCenterNotice(text: string, kind: 'kill' | 'pickup' | 'busted' | 'biome', durationSec = 7.0): void {
    const notice: CenterNoticeItem = { id: this.nextId++, text, kind, ttl: durationSec };
    this.centerNotices = [notice, ...this.centerNotices].slice(0, MAX_CENTER_NOTICES);
  }

  /**
   * 処理名: WASTED表示設定
   * 処理概要: WASTEDオーバーレイの表示/非表示フラグを切り替える。
   * 実装理由: プレイヤーの死亡・リスポーン状態に合わせて演出を制御するため。
   * @param visible 表示する場合は true
   */
  setWasted(visible: boolean): void {
    this.wastedVisible = visible;
  }

  /**
   * 処理名: チャットメッセージ追加
   * 処理概要: 送信されたチャットメッセージを履歴末尾へ追加し、最大6件を超えた古い行を削除する。
   * 実装理由: 画面左下のチャットログ領域が肥大化するのを防ぐため。
   * @param senderId 送信者ID
   * @param senderName 送信者表示名
   * @param colorHex 送信者カラーコード
   * @param text メッセージ本文
   * @param durationSec 表示継続時間（秒）
   */
  pushChatMessage(senderId: string, senderName: string, colorHex: string, text: string, durationSec = 8.0): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    const message: ChatMessageItem = {
      id: this.nextId++,
      senderId,
      senderName,
      colorHex,
      text: trimmed,
      ttl: durationSec,
    };
    this.chatMessages = [...this.chatMessages, message].slice(-MAX_CHAT_MESSAGES);
  }

  /**
   * 処理名: 通知タイマー更新
   * 処理概要: 車両バナー・中央通知・チャットメッセージの残存時間を減算し、期限切れの項目を削除する。
   * 実装理由: 一定時間経過後に通知を自動でフェードアウト・消去するため。
   * @param dt フレーム経過時間（秒）
   */
  update(dt: number): void {
    if (this.vehicleBanner) {
      this.vehicleBanner.ttl -= dt;
      if (this.vehicleBanner.ttl <= 0) {
        this.vehicleBanner = null;
      }
    }
    this.centerNotices = tickDown(this.centerNotices, dt);
    this.chatMessages = tickDown(this.chatMessages, dt);
  }

  /**
   * 処理名: 通知レイアウト状態取得
   * 処理概要: 現在表示中のバナー・中央通知・WASTED・チャットメッセージのコピーを返す。
   * 実装理由: 外部から内部状態を破壊されずにHUD描画へ渡せるようにするため。
   * @returns 現在の通知レイアウト状態
   */
  getLayoutState(): NotificationLayoutState {
    return {
      vehicleBanner: this.vehicleBanner ? { ...this.vehicleBanner } : null,
      centerNotices: this.centerNotices.map((n) => ({ ...n })),
      wastedVisible: this.wastedVisible,
      chatMessages: this.chatMessages.map((c) => ({ ...c })),
    };
  }
}
