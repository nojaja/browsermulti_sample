import { describe, expect, it } from 'vitest';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { createBiomeLookup, planChunkRooftops } from '../../../src/map/buildings/RooftopLayer';
import { createRadialAlphaTexture } from '../../../src/map/surfaces/ProceduralTextures';

describe('createRadialAlphaTexture（放射アルファテクスチャ）', () => {
  it('画素中心の中心からの正規化距離をアルファ関数へ渡し、白の RGBA にする', () => {
    const size = 4;
    const tex = createRadialAlphaTexture(size, (r) => r / 2);
    const data = tex.image.data as Uint8Array;
    expect(tex.image.width).toBe(size);
    expect(tex.image.height).toBe(size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const r = Math.hypot((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5) * 2;
        expect([data[i], data[i + 1], data[i + 2]]).toEqual([255, 255, 255]);
        expect(data[i + 3]).toBe(Math.round((r / 2) * 255));
      }
    }
  });

  it('縦方向に非対称なアルファでも行ごとの距離で決まり、0..1 にクランプする', () => {
    const tex = createRadialAlphaTexture(2, (r) => (r > 0.8 ? 5 : -1));
    const data = tex.image.data as Uint8Array;
    // 上中央 (1, 0) は内接円の内側、左上 (0, 0) は外側。2×2 では全画素が中心から同じ距離 √0.5 ≈ 0.707
    expect([data[3], data[7], data[11], data[15]]).toEqual([0, 0, 0, 0]);
    const big = createRadialAlphaTexture(3, (r) => (r > 0.8 ? 5 : -1)).image.data as Uint8Array;
    expect(big[1 * 4 + 3]).toBe(0);
    expect(big[3]).toBe(255);
  });

  it('生成直後に GPU へのアップロードを要求する', () => {
    expect(createRadialAlphaTexture(2, () => 1).version).toBeGreaterThan(0);
  });
});

describe('RooftopLayer の補助', () => {
  it('ゾーニング外のバイオームは空文字', () => {
    const project = { zoningAreas: [] } as unknown as MapProject;
    expect(createBiomeLookup(project)(10, 10)).toBe('');
  });

  it('パラペットの指定を省略すると描く', () => {
    expect(planChunkRooftops([], () => '', 120)).toEqual({ plans: [], triangleBudget: 120, parapets: true });
    expect(planChunkRooftops([], () => '', 80, false).parapets).toBe(false);
  });
});
