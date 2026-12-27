/**
 * PLATEAU にない建物（官公庁など）を、OSM の建物で補う（roppongi_plateau_map §4.1）
 */
import { pointsBounds } from '../../src/domain/math/bounds';
import type { PlateauBuilding } from '../../src/domain/plateau/plateauZoning';
import type { Vec } from './roadGeneralize';

/** 点が多角形の中にあるか */
export function isInside([x, y]: Vec, polygon: readonly Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** OSM の建物の種類と、PLATEAU の用途コード（ほかの種類は用途不明とする） */
const BUILDING_USAGES: Readonly<Record<string, string>> = {
  office: '401',
  commercial: '402',
  retail: '402',
  hotel: '403',
  apartments: '412',
  government: '421',
  public: '421',
};

/** 名前から官公庁と分かる建物 */
const GOVERNMENT_NAME = /庁舎|省|議院|議事堂|議員会館|官邸|裁判所/;

/** 正の数のタグを読む */
function positiveTag(value: string | undefined): number | undefined {
  const parsed = Number.parseFloat(value ?? '');
  return parsed > 0 ? parsed : undefined;
}

/**
 * OSM の建物を、集計で使う建物に変換する
 * @param tags タグ
 * @param footprint 外形（ワールド座標）
 * @returns 建物
 */
export function toBuilding(tags: Record<string, string>, footprint: Vec[]): PlateauBuilding {
  const isGovernment = GOVERNMENT_NAME.test(tags.name ?? '');
  return {
    footprint,
    height: positiveTag(tags.height),
    storeys: positiveTag(tags['building:levels']),
    usage: isGovernment ? BUILDING_USAGES.government : BUILDING_USAGES[tags.building],
  };
}

/** 外接矩形の中心 */
function centerOf(points: readonly Vec[]): Vec {
  const box = pointsBounds(points);
  return [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2];
}

/**
 * 既にある建物と重ならないものだけを加える（中心が相手の外形に入るなら同じ建物とみなす）
 * @param existing 既にある建物
 * @param candidates 補う建物
 * @returns 既にある建物と、補った建物
 */
export function fillMissingBuildings(
  existing: readonly PlateauBuilding[],
  candidates: readonly PlateauBuilding[],
): PlateauBuilding[] {
  const known = existing.map(({ footprint }) => ({ footprint, center: centerOf(footprint) }));
  const missing = candidates.filter(({ footprint }) => {
    const center = centerOf(footprint);
    return !known.some((k) => isInside(center, k.footprint) || isInside(k.center, footprint));
  });
  return [...existing, ...missing];
}

/**
 * 端がつながる線を 1 つの輪にする
 * @param lines 線（向きと順序は問わない）
 * @returns 輪（つながらない線は使わない。最後の重複点は除く）
 */
export function joinRing(lines: ReadonlyArray<readonly Vec[]>): Vec[] {
  return joinRings(lines)[0] ?? [];
}

/**
 * 端がつながる線を輪にし、つながらない線は別の輪にする
 * @param lines 線（向きと順序は問わない）
 * @returns 輪（最後の重複点は除く）
 */
export function joinRings(lines: ReadonlyArray<readonly Vec[]>): Vec[][] {
  const rest = lines.map((line) => [...line]);
  const rings: Vec[][] = [];
  while (rest.length > 0) rings.push(takeRing(rest));
  return rings;
}

/**
 * 残りの線から 1 つの輪を作る（使った線は残りから除く）
 * @param rest 残りの線
 * @returns 輪
 */
function takeRing(rest: Vec[][]): Vec[] {
  const same = (a: Vec, b: Vec): boolean => a[0] === b[0] && a[1] === b[1];
  const ring = rest.shift() ?? [];
  while (rest.length > 0) {
    const end = ring[ring.length - 1];
    const index = rest.findIndex((line) => same(line[0], end) || same(line[line.length - 1], end));
    if (index < 0) break;
    const [next] = rest.splice(index, 1);
    if (!same(next[0], end)) next.reverse();
    ring.push(...next.slice(1));
  }
  if (ring.length > 1 && same(ring[0], ring[ring.length - 1])) ring.pop();
  return ring;
}
