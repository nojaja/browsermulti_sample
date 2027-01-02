import { describe, expect, it } from 'vitest';
import { getCachedRoadLayout, type RoadLayout, resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import type { MapEdge, MapNode, RoadProfileId } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 中心から伸びる枝（向き・長さ・エッジの上書き） */
interface Ray {
  deg: number;
  length?: number;
  profile?: RoadProfileId;
  extra?: Partial<MapEdge>;
  /** 中心がエッジの終点側か */
  inward?: boolean;
}

/**
 * 原点から枝を伸ばした道路グラフ（エッジ ID は順に e0, e1, …）
 * @param rays 枝
 * @param center 中心ノードの上書き
 * @returns ノードとエッジ
 */
function star(rays: Ray[], center: Partial<MapNode> = {}): { nodes: MapNode[]; edges: MapEdge[] } {
  const hub = gnode('c', 0, 0, center);
  const tips = rays.map(({ deg, length = 100 }, i) => {
    const rad = (deg * Math.PI) / 180;
    return gnode(`a${i}`, Math.cos(rad) * length, Math.sin(rad) * length);
  });
  const edges = rays.map(({ profile = 'R2_4L', extra, inward }, i) => {
    const [from, to] = inward ? [`a${i}`, hub.id] : [hub.id, `a${i}`];
    return gedge(`e${i}`, from, to, { roadProfile: profile, ...extra });
  });
  return { nodes: [hub, ...tips], edges };
}

/**
 * 枝を伸ばした道路のレイアウト
 * @param rays 枝
 * @param center 中心ノードの上書き
 * @returns レイアウト
 */
function layoutOf(rays: Ray[], center: Partial<MapNode> = {}): RoadLayout {
  const { nodes, edges } = star(rays, center);
  return resolveRoadLayout(nodes, edges);
}

/**
 * 中心ノードの枝をエッジ ID で引く
 * @param layout レイアウト
 * @param edgeId エッジ ID
 * @param nodeId ノード ID
 * @returns 枝
 */
function armOf(layout: RoadLayout, edgeId: string, nodeId = 'c') {
  const arm = layout.nodes.get(nodeId)?.arms.find((a) => a.edgeId === edgeId);
  if (!arm) throw new Error(`枝がない: ${edgeId}`);
  return arm;
}

/**
 * 曲げた枝の ID と、曲げた後の向き（0〜360°）
 * @param layout レイアウト
 * @param nodeId ノード ID
 * @returns 枝ごとの向き
 */
function bentAngles(layout: RoadLayout, nodeId = 'c'): Record<string, number> {
  const bent = (layout.nodes.get(nodeId)?.arms ?? []).filter((a) => a.bent);
  return Object.fromEntries(bent.map((a) => [a.edgeId, Math.round((a.angle * 180) / Math.PI + 360) % 360]));
}

/**
 * 小数第 3 位へ丸めた写し（スナップショット用。−0 は 0 にそろえる）
 * @param value 値
 * @returns 丸めた値
 */
function rounded(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (_key, v: unknown) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 + 0 : v)),
  );
}

describe('浅角度の枝の曲げ', () => {
  it.each<{ name: string; rays: Ray[]; bent: Record<string, number> }>([
    {
      name: '車線数の少ない枝を、相手から 90° の向きへ曲げる',
      rays: [{ deg: 180 }, { deg: 0 }, { deg: 30, profile: 'R1_2L' }],
      bent: { e2: 90 },
    },
    {
      name: '車線数が少なければ、直進する枝でも曲げる',
      rays: [{ deg: 180 }, { deg: 0, profile: 'R1_1L' }, { deg: 30, profile: 'R1_2L' }],
      bent: { e1: 300 },
    },
    {
      name: '車線数が同じなら、直進する枝でも車道の狭い方を曲げる',
      rays: [{ deg: 180 }, { deg: 0 }, { deg: 30, profile: 'R3_4L_MED' }],
      bent: { e1: 300 },
    },
    {
      name: '車道幅も同じなら、直進しない枝を曲げる',
      rays: [{ deg: 180 }, { deg: 30 }, { deg: 0 }],
      bent: { e1: 90 },
    },
    {
      name: '反対向きから 19° のずれは直進とみなす',
      rays: [{ deg: 161 }, { deg: 30 }, { deg: 0 }],
      bent: { e1: 90 },
    },
    {
      name: '反対向きから 21° ずれると直進とみなさず、ID の大きい方を曲げる',
      rays: [{ deg: 159 }, { deg: 30 }, { deg: 0 }],
      bent: { e2: 300 },
    },
    {
      name: 'どちらも直進しなければ ID の大きい方を曲げ、反対側と近ければ二等分の向きにする',
      rays: [{ deg: 0 }, { deg: 30 }, { deg: 140 }],
      bent: { e1: 70 },
    },
    {
      name: '時計回り側の枝も、反対側と近ければ二等分の向きにする',
      rays: [{ deg: 30 }, { deg: 0 }, { deg: 250 }],
      bent: { e1: 320 },
    },
    {
      name: '二等分しても両側と 60° 取れなければ曲げない',
      rays: [{ deg: 0 }, { deg: 30 }, { deg: 100 }],
      bent: {},
    },
    {
      name: '最初の組を曲げられなくても、次の浅い組は曲げる',
      rays: [{ deg: 0 }, { deg: 30 }, { deg: 100 }, { deg: 200 }, { deg: 230 }],
      bent: { e4: 290 },
    },
    {
      name: '浅い組が 2 つあれば、どちらも曲げる',
      rays: [{ deg: 0 }, { deg: 30 }, { deg: 180 }, { deg: 210 }],
      bent: { e1: 90, e3: 270 },
    },
    {
      name: '59.4° は曲げる',
      rays: [{ deg: 180 }, { deg: 0 }, { deg: 59.4 }],
      bent: { e2: 90 },
    },
    { name: '59.6° は座標の丸めとみなして曲げない', rays: [{ deg: 180 }, { deg: 0 }, { deg: 59.6 }], bent: {} },
    { name: '枝が 2 本なら曲げない', rays: [{ deg: 0 }, { deg: 30 }], bent: {} },
    {
      name: '長さ 40m の枝は曲げる',
      rays: [{ deg: 180 }, { deg: 0, length: 40, profile: 'R1_2L' }, { deg: 30 }],
      bent: { e1: 300 },
    },
    {
      name: '長さ 40m 未満の枝は曲げない',
      rays: [{ deg: 180 }, { deg: 0, length: 39.9, profile: 'R1_2L' }, { deg: 30 }],
      bent: {},
    },
    {
      name: '中心がエッジの終点側でも同じ向きへ曲げる',
      rays: [{ deg: 180 }, { deg: 0 }, { deg: 30, profile: 'R1_2L', inward: true }],
      bent: { e2: 90 },
    },
  ])('$name', ({ rays, bent }) => {
    const layout = layoutOf(rays);
    expect(bentAngles(layout)).toEqual(bent);
    const warned = layout.warnings.filter((w) => w.code === 'SHALLOW_ARM_BENT').map((w) => w.edgeId);
    expect(warned.sort()).toEqual(Object.keys(bent).sort());
  });

  it('経由点では枝が 3 本あっても曲げない', () => {
    const { nodes, edges } = star([{ deg: 180 }, { deg: 0 }, { deg: 30 }], { id: 'c_wp_1' });
    const layout = resolveRoadLayout(nodes, edges);
    expect(layout.nodes.get('c_wp_1')?.arms).toHaveLength(3);
    expect(bentAngles(layout, 'c_wp_1')).toEqual({});
  });

  it.each<{ name: string; rays: Ray[] }>([
    { name: '長い枝', rays: [{ deg: 180 }, { deg: 0 }, { deg: 30, length: 200 }] },
    { name: '40m の枝', rays: [{ deg: 180 }, { deg: 0, length: 40, profile: 'R1_2L' }, { deg: 30 }] },
    { name: 'ごく浅い枝', rays: [{ deg: 180 }, { deg: 0 }, { deg: 5, length: 300, profile: 'R4_6L_MED' }] },
    {
      name: '終点側から曲げる広い歩道の枝',
      rays: [
        { deg: 180 },
        { deg: 0, extra: { sidewalkLeft: 'S2_BOULEVARD' } },
        { deg: 45, length: 150, inward: true, extra: { sidewalkRight: 'S4_ARCADE' } },
      ],
    },
  ])('曲げた中心線の形: $name', ({ rays }) => {
    const layout = layoutOf(rays);
    const lines = [...layout.edges.values()].filter((e) => armOf(layout, e.edgeId).bent).map((e) => e.centerline);
    expect(lines).toHaveLength(1);
    expect(rounded(lines)).toMatchSnapshot();
  });
});

describe('口元までの距離', () => {
  it.each<{ name: string; rays: Ray[]; center?: Partial<MapNode>; trims: number[] }>([
    // 相手の車道半幅 6.5 + 縁石の丸み 5
    { name: '直角なら相手の半幅と縁石の丸み', rays: [{ deg: 0 }, { deg: 90 }], trims: [11.5, 11.5] },
    {
      name: '幅の違う枝どうしは、それぞれ相手の半幅で決まる',
      rays: [
        { deg: 0, profile: 'R1_2L' },
        { deg: 90, profile: 'R4_6L_MED' },
      ],
      trims: [16.25, 8.25],
    },
    { name: '一直線なら最小の 2m', rays: [{ deg: 0 }, { deg: 180 }], trims: [2, 2] },
    { name: '交差点なしの一直線は 0', rays: [{ deg: 0 }, { deg: 180 }], center: { override: 'none' }, trims: [0, 0] },
    { name: '行き止まりは 0', rays: [{ deg: 0 }], trims: [0] },
    { name: '短い枝は長さの 45% まで', rays: [{ deg: 0, length: 20 }, { deg: 90 }], trims: [9, 11.5] },
    {
      name: '鋭く交わる広い道路でも 35m まで',
      rays: [
        { deg: 0, profile: 'R4_6L_MED', length: 200 },
        { deg: 30, profile: 'R4_6L_MED', length: 200 },
      ],
      trims: [35, 35],
    },
  ])('$name', ({ rays, center, trims }) => {
    const layout = layoutOf(rays, center);
    trims.forEach((trim, i) => {
      const arm = armOf(layout, `e${i}`);
      expect(arm.trim).toBeCloseTo(trim, 9);
      expect(layout.edges.get(`e${i}`)?.trimStart).toBe(arm.trim);
      expect(Math.hypot(...arm.mouth)).toBeCloseTo(trim, 9);
    });
  });

  it('70° で交わり歩道が広いと、歩道の外縁どうしが離れる距離になる', () => {
    const wide = { sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S2_BOULEVARD' } as const;
    const layout = layoutOf([
      { deg: 0, extra: wide },
      { deg: 70, extra: wide },
    ]);
    const rad = (70 * Math.PI) / 180;
    const expected = (11 + 11 * Math.cos(rad)) / Math.sin(rad) + 0.5;
    expect(armOf(layout, 'e0').trim).toBeCloseTo(expected, 9);
    expect(armOf(layout, 'e1').trim).toBeCloseTo(expected, 9);
  });

  it('中心がエッジの終点側なら、終点側の距離と左右を入れ替えた歩道幅になる', () => {
    const extra: Partial<MapEdge> = { sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S5_WATERFRONT' };
    const layout = layoutOf([
      { deg: 0, inward: true, extra },
      { deg: 90, extra },
    ]);
    expect(layout.edges.get('e0')).toMatchObject({ trimStart: 0, trimEnd: armOf(layout, 'e0').trim });
    expect(armOf(layout, 'e0')).toMatchObject({ end: 'to', sidewalkPlus: 3, sidewalkMinus: 4.5 });
    expect(armOf(layout, 'e1')).toMatchObject({ end: 'from', sidewalkPlus: 4.5, sidewalkMinus: 3 });
  });
});

describe('交差点の舗装と隅の歩道の形', () => {
  it.each<{ name: string; rays: Ray[]; center?: Partial<MapNode> }>([
    {
      name: '幅と歩道の違う十字路',
      rays: [
        { deg: 0, extra: { sidewalkLeft: 'S2_BOULEVARD' } },
        { deg: 80, profile: 'R1_2L' },
        { deg: 180, profile: 'R4_6L_MED', extra: { sidewalkRight: 'S4_ARCADE' } },
        { deg: 270, profile: 'R1_1L' },
      ],
    },
    { name: '直角の曲がり角', rays: [{ deg: 0 }, { deg: 90 }] },
    { name: '鋭い曲がり角', rays: [{ deg: 10 }, { deg: 50, profile: 'R1_2L' }] },
    { name: '緩い曲がり角', rays: [{ deg: 0 }, { deg: 165 }] },
    { name: '一直線', rays: [{ deg: 0 }, { deg: 180 }] },
    { name: '交差点なしの曲がり角', rays: [{ deg: 0 }, { deg: 120 }], center: { override: 'none' } },
    { name: '短い枝の丁字路', rays: [{ deg: 0, length: 12 }, { deg: 90, length: 15 }, { deg: 180 }] },
  ])('$name', ({ rays, center }) => {
    const hub = layoutOf(rays, center).nodes.get('c');
    expect(hub?.sidewalkCorners).toHaveLength(rays.length);
    expect(rounded({ kind: hub?.kind, road: hub?.carriageway, corners: hub?.sidewalkCorners })).toMatchSnapshot();
  });
});

describe('対象外のエッジと警告', () => {
  it('自己ループは警告し、端のノードが無い・0.5m 未満のエッジは黙って除く', () => {
    const nodes = [gnode('a', 10, 20), gnode('b', 60, 20), gnode('near', 10.4, 20), gnode('half', 10, 20.5)];
    const edges = [
      gedge('loop', 'a', 'a'),
      gedge('noFrom', 'x', 'a'),
      gedge('noTo', 'a', 'x'),
      gedge('tiny', 'a', 'near'),
      gedge('half', 'a', 'half'),
      gedge('ok', 'a', 'b'),
    ];
    const layout = resolveRoadLayout(nodes, edges);
    expect([...layout.edges.keys()]).toEqual(['half', 'ok']);
    expect([...layout.nodes.keys()]).toEqual(['a', 'b', 'half']);
    expect(layout.warnings).toEqual([{ code: 'SELF_LOOP_EDGE', edgeId: 'loop', x: 10, y: 20 }]);
  });

  it.each([
    { name: '29° は鋭角', degs: [0, 29], codes: ['ACUTE_INTERSECTION'] },
    { name: '31° は鋭角ではない', degs: [0, 31], codes: [] },
    { name: '0° をまたぐ組も調べる', degs: [170, -170], codes: ['ACUTE_INTERSECTION'] },
    { name: '枝が 1 本なら調べない', degs: [0], codes: [] },
  ])('$name', ({ degs, codes }) => {
    const layout = layoutOf(degs.map((deg) => ({ deg })));
    expect(layout.warnings.map((w) => w.code)).toEqual(codes);
    expect(layout.warnings.every((w) => w.nodeId === 'c' && w.x === 0 && w.y === 0)).toBe(true);
  });

  it('線路だけの分岐は切り詰めも曲げも舗装もせず、道路が 1 本でも交われば交差点として扱う', () => {
    const rail = { kind: 'rail' } as const;
    const rails = [180, 0, 20].map((deg): Ray => ({ deg, extra: rail }));
    const only = layoutOf(rails);
    expect(only.warnings).toEqual([]);
    expect(only.nodes.get('c')).toMatchObject({ kind: 'none', carriageway: [], sidewalkCorners: [] });
    expect(only.nodes.get('a0')?.kind).toBe('none');
    for (const arm of only.nodes.get('c')?.arms ?? []) {
      expect(arm).toMatchObject({ trim: 0, mouth: [0, 0], bent: false });
      expect(Math.atan2(arm.dir[1], arm.dir[0])).toBeCloseTo(arm.angle, 9);
    }
    const mixed = layoutOf([...rails, { deg: 90 }]);
    expect(mixed.nodes.get('c')?.kind).toBe('junction');
    expect(mixed.nodes.get('c')?.sidewalkCorners).toHaveLength(4);
  });
});

describe('レイアウトの再利用', () => {
  it('同じ配列の組なら同じ結果を返し、どちらかの配列が変われば作り直す', () => {
    const { nodes, edges } = star([{ deg: 0 }, { deg: 90 }]);
    const first = getCachedRoadLayout(nodes, edges);
    expect(getCachedRoadLayout(nodes, edges)).toBe(first);
    const moved = nodes.map((n) => ({ ...n, x: n.x + 5 }));
    const second = getCachedRoadLayout(moved, edges);
    expect(armOf(second, 'e0').mouth[0]).toBeCloseTo(16.5, 9);
    expect(getCachedRoadLayout(moved, [...edges])).not.toBe(second);
  });
});
