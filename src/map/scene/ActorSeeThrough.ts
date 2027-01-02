import type * as THREE from 'three';
import {
  bindSeeThroughShader,
  SEE_THROUGH_FRAGMENT_HEADER,
  SEE_THROUGH_VERTEX_HEADER,
  seeThroughCutout,
  type SeeThroughUniforms,
} from '../shaders/SeeThroughShader';

/**
 * 動く物（車・人物・タイヤ痕・エフェクト・ヘッドライトの照射）の透かし（graphics_shadow_and_occlusion §2.3）
 *
 * 高架の床版を抜いても、その上を走る車やタイヤ痕が残ると自機が隠れるため、上の段の物も同じ窓で抜く。
 * 自機や隣の車の屋根は頭より高いので、頭から一定の高さ（LEVEL_CLEARANCE）までは抜かない。
 */

/**
 * 画面上の位置からワールド座標を求める（透視投影のカメラ）
 * エフェクトの頂点シェーダは変数名も計算の順番もまちまちなので、どれにもある gl_Position から戻す。
 */
const ACTOR_VERTEX_BODY = `
float seeThroughViewZ = -gl_Position.w;
vec3 seeThroughView = vec3(
  (gl_Position.xy - projectionMatrix[2].xy * seeThroughViewZ) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]),
  seeThroughViewZ
);
vSeeThroughWorld = transpose(mat3(viewMatrix)) * (seeThroughView - viewMatrix[3].xyz);
`;

/**
 * main の末尾へ処理を足す（main はどのシェーダでも最後の関数）
 * @param source シェーダ
 * @param header 先頭に足す宣言
 * @param body 末尾に足す処理
 * @returns 足したシェーダ
 */
function appendToMain(source: string, header: string, body: string): string {
  const end = source.lastIndexOf('}');
  return `${header}${source.slice(0, end)}${body}${source.slice(end)}`;
}

/**
 * 動く物のグループへ透かしを差し込む。マテリアルは試合中にも増えるので描画の直前に毎回呼ぶ（差し込み済みなら何もしない）
 * @param group 車両・人物・エフェクトなどのグループ
 * @param uniforms ワールドの透かしと共有するユニフォーム
 */
export function applySeeThroughToActors(group: THREE.Object3D, uniforms: SeeThroughUniforms): void {
  group.traverse((obj) => {
    // メッシュのほか、スプライト・点・線もマテリアルを持つ
    const { material } = obj as THREE.Mesh;
    if (!material || obj.userData.noSeeThrough) return;
    for (const m of Array.isArray(material) ? material : [material]) {
      if (m.userData.seeThroughUniforms === uniforms) continue;
      bindSeeThroughShader(m, uniforms, 'see-through-actor', (shader) => {
        shader.vertexShader = appendToMain(shader.vertexShader, SEE_THROUGH_VERTEX_HEADER, ACTOR_VERTEX_BODY);
        shader.fragmentShader = appendToMain(
          shader.fragmentShader,
          SEE_THROUGH_FRAGMENT_HEADER,
          seeThroughCutout('actor'),
        );
        return true;
      });
    }
  });
}
