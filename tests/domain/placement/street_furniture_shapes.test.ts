import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { AwningPlacement } from '../../../src/domain/placement/streetDressing';
import type { StreetLightPlacement } from '../../../src/domain/placement/streetLights';
import {
  buildAwningAndPoleMesh,
  buildFlagClothMesh,
  buildGuardrailMesh,
  flagShadowCasters,
} from '../../../src/map/environment/StreetDressingMesh';
import { describeVertices } from '../../helpers/rendering/meshText';
import { compileShader } from '../../helpers/rendering/shaderHarness';

/** どの軸にも揃わない縞の日除け */
const AWNING: AwningPlacement = {
  x: 11,
  y: 23,
  angle: 0.6,
  width: 1.6,
  depth: 1.2,
  zTop: 6,
  zBottom: 5,
  groundZ: 3,
  color: 1,
  striped: true,
};

const FLAG = { x: 12, y: 9, z: 5, angle: 0.6, color: 2 };
const ENTRANCE = { x: 7, y: 19, angle: 0.6, width: 2.4, floorZ: 3, spawnX: 0, spawnY: 0 };
const LIGHT: StreetLightPlacement = {
  edgeId: 'e',
  side: 'left',
  along: 0,
  x: 31,
  y: 17,
  z: 2,
  angle: 0.6,
  height: 5.6,
  headX: 31 + Math.cos(0.6) * 1.8,
  headY: 17 + Math.sin(0.6) * 1.8,
};

describe('斜めの通りに面する設備の形', () => {
  it.each([
    ['縞の日除け', () => buildAwningAndPoleMesh([AWNING], [])],
    ['無地の日除け', () => buildAwningAndPoleMesh([{ ...AWNING, striped: false, color: 99 }], [])],
    ['入口の扉', () => buildAwningAndPoleMesh([], [], [], [ENTRANCE])],
    ['旗の竿', () => buildAwningAndPoleMesh([], [FLAG])],
    ['街灯', () => buildAwningAndPoleMesh([], [], [], [], [LIGHT])],
    ['ガードレール', () => buildGuardrailMesh([{ x: 5, y: 8, z: 1, angleRad: 0.6, length: 4.8, slope: 0 }])],
  ])('%sの頂点と色を保つ', (_name, build) => {
    expect(describeVertices(build())).toMatchSnapshot();
  });

  it.each([
    ['日除け', [AWNING], [], [], []],
    ['旗', [], [FLAG], [], []],
    ['入口', [], [], [ENTRANCE], []],
    ['街灯', [], [], [], [LIGHT]],
  ] as const)(
    '%sが 1 つでもあれば、点字ブロックだけのメッシュとは別の名前にする',
    (_name, awnings, flags, doors, lights) => {
      const tile = { kind: 'line', x: 0, y: 0, z: 0, angle: 0, length: 1, width: 1 } as const;
      expect(buildAwningAndPoleMesh([...awnings], [...flags], [tile], doors, lights)?.name).toBe('streetAwnings');
    },
  );

  it('日除けと旗が同じ数でも、設備のあるメッシュと見なす', () => {
    expect(buildAwningAndPoleMesh([AWNING], [FLAG])?.name).toBe('streetAwnings');
  });

  it('旗の布の影は、竿から布の幅だけ伸びた薄い板で、宙に浮く', () => {
    const [, cloth] = flagShadowCasters(FLAG);
    const [c, s] = [Math.cos(0.6), Math.sin(0.6)];
    const expected = [
      [0, -0.03],
      [0.6, -0.03],
      [0.6, 0.03],
      [0, 0.03],
    ].map(([u, v]) => [12 + u * c - v * s, 9 + u * s + v * c]);
    cloth.polygon.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(expected[i][0], 9);
      expect(y).toBeCloseTo(expected[i][1], 9);
    });
    expect(cloth).toMatchObject({ height: 2.9, baseHeight: 1 });
  });

  it('旗ごとに位置・向き・色を持ち、竿から外へ布を伸ばす', () => {
    const flags = [FLAG, { x: -3, y: 4, z: 1, angle: 2.2, color: 99 }];
    const mesh = buildFlagClothMesh(flags, { value: 0 });
    if (!mesh) throw new Error('旗が作られていない');
    const colors = flags.map((f, i) => {
      const matrix = new THREE.Matrix4();
      mesh.getMatrixAt(i, matrix);
      const tip = new THREE.Vector3(1, 0, 0).applyMatrix4(matrix);
      expect(tip.x).toBeCloseTo(f.x + Math.cos(f.angle), 5);
      expect(tip.y).toBeCloseTo(f.z, 5);
      expect(tip.z).toBeCloseTo(f.y + Math.sin(f.angle), 5);
      const color = new THREE.Color();
      mesh.getColorAt(i, color);
      return color.getHexString();
    });
    expect(colors).toMatchSnapshot();
    expect([mesh.instanceMatrix.version, mesh.instanceColor?.version]).toEqual([1, 1]);
    expect(mesh.boundingSphere?.containsPoint(new THREE.Vector3(12, 7, 9))).toBe(true);
  });

  it('布は両面を描き、旗専用の揺れを差し込む', async () => {
    vi.resetModules();
    const { getAwningMaterial, getFlagClothMaterial } = await import('../../../src/map/environment/StreetDressingMesh');
    const cloth = getFlagClothMaterial({ value: 0 });
    expect(cloth.side).toBe(THREE.DoubleSide);
    expect(cloth.customProgramCacheKey()).toContain('nobori-flag-cloth');
    expect(compileShader(cloth).vertexShader).toMatchSnapshot();
    expect(getAwningMaterial()).toMatchObject({ vertexColors: true, side: THREE.DoubleSide });
  });
});
