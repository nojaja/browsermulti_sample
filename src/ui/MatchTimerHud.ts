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

  constructor(
    milestonesSec: number[] = [600, 300, 120, 60, 30, 10],
    displayDurationSec = 10
  ) {
    this.milestonesSec = milestonesSec;
    this.displayDurationSec = displayDurationSec;
  }

  /**
   * 残り時間 (null はエンドレス) と経過 dt を受け取り表示状態を更新
   */
  update(remainingSec: number | null, dt: number): void {
    if (remainingSec === null) {
      this.visibleTimerSec = 0;
      return;
    }

    if (!this.initialized) {
      this.initialized = true;
      this.visibleTimerSec = this.displayDurationSec;
      for (const m of this.milestonesSec) {
        if (remainingSec <= m) {
          this.triggeredMilestones.add(m);
        }
      }
      return;
    }

    for (const m of this.milestonesSec) {
      if (!this.triggeredMilestones.has(m) && remainingSec <= m) {
        this.triggeredMilestones.add(m);
        this.visibleTimerSec = this.displayDurationSec;
      }
    }

    if (this.visibleTimerSec > 0) {
      this.visibleTimerSec = Math.max(0, this.visibleTimerSec - dt);
    }
  }

  /**
   * ネットワーク同期された節目チェックポイントを受信した際に強制表示
   */
  triggerCheckpoint(): void {
    this.visibleTimerSec = this.displayDurationSec;
  }

  isVisible(): boolean {
    return this.visibleTimerSec > 0;
  }

  formatTime(remainingSec: number | null): string {
    if (remainingSec === null) return 'ENDLESS';
    const total = Math.max(0, Math.floor(remainingSec));
    const min = Math.floor(total / 60);
    const sec = total % 60;
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
}
