import * as THREE from 'three';

/**
 * 頂点ごとに位置・UV・色・外装を 1 行へまとめる（左右・表裏の取り違えが差分で読める形）
 * @param object メッシュ
 * @returns 頂点ごとの文字列
 */
export function describeVertices(object: THREE.Object3D | null): string[] {
  if (!(object instanceof THREE.Mesh)) throw new Error('メッシュが作られていない');
  const geo = object.geometry as THREE.BufferGeometry;
  const names = ['position', 'uv', 'color', 'facade', 'aShellT'].filter((n) => geo.hasAttribute(n));
  return Array.from({ length: geo.getAttribute('position').count }, (_, i) =>
    names
      .map((n) => {
        const a = geo.getAttribute(n);
        const values = Array.from({ length: a.itemSize }, (_v, k) => Number(a.getComponent(i, k).toFixed(3)) + 0);
        return `${n[0]}(${values.join(' ')})`;
      })
      .join(' '),
  );
}
