import { describe, expect, it } from 'vitest';
import { assembleMapProjectFromV4, splitMapProjectToV4 } from '../../../src/domain/map/v4ChunkArchive';
import {
  createDefaultTutorialConfig,
  createDefaultTutorialStep,
  extractGlyphTokens,
  type MapProject,
} from '../../../src/domain/schema/mapSchema';

describe('tutorialSchema', () => {
  it('デフォルトのチュートリアル設定とステップを生成できる', () => {
    const cfg = createDefaultTutorialConfig(80, 200);
    expect(cfg.enabled).toBe(true);
    expect(cfg.startX).toBe(80);
    expect(cfg.startY).toBe(200);
    expect(cfg.nextMapId).toBe('shibuya');
    expect(cfg.steps).toHaveLength(1);
    expect(cfg.steps[0].objective).toBe('reach_zone');

    const step2 = createDefaultTutorialStep(2, 160, 200);
    expect(step2.id).toBe('step_2');
    expect(step2.targetZone).toEqual({ x: 160, y: 200, radius: 6 });
  });

  it('説明文から有効な {glyph:...} トークンのみを抽出する', () => {
    const tokens = extractGlyphTokens('{glyph:move} で進み、{glyph:jump} で飛び越え、{glyph:unknown} は無視する');
    expect(tokens).toEqual(['move', 'jump']);
  });

  it('v4 アーカイブ分割・復元で tutorial フィールドを保持する', () => {
    const tutorial = createDefaultTutorialConfig(100, 200);
    const project: MapProject = {
      version: '3.0',
      id: 'tutorial_test',
      spec: {
        id: 'tutorial_test',
        name: 'Tutorial Test',
        description: 'test',
        chunksX: 2,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        biomes: [],
      },
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: [],
      tutorial,
    };

    const { meta, chunks } = splitMapProjectToV4(project, 12345);
    expect(meta.tutorial).toEqual(tutorial);

    const restored = assembleMapProjectFromV4(meta, chunks);
    expect(restored.tutorial).toEqual(tutorial);
  });
});
