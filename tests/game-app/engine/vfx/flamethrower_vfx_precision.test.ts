import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FlamethrowerVfx } from '../../../../src/game-app/engine/vfx/FlamethrowerVfx';

/** テストから参照するリボンノードの内部状態 */
interface NodeView {
  active: boolean;
  streamId: number;
  seq: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  age: number;
  maxAge: number;
  seed: number;
}

/** テストから参照する FlamethrowerVfx の内部状態 */
interface VfxInternals {
  nodes: NodeView[];
  cursor: number;
}

/**
 * 内部ノード配列を取得する。
 * @param vfx 対象 VFX
 * @returns 内部ノード配列
 */
function nodesOf(vfx: FlamethrowerVfx): NodeView[] {
  return (vfx as unknown as VfxInternals).nodes;
}

/**
 * アクティブなノードを seq 昇順で返す。
 * @param vfx 対象 VFX
 * @returns アクティブノード（古い順）
 */
function activeNodes(vfx: FlamethrowerVfx): NodeView[] {
  return nodesOf(vfx)
    .filter((n) => n.active)
    .sort((a, b) => a.seq - b.seq);
}

/**
 * 指定した頂点ペアの左右頂点座標を返す。
 * @param vfx 対象 VFX
 * @param pair 頂点ペア番号
 * @returns 左右頂点の [x, y, z]
 */
function pairVerts(vfx: FlamethrowerVfx, pair: number): { left: number[]; right: number[] } {
  const pos = vfx.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  const l = pair * 2;
  return {
    left: [pos.getX(l), pos.getY(l), pos.getZ(l)],
    right: [pos.getX(l + 1), pos.getY(l + 1), pos.getZ(l + 1)],
  };
}

/**
 * 期待する左右頂点を法線と半幅から求める。
 * @param p ノード座標
 * @param nx 法線X
 * @param nz 法線Z
 * @param hw 半幅
 * @returns 左右頂点の [x, y, z]
 */
function expectedVerts(p: THREE.Vector3, nx: number, nz: number, hw: number): { left: number[]; right: number[] } {
  return {
    left: [p.x - nx * hw, p.y, p.z - nz * hw],
    right: [p.x + nx * hw, p.y, p.z + nz * hw],
  };
}

/**
 * 座標配列が期待値と一致することを検証する。
 * @param actual 実測値
 * @param expected 期待値
 */
function expectVec(actual: number[], expected: number[]): void {
  for (let i = 0; i < expected.length; i++) expect(actual[i]).toBeCloseTo(expected[i], 6);
}

/**
 * ノードの寿命から期待される半幅を求める。
 * @param vfx 対象 VFX
 * @param life 寿命比 (0..1)
 * @returns 半幅
 */
function halfWidthAt(vfx: FlamethrowerVfx, life: number): number {
  return vfx.startHalfWidth + (vfx.endHalfWidth - vfx.startHalfWidth) * life ** 0.72;
}

const ORIGIN = new THREE.Vector3(1, 0.65, 2);

describe('FlamethrowerVfx 精密検証: 初期化', () => {
  it('ノード数に応じたバッファ長・動的更新設定・インデックス・グループ構成で初期化される', () => {
    const vfx = new FlamethrowerVfx(16);
    const geo = vfx.mesh.geometry;
    for (const name of ['position', 'uv', 'aLife', 'aSeed']) {
      expect((geo.getAttribute(name) as THREE.BufferAttribute).usage).toBe(THREE.DynamicDrawUsage);
    }
    expect((geo.getAttribute('position') as THREE.BufferAttribute).array).toHaveLength(16 * 2 * 3);
    expect((geo.getAttribute('uv') as THREE.BufferAttribute).array).toHaveLength(16 * 2 * 2);
    expect((geo.getAttribute('aLife') as THREE.BufferAttribute).array).toHaveLength(16 * 2);
    expect(geo.index).not.toBeNull();
    expect(geo.index?.array).toHaveLength(16 * 6);
    expect(geo.index?.usage).toBe(THREE.DynamicDrawUsage);
    expect(vfx.group.children).toContain(vfx.mesh);
    expect(vfx.group.children).toContain(vfx.light);
    expect(nodesOf(vfx)).toHaveLength(16);
    expect(nodesOf(vfx).every((n) => !n.active)).toBe(true);
  });

  it('アイドル状態が続く間は描画範囲を再設定しない', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.mesh.geometry.setDrawRange(0, 99);
    vfx.update(0.1);
    expect(vfx.getActiveParticleCount()).toBe(0);
    expect(vfx.mesh.geometry.drawRange.count).toBe(99);
  });
});

describe('FlamethrowerVfx 精密検証: 放射とサブステップ', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.75);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('dt が 0 以下なら放射しない', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.emit(ORIGIN, new THREE.Vector3(1, 0, 0), 0);
    vfx.emit(ORIGIN, new THREE.Vector3(1, 0, 0), -0.1);
    expect(activeNodes(vfx)).toHaveLength(0);
  });

  it('最初の放射は銃口に 1 ノードだけを、拡散と速度ゆらぎを加えた速度で生成する', () => {
    const vfx = new FlamethrowerVfx(8);
    const dir = new THREE.Vector3(0.6, 0, 0.8);
    vfx.emit(ORIGIN, dir, 1 / 60);
    const nodes = activeNodes(vfx);
    expect(nodes).toHaveLength(1);
    const jitter = (0.75 - 0.5) * vfx.spread;
    const speed = vfx.speed * (0.96 + 0.75 * 0.08);
    const vx = 0.6 * Math.cos(jitter) - 0.8 * Math.sin(jitter);
    const vz = 0.6 * Math.sin(jitter) + 0.8 * Math.cos(jitter);
    expect(nodes[0].velocity.x).toBeCloseTo(vx * speed, 9);
    expect(nodes[0].velocity.y).toBe(0);
    expect(nodes[0].velocity.z).toBeCloseTo(vz * speed, 9);
    expectVec(nodes[0].position.toArray(), ORIGIN.toArray());
    expect(nodes[0].age).toBe(0);
    expect(nodes[0].maxAge).toBe(vfx.particleLife);
    expect(nodes[0].seed).toBe(0.75);
  });

  it('同じ方向の継続放射は経過時間に応じたサブステップ数で、古いほど前進したノードを生成する', () => {
    const vfx = new FlamethrowerVfx(16);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const dir = new THREE.Vector3(1, 0, 0);
    const dt = 1 / 60;
    vfx.emit(ORIGIN, dir, dt);
    vfx.emit(ORIGIN, dir, dt);
    const nodes = activeNodes(vfx);
    // ceil(dt * 90) = 2 サブステップ
    expect(nodes).toHaveLength(3);
    const speed = vfx.speed;
    expect(nodes[1].age).toBeCloseTo(0.5 * dt, 12);
    expect(nodes[1].position.x).toBeCloseTo(ORIGIN.x + speed * 0.5 * dt, 9);
    expect(nodes[2].age).toBe(0);
    expect(nodes[2].position.x).toBeCloseTo(ORIGIN.x, 12);
    expect(nodes.every((n) => n.streamId === nodes[0].streamId)).toBe(true);
  });

  it('長い dt でもサブステップは 8 個に制限される', () => {
    const vfx = new FlamethrowerVfx(32);
    const dir = new THREE.Vector3(1, 0, 0);
    vfx.emit(ORIGIN, dir, 0.1);
    vfx.emit(ORIGIN, dir, 0.1);
    expect(activeNodes(vfx)).toHaveLength(1 + 8);
  });

  it('旋回角が大きいほどサブステップが増え、補間方向は旧方向から新方向へ等間隔に並ぶ', () => {
    const vfx = new FlamethrowerVfx(32);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const dt = 1 / 600;
    const a0 = 0.2;
    const a1 = 0.2 + 0.35; // ceil(0.35 / 0.08) = 5
    vfx.emit(ORIGIN, new THREE.Vector3(Math.cos(a0), 0, Math.sin(a0)), dt);
    vfx.emit(ORIGIN, new THREE.Vector3(Math.cos(a1), 0, Math.sin(a1)), dt);
    const nodes = activeNodes(vfx).slice(1);
    expect(nodes).toHaveLength(5);
    nodes.forEach((n, i) => {
      const t = (i + 1) / 5;
      const a = a0 + 0.35 * t;
      expect(Math.atan2(n.velocity.z, n.velocity.x)).toBeCloseTo(a, 9);
      expect(n.age).toBeCloseTo((1 - t) * dt, 12);
    });
  });

  it.each([
    [(170 * Math.PI) / 180, (-170 * Math.PI) / 180],
    [(-170 * Math.PI) / 180, (170 * Math.PI) / 180],
  ])('±π をまたぐ旋回 (%f → %f) は最短方向の 20° 旋回として補間する', (from, to) => {
    const vfx = new FlamethrowerVfx(32);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    vfx.emit(ORIGIN, new THREE.Vector3(Math.cos(from), 0, Math.sin(from)), 1 / 600);
    vfx.emit(ORIGIN, new THREE.Vector3(Math.cos(to), 0, Math.sin(to)), 1 / 600);
    const nodes = activeNodes(vfx).slice(1);
    // 20° = 0.349rad → ceil(0.349 / 0.08) = 5
    expect(nodes).toHaveLength(5);
    for (const n of nodes) {
      expect(n.velocity.x).toBeLessThan(-0.9 * vfx.speed);
    }
  });

  it('毎フレーム放射が続く限り同じストリームとして連結し続ける', () => {
    const vfx = new FlamethrowerVfx(32);
    const dir = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < 3; i++) {
      vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
      vfx.update(1 / 60);
    }
    const nodes = activeNodes(vfx);
    expect(nodes).toHaveLength(1 + 2 + 2);
    expect(new Set(nodes.map((n) => n.streamId)).size).toBe(1);
  });

  it('放射が途切れたフレームでストリームは自動で切り離され、次の放射は新しいストリームになる', () => {
    const vfx = new FlamethrowerVfx(32);
    const dir = new THREE.Vector3(1, 0, 0);
    vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
    vfx.update(1 / 60);
    vfx.update(1 / 60);
    vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
    const nodes = activeNodes(vfx);
    expect(nodes).toHaveLength(2);
    expect(nodes[1].streamId).toBeGreaterThan(nodes[0].streamId);
  });

  it('既定キーで放射したストリームは既定キーの endStream で切り離される', () => {
    const vfx = new FlamethrowerVfx(32);
    const dir = new THREE.Vector3(1, 0, 0);
    vfx.emit(ORIGIN, dir, 1 / 60);
    vfx.endStream();
    vfx.emit(ORIGIN, dir, 1 / 60);
    const nodes = activeNodes(vfx);
    expect(nodes).toHaveLength(2);
    expect(nodes[1].streamId).not.toBe(nodes[0].streamId);
  });
});

describe('FlamethrowerVfx 精密検証: 物理更新と寿命', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('更新ごとに経過時間をシェーダへ渡し、空気抵抗で減速しながら前進する', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.emit(ORIGIN, new THREE.Vector3(0, 0, 1), 1 / 60);
    vfx.update(0.1);
    vfx.update(0.05);
    const mat = vfx.mesh.material as THREE.ShaderMaterial;
    expect(mat.uniforms.uTime.value).toBeCloseTo(0.15, 12);
    const [n] = activeNodes(vfx);
    const v1 = vfx.speed * Math.exp(-vfx.drag * 0.1);
    const v2 = v1 * Math.exp(-vfx.drag * 0.05);
    expect(n.velocity.z).toBeCloseTo(v2, 9);
    expect(n.position.z).toBeCloseTo(ORIGIN.z + v1 * 0.1 + v2 * 0.05, 9);
    expect(n.position.x).toBeCloseTo(ORIGIN.x, 12);
    expect(n.age).toBeCloseTo(0.15, 12);
  });

  it('寿命ちょうどに達したノードは消滅し、描画範囲を 0 に戻す', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.particleLife = 0.5;
    vfx.emit(ORIGIN, new THREE.Vector3(1, 0, 0), 1 / 60);
    vfx.update(0.25);
    expect(vfx.getActiveParticleCount()).toBe(1);
    vfx.update(0.25);
    expect(vfx.getActiveParticleCount()).toBe(0);
    expect(activeNodes(vfx)).toHaveLength(0);
    expect(vfx.mesh.geometry.drawRange.count).toBe(0);
  });

  it('壁に当たるノードは位置を保ったまま速度を 1/10 に落とし、判定には次の位置と高さを渡す', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.emit(ORIGIN, new THREE.Vector3(1, 0, 0), 1 / 60);
    const calls: number[][] = [];
    vfx.update(0.1, (x, z, y) => {
      calls.push([x, z, y]);
      return true;
    });
    const [n] = activeNodes(vfx);
    const damped = vfx.speed * Math.exp(-vfx.drag * 0.1);
    expect(calls).toHaveLength(1);
    expectVec(calls[0], [ORIGIN.x + damped * 0.1, ORIGIN.z, ORIGIN.y]);
    expectVec(n.position.toArray(), ORIGIN.toArray());
    expect(n.velocity.x).toBeCloseTo(damped * 0.1, 9);
  });

  it('ポイントライトはノード重心の 0.85m 上に置き、ノード数とフリッカーから明るさを補間する', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.emit(ORIGIN, new THREE.Vector3(1, 0, 0), 1 / 60);
    vfx.update(0);
    const [n] = activeNodes(vfx);
    expectVec(vfx.light.position.toArray(), [n.position.x, n.position.y + 0.85, n.position.z]);
    const flicker = 0.85 + Math.sin(0 * 45) * 0.15;
    expect(vfx.light.intensity).toBeCloseTo((1 / 25) * 14 * flicker * 0.35, 9);

    vfx.update(0.2);
    const flicker2 = 0.85 + Math.sin(0.2 * 45) * 0.15;
    const target2 = (1 / 25) * 14 * flicker2;
    const prev = (1 / 25) * 14 * flicker * 0.35;
    expect(vfx.light.intensity).toBeCloseTo(prev + (target2 - prev) * 0.35, 9);
  });

  it('ノードが無いときライトは 0 へ向けて 25% ずつ減衰する', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.light.intensity = 2;
    vfx.update(0.1);
    expect(vfx.light.intensity).toBeCloseTo(1.5, 12);
  });

  it('ジオメトリを再構築すると各頂点属性を GPU 転送対象にする', () => {
    const vfx = new FlamethrowerVfx(8);
    const geo = vfx.mesh.geometry;
    const attrs = ['position', 'uv', 'aLife', 'aSeed'].map((k) => geo.getAttribute(k) as THREE.BufferAttribute);
    const before = attrs.map((a) => a.version);
    const indexBefore = geo.index?.version ?? 0;
    vfx.emit(ORIGIN, new THREE.Vector3(1, 0, 0), 1 / 60);
    vfx.update(0.01);
    for (const [i, a] of attrs.entries()) expect(a.version).toBeGreaterThan(before[i]);
    expect(geo.index?.version ?? 0).toBeGreaterThan(indexBefore);
  });
});

describe('FlamethrowerVfx 精密検証: リボンの頂点とインデックス', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * 1 ストリームで 3 ノードを生成し、位置・寿命・シードを手で設定する。
   * @returns VFX と古い順の 3 ノード
   */
  function setupThreeNodes(): { vfx: FlamethrowerVfx; nodes: NodeView[] } {
    const vfx = new FlamethrowerVfx(8);
    const dir = new THREE.Vector3(1, 0, 0);
    vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
    vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
    const nodes = activeNodes(vfx);
    expect(nodes).toHaveLength(3);
    nodes[0].position.set(0, 0.5, 0);
    nodes[1].position.set(1, 0.6, 0);
    nodes[2].position.set(1, 0.7, 1);
    nodes.forEach((n, i) => {
      n.velocity.set(0, 0, 0);
      n.age = (i * n.maxAge) / 4;
      n.seed = 0.1 * (i + 1);
    });
    return { vfx, nodes };
  }

  it('連続する 3 ノードは前後ノードの接線から法線を求め、寿命に応じた半幅で左右へ展開する', () => {
    const { vfx, nodes } = setupThreeNodes();
    vfx.update(0);
    expect(vfx.getActiveParticleCount()).toBe(3);
    const s = Math.SQRT1_2;
    // 先頭: 次ノード方向 (1,0) → 法線 (0,1)
    const life0 = 0;
    const e0 = expectedVerts(nodes[0].position, 0, 1, halfWidthAt(vfx, life0));
    // 中間: 前後差 (1,1) → 法線 (-1/√2, 1/√2)
    const e1 = expectedVerts(nodes[1].position, -s, s, halfWidthAt(vfx, 0.25));
    // 末尾: 前ノードからの方向 (0,1) → 法線 (-1,0)
    const e2 = expectedVerts(nodes[2].position, -1, 0, halfWidthAt(vfx, 0.5));
    const pairs = [0, 1, 2].map((p) => pairVerts(vfx, p));
    expectVec(pairs[0].left, e0.left);
    expectVec(pairs[0].right, e0.right);
    expectVec(pairs[1].left, e1.left);
    expectVec(pairs[1].right, e1.right);
    expectVec(pairs[2].left, e2.left);
    expectVec(pairs[2].right, e2.right);
  });

  it('原点から離れた場所でも、帯の向きはノード同士の位置の差だけで決まる', () => {
    const { vfx, nodes } = setupThreeNodes();
    vfx.update(0);
    const near = [0, 1, 2].map((p) => pairVerts(vfx, p));
    for (const n of nodes) n.position.add(new THREE.Vector3(300, 2, -200));
    vfx.update(0);
    for (const [p, { left, right }] of near.entries()) {
      const far = pairVerts(vfx, p);
      expect(far.left.map((v, i) => v - left[i] - [300, 2, -200][i]).every((d) => Math.abs(d) < 1e-4)).toBe(true);
      expect(far.right.map((v, i) => v - right[i] - [300, 2, -200][i]).every((d) => Math.abs(d) < 1e-4)).toBe(true);
    }
  });

  it('ポイントライトは複数のノードの平均の位置へ置く', () => {
    const { vfx } = setupThreeNodes();
    vfx.update(0);
    expectVec(vfx.light.position.toArray(), [2 / 3, 0.6 + 0.85, 1 / 3]);
  });

  it('破棄すると形状とマテリアルを解放する', () => {
    const vfx = new FlamethrowerVfx(4);
    const released: string[] = [];
    const material = vfx.mesh.material as THREE.ShaderMaterial;
    vfx.mesh.geometry.addEventListener('dispose', () => released.push('geometry'));
    material.addEventListener('dispose', () => released.push('material'));
    vfx.dispose();
    expect(released).toEqual(['geometry', 'material']);
  });

  it('UV・寿命・シード属性を頂点ペアごとに書き込み、隣接ペアを 2 枚の三角形で結ぶ', () => {
    const { vfx } = setupThreeNodes();
    vfx.update(0);
    const geo = vfx.mesh.geometry;
    const uv = Array.from((geo.getAttribute('uv') as THREE.BufferAttribute).array.slice(0, 12));
    expectVec(uv, [0, 0, 1, 0, 0, 0.25, 1, 0.25, 0, 0.5, 1, 0.5]);
    const life = Array.from((geo.getAttribute('aLife') as THREE.BufferAttribute).array.slice(0, 6));
    expectVec(life, [0, 0, 0.25, 0.25, 0.5, 0.5]);
    const seed = Array.from((geo.getAttribute('aSeed') as THREE.BufferAttribute).array.slice(0, 6));
    expectVec(seed, [0.1, 0.1, 0.2, 0.2, 0.3, 0.3]);
    expect(Array.from(geo.index?.array.slice(0, 12) ?? [])).toEqual([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
    expect(geo.drawRange.count).toBe(12);
  });

  it('寿命比は 1 を上限にする', () => {
    const { vfx, nodes } = setupThreeNodes();
    nodes[0].maxAge = 10;
    nodes[0].age = 9.99;
    nodes[1].maxAge = 10;
    nodes[1].age = 0.001;
    vfx.update(0);
    const life = (vfx.mesh.geometry.getAttribute('aLife') as THREE.BufferAttribute).getX(0);
    expect(life).toBeCloseTo(0.999, 6);
  });

  it('途中ノードが消滅すると前後は連結されず、孤立ノードは速度方向から法線を求める', () => {
    const { vfx, nodes } = setupThreeNodes();
    nodes[1].age = nodes[1].maxAge;
    nodes[0].velocity.set(3, 0, 4);
    nodes[2].velocity.set(0, 0, 2);
    vfx.update(0);
    expect(vfx.getActiveParticleCount()).toBe(2);
    expect(vfx.mesh.geometry.drawRange.count).toBe(0);
    const e0 = expectedVerts(nodes[0].position, -4 / 5, 3 / 5, halfWidthAt(vfx, 0));
    const e2 = expectedVerts(nodes[2].position, -1, 0, halfWidthAt(vfx, 0.5));
    expectVec(pairVerts(vfx, 0).left, e0.left);
    expectVec(pairVerts(vfx, 1).left, e2.left);
  });

  it('連番でない同一ストリームのノードは連結しない', () => {
    const { vfx, nodes } = setupThreeNodes();
    nodes[2].seq += 5;
    nodes[2].velocity.set(1, 0, 0);
    vfx.update(0);
    expect(vfx.mesh.geometry.drawRange.count).toBe(6);
    // 中間ノードは次ノードを持たず前ノード方向 (1,0) から法線 (0,1)
    const e1 = expectedVerts(nodes[1].position, 0, 1, halfWidthAt(vfx, 0.25));
    expectVec(pairVerts(vfx, 1).left, e1.left);
    // 末尾ノードは孤立し速度 (1,0) から法線 (0,1)
    const e2 = expectedVerts(nodes[2].position, 0, 1, halfWidthAt(vfx, 0.5));
    expectVec(pairVerts(vfx, 2).right, e2.right);
  });

  it('連番でも別ストリームのノードとは連結せず、前ストリームの末尾は自身の前ノードだけで法線を求める', () => {
    const vfx = new FlamethrowerVfx(8);
    const dir = new THREE.Vector3(1, 0, 0);
    vfx.emit(ORIGIN, dir, 1 / 60, 'a');
    vfx.emit(ORIGIN, dir, 1 / 600, 'a');
    vfx.endStream('a');
    vfx.emit(ORIGIN, dir, 1 / 60, 'b');
    const nodes = activeNodes(vfx);
    expect(nodes).toHaveLength(3);
    expect(nodes[2].seq).toBe(nodes[1].seq + 1);
    nodes[0].position.set(0, 0, 0);
    nodes[1].position.set(1, 0, 0);
    nodes[2].position.set(5, 0, 5);
    nodes[2].velocity.set(0, 0, 3);
    for (const n of nodes) n.age = 0;
    vfx.update(0);
    expect(vfx.mesh.geometry.drawRange.count).toBe(6);
    expectVec(pairVerts(vfx, 1).left, expectedVerts(nodes[1].position, 0, 1, vfx.startHalfWidth).left);
    expectVec(pairVerts(vfx, 2).left, expectedVerts(nodes[2].position, -1, 0, vfx.startHalfWidth).left);
  });

  it('速度も接線も無い孤立ノードは銃口位置に重なった有限の頂点になる', () => {
    const vfx = new FlamethrowerVfx(8);
    vfx.emit(ORIGIN, new THREE.Vector3(1, 0, 0), 1 / 60);
    activeNodes(vfx)[0].velocity.set(0, 0, 0);
    vfx.update(0);
    const { left, right } = pairVerts(vfx, 0);
    expectVec(left, ORIGIN.toArray());
    expectVec(right, ORIGIN.toArray());
  });

  it('リングバッファが一周しても古い順に連結したリボンを構築する', () => {
    const vfx = new FlamethrowerVfx(4);
    const dir = new THREE.Vector3(1, 0, 0);
    vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
    vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
    vfx.emit(ORIGIN, dir, 1 / 60, 'p1');
    expect(activeNodes(vfx)).toHaveLength(4);
    vfx.update(0);
    expect(vfx.mesh.geometry.drawRange.count).toBe(18);
  });
});
