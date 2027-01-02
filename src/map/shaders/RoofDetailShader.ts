import * as THREE from 'three';
import type { RoofDetail } from '../../domain/placement/rooftopMesh';
import { chainShaderInjection } from './ShaderChain';

/**
 * 頂点の模様座標（U/V）を計算して書き込む
 * @param data 頂点属性バッファ
 * @param i 頂点インデックス
 * @param u 水平座標 0..1
 * @param v 奥行座標 0..1
 * @param height 高さ座標 0..1
 * @param kind 模様種別
 * @param swapAlong 長辺方向を先にするか
 */
function writeDetailVertex(
  data: Uint8Array,
  i: number,
  u: number,
  v: number,
  height: number,
  kind: RoofDetail['kind'],
  swapAlong: boolean,
): void {
  data[i * 3] = Math.round(255 * (swapAlong ? v : u));
  const usePlanar = kind === 1 || (kind >= 9 && kind !== 15);
  const second = usePlanar ? (swapAlong ? u : v) : height;
  data[i * 3 + 1] = Math.round(255 * second);
  data[i * 3 + 2] = kind;
}

/**
 * 設備ごとの外接箱を基準に模様用の UV を作る。元のアトラス座標は保持する。
 * @param data 頂点ごとの UV と種類
 * @param pos 結合後の座標
 * @param start 設備の開始頂点
 * @param detail 模様の範囲
 */
function fillDetail(
  data: Uint8Array,
  pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  start: number,
  detail: RoofDetail,
): void {
  const vertices = Array.from({ length: 3 * detail.count }, (_, i) => start + 3 * detail.first + i);
  const box = new THREE.Box3();
  const point = new THREE.Vector3();
  const [cos, sin] = [Math.cos(detail.angle ?? 0), Math.sin(detail.angle ?? 0)];
  /**
   * 頂点を、設備の向きにそろえた座標で読む
   * @param i 頂点の番号
   * @returns 座標
   */
  const readPoint = (i: number): THREE.Vector3 => {
    const { x, y, z } = point.fromBufferAttribute(pos, i);
    return point.set(x * cos + z * sin, y, z * cos - x * sin);
  };
  for (const i of vertices) box.expandByPoint(readPoint(i));
  const { min } = box;
  const size = box.getSize(new THREE.Vector3());
  const spanX = Math.max(1e-4, size.x);
  const spanZ = Math.max(1e-4, size.z);
  const swapAlong =
    ((detail.kind === 3 || detail.kind === 12) && spanX > spanZ) || (detail.kind === 15 && spanZ > spanX);
  for (const i of vertices) {
    readPoint(i).sub(min);
    const height = size.y === 0 ? 1 : point.y / size.y;
    writeDetailVertex(data, i, point.x / spanX, point.z / spanZ, height, detail.kind, swapAlong);
  }
}

/**
 * 既存の屋根メッシュに模様用属性だけを追加する。
 * @param geo 結合済み形状
 * @param count 設備の三角形数
 * @param details ファン・筐体・配管・塔屋・緑化・笠木等の範囲
 * @param surfaces 防水面の種類を頂点ごとに並べた配列
 */
export function setRoofDetails(
  geo: THREE.BufferGeometry,
  count: number,
  details: readonly RoofDetail[],
  surfaces: readonly number[],
): void {
  const pos = geo.getAttribute('position');
  const data = new Uint8Array(pos.count * 3);
  const start = pos.count - count * 3;
  for (const d of details) fillDetail(data, pos, start, d);
  // 防水面の頂点は、設備の直前に並ぶ
  for (const [i, surface] of surfaces.entries()) data[(start - surfaces.length + i) * 3 + 2] = surface;
  geo.setAttribute('roofDetail', new THREE.BufferAttribute(data, 3));
}

/** GLSL 共通ノイズ関数（フラグメントシェーダのトップレベルへ差し込む） */
const ROOF_HELPERS = `
varying vec3 vRoofDetail;
float roofHash(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float roofNoise(vec2 p){
  vec2 i=floor(p);
  vec2 f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(
    mix(roofHash(i),roofHash(i+vec2(1.0,0.0)),f.x),
    mix(roofHash(i+vec2(0.0,1.0)),roofHash(i+vec2(1.0,1.0)),f.x),
    f.y
  );
}
`;

/** ファンの羽根と同心円グリル、放熱フィン、架台、配管の陰影、防水面の継ぎ目・経年汚れを描く。 */
const ROOF_FRAGMENT = `
vec2 localRoof = vRoofDetail.xy/255.0;
float part = floor(vRoofDetail.z+0.5);
float roofGrit = roofNoise(vRoadUv*2.3)*0.6 + roofNoise(vRoadUv*6.7)*0.4;
float roofStain = roofNoise(vRoadUv*0.17)*0.62 + roofNoise(vRoadUv*0.43)*0.38;
if(part==1.0){
  vec2 q=localRoof*2.0-1.0;
  float r=length(q);
  float blade=sin(7.0*atan(q.y,q.x+0.0001)+4.5*r);
  float ringMesh=step(0.76,fract(r*5.0));
  float hub=1.0-smoothstep(0.11,0.20,r);
  float bezel=smoothstep(0.78,0.88,r);
  float fan=0.042+0.075*blade*blade+0.075*ringMesh+0.26*hub+0.26*bezel;
  float spoke=exp(-min(abs(q.x),abs(q.y))*18.0)*step(r,0.92)*0.09;
  diffuseColor.rgb=vec3(mix(fan+spoke,0.68,smoothstep(0.91,1.0,r)));
}else if(part==2.0){
  float h=localRoof.y;
  float grille=0.58+0.42*smoothstep(0.12,0.48,fract(h*9.0));
  float plinth=mix(0.18,1.0,smoothstep(0.06,0.28,h));
  float panel=1.0-0.14*(1.0-smoothstep(0.0,0.06,abs(fract(localRoof.x*3.0)-0.5)));
  float topEdge=min(min(localRoof.x,1.0-localRoof.x),0.5);
  float topRim=step(0.93,h)*mix(0.84,1.16,smoothstep(0.0,0.12,topEdge));
  float shade=step(0.93,h)>0.5?topRim*(0.94+0.10*roofGrit):grille*panel;
  diffuseColor.rgb*=plinth*shade;
}else if(part==3.0){
  float d1=abs(localRoof.x-0.30);
  float d2=abs(localRoof.x-0.68);
  float pipeA=0.22+1.25*(1.0-smoothstep(0.0,0.20,d1));
  float pipeB=0.20+1.15*(1.0-smoothstep(0.0,0.19,d2));
  float pipes=max(pipeA,pipeB);
  float gap=smoothstep(0.45,0.52,localRoof.x)*smoothstep(0.56,0.49,localRoof.x);
  float joint=abs(fract((vRoadUv.x+vRoadUv.y)/2.1)-0.5);
  float collar=1.0-smoothstep(0.015,0.06,joint);
  float sleeper=1.0-smoothstep(0.04,0.09,abs(fract((vRoadUv.x+vRoadUv.y)/3.6)-0.5));
  float duct=mix(0.40,1.05,localRoof.y)*mix(pipes,0.38,gap*0.55);
  duct=mix(duct,0.26,collar*0.85);
  duct=mix(duct,0.20,sleeper*0.45*(1.0-localRoof.y*0.6));
  diffuseColor.rgb*=duct;
}else if(part==7.0){
  float h=localRoof.y;
  if(h>0.93){
    vec2 pc=vRoadUv/2.2;
    vec2 ps=abs(fract(pc+0.5)-0.5);
    vec2 paa=max(vec2(0.01),fwidth(pc)*0.55);
    float seam=min(smoothstep(vec2(0.025)-paa,vec2(0.025)+paa,ps).x,smoothstep(vec2(0.025)-paa,vec2(0.025)+paa,ps).y);
    vec2 hc=fract(vRoadUv*0.14);
    float hatch=step(0.55,hc.x)*step(hc.x,0.72)*step(0.28,hc.y)*step(hc.y,0.48);
    float hatchRim=step(0.525,hc.x)*step(hc.x,0.745)*step(0.255,hc.y)*step(hc.y,0.505)-hatch;
    float coping=1.0-smoothstep(0.0,0.09,min(localRoof.x,1.0-localRoof.x));
    float tone=(0.74+0.34*roofStain)*(0.90+0.16*roofGrit)*mix(0.56,1.0,seam);
    tone=mix(tone,0.44,hatch*0.68);
    tone=mix(tone,1.06,hatchRim*0.62);
    tone=mix(tone,1.16,coping*0.58);
    diffuseColor.rgb*=tone;
  }else{
    float panelX=smoothstep(0.0,0.06,abs(fract(localRoof.x*4.0)-0.5));
    float panelY=smoothstep(0.0,0.08,abs(fract(h*2.0)-0.5));
    float louver=0.72+0.28*smoothstep(0.15,0.45,fract(h*10.0))*step(0.54,h)*step(h,0.84);
    float plinth=mix(0.18,1.0,smoothstep(0.04,0.36,h));
    diffuseColor.rgb*=plinth*louver*mix(0.70,1.0,min(panelX,panelY))*(0.86+0.18*roofStain);
  }
}else if(part==8.0){
  float h=localRoof.y;
  vec2 cell=vRoadUv/1.0;
  vec2 cs=abs(fract(cell+0.5)-0.5);
  float seam=min(smoothstep(0.02,0.06,cs.x),smoothstep(0.02,0.06,cs.y));
  float plinth=mix(0.22,1.0,smoothstep(0.04,0.30,h));
  float sideSeam=mix(0.72,1.0,smoothstep(0.0,0.06,abs(fract(localRoof.x*3.0)-0.5)));
  diffuseColor.rgb*=plinth*(0.88+0.18*roofGrit)*mix(0.64,1.0,h>0.93?seam:sideSeam);
}else if(part==9.0){
  float border=min(min(localRoof.x,1.0-localRoof.x),min(localRoof.y,1.0-localRoof.y));
  float gravel=1.0-smoothstep(0.085,0.115,border);
  float curbLine=smoothstep(0.08,0.095,border)*(1.0-smoothstep(0.105,0.125,border));
  float rimShadow=smoothstep(0.0,0.055,border);
  float mow=0.90+0.12*sin(vRoadUv.x*1.6);
  float turf=roofNoise(vRoadUv*1.2)*0.55+roofNoise(vRoadUv*4.8)*0.45;
  vec3 grassCol=diffuseColor.rgb*(0.64+0.64*turf)*mow;
  vec3 gravelCol=vec3(0.60,0.58,0.53)*(0.72+0.54*roofGrit);
  diffuseColor.rgb=mix(grassCol,gravelCol,gravel)*mix(0.50,1.0,rimShadow);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.26,0.24,0.22),curbLine*0.62);
}else if(part==10.0){
  float border=min(min(localRoof.x,1.0-localRoof.x),min(localRoof.y,1.0-localRoof.y));
  float frame=1.0-smoothstep(0.025,0.06,border);
  float railTick=step(0.45,abs(fract((vRoadUv.x+vRoadUv.y)*0.9)-0.5));
  float scuff=0.72+0.36*roofStain;
  float grit=0.86+0.24*roofGrit;
  vec3 padCol=diffuseColor.rgb*scuff*grit;
  vec3 fenceCol=mix(vec3(0.62,0.59,0.54),vec3(0.84,0.82,0.78),railTick);
  diffuseColor.rgb=mix(padCol,fenceCol,frame*0.72);
}else if(part==11.0){
  vec2 sub=fract(localRoof*vec2(6.0,4.0));
  vec2 bus=abs(sub-0.5);
  float grid=smoothstep(0.39,0.46,max(bus.x,bus.y));
  float busBar=1.0-smoothstep(0.01,0.032,abs(fract(localRoof.x*6.0)-0.5));
  float sheen=0.86+0.38*localRoof.y+0.16*sin(vRoadUv.x*0.6+vRoadUv.y*0.4);
  diffuseColor.rgb=mix(diffuseColor.rgb*sheen,vec3(0.66,0.72,0.80),grid*0.62+busBar*0.20);
}else if(part==12.0){
  float joint=abs(fract((vRoadUv.x+vRoadUv.y)/1.8)-0.5);
  float seam=1.0-smoothstep(0.012,0.045,joint);
  float edgeShade=smoothstep(0.0,0.28,min(localRoof.y,1.0-localRoof.y));
  float grime=0.84+0.24*roofStain;
  diffuseColor.rgb*=grime*mix(0.64,1.12,edgeShade)*mix(1.0,0.42,seam);
}else if(part==13.0){
  float border=min(min(localRoof.x,1.0-localRoof.x),min(localRoof.y,1.0-localRoof.y));
  float rim=1.0-smoothstep(0.04,0.10,border);
  float grip=0.90+0.16*step(0.5,fract((vRoadUv.x+vRoadUv.y)*6.0));
  vec3 matCol=diffuseColor.rgb*grip*(0.88+0.18*roofGrit);
  diffuseColor.rgb=mix(matCol,vec3(0.76,0.74,0.58),rim*0.55);
}else if(part==14.0){
  vec2 q=localRoof*2.0-1.0;
  float r=length(q);
  float grate=0.45+0.55*step(0.5,fract(localRoof.x*5.0));
  float ring=smoothstep(0.55,0.72,r);
  diffuseColor.rgb=vec3(mix(0.14*grate,0.34,ring));
}else if(part==15.0){
  float bx=localRoof.x;
  float by=localRoof.y;
  float bezel=1.0-smoothstep(0.05,0.09,min(min(bx,1.0-bx),min(by,1.0-by)));
  float stripe=smoothstep(0.24,0.28,by)*(1.0-smoothstep(0.68,0.72,by));
  float textBar=step(0.14,bx)*step(bx,0.86)*step(0.40,by)*step(by,0.60)*step(0.26,fract(bx*6.0));
  float subBar=step(0.22,bx)*step(bx,0.78)*step(0.18,by)*step(by,0.26);
  float seed=fract((vRoadUv.x+vRoadUv.y)*0.17);
  vec3 bg=seed<0.33?vec3(0.76,0.16,0.14):(seed<0.66?vec3(0.10,0.34,0.72):vec3(0.88,0.60,0.10));
  vec3 accent=seed<0.33?vec3(0.98,0.82,0.20):vec3(0.96,0.96,0.94);
  vec3 panelCol=mix(bg,mix(bg*0.65,vec3(0.12,0.14,0.18),0.45),step(0.55,bx*0.7+by*0.3)*0.4);
  panelCol=mix(panelCol,bg*1.22,stripe*0.4);
  panelCol=mix(panelCol,accent,textBar*0.90);
  panelCol=mix(panelCol,vec3(0.92,0.92,0.90),subBar*0.65);
  diffuseColor.rgb=mix(panelCol,vec3(0.08,0.10,0.13),bezel*0.95);
}else if(part>=4.0){
  vec2 cell=vRoadUv/(part==4.0?vec2(2.0,6.0):vec2(3.0));
  vec2 seam=abs(fract(cell+0.5)-0.5);
  vec2 aa=max(vec2(0.008),fwidth(cell)*0.55);
  vec2 lines=smoothstep(vec2(0.018)-aa,vec2(0.018)+aa,seam);
  float fade=min(lines.x,lines.y);
  float dirtNearSeam=smoothstep(0.015,0.22,min(seam.x,seam.y));
  float panelHash=roofHash(floor(cell+0.5));
  float stainPool=smoothstep(0.56,0.88,roofStain);
  float seamDark=part==6.0?0.68:(part==5.0?0.38:0.46);
  float weather=(0.72+0.38*roofStain)*(0.86+0.22*roofGrit)*(0.82+0.22*panelHash);
  diffuseColor.rgb*=weather*mix(0.76,1.0,dirtNearSeam)*mix(1.0,0.78,stainPool*0.45)*mix(seamDark,1.0,fade);
}
`;

/**
 * 屋根専用の材質に、路面の微細ノイズと共存する模様を一度だけ加える。
 * @param mat 屋根材質
 */
export function applyRoofDetails(mat: THREE.Material): void {
  chainShaderInjection(mat, 'roofDetail', 'roof-detail', (shader) => {
    shader.vertexShader =
      'attribute vec3 roofDetail; varying vec3 vRoofDetail;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoofDetail=roofDetail;');
    shader.fragmentShader =
      ROOF_HELPERS +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' + ROOF_FRAGMENT,
      );
  });
}
