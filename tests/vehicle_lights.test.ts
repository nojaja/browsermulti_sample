import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildVehicleLights,
  classifyLightColor,
  readSpriteSources,
  resolveSpriteConfig,
} from '../scripts/lib/sprite_source.mjs';
import {
  type Canvas,
  composeFourViewSheet,
  createCanvas,
  fillRect,
  writePng,
} from '../scripts/lib/sprite_stack_pipeline.mjs';
import { RENDER_LAYERS } from '../src/engine/LightingShadowSystem';
import { SpriteStackRenderer } from '../src/engine/SpriteStackRenderer';
import {
  computeSirenFlare,
  computeSirenState,
  resolveVehicleLightLayout,
  SIREN_OFF_COLOR,
  SIREN_ON_COLOR,
  type VehicleLights,
} from '../src/engine/VehicleLights';
import { WorldState } from '../src/game/WorldState';

type Rgba = [number, number, number, number];
const BODY: Rgba = [200, 200, 210, 255];
const HEAD: Rgba = [255, 255, 0, 255];
const TAIL: Rgba = [255, 0, 0, 255];
const SIREN: Rgba = [0, 0, 255, 255];
const BEACON: Rgba = [255, 0, 255, 255];

/** 箱型車両の寸法 [px]（幅 10・全長 20・高さ 8） */
const W = 10;
const L = 20;
const H = 8;

/**
 * 指定サイズのビュー（塗り色を省略すると透明）
 * @param w - 幅
 * @param h - 高さ
 * @param rgba - 塗り色
 * @returns ビュー
 */
function view(w: number, h: number, rgba?: Rgba): Canvas {
  const c = createCanvas(w, h);
  if (rgba) fillRect(c, 0, 0, w, h, rgba);
  return c;
}

/**
 * 箱型車両の 4面図
 * @returns シート
 */
function boxSheet(): Canvas {
  return composeFourViewSheet({
    top: view(W, L, BODY),
    side: view(L, H, BODY),
    front: view(W, H, BODY),
    back: view(W, H, BODY),
  });
}

/**
 * 4面図と同じ配置のマスク（各ビューへ塗る矩形を指定）
 * @param paint - ビュー名ごとの [x, y, w, h, 色]
 * @returns マスクシート
 */
function maskSheet(
  paint: Partial<Record<'top' | 'side' | 'front' | 'back', Array<[number, number, number, number, Rgba]>>>,
): Canvas {
  const views = { top: view(W, L), side: view(L, H), front: view(W, H), back: view(W, H) };
  for (const [name, rects] of Object.entries(paint)) {
    for (const [x, y, w, h, c] of rects ?? []) fillRect(views[name as keyof typeof views], x, y, w, h, c);
  }
  // composeFourViewSheet はセル中央へ置くため、4面図と同じビュー寸法なら同じ位置に並ぶ
  return composeFourViewSheet(views);
}

const cook = resolveSpriteConfig('vehicles', undefined);

/** 屋根の上に回転灯バーが載った車両（車体の高さ 6、バーは x 3〜6・y 8〜11・z 6〜7） */
const BAR = { x0: 3, x1: 7, y0: 8, y1: 12, z0: 6, z1: 8 };

/**
 * ボクセルから 4面図を作る（各ビューは占有の投影）
 * @param solid - 占有判定 (x: 0 が右側面, y: L-1 が前方, z: 0 が接地)
 * @returns シート
 */
function sheetFromVoxels(solid: (x: number, y: number, z: number) => boolean): Canvas {
  const top = view(W, L);
  const side = view(L, H);
  const front = view(W, H);
  const back = view(W, H);
  for (let z = 0; z < H; z++) {
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < W; x++) {
        if (!solid(x, y, z)) continue;
        fillRect(top, x, y, 1, 1, BODY);
        fillRect(side, L - 1 - y, H - 1 - z, 1, 1, BODY);
        fillRect(front, x, H - 1 - z, 1, 1, BODY);
        fillRect(back, W - 1 - x, H - 1 - z, 1, 1, BODY);
      }
    }
  }
  return composeFourViewSheet({ top, side, front, back });
}

/**
 * 回転灯バー付きの車両
 * @returns シート
 */
function barSheet(): Canvas {
  return sheetFromVoxels(
    (x, y, z) => z < BAR.z0 || (x >= BAR.x0 && x < BAR.x1 && y >= BAR.y0 && y < BAR.y1 && z < BAR.z1),
  );
}

describe('灯火マスク画像 (<id>_lights.png) の色分け', () => {
  it('黄 = ヘッドライト、赤 = テールライト、青 = 回転灯 (点滅)、マゼンタ = 回転灯 (回転)、それ以外・半透明は対象外', () => {
    expect(classifyLightColor(HEAD)).toBe('head');
    expect(classifyLightColor(TAIL)).toBe('tail');
    expect(classifyLightColor(SIREN)).toBe('sirenFlash');
    expect(classifyLightColor(BEACON)).toBe('sirenRotate');
    expect(classifyLightColor([255, 255, 255, 255])).toBeNull();
    expect(classifyLightColor([255, 0, 0, 60])).toBeNull();
  });
});

describe('4面図 + 灯火マスクから灯火の範囲 (中心と大きさ。描画枠に対する割合) を求める', () => {
  it('正面図に塗った点は車体の前面、背面図 (後ろから見た絵) は後面に、塗った大きさで置く', () => {
    const mask = maskSheet({ front: [[2, 4, 1, 1, HEAD]], back: [[2, 4, 1, 1, TAIL]] });
    const lights = buildVehicleLights(boxSheet(), cook, mask);
    // 正面図 x=2 は車体の右側 (上面図の左 = 右側面)、行 4 は下から 4 層目 (z=3)
    expect(lights.head).toHaveLength(1);
    expect(lights.head[0].forward).toBeCloseTo(0.5 - 0.5 / L, 6);
    expect(lights.head[0].right).toBeCloseTo(0.5 - 2.5 / W, 6);
    expect(lights.head[0].up).toBeCloseTo(3.5 / H, 6);
    expect(lights.head[0].width).toBeCloseTo(1 / W, 6);
    expect(lights.head[0].height).toBeCloseTo(1 / H, 6);
    // 背面図は後ろから見た絵なので左右が反転する
    expect(lights.tail).toHaveLength(1);
    expect(lights.tail[0].forward).toBeCloseTo(-0.5 + 0.5 / L, 6);
    expect(lights.tail[0].right).toBeCloseTo(0.5 - 7.5 / W, 6);
  });

  it('上面図だけに塗った回転灯は、描かれた灯の範囲 (周りの屋根から灯の上面まで) に置き、屋根の上に浮かせない', () => {
    const mask = maskSheet({ top: [[BAR.x0, BAR.y0, BAR.x1 - BAR.x0, BAR.y1 - BAR.y0, SIREN]] });
    const [siren] = buildVehicleLights(barSheet(), cook, mask).siren;
    expect(siren.forward).toBeCloseTo((BAR.y0 + BAR.y1) / 2 / L - 0.5, 6);
    expect(siren.right).toBeCloseTo(0.5 - (BAR.x0 + BAR.x1) / 2 / W, 6);
    expect(siren.length).toBeCloseTo((BAR.y1 - BAR.y0) / L, 6);
    expect(siren.width).toBeCloseTo((BAR.x1 - BAR.x0) / W, 6);
    expect(siren.up).toBeCloseTo((BAR.z0 + BAR.z1) / 2 / H, 6);
    expect(siren.height).toBeCloseTo((BAR.z1 - BAR.z0) / H, 6);
    expect(siren.pattern).toBe('flash');
  });

  it('上面図と側面図の両方に塗った回転灯も、同じ灯の範囲になる', () => {
    const top: [number, number, number, number, Rgba] = [BAR.x0, BAR.y0, BAR.x1 - BAR.x0, BAR.y1 - BAR.y0, SIREN];
    const side: [number, number, number, number, Rgba] = [
      L - BAR.y1,
      H - BAR.z1,
      BAR.y1 - BAR.y0,
      BAR.z1 - BAR.z0,
      SIREN,
    ];
    const lights = buildVehicleLights(barSheet(), cook, maskSheet({ top: [top], side: [side] }));
    expect(lights.siren).toHaveLength(1);
    expect(lights.siren[0].up).toBeCloseTo((BAR.z0 + BAR.z1) / 2 / H, 6);
    expect(lights.siren[0].height).toBeCloseTo((BAR.z1 - BAR.z0) / H, 6);
    expect(lights.siren[0].width).toBeCloseTo((BAR.x1 - BAR.x0) / W, 6);
  });

  it('マゼンタで塗った回転灯は回転タイプ、青は点滅タイプ', () => {
    const mask = maskSheet({
      top: [
        [1, 2, 2, 2, SIREN],
        [6, 2, 2, 2, BEACON],
      ],
    });
    const sirens = buildVehicleLights(boxSheet(), cook, mask).siren;
    expect(sirens.map((s) => s.pattern).sort()).toEqual(['flash', 'rotate']);
  });

  it('つながった塗りは 1 灯にまとめ、離れた塗りは別の灯にする', () => {
    const mask = maskSheet({
      front: [
        [1, 4, 2, 2, HEAD],
        [7, 4, 2, 2, HEAD],
      ],
    });
    const lights = buildVehicleLights(boxSheet(), cook, mask);
    expect(lights.head).toHaveLength(2);
    const rights = lights.head.map((a) => a.right).sort((a, b) => a - b);
    expect(rights[0]).toBeCloseTo(0.5 - 8 / W, 6);
    expect(rights[1]).toBeCloseTo(0.5 - 2 / W, 6);
  });

  it('マスクが無い (または種類の塗りが無い) ときは立体の前面・後面・屋根から自動で求める', () => {
    const lights = buildVehicleLights(boxSheet(), cook, null);
    expect(lights.head).toHaveLength(2);
    expect(lights.tail).toHaveLength(2);
    for (const a of lights.head) expect(a.forward).toBeGreaterThan(0.45);
    for (const a of lights.tail) expect(a.forward).toBeLessThan(-0.45);
    expect(lights.head[0].right).toBeCloseTo(-lights.head[1].right, 6);
    // 回転灯は屋根の中央に載せる (屋根の上面 z = H から 2 層。点滅タイプ)
    expect(lights.siren).toHaveLength(1);
    expect(lights.siren[0].up).toBeCloseTo((H + 1) / H, 6);
    expect(lights.siren[0].height).toBeCloseTo(2 / H, 6);
    expect(lights.siren[0].pattern).toBe('flash');
    expect(Math.abs(lights.siren[0].right)).toBeLessThan(0.1);
    // 回転灯だけ塗ったマスクでも、前照灯・尾灯は自動
    const sirenOnly = buildVehicleLights(boxSheet(), cook, maskSheet({ top: [[5, 4, 1, 1, SIREN]] }));
    expect(sirenOnly.head).toHaveLength(2);
    expect(sirenOnly.siren[0].forward).toBeCloseTo(4.5 / L - 0.5, 6);
  });

  it('描画枠 (frame) がある場合は枠に対する割合で返す', () => {
    const framed = resolveSpriteConfig('vehicles', {
      sprite: { frame: { sliceW: 20, sliceH: 40, sliceCount: 16, zOffset: 0 } },
    });
    const lights = buildVehicleLights(boxSheet(), framed, maskSheet({ front: [[2, 4, 1, 1, HEAD]] }));
    // 枠の中央に置くので、前面の 1 層 (y = 19) は枠の y = 29〜30 → 中心 29.5/40 - 0.5
    expect(lights.head[0].forward).toBeCloseTo(29.5 / 40 - 0.5, 6);
    expect(lights.head[0].up).toBeCloseTo(3.5 / 16, 6);
  });

  it('マスクの画像サイズが 4面図と違えばエラー', () => {
    expect(() => buildVehicleLights(boxSheet(), cook, createCanvas(4, 4))).toThrow(/lights/);
  });

  it('readSpriteSources は <id>_lights.png を読み込む (無ければ null)', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lights-'));
    const dir = path.join(root, 'vehicles', 'box');
    fs.mkdirSync(dir, { recursive: true });
    writePng(path.join(dir, 'box_4view.png'), boxSheet());
    expect(readSpriteSources(root, ['vehicles'])[0].lightsMask).toBeNull();
    writePng(path.join(dir, 'box_lights.png'), maskSheet({ front: [[2, 4, 1, 1, HEAD]] }));
    expect(readSpriteSources(root, ['vehicles'])[0].lightsMask?.width).toBe(boxSheet().width);
  });
});

describe('生成した atlas メタの灯火位置', () => {
  const assets = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public', 'assets', 'assets_atlas_meta.json'), 'utf8'),
  ).assets as Record<string, { lights?: VehicleLights }>;

  it('全車両に前照灯・尾灯・回転灯の位置がある', () => {
    for (const [key, entry] of Object.entries(assets)) {
      if (!key.startsWith('vehicles/')) continue;
      expect(entry.lights?.head.length, key).toBeGreaterThan(0);
      expect(entry.lights?.tail.length, key).toBeGreaterThan(0);
      expect(entry.lights?.siren.length, key).toBeGreaterThan(0);
    }
  });

  it('電車 (灯火を描かない) 以外の全車両が灯火マスクを持つ', () => {
    const dir = path.join(process.cwd(), 'assets_src', 'vehicles');
    const missing = fs
      .readdirSync(dir)
      .filter((id) => id !== 'train' && !fs.existsSync(path.join(dir, id, `${id}_lights.png`)));
    expect(missing).toEqual([]);
  });

  it.each(['police', 'ambulance'])('%s はマスク画像で回転灯を屋根の上・前照灯を前・尾灯を後ろに定義している', (id) => {
    expect(fs.existsSync(path.join(process.cwd(), 'assets_src', 'vehicles', id, `${id}_lights.png`))).toBe(true);
    const lights = assets[`vehicles/${id}`].lights as VehicleLights;
    expect(lights.siren.some((a) => a.up > 0.85)).toBe(true);
    for (const a of lights.siren) {
      // 屋根の上の回転灯、または前面グリル内の警光灯
      expect(a.up > 0.85 || a.forward > 0.3).toBe(true);
      // 描かれた灯の範囲に置き、立体の上端より上に浮かせない
      expect(a.up + a.height / 2).toBeLessThanOrEqual(1 + 1e-6);
    }
    for (const a of lights.head) expect(a.forward).toBeGreaterThan(0.3);
    for (const a of lights.tail) expect(a.forward).toBeLessThan(-0.3);
  });
});

describe('レンダラーの灯火配置 (atlas メタの灯火位置 × 表示サイズ)', () => {
  const size = { widthMeters: 2, lengthMeters: 4, heightMeters: 1.5 };

  /**
   * ベクトルの各成分の比較（ジオメトリは Float32 のため小数 6 桁まで）
   * @param v - 実際の値
   * @param e - 期待値
   */
  const near = (v: THREE.Vector3, e: [number, number, number]) => {
    for (const [i, c] of v.toArray().entries()) expect(c).toBeCloseTo(e[i], 6);
  };

  it('灯火の中心と大きさを ローカル (+X 前方・+Y 上・+Z 右側) へ表示サイズを掛けて置く', () => {
    const layout = resolveVehicleLightLayout(
      {
        head: [{ forward: 0.5, right: 0.25, up: 0.4, length: 0.05, width: 0.1, height: 0.1 }],
        tail: [{ forward: -0.5, right: -0.25, up: 0.4, length: 0.05, width: 0.1, height: 0.1 }],
        siren: [{ forward: 0, right: 0, up: 0.95, length: 0.1, width: 0.5, height: 0.1, pattern: 'rotate' }],
      },
      size,
      0.12,
    );
    near(layout.head[0].position, [2, 0.12 + 0.6, 0.5]);
    near(layout.tail[0].position, [-2, 0.12 + 0.6, -0.5]);
    near(layout.siren[0].position, [0, 0.12 + 1.425, 0]);
    near(layout.siren[0].size, [0.4, 0.15, 1]);
    expect(layout.siren[0].pattern).toBe('rotate');
  });

  it('メタに灯火位置が無ければ、物理寸法ではなく表示サイズの前面・後面・屋根に置く', () => {
    const layout = resolveVehicleLightLayout(undefined, size, 0);
    expect(layout.head.every((l) => l.position.x === 2)).toBe(true);
    expect(layout.tail.every((l) => l.position.x === -2)).toBe(true);
    expect(layout.siren[0].position.y - layout.siren[0].size.y / 2).toBeCloseTo(1.5, 6);
  });

  it('回転灯は日本式の赤一色: 点滅タイプは明暗を繰り返し、回転タイプは光の帯が回る', () => {
    const flashColors = new Set<number>();
    for (let t = 0; t < 2; t += 0.01) {
      const s = computeSirenState('flash', 0, t, true);
      flashColors.add(s.color);
      expect(s.beamVisible).toBe(s.color === SIREN_ON_COLOR);
    }
    expect([...flashColors].sort()).toEqual([SIREN_OFF_COLOR, SIREN_ON_COLOR].sort());
    const r0 = computeSirenState('rotate', 0, 0, true);
    const r1 = computeSirenState('rotate', 0, 0.1, true);
    expect(r0.color).toBe(SIREN_ON_COLOR);
    expect(r0.beamVisible).toBe(true);
    expect(r1.beamAngle).not.toBeCloseTo(r0.beamAngle, 3);
    // 赤以外 (青など) は使わない。停止中は消灯色・光の帯なし
    for (const c of [SIREN_ON_COLOR, SIREN_OFF_COLOR]) expect(c & 0xff).toBeLessThan(0x40);
    const off = computeSirenState('rotate', 0, 0.3, false);
    expect(off.color).toBe(SIREN_OFF_COLOR);
    expect(off.beamVisible).toBe(false);
  });

  it('パトカーの回転灯・ブレーキランプ・前照灯の光条をメタの灯火の範囲に置く', () => {
    const renderer = new SpriteStackRenderer('night');
    const assets = renderer.assets as unknown as {
      ready: boolean;
      meta: unknown;
      textures: Map<string, THREE.Texture>;
    };
    const lamp = { length: 0.025, width: 0.15, height: 0.1 };
    const lights: VehicleLights = {
      head: [
        { forward: 0.5, right: 0.3, up: 0.3, ...lamp },
        { forward: 0.5, right: -0.3, up: 0.3, ...lamp },
      ],
      tail: [
        { forward: -0.5, right: 0.3, up: 0.4, ...lamp },
        { forward: -0.5, right: -0.3, up: 0.4, ...lamp },
      ],
      siren: [{ forward: -0.1, right: 0, up: 0.96, length: 0.1, width: 0.6, height: 0.08, pattern: 'rotate' }],
    };
    assets.meta = {
      assets: { 'vehicles/police': { path: 'p', category: 'vehicle', sliceW: 20, sliceH: 40, sliceCount: 15, lights } },
    };
    assets.textures.set('vehicles/police', new THREE.DataTexture(new Uint8Array(4), 1, 1));
    assets.ready = true;
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 0,
      timeLimitSec: 0,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    world.spawnVehicle('police', 80, 80, 0);
    renderer.sync(world, 1 / 60, 'none');
    const g = renderer.group.children.find((c) => c.renderOrder === RENDER_LAYERS.VEHICLE.renderOrder) as THREE.Group;
    const y0 = RENDER_LAYERS.VEHICLE.yOffset;
    // 表示サイズは 2.0 × 4.0 × 1.5m
    const sirens = g.userData.sirenLights as THREE.Mesh[];
    expect(sirens).toHaveLength(1);
    near(sirens[0].position, [-0.4, y0 + 1.44, 0]);
    const box = new THREE.Box3().setFromBufferAttribute(
      sirens[0].geometry.getAttribute('position') as THREE.BufferAttribute,
    );
    near(box.getSize(new THREE.Vector3()), [0.4, 0.12, 1.2]);
    // 回転タイプは光の帯 (VFX) を持つ
    expect(sirens[0].userData.beam).toBeInstanceOf(THREE.Object3D);
    const brakes = g.userData.brakeLights as THREE.Mesh[];
    near(brakes[0].position, [-2, y0 + 0.6, 0.6]);
    near(brakes[1].position, [-2, y0 + 0.6, -0.6]);
    // 前照灯の光条は灯ごとに 1 本ずつ、その灯の前から伸ばす
    const cones = g.userData.headlights as THREE.Mesh[];
    expect(cones).toHaveLength(2);
    expect(cones.map((c) => Number(c.position.z.toFixed(6))).sort()).toEqual([-0.6, 0.6]);
    for (const c of cones) {
      expect(c.position.x).toBeGreaterThan(2);
      expect(c.position.y).toBeCloseTo(y0 + 0.45, 6);
    }
  });
});

describe('回転灯 VFX を日本の緊急車両に合わせて派手にする (env_water_grass_and_emergency_vfx_spec §5)', () => {
  it('回転式は毎秒 2.2 回転 (毎分 132 回) で常時点灯 (intensity 1)', () => {
    const a0 = computeSirenState('rotate', 0, 1.0, true);
    const a1 = computeSirenState('rotate', 0, 1.1, true);
    expect((a1.beamAngle - a0.beamAngle) / (2 * Math.PI * 0.1)).toBeCloseTo(2.2, 6);
    expect(a0.intensity).toBe(1);
    expect(computeSirenState('rotate', 0, 1.0, false).intensity).toBe(0);
  });

  it('点滅式は 0.6 秒周期のダブルフラッシュで、2 灯は左右交互に点灯する（同時には点かない）', () => {
    const lit0: number[] = [];
    let both = 0;
    for (let i = 0; i < 600; i++) {
      const t = i / 1000;
      const s0 = computeSirenState('flash', 0, t, true);
      const s1 = computeSirenState('flash', 1, t, true);
      if (s0.intensity > 0 && s1.intensity > 0) both++;
      if (s0.intensity > 0) lit0.push(t);
      expect(s0.intensity === 0 || s0.intensity === 1).toBe(true);
    }
    expect(both).toBe(0);
    // 灯 0 は最初の半周期 (0〜0.3 秒) の中で 2 回に分かれて点灯する
    const bursts = lit0.filter((t, i) => i === 0 || t - lit0[i - 1] > 0.0015);
    expect(bursts).toHaveLength(2);
    expect(Math.max(...lit0)).toBeLessThan(0.3);
    expect(computeSirenState('flash', 0, 0.01, false).intensity).toBe(0);
  });

  it('光束がカメラ側 (南 = +Z) を向くとフレアが最大、横向きで 0', () => {
    // 局所 +X の光束は rotation.y = θ で (cos θ, 0, -sin θ) を向く
    expect(computeSirenFlare(-Math.PI / 2)).toBeCloseTo(1, 6);
    expect(computeSirenFlare(Math.PI / 2)).toBeCloseTo(1, 6);
    expect(computeSirenFlare(0)).toBeCloseTo(0, 6);
    expect(computeSirenFlare(0.4)).toBeLessThan(0.01);
  });

  it('緊急車両に路面照射と横長フレアを付け、作動中だけ赤く光らせる', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 0,
      timeLimitSec: 0,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.vehicles.clear();
    const cop = world.spawnVehicle('police', 80, 80, 0);
    const renderer = new SpriteStackRenderer('night');
    cop.sirenActive = false;
    renderer.sync(world, 1 / 60, 'none');
    const g = renderer.group.children.find((c) => (c.userData.sirenLights as unknown[] | undefined)?.length) as
      | THREE.Group
      | undefined;
    expect(g).toBeDefined();
    const wash = g!.userData.sirenGroundWash as THREE.Mesh;
    expect(wash).toBeInstanceOf(THREE.Mesh);
    expect(wash.visible).toBe(false);
    // 路面照射は半径 8m の赤（1 辺 16m の板に円を焼く）
    expect((wash.geometry as THREE.PlaneGeometry).parameters.width).toBeCloseTo(16, 6);
    expect(((wash.material as THREE.MeshBasicMaterial).color.getHex() >> 16) & 0xff).toBeGreaterThan(0xc0);

    cop.sirenActive = true;
    let maxOpacity = 0;
    for (let i = 0; i < 40; i++) {
      world.elapsedSec = i * 0.025;
      renderer.sync(world, 1 / 60, 'none');
      if (wash.visible) maxOpacity = Math.max(maxOpacity, (wash.material as THREE.MeshBasicMaterial).opacity);
    }
    expect(maxOpacity).toBeGreaterThan(0.2);
    const sirens = g!.userData.sirenLights as THREE.Mesh[];
    for (const s of sirens) {
      const beam = s.userData.beam as THREE.Object3D;
      expect(beam.userData.flare).toBeInstanceOf(THREE.Sprite);
      if (s.userData.pattern === 'rotate') {
        // 光束の板は半径 6m 以上
        const pool = beam.userData.pool as THREE.Mesh;
        expect((pool.geometry as THREE.PlaneGeometry).parameters.width).toBeGreaterThanOrEqual(12);
      }
    }
  });
});
