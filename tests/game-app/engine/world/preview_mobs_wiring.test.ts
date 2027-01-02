import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cloudShadeFactor } from '../../../../src/domain/placement/cloudShadow';
import { getProjectLaneNetwork } from '../../../../src/domain/road/laneNetwork';
import { PreviewMobs, type PreviewMobsOptions } from '../../../../src/game-app/app/PreviewMobs';
import { SpriteStackRenderer } from '../../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { CrowFlockRenderer } from '../../../../src/game-app/engine/world/CrowFlockRenderer';
import { PigeonFlockRenderer } from '../../../../src/game-app/engine/world/PigeonFlockRenderer';
import { LANES_TEST_MAP, readTestMapProject } from '../../../helpers/map/testMaps';

afterEach(() => vi.restoreAllMocks());

// 登録済みのマップと区別できるよう、写しをプレビューする
const project = { ...readTestMapProject(LANES_TEST_MAP) };
const FOCUS = { x: 100, y: 100 };

/**
 * 描画への受け渡しを記録しながら Mob 層を作る（ワールドの進行は止める）
 * @param options 描画機能
 * @returns Mob 層と、描画の各処理の記録
 */
function setup(options?: PreviewMobsOptions) {
  const proto = SpriteStackRenderer.prototype;
  const spies = {
    sync: vi.spyOn(proto, 'sync').mockImplementation(() => undefined),
    cloud: vi.spyOn(proto, 'setCloudShade'),
    shadow: vi.spyOn(proto, 'setShadowField'),
    underDeck: vi.spyOn(proto, 'setUnderDeckField'),
    dispose: vi.spyOn(proto, 'dispose'),
  };
  const mobs = new PreviewMobs(project, options);
  const step = vi.spyOn(mobs.world, 'step').mockImplementation(() => undefined);
  return { mobs, step, ...spies };
}

describe('プレビューの Mob とワールドの受け渡し', () => {
  it('プレビュー中のマップをそのまま、警察ありのポイント戦の設定で動かす', () => {
    const { mobs } = setup();
    expect(mobs.world.laneNetwork).toBe(getProjectLaneNetwork(project));
    expect(mobs.world.rules.config).toMatchObject({
      mode: 'points',
      mapId: project.spec.id,
      targetValue: 0,
      timeLimitSec: 0,
      copsEnabled: true,
      maxWantedLevel: 6,
    });
  });

  it.each([
    [undefined, false],
    [false, false],
    [true, true],
  ])('群衆の波の指定 %s を %s として渡す', (crowdWave, expected) => {
    expect(setup({ crowdWave }).mobs.world.crowdWaveEnabled).toBe(expected);
  });

  it('毎フレーム、前のティックの出来事を消してから進め、経過時間とともに描画へ渡す', () => {
    const { mobs, step, sync } = setup();
    const order: string[] = [];
    vi.spyOn(mobs.world, 'clearTickEvents').mockImplementation(() => void order.push('clear'));
    step.mockImplementation(() => void order.push('step'));
    sync.mockImplementation(() => void order.push('sync'));
    mobs.update(0.01, FOCUS, 0);
    mobs.update(0.01, FOCUS, 0);
    // 0.01 秒では 1 ティック（1/60 秒）に足りず、2 フレーム目で 1 回進む
    expect(order).toEqual(['clear', 'sync', 'clear', 'step', 'sync']);
    expect(step).toHaveBeenCalledExactlyOnceWith(1 / 60);
    expect(sync).toHaveBeenLastCalledWith(mobs.world, 0.01);
    expect(mobs.world.observer).toEqual(FOCUS);
  });
});

describe('プレビューの Mob の描画', () => {
  it('車両・人物の描画を自分のグループに入れ、破棄で解放する', () => {
    const { mobs, dispose } = setup();
    expect(mobs.group.children).toHaveLength(1);
    mobs.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it('雲の影は、使うときだけ、今の雲の時刻の濃さを渡す', () => {
    expect(setup().cloud).not.toHaveBeenCalled();
    vi.restoreAllMocks();
    const { mobs, cloud } = setup({ cloudShadows: true });
    const shade = cloud.mock.lastCall?.[0];
    const samples = Array.from({ length: 40 }, (_, i) => [i * 17, i * 23]);
    for (const time of [0, 90]) {
      mobs.update(0, FOCUS, time);
      expect(samples.map(([x, y]) => shade?.(x, y))).toEqual(samples.map(([x, y]) => cloudShadeFactor(x, y, time, 1)));
    }
    expect(new Set(samples.map(([x, y]) => shade?.(x, y))).size).toBeGreaterThan(1);
  });

  it('建物の影・高架下の判定・信号の灯をワールドのグループから受け取り、信号は経過時間で進める', () => {
    const { mobs, shadow, underDeck } = setup();
    const lights = { update: vi.fn() };
    const world = new THREE.Group();
    const shadowField = { polygonCount: 0, isShadowedAt: vi.fn() };
    const underDeckField = { isUnderDeck: vi.fn() };
    Object.assign(world.userData, { shadowField, underDeckField, trafficSignalLights: lights });
    mobs.attach(new THREE.Scene(), world);
    expect(shadow).toHaveBeenLastCalledWith(shadowField);
    expect(underDeck).toHaveBeenLastCalledWith(underDeckField);
    mobs.world.elapsedSec = 12.5;
    mobs.update(0, FOCUS, 0);
    expect(lights.update).toHaveBeenLastCalledWith(12.5);
  });

  it('影や信号の無いワールドでは、判定を外して信号を動かさない', () => {
    const { mobs, shadow, underDeck } = setup();
    mobs.attach(new THREE.Scene(), new THREE.Group());
    expect(shadow).toHaveBeenLastCalledWith(null);
    expect(underDeck).toHaveBeenLastCalledWith(null);
    expect(() => mobs.update(0, FOCUS, 0)).not.toThrow();
  });
});

describe('プレビューの鳥の群れ', () => {
  it.each([
    ['候補が無い', undefined],
    ['候補が空', []],
  ])('止まり場の%sなら置かない', (_label, candidates) => {
    const { mobs } = setup({ crows: true, pigeons: true });
    const world = new THREE.Group();
    world.userData.crowRoostCandidates = candidates;
    mobs.attach(new THREE.Scene(), world);
    expect(mobs.group.children).toHaveLength(1);
  });

  it('候補があれば自分のグループに入れ、破棄で解放する', () => {
    const { mobs } = setup({ crows: true, pigeons: true });
    const disposals = [CrowFlockRenderer, PigeonFlockRenderer].map((r) => vi.spyOn(r.prototype, 'dispose'));
    const world = new THREE.Group();
    world.userData.crowRoostCandidates = [0, 60, 120].map((x) => ({ x, y: 0, z: 10, groundZ: 0 }));
    mobs.attach(new THREE.Scene(), world);
    expect(mobs.group.children).toHaveLength(3);
    mobs.dispose();
    for (const dispose of disposals) expect(dispose).toHaveBeenCalledOnce();
  });
});
