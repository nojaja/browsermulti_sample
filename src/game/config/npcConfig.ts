/**
 * NPC・交通・緊急車両AI 外部設定ファイル
 * 各種スポーン上限・距離・タイマーパラメータをここで一元管理・調整できます。
 */

/** 通常交通NPC車両の同時最大存在数 */
export const MAX_TRAFFIC_NPCS = 54;

/** 環境歩行者（市民・ギャング等）NPCの同時最大存在数 */
export const MAX_AMBIENT_PEDS = 72;

/** 一般NPC車両が全プレイヤーから離れてデスポーンする距離 [m] */
export const DESPAWN_DISTANCE = 140;

/** 歩行者NPCが全プレイヤーから離れてデスポーンする距離 [m] */
export const PED_DESPAWN_DISTANCE = 85;

/** 警察・軍車両が全プレイヤーから離れてデスポーンする距離 [m] */
export const POLICE_DESPAWN_DISTANCE = 140;

/** 降車した警官がパトカーへの帰還を試みる最大距離 [m] */
export const POLICE_RETURN_VEHICLE_MAX_DIST = 24;

/** 救急車・消防車が任務完了後に画面外へ退避してデスポーンする距離 [m] */
export const EMERGENCY_OFFSCREEN_DESPAWN_DIST = 140;

/** 病院・消防署等の施設付近で緊急車両をスポーンさせる基準距離 [m] */
export const EMERGENCY_SPAWN_DIST_NEAR_FACILITY = 30;

/** 施設から遠い通常時の緊急車両スポーン基準距離 [m] */
export const EMERGENCY_SPAWN_DIST_DEFAULT = 50;

/** 救急車が負傷者現場から一定距離外にスポーンする基準距離 [m] */
export const AMBULANCE_SPAWN_DIST = 30;

/** 救急車が現場手前で停車する距離 [m] */
export const AMBULANCE_STOP_DISTANCE = 5.5;

/** 救急車が現場接近時に減速を開始する距離 [m] */
export const AMBULANCE_APPROACH_SLOW_DISTANCE = 9.5;

/** 同一現場へ複数の救急車が重複出動するのを抑制する半径 [m] */
export const AMBULANCE_DUPLICATE_SUPPRESS_RADIUS = 100;

/** 救命士が負傷者に対して蘇生判定を行う間隔 [秒] */
export const PARAMEDIC_REVIVE_INTERVAL_SEC = 5.0;

/** 救命士による1回あたりの蘇生成功率 (0.0〜1.0) */
export const PARAMEDIC_REVIVE_SUCCESS_RATE = 0.6;

/** 消防士が消火現場に展開して滞在する時間 [秒] */
export const FIREFIGHTER_SCENE_STAY_SEC = 4.0;

/** 一般NPC車両のプレイヤーからの最小スポーン距離 [m]（視界外確保用） */
export const SPAWN_MIN_DIST = 30;

/** 一般NPC車両のプレイヤーからの最大スポーン距離 [m] */
export const SPAWN_MAX_DIST = 72;

/** 歩行者NPCのプレイヤーからの最大スポーン距離 [m] */
export const PED_SPAWN_MAX_DIST = 58;

/** 歩行者NPCの基本歩行速度 [m/s] */
export const PED_WALK_SPEED = 2.0;

/** 倒れたNPC歩行者（死体）がマップから消滅するまでの時間 [秒] */
export const PEDESTRIAN_CORPSE_DURATION_SEC = 20.0;
