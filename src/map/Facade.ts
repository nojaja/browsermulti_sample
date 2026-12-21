import type { ProceduralBuildingDescriptor, ProceduralBuildingLayer } from '../domain/placement/proceduralStructures';

type Corner = [number, number];

/**
 * 中層の外壁に棟別の角形状を付ける。短い辺、駅と店舗は維持する。
 * @param ring 配置済みの外周
 * @param kind 外装番号
 * @param tint 棟ごとの種
 * @returns 描画専用の外周
 */
export function shapeFacadeRing(ring: Corner[], kind: number, tint: number): Corner[] {
  const variant = tint % 5;
  if (kind > 3) return ring;
  if (ring.length === 8) return ring.flatMap((_, i) => cutCorner(ring, i, kind, false));
  if (ring.length === 5) return roundClippedRing(ring, kind, tint);
  if (ring.length !== 4 || variant === 4) return ring;
  const index = (tint >> 2) % 4;
  const result = ring.slice();
  // 二隅を加工するときも元の辺を基準にし、後ろから置換して添字を保つ。
  for (let i = 3; i >= 0; i--) {
    if (i !== index && !(variant === 3 && i === (index + 1) % 4)) continue;
    const corner = cutCorner(ring, i, kind, variant === 1 || variant === 2);
    result.splice(i, 1, ...corner);
  }
  return result;
}

/**
 * 道路で切り取られた外周は短辺を避け、最初に十分な長さを確保できた角だけを丸める。
 * @param ring 道路沿いの五角形
 * @param kind 外装番号
 * @param tint 棟ごとの種
 * @returns 描画用の外周
 */
function roundClippedRing(ring: Corner[], kind: number, tint: number): Corner[] {
  for (let j = 0; j < ring.length; j++) {
    const i = ((tint >> 2) + j) % ring.length;
    const points = cutCorner(ring, i, kind, true);
    if (points.length > 1) return [...ring.slice(0, i), ...points, ...ring.slice(i + 1)];
  }
  return ring;
}

/**
 * 面取り端を隣接辺上に置く。曲面は元の角を制御点とする二次ベジェを三分割し、台形でも外周内に収める。
 * @param ring 元の凸多角形
 * @param index 対象の角
 * @param kind 外装番号
 * @param curved 曲面にするか
 * @returns 元の順序に沿った置換頂点
 */
function cutCorner(ring: Corner[], index: number, kind: number, curved: boolean): Corner[] {
  const [x, y] = ring[index];
  const near = ring[(index + ring.length - 1) % ring.length],
    far = ring[(index + 1) % ring.length];
  const a = Math.hypot(near[0] - x, near[1] - y),
    b = Math.hypot(far[0] - x, far[1] - y);
  const cross = (near[0] - x) * (far[1] - y) - (near[1] - y) * (far[0] - x);
  // 五角形は一隅だけ加工する。八角形は短い斜辺をさらに分割すると細い窓枠が重なる。
  const minLength = ring.length === 5 ? 5 : 8;
  if (Math.min(a, b) < minLength || Math.abs(cross) < 0.4 * a * b) return [ring[index]];
  const width = curved ? Math.min(4.8, a * 0.29, b * 0.29) : Math.min(kind === 3 ? 2.6 : 1.6, a * 0.16, b * 0.16);
  const first: Corner = [x + ((near[0] - x) * width) / a, y + ((near[1] - y) * width) / a];
  const last: Corner = [x + ((far[0] - x) * width) / b, y + ((far[1] - y) * width) / b];
  if (!curved) return [first, last];
  return [0, 1 / 3, 2 / 3, 1].map((t): Corner => [
    x + (first[0] - x) * (1 - t) ** 2 + (last[0] - x) * t * t,
    y + (first[1] - y) * (1 - t) ** 2 + (last[1] - y) * t * t,
  ]);
}

/** 柱間の実寸・外装番号・棟別の色を壁の頂点へ渡す。 */
export interface FacadeStyle {
  /** 駅の階層を地形の標高から分離する基準高さ。 */
  stationBase?: number;
  pitch: number;
  kind: number;
  tint: number;
}

/**
 * 配置や既存の乱数列を変えずに、描画時だけ用途別の壁を選ぶ。
 * @param b 建物
 * @param layer 対象の階層
 * @returns 外装番号（独立窓、連窓、ガラス、駅、店舗、コンコースの順）。対象外は従来のアトラス
 */
export function facadeStyle(b: ProceduralBuildingDescriptor, layer: ProceduralBuildingLayer): FacadeStyle | undefined {
  const tint = (Math.imul(Math.round(b.x * 10), 73) ^ Math.imul(Math.round(b.y * 10), 151)) & 255;
  const station = b.kind === 'station_complex';
  if (layer.role === 'ground') {
    if (station) return { kind: 6, pitch: 2.5, tint, stationBase: b.baseZ };
    if (b.kind === 'commercial_building') return { kind: 5, pitch: 2, tint };
  }
  if (layer.role !== 'mid') return undefined;
  if (station) return { kind: 4, pitch: 2.4, tint, stationBase: b.baseZ };
  if (layer.moduleId === 'mid_commercial_glass') return { kind: 3, pitch: 2, tint };
  if (layer.moduleId === 'mid_office_ribbon') return { kind: 2, pitch: 1.8, tint };
  if (layer.moduleId === 'mid_office') return { kind: 1, pitch: 1.65, tint };
  return undefined;
}

/** 柱間座標で金属枠とガラスを分離する。画素幅に応じて細線のちらつきを抑える。 */
export const FACADE_FRAGMENT = `
float facadeMask = -1.0;
vec2 facadePixel = clamp(fwidth(vFacade.xy)*0.48,vec2(0.002),vec2(0.24));
if(vFacade.z > 0.5){
  float style = floor(vFacade.z+0.5);
  float shade = floor(vFacade.w+0.5);
  float tint = mod(shade,256.0) / 255.0;
  bool shop = style >= 5.0;
  bool station = style == 4.0 || style == 6.0;
  vec2 panel = vec2(fract(vFacade.x),vFacade.y);
  vec2 rim = min(panel,1.0-panel);
  float post = station ? 0.036 : (style==1.0 ? 0.088 : 0.032);
  float band = style<=2.0 ? 0.135 : 0.048;
  vec2 edge = vec2(post,band);
  vec2 pane = smoothstep(edge-facadePixel, edge+facadePixel, rim);
  facadeMask = pane.x*pane.y;
  float bay = floor(vFacade.x);
  float level = floor(shade/256.0);
  vec3 cell = fract(vec3(bay,level,tint)*vec3(0.1031,0.11369,3.13787));
  cell += dot(cell,cell.yzx+19.19);
  float variation = fract((cell.x+cell.y)*cell.z);
  vec3 viewRay = normalize(cameraPosition-vWinPos);
  vec3 wallNormal = inverseTransformDirection(normal,viewMatrix);
  vec2 interiorRay = vec2(dot(viewRay.xz,vec2(wallNormal.z,-wallNormal.x)),viewRay.y)
    / max(0.42,abs(dot(viewRay,wallNormal)));
  vec3 mirror = reflect(-viewRay,wallNormal);
  float sky = clamp(0.52+0.42*mirror.x+0.28*mirror.z+vWinPos.y*0.007,0.0,1.0);
  float skyline = fract((vWinPos.x+vWinPos.z)*0.046+mirror.x*0.38+tint+vWinPos.y*0.009);
  float reflected = smoothstep(0.26,0.29,skyline)*(1.0-smoothstep(0.57,0.61,skyline));
  vec3 glass = mix(vec3(0.007,0.031,0.082),vec3(0.015,0.098,0.148),tint);
  glass *= (0.16+sky*0.62+0.94*variation+1.36*reflected+0.80*(1.0-panel.y));
  glass += vec3(0.24,0.38,0.46)*smoothstep(0.78,1.0,skyline)*sky*(0.60+variation);
  glass += vec3(0.020,0.074,0.108)*smoothstep(0.35,0.96,panel.y)*variation;
  float trim = smoothstep(-facadePixel.y,0.044+facadePixel.y,rim.y)*smoothstep(-facadePixel.x,0.038+facadePixel.x,rim.x);
  vec3 frame = mix(vec3(0.038,0.062,0.092),vec3(0.92,0.93,0.90),trim);
  if(style<=3.0){
    vec3 alloy = mix(vec3(1.06,0.87,0.69),vec3(0.76,0.88,1.0),tint);
    float lip = smoothstep(0.0,0.048,panel.y)*(1.0-smoothstep(0.048,0.11,panel.y));
    float pier = 1.0-step(0.5,mod(floor(vFacade.x+0.5),mix(3.0,5.0,step(0.5,tint))));
    float pillar = pier*(1.0-smoothstep(0.055,0.12,rim.x));
    facadeMask *= 1.0-0.85*pillar;
    frame = frame*alloy*(0.76+0.60*lip)+0.16*pillar;
    if(style==2.0) frame=mix(frame,vec3(0.09,0.14,0.17),0.75*(1.0-lip));
    // 金属の腰壁と梁下の影を棟ごとに縦・横へ切り替える。
    float apron = fract(tint*7.0)<0.5 ? 1.0-smoothstep(0.13,0.23,panel.y) : pillar;
    glass = mix(glass,alloy*(0.07+0.30*tint),apron*0.86);
    glass *= 1.0-0.30*max(0.0,5.0*panel.y-4.0);
  }
  if(station){
    float major = 1.0-step(0.5,mod(floor(vFacade.x+0.5),4.0));
    frame = mix(vec3(0.044,0.075,0.095),vec3(0.53,0.62,0.64),trim+major*0.28);
    vec2 concourse = vFacade.xy-interiorRay*vec2(0.58,0.23);
    float brace = abs(fract(concourse.x*0.25)-0.5)*2.0;
    float steel = 1.0-smoothstep(0.03,0.11,abs(fract(concourse.y)-brace));
    float beam = 1.0-smoothstep(0.04,0.12,abs(fract(concourse.y)-0.32));
    float hall = 1.0-smoothstep(13.0,26.0,level*0.5);
    // 奥の照明列と階段を手前の鉄骨より大きく視差移動させる。
    vec2 gallery = vFacade.xy-interiorRay*vec2(1.28,0.42);
    float stairY=abs(fract(gallery.x/8.0)-0.5)*2.0;
    float stairDist=fract(gallery.y)-stairY;
    float stair=1.0-smoothstep(0.055,0.12,abs(stairDist));
    float rail=1.0-smoothstep(0.014,0.055,abs(stairDist-0.19));
    float lamp = smoothstep(0.17,0.29,fract(gallery.x*1.5))*
      (1.0-smoothstep(0.035,0.10,abs(fract(gallery.y)-0.68)));
    float structure=max(beam,steel*0.83);
    glass=mix(glass,vec3(0.13,0.17,0.19),hall*stair);
    glass=mix(glass,vec3(0.018,0.037,0.05),hall*structure);
    float interior=(0.12+0.63*lamp)*(1.0-stair)+0.32*rail;
    totalEmissiveRadiance += vec3(1.0,0.53,0.17)*facadeMask*hall*(1.0-structure)*interior*mix(1.0,0.72,uWindowGlow);
  }
  float lit = step(station ? 0.85 : 0.92,variation);
  float strip = 1.0-smoothstep(0.05,0.18,abs(panel.y-0.68));
  glass += vec3(0.62,0.31,0.087)*lit*(0.19+strip*0.9);
  if(shop){
    vec2 shelfDepth = vFacade.xy-interiorRay*vec2(0.37,0.15);
    float shelf = smoothstep(0.04,0.11,shelfDepth.y)*(1.0-smoothstep(0.53,0.60,shelfDepth.y));
    float door = step(0.5,mod(bay,4.0));
    float stock = fract(floor(shelfDepth.x*5.0)*0.43+floor(shelfDepth.y*6.0)*0.31+tint);
    float ceiling = 1.0-smoothstep(0.035,0.095,abs(shelfDepth.y-0.60));
    float divider = smoothstep(0.02,0.13,abs(fract(shelfDepth.x*0.5)-0.5));
    float light = (0.11+0.34*variation+ceiling*0.97)*(1.0-shelf*door*(0.27+0.68*stock))*(0.25+0.75*divider);
    float jamb = smoothstep(0.016,0.06,abs(panel.x-0.5));
    facadeMask *= mix(jamb,1.0,door);
    totalEmissiveRadiance += mix(vec3(1.0,0.34,0.046),vec3(1.0,0.62,0.21),tint)*light*facadeMask*mix(1.0,0.70,uWindowGlow);
    glass *= 0.38;
    frame *= 0.23;
  }
  diffuseColor.rgb = mix(frame,glass,facadeMask);
}
`;
