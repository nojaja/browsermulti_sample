import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../src/domain/placement/proceduralStructures';
import {
  ENTRANCE_SPAWN_OFFSET,
  ENTRANCE_WIDTH,
  planStreetDressing,
  STAND_SIGN_COLORS,
  STAND_SIGN_WALL_OFFSET,
} from '../src/domain/placement/streetDressing';
import { createStreetGroundFn, getProjectStreetFront } from '../src/domain/placement/streetFront';
import { getProjectRoadSurfaces } from '../src/domain/road/walkSurface';
import { readTestMapProject } from './helpers/testMaps';

const project = readTestMapProject('shibuya');
const surfaces = getProjectRoadSurfaces(project);
const front = getProjectStreetFront(project);

describe('日除けの下の入口とスタンド看板（Phase 7 フィードバック）', () => {
  it('日除けごとに、その下の壁の中ほどに入口を 1 つ付ける', () => {
    expect(front.awnings.length).toBeGreaterThan(30);
    expect(front.entrances).toHaveLength(front.awnings.length);
    front.entrances.forEach((e, i) => {
      const a = front.awnings[i];
      expect(e.angle).toBeCloseTo(a.angle);
      // 入口は日除けの幅の内側
      const along = (e.x - a.x) * -Math.sin(a.angle) + (e.y - a.y) * Math.cos(a.angle);
      expect(Math.abs(along) + ENTRANCE_WIDTH / 2).toBeLessThanOrEqual(a.width / 2 + 1e-6);
      // NPC は扉の前（外側）に現れる
      expect(Math.hypot(e.spawnX - e.x, e.spawnY - e.y)).toBeCloseTo(ENTRANCE_SPAWN_OFFSET);
      expect((e.spawnX - e.x) * Math.cos(e.angle) + (e.spawnY - e.y) * Math.sin(e.angle)).toBeGreaterThan(0);
    });
  });

  it('スタンド看板は日除けの近く（壁の前）に置き、車道には置かない', () => {
    expect(front.signs.length).toBeGreaterThan(10);
    for (const s of front.signs) {
      expect(surfaces.isRoad(s.x, s.y)).toBe(false);
      expect(s.color).toBeLessThan(STAND_SIGN_COLORS.length);
      const near = front.entrances.some(
        (e) => Math.hypot(e.x - s.x, e.y - s.y) < ENTRANCE_WIDTH + STAND_SIGN_WALL_OFFSET + 1,
      );
      expect(near).toBe(true);
    }
  });

  it('ワールド用の配置は描画用の建物（細部込みの生成）から求めた配置と一致し、マップごとに 1 度だけ求める', () => {
    const env = buildProceduralEnvironment(project);
    expect(planStreetDressing(env.buildings, surfaces, createStreetGroundFn(project))).toEqual(front);
    expect(getProjectStreetFront(project)).toBe(front);
  });
});
