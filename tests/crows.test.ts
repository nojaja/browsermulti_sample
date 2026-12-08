import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CROW_GAP_CLEARANCE,
  CROW_GAP_NEIGHBOR_RADIUS,
  collectCrowRoostCandidates,
  collectGapRoosts,
  createCrowPerchFn,
} from '../domain/placement/crowRoosts';
import { buildProceduralEnvironment } from '../domain/placement/proceduralStructures';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../domain/placement/projectedShadow';
import { roofTopZ } from '../domain/placement/roofRings';
import { hasFlatRoof } from '../domain/placement/rooftopPlan';
import { sampleSidewalkFrontage } from '../domain/placement/sidewalkFrontage';
import { createStreetGroundFn } from '../domain/placement/streetFront';
import { planTactilePaving } from '../domain/placement/tactilePaving';
import { getProjectRoadSurfaces } from '../domain/road/walkSurface';
import { getPlayableWorldBounds } from '../domain/schema/mapSchema';
import {
  CROW_AWAY_DISTANCE,
  CROW_CRUISE_RISE,
  CROW_FLAP_HZ,
  CROW_FLEE_RADIUS,
  CROW_FLOCK_MAX,
  CROW_FLOCK_MIN,
  CROW_RESPAWN_CLEAR_RADIUS,
  CROW_RESPAWN_MAX,
  CROW_ROOST_MIN_SPACING,
  CROW_SCATTER_RADIUS,
  CROW_TAKEOFF_STAGGER,
  type CrowPose,
  type CrowRoost,
  type CrowThreat,
  createCrowFlocks,
  crowBirdPose,
  crowFlapFrame,
  crowShadowOffset,
  type FindCrowThreat,
  selectCrowRoosts,
  settleCrowFlock,
  updateCrowFlock,
} from '../domain/vfx/crows';
import { createCrowActorSource } from '../src/app/CrowActorSource';
import {
  CROW_FLOCK_COUNT,
  CROW_FRAME_GLSL,
  CROW_TEXTURE_CELL,
  CROW_TEXTURE_FRAMES,
  type CrowActorSource,
  CrowFlockRenderer,
  createCrowGeometry,
  createCrowTextureData,
} from '../src/engine/CrowFlockRenderer';
import { readTestMapProject } from './helpers/testMaps';

/** 止まり場 2 か所（屋上と街路） */
const ROOSTS: CrowRoost[] = [
  { x: 0, y: 0, z: 30, groundZ: 2 },
  { x: 200, y: 0, z: 2.1, groundZ: 2 },
];

/**
 * 決まった位置に車両・人物が 1 つだけいる探索関数
 * @param ax 位置 X（null ならだれもいない）
 * @param ay 位置 Y
 * @returns 探索関数
 */
function threatAt(ax: number | null, ay = 0): FindCrowThreat {
  return (x, y, r, out) => {
    if (ax === null || Math.hypot(ax - x, ay - y) > r) return false;
    out.x = ax;
    out.y = ay;
    return true;
  };
}

/**
 * 空の姿勢
 * @returns 姿勢
 */
function pose(): CrowPose {
  return { x: 0, y: 0, z: 0, heading: 0, flying: false, heightAboveGround: 0, groundZ: 0 };
}

/**
 * 群れを一定時間進める
 * @param flock 群れ
 * @param find 探索
 * @param seconds 時間
 * @param dt 刻み
 */
function run(flock: ReturnType<typeof createCrowFlocks>[number], find: FindCrowThreat, seconds: number, dt = 0.1) {
  const scratch: CrowThreat = { x: 0, y: 0 };
  /**
   * 常に中央値を返す乱数
   * @returns 0.5
   */
  const rand = () => 0.5;
  for (let t = 0; t < seconds; t += dt) updateCrowFlock(flock, ROOSTS, find, dt, rand, scratch);
}

describe('カラスの止まり場（§9.1）', () => {
  it('候補から決まった数を互いに最小間隔以上離して選び、同じ種なら同じ結果になる', () => {
    const candidates: CrowRoost[] = [];
    for (let i = 0; i < 40; i++) candidates.push({ x: (i % 8) * 25, y: Math.floor(i / 8) * 25, z: 0, groundZ: 0 });
    const a = selectCrowRoosts(candidates, 4, 7);
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBeLessThanOrEqual(4);
    for (let i = 0; i < a.length; i++) {
      for (let j = i + 1; j < a.length; j++) {
        expect(Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y)).toBeGreaterThanOrEqual(CROW_ROOST_MIN_SPACING);
      }
    }
    expect(selectCrowRoosts(candidates, 4, 7)).toEqual(a);
  });

  it('群れは止まり場ごとに 3〜8 羽で、止まり場の近くに散らばる', () => {
    const flocks = createCrowFlocks(ROOSTS, 3);
    expect(flocks).toHaveLength(ROOSTS.length);
    for (const f of flocks) {
      expect(f.state).toBe('perched');
      expect(f.birds.length).toBeGreaterThanOrEqual(CROW_FLOCK_MIN);
      expect(f.birds.length).toBeLessThanOrEqual(CROW_FLOCK_MAX);
      for (const b of f.birds) {
        expect(Math.hypot(b.ox, b.oy)).toBeLessThanOrEqual(CROW_SCATTER_RADIUS + 1e-9);
        expect(b.delay).toBeLessThanOrEqual(CROW_TAKEOFF_STAGGER);
      }
    }
  });
});

describe('カラスの飛び立ち・再出現（§9.1）', () => {
  it('12m より遠ければ止まったまま、12m 以内に来ると遠ざかる向きへ飛び立つ', () => {
    const [flock] = createCrowFlocks(ROOSTS, 1);
    run(flock, threatAt(CROW_FLEE_RADIUS + 0.5), 1);
    expect(flock.state).toBe('perched');
    run(flock, threatAt(CROW_FLEE_RADIUS - 0.5), 0.1);
    expect(flock.state).toBe('flying');
    // 近づいたものは +X 側にいるので、-X 側へ飛ぶ
    expect(flock.dirX).toBeCloseTo(-1);
    expect(flock.dirY).toBeCloseTo(0);
  });

  it('飛ぶと上昇しながら遠ざかり、羽ばたきの 2 フレームを交互に使う。上昇には上限がある', () => {
    const [flock] = createCrowFlocks(ROOSTS, 1);
    run(flock, threatAt(5), 0.1);
    const p = pose();
    const bird = flock.birds[0];
    run(flock, threatAt(null), 1.5);
    expect(crowBirdPose(flock, bird, ROOSTS[0], 0, p)).toBe(true);
    expect(p.flying).toBe(true);
    expect(p.z).toBeGreaterThan(ROOSTS[0].z);
    expect(p.x).toBeLessThan(ROOSTS[0].x - 5);
    expect(p.heightAboveGround).toBeCloseTo(p.z - ROOSTS[0].groundZ);
    const frames = new Set([0, 0.05, 0.1, 0.15].map((t) => crowFlapFrame(true, t, 0)));
    expect(frames).toEqual(new Set([0, 1]));
    expect(crowFlapFrame(false, 0.12, 0.3)).toBe(2);
    run(flock, threatAt(null), 6);
    if (flock.state === 'flying') {
      crowBirdPose(flock, bird, ROOSTS[0], 0, p);
      expect(p.z - ROOSTS[0].z).toBeLessThanOrEqual(CROW_CRUISE_RISE);
    }
  });

  it('遠くまで飛ぶと画面外として消え、待ち時間の後に近くにだれもいない別の止まり場へ再出現する', () => {
    const [flock] = createCrowFlocks(ROOSTS, 1);
    run(flock, threatAt(5), 0.1);
    run(flock, threatAt(null), CROW_AWAY_DISTANCE / 5);
    expect(flock.state).toBe('away');
    expect(crowBirdPose(flock, flock.birds[0], ROOSTS[0], 0, pose())).toBe(false);
    run(flock, threatAt(null), CROW_RESPAWN_MAX + 1);
    expect(flock.state).toBe('perched');
    expect(flock.roost).toBe(1);
  });

  it('再出現先の周りに車両・人物がいれば、いなくなるまで待つ', () => {
    const [flock] = createCrowFlocks(ROOSTS, 1);
    run(flock, threatAt(5), 0.1);
    run(flock, threatAt(null), CROW_AWAY_DISTANCE / 5);
    const nearRoost1 = threatAt(200 + CROW_RESPAWN_CLEAR_RADIUS - 1);
    run(flock, nearRoost1, CROW_RESPAWN_MAX + 5);
    expect(flock.state).toBe('away');
    run(flock, threatAt(null), 10);
    expect(flock.state).toBe('perched');
  });

  it('止まっている間は首を振るだけで位置は止まり場のまま、影のずれは建物の投影影と同じ向き・長さ', () => {
    const [flock] = createCrowFlocks(ROOSTS, 2);
    const p = pose();
    const b = flock.birds[0];
    crowBirdPose(flock, b, ROOSTS[0], 3, p);
    expect(p.flying).toBe(false);
    expect(p.x).toBeCloseTo(ROOSTS[0].x + b.ox);
    expect(p.z).toBe(ROOSTS[0].z);
    const off = crowShadowOffset(10, { x: 0, y: 0 });
    expect(off.x).toBeCloseTo(SHADOW_DIR.x * SHADOW_LENGTH_PER_METER * 10);
    expect(off.y).toBeCloseTo(SHADOW_DIR.y * SHADOW_LENGTH_PER_METER * 10);
  });
});

describe('カラスの描画（§9.1）', () => {
  /**
   * コマの不透明な画素数
   * @param data テクスチャ
   * @param frame コマ
   * @returns 画素数
   */
  function opaque(data: Uint8Array, frame: number): number {
    const w = CROW_TEXTURE_CELL * CROW_TEXTURE_FRAMES;
    let n = 0;
    for (let y = 0; y < CROW_TEXTURE_CELL; y++) {
      for (let x = 0; x < CROW_TEXTURE_CELL; x++) if (data[(y * w + frame * CROW_TEXTURE_CELL + x) * 4 + 3] > 0) n++;
    }
    return n;
  }

  it('テクスチャは 3 コマで、翼を上げる > 下げる > たたむ の順に広い', () => {
    const data = createCrowTextureData();
    expect(data).toHaveLength(CROW_TEXTURE_CELL * CROW_TEXTURE_FRAMES * CROW_TEXTURE_CELL * 4);
    expect(opaque(data, 0)).toBeGreaterThan(opaque(data, 1));
    expect(opaque(data, 1)).toBeGreaterThan(opaque(data, 2));
    expect(opaque(data, 2)).toBeGreaterThan(0);
  });

  it('板は上を向き、頭（テクスチャの +V）がローカル +X を向く', () => {
    const geo = createCrowGeometry();
    const n = geo.getAttribute('normal');
    expect(n.getY(0)).toBeCloseTo(1);
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) expect(Math.sign(pos.getX(i))).toBe(uv.getY(i) > 0.5 ? 1 : -1);
  });

  it('止まっている間は影を描かず、近づくと飛び立って影が付く。鳥と影の 2 メッシュだけで描く', () => {
    const r = new CrowFlockRenderer(ROOSTS, 5);
    expect(r.group.children).toHaveLength(2);
    const far: CrowActorSource = {
      /**
       * 誰もいない
       * @returns 常に false
       */
      findNearest: () => false,
    };
    r.update(0.1, far);
    const total = r.flocks.reduce((n, f) => n + f.birds.length, 0);
    expect(r.birdMesh.count).toBe(total);
    expect(r.shadowMesh.count).toBe(0);
    const near: CrowActorSource = {
      /**
       * 3m 東に人がいる
       * @param x 調べる x
       * @param y 調べる y
       * @param radius 半径
       * @param out 結果
       * @returns 半径内なら true
       */
      findNearest: (x, y, radius, out) => {
        out.x = x + 3;
        out.y = y;
        return radius <= CROW_FLEE_RADIUS;
      },
    };
    for (let i = 0; i < 10; i++) r.update(0.1, near);
    expect(r.shadowMesh.count).toBeGreaterThan(0);
    r.dispose();
  });

  it('コマの切り替えはドメインと同じ式を頂点シェーダに差し込む', () => {
    const r = new CrowFlockRenderer(ROOSTS, 5);
    const mat = r.birdMesh.material as THREE.Material;
    const shader = { uniforms: {} as Record<string, unknown>, vertexShader: '#include <common>\n#include <uv_vertex>' };
    mat.onBeforeCompile(shader as never, undefined as never);
    expect(shader.vertexShader).toContain(CROW_FRAME_GLSL);
    expect(shader.vertexShader).toContain('attribute vec2 aCrow');
    expect(CROW_FRAME_GLSL).toContain(CROW_FLAP_HZ.toFixed(1));
    expect(r.shadowMesh.material).not.toBe(mat);
    r.dispose();
  });
});

describe('カラスの止まり場の候補（§9.1）', () => {
  it('陸屋根の屋上（縁の内側、屋上面の高さ）と歩道を候補にする', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project);
    const frontage = sampleSidewalkFrontage(project, 40, 8);
    const list = collectCrowRoostCandidates(env.buildings, frontage, () => 1);
    const roofs = list.filter((c) => c.z > c.groundZ + 3);
    expect(roofs.length).toBeGreaterThan(10);
    expect(list.length - roofs.length).toBe(frontage.length);
    const flat = env.buildings.filter(hasFlatRoof);
    for (const c of roofs.slice(0, 20)) {
      const b = flat.find((f) => Math.abs(roofTopZ(f) - c.z) < 1e-9 && Math.abs(f.collisionParts[0].y - c.y) < 1e-9);
      expect(b).toBeDefined();
    }
  });
});

describe('歩道の止まり場と点字ブロック（Phase 7 フィードバック）', () => {
  it('歩道の止まり場は中央の点字ブロックの上に重ならず、ブロックの上面より高い', () => {
    const project = readTestMapProject('shibuya');
    const frontage = sampleSidewalkFrontage(project, 40, 8);
    const list = collectCrowRoostCandidates([], frontage, () => 1);
    const tiles = planTactilePaving(project, getProjectRoadSurfaces(project), () => 1);
    expect(tiles.length).toBeGreaterThan(0);
    for (const c of list) {
      expect(c.z).toBeGreaterThan(tiles[0].z);
      const onTile = tiles.some((t) => {
        const dx = c.x - t.x;
        const dy = c.y - t.y;
        const a = Math.abs(dx * Math.cos(t.angle) + dy * Math.sin(t.angle));
        const b = Math.abs(-dx * Math.sin(t.angle) + dy * Math.cos(t.angle));
        return a <= t.length / 2 && b <= t.width / 2;
      });
      expect(onTile).toBe(false);
    }
  });
});

describe('ビルの間の空き地の止まり場（Phase 7 フィードバック）', () => {
  const project = readTestMapProject('shibuya');
  const env = buildProceduralEnvironment(project);
  const surfaces = getProjectRoadSurfaces(project);
  const gaps = collectGapRoosts(env.buildings, surfaces, () => 1);

  /**
   * 点と建物の衝突矩形の距離
   * @param x X
   * @param y Y
   * @param p 矩形（中心と幅・奥行き）
   * @param p.x 中心 X
   * @param p.y 中心 Y
   * @param p.w 幅
   * @param p.d 奥行き
   * @returns 距離
   */
  const distToPart = (x: number, y: number, p: { x: number; y: number; w: number; d: number }) =>
    Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w / 2), Math.max(0, Math.abs(y - p.y) - p.d / 2));

  it('車道・歩道でなく、建物から少し離れ、2 棟以上の建物に挟まれた地面を候補にする', () => {
    expect(gaps.length).toBeGreaterThan(10);
    for (const g of gaps.slice(0, 60)) {
      expect(surfaces.isRoad(g.x, g.y)).toBe(false);
      expect(surfaces.isSidewalk(g.x, g.y)).toBe(false);
      let near = 0;
      for (const b of env.buildings) {
        const d = Math.min(...b.collisionParts.map((p) => distToPart(g.x, g.y, p)));
        expect(d).toBeGreaterThanOrEqual(CROW_GAP_CLEARANCE - 1e-9);
        if (d <= CROW_GAP_NEIGHBOR_RADIUS) near++;
      }
      expect(near).toBeGreaterThanOrEqual(2);
      expect(g.z).toBeCloseTo(g.groundZ + 0.02);
    }
  });

  it('群れの数を増やし、街なかで見つけやすくする', () => {
    expect(CROW_FLOCK_COUNT).toBeGreaterThanOrEqual(14);
    expect(CROW_ROOST_MIN_SPACING).toBeLessThanOrEqual(35);
  });
});

describe('カラスの止まり場の候補はプレイ可能範囲の内側だけ（§9.1）', () => {
  it('範囲を渡すと、範囲外（境界チャンク）の候補を除く', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project);
    const frontage = sampleSidewalkFrontage(project, 40, 8);
    const pb = getPlayableWorldBounds(
      project.spec.chunksX,
      project.spec.chunksY,
      Boolean(project.spec.hasBorderPadding),
    );
    const all = collectCrowRoostCandidates(env.buildings, frontage, () => 1);
    const inside = collectCrowRoostCandidates(env.buildings, frontage, () => 1, pb);
    expect(inside.length).toBeGreaterThan(0);
    expect(inside.length).toBeLessThan(all.length);
    for (const c of inside) {
      expect(c.x).toBeGreaterThanOrEqual(pb.minX);
      expect(c.x).toBeLessThanOrEqual(pb.maxX);
      expect(c.y).toBeGreaterThanOrEqual(pb.minY);
      expect(c.y).toBeLessThanOrEqual(pb.maxY);
    }
  });
});

describe('カラスを驚かせる車両・人物（§9.1）', () => {
  it('爆発していない車両・徒歩のプレイヤー・生きている歩行者から半径内の最寄りを返す', () => {
    const world = {
      vehicles: new Map([
        ['a', { x: 5, y: 0, exploded: true }],
        ['b', { x: 9, y: 0, exploded: false }],
      ]),
      players: new Map([
        ['p', { x: 2, y: 0, alive: true, vehicleId: 'b' }],
        ['q', { x: 0, y: 7, alive: true, vehicleId: null }],
      ]),
      npcManager: {
        pedestrians: [
          { x: 0, y: -1, alive: false },
          { x: -11, y: 0, alive: true },
        ],
      },
    };
    const src = createCrowActorSource(() => world);
    const out = { x: 0, y: 0 };
    expect(src.findNearest(0, 0, 12, out)).toBe(true);
    expect(out).toEqual({ x: 0, y: 7 });
    expect(src.findNearest(0, 0, 6, out)).toBe(false);
    expect(createCrowActorSource(() => null).findNearest(0, 0, 12, out)).toBe(false);
  });
});

describe('1 羽ずつ足元の面に止まる（Phase 7 フィードバック: 点字ブロックの下に埋もれない）', () => {
  it('止まる面の高さは、歩道なら点字ブロックの上面より上、車道なら地面のすぐ上', () => {
    const project = readTestMapProject('shibuya');
    const ground = createStreetGroundFn(project);
    const surfaces = getProjectRoadSurfaces(project);
    const perchAt = createCrowPerchFn(ground, surfaces);
    const tiles = planTactilePaving(project, surfaces, ground);
    expect(tiles.length).toBeGreaterThan(0);
    for (const t of tiles.slice(0, 50)) expect(perchAt(t.x, t.y)).toBeGreaterThan(t.z);
    const road = project.nodes.find((n) => surfaces.isRoad(n.x, n.y) && !surfaces.isSidewalk(n.x, n.y));
    if (!road) throw new Error('車道の点が無い');
    const g = ground(road.x, road.y);
    expect(perchAt(road.x, road.y)).toBeGreaterThan(g);
    expect(perchAt(road.x, road.y)).toBeLessThan(g + 0.1);
  });

  it('群れの各羽は自分の足元の面に止まり（止まり場より低くはしない）、影もその面に落とす', () => {
    const roost: CrowRoost = { x: 0, y: 0, z: 1, groundZ: 0.8 };
    const [flock] = createCrowFlocks([roost], 3);
    // 東側は止まり場より高い面、西側は低い面
    settleCrowFlock(flock, roost, (x) => (x > 0 ? 1.4 : 0.5));
    const out = pose();
    for (const bird of flock.birds) {
      crowBirdPose(flock, bird, roost, 0, out);
      expect(out.z).toBeCloseTo(bird.ox > 0 ? 1.4 : 1, 9);
      expect(out.groundZ).toBeCloseTo(bird.ox > 0 ? 1.4 : 0.8, 9);
    }
  });

  it('描画は止まる面の関数を受け取ると各羽をその高さに置き、再出現した止まり場でも求め直す', () => {
    const roosts: CrowRoost[] = [
      { x: 0, y: 0, z: 1, groundZ: 1 },
      { x: 300, y: 0, z: 1, groundZ: 1 },
    ];
    const r = new CrowFlockRenderer(roosts, 5, (x) => (x > 150 ? 7 : 4));
    const nobody: CrowActorSource = {
      /**
       * 誰もいない
       * @returns 常に false
       */
      findNearest: () => false,
    };
    r.update(0.1, nobody);
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    /**
     * 描いた鳥の高さ（Three.js Y）の一覧
     * @returns 高さ
     */
    const heights = (): number[] =>
      Array.from({ length: r.birdMesh.count }, (_, i) => {
        r.birdMesh.getMatrixAt(i, m);
        return p.setFromMatrixPosition(m).y;
      });
    for (const flock of r.flocks) expect(flock.state).toBe('perched');
    const expected = r.flocks.flatMap((f) => f.birds.map(() => (r.roosts[f.roost].x > 150 ? 7 : 4)));
    expect(heights()).toEqual(expected);
    // 群れを別の止まり場へ移すと求め直す
    for (const f of r.flocks) f.roost = 1 - f.roost;
    r.update(0.1, nobody);
    const moved = r.flocks.flatMap((f) => f.birds.map(() => (r.roosts[f.roost].x > 150 ? 7 : 4)));
    expect(heights()).toEqual(moved);
    r.dispose();
  });
});
