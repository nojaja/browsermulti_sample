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
  const sel = layerCtrl.tutorial.getDetail();
  const selectedStepIdx = sel?.kind === 'tutorial_step' ? sel.index : -1;

  if (!tut) {
    container.innerHTML =
      `<h2>チュートリアル設定</h2>` +
      `<div style="color:#94a3b8;margin-bottom:8px;">このマップにはチュートリアル設定がありません。</div>` +
      `<button id="tut-init-btn" class="primary" style="width:100%;">+ チュートリアルを有効化</button>`;
    container.querySelector('#tut-init-btn')?.addEventListener('click', () => {
      layerCtrl.tutorial.ensureConfig();
      layerCtrl.tutorial.selectStep(0);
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
    `<div style="margin-bottom:6px;"><b>次ステージ マップID:</b><br/><input id="tut-next-map" type="text" value="${esc(tut.nextMapId ?? 'shibuya')}" style="${INPUT_STYLE}" /></div>` +
    `<button id="tut-select-start" type="button" class="${sel?.kind === 'tutorial_start' ? 'active' : ''}" style="width:100%;margin-bottom:8px;">🚩 開始地点 (${tut.startX}, ${tut.startY})</button>` +
    `<h2>ステップ一覧 (${tut.steps.length}件)</h2>` +
    `<div id="tut-step-list">${stepsHtml}</div>` +
    `<button id="tut-add-step" type="button" class="primary" style="width:100%;margin-top:6px;">+ ステップ追加</button>`;

  container.querySelector('#tut-enabled')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateMeta({ enabled: (e.target as HTMLInputElement).checked });
    onChanged();
  });
  container.querySelector('#tut-next-map')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateMeta({ nextMapId: (e.target as HTMLInputElement).value.trim() || 'shibuya' });
    onChanged();
  });
  container.querySelector('#tut-select-start')?.addEventListener('click', () => {
    layerCtrl.tutorial.selectStart();
    onChanged();
  });
  container.querySelector('#tut-add-step')?.addEventListener('click', () => {
    layerCtrl.tutorial.addStep();
    onChanged();
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tut-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      layerCtrl.tutorial.selectStep(Number(btn.dataset.tutSelect));
      onChanged();
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tut-up]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (layerCtrl.tutorial.moveStep(Number(btn.dataset.tutUp), -1)) onChanged();
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-tut-down]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (layerCtrl.tutorial.moveStep(Number(btn.dataset.tutDown), 1)) onChanged();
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
  bindValue(binder, 'detail-tut-sx', (v) => layerCtrl.tutorial.updateMeta({ startX: Number(v) }));
  bindValue(binder, 'detail-tut-sy', (v) => layerCtrl.tutorial.updateMeta({ startY: Number(v) }));
  bindValue(binder, 'detail-tut-sdeg', (v) =>
    layerCtrl.tutorial.updateMeta({ startAngleRad: (Number(v) * Math.PI) / 180 }),
  );
  bindValue(binder, 'detail-tut-next', (v) => layerCtrl.tutorial.updateMeta({ nextMapId: v.trim() || 'shibuya' }));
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
    `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="detail-tut-marker" type="checkbox"${step.showDestinationMarker !== false ? ' checked' : ''} /> 目的地マーカー表示</label>` +
    `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="detail-tut-minimap" type="checkbox"${step.highlightMinimap ? ' checked' : ''} /> ミニマップ強調</label>` +
    `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="detail-tut-detect-mode" type="checkbox"${step.detectControlMode ? ' checked' : ''} /> 3方式移動で操作設定を自動保存</label>` +
    `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="detail-tut-move-only" type="checkbox"${step.lockActionsExceptMove ? ' checked' : ''} /> 移動以外の操作を制限</label>` +
    `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="detail-tut-bind-pad-jump" type="checkbox"${step.bindGamepadJump ? ' checked' : ''} /> パッド押下ボタンをジャンプへ割当</label>` +
    `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="detail-tut-despawn-veh" type="checkbox"${step.despawnExitedVehicle ? ' checked' : ''} /> 達成時に降りた車を消滅</label>` +
    `<b>目標座標 (X, Y, 半径m):</b><br/>` +
    `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">` +
    `<input id="detail-tut-tx" type="number" value="${tz?.x ?? ''}" placeholder="X" style="${INPUT_STYLE}" />` +
    `<input id="detail-tut-ty" type="number" value="${tz?.y ?? ''}" placeholder="Y" style="${INPUT_STYLE}" />` +
    `<input id="detail-tut-tr" type="number" min="2" max="40" value="${tz?.radius ?? 6}" placeholder="R" style="${INPUT_STYLE}" />` +
    `</div>` +
    `<b>開始時 HP 上限 (空欄で変更なし):</b><br/><input id="detail-tut-hpcap" type="number" min="1" max="100" value="${step.capPlayerHpOnStart ?? ''}" style="${INPUT_STYLE}" /><br/>` +
    `<b>未クリア時の東側進行上限 X (空欄で制限なし):</b><br/><input id="detail-tut-east-limit" type="number" value="${step.blockEastOfX ?? ''}" style="${INPUT_STYLE}" /><br/>` +
    `<label style="display:flex;align-items:center;gap:6px;margin:4px 0;"><input id="detail-tut-enemy-on" type="checkbox"${enemy ? ' checked' : ''} /> 殴ってくる敵 NPC を出現させる</label>` +
    (enemy
      ? `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">` +
        `<input id="detail-tut-ex" type="number" value="${enemy.x}" placeholder="敵X" style="${INPUT_STYLE}" />` +
        `<input id="detail-tut-ey" type="number" value="${enemy.y}" placeholder="敵Y" style="${INPUT_STYLE}" />` +
        `<input id="detail-tut-ehp" type="number" min="10" value="${enemy.hp ?? 40}" placeholder="HP" style="${INPUT_STYLE}" />` +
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

  bindValue(binder, 'detail-tut-title', (v) => layerCtrl.tutorial.updateStep(idx, { title: v }));
  bindValue(binder, 'detail-tut-desc', (v) => layerCtrl.tutorial.updateStep(idx, { description: v }));
  bindValue(binder, 'detail-tut-obj', (v) =>
    layerCtrl.tutorial.updateStep(idx, { objective: v as TutorialObjectiveType }),
  );
  bindValue(binder, 'detail-tut-effect', (v) =>
    layerCtrl.tutorial.updateStep(idx, { successEffect: v as TutorialSuccessEffect }),
  );
  bindValue(binder, 'detail-tut-msg', (v) => layerCtrl.tutorial.updateStep(idx, { successMessage: v }));
  bindValue(binder, 'detail-tut-reward', (v) =>
    layerCtrl.tutorial.updateStep(idx, { rewardPoints: Number(v) > 0 ? Number(v) : undefined }),
  );

  panel.querySelector('#detail-tut-marker')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateStep(idx, { showDestinationMarker: (e.target as HTMLInputElement).checked });
    onEdited();
  });
  panel.querySelector('#detail-tut-minimap')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateStep(idx, { highlightMinimap: (e.target as HTMLInputElement).checked });
    onEdited();
  });
  panel.querySelector('#detail-tut-detect-mode')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateStep(idx, { detectControlMode: (e.target as HTMLInputElement).checked || undefined });
    onEdited();
  });
  panel.querySelector('#detail-tut-move-only')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateStep(idx, { lockActionsExceptMove: (e.target as HTMLInputElement).checked || undefined });
    onEdited();
  });
  panel.querySelector('#detail-tut-bind-pad-jump')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateStep(idx, { bindGamepadJump: (e.target as HTMLInputElement).checked || undefined });
    onEdited();
  });
  panel.querySelector('#detail-tut-despawn-veh')?.addEventListener('change', (e) => {
    layerCtrl.tutorial.updateStep(idx, { despawnExitedVehicle: (e.target as HTMLInputElement).checked || undefined });
    onEdited();
  });

  panel.querySelectorAll<HTMLInputElement>('[data-tut-glyph]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const checked = Array.from(panel.querySelectorAll<HTMLInputElement>('[data-tut-glyph]:checked')).map(
        (el) => el.dataset.tutGlyph as GlyphActionId,
      );
      layerCtrl.tutorial.updateStep(idx, { glyphActions: checked });
      onEdited();
    });
  });

  /** 目標座標 X / Y / 半径の入力値を反映する */
  const syncTargetZone = () => {
    const xRaw = panel.querySelector<HTMLInputElement>('#detail-tut-tx')?.value ?? '';
    const yRaw = panel.querySelector<HTMLInputElement>('#detail-tut-ty')?.value ?? '';
    const rRaw = panel.querySelector<HTMLInputElement>('#detail-tut-tr')?.value ?? '6';
    if (xRaw === '' || yRaw === '') {
      layerCtrl.tutorial.updateStep(idx, { targetZone: undefined });
    } else {
      layerCtrl.tutorial.updateStep(idx, {
        targetZone: { x: Number(xRaw), y: Number(yRaw), radius: Math.max(2, Number(rRaw) || 6) },
      });
    }
    onEdited();
  };
  panel.querySelector('#detail-tut-tx')?.addEventListener('change', syncTargetZone);
  panel.querySelector('#detail-tut-ty')?.addEventListener('change', syncTargetZone);
  panel.querySelector('#detail-tut-tr')?.addEventListener('change', syncTargetZone);

  bindValue(binder, 'detail-tut-hpcap', (v) =>
    layerCtrl.tutorial.updateStep(idx, { capPlayerHpOnStart: v === '' ? undefined : Number(v) }),
  );
  bindValue(binder, 'detail-tut-east-limit', (v) =>
    layerCtrl.tutorial.updateStep(idx, { blockEastOfX: v === '' ? undefined : Number(v) }),
  );

  panel.querySelector('#detail-tut-enemy-on')?.addEventListener('change', (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    const base = sel.step.targetZone ?? { x: 200, y: 200 };
    layerCtrl.tutorial.updateStep(idx, {
      enemyNpc: enabled ? { x: base.x, y: base.y, count: 1, hp: 40, meleeDamage: 10 } : undefined,
    });
    onEdited();
  });

  /** 敵 NPC スポーン座標・HP の入力値を反映する */
  const syncEnemy = () => {
    if (!sel.step.enemyNpc) return;
    const ex = Number(panel.querySelector<HTMLInputElement>('#detail-tut-ex')?.value ?? sel.step.enemyNpc.x);
    const ey = Number(panel.querySelector<HTMLInputElement>('#detail-tut-ey')?.value ?? sel.step.enemyNpc.y);
    const ehp = Number(panel.querySelector<HTMLInputElement>('#detail-tut-ehp')?.value ?? 40);
    layerCtrl.tutorial.updateStep(idx, {
      enemyNpc: { ...sel.step.enemyNpc, x: ex, y: ey, hp: Math.max(10, ehp) },
    });
    onEdited();
  };
  panel.querySelector('#detail-tut-ex')?.addEventListener('change', syncEnemy);
  panel.querySelector('#detail-tut-ey')?.addEventListener('change', syncEnemy);
  panel.querySelector('#detail-tut-ehp')?.addEventListener('change', syncEnemy);
}
