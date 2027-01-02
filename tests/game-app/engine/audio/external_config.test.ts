import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUDIO_ASSET_PATHS, AudioEngine, RADIO_STATIONS } from '../../../../src/game-app/engine/audio/AudioEngine';
import engineSrc from '../../../../src/game-app/engine/audio/AudioEngine.ts?raw';
import gameSource from '../../../../src/game-app/game/config/gameConfig.ts?raw';
import npcSource from '../../../../src/game-app/game/config/npcConfig.ts?raw';
import constantsSrc from '../../../../src/game-app/game/constants.ts?raw';
import { checkWiring } from '../../../helpers/app/checkWiring';

describe('定数外部化・MapSpec移動・Audio可変リスト仕様', () => {
  it('AudioEngine の RADIO_STATIONS と AUDIO_ASSET_PATHS が外部ファイル src/engine/audioConfig.ts に分離され、可変長で動作する', () => {
    const configPath = resolve(process.cwd(), 'src/game-app/engine/audio/audioConfig.ts');
    expect(existsSync(configPath)).toBe(true);

    checkWiring(engineSrc, "from './audioConfig'", true, 'engineSrc');
    expect(Array.isArray(RADIO_STATIONS)).toBe(true);
    expect(Object.keys(AUDIO_ASSET_PATHS).length).toBeGreaterThan(0);

    const engine = new AudioEngine();
    expect(engine.getCurrentStation()).toBeDefined();
    engine.cycleRadioStation();
    expect(engine.getCurrentStation()).toBeDefined();
  });

  it('constants.ts の定数が外部ファイル src/game/config/gameConfig.ts に分離され、日本語コメントが記載されている', () => {
    const gameConfigPath = resolve(process.cwd(), 'src/game-app/game/config/gameConfig.ts');
    expect(existsSync(gameConfigPath)).toBe(true);
    const content = gameSource;
    checkWiring(content, /[\u3040-\u30ff\u4e00-\u9faf]/, true, 'content');
    checkWiring(content, 'EXPLOSION_SPECS', true, 'content');
    checkWiring(content, 'WEAPONS', true, 'content');
    checkWiring(content, 'VEHICLES', true, 'content');
    checkWiring(content, 'WANTED_LEVELS', true, 'content');
  });

  it('NpcVehicleManager.ts の定数が外部ファイル src/game/config/npcConfig.ts に分離され、日本語コメントが記載されている', () => {
    const npcConfigPath = resolve(process.cwd(), 'src/game-app/game/config/npcConfig.ts');
    expect(existsSync(npcConfigPath)).toBe(true);
    const content = npcSource;
    checkWiring(content, /[\u3040-\u30ff\u4e00-\u9faf]/, true, 'content');
    checkWiring(content, 'MAX_TRAFFIC_NPCS', true, 'content');
    checkWiring(content, 'MAX_AMBIENT_PEDS', true, 'content');
  });

  it('MapSpec と MAPS は constants.ts ではなくマップファイル側 (src/map/MapSpecs.ts / MapData.ts) で保持されている', () => {
    const mapSpecsPath = resolve(process.cwd(), 'src/map/MapSpecs.ts');
    expect(existsSync(mapSpecsPath)).toBe(true);

    checkWiring(constantsSrc, 'export interface MapSpec', false, 'constantsSrc');
    checkWiring(constantsSrc, 'export const MAPS', false, 'constantsSrc');
  });
});
