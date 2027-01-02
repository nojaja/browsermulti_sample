import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CrowRoost } from '../../../src/domain/vfx/crows';
import { createPreviewAudio } from '../../../src/game-app/app/PreviewAudio';
import { PreviewMobs } from '../../../src/game-app/app/PreviewMobs';
import { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';
import { CrowFlockRenderer } from '../../../src/game-app/engine/world/CrowFlockRenderer';
import { PigeonFlockRenderer } from '../../../src/game-app/engine/world/PigeonFlockRenderer';
import { nearestPopulationAnchor } from '../../../src/game-app/game/PopulationAnchors';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { createPreviewSeeThrough } from '../../../src/map/preview/PreviewSeeThrough';
import { PREVIEW_CAMERA_MODE_OPTIONS, PreviewCameraRig } from '../../../src/shared/PreviewCameraRig';
import { LANES_TEST_MAP, readTestMapProject } from '../../helpers/map/testMaps';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';
import { createEmptyFlatWorld, mapCenter, setupPlayerWorld } from '../../helpers/world/worldStateTestKit';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** 自由俯瞰系のカメラモード */
const FREE_MODES = ['free-classic', 'free-aerial', 'free'];

/**
 * 車線テストマップの Mob 層と、最初のノードの位置を作る
 * @returns Mob 層と注視点
 */
function setupMobs(): { mobs: PreviewMobs; focus: { x: number; y: number } } {
  const project = readTestMapProject(LANES_TEST_MAP);
  const mobs = new PreviewMobs(project, { crowdWave: true, cloudShadows: true });
  return { mobs, focus: { x: project.nodes[0].x, y: project.nodes[0].y } };
}

describe('実ゲームプレビューの Mob', () => {
  it('プレイヤーを作らずに、注視点の周りへ NPC 車両と歩行者を出す', () => {
    const { mobs, focus } = setupMobs();
    for (let i = 0; i < 300; i++) mobs.update(1 / 60, focus, i / 60);
    const { world } = mobs;
    const cars = [...world.vehicles.values()].filter((v) => v.isNpc);
    expect(world.players.size).toBe(0);
    expect(cars.length).toBeGreaterThan(0);
    expect(world.npcManager.pedestrians.length).toBeGreaterThan(0);
    for (const v of cars) expect(Math.hypot(v.x - focus.x, v.y - focus.y)).toBeLessThan(145);
    expect(world.elapsedSec).toBeCloseTo(5, 1);
    mobs.dispose();
  });

  it('アイテムはシーン側のマーカーに任せ、二重に描かない', () => {
    const { mobs } = setupMobs();
    expect(mobs.world.pickups).toHaveLength(0);
    mobs.dispose();
  });

  it('長く止まった後の 1 フレームで進める時間には上限がある', () => {
    const { mobs, focus } = setupMobs();
    mobs.update(10, focus, 0);
    expect(mobs.world.elapsedSec).toBeLessThanOrEqual(0.1);
    mobs.dispose();
  });

  it('シーンへ付け外しできる', () => {
    const { mobs } = setupMobs();
    const scene = new THREE.Scene();
    mobs.attach(scene, new THREE.Group());
    expect(scene.children).toContain(mobs.group);
    mobs.dispose();
    expect(scene.children).toHaveLength(0);
  });
});

describe('実ゲームプレビューのカラス・ハト', () => {
  const ROOSTS: CrowRoost[] = [0, 60, 120].map((x) => ({ x, y: 0, z: 10, groundZ: 0 }));

  it.each([
    ['両方', true, true],
    ['カラスだけ', true, false],
    ['ハトだけ', false, true],
  ])('%s を出せる。昼固定でも両方とも出る時間として動かす', (_label, crows, pigeons) => {
    const crow = vi.spyOn(CrowFlockRenderer.prototype, 'update').mockImplementation(() => undefined);
    const pigeon = vi.spyOn(PigeonFlockRenderer.prototype, 'update').mockImplementation(() => undefined);
    const mobs = new PreviewMobs(readTestMapProject(LANES_TEST_MAP), { crows, pigeons });
    const world = new THREE.Group();
    world.userData.crowRoostCandidates = ROOSTS;
    mobs.attach(new THREE.Scene(), world);
    mobs.update(1 / 60, { x: 0, y: 0 }, 0);
    expect(crow.mock.calls.map((c) => c[2])).toEqual(crows ? [true] : []);
    expect(pigeon.mock.calls.map((c) => c[2])).toEqual(pigeons ? [true] : []);
    mobs.dispose();
  });
});

describe('実ゲームプレビューの音', () => {
  it('注視点の近くの銃声だけを鳴らし、サイレンは注視点からの距離で鳴らす。破棄でループを止める', () => {
    const audio = new AudioEngine();
    const shot = vi.spyOn(audio, 'playShot').mockImplementation(() => undefined);
    const ambience = vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => undefined);
    const stop = vi.spyOn(audio, 'stopAllGameLoops').mockImplementation(() => undefined);
    const mobs = new PreviewMobs(readTestMapProject(LANES_TEST_MAP), { audio });
    const { world } = mobs;
    vi.spyOn(world, 'step').mockImplementation(() => {
      world.recentShots.push(
        { playerId: 'ped_1', weaponId: 'pistol', x: 110, y: 100 },
        { playerId: 'ped_2', weaponId: 'shotgun', x: 200, y: 100 },
      );
    });
    world.vehicles.clear();
    const police = world.spawnVehicle('police', 130, 140, 0);
    police.sirenActive = true;
    mobs.update(1 / 60, { x: 100, y: 100 }, 0);
    expect(shot.mock.calls).toEqual([['pistol']]);
    expect(ambience.mock.lastCall?.[0]).toMatchObject({ sirenType: 'police', sirenDistance: 50, inVehicle: false });
    mobs.dispose();
    expect(stop).toHaveBeenCalled();
  });

  it('最初の操作で再生を解除し、タブが隠れてもループを止めず、戻ったら止められた音を再開する', () => {
    const unlock = vi.spyOn(AudioEngine.prototype, 'unlock').mockImplementation(() => undefined);
    const stop = vi.spyOn(AudioEngine.prototype, 'stopAllGameLoops').mockImplementation(() => undefined);
    const resume = vi.spyOn(AudioEngine.prototype, 'resumeIfStopped').mockImplementation(() => undefined);
    const win = new EventTarget();
    const doc = Object.assign(new EventTarget(), { hidden: false });
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => null) });
    createPreviewAudio();
    expect(unlock).not.toHaveBeenCalled();
    win.dispatchEvent(new Event('keydown'));
    win.dispatchEvent(new Event('pointerdown'));
    expect(unlock).toHaveBeenCalledTimes(2);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(stop).not.toHaveBeenCalled();
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    win.dispatchEvent(new Event('focus'));
    expect(resume).toHaveBeenCalledTimes(3);
  });
});

describe('観測点（プレイヤーのいないワールドの NPC 補充の基準）', () => {
  it('既定では無く、プレイヤーのいないワールドに NPC は湧かない', () => {
    const world = new WorldState(
      testMatchConfig({ mapId: LANES_TEST_MAP, targetValue: 0, timeLimitSec: 0, maxWantedLevel: 0 }),
      { project: readTestMapProject(LANES_TEST_MAP) },
    );
    expect(world.observer).toBeNull();
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(world.npcManager.pedestrians).toHaveLength(0);
  });

  it('観測点の近くは見えている扱い、遠くは視界外', () => {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    expect(world.isOutsideAllPlayersVisibility(c.x, c.y)).toBe(true);
    world.observer = c;
    expect(world.isOutsideAllPlayersVisibility(c.x + 5, c.y)).toBe(false);
    expect(world.isOutsideAllPlayersVisibility(c.x + 60, c.y)).toBe(true);
  });

  it('最寄りの基準は、生存プレイヤーと観測点のうち近い方', () => {
    const { world, p } = setupPlayerWorld();
    expect(nearestPopulationAnchor(world, p.x, p.y)).toBe(p);
    world.observer = { x: p.x + 50, y: p.y };
    expect(nearestPopulationAnchor(world, p.x + 10, p.y)).toBe(p);
    expect(nearestPopulationAnchor(world, p.x + 40, p.y)).toBe(world.observer);
    p.alive = false;
    expect(nearestPopulationAnchor(world, p.x, p.y)).toBe(world.observer);
    world.observer = null;
    expect(nearestPopulationAnchor(world, p.x, p.y)).toBeNull();
  });

  it('観測点から遠く離れた歩行者は消え、近くの歩行者は残る', () => {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    world.observer = { x: c.x, y: c.y };
    const near = world.npcManager.spawnPedestrian('civilian', c.x + 5, c.y);
    const far = world.npcManager.spawnPedestrian('civilian', c.x + 90, c.y);
    world.npcManager.pedManager.updatePedestrians(1 / 60);
    expect(world.npcManager.pedestrians).toContain(near);
    expect(world.npcManager.pedestrians).not.toContain(far);
  });
});

describe('自由俯瞰では X-Ray を使わない', () => {
  it.each(PREVIEW_CAMERA_MODE_OPTIONS.map((o) => o.value))('%s が自由俯瞰かどうかをリグが返す', (mode) => {
    expect(new PreviewCameraRig(1, mode).isFreeView()).toBe(FREE_MODES.includes(mode));
  });

  it('無効にするとすぐに透かしが消え、有効へ戻すと再び透かす', () => {
    const st = createPreviewSeeThrough();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 30, 0.01);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 20), new THREE.MeshBasicMaterial());
    roof.position.y = 10;
    const group = new THREE.Group().add(roof);
    group.updateMatrixWorld(true);
    /**
     * 1 フレーム進める
     * @returns なし
     */
    const tick = () => st.update(camera, group, { x: 0, y: 0, z: 0 }, 0.05);
    tick();
    expect(st.uniforms.uOccludedFactor.value).toBeGreaterThan(0);
    st.disable();
    expect(st.uniforms.uOccludedFactor.value).toBe(0);
    tick();
    expect(st.uniforms.uOccludedFactor.value).toBeGreaterThan(0);
  });
});
