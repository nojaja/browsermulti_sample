/**
 * 擁壁の上の白いガードレール（標準図の寸法。terrain_elevation_and_road_draping §6.6）
 *
 * 波形ビームと袖ビームは 1 つの静的メッシュ、支柱と反射板は 1 つの InstancedMesh にまとめる。
 */
import * as THREE from 'three';
import {
  type GuardrailPoint,
  WALL_GUARDRAIL_HEIGHT,
  type WallGuardrail,
  guardrailLength,
  sliceGuardrail,
} from '../../domain/road/network/WallGuardrails';
import { type Sink, getAwningMaterial, pushQuad, sinkToMesh } from '../environment/StreetDressingMesh';

/** ビームの高さ [m] */
const BEAM_HEIGHT = 0.35;
/** ビームの下端の、足元からの高さ [m] */
const BEAM_BOTTOM = WALL_GUARDRAIL_HEIGHT - BEAM_HEIGHT;
/** 波形の山の出 [m] */
const WAVE_DEPTH = 0.08;
/** 波形ビームの断面（道路側への出、ビームの下端からの高さ）。山が 2 つ並ぶ */
const WAVE_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [WAVE_DEPTH, 0.06],
  [WAVE_DEPTH, 0.11],
  [0, 0.175],
  [WAVE_DEPTH, 0.24],
  [WAVE_DEPTH, 0.29],
  [0, BEAM_HEIGHT],
];
/** 袖ビームの断面（平らな板） */
const SLEEVE_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [WAVE_DEPTH + 0.01, 0],
  [WAVE_DEPTH + 0.01, BEAM_HEIGHT],
];
/** 袖ビームの、裏へ丸く巻き込む所の半径 [m] と分割数・角度 [rad] */
const CURL_RADIUS = 0.13;
const CURL_STEPS = 5;
const CURL_ANGLE = Math.PI * 1.15;
/** 袖ビームの長さ（列の端から）[m] */
const SLEEVE_LENGTH = 0.53;
/** 支柱の直径 [m]・上端の高さ [m]・ビームの線から裏側への距離 [m] */
const POST_DIAMETER = 0.1143;
const POST_TOP = 0.7;
const POST_BACK = 0.13;
/** 反射板の半径 [m] と中心の高さ [m] */
const REFLECTOR_RADIUS = 0.06;
const REFLECTOR_Z = WALL_GUARDRAIL_HEIGHT + 0.09;

const BEAM_COLOR = new THREE.Color(0xf4f6f8);
const POST_COLOR = new THREE.Color(0xd9dee3);
const REFLECTOR_COLOR = new THREE.Color(0xffb347);

/**
 * 断面を線に沿って押し出す
 * @param sink 書き込み先
 * @param line 線
 * @param profile 断面（道路側への出、ビームの下端からの高さ）
 */
function extrude(sink: Sink, line: readonly GuardrailPoint[], profile: ReadonlyArray<readonly [number, number]>): void {
  /**
   * 断面の点の位置
   * @param g 線の点
   * @param k 断面の点の番号
   * @returns 位置
   */
  const at = (g: GuardrailPoint, k: number): [number, number, number] => {
    const [out, up] = profile[k];
    return [g.x + g.nx * out, g.y + g.ny * out, g.z + BEAM_BOTTOM + up];
  };
  for (let i = 0; i + 1 < line.length; i++) {
    for (let k = 0; k + 1 < profile.length; k++) {
      pushQuad(sink, at(line[i], k), at(line[i + 1], k), at(line[i + 1], k + 1), at(line[i], k + 1), BEAM_COLOR);
    }
  }
}

/**
 * 袖ビームの線（先が裏側へ丸く巻き込む）
 * @param line 列の端から内側へ向かう線
 * @returns 線
 */
function sleeveLine(line: readonly GuardrailPoint[]): GuardrailPoint[] {
  const flat = sliceGuardrail(line, CURL_RADIUS, Math.min(SLEEVE_LENGTH, guardrailLength(line)));
  const [from, next] = flat;
  const length = Math.hypot(next.x - from.x, next.y - from.y) || 1;
  // 列の外へ向かう向き
  const [ox, oy] = [(from.x - next.x) / length, (from.y - next.y) / length];
  const curl = Array.from({ length: CURL_STEPS }, (_, i): GuardrailPoint => {
    const angle = (CURL_ANGLE * (CURL_STEPS - i)) / CURL_STEPS;
    const [out, back] = [Math.sin(angle) * CURL_RADIUS, (1 - Math.cos(angle)) * CURL_RADIUS];
    return { ...from, x: from.x + ox * out - from.nx * back, y: from.y + oy * out - from.ny * back };
  });
  return [...curl, ...flat];
}

/**
 * ビームと袖ビームのメッシュ
 * @param rails ガードレール
 * @returns メッシュ
 */
function buildBeamMesh(rails: readonly WallGuardrail[]): THREE.Mesh {
  const sink: Sink = { pos: [], col: [] };
  for (const { line, isEnd } of rails) {
    const total = guardrailLength(line);
    const [from, to] = isEnd.map((end) => (end ? SLEEVE_LENGTH - 0.05 : 0));
    if (total - to > from) extrude(sink, sliceGuardrail(line, from, total - to), WAVE_PROFILE);
    if (isEnd[0]) extrude(sink, sleeveLine(line), SLEEVE_PROFILE);
    if (isEnd[1]) extrude(sink, sleeveLine([...line].reverse()), SLEEVE_PROFILE);
  }
  return sinkToMesh(sink, 'wallGuardrailBeams');
}

/**
 * 頂点の色を 1 色で塗る
 * @param geometry ジオメトリ
 * @param color 色
 * @returns 添字なしのジオメトリ
 */
function painted(geometry: THREE.BufferGeometry, color: THREE.Color): THREE.BufferGeometry {
  const flat = geometry.toNonIndexed();
  const count = flat.getAttribute('position').count;
  const colors = Float32Array.from({ length: count * 3 }, (_, i) => color.toArray()[i % 3]);
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return flat;
}

/**
 * 複数の部品を 1 つのジオメトリにまとめる
 * @param parts 添字なしの部品
 * @returns ジオメトリ
 */
function merged(parts: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const values = parts.flatMap((p) => [...p.getAttribute(name).array]);
    out.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  }
  return out;
}

/** 部品の形（ローカル +X が道路側、+Y が上） */
let postGeometry: THREE.BufferGeometry | null = null;
let reflectorGeometry: THREE.BufferGeometry | null = null;

/**
 * 支柱（丸パイプと、ビームとの間のブラケット、ビームの中央の丸い反射材）
 * @returns ジオメトリ（共有）
 */
function getPostGeometry(): THREE.BufferGeometry {
  if (postGeometry) return postGeometry;
  const radius = POST_DIAMETER / 2;
  const middle = BEAM_BOTTOM + BEAM_HEIGHT / 2;
  const pipe = new THREE.CylinderGeometry(radius, radius, POST_TOP, 7).translate(-POST_BACK, POST_TOP / 2, 0);
  const bracket = new THREE.BoxGeometry(POST_BACK - radius, 0.08, 0.14).translate(-(POST_BACK - radius) / 2, middle, 0);
  const stud = new THREE.CircleGeometry(0.03, 6).rotateY(Math.PI / 2).translate(0.01, middle, 0);
  postGeometry = merged([painted(pipe, POST_COLOR), painted(bracket, POST_COLOR), painted(stud, REFLECTOR_COLOR)]);
  return postGeometry;
}

/**
 * 端の支柱の上の反射板（細い柄と、走ってくる車へ向く丸い板）
 * @returns ジオメトリ（共有）
 */
function getReflectorGeometry(): THREE.BufferGeometry {
  if (reflectorGeometry) return reflectorGeometry;
  const stem = new THREE.BoxGeometry(0.03, 0.2, 0.03).translate(0, REFLECTOR_Z - 0.1, 0);
  const disc = new THREE.CylinderGeometry(REFLECTOR_RADIUS, REFLECTOR_RADIUS, 0.03, 10)
    .rotateX(Math.PI / 2)
    .translate(0, REFLECTOR_Z, 0);
  reflectorGeometry = merged([painted(stem, POST_COLOR), painted(disc, REFLECTOR_COLOR)]);
  return reflectorGeometry;
}

/**
 * 同じ部品を、ガードレールの線の点ごとに置く
 * @param geometry 部品
 * @param at 置く点
 * @param name メッシュの名前
 * @returns メッシュ
 */
function buildInstances(
  geometry: THREE.BufferGeometry,
  at: readonly GuardrailPoint[],
  name: string,
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, getAwningMaterial(), at.length);
  const matrix = new THREE.Matrix4();
  at.forEach((g, i) => {
    matrix.makeRotationY(-Math.atan2(g.ny, g.nx)).setPosition(g.x, g.z, g.y);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.computeBoundingSphere();
  mesh.name = name;
  return mesh;
}

/**
 * 擁壁の上の白いガードレールを作る
 * @param rails ガードレール
 * @returns メッシュ（無ければ空）
 */
export function buildWallGuardrailMeshes(rails: readonly WallGuardrail[]): THREE.Mesh[] {
  if (rails.length === 0) return [];
  const posts = rails.flatMap((r) => r.posts);
  const ends = rails.flatMap(({ posts: p, isEnd }) => [
    ...(isEnd[0] ? [p[0]] : []),
    ...(isEnd[1] ? [p[p.length - 1]] : []),
  ]);
  const out: THREE.Mesh[] = [buildBeamMesh(rails), buildInstances(getPostGeometry(), posts, 'wallGuardrailPosts')];
  if (ends.length > 0) out.push(buildInstances(getReflectorGeometry(), ends, 'wallGuardrailReflectors'));
  return out;
}
