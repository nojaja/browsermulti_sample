import { lanePointAt } from '../../../domain/road/laneNetwork';
import { TileType } from '../../map/MapData';
import {
  AMBULANCE_DUPLICATE_SUPPRESS_RADIUS,
  AMBULANCE_SPAWN_DIST,
  EMERGENCY_SPAWN_DIST_DEFAULT,
  EMERGENCY_SPAWN_DIST_NEAR_FACILITY,
} from '../config/npcConfig';
import type {
  NpcPedestrian,
  INpcVehicleManager as NpcVehicleManager,
  VehicleEntity,
  IWorldState as WorldState,
} from '../WorldTypes';

/** 緊急車両のスポーン位置を車線上で探す間隔 [m] */
const EMERGENCY_LANE_SAMPLE_STEP = 2;

/**
 * 救急車・消防車の緊急出動判定、重複出動抑止、最寄り負傷者検索を担当するマネージャー。
 */
export class EmergencyServiceManager {
  emergencyCooldown = 0;

  /**
   * EmergencyServiceManager インスタンスの初期化
   * 概要: ワールド状態とNPC車両マネージャーへの参照を保持して初期化する
   * 理由: 緊急車両のスポーンおよび負傷者・車両の検索を行うため
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   */
  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager,
  ) {}

  /**
   * 緊急出動クールダウンの更新
   * 概要: 経過時間 dt に応じて緊急出動のクールダウン残時間を減算する
   * 理由: 短時間に連続して緊急車両が過剰出動するのを防ぐため
   * @param dt - 経過時間（秒）
   */
  tickCooldown(dt: number): void {
    if (this.emergencyCooldown > 0) {
      this.emergencyCooldown = Math.max(0, this.emergencyCooldown - dt);
    }
  }

  /**
   * 消防車の緊急出動試行
   * 概要: クールダウン中でなければ指定座標へ消防車を出動させ、クールダウンを設定する
   * 理由: 火災や爆発発生時に消防車を適切な間隔で現場へ派遣するため
   * @param x - 現場X座標
   * @param y - 現場Y座標
   */
  tryDispatchFiretruck(x: number, y: number): void {
    if (this.emergencyCooldown > 0) return;
    this.dispatchEmergencyVehicle('firetruck', x, y);
    this.emergencyCooldown = 4.0;
  }

  /**
   * 救急車の緊急出動試行
   * 概要: クールダウン中および近隣への既出動がなければ指定座標へ救急車を出動させる
   * 理由: 同一現場への救急車の重複出動を抑止しつつ負傷者へ救護を送るため
   * @param x - 現場X座標
   * @param y - 現場Y座標
   */
  tryDispatchAmbulance(x: number, y: number): void {
    if (this.emergencyCooldown > 0 || this.hasActiveAmbulanceResponseAt(x, y)) return;
    this.dispatchEmergencyVehicle('ambulance', x, y);
    this.emergencyCooldown = 4.0;
  }

  /**
   * 最寄り蘇生可能患者の検索
   * 概要: 指定座標から半径 maxDist 以内にいる蘇生可能な患者（気絶中または死体残存中のNPC）を最寄りで検索する
   * 理由: 救急救命士NPCが次に蘇生処置を行う対象を決定するため
   * @param x - 基準X座標
   * @param y - 基準Y座標
   * @param maxDist - 検索最大距離
   * @returns 最寄りの蘇生可能患者（見つからない場合は undefined）
   */
  findNearestRevivablePatient(x: number, y: number, maxDist: number): NpcPedestrian | undefined {
    let best: NpcPedestrian | undefined;
    let bestDist = maxDist;
    for (const other of this.manager.pedestrians) {
      if (!other.downed || !other.canBeRevived) continue;
      if (!other.alive && other.state !== 'dead') continue;
      const d = Math.hypot(other.x - x, other.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = other;
      }
    }
    return best;
  }

  /**
   * 救急隊の既出動判定
   * 概要: 指定座標の近隣に活動中の救急救命士または出動中の救急車が存在するか判定する
   * 理由: 同じ負傷現場に対して複数の救急車が重複派遣されるのを防ぐため
   * @param x - 現場X座標
   * @param y - 現場Y座標
   * @returns 既に出動対応中であれば true
   */
  hasActiveAmbulanceResponseAt(x: number, y: number): boolean {
    const hasParamedicNearby = this.manager.pedestrians.some(
      (ped) =>
        ped.alive &&
        ped.role === 'paramedic' &&
        Math.hypot(ped.x - x, ped.y - y) <= AMBULANCE_DUPLICATE_SUPPRESS_RADIUS,
    );
    if (hasParamedicNearby) return true;

    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || v.category !== 'ambulance' || !v.aiDriver) continue;
      if (v.aiDriver.state === 'responding_emergency') {
        if (Math.hypot(v.x - x, v.y - y) <= AMBULANCE_DUPLICATE_SUPPRESS_RADIUS) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * 緊急車両のスポーン目標距離を算出する
   * 概要: 出動種別（救急車/消防車）と対象地点の施設近接状況に応じたスポーン距離を返す
   * 理由: ネストした条件演算子を排除し、出動距離ポリシーを明確に分離するため
   * @param kind - 緊急車両の種別
   * @param targetX - 現場X座標
   * @param targetY - 現場Y座標
   * @returns 目標スポーン距離
   */
  private resolveEmergencySpawnDistance(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): number {
    if (kind === 'ambulance') {
      return AMBULANCE_SPAWN_DIST;
    }
    const nearFacility = this.world.map.facilityZones.some(
      (f) => f.kind === 'fire_station' && Math.hypot(f.x - targetX, f.y - targetY) <= f.radius * 1.5,
    );
    return nearFacility ? EMERGENCY_SPAWN_DIST_NEAR_FACILITY : EMERGENCY_SPAWN_DIST_DEFAULT;
  }

  /**
   * 道路タイルの 1 行分から緊急車両スポーン候補を走査する
   * @param ty - タイル Y 座標
   * @param width - マップ幅
   * @param targetX - 現場 X 座標
   * @param targetY - 現場 Y 座標
   * @param spawnDist - 目標スポーン距離
   * @param bestOutside - 視界外の最良候補
   * @param bestAnyRoad - 全体の最良候補
   * @returns 更新後の最良候補ペア
   */
  private scanEmergencyRoadRow(
    ty: number,
    width: number,
    targetX: number,
    targetY: number,
    spawnDist: number,
    bestOutside: { x: number; y: number; err: number } | null,
    bestAnyRoad: { x: number; y: number; err: number } | null,
  ): {
    bestOutside: { x: number; y: number; err: number } | null;
    bestAnyRoad: { x: number; y: number; err: number } | null;
  } {
    let outside = bestOutside;
    let anyRoad = bestAnyRoad;
    for (let tx = 1; tx < width - 1; tx++) {
      const candidate = this.evaluateEmergencyRoadTile(tx, ty, targetX, targetY, spawnDist);
      if (!candidate) continue;
      anyRoad = this.pickCloserSpawnCandidate(anyRoad, candidate);
      if (candidate.outsideVisibility) {
        outside = this.pickCloserSpawnCandidate(outside, candidate);
      }
    }
    return { bestOutside: outside, bestAnyRoad: anyRoad };
  }

  /**
   * 緊急車両のスポーンに適した道路タイル座標を探索する
   * 概要: 道路かつトンネル非遮断タイルから目標距離に最も近い座標（可視範囲外優先）を返す
   * 理由: 探索ループを分離して dispatchEmergencyVehicle の認知的複雑度を下げるため
   * @param targetX - 現場X座標
   * @param targetY - 現場Y座標
   * @param spawnDist - 目標スポーン距離
   * @returns 最適な道路タイル中心座標（見つからない場合は null）
   */
  private findEmergencyRoadSpawnPoint(
    targetX: number,
    targetY: number,
    spawnDist: number,
  ): { x: number; y: number } | null {
    const onLane = this.findEmergencyLaneSpawnPoint(targetX, targetY, spawnDist);
    if (onLane) return onLane;
    const map = this.world.map;
    let bestOutside: { x: number; y: number; err: number } | null = null;
    let bestAnyRoad: { x: number; y: number; err: number } | null = null;

    for (let ty = 1; ty < map.height - 1; ty++) {
      ({ bestOutside, bestAnyRoad } = this.scanEmergencyRoadRow(
        ty,
        map.width,
        targetX,
        targetY,
        spawnDist,
        bestOutside,
        bestAnyRoad,
      ));
    }

    const chosen = bestOutside ?? bestAnyRoad;
    return chosen ? { x: chosen.x, y: chosen.y } : null;
  }

  /**
   * 1 本の車線上で緊急車両のスポーン候補点を走査する
   * @param lane - 車線パス
   * @param targetX - 現場 X 座標
   * @param targetY - 現場 Y 座標
   * @param spawnDist - 目標スポーン距離
   * @param bestOutside - 視界外の最良候補
   * @param bestAny - 全体の最良候補
   * @returns 更新後の最良候補ペア
   */
  private scanLaneForEmergencySpawn(
    lane: NonNullable<WorldState['laneNetwork']>['paths'] extends Map<string, infer T> ? T : never,
    targetX: number,
    targetY: number,
    spawnDist: number,
    bestOutside: { x: number; y: number; err: number } | null,
    bestAny: { x: number; y: number; err: number } | null,
  ): {
    bestOutside: { x: number; y: number; err: number } | null;
    bestAny: { x: number; y: number; err: number } | null;
  } {
    let outside = bestOutside;
    let any = bestAny;
    for (let s = 1; s < lane.length - 1; s += EMERGENCY_LANE_SAMPLE_STEP) {
      const p = lanePointAt(lane, s);
      // 現場へ向かう向きの車線だけを候補にする
      if (Math.cos(p.heading - Math.atan2(targetY - p.y, targetX - p.x)) <= 0) continue;
      const candidate = { x: p.x, y: p.y, err: Math.abs(Math.hypot(p.x - targetX, p.y - targetY) - spawnDist) };
      any = this.pickCloserSpawnCandidate(any, candidate);
      if (this.world.isOutsideAllPlayersVisibility(p.x, p.y)) {
        outside = this.pickCloserSpawnCandidate(outside, candidate);
      }
    }
    return { bestOutside: outside, bestAny: any };
  }

  /**
   * v3 マップの緊急車両のスポーン位置（現場へ向かう向きの車線の中心線上で、目標距離に最も近い点。可視範囲外を優先）
   * 車道限定のスポーン（npc_vehicle_ai_spec.md §7.5）のため、タイルではなく車線上の点から選ぶ。
   * @param targetX - 現場X座標
   * @param targetY - 現場Y座標
   * @param spawnDist - 目標スポーン距離
   * @returns 車線上の点（車線ネットワークが無ければ null）
   */
  private findEmergencyLaneSpawnPoint(
    targetX: number,
    targetY: number,
    spawnDist: number,
  ): { x: number; y: number } | null {
    const net = this.world.laneNetwork;
    if (!net) return null;
    let bestOutside: { x: number; y: number; err: number } | null = null;
    let bestAny: { x: number; y: number; err: number } | null = null;
    for (const lane of net.paths.values()) {
      if (lane.kind !== 'lane') continue;
      ({ bestOutside, bestAny } = this.scanLaneForEmergencySpawn(
        lane,
        targetX,
        targetY,
        spawnDist,
        bestOutside,
        bestAny,
      ));
    }
    const chosen = bestOutside ?? bestAny;
    return chosen ? { x: chosen.x, y: chosen.y } : null;
  }

  /**
   * 指定タイルが緊急車両のスポーン候補になり得るか評価する
   * 概要: 道路かつ非トンネル遮断タイルであれば中心座標・距離誤差・視界外フラグを返す
   * 理由: 2重ループ内の条件分岐を抽出し認知的複雑度を下げるため
   * @param tx - タイルX座標
   * @param ty - タイルY座標
   * @param targetX - 現場X座標
   * @param targetY - 現場Y座標
   * @param spawnDist - 目標スポーン距離
   * @returns 候補情報（不適格なら null）
   */
  private evaluateEmergencyRoadTile(
    tx: number,
    ty: number,
    targetX: number,
    targetY: number,
    spawnDist: number,
  ): { x: number; y: number; err: number; outsideVisibility: boolean } | null {
    const map = this.world.map;
    const idx = ty * map.width + tx;
    if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) return null;
    const x = (tx + 0.5) * map.tileSize;
    const y = (ty + 0.5) * map.tileSize;
    const err = Math.abs(Math.hypot(x - targetX, y - targetY) - spawnDist);
    return { x, y, err, outsideVisibility: this.world.isOutsideAllPlayersVisibility(x, y) };
  }

  /**
   * 2つのスポーン候補から誤差の小さい方を返す
   * 概要: 既存最良候補と新規候補の誤差を比較して小さい方を返す
   * 理由: 最良候補更新の条件分岐を共通化し複雑度を下げるため
   * @param current - 現在の最良候補
   * @param next - 新規候補
   * @param next.x - 新規候補のX座標
   * @param next.y - 新規候補のY座標
   * @param next.err - 新規候補の目標距離との誤差
   * @returns 誤差が小さい方の候補
   */
  private pickCloserSpawnCandidate(
    current: { x: number; y: number; err: number } | null,
    next: { x: number; y: number; err: number },
  ): { x: number; y: number; err: number } {
    if (!current || next.err < current.err) {
      return { x: next.x, y: next.y, err: next.err };
    }
    return current;
  }

  /**
   * 緊急車両のスポーンと出動指令
   * 概要: 指定された種別の緊急車両を現場周辺の道路上にスポーンさせ、現場への出動状態を設定する
   * 理由: プレイヤーの視界外かつ到達しやすい道路位置からサイレンを鳴らして急行させるため
   * @param kind - 緊急車両の種別（救急車または消防車）
   * @param targetX - 現場X座標
   * @param targetY - 現場Y座標
   * @returns スポーンされた緊急車両エンティティ
   */
  dispatchEmergencyVehicle(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): VehicleEntity {
    const map = this.world.map;
    const spawnDist = this.resolveEmergencySpawnDistance(kind, targetX, targetY);
    const chosen = this.findEmergencyRoadSpawnPoint(targetX, targetY, spawnDist);
    const sx = chosen ? chosen.x : Math.max(8, Math.min(map.width * map.tileSize - 8, targetX - spawnDist));
    const sy = chosen ? chosen.y : Math.max(8, Math.min(map.height * map.tileSize - 8, targetY));
    const spawnAngle = Math.atan2(targetY - sy, targetX - sx);
    const veh = this.manager.spawnNpcVehicle(
      kind,
      sx,
      sy,
      spawnAngle,
      kind === 'ambulance' ? 'paramedic' : 'firefighter',
      true,
    );
    if (veh.aiDriver) {
      veh.aiDriver.state = 'responding_emergency';
      veh.aiDriver.missionOrder = 'goto_area';
      veh.aiDriver.targetX = targetX;
      veh.aiDriver.targetY = targetY;
    }
    veh.sirenActive = true;
    return veh;
  }
}
