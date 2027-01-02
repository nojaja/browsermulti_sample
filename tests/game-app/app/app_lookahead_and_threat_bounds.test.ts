import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { parseAssetsManifest } from '../../../src/game-app/app/AssetManifest';
import { type CeilingWorld, sampleCeilings, travelHeading } from '../../../src/game-app/app/CeilingLookahead';
import { type CrowActorWorld, createCrowActorSource } from '../../../src/game-app/app/CrowActorSource';

const CAMERA_Y = 50;

/**
 * 地面の高さだけを決めたワールド
 * @param groundAt 地面の高さ
 * @returns ワールド
 */
function groundWorld(groundAt: (x: number, y: number) => number): CeilingWorld {
  return {
    getGroundElevationAt: groundAt,
    /**
     * 建物の中か
     * @returns 常に false
     */
    isInsideBuilding: () => false,
  };
}

/**
 * 高さ 8m の床版
 * @param x 中心 X [m]
 * @param y 中心 Y [m]
 * @param w X 方向の幅 [m]
 * @param d Y 方向の幅 [m]
 * @returns ワールドのグループ
 */
function deck(x: number, y: number, w: number, d: number): THREE.Group {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d));
  mesh.position.set(x, 8, y);
  const group = new THREE.Group();
  group.add(mesh);
  group.updateMatrixWorld(true);
  return group;
}

describe('天井の先読みの向きと端', () => {
  const flat = groundWorld(() => 0);
  const head = new THREE.Vector3(0, 0.8, 100);

  it('東を向いているとき、北（-Y）は左、南（+Y）は右の向きで調べる', () => {
    /**
     * 覆われている向きの番号
     * @param y 床版の中心 Y [m]
     * @returns 向き（0 = 前、1 = 左、2 = 右）
     */
    const lanesUnder = (y: number): number[] => {
      const { covered } = sampleCeilings(head, 0, CAMERA_Y, flat, deck(0, y, 10, 20));
      return [...new Set(covered.flatMap((isCovered, i) => (isCovered ? [i % 3] : [])))];
    };
    expect(lanesUnder(80)).toEqual([1]);
    expect(lanesUnder(120)).toEqual([2]);
  });

  it('左右の点の路面は、その点の Y 座標の高さを使う', () => {
    const slope = groundWorld((_x, y) => (y - 100) / 8);
    const { floors } = sampleCeilings(head, 0, CAMERA_Y, slope, new THREE.Group());
    const right = floors.filter((_, i) => i % 3 === 2);
    expect(right.slice(0, 3).map((z) => Number(z.toFixed(6)))).toEqual([1.3, 1.8, 2.3]);
  });

  it('調べる範囲の端の 1 点だけが覆われていても、その先が続いているとはみなさない', () => {
    const { covered } = sampleCeilings(head, 0, CAMERA_Y, flat, deck(49, 100, 20, 20));
    expect(covered.some(Boolean)).toBe(false);
  });

  it('ちょうど 3m の下がりは路面の続きとみなし、超えたら途切れたとみなす', () => {
    /**
     * 高さ z の台から地上へ降りた、最初の点の路面
     * @param z 台の高さ [m]
     * @returns 頭の高さ [m]
     */
    const firstFloor = (z: number): number =>
      sampleCeilings(new THREE.Vector3(0, z + 0.8, 0), 0, CAMERA_Y, flat, new THREE.Group()).floors[0];
    expect(firstFloor(3)).toBe(0.8);
    expect(firstFloor(3.1)).toBeCloseTo(3.9, 9);
  });

  it('ちょうど 0.5m/s では、まだ体の向きを進行方向とする', () => {
    expect(travelHeading({ vx: 0.5, vy: 0, angle: 1 })).toBe(1);
    expect(travelHeading({ vx: 0.51, vy: 0, angle: 1 })).toBe(0);
  });
});

describe('鳥が驚く相手の写し', () => {
  it('256 件を超えて集めても、先に集めた相手を忘れない', () => {
    const pedestrians = Array.from({ length: 300 }, (_, i) => ({ x: i * 10, y: 5, alive: true }));
    const world: CrowActorWorld = {
      vehicles: new Map(),
      players: new Map(),
      npcManager: { pedestrians },
    };
    const source = createCrowActorSource(() => world);
    source.refresh();
    const found = [0, 255, 256, 299].map((i) => {
      const out = { x: -1, y: -1 };
      return source.findNearest(i * 10, 5, 3, out) ? out : null;
    });
    expect(found).toEqual([0, 2550, 2560, 2990].map((x) => ({ x, y: 5 })));
  });
});

describe('アセット一覧の空行', () => {
  const header = 'path,category,source,url,author,license,license_url,attribution,notes';
  const row = 'a.png,sprite,src,https://example.com,me,CC0,https://example.com/l,no,memo';

  it('見出しの前に空白だけの行があっても、見出しを中身として読まない', () => {
    const entries = parseAssetsManifest(`   \n${header}\n${row}\n`);
    expect(entries.map((e) => e.assetPath)).toEqual(['a.png']);
  });

  it('空・見出しだけなら空になる', () => {
    expect([parseAssetsManifest(''), parseAssetsManifest(header)]).toEqual([[], []]);
  });
});
