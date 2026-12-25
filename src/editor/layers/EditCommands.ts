/**
 * 元に戻せる編集コマンドの組み立て
 */
import type { MapProject } from '../../domain/schema/mapSchema';
import type { EditorCommand } from '../MapEditorStore';

type IdListKey = 'nodes' | 'edges' | 'objects';

type IdListItem<K extends IdListKey> = NonNullable<MapProject[K]>[number];

/**
 * 処理名: グラフ差し替えコマンド
 * @param prev 取り消し時に戻すノード・エッジ
 * @param next 実行時に設定するノード・エッジ
 * @returns 編集コマンド
 */
export function replaceGraphCommand(
  prev: Pick<MapProject, 'nodes' | 'edges'>,
  next: Pick<MapProject, 'nodes' | 'edges'>,
): EditorCommand {
  return replaceFieldsCommand({ nodes: prev.nodes, edges: prev.edges }, { nodes: next.nodes, edges: next.edges });
}

/**
 * 処理名: フィールド置換コマンド
 *
 * 処理概要:
 * 実行で next のフィールド群を、取り消しで prev のフィールド群をプロジェクトへ上書きする
 *
 * 実装理由:
 * タイルロール・地形セル・マップサイズの編集は「丸ごと差し替え」で表せるため、Undo コマンドを共通化する
 * @param prev 取り消し時に戻すフィールド
 * @param next 実行時に設定するフィールド
 * @returns 編集コマンド
 */
export function replaceFieldsCommand(prev: Partial<MapProject>, next: Partial<MapProject>): EditorCommand {
  return {
    /**
     * 次の値を設定する
     * @param p 適用前プロジェクト
     * @returns 適用後プロジェクト
     */
    execute: (p) => ({ ...p, ...next }),
    /**
     * 元の値へ戻す
     * @param p 取り消し前プロジェクト
     * @returns 取り消し後プロジェクト
     */
    undo: (p) => ({ ...p, ...prev }),
  };
}

/**
 * 処理名: ID 指定要素更新コマンド
 *
 * 処理概要:
 * 指定リストのうち ID が一致する要素だけを、実行時は toNext、取り消し時は toPrev で置き換える
 *
 * 実装理由:
 * ノード・エッジ・スタンプ・オブジェクトの移動や属性変更を同じ形の Undo コマンドで扱うため
 * @param key 対象リストのフィールド名
 * @param id 対象要素 ID
 * @param toNext 実行時の変換
 * @param toPrev 取り消し時の変換
 * @returns 編集コマンド
 */
export function updateByIdCommand<K extends IdListKey>(
  key: K,
  id: string,
  toNext: (item: IdListItem<K>) => IdListItem<K>,
  toPrev: (item: IdListItem<K>) => IdListItem<K>,
): EditorCommand {
  /**
   * ID 一致要素の変換
   * @param p 対象プロジェクト
   * @param fn 一致要素に適用する変換
   * @returns 変換後プロジェクト
   */
  const mapMatching = (p: MapProject, fn: (item: IdListItem<K>) => IdListItem<K>): MapProject => ({
    ...p,
    [key]: ((p[key] ?? []) as Array<IdListItem<K>>).map((item) => (item.id === id ? fn(item) : item)),
  });
  return {
    /**
     * 対象要素を次の状態にする
     * @param p 適用前プロジェクト
     * @returns 適用後プロジェクト
     */
    execute: (p) => mapMatching(p, toNext),
    /**
     * 対象要素を元の状態へ戻す
     * @param p 取り消し前プロジェクト
     * @returns 取り消し後プロジェクト
     */
    undo: (p) => mapMatching(p, toPrev),
  };
}
