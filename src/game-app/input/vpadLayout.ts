/**
 * VPad 設計書（基準論理解像度 760x440）の配置規約を実行時に解決するレイアウト計算。
 * 設計書 §1「異解像度スケーリング・ノッチ除外・safeArea 二重適用防止規約」の手順 1〜4 をそのまま実装する。
 * 仕様: docs/specs/touch_control_plan_f_gamepad_throttle.md §3
 */

/** 基準論理解像度の幅（論理px） */
export const VPAD_BASE_WIDTH = 760;
/** 基準論理解像度の高さ（論理px） */
export const VPAD_BASE_HEIGHT = 440;

/** 画面各辺の余白（px） */
export interface VpadInsets {
  /** 上辺 */
  top: number;
  /** 右辺 */
  right: number;
  /** 下辺 */
  bottom: number;
  /** 左辺 */
  left: number;
}

/** 余白なし */
export const VPAD_ZERO_INSETS: Readonly<VpadInsets> = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

/** 設計書の設計マージン（designSafeArea、論理px） */
export const VPAD_DESIGN_SAFE_AREA: Readonly<VpadInsets> = Object.freeze({ top: 10, right: 14, bottom: 10, left: 14 });

/** 配置アンカー（設計書の 9 アンカー。left / center / right は下辺） */
export type VpadAnchor =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'left'
  | 'center'
  | 'right';

/** 部品本体の定義（中心基準の相対座標と外接サイズ、論理px） */
export interface VpadPartSpec {
  /** 配置アンカー */
  anchor: VpadAnchor;
  /** アンカー起点からの中心 X オフセット */
  x: number;
  /** アンカー起点からの中心 Y オフセット */
  y: number;
  /** 幅（円形は 2r） */
  w: number;
  /** 高さ（円形は 2r） */
  h: number;
}

/** 解決済みの矩形（左上基準、実機 px） */
export interface VpadRect {
  /** 左端 */
  left: number;
  /** 上端 */
  top: number;
  /** 幅 */
  width: number;
  /** 高さ */
  height: number;
}

/** 実機画面に対して解決したスケールと有効領域境界 */
export interface VpadFrame {
  /** 短辺基準スケール（論理 1px あたりの実機 px） */
  scale: number;
  /** 有効領域の左端 */
  usableLeft: number;
  /** 有効領域の右端 */
  usableRight: number;
  /** 有効領域の上端 */
  usableTop: number;
  /** 有効領域の下端 */
  usableBottom: number;
  /** 有効領域の中心 X */
  centerX: number;
  /** 有効領域の中心 Y */
  centerY: number;
}

/**
 * 実機画面のスケールと有効領域境界を解決する（設計書の規約 1〜3）。
 * @param realW 実機画面の幅（px）
 * @param realH 実機画面の高さ（px）
 * @param osNotch ノッチ／ディスプレイカットアウト領域
 * @param osSafeArea OS のセーフエリア（ノッチを含む。省略時はノッチと同じ＝残余セーフエリアなし）
 * @param designSafeArea 設計書の設計マージン（論理px）
 * @returns スケールと有効領域境界
 */
export function resolveVpadFrame(
  realW: number,
  realH: number,
  osNotch: VpadInsets,
  osSafeArea: VpadInsets = osNotch,
  designSafeArea: VpadInsets = VPAD_DESIGN_SAFE_AREA,
): VpadFrame {
  const usableW = realW - osNotch.left - osNotch.right;
  const usableH = realH - osNotch.top - osNotch.bottom;
  const scale = Math.min(usableW / VPAD_BASE_WIDTH, usableH / VPAD_BASE_HEIGHT);
  /**
   * 1 辺の残余セーフエリアによる追加オフセットを求める。
   * @param side 辺
   * @returns extraSafe = max(0, (osSafeArea - osNotch) - designSafeArea * scale)
   */
  const extra = (side: keyof VpadInsets) =>
    Math.max(0, osSafeArea[side] - osNotch[side] - designSafeArea[side] * scale);
  const usableLeft = osNotch.left + extra('left');
  const usableRight = realW - osNotch.right - extra('right');
  const usableTop = osNotch.top + extra('top');
  const usableBottom = realH - osNotch.bottom - extra('bottom');
  return {
    scale,
    usableLeft,
    usableRight,
    usableTop,
    usableBottom,
    centerX: (usableLeft + usableRight) / 2,
    centerY: (usableTop + usableBottom) / 2,
  };
}

/**
 * アンカーの実機起点座標を返す（設計書の規約 3）。
 * @param frame 解決済みフレーム
 * @param anchor 配置アンカー
 * @returns 起点座標
 */
function anchorPoint(frame: VpadFrame, anchor: VpadAnchor): { x: number; y: number } {
  const [h, v] = ANCHOR_AXES[anchor];
  const xs = { l: frame.usableLeft, c: frame.centerX, r: frame.usableRight };
  const ys = { t: frame.usableTop, m: frame.centerY, b: frame.usableBottom };
  return { x: xs[h], y: ys[v] };
}

/** アンカーごとの水平（l / c / r）・垂直（t / m / b）基準 */
const ANCHOR_AXES: Record<VpadAnchor, readonly ['l' | 'c' | 'r', 't' | 'm' | 'b']> = {
  'top-left': ['l', 't'],
  'top-center': ['c', 't'],
  'top-right': ['r', 't'],
  'middle-left': ['l', 'm'],
  'middle-center': ['c', 'm'],
  'middle-right': ['r', 'm'],
  left: ['l', 'b'],
  center: ['c', 'b'],
  right: ['r', 'b'],
};

/**
 * 部品本体（中心基準）を実機の左上基準矩形へ解決する（設計書の規約 4）。
 * @param frame 解決済みフレーム
 * @param part 部品定義
 * @returns 実機 px の矩形
 */
export function resolveVpadPart(frame: VpadFrame, part: VpadPartSpec): VpadRect {
  const origin = anchorPoint(frame, part.anchor);
  const width = part.w * frame.scale;
  const height = part.h * frame.scale;
  return {
    left: origin.x + part.x * frame.scale - width / 2,
    top: origin.y + part.y * frame.scale - height / 2,
    width,
    height,
  };
}

/**
 * touchArea（アンカー起点からの左上基準矩形）を実機矩形へ解決する（設計書の規約 4）。
 * @param frame 解決済みフレーム
 * @param area touchArea 定義（x / y は矩形の左上角）
 * @returns 実機 px の矩形
 */
export function resolveVpadTouchArea(frame: VpadFrame, area: VpadPartSpec): VpadRect {
  const origin = anchorPoint(frame, area.anchor);
  return {
    left: origin.x + area.x * frame.scale,
    top: origin.y + area.y * frame.scale,
    width: area.w * frame.scale,
    height: area.h * frame.scale,
  };
}

/**
 * 端末のセーフエリアを表示中のローカル座標系の辺へ読み替える。
 * 縦持ちで #app を rotate(90deg) 表示している間は、ローカル左=端末上、ローカル右=端末下、ローカル上=端末右、ローカル下=端末左となる。
 * @param insets 端末（物理画面）基準のセーフエリア
 * @param rotated90 90 度回転表示中なら true
 * @returns ローカル座標系基準のセーフエリア
 */
export function insetsForRotatedView(insets: VpadInsets, rotated90: boolean): VpadInsets {
  if (!rotated90) return { ...insets };
  return { top: insets.right, right: insets.bottom, bottom: insets.left, left: insets.top };
}

/** 案F の部品 ID */
export type PlanFPartId =
  | 'moveArea'
  | 'moveStick'
  | 'enterLeft'
  | 'enterRight'
  | 'inventory'
  | 'fire'
  | 'jump'
  | 'handbrake'
  | 'horn';

/**
 * 案F（設計書第15版）の部品配置。値は設計書の transform（中心基準）をそのまま転記する。
 * moveArea のみ左スティックの touchArea（左上基準）。
 */
export const PLAN_F_LAYOUT: Readonly<Record<PlanFPartId, VpadPartSpec>> = Object.freeze({
  moveArea: { anchor: 'left', x: 0, y: -380, w: 334, h: 380 },
  moveStick: { anchor: 'left', x: 78, y: -140, w: 112, h: 112 },
  enterLeft: { anchor: 'left', x: 54, y: -236, w: 80, h: 30 },
  enterRight: { anchor: 'right', x: -64, y: -236, w: 80, h: 30 },
  inventory: { anchor: 'right', x: -100, y: -296, w: 148, h: 52 },
  fire: { anchor: 'right', x: -100, y: -140, w: 112, h: 112 },
  jump: { anchor: 'right', x: -52, y: -56, w: 64, h: 64 },
  handbrake: { anchor: 'right', x: -136, y: -56, w: 64, h: 64 },
  horn: { anchor: 'right', x: -136, y: -236, w: 64, h: 64 },
});
