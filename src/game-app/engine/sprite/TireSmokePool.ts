import * as THREE from 'three';
import { RENDER_LAYERS } from '../../../shared/LightingShadowSystem';
import { getSmokeShadingUniforms, SMOKE_SHADING_FRAGMENT_FUNCS } from '../vfx/SmokeShading';
const MAX_TIRE_SMOKES = 256;
/** タイヤ白煙 1 つの寿命（秒）。全インスタンス共通なので生成時に一度だけ書き込む */
const TIRE_SMOKE_TTL = 0.35;

const TIRE_SMOKE_VERT = /* glsl */ `
uniform float uTime;
attribute vec3 aOrigin;
attribute vec2 aTiming;
varying float vAlpha;
#ifdef SMOKE_SHADING
varying vec2 vSmokeQ;
varying vec2 vSmokeSeed;
varying float vSmokeLife;
#endif

void main() {
  float spawnTime = aTiming.x;
  float maxTtl = aTiming.y;
  float elapsed = uTime - spawnTime;
  float progress = maxTtl > 0.0 ? elapsed / maxTtl : 1.0;

  if (spawnTime < 0.0 || progress < 0.0 || progress >= 1.0) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float scale = 1.0 + progress * 1.4;
  vec3 worldPos = vec3(
    aOrigin.x + position.x * scale,
    aOrigin.y + elapsed * 0.7 + position.y * scale,
    aOrigin.z + position.z * scale
  );
  vAlpha = max(0.0, 0.55 * (1.0 - progress));
#ifdef SMOKE_SHADING
  vSmokeQ = uv * 2.0 - 1.0;
  vSmokeSeed = fract(aOrigin.xz * vec2(0.1373, 0.0917) + spawnTime * 0.37);
  vSmokeLife = progress;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
}
`;

// 煙のノイズ溶解と片側からの光（visual_update_daytime_tokyo_spec §8.1）。水平な円板: 板の X = ワールド X、板の Y = 奥（−Z）、正面 = 上
const TIRE_SMOKE_FRAG = /* glsl */ `
varying float vAlpha;
#ifdef SMOKE_SHADING
varying vec2 vSmokeQ;
varying vec2 vSmokeSeed;
varying float vSmokeLife;
${SMOKE_SHADING_FRAGMENT_FUNCS}
#endif

void main() {
  float alpha = vAlpha;
  vec3 col = vec3(0.945, 0.961, 0.976);
#ifdef SMOKE_SHADING
  alpha *= smokeShadeAlpha(vSmokeQ, vSmokeSeed, vSmokeLife);
  col *= smokeShadeLight(vSmokeQ, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, -1.0), vec3(0.0, 1.0, 0.0));
#endif
  if (alpha <= 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

/** 車両のタイヤ白煙を固定長のインスタンス配列で描画する。 */
export class TireSmokePool {
  private readonly smokeGroup = new THREE.Group();
  readonly smokeMesh: THREE.InstancedMesh;
  readonly smokeMat: THREE.ShaderMaterial;
  readonly smokeOrigins = new Float32Array(MAX_TIRE_SMOKES * 3);
  private readonly smokeTimings = new Float32Array(MAX_TIRE_SMOKES * 2);
  private readonly smokeOriginAttr: THREE.InstancedBufferAttribute;
  private readonly smokeTimingAttr: THREE.InstancedBufferAttribute;
  private smokeCursor = 0;
  private smokeElapsed = 0;

  /**
   * 描画用バッファを確保し、親グループに登録する。
   * @param group 車両の描画先
   * @param smokeShading 煙に陰影を付けるか
   */
  constructor(group: THREE.Group, smokeShading: boolean) {
    for (let i = 0; i < MAX_TIRE_SMOKES; i++) {
      this.smokeTimings[i * 2] = -1;
      this.smokeTimings[i * 2 + 1] = TIRE_SMOKE_TTL;
    }
    const smokeGeo = new THREE.CircleGeometry(0.32, 8);
    smokeGeo.rotateX(-Math.PI / 2);
    this.smokeOriginAttr = new THREE.InstancedBufferAttribute(this.smokeOrigins, 3);
    this.smokeTimingAttr = new THREE.InstancedBufferAttribute(this.smokeTimings, 2);
    this.smokeOriginAttr.setUsage(THREE.DynamicDrawUsage);
    this.smokeTimingAttr.setUsage(THREE.DynamicDrawUsage);
    smokeGeo.setAttribute('aOrigin', this.smokeOriginAttr);
    smokeGeo.setAttribute('aTiming', this.smokeTimingAttr);
    this.smokeMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, ...getSmokeShadingUniforms() },
      defines: smokeShading ? { SMOKE_SHADING: '' } : {},
      vertexShader: TIRE_SMOKE_VERT,
      fragmentShader: TIRE_SMOKE_FRAG,
      transparent: true,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, this.smokeMat, MAX_TIRE_SMOKES);
    this.smokeMesh.frustumCulled = false;
    // インスタンス行列は InstancedMesh の生成時に単位行列で初期化される（位置はシェーダが aOrigin から決める）
    this.smokeMesh.renderOrder = RENDER_LAYERS.VFX.renderOrder;
    this.smokeGroup.add(this.smokeMesh);
    group.add(this.smokeGroup);
  }
  /**
   * タイヤ煙パーティクル GPU 時間更新
   * @param dt 経過時間（秒）
   * @remarks 経過時間を GPU シェーダ uniform へ渡す（毎フレームの CPU ループ・行列転送ゼロ）。
   */
  updateTireSmokes(dt: number): void {
    this.smokeElapsed += dt;
    this.smokeMat.uniforms.uTime.value = this.smokeElapsed;
  }

  /**
   * タイヤ白煙生成
   *
   * ドリフトや急ブレーキ中のタイヤ位置に GPU インスタンスリングバッファへ白煙を登録する。
   * メッシュ・マテリアル生成や GC スパイクを完全に排除するため。
   * @param x ワールド X 座標
   * @param y ワールド Y 座標
   * @param groundZ 路面標高（m）
   */
  spawnTireSmoke(x: number, y: number, groundZ: number): void {
    const i = this.smokeCursor;
    this.smokeCursor = (this.smokeCursor + 1) % MAX_TIRE_SMOKES;
    const i3 = i * 3;
    const i2 = i * 2;
    this.smokeOrigins[i3] = x;
    this.smokeOrigins[i3 + 1] = groundZ + RENDER_LAYERS.VFX.yOffset;
    this.smokeOrigins[i3 + 2] = y;
    this.smokeTimings[i2] = this.smokeElapsed;
    this.smokeOriginAttr.needsUpdate = true;
    this.smokeTimingAttr.needsUpdate = true;
  }

  /**
   * アクティブタイヤ煙数取得
   *
   * 現在表示中のタイヤ煙インスタンス数を返す。
   * テストでのドリフト煙発生検証やデバッグ監視のため。
   * @returns アクティブなタイヤ煙の数
   */
  getActiveSmokeCount(): number {
    let count = 0;
    for (let i = 0; i < MAX_TIRE_SMOKES; i++) {
      const spawnTime = this.smokeTimings[i * 2];
      const maxTtl = this.smokeTimings[i * 2 + 1];
      // 未使用（spawnTime = -1）のスロットは経過が寿命を超えているので数えない
      if (this.smokeElapsed - spawnTime < maxTtl) {
        count++;
      }
    }
    return count;
  }

  /** 白煙の頂点データとシェーダーを解放する。 */
  dispose(): void {
    this.smokeMesh.geometry.dispose();
    this.smokeMat.dispose();
  }
}
