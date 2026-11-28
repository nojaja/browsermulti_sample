import * as THREE from 'three';
import { VEHICLES, VehicleCategory } from '../game/constants';
import { TileType } from '../map/MapData';
import type { VehicleEntity, WorldState } from '../game/WorldState';
import { RENDER_LAYERS } from './LightingShadowSystem';

export type SurfaceType = 'ASPHALT' | 'GRASS_DIRT' | 'WATER_PUDDLE' | 'BLOOD_POOL' | 'OIL_SLICK';
export type SkidColorType = 'GREY' | 'BROWN' | 'RED' | 'WHITE' | 'OIL_BLACK';
export type TireCoatCode = 0 | 1 | 2 | 3; // 0=None, 1=Mud, 2=Blood, 3=Water

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WheelTrailState {
  isEmitting: boolean;
  lastPos: Vec3;
  lastRight: Vec2;
  lastLeftEdge: Vec3;
  lastRightEdge: Vec3;
  lastAlpha: number;
  cumDist: number;
  coatType: SkidColorType | null;
  coatRemainingDist: number;
  coatMaxDist: number;
}

const COLOR_SPECS: Record<SkidColorType, { rgb: [number, number, number]; lifetime: number }> = {
  GREY: { rgb: [0.015, 0.02, 0.03], lifetime: 32.0 },
  BROWN: { rgb: [0.47, 0.25, 0.08], lifetime: 28.0 },
  RED: { rgb: [0.75, 0.08, 0.08], lifetime: 45.0 },
  WHITE: { rgb: [0.88, 0.91, 0.95], lifetime: 6.0 },
  OIL_BLACK: { rgb: [0.01, 0.01, 0.02], lifetime: 35.0 },
};

const COAT_CONFIG: Record<Exclude<TireCoatCode, 0>, { color: SkidColorType; maxDist: number }> = {
  1: { color: 'BROWN', maxDist: 10.0 },
  2: { color: 'RED', maxDist: 16.0 },
  3: { color: 'WHITE', maxDist: 12.0 },
};

const SKID_VERTEX_SHADER = /* glsl */ `
attribute vec4 aColor;
attribute vec2 aTiming;

varying vec2 vUv;
varying vec4 vColor;
varying vec2 vTiming;

void main() {
  vUv = uv;
  vColor = aColor;
  vTiming = aTiming;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKID_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uSkidAtlas;
uniform float uTime;
uniform float uUsePixelDither;

varying vec2 vUv;
varying vec4 vColor;
varying vec2 vTiming;

const mat4 BAYER_4X4 = mat4(
   0.0/16.0,  8.0/16.0,  2.0/16.0, 10.0/16.0,
  12.0/16.0,  4.0/16.0, 14.0/16.0,  6.0/16.0,
   3.0/16.0, 11.0/16.0,  1.0/16.0,  9.0/16.0,
  15.0/16.0,  7.0/16.0, 13.0/16.0,  5.0/16.0
);

void main() {
  float age = uTime - vTiming.x;
  float life = vTiming.y;
  if (age < 0.0 || age >= life) discard;

  float lifeRatio = age / life;
  float lifeFade = 1.0 - smoothstep(0.7, 1.0, lifeRatio);

  vec4 tex = texture2D(uSkidAtlas, vUv);
  float finalAlpha = tex.a * vColor.a * lifeFade;
  if (finalAlpha <= 0.02) discard;

  if (uUsePixelDither > 0.5 && lifeFade < 0.99) {
    int bx = int(mod(gl_FragCoord.x, 4.0));
    int by = int(mod(gl_FragCoord.y, 4.0));
    if (lifeFade < BAYER_4X4[by][bx]) discard;
    finalAlpha = tex.a * vColor.a;
  }

  gl_FragColor = vec4(tex.rgb * vColor.rgb, min(finalAlpha, 0.85));
}
`;

function createSkidAtlasTexture(): THREE.Texture {
  // 4列のアトラス（0: 通常タイヤ, 1: 太タイヤ, 2: キャタピラ, 3: 泥/血スプラッタ）
  const w = 32;
  const h = 8;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = Math.floor(x / 8); // 0..3
      const lx = x % 8;
      let alpha = 248;
      if (lx === 0 || lx === 7) alpha = 150;
      if (col === 1 && (lx === 3 || lx === 4)) alpha = 95; // ダブルタイヤ溝
      if (col === 2 && y % 2 === 0) alpha = 115; // キャタピラ節
      if (col === 3 && ((lx + y) % 3 === 0)) alpha = 175; // スプラッタ斑点
      const idx = (y * w + x) * 4;
      data[idx + 0] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 仕様 2.1: 車体中心・ヨー角から 4 輪 (FL, FR, RL, RR) のワールド接地点を算出する
 */
export function computeWheelPositions(
  x: number,
  y: number,
  angle: number,
  lengthMeters: number,
  widthMeters: number
): [Vec2, Vec2, Vec2, Vec2] {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const frontX = lengthMeters * 0.32;
  const rearX = -lengthMeters * 0.34;
  const halfTrack = widthMeters * 0.36;

  const toWorld = (lx: number, ly: number): Vec2 => ({
    x: x + cosA * lx - sinA * ly,
    y: y + sinA * lx + cosA * ly,
  });

  return [
    toWorld(frontX, -halfTrack), // FL
    toWorld(frontX, halfTrack),  // FR
    toWorld(rearX, -halfTrack),  // RL
    toWorld(rearX, halfTrack),   // RR
  ];
}

/**
 * 仕様 2.2: 横滑り速度・制動ロック・ホイールスピン・汚れ付着からスリップ強度 I ∈ [0, 1] を算出する
 */
export function computeSlipIntensity(
  latVel: number,
  isBrakeLock: boolean,
  isWheelSpin: boolean,
  coatIntensity: number
): number {
  const vThresh = 2.2;
  const vMax = 12.0;
  const absLat = Math.abs(latVel);
  const iDrift = absLat <= vThresh ? 0 : Math.min(1, (absLat - vThresh) / (vMax - vThresh));
  const iBrake = isBrakeLock ? 0.8 : 0;
  const iSpin = isWheelSpin ? 0.75 : 0;
  const iCoat = Math.max(0, Math.min(1, coatIntensity));
  return Math.max(iDrift, iBrake, iSpin, iCoat);
}

function getTireWidthAndAtlas(category: VehicleCategory): { halfWidth: number; uStart: number; uEnd: number } {
  if (category === 'truck' || category === 'firetruck' || category === 'swat') {
    return { halfWidth: 0.24, uStart: 0.25, uEnd: 0.5 };
  }
  if (category === 'train') {
    return { halfWidth: 0.28, uStart: 0.5, uEnd: 0.75 };
  }
  if (category === 'compact') {
    return { halfWidth: 0.13, uStart: 0.0, uEnd: 0.25 };
  }
  return { halfWidth: 0.17, uStart: 0.0, uEnd: 0.25 };
}

/**
 * 仕様 3 / 5章: 単一動的クワッドストリップ（リボンメッシュ）＋ 固定長リングバッファによるタイヤ痕マネージャ
 */
export class SkidMarkSystem {
  private readonly maxSegments: number;
  private writeIndex = 0;
  private totalSegmentsPushed = 0;

  private readonly positions: Float32Array;
  private readonly uvs: Float32Array;
  private readonly colors: Float32Array;
  private readonly timings: Float32Array;
  private readonly geometry: THREE.BufferGeometry;
  readonly mesh: THREE.Mesh;

  private isDirty = false;
  private wheelStates = new Map<string, [WheelTrailState, WheelTrailState, WheelTrailState, WheelTrailState]>();

  constructor(maxSegments = 4096, usePixelDither = true) {
    this.maxSegments = maxSegments;
    const vertCount = maxSegments * 4;

    this.positions = new Float32Array(vertCount * 3);
    this.uvs = new Float32Array(vertCount * 2);
    this.colors = new Float32Array(vertCount * 4);
    this.timings = new Float32Array(vertCount * 2);

    const indices = vertCount <= 65535 ? new Uint16Array(maxSegments * 6) : new Uint32Array(maxSegments * 6);
    for (let i = 0; i < maxSegments; i++) {
      const v = i * 4;
      const idx = i * 6;
      indices[idx + 0] = v + 0;
      indices[idx + 1] = v + 1;
      indices[idx + 2] = v + 2;
      indices[idx + 3] = v + 2;
      indices[idx + 4] = v + 1;
      indices[idx + 5] = v + 3;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(this.uvs, 2));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 4));
    this.geometry.setAttribute('aTiming', new THREE.BufferAttribute(this.timings, 2));
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uSkidAtlas: { value: createSkidAtlasTexture() },
        uTime: { value: 0 },
        uUsePixelDither: { value: usePixelDither ? 1.0 : 0.0 },
      },
      vertexShader: SKID_VERTEX_SHADER,
      fragmentShader: SKID_FRAGMENT_SHADER,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = RENDER_LAYERS.DECAL.renderOrder;
  }

  private writeVertex(
    vIdx: number,
    pos: Vec3,
    u: number,
    v: number,
    r: number,
    g: number,
    b: number,
    a: number,
    spawnTime: number,
    lifetime: number
  ): void {
    const p3 = vIdx * 3;
    this.positions[p3 + 0] = pos.x;
    this.positions[p3 + 1] = pos.y;
    this.positions[p3 + 2] = pos.z;

    const u2 = vIdx * 2;
    this.uvs[u2 + 0] = u;
    this.uvs[u2 + 1] = v;

    const c4 = vIdx * 4;
    this.colors[c4 + 0] = r;
    this.colors[c4 + 1] = g;
    this.colors[c4 + 2] = b;
    this.colors[c4 + 3] = a;

    this.timings[u2 + 0] = spawnTime;
    this.timings[u2 + 1] = lifetime;
  }

  /**
   * 1 セグメント（前フレームの左右端 -> 現フレームの左右端）をリングバッファへ書き込む
   */
  pushSegment(
    p0L: Vec3,
    p0R: Vec3,
    p1L: Vec3,
    p1R: Vec3,
    uStart: number,
    uEnd: number,
    v0: number,
    v1: number,
    r: number,
    g: number,
    b: number,
    alpha0: number,
    alpha1: number,
    nowSec: number,
    lifetimeSec: number
  ): void {
    const slot = this.writeIndex;
    const vBase = slot * 4;

    this.writeVertex(vBase + 0, p0L, uStart, v0, r, g, b, alpha0, nowSec, lifetimeSec);
    this.writeVertex(vBase + 1, p0R, uEnd, v0, r, g, b, alpha0, nowSec, lifetimeSec);
    this.writeVertex(vBase + 2, p1L, uStart, v1, r, g, b, alpha1, nowSec, lifetimeSec);
    this.writeVertex(vBase + 3, p1R, uEnd, v1, r, g, b, alpha1, nowSec, lifetimeSec);

    this.isDirty = true;
    this.writeIndex = (this.writeIndex + 1) % this.maxSegments;
    this.totalSegmentsPushed += 1;
  }

  private createEmptyWheelState(): WheelTrailState {
    return {
      isEmitting: false,
      lastPos: { x: 0, y: 0, z: 0 },
      lastRight: { x: 0, y: 0 },
      lastLeftEdge: { x: 0, y: 0, z: 0 },
      lastRightEdge: { x: 0, y: 0, z: 0 },
      lastAlpha: 0,
      cumDist: 0,
      coatType: null,
      coatRemainingDist: 0,
      coatMaxDist: 1,
    };
  }

  /**
   * 車両の 4 輪状態を評価し、必要に応じてタイヤ痕リボンセグメントを発行する
   */
  updateVehicleTrails(v: VehicleEntity, world: WorldState, nowSec: number): void {
    let states = this.wheelStates.get(v.id);
    if (!states) {
      states = [
        this.createEmptyWheelState(),
        this.createEmptyWheelState(),
        this.createEmptyWheelState(),
        this.createEmptyWheelState(),
      ];
      this.wheelStates.set(v.id, states);
    }

    // 滞空判定（Grounded チェック）または爆発済みなら全輪切断
    const groundZ = world.getGroundElevationAt(v.x, v.y);
    if (v.exploded || v.z > groundZ + 0.05) {
      for (const w of states) {
        w.isEmitting = false;
      }
      return;
    }

    const spec = VEHICLES[v.category];
    const wheelPositions = computeWheelPositions(v.x, v.y, v.angle, spec.lengthMeters, spec.widthMeters);
    const { halfWidth, uStart, uEnd } = getTireWidthAndAtlas(v.category);

    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const latVel = v.vx * rightX + v.vy * rightY;
    const curSpeed = Math.hypot(v.vx, v.vy);
    const isBrakeLock = (v.handbraking && curSpeed > 4.0) || (v.braking && curSpeed > 6.0);
    const isWheelSpin = v.throttleActive && curSpeed < 6.0 && spec.skidThreshold < 0.7;

    for (let idx = 0; idx < 4; idx++) {
      const w = states[idx];
      const wp = wheelPositions[idx];
      const tile = world.getTileAtWorld(wp.x, wp.y);

      // 汚れ付着判定（車両側 tireCoat または路面タイル）
      if (v.tireCoat !== 0) {
        const cfg = COAT_CONFIG[v.tireCoat];
        w.coatType = cfg.color;
        w.coatRemainingDist = cfg.maxDist;
        w.coatMaxDist = cfg.maxDist;
      } else if (tile === TileType.PARK) {
        w.coatType = 'BROWN';
        w.coatRemainingDist = COAT_CONFIG[1].maxDist;
        w.coatMaxDist = COAT_CONFIG[1].maxDist;
      } else if (tile === TileType.WATER) {
        w.coatType = 'WHITE';
        w.coatRemainingDist = COAT_CONFIG[3].maxDist;
        w.coatMaxDist = COAT_CONFIG[3].maxDist;
      }

      const dx = wp.x - w.lastPos.x;
      const dy = wp.y - w.lastPos.z; // Three.js ワールド座標系: (x, yOffset, y)
      const dist = w.isEmitting ? Math.hypot(dx, dy) : 0;

      // 距離ベース指数減衰
      if (w.coatRemainingDist > 0 && w.lastPos.x !== 0) {
        const moveStep = Math.hypot(wp.x - w.lastPos.x, wp.y - w.lastPos.z);
        if (moveStep < 1.5) {
          w.coatRemainingDist = Math.max(0, w.coatRemainingDist - moveStep);
        }
        if (w.coatRemainingDist <= 0) {
          w.coatType = null;
        }
      }

      const coatIntensity =
        w.coatType !== null && w.coatMaxDist > 0
          ? Math.pow(w.coatRemainingDist / w.coatMaxDist, 1.5)
          : 0;

      const isRear = idx >= 2;
      const strongSlide = Math.abs(latVel) > 5.0 || (v.braking && curSpeed > 8.0);
      const slipEligible = v.skidding && (isRear || strongSlide);
      const slipIntensity = computeSlipIntensity(
        slipEligible ? Math.max(Math.abs(latVel), 4.0) : 0,
        slipEligible && isBrakeLock,
        slipEligible && isWheelSpin,
        coatIntensity
      );

      if (slipIntensity <= 0.02) {
        w.isEmitting = false;
        w.lastPos = { x: wp.x, y: RENDER_LAYERS.DECAL.yOffset, z: wp.y };
        continue;
      }

      // テレポート・ワープ線防止
      if (w.isEmitting && dist > 1.5) {
        w.isEmitting = false;
      }

      const currPos: Vec3 = { x: wp.x, y: RENDER_LAYERS.DECAL.yOffset, z: wp.y };

      if (!w.isEmitting) {
        w.isEmitting = true;
        w.lastPos = currPos;
        w.lastRight = { x: rightX, y: rightY };
        w.lastLeftEdge = {
          x: currPos.x - rightX * halfWidth,
          y: currPos.y,
          z: currPos.z - rightY * halfWidth,
        };
        w.lastRightEdge = {
          x: currPos.x + rightX * halfWidth,
          y: currPos.y,
          z: currPos.z + rightY * halfWidth,
        };
        w.lastAlpha = 0; // フェードイン始点
        continue;
      }

      // 最小発行距離未満ならスキップ
      if (dist < 0.25) continue;

      const dirX = dx / dist;
      const dirY = dy / dist;
      const segRightX = -dirY;
      const segRightY = dirX;

      // Bowtie（リボンねじれ）防止: 向きが反転したらストリップを切断して再始動
      if (segRightX * w.lastRight.x + segRightY * w.lastRight.y < 0) {
        w.isEmitting = false;
        continue;
      }

      const p1L: Vec3 = {
        x: currPos.x - segRightX * halfWidth,
        y: currPos.y,
        z: currPos.z - segRightY * halfWidth,
      };
      const p1R: Vec3 = {
        x: currPos.x + segRightX * halfWidth,
        y: currPos.y,
        z: currPos.z + segRightY * halfWidth,
      };

      const colorType: SkidColorType =
        w.coatType ?? (tile === TileType.PARK ? 'BROWN' : 'GREY');
      const colorSpec = COLOR_SPECS[colorType];
      const [r, g, b] = colorSpec.rgb;
      const alpha1 =
        colorType === 'GREY'
          ? Math.min(0.85, 0.25 + slipIntensity * 0.6)
          : Math.min(0.72, slipIntensity * 0.72);

      const v0 = w.cumDist;
      const v1 = w.cumDist + dist;

      this.pushSegment(
        w.lastLeftEdge,
        w.lastRightEdge,
        p1L,
        p1R,
        uStart,
        uEnd,
        v0,
        v1,
        r,
        g,
        b,
        w.lastAlpha,
        alpha1,
        nowSec,
        colorSpec.lifetime
      );

      w.lastPos = currPos;
      w.lastRight = { x: segRightX, y: segRightY };
      w.lastLeftEdge = p1L;
      w.lastRightEdge = p1R;
      w.lastAlpha = alpha1;
      w.cumDist = v1;
    }
  }

  /**
   * フレーム末尾に更新された属性と現在時刻を GPU へ反映する
   */
  flushToGPU(nowSec: number): void {
    (this.mesh.material as THREE.ShaderMaterial).uniforms.uTime.value = nowSec;
    if (!this.isDirty) return;

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.uv.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aTiming.needsUpdate = true;

    this.isDirty = false;
  }

  getTotalSegmentsPushed(): number {
    return this.totalSegmentsPushed;
  }

  getWriteIndex(): number {
    return this.writeIndex;
  }

  getVehicleWheelStates(vehicleId: string): WheelTrailState[] | undefined {
    return this.wheelStates.get(vehicleId);
  }
}
