import { describe, expect, it } from 'vitest';
import { type DecalPlacement, decalQuads } from '../../../src/domain/road/roadDecals';

type Vec2 = [number, number];

/**
 * 四角形の中心
 * @param q 四角形
 * @returns 中心
 */
function center(q: Vec2[]): Vec2 {
  return [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
}

/**
 * 点 p が、角度 angle・中心 (cx, cy) の帯（angle 方向の幅 along）の中にあるか
 * @param p 点
 * @param d 帯の配置
 * @param halfAlong 帯の半幅
 * @returns 中にあれば真
 */
function insideBand(p: Vec2, d: DecalPlacement, halfAlong: number): boolean {
  const u = (p[0] - d.x) * Math.cos(d.angle) + (p[1] - d.y) * Math.sin(d.angle);
  return Math.abs(u) < halfAlong - 1e-9;
}

// road_geometry_and_junction_spec §5（スクランブルの斜め横断歩道）
describe('スクランブルの斜め横断歩道', () => {
  const a: DecalPlacement = { kind: 'scramble_crosswalk', x: 100, y: 50, z: 0, angle: Math.PI / 4, width: 30 };
  const b: DecalPlacement = { ...a, angle: -Math.PI / 4 };

  it('交差点の中心は塗らない（2 本の斜めの帯が重なる中央の正方形に縞を置かない）', () => {
    for (const [self, other] of [
      [a, b],
      [b, a],
    ]) {
      const quads = decalQuads(self);
      expect(quads.length).toBeGreaterThan(10);
      for (const q of quads) {
        // 縞のどの頂点も、もう一方の帯（幅 2.6m）とその周りの余白 0.25m に入らない
        for (const p of q) expect(insideBand(p, other, 1.3 + 0.25)).toBe(false);
      }
    }
  });

  it('中心の空白をはさんで両側に同じ本数の縞が並ぶ', () => {
    const quads = decalQuads(a);
    const v = quads.map((q) => {
      const [x, y] = center(q);
      return -(x - a.x) * Math.sin(a.angle) + (y - a.y) * Math.cos(a.angle);
    });
    expect(v.filter((t) => t < 0)).toHaveLength(v.filter((t) => t > 0).length);
    expect(Math.min(...v.map(Math.abs))).toBeGreaterThan(1.3);
  });

  it('通常の横断歩道は中心にも縞を置く（従来どおり）', () => {
    const quads = decalQuads({ kind: 'crosswalk', x: 0, y: 0, z: 0, angle: 0, width: 8 });
    expect(quads).toHaveLength(Math.floor(8 / 1.05));
    expect(quads.some((q) => Math.abs(center(q)[1]) < 0.6)).toBe(true);
  });
});
