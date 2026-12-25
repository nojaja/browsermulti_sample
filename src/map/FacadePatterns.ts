/**
 * 都心の街並みの壁の柄（building_variety §5）。画像を使わず、柱間座標から計算で描く
 */

/** 外装番号（1〜6 は Facade.ts の既存の外装） */
export const PATTERN_KIND = { balcony: 7, tile: 8, blind: 9, rail: 10, concrete: 11, sign: 12 } as const;
/** 柱間の実寸 [m] */
export const PATTERN_PITCH = { balcony: 3, tile: 2.2, blind: 2.5, rail: 1.5, concrete: 1.8, sign: 1.2 } as const;

/**
 * 柄を描く計算。壁の色は建物の色（頂点カラー）を使い、窓の範囲を facadeMask へ書く（夜の窓明かりと共有する）。
 * 画面で 1 画素より細かくなる模様は、画素の大きさに応じて消す。
 */
export const PATTERN_FRAGMENT = `
#define FACADE_BOX(p,lo,hi,s) (smoothstep((lo).x-(s).x,(lo).x+(s).x,(p).x)*(1.0-smoothstep((hi).x-(s).x,(hi).x+(s).x,(p).x))*smoothstep((lo).y-(s).y,(lo).y+(s).y,(p).y)*(1.0-smoothstep((hi).y-(s).y,(hi).y+(s).y,(p).y)))
if(vFacade.z > 6.5){
  float shade = floor(vFacade.w+0.5);
  float tint = mod(shade,256.0)/255.0;
  float level = floor(shade/256.0);
  float bay = floor(vFacade.x);
  vec2 p = vec2(vFacade.x-bay,vFacade.y);
  vec2 s = clamp(facadePixel,vec2(0.004),vec2(0.24));
  float fine = 1.0-smoothstep(0.05,0.16,max(facadePixel.x,facadePixel.y));
  vec3 cell = fract(vec3(bay,level,tint)*vec3(0.1031,0.11369,3.13787));
  cell += dot(cell,cell.yzx+19.19);
  float seed = fract((cell.x+cell.y)*cell.z);
  float wear = fract(sin(dot(floor(vWinPos.xz*0.8),vec2(12.9898,78.233)))*43758.5453);
  vec3 wall = vColor.rgb*0.62;
  vec3 glass = mix(vec3(0.030,0.042,0.056),vec3(0.085,0.110,0.130),p.y*0.7+seed*0.3);
  vec3 sash = vec3(0.24,0.25,0.26);
  float window = 0.0;
  if(vFacade.z < 7.5){
    // バルコニーの奥の壁: 掃き出し窓と室外機。手すり・床・仕切りは立体で作る（BalconyMesh）
    float door = FACADE_BOX(p,vec2(0.16,0.05),vec2(0.84,0.84),s);
    float frame = door*(1.0-FACADE_BOX(p,vec2(0.19,0.05),vec2(0.81,0.80),s));
    float mullion = door*(1.0-smoothstep(0.012,0.012+s.x,abs(p.x-0.5)));
    vec3 inner = wall*0.52;
    vec3 curtain = mix(glass,vec3(0.40,0.38,0.33),step(0.62,seed)*0.62*step(0.5,fract(p.x+seed)));
    vec3 color = mix(inner,curtain,door);
    color = mix(color,sash,max(frame,mullion));
    float unit = FACADE_BOX(p,vec2(0.05,0.08),vec2(0.15,0.34),s)*step(0.45,seed);
    color = mix(color,vec3(0.50),unit);
    color *= mix(1.0,0.38,smoothstep(0.50,0.96,p.y));
    window = door;
    diffuseColor.rgb = color;
  } else if(vFacade.z < 8.5){
    // 小窓のタイル張り: 目地、引き違いの小窓、窓下の室外機
    vec2 joint = abs(fract(vec2(vFacade.x*9.0,vFacade.y*22.0))-0.5);
    float grout = max(smoothstep(0.40,0.48,joint.x),smoothstep(0.38,0.47,joint.y))*fine;
    float brick = fract(sin(dot(floor(vec2(vFacade.x*9.0,vFacade.y*22.0+level*3.0)),vec2(41.3,289.1)))*4375.85);
    vec3 color = wall*(1.0-0.16*grout)*(1.0+0.09*(brick-0.5)*fine);
    float wide = 0.17+0.10*step(0.5,tint);
    vec2 lo = vec2(0.5-wide,0.36), hi = vec2(0.5+wide,0.80);
    window = FACADE_BOX(p,lo,hi,s);
    float outer = FACADE_BOX(p,lo-vec2(0.030,0.026),hi+vec2(0.030,0.026),s);
    color = mix(color,sash,outer);
    color = mix(color,wall*1.22,FACADE_BOX(p,vec2(lo.x-0.05,0.31),vec2(hi.x+0.05,0.335),s));
    vec3 pane = mix(glass,vec3(0.44,0.42,0.37),step(0.66,seed)*0.55*step(0.55,p.y));
    pane = mix(pane,sash,1.0-smoothstep(0.010,0.010+s.x,abs(p.x-0.5)));
    pane *= mix(0.62,1.0,1.0-smoothstep(0.70,0.80,p.y));
    color = mix(color,pane,window);
    float unit = FACADE_BOX(p,vec2(0.34,0.07),vec2(0.64,0.27),s)*step(0.72,fract(seed*7.7));
    float fan = 1.0-smoothstep(0.30,0.36,length((p-vec2(0.45,0.17))*vec2(4.0,4.6)));
    color = mix(color,mix(vec3(0.52),vec3(0.20),fan*fine),unit);
    diffuseColor.rgb = color;
  } else if(vFacade.z > 11.5){
    // 看板: 看板ごとに 1 色の地と、画数の多い文字に見える線の並び。夜は内照式として面全体が光る
    float hue = floor(fract(tint*17.31)*8.0);
    vec3 board = hue < 1.0 ? vec3(0.58,0.03,0.04) : (hue < 2.0 ? vec3(0.03,0.13,0.50)
      : (hue < 3.0 ? vec3(0.78,0.54,0.03) : (hue < 4.0 ? vec3(0.72,0.72,0.68)
      : (hue < 5.0 ? vec3(0.03,0.035,0.05) : (hue < 6.0 ? vec3(0.76,0.22,0.02)
      : (hue < 7.0 ? vec3(0.02,0.32,0.17) : vec3(0.68,0.06,0.32)))))));
    bool pale = hue == 2.0 || hue == 3.0;
    vec3 ink = pale ? (tint > 0.5 ? vec3(0.55,0.02,0.03) : vec3(0.04,0.05,0.10)) : vec3(0.84,0.83,0.78);
    float design = fract(tint*29.7);
    vec2 g = (p-vec2(0.13,design < 0.5 ? 0.24 : 0.40))/vec2(0.74,design < 0.5 ? 0.52 : 0.44);
    float inside = step(0.0,g.x)*step(g.x,1.0)*step(0.0,g.y)*step(g.y,1.0);
    vec2 cellId = floor(g*vec2(3.0,4.0)), q = abs(fract(g*vec2(3.0,4.0))-0.5);
    vec2 dice = fract(sin(vec2(dot(cellId,vec2(12.7,31.1)),dot(cellId,vec2(26.9,18.3)))+seed*61.7+tint*9.0)*43758.5);
    float stroke = max(step(0.34,dice.x)*step(q.y,0.19),step(0.52,dice.y)*step(q.x,0.17));
    float glyph = inside*mix(0.42,stroke,fine);
    vec3 color = board*(0.90+0.14*p.y);
    if(design >= 0.5) color = mix(color,mix(ink,board,0.35),FACADE_BOX(p,vec2(-1.0,0.12),vec2(2.0,0.28),s));
    color = mix(color,ink,glyph);
    color = mix(color,ink*0.75,1.0-smoothstep(0.022,0.022+s.y,min(p.y,1.0-p.y)));
    totalEmissiveRadiance += color*(0.10+0.55*uWindowGlow);
    diffuseColor.rgb = color;
  } else if(vFacade.z > 10.5){
    // 打ち放しコンクリート: 型枠の継ぎ目、セパレーターの丸い穴、板ごとの色むら、雨だれ
    float course = vWinPos.y/0.9;
    vec2 f = vec2(p.x,fract(course));
    float board = fract(sin(dot(vec2(bay,floor(course)),vec2(41.3,289.1))+tint*31.7)*4375.85);
    vec3 color = wall*(0.93+0.13*board+0.05*wear);
    vec2 seam = min(f,1.0-f)*vec2(1.8,0.9);
    color *= 1.0-0.34*(1.0-smoothstep(0.012,0.030,min(seam.x,seam.y)))*fine;
    vec2 hole = (abs(f-0.5)-vec2(0.25,0.24))*vec2(1.8,0.9);
    color *= 1.0-0.52*(1.0-smoothstep(0.030,0.048,length(hole)))*fine;
    float drip = fract(sin(floor(vFacade.x*6.0)*12.9898+tint*78.2)*43758.5453);
    color *= 1.0-0.15*step(0.70,drip)*smoothstep(0.25,1.0,p.y);
    diffuseColor.rgb = color;
  } else if(vFacade.z > 9.5){
    // バルコニーの手すり: 床版の小口と、棟ごとに違う腰壁（縦格子・コンクリート・ガラス）
    float post = 1.0-smoothstep(0.022,0.022+s.x,min(p.x,1.0-p.x));
    float bars = mix(0.42,step(0.30,abs(fract(vFacade.x*11.0)-0.5)),fine);
    vec3 color = wall*(1.04+0.05*wear);
    if(tint < 0.34) color = mix(wall*0.16,vec3(0.34,0.35,0.36),max(bars,post));
    else if(tint > 0.70) color = mix(vec3(0.13,0.19,0.21)+0.07*p.y,vec3(0.42,0.43,0.44),post);
    color = mix(color,vec3(0.60),smoothstep(0.92-s.y,0.92+s.y,p.y)*step(0.34,abs(tint-0.52)+0.16));
    float slab = 1.0-smoothstep(0.17-s.y,0.17+s.y,p.y);
    color = mix(color*(1.0-0.35*(1.0-smoothstep(0.17,0.25,p.y))),wall*1.18,slab);
    diffuseColor.rgb = color;
  } else {
    // 窓のない側面: モルタルの打ち継ぎ・雨だれ・縦配管・換気口
    float streak = fract(sin(floor(vFacade.x*7.0)*12.9898+tint*78.2)*43758.5453);
    vec3 color = mix(wall,vec3(dot(wall,vec3(0.333))),0.45)*(0.84+0.07*wear);
    color *= 1.0-0.13*step(0.72,streak)*fine;
    color *= 1.0-0.20*(1.0-smoothstep(0.012,0.012+s.y,p.y));
    float lane = step(0.70,fract(sin(bay*91.7+tint*311.7)*4375.85));
    float pipe = lane*(1.0-smoothstep(0.022,0.022+s.x,abs(p.x-0.30)));
    color = mix(color,vec3(0.40,0.41,0.41),pipe);
    color *= 1.0-0.30*lane*(1.0-smoothstep(0.018,0.018+s.x,abs(p.x-0.345)))*fine;
    float vent = FACADE_BOX(p,vec2(0.62,0.58),vec2(0.74,0.70),s)*step(0.74,seed);
    color = mix(color,mix(vec3(0.42),vec3(0.16),step(0.5,fract(p.y*42.0))*fine),vent);
    diffuseColor.rgb = color;
  }
  facadeMask = window;
}
`;
