import { describe, expect, it } from 'vitest';
import { KillCause } from '../../../../src/game-app/game/rules/GameRules';
import { formatKillMessage } from '../../../../src/game-app/game/rules/KillMessageFormatter';

describe('キルの文面', () => {
  it.each([
    ['A', 'B', KillCause.WEAPON, undefined, 'Aが武器でBを倒した'],
    ['A', 'B', KillCause.WEAPON, 'unknown', 'Aが武器でBを倒した'],
    ['A', 'B', KillCause.VEHICLE_RAM, undefined, 'Aが車でBをはね飛ばした'],
    ['A', 'B', KillCause.CAR_BOMB, undefined, 'Aが車載爆弾でBを爆死させた'],
    ['A', 'B', KillCause.VEHICLE_RAM, 'pistol', 'AがピストルでBを打ち抜いた'],
    ['A', 'B', KillCause.SUICIDE_OR_COP, undefined, 'Bが警察に倒された'],
    [null, 'B', KillCause.WEAPON, undefined, 'Bが警察に倒された'],
    [null, 'B', KillCause.WEAPON, 'pistol', '警察がピストルでBを打ち抜いた'],
    [null, 'B', KillCause.SUICIDE_OR_COP, 'water', 'Bが水中に落ちて溺死した'],
    ['A', 'B', KillCause.WEAPON, 'suicide', 'Bが自滅した'],
    ['B', 'B', KillCause.WEAPON, undefined, 'Bが自滅した'],
    ['B', 'B', KillCause.SUICIDE_OR_COP, 'cop', 'Bが自滅した'],
    ['B', 'B', KillCause.WEAPON, 'grenade', 'Bが手榴弾でBを爆破した'],
    ['$&', '$1', KillCause.WEAPON, undefined, '$&が武器で$1を倒した'],
  ])('%s → %s（%s・%s）は「%s」', (attackerName, victimName, cause, detail, expected) => {
    expect(formatKillMessage({ attackerName, victimName, cause, detail })).toBe(expected);
  });
});
