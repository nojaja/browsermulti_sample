import {
  GLYPH_ACTION_IDS,
  type GlyphActionId,
  type MapProject,
  type TutorialObjectiveType,
  type TutorialSuccessEffect,
} from '../domain/schema/mapSchema';
import {
  GLYPH_ACTION_LABELS,
  GLYPH_DEVICE_LABELS,
  type GlyphInputDevice,
  renderGlyphBarHtml,
  renderTutorialDescriptionHtml,
} from '../shared/ControllerGlyphs';
import { bindValue, type DetailBinder, INPUT_STYLE, type SelectOptions, selectHtml } from './DetailFields';
import type { EditorLayerController } from './EditorLayerController';
import type { TutorialSelectionDetail } from './layers/TutorialEditing';

type TutStartSel = Extract<TutorialSelectionDetail, { kind: 'tutorial_start' }>;
type TutStepSel = Extract<TutorialSelectionDetail, { kind: 'tutorial_step' }>;

const OBJECTIVE_OPTIONS: SelectOptions = [
  ['reach_zone', '指定地点へ到達 (reach_zone)'],
  ['jump', 'ジャンプを実行 (jump)'],
  ['enter_vehicle', '車両に乗車 (enter_vehicle)'],
  ['drive_to_zone', '車で指定地点へ到達 (drive_to_zone)'],
  ['exit_vehicle_at_zone', '目的地で車から降りる (exit_vehicle_at_zone)'],
  ['earn_points', '目的地でポイント獲得 (earn_points)'],
  ['pickup_weapon', '武器アイテムを取得 (pickup_weapon)'],
  ['defeat_npc', '敵 NPC を倒す (defeat_npc)'],
  ['pickup_health', '回復アイテムを取得 (pickup_health)'],
  ['confirm', 'ラップアップ / 次ステージ遷移 (confirm)'],
];

const EFFECT_OPTIONS: SelectOptions = [
  ['ring', 'リング波紋 + CLEAR (ring)'],
  ['confetti', '紙吹雪 + CLEAR (confetti)'],
  ['flash', 'ゴールドフラッシュ (flash)'],
  ['none', 'エフェクトなし (none)'],
];

/** ステップの切り替え項目 */
interface StepFlag {
  id: string;
  key:
    | 'showDestinationMarker'
    | 'highlightMinimap'
    | 'detectControlMode'
    | 'lockActionsExceptMove'
    | 'bindGamepadJump'
    | 'despawnExitedVehicle';
  label: string;
  /** オフのとき項目ごと消すか（false なら false を記録する） */
  clearsWhenOff: boolean;
}

const STEP_FLAGS: readonly StepFlag[] = [
  { id: 'detail-tut-marker', key: 'showDestinationMarker', label: '目的地マーカー表示', clearsWhenOff: false },
  { id: 'detail-tut-minimap', key: 'highlightMinimap', label: 'ミニマップ強調', clearsWhenOff: false },
  {
    id: 'detail-tut-detect-mode',
    key: 'detectControlMode',
    label: '3方式移動で操作設定を自動保存',
    clearsWhenOff: true,
  },
  { id: 'detail-tut-move-only', key: 'lockActionsExceptMove', label: '移動以外の操作を制限', clearsWhenOff: true },
  {
    id: 'detail-tut-bind-pad-jump',
    key: 'bindGamepadJump',
    label: 'パッド押下ボタンをジャンプへ割当',
    clearsWhenOff: true,
  },
  {
    id: 'detail-tut-despawn-veh',
    key: 'despawnExitedVehicle',
    label: '達成時に降りた車を消滅',
    clearsWhenOff: true,
  },
];

/** 次ステージの既定のマップ ID */
const DEFAULT_NEXT_MAP_ID = 'shibuya';

/** 目標地点の X・Y・半径の入力欄 */
const ZONE_FIELD_IDS = ['detail-tut-tx', 'detail-tut-ty', 'detail-tut-tr'] as const;
/** 敵 NPC の X・Y・体力の入力欄 */
const ENEMY_FIELD_IDS = ['detail-tut-ex', 'detail-tut-ey', 'detail-tut-ehp'] as const;

/** 目標地点の半径の既定値と下限 [m] */
const DEFAULT_ZONE_RADIUS = 6;
const MIN_ZONE_RADIUS = 2;
/** 敵 NPC の体力の既定値と下限 */
const DEFAULT_ENEMY_HP = 40;
const MIN_ENEMY_HP = 10;

const DEVICE_PREVIEW_OPTIONS: SelectOptions = Object.entries(GLYPH_DEVICE_LABELS) as Array<[GlyphInputDevice, string]>;

let activePreviewDevice: GlyphInputDevice = 'keyboard_type1';

/**
 * HTML 属性値をエスケープする
 * @param value 生文字列
 * @returns エスケープ済み文字列
 */
function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * チェックボックス付きの行の HTML
 * @param id 要素 ID
 * @param checked オンか
 * @param label 表示名
 * @returns HTML
 */
function checkHtml(id: string, checked: boolean, label: string): string {
  return `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="${id}" type="checkbox"${checked ? ' checked' : ''} /> ${label}</label>`;
}

/**
 * 入力欄の値
 * @param panel 詳細パネル
 * @param id 要素 ID
 * @returns 値
 */
function fieldValue(panel: HTMLElement, id: string): string {
  return panel.querySelector<HTMLInputElement>(`#${id}`)?.value ?? '';
}

/**
 * チェックボックスが変わったら、値を反映して再描画する
 * @param binder つなぎ込み
 * @param id 要素 ID
 * @param apply 値の反映
 */
function bindCheck(binder: DetailBinder, id: string, apply: (checked: boolean) => void): void {
  const box = binder.panel.querySelector<HTMLInputElement>(`#${id}`);
  box?.addEventListener('change', () => {
    apply(box.checked);
    binder.onEdited();
  });
}

/**
 * 次ステージのマップ ID の入力欄をつなぐ（空欄は既定のマップにする）
 * @param binder つなぎ込み
 * @param id 要素 ID
 */
function bindNextMapId(binder: DetailBinder, id: string): void {
  bindValue(binder, id, (value) =>
    binder.layerCtrl.selection.tutorial.updateMeta({ nextMapId: value.trim() || DEFAULT_NEXT_MAP_ID }),
  );
}

/**
 * チュートリアル左パネル（全体設定・ステップ一覧）を描画しイベントを配線する
 * @param container 描画先コンテナ
 * @param project 現在のプロジェクト
 * @param layerCtrl 編集コントローラ
 * @param onChanged 変更後コールバック
 */
export function renderTutorialLeftPanel(
  container: HTMLElement,
  project: MapProject,
  layerCtrl: EditorLayerController,
  onChanged: () => void,
): void {
  const tut = project.tutorial;
  const sel = layerCtrl.selection.tutorial.getDetail();
  const selectedStepIdx = sel?.kind === 'tutorial_step' ? sel.index : -1;

  if (!tut) {
    container.innerHTML =
      `<h2>チュートリアル設定</h2>` +
      `<div style="color:#94a3b8;margin-bottom:8px;">このマップにはチュートリアル設定がありません。</div>` +
      `<button id="tut-init-btn" class="primary" style="width:100%;">+ チュートリアルを有効化</button>`;
    container.querySelector('#tut-init-btn')?.addEventListener('click', () => {
      layerCtrl.selection.tutorial.ensureConfig();
      layerCtrl.selection.tutorial.selectStep(0);
      onChanged();
    });
    return;
  }

  const stepsHtml = tut.steps
    .map(
      (s, i) =>
        `<div style="display:flex;gap:3px;align-items:center;margin-bottom:4px;">` +
        `<button type="button" data-tut-select="${i}" class="${i === selectedStepIdx ? 'active' : ''}" style="flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${esc(s.title)}</button>` +
        `<button type="button" data-tut-up="${i}" title="上へ"${i === 0 ? ' disabled' : ''}>↑</button>` +
        `<button type="button" data-tut-down="${i}" title="下へ"${i === tut.steps.length - 1 ? ' disabled' : ''}>↓</button>` +
        `</div>`,
    )
    .join('');

  container.innerHTML =
    `<h2>チュートリアル全体設定</h2>` +
    `<label style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">` +
    `<input id="tut-enabled" type="checkbox"${tut.enabled ? ' checked' : ''} /> 有効化 (enabled)` +
    `</label>` +
    `<div style="margin-bottom:6px;"><b>次ステージ マップID:</b><br/><input id="tut-next-map" type="text" value="${esc(tut.nextMapId ?? DEFAULT_NEXT_MAP_ID)}" style="${INPUT_STYLE}" /></div>` +
    `<button id="tut-select-start" type="button" class="${sel?.kind === 'tutorial_start' ? 'active' : ''}" style="width:100%;margin-bottom:8px;">🚩 開始地点 (${tut.startX}, ${tut.startY})</button>` +
    `<h2>ステップ一覧 (${tut.steps.length}件)</h2>` +
    `<div id="tut-step-list">${stepsHtml}</div>` +
    `<button id="tut-add-step" type="button" class="primary" style="width:100%;margin-top:6px;">+ ステップ追加</button>`;

  const binder: DetailBinder = { panel: container, layerCtrl, onEdited: onChanged };
  bindCheck(binder, 'tut-enabled', (enabled) => layerCtrl.selection.tutorial.updateMeta({ enabled }));
  bindNextMapId(binder, 'tut-next-map');
  container.querySelector('#tut-select-start')?.addEventListener('click', () => {
    layerCtrl.selection.tutorial.selectStart();
    onChanged();
  });
  container.querySelector('#tut-add-step')?.addEventListener('click', () => {
    layerCtrl.selection.tutorial.addStep();
    onChanged();
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tut-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      layerCtrl.selection.tutorial.selectStep(Number(btn.dataset.tutSelect));
      onChanged();
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tut-up]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (layerCtrl.selection.tutorial.moveStep(Number(btn.dataset.tutUp), -1)) onChanged();
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tut-down]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (layerCtrl.selection.tutorial.moveStep(Number(btn.dataset.tutDown), 1)) onChanged();
    });
  });
}

/**
 * チュートリアル開始地点の詳細 HTML を生成する
 * @param sel 開始地点選択詳細
 * @returns 詳細 HTML
 */
export function tutorialStartDetailHtml(sel: TutStartSel): string {
  const deg = Math.round(((sel.angleRad * 180) / Math.PI) * 10) / 10;
  return (
    `<b>種別:</b> チュートリアル開始地点<br/>` +
    `<b>開始 X (m):</b><br/><input id="detail-tut-sx" type="number" value="${sel.x}" style="${INPUT_STYLE}" /><br/>` +
    `<b>開始 Y (m):</b><br/><input id="detail-tut-sy" type="number" value="${sel.y}" style="${INPUT_STYLE}" /><br/>` +
    `<b>初期向き (度):</b><br/><input id="detail-tut-sdeg" type="number" step="15" value="${deg}" style="${INPUT_STYLE}" /><br/>` +
    `<b>次ステージ マップID:</b><br/><input id="detail-tut-next" type="text" value="${esc(sel.nextMapId)}" style="${INPUT_STYLE}" />`
  );
}

/**
 * チュートリアル開始地点詳細の入力イベントを配線する
 * @param binder 詳細バインダ
 */
export function bindTutorialStartDetail(binder: DetailBinder): void {
  const { layerCtrl } = binder;
  bindValue(binder, 'detail-tut-sx', (v) => layerCtrl.selection.tutorial.updateMeta({ startX: Number(v) }));
  bindValue(binder, 'detail-tut-sy', (v) => layerCtrl.selection.tutorial.updateMeta({ startY: Number(v) }));
  bindValue(binder, 'detail-tut-sdeg', (v) =>
    layerCtrl.selection.tutorial.updateMeta({ startAngleRad: (Number(v) * Math.PI) / 180 }),
  );
  bindNextMapId(binder, 'detail-tut-next');
}

/**
 * チュートリアルステップの詳細 HTML を生成する（グリフプレビュー付き）
 * @param sel ステップ選択詳細
 * @returns 詳細 HTML
 */
export function tutorialStepDetailHtml(sel: TutStepSel): string {
  const { index, step } = sel;
  const glyphSet = new Set(step.glyphActions);
  const glyphChecks = GLYPH_ACTION_IDS.map(
    (id) =>
      `<label style="display:inline-flex;align-items:center;gap:3px;margin-right:6px;font-size:11px;">` +
      `<input type="checkbox" data-tut-glyph="${id}"${glyphSet.has(id) ? ' checked' : ''} />${GLYPH_ACTION_LABELS[id]}` +
      `</label>`,
  ).join('');

  const previewHtml =
    `<div style="background:#020617;border:1px solid #38bdf8;border-radius:6px;padding:8px;margin:6px 0;">` +
    `<div style="font-weight:700;color:#facc15;margin-bottom:4px;">${esc(step.title)}</div>` +
    `<div style="font-size:12px;line-height:1.6;margin-bottom:6px;">${renderTutorialDescriptionHtml(step.description, activePreviewDevice)}</div>` +
    `<div style="display:flex;flex-wrap:wrap;gap:4px;">${renderGlyphBarHtml(step.glyphActions, activePreviewDevice)}</div>` +
    `</div>`;

  const tz = step.targetZone;
  const enemy = step.enemyNpc;
  return (
    `<b>種別:</b> チュートリアル ステップ ${index + 1}<br/>` +
    `<b>見出し:</b><br/><input id="detail-tut-title" type="text" value="${esc(step.title)}" style="${INPUT_STYLE}" /><br/>` +
    `<b>説明文 ({glyph:move} 等でグリフ埋込可):</b><br/>` +
    `<textarea id="detail-tut-desc" rows="3" style="${INPUT_STYLE}resize:vertical;">${esc(step.description)}</textarea><br/>` +
    `<b>強調コントローラグリフ:</b><br/><div style="margin:4px 0;">${glyphChecks}</div>` +
    `<b>グリフ表示プレビュー:</b><br/>${selectHtml('detail-tut-preview-dev', DEVICE_PREVIEW_OPTIONS, activePreviewDevice)}${previewHtml}` +
    `<b>達成条件:</b><br/>${selectHtml('detail-tut-obj', OBJECTIVE_OPTIONS, step.objective)}<br/>` +
    `<b>成功エフェクト:</b><br/>${selectHtml('detail-tut-effect', EFFECT_OPTIONS, step.successEffect ?? 'ring')}<br/>` +
    `<b>成功メッセージ:</b><br/><input id="detail-tut-msg" type="text" value="${esc(step.successMessage ?? 'CLEAR!')}" style="${INPUT_STYLE}" /><br/>` +
    `<b>報酬ポイント ($):</b><br/><input id="detail-tut-reward" type="number" min="0" step="100" value="${step.rewardPoints ?? 0}" style="${INPUT_STYLE}" /><br/>` +
    STEP_FLAGS.map((f) =>
      // マーカーは省略時も表示するので、省略をオンとして出す
      checkHtml(f.id, step[f.key] ?? f.key === 'showDestinationMarker', f.label),
    ).join('') +
    `<b>目標座標 (X, Y, 半径m):</b><br/>` +
    `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">` +
    `<input id="detail-tut-tx" type="number" value="${tz?.x ?? ''}" placeholder="X" style="${INPUT_STYLE}" />` +
    `<input id="detail-tut-ty" type="number" value="${tz?.y ?? ''}" placeholder="Y" style="${INPUT_STYLE}" />` +
    `<input id="detail-tut-tr" type="number" min="${MIN_ZONE_RADIUS}" max="40" value="${tz?.radius ?? DEFAULT_ZONE_RADIUS}" placeholder="R" style="${INPUT_STYLE}" />` +
    `</div>` +
    `<b>開始時 HP 上限 (空欄で変更なし):</b><br/><input id="detail-tut-hpcap" type="number" min="1" max="100" value="${step.capPlayerHpOnStart ?? ''}" style="${INPUT_STYLE}" /><br/>` +
    `<b>未クリア時の東側進行上限 X (空欄で制限なし):</b><br/><input id="detail-tut-east-limit" type="number" value="${step.blockEastOfX ?? ''}" style="${INPUT_STYLE}" /><br/>` +
    checkHtml('detail-tut-enemy-on', enemy !== undefined, '殴ってくる敵 NPC を出現させる') +
    (enemy
      ? `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">` +
        `<input id="detail-tut-ex" type="number" value="${enemy.x}" placeholder="敵X" style="${INPUT_STYLE}" />` +
        `<input id="detail-tut-ey" type="number" value="${enemy.y}" placeholder="敵Y" style="${INPUT_STYLE}" />` +
        `<input id="detail-tut-ehp" type="number" min="${MIN_ENEMY_HP}" value="${enemy.hp ?? DEFAULT_ENEMY_HP}" placeholder="HP" style="${INPUT_STYLE}" />` +
        `</div>`
      : '')
  );
}

/**
 * チュートリアルステップ詳細の入力イベントを配線する
 * @param binder 詳細バインダ
 * @param sel 選択中ステップ
 */
export function bindTutorialStepDetail(binder: DetailBinder, sel: TutStepSel): void {
  const { panel, layerCtrl, onEdited } = binder;
  const idx = sel.index;

  panel.querySelector('#detail-tut-preview-dev')?.addEventListener('change', (e) => {
    activePreviewDevice = (e.target as HTMLSelectElement).value as GlyphInputDevice;
    onEdited();
  });

  bindValue(binder, 'detail-tut-title', (v) => layerCtrl.selection.tutorial.updateStep(idx, { title: v }));
  bindValue(binder, 'detail-tut-desc', (v) => layerCtrl.selection.tutorial.updateStep(idx, { description: v }));
  bindValue(binder, 'detail-tut-obj', (v) =>
    layerCtrl.selection.tutorial.updateStep(idx, { objective: v as TutorialObjectiveType }),
  );
  bindValue(binder, 'detail-tut-effect', (v) =>
    layerCtrl.selection.tutorial.updateStep(idx, { successEffect: v as TutorialSuccessEffect }),
  );
  bindValue(binder, 'detail-tut-msg', (v) => layerCtrl.selection.tutorial.updateStep(idx, { successMessage: v }));
  bindValue(binder, 'detail-tut-reward', (v) =>
    layerCtrl.selection.tutorial.updateStep(idx, { rewardPoints: Number(v) > 0 ? Number(v) : undefined }),
  );

  for (const { id, key, clearsWhenOff } of STEP_FLAGS) {
    bindCheck(binder, id, (checked) => {
      layerCtrl.selection.tutorial.updateStep(idx, { [key]: checked || (clearsWhenOff ? undefined : false) });
    });
  }

  panel.querySelectorAll<HTMLInputElement>('[data-tut-glyph]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const checked = Array.from(panel.querySelectorAll<HTMLInputElement>('[data-tut-glyph]:checked')).map(
        (el) => el.dataset.tutGlyph as GlyphActionId,
      );
      layerCtrl.selection.tutorial.updateStep(idx, { glyphActions: checked });
      onEdited();
    });
  });

  /** 目標座標 X / Y / 半径の入力値を反映する（X か Y が空欄なら目標地点を消す） */
  const syncTargetZone = (): void => {
    const [x, y, radius] = ZONE_FIELD_IDS.map((id) => fieldValue(panel, id));
    const targetZone =
      x === '' || y === ''
        ? undefined
        : {
            x: Number(x),
            y: Number(y),
            radius: Math.max(MIN_ZONE_RADIUS, Number(radius) || DEFAULT_ZONE_RADIUS),
          };
    layerCtrl.selection.tutorial.updateStep(idx, { targetZone });
  };
  for (const id of ZONE_FIELD_IDS) bindValue(binder, id, syncTargetZone);

  bindValue(binder, 'detail-tut-hpcap', (v) =>
    layerCtrl.selection.tutorial.updateStep(idx, { capPlayerHpOnStart: v === '' ? undefined : Number(v) }),
  );
  bindValue(binder, 'detail-tut-east-limit', (v) =>
    layerCtrl.selection.tutorial.updateStep(idx, { blockEastOfX: v === '' ? undefined : Number(v) }),
  );

  bindCheck(binder, 'detail-tut-enemy-on', (enabled) => {
    const { x, y } = sel.step.targetZone ?? { x: 200, y: 200 };
    layerCtrl.selection.tutorial.updateStep(idx, {
      enemyNpc: enabled ? { x, y, count: 1, hp: DEFAULT_ENEMY_HP, meleeDamage: 10 } : undefined,
    });
  });

  const enemy = sel.step.enemyNpc;
  if (!enemy) return;
  /** 敵 NPC スポーン座標・HP の入力値を反映する */
  const syncEnemy = (): void => {
    const [x, y, hp] = ENEMY_FIELD_IDS.map((id) => Number(fieldValue(panel, id)));
    layerCtrl.selection.tutorial.updateStep(idx, { enemyNpc: { ...enemy, x, y, hp: Math.max(MIN_ENEMY_HP, hp) } });
  };
  for (const id of ENEMY_FIELD_IDS) bindValue(binder, id, syncEnemy);
}
