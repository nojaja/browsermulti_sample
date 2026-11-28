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

/**
 * 仕様 3.3 & 1: 上部中央通知スタック（車両名プレートバナー・キルログ／アイテム取得・WASTED!）と左下チャットログ
 */
export class NotificationStack {
  private vehicleBanner: VehicleBannerState | null = null;
  private centerNotices: CenterNoticeItem[] = [];
  private chatMessages: ChatMessageItem[] = [];
  private wastedVisible = false;
  private nextId = 1;

  showVehicleBanner(vehicleName: string, durationSec = 2.6): void {
    this.vehicleBanner = { text: vehicleName, ttl: durationSec };
  }

  pushCenterNotice(text: string, kind: 'kill' | 'pickup' | 'busted' | 'biome', durationSec = 4.0): void {
    this.centerNotices.unshift({ id: this.nextId++, text, kind, ttl: durationSec });
    if (this.centerNotices.length > 4) {
      this.centerNotices.length = 4;
    }
  }

  setWasted(visible: boolean): void {
    this.wastedVisible = visible;
  }

  pushChatMessage(
    senderId: string,
    senderName: string,
    colorHex: string,
    text: string,
    durationSec = 8.0
  ): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.chatMessages.push({
      id: this.nextId++,
      senderId,
      senderName,
      colorHex,
      text: trimmed,
      ttl: durationSec,
    });
    if (this.chatMessages.length > 6) {
      this.chatMessages.shift();
    }
  }

  update(dt: number): void {
    if (this.vehicleBanner) {
      this.vehicleBanner.ttl -= dt;
      if (this.vehicleBanner.ttl <= 0) {
        this.vehicleBanner = null;
      }
    }

    for (let i = this.centerNotices.length - 1; i >= 0; i--) {
      this.centerNotices[i].ttl -= dt;
      if (this.centerNotices[i].ttl <= 0) {
        this.centerNotices.splice(i, 1);
      }
    }

    for (let i = this.chatMessages.length - 1; i >= 0; i--) {
      this.chatMessages[i].ttl -= dt;
      if (this.chatMessages[i].ttl <= 0) {
        this.chatMessages.splice(i, 1);
      }
    }
  }

  getLayoutState(): NotificationLayoutState {
    return {
      vehicleBanner: this.vehicleBanner ? { ...this.vehicleBanner } : null,
      centerNotices: this.centerNotices.map((n) => ({ ...n })),
      wastedVisible: this.wastedVisible,
      chatMessages: this.chatMessages.map((c) => ({ ...c })),
    };
  }
}
