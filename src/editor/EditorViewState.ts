import type { EditorDragMode, EditorSubTool } from './Editor2DRenderer';
import type { EditorViewMode } from './EditorUrlState';
import type { GraphHoverTarget } from './GraphEditOps';

/** 画面の表示範囲と操作中の状態（2D 描画・マウス操作・3D プレビューが共有する） */
export interface EditorViewState {
  /** 開いている画面 */
  mode: EditorViewMode;
  /** 開いている配布マップの ID */
  activeMapId: string | undefined;
  subTool: EditorSubTool;
  /** 画面中央のワールド座標 [m] */
  camX: number;
  camY: number;
  /** 2D の拡大率 [px/m] */
  zoom: number;
  /** カーソルのワールド座標 [m] */
  hoverWx: number;
  hoverWy: number;
  dragMode: EditorDragMode;
  dragStartWorld: { x: number; y: number };
  dragCurrWorld: { x: number; y: number };
  /** 接続候補としてカーソルが当たっている既存のノード・線 */
  hoverTarget: GraphHoverTarget | null;
}

/**
 * 起動直後の状態（サンプルマップの交差点付近を選択ツールで表示）
 * @returns 状態
 */
export function createEditorViewState(): EditorViewState {
  return {
    mode: '2d',
    activeMapId: undefined,
    subTool: 'select',
    camX: 550,
    camY: 500,
    zoom: 0.8,
    hoverWx: 550,
    hoverWy: 500,
    dragMode: 'none',
    dragStartWorld: { x: 0, y: 0 },
    dragCurrWorld: { x: 0, y: 0 },
    hoverTarget: null,
  };
}

/**
 * 2D の拡大率を、使える範囲（0.15〜4 倍）に収める
 * @param zoom 拡大率
 * @returns 範囲に収めた拡大率
 */
export function clampEditorZoom(zoom: number): number {
  return Math.max(0.15, Math.min(4.0, zoom));
}
