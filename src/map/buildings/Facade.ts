import type {
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
} from '../../domain/placement/proceduralStructures';
import { isBlindWall } from '../../domain/placement/structures/blindSides';
import { FRONT_DIRECTION, frontness } from '../../domain/placement/structures/coveredWalls';
import type { WallPattern } from '../../domain/placement/structures/StructureTypes';
import { PATTERN_FRAGMENT, PATTERN_KIND, PATTERN_PITCH } from './FacadePatterns';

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
  const width = curved ? Math.min(5.6, a * 0.34, b * 0.34) : Math.min(kind === 3 ? 3.2 : 2.3, a * 0.22, b * 0.22);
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
 * 棟ごとの色の種
 * @param b 建物
 * @returns 0〜255
 */
export function facadeTint(b: ProceduralBuildingDescriptor): number {
  return (Math.imul(Math.round(b.x * 10), 73) ^ Math.imul(Math.round(b.y * 10), 151)) & 255;
}

/**
 * 計算で描く柄の外装
 * @param pattern 柄
 * @param tint 棟ごとの色の種
 * @returns 外装
 */
export function patternStyle(pattern: keyof typeof PATTERN_KIND, tint: number): FacadeStyle {
  return { kind: PATTERN_KIND[pattern], pitch: PATTERN_PITCH[pattern], tint };
}

/** 全面ガラスの外装番号と柱間 */
const GLASS_STYLE: Pick<FacadeStyle, 'kind' | 'pitch'> = { kind: 3, pitch: 2 };

/**
 * 柄を持つ層の、立体の奥にある壁の外装
 * @param pattern 層の柄
 * @param tint 棟ごとの色の種
 * @returns 外装（縦ルーバーの奥はガラス、看板の奥は小窓）
 */
function layerPatternStyle(pattern: WallPattern, tint: number): FacadeStyle {
  if (pattern === 'louver') return { ...GLASS_STYLE, tint };
  return patternStyle(pattern === 'signs' ? 'tile' : pattern, tint);
}

/** 窓のない側面にする階（基礎と屋上の縁を除く） */
const BLIND_ROLES: ReadonlySet<ProceduralBuildingLayer['role']> = new Set(['ground', 'lower', 'mid']);

/**
 * 壁の向きに応じた外装（隣の棟に面した側面は窓なし、バルコニーと打ち放しの窓は正面と背面だけ。building_variety §5）
 * @param b 建物
 * @param layer 対象の階層
 * @param style 階層の外装
 * @param normal 壁の外向きの法線
 * @returns 外装（対象外は従来のアトラス）
 */
export function wallStyle(
  b: ProceduralBuildingDescriptor,
  layer: ProceduralBuildingLayer,
  style: FacadeStyle | undefined,
  normal: Corner,
): FacadeStyle | undefined {
  if (BLIND_ROLES.has(layer.role) && isBlindWall(b, ...normal)) {
    return patternStyle('blind', facadeTint(b));
  }
  const isFront = Math.abs(frontness(b.facingRad, ...normal)) > FRONT_DIRECTION;
  if (layer.wallPattern === 'balcony' && !isFront) return patternStyle('tile', facadeTint(b));
  if (layer.wallPattern === 'concrete' && isFront) return { ...GLASS_STYLE, tint: facadeTint(b) };
  return style;
}

/** 中層階のモジュールごとの外装番号と柱間 */
const MID_STYLES: ReadonlyMap<string, Pick<FacadeStyle, 'kind' | 'pitch'>> = new Map([
  ['mid_office', { kind: 1, pitch: 1.65 }],
  ['mid_office_ribbon', { kind: 2, pitch: 1.8 }],
  ['mid_commercial_glass', GLASS_STYLE],
]);

/**
 * 配置や既存の乱数列を変えずに、描画時だけ用途別の壁を選ぶ。
 * @param b 建物
 * @param layer 対象の階層
 * @returns 外装番号（独立窓、連窓、ガラス、駅、店舗、コンコース、バルコニー、小窓タイルの順）。対象外は従来のアトラス
 */
export function facadeStyle(b: ProceduralBuildingDescriptor, layer: ProceduralBuildingLayer): FacadeStyle | undefined {
  const tint = facadeTint(b);
  const station = b.kind === 'station_complex';
  if (layer.role === 'ground') {
    if (station) return { kind: 6, pitch: 2.5, tint, stationBase: b.baseZ };
    if (b.kind === 'commercial_building') return { kind: 5, pitch: 2, tint };
  }
  if (layer.role !== 'mid') return undefined;
  if (layer.wallPattern) return layerPatternStyle(layer.wallPattern, tint);
  if (station) return { kind: 4, pitch: 2.4, tint, stationBase: b.baseZ };
  const mid = MID_STYLES.get(layer.moduleId);
  return mid && { ...mid, tint };
}

/** 柱間座標で金属枠・タイル外壁・ガラス・ブラインド・テナント表現を分離する。画素幅に応じて細線のちらつきを抑える。 */
export const FACADE_FRAGMENT = `
float facadeMask = -1.0;
vec2 facadePixel = clamp(fwidth(vFacade.xy)*0.48,vec2(0.002),vec2(0.24));
${PATTERN_FRAGMENT} else if(vFacade.z > 0.5){
  float style = floor(vFacade.z+0.5);
  float shade = floor(vFacade.w+0.5);
  float tint = mod(shade,256.0) / 255.0;
  float pal = fract(tint * 5.73 + 0.17);
  bool shop = style >= 5.0;
  bool station = style == 4.0 || style == 6.0;
  vec2 panel = vec2(fract(vFacade.x),vFacade.y);
  vec2 rim = min(panel,1.0-panel);
  float post = station ? 0.036 : (style==1.0 ? 0.14 : (style==2.0 ? 0.042 : 0.030));
  float band = style==1.0 ? 0.17 : (style==2.0 ? 0.125 : 0.042);
  vec2 edge = vec2(post,band);
  vec2 pane = smoothstep(edge-facadePixel, edge+facadePixel, rim);
  facadeMask = pane.x*pane.y;
  float bay = floor(vFacade.x);
  float level = floor(shade/256.0);
  vec3 cell = fract(vec3(bay,level,tint)*vec3(0.1031,0.11369,3.13787));
  cell += dot(cell,cell.yzx+19.19);
  float variation = fract((cell.x+cell.y)*cell.z);
  float blindSeed = fract(variation * 13.37 + tint * 4.1);
  vec3 viewRay = normalize(cameraPosition-vWinPos);
  vec3 wallNormal = inverseTransformDirection(normal,viewMatrix);
  vec2 interiorRay = vec2(dot(viewRay.xz,vec2(wallNormal.z,-wallNormal.x)),viewRay.y)
    / max(0.42,abs(dot(viewRay,wallNormal)));
  vec3 mirror = reflect(-viewRay,wallNormal);
  float sky = clamp(0.52+0.42*mirror.x+0.28*mirror.z+vWinPos.y*0.006,0.0,1.0);
  float skyline = fract((vWinPos.x+vWinPos.z)*0.052+mirror.x*0.42+tint+vWinPos.y*0.011);
  float reflected = smoothstep(0.24,0.28,skyline)*(1.0-smoothstep(0.56,0.61,skyline));
  // 棟ごとの外壁パレット（ベージュ・オフホワイト・赤茶タイル・ウォームグレー・ダークチャコール）
  vec3 wallBase = pal < 0.28 ? vec3(0.60,0.54,0.44)
    : (pal < 0.50 ? vec3(0.66,0.67,0.66)
    : (pal < 0.68 ? vec3(0.48,0.32,0.27)
    : (pal < 0.84 ? vec3(0.45,0.44,0.42)
    : vec3(0.16,0.19,0.23))));
  // タイル目地・コンクリート打ち継ぎを低負荷で付与
  float tileX = 1.0 - smoothstep(0.0, 0.055, abs(fract(vFacade.x * 4.0) - 0.5));
  float tileY = 1.0 - smoothstep(0.0, 0.065, abs(fract(vFacade.y * 5.0) - 0.5));
  float masonry = (style <= 2.0) ? (1.0 - 0.11 * max(tileX, tileY)) : 1.0;
  // ガラス色（高層カーテンウォール・横連窓は濃色ダークブルー〜チャコールで引き締める）
  vec3 glassTone = style == 3.0
    ? mix(vec3(0.022,0.042,0.072), vec3(0.045,0.088,0.118), pal)
    : (style == 2.0
      ? mix(vec3(0.026,0.036,0.052), vec3(0.050,0.048,0.044), pal)
      : (pal < 0.35 ? vec3(0.042,0.048,0.056)
        : (pal < 0.68 ? vec3(0.052,0.045,0.040)
        : vec3(0.032,0.052,0.078))));
  vec3 glass = glassTone * (0.28 + sky*0.72 + 0.65*variation + 1.05*reflected + 0.35*(1.0-panel.y));
  glass += mix(vec3(0.16,0.22,0.28), vec3(0.24,0.28,0.32), pal) * smoothstep(0.76,1.0,skyline) * sky * (0.45 + 0.55*variation);
  // 窓ごとのブラインド（上端からランダム高さで降りた淡い横縞）
  if(style <= 3.0 && blindSeed > 0.42){
    float blindDrop = mix(0.26, 0.85, fract(blindSeed * 7.13));
    float inBlind = step(1.0 - blindDrop, panel.y);
    float slat = 0.90 + 0.10 * sin(panel.y * 78.0);
    vec3 blindCol = mix(vec3(0.36,0.34,0.31), vec3(0.50,0.49,0.46), fract(variation*3.7));
    glass = mix(glass, blindCol * slat * (0.40 + 0.24*sky), inBlind * (style==3.0 ? 0.22 : 0.46));
  }
  float trim = smoothstep(-facadePixel.y,0.044+facadePixel.y,rim.y)*smoothstep(-facadePixel.x,0.038+facadePixel.x,rim.x);
  vec3 frame = mix(vec3(0.045,0.058,0.072),vec3(0.90,0.91,0.89),trim);
  if(style<=3.0){
    vec3 sashCol = pal > 0.82 ? vec3(0.10,0.12,0.15) : vec3(0.16,0.17,0.19);
    float lip = smoothstep(0.0,0.052,panel.y)*(1.0-smoothstep(0.052,0.115,panel.y));
    float pier = 1.0-step(0.5,mod(floor(vFacade.x+0.5),mix(3.0,5.0,step(0.5,tint))));
    float pillar = pier*(1.0-smoothstep(0.06,0.13,rim.x));
    float innerRim = (1.0 - smoothstep(0.0, 0.032, rim.x - post)) * (1.0 - smoothstep(0.0, 0.038, rim.y - band));
    if(style == 3.0){
      // 全面カーテンウォール: 濃い外壁帯＋細いアルミマリオン
      vec3 mullion = mix(vec3(0.10,0.12,0.15), vec3(0.32,0.36,0.40), lip);
      float spandrel = 1.0 - smoothstep(0.10, 0.14, panel.y);
      float cwCol = mix(0.20, 0.34, pal);
      frame = mix(wallBase * cwCol, mullion, trim);
      glass = mix(glass, wallBase * 0.16 * (0.85 + 0.35*sky), spandrel * 0.85);
      facadeMask *= 1.0 - 0.82*pillar;
      frame = mix(frame, wallBase * 0.24, pillar * 0.68);
    } else {
      // 雑居・オフィスビル: タイル/コンクリート外壁＋アルミサッシ窓
      float sill = smoothstep(band - 0.035, band, panel.y) * (1.0 - smoothstep(band, band + 0.045, panel.y));
      frame = wallBase * masonry * (0.86 + 0.14*lip - 0.14*(1.0-panel.y)*0.5);
      // 窓の内枠（暗色アルミサッシ）
      frame = mix(frame, sashCol, smoothstep(post - 0.032, post - 0.004, rim.x) * smoothstep(band - 0.032, band - 0.004, rim.y));
      frame = mix(frame, wallBase * 1.10, sill * 0.48);
      if(style == 2.0){
        // 横連窓: シマウマ感を抑え、引き締まったダーク系スパンドレル帯にする
        float isDarkTower = step(28.0, vWinPos.y) + step(0.80, pal);
        vec3 ribbonCol = isDarkTower > 0.5 ? vec3(0.18,0.21,0.25) : wallBase * 0.72;
        frame = mix(frame, ribbonCol * masonry, 0.78);
        glass *= 0.88;
      } else {
        facadeMask *= 1.0 - 0.78*pillar;
      }
      // 商業低層階のみ（ワールド標高基準で高層への誤混入を防止）ごく控えめにテナント窓貼りシートを散らす
      if(vWinPos.y < 14.0 && variation > 0.86 && pal < 0.55){
        float poster = smoothstep(0.20, 0.26, panel.y) * (1.0 - smoothstep(0.58, 0.64, panel.y))
          * smoothstep(0.18, 0.24, panel.x) * (1.0 - smoothstep(0.76, 0.82, panel.x));
        vec3 decal = fract(variation * 19.7) < 0.38 ? vec3(0.78,0.20,0.18)
          : (fract(variation * 19.7) < 0.70 ? vec3(0.85,0.66,0.14) : vec3(0.16,0.44,0.74));
        glass = mix(glass, decal * 0.80, poster * 0.68);
      }
      // 窓下辺・上辺の奥行き影
      glass *= mix(0.68, 1.0, smoothstep(band, band + 0.14, panel.y));
      glass *= mix(0.72, 1.0, smoothstep(0.0, 0.16, 1.0 - panel.y));
    }
    glass *= 1.0 - 0.18 * innerRim;
  }
  if(station){
    float major = 1.0-step(0.5,mod(floor(vFacade.x+0.5),4.0));
    frame = mix(vec3(0.044,0.075,0.095),vec3(0.53,0.62,0.64),trim+major*0.28);
    vec2 concourse = vFacade.xy-interiorRay*vec2(0.58,0.23);
    float brace = abs(fract(concourse.x*0.25)-0.5)*2.0;
    float steel = 1.0-smoothstep(0.03,0.11,abs(fract(concourse.y)-brace));
    float beam = 1.0-smoothstep(0.04,0.12,abs(fract(concourse.y)-0.32));
    float hall = 1.0-smoothstep(13.0,26.0,level*0.5);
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
  float lit = step(station ? 0.85 : 0.88,variation);
  float strip = 1.0-smoothstep(0.05,0.18,abs(panel.y-0.68));
  glass += vec3(0.58,0.40,0.20)*lit*(0.16+strip*0.55);
  if(shop){
    vec2 shelfDepth = vFacade.xy-interiorRay*vec2(0.37,0.15);
    float shelf = smoothstep(0.04,0.11,shelfDepth.y)*(1.0-smoothstep(0.53,0.60,shelfDepth.y));
    float door = step(0.5,mod(bay,4.0));
    float stock = fract(floor(shelfDepth.x*5.0)*0.43+floor(shelfDepth.y*6.0)*0.31+tint);
    float ceiling = 1.0-smoothstep(0.035,0.095,abs(shelfDepth.y-0.60));
    float divider = smoothstep(0.02,0.13,abs(fract(shelfDepth.x*0.5)-0.5));
    float light = (0.16+0.42*variation+ceiling*1.16)*(1.0-shelf*door*(0.28+0.68*stock))*(0.20+0.80*divider);
    float jamb = smoothstep(0.018,0.065,abs(panel.x-0.5));
    facadeMask *= mix(jamb,1.0,door);
    totalEmissiveRadiance += mix(vec3(1.0,0.40,0.08),vec3(1.0,0.70,0.28),tint)*light*facadeMask*mix(1.0,0.72,uWindowGlow);
    glass *= 0.26;
    frame *= 0.14;
  }
  diffuseColor.rgb = mix(frame,glass,facadeMask);
}
`;
