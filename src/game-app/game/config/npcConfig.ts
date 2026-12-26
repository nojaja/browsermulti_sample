import npcData from '../data/npc.json';

/**
 * NPC・交通・緊急車両AI 設定
 * 値は assets_src/config/npc.json で管理する（npm run assets:data で src/game/data/npc.json へ集約し、ビルド時に import する）。
 */

/** 通常交通NPC車両の同時最大存在数 */
export const MAX_TRAFFIC_NPCS: number = npcData.MAX_TRAFFIC_NPCS;

/** 高速道路（高架）を走る一般車の同時最大存在数（通常交通とは別枠） */
export const MAX_EXPRESSWAY_NPCS: number = npcData.MAX_EXPRESSWAY_NPCS;

/** 環境歩行者（市民・反社勢等）NPCの同時最大存在数 */
export const MAX_AMBIENT_PEDS: number = npcData.MAX_AMBIENT_PEDS;

/** 一般NPC車両が全プレイヤーから離れてデスポーンする距離 [m] */
export const DESPAWN_DISTANCE: number = npcData.DESPAWN_DISTANCE;

/** 歩行者NPCが全プレイヤーから離れてデスポーンする距離 [m] */
export const PED_DESPAWN_DISTANCE: number = npcData.PED_DESPAWN_DISTANCE;

/** 警察・軍車両が全プレイヤーから離れてデスポーンする距離 [m] */
export const POLICE_DESPAWN_DISTANCE: number = npcData.POLICE_DESPAWN_DISTANCE;

/** 降車した警官がパトカーへの帰還を試みる最大距離 [m] */
export const POLICE_RETURN_VEHICLE_MAX_DIST: number = npcData.POLICE_RETURN_VEHICLE_MAX_DIST;

/** 救急車・消防車が任務完了後に画面外へ退避してデスポーンする距離 [m] */
export const EMERGENCY_OFFSCREEN_DESPAWN_DIST: number = npcData.EMERGENCY_OFFSCREEN_DESPAWN_DIST;

/** 病院・消防署等の施設付近で緊急車両をスポーンさせる基準距離 [m] */
export const EMERGENCY_SPAWN_DIST_NEAR_FACILITY: number = npcData.EMERGENCY_SPAWN_DIST_NEAR_FACILITY;

/** 施設から遠い通常時の緊急車両スポーン基準距離 [m] */
export const EMERGENCY_SPAWN_DIST_DEFAULT: number = npcData.EMERGENCY_SPAWN_DIST_DEFAULT;

/** 救急車が負傷者現場から一定距離外にスポーンする基準距離 [m] */
export const AMBULANCE_SPAWN_DIST: number = npcData.AMBULANCE_SPAWN_DIST;

/** 救急車が現場手前で停車する距離 [m] */
export const AMBULANCE_STOP_DISTANCE: number = npcData.AMBULANCE_STOP_DISTANCE;

/** 救急車が現場接近時に減速を開始する距離 [m] */
export const AMBULANCE_APPROACH_SLOW_DISTANCE: number = npcData.AMBULANCE_APPROACH_SLOW_DISTANCE;

/** 同一現場へ複数の救急車が重複出動するのを抑制する半径 [m] */
export const AMBULANCE_DUPLICATE_SUPPRESS_RADIUS: number = npcData.AMBULANCE_DUPLICATE_SUPPRESS_RADIUS;

/** 救命士が負傷者に対して蘇生判定を行う間隔 [秒] */
export const PARAMEDIC_REVIVE_INTERVAL_SEC: number = npcData.PARAMEDIC_REVIVE_INTERVAL_SEC;

/** 救命士による1回あたりの蘇生成功率 (0.0〜1.0) */
export const PARAMEDIC_REVIVE_SUCCESS_RATE: number = npcData.PARAMEDIC_REVIVE_SUCCESS_RATE;

/** 消防士が消火現場に展開して滞在する時間 [秒] */
export const FIREFIGHTER_SCENE_STAY_SEC: number = npcData.FIREFIGHTER_SCENE_STAY_SEC;

/** 一般NPC車両のプレイヤーからの最小スポーン距離 [m]（視界外確保用） */
export const SPAWN_MIN_DIST: number = npcData.SPAWN_MIN_DIST;

/** 一般NPC車両のプレイヤーからの最大スポーン距離 [m] */
export const SPAWN_MAX_DIST: number = npcData.SPAWN_MAX_DIST;

/** 歩行者NPCのプレイヤーからの最大スポーン距離 [m] */
export const PED_SPAWN_MAX_DIST: number = npcData.PED_SPAWN_MAX_DIST;

/** 歩行者NPCの基本歩行速度 [m/s] */
export const PED_WALK_SPEED: number = npcData.PED_WALK_SPEED;

/** 倒れたNPC歩行者（死体）がマップから消滅するまでの時間 [秒] */
export const PEDESTRIAN_CORPSE_DURATION_SEC: number = npcData.PEDESTRIAN_CORPSE_DURATION_SEC;
