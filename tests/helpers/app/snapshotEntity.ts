import type { SnapshotEntity } from '../../../src/game-app/net/BinaryProtocol';

/**
 * 描画・物理フラグを含むスナップショットサンプル。
 * @param values 指定する識別子・位置・フラグ
 * @returns 補完したスナップショットエンティティ
 */
export function entity(values: Pick<SnapshotEntity, 'numericId' | 'kind'> & Partial<SnapshotEntity>): SnapshotEntity {
  return { x: 7, y: 9, z: 2, angle: 0.35, vx: 2, vy: -3, flags: 1, ...values };
}
