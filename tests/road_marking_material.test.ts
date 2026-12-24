import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { dayBlendAt } from '../src/domain/vfx/dayCycle';
import { markingBrightness } from '../src/domain/vfx/nightLights';
import {
  getRoadDecalMaterial,
  getRoadLineMaterial,
  ROAD_DECAL_HEX,
  ROAD_LINE_HEX,
  setRoadMarkingBrightness,
} from '../src/map/RoadMarkingMaterial';
import { applyDayLookToShared, computeDayLook, createDayLook } from '../src/shared/DayLook';

describe('夜の路面標示の明るさ（visual_update_daytime_tokyo_spec §10.9）', () => {
  afterEach(() => {
    const look = createDayLook();
    computeDayLook(null, look);
    applyDayLookToShared(look, { windowGlow: true });
  });

  it('明るさの係数は昼 1・夕方 0.55・夜 0.22 を時間帯の補間で混ぜる', () => {
    const b = { a: 'noon' as const, b: 'noon' as const, t: 0 };
    expect(markingBrightness(dayBlendAt(12, b))).toBeCloseTo(1, 9);
    expect(markingBrightness(dayBlendAt(18, b))).toBeCloseTo(0.55, 9);
    expect(markingBrightness(dayBlendAt(23, b))).toBeCloseTo(0.22, 9);
    const mid = markingBrightness(dayBlendAt(18.75, b));
    expect(mid).toBeLessThan(0.55);
    expect(mid).toBeGreaterThan(0.22);
  });

  it('区画線と路面標示の白は共有マテリアルで、色に係数を掛ける', () => {
    expect(getRoadLineMaterial()).toBe(getRoadLineMaterial());
    setRoadMarkingBrightness(0.5);
    const line = getRoadLineMaterial().color;
    const decal = getRoadDecalMaterial().color;
    expect(line.r).toBeCloseTo(new THREE.Color(ROAD_LINE_HEX).r * 0.5, 6);
    expect(decal.g).toBeCloseTo(new THREE.Color(ROAD_DECAL_HEX).g * 0.5, 6);
    setRoadMarkingBrightness(1);
  });

  it('時刻の反映（applyDayLookToShared）で夜は暗く、昼は元の白に戻る', () => {
    const look = createDayLook();
    computeDayLook(23, look);
    applyDayLookToShared(look, { windowGlow: true });
    const night = getRoadLineMaterial().color.r;
    computeDayLook(12, look);
    applyDayLookToShared(look, { windowGlow: true });
    const noon = getRoadLineMaterial().color.r;
    expect(night).toBeLessThan(noon * 0.3);
    expect(noon).toBeGreaterThan(0.9);
  });

  it('シーン構築は区画線・路面標示に共有マテリアルを使う（ソース検査）', () => {
    const src = readFileSync('src/map/scene/RoadLayers.ts', 'utf8');
    expect(src).toContain('getRoadLineMaterial()');
    expect(src).toContain('getRoadDecalMaterial()');
    expect(src).not.toMatch(/MeshBasicMaterial\(\{ color: 0xf8fafc/);
  });
});
