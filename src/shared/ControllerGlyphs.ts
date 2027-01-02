import type { GlyphActionId } from '../domain/schema/tutorialSchema';

/** グリフ表示の入力デバイス種別 */
export type GlyphInputDevice = 'keyboard_type1' | 'keyboard_casual' | 'gamepad' | 'touch';

/** グリフアクションの日本語ラベル */
export const GLYPH_ACTION_LABELS: Readonly<Record<GlyphActionId, string>> = {
  move: '移動',
  jump: 'ジャンプ',
  enter_exit: '車に乗降',
  drive: '運転',
  reverse: 'バック（後進）',
  handbrake: 'ブレーキ',
  minimap: 'ミニマップ',
  attack: '攻撃',
  aim: '照準',
  weapon_switch: '武器切替',
  special: '特殊 / 警笛',
  confirm: '決定 / 次へ',
};

/** 入力デバイス表示名（エディタプレビュー・ヘルプ用） */
export const GLYPH_DEVICE_LABELS: Readonly<Record<GlyphInputDevice, string>> = {
  keyboard_type1: 'PC (矢印 / WASD)',
  keyboard_casual: 'PC (WASD + マウス)',
  gamepad: 'ゲームパッド',
  touch: 'タッチ操作',
};

/**
 * 現在の操作プリセット・端末種別・ゲームパッド使用状況から適切なグリフデバイス種別を返す
 * @param preset PC 操作プリセット（'type1' | 'casual'）
 * @param isTouchDevice タッチ端末か否か
 * @param isGamepadInUse ゲームパッドを使用中か否か
 * @returns 表示すべきグリフデバイス種別
 */
export function resolveGlyphInputDevice(
  preset: 'type1' | 'casual',
  isTouchDevice: boolean,
  isGamepadInUse: boolean,
): GlyphInputDevice {
  if (isGamepadInUse) return 'gamepad';
  if (isTouchDevice) return 'touch';
  return preset === 'casual' ? 'keyboard_casual' : 'keyboard_type1';
}

/**
 * HTML 特殊文字をエスケープする
 * @param text 生文字列
 * @returns エスケープ済み文字列
 */
function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * キーボードのキーキャップ SVG を生成する
 * @param label キー文字（例: 'W', 'Space', 'Enter'）
 * @param wide 横長キーにするか
 * @returns インライン SVG 文字列
 */
function keycapSvg(label: string, wide = false): string {
  const width = wide ? Math.max(46, label.length * 8 + 16) : Math.max(26, label.length * 8 + 12);
  const cx = width / 2;
  return (
    `<svg class="ctrl-glyph-svg" width="${width}" height="24" viewBox="0 0 ${width} 24" aria-hidden="true">` +
    `<rect x="1" y="1" width="${width - 2}" height="22" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>` +
    `<rect x="2.5" y="2.5" width="${width - 5}" height="17" rx="3.5" fill="#334155"/>` +
    `<text x="${cx}" y="14.5" text-anchor="middle" fill="#f8fafc" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif">${escapeHtml(label)}</text>` +
    `</svg>`
  );
}

/**
 * 方向キー / WASD クラスター内の 1 キーセル SVG 断片を生成する
 * @param x 左上 X
 * @param y 左上 Y
 * @param ch 表示文字
 * @returns SVG rect+text 断片
 */
function dpadCellSvg(x: number, y: number, ch: string): string {
  return (
    `<rect x="${x}" y="${y}" width="15" height="12" rx="2.5" fill="#334155" stroke="#94a3b8" stroke-width="1"/>` +
    `<text x="${x + 7.5}" y="${y + 9}" text-anchor="middle" fill="#f8fafc" font-size="8.5" font-weight="700" font-family="system-ui,sans-serif">${escapeHtml(ch)}</text>`
  );
}

/**
 * 方向キー / WASD クラスター SVG を生成する
 * @param top 上キー文字
 * @param left 左キー文字
 * @param down 下キー文字
 * @param right 右キー文字
 * @returns インライン SVG 文字列
 */
function dpadClusterSvg(top: string, left: string, down: string, right: string): string {
  return (
    `<svg class="ctrl-glyph-svg" width="52" height="28" viewBox="0 0 52 28" aria-hidden="true">` +
    dpadCellSvg(18.5, 1, top) +
    dpadCellSvg(2, 14.5, left) +
    dpadCellSvg(18.5, 14.5, down) +
    dpadCellSvg(35, 14.5, right) +
    `</svg>`
  );
}

/**
 * マウスボタン・ホイール操作の SVG を生成する
 * @param highlight 強調する部位（'left' | 'right' | 'wheel' | 'move'）
 * @returns インライン SVG 文字列
 */
function mouseSvg(highlight: 'left' | 'right' | 'wheel' | 'move'): string {
  const leftFill = highlight === 'left' ? '#38bdf8' : '#334155';
  const rightFill = highlight === 'right' ? '#38bdf8' : '#334155';
  const wheelFill = highlight === 'wheel' ? '#facc15' : '#94a3b8';
  const bodyStroke = highlight === 'move' ? '#38bdf8' : '#94a3b8';
  return (
    `<svg class="ctrl-glyph-svg" width="22" height="26" viewBox="0 0 22 26" aria-hidden="true">` +
    `<rect x="2" y="1.5" width="18" height="23" rx="9" fill="#1e293b" stroke="${bodyStroke}" stroke-width="1.5"/>` +
    `<path d="M11 2 L11 11 L3 11 C3 5.5 6.5 2 11 2 Z" fill="${leftFill}"/>` +
    `<path d="M11 2 L11 11 L19 11 C19 5.5 15.5 2 11 2 Z" fill="${rightFill}"/>` +
    `<rect x="9.5" y="4.5" width="3" height="5.5" rx="1.5" fill="${wheelFill}"/>` +
    `<line x1="3" y1="11" x2="19" y2="11" stroke="#64748b" stroke-width="1"/>` +
    `</svg>`
  );
}

/**
 * ゲームパッド丸ボタン（A/B/X/Y 等）の SVG を生成する
 * @param label ボタン文字
 * @param color アクセント色
 * @returns インライン SVG 文字列
 */
function gamepadFaceBtnSvg(label: string, color: string): string {
  return (
    `<svg class="ctrl-glyph-svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">` +
    `<circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke="${color}" stroke-width="2"/>` +
    `<circle cx="12" cy="12" r="8" fill="${color}" fill-opacity="0.22"/>` +
    `<text x="12" y="15.5" text-anchor="middle" fill="${color}" font-size="11" font-weight="800" font-family="system-ui,sans-serif">${escapeHtml(label)}</text>` +
    `</svg>`
  );
}

/**
 * ゲームパッドのバンパー / トリガー SVG を生成する
 * @param label ラベル（'LB' | 'RB' | 'LT' | 'RT' | 'START'）
 * @returns インライン SVG 文字列
 */
function gamepadShoulderSvg(label: string): string {
  const width = Math.max(32, label.length * 8 + 14);
  return (
    `<svg class="ctrl-glyph-svg" width="${width}" height="22" viewBox="0 0 ${width} 22" aria-hidden="true">` +
    `<path d="M4 18 L4 8 Q4 2 10 2 L${width - 10} 2 Q${width - 4} 2 ${width - 4} 8 L${width - 4} 18 Z" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>` +
    `<text x="${width / 2}" y="14" text-anchor="middle" fill="#e0f2fe" font-size="9.5" font-weight="800" font-family="system-ui,sans-serif">${escapeHtml(label)}</text>` +
    `</svg>`
  );
}

/**
 * ゲームパッドのアナログスティック SVG を生成する
 * @param side 'L' | 'R'
 * @returns インライン SVG 文字列
 */
function gamepadStickSvg(side: 'L' | 'R'): string {
  return (
    `<svg class="ctrl-glyph-svg" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">` +
    `<circle cx="13" cy="13" r="11" fill="#0f172a" stroke="#64748b" stroke-width="1.5"/>` +
    `<circle cx="13" cy="13" r="7.5" fill="#334155" stroke="#38bdf8" stroke-width="1.5"/>` +
    `<text x="13" y="16.5" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="800" font-family="system-ui,sans-serif">${side}</text>` +
    `</svg>`
  );
}

/**
 * タッチ仮想ボタン / スティックの SVG を生成する
 * @param icon シンボル文字
 * @param color 枠色
 * @returns インライン SVG 文字列
 */
function touchBtnSvg(icon: string, color: string): string {
  return (
    `<svg class="ctrl-glyph-svg" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">` +
    `<circle cx="13" cy="13" r="11" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.8"/>` +
    `<text x="13" y="17" text-anchor="middle" fill="#f8fafc" font-size="12" font-family="system-ui,sans-serif">${escapeHtml(icon)}</text>` +
    `</svg>`
  );
}

/**
 * ミニマップアイコン SVG を生成する
 * @returns インライン SVG 文字列
 */
function minimapGlyphSvg(): string {
  return (
    `<svg class="ctrl-glyph-svg" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">` +
    `<rect x="2" y="2" width="22" height="22" rx="4" fill="#0f172a" stroke="#facc15" stroke-width="1.8"/>` +
    `<line x1="4" y1="13" x2="22" y2="13" stroke="#64748b" stroke-width="3"/>` +
    `<line x1="13" y1="4" x2="13" y2="22" stroke="#64748b" stroke-width="2.5"/>` +
    `<polygon points="18,6 19.5,9 22.5,9.3 20.2,11.2 20.9,14 18,12.4 15.1,14 15.8,11.2 13.5,9.3 16.5,9" fill="#facc15"/>` +
    `</svg>`
  );
}

/**
 * デバイスとアクションに対応するグリフ HTML（インライン SVG 群）を返す
 * @param action 操作アクション ID
 * @param device 入力デバイス種別
 * @returns グリフ HTML
 */
export function renderGlyphActionHtml(action: GlyphActionId, device: GlyphInputDevice): string {
  if (action === 'minimap') {
    return `<span class="ctrl-glyph" data-glyph="${action}" title="${GLYPH_ACTION_LABELS[action]}">${minimapGlyphSvg()}<span class="ctrl-glyph-sub">左下マップ</span></span>`;
  }
  const inner = resolveDeviceGlyphInner(action, device);
  return `<span class="ctrl-glyph" data-glyph="${action}" title="${GLYPH_ACTION_LABELS[action]}">${inner}</span>`;
}

/**
 * デバイス別にグリフの中身 HTML を解決する
 * @param action 操作アクション ID
 * @param device 入力デバイス種別
 * @returns SVG を含む HTML
 */
function resolveDeviceGlyphInner(action: GlyphActionId, device: GlyphInputDevice): string {
  if (device === 'gamepad') return resolveGamepadGlyph(action);
  if (device === 'touch') return resolveTouchGlyph(action);
  if (device === 'keyboard_casual') return resolveCasualKeyboardGlyph(action);
  return resolveType1KeyboardGlyph(action);
}

/**
 * Type1（矢印 / WASD）キーボード向けグリフ HTML
 * @param action 操作アクション ID
 * @returns SVG 群 HTML
 */
function resolveType1KeyboardGlyph(action: GlyphActionId): string {
  switch (action) {
    case 'move':
    case 'drive':
      return `${dpadClusterSvg('↑', '←', '↓', '→')}<span class="ctrl-glyph-sep">/</span>${dpadClusterSvg('W', 'A', 'S', 'D')}`;
    case 'reverse':
      return `${keycapSvg('↓')}<span class="ctrl-glyph-sep">/</span>${keycapSvg('S')}`;
    case 'jump':
    case 'handbrake':
      return keycapSvg('Space', true);
    case 'enter_exit':
      return `${keycapSvg('Enter', true)}<span class="ctrl-glyph-sep">/</span>${keycapSvg('F')}`;
    case 'attack':
      return `${keycapSvg('Ctrl', true)}<span class="ctrl-glyph-sep">/</span>${keycapSvg('J')}`;
    case 'aim':
      return `${keycapSvg('←')}${keycapSvg('→')}`;
    case 'weapon_switch':
      return `${keycapSvg('Z')}${keycapSvg('X')}`;
    case 'special':
      return `${keycapSvg('Tab', true)}<span class="ctrl-glyph-sep">/</span>${keycapSvg('E')}`;
    case 'confirm':
      return `${keycapSvg('Enter', true)}<span class="ctrl-glyph-sep">/</span>${keycapSvg('Space', true)}`;
    default:
      return '';
  }
}

/**
 * カジュアル（WASD + マウス）キーボード向けグリフ HTML
 * @param action 操作アクション ID
 * @returns SVG 群 HTML
 */
function resolveCasualKeyboardGlyph(action: GlyphActionId): string {
  switch (action) {
    case 'move':
    case 'drive':
      return dpadClusterSvg('W', 'A', 'S', 'D');
    case 'reverse':
      return `${keycapSvg('Shift', true)}<span class="ctrl-glyph-sep">+</span>${dpadClusterSvg('W', 'A', 'S', 'D')}`;
    case 'jump':
    case 'handbrake':
      return keycapSvg('Space', true);
    case 'enter_exit':
      return `${keycapSvg('Enter', true)}<span class="ctrl-glyph-sep">/</span>${keycapSvg('F')}`;
    case 'attack':
      return `${mouseSvg('left')}<span class="ctrl-glyph-sub">左クリック</span>`;
    case 'aim':
      return `${mouseSvg('move')}<span class="ctrl-glyph-sub">マウス</span>`;
    case 'weapon_switch':
      return `${mouseSvg('wheel')}<span class="ctrl-glyph-sub">ホイール</span>`;
    case 'special':
      return `${mouseSvg('right')}<span class="ctrl-glyph-sub">右クリック</span>`;
    case 'confirm':
      return `${keycapSvg('Enter', true)}<span class="ctrl-glyph-sep">/</span>${mouseSvg('left')}`;
    default:
      return '';
  }
}

/**
 * ゲームパッド（標準配置）向けグリフ HTML
 * @param action 操作アクション ID
 * @returns SVG 群 HTML
 */
function resolveGamepadGlyph(action: GlyphActionId): string {
  switch (action) {
    case 'move':
    case 'drive':
      return gamepadStickSvg('L');
    case 'reverse':
      return `${gamepadFaceBtnSvg('B', '#ef4444')}<span class="ctrl-glyph-sub">右ボタン</span>`;
    case 'jump':
    case 'handbrake':
    case 'confirm':
      return gamepadFaceBtnSvg('A', '#22c55e');
    case 'enter_exit':
      return gamepadFaceBtnSvg('Y', '#facc15');
    case 'attack':
      return gamepadShoulderSvg('RT');
    case 'aim':
      return gamepadStickSvg('R');
    case 'weapon_switch':
      return `${gamepadShoulderSvg('LB')}${gamepadShoulderSvg('RB')}`;
    case 'special':
      return gamepadShoulderSvg('LT');
    default:
      return '';
  }
}

/**
 * タッチ端末向けグリフ HTML
 * @param action 操作アクション ID
 * @returns SVG 群 HTML
 */
function resolveTouchGlyph(action: GlyphActionId): string {
  switch (action) {
    case 'move':
    case 'drive':
      return `${touchBtnSvg('◎', '#38bdf8')}<span class="ctrl-glyph-sub">左スティック</span>`;
    case 'reverse':
      return `${touchBtnSvg('↩', '#f59e0b')}<span class="ctrl-glyph-sub">後進</span>`;
    case 'jump':
    case 'handbrake':
      return `${touchBtnSvg('🦘', '#22c55e')}<span class="ctrl-glyph-sub">跳躍</span>`;
    case 'enter_exit':
      return `${touchBtnSvg('🚗', '#facc15')}<span class="ctrl-glyph-sub">乗降</span>`;
    case 'attack':
      return `${touchBtnSvg('🔫', '#f43f5e')}<span class="ctrl-glyph-sub">攻撃</span>`;
    case 'aim':
      return `${touchBtnSvg('◎', '#f43f5e')}<span class="ctrl-glyph-sub">照準</span>`;
    case 'weapon_switch':
      return `${touchBtnSvg('🔫', '#a855f7')}<span class="ctrl-glyph-sub">下部武器</span>`;
    case 'special':
      return `${touchBtnSvg('🔊', '#38bdf8')}<span class="ctrl-glyph-sub">特殊</span>`;
    case 'confirm':
      return `${touchBtnSvg('✓', '#22c55e')}<span class="ctrl-glyph-sub">タップ</span>`;
    default:
      return '';
  }
}

/** 説明文中の `{glyph:<action>}` を置換する正規表現 */
const GLYPH_REPLACE_RE = /\{glyph:([a-z_]+)\}/g;

/**
 * 説明文中の `{glyph:<action>}` プレースホルダをコントローラグリフ SVG へ展開した HTML を返す
 * @param text チュートリアル説明文
 * @param device 入力デバイス種別
 * @returns エスケープ済み＋グリフ展開済み HTML
 */
export function renderTutorialDescriptionHtml(text: string, device: GlyphInputDevice): string {
  const escaped = escapeHtml(text);
  return escaped.replace(GLYPH_REPLACE_RE, (full, rawId: string) => {
    if (Object.hasOwn(GLYPH_ACTION_LABELS, rawId)) {
      return renderGlyphActionHtml(rawId as GlyphActionId, device);
    }
    return full;
  });
}

/**
 * アクション配列をラベル付きコントローラグリフバッジ一覧 HTML として描画する
 * @param actions 表示する操作アクション配列
 * @param device 入力デバイス種別
 * @returns グリフバー HTML
 */
export function renderGlyphBarHtml(actions: readonly GlyphActionId[], device: GlyphInputDevice): string {
  if (actions.length === 0) return '';
  return actions
    .map(
      (action) =>
        `<div class="ctrl-glyph-chip">` +
        `<span class="ctrl-glyph-chip-label">${escapeHtml(GLYPH_ACTION_LABELS[action])}</span>` +
        `${renderGlyphActionHtml(action, device)}` +
        `</div>`,
    )
    .join('');
}

/**
 * コントローラ右側の 4 ボタン配置のうち「下のボタン」を強調表示する SVG グリフ HTML を返す
 * A/B 配置が異なるコントローラでも位置で直感的に分かるようにするため使用する。
 * @returns 4ボタン下強調のグリフ HTML
 */
export function renderGamepadBottomButtonGlyphHtml(): string {
  const svg =
    `<svg class="ctrl-glyph-svg" width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">` +
    `<circle cx="19" cy="7" r="5" fill="#1e293b" stroke="#64748b" stroke-width="1.4"/>` +
    `<circle cx="7" cy="19" r="5" fill="#1e293b" stroke="#64748b" stroke-width="1.4"/>` +
    `<circle cx="31" cy="19" r="5" fill="#1e293b" stroke="#64748b" stroke-width="1.4"/>` +
    `<circle cx="19" cy="31" r="6" fill="#22c55e" fill-opacity="0.32" stroke="#22c55e" stroke-width="2.2"/>` +
    `<text x="19" y="34" text-anchor="middle" fill="#4ade80" font-size="8.5" font-weight="800" font-family="system-ui,sans-serif">下</text>` +
    `</svg>`;
  return `<span class="ctrl-glyph" data-glyph="gamepad_bottom" title="右の4ボタンの下ボタン">${svg}<span class="ctrl-glyph-sub">右の4ボタンの下</span></span>`;
}

/**
 * チュートリアル 1 ステップ目用: 3 種類の移動方式（コントローラ / 矢印タンク / カジュアル）を並べて提示する HTML を返す
 * @returns 3 方式比較グリフ HTML
 */
export function renderThreeMoveModesHtml(): string {
  return (
    `<div class="tutorial-move-modes">` +
    `<div class="ctrl-glyph-chip"><span class="ctrl-glyph-chip-label">コントローラ</span><span class="ctrl-glyph">${gamepadStickSvg('L')}<span class="ctrl-glyph-sub">左スティック</span></span></div>` +
    `<div class="ctrl-glyph-chip"><span class="ctrl-glyph-chip-label">矢印タンク</span><span class="ctrl-glyph">${dpadClusterSvg('↑', '←', '↓', '→')}</span></div>` +
    `<div class="ctrl-glyph-chip"><span class="ctrl-glyph-chip-label">カジュアル</span><span class="ctrl-glyph">${dpadClusterSvg('W', 'A', 'S', 'D')}</span></div>` +
    `</div>`
  );
}
