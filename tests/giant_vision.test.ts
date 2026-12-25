// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BuildingSignagePlacement } from '../src/domain/placement/buildingSignage';
import {
  GIANT_VISION_PROGRAM_COLORS,
  GIANT_VISION_PROGRAM_SEC,
  GIANT_VISION_REDRAW_SEC,
  GIANT_VISION_STATIONS,
  giantVisionFrameAt,
  pickGiantVisionStation,
} from '../src/domain/vfx/giantVision';
import { installRecordingCanvas2d } from './helpers/recordingCanvas2d';
import { compileShader } from './helpers/shaderHarness';

/** +X を向く幅 10m・高さ 6m のビジョン */
const VISION = {
  cx: 0,
  cy: 0,
  kind: 'led_vision',
  x: 10,
  y: 20,
  zBottom: 3,
  zTop: 9,
  width: 10,
  angleRad: 0,
  variant: 2,
  colorHex: 0xffffff,
} as BuildingSignagePlacement;

/**
 * 共有の状態を持つモジュールを、描画命令を記録する Canvas で読み直す
 * @returns モジュールと記録
 */
async function loadVision() {
  vi.resetModules();
  const canvas = installRecordingCanvas2d(HTMLCanvasElement.prototype);
  return { canvas, ...(await import('../src/map/GiantVisionMesh')) };
}

/**
 * 画面に映ったことにする
 * @param mesh ビジョンのメッシュ
 */
function markRendered(mesh: THREE.Mesh): void {
  (mesh.onBeforeRender as () => void)();
}

afterEach(() => vi.restoreAllMocks());

describe('巨大ビジョンの放送の進行', () => {
  it('開始時は系統ごとに違う番組を、切り替え演出なしで映す', () => {
    const frames = Array.from({ length: GIANT_VISION_STATIONS }, (_, i) => giantVisionFrameAt(i, 0));
    expect(frames.map((f) => f.program)).toEqual([0, 1, 2, 3]);
    expect(frames.map((f) => f.transition)).toEqual([1, 1, 1, 1]);
  });

  it('9 秒ごとに次の番組へ替わり、6 番組で一巡する', () => {
    const programs = Array.from({ length: 7 }, (_, i) => giantVisionFrameAt(0, i * GIANT_VISION_PROGRAM_SEC).program);
    expect(programs).toEqual([0, 1, 2, 3, 4, 5, 0]);
    expect(giantVisionFrameAt(0, 7.99).program).toBe(0);
    expect(giantVisionFrameAt(0, 8).transition).toBeCloseTo(0, 6);
    expect(giantVisionFrameAt(0, 8.18).transition).toBeCloseTo(0.5, 6);
  });

  it('映っている系統のうち、間隔を過ぎた最も古いものを 1 つ選ぶ', () => {
    const states = [
      { drawnAt: 4, visible: false },
      { drawnAt: 9, visible: true },
      { drawnAt: 8, visible: true },
      { drawnAt: 8, visible: true },
    ];
    expect(pickGiantVisionStation(states, 10)).toBe(2);
    expect(pickGiantVisionStation([{ drawnAt: 10, visible: true }], 10 + GIANT_VISION_REDRAW_SEC / 2)).toBe(-1);
    // 時刻が戻っても描き直す
    expect(pickGiantVisionStation([{ drawnAt: 10, visible: true }], 0)).toBe(0);
  });
});

describe('巨大ビジョンのメッシュ', () => {
  it('巨大ビジョン以外の看板だけなら作らない', async () => {
    const { buildGiantVisionMesh, buildGiantVisionGlowMesh } = await loadVision();
    const banner = { ...VISION, kind: 'facade_banner' } as BuildingSignagePlacement;
    expect(buildGiantVisionMesh([banner])).toBeNull();
    expect(buildGiantVisionGlowMesh([banner], () => 0)).toBeNull();
  });

  it('外寸は配置の幅と高さのまま、24cm の枠の内側を画面にする', async () => {
    const { buildGiantVisionMesh } = await loadVision();
    const mesh = buildGiantVisionMesh([VISION]) as THREE.Mesh;
    const { position, vision, normal } = mesh.geometry.attributes;
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox as THREE.Box3;
    [min.x, min.y, min.z, max.x, max.y, max.z].forEach((v, i) =>
      expect(v).toBeCloseTo([9.76, 3, 15, 10.22, 9, 25][i], 5),
    );
    const screen = new THREE.Box3();
    const p = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      if (vision.getX(i) === 2) screen.expandByPoint(p.fromBufferAttribute(position, i));
      else expect(vision.getX(i)).toBe(-1);
    }
    [screen.min.y, screen.min.z, screen.max.y, screen.max.z].forEach((v, i) =>
      expect(v).toBeCloseTo([3.24, 15.24, 8.76, 24.76][i], 5),
    );
    expect(mesh.userData.noOcclusion).toBe(true);
    // 片面で描くため、三角形の巻き順は法線と同じ向きであること
    const [a, b, c, n] = Array.from({ length: 4 }, () => new THREE.Vector3());
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i);
      b.fromBufferAttribute(position, i + 1).sub(a);
      c.fromBufferAttribute(position, i + 2).sub(a);
      expect(b.cross(c).dot(n.fromBufferAttribute(normal, i))).toBeGreaterThan(0);
    }
  });

  it('4 系統の映像をシェーダへ渡し、描けない環境では頂点の色で塗る', async () => {
    const { getGiantVisionMaterial } = await loadVision();
    const material = getGiantVisionMaterial();
    expect(getGiantVisionMaterial()).toBe(material);
    const shader = compileShader(material);
    expect(shader.uniforms.uVisionMaps.value).toHaveLength(GIANT_VISION_STATIONS);
    expect(shader.vertexShader).toContain('vVision = vision;');
    expect(shader.fragmentShader).toContain('diffuseColor.rgb = screen');

    vi.resetModules();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const plain = (await import('../src/map/GiantVisionMesh')).getGiantVisionMaterial();
    expect(plain).toMatchObject({ map: null, vertexColors: true });
    expect(plain.userData.giantVision).toBeUndefined();
  });

  it('画面に映った系統だけを、同じ時刻には 1 度だけ描き直す', async () => {
    const { canvas, buildGiantVisionMesh, updateGiantVisions } = await loadVision();
    const mesh = buildGiantVisionMesh([VISION]) as THREE.Mesh;
    const idle = canvas.log.length;
    updateGiantVisions(1);
    expect(canvas.log).toHaveLength(idle);
    markRendered(mesh);
    updateGiantVisions(1);
    expect(canvas.log).toHaveLength(idle);
    updateGiantVisions(2);
    const drawn = canvas.log.length;
    expect(drawn).toBeGreaterThan(idle);
    updateGiantVisions(3);
    expect(canvas.log).toHaveLength(drawn);
  });

  it('全番組を描け、情報番組の時計はゲーム内の時刻を指す', async () => {
    const { canvas, buildGiantVisionMesh, setGiantVisionDayTime, updateGiantVisions } = await loadVision();
    setGiantVisionDayTime(1, 20.5);
    const mesh = buildGiantVisionMesh([{ ...VISION, variant: 0 }]) as THREE.Mesh;
    for (let i = 0; i < GIANT_VISION_PROGRAM_COLORS.length; i++) {
      markRendered(mesh);
      // 切り替え演出の途中（0.1 秒後）を描く
      updateGiantVisions(8.1 + i * GIANT_VISION_PROGRAM_SEC);
    }
    const text = canvas.log.join('\n');
    for (const word of ['NEON 24', '3D VISION', 'ビートスクエア', '20:30', 'SODA 24', 'OFFICIAL TEASER']) {
      expect(text).toContain(word);
    }
    expect(text).not.toContain('NaN');
  });
});

describe('巨大ビジョンの路面の照り返し', () => {
  it('夜だけ、放送中の番組の色で画面の前の路面を照らす', async () => {
    const vision = await loadVision();
    const mesh = vision.buildGiantVisionGlowMesh([VISION], () => 1) as THREE.Mesh;
    const material = mesh.material as THREE.MeshBasicMaterial;
    vision.buildGiantVisionMesh([VISION]);
    expect(material).toBe(vision.getGiantVisionGlowMaterial());
    vision.setGiantVisionDayTime(0, null);
    expect(material.visible).toBe(false);
    vision.setGiantVisionDayTime(0.7, 19);
    expect(material).toMatchObject({ visible: true, opacity: 0.7 });
    mesh.geometry.computeBoundingBox();
    const center = (mesh.geometry.boundingBox as THREE.Box3).getCenter(new THREE.Vector3());
    [center.x, center.y, center.z].forEach((v, i) => expect(v).toBeCloseTo([15, 1.12, 20][i], 5));
    expect(mesh.geometry.attributes.color.getX(0)).toBe(2);
    const shader = compileShader(material, '#include <color_vertex>');
    expect(shader.vertexShader).toContain('uVisionColors[int(color.r + 0.5)]');
    expect(shader.uniforms.uVisionColors.value[2].getHex()).toBe(GIANT_VISION_PROGRAM_COLORS[2]);
  });
});
