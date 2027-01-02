import { expect, it, vi } from 'vitest';
import { PlayerActor } from '../../../src/game-app/game/CharacterActor';
import { processWeaponFireInput, processWeaponSwitchInput } from '../../../src/game-app/game/PlayerWeaponInput';
import { InputAction } from '../../../src/game-app/input/InputManager';

it('武器を一度だけ切り替え、投擲の溜めを上限で止めて離した瞬間だけ発射する', () => {
  const p = new PlayerActor({ id: 'local', name: 'Local', isBot: false, colorIndex: 0, x: 0, y: 0 });
  p.weapons.push({ id: 'grenade', ammo: 2 });
  const input = { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.NEXT_WEAPON | InputAction.FIRE };
  const combat = { fireWeapon: vi.fn() };
  for (let i = 0; i < 2; i++) {
    processWeaponSwitchInput(p, input);
    processWeaponFireInput(p, input, 1, combat);
  }
  expect(p.throwChargeSec).toBe(1.5);
  expect(combat.fireWeapon).not.toHaveBeenCalled();
  input.actions = 0;
  processWeaponFireInput(p, input, 1, combat);
  processWeaponFireInput(p, input, 1, combat);
  expect(combat.fireWeapon).toHaveBeenCalledExactlyOnceWith(p, 1.5);
  expect(p.throwChargeSec).toBe(0);
});
