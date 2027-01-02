// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { disposeThreeResources, type SceneResourceHolder, type ScreenResourceHolder } from '../../../src/game-app/app/SceneDisposal';
import { ExplosionVfxManager } from '../../../src/game-app/engine/vfx/ExplosionVfx';
import { ChunkRenderer } from '../../../src/game-app/engine/world/ChunkRenderer';
import { resolveGraphicsFeatures, type GraphicsFeatures } from '../../../src/shared/GraphicsFeatures';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { gridMap } from '../../helpers/map/chunkGrid';

interface GameAppTestAccess {
  mouseNdc: { x: number; y: number };
  isPortraitRotated: boolean;
  v3Occluded: boolean;
  localPlayerId: string;
  graphicsFeatures: GraphicsFeatures;
  allowMidGameJoin: boolean;
  lastHostSpectator: boolean;
  lastRecordReplay: boolean;
  updatePointerNdc(clientX: number, clientY: number, canvas: HTMLCanvasElement): void;
  renderer: { compile: (scene: THREE.Scene, camera: THREE.Camera) => void } | null;
  scene: THREE.Scene | null;
  cameraCtrl: { camera: THREE.Camera } | null;
  spriteRenderer: { explosionVfx: ExplosionVfxManager } | null;
  warmUpSceneShaders(): void;
}

/**
 * テスト用のモック DOMRect を生成する。
 * @param width 矩形の幅
 * @param height 矩形の高さ
 * @returns モック DOMRect
 */
function createMockRect(width: number, height: number): DOMRect {
  return {
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    /**
     * JSON シリアライズ用ダミー。
     * @returns 空オブジェクト
     */
    toJSON: () => ({}),
  } as DOMRect;
}

const createdApps: GameApp[] = [];

/**
 * テスト用 GameApp インスタンスを生成する。
 * @returns テストアクセス用 GameApp
 */
function createApp(): GameAppTestAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<GameAppTestAccess>(app);
}

describe('GameApp のポインタNDC更新とシェーダーウォームアップ', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    for (const app of createdApps.splice(0)) {
      app.dispose();
    }
    document.body.innerHTML = '';
  });

  it('updatePointerNdc は有効な矩形なら mouseNdc を更新し、無効な矩形 (幅0) なら前回の値を維持する', () => {
    const app = createApp();
    expect(app.v3Occluded).toBe(false);
    expect(app.localPlayerId).toBe('p1');
    expect(app.graphicsFeatures).toEqual(resolveGraphicsFeatures('medium'));
    expect(app.allowMidGameJoin).toBe(false);
    expect(app.lastHostSpectator).toBe(false);
    expect(app.lastRecordReplay).toBe(false);
    expect(app.isPortraitRotated).toBe(false);
    const canvas = document.createElement('canvas');

    const validRect = createMockRect(200, 100);
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(validRect);
    app.isPortraitRotated = false;
    app.updatePointerNdc(200, 0, canvas);
    expect(app.mouseNdc).toEqual({ x: 1, y: 1 });

    // 幅0の矩形では null になるため mouseNdc を上書きしない
    const zeroWidthRect = createMockRect(0, 100);
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(zeroWidthRect);
    app.updatePointerNdc(0, 0, canvas);
    expect(app.mouseNdc).toEqual({ x: 1, y: 1 });
  });

  it('warmUpSceneShaders は spriteRenderer ありの場合に非表示ノードと爆発VFXを一時可視化して compile し元に戻す', () => {
    const app = createApp();
    const scene = new THREE.Scene();
    const hiddenChild = new THREE.Object3D();
    hiddenChild.visible = false;
    scene.add(hiddenChild);

    const explosionVfx = new ExplosionVfxManager();
    scene.add(explosionVfx.group);

    let visibleDuringCompile = false;
    let dummyCountDuringCompile = 0;
    const compileMock = vi.fn(() => {
      visibleDuringCompile = hiddenChild.visible;
      dummyCountDuringCompile = explosionVfx.group.children.length;
    });

    const camera = new THREE.PerspectiveCamera();
    app.scene = scene;
    app.renderer = { compile: compileMock };
    app.cameraCtrl = { camera };
    app.spriteRenderer = { explosionVfx };

    app.warmUpSceneShaders();

    expect(compileMock).toHaveBeenCalledTimes(1);
    expect(compileMock).toHaveBeenCalledWith(scene, camera);
    expect(visibleDuringCompile).toBe(true);
    expect(dummyCountDuringCompile).toBe(1);
    expect(hiddenChild.visible).toBe(false);
    expect(explosionVfx.group.children).toHaveLength(1);
    expect(explosionVfx.group.children[0]?.visible).toBe(false);

    explosionVfx.dispose();
  });

  it('warmUpSceneShaders は spriteRenderer が null の場合でも renderer.compile を直接実行する', () => {
    const app = createApp();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const compileMock = vi.fn();

    app.scene = scene;
    app.renderer = { compile: compileMock };
    app.cameraCtrl = { camera };
    app.spriteRenderer = null;

    app.warmUpSceneShaders();

    expect(compileMock).toHaveBeenCalledTimes(1);
    expect(compileMock).toHaveBeenCalledWith(scene, camera);
  });
});

describe('GameApp の Three.js リソース解放', () => {
  it('シーンの頂点データと保持している全リソースを解放し、最後に WebGLRenderer と描画コンテキストを手放す', () => {
    const dispose = vi.fn();
    const resources = {
      spriteRenderer: { dispose: dispose.bind(null, 'spriteRenderer') },
      crowRenderer: { dispose: dispose.bind(null, 'crowRenderer') },
      pigeonRenderer: { dispose: dispose.bind(null, 'pigeonRenderer') },
      knockableRenderer: { dispose: dispose.bind(null, 'knockableRenderer') },
      vehicleLightPools: { dispose: dispose.bind(null, 'vehicleLightPools') },
      searchlight: { dispose: dispose.bind(null, 'searchlight') },
      envRenderTarget: { dispose: dispose.bind(null, 'envRenderTarget') },
      postFx: { dispose: dispose.bind(null, 'postFx') },
      renderer: { dispose: dispose.bind(null, 'renderer'), forceContextLoss: dispose.bind(null, 'context') },
    };
    const mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1);
    mesh.geometry.addEventListener('dispose', () => dispose('geometry'));
    mesh.addEventListener('dispose', () => dispose('instances'));
    const scene = new THREE.Scene();
    scene.add(new THREE.Group().add(mesh));
    const holder: SceneResourceHolder & ScreenResourceHolder = {
      ...resources,
      scene,
      v3WorldGroup: new THREE.Group(),
      chunkRenderer: new ChunkRenderer(gridMap(['.'])),
    };

    disposeThreeResources(holder, holder);
    disposeThreeResources(holder, holder);

    expect(dispose.mock.calls.flat()).toEqual(['geometry', 'instances', ...Object.keys(resources), 'context']);
    for (const key of [...Object.keys(resources), 'scene', 'v3WorldGroup', 'chunkRenderer']) {
      expect(holder).toHaveProperty(key, null);
    }
  });

  it('使い回すマテリアルと、そのテクスチャ（差し込んだもの・配列も含む）から、前の描画器の登録を外す', () => {
    const textures = Array.from({ length: 4 }, () => new THREE.Texture());
    const [map, injected, ...list] = textures;
    const shared = new THREE.MeshBasicMaterial({ map });
    const plain = new THREE.MeshBasicMaterial();
    const onDispose = vi.fn();
    for (const r of [...textures, shared, plain]) r.addEventListener('dispose', onDispose);
    const scene = new THREE.Scene();
    scene.add(
      new THREE.Mesh(new THREE.BufferGeometry(), [shared, plain]),
      new THREE.Mesh(new THREE.BufferGeometry(), shared),
    );
    const compiled = new Map<unknown, unknown>([
      [shared, { uniforms: { uNoise: { value: injected }, uMaps: { value: list }, uTime: { value: 1 }, uNone: null } }],
      [plain, {}],
    ]);
    const holder: SceneResourceHolder & ScreenResourceHolder = {
      spriteRenderer: null,
      scene,
      v3WorldGroup: null,
      chunkRenderer: null,
      signalLights: {},
      renderer: { dispose: vi.fn(), properties: compiled as { get(material: unknown): unknown } },
    };

    disposeThreeResources(holder, holder);

    // 複数のメッシュで使っていても 1 回ずつ
    expect(onDispose).toHaveBeenCalledTimes(6);
    expect(holder.signalLights).toBeNull();
  });
});
