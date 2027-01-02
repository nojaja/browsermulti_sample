import { describe, expect, it } from 'vitest';
import { NpcPedestrianActor, PlayerActor } from '../../../src/game-app/game/CharacterActor';
import { PLAYER_CONFIG } from '../../../src/game-app/game/constants';

/**
 * 検証用プレイヤーを作る。
 * @param isBot Bot として作るか
 * @returns プレイヤーアクター
 */
function makePlayer(isBot = false): PlayerActor {
  return new PlayerActor({ id: isBot ? 'b1' : 'p1', name: 'P', isBot, colorIndex: 2, x: 1, y: 2 });
}

/**
 * 検証用の市民 NPC を作る。
 * @returns NPC アクター
 */
function makeCivilian(): NpcPedestrianActor {
  return new NpcPedestrianActor({ id: 'ped_s', role: 'civilian', x: 0, y: 0 });
}

/** tickTimers が減算する状態タイマー一覧 */
const TIMER_KEYS = [
  'invulnTimer',
  'invisTimer',
  'electroTimer',
  'electroCooldown',
  'doubleDamageTimer',
  'fastReloadTimer',
  'stunCooldown',
  'fireCooldown',
  'vehicleRamCooldown',
  'punchTimer',
] as const;

describe('CharacterActor の初期状態', () => {
  it('PlayerActor は役割・入力エッジ・スポーン無敵・既定の素手を初期化する', () => {
    const player = makePlayer();
    expect(player).toMatchObject({
      role: 'player',
      z: 0,
      angle: 0,
      armor: 0,
      alive: true,
      downed: false,
      isTagTarget: false,
      lastEnterExitPressed: false,
      lastNextWeaponPressed: false,
      lastPrevWeaponPressed: false,
      lastJumpPressed: false,
      lastSpecialPressed: false,
      lastWeaponSlot: 0,
      isShockedThisTick: false,
      pendingExit: false,
      vehicleId: null,
      invulnTimer: PLAYER_CONFIG.respawnInvulnSec,
    });
    expect(player.weapons).toEqual([{ id: 'fist', ammo: Infinity }]);
    expect(player.isPlayerControlled).toBe(true);

    const bot = makePlayer(true);
    expect(bot.role).toBe('bot');
    expect(bot.isPlayerControlled).toBe(true);
    expect(makeCivilian().isPlayerControlled).toBe(false);
  });

  it('NpcPedestrianActor は未指定項目に既定値を、指定項目に初期値を使う', () => {
    expect(makeCivilian()).toMatchObject({
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      angle: 0,
      alive: true,
      downed: false,
      timer: 0,
      fireCooldown: 0,
      state: 'walk',
      missionOwnerId: null,
    });
    const npc = new NpcPedestrianActor({
      id: 'ped_i',
      role: 'cop',
      x: 0,
      y: 0,
      z: 1,
      vz: 2,
      vx: 3,
      vy: 4,
      angle: 0.5,
      alive: false,
      downed: true,
      timer: 6,
      fireCooldown: 0.75,
    });
    expect(npc).toMatchObject({ z: 1, vz: 2, vx: 3, vy: 4, angle: 0.5, alive: false, downed: true, timer: 6 });
    expect(npc.fireCooldown).toBe(0.75);
  });
});

describe('CharacterActor.tickTimers', () => {
  it('すべての状態タイマーを dt だけ減らし、0 で止める', () => {
    const npc = makeCivilian();
    for (const key of TIMER_KEYS) npc[key] = 1;
    npc.tickTimers(0.25);
    for (const key of TIMER_KEYS) expect(npc[key]).toBe(0.75);
    npc.tickTimers(1);
    for (const key of TIMER_KEYS) expect(npc[key]).toBe(0);
  });
});

describe('CharacterActor.applyDamage', () => {
  it('0 以下のダメージは無視し、攻撃者も記録しない', () => {
    const npc = makeCivilian();
    const hp = npc.hp;
    expect(npc.applyDamage(0, 'p1')).toBe(0);
    expect(npc.applyDamage(-5, 'p1')).toBe(0);
    expect(npc.hp).toBe(hp);
    expect(npc.lastDamageBy).toBeNull();
  });

  it('アーマーが足りる分はアーマーだけが減り、0 以下のアーマーは吸収しない', () => {
    const npc = makeCivilian();
    const hp = npc.hp;
    npc.armor = 50;
    expect(npc.applyDamage(20, 'p1')).toBe(20);
    expect(npc).toMatchObject({ armor: 30, hp });

    npc.armor = -5;
    expect(npc.applyDamage(10, 'p2')).toBe(10);
    expect(npc).toMatchObject({ armor: -5, hp: hp - 10, lastDamageBy: 'p2' });
  });
});

describe('CharacterActor の武器スロット', () => {
  it('選択中スロットが無効なら先頭スロット、スロットが空なら素手を返す', () => {
    const player = makePlayer();
    player.weapons = [{ id: 'pistol', ammo: 12 }];
    player.activeWeaponIndex = 3;
    expect(player.getActiveWeaponSlot()).toEqual({ id: 'pistol', ammo: 12 });
    player.weapons = [];
    expect(player.getActiveWeaponSlot()).toEqual({ id: 'fist', ammo: Infinity });
  });

  it('selectWeaponSlot は範囲内のインデックスだけを選択し、投擲チャージをリセットする', () => {
    const player = makePlayer();
    player.weapons.push({ id: 'pistol', ammo: 12 });
    player.throwChargeSec = 0.5;
    for (const invalid of [-1, 2]) {
      player.selectWeaponSlot(invalid);
      expect(player.activeWeaponIndex).toBe(0);
      expect(player.throwChargeSec).toBe(0.5);
    }
    player.selectWeaponSlot(1);
    expect(player.activeWeaponIndex).toBe(1);
    expect(player.throwChargeSec).toBe(0);
  });

  it('NPC の weaponId 設定は武器スロットが空なら新しいスロットを追加する', () => {
    const npc = makeCivilian();
    npc.weapons = [];
    npc.weaponId = 'pistol';
    expect(npc.weapons).toEqual([{ id: 'pistol', ammo: Infinity }]);
  });
});
