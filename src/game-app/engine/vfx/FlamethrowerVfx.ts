import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';

interface FlameRibbonNode {
  active: boolean;
  streamId: number;
  seq: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  age: number;
  maxAge: number;
  seed: number;
}

interface ActiveStreamState {
  streamId: number;
  lastDirX: number;
  lastDirZ: number;
  touchedThisFrame: boolean;
}

const FLAME_RIBBON_VERTEX_SHADER = /* glsl */ `
attribute float aLife;
attribute float aSeed;

varying vec2 vUv;
varying float vLife;
varying float vSeed;

void main() {
  vUv = uv;
  vLife = aLife;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FLAME_RIBBON_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;

varying vec2 vUv;
varying float vLife;
varying float vSeed;

float ribbonHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float ribbonNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 frac = fract(p);
  vec2 fade = frac * frac * (3.0 - 2.0 * frac);
  float a = ribbonHash(cell);
  float b = ribbonHash(cell + vec2(1.0, 0.0));
  float c = ribbonHash(cell + vec2(0.0, 1.0));
  float d = ribbonHash(cell + vec2(1.0, 1.0));
  return mix(mix(a, b, fade.x), mix(c, d, fade.x), fade.y);
}

float ribbonFbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    sum += amp * ribbonNoise(p);
    p *= 2.05;
    amp *= 0.5;
  }
  return sum;
}

void main() {
  if (vLife >= 1.0) discard;

  // 横断面中心からの距離 (0.0 = 中心軸, 1.0 = リボン外縁)
  float across = abs(vUv.x * 2.0 - 1.0);

  // 炎の進行方向へ流れるfBmノイズで縁を揺らめかせる
  vec2 noiseUv = vec2(vUv.x * 2.6 + vSeed * 7.3, vLife * 5.5 - uTime * 5.0);
  float n = ribbonFbm(noiseUv);

  // 中心軸は途切れさせず、外縁のみノイズで揺らす
  float edgeLimit = 0.94 - (n - 0.5) * (0.28 + vLife * 0.45);
  float body = 1.0 - smoothstep(0.12, max(0.2, edgeLimit), across);

  // 先端に向かって揺らめきながら千切れて消えるディゾルブ
  float tipPhase = smoothstep(0.58, 1.0, vLife);
  float tipDissolve = mix(1.0, smoothstep(0.24, 0.72, n + body * 0.38), tipPhase);
  float tipFade = 1.0 - smoothstep(0.65, 1.0, vLife);
  float alpha = body * tipDissolve * tipFade;

  if (alpha < 0.01) discard;

  // 白黄コア -> 黄オレンジ -> 赤 -> 暗赤の色遷移
  vec3 colCore = vec3(1.0, 0.99, 0.82);
  vec3 colMid = vec3(1.0, 0.56, 0.08);
  vec3 colEnd = vec3(0.88, 0.14, 0.01);

  float coreWidth = mix(0.68, 0.08, smoothstep(0.0, 0.82, vLife));
  float coreMask = smoothstep(coreWidth, 0.0, across) * (1.0 - smoothstep(0.5, 0.92, vLife));
  vec3 outerColor = mix(colMid, colEnd, clamp(smoothstep(0.32, 0.92, vLife) * 0.85 + across * 0.35, 0.0, 1.0));
  vec3 color = mix(outerColor, colCore, coreMask);

  float intensity = mix(1.35, 0.42, vLife) * (0.85 + coreMask * 0.65);
  gl_FragColor = vec4(color * alpha * intensity, alpha);
}
`;

/**
 * 壁・障害物衝突判定コールバック
 * @param worldX ワールドX座標（Three.js X）
 * @param worldY ワールドY座標（Three.js Z）
 * @param groundZ 地面標高（Three.js Y）
 * @returns 衝突している場合は true
 */
export type FlameWallCheck = (worldX: number, worldY: number, groundZ: number) => boolean;

/**
 * GTA2風 火炎放射器 連続リボンVFX（完全テクスチャレス / 動的Triangle List + 加算合成 + PointLight）
 *
 * 連続放射されるノード群を水平法線方向へ展開した 1 本の途切れない炎の帯（リボン）として描画し、
 * 旋回時の滑らかな C 字／U 字カーブ、射撃停止時の切り離し消滅、壁衝突時の減速滞留を再現する。
 */
export class FlamethrowerVfx {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  readonly light: THREE.PointLight;

  private readonly maxNodes: number;
  private readonly nodes: FlameRibbonNode[] = [];
  private readonly activeStreams = new Map<string, ActiveStreamState>();
  private readonly positions: Float32Array;
  private readonly uvs: Float32Array;
  private readonly aLife: Float32Array;
  private readonly aSeed: Float32Array;
  private readonly indices: Uint16Array;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly uvAttr: THREE.BufferAttribute;
  private readonly lifeAttr: THREE.BufferAttribute;
  private readonly seedAttr: THREE.BufferAttribute;
  private readonly indexAttr: THREE.BufferAttribute;
  private readonly material: THREE.ShaderMaterial;

  private cursor = 0;
  /** 最古の生存ノードから書き込み位置の直前までの枠数。途中の寿命切れも含む。 */
  private span = 0;
  private nextStreamId = 1;
  private nextSeq = 1;
  private activeCount = 0;
  private elapsedTime = 0;

  /** 炎の初速 (m/s) */
  speed = 19.0;
  /** 空気抵抗による減衰係数 */
  drag = 2.1;
  /** 発射角の微小ランダム拡散幅（ラジアン） */
  spread = 0.03;
  /** 飛距離を決めるノード寿命（秒） */
  particleLife = 0.54;
  /** 銃口根元の半幅 (m) */
  startHalfWidth = 0.08;
  /** 先端付近の最大半幅 (m) */
  endHalfWidth = 0.52;

  /**
   * 火炎放射器 連続リボンVFXシステムを初期化する。
   * @param maxNodes リングバッファに保持する最大ノード数
   */
  constructor(maxNodes = 512) {
    this.maxNodes = maxNodes;
    const maxVerts = maxNodes * 2;
    const maxIndices = maxNodes * 6;

    this.positions = new Float32Array(maxVerts * 3);
    this.uvs = new Float32Array(maxVerts * 2);
    this.aLife = new Float32Array(maxVerts);
    this.aSeed = new Float32Array(maxVerts);
    this.indices = new Uint16Array(maxIndices);

    const geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.uvAttr = new THREE.BufferAttribute(this.uvs, 2);
    this.lifeAttr = new THREE.BufferAttribute(this.aLife, 1);
    this.seedAttr = new THREE.BufferAttribute(this.aSeed, 1);
    this.indexAttr = new THREE.BufferAttribute(this.indices, 1);

    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.uvAttr.setUsage(THREE.DynamicDrawUsage);
    this.lifeAttr.setUsage(THREE.DynamicDrawUsage);
    this.seedAttr.setUsage(THREE.DynamicDrawUsage);
    this.indexAttr.setUsage(THREE.DynamicDrawUsage);

    geometry.setAttribute('position', this.posAttr);
    geometry.setAttribute('uv', this.uvAttr);
    geometry.setAttribute('aLife', this.lifeAttr);
    geometry.setAttribute('aSeed', this.seedAttr);
    geometry.setIndex(this.indexAttr);
    geometry.setDrawRange(0, 0);

    this.material = new THREE.ShaderMaterial({
      vertexShader: FLAME_RIBBON_VERTEX_SHADER,
      fragmentShader: FLAME_RIBBON_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;

    this.light = new THREE.PointLight(0xff7722, 0, 14, 1.6);

    for (let i = 0; i < maxNodes; i++) {
      this.nodes.push({
        active: false,
        streamId: 0,
        seq: 0,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        age: 0,
        maxAge: this.particleLife,
        seed: 0,
      });
    }

    this.group.add(this.mesh, this.light);
  }

  /**
   * 発射中のフレームで呼び出し、銃口から連続リボンのノードを追加する。
   * @param origin 銃口のThree.js座標
   * @param direction 正規化された発射方向ベクトル（XZ平面）
   * @param dt デルタタイム（秒）
   * @param emitterKey 放射主体を識別するキー（切り離し分離用）
   */
  emit(origin: THREE.Vector3, direction: THREE.Vector3, dt: number, emitterKey = 'default'): void {
    if (dt <= 0) return;

    let stream = this.activeStreams.get(emitterKey);
    if (!stream) {
      stream = {
        streamId: this.nextStreamId++,
        lastDirX: direction.x,
        lastDirZ: direction.z,
        touchedThisFrame: true,
      };
      this.activeStreams.set(emitterKey, stream);
      this.spawnNode(origin, direction.x, direction.z, stream.streamId, 0);
      return;
    }

    stream.touchedThisFrame = true;
    const prevAngle = Math.atan2(stream.lastDirZ, stream.lastDirX);
    const nextAngle = Math.atan2(direction.z, direction.x);
    // ループを使わず -π〜+π の最短旋回角へ正規化する（条件の誤りで無限ループしない）
    const rawDelta = nextAngle - prevAngle;
    const deltaAngle = Math.atan2(Math.sin(rawDelta), Math.cos(rawDelta));

    // 旋回角度や経過時間に応じて補間ノードを生成し、滑らかなC字/U字リボンを維持
    const subSteps = Math.min(8, Math.max(1, Math.ceil(Math.abs(deltaAngle) / 0.08), Math.ceil(dt * 90)));
    for (let s = 1; s <= subSteps; s++) {
      const t = s / subSteps;
      const a = prevAngle + deltaAngle * t;
      const subAge = (1 - t) * dt;
      this.spawnNode(origin, Math.cos(a), Math.sin(a), stream.streamId, subAge);
    }

    stream.lastDirX = direction.x;
    stream.lastDirZ = direction.z;
  }

  /**
   * 指定した放射主体のストリームを閉じ、炎の帯を銃口から切り離す。
   * @param emitterKey 放射主体キー
   */
  endStream(emitterKey = 'default'): void {
    this.activeStreams.delete(emitterKey);
  }

  /**
   * 単一のリボンノードをリングバッファへ登録する。
   * @param origin 銃口座標
   * @param dirX 方向X
   * @param dirZ 方向Z
   * @param streamId ストリームID
   * @param subAge サブステップ経過時間オフセット（秒）
   */
  private spawnNode(origin: THREE.Vector3, dirX: number, dirZ: number, streamId: number, subAge: number): void {
    const node = this.nodes[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxNodes;
    if (this.span < this.maxNodes) this.span++;

    const jitterAngle = (Math.random() - 0.5) * this.spread;
    const cos = Math.cos(jitterAngle);
    const sin = Math.sin(jitterAngle);
    const vx = dirX * cos - dirZ * sin;
    const vz = dirX * sin + dirZ * cos;

    const speedJitter = this.speed * (0.96 + Math.random() * 0.08);
    node.active = true;
    node.streamId = streamId;
    node.seq = this.nextSeq++;
    node.velocity.set(vx * speedJitter, 0, vz * speedJitter);
    node.position.copy(origin).addScaledVector(node.velocity, subAge);
    node.age = subAge;
    node.maxAge = this.particleLife;
    node.seed = Math.random();
  }

  /**
   * 全ノードの物理・寿命・壁衝突、リボン頂点バッファおよび追従PointLightを更新する。
   * @param dt デルタタイム（秒）
   * @param isBlocked 任意の壁衝突判定コールバック
   */
  update(dt: number, isBlocked?: FlameWallCheck): void {
    this.elapsedTime += dt;
    this.material.uniforms.uTime.value = this.elapsedTime;

    this.pruneUntouchedStreams();

    const damping = Math.exp(-this.drag * dt);
    let count = 0;
    let avgX = 0;
    let avgY = 0;
    let avgZ = 0;

    // 折り返した場合も添字の小さい区間から処理し、壁判定と重心の加算順を保つ。
    const first = Math.max(0, this.cursor - this.span);
    const gap = this.maxNodes - this.span;
    for (let offset = 0; offset < this.span; offset++) {
      const i = first + offset;
      const node = this.nodes[i < this.cursor ? i : i + gap];
      if (!node.active) continue;

      node.age += dt;
      if (node.age >= node.maxAge) {
        node.active = false;
        continue;
      }

      this.stepNodePhysics(node, dt, damping, isBlocked);
      avgX += node.position.x;
      avgY += node.position.y;
      avgZ += node.position.z;
      count++;
    }

    this.syncRibbon(count);
    this.activeCount = count;
    this.updateLight(count, avgX, avgY, avgZ);
  }

  /**
   * 炎が消えたフレームだけ描画範囲を空にする。
   * @param count 今回の生存数
   */
  private syncRibbon(count: number): void {
    if (count === 0) {
      this.span = 0;
      if (this.activeCount > 0) this.mesh.geometry.setDrawRange(0, 0);
      return;
    }
    this.trimExpiredNodes();
    this.rebuildRibbonGeometry();
  }

  /** 先頭から連続する寿命切れの枠だけを次回以降の走査対象から外す。 */
  private trimExpiredNodes(): void {
    while (this.span > 0) {
      const oldest = (this.cursor + this.maxNodes - this.span) % this.maxNodes;
      if (this.nodes[oldest].active) break;
      this.span--;
    }
  }

  /**
   * 今フレームで emit されなかったストリームを自動で切り離す。
   */
  private pruneUntouchedStreams(): void {
    for (const [key, stream] of this.activeStreams.entries()) {
      if (!stream.touchedThisFrame) {
        this.activeStreams.delete(key);
      } else {
        stream.touchedThisFrame = false;
      }
    }
  }

  /**
   * 単一ノードの減速前進と壁衝突時の急減速滞留を処理する。
   * @param node 対象ノード
   * @param dt デルタタイム（秒）
   * @param damping 空気抵抗減衰係数
   * @param isBlocked 壁衝突判定コールバック
   */
  private stepNodePhysics(node: FlameRibbonNode, dt: number, damping: number, isBlocked?: FlameWallCheck): void {
    node.velocity.multiplyScalar(damping);
    const nextX = node.position.x + node.velocity.x * dt;
    const nextZ = node.position.z + node.velocity.z * dt;

    if (isBlocked?.(nextX, nextZ, node.position.y)) {
      node.velocity.multiplyScalar(0.1);
    } else {
      node.position.x = nextX;
      node.position.z = nextZ;
    }
  }

  /**
   * 同一ストリーム内で連続する次ノードを取得する。
   * @param step リングバッファの現在オフセット
   * @param node 現在ノード
   * @returns 連続する次ノード（非連続時は null）
   */
  private findNextConnectedNode(step: number, node: FlameRibbonNode): FlameRibbonNode | null {
    const candidate = this.nodes[(this.cursor + step + 1) % this.maxNodes];
    if (!candidate.active || candidate.streamId !== node.streamId || candidate.seq !== node.seq + 1) {
      return null;
    }
    return candidate;
  }

  /**
   * 2つの頂点ペアを連結する2枚の三角形インデックスを書き込む。
   * @param indexCursor 現在のインデックス書込位置
   * @param prevPair 直前の頂点ペアインデックス
   * @param currPair 現在の頂点ペアインデックス
   * @returns 更新後のインデックス書込位置
   */
  private appendQuadIndices(indexCursor: number, prevPair: number, currPair: number): number {
    const v0 = prevPair * 2;
    const v1 = v0 + 1;
    const v2 = currPair * 2;
    const v3 = v2 + 1;
    this.indices[indexCursor] = v0;
    this.indices[indexCursor + 1] = v2;
    this.indices[indexCursor + 2] = v1;
    this.indices[indexCursor + 3] = v1;
    this.indices[indexCursor + 4] = v2;
    this.indices[indexCursor + 5] = v3;
    return indexCursor + 6;
  }

  /**
   * アクティブな連続ノード列から Triangle List のリボン頂点・インデックスを構築する。
   */
  private rebuildRibbonGeometry(): void {
    let vertCursor = 0;
    let indexCursor = 0;
    let prevNode: FlameRibbonNode | null = null;

    // 古いノードから新しいノードへ時系列順に走査する
    for (let step = this.maxNodes - this.span; step < this.maxNodes; step++) {
      const node = this.nodes[(this.cursor + step) % this.maxNodes];
      if (!node.active) {
        prevNode = null;
        continue;
      }

      const nextNode = this.findNextConnectedNode(step, node);
      const isConnected = prevNode !== null && prevNode.streamId === node.streamId && node.seq === prevNode.seq + 1;
      const pairIndex = vertCursor++;
      this.writeNodeVertices(pairIndex, node, isConnected ? prevNode : null, nextNode);

      // つながっている直前のノードは、必ず 1 つ前の頂点ペアになっている
      if (isConnected) indexCursor = this.appendQuadIndices(indexCursor, pairIndex - 1, pairIndex);

      prevNode = node;
    }

    this.mesh.geometry.setDrawRange(0, indexCursor);
    this.posAttr.needsUpdate = true;
    this.uvAttr.needsUpdate = true;
    this.lifeAttr.needsUpdate = true;
    this.seedAttr.needsUpdate = true;
    this.indexAttr.needsUpdate = true;
  }

  /**
   * 単一ノードに対応する左右2頂点の座標・UV・寿命属性をバッファへ書き込む。
   * @param pairIndex 頂点ペアインデックス
   * @param node 対象ノード
   * @param prevNode 同一ストリームの直前ノード（先頭時は null）
   * @param nextNode 同一ストリームの直後ノード（末尾時は null）
   */
  private writeNodeVertices(
    pairIndex: number,
    node: FlameRibbonNode,
    prevNode: FlameRibbonNode | null,
    nextNode: FlameRibbonNode | null,
  ): void {
    const { nx, nz } = this.computeHorizontalNormal(node, prevNode, nextNode);
    const life = Math.min(1, node.age / node.maxAge);
    const halfWidth = THREE.MathUtils.lerp(this.startHalfWidth, this.endHalfWidth, life ** 0.72);

    const vLeft = pairIndex * 2;
    const vRight = vLeft + 1;
    const pLeft3 = vLeft * 3;
    const pRight3 = vRight * 3;

    this.positions[pLeft3] = node.position.x - nx * halfWidth;
    this.positions[pLeft3 + 1] = node.position.y;
    this.positions[pLeft3 + 2] = node.position.z - nz * halfWidth;

    this.positions[pRight3] = node.position.x + nx * halfWidth;
    this.positions[pRight3 + 1] = node.position.y;
    this.positions[pRight3 + 2] = node.position.z + nz * halfWidth;

    this.uvs[vLeft * 2] = 0;
    this.uvs[vLeft * 2 + 1] = life;
    this.uvs[vRight * 2] = 1;
    this.uvs[vRight * 2 + 1] = life;

    this.aLife[vLeft] = life;
    this.aLife[vRight] = life;
    this.aSeed[vLeft] = node.seed;
    this.aSeed[vRight] = node.seed;
  }

  /**
   * ノード前後の接線ベクトルから XZ 平面上の単位法線ベクトルを求める。
   * @param node 対象ノード
   * @param prevNode 直前ノード
   * @param nextNode 直後ノード
   * @returns 単位法線ベクトル (nx, nz)
   */
  private computeHorizontalNormal(
    node: FlameRibbonNode,
    prevNode: FlameRibbonNode | null,
    nextNode: FlameRibbonNode | null,
  ): { nx: number; nz: number } {
    let tx = 0;
    let tz = 0;
    if (nextNode && prevNode) {
      tx = nextNode.position.x - prevNode.position.x;
      tz = nextNode.position.z - prevNode.position.z;
    } else if (nextNode) {
      tx = nextNode.position.x - node.position.x;
      tz = nextNode.position.z - node.position.z;
    } else if (prevNode) {
      tx = node.position.x - prevNode.position.x;
      tz = node.position.z - prevNode.position.z;
    }

    let len = Math.hypot(tx, tz);
    if (len < 1e-4) {
      tx = node.velocity.x;
      tz = node.velocity.z;
      len = Math.hypot(tx, tz) || 1;
    }
    return { nx: -tz / len, nz: tx / len };
  }

  /**
   * アクティブノード群の重心へポイントライトを追従させフリッカーを適用する。
   * @param count アクティブノード数
   * @param sumX X座標合計
   * @param sumY Y座標合計
   * @param sumZ Z座標合計
   */
  private updateLight(count: number, sumX: number, sumY: number, sumZ: number): void {
    if (count > 0) {
      this.light.position.set(sumX / count, sumY / count + 0.85, sumZ / count);
      const flicker = 0.85 + Math.sin(this.elapsedTime * 45.0) * 0.15;
      const targetIntensity = Math.min(count / 25, 1.0) * 14.0 * flicker;
      this.light.intensity = THREE.MathUtils.lerp(this.light.intensity, targetIntensity, 0.35);
    } else {
      this.light.intensity = THREE.MathUtils.lerp(this.light.intensity, 0, 0.25);
    }
  }

  /**
   * 現在アクティブなリボンノード数を返す。
   * @returns アクティブノード数
   */
  getActiveParticleCount(): number {
    return this.activeCount;
  }

  /**
   * ジオメトリとシェーダーマテリアルを破棄する。
   */
  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
