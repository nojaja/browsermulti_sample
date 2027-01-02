import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildLightningBolt,
  type LightningArc,
  LightningRenderer,
  type Vec3Like,
} from '../../../../src/game-app/engine/vfx/LightningBolt';
import { RENDER_LAYERS } from '../../../../src/shared/LightingShadowSystem';

/** Math.random の固定値 */
const R = 0.8;

/**
 * 頂点バッファを確保する。
 * @param n 頂点数
 * @returns 頂点バッファ
 */
function points(n: number): Vec3Like[] {
  return Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 }));
}

/**
 * 描画中の線（シアン・白）の組を返す。
 * @param r レンダラ
 * @returns 線の組
 */
function lines(r: LightningRenderer): THREE.Line[] {
  return r.group.children as THREE.Line[];
}

const ARC: LightningArc = { startX: 1, startY: 2, startZ: 0.5, endX: 4, endY: 6, endZ: 1.5 };

describe('buildLightningBolt', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(R);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('両端は固定し、中間点は進行方向の法線へ正弦エンベロープで揺らし、高さは 0.25m 持ち上げる', () => {
    const out = points(5);
    const start = { x: 1, y: 2, z: 0.5 };
    const end = { x: 4, y: 6, z: 1.5 };
    buildLightningBolt(start, end, 4, 0.5, out);
    // 方向 (3,4)/5 → 法線 (-0.8, 0.6)
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const offset = i === 0 || i === 4 ? 0 : (R * 2 - 1) * 0.5 * Math.sin(t * Math.PI);
      expect(out[i].x).toBeCloseTo(1 + 3 * t - 0.8 * offset, 9);
      expect(out[i].y).toBeCloseTo(2 + 4 * t + 0.6 * offset, 9);
      expect(out[i].z).toBeCloseTo(0.5 + 1 * t + 0.25, 9);
    }
    expect(out[0]).toEqual({ x: 1, y: 2, z: 0.75 });
    expect(out[4]).toEqual({ x: 4, y: 6, z: 1.75 });
  });

  it('始点と終点が同じ平面位置でも有限の座標になる', () => {
    const out = points(3);
    buildLightningBolt({ x: 1, y: 1, z: 0 }, { x: 1, y: 1, z: 2 }, 2, 0.3, out);
    for (const p of out) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
    }
    expect(out[1].z).toBeCloseTo(1.25, 9);
  });
});

describe('LightningRenderer', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(R);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('アーク 1 本につきシアンと白の 2 重線を 9 頂点の共有ジオメトリで描く', () => {
    const r = new LightningRenderer();
    r.sync([ARC], 0.016);
    const [cyan, white] = lines(r);
    expect(lines(r)).toHaveLength(2);
    expect(cyan.geometry).toBe(white.geometry);
    const pos = cyan.geometry.getAttribute('position') as THREE.BufferAttribute;
    expect(pos.count).toBe(9);
    expect(pos.usage).toBe(THREE.DynamicDrawUsage);
    expect(pos.version).toBeGreaterThan(0);
    expect(cyan.visible).toBe(true);
    expect(white.visible).toBe(true);
    expect(cyan.frustumCulled).toBe(false);
    expect(white.frustumCulled).toBe(false);
    expect(cyan.renderOrder).toBe(RENDER_LAYERS.VFX.renderOrder);
    expect(white.renderOrder).toBe(RENDER_LAYERS.VFX.renderOrder + 1);

    const cm = cyan.material as THREE.LineBasicMaterial;
    const wm = white.material as THREE.LineBasicMaterial;
    expect(cm.color.getHex()).toBe(0x00ccff);
    expect(wm.color.getHex()).toBe(0xffffff);
    for (const m of [cm, wm]) {
      expect(m.transparent).toBe(true);
      expect(m.depthWrite).toBe(false);
    }

    // ゲーム座標 (x, y, 高さ z) を Three.js (x, yOffset + z + 0.25, y) へ変換する
    const expected = points(9);
    buildLightningBolt(
      { x: ARC.startX, y: ARC.startY, z: ARC.startZ },
      { x: ARC.endX, y: ARC.endY, z: ARC.endZ },
      8,
      0.28,
      expected,
    );
    for (let i = 0; i < 9; i++) {
      expect(pos.getX(i)).toBeCloseTo(expected[i].x, 5);
      expect(pos.getY(i)).toBeCloseTo(RENDER_LAYERS.VFX.yOffset + expected[i].z, 5);
      expect(pos.getZ(i)).toBeCloseTo(expected[i].y, 5);
    }
  });

  it('20Hz に間引いて更新し、間隔に満たない間は前回の形を保つ', () => {
    const r = new LightningRenderer();
    r.sync([ARC], 0.01);
    const pos = lines(r)[0].geometry.getAttribute('position') as THREE.BufferAttribute;
    const moved = { ...ARC, startX: 10, endX: 13 };
    r.sync([moved], 0.03);
    expect(pos.getX(0)).toBeCloseTo(1, 5);
    r.sync([moved], 0.03);
    expect(pos.getX(0)).toBeCloseTo(10, 5);
  });

  it('アークが増えたらスロットを拡張し、減ったら余りを隠し、無くなったら全て隠す', () => {
    const r = new LightningRenderer();
    r.sync([ARC, ARC], 0.1);
    expect(lines(r)).toHaveLength(4);
    expect(lines(r).every((l) => l.visible)).toBe(true);
    r.sync([ARC], 0.1);
    expect(lines(r).map((l) => l.visible)).toEqual([true, true, false, false]);
    r.sync([], 0.01);
    expect(lines(r).every((l) => !l.visible)).toBe(true);
    // 全て隠した直後でも次のアークは間隔を待たずに描く
    r.sync([ARC], 0.001);
    expect(lines(r)[0].visible).toBe(true);
    expect(lines(r)).toHaveLength(4);
  });

  it('dispose でスロットのジオメトリと共有マテリアルを破棄する', () => {
    const r = new LightningRenderer();
    r.sync([ARC], 0.1);
    const [cyan, white] = lines(r);
    const spies = [
      vi.spyOn(cyan.geometry, 'dispose'),
      vi.spyOn(cyan.material as THREE.Material, 'dispose'),
      vi.spyOn(white.material as THREE.Material, 'dispose'),
    ];
    r.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});
