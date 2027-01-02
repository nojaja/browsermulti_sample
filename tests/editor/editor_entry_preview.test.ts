// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { computeEditorOrbitDelta } from '../../src/editor/EditorPreviewCamera';
import {
  mocks,
  PRESS,
  IDS,
  saveDraft,
  broadcast,
  openEditor,
  el,
  press,
  nextFrame,
  drawn,
  query,
  sceneArgs,
  host,
  mouse,
  key,
  shown,
} from '../helpers/app/editorEntryFixture';
import { createTestMapProject } from '../helpers/world/testMapProject';
describe('画面の切り替え', () => {
  const PARTS = ['meta-view', 'layer-bar', IDS.workspace, IDS.left, 'right-panel', 'canvas-2d', 'canvas-3d'];

  it('メタ情報・2D・3D で、使う部分だけを表示する', async () => {
    await openEditor();
    for (const [mode, parts] of [
      ['meta', ['meta-view']],
      ['2d', ['layer-bar', IDS.workspace, IDS.left, 'right-panel', 'canvas-2d']],
      ['3d', [IDS.workspace, 'canvas-3d']],
    ] as const) {
      press(`#nav-mode-${mode}`);
      expect(shown(...PARTS)).toEqual(parts);
      expect([...document.querySelectorAll('[data-nav-mode].active')].map((b) => b.id)).toEqual([`nav-mode-${mode}`]);
      expect(query().view).toBe(mode);
    }
    expect(el('meta-view').children.length).toBeGreaterThan(0);
  });

  it('左の欄は、2D の交通網・配置物・チュートリアルのレイヤーだけで出す', async () => {
    await openEditor();
    for (const [layer, panels] of [
      ['tile', []],
      ['object', [IDS.left, IDS.leftObject]],
      ['graph', [IDS.left, IDS.leftGraph]],
      ['tutorial', [IDS.left, IDS.leftTutorial]],
    ] as const) {
      press(`#layer-${layer}`);
      press(PRESS.meta);
      expect(shown(IDS.left)).toEqual([]);
      press(`#layer-${layer}`);
      expect(shown(IDS.left)).toEqual([]);
      press(PRESS.edit2d);
      const candidates = [IDS.left, IDS.leftGraph, IDS.leftObject, IDS.leftTutorial];
      expect(shown(...candidates)).toEqual(panels);
      press(PRESS.preview3d);
      expect(shown(IDS.left)).toEqual([]);
      press(PRESS.edit2d);
      expect(shown(...candidates)).toEqual(panels);
    }
  });

  it('チュートリアルの欄は、レイヤーを選んだときに出し、操作のたびに描き直す', async () => {
    await openEditor();
    expect(el(IDS.leftTutorial).children).toHaveLength(0);
    press('#layer-tutorial');
    press('#tut-init-btn');
    press('#tut-add-step');
    expect(el(IDS.leftTutorial).querySelectorAll('[data-tut-select]')).toHaveLength(2);
    expect(drawn().project.tutorial?.steps).toHaveLength(2);
    press('#btn-undo');
    expect(el(IDS.leftTutorial).querySelectorAll('[data-tut-select]')).toHaveLength(1);
  });

  it('メニューの幅を切り替える', async () => {
    await openEditor();
    press('#btn-toggle-drawer');
    expect(el('nav-drawer').classList.contains('mini')).toBe(true);
    press('#btn-toggle-drawer');
    expect(el('nav-drawer').classList.contains('mini')).toBe(false);
  });

  it('3D から離れたときだけ、構築を止めて描画の一時情報を捨てる', async () => {
    await openEditor('?view=3d');
    press(PRESS.preview3d);
    expect(mocks.scene.pause).not.toHaveBeenCalled();
    press(PRESS.meta);
    expect(mocks.scene.pause).toHaveBeenCalledTimes(1);
    press(PRESS.edit2d);
    expect(mocks.scene.pause).toHaveBeenCalledTimes(1);
    expect(mocks.renderer.renderLists.dispose).toHaveBeenCalledTimes(1);
  });

  it('編集の結果は、開いている画面にだけ反映する', async () => {
    await openEditor();
    press(PRESS.meta);
    mocks.draw.mockClear();
    el('meta-view').innerHTML = '';
    press('#btn-undo');
    expect(el('meta-view').children.length).toBeGreaterThan(0);
    expect(mocks.draw).not.toHaveBeenCalled();
    press(PRESS.preview3d);
    mocks.scene.update.mockClear();
    press('#btn-undo');
    expect(mocks.scene.clear).toHaveBeenCalledTimes(1);
    expect(mocks.scene.update).toHaveBeenCalledTimes(1);
    expect(mocks.draw).not.toHaveBeenCalled();
  });

  it('画面の大きさが変わったら、開いている画面を描き直す', async () => {
    await openEditor();
    /**
     * 大きさの変化で描き直した回数
     * @returns 2D と 3D の回数
     */
    const redrawn = (): number[] => {
      mocks.draw.mockClear();
      mocks.postFx.render.mockClear();
      window.dispatchEvent(new Event('resize'));
      return [mocks.draw.mock.calls.length, mocks.postFx.render.mock.calls.length];
    };
    expect(redrawn()).toEqual([1, 0]);
    press(PRESS.meta);
    expect(redrawn()).toEqual([0, 0]);
    press(PRESS.preview3d);
    expect(redrawn()).toEqual([0, 1]);
  });
});

describe('3D 簡易プレビュー', () => {
  /** @returns 3D の描画先 */
  const canvas3d = (): HTMLElement => el('gl');

  /** @returns 直前に描いたカメラ */
  const camera = (): THREE.PerspectiveCamera => mocks.postFx.render.mock.calls.at(-1)![1] as THREE.PerspectiveCamera;

  it('画面中央の周辺を構築し、大きさ・霞・見える範囲を合わせて描く', async () => {
    await openEditor('?view=3d&x=450&y=250&h=300');
    expect(mocks.scene.update).toHaveBeenLastCalledWith(expect.objectContaining({ id: expect.any(String) }), 450, 250);
    expect(sceneArgs().streaming).toEqual({ loadRadiusMeters: 550, unloadRadiusMeters: 800, progressive: true });
    expect(mocks.renderer.setSize.mock.calls).toEqual([[800, 600]]);
    expect(mocks.postFx.setSize).toHaveBeenCalledTimes(1);
    expect(mocks.culling).toHaveBeenLastCalledWith(expect.any(THREE.Group), 450, 250, 0);
    expect(mocks.daylight.updateHaze).toHaveBeenLastCalledWith(300);
    expect(mocks.renderer.render).not.toHaveBeenCalled();
    expect(el(IDS.info).textContent).toContain('チャンク (2, 1) | 高度 300m');
    expect(query()).toEqual({ view: '3d', x: '450', y: '250', cam: 'free', h: '300', yaw: '0', tilt: '33' });

    window.dispatchEvent(new Event('resize'));
    expect(mocks.renderer.setSize).toHaveBeenCalledTimes(1);
    Object.defineProperty(el('canvas-3d'), 'clientWidth', { value: 1000, configurable: true });
    window.dispatchEvent(new Event('resize'));
    expect(mocks.renderer.setSize).toHaveBeenLastCalledWith(1000, 600);
    Object.defineProperty(el('canvas-3d'), 'clientHeight', { value: 500, configurable: true });
    window.dispatchEvent(new Event('resize'));
    expect(mocks.renderer.setSize).toHaveBeenLastCalledWith(1000, 500);
    expect(mocks.postFx.setSize).toHaveBeenCalledTimes(3);
    expect(camera().aspect).toBe(2);
  });

  it('マップの外を映しても、チャンクは 0 と表示する', async () => {
    await openEditor('?view=3d&x=-450&y=-250');
    expect(el(IDS.info).textContent).toContain('チャンク (0, 0)');
  });

  it('ポストエフェクトが使えなければ、そのまま描く', async () => {
    mocks.createPostFx.mockReturnValue(null);
    await openEditor('?view=3d&time=20');
    expect(mocks.renderer.render).toHaveBeenCalled();
    expect(mocks.renderer.render.mock.calls.at(-1)![0]).toBeInstanceOf(THREE.Scene);
  });

  it('URL のカメラ・向き・傾きを使い、片方だけの指定では他方を既定のままにする', async () => {
    for (const [search, expected] of [
      ['&yaw=90&tilt=20', { cam: 'free', yaw: '90', tilt: '20' }],
      ['&yaw=45', { cam: 'free', yaw: '45', tilt: '33' }],
      ['&tilt=50', { cam: 'free', yaw: '0', tilt: '50' }],
      ['&cam=free-aerial', { cam: 'free-aerial' }],
    ] as const) {
      await openEditor(`?view=3d${search}`);
      expect(query()).toMatchObject(expected);
    }
  });

  it('品質と個別の指定を、シーンとポストエフェクトへ渡す', async () => {
    const features = await import('../../src/shared/GraphicsFeatures');
    for (const [search, quality] of [
      ['', 'high'],
      ['?quality=low', 'low'],
      ['?gfx=windowGlow:off,heightHaze:off,bloom:off', 'high'],
    ]) {
      await openEditor(search);
      const f = features.resolveGraphicsFeatures(quality, features.parseGfxOverrides(search));
      expect(sceneArgs().options).toEqual({
        includePickupMarkers: false,
        ...features.toSceneFeatureOptions(f, quality),
      });
      expect(mocks.setupDaylight.mock.calls.at(-1)!.slice(2)).toEqual(['noon', f.heightHaze]);
      expect(mocks.createPostFx.mock.calls.at(-1)!.slice(1)).toEqual([features.toPostFxOptions(f), 'noon']);
      sceneArgs().onBuilt(new THREE.Group());
      expect(mocks.applyLight.mock.calls.at(-1)!.slice(1)).toEqual(['uniforms', features.toWorldLightOptions(f)]);
    }
  });

  it('構築が終わったら、時刻の見た目を付けて次のフレームで描く', async () => {
    await openEditor('?view=3d');
    const scene = mocks.postFx.render.mock.calls.at(-1)![0] as THREE.Scene;
    const chunk = new THREE.Group();
    (mocks.culling.mock.calls.at(-1)![0] as THREE.Group).add(chunk);
    mocks.postFx.render.mockClear();
    const built = new THREE.Group();
    sceneArgs().onBuilt(built);
    expect(mocks.applyLight.mock.calls.at(-1)![0]).toBe(built);
    expect(mocks.postFx.setDayBlend).toHaveBeenLastCalledWith({ a: 'noon', b: 'noon', t: 0 });
    expect(mocks.updateLight).toHaveBeenLastCalledWith('uniforms', 0, 1);
    expect(mocks.aviation.mock.calls.at(-1)![0]).toBe(chunk);
    expect((scene.background as THREE.Color).getHex()).not.toBe(0x0f172a);
    expect(mocks.postFx.render).not.toHaveBeenCalled();
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
  });

  it('2D を開いている間は、3D を構築も描画もしない', async () => {
    await openEditor();
    sceneArgs().onBuilt(new THREE.Group());
    nextFrame();
    expect(mocks.scene.update).not.toHaveBeenCalled();
    expect(mocks.postFx.render).not.toHaveBeenCalled();
  });

  it('構築や灯りの準備に失敗したら、理由をステータス欄と記録に出す', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    await openEditor('?view=3d');
    const failures = ['build', 'light'].map((m) => new Error(m));
    mocks.scene.update.mockReturnValueOnce(Promise.reject(failures[0]));
    press(PRESS.preview3d);
    await vi.waitFor(() => expect(logged).toHaveBeenLastCalledWith(failures[0]));
    expect(el(IDS.info).textContent).toBe('3Dプレビューの構築に失敗しました: Error: build');
    mocks.scene.setNightLighting.mockReturnValueOnce(Promise.reject(failures[1]));
    press('.day-time-slider button');
    await vi.waitFor(() => expect(logged).toHaveBeenLastCalledWith(failures[1]));
  });

  it('時刻を動かすと、灯りと見た目を変えて描き、URL には少し待ってから残す', async () => {
    await openEditor('?view=3d');
    const input = document.querySelector<HTMLInputElement>('.day-time-slider input')!;
    mocks.postFx.render.mockClear();
    input.value = String(22 * 60);
    input.dispatchEvent(new Event('input'));
    expect(mocks.scene.setNightLighting).toHaveBeenLastCalledWith(true);
    expect(mocks.postFx.setDayBlend.mock.calls.at(-1)![0]).toMatchObject({ a: 'night' });
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
    expect(query()).not.toHaveProperty('time');
    vi.advanceTimersByTime(130);
    expect(query().time).toBe('22');
    press('.day-time-slider button');
    expect(mocks.scene.setNightLighting).toHaveBeenLastCalledWith(false);
    vi.advanceTimersByTime(130);
    expect(query()).not.toHaveProperty('time');
  });

  it('URL の時刻を、スライダーと灯りに反映する', async () => {
    await openEditor('?view=3d&time=21.5');
    expect(document.querySelector<HTMLInputElement>('.day-time-slider input')!.value).toBe('1290');
    expect(mocks.scene.setNightLighting.mock.calls).toEqual([[true]]);
    expect(mocks.postFx.setDayBlend).toHaveBeenCalled();
    const { getNightGlowMaterial } = await import('../../src/map/lighting/NightGlowMesh');
    expect(getNightGlowMaterial().visible).toBe(true);
    expect(query().time).toBe('21.5');
    mocks.scene.setNightLighting.mockClear();
    await openEditor('?view=3d&time=12');
    expect(mocks.scene.setNightLighting.mock.calls).toEqual([[false]]);
  });

  it('左ドラッグで回し、右ドラッグで動かす。離すと URL にすぐ残す', async () => {
    await openEditor('?view=3d&x=500&y=500&h=260');
    mouse(canvas3d(), 'mousedown', 400, 200, { button: 0 });
    mouse(window, 'mousemove', 450, 180);
    mouse(window, 'mousemove', 500, 160);
    expect(query().yaw).toBe('0');
    mouse(window, 'mouseup', 500, 160);
    const turned = query();
    // 画面の上半分で、右へ 100px・上へ 40px 動かした分だけ回る
    const { deltaYawRad } = computeEditorOrbitDelta(100, -40, 160, 0, 600);
    expect(Number(turned.yaw)).toBeCloseTo((deltaYawRad * 180) / Math.PI, 1);
    expect(Number(turned.tilt)).toBeGreaterThan(33);
    expect(turned).toMatchObject({ x: '500', y: '500' });
    mouse(window, 'mousemove', 700, 160);
    vi.advanceTimersByTime(130);
    expect(query()).toEqual(turned);

    key('h');
    expect(query()).toMatchObject({ yaw: '0', tilt: '33' });
    mocks.scene.update.mockClear();
    mouse(canvas3d(), 'mousedown', 400, 300, { button: 2 });
    mouse(window, 'mousemove', 380, 290);
    mouse(window, 'mousemove', 360, 280);
    nextFrame();
    expect(mocks.scene.update).toHaveBeenCalledTimes(1);
    mouse(window, 'mouseup', 360, 280);
    const [, x, y] = mocks.scene.update.mock.calls.at(-1) as unknown as [unknown, number, number];
    // 動かした量は、最後の位置と押した位置の差だけで決まる
    expect((x - 500) / (y - 500)).toBeCloseTo(2, 6);
    expect(x).toBeGreaterThan(500);
    expect(query()).toMatchObject({ x: String(Math.round(x * 10) / 10), y: String(Math.round(y * 10) / 10) });
  });

  it('描画先の外で押しても、視点は動かない', async () => {
    await openEditor('?view=3d');
    const before = query();
    const select = el('editor-camera-mode');
    mouse(select, 'mousedown', 400, 200, { button: 0 });
    mouse(window, 'mousemove', 500, 160);
    mouse(window, 'mouseup', 500, 160);
    vi.advanceTimersByTime(130);
    expect(query()).toEqual(before);
    const menu = new MouseEvent('contextmenu', { cancelable: true });
    el('canvas-3d').dispatchEvent(menu as Event);
    expect(menu.defaultPrevented).toBe(true);
  });

  it('カーソルの下の地面の座標を表示し、空や描画先の外では変えない', async () => {
    await openEditor('?view=3d&x=500&y=500');
    const coords = el(IDS.coords);
    mouse(window, 'mousemove', 400, 300);
    expect(coords.textContent).toBe('x: 0m, y: 0m | chunk: (0, 0)');
    mouse(canvas3d(), 'mousemove', 400, 300);
    expect(coords.textContent).toBe('x: 500m, y: 500m | chunk: (2, 2)');
    press(PRESS.meta);
    mouse(canvas3d(), 'mousemove', 100, 100);
    expect(coords.textContent).toBe('x: 500m, y: 500m | chunk: (2, 2)');
  });

  it('地形があれば、その高さの地面の座標を表示する', async () => {
    /**
     * 指定の高さの平らなマップを開き、画面の端の座標を読む
     * @param z 地面の高さ
     * @returns 表示
     */
    const edgeCoords = async (z: number): Promise<string> => {
      mocks.fetchMap.mockResolvedValue(
        createTestMapProject({
          /** @returns 地形セル */
          configureCell: () => ({ z, slopeEast: true, slopeSouth: true }),
        }),
      );
      await openEditor('?view=3d&map=m&x=400&y=400');
      mouse(canvas3d(), 'mousemove', 780, 300);
      return el(IDS.coords).textContent!;
    };
    const low = Number(/x: (\d+)m/.exec(await edgeCoords(0))![1]);
    const high = Number(/x: (\d+)m/.exec(await edgeCoords(60))![1]);
    expect(high).toBeLessThan(low - 10);
  });

  it('ホイールで高度を変え、まとめて 1 回だけ描く', async () => {
    await openEditor('?view=3d&h=200');
    mocks.postFx.render.mockClear();
    const wheel = new WheelEvent('wheel', { deltaY: 100, cancelable: true });
    el('canvas-3d').dispatchEvent(wheel as Event);
    expect(wheel.defaultPrevented).toBe(true);
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
    expect(mocks.daylight.updateHaze).toHaveBeenLastCalledWith(expect.closeTo(224, 6));
    expect(query().h).toBe('200');
    vi.advanceTimersByTime(130);
    expect(query().h).toBe('224');
  });

  it('H キーは、3D で修飾キーも入力欄も使っていないときだけ角度を戻す', async () => {
    await openEditor('?view=3d&yaw=90');
    for (const extra of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) key('h', extra);
    key('g');
    key('h', {}, document.body.appendChild(document.createElement('input')));
    press(PRESS.meta);
    key('h');
    press(PRESS.preview3d);
    expect(query().yaw).toBe('90');
    mocks.postFx.render.mockClear();
    key('H');
    expect(query().yaw).toBe('0');
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
  });

  it('カメラの種類を選ぶと、次のフレームで描き、URL にすぐ残す', async () => {
    await openEditor('?view=3d');
    const holder = el('editor-camera-mode');
    const select = (holder instanceof HTMLSelectElement ? holder : holder.querySelector('select')) as HTMLSelectElement;
    mocks.postFx.render.mockClear();
    select.value = 'classic';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(query().cam).toBe('classic');
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
  });

  it('スクリーンショットは描き直してから撮り、マップ・位置・高度の名前で保存する', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:png');
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download);
    });
    await openEditor('?view=3d&x=100&y=300&h=150');
    const id = (mocks.scene.update.mock.calls.at(-1) as unknown as [MapProject])[0].spec.id;
    mocks.postFx.render.mockClear();
    press('#btn-editor-3d-screenshot');
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
    expect(saved).toEqual([`editor_${id}_x100_y300_h150.png`]);
    expect(el(IDS.info).textContent).toBe(`スクリーンショットを保存しました: ${saved[0]}`);
    host().onDistributedMapOpened('tokyo');
    press('#btn-editor-3d-screenshot');
    expect(saved[1]).toBe('editor_tokyo_x100_y300_h150.png');
    const capture = (window as unknown as { __editorCapture3D: () => string }).__editorCapture3D;
    expect(capture()).toBe('data:png');
    expect(mocks.postFx.render).toHaveBeenCalledTimes(3);
  });
});

describe('マップの読み込みとプレビューの起動', () => {
  it('読み込んだマップへ差し替えて中央を映し、取り消せる', async () => {
    await openEditor();
    broadcast.mockClear();
    host().loadIntoEditor(createTestMapProject({ chunksX: 8, chunksY: 2 }));
    expect(drawn().project.spec.id).toBe('test_map');
    expect(drawn()).toMatchObject({ camX: 800, camY: 200, hoverTarget: null });
    expect(broadcast).toHaveBeenCalledTimes(1);
    host().showStatus('保存しました');
    expect(el(IDS.info).textContent).toBe('保存しました');
    press('#btn-undo');
    expect(drawn().project.spec.id).toBe('test_map');
  });

  it('配布マップを開いたら、その ID を URL にすぐ残す', async () => {
    await openEditor();
    host().onDistributedMapOpened('shibuya');
    expect(query().map).toBe('shibuya');
  });

  it('続けて操作しても、URL への反映は最後の 1 回にまとめる', async () => {
    await openEditor();
    const replace = vi.spyOn(window.history, 'replaceState');
    const canvas = el('canvas-2d');
    for (let i = 0; i < 3; i++) {
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -1, cancelable: true }) as Event);
      vi.advanceTimersByTime(60);
    }
    expect(replace).not.toHaveBeenCalled();
    vi.advanceTimersByTime(130);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(query().zoom).toBe('1.22');
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -1, cancelable: true }) as Event);
    press(PRESS.meta);
    expect(replace).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(130);
    expect(replace).toHaveBeenCalledTimes(2);
  });

  it('実ゲームプレビューは、下書きを保存してから別タブで開き、開いた頃に編集内容を送る', async () => {
    await openEditor();
    const open = vi.fn();
    vi.stubGlobal('open', open);
    broadcast.mockClear();
    press('#btn-open-preview');
    expect(saveDraft).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(open.mock.calls).toEqual([['./?preview=1', 'tokyo25d-preview']]));
    expect(broadcast).not.toHaveBeenCalled();
    vi.advanceTimersByTime(610);
    expect(broadcast).toHaveBeenCalledTimes(1);
  });
});
