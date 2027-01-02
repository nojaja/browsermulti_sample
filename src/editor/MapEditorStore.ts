import { precomputeMapProject } from '../domain/index';
import type { MapProject } from '../domain/schema/mapSchema';
import { loadEditorDraftFromIndexedDb, saveEditorDraftToIndexedDb } from '../map/V3RuntimeBridge';

export interface EditorCommand {
  execute(project: MapProject): MapProject;
  undo(project: MapProject): MapProject;
}

/**
 * 処理名: 履歴用の控え
 *
 * 処理概要:
 * spec だけを複製し、残りの項目は元のプロジェクトと共有する
 *
 * 実装理由:
 * 編集は変更した項目を新しい値へ差し替えるため、地形セルなどの大きな配列は複製しなくても履歴の中身が変わらない。
 * マップの保存では ID を直接書き込むため、書き込み先の最上位と spec だけを切り離す
 * @param project 控えるプロジェクト（id と spec 以外は直接書き換えないこと）
 * @returns 控え
 */
function snapshotOf(project: MapProject): MapProject {
  return { ...project, spec: structuredClone(project.spec) };
}

/**
 * 2 つの項目の内容が同じか（配列は差し替わった要素だけを比べる）
 * @param a 項目
 * @param b 項目
 * @returns 内容が同じ場合は true
 */
function hasSameContent(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length && a.every((item, i) => item === b[i] || JSON.stringify(item) === JSON.stringify(b[i]))
    );
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * 2 つのプロジェクトの内容が同じか
 * @param a プロジェクト
 * @param b プロジェクト
 * @returns すべての項目の内容が同じ場合は true
 */
function isSameProject(a: MapProject, b: MapProject): boolean {
  const keys = Object.keys({ ...a, ...b }) as Array<keyof MapProject>;
  return keys.every((key) => hasSameContent(a[key], b[key]));
}

/**
 * マップエディタの状態管理・Undo/Redo・I/O・別タブプレビュー連携ストア
 */
export class MapEditorStore {
  private project: MapProject;
  private readonly undoStack: EditorCommand[] = [];
  private readonly redoStack: EditorCommand[] = [];
  private dragSnapshot: MapProject | null = null;

  /**
   * 初期プロジェクトを複製して保持する
   * @param initialProject 編集開始時のプロジェクト
   */
  constructor(initialProject: MapProject) {
    this.project = structuredClone(initialProject);
  }

  /**
   * 現在のプロジェクトを返す
   * @returns 編集中プロジェクト
   */
  getProject(): MapProject {
    return this.project;
  }

  /**
   * ドラッグ操作の開始時点を記録し、以降の一時更新を 1 回の Undo 単位にまとめる
   */
  beginDragTransaction(): void {
    this.dragSnapshot = snapshotOf(this.project);
  }

  /**
   * Undo 履歴に積まずにプロジェクトを更新する（ドラッグ中のプレビュー用）
   * @param updater 現在のプロジェクトから更新後を返す関数
   */
  applyTransient(updater: (project: MapProject) => MapProject): void {
    this.project = updater(this.project);
  }

  /**
   * ドラッグ開始時点との差分を 1 件の Undo コマンドとして確定する
   * @returns 変更があり履歴に積んだ場合は true
   */
  commitDragTransaction(): boolean {
    if (!this.dragSnapshot) return false;
    const before = this.dragSnapshot;
    const after = snapshotOf(this.project);
    this.dragSnapshot = null;
    if (isSameProject(before, after)) return false;
    this.undoStack.push({
      /**
       * ドラッグ後の状態へ進める
       * @returns ドラッグ後のプロジェクト
       */
      execute: () => snapshotOf(after),
      /**
       * ドラッグ前の状態へ戻す
       * @returns ドラッグ前のプロジェクト
       */
      undo: () => snapshotOf(before),
    });
    this.redoStack.length = 0;
    return true;
  }

  /**
   * ドラッグ操作中かを返す
   * @returns ドラッグトランザクション中の場合は true
   */
  isInDragTransaction(): boolean {
    return this.dragSnapshot !== null;
  }

  /**
   * コマンドを適用して Undo 履歴に積み、Redo 履歴を破棄する
   * @param cmd 適用する編集コマンド
   */
  applyCommand(cmd: EditorCommand): void {
    this.project = cmd.execute(this.project);
    this.undoStack.push(cmd);
    this.redoStack.length = 0;
  }

  /**
   * ドラッグ中は履歴に積まずに反映し、それ以外はコマンドとして適用する
   * @param cmd 編集コマンド
   */
  applyOrTransient(cmd: EditorCommand): void {
    if (this.isInDragTransaction()) this.applyTransient(cmd.execute);
    else this.applyCommand(cmd);
  }

  /**
   * 直前のコマンドを取り消す
   * @returns 取り消した場合は true
   */
  undo(): boolean {
    const cmd = this.undoStack.pop();
    if (!cmd) return false;
    this.project = cmd.undo(this.project);
    this.redoStack.push(cmd);
    return true;
  }

  /**
   * 取り消したコマンドをやり直す
   * @returns やり直した場合は true
   */
  redo(): boolean {
    const cmd = this.redoStack.pop();
    if (!cmd) return false;
    this.project = cmd.execute(this.project);
    this.undoStack.push(cmd);
    return true;
  }

  /**
   * プロジェクトを整形 JSON にする
   * @returns JSON 文字列
   */
  exportJson(): string {
    return JSON.stringify(this.project, null, 2);
  }

  /**
   * 事前計算メタデータ（オブジェクト標高・道路線分・水域セル）を付与して整形 JSON にする
   * @returns 事前計算済み JSON 文字列
   */
  exportPrecompiledJson(): string {
    return JSON.stringify(precomputeMapProject(this.project), null, 2);
  }

  /**
   * JSON を MapProject として読み込み、必須フィールドの型を検証する
   * @param raw JSON 文字列
   * @returns 読み込んだプロジェクト（形式が不正な場合は例外）
   */
  static importJson(raw: string): MapProject {
    const parsed = JSON.parse(raw) as Partial<MapProject>;
    if (
      typeof parsed.version !== 'string' ||
      !parsed.spec ||
      typeof parsed.spec.chunksX !== 'number' ||
      typeof parsed.spec.chunksY !== 'number' ||
      typeof parsed.spec.seed !== 'number' ||
      !Array.isArray(parsed.nodes) ||
      !Array.isArray(parsed.edges)
    ) {
      throw new Error('Invalid MapProject JSON format');
    }
    return parsed as MapProject;
  }

  /**
   * 編集中プロジェクトを IndexedDB のドラフトとして保存する
   * @param dbName データベース名
   */
  async saveDraftToIndexedDb(dbName = 'map-editor-drafts'): Promise<void> {
    await saveEditorDraftToIndexedDb(this.project, dbName);
  }

  /**
   * IndexedDB に保存したドラフトを読み込む
   * @param dbName データベース名
   * @returns 保存済みプロジェクト（無い場合は null）
   */
  static loadDraftFromIndexedDb(dbName = 'map-editor-drafts'): Promise<MapProject | null> {
    return loadEditorDraftFromIndexedDb(dbName);
  }

  /**
   * 別タブの実ゲームプレビューへ現在のプロジェクトと注視チャンクを送信する
   * @param channelName BroadcastChannel 名
   * @param focusCx 注視チャンク X
   * @param focusCy 注視チャンク Y
   */
  broadcastPreview(channelName: string, focusCx: number, focusCy: number): void {
    if (typeof BroadcastChannel === 'undefined') {
      throw new Error('BroadcastChannel is not available in this environment');
    }
    const channel = new BroadcastChannel(channelName);
    try {
      channel.postMessage({
        type: 'MAP_PREVIEW_UPDATE',
        project: this.project,
        focusCx,
        focusCy,
      });
    } finally {
      channel.close();
    }
  }
}
