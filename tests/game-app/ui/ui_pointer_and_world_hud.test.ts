// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FloatingScorePool } from '../../../src/game-app/ui/FloatingScorePool';
import {
  computeScreenPointer,
  PlayerPointerOverlay,
  POINTER_EDGE_MARGIN_PX,
  type ScreenPointer,
  unprojectToHeight,
} from '../../../src/game-app/ui/ScreenPointer';
import { WorldHudRenderer } from '../../../src/game-app/ui/WorldHudRenderer';
import { installRecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';
import { BEGIN_PATH, STROKE } from '../../helpers/app/uiHudFixture';

const BLACK_STROKE = 'strokeStyle=#000000';

const CLEAR_64 = 'clearRect(0,0,64,64)';

/**
 * 矢印の結果の入れ物
 * @returns 空の結果
 */
function blank(): ScreenPointer {
  return { mode: 'far', x: 0, y: 0, angleRad: 0, blend: 0 };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('相手を指す画面の矢印', () => {
  const W = 1000;
  const H = 500;
  const M = POINTER_EDGE_MARGIN_PX;

  it.each([
    [1, 0.5, 'onscreen', W, H / 4, Math.PI / 2, 1],
    [2, 1, 'edge', W - M, H / 4, Math.atan2(-H, 2 * W), 1],
    [-1, 2, 'edge', W / 4, M, Math.atan2(-2 * H, -W), 1],
    [2.2, 0, 'edge', W - M, H / 2, 0, 1],
    [0, -2.35, 'transition', W / 2, H - M, Math.PI / 2, 0.5],
    [-2.5, 1.25, 'transition', M, H / 4, Math.atan2(-1.25 * H, -2.5 * W), 0],
  ])('(%d, %d) は %s になる', (nx, ny, mode, x, y, angle, blend) => {
    const p = computeScreenPointer(nx, ny, false, W, H, blank());
    expect(p.mode).toBe(mode);
    for (const [actual, expected] of [
      [p.x, x],
      [p.y, y],
      [p.angleRad, angle],
      [p.blend, blend],
    ]) {
      expect(actual).toBeCloseTo(expected, 9);
    }
  });

  it('計算できない位置は遠い扱いにする', () => {
    expect(computeScreenPointer(Number.NaN, 0, false, W, H, { ...blank(), mode: 'edge' }).mode).toBe('far');
  });

  it('カメラと同じ高さや視線の後ろにある面とは交わらない', () => {
    const camera = new THREE.PerspectiveCamera(50, 2, 0.1, 100);
    camera.position.set(0, 10, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const out = new THREE.Vector3();
    expect(unprojectToHeight(camera, 0, 0, 10, out)).toBe(false);
    expect(unprojectToHeight(camera, 0, 0, 11, out)).toBe(false);
    expect(unprojectToHeight(camera, 0, 0, 4, out)).toBe(true);
    expect(out.y).toBeCloseTo(4, 9);
  });

  it('矢印の要素は見えない状態で用意し、用意した数を超えた分や画面に出さない矢印は無視する', () => {
    const root = document.createElement('div');
    const overlay = new PlayerPointerOverlay(root, 1);
    const [arrow, outline] = [...root.children] as HTMLElement[];
    expect([arrow.className, outline.className]).toEqual(['player-pointer', 'destination-pointer-outline']);
    for (const el of [arrow, outline]) {
      expect([el.style.position, el.style.pointerEvents, el.style.display]).toEqual(['absolute', 'none', 'none']);
      expect(el.style.filter).toContain('drop-shadow');
    }
    expect(arrow.style.cssText).toContain('border-left');
    expect(outline.style.transformOrigin).toContain('center');
    expect(outline.innerHTML).toContain('<svg');
    expect(outline.innerHTML).toContain('<polygon');

    const p: ScreenPointer = { mode: 'onscreen', x: 100, y: 200, angleRad: Math.PI, blend: 1 };
    overlay.begin();
    overlay.push('#ff0000', { ...p, mode: 'far' });
    overlay.push('#ff0000', { ...p, mode: 'transition' });
    overlay.pushOutline('#ff0000', { ...p, mode: 'far' });
    overlay.pushOutline('#ff0000', { ...p, mode: 'transition' });
    overlay.end();
    expect([arrow.style.display, outline.style.display]).toEqual(['none', 'none']);

    overlay.begin();
    overlay.push('#ff0000', p);
    expect(() => overlay.push('#00ff00', p)).not.toThrow();
    overlay.pushOutline('#0000ff', { ...p, mode: 'edge' });
    overlay.end();
    const turn = `rotate(${Math.PI / 2}rad) scale(1)`;
    expect(arrow.style.transform).toBe(`translate(89px, 157px) ${turn}`);
    expect(outline.style.transform).toBe(`translate(88px, 189px) ${turn}`);
    expect([arrow.dataset.mode, arrow.dataset.color, arrow.style.color]).toEqual(['onscreen', '#ff0000', '#ff0000']);
    expect([outline.dataset.mode, outline.dataset.color, outline.style.color]).toEqual(['edge', '#0000ff', '#0000ff']);
    expect([arrow.style.display, outline.style.display]).toEqual(['block', 'block']);

    overlay.begin();
    overlay.end();
    expect([arrow.style.display, outline.style.display]).toEqual(['none', 'none']);
    overlay.dispose();
    expect(root.childElementCount).toBe(0);
    overlay.begin();
    expect(() => overlay.push('#ff0000', p)).not.toThrow();
  });
});

describe('ワールド HUD の絵', () => {
  const outline = [BEGIN_PATH, 'moveTo(32,6)', 'lineTo(54,54)', 'lineTo(32,42)', 'lineTo(10,54)', 'closePath()'];

  /**
   * 照準の十字 1 回分の描画命令
   * @param color 線の色
   * @param width 線幅
   * @returns 描画命令
   */
  function cross(color: string, width: number): string[] {
    return [
      `strokeStyle=${color}`,
      `lineWidth=${width}`,
      'lineCap=round',
      BEGIN_PATH,
      'moveTo(32,6)',
      'lineTo(32,22)',
      'moveTo(32,42)',
      'lineTo(32,58)',
      'moveTo(6,32)',
      'lineTo(22,32)',
      'moveTo(42,32)',
      'lineTo(58,32)',
      STROKE,
      BEGIN_PATH,
      'arc(32,32,13,0,6.283185)',
      STROKE,
    ];
  }

  it('矢印は白塗り、目的地の矢印は縁だけ、照準は黒縁の黄色い十字と中心の点で描く', () => {
    const rec = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const { group } = new WorldHudRenderer();
    expect(rec.canvases.map((c) => [c.width, c.height])).toEqual([
      [64, 64],
      [64, 64],
      [64, 64],
    ]);
    expect(rec.opsOf(0)).toEqual([
      CLEAR_64,
      ...outline,
      'lineWidth=6',
      BLACK_STROKE,
      STROKE,
      'fillStyle=#ffffff',
      'fill()',
    ]);
    expect(rec.opsOf(1)).toEqual([
      CLEAR_64,
      ...outline,
      'lineJoin=miter',
      'lineWidth=10',
      BLACK_STROKE,
      STROKE,
      'lineWidth=5',
      'strokeStyle=#ffffff',
      STROKE,
    ]);
    expect(rec.opsOf(2)).toEqual([
      CLEAR_64,
      ...cross('#000000', 8),
      ...cross('#fde047', 4),
      'fillStyle=#fb7185',
      BEGIN_PATH,
      'arc(32,32,3.5,0,6.283185)',
      'fill()',
    ]);
    const meshes = group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh);
    for (const mesh of meshes) {
      const { map } = mesh.material as THREE.MeshBasicMaterial;
      expect([map?.magFilter, map?.minFilter]).toEqual([THREE.NearestFilter, THREE.NearestFilter]);
    }
    /**
     * 板の大きさ
     * @param mesh 板
     * @returns 幅と高さ
     */
    const size = (mesh: THREE.Mesh): number[] => {
      const { width, height } = (mesh.geometry as THREE.PlaneGeometry).parameters;
      return [width, height];
    };
    expect([size(meshes[0]), size(meshes[8]), size(meshes[9])]).toEqual([
      [1.5, 1.5],
      [1.5, 1.5],
      [1.7, 1.7],
    ]);
  });

  it('スコアは縦のグラデーション、名前は指定の色で、どちらも黒縁を付けて描き、同じ内容は使い回す', () => {
    const renderer = new WorldHudRenderer();
    const rec = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const pool = new FloatingScorePool();
    pool.spawn(1, 2, 0, 500, 'kill_weapon', 1);
    pool.spawn(3, 4, 0, 500, 'kill_weapon', 1);
    const [{ style }] = pool.getActiveItems();
    const tag = { id: 'p', name: 'Foo', worldX: 0, worldY: 0, worldZ: 0, colorHex: '#123456', inVehicle: false };
    renderer.sync(pool, [], [tag, tag]);
    renderer.sync(pool, [], [tag]);
    expect(rec.canvases.map((c) => [c.width, c.height])).toEqual([
      [256, 96],
      [512, 96],
    ]);
    const text = ['textAlign=center', 'textBaseline=middle'];
    expect(rec.opsOf(0)).toEqual([
      'clearRect(0,0,256,96)',
      'font=900 58px Impact, "Arial Black", sans-serif',
      ...text,
      'createLinearGradient(0,16,0,80)',
      `grad.addColorStop(0,${style.topColor})`,
      `grad.addColorStop(1,${style.bottomColor})`,
      'lineWidth=10',
      BLACK_STROKE,
      'strokeText(500,128,48)',
      'fillStyle=[object Object]',
      'fillText(500,128,48)',
    ]);
    expect(rec.opsOf(1)).toEqual([
      'clearRect(0,0,512,96)',
      'font=bold 52px system-ui, sans-serif',
      ...text,
      'lineWidth=12',
      BLACK_STROKE,
      'strokeText(Foo,256,48)',
      'fillStyle=#123456',
      'fillText(Foo,256,48)',
    ]);
    const shown = renderer.group.children.filter((c): c is THREE.Sprite => c instanceof THREE.Sprite && c.visible);
    expect(shown).toHaveLength(3);
    expect(new Set(shown.map((s) => s.material.map)).size).toBe(2);
    expect(shown.map((s) => s.material.map?.minFilter)).toEqual(Array<number>(3).fill(THREE.LinearFilter));
  });

  it('目的地の矢印は他の矢印の 1.15 倍で置き、薄くなったら隠す', () => {
    const renderer = new WorldHudRenderer();
    const pool = new FloatingScorePool();
    const mesh = renderer.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh)[8];
    const arrow = {
      id: 'd',
      worldX: 3,
      worldY: 4,
      angleRad: 0.5,
      colorHex: '#ff8800',
      alpha: 0.4,
      scale: 0.5,
      distanceMeters: 9,
      isTagTarget: false,
    };
    renderer.sync(pool, [], [], 2, null, arrow);
    expect(mesh.visible).toBe(true);
    expect(mesh.position.toArray()).toEqual([3, 0.45, 4]);
    expect(mesh.rotation.z).toBeCloseTo(-0.5 - Math.PI / 2, 9);
    expect(mesh.scale.x).toBeCloseTo(1.15, 9);
    const material = mesh.material as THREE.MeshBasicMaterial;
    expect([material.color.getHexString(), material.opacity]).toEqual(['ff8800', 0.4]);
    renderer.sync(pool, [], [], 2, null, { ...arrow, alpha: 0.001 });
    expect(mesh.visible).toBe(false);
    renderer.sync(pool, [], [], 1, null, arrow);
    expect(mesh.visible).toBe(true);
    renderer.sync(pool, [], []);
    expect(mesh.visible).toBe(false);
  });
});
