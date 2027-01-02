import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PreviewCameraRig } from '../../src/shared/PreviewCameraRig';

/** 起動処理がプレビューへ渡す項目のうち、検査に使うもの */
interface PreviewOptions {
  createCameraRig: (aspect: number) => PreviewCameraRig;
  mountCameraControls: (container: object) => void;
  describeCameraMode: () => string;
  mountFpsMonitor: (container: object) => object;
  sceneOptions: object;
  worldLight: object;
  setupScene: (renderer: string, scene: string) => string;
  createPostFx: (renderer: string) => string;
  createMobs: (project: string) => object;
}

const mocks = vi.hoisted(() => ({
  startPreview: vi.fn(),
  startGame: vi.fn(),
  game: vi.fn(),
  mobs: vi.fn(),
  fps: vi.fn(),
  setupScene: vi.fn(() => 'haze'),
  postFx: vi.fn(() => 'pipeline'),
  mountSelect: vi.fn(),
  audio: { name: 'preview-audio' },
}));

vi.mock('../../src/game-app/app/GameApp', () => ({
  /** 起動だけを記録するゲーム本体の代役 */
  GameApp: class {
    start = mocks.startGame;
    /**
     * 表示先を記録する
     * @param root 表示先
     */
    constructor(root: unknown) {
      mocks.game(root);
    }
  },
}));
vi.mock('../../src/game-app/app/PreviewMobs', () => ({
  /** 引数だけを記録する Mob の代役 */
  PreviewMobs: class {
    /**
     * 引数を記録する
     * @param args 引数
     */
    constructor(...args: unknown[]) {
      mocks.mobs(...args);
    }
  },
}));
vi.mock('../../src/game-app/ui/FpsMonitor', () => ({
  /** 引数だけを記録する FPS 表示の代役 */
  FpsGraphOverlay: class {
    /**
     * 引数を記録する
     * @param args 引数
     */
    constructor(...args: unknown[]) {
      mocks.fps(...args);
    }
  },
}));
vi.mock('../../src/game-app/app/PreviewAudio', () => ({ createPreviewAudio: vi.fn(() => mocks.audio) }));
vi.mock('../../src/game-app/app/V3PreviewRunner', () => ({ startV3PreviewMode: mocks.startPreview }));
vi.mock('../../src/shared/DaylightScene', () => ({ setupDaylightScene: mocks.setupScene }));
vi.mock('../../src/shared/PostFxPipeline', () => ({ createPostFxPipeline: mocks.postFx }));
vi.mock('../../src/shared/PreviewCameraModeSelect', () => ({ mountPreviewCameraModeSelect: mocks.mountSelect }));

/** 表示先の要素の代役 */
let root: { innerHTML: string } | null;

/**
 * 指定の URL で、ゲーム本体の入口を読み込む
 * @param search URL の ? 以降
 */
async function boot(search: string): Promise<void> {
  vi.stubGlobal('window', { location: { search } });
  vi.stubGlobal('document', { getElementById: vi.fn((id: string) => (id === 'app' ? root : null)) });
  vi.resetModules();
  await import('../../src/game-app/main');
}

/**
 * プレビューで起動し、渡された項目を返す
 * @param search ?preview=1 に続ける指定
 * @returns 渡された項目
 */
async function bootPreview(search = ''): Promise<PreviewOptions> {
  await boot(`?preview=1${search}`);
  expect(mocks.startPreview).toHaveBeenCalledTimes(1);
  expect(mocks.startPreview.mock.calls[0][0]).toBe(root);
  return mocks.startPreview.mock.calls[0][1] as PreviewOptions;
}

beforeEach(() => {
  root = { innerHTML: '' };
  mocks.startPreview.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => {
  vi.resetModules();
});

describe('ゲーム本体の入口', () => {
  it('指定が無いか、preview が 1 でなければ、ゲームを始める', async () => {
    for (const search of ['', '?preview=0', '?quality=low']) {
      mocks.game.mockClear();
      mocks.startGame.mockClear();
      await boot(search);
      expect(mocks.game.mock.calls).toEqual([[root]]);
      expect(mocks.startGame).toHaveBeenCalledTimes(1);
    }
    expect(mocks.startPreview).not.toHaveBeenCalled();
  });

  it('表示先の要素が無ければ、何も始めない', async () => {
    root = null;
    await boot('');
    await boot('?preview=1');
    expect(mocks.game).not.toHaveBeenCalled();
    expect(mocks.startPreview).not.toHaveBeenCalled();
  });
});

describe('実ゲームプレビューの入口', () => {
  it('ゲームは始めず、URL のカメラ・状態・高度で視点を作る', async () => {
    const options = await bootPreview('&cam=free-aerial&pose=vmax&h=320');
    expect(mocks.game).not.toHaveBeenCalled();
    const rig = options.createCameraRig(2);
    expect(rig.getHeight()).toBe(320);
    expect(rig.getMode()).toBe('free-aerial');
    expect((rig.getCamera() as { aspect: number }).aspect).toBe(2);
    expect(options.createCameraRig(1)).toBe(rig);
    expect(options.describeCameraMode()).toBe('自由俯瞰・航空写真角度（斜め15°・ズーム可）（乗車・最高速）');
    const container = {};
    options.mountCameraControls(container);
    expect(mocks.mountSelect.mock.calls).toEqual([[container, rig]]);
  });

  it('指定が無ければ、従来の自由俯瞰・既定の高度・徒歩にする', async () => {
    const options = await bootPreview();
    expect(options.createCameraRig(1).getHeight()).toBe(160);
    expect(options.describeCameraMode()).toBe('自由俯瞰・従来（斜め約33°・ズーム可）（徒歩）');
  });

  it('FPS の表示は、最初は隠して右上に置く', async () => {
    const options = await bootPreview();
    const container = {};
    options.mountFpsMonitor(container);
    expect(mocks.fps.mock.calls).toEqual([[container, { initiallyVisible: false, topPx: 52, rightPx: 12 }]]);
  });

  it('品質は指定が無ければ高とし、個別の指定を優先する', async () => {
    const features = await import('../../src/shared/GraphicsFeatures');
    for (const [search, quality] of [
      ['', 'high'],
      ['&quality=low', 'low'],
      ['&gfx=pigeons:off,bloom:off,heightHaze:off', 'high'],
    ]) {
      mocks.startPreview.mockClear();
      mocks.mobs.mockClear();
      const options = await bootPreview(search);
      const f = features.resolveGraphicsFeatures(quality, features.parseGfxOverrides(`?preview=1${search}`));
      expect(options.sceneOptions).toEqual(features.toSceneFeatureOptions(f, quality));
      expect(options.worldLight).toEqual(features.toWorldLightOptions(f));
      options.createMobs('project');
      expect(mocks.mobs.mock.calls).toEqual([
        [
          'project',
          {
            sprite: features.toSpriteRendererOptions(f),
            crowdWave: f.crowdWave,
            cloudShadows: features.toWorldLightOptions(f).cloudShadows,
            crows: f.crows,
            pigeons: f.pigeons,
            audio: mocks.audio,
          },
        ],
      ]);
      expect(options.setupScene('renderer', 'scene')).toBe('haze');
      expect(mocks.setupScene).toHaveBeenLastCalledWith('renderer', 'scene', 'noon', f.heightHaze);
      expect(options.createPostFx('renderer')).toBe('pipeline');
      expect(mocks.postFx).toHaveBeenLastCalledWith('renderer', features.toPostFxOptions(f), 'noon');
    }
  });

  it('プレビューの開始に失敗したら、理由を画面と記録に出す', async () => {
    const failure = new Error('no map');
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    mocks.startPreview.mockRejectedValue(failure);
    await boot('?preview=1');
    await vi.waitFor(() => expect(logged).toHaveBeenCalledWith(failure));
    expect(root?.innerHTML).toContain('Preview Error: Error: no map');
  });
});
