import type { NpcDriverAI } from '../NpcTypes';

/**
 * 通常巡回する一般ドライバーの AI 状態を初期値で作る
 * @returns AI ドライバー状態
 */
export function createCivilianDriverAi(): NpcDriverAI {
  return {
    role: 'civilian',
    state: 'patrol',
    aggression: false,
    maxDriveSpeed: null,
    stayInCar: false,
    useCarWeapon: false,
    isAggressivePersonality: false,
    stateTimer: 0,
    stopLineCooldown: 0,
    lastTileKey: '',
    threatSearch: 'none',
    threatReaction: 'none',
    crewDeployed: false,
    missionOrder: null,
  };
}
