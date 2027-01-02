import { BufferAttribute, InstancedMesh, Points, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { CombatVfxPool } from '../../src/game-app/engine/vfx/CombatVfxPool';
import { FlamethrowerVfx } from '../../src/game-app/engine/vfx/FlamethrowerVfx';
import { MolotovVfxManager } from '../../src/game-app/engine/vfx/MolotovVfx';
import { GameRandom } from '../../src/game-app/game/GameRandom';

const DT = 1 / 60;
const FRAMES = 180;
const origin = new Vector3();
const direction = new Vector3(1, 0, 0);
const bottle = { id: 'b', x: 1, y: 2, z: 3, groundZ: 0 };
const blast = { x: 1, y: 2, radius: 3, groundZ: 0 };

/**
 * 計測対象の各フェーズの時間を集計する。
 * @param samples フレームごとの所要時間
 * @param elapsed 全フェーズ合計時間
 * @returns ミリ秒単位の統計と占有率
 */
function stats(samples: Float64Array, elapsed: number) {
  samples.sort();
  const total = samples.reduce((a, b) => a + b, 0);
  return {
    total,
    avg: total / samples.length,
    p99: samples[Math.ceil(samples.length * 0.99) - 1],
    max: samples[samples.length - 1],
    percent: (100 * total) / elapsed,
  };
}

/**
 * 固定長の戦闘粒子プールで描画対象になる量を集計する。
 * @param pool 計測対象
 * @returns インスタンス数、三角形数、描画呼び出し数の見積もり
 */
function poolDraws(pool: CombatVfxPool) {
  let instances = 0,
    triangles = 0,
    calls = 0;
  pool.group.traverseVisible((obj) => {
    if (!(obj instanceof InstancedMesh)) return;
    instances += obj.count;
    triangles += (obj.count * obj.geometry.index!.count) / 3;
    calls++;
  });
  return { instances, triangles, calls };
}

/**
 * 発射・放射の有無と、火花が消えて焦げ跡だけになった爆発数を変えて更新を測る。
 * @param firing 発射中か
 * @param scars 焦げ跡の数
 * @param report ウォームアップ後だけ結果を出力する
 */
function benchmark(firing: boolean, scars: number, report: boolean) {
  const start = performance.now();
  const pool = new CombatVfxPool();
  const fire = new FlamethrowerVfx();
  const molotov = new MolotovVfxManager();
  const init = performance.now() - start;
  for (let i = 0; i < scars; i++) molotov.spawnSmallExplosion(blast);
  molotov.update(1);
  const ribbon = new Float64Array(FRAMES);
  const bottleFx = new Float64Array(FRAMES);
  const particles = new Float64Array(FRAMES);
  const frames = new Float64Array(FRAMES);
  let elapsed = 0;
  for (let i = -40; i < FRAMES; i++) {
    if (firing) {
      fire.emit(origin, direction, DT);
      pool.spawnMuzzleFlash(0, 0, 0);
      pool.spawnSmoke(1, 1);
      molotov.syncProjectiles([bottle], DT);
    }
    const t0 = performance.now();
    pool.update(DT);
    const t1 = performance.now();
    fire.update(DT);
    const t2 = performance.now();
    molotov.update(DT);
    const t3 = performance.now();
    if (i < 0) continue;
    particles[i] = t1 - t0;
    ribbon[i] = t2 - t1;
    bottleFx[i] = t3 - t2;
    frames[i] = t3 - t0;
    elapsed += frames[i];
  }
  if (report)
    console.log(
      'VFX',
      JSON.stringify({
        firing,
        scars,
        init,
        frames: stats(frames, elapsed),
        ribbon: stats(ribbon, elapsed),
        bottleFx: stats(bottleFx, elapsed),
        particles: stats(particles, elapsed),
        poolDraws: poolDraws(pool),
        ribbonTriangles: fire.mesh.geometry.drawRange.count / 3,
      }),
    );
  expect(molotov.activeExplosionCount).toBe(scars);
  expect(elapsed / FRAMES).toBeLessThan(1000 / 60);
  fire.dispose();
  molotov.dispose();
}

it('発射停止・発射中・爆発後の更新負荷を比較する', () => {
  const rng = new GameRandom(12345);
  const random = vi.spyOn(Math, 'random').mockImplementation(() => rng.next());
  try {
    for (const report of [false, true])
      for (const firing of [false, true]) {
        for (const scars of [0, 8, 32]) benchmark(firing, scars, report);
      }
  } finally {
    random.mockRestore();
  }
});

it('空の粒子プールを描かず、発射直後と再利用時には該当するプールだけを描く', () => {
  const pool = new CombatVfxPool();
  const idle = poolDraws(pool);
  pool.spawnMuzzleFlash(0, 0, 0);
  expect(poolDraws(pool)).toEqual({ calls: 1, instances: 2048, triangles: 4096 });
  pool.spawnSmoke(0, 0);
  expect(poolDraws(pool).calls).toBe(2);
  pool.update(0.1);
  expect(pool.additiveMesh.visible).toBe(false);
  expect(pool.alphaMesh.visible).toBe(true);
  pool.update(5);
  expect(poolDraws(pool)).toEqual({ calls: 0, instances: 0, triangles: 0 });
  expect(idle.calls).toBe(0);
  pool.spawnMuzzleFlash(0, 0, 0);
  expect(pool.additiveMesh.visible).toBe(true);
});

it('火花と飛翔粒子の消滅後は属性を更新せず、次の投擲で再開する', () => {
  const m = new MolotovVfxManager();
  m.spawnSmallExplosion(blast);
  m.syncProjectiles([bottle], DT);
  m.update(DT);
  m.syncProjectiles([], DT);
  const points = m.group.children.filter((o): o is Points => o instanceof Points);
  expect(points).toHaveLength(2);
  expect(points.every((p) => p.visible)).toBe(true);
  m.update(1);
  const attrs = points.flatMap((p) =>
    Object.values(p.geometry.attributes).filter((a): a is BufferAttribute => a instanceof BufferAttribute),
  );
  const versions = attrs.map((a) => a.version);
  m.update(DT);
  expect(points.every((p) => !p.visible)).toBe(true);
  expect(attrs.map((a) => a.version)).toEqual(versions);
  m.syncProjectiles([bottle], DT);
  m.update(DT);
  expect(points[0].visible).toBe(true);
  expect(points[1].visible).toBe(false);
  m.dispose();
});

it('火炎放射の未使用領域は放射中も停止後も走査しない', () => {
  const fire = new FlamethrowerVfx();
  const { nodes } = fire as unknown as { nodes: object[] };
  const read = vi.fn(() => false);
  Object.defineProperty(nodes[256], 'active', { get: read });
  fire.update(DT);
  fire.emit(origin, direction, DT);
  fire.update(DT);
  fire.update(1);
  fire.update(DT);
  expect(fire.getActiveParticleCount()).toBe(0);
  expect(read).not.toHaveBeenCalled();
  fire.dispose();
});

it('GPU時刻の丸めでまだ表示される閃光をCPUの寿命判定だけで隠さない', () => {
  const pool = new CombatVfxPool(1);
  pool.update(65536);
  pool.spawnMuzzleFlash(0, 0, 0);
  pool.update(0.055);
  expect(pool.getActiveCount('additive')).toBe(0);
  expect(pool.additiveMesh.visible).toBe(true);
  pool.update(DT);
  expect(pool.additiveMesh.visible).toBe(false);
});

it('巻き戻ったリングでも壁判定は添字順、リボンの頂点は発射順を保つ', () => {
  const fire = new FlamethrowerVfx(8);
  fire.speed = 0;
  for (let i = 0; i < 6; i++) fire.emit(origin, direction, DT, String(i));
  fire.update(1);
  for (const x of [6, 7, 8, 9]) fire.emit(new Vector3(x, 0, 0), direction, DT, String(x));
  const checks: number[] = [];
  fire.update(DT, (x) => {
    checks.push(x);
    return false;
  });
  expect(checks).toEqual([8, 9, 6, 7]);
  const pos = fire.mesh.geometry.getAttribute('position');
  expect([0, 2, 4, 6].map((i) => pos.getX(i))).toEqual([6, 7, 8, 9]);
  expect(fire.mesh.geometry.drawRange.count).toBe(0);
  fire.dispose();
});

it('飛翔粒子の上書きと再利用を繰り返しても各粒の寿命は一度ずつ進む', () => {
  const m = new MolotovVfxManager();
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
  try {
    const alpha = (m.group.children[0] as Points).geometry.getAttribute('aAlpha');
    for (let cycle = 0; cycle < 2; cycle++) {
      for (let i = 0; i < 70; i++) m.syncProjectiles([bottle], DT);
      m.update(0.1);
      for (let i = 0; i < 128; i++) expect(alpha.getX(i)).toBeCloseTo(1 - 0.1 / 0.31, 6);
      m.update(0.3);
      expect(alpha.array.every((v) => v === 0)).toBe(true);
    }
  } finally {
    random.mockRestore();
    m.dispose();
  }
});

it('遅延中の粒子は表示数がゼロでもプールを保持し、寿命終了後に非表示にする', () => {
  const pool = new CombatVfxPool(2).alphaPool;
  pool.allocate({ ...pool.slots[0], delay: 0.2, ttl: 0.5 });
  pool.update(0.1);
  expect(pool.getActiveCount()).toBe(0);
  expect(pool.mesh.visible).toBe(true);
  pool.update(0.2);
  pool.update(DT);
  expect(pool.getActiveCount()).toBe(1);
  pool.update(0.6);
  expect(pool.mesh.visible).toBe(false);
});
