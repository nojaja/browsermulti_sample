// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DESTINATION_MARKER_COLORS, DestinationMarkerVfx } from '../../../../src/game-app/engine/vfx/DestinationMarkerVfx';
import { installRecordingCanvas2d, type RecordingCanvas2d } from '../../../helpers/rendering/recordingCanvas2d';

/** 既定の一辺 [m] */
const SIZE = 7;
/** 光柱の高さ [m] */
const PILLAR_HEIGHT = 11.5;
/** シェブロンの基準高さ [m] */
const CHEVRON_Y = 7.2;

/** マーカーの各レイヤー（group の子の並び順） */
interface MarkerLayers {
  glow: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  frame: THREE.Mesh;
  frameMat: THREE.MeshBasicMaterial;
  pillar: THREE.Mesh;
  pillarMat: THREE.ShaderMaterial;
  points: THREE.Points;
  pointsMat: THREE.PointsMaterial;
  chevron: THREE.Sprite;
  chevronMat: THREE.SpriteMaterial;
}

/**
 * マーカーの各レイヤーを取り出す
 * @param marker マーカー
 * @returns レイヤー
 */
function layersOf(marker: DestinationMarkerVfx): MarkerLayers {
  const [glow, frame, pillar, points, chevron] = marker.group.children as [
    THREE.Mesh,
    THREE.Mesh,
    THREE.Mesh,
    THREE.Points,
    THREE.Sprite,
  ];
  return {
    glow,
    glowMat: glow.material as THREE.MeshBasicMaterial,
    frame,
    frameMat: frame.material as THREE.MeshBasicMaterial,
    pillar,
    pillarMat: pillar.material as THREE.ShaderMaterial,
    points,
    pointsMat: points.material as THREE.PointsMaterial,
    chevron,
    chevronMat: chevron.material as THREE.SpriteMaterial,
  };
}

/**
 * スケールの x/y/z を配列で返す
 * @param o 対象
 * @returns [x, y, z]
 */
function scaleOf(o: THREE.Object3D): number[] {
  return [o.scale.x, o.scale.y, o.scale.z];
}

/**
 * 数値配列を近似比較する
 * @param actual 実際の値
 * @param expected 期待値
 */
function expectClose(actual: ArrayLike<number>, expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  for (const [i, v] of expected.entries()) expect(actual[i]).toBeCloseTo(v, 6);
}

/**
 * マーカーの演出用乱数（線形合同法・初期シード 1337）を再現する
 * @returns 乱数を返す関数
 */
function visualRand(): () => number {
  let seed = 1337;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

/**
 * 粒子 1 個分の再放出（respawnParticle と同じ乱数の使い方）を再現する
 * @param rand 乱数
 * @param size マーカーの一辺
 * @returns 粒子
 */
function respawned(rand: () => number, size: number) {
  const half = size * 0.44;
  const x = (rand() * 2 - 1) * half;
  const z = (rand() * 2 - 1) * half;
  const life = 1.1 + rand() * 1.1;
  const speedY = 2.6 + rand() * 2.4;
  const phase = rand() * Math.PI * 2;
  const driftRadius = 0.2 + rand() * 0.45;
  return { x, y: 0.15, z, age: 0, life, speedY, phase, driftRadius };
}

/**
 * 粒子の位置バッファを返す
 * @param layers レイヤー
 * @returns 位置バッファ
 */
function positionsOf(layers: MarkerLayers): Float32Array {
  return (layers.points.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DestinationMarkerVfx のテクスチャ', () => {
  /**
   * 記録用の 2D コンテキストでマーカーを作る
   * @returns 記録とマーカー
   */
  function build(): { canvas: RecordingCanvas2d; marker: DestinationMarkerVfx } {
    const canvas = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    return { canvas, marker: new DestinationMarkerVfx() };
  }

  it('接地フレーム・地面グロウ・シェブロン・スパークルの順に 256/128/128/64 px のキャンバスへ描く', () => {
    const { canvas } = build();
    expect(canvas.canvases.map((c) => [c.width, c.height])).toEqual([
      [256, 256],
      [128, 128],
      [128, 128],
      [64, 64],
    ]);
  });

  it('接地フレームは外縁グロウ・本線・4 隅のブラケットを描く', () => {
    const { canvas } = build();
    expect(canvas.opsOf(0)).toEqual([
      'clearRect(0,0,256,256)',
      'save()',
      'strokeStyle=rgba(255, 255, 255, 0.25)',
      'lineWidth=28',
      'shadowColor=rgba(255, 255, 255, 0.85)',
      'shadowBlur=18',
      'strokeRect(28,28,200,200)',
      'strokeStyle=rgba(255, 255, 255, 0.88)',
      'lineWidth=10',
      'shadowBlur=8',
      'strokeRect(28,28,200,200)',
      'strokeStyle=#FFFFFF',
      'lineWidth=14',
      'shadowBlur=10',
      'beginPath()',
      'moveTo(28,62)',
      'lineTo(28,28)',
      'lineTo(62,28)',
      'moveTo(194,28)',
      'lineTo(228,28)',
      'lineTo(228,62)',
      'moveTo(228,194)',
      'lineTo(228,228)',
      'lineTo(194,228)',
      'moveTo(62,228)',
      'lineTo(28,228)',
      'lineTo(28,194)',
      'stroke()',
      'restore()',
    ]);
  });

  it.each([
    {
      name: '地面グロウは中心から外へ減衰する円形グラデーションで塗る',
      index: 1,
      ops: [
        'clearRect(0,0,128,128)',
        'createRadialGradient(64,64,10.24,64,64,61.44)',
        'grad.addColorStop(0,rgba(255, 255, 255, 0.60))',
        'grad.addColorStop(0.45,rgba(255, 255, 255, 0.25))',
        'grad.addColorStop(0.8,rgba(255, 255, 255, 0.06))',
        'grad.addColorStop(1,rgba(255, 255, 255, 0.0))',
        'fillStyle=[object Object]',
        'fillRect(0,0,128,128)',
      ],
    },
    {
      name: 'スパークルは中心が最も明るい円形グラデーションで塗る',
      index: 3,
      ops: [
        'clearRect(0,0,64,64)',
        'createRadialGradient(32,32,0,32,32,32)',
        'grad.addColorStop(0,rgba(255, 255, 255, 1.0))',
        'grad.addColorStop(0.3,rgba(255, 255, 255, 0.75))',
        'grad.addColorStop(0.7,rgba(255, 255, 255, 0.18))',
        'grad.addColorStop(1,rgba(255, 255, 255, 0.0))',
        'fillStyle=[object Object]',
        'fillRect(0,0,64,64)',
      ],
    },
  ])('$name', ({ index, ops }) => {
    const { canvas } = build();
    expect(canvas.opsOf(index)).toEqual(ops);
  });

  it('シェブロンは下向き V 字を外側グロウとコアの 2 回描く', () => {
    const { canvas } = build();
    const vee = ['beginPath()', 'moveTo(26,36)', 'lineTo(64,86)', 'lineTo(102,36)', 'stroke()'];
    expect(canvas.opsOf(2)).toEqual([
      'clearRect(0,0,128,128)',
      'save()',
      'lineCap=round',
      'lineJoin=round',
      'shadowColor=rgba(255, 255, 255, 0.95)',
      'shadowBlur=16',
      'strokeStyle=rgba(255, 255, 255, 0.55)',
      'lineWidth=22',
      ...vee,
      'strokeStyle=#FFFFFF',
      'lineWidth=10',
      ...vee,
      'restore()',
    ]);
  });

  it('2D コンテキストが得られなくても描画を飛ばしてテクスチャを作る', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const layers = layersOf(new DestinationMarkerVfx());
    const textures = [layers.glowMat.map, layers.frameMat.map, layers.chevronMat.map, layers.pointsMat.map];
    for (const tex of textures) {
      expect(tex).toBeInstanceOf(THREE.CanvasTexture);
      expect([tex?.minFilter, tex?.magFilter]).toEqual([THREE.LinearFilter, THREE.LinearFilter]);
    }
  });
});

describe('DestinationMarkerVfx の初期構成', () => {
  it('非表示の group に グロウ・フレーム・光柱・粒子・シェブロンを描画順つきで並べる', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    expect(marker.group.visible).toBe(false);
    expect(marker.group.children).toHaveLength(6);
    expect([l.glow.renderOrder, l.pillar.renderOrder, l.frame.renderOrder, l.points.renderOrder]).toEqual([
      10, 11, 12, 13,
    ]);
    expect(l.chevron.renderOrder).toBe(14);
    expect([l.glow.rotation.x, l.frame.rotation.x]).toEqual([-Math.PI / 2, -Math.PI / 2]);
    expect([l.glow.position.y, l.frame.position.y, l.pillar.position.y]).toEqual([0.022, 0.038, 0.038]);
    expect(l.points.frustumCulled).toBe(false);
    expect(scaleOf(l.chevron)).toEqual([2.8, 2.8, 1]);
    expect(l.chevron.position.y).toBe(CHEVRON_Y);
    expect(marker.isActive()).toBe(false);
    expect(marker.getState()).toBe('hidden');
  });

  it('既定の一辺 7m でフレーム・グロウ（1.45 倍）・光柱（0.92 倍）の大きさを決める', () => {
    const l = layersOf(new DestinationMarkerVfx());
    expect(scaleOf(l.frame)).toEqual([SIZE, SIZE, 1]);
    expectClose(scaleOf(l.glow), [SIZE * 1.45, SIZE * 1.45, 1]);
    expectClose(scaleOf(l.pillar), [SIZE * 0.92, 1, SIZE * 0.92]);
  });

  it('各レイヤーは加算合成・深度書き込みなし・霧の影響なしで、既定の色と不透明度を持つ', () => {
    const l = layersOf(new DestinationMarkerVfx());
    const mats = [l.glowMat, l.frameMat, l.pillarMat, l.pointsMat, l.chevronMat];
    for (const m of mats) {
      expect([m.transparent, m.blending, m.depthTest, m.depthWrite, m.fog]).toEqual([
        true,
        THREE.AdditiveBlending,
        true,
        false,
        false,
      ]);
    }
    expect(l.glowMat.color.getHexString()).toBe(new THREE.Color(DESTINATION_MARKER_COLORS.sell.falloff).getHexString());
    expect(l.frameMat.color.getHexString()).toBe(
      new THREE.Color(DESTINATION_MARKER_COLORS.sell.primary).getHexString(),
    );
    expect(l.pointsMat.color.getHexString()).toBe(new THREE.Color(DESTINATION_MARKER_COLORS.sell.core).getHexString());
    expect(l.chevronMat.color.getHexString()).toBe(new THREE.Color(DESTINATION_MARKER_COLORS.sell.core).getHexString());
    expect((l.pillarMat.uniforms.uColor.value as THREE.Color).getHexString()).toBe(
      new THREE.Color(DESTINATION_MARKER_COLORS.sell.primary).getHexString(),
    );
    expect([l.glowMat.opacity, l.frameMat.opacity, l.pointsMat.opacity, l.chevronMat.opacity]).toEqual([
      0.35, 1, 0.9, 0.95,
    ]);
    expect([l.pillarMat.uniforms.uTime.value, l.pillarMat.uniforms.uOpacity.value]).toEqual([0, 0.42]);
    expect(l.pillarMat.side).toBe(THREE.DoubleSide);
    expect([l.pointsMat.size, l.pointsMat.sizeAttenuation]).toEqual([0.65, true]);
  });

  it('光柱は一辺 1m・高さ 11.5m の上下が開いた角柱で、接地面から上へ伸びる', () => {
    const l = layersOf(new DestinationMarkerVfx());
    const geo = l.pillar.geometry as THREE.CylinderGeometry;
    expect(geo.parameters).toMatchObject({
      radiusTop: Math.SQRT1_2,
      radiusBottom: Math.SQRT1_2,
      height: PILLAR_HEIGHT,
      radialSegments: 4,
      heightSegments: 1,
      openEnded: true,
    });
    geo.computeBoundingBox();
    const box = geo.boundingBox as THREE.Box3;
    expectClose([box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z], [-0.5, 0, -0.5, 0.5, 11.5, 0.5]);
  });

  it('光柱のシェーダは色・時刻・不透明度の uniform を使う', () => {
    const l = layersOf(new DestinationMarkerVfx());
    expect(l.pillarMat.fragmentShader).toContain('uniform vec3 uColor;');
    expect(l.pillarMat.fragmentShader).toContain('uniform float uTime;');
    expect(l.pillarMat.fragmentShader).toContain('uniform float uOpacity;');
    expect(l.pillarMat.vertexShader).toContain('vUv = uv;');
  });

  it('粒子バッファは 24 個分（72 要素）を確保する', () => {
    const l = layersOf(new DestinationMarkerVfx());
    expect(positionsOf(l)).toHaveLength(72);
  });
});

/**
 * 色を 16 進文字列にする
 * @param c 色
 * @returns 16 進文字列
 */
function hex(c: THREE.Color): string {
  return c.getHexString();
}

describe('DestinationMarkerVfx の色替え', () => {
  it('目的地の種類ごとに全レイヤーの色を替え、元の種類に戻すと元の色になる', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    for (const kind of ['pickup', 'dropoff', 'sell'] as const) {
      marker.setKind(kind);
      const { core, primary, falloff } = DESTINATION_MARKER_COLORS[kind];
      expect(hex(l.frameMat.color)).toBe(hex(new THREE.Color(primary)));
      expect(hex(l.pillarMat.uniforms.uColor.value as THREE.Color)).toBe(hex(new THREE.Color(primary)));
      expect((l.pillarMat.uniforms.uCore.value as THREE.Color).getHexString(THREE.LinearSRGBColorSpace)).toBe(
        core.slice(1).toLowerCase(),
      );
      expect(hex(l.glowMat.color)).toBe(hex(new THREE.Color(falloff)));
      expect(hex(l.chevronMat.color)).toBe(hex(new THREE.Color(core)));
      expect(hex(l.pointsMat.color)).toBe(hex(new THREE.Color(core)));
    }
    expect(new Set(Object.values(DESTINATION_MARKER_COLORS).map((p) => p.primary)).size).toBe(3);
  });
});

describe('DestinationMarkerVfx の表示と移動', () => {
  it('ゲーム座標 (x, y, 標高) を Three.js の (x, 標高, y) へ置き、向きは符号を反転する', () => {
    const marker = new DestinationMarkerVfx();
    marker.show(10, 20, 3, 0.5, 5);
    expect(marker.group.position.toArray()).toEqual([10, 3, 20]);
    expect(marker.group.rotation.y).toBe(-0.5);
    expect(marker.group.visible).toBe(true);
    expect(marker.getState()).toBe('spawn');
    expect(marker.isActive()).toBe(true);
    const l = layersOf(marker);
    expect(scaleOf(l.frame)).toEqual([5, 5, 1]);
    expectClose(scaleOf(l.glow), [5 * 1.45, 5 * 1.45, 1]);
    expectClose(scaleOf(l.pillar), [5 * 0.92, 1, 5 * 0.92]);
  });

  it('向きと大きさを省略すると 0 rad・一辺 7m で表示する', () => {
    const marker = new DestinationMarkerVfx();
    marker.show(1, 2, 3);
    expect(marker.group.rotation.y).toBe(-0);
    expect(scaleOf(layersOf(marker).frame)).toEqual([SIZE, SIZE, 1]);
  });

  it('setTransform は位置と向きだけを変え、出現演出をやり直さない', () => {
    const marker = new DestinationMarkerVfx();
    marker.show(0, 0, 0);
    marker.update(0.1);
    marker.setTransform(4, 5, 6, 1.2);
    expect(marker.group.position.toArray()).toEqual([4, 6, 5]);
    expect(marker.group.rotation.y).toBe(-1.2);
    marker.setTransform(7, 8, 9);
    expect(marker.group.rotation.y).toBe(-0);
    expect(marker.getState()).toBe('spawn');
  });

  it('表示すると粒子を底面の範囲に散らし、初期の経過時間に応じた高さへ置く', () => {
    const marker = new DestinationMarkerVfx();
    marker.show(0, 0, 0, 0, 6);
    const rand = visualRand();
    const expected: number[] = [];
    for (let i = 0; i < 24; i++) {
      const p = respawned(rand, 6);
      const age = rand() * p.life * 0.7;
      expected.push(p.x, (age / p.life) * (PILLAR_HEIGHT * 0.78), p.z);
    }
    expectClose(positionsOf(layersOf(marker)), expected);
  });
});

describe('DestinationMarkerVfx の出現演出', () => {
  it('0.34 秒かけてフレームが弾みながら広がり、各レイヤーが現れる', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    marker.show(0, 0, 0, 0, 4);
    marker.update(0.085);
    const t = 0.25;
    const x = t - 1;
    const ease = 1 + 2.70158 * x * x * x + 1.70158 * x * x;
    const frameScale = 4 * ease;
    expectClose(scaleOf(l.frame), [frameScale, frameScale, 1]);
    expect(l.frameMat.opacity).toBeCloseTo(t, 9);
    expectClose(scaleOf(l.glow), [frameScale * 1.45, frameScale * 1.45, 1]);
    expect(l.glowMat.opacity).toBeCloseTo(0.34 * t, 9);
    expectClose(scaleOf(l.pillar), [4 * 0.92, 0.1 + 0.9 * t, 4 * 0.92]);
    expect(l.pillarMat.uniforms.uOpacity.value).toBeCloseTo(0.42 * t, 9);
    expect(l.chevron.position.y).toBeCloseTo(CHEVRON_Y + (1 - t) * (1 - t) * 4.5, 9);
    expect(l.chevronMat.opacity).toBeCloseTo(t, 9);
    expect(l.pointsMat.opacity).toBeCloseTo(0.9 * t, 9);
    expect(l.pillarMat.uniforms.uTime.value).toBeCloseTo(0.085, 9);
    expect(marker.getState()).toBe('spawn');
  });

  it('0.34 秒に達すると常駐状態へ移り、最終形で止まる', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    marker.show(0, 0, 0, 0, 4);
    for (let i = 0; i < 3; i++) marker.update(0.1);
    expect(marker.getState()).toBe('spawn');
    marker.update(0.04);
    expect(marker.getState()).toBe('idle');
    expectClose(scaleOf(l.frame), [4, 4, 1]);
    expect(l.frameMat.opacity).toBeCloseTo(1, 9);
    expect(l.chevron.position.y).toBeCloseTo(CHEVRON_Y, 9);
  });

  it('1 フレームの経過時間は 0〜0.1 秒に丸める', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    marker.show(0, 0, 0);
    marker.update(-1);
    expect(l.pillarMat.uniforms.uTime.value).toBe(0);
    expect(l.frameMat.opacity).toBe(0);
    marker.update(5);
    expect(l.pillarMat.uniforms.uTime.value).toBeCloseTo(0.1, 9);
    expect(l.frameMat.opacity).toBeCloseTo(0.1 / 0.34, 9);
  });

  it('非表示の間は更新しない', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    marker.update(0.05);
    expect(l.pillarMat.uniforms.uTime.value).toBe(0);
    expect(l.frameMat.opacity).toBe(1);
  });
});

/**
 * 常駐状態まで進めたマーカーを作る
 * @param size 一辺
 * @returns マーカーとレイヤーと経過時間
 */
function idleMarker(size = 4) {
  const marker = new DestinationMarkerVfx();
  marker.show(0, 0, 0, 0, size);
  for (let i = 0; i < 4; i++) marker.update(0.1);
  return { marker, l: layersOf(marker), time: 0.4 };
}

describe('DestinationMarkerVfx の常駐演出', () => {
  it('周期 1.8 秒で脈動し、シェブロンは上下に揺れる', () => {
    const { marker, l } = idleMarker(4);
    marker.update(0.05);
    const time = 0.45;
    const pulse = 0.5 + 0.5 * Math.sin(time * ((Math.PI * 2) / 1.8));
    expectClose(scaleOf(l.frame), [4 * (0.97 + 0.06 * pulse), 4 * (0.97 + 0.06 * pulse), 1]);
    expect(l.frameMat.opacity).toBeCloseTo(0.78 + 0.22 * pulse, 6);
    expectClose(scaleOf(l.glow), [4 * (1.42 + 0.12 * pulse), 4 * (1.42 + 0.12 * pulse), 1]);
    expect(l.glowMat.opacity).toBeCloseTo(0.28 + 0.1 * pulse, 6);
    expectClose(scaleOf(l.pillar), [4 * 0.92, 1, 4 * 0.92]);
    expect(l.pillarMat.uniforms.uOpacity.value).toBeCloseTo(0.36 + 0.08 * pulse, 6);
    expect(l.chevron.position.y).toBeCloseTo(CHEVRON_Y + Math.sin(time * 3.1) * 0.65, 6);
    expect(l.chevronMat.opacity).toBeCloseTo(0.92 + 0.08 * pulse, 6);
    expect(l.pointsMat.opacity).toBe(0.9);
    expect(marker.getState()).toBe('idle');
  });
});

describe('DestinationMarkerVfx の消滅演出', () => {
  it('到達時は一瞬光ってから拡散してフェードし、光柱は上へ伸びて 0.32 秒で非表示になる', () => {
    const { marker, l } = idleMarker(4);
    marker.hide('reached');
    expect(marker.getState()).toBe('despawn_reached');
    marker.update(0.032);
    expect(l.frameMat.opacity).toBe(1);
    marker.update(0.048);
    const t = 0.25;
    const fade = 1 - t;
    const expand = 4 * (1 + 0.48 * t);
    expectClose(scaleOf(l.frame), [expand, expand, 1]);
    expect(l.frameMat.opacity).toBeCloseTo(fade / 0.8, 6);
    expectClose(scaleOf(l.glow), [expand * 1.45, expand * 1.45, 1]);
    expect(l.glowMat.opacity).toBeCloseTo(0.4 * fade, 6);
    expectClose(scaleOf(l.pillar), [4 * (0.92 + 0.25 * t), 1 + 0.8 * t, 4 * (0.92 + 0.25 * t)]);
    expect(l.pillarMat.uniforms.uOpacity.value).toBeCloseTo(0.48 * fade, 6);
    expect(l.chevron.position.y).toBeCloseTo(CHEVRON_Y + t * 3.5, 6);
    expect(l.chevronMat.opacity).toBeCloseTo(fade, 6);
    expect(l.pointsMat.opacity).toBeCloseTo(0.9 * fade, 6);
    marker.update(0.1);
    marker.update(0.1);
    expect(marker.isActive()).toBe(true);
    marker.update(0.05);
    expect(marker.getState()).toBe('hidden');
    expect(marker.group.visible).toBe(false);
  });

  it('到達の消滅演出は経過 0.2 未満（0.064 秒未満）まで不透明度 1 を保つ', () => {
    const { marker, l } = idleMarker(4);
    marker.hide('reached');
    marker.update(0.0639);
    expect(l.frameMat.opacity).toBe(1);
    marker.update(0.0002);
    expect(l.frameMat.opacity).toBeCloseTo((1 - 0.0641 / 0.32) / 0.8, 6);
  });

  it('キャンセル時はフラッシュせず 0.22 秒でフェードして非表示になる（理由の既定はキャンセル）', () => {
    const { marker, l } = idleMarker(4);
    const frameScale = scaleOf(l.frame);
    marker.hide();
    expect(marker.getState()).toBe('despawn_cancelled');
    marker.update(0.055);
    const fade = 0.75;
    expect(l.frameMat.opacity).toBeCloseTo(0.85 * fade, 6);
    expect(l.glowMat.opacity).toBeCloseTo(0.3 * fade, 6);
    expect(l.pillarMat.uniforms.uOpacity.value).toBeCloseTo(0.38 * fade, 6);
    expect(l.chevronMat.opacity).toBeCloseTo(0.9 * fade, 6);
    expect(l.pointsMat.opacity).toBeCloseTo(0.85 * fade, 6);
    expect(scaleOf(l.frame)).toEqual(frameScale);
    marker.update(0.1);
    expect(marker.isActive()).toBe(true);
    marker.update(0.07);
    expect(marker.getState()).toBe('hidden');
    expect(marker.group.visible).toBe(false);
  });

  it('非表示・消滅演出中の hide は状態を変えない', () => {
    const marker = new DestinationMarkerVfx();
    marker.hide('reached');
    expect(marker.getState()).toBe('hidden');
    marker.show(0, 0, 0);
    marker.hide('reached');
    marker.update(0.1);
    marker.hide('cancelled');
    expect(marker.getState()).toBe('despawn_reached');
    marker.update(0.1);
    marker.update(0.1);
    marker.update(0.05);
    expect(marker.getState()).toBe('hidden');
    marker.show(0, 0, 0);
    marker.hide('cancelled');
    marker.hide('reached');
    expect(marker.getState()).toBe('despawn_cancelled');
  });

  it('消滅中に再表示すると出現演出からやり直す', () => {
    const marker = new DestinationMarkerVfx();
    marker.show(0, 0, 0);
    marker.hide();
    marker.show(1, 1, 1);
    expect(marker.getState()).toBe('spawn');
    marker.update(0.1);
    expect(layersOf(marker).frameMat.opacity).toBeCloseTo(0.1 / 0.34, 9);
  });
});

describe('DestinationMarkerVfx の粒子', () => {
  it('粒子は速度で上昇し、時刻と位相に応じて水平に揺れる', () => {
    const marker = new DestinationMarkerVfx();
    marker.show(0, 0, 0, 0, 6);
    const rand = visualRand();
    const p = respawned(rand, 6);
    const age = rand() * p.life * 0.7;
    const y0 = (age / p.life) * (PILLAR_HEIGHT * 0.78);
    marker.update(0.02);
    const pos = positionsOf(layersOf(marker));
    const time = 0.02;
    expect(pos[0]).toBeCloseTo(p.x + Math.sin(time * 2.2 + p.phase) * p.driftRadius * 0.02, 5);
    expect(pos[1]).toBeCloseTo(y0 + p.speedY * 0.02, 5);
    expect(pos[2]).toBeCloseTo(p.z + Math.cos(time * 1.9 + p.phase) * p.driftRadius * 0.02, 5);
  });

  it('寿命を迎えた粒子は放出中なら底面から出直し、放出を止めたら画面外へ退避する', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    marker.show(0, 0, 0, 0, 6);
    for (let i = 0; i < 25; i++) marker.update(0.1);
    const ys = Array.from({ length: 24 }, (_, i) => positionsOf(l)[i * 3 + 1]);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0.15);
    expect(Math.max(...ys)).toBeLessThan(PILLAR_HEIGHT);
    const half = 6 * 0.44 + 0.65 * 2.2;
    for (let i = 0; i < 24; i++) {
      expect(Math.abs(positionsOf(l)[i * 3])).toBeLessThanOrEqual(half);
      expect(Math.abs(positionsOf(l)[i * 3 + 2])).toBeLessThanOrEqual(half);
    }
    marker.hide('reached');
    for (let i = 0; i < 3; i++) marker.update(0.1);
    expect(marker.isActive()).toBe(true);
    const afterHide = Array.from({ length: 24 }, (_, i) => positionsOf(l)[i * 3 + 1]);
    expect(afterHide.some((y) => y === -100)).toBe(true);
    expect(afterHide.every((y) => y === -100 || y > 0)).toBe(true);
  });

  it('更新のたびに粒子の位置バッファへ書き込んで再転送を要求する', () => {
    const marker = new DestinationMarkerVfx();
    const attr = layersOf(marker).points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const before = attr.version;
    marker.show(0, 0, 0);
    expect(attr.version).toBe(before + 1);
    marker.update(0.016);
    expect(attr.version).toBe(before + 2);
  });
});

describe('DestinationMarkerVfx の解放', () => {
  it('全ジオメトリ・マテリアル・テクスチャを解放する', () => {
    const marker = new DestinationMarkerVfx();
    const l = layersOf(marker);
    const targets = [
      l.frame.geometry,
      l.frameMat.map,
      l.frameMat,
      l.glow.geometry,
      l.glowMat.map,
      l.glowMat,
      l.pillar.geometry,
      l.pillarMat,
      l.chevronMat.map,
      l.chevronMat,
      l.points.geometry,
      l.pointsMat.map,
      l.pointsMat,
    ] as Array<{ dispose: () => void }>;
    const spies = targets.map((t) => vi.spyOn(t, 'dispose'));
    marker.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});

describe('DestinationMarkerVfx の文字', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('文字を渡すと上に描き、同じ文字では描き直さず、null で消す', () => {
    const canvas = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const marker = new DestinationMarkerVfx();
    const label = marker.group.children[5] as THREE.Sprite;
    expect(label.visible).toBe(false);

    marker.setLabel('3/12');
    expect(label.visible).toBe(true);
    expect(label.position.y).toBeGreaterThan(CHEVRON_Y);
    const drawn = canvas.log.filter((op) => op.startsWith('fillText'));
    expect(drawn).toEqual(['fillText(3/12,128,128)']);
    const map = label.material.map;
    marker.setLabel('3/12');
    expect(label.material.map).toBe(map);

    const dispose = vi.spyOn(map as THREE.Texture, 'dispose');
    marker.setLabel('4/12');
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(label.material.map).not.toBe(map);
    marker.setLabel(null);
    expect(label.visible).toBe(false);
    marker.dispose();
  });
});

describe('路面に沿わせる枠', () => {
  const [X, Y, Z] = [10, 20, 3];
  /** 枠の半辺 [m] */
  const HALF = 4;
  /** 枠・照り返しの、平らな地面での高さ [m] */
  const FLAT_Y = { frame: 0.038, glow: 0.022 };

  beforeEach(() => {
    installRecordingCanvas2d(HTMLCanvasElement.prototype);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * 平らな地面の 1 か所だけが盛り上がった路面で、枠を表示する
   * @param u 盛り上がりの位置（枠から見た右。半辺に対する比）
   * @param v 盛り上がりの位置（枠から見た下。半辺に対する比）
   * @param bump 盛り上がりの高さ [m]
   * @param yaw 枠の向き [rad]
   * @returns マーカー
   */
  function showOnBump(u: number, v: number, bump: number, yaw = 0): DestinationMarkerVfx {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const bx = X + (u * c - v * s) * HALF;
    const by = Y + (u * s + v * c) * HALF;
    const marker = new DestinationMarkerVfx((x, y) => (Math.hypot(x - bx, y - by) < 0.3 ? Z + bump : Z));
    marker.show(X, Y, Z, yaw, HALF * 2);
    return marker;
  }

  it.each([
    [-1, -0.5, 0],
    [-0.5, -1, 0],
    [1, 0.5, 0],
    [0.5, 1, 0],
    [-1, 0.5, 0.4],
    [0.5, -1, 0.4],
  ])('枠の中の (%f, %f) が盛り上がっていたら、向き %f でもその高さまで持ち上げる', (u, v, yaw) => {
    const { frame, glow } = layersOf(showOnBump(u, v, 0.5, yaw));
    expect(frame.position.y).toBeCloseTo(FLAT_Y.frame + 0.5, 6);
    expect(glow.position.y).toBeCloseTo(FLAT_Y.glow + 0.5, 6);
  });

  it.each([
    [1, 1],
    [1.01, 0],
    [-0.5, 0],
  ])('%f m の段差で持ち上げる高さは %f m（1m を超える隣は崖や擁壁の上、低い隣は無視する）', (bump, lift) => {
    const { frame } = layersOf(showOnBump(0.5, 0.5, bump));
    expect(frame.position.y).toBeCloseTo(FLAT_Y.frame + lift, 6);
  });

  it('枠と照り返しは、表を上に向けて同じだけ傾ける', () => {
    const marker = new DestinationMarkerVfx((x) => Z + (x - X) * 0.2);
    marker.show(X, Y, Z, 0, HALF * 2);
    const { frame, glow } = layersOf(marker);
    const up = new THREE.Vector3(0, 0, 1).applyQuaternion(frame.quaternion);
    expectClose(up.toArray(), new THREE.Vector3(-0.2, 1, 0).normalize().toArray());
    expect(glow.quaternion.angleTo(frame.quaternion)).toBeCloseTo(0, 6);
  });

  it.each([
    ['X', [X + 1, Y, Z, 0.2]],
    ['Y', [X, Y + 1, Z, 0.2]],
    ['高さ', [X, Y, Z + 1, 0.2]],
    ['向き', [X, Y, Z, 0.3]],
  ] as const)('動かないマーカーは路面を調べ直さず、%s が変わったら調べ直す', (_, moved) => {
    const groundAt = vi.fn(() => Z);
    const marker = new DestinationMarkerVfx(groundAt);
    marker.show(X, Y, Z, 0.2, HALF * 2);
    groundAt.mockClear();
    marker.setTransform(X, Y, Z, 0.2);
    expect(groundAt).not.toHaveBeenCalled();
    marker.setTransform(moved[0], moved[1], moved[2], moved[3]);
    expect(groundAt).toHaveBeenCalled();
  });
});

describe('常駐中の脈動の途中', () => {
  it('明滅の中ほどでは、大きさと明るさが脈動の値に比例する', () => {
    installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const marker = new DestinationMarkerVfx();
    marker.show(0, 0, 0);
    // 出現 0.4 秒のあと、常駐に入って 1.2 秒の時点（脈動は 0〜1 の途中）
    for (let i = 0; i < 12; i++) marker.update(0.1);
    const pulse = 0.5 + 0.5 * Math.sin((1.2 * Math.PI * 2) / 1.8);
    expect(pulse).toBeCloseTo(0.066987, 5);
    const l = layersOf(marker);
    expect(l.frame.scale.x).toBeCloseTo(SIZE * (0.97 + 0.06 * pulse), 5);
    expect(l.frameMat.opacity).toBeCloseTo(0.78 + 0.22 * pulse, 5);
    expect(l.glow.scale.x).toBeCloseTo(SIZE * (1.42 + 0.12 * pulse), 5);
    expect(l.glowMat.opacity).toBeCloseTo(0.28 + 0.1 * pulse, 5);
    expect(l.pillarMat.uniforms.uOpacity.value).toBeCloseTo(0.36 + 0.08 * pulse, 5);
    expect(l.chevronMat.opacity).toBeCloseTo(0.92 + 0.08 * pulse, 5);
    vi.restoreAllMocks();
  });
});

describe('文字の見え方と片付け', () => {
  it('建物に隠れず、奥行きを書かず、霧でかすまない。マーカーと一緒に解放する', () => {
    const canvas = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const marker = new DestinationMarkerVfx();
    const { material } = marker.group.children[5] as THREE.Sprite;
    expect(material).toMatchObject({ transparent: true, depthTest: false, depthWrite: false, fog: false });
    const from = canvas.log.length;
    marker.setLabel('3/12');
    expect(canvas.log.slice(from)).toMatchInlineSnapshot(`
      [
        "clearRect(0,0,256,256)",
        "clearRect(0,0,256,256)",
        "font=bold 64px sans-serif",
        "textAlign=center",
        "textBaseline=middle",
        "lineJoin=round",
        "lineWidth=14",
        "strokeStyle=rgba(0, 0, 0, 0.85)",
        "strokeText(3/12,128,128)",
        "fillStyle=#FFFFFF",
        "fillText(3/12,128,128)",
      ]
    `);
    const disposed = [vi.spyOn(material, 'dispose'), vi.spyOn(material.map as THREE.Texture, 'dispose')];
    marker.dispose();
    for (const d of disposed) expect(d).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});
