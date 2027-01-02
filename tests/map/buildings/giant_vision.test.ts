// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BuildingSignagePlacement } from '../../../src/domain/placement/buildingSignage';
import {
  GIANT_VISION_PROGRAM_COLORS,
  GIANT_VISION_PROGRAM_SEC,
  GIANT_VISION_REDRAW_SEC,
  GIANT_VISION_STATIONS,
  giantVisionFrameAt,
  pickGiantVisionStation,
} from '../../../src/domain/vfx/giantVision';
import { installRecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';
import { compileShader } from '../../helpers/rendering/shaderHarness';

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
  return { canvas, ...(await import('../../../src/map/buildings/GiantVisionMesh')) };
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
    const plain = (await import('../../../src/map/buildings/GiantVisionMesh')).getGiantVisionMaterial();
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

describe('巨大ビジョンの面とシェーダ', () => {
  it('筐体は枠 4 枚と上・下・左右の面で囲み、面ごとに明るさと法線を変える', async () => {
    const { buildGiantVisionMesh } = await loadVision();
    // 向き (0.8, 0.6)
    const tilted = { ...VISION, angleRad: Math.atan2(0.6, 0.8), colorHex: 0x336699, variant: 5 };
    const { attributes } = (buildGiantVisionMesh([tilted]) as THREE.Mesh).geometry;
    /**
     * 頂点の値
     * @param name 属性
     * @param i 頂点の番号
     * @returns 値の列
     */
    const at = (name: string, i: number) => {
      const a = attributes[name];
      return Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]);
    };
    /**
     * 頂点を、壁に沿った右・上・外向きの距離へ戻す
     * @param i 頂点の番号
     * @returns 右・上・外 [m]
     */
    const local = (i: number) => {
      const [x, up, y] = at('position', i);
      const [dx, dy] = [x - 10, y - 20];
      return [dx * 0.6 - dy * 0.8, up - 3, dx * 0.8 + dy * 0.6 - 0.22].map((v) => Math.round(v * 100) / 100 + 0);
    };
    const [housing, screen] = [0x111827, 0x336699].map((hex) => new THREE.Color(hex).toArray());
    // 左下と右上の角・法線（右・上・外）・明るさ
    const faces = [
      { from: [-4.76, 0.24, 0], to: [4.76, 5.76, 0], n: [0, 0, 1], color: screen, shade: 1, station: 1 },
      { from: [-5, 0, 0], to: [5, 0.24, 0], n: [0, 0, 1], color: housing, shade: 1, station: -1 },
      { from: [-5, 5.76, 0], to: [5, 6, 0], n: [0, 0, 1], color: housing, shade: 1, station: -1 },
      { from: [-5, 0.24, 0], to: [-4.76, 5.76, 0], n: [0, 0, 1], color: housing, shade: 1, station: -1 },
      { from: [4.76, 0.24, 0], to: [5, 5.76, 0], n: [0, 0, 1], color: housing, shade: 1, station: -1 },
      { from: [-5, 6, 0], to: [5, 6, -0.46], n: [0, 1, 0], color: housing, shade: 2.2, station: -1 },
      { from: [-5, 0, -0.46], to: [5, 0, 0], n: [0, -1, 0], color: housing, shade: 0.4, station: -1 },
      { from: [-5, 0, -0.46], to: [-5, 6, 0], n: [-1, 0, 0], color: housing, shade: 1.4, station: -1 },
      { from: [5, 0, 0], to: [5, 6, -0.46], n: [1, 0, 0], color: housing, shade: 1.4, station: -1 },
    ];
    expect(attributes.position.count).toBe(faces.length * 6);
    faces.forEach(({ from, to, n, color, shade, station }, f) => {
      const first = f * 6;
      expect([local(first), local(first + 2)]).toEqual([from, to]);
      // 右下と左上の角は、対角線の中点が同じで、隣り合う辺が直角になる所
      const [p0, p1, p2, p3] = [0, 1, 2, 5].map((k) => new THREE.Vector3(...local(first + k)));
      expect(p1.clone().add(p3).distanceTo(p0.clone().add(p2))).toBeLessThan(0.02);
      expect(p1.sub(p0).dot(p3.sub(p0))).toBeCloseTo(0, 1);
      expect(Array.from({ length: 6 }, (_, k) => at('uv', first + k))).toEqual([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]);
      const normal = [0.6 * n[0] + 0.8 * n[2], n[1], -0.8 * n[0] + 0.6 * n[2]];
      at('normal', first).forEach((v, k) => expect(v).toBeCloseTo(normal[k], 5));
      at('color', first).forEach((v, k) => expect(v).toBeCloseTo(color[k] * shade, 5));
      at('vision', first).forEach((v, k) => expect(v).toBeCloseTo([station, 9.52, 5.52][k], 5));
    });
  });

  it('画面のシェーダは、系統の番号で映像を選び、LED の粒と昼の映り込みを重ねる', async () => {
    const { getGiantVisionMaterial, setGiantVisionDayTime } = await loadVision();
    const shader = compileShader(
      getGiantVisionMaterial(),
      '#include <project_vertex>',
      '#include <map_fragment>\n#include <color_fragment>',
    );
    expect(shader.vertexShader).toContain('attribute vec3 vision;');
    expect(shader.vertexShader).toContain('#include <project_vertex>\nvVision = vision;');
    const lines = shader.fragmentShader.split('\n').map((l) => l.trim());
    expect(lines.filter((l) => l.includes('texel = textureGrad'))).toEqual(
      [0, 1, 2, 3].map((i) => {
        return `${i ? 'else ' : ''}if (vVision.x < ${i}.5) texel = textureGrad(uVisionMaps[${i}], uv, dx, dy).rgb;`;
      }),
    );
    expect(lines).toContain('vec2 cell = uv * size / 0.12;');
    expect(shader.fragmentShader).not.toContain('map_fragment');
    expect(shader.fragmentShader).toContain('#include <color_fragment>\n{');
    setGiantVisionDayTime(0.4, null);
    expect(shader.uniforms.uVisionNight.value).toBe(0.4);
    for (const t of shader.uniforms.uVisionMaps.value) expect(t).toBeInstanceOf(THREE.CanvasTexture);
  });

  it('映像は 384×288 の Canvas に縮めて描く', async () => {
    const { canvas, getGiantVisionMaterial } = await loadVision();
    const image = getGiantVisionMaterial().map?.image as HTMLCanvasElement;
    expect([image.width, image.height]).toEqual([384, 288]);
    expect(canvas.log.filter((l) => l.startsWith('scale(0.75'))).not.toHaveLength(0);
  });

  it('照り返しは加算で重ね、深度と霧の影響を受けない', async () => {
    const { getGiantVisionGlowMaterial, setGiantVisionDayTime } = await loadVision();
    const glow = getGiantVisionGlowMaterial();
    expect(glow).toMatchObject({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      visible: false,
      side: THREE.DoubleSide,
    });
    expect(glow.map).not.toBeNull();
    setGiantVisionDayTime(0.001, null);
    expect(glow.visible).toBe(false);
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
