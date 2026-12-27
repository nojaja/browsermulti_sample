/**
 * PLATEAU の CityGML から、建物の外形・属性と地形の標高を読み取る
 *
 * ファイルは 1 つ数百 MB あるため、全体を XML として展開せず、建物・三角形の単位で順に読む。
 */
import { signedArea } from '../../src/domain/math/bounds';

/** 緯度経度のままの建物 1 棟 */
export interface CityGmlBuilding {
  id: string;
  /** 外形（[緯度, 経度]） */
  ring: Array<[number, number]>;
  height?: number;
  storeys?: number;
  usage?: string;
}

const BUILDING_OPEN = '<bldg:Building ';
const BUILDING_CLOSE = '</bldg:Building>';
const POS_OPEN = '<gml:posList';
const POS_CLOSE = '</gml:posList>';

/**
 * 終わりの目印ごとに文字列を区切って取り出す
 * @param chunks 文字列の断片
 * @param close 終わりの目印
 * @yields 目印の直前までの文字列
 */
async function* splitBy(chunks: AsyncIterable<string>, close: string): AsyncGenerator<string> {
  let rest = '';
  for await (const chunk of chunks) {
    const parts = (rest + chunk).split(close);
    rest = parts.pop() ?? '';
    yield* parts;
  }
}

/** 緯度・経度・高さの並びを [緯度, 経度] の輪へ変換する（最後の重複点は除く） */
function parseRing(text: string): Array<[number, number]> {
  const v = text.trim().split(/\s+/).map(Number);
  const ring: Array<[number, number]> = [];
  for (let i = 0; i + 2 < v.length; i += 3) ring.push([v[i], v[i + 1]]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (ring.length > 1 && first[0] === last[0] && first[1] === last[1]) ring.pop();
  return ring;
}

/** 値が不明なときに入っている数 */
const MISSING_VALUE = 9999;

/** 正の数だけを取り出す（欠損は 0・-9999・9999 で入っている） */
function positiveNumber(text: string | undefined): number | undefined {
  const value = Number(text);
  return text !== undefined && Number.isFinite(value) && value > 0 && value < MISSING_VALUE ? value : undefined;
}

/** 建物 1 棟分の XML を解釈する（LOD0 の外形がなければ null） */
export function parseBuildingXml(xml: string): CityGmlBuilding | null {
  const lod0 = xml.match(/<bldg:lod0(?:RoofEdge|FootPrint)>([\s\S]*?)<\/bldg:lod0(?:RoofEdge|FootPrint)>/)?.[1];
  if (!lod0) return null;
  const rings = [...lod0.matchAll(/<gml:exterior>[\s\S]*?<gml:posList[^>]*>([^<]+)</g)].map((m) => parseRing(m[1]));
  // 複数の面に分かれている建物は、最も大きい面を外形とする
  rings.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
  if (!rings[0] || rings[0].length < 3) return null;
  return {
    id: xml.match(/gml:id="([^"]+)"/)?.[1] ?? '',
    ring: rings[0],
    height: positiveNumber(xml.match(/<bldg:measuredHeight[^>]*>([^<]+)</)?.[1]),
    storeys: positiveNumber(xml.match(/<bldg:storeysAboveGround[^>]*>([^<]+)</)?.[1]),
    usage: xml.match(/<bldg:usage[^>]*>([^<]+)</)?.[1].trim(),
  };
}

/** 建物を順に読み取る */
export async function* readBuildings(chunks: AsyncIterable<string>): AsyncGenerator<CityGmlBuilding> {
  for await (const part of splitBy(chunks, BUILDING_CLOSE)) {
    const start = part.indexOf(BUILDING_OPEN);
    const building = start < 0 ? null : parseBuildingXml(part.slice(start));
    if (building) yield building;
  }
}

/** 緯度経度のままの土地利用 1 区画 */
export interface LandUseLot {
  /** 土地利用の分類（Common_landUseType） */
  landUse: string;
  /** 外側と穴の輪（[緯度, 経度]） */
  rings: Array<Array<[number, number]>>;
}

/** 土地利用の区画を順に読み取る */
export async function* readLandUse(chunks: AsyncIterable<string>): AsyncGenerator<LandUseLot> {
  for await (const part of splitBy(chunks, '</luse:LandUse>')) {
    const landUse = part.match(/<luse:class[^>]*>([^<]+)</)?.[1].trim();
    if (!landUse) continue;
    yield { landUse, rings: [...part.matchAll(/<gml:posList[^>]*>([^<]+)</g)].map((m) => parseRing(m[1])) };
  }
}

/** 地形の三角形ごとに、最初の頂点 [緯度, 経度, 標高] を読み取る（隣の三角形と頂点を共有するため 1 点で足りる） */
export async function* readTerrainPoints(chunks: AsyncIterable<string>): AsyncGenerator<[number, number, number]> {
  for await (const part of splitBy(chunks, POS_CLOSE)) {
    const start = part.lastIndexOf(POS_OPEN);
    if (start < 0) continue;
    const [lat, lon, z] = part
      .slice(part.indexOf('>', start) + 1)
      .trimStart()
      .split(/\s+/, 3)
      .map(Number);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Number.isFinite(z)) yield [lat, lon, z];
  }
}
