/**
 * 小数を GLSL の float リテラルにする（整数のままだと int と解釈され、シェーダのコンパイルに失敗する）
 * @param v 値
 * @returns 小数点付きの文字列
 */
export function glslFloat(v: number): string {
  return Number.isInteger(v) ? `${v}.0` : `${v}`;
}
