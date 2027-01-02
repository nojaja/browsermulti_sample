import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { type CrowRoost, type CrowThreat, crowShadowOffset } from '../../../src/domain/vfx/crows';
import { PIGEON_FEATHER_COUNT, PIGEON_FLOCK_MAX, type PigeonPose, pigeonPose } from '../../../src/domain/vfx/pigeons';
import type { BirdActorSource } from '../../../src/game-app/app/CrowActorSource';
import {
  createPigeonTextureData,
  PIGEON_SPRITE_SIZE,
  PIGEON_TEXTURE_CELL,
  PIGEON_TEXTURE_FRAMES,
  PigeonFlockRenderer,
  pigeonPixel,
} from '../../../src/game-app/engine/world/PigeonFlockRenderer';
import { getLiveSun } from '../../../src/map/lighting/SunShadow';
import { RENDER_LAYERS } from '../../../src/shared/LightingShadowSystem';

/** 画素の色（sRGB）→ 記号（. は透明） */
const SYMBOL: Record<string, string> = {
  '138,145,158': 'B',
  '84,90,102': 'H',
  '92,128,110': 'N',
  '40,42,48': '#',
  '70,74,84': 'T',
  '214,218,224': 'F',
  '120,124,132': 'S',
};

/**
 * 1 画素の記号（透明は「.」。透明なのに RGB が 0 でない・半透明・未知の色は「?」）
 * @param data RGBA の画素
 * @param i 画素の先頭の添字
 * @returns 記号
 */
function pixelSymbol(data: Uint8Array, i: number): string {
  const rgb = `${data[i]},${data[i + 1]},${data[i + 2]}`;
  const alpha = data[i + 3];
  if (alpha === 0) return rgb === '0,0,0' ? '.' : '?';
  return alpha === 255 ? (SYMBOL[rgb] ?? '?') : '?';
}

/**
 * テクスチャの 1 コマを記号の行にする
 * @param data RGBA の画素（4 コマ横並び）
 * @param frame コマ
 * @returns 32 行
 */
function frameRows(data: Uint8Array, frame: number): string[] {
  const cell = PIGEON_TEXTURE_CELL;
  const w = cell * PIGEON_TEXTURE_FRAMES;
  const rows: string[] = [];
  for (let y = 0; y < cell; y++) {
    let row = '';
    for (let x = 0; x < cell; x++) row += pixelSymbol(data, (y * w + frame * cell + x) * 4);
    rows.push(row);
  }
  return rows;
}

/**
 * 同じ行を繰り返す
 * @param n 行数
 * @param row 行
 * @returns 行の並び
 */
function rep(n: number, row: string): string[] {
  return Array.from({ length: n }, () => row);
}

/**
 * 期待する 1 コマ（上下の残りは透明）
 * @param top 先頭の透明行数
 * @param art 中身の行
 * @returns 32 行
 */
function expectedRows(top: number, art: string[]): string[] {
  const blank = '.'.repeat(PIGEON_TEXTURE_CELL);
  const rows = [...rep(top, blank), ...art];
  while (rows.length < PIGEON_TEXTURE_CELL) rows.push(blank);
  return rows;
}

/** 体の幅 6 画素の行 */
const BODY6 = '.............BBBBBB.............';

/** 鳥の尾と体の後ろ半分（3 コマ共通の先頭 8 行。画像の上が尾＝ -V。尾の先は黒帯） */
const TAIL_ROWS = [
  '............########............',
  '.............######.............',
  ...rep(2, '.............TTTTTT.............'),
  '..............TTTT..............',
  '..............TBBT..............',
  '..............BBBB..............',
  BODY6,
];

/** 首（緑）と頭（3 コマ共通の末尾 6 行） */
const HEAD_ROWS = [
  '.............BBNNBB.............',
  '..............NNNN..............',
  '..............NHHN..............',
  ...rep(3, '..............HHHH..............'),
];

/** 翼を上げるコマ（翼は長く、2 本線は後ろへ少し流れる） */
const FRAME_UP = expectedRows(4, [
  ...TAIL_ROWS,
  BODY6,
  '.........##############.........',
  '..######BBBBBB####BBBBBB######..',
  'BBBBBBB##################BBBBBBB',
  '.BBBBBBBBBBBBBBBBBBBBBBBBBBBBBB.',
  '....BBBBBBBBBBBBBBBBBBBBBBBB....',
  '.......BBBBBBBBBBBBBBBBBB.......',
  '...........BBBBBBBBBB...........',
  ...HEAD_ROWS,
]);

/** 翼を下げるコマ（翼は短く、2 本線は大きく後ろへ流れる） */
const FRAME_DOWN = expectedRows(4, [
  ...TAIL_ROWS,
  BODY6,
  '.....#####B##########B#####.....',
  '.....BBBB#####B##B#####BBBB.....',
  '......BBBBBBB######BBBBBBB......',
  '........BBBBBBBBBBBBBBBB........',
  '..........BBBBBBBBBBBB..........',
  '...........BBBBBBBBBB...........',
  BODY6,
  ...HEAD_ROWS,
]);

/** 翼をたたむコマ（体の上に 2 本線） */
const FRAME_FOLDED = expectedRows(4, [
  ...TAIL_ROWS,
  '.............#BBBB#.............',
  ...rep(2, '.............##BB##.............'),
  ...rep(2, '............BBBBBBBB............'),
  ...rep(3, BODY6),
  ...HEAD_ROWS,
]);

/** 羽根のコマ（細長い羽根の中央 2 列が軸） */
const FEATHER_TIP = '...............SS...............';
const FEATHER_NARROW = '..............FSSF..............';
const FEATHER_MID = '.............FFSSFF.............';
const FRAME_FEATHER = expectedRows(3, [
  FEATHER_TIP,
  ...rep(3, FEATHER_NARROW),
  ...rep(8, FEATHER_MID),
  ...rep(2, '............FFFSSFFF............'),
  ...rep(8, FEATHER_MID),
  ...rep(3, FEATHER_NARROW),
  FEATHER_TIP,
]);

const CANDS: CrowRoost[] = [
  { x: 0, y: 0, z: 1, groundZ: 1 },
  { x: 100, y: 0, z: 1, groundZ: 1 },
  { x: 0, y: 100, z: 30, groundZ: 1 },
];

/**
 * 探索元（脅威なし）
 * @param covers 車両が轢くか
 * @returns 探索元と refresh の呼び出し回数
 */
function source(covers = false): BirdActorSource & { refreshes: number } {
  const s = {
    refreshes: 0,
    /** 呼び出し回数を数える */
    refresh: () => {
      s.refreshes++;
    },
    /**
     * 脅威は無い
     * @returns false
     */
    findNearest: () => false,
    /**
     * 轢く車両があるか
     * @returns 指定の値
     */
    vehicleCovers: () => covers,
  };
  return s;
}

/**
 * インスタンスの行列を位置・向き・大きさに分ける
 * @param mesh 対象
 * @param i 番号
 * @returns 位置・Y 回転・大きさ
 */
function instanceAt(mesh: THREE.InstancedMesh, i: number): { pos: THREE.Vector3; rotY: number; scale: THREE.Vector3 } {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  const pos = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  m.decompose(pos, q, scale);
  // Y 回転 θ でローカル +X は (cosθ, 0, -sinθ) を向く（Euler は ±π/2 を超えると X・Z 側へ畳まれるので使わない）
  const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  return { pos, rotY: Math.atan2(-ax.z, ax.x), scale };
}

/**
 * コマの属性
 * @param mesh 対象
 * @returns aFrame
 */
function frameAttr(mesh: THREE.InstancedMesh): THREE.InstancedBufferAttribute {
  return mesh.geometry.getAttribute('aFrame') as THREE.InstancedBufferAttribute;
}

/**
 * 描かれている鳥（生きている鳥）の姿勢を、指定時刻でドメインから求める
 * @param r 描画
 * @param time 経過時間
 * @returns 描かれる順の姿勢
 */
function expectedPoses(r: PigeonFlockRenderer, time: number): PigeonPose[] {
  const out: PigeonPose[] = [];
  for (const f of r.flocks) {
    if (f.state === 'away') continue;
    for (const b of f.birds) {
      const p = { x: 0, y: 0, z: 0, heading: 0, flying: false, frame: 2, heightAboveGround: 0, groundZ: 0 };
      if (pigeonPose(b, time, p)) out.push(p);
    }
  }
  return out;
}

/**
 * 角度の差（-π..π）
 * @param a 角度
 * @param b 角度
 * @returns 差
 */
function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

describe('ハトのテクスチャ（§9.5）', () => {
  // テクスチャは各テストの中で作る（describe 直下で作ると収集時の実行になり、mutator がテストごとの到達として
  // 記録できず、このテストが変異の検出に使われない）
  it('4 コマ横並びの 128×32 RGBA', () => {
    expect(createPigeonTextureData()).toHaveLength(
      PIGEON_TEXTURE_CELL * PIGEON_TEXTURE_FRAMES * PIGEON_TEXTURE_CELL * 4,
    );
  });

  it('翼を上げるコマ: 体の幅いっぱいに広げた翼と 2 本の黒線、尾の先の黒帯、緑の首と頭', () => {
    expect(frameRows(createPigeonTextureData(), 0)).toEqual(FRAME_UP);
  });

  it('翼を下げるコマ: 短い翼と大きく後ろへ流れる 2 本線', () => {
    expect(frameRows(createPigeonTextureData(), 1)).toEqual(FRAME_DOWN);
  });

  it('翼をたたむコマ（地上）: 翼は無く、体の上に 2 本線', () => {
    expect(frameRows(createPigeonTextureData(), 2)).toEqual(FRAME_FOLDED);
  });

  it('羽根のコマ: 細長い羽根の中央に軸', () => {
    expect(frameRows(createPigeonTextureData(), 3)).toEqual(FRAME_FEATHER);
  });
});

describe('ハトのテクスチャの形の境界（画素の中心に乗らない境目も含めて決める）', () => {
  /**
   * 画素の記号
   * @param u 左右
   * @param v 前後
   * @param frame コマ
   * @returns 記号（透明は「.」）
   */
  function at(u: number, v: number, frame: number): string {
    const c = pigeonPixel(u, v, frame);
    return c ? (SYMBOL[c.slice(0, 3).join(',')] ?? '?') : '.';
  }

  it('広げた翼は付け根からの長さ（上げ 0.98・下げ 0.68）ちょうどまで、前後の幅も端ちょうどまで含む', () => {
    const upCenter = 0.05 - 0.98 * 0.08;
    expect(at(0.98, upCenter, 0)).toBe('B');
    expect(at(0.99, upCenter, 0)).toBe('.');
    // 翼の先端の前後の幅は 0.05（端ちょうどは翼）
    expect(at(0.98, upCenter + 0.05, 0)).toBe('B');
    expect(at(0.98, upCenter - 0.05, 0)).toBe('#'); // 後ろ端は黒線の上
    expect(at(0.98, upCenter + 0.06, 0)).toBe('.');
    expect(at(0.68, 0.05 - 0.68 * 0.25, 1)).toBe('B');
    expect(at(0.69, 0.05 - 0.68 * 0.25, 1)).toBe('.');
  });

  it('翼の黒線は線の中心から 0.035 未満（ちょうどは線の外）', () => {
    const line = -0.02 - 0.5 * 0.08;
    expect(at(0.5, line, 0)).toBe('#');
    expect(at(0.5, line + 0.03, 0)).toBe('#');
    expect(at(0.5, line + 0.035, 0)).toBe('B');
  });

  it('たたんだ翼の線は体の中心線から 0.05 より外だけ', () => {
    expect(at(0.06, -0.05 - 0.06 * 0.25, 2)).toBe('#');
    expect(at(0.05, -0.05 - 0.05 * 0.25, 2)).toBe('B');
  });

  it('尾は v = -0.75 の手前まで、-0.62 より後ろが黒帯。幅は後ろほど広がり、端ちょうどまで含む', () => {
    expect(at(0, -0.75, 2)).toBe('.');
    expect(at(0, -0.74, 2)).toBe('#');
    expect(at(0, -0.63, 2)).toBe('#');
    expect(at(0, -0.62, 2)).toBe('T');
    const v = -0.5;
    const half = 0.1 + (-0.3 - v) * 0.3;
    expect(at(half, v, 2)).toBe('T');
    expect(at(half + 0.01, v, 2)).toBe('.');
  });

  it('羽根の軸は中心線から 0.05 未満', () => {
    expect(at(0.049, 0, 3)).toBe('S');
    expect(at(0.05, 0, 3)).toBe('F');
    expect(at(0.3, 0, 3)).toBe('.');
  });
});

describe('ハトの描画メッシュの構成（§9.5）', () => {
  it('2 メッシュは同じテクスチャ（128×32・ドット絵のまま拡大・sRGB）を共有し、描画器が増えても作り直さない', () => {
    const a = new PigeonFlockRenderer(CANDS, 1);
    const b = new PigeonFlockRenderer(CANDS, 2);
    const mapA = (a.birdMesh.material as THREE.MeshLambertMaterial).map as THREE.DataTexture;
    expect((a.shadowMesh.material as THREE.MeshBasicMaterial).map).toBe(mapA);
    expect((b.birdMesh.material as THREE.MeshLambertMaterial).map).toBe(mapA);
    expect(mapA.image.width).toBe(PIGEON_TEXTURE_CELL * PIGEON_TEXTURE_FRAMES);
    expect(mapA.image.height).toBe(PIGEON_TEXTURE_CELL);
    expect(mapA.image.data).toEqual(createPigeonTextureData());
    expect(mapA.format).toBe(THREE.RGBAFormat);
    expect(mapA.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(mapA.magFilter).toBe(THREE.NearestFilter);
    expect(mapA.minFilter).toBe(THREE.LinearFilter);
    expect(mapA.version).toBeGreaterThan(0);
  });

  it('鳥は両面・切り抜きの Lambert、影は黒の半透明（0.3・深度を書かない・霧なし）', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    const bird = r.birdMesh.material as THREE.MeshLambertMaterial;
    expect(bird).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(bird.alphaTest).toBe(0.5);
    expect(bird.side).toBe(THREE.DoubleSide);
    const shadow = r.shadowMesh.material as THREE.MeshBasicMaterial;
    expect(shadow).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(shadow.color.getHex()).toBe(0x000000);
    expect(shadow.transparent).toBe(true);
    expect(shadow.opacity).toBeCloseTo(0.3, 6);
    expect(shadow.depthWrite).toBe(false);
    expect(shadow.fog).toBe(false);
  });

  it('頂点シェーダへインスタンスごとのコマ（aFrame）で UV を 4 コマのどれかへずらす処理を差し込む', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    for (const [mesh, key] of [
      [r.birdMesh, 'pigeon-bird'],
      [r.shadowMesh, 'pigeon-shadow'],
    ] as const) {
      const mat = mesh.material as THREE.Material;
      expect(mat.customProgramCacheKey()).toBe(key);
      const shader = {
        vertexShader: 'A\n#include <common>\nB\n#include <uv_vertex>\nC',
      } as THREE.WebGLProgramParametersWithUniforms;
      mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
      expect(shader.vertexShader).toBe(
        'A\n#include <common>\nattribute float aFrame;\nB\n#include <uv_vertex>\nvMapUv.x = (vMapUv.x + aFrame) / 4.0;\nC',
      );
    }
  });

  it('板は水平（法線 +Y）で一辺 0.62m、テクスチャの頭（+V）がローカル +X、右（+U）がローカル +Z', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    const geo = r.birdMesh.geometry;
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const normal = geo.getAttribute('normal');
    const half = PIGEON_SPRITE_SIZE / 2;
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeCloseTo(0, 6);
      expect(normal.getY(i)).toBeCloseTo(1, 6);
      expect(pos.getX(i)).toBeCloseTo(uv.getY(i) > 0.5 ? half : -half, 6);
      expect(pos.getZ(i)).toBeCloseTo(uv.getX(i) > 0.5 ? half : -half, 6);
    }
    expect(r.shadowMesh.geometry.getAttribute('position').array).toEqual(pos.array);
  });

  it('インスタンス数は止まり場 × 最大羽数（鳥は羽根の分も）で、コマの属性も同じ数だけ持つ', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    const roosts = r.roosts.length;
    expect(roosts).toBe(2);
    const birdCap = roosts * PIGEON_FLOCK_MAX * (1 + PIGEON_FEATHER_COUNT);
    const shadowCap = roosts * PIGEON_FLOCK_MAX;
    expect(r.birdMesh.instanceMatrix.count).toBe(birdCap);
    expect(r.shadowMesh.instanceMatrix.count).toBe(shadowCap);
    expect(frameAttr(r.birdMesh).count).toBe(birdCap);
    expect(frameAttr(r.shadowMesh).count).toBe(shadowCap);
    expect(frameAttr(r.birdMesh)).not.toBe(frameAttr(r.shadowMesh));
  });

  it('止まり場が無くてもインスタンスは 1 つ確保する', () => {
    const r = new PigeonFlockRenderer([], 1);
    expect(r.birdMesh.instanceMatrix.count).toBe(1);
    expect(r.shadowMesh.instanceMatrix.count).toBe(1);
    expect(frameAttr(r.birdMesh).count).toBe(1);
  });

  it('名前・描画順（鳥は人物、影は影の層）・常に描く設定・毎フレーム書き換える行列で、影を先に追加する', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    expect(r.birdMesh.name).toBe('pigeons');
    expect(r.shadowMesh.name).toBe('pigeonShadows');
    expect(r.birdMesh.renderOrder).toBe(RENDER_LAYERS.PED.renderOrder);
    expect(r.shadowMesh.renderOrder).toBe(RENDER_LAYERS.SHADOW.renderOrder);
    expect(r.group.children).toEqual([r.shadowMesh, r.birdMesh]);
    for (const m of [r.birdMesh, r.shadowMesh]) {
      expect(m.count).toBe(0);
      expect(m.frustumCulled).toBe(false);
      expect(m.userData.noOcclusion).toBe(true);
      expect(m.instanceMatrix.usage).toBe(THREE.DynamicDrawUsage);
    }
  });

  it('作業用の板は作った後に破棄し、dispose で 2 メッシュのジオメトリとマテリアルを破棄する', () => {
    const geoDispose = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
    const matDispose = vi.spyOn(THREE.Material.prototype, 'dispose');
    try {
      const r = new PigeonFlockRenderer(CANDS, 1);
      expect(geoDispose).toHaveBeenCalledTimes(1);
      expect(matDispose).not.toHaveBeenCalled();
      r.dispose();
      expect(geoDispose).toHaveBeenCalledTimes(3);
      expect(matDispose).toHaveBeenCalledTimes(2);
    } finally {
      geoDispose.mockRestore();
      matDispose.mockRestore();
    }
  });
});

describe('ハトの描画の更新（§9.5）', () => {
  it('毎フレーム探索元を 1 回集め直し、鳥の位置・向き・コマをドメインの姿勢どおりに書く（経過時間は積算）', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    const s = source();
    const dts = [0.05, 0.1, 0.07];
    let time = 0;
    for (const dt of dts) {
      r.update(dt, s, true);
      time += dt;
    }
    expect(s.refreshes).toBe(dts.length);
    const poses = expectedPoses(r, time);
    expect(poses.length).toBeGreaterThan(0);
    expect(r.birdMesh.count).toBe(poses.length);
    poses.forEach((p, i) => {
      const { pos, rotY, scale } = instanceAt(r.birdMesh, i);
      expect(pos.x).toBeCloseTo(p.x, 5);
      expect(pos.y).toBeCloseTo(p.z, 5);
      expect(pos.z).toBeCloseTo(p.y, 5);
      expect(angleDiff(rotY, -p.heading)).toBeCloseTo(0, 5);
      expect(scale.x).toBeCloseTo(1, 6);
      expect(frameAttr(r.birdMesh).getX(i)).toBe(2);
    });
    // 首振りで向きは鳥ごとに少しずつ違う（行列が実際に書かれている）
    expect(new Set(poses.map((_, i) => instanceAt(r.birdMesh, i).rotY.toFixed(4))).size).toBeGreaterThan(1);
  });

  it('描く数が 0 のメッシュは非表示、1 以上なら表示し、行列とコマの更新を毎フレーム知らせる', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    /**
     * 行列とコマの属性の更新番号
     * @returns 鳥の行列・鳥のコマ・影の行列・影のコマ
     */
    const versions = () => [
      r.birdMesh.instanceMatrix.version,
      frameAttr(r.birdMesh).version,
      r.shadowMesh.instanceMatrix.version,
      frameAttr(r.shadowMesh).version,
    ];
    const before = versions();
    r.update(0.05, source(), true);
    expect(r.birdMesh.visible).toBe(true);
    expect(r.shadowMesh.count).toBe(0);
    expect(r.shadowMesh.visible).toBe(false);
    expect(versions()).toEqual(before.map((v) => v + 1));
  });

  it('時間外になると飛び去る鳥（コマは羽ばたき）を描き、影を太陽の向きにずらして地面の少し上に描く', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    let time = 0;
    for (let i = 0; i < 4; i++) {
      r.update(0.05, source(), true);
      time += 0.05;
    }
    for (let i = 0; i < 6; i++) {
      r.update(0.05, source(), false);
      time += 0.05;
    }
    const poses = expectedPoses(r, time);
    const flying = poses.filter((p) => p.flying);
    expect(flying.length).toBeGreaterThan(0);
    expect(r.shadowMesh.count).toBe(flying.length);
    expect(r.shadowMesh.visible).toBe(true);
    const off: CrowThreat = { x: 0, y: 0 };
    flying.forEach((p, i) => {
      crowShadowOffset(p.heightAboveGround, off, getLiveSun());
      expect(Math.hypot(off.x, off.y)).toBeGreaterThan(0);
      const { pos, rotY } = instanceAt(r.shadowMesh, i);
      expect(pos.x).toBeCloseTo(p.x + off.x, 5);
      expect(pos.y).toBeCloseTo(p.groundZ + 0.06, 5);
      expect(pos.z).toBeCloseTo(p.y + off.y, 5);
      expect(angleDiff(rotY, -p.heading)).toBeCloseTo(0, 5);
      expect(frameAttr(r.shadowMesh).getX(i)).toBe(p.frame);
      expect(p.frame).toBeLessThan(2);
    });
  });

  it('轢かれた鳥は羽根のコマ（3）を 0.4 倍の大きさで 8 枚ずつ描く', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    r.update(0.05, source(true), true);
    const birds = r.flocks.reduce((n, f) => n + f.birds.length, 0);
    expect(r.birdMesh.count).toBe(birds * PIGEON_FEATHER_COUNT);
    for (let i = 0; i < r.birdMesh.count; i++) {
      expect(frameAttr(r.birdMesh).getX(i)).toBe(3);
      expect(instanceAt(r.birdMesh, i).scale.x).toBeCloseTo(0.4, 6);
    }
  });

  it('時間内で始まった群れは止まり場に居続け、1 フレームで飛び移らない', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    const roosts = r.flocks.map((f) => f.roost);
    const start = r.flocks.flatMap((f) => f.birds.map((b) => ({ x: b.x, y: b.y })));
    for (let i = 0; i < 10; i++) r.update(0.05, source(), true);
    expect(r.flocks.map((f) => f.roost)).toEqual(roosts);
    r.flocks
      .flatMap((f) => f.birds)
      .forEach((b, i) => {
        const s = start[i] ?? { x: Number.NaN, y: Number.NaN };
        expect(Math.hypot(b.x - s.x, b.y - s.y)).toBeLessThan(0.5);
      });
  });

  it('時間外で始まると群れは画面外。時間に入ると群れごとに 0〜3 秒ずらして現れる', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    r.update(0.05, source(), false);
    expect(r.flocks.every((f) => f.state === 'away')).toBe(true);
    expect(r.birdMesh.count).toBe(0);
    expect(r.birdMesh.visible).toBe(false);
    r.update(0.05, source(), true);
    // ずらしが入るので、時間に入った最初のフレームではまだ全部は現れない
    expect(r.flocks.some((f) => f.state === 'away')).toBe(true);
    // 時間に入ったときに決めた遅れ（以後は引き直さない）を過ぎたフレームでちょうど現れる
    const appearAt = r.flocks.map((f) => {
      let t = f.respawnTimer;
      let frames = 0;
      while (t > 0) {
        t -= 0.05;
        frames++;
      }
      expect(f.respawnTimer).toBeLessThan(3);
      return frames;
    });
    const last = Math.max(...appearAt);
    expect(last).toBeGreaterThan(1);
    for (let k = 1; k <= last; k++) {
      r.update(0.05, source(), true);
      expect(r.flocks.map((f) => f.state)).toEqual(appearAt.map((at) => (k >= at ? 'present' : 'away')));
    }
    expect(r.birdMesh.count).toBeGreaterThan(0);
  });

  it('時間外へ移った後に時間へ戻っても、まだ居る群れは隠さない', () => {
    const r = new PigeonFlockRenderer(CANDS, 1);
    r.update(0.05, source(), true);
    r.update(0.05, source(), false);
    expect(r.flocks.every((f) => f.state === 'present')).toBe(true);
    r.update(0.05, source(), true);
    expect(r.flocks.every((f) => f.state === 'present')).toBe(true);
    expect(r.birdMesh.count).toBeGreaterThan(0);
  });
});
