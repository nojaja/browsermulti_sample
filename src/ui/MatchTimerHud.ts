/**
 * 仕様 3.2: 自動収納型カウントダウンタイマー（左上）
 * 試合開始直後や残り 10分・5分・1分などの節目タイミングのみ約 10s 間表示し、自動収納する
 */
export class MatchTimerHud {
  private visibleTimerSec = 0;
  private initialized = false;
  private readonly triggeredMilestones = new Set<number>();
  private readonly milestonesSec: number[];
  private readonly displayDurationSec: number;

  /**
   * 処理名: コンストラクタ
   * 処理概要: タイマーを表示する節目タイム配列と表示継続時間を設定して初期化する。
   * 実装理由: 試合ルールやテスト要件に応じて通知タイミングと表示秒数を調整可能にするため。
   * @param milestonesSec 強制表示する残り時間の節目配列（秒）
   * @param displayDurationSec 1回の表示継続時間（秒）
   */
  constructor(
    milestonesSec: number[] = [600, 300, 120, 60, 30, 10],
    displayDurationSec = 10
  ) {
    this.milestonesSec = milestonesSec;
    this.displayDurationSec = displayDurationSec;
  }

  /**
   * 処理名: タイマー状態更新
   * 処理概要: 残り時間（nullはエンドレス）と経過時間を受け取り、節目判定と自動収納タイマーを更新する。
   * 実装理由: 必要なタイミングのみタイマーを表示し画面の視認性を保つため。
   * @param remainingSec 残り時間（秒）、または無制限時は null
   * @param dt フレーム経過時間（秒）
   */
  update(remainingSec: number | null, dt: number): void {
    if (remainingSec === null) {
      this.visibleTimerSec = 0;
      return;
    }

    if (!this.initialized) {
      this.initializeTimer(remainingSec);
      return;
    }

    this.checkMilestones(remainingSec);

    if (this.visibleTimerSec > 0) {
      this.visibleTimerSec = Math.max(0, this.visibleTimerSec - dt);
    }
  }

  /**
   * タイマー表示の初回初期化
   * 初回表示タイマーを設定し、既に通過済みの節目タイムを登録する。
   * 試合途中参加時などに過去のマイルストーンで不要な再表示を防ぐために実装。
   * @param remainingSec 現在の残り時間（秒）
   */
  private initializeTimer(remainingSec: number): void {
    this.initialized = true;
    this.visibleTimerSec = this.displayDurationSec;
    for (const m of this.milestonesSec) {
      if (remainingSec <= m) {
        this.triggeredMilestones.add(m);
      }
    }
  }

  /**
   * 節目タイム到達判定
   * 未発火の節目時間を下回った場合にタイマー表示を再開する。
   * updateメソッドの分岐ネストを減らし見通しを良くするために実装。
   * @param remainingSec 現在の残り時間（秒）
   */
  private checkMilestones(remainingSec: number): void {
    for (const m of this.milestonesSec) {
      if (!this.triggeredMilestones.has(m) && remainingSec <= m) {
        this.triggeredMilestones.add(m);
        this.visibleTimerSec = this.displayDurationSec;
      }
    }
  }

  /**
   * ネットワーク同期された節目チェックポイントを受信した際に強制表示
   */
  triggerCheckpoint(): void {
    this.visibleTimerSec = this.displayDurationSec;
  }

  /**
   * 処理名: タイマー表示状態取得
   * 処理概要: 現在タイマーHUDが画面に表示されるべき状態かを返す。
   * 実装理由: HUD描画側が表示/非表示を判定できるようにするため。
   * @returns 表示中なら true
   */
  isVisible(): boolean {
    return this.visibleTimerSec > 0;
  }

  /**
   * 処理名: 残り時間文字列フォーマット
   * 処理概要: 残り秒数を MM:SS 形式（無制限時は ENDLESS）の文字列へ整形する。
   * 実装理由: LCD風タイマー表示用の統一フォーマットを生成するため。
   * @param remainingSec 残り時間（秒）、または無制限時は null
   * @returns 整形された時間表示文字列
   */
  formatTime(remainingSec: number | null): string {
    if (remainingSec === null) return 'ENDLESS';
    const total = Math.max(0, Math.floor(remainingSec));
    const min = Math.floor(total / 60);
    const sec = total % 60;
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
}
