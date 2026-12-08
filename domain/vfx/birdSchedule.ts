/**
 * 鳥の時間帯（visual_update_daytime_tokyo_spec §9.1・§9.5）
 *
 * カラスは午前（5〜12 時）、ハトは昼〜夕方（12〜18 時）だけ出る。
 * 開始時間「なし」（昼固定。時刻 null）は 12 時とみなす。
 */

/** 鳥の種類 */
export type BirdSpecies = 'crow' | 'pigeon';

/** 種類ごとの出る時間 [時]（始まりを含み、終わりを含まない） */
export const BIRD_HOURS: Readonly<Record<BirdSpecies, readonly [number, number]>> = {
  crow: [5, 12],
  pigeon: [12, 18],
};

/** 時刻 null（昼固定）とみなす時刻 [時] */
const FIXED_NOON_HOURS = 12;

/** 時間に入ったとき、画面外の群れが現れるまでのずれの最大 [s] */
export const BIRD_APPEAR_STAGGER = 3;

/**
 * その時刻に鳥が出るか
 * @param species 種類
 * @param hours 時刻 [時]（null = 昼固定）
 * @returns 出るなら true
 */
export function isBirdActive(species: BirdSpecies, hours: number | null): boolean {
  const h = hours ?? FIXED_NOON_HOURS;
  const [from, to] = BIRD_HOURS[species];
  return h >= from && h < to;
}
