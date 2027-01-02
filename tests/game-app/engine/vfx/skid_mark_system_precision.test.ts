import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeSlipIntensity,
  computeWheelPositions,
  SKID_MARK_LIFT,
  SkidMarkSystem,
} from '../../../../src/game-app/engine/vfx/SkidMarkSystem';
import { VEHICLES, type VehicleCategory } from '../../../../src/game-app/game/constants';
import type { VehicleActor } from '../../../../src/game-app/game/VehicleActor';
import type { IWorldState } from '../../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../../src/map/MapData';

// タイヤ痕システムの数値仕様（topdown_25d_tire_marks_spec.md）を頂点バッファの値まで検証する。
// 実マップを使わず、位置に応じて地面高・タイルが変わるスタブのワールドで車両を動かす。

const DECAL_Y = SKID_MARK_LIFT;
const GREY_RGB = [0.015, 0.02, 0.03];
const BROWN_RGB = [0.47, 0.25, 0.08];
const RED_RGB = [0.75, 0.08, 0.08];
const WHITE_RGB = [0.88, 0.91, 0.95];

/**
 * 地面高（位置で変わる傾斜面）。
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 地面高（m）
 */
function groundAt(x: number, y: number): number {
  return 1 + 0.1 * x + 0.05 * y;
}

/**
 * スタブのワールド。x >= parkFromX は公園、x <= waterToX は水辺、それ以外は道路。
 * @param opts タイル境界
 * @param opts.parkFromX 公園タイルが始まる X
 * @param opts.waterToX 水辺タイルが終わる X
 * @returns WorldState として使えるスタブ
 */
function makeWorld(opts: { parkFromX?: number; waterToX?: number } = {}): IWorldState {
  const parkFromX = opts.parkFromX ?? Number.POSITIVE_INFINITY;
  const waterToX = opts.waterToX ?? Number.NEGATIVE_INFINITY;
  /**
   * 位置のタイル種別。
   * @param x ワールド X
   * @returns タイル種別
   */
  const tileAt = (x: number): TileType => {
    if (x >= parkFromX) return TileType.PARK;
    if (x <= waterToX) return TileType.WATER;
    return TileType.ROAD;
  };
  return { getGroundElevationAt: groundAt, getTileAtWorld: tileAt } as unknown as IWorldState;
}

/**
 * 接地したテスト用車両。
 * @param over 上書きするフィールド
 * @returns VehicleActor として使えるオブジェクト
 */
function makeCar(over: Partial<VehicleActor> = {}): VehicleActor {
  const car = {
    id: 'car1',
    category: 'taxi' as VehicleCategory,
    x: 10,
    y: 20,
    z: 0,
    vx: 10,
    vy: 0,
    angle: 0,
    exploded: false,
    handbraking: false,
    braking: false,
    throttleActive: false,
    skidding: true,
    tireCoat: 0,
    ...over,
  } as unknown as VehicleActor;
  car.z = over.z ?? groundAt(car.x, car.y);
  return car;
}

/**
 * 車両を向きに沿って距離 d だけ動かす（接地は維持）。
 * @param car 車両
 * @param d 移動距離（m）
 * @param dirAngle 移動方向（省略時は車体の向き）
 */
function move(car: VehicleActor, d: number, dirAngle = car.angle): void {
  car.x += Math.cos(dirAngle) * d;
  car.y += Math.sin(dirAngle) * d;
  car.z = groundAt(car.x, car.y);
}

/**
 * 仕様上の車輪接地点（FL, FR, RL, RR = idx 0..3）。前後 ±0.34L、左右 ±0.42W、右方向 = 前方を +90°。
 * @param car 車両
 * @param idx 車輪番号
 * @returns 接地点
 */
function wheelAt(car: VehicleActor, idx: number): { x: number; y: number } {
  const spec = VEHICLES[car.category];
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const along = spec.lengthMeters * 0.34 * (idx < 2 ? 1 : -1);
  const side = spec.widthMeters * 0.42 * (idx % 2 === 0 ? -1 : 1);
  return { x: car.x + fx * along - fy * side, y: car.y + fy * along + fx * side };
}

/**
 * 向き 0 の車を +X へ動かし、後輪の接地点 X がちょうど d（浮動小数で厳密に）動くようにする。
 * @param car 向き 0 の車両
 * @param d 後輪の移動量（m）
 */
function moveRearExactly(car: VehicleActor, d: number): void {
  const x0 = wheelAt(car, 3).x;
  let x = car.x + d;
  for (let i = 0; i < 8; i++) {
    const diff = wheelAt({ ...car, x } as VehicleActor, 3).x - x0;
    if (diff === d) break;
    x += d - diff;
  }
  expect(wheelAt({ ...car, x } as VehicleActor, 3).x - x0).toBe(d);
  car.x = x;
  car.z = groundAt(car.x, car.y);
}

interface Vertex {
  pos: number[];
  uv: number[];
  color: number[];
  timing: number[];
}

/**
 * リングバッファの指定スロットのクワッド4頂点を読み出す。
 * @param sys スキッドマークシステム
 * @param slot スロット番号
 * @returns 4頂点（p0L, p0R, p1L, p1R）
 */
function readSegment(sys: SkidMarkSystem, slot: number): Vertex[] {
  const a = sys.mesh.geometry.attributes;
  const out: Vertex[] = [];
  for (let k = 0; k < 4; k++) {
    const v = slot * 4 + k;
    out.push({
      pos: Array.from((a.position.array as Float32Array).slice(v * 3, v * 3 + 3)),
      uv: Array.from((a.uv.array as Float32Array).slice(v * 2, v * 2 + 2)),
      color: Array.from((a.aColor.array as Float32Array).slice(v * 4, v * 4 + 4)),
      timing: Array.from((a.aTiming.array as Float32Array).slice(v * 2, v * 2 + 2)),
    });
  }
  return out;
}

/**
 * Float32 精度で配列が一致することを確認する。
 * @param actual 実測
 * @param expected 期待値
 */
function expectClose(actual: number[], expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  for (let i = 0; i < expected.length; i++) expect(actual[i]).toBeCloseTo(expected[i], 4);
}

/**
 * 灰色（舗装）の痕の不透明度: 0.25 + 0.6I（上限 0.85）
 * @param i スリップ強度
 * @returns 不透明度
 */
const greyAlpha = (i: number) => Math.min(0.85, 0.25 + i * 0.6);
/**
 * 汚れ色の痕の不透明度: 0.72I（上限 0.72）
 * @param i スリップ強度
 * @returns 不透明度
 */
const coatAlpha = (i: number) => Math.min(0.72, i * 0.72);
/**
 * 横滑り速度からのドリフト強度
 * @param lat 横滑り速度（m/s）
 * @returns ドリフト強度（0..1）
 */
const drift = (lat: number) => Math.min(1, (Math.abs(lat) - 2.2) / 9.8);

/**
 * 1 回目で発行開始、0.5m 進めて 2 回目でセグメントを出す。
 * @param sys スキッドマークシステム
 * @param car 車両
 * @param world ワールド
 * @param t0 1 回目の時刻
 * @returns 2 回目で増えたセグメント数
 */
function emitOnce(sys: SkidMarkSystem, car: VehicleActor, world: IWorldState, t0 = 1): number {
  sys.updateVehicleTrails(car, world, t0);
  const before = sys.getTotalSegmentsPushed();
  move(car, 0.5);
  sys.updateVehicleTrails(car, world, t0 + 0.1);
  return sys.getTotalSegmentsPushed() - before;
}

/**
 * アトラスの期待アルファ（列 0: 通常、1: 太タイヤ、2: キャタピラ、3: スプラッタ）。
 * @param col 列
 * @param lx 列内の X（0..7）
 * @param y Y
 * @returns アルファ（0..255）
 */
function atlasAlpha(col: number, lx: number, y: number): number {
  if (lx === 0 || lx === 7) return 150; // 縁
  if (col === 1 && (lx === 3 || lx === 4)) return 95; // ダブルタイヤ溝
  if (col === 2 && y % 2 === 0) return 115; // キャタピラ節
  if (col === 3 && (lx + y) % 3 === 0) return 175; // スプラッタ斑点
  return 248;
}

describe('SkidMarkSystem の数値仕様', () => {
  describe('computeWheelPositions', () => {
    it('前 0.32L・後 0.34L・左右 0.36W の4輪をヨー角で回転して返す', () => {
      const angle = 0.4;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const local = [
        [4 * 0.32, -2 * 0.36],
        [4 * 0.32, 2 * 0.36],
        [-4 * 0.34, -2 * 0.36],
        [-4 * 0.34, 2 * 0.36],
      ];
      const wheels = computeWheelPositions(10, 20, angle, 4, 2);
      wheels.forEach((w, i) => {
        const [lx, ly] = local[i];
        expect(w.x).toBeCloseTo(10 + c * lx - s * ly, 10);
        expect(w.y).toBeCloseTo(20 + s * lx + c * ly, 10);
      });
    });
  });

  describe('computeSlipIntensity', () => {
    it('横滑り 2.2〜12 m/s を 0〜1 へ線形に割り当てる（符号は無視）', () => {
      expect(computeSlipIntensity(7.1, false, false, 0)).toBeCloseTo(0.5, 10);
      expect(computeSlipIntensity(-7.1, false, false, 0)).toBeCloseTo(0.5, 10);
      expect(computeSlipIntensity(4.65, false, false, 0)).toBeCloseTo(0.25, 10);
      expect(computeSlipIntensity(12, false, false, 0)).toBeCloseTo(1, 10);
      expect(computeSlipIntensity(30, false, false, 0)).toBe(1);
      expect(computeSlipIntensity(2.2, false, false, 0)).toBe(0);
      expect(computeSlipIntensity(2.3, false, false, 0)).toBeCloseTo(0.1 / 9.8, 10);
    });

    it('ブレーキロック 0.8・ホイールスピン 0.75・汚れ（0..1 にクランプ）の最大値をとる', () => {
      expect(computeSlipIntensity(0, true, false, 0)).toBeCloseTo(0.8, 10);
      expect(computeSlipIntensity(0, false, true, 0)).toBeCloseTo(0.75, 10);
      expect(computeSlipIntensity(0, true, true, 0)).toBeCloseTo(0.8, 10);
      expect(computeSlipIntensity(0, false, false, 0.3)).toBeCloseTo(0.3, 10);
      expect(computeSlipIntensity(0, false, false, 1.5)).toBe(1);
      expect(computeSlipIntensity(0, false, false, -1)).toBe(0);
      expect(computeSlipIntensity(7.1, false, false, 0.9)).toBeCloseTo(0.9, 10);
      expect(computeSlipIntensity(12, true, false, 0)).toBeCloseTo(1, 10);
    });
  });

  describe('構築', () => {
    it('アトラスは 32×8 の白テクスチャで、列ごとの溝パターンをアルファに持つ', () => {
      const sys = new SkidMarkSystem(4);
      const mat = sys.mesh.material as THREE.ShaderMaterial;
      const tex = mat.uniforms.uSkidAtlas.value as THREE.DataTexture;
      expect(tex.image.width).toBe(32);
      expect(tex.image.height).toBe(8);
      expect(tex.magFilter).toBe(THREE.NearestFilter);
      expect(tex.minFilter).toBe(THREE.NearestFilter);
      expect(tex.wrapS).toBe(THREE.ClampToEdgeWrapping);
      expect(tex.wrapT).toBe(THREE.RepeatWrapping);
      expect(tex.version).toBeGreaterThan(0); // needsUpdate 済み
      const data = tex.image.data as Uint8Array;
      expect(data).toHaveLength(32 * 8 * 4);
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 32; x++) {
          const i = (y * 32 + x) * 4;
          const expected = [255, 255, 255, atlasAlpha(Math.floor(x / 8), x % 8, y)];
          expect([data[i], data[i + 1], data[i + 2], data[i + 3]], `x=${x} y=${y}`).toEqual(expected);
        }
      }
    });

    it('頂点属性はセグメントあたり4頂点分の長さで、インデックスは各クワッドを2三角形に張る', () => {
      const sys = new SkidMarkSystem(3);
      const g = sys.mesh.geometry;
      expect(g.attributes.position.array).toHaveLength(3 * 4 * 3);
      expect(g.attributes.uv.array).toHaveLength(3 * 4 * 2);
      expect(g.attributes.aColor.array).toHaveLength(3 * 4 * 4);
      expect(g.attributes.aTiming.array).toHaveLength(3 * 4 * 2);
      expect(g.attributes.position.itemSize).toBe(3);
      expect(g.attributes.aColor.itemSize).toBe(4);
      expect(g.index).not.toBeNull();
      expect(Array.from(g.index!.array)).toEqual([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7, 8, 9, 10, 10, 9, 11]);
    });

    it('頂点数が 65535 以下なら 16bit、超えると 32bit のインデックスを使う', () => {
      const small = new SkidMarkSystem(16383); // 65532 頂点
      expect(small.mesh.geometry.index!.array).toBeInstanceOf(Uint16Array);
      expect(small.mesh.geometry.index!.array).toHaveLength(16383 * 6);
      const large = new SkidMarkSystem(16384); // 65536 頂点
      const idx = large.mesh.geometry.index!.array;
      expect(idx).toBeInstanceOf(Uint32Array);
      expect(idx).toHaveLength(16384 * 6);
      expect(Array.from(idx.slice(-6))).toEqual([65532, 65533, 65534, 65534, 65533, 65535]);
    });

    it('マテリアルは半透明・両面・負のポリゴンオフセットで、ディザ指定を uniform に渡す', () => {
      const sys = new SkidMarkSystem(4);
      const mat = sys.mesh.material as THREE.ShaderMaterial;
      expect(mat.transparent).toBe(true);
      expect(mat.side).toBe(THREE.DoubleSide);
      expect(mat.polygonOffsetFactor).toBe(-1);
      expect(mat.polygonOffsetUnits).toBe(-1);
      expect(mat.uniforms.uUsePixelDither.value).toBe(1);
      expect(mat.uniforms.uTime.value).toBe(0);
      expect(mat.vertexShader).toContain('attribute vec2 aTiming');
      expect(mat.fragmentShader).toContain('uniform sampler2D uSkidAtlas');
      expect(mat.fragmentShader).toContain('BAYER_4X4');
      const noDither = new SkidMarkSystem(4, false);
      expect((noDither.mesh.material as THREE.ShaderMaterial).uniforms.uUsePixelDither.value).toBe(0);
    });
  });

  describe('pushSegment / flushToGPU', () => {
    it('スロットごとに4頂点の位置・UV・色・時刻を書き込む', () => {
      const sys = new SkidMarkSystem(4);
      /**
       * 成分が少しずつずれた点。
       * @param x 基準値
       * @returns 点
       */
      const p = (x: number) => ({ x, y: x + 0.1, z: x + 0.2 });
      sys.pushSegment(p(1), p(2), p(3), p(4), 0, 0.25, 0, 1, 0.1, 0.2, 0.3, 0.4, 0.5, 7, 30);
      sys.pushSegment(p(5), p(6), p(7), p(8), 0.5, 0.75, 1, 2, 0.6, 0.7, 0.8, 0.15, 0.9, 8, 45);
      const s0 = readSegment(sys, 0);
      expectClose(
        s0.flatMap((v) => v.pos),
        [1, 1.1, 1.2, 2, 2.1, 2.2, 3, 3.1, 3.2, 4, 4.1, 4.2],
      );
      expectClose(
        s0.flatMap((v) => v.uv),
        [0, 0, 0.25, 0, 0, 1, 0.25, 1],
      );
      expectClose(
        s0.flatMap((v) => v.color),
        [0.1, 0.2, 0.3, 0.4, 0.1, 0.2, 0.3, 0.4, 0.1, 0.2, 0.3, 0.5, 0.1, 0.2, 0.3, 0.5],
      );
      expectClose(
        s0.flatMap((v) => v.timing),
        [7, 30, 7, 30, 7, 30, 7, 30],
      );
      const s1 = readSegment(sys, 1);
      expectClose(
        s1.flatMap((v) => v.pos),
        [5, 5.1, 5.2, 6, 6.1, 6.2, 7, 7.1, 7.2, 8, 8.1, 8.2],
      );
      expectClose(
        s1.flatMap((v) => v.uv),
        [0.5, 1, 0.75, 1, 0.5, 2, 0.75, 2],
      );
      expectClose(
        s1.flatMap((v) => v.color),
        [0.6, 0.7, 0.8, 0.15, 0.6, 0.7, 0.8, 0.15, 0.6, 0.7, 0.8, 0.9, 0.6, 0.7, 0.8, 0.9],
      );
      expectClose(
        s1.flatMap((v) => v.timing),
        [8, 45, 8, 45, 8, 45, 8, 45],
      );
      expect(sys.getWriteIndex()).toBe(2);
    });

    it('書き込みがあったフレームだけ属性を GPU へ再送し、時刻は毎回更新する', () => {
      const sys = new SkidMarkSystem(4);
      const attrs = sys.mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
      /**
       * 4 属性の更新回数。
       * @returns 更新回数
       */
      const versions = () => [attrs.position.version, attrs.uv.version, attrs.aColor.version, attrs.aTiming.version];
      const mat = sys.mesh.material as THREE.ShaderMaterial;

      sys.flushToGPU(1.5);
      expect(mat.uniforms.uTime.value).toBe(1.5);
      expect(versions()).toEqual([0, 0, 0, 0]);

      const o = { x: 0, y: 0, z: 0 };
      sys.pushSegment(o, o, o, o, 0, 0.25, 0, 1, 0, 0, 0, 1, 1, 0, 30);
      sys.flushToGPU(2);
      expect(versions()).toEqual([1, 1, 1, 1]);

      sys.flushToGPU(2.5);
      expect(mat.uniforms.uTime.value).toBe(2.5);
      expect(versions()).toEqual([1, 1, 1, 1]);
    });
  });

  describe('updateVehicleTrails', () => {
    it('横滑りのない滑走では後輪だけが灰色のリボンを引き、頂点は車輪位置・タイヤ幅・地面高に一致する', () => {
      const sys = new SkidMarkSystem(16);
      const world = makeWorld();
      const angle = 0.4;
      const car = makeCar({ angle, vx: 10 * Math.cos(angle), vy: 10 * Math.sin(angle) });

      sys.updateVehicleTrails(car, world, 1);
      const states = sys.getVehicleWheelStates('car1')!;
      expect(states.map((w) => w.isEmitting)).toEqual([false, false, true, true]);
      // 前輪は発行しないが、現在位置は記録する
      for (const idx of [0, 1]) {
        const wp = wheelAt(car, idx);
        expect(states[idx].lastPos.x).toBeCloseTo(wp.x, 6);
        expect(states[idx].lastPos.y).toBeCloseTo(groundAt(wp.x, wp.y) + DECAL_Y, 6);
        expect(states[idx].lastPos.z).toBeCloseTo(wp.y, 6);
      }
      expect(sys.getTotalSegmentsPushed()).toBe(0); // 発行開始フレームはセグメントなし
      const start = [wheelAt(car, 2), wheelAt(car, 3)];

      move(car, 0.5);
      sys.updateVehicleTrails(car, world, 1.1);
      expect(sys.getTotalSegmentsPushed()).toBe(2);

      const halfWidth = 0.17; // 普通車
      const rx = -Math.sin(angle);
      const ry = Math.cos(angle);
      const alpha = greyAlpha(drift(4)); // 滑走中は横滑り 4 m/s 相当
      [2, 3].forEach((idx, slot) => {
        const a = start[slot];
        const b = wheelAt(car, idx);
        /**
         * 帯の端の点（高さはその端の真下の路面）
         * @param p 車輪の位置
         * @param p.x ワールド X
         * @param p.y ワールド Y
         * @param side 左 -1・右 1
         * @returns 頂点の位置
         */
        const edge = (p: { x: number; y: number }, side: number): number[] => {
          const x = p.x + side * rx * halfWidth;
          const y = p.y + side * ry * halfWidth;
          return [x, groundAt(x, y) + DECAL_Y, y];
        };
        const seg = readSegment(sys, slot);
        expectClose(
          seg.flatMap((v) => v.pos),
          [...edge(a, -1), ...edge(a, 1), ...edge(b, -1), ...edge(b, 1)],
        );
        expectClose(
          seg.flatMap((v) => v.uv),
          [0, 0, 0.25, 0, 0, 0.5, 0.25, 0.5],
        );
        expectClose(
          seg.flatMap((v) => v.color),
          [...GREY_RGB, 0, ...GREY_RGB, 0, ...GREY_RGB, alpha, ...GREY_RGB, alpha],
        );
        expectClose(
          seg.flatMap((v) => v.timing),
          [1.1, 32, 1.1, 32, 1.1, 32, 1.1, 32],
        );
      });
      expect(states[2].lastAlpha).toBeCloseTo(alpha, 6);
      expect(states[2].cumDist).toBeCloseTo(0.5, 6);

      // 続くセグメントは前回の終端から始まり、V 座標は累積距離で続く
      move(car, 0.5);
      sys.updateVehicleTrails(car, world, 1.2);
      const seg2 = readSegment(sys, 2);
      expectClose(
        seg2.flatMap((v) => v.uv),
        [0, 0.5, 0.25, 0.5, 0, 1, 0.25, 1],
      );
      expect(seg2[0].color[3]).toBeCloseTo(alpha, 4);
      expectClose(seg2[0].pos, readSegment(sys, 0)[2].pos);
    });

    it('横滑り 5 m/s 超か 8 m/s 超の制動で前輪も痕を引く（境界ちょうどは後輪のみ）', () => {
      const cases: Array<[Partial<VehicleActor>, boolean]> = [
        [{ vx: 3, vy: 5.0001 }, true],
        [{ vx: 3, vy: 5 }, false],
        [{ vx: 3, vy: -5.5 }, true],
        [{ vx: 8.0001, braking: true }, true],
        [{ vx: 8, braking: true }, false],
        [{ vx: 9 }, false],
      ];
      for (const [over, front] of cases) {
        const sys = new SkidMarkSystem(16);
        const car = makeCar(over);
        emitOnce(sys, car, makeWorld());
        const emitting = sys.getVehicleWheelStates('car1')!.map((w) => w.isEmitting);
        expect(emitting, JSON.stringify(over)).toEqual([front, front, true, true]);
      }
    });

    it('滑走していなければ汚れがない限り痕を引かない', () => {
      const sys = new SkidMarkSystem(16);
      const car = makeCar({ skidding: false, vy: 8 });
      expect(emitOnce(sys, car, makeWorld())).toBe(0);
      expect(sys.getVehicleWheelStates('car1')!.every((w) => !w.isEmitting)).toBe(true);
    });

    it('不透明度は横滑り・ブレーキロック・ホイールスピンの強度で決まる', () => {
      // [車両の上書き, 期待するスリップ強度]
      const cases: Array<[Partial<VehicleActor>, number]> = [
        [{ vx: 10 }, drift(4)],
        [{ vx: 3, vy: 4.5 }, drift(4.5)], // 横滑り 4.5（強い滑りではない）
        [{ vx: 4.0001, handbraking: true }, 0.8],
        [{ vx: 4, handbraking: true }, drift(4)],
        [{ vx: 6.0001, braking: true }, 0.8],
        [{ vx: 6, braking: true }, drift(4)],
        [{ vx: 5 }, drift(4)], // 制動なし
        [{ vx: 5, throttleActive: true }, 0.75], // 普通車（skidThreshold 0.5）
        [{ vx: 6, throttleActive: true }, drift(4)],
        [{ vx: 5.9999, throttleActive: true }, 0.75],
        [{ vx: 5, throttleActive: true, category: 'ev_delivery_truck' }, 0.75], // 0.65
        [{ vx: 5, throttleActive: true, category: 'swat' }, drift(4)], // 0.7
        [{ vx: 5, throttleActive: true, handbraking: true }, 0.8],
      ];
      for (const [over, intensity] of cases) {
        const sys = new SkidMarkSystem(16);
        const car = makeCar(over);
        expect(emitOnce(sys, car, makeWorld()), JSON.stringify(over)).toBe(2);
        const states = sys.getVehicleWheelStates('car1')!;
        expect(states[0].isEmitting, JSON.stringify(over)).toBe(false);
        expect(states[3].lastAlpha, JSON.stringify(over)).toBeCloseTo(greyAlpha(intensity), 6);
      }
    });

    it('斜め向きの車でも横滑り速度を車体の右方向成分で測る', () => {
      const angle = Math.PI / 4;
      // 速度 (6, 2): 前方成分 5.66、右方向成分 -2.83 → 強い滑りではなく、後輪は横滑り 4 相当
      let sys = new SkidMarkSystem(16);
      let car = makeCar({ angle, vx: 6, vy: 2 });
      expect(emitOnce(sys, car, makeWorld())).toBe(2);
      expect(sys.getVehicleWheelStates('car1')![3].lastAlpha).toBeCloseTo(greyAlpha(drift(4)), 6);

      // 速度 (3, 3) は前方 4.24 m/s → サイドブレーキでロックする
      sys = new SkidMarkSystem(16);
      car = makeCar({ angle, vx: 3, vy: 3, handbraking: true });
      expect(emitOnce(sys, car, makeWorld())).toBe(2);
      expect(sys.getVehicleWheelStates('car1')![3].lastAlpha).toBeCloseTo(greyAlpha(0.8), 6);

      // 速度 (-4, 4) は右方向 5.66 m/s → 前輪も横滑り 5.66 相当で痕を引く
      sys = new SkidMarkSystem(16);
      car = makeCar({ angle, vx: -4, vy: 4 });
      expect(emitOnce(sys, car, makeWorld())).toBe(4);
      const lat = Math.hypot(4, 4);
      expect(sys.getVehicleWheelStates('car1')![0].lastAlpha).toBeCloseTo(greyAlpha(drift(lat)), 6);
    });

    it('車種でタイヤ幅とアトラス列が変わる', () => {
      const cases: Array<[VehicleCategory, number, number, number]> = [
        ['taxi', 0.17, 0, 0.25],
        ['compact', 0.13, 0, 0.25],
        ['truck', 0.24, 0.25, 0.5],
        ['firetruck', 0.24, 0.25, 0.5],
        ['swat', 0.24, 0.25, 0.5],
        ['train', 0.28, 0.5, 0.75],
      ];
      for (const [category, halfWidth, u0, u1] of cases) {
        const sys = new SkidMarkSystem(16);
        const car = makeCar({ category });
        expect(emitOnce(sys, car, makeWorld()), category).toBe(2);
        const seg = readSegment(sys, 0);
        expect(seg[0].uv[0], category).toBeCloseTo(u0, 6);
        expect(seg[1].uv[0], category).toBeCloseTo(u1, 6);
        // 角度 0 では左右端は z 方向に ±halfWidth
        expect(seg[3].pos[2] - seg[2].pos[2], category).toBeCloseTo(halfWidth * 2, 4);
        expect(seg[1].pos[2] - seg[0].pos[2], category).toBeCloseTo(halfWidth * 2, 4);
      }
    });

    it('停車中は発行を止め、汚れが付いていれば停車中も付着を更新する', () => {
      const sys = new SkidMarkSystem(16);
      const world = makeWorld();
      const car = makeCar();
      emitOnce(sys, car, world);
      const pushed = sys.getTotalSegmentsPushed();
      car.vx = 0;
      move(car, 0.5);
      sys.updateVehicleTrails(car, world, 2);
      expect(sys.getTotalSegmentsPushed()).toBe(pushed);
      expect(sys.getVehicleWheelStates('car1')!.every((w) => !w.isEmitting)).toBe(true);

      const sys2 = new SkidMarkSystem(16);
      const coated = makeCar({ vx: 0, tireCoat: 2, skidding: false });
      sys2.updateVehicleTrails(coated, world, 1);
      expect(sys2.getVehicleWheelStates('car1')!.map((w) => w.coatType)).toEqual(['RED', 'RED', 'RED', 'RED']);
    });

    it('地面から 5cm を超えて浮くか爆発すると全輪の発行を止める（5cm ちょうどは接地扱い）', () => {
      for (const [lift, exploded, emitting] of [
        [0.05, false, true],
        [0.06, false, false],
        [0, true, false],
      ] as const) {
        const sys = new SkidMarkSystem(16);
        const world = makeWorld();
        const car = makeCar();
        sys.updateVehicleTrails(car, world, 1);
        move(car, 0.5);
        car.z = groundAt(car.x, car.y) + lift;
        car.exploded = exploded;
        sys.updateVehicleTrails(car, world, 1.1);
        expect(sys.getTotalSegmentsPushed(), `${lift} ${exploded}`).toBe(emitting ? 2 : 0);
        expect(sys.getVehicleWheelStates('car1')![3].isEmitting).toBe(emitting);
      }
    });

    it('1.5m を超える移動でリボンを切り、0.25m 未満の移動では書き込まない', () => {
      const world = makeWorld();
      /**
       * 発行を始めてから d だけ進めて更新する。
       * @param d 移動量（m）
       * @returns システムと車両
       */
      const step = (d: number) => {
        const sys = new SkidMarkSystem(16);
        const car = makeCar();
        sys.updateVehicleTrails(car, world, 1);
        // 境界値（1.5 / 0.25）は車輪の移動量をちょうどその値にする
        if (d === 1.5 || d === 0.25) moveRearExactly(car, d);
        else move(car, d);
        sys.updateVehicleTrails(car, world, 1.1);
        return { sys, car };
      };
      expect(step(1.5).sys.getTotalSegmentsPushed()).toBe(2);
      expect(step(0.25).sys.getTotalSegmentsPushed()).toBe(2);
      expect(step(0.2).sys.getTotalSegmentsPushed()).toBe(0);

      const { sys, car } = step(1.6);
      expect(sys.getTotalSegmentsPushed()).toBe(0);
      const rr = sys.getVehicleWheelStates('car1')![3];
      expect(rr.isEmitting).toBe(true); // 新しい位置から発行し直す
      expect(rr.lastPos.x).toBeCloseTo(wheelAt(car, 3).x, 6);
      move(car, 0.5);
      sys.updateVehicleTrails(car, world, 1.2);
      expect(sys.getTotalSegmentsPushed()).toBe(2);

      // 0.25m 未満の移動は前回位置を据え置き、累積して 0.25m を超えたら書き込む
      const small = step(0.2);
      move(small.car, 0.1);
      small.sys.updateVehicleTrails(small.car, world, 1.2);
      expect(small.sys.getTotalSegmentsPushed()).toBe(2);
      expect(small.sys.getVehicleWheelStates('car1')![3].cumDist).toBeCloseTo(0.3, 5);
    });

    it('進行方向が反転したらリボンを切り、真横への移動は続ける', () => {
      const world = makeWorld();
      const sys = new SkidMarkSystem(16);
      const car = makeCar();
      emitOnce(sys, car, world);
      expect(sys.getTotalSegmentsPushed()).toBe(2);
      move(car, 0.5, Math.PI); // 後退
      sys.updateVehicleTrails(car, world, 2);
      expect(sys.getTotalSegmentsPushed()).toBe(2);
      expect(sys.getVehicleWheelStates('car1')![3].isEmitting).toBe(false);

      const side = new SkidMarkSystem(16);
      const car2 = makeCar();
      side.updateVehicleTrails(car2, world, 1);
      // 真横への移動: 新しい右方向は前回の右方向と直交する（内積がちょうど 0）が、反転ではないので切らない
      move(car2, 0.5, Math.PI / 2);
      side.updateVehicleTrails(car2, world, 1.1);
      expect(side.getTotalSegmentsPushed()).toBe(2);
      const rr = side.getVehicleWheelStates('car1')![3];
      expect(rr.lastRight.x).toBeCloseTo(-1, 6);
      expect(rr.lastRight.y).toBeCloseTo(0, 6);
      move(car2, 0.5, 0);
      side.updateVehicleTrails(car2, world, 1.2);
      expect(side.getTotalSegmentsPushed()).toBe(4);

      // 真横へ動いた直後に逆向きの真横へ戻ると反転として切る
      const back = new SkidMarkSystem(16);
      const car3 = makeCar();
      back.updateVehicleTrails(car3, world, 1);
      move(car3, 0.5, Math.PI / 2);
      back.updateVehicleTrails(car3, world, 1.1);
      move(car3, 0.5, -Math.PI / 2);
      back.updateVehicleTrails(car3, world, 1.2);
      expect(back.getTotalSegmentsPushed()).toBe(2);
      expect(back.getVehicleWheelStates('car1')![3].isEmitting).toBe(false);
    });

    it('タイヤの汚れは種類ごとの色・寿命・距離で転写され、移動距離で薄れる', () => {
      const cases: Array<[0 | 1 | 2 | 3, number[], number, number]> = [
        [1, BROWN_RGB, 28, 10],
        [2, RED_RGB, 45, 16],
        [3, WHITE_RGB, 6, 12],
      ];
      for (const [coat, rgb, life, maxDist] of cases) {
        const sys = new SkidMarkSystem(16);
        const car = makeCar({ tireCoat: coat, skidding: false });
        expect(emitOnce(sys, car, makeWorld()), `coat ${coat}`).toBe(4);
        const w = sys.getVehicleWheelStates('car1')![0];
        expect(w.coatMaxDist).toBe(maxDist);
        // 毎フレーム満タンに戻ってから、その移動分だけ減る
        expect(w.coatRemainingDist).toBeCloseTo(maxDist - 0.5, 6);
        const alpha = coatAlpha(((maxDist - 0.5) / maxDist) ** 1.5);
        const seg = readSegment(sys, 0);
        expectClose(seg[2].color, [...rgb, alpha]);
        expect(seg[2].timing[1]).toBe(life);
      }
    });

    it('汚れが尽きると色が消え、1.5m 以上の瞬間移動では減らない', () => {
      const world = makeWorld();
      const sys = new SkidMarkSystem(32);
      const car = makeCar({ tireCoat: 2, skidding: false });
      sys.updateVehicleTrails(car, world, 1);
      car.tireCoat = 0;
      const w = sys.getVehicleWheelStates('car1')![3];
      expect(w.coatRemainingDist).toBe(16);

      moveRearExactly(car, 1.5);
      sys.updateVehicleTrails(car, world, 1.1);
      expect(w.coatRemainingDist).toBe(16);

      move(car, 1.0);
      sys.updateVehicleTrails(car, world, 1.2);
      expect(w.coatRemainingDist).toBeCloseTo(15, 5);

      w.coatRemainingDist = 0.4;
      move(car, 0.5);
      sys.updateVehicleTrails(car, world, 1.3);
      expect(w.coatRemainingDist).toBe(0);
      expect(w.coatType).toBeNull();
    });

    it('公園では泥、水辺では水がタイヤに付く', () => {
      const park = new SkidMarkSystem(16);
      emitOnce(park, makeCar({ skidding: false }), makeWorld({ parkFromX: 0 }));
      const pw = park.getVehicleWheelStates('car1')![0];
      expect(pw.coatType).toBe('BROWN');
      expect(pw.coatMaxDist).toBe(10);
      expectClose(readSegment(park, 0)[2].color.slice(0, 3), BROWN_RGB);

      const water = new SkidMarkSystem(16);
      emitOnce(water, makeCar({ skidding: false }), makeWorld({ waterToX: 100 }));
      const ww = water.getVehicleWheelStates('car1')![0];
      expect(ww.coatType).toBe('WHITE');
      expect(ww.coatMaxDist).toBe(12);
      expectClose(readSegment(water, 0)[2].color.slice(0, 3), WHITE_RGB);

      const road = new SkidMarkSystem(16);
      emitOnce(road, makeCar({ skidding: false }), makeWorld());
      expect(road.getVehicleWheelStates('car1')![0].coatType).toBeNull();
    });
  });
});
