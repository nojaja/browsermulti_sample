// @vitest-environment happy-dom
/**
 * 鉄塔・ガードレールの部品の形と、共有マテリアルのシェーダの差し込み先。
 * 使い回す部品を持つモジュールは、ほかのテストが作った部品を使わないように読み直す。
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { latticeTowerDecks, latticeTowerHull, latticeTowerMembers } from '../../../src/domain/placement/latticeTower';
import type { LatticeTowerDescriptor } from '../../../src/domain/placement/structures/StructureTypes';
import type { WallGuardrail } from '../../../src/domain/road/network/WallGuardrails';
import { buildLatticeTowerHullMesh, buildLatticeTowerMesh } from '../../../src/map/buildings/LatticeTowerMesh';
import { installRecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';

/** 原点の近くに立つ高さ 100m の塔 */
const TOWER: LatticeTowerDescriptor = {
  cx: 0,
  cy: 0,
  x: 20,
  y: 30,
  size: 40,
  height: 100,
  minZ: 3,
  baseZ: 5,
  rotationRad: 0,
};

/**
 * 頂点の並びを読む
 * @param geometry ジオメトリ
 * @param name 属性の名前
 * @returns 頂点ごとの値
 */
function vectors(geometry: THREE.BufferGeometry, name: string): THREE.Vector3[] {
  const attribute = geometry.getAttribute(name);
  return Array.from({ length: attribute.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(attribute, i));
}

/**
 * 差し込み先のチャンクだけを並べたシェーダに、マテリアルの差し込みを行う
 * @param material マテリアル
 * @returns 差し込み後のシェーダ
 */
function inject(material: THREE.Material) {
  const chunks = ['common', 'color_vertex', 'begin_vertex', 'project_vertex', 'map_fragment', 'color_fragment'];
  const source = chunks.map((name) => `#include <${name}>`).join('\n');
  const shader = { uniforms: {}, vertexShader: source, fragmentShader: source };
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

afterEach(() => vi.restoreAllMocks());

describe('鉄塔のメッシュ', () => {
  const mesh = buildLatticeTowerMesh([TOWER]) as THREE.Mesh;
  const members = latticeTowerMembers(TOWER);

  it('鋼材は、中心線のまわりの正方形の角材にする', () => {
    const positions = vectors(mesh.geometry, 'position');
    const colors = vectors(mesh.geometry, 'color');
    for (const [k, member] of members.entries()) {
      const own = positions.slice(k * 24, k * 24 + 24);
      const from = new THREE.Vector3(...member.from);
      const axis = new THREE.Vector3(...member.to).sub(from);
      const length = axis.length();
      axis.normalize();
      const rel = own.map((p) => p.clone().sub(from));
      for (const r of rel) {
        const along = r.dot(axis);
        expect(Math.min(Math.abs(along), Math.abs(along - length))).toBeLessThan(1e-3);
        // 四隅は中心線から対角線の半分だけ離れる
        expect(r.addScaledVector(axis, -along).length()).toBeCloseTo((member.width / 2) * Math.SQRT2, 3);
      }
      // 四隅は重ならない（両端で 8 点）
      expect(
        new Set(
          own.map((p) =>
            p
              .toArray()
              .map((v) => v.toFixed(3))
              .join(),
          ),
        ).size,
      ).toBe(8);
      // 側面 4 枚は別の位置にある
      const faces = [0, 6, 12, 18].map((i) => own.slice(i, i + 6).reduce((a, p) => a.add(p), new THREE.Vector3()));
      expect(
        new Set(
          faces.map((f) =>
            f
              .toArray()
              .map((v) => v.toFixed(3))
              .join(),
          ),
        ).size,
      ).toBe(4);
      const color = new THREE.Color(member.colorHex);
      expect(colors[k * 24].distanceTo(new THREE.Vector3(color.r, color.g, color.b))).toBeLessThan(1e-6);
    }
  });

  it('水平に近い鋼材は上の面を水平に、立った鋼材は側面を X 軸にそろえる', () => {
    const positions = vectors(mesh.geometry, 'position');
    const kinds = members.map((member, k) => {
      const axis = new THREE.Vector3(...member.to).sub(new THREE.Vector3(...member.from)).normalize();
      // 側面 1 枚目の最初の辺（角材の幅の向き）
      const side = positions[k * 24 + 1]
        .clone()
        .sub(positions[k * 24])
        .normalize();
      const steep = Math.abs(axis.y) > 0.9;
      expect(Math.abs(steep ? side.x : side.y)).toBeLessThan(1e-3);
      return steep;
    });
    expect(new Set(kinds)).toEqual(new Set([true, false]));
  });

  it('台座と展望台は、側面と上の面をすき間なく張る', () => {
    /**
     * n 角形の立体の頂点数（側面 n 枚と、上の面の三角形 n - 2 枚）
     * @param n 角の数
     * @returns 頂点数
     */
    const vertexCount = (n: number): number => n * 6 + (n - 2) * 3;
    const decks = latticeTowerDecks(TOWER).reduce((sum, d) => sum + vertexCount(d.high.length), 0);
    expect(mesh.geometry.getAttribute('position').count).toBe(members.length * 24 + decks);
    const hull = buildLatticeTowerHullMesh([TOWER]) as THREE.Mesh;
    const solids = latticeTowerHull(TOWER).reduce((sum, d) => sum + vertexCount(d.high.length), 0);
    expect(hull.geometry.getAttribute('position').count).toBe(solids);
  });

  it('外形のメッシュは描かず、透かしの対象にもしない', () => {
    const hull = buildLatticeTowerHullMesh([TOWER]) as THREE.Mesh;
    const material = hull.material as THREE.Material;
    expect([mesh.name, hull.name]).toEqual(['latticeTower', 'latticeTowerHull']);
    expect([material.visible, material.side, hull.userData.noSeeThrough]).toEqual([false, THREE.DoubleSide, true]);
    expect([buildLatticeTowerMesh([]), buildLatticeTowerHullMesh([])]).toEqual([null, null]);
  });
});

describe('擁壁のガードレールの部品', () => {
  it('支柱と反射板の、部品ごとの位置と大きさ', async () => {
    vi.resetModules();
    const { buildWallGuardrailMeshes } = await import('../../../src/map/roads/WallGuardrailMesh');
    const line = [0, 4].map((x) => ({ x, y: 0, z: 0, nx: 1, ny: 0 }));
    const [, posts, reflectors] = buildWallGuardrailMeshes([
      { line, posts: line, isEnd: [true, true] } as unknown as WallGuardrail,
    ]);
    /**
     * 頂点の範囲の外接箱（cm 単位の [最小, 最大]）
     * @param points 頂点
     * @returns 軸ごとの範囲
     */
    const box = (points: THREE.Vector3[]): number[][] => {
      const { min, max } = new THREE.Box3().setFromPoints(points);
      return (['x', 'y', 'z'] as const).map((k) => [min[k], max[k]].map((v) => Math.round(v * 1000) / 10 + 0));
    };
    const post = vectors(posts.geometry, 'position');
    // 7 角柱（側面 14 枚＋上下 7 枚ずつ）・箱（12 枚）・6 角形の板（6 枚）
    expect(post).toHaveLength((28 + 12 + 6) * 3);
    expect({
      pipe: box(post.slice(0, 84)),
      bracket: box(post.slice(84, 120)),
      stud: box(post.slice(120)),
    }).toMatchInlineSnapshot(`
      {
        "bracket": [
          [
            -7.3,
            0,
          ],
          [
            53.5,
            61.5,
          ],
          [
            -7,
            7,
          ],
        ],
        "pipe": [
          [
            -18.6,
            -7.4,
          ],
          [
            0,
            70,
          ],
          [
            -5.1,
            5.7,
          ],
        ],
        "stud": [
          [
            1,
            1,
          ],
          [
            54.9,
            60.1,
          ],
          [
            -3,
            3,
          ],
        ],
      }
    `);
    const reflector = vectors(reflectors.geometry, 'position');
    expect({ stem: box(reflector.slice(0, 36)), disc: box(reflector.slice(36)) }).toMatchInlineSnapshot(`
      {
        "disc": [
          [
            -5.7,
            5.7,
          ],
          [
            78,
            90,
          ],
          [
            -1.5,
            1.5,
          ],
        ],
        "stem": [
          [
            -1.5,
            1.5,
          ],
          [
            64,
            84,
          ],
          [
            -1.5,
            1.5,
          ],
        ],
      }
    `);
    for (const [mesh, first, last] of [
      [posts, 0xd9dee3, 0xffb347],
      [reflectors, 0xd9dee3, 0xffb347],
    ] as const) {
      const color = mesh.geometry.getAttribute('color');
      expect(color.count).toBe(mesh.geometry.getAttribute('position').count);
      expect(color.array).toHaveLength(color.count * 3);
      const hex = [0, color.count - 1].map((i) => new THREE.Color().fromBufferAttribute(color, i).getHex());
      expect(hex).toEqual([first, last]);
    }
  });
});

describe('シェーダの差し込み先', () => {
  it('境界の地面は、元のチャンクを残したまま宣言を足し、頂点と色の処理を差し替える', async () => {
    const { buildGroundEdgeMesh } = await import('../../../src/map/roads/GroundEdgeMesh');
    const pad = { x: 0, y: 0, w: 4, d: 4, z: 0, cellX: 0, cellY: 0, parkMask: 1, waterMask: 0 };
    const mesh = buildGroundEdgeMesh([{ ...pad, parkColorHex: 0, plazaColorHex: 0 }] as never, null) as THREE.Mesh;
    const { vertexShader, fragmentShader } = inject(mesh.material as THREE.Material);
    expect(vertexShader.startsWith('#include <common>\n')).toBe(true);
    expect(fragmentShader.startsWith('#include <common>\n')).toBe(true);
    expect(vertexShader.match(/#include <\w+>/g)).toEqual(
      ['common', 'color_vertex', 'begin_vertex', 'project_vertex', 'map_fragment', 'color_fragment'].map(
        (name) => `#include <${name}>`,
      ),
    );
    // 宣言は main より前（common の直後）、処理は元のチャンクの位置に入る
    expect(vertexShader.indexOf('attribute')).toBeLessThan(vertexShader.indexOf('#include <color_vertex>'));
    expect(vertexShader.indexOf('#include <begin_vertex>')).toBeGreaterThan(
      vertexShader.indexOf('#include <color_vertex>'),
    );
    expect({ vertexShader, fragmentShader }).toMatchSnapshot();
  });

  it('擁壁のブロックは、差し込み済みの印を自分の名前で付ける', async () => {
    const { applyWallTileRepeat } = await import('../../../src/map/shaders/RetainingWallShader');
    const material = new THREE.MeshLambertMaterial();
    applyWallTileRepeat(material, { u0: 0, v0: 0, u1: 1, v1: 1 });
    expect(material.userData).toEqual({ wallTileRepeat: true });
    expect(material.customProgramCacheKey().endsWith('|wallTileRepeat')).toBe(true);
  });

  it('巨大ビジョンの画面と照り返し', async () => {
    vi.resetModules();
    installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const { getGiantVisionMaterial, getGiantVisionGlowMaterial } = await import('../../../src/map/buildings/GiantVisionMesh');
    const [screen, glow] = [getGiantVisionMaterial(), getGiantVisionGlowMaterial()];
    expect([screen.userData, glow.userData]).toEqual([{ giantVision: true }, { giantVisionGlow: true }]);
    expect([screen, glow].map((m) => m.customProgramCacheKey().split('|').at(-1))).toEqual([
      'giantVision',
      'giantVisionGlow',
    ]);
    expect([inject(screen), inject(glow)].map((s) => [s.vertexShader, s.fragmentShader])).toMatchSnapshot();
  });
});
