import * as THREE from 'three';
import type { RoofDetail } from '../domain/placement/rooftopMesh';
import { chainShaderInjection } from './ShaderChain';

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
  const first = start + 3 * detail.first;
  const end = first + 3 * detail.count;
  let x = Infinity,
    y = Infinity,
    z = Infinity,
    right = -Infinity,
    top = -Infinity,
    back = -Infinity;
  for (let i = first; i < end; i++) {
    x = Math.min(x, pos.getX(i));
    y = Math.min(y, pos.getY(i));
    z = Math.min(z, pos.getZ(i));
    right = Math.max(right, pos.getX(i));
    top = Math.max(top, pos.getY(i));
    back = Math.max(back, pos.getZ(i));
  }
  const alongX = right - x > back - z;
  for (let i = first; i < end; i++) {
    const u = (pos.getX(i) - x) / (right - x);
    const v = (pos.getZ(i) - z) / (back - z);
    data[i * 3] = Math.round(255 * (detail.kind === 3 && alongX ? v : u));
    const height = top === y ? 1 : (pos.getY(i) - y) / (top - y);
    data[i * 3 + 1] = Math.round(255 * (detail.kind === 1 ? v : height));
    data[i * 3 + 2] = detail.kind;
  }
}

/**
 * 既存の屋根メッシュに模様用属性だけを追加する。
 * @param geo 結合済み形状
 * @param count 設備の三角形数
 * @param details ファン・筐体・配管の範囲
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
  for (let i = 0; i < surfaces.length; i++) data[(start - surfaces.length + i) * 3 + 2] = surfaces[i];
  geo.setAttribute('roofDetail', new THREE.BufferAttribute(data, 3));
}

/** ファンの羽根と同心円グリル、放熱フィン、架台、配管の陰影、防水面の継ぎ目を描く。 */
const ROOF_FRAGMENT = `
vec2 localRoof = vRoofDetail.xy/255.0;
float part = floor(vRoofDetail.z+0.5);
if(part==1.0){
  vec2 q=localRoof*2.0-1.0;
  float r=length(q);
  float blade=sin(7.0*atan(q.y,q.x+0.0001)+4.0*r);
  float fan=0.048+0.065*blade*blade+0.068*step(0.78,fract(r*4.0));
  fan+=0.28*(1.0-smoothstep(0.13,0.21,r))+0.22*smoothstep(0.78,0.87,r);
  diffuseColor.rgb=vec3(mix(fan,0.61,smoothstep(0.90,1.0,r)));
}else if(part==2.0){
  float h=localRoof.y;
  float grille=0.66+0.34*smoothstep(0.1,0.45,fract(h*8.0));
  float plinth=mix(0.22,1.0,smoothstep(0.08,0.22,h));
  diffuseColor.rgb*=plinth*mix(grille,1.18,step(0.92,h));
}else if(part==3.0){
  float d=abs(localRoof.x-0.44);
  float metal=0.26+1.52*(1.0-smoothstep(0.0,0.25,d));
  float joint=abs(fract((vRoadUv.x+vRoadUv.y)/2.4)-0.5);
  float collar=1.0-smoothstep(0.018,0.065,joint);
  float duct=mix(0.52,1.0,localRoof.y)*mix(metal,0.68,smoothstep(0.30,0.42,d));
  diffuseColor.rgb*=mix(duct,0.34,collar);
}else if(part>=4.0){
  vec2 cell=vRoadUv/(part==4.0?vec2(2.0,6.0):vec2(3.0));
  vec2 seam=abs(fract(cell+0.5)-0.5);
  vec2 aa=max(vec2(0.008),fwidth(cell)*0.52);
  vec2 lines=smoothstep(vec2(0.018)-aa,vec2(0.018)+aa,seam);
  float fade=min(lines.x,lines.y);
  float panelHash=fract(sin(dot(floor(cell+0.5),vec2(127.1,311.7)))*43758.5453);
  diffuseColor.rgb*=(0.92+0.13*panelHash)*mix(part==6.0?0.80:0.54,1.0,fade);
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
      'varying vec3 vRoofDetail;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' + ROOF_FRAGMENT,
      );
  });
}
