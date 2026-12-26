/**
 * 街並みごとの建物の型の選び方（building_variety §1・§3）
 */
import type { Streetscape } from '../../../schema/mapSchema';
import { hashInt, pickWeighted, type WeightedOption } from '../StructureCatalog';
import type { BuildingKind } from '../StructureTypes';
import type { BuildingDesign, DesignSite } from './BuildingDesign';
import {
  BalconyMansion,
  ConcreteBuilding,
  LouverOffice,
  LowRiseShop,
  PencilBuilding,
  PodiumTower,
  SetbackOffice,
  SignboardBuilding,
} from './downtownDesigns';
import { standardDesign } from './standardDesigns';

const MANSION = new BalconyMansion();
const PENCIL = new PencilBuilding();
const SIGNBOARD = new SignboardBuilding();
const CONCRETE = new ConcreteBuilding();
const LOW_RISE = new LowRiseShop();
const SETBACK = new SetbackOffice();
const LOUVER = new LouverOffice();
const PODIUM = new PodiumTower();

/**
 * 街並みの型の重み（標準の型は STANDARD_WEIGHT）。
 * 壁だけが違う派生の型は、元の型のすぐ後ろに置いて重みを分け合う。ほかの棟の型と、街全体の高さ・敷地の統計が変わらない
 */
const STREETSCAPE_DESIGNS: Readonly<Record<Streetscape, WeightedOption<BuildingDesign>[]>> = {
  electric_town: [
    { value: PENCIL, weight: 28 },
    { value: SIGNBOARD, weight: 13 },
    { value: CONCRETE, weight: 7 },
    { value: LOW_RISE, weight: 18 },
    { value: SETBACK, weight: 5 },
    { value: LOUVER, weight: 5 },
    { value: PODIUM, weight: 6 },
  ],
  hillside: [
    { value: PENCIL, weight: 15 },
    { value: CONCRETE, weight: 9 },
    { value: LOW_RISE, weight: 14 },
    { value: SETBACK, weight: 14 },
    { value: LOUVER, weight: 12 },
    { value: PODIUM, weight: 14 },
  ],
  // 雑居ビルと看板の壁が並ぶ繁華街
  nightlife: [
    { value: PENCIL, weight: 34 },
    { value: SIGNBOARD, weight: 24 },
    { value: CONCRETE, weight: 7 },
    { value: LOW_RISE, weight: 12 },
    { value: PODIUM, weight: 3 },
  ],
  // 低層店舗のないオフィス街
  business_tower: [
    { value: SETBACK, weight: 22 },
    { value: LOUVER, weight: 26 },
    { value: PODIUM, weight: 32 },
  ],
};
const STANDARD_WEIGHT = 20;

/** ほかの抽選と重ならないようにする値 */
const DESIGN_SALT = 0x5d1;

/**
 * 建物の型を選ぶ
 * @param kind 建物種別
 * @param streetscape 区域の街並み（未指定・未知の値なら標準の型）
 * @param site 敷地
 * @param hash ハッシュ値
 * @returns 型
 */
export function pickBuildingDesign(
  kind: BuildingKind,
  streetscape: Streetscape | undefined,
  site: DesignSite,
  hash: number,
): BuildingDesign {
  const standard = standardDesign(kind);
  if (!streetscape || !Object.hasOwn(STREETSCAPE_DESIGNS, streetscape)) return standard;
  if (kind === 'mansion_building') return MANSION;
  if (kind !== 'office_building' && kind !== 'commercial_building') return standard;
  const options = STREETSCAPE_DESIGNS[streetscape].filter(({ value }) => value.fits(site));
  return pickWeighted([...options, { value: standard, weight: STANDARD_WEIGHT }], hashInt(hash, DESIGN_SALT, 0, 0));
}
