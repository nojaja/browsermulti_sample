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

  constructor(private readonly maxHistorySec = 0.2) {}

  recordFrame(timeSec: number, entities: LagEntitySample[]): void {
    const positions = new Map<string, { x: number; y: number }>();
    for (const e of entities) {
      positions.set(e.id, { x: e.x, y: e.y });
    }
    this.frames.push({ timeSec, positions });

    const cutoff = timeSec - this.maxHistorySec;
    while (this.frames.length > 1 && this.frames[0].timeSec < cutoff) {
      this.frames.shift();
    }
  }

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
    return null;
  }
}
