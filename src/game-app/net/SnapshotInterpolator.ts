import type { SnapshotEntity } from './BinaryProtocol';

/** 受信時刻と数値ID別の描画状態を保持する履歴の1フレーム。 */
interface TimedSnapshot {
  timeMs: number;
  byId: Map<number, SnapshotEntity>;
}

/**
 * 処理名: 最短角度線形補間
 * 処理概要: 2つの角度（ラジアン）の間を最短回転方向で線形補間する。
 * 実装理由: 0〜2π境界を跨ぐ際に回転が逆回りする不自然な補間を防ぐため。
 * @param a 開始角度（ラジアン）
 * @param b 終了角度（ラジアン）
 * @param t 補間係数（0.0〜1.0）
 * @returns 補間された角度（ラジアン）
 */
function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}

/**
 * 処理名: エンティティ補間バッファ
 * 処理概要: 受信したスナップショットを一定遅延（50〜100ms）で保持し、滑らかな補間結果を生成する。
 * 実装理由: ネットワークジッタによるゲスト側表示のカクつきを吸収するため。
 */
export class SnapshotInterpolator {
  private buffer: TimedSnapshot[] = [];

  /**
   * 処理名: コンストラクタ
   * 処理概要: 補間遅延時間（ミリ秒）を設定してバッファを初期化する。
   * 実装理由: 通信環境に応じた補間遅延ウィンドウを調整可能にするため。
   * @param delayMs 補間遅延時間（ミリ秒）
   */
  constructor(private delayMs = 80) {}

  /**
   * 補間バッファを空にする（リプレイシーク時のワープ・残像防止）。
   */
  clear(): void {
    this.buffer.length = 0;
  }

  /**
   * 処理名: スナップショット追加
   * 処理概要: 受信時刻とエンティティ群をマップ化してバッファ末尾へ追加し、上限超過分を破棄する。
   * 実装理由: 補間に必要な直近スナップショット履歴を一定サイズで維持するため。
   * @param timeMs 受信時刻（ミリ秒）
   * @param entities 受信したスナップショットエンティティ配列
   */
  pushSnapshot(timeMs: number, entities: SnapshotEntity[]): void {
    const byId = new Map<number, SnapshotEntity>();
    for (const e of entities) {
      byId.set(e.numericId, e);
    }
    this.buffer.push({ timeMs, byId });
    if (this.buffer.length > 20) {
      this.buffer.shift();
    }
  }

  /**
   * 補間対象時刻を挟む前後スナップショット探索
   * バッファ内から renderTime を包含する隣接スナップショットのペアを返す。
   * sampleメソッドの認知的複雑度を下げ、探索ロジックを分離するために実装。
   * @param renderTime 補間対象の描画時刻（ミリ秒）
   * @param last バッファ末尾のスナップショット
   * @returns [直前スナップショット, 直後スナップショット] のタプル
   */
  private findBracket(renderTime: number, last: TimedSnapshot): [TimedSnapshot, TimedSnapshot] {
    for (let i = 0; i < this.buffer.length - 1; i++) {
      if (this.buffer[i].timeMs <= renderTime && this.buffer[i + 1].timeMs >= renderTime) {
        return [this.buffer[i], this.buffer[i + 1]];
      }
    }
    return [this.buffer[0], last];
  }

  /**
   * 処理名: 補間スナップショットサンプリング
   * 処理概要: 現在時刻から遅延時間を引いた描画時刻における全エンティティの補間状態を算出する。
   * 実装理由: フレームレートに応じた滑らかな位置・角度補間をゲスト側へ提供するため。
   * @param nowMs 現在時刻（ミリ秒）
   * @returns 補間されたスナップショットエンティティ配列
   */
  sample(nowMs: number): SnapshotEntity[] {
    if (this.buffer.length === 0) return [];
    const renderTime = nowMs - this.delayMs;

    if (renderTime <= this.buffer[0].timeMs) {
      return Array.from(this.buffer[0].byId.values());
    }
    const last = this.buffer[this.buffer.length - 1];
    if (renderTime >= last.timeMs) {
      return Array.from(last.byId.values());
    }

    const [prev, next] = this.findBracket(renderTime, last);

    const span = Math.max(1, next.timeMs - prev.timeMs);
    const alpha = Math.max(0, Math.min(1, (renderTime - prev.timeMs) / span));

    const out: SnapshotEntity[] = [];
    for (const [id, b] of next.byId) {
      const a = prev.byId.get(id);
      if (!a) {
        out.push(b);
      } else {
        out.push({
          numericId: b.numericId,
          kind: b.kind,
          x: a.x + (b.x - a.x) * alpha,
          y: a.y + (b.y - a.y) * alpha,
          z: a.z + (b.z - a.z) * alpha,
          angle: lerpAngle(a.angle, b.angle, alpha),
          vx: a.vx + (b.vx - a.vx) * alpha,
          vy: a.vy + (b.vy - a.vy) * alpha,
          flags: b.flags,
        });
      }
    }
    return out;
  }
}
