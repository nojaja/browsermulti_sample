// @vitest-environment happy-dom
import { Mesh, MeshBasicMaterial, Sprite } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FloatingScorePool } from '../../../src/game-app/ui/FloatingScorePool';
import { WorldHudRenderer } from '../../../src/game-app/ui/WorldHudRenderer';

describe('ワールドHUDの描画オブジェクト', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('初期状態では全要素を非表示にし、矢印、名前、照準、スコアの順に描画する', () => {
    const { children } = new WorldHudRenderer().group;
    expect(children.every((child) => !child.visible)).toBe(true);
    const sprites = children.filter((child) => child instanceof Sprite);
    expect(sprites.map((sprite) => sprite.renderOrder)).toEqual([
      ...Array<number>(32).fill(30),
      ...Array<number>(8).fill(26),
    ]);
    const meshes = children.filter((child) => child instanceof Mesh);
    expect(meshes.map((mesh) => mesh.renderOrder)).toEqual([...Array<number>(9).fill(25), 27]);
    for (const mesh of meshes) {
      expect(mesh.rotation.x).toBeCloseTo(-Math.PI / 2);
    }
    for (const child of [...sprites, ...meshes]) {
      expect(child.material.transparent).toBe(true);
      expect(child.material.fog).toBe(false);
      expect(child.material.depthTest).toBe(false);
      expect(child.material.depthWrite).toBe(false);
    }
  });

  it('スコアを位置と透明度に合わせて描画し、期限を過ぎると隠す', () => {
    const renderer = new WorldHudRenderer();
    const pool = new FloatingScorePool();
    pool.spawn(10, 20, 3, 2000, 'kill_weapon', 1);
    renderer.sync(pool, [], []);

    const scores = renderer.group.children.filter(
      (child): child is Sprite => child instanceof Sprite && child.renderOrder === 30,
    );
    const [score] = scores;
    expect(scores.filter((sprite) => sprite.visible)).toEqual([score]);
    expect(score.position.toArray()).toEqual([10, 5.04, 20]);
    expect(score.scale.x).toBeCloseTo(2.4);
    expect(score.scale.y).toBeCloseTo(0.9);
    expect(score.material.opacity).toBeCloseTo(0.95);
    const texture = score.material.map;
    expect(texture).toBeTruthy();

    pool.update(0.675);
    renderer.sync(pool, [], []);
    expect(score.material.opacity).toBeCloseTo(0.275);
    expect(score.material.map).toBe(texture);

    pool.update(0.325);
    renderer.sync(pool, [], []);
    expect(score.visible).toBe(false);
  });

  it.each([
    [0, 1],
    [5, 2],
  ])('タッチ点数 %i の端末では距離とズームを反映した矢印を %i 倍で描画する', (touchPoints, scale) => {
    vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: touchPoints });
    const renderer = new WorldHudRenderer();
    const pool = new FloatingScorePool();
    const arrow = {
      id: 'p2',
      worldX: 10,
      worldY: 20,
      angleRad: Math.PI / 4,
      colorHex: '#facc15',
      alpha: 0.5,
      scale: 0.75,
      distanceMeters: 20,
      isTagTarget: false,
    };
    renderer.sync(pool, [arrow], [], 2, { worldX: 5, worldY: 9, worldZ: 2, angleRad: Math.PI / 3 });

    const meshes = renderer.group.children.filter((child): child is Mesh => child instanceof Mesh && child.visible);
    expect(meshes.map((mesh) => mesh.renderOrder)).toEqual([25, 27]);
    const [direction, aim] = meshes;
    expect(direction.position.toArray()).toEqual([10, 0.45, 20]);
    expect(direction.rotation.z).toBeCloseTo((-3 * Math.PI) / 4);
    expect(direction.scale.toArray()).toEqual(Array<number>(3).fill(1.5 * scale));
    expect(direction.material).toBeInstanceOf(MeshBasicMaterial);
    const material = direction.material as MeshBasicMaterial;
    expect(material.color.getHexString()).toBe('facc15');
    expect(material.opacity).toBe(0.5);
    expect(aim.position.toArray()).toEqual([5, 2.65, 9]);
    expect(aim.rotation.z).toBeCloseTo(-Math.PI / 3);
    expect(aim.scale.toArray()).toEqual([2, 2, 2]);

    renderer.sync(pool, [{ ...arrow, alpha: 0.001 }], [], 2, null);
    expect(direction.visible).toBe(false);
    expect(aim.visible).toBe(false);
  });

  it.each([
    [0, 1],
    [5, 2],
  ])('タッチ点数 %i の端末ではズーム補正済みネームタグを %i 倍で描画する', (touchPoints, scale) => {
    vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: touchPoints });
    const renderer = new WorldHudRenderer();
    const pool = new FloatingScorePool();
    const tag = { id: 'p2', name: 'Enemy', worldX: 3, worldY: 7, worldZ: 2, colorHex: '#facc15', inVehicle: false };
    renderer.sync(pool, [], [tag], 2);
    const [sprite] = renderer.group.children.filter(
      (child): child is Sprite => child instanceof Sprite && child.renderOrder === 26,
    );
    expect(sprite.visible).toBe(true);
    expect(sprite.position.toArray()).toEqual([3, 2.5, 7]);
    expect(sprite.scale.toArray()).toEqual([18 * scale, 3.4 * scale, 1]);
    const { map: initialTexture, version } = sprite.material;
    expect(initialTexture).toBeTruthy();
    expect(version).toBeGreaterThan(0);

    renderer.sync(pool, [], [tag]);
    expect(sprite.material.map).toBe(initialTexture);
    expect(sprite.material.version).toBe(version);

    renderer.sync(pool, [], [{ ...tag, colorHex: '#ffffff' }]);
    expect(sprite.material.map).not.toBe(initialTexture);
    renderer.sync(pool, [], [tag]);
    expect(sprite.material.map).toBe(initialTexture);

    renderer.sync(pool, [], []);
    expect(sprite.visible).toBe(false);
  });
});
