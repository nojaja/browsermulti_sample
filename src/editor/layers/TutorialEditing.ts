import {
  createDefaultTutorialConfig,
  createDefaultTutorialStep,
  type MapProject,
  type TutorialConfig,
  type TutorialStep,
} from '../../domain/schema/mapSchema';
import type { MapEditorStore } from '../MapEditorStore';
import { replaceFieldsCommand } from './EditCommands';

/** チュートリアル選択詳細（開始位置または個別ステップ） */
export type TutorialSelectionDetail =
  | {
      kind: 'tutorial_start';
      x: number;
      y: number;
      angleRad: number;
      nextMapId: string;
    }
  | {
      kind: 'tutorial_step';
      index: number;
      step: TutorialStep;
    };

/**
 * チュートリアルレイヤーの編集操作（開始位置・ステップ一覧・目標地点の選択/追加/移動/削除）を担当する
 */
export class TutorialEditor {
  private readonly store: MapEditorStore;
  private selected: { kind: 'start' } | { kind: 'step'; index: number } | null = null;

  /**
   * チュートリアル編集コントローラを初期化する
   * @param store マップエディタストア
   */
  constructor(store: MapEditorStore) {
    this.store = store;
  }

  /**
   * 選択状態を解除する
   */
  clearSelection(): void {
    this.selected = null;
  }

  /**
   * チュートリアル設定が無ければ既定値で初期化する
   * @returns 有効な TutorialConfig
   */
  ensureConfig(): TutorialConfig {
    const existing = this.store.getProject().tutorial;
    if (existing) return existing;
    const created = createDefaultTutorialConfig();
    this.applyTutorial(created);
    return created;
  }

  /**
   * チュートリアル全体設定（enabled / startX / startY / startAngleRad / nextMapId）を更新する
   * @param patch 更新フィールド
   */
  updateMeta(patch: Partial<Omit<TutorialConfig, 'steps'>>): void {
    const cur = this.ensureConfig();
    const next: TutorialConfig = { ...cur, ...patch };
    this.applyTutorial(next);
  }

  /**
   * 新規チュートリアルステップを末尾に追加して選択状態にする
   * @param wx 目標 X 座標（省略時は直前ステップの右隣）
   * @param wy 目標 Y 座標（省略時は直前ステップと同じ Y）
   * @returns 追加されたステップのインデックス
   */
  addStep(wx?: number, wy?: number): number {
    const cur = this.ensureConfig();
    const prev = cur.steps[cur.steps.length - 1];
    const x = wx ?? (prev?.targetZone ? prev.targetZone.x + 50 : cur.startX + 40);
    const y = wy ?? (prev?.targetZone ? prev.targetZone.y : cur.startY);
    const newStep = createDefaultTutorialStep(cur.steps.length + 1, x, y);
    const next: TutorialConfig = { ...cur, steps: [...cur.steps, newStep] };
    this.applyTutorial(next);
    const newIndex = next.steps.length - 1;
    this.selected = { kind: 'step', index: newIndex };
    return newIndex;
  }

  /**
   * 指定インデックスのステップを更新する
   * @param index ステップ番号（0 始まり）
   * @param patch 更新内容
   * @returns 更新できた場合は true
   */
  updateStep(index: number, patch: Partial<TutorialStep>): boolean {
    const cur = this.store.getProject().tutorial;
    if (!cur || index < 0 || index >= cur.steps.length) return false;
    const steps = cur.steps.map((s, i) => (i === index ? { ...s, ...patch } : s));
    this.applyTutorial({ ...cur, steps });
    return true;
  }

  /**
   * 指定インデックスのステップを削除する
   * @param index ステップ番号（0 始まり）
   * @returns 削除できた場合は true
   */
  deleteStep(index: number): boolean {
    const cur = this.store.getProject().tutorial;
    if (!cur || index < 0 || index >= cur.steps.length) return false;
    const steps = cur.steps.filter((_, i) => i !== index);
    this.applyTutorial({ ...cur, steps });
    if (steps.length === 0) {
      this.selected = null;
    } else {
      this.selected = { kind: 'step', index: Math.min(index, steps.length - 1) };
    }
    return true;
  }

  /**
   * 指定ステップの表示順を前後へ移動する
   * @param index 移動元インデックス
   * @param delta 移動量（-1: 上へ / +1: 下へ）
   * @returns 移動できた場合は true
   */
  moveStep(index: number, delta: -1 | 1): boolean {
    const cur = this.store.getProject().tutorial;
    const target = index + delta;
    if (!cur || index < 0 || index >= cur.steps.length || target < 0 || target >= cur.steps.length) return false;
    const steps = cur.steps.slice();
    const [item] = steps.splice(index, 1);
    steps.splice(target, 0, item);
    this.applyTutorial({ ...cur, steps });
    this.selected = { kind: 'step', index: target };
    return true;
  }

  /**
   * 開始地点を選択する
   */
  selectStart(): void {
    this.ensureConfig();
    this.selected = { kind: 'start' };
  }

  /**
   * 指定ステップを選択する
   * @param index ステップ番号（0 始まり）
   */
  selectStep(index: number): void {
    const cur = this.store.getProject().tutorial;
    if (!cur || index < 0 || index >= cur.steps.length) return;
    this.selected = { kind: 'step', index };
  }

  /**
   * ワールド座標に最も近いチュートリアル開始地点またはステップ目標地点を選択する
   * @param wx ワールド X
   * @param wy ワールド Y
   * @param hitRadius 判定半径 [m]
   * @returns 選択された詳細（見つからなければ null）
   */
  selectAt(wx: number, wy: number, hitRadius = 18): TutorialSelectionDetail | null {
    const cur = this.store.getProject().tutorial;
    if (!cur) {
      this.selected = null;
      return null;
    }
    let bestDist = hitRadius;
    let best: { kind: 'start' } | { kind: 'step'; index: number } | null = null;

    const startDist = Math.hypot(cur.startX - wx, cur.startY - wy);
    if (startDist <= bestDist) {
      bestDist = startDist;
      best = { kind: 'start' };
    }

    for (let i = 0; i < cur.steps.length; i++) {
      const tz = cur.steps[i].targetZone;
      if (!tz) continue;
      const d = Math.hypot(tz.x - wx, tz.y - wy);
      const r = Math.max(hitRadius, tz.radius ?? 6);
      if (d <= r && d <= bestDist) {
        bestDist = d;
        best = { kind: 'step', index: i };
      }
    }

    this.selected = best;
    return this.getDetail();
  }

  /**
   * 選択中の開始地点またはステップ目標地点を指定ワールド座標へ移動する
   * @param wx 移動先 X
   * @param wy 移動先 Y
   * @returns 移動できた場合は true
   */
  moveSelectedTo(wx: number, wy: number): boolean {
    const cur = this.store.getProject().tutorial;
    if (!cur || !this.selected) return false;
    const rx = Math.round(wx);
    const ry = Math.round(wy);
    if (this.selected.kind === 'start') {
      this.applyTutorial({ ...cur, startX: rx, startY: ry });
      return true;
    }
    const idx = this.selected.index;
    const step = cur.steps[idx];
    if (!step) return false;
    const prevRadius = step.targetZone?.radius ?? 6;
    const steps = cur.steps.map((s, i) => (i === idx ? { ...s, targetZone: { x: rx, y: ry, radius: prevRadius } } : s));
    this.applyTutorial({ ...cur, steps });
    return true;
  }

  /**
   * 選択中のステップを削除する
   * @returns 削除した場合は true
   */
  remove(): boolean {
    if (this.selected?.kind !== 'step') return false;
    return this.deleteStep(this.selected.index);
  }

  /**
   * 現在の選択詳細を返す
   * @returns 選択詳細（未選択時は null）
   */
  getDetail(): TutorialSelectionDetail | null {
    const cur = this.store.getProject().tutorial;
    if (!cur || !this.selected) return null;
    if (this.selected.kind === 'start') {
      return {
        kind: 'tutorial_start',
        x: cur.startX,
        y: cur.startY,
        angleRad: cur.startAngleRad ?? 0,
        nextMapId: cur.nextMapId ?? 'shibuya',
      };
    }
    const step = cur.steps[this.selected.index];
    if (!step) return null;
    return { kind: 'tutorial_step', index: this.selected.index, step };
  }

  /**
   * tutorial フィールド更新をストアへ適用する（ドラッグ中は一時反映、通常時は Undo 履歴へ積む）
   * @param next 更新後の TutorialConfig
   */
  private applyTutorial(next: TutorialConfig): void {
    const prev: Pick<MapProject, 'tutorial'> = { tutorial: this.store.getProject().tutorial };
    this.store.applyOrTransient(replaceFieldsCommand(prev, { tutorial: next }));
  }
}
