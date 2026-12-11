export interface LagEntitySample {
  id: string;
  x: number;
  y: number;
}

interface LagFrame {
  timeSec: number;
  positions: Map<string, { x: number; y: number }>;
}

/**
 * 仕様 5.2節: ホスト権威のラグ補償用 200ms 位置履歴バッファ
 */
export class LagCompensationBuffer {
  private frames: LagFrame[] = [];

  /**
   * 処理名: コンストラクタ
   * 処理概要: ラグ補償用の最大履歴保持時間（秒）を設定して初期化する。
   * 実装理由: 仕様で定められた200msウィンドウに応じた履歴保持期間を制御可能にするため。
   * @param maxHistorySec 保持する最大履歴時間（秒）
   */
  constructor(private readonly maxHistorySec = 0.2) {}

  /**
   * 処理名: フレーム位置履歴記録
   * 処理概要: 指定時刻の全エンティティ座標をスナップショットとして蓄積し、保持期間外の古い履歴を破棄する。
   * 実装理由: ヒット判定時にクライアントのRTT分だけ過去の正確な座標を復元できるようにするため。
   * @param timeSec 記録時刻（秒）
   * @param entities 記録対象のエンティティ位置サンプル配列
   */
  recordFrame(timeSec: number, entities: LagEntitySample[]): void {
    const positions = new Map<string, { x: number; y: number }>();
    for (const e of entities) {
      positions.set(e.id, { x: e.x, y: e.y });
    }
    const cutoff = timeSec - this.maxHistorySec;
    let expiredCount = 0;
    for (const frame of this.frames) {
      if (frame.timeSec < cutoff) {
        expiredCount++;
      } else {
        break;
      }
    }
    if (expiredCount > 0) {
      this.frames.splice(0, expiredCount);
    }
    this.frames.push({ timeSec, positions });
  }

  /**
   * 処理名: 指定時刻位置取得
   * 処理概要: 履歴バッファから指定エンティティの過去時刻における座標を補間して返す。
   * 実装理由: ラグ補償による公平な命中判定をホスト側で再現するため。
   * @param entityId 対象エンティティID
   * @param targetTimeSec 取得対象時刻（秒）
   * @returns 推定座標、または履歴が存在しない場合は null
   */
  getPositionAt(entityId: string, targetTimeSec: number): { x: number; y: number } | null {
    if (this.frames.length === 0) return null;
    if (targetTimeSec <= this.frames[0].timeSec) {
      return this.frames[0].positions.get(entityId) ?? null;
    }
    const last = this.frames[this.frames.length - 1];
    if (targetTimeSec >= last.timeSec) {
      return last.positions.get(entityId) ?? null;
    }

    for (let i = 0; i < this.frames.length - 1; i++) {
      const a = this.frames[i];
      const b = this.frames[i + 1];
      if (targetTimeSec >= a.timeSec && targetTimeSec <= b.timeSec) {
        return this.interpolateFrames(a, b, entityId, targetTimeSec);
      }
    }
    return null;
  }

  /**
   * 2フレーム間の線形位置補間
   * 指定時刻に対応する2つの履歴フレームからエンティティ座標を線形補間する。
   * getPositionAtの認知的複雑度を下げ、補間計算を独立させるために実装。
   * @param a 開始フレーム
   * @param b 終了フレーム
   * @param entityId 対象エンティティID
   * @param targetTimeSec 補間対象時刻（秒）
   * @returns 補間された座標、または存在しない場合は null
   */
  private interpolateFrames(
    a: LagFrame,
    b: LagFrame,
    entityId: string,
    targetTimeSec: number,
  ): { x: number; y: number } | null {
    const pa = a.positions.get(entityId);
    const pb = b.positions.get(entityId);
    if (!pa) return pb ?? null;
    if (!pb) return pa;
    const span = Math.max(1e-6, b.timeSec - a.timeSec);
    const t = (targetTimeSec - a.timeSec) / span;
    return {
      x: pa.x + (pb.x - pa.x) * t,
      y: pa.y + (pb.y - pa.y) * t,
    };
  }
}
