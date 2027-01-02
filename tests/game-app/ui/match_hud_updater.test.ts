// @vitest-environment happy-dom
import { OrthographicCamera, PerspectiveCamera } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { MatchHudUpdater } from '../../../src/game-app/app/MatchHudUpdater';
import { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';
import { PLAYER_CONFIG } from '../../../src/game-app/game/constants';
import type { GameMode } from '../../../src/game-app/game/rules/GameRules';
import type { VehicleMissionState } from '../../../src/game-app/game/systems/mission/MissionTypes';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { MatchTimerHud } from '../../../src/game-app/ui/MatchTimerHud';
import { NotificationStack } from '../../../src/game-app/ui/NotificationStack';
import type { RadarIndicator } from '../../../src/game-app/ui/RadarIndicator';
import { ScoreHudManager } from '../../../src/game-app/ui/ScoreHudController';
import { PlayerPointerOverlay } from '../../../src/game-app/ui/ScreenPointer';
import { createTestMapProject } from '../../helpers/world/testMapProject';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

const SELECTED_HOTBAR_SLOT = '.hud-hotbar-slot.is-selected';
const HOTBAR_HUD = '#hud-hotbar';
const SELF_HUD = '#hud-self';
const PLAN_A = 'plan_a';
const HOTBAR_SLOT = '.hud-hotbar-slot';
const SLOT_INDEX = 'data-slot-index';
const PLAYER_POINTER = '.player-pointer';

/**
 * 最小限の試合状態と HUD 要素を用意する。
 * @param mode 検証する試合モード
 * @returns HUD 更新の入力と表示要素
 */
function createMatchHud(mode: GameMode = 'points') {
  const world = new WorldState(testMatchConfig({ mode, targetValue: 500, timeLimitSec: 60 }), {
    project: createTestMapProject(),
  });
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
  it('初回更新とキャッシュリセット後に非表示の HUD から古い内容を消す', () => {
    const { world, layer, hud, timer, notices, score, audio } = createMatchHud();
    vi.spyOn(world.rules, 'getRankedCombatants').mockReturnValue([]);
    const sections = layer.querySelectorAll('#hud-ranks, #hud-timer, #hud-center, #hud-wasted, #hud-chat, #hud-hotbar');

    for (const section of sections) section.textContent = '古い表示';
    hud.updateHud(layer, world, undefined, false, 'plan_a', score, timer, notices, audio);
    expect(Array.from(sections, (section) => section.textContent)).toEqual(['', '', '', '', '', '']);

    for (const section of sections) section.textContent = '古い表示';
    hud.resetAllSignatures();
    hud.updateHud(layer, world, undefined, false, 'plan_a', score, timer, notices, audio);
    expect(Array.from(sections, (section) => section.textContent)).toEqual(['', '', '', '', '', '']);
  });

  it('ランキング、タイマー、通知、車両と所持武器の状態を HUD に反映する', () => {
    const { world, player, layer, hud, timer, notices, score, audio } = createMatchHud();
    const vehicle = world.spawnVehicle('taxi', player.x, player.y, 0);
    Object.assign(player, { hp: 42, kills: 2, armor: 30, vehicleId: vehicle.id, wantedLevel: 2, activeWeaponIndex: 1 });
    player.weapons = [
      { id: 'pistol', ammo: 8 },
      { id: 'shotgun', ammo: 4 },
    ];
    world.npcManager.policeSpottingPlayer.set(player.id, true);
    timer.update(world.rules.getRemainingSec(), 0);
    notices.showVehicleBanner('taxi');
    notices.pushCenterNotice('Item acquired', 'pickup');
    notices.pushChatMessage('remote', 'Remote', '#123456', 'Ready');
    notices.setWasted(true);

    hud.updateHud(layer, world, player, true, 'plan_a', score, timer, notices, audio);

    const rank = layer.querySelector('.hud-rank-item');
    expect(rank?.textContent?.trim()).toBe('Local: $540 (2K)');
    expect(layer.querySelector('.hud-lcd-timer')?.textContent).toBe('01:00');
    expect(layer.querySelector('.hud-spectate-banner')?.textContent).toContain('Local');
    expect(layer.querySelector('.hud-wanted-spotting')?.textContent).toBe('👮👮');
    expect(layer.querySelectorAll('.hud-vehicle-banner')[1]?.textContent).toBe('taxi');
    expect(layer.querySelector('.hud-center-notice')?.textContent).toBe('Item acquired');
    expect(layer.querySelector('.hud-wasted-overlay')?.textContent).toBe('おだぶつだ！');
    expect(layer.querySelector('.hud-chat-line')?.textContent).toBe('Remote: Ready');
    const self = layer.querySelector(SELF_HUD);
    expect(self?.textContent).toContain('2K | $540');
    expect(self?.textContent).toContain('❤️❤️❤️');
    expect(self?.textContent).toContain(`📻 ${audio.getCurrentStation().name}`);
    expect(layer.querySelector<HTMLElement>('.hud-vehicle-hp-fill')?.style.width).toBe('100.0%');
    expect(layer.querySelector('.hud-vehicle-hp')?.getAttribute('title')).toBe(
      `Vehicle HP: ${vehicle.maxHp}/${vehicle.maxHp}`,
    );
    expect(layer.querySelector('.hud-buff-item[title="Armor"]')?.textContent).toBe('🛡30');
    const selected = layer.querySelector(SELECTED_HOTBAR_SLOT);
    expect(selected?.getAttribute(SLOT_INDEX)).toBe('1');
    expect(selected?.querySelector('.hud-hotbar-ammo')?.textContent).toBe('4');

    hud.updateHud(layer, world, player, true, 'plan_a', score, timer, notices, audio);
    expect(layer.querySelector('.hud-rank-item')).toBe(rank);
    expect(layer.querySelector(SELECTED_HOTBAR_SLOT)).toBe(selected);
    hud.resetHotbarSignature();
    hud.updateHud(layer, world, player, true, 'plan_a', score, timer, notices, audio);
    expect(layer.querySelector(SELECTED_HOTBAR_SLOT)).not.toBe(selected);

    const selfBeforeReset = self?.firstElementChild;
    const hotbarBeforeReset = layer.querySelector(SELECTED_HOTBAR_SLOT);
    hud.resetAllSignatures();
    hud.updateHud(layer, world, player, true, 'plan_a', score, timer, notices, audio);
    expect(self?.firstElementChild).not.toBe(selfBeforeReset);
    expect(layer.querySelector(SELECTED_HOTBAR_SLOT)).not.toBe(hotbarBeforeReset);

    timer.update(null, 0);
    notices.setWasted(false);
    notices.update(10);
    hud.updateHud(layer, world, undefined, false, 'plan_a', score, timer, notices, audio);
    for (const section of ['timer', 'center', 'wasted', 'chat', 'hotbar']) {
      expect(layer.querySelector(`#hud-${section}`)?.children).toHaveLength(0);
    }

    hud.updateHud(layer, world, player, false, PLAN_A, score, timer, notices, audio);
    expect(layer.querySelector(SELECTED_HOTBAR_SLOT)?.getAttribute(SLOT_INDEX)).toBe('1');
    player.activeWeaponIndex = 0;
    hud.updateHud(layer, world, player, false, PLAN_A, score, timer, notices, audio);
    expect(layer.querySelector(SELECTED_HOTBAR_SLOT)?.getAttribute(SLOT_INDEX)).toBe('0');
  });

  it('タグ対象の王冠と複数の通知を順番どおりに表示する', () => {
    const { world, player, layer, hud, timer, notices, score, audio } = createMatchHud('tag');
    world.addPlayer('remote', 'Remote', false);
    notices.pushCenterNotice('一件目の通知', 'pickup');
    notices.pushCenterNotice('二件目の通知', 'pickup');
    notices.pushChatMessage('local', 'Local', '#abcdef', 'こんにちは');
    notices.pushChatMessage('remote', 'Remote', '#123456', '準備完了');

    hud.updateHud(layer, world, player, false, PLAN_A, score, timer, notices, audio);

    const rank = layer.querySelector('#hud-ranks');
    expect(rank?.textContent?.replace(/\s+/g, ' ').trim()).toBe('👑 Local: $540 (0K) Remote: $540 (0K)');
    expect(layer.querySelector('#hud-center')?.textContent).toBe('二件目の通知一件目の通知');
    expect(layer.querySelector('#hud-chat')?.textContent).toBe('Local: こんにちはRemote: 準備完了');
  });

  it('警察が目視している間だけ手配度を強調し、手配が消えたらアイコンを除去する', () => {
    const { world, player, layer, hud, timer, notices, score, audio } = createMatchHud();
    const center = layer.querySelector('#hud-center');
    player.wantedLevel = 2;

    hud.updateHud(layer, world, player, false, PLAN_A, score, timer, notices, audio);
    expect(center?.firstElementChild?.className).toBe('hud-wanted-icons');

    world.npcManager.policeSpottingPlayer.set(player.id, false);
    hud.updateHud(layer, world, player, false, PLAN_A, score, timer, notices, audio);
    expect(center?.firstElementChild?.className).toBe('hud-wanted-icons');

    player.wantedLevel = 0;
    hud.updateHud(layer, world, player, false, PLAN_A, score, timer, notices, audio);
    expect(center?.childElementCount).toBe(0);
  });

  it('操作方式・車両・体力の変化を同じ HUD に反映する', () => {
    const { world, player, layer, hud, timer, notices, score, audio } = createMatchHud();
    player.weapons = [{ id: 'pistol', ammo: 8 }];
    const hotbar = layer.querySelector(HOTBAR_HUD);
    const vehicle = world.spawnVehicle('tank', player.x, player.y, 0);
    vehicle.vehicleWeapon = 'machine_gun';
    vehicle.vehicleWeaponAmmo = 40;
    player.vehicleId = vehicle.id;

    hud.updateHud(layer, world, player, false, 'plan_a', score, timer, notices, audio);
    expect(hotbar?.classList.contains('is-in-vehicle')).toBe(true);
    expect(hotbar?.querySelectorAll(HOTBAR_SLOT)).toHaveLength(2);
    expect(hotbar?.childNodes).toHaveLength(2);
    expect(hotbar?.querySelector(HOTBAR_SLOT)?.className).toBe('hud-hotbar-slot');

    hud.updateHud(layer, world, player, false, 'plan_e', score, timer, notices, audio);
    expect(hotbar?.querySelectorAll(HOTBAR_SLOT)).toHaveLength(1);
    expect(hotbar?.querySelector(SELECTED_HOTBAR_SLOT)?.classList.contains('is-vehicle')).toBe(true);

    Object.assign(player, { vehicleId: null, hp: 0, alive: false });
    hud.updateHud(layer, world, player, false, 'plan_a', score, timer, notices, audio);
    expect(hotbar?.classList.contains('is-in-vehicle')).toBe(false);
    const selfText = layer.querySelector(SELF_HUD)?.textContent;
    expect(selfText?.replace(/\s+/g, ' ').trim()).toBe('0K | $540 💀');
    expect(layer.querySelector('.hud-buffs-row, .hud-vehicle-hp, .hud-spectate-banner, .hud-wanted-icons')).toBeNull();
  });

  it('バフの値は数値があるときだけ表示し、ガードは自分を守る分だけ数える', () => {
    const { world, player, layer, hud, timer, notices, score, audio } = createMatchHud();
    const guard = { x: 1, y: 2, hp: 100, fireCooldown: 0 };
    world.guards.push(
      { ...guard, id: 'local-guard', ownerId: player.id },
      { ...guard, id: 'backup-guard', ownerId: player.id },
      { ...guard, id: 'other-guard', ownerId: 'remote' },
    );
    player.invulnTimer = 1;

    hud.updateHud(layer, world, player, false, 'plan_a', score, timer, notices, audio);

    expect(layer.querySelector('.hud-buffs-row')?.textContent).toBe('★👥2');
    expect(layer.querySelector('.hud-buff-item[title="Invulnerability"]')?.children).toHaveLength(1);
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

    player.loading = false;
    hud.fillHudPlayerBuffers(world);
    const secondTag = hud.nameTagInputsBuf[1];
    hud.fillHudPlayerBuffers(world);
    expect(hud.nameTagInputsBuf.map((entry) => entry.id)).toEqual(['local', 'remote']);
    expect(hud.nameTagInputsBuf[0]).toBe(firstTag);
    expect(hud.nameTagInputsBuf[1]).toBe(secondTag);
    expect(secondTag).not.toBe(firstTag);

    hud.syncHotbarModeClass(layer, 'plan_e', remote);
    const hotbar = layer.querySelector(HOTBAR_HUD);
    expect(hotbar?.className).toBe('is-plan-e is-in-vehicle');
    hud.syncHotbarModeClass(layer, 'plan_a', undefined);
    expect(hotbar?.className).toBe('is-plan-a');
    hud.syncHotbarModeClass(layer, 'plan_f', player);
    expect(hotbar?.className).toBe('is-plan-f');
    expect(() => hud.syncHotbarModeClass(null, 'plan_a', undefined)).not.toThrow();
  });

  it.each([
    { description: '遠クリップ面上', y: -8, visible: true },
    { description: '遠クリップ面の外側', y: -9, visible: false },
  ])('$description でプレイヤーと目的地の画面内表示を切り替える', ({ y, visible }) => {
    const { world, player, hud, layer } = createMatchHud();
    const camera = new OrthographicCamera(-5, 5, 5, -5, 0, 8);
    camera.position.y = 3;
    camera.updateMatrixWorld();
    const overlay = new PlayerPointerOverlay(layer, 1);
    Object.assign(player, { x: 0, y, z: 0 });
    const indicator: RadarIndicator = {
      id: player.id,
      angleRad: 0,
      distanceMeters: 8,
      colorHex: '#abcdef',
      isTagTarget: false,
    };

    const orbit = hud.updatePlayerPointers(world, [indicator], overlay, camera, 400, 300);
    expect(orbit).toEqual(visible ? [] : [indicator]);
    const target = { ...createDestinationMission(player.id), destX: 0, destY: y };
    const arrow = hud.updateDestinationPointer(player, target, overlay, camera, 400, 300);
    expect(arrow?.id ?? null).toBe(visible ? null : target.id);
  });

  it('画面内の相手だけを DOM に描き、中間距離の相手を画面端に向けて補間する', () => {
    const { world, player, hud, layer } = createMatchHud();
    const remote = world.addPlayer('remote', 'Remote', false);
    Object.assign(player, { x: 1, y: 1, z: 0 });
    Object.assign(remote, { x: 18, y: 1, z: 0 });
    const camera = createPointerCamera();
    const overlay = new PlayerPointerOverlay(layer, 2);
    const indicators: RadarIndicator[] = [player, remote].map(({ id }) => ({
      id,
      distanceMeters: 18,
      angleRad: 0.1,
      colorHex: '#123456',
      isTagTarget: false,
    }));

    expect(hud.updatePlayerPointers(world, indicators, overlay, camera, 400, 300)).toEqual([indicators[1]]);
    expect(layer.querySelector<HTMLElement>(PLAYER_POINTER)?.dataset.mode).toBe('onscreen');
    expect(indicators[1].edgeWorldX).toBeCloseTo(7.646, 2);
    expect(indicators[1].edgeWorldY).toBeCloseTo(0.494, 2);
    expect(indicators[1].edgeBlend).toBeGreaterThan(0);
    expect(indicators[1].edgeBlend).toBeLessThan(1);

    remote.x = 30;
    const farIndicator = { id: remote.id, distanceMeters: 30, angleRad: 0, colorHex: '#123456', isTagTarget: false };
    expect(hud.updatePlayerPointers(world, [farIndicator], overlay, camera, 400, 300)).toEqual([farIndicator]);
    overlay.end();
    expect(layer.querySelector<HTMLElement>(PLAYER_POINTER)?.style.display).toBe('none');
    expect(farIndicator).not.toHaveProperty('edgeWorldX');
  });

  it('目的地の矢印を画面内・画面端・遠方で切り替え、ミッション終了時に消す', () => {
    const { player, hud, layer } = createMatchHud();
    Object.assign(player, { x: 2, y: 1, vehicleId: 'taxi' });
    const overlay = new PlayerPointerOverlay(layer);
    const camera = createPointerCamera();
    const mission = createDestinationMission(player.id);
    const outline = layer.querySelector<HTMLElement>('.destination-pointer-outline');

    for (const { x, mode } of [
      { x: 4, mode: 'onscreen' },
      { x: 12, mode: 'edge' },
    ]) {
      overlay.begin();
      const playerArrow = layer.querySelector<HTMLElement>(PLAYER_POINTER);
      overlay.push('#abcdef', { mode: 'onscreen', x: 200, y: 150, angleRad: Math.PI / 2, blend: 1 });
      overlay.begin();
      expect(hud.updateDestinationPointer(player, { ...mission, destX: x }, overlay, camera, 400, 300)).toBeNull();
      expect(outline?.dataset.mode).toBe(mode);
      expect(outline?.style.display).toBe('block');
      expect(playerArrow?.style.display).toBe('none');
    }

    overlay.begin();
    const transition = hud.updateDestinationPointer(player, { ...mission, destX: 16 }, overlay, camera, 400, 300);
    const blend = transition?.edgeBlend ?? 0;
    expect(blend).toBeGreaterThan(0);
    expect(blend).toBeLessThan(1);
    const radius = 1.1 * PLAYER_CONFIG.tileSizeMeters;
    const transitionAngle = Math.atan2(3, 14);
    expect(transition?.worldX).toBeCloseTo((2 + radius * Math.cos(transitionAngle)) * (1 - blend) + 7.646 * blend);
    expect(transition?.worldY).toBeCloseTo((1 + radius * Math.sin(transitionAngle)) * (1 - blend) + 2.223 * blend);
    expect(outline?.style.display).toBe('none');

    const far = hud.updateDestinationPointer(player, mission, overlay, camera, 400, 300);
    const angle = Math.atan2(3, 28);
    expect(far).toMatchObject({
      id: mission.id,
      isTagTarget: false,
      angleRad: angle,
      distanceMeters: Math.hypot(28, 3),
    });
    expect(far?.worldX).toBeCloseTo(2 + radius * Math.cos(angle));
    expect(far?.worldY).toBeCloseTo(1 + radius * Math.sin(angle));

    player.vehicleId = null;
    const onFoot = hud.updateDestinationPointer(player, mission, null, undefined, 400, 300);
    expect(onFoot?.worldX).toBeCloseTo(2 + 0.7 * PLAYER_CONFIG.tileSizeMeters * Math.cos(angle));
    expect(onFoot?.worldY).toBeCloseTo(1 + 0.7 * PLAYER_CONFIG.tileSizeMeters * Math.sin(angle));

    overlay.begin();
    expect(hud.updateDestinationPointer(player, { ...mission, destX: 4 }, overlay, camera, 400, 300)).toBeNull();
    overlay.begin();
    expect(hud.updateDestinationPointer(player, null, overlay, camera, 400, 300)).toBeNull();
    expect(outline?.style.display).toBe('none');
  });
});

/**
 * ワールド座標と画面端の対応を検証できる見下ろしカメラを用意する。
 * @returns 行列更新済みのカメラ
 */
function createPointerCamera(): PerspectiveCamera {
  const camera = new PerspectiveCamera(60, 4 / 3, 0.1, 100);
  camera.position.set(0, 12, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

/**
 * 目的地が有効な試合中ミッションを用意する。
 * @param playerId 乗車中のプレイヤー ID
 * @returns HUD に渡すミッション状態
 */
function createDestinationMission(playerId: string): VehicleMissionState {
  return {
    id: 'destination',
    mode: 'delivery',
    vehicleId: 'taxi',
    vehicleCategory: 'taxi',
    activePlayerId: playerId,
    rewardPlayerId: playerId,
    ownerId: playerId,
    startX: 2,
    startY: 1,
    destX: 30,
    destY: 4,
    destZ: 0,
    destYaw: 0,
    destKind: 'road',
    distanceMeters: 28,
    npcId: null,
    phase: 'driving',
    phaseElapsedSec: 0,
    lockedHpRatio: null,
    hasDestination: true,
    avoidPlayerX: null,
    avoidPlayerY: null,
    checkpointsCleared: 0,
  };
}
