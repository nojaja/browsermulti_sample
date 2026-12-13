// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { MatchHudUpdater } from '../src/game-app/app/MatchHudUpdater';
import { AudioEngine } from '../src/game-app/engine/audio/AudioEngine';
import { WorldState } from '../src/game-app/game/WorldState';
import { MatchTimerHud } from '../src/game-app/ui/MatchTimerHud';
import { NotificationStack } from '../src/game-app/ui/NotificationStack';
import { ScoreHudManager } from '../src/game-app/ui/ScoreHudController';
import { createTestMapProject } from './helpers/testMapProject';

const SELECTED_HOTBAR_SLOT = '.hud-hotbar-slot.is-selected';

/**
 * 最小限の試合状態と HUD 要素を用意する。
 * @returns HUD 更新の入力と表示要素
 */
function createMatchHud() {
  const world = new WorldState(
    { mode: 'points', mapId: 'shibuya', targetValue: 500, timeLimitSec: 60, copsEnabled: false, maxWantedLevel: 4 },
    { project: createTestMapProject() },
  );
  const player = world.addPlayer('local', 'Local', false);
  const layer = document.createElement('div');
  layer.innerHTML = `
    <div id="hud-ranks"></div><div id="hud-timer"></div><div id="hud-center"></div>
    <div id="hud-wasted"></div><div id="hud-chat"></div><div id="hud-self"></div><div id="hud-hotbar"></div>`;
  const hud = new MatchHudUpdater();
  const timer = new MatchTimerHud();
  const notices = new NotificationStack();
  const score = new ScoreHudManager();
  const audio = new AudioEngine();
  vi.spyOn(score, 'getDisplayScore').mockReturnValue(540);
  return { world, player, layer, hud, timer, notices, score, audio };
}

describe('MatchHudUpdater', () => {
  it('ランキング、タイマー、通知、車両と所持武器の状態を HUD に反映する', () => {
    const { world, player, layer, hud, timer, notices, score, audio } = createMatchHud();
    const vehicle = world.spawnVehicle('sedan', player.x, player.y, 0);
    Object.assign(player, { hp: 42, kills: 2, armor: 30, vehicleId: vehicle.id, wantedLevel: 2, activeWeaponIndex: 1 });
    player.weapons = [
      { id: 'pistol', ammo: 8 },
      { id: 'shotgun', ammo: 4 },
    ];
    world.npcManager.policeSpottingPlayer.set(player.id, true);
    timer.update(world.rules.getRemainingSec(), 0);
    notices.showVehicleBanner('Sedan');
    notices.pushCenterNotice('Item acquired', 'pickup');
    notices.pushChatMessage('remote', 'Remote', '#123456', 'Ready');
    notices.setWasted(true);

    hud.updateHud(layer, world, player, true, 'plan_a', score, timer, notices, audio);

    const rank = layer.querySelector('.hud-rank-item');
    expect(rank?.textContent).toContain('Local: $540');
    expect(layer.querySelector('.hud-lcd-timer')?.textContent).toBe('01:00');
    expect(layer.querySelector('.hud-spectate-banner')?.textContent).toContain('Local');
    expect(layer.querySelector('.hud-wanted-spotting')?.textContent).toBe('👮👮');
    expect(layer.querySelector('#hud-center')?.textContent).toContain('Sedan');
    expect(layer.querySelector('.hud-center-notice')?.textContent).toBe('Item acquired');
    expect(layer.querySelector('.hud-wasted-overlay')?.textContent).toBe('おだぶつだ！');
    expect(layer.querySelector('.hud-chat-line')?.textContent).toBe('Remote: Ready');
    expect(layer.querySelector('#hud-self')?.textContent).toContain('2K | $540');
    expect(layer.querySelector('#hud-self')?.textContent).toContain('📻');
    expect(layer.querySelector('.hud-vehicle-hp-fill')).toBeTruthy();
    expect(layer.querySelector('.hud-buffs-row')?.textContent).toContain('30');
    const selected = layer.querySelector(SELECTED_HOTBAR_SLOT);
    expect(selected?.querySelector('.hud-hotbar-ammo')?.textContent).toBe('4');

    hud.updateHud(layer, world, player, true, 'plan_a', score, timer, notices, audio);
    expect(layer.querySelector('.hud-rank-item')).toBe(rank);
    expect(layer.querySelector(SELECTED_HOTBAR_SLOT)).toBe(selected);
    hud.resetHotbarSignature();
    hud.updateHud(layer, world, player, true, 'plan_a', score, timer, notices, audio);
    expect(layer.querySelector(SELECTED_HOTBAR_SLOT)).not.toBe(selected);

    timer.update(null, 0);
    notices.setWasted(false);
    notices.update(10);
    hud.updateHud(layer, world, undefined, false, 'plan_a', score, timer, notices, audio);
    for (const section of ['timer', 'center', 'wasted', 'chat', 'hotbar']) {
      expect(layer.querySelector(`#hud-${section}`)?.children).toHaveLength(0);
    }
  });

  it('ロード完了済みのプレイヤーだけを描画対象にし、再利用する名札に状態を反映する', () => {
    const { world, player, hud, layer } = createMatchHud();
    const remote = world.addPlayer('remote', 'Remote', false);
    remote.loading = true;
    Object.assign(player, { x: 3, y: 7, z: 2, colorIndex: 4, invisTimer: 0.5 });

    hud.fillHudPlayerBuffers(world);
    const firstTag = hud.nameTagInputsBuf[0];
    expect(hud.radarPlayersBuf).toEqual([player]);
    expect(hud.nameTagInputsBuf).toEqual([
      { id: 'local', name: 'Local', x: 3, y: 7, z: 2, colorIndex: 4, invisTimer: 0.5, alive: true, inVehicle: false },
    ]);

    player.loading = true;
    remote.loading = false;
    Object.assign(remote, { x: 9, y: 8, z: 1, colorIndex: 2, invisTimer: 0, alive: false, vehicleId: 'sedan-1' });
    hud.fillHudPlayerBuffers(world);
    expect(hud.radarPlayersBuf).toEqual([remote]);
    expect(hud.nameTagInputsBuf[0]).toBe(firstTag);
    expect(hud.nameTagInputsBuf).toEqual([
      { id: 'remote', name: 'Remote', x: 9, y: 8, z: 1, colorIndex: 2, invisTimer: 0, alive: false, inVehicle: true },
    ]);

    hud.syncHotbarModeClass(layer, 'plan_e', remote);
    expect(layer.querySelector('#hud-hotbar')?.className).toBe('is-plan-e is-in-vehicle');
    hud.syncHotbarModeClass(layer, 'plan_a', undefined);
    expect(layer.querySelector('#hud-hotbar')?.className).toBe('is-plan-a');
    expect(() => hud.syncHotbarModeClass(null, 'plan_a', undefined)).not.toThrow();
  });
});
