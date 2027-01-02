import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KillCause, MatchRulesEngine } from '../../../src/game-app/game/rules/GameRules';
import { MatchTimerHud } from '../../../src/game-app/ui/MatchTimerHud';
import { NotificationStack } from '../../../src/game-app/ui/NotificationStack';
import { buildResultBoardData } from '../../../src/game-app/ui/ResultBoard';
import {
  computeHeartCount,
  resolveActiveBuffsHud,
  resolveActiveWeaponHud,
  resolveHotbarHud,
  resolveHudRankList,
  resolveVehicleHealthHud,
  ScoreHudManager,
  type ScoreUIState,
  updateScoreDisplay,
} from '../../../src/game-app/ui/ScoreHudController';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

describe('UI・HUD 仕様: スコアロールアップ & ステータス表示', () => {
  it('スコア・ロールアップ動作テスト: 2000点以上の獲得時に瞬時切替にならず滑らかに高速カウントアップし最終値が一致する', () => {
    const state: ScoreUIState = { targetScore: 2500, displayScore: 0 };

    // 1フレーム目 (60fps) では途中経過の値になり、いきなり 2500 にならない
    updateScoreDisplay(state, 1 / 60);
    expect(state.displayScore).toBeGreaterThan(0);
    expect(state.displayScore).toBeLessThan(2500);

    // 複数フレーム経過で目標値に完全収束する
    for (let i = 0; i < 120; i++) {
      updateScoreDisplay(state, 1 / 60);
    }
    expect(state.displayScore).toBe(2500);
  });

  it('ScoreHudManager は自機・他プレイヤー全員のスコアを独立してロールアップ管理する', () => {
    const mgr = new ScoreHudManager();
    mgr.setTargetScore('p1', 2000);
    mgr.setTargetScore('p2', 1000);
    mgr.update(1 / 60);

    expect(mgr.getDisplayScore('p1')).toBeGreaterThan(0);
    expect(mgr.getDisplayScore('p1')).toBeLessThan(2000);
    expect(mgr.getDisplayScore('p2')).toBeGreaterThan(0);
    expect(mgr.getDisplayScore('p2')).toBeLessThan(1000);

    for (let i = 0; i < 120; i++) {
      mgr.update(1 / 60);
    }
    expect(mgr.getDisplayScore('p1')).toBe(2000);
    expect(mgr.getDisplayScore('p2')).toBe(1000);
  });

  it('体力ハートは満タン5個、ダメージを受けると右端から減少し左詰めで維持される', () => {
    expect(computeHeartCount(100, 100)).toBe(5);
    expect(computeHeartCount(80, 100)).toBe(4);
    expect(computeHeartCount(55, 100)).toBe(3);
    expect(computeHeartCount(21, 100)).toBe(2);
    expect(computeHeartCount(1, 100)).toBe(1);
    expect(computeHeartCount(0, 100)).toBe(0);
  });

  it('車両乗降時の UI 自動切替: 車載武器付き車両への乗車で車載武器へ切替、降車で徒歩武器へ復帰する', () => {
    const footWeapon = { id: 'pistol' as const, ammo: 24 };
    const onFoot = resolveActiveWeaponHud(footWeapon, null);
    expect(onFoot.isVehicleWeapon).toBe(false);
    expect(onFoot.ammoText).toBe('24');

    const inArmedCar = resolveActiveWeaponHud(footWeapon, {
      vehicleWeapon: 'machine_gun',
      vehicleWeaponAmmo: 50,
    });
    expect(inArmedCar.isVehicleWeapon).toBe(true);
    expect(inArmedCar.weaponKey).toBe('machine_gun');
    expect(inArmedCar.ammoText).toBe('50');

    // 武器なし車両では徒歩武器のまま
    const inNormalCar = resolveActiveWeaponHud(footWeapon, {
      vehicleWeapon: null,
      vehicleWeaponAmmo: 0,
    });
    expect(inNormalCar.isVehicleWeapon).toBe(false);
    expect(inNormalCar.ammoText).toBe('24');
  });

  it('画面中央下インベントリ(resolveHotbarHud): 所有武器アイコン・残弾・選択状態と車載武器を解決する', () => {
    const slots = [
      { id: 'fist' as const, ammo: Infinity },
      { id: 'pistol' as const, ammo: 24 },
      { id: 'grenade' as const, ammo: 3 },
    ];
    const onFoot = resolveHotbarHud(slots, 1, null);
    expect(onFoot).toHaveLength(3);
    expect(onFoot[0].selected).toBe(false);
    expect(onFoot[0].ammoText).toBe('∞');
    expect(onFoot[1].selected).toBe(true);
    expect(onFoot[1].ammoText).toBe('24');
    expect(onFoot[1].icon.length).toBeGreaterThan(0);

    // 車載武器ありの車両に乗車中は車載武器スロットが選択中として追加される
    const inArmedCar = resolveHotbarHud(slots, 1, {
      vehicleWeapon: 'machine_gun',
      vehicleWeaponAmmo: 50,
    });
    expect(inArmedCar).toHaveLength(4);
    expect(inArmedCar[3].isVehicleWeapon).toBe(true);
    expect(inArmedCar[3].selected).toBe(true);
    expect(inArmedCar[3].ammoText).toBe('50');
    expect(inArmedCar[1].selected).toBe(false);
  });

  it('アクティブ・パワーアップ＆アーマー列: バフアイコンを返し、死亡時は即座にクリアする', () => {
    const aliveBuffs = resolveActiveBuffsHud({
      alive: true,
      armor: 10,
      doubleDamageTimer: 12,
      fastReloadTimer: 8,
      electroTimer: 10,
      invulnTimer: 0,
      invisTimer: 0,
      guardCount: 0,
    });
    const types = aliveBuffs.map((b) => b.type);
    expect(types).toContain('armor');
    expect(types).toContain('double_damage');
    expect(types).toContain('fast_reload');
    expect(types).toContain('electro');
    expect(aliveBuffs.find((b) => b.type === 'armor')?.valueText).toBe('10');

    const deadBuffs = resolveActiveBuffsHud({
      alive: false,
      armor: 10,
      doubleDamageTimer: 12,
      fastReloadTimer: 8,
      electroTimer: 10,
      invulnTimer: 5,
      invisTimer: 5,
      guardCount: 2,
    });
    expect(deadBuffs).toHaveLength(0);
  });
});

describe('UI・HUD 仕様: 自動収納型タイマー・通知スタック・リザルト画面', () => {
  it('自動収納型カウントダウンタイマー: 試合開始直後と節目(残り10分等)で10秒間のみ表示され自動収納される', () => {
    const timerHud = new MatchTimerHud();
    // 試合開始 (15:00 = 900s) で出現
    timerHud.update(900, 0.016);
    expect(timerHud.isVisible()).toBe(true);
    expect(timerHud.formatTime(900)).toBe('15:00');

    // 10秒経過で自動収納
    for (let i = 0; i < 11; i++) {
      timerHud.update(900 - i, 1.0);
    }
    expect(timerHud.isVisible()).toBe(false);

    // 残り 10分節目 (599s) 到達で再出現
    timerHud.update(599.5, 0.1);
    expect(timerHud.isVisible()).toBe(true);

    // 10秒後に再び自動収納
    for (let i = 0; i < 11; i++) {
      timerHud.update(599 - i, 1.0);
    }
    expect(timerHud.isVisible()).toBe(false);
  });

  it('通知スタック: 車両名プレートバナーとキルログ/アイテム通知が重ならず縦にスタックし時間経過で退場する', () => {
    const stack = new NotificationStack();
    stack.showVehicleBanner('GT-A1');
    stack.pushCenterNotice('You wasted PB51', 'kill');
    stack.pushCenterNotice('Rocket Launcher', 'pickup');

    const state = stack.getLayoutState();
    expect(state.vehicleBanner?.text).toBe('GT-A1');
    expect(state.centerNotices).toHaveLength(2);
    // 2〜3秒経過で車両バナーは自動退場
    stack.update(3.1);
    expect(stack.getLayoutState().vehicleBanner).toBeNull();
  });

  it('おだぶつだ！ オーバーレイとチャットログの自動消滅が動作する', () => {
    const stack = new NotificationStack();
    stack.setWasted(true);
    expect(stack.getLayoutState().wastedVisible).toBe(true);
    stack.setWasted(false);
    expect(stack.getLayoutState().wastedVisible).toBe(false);

    stack.pushChatMessage('p1', 'Alice', '#22c55e', 'Nice shot!');
    expect(stack.getLayoutState().chatMessages).toHaveLength(1);
    stack.update(10.0);
    expect(stack.getLayoutState().chatMessages).toHaveLength(0);

    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/game-app/ui/styles.css'), 'utf8');
    const wastedBlock = css.match(/\.hud-wasted-overlay\s*\{[^}]*\}/)?.[0] ?? '';
    expect(wastedBlock).not.toContain('-webkit-text-stroke');
    expect(wastedBlock).toContain('text-shadow');
    expect(wastedBlock).toContain('white-space: nowrap');
    expect(wastedBlock).toMatch(/width:\s*(max-content|100%)/);
  });

  it('リザルト画面: YOU WIN!/YOU LOSE! と FRAGS・KILLS の2段テーブルデータを生成する', () => {
    const engine = new MatchRulesEngine(
      testMatchConfig({ mode: 'frag', targetValue: 10, copsEnabled: true }),
      [
        { id: 'p1', name: 'Alice', isBot: false, score: 0, kills: 0, deaths: 0, tagTimeSec: 0, isTagTarget: false },
        { id: 'p2', name: 'Bob', isBot: true, score: 0, kills: 0, deaths: 0, tagTimeSec: 0, isTagTarget: false },
      ],
    );
    engine.recordKill('p1', 'p2', KillCause.WEAPON);
    engine.recordKill('p1', 'p2', KillCause.VEHICLE_RAM);
    engine.forceFinish();

    const boardWin = buildResultBoardData(engine, 'p1', { p1: '#22c55e', p2: '#facc15' });
    expect(boardWin.outcomeLabel).toBe('YOU WIN!');
    expect(boardWin.fragsRows[0].id).toBe('p1');
    expect(boardWin.fragsRows[0].kills).toBe(2);
    expect(boardWin.killsMatrix[0].killsByTarget['p2']).toBe(2);

    const boardLose = buildResultBoardData(engine, 'p2', { p1: '#22c55e', p2: '#facc15' });
    expect(boardLose.outcomeLabel).toBe('YOU LOSE!');
  });

  it('左上プレイヤー一覧は5人以上参加時でも4人に制限せずすべてのプレイヤーを表示する', () => {
    const players = Array.from({ length: 7 }, (_, i) => ({
      id: `p${i + 1}`,
      name: `Player-${i + 1}`,
      kills: 7 - i,
      isTagTarget: i === 0,
    }));
    const list = resolveHudRankList(players);
    expect(list).toHaveLength(7);
    expect(list.map((p) => p.name)).toEqual([
      'Player-1',
      'Player-2',
      'Player-3',
      'Player-4',
      'Player-5',
      'Player-6',
      'Player-7',
    ]);
  });

  it('車両乗車時は追加で車両ライフゲージバーの状態を返し、非乗車時はnullを返す', () => {
    expect(resolveVehicleHealthHud(null)).toBeNull();

    const full = resolveVehicleHealthHud({ hp: 100, maxHp: 100 });
    expect(full).not.toBeNull();
    expect(full!.percent).toBe(100);
    expect(full!.color).toBe('#22c55e');

    const smoking = resolveVehicleHealthHud({ hp: 40, maxHp: 100 });
    expect(smoking!.percent).toBe(40);
    expect(smoking!.color).toBe('#facc15');

    const burning = resolveVehicleHealthHud({ hp: 15, maxHp: 100 });
    expect(burning!.percent).toBe(15);
    expect(burning!.color).toBe('#ef4444');

    const zero = resolveVehicleHealthHud({ hp: -20, maxHp: 100 });
    expect(zero!.percent).toBe(0);
    expect(zero!.hp).toBe(0);
  });

  it('キルログの表示時間は 7.0 秒以上に延長されており、5秒経過後も表示され続ける', () => {
    const stack = new NotificationStack();
    stack.pushCenterNotice('PlayerA が退出しました', 'kill');
    stack.update(5.0);
    const notices = stack.getLayoutState().centerNotices;
    expect(notices).toHaveLength(1);
    expect(notices[0].ttl).toBeGreaterThanOrEqual(2.0);
  });
});
