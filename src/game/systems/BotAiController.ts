import { WEAPONS } from '../constants';
import { InputAction, PlayerInputState } from '../../input/InputManager';
import type { PickupEntity, PlayerEntity, VehicleEntity, WorldState } from '../WorldState';

/**
 * Bot プレイヤーの意思決定（逃走・武器探索・車両搭乗/轢殺・戦闘）と入力生成を担当するコントローラ。
 */
export class BotAiController {
  constructor(private readonly world: WorldState) {}

  findNearestAvailableVehicle(px: number, py: number, maxDist: number): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestDist = maxDist;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train' || v.driverId !== null) continue;
      const d = Math.hypot(v.x - px, v.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  driveBotTowards(bot: PlayerEntity, targetX: number, targetY: number, exitCar = false): PlayerInputState {
    const v = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    const baseAngle = v ? v.angle : bot.angle;
    const desired = Math.atan2(targetY - bot.y, targetX - bot.x);
    const diff = Math.atan2(Math.sin(desired - baseAngle), Math.cos(desired - baseAngle));
    const moveX = Math.max(-1, Math.min(1, diff * 2.0));
    const actions = exitCar && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
    return {
      seq: 0,
      moveX,
      moveY: exitCar ? 0 : -1,
      aimAngle: desired,
      actions,
    };
  }

  computeBotInput(bot: PlayerEntity, dt = 1 / 60): PlayerInputState {
    // 武器を所有しているか判定（素手以外で残弾がある武器）
    const weaponIdx = bot.weapons.findIndex((w) => w.id !== 'fist' && w.ammo > 0);
    const hasWeapon = weaponIdx >= 0;
    if (hasWeapon && bot.weapons[bot.activeWeaponIndex]?.id === 'fist') {
      bot.activeWeaponIndex = weaponIdx;
    }

    // 生存中の他プレイヤー（人間・BOT含む）を距離順に収集
    const others: Array<{ player: PlayerEntity; dist: number }> = [];
    for (const other of this.world.players.values()) {
      if (other.id === bot.id || !other.alive) continue;
      others.push({ player: other, dist: Math.hypot(other.x - bot.x, other.y - bot.y) });
    }
    others.sort((a, b) => a.dist - b.dist);

    // 車両に乗っている場合はまず他のプレイヤーを轢き殺そうとし、その後武器所持時は降車攻撃か轢き殺し継続かをランダム選定
    if (bot.vehicleId) {
      if (others.length === 0) {
        if (!hasWeapon) {
          return this.driveBotTowards(bot, bot.x, bot.y, true);
        }
        return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
      }

      bot.botTargetTimer = Math.max(0, (bot.botTargetTimer ?? 0) - dt);
      const currentTarget = bot.botTargetId ? this.world.players.get(bot.botTargetId) : undefined;
      if (!currentTarget || !currentTarget.alive || bot.botTargetTimer <= 0) {
        const candidates = others.slice(0, Math.min(2, others.length));
        const chosen = candidates[Math.floor(Math.random() * candidates.length)].player;
        bot.botTargetId = chosen.id;
        bot.botTargetTimer = 4.0;
      }

      const target = this.world.players.get(bot.botTargetId!)!;
      const dist = Math.hypot(target.x - bot.x, target.y - bot.y);

      if (!bot.botVehiclePhase) {
        bot.botVehiclePhase = 'ram';
        bot.botVehicleDecisionTimer = 2.0;
      }

      // ターゲットへ十分接近して轢き殺しを試みた後に次の行動を決める
      if (dist <= 16.0) {
        bot.botVehicleDecisionTimer = Math.max(0, (bot.botVehicleDecisionTimer ?? 0) - dt);
        if (bot.botVehicleDecisionTimer <= 0) {
          if (hasWeapon) {
            if (Math.random() < 0.5) {
              bot.botVehiclePhase = 'exit_attack';
            } else {
              bot.botVehiclePhase = 'ram';
              bot.botVehicleDecisionTimer = 3.0;
            }
          } else {
            bot.botVehiclePhase = 'ram';
            bot.botVehicleDecisionTimer = 3.0;
          }
        }
      }

      const shouldExit = bot.botVehiclePhase === 'exit_attack' && dist <= 16.0;
      return this.driveBotTowards(bot, target.x, target.y, shouldExit);
    }

    // 徒歩時は車両用フェーズをリセット
    bot.botVehiclePhase = undefined;
    bot.botVehicleDecisionTimer = 0;

    // 1. 素手の場合: 近くの脅威から逃走（車があれば車で逃げる場合あり） or 武器を探すことを優先
    if (!hasWeapon) {
      const nearestThreat = others[0];
      const fleeThreshold = 12.0;
      if (nearestThreat && nearestThreat.dist <= fleeThreshold) {
        // 近くに空き車両があれば乗車する
        const escapeCar = this.findNearestAvailableVehicle(bot.x, bot.y, 8.0);
        if (escapeCar) {
          const carDist = Math.hypot(escapeCar.x - bot.x, escapeCar.y - bot.y);
          const angleToCar = Math.atan2(escapeCar.y - bot.y, escapeCar.x - bot.x);
          const enterAction = carDist <= 3.0 && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
          return {
            seq: 0,
            moveX: Math.cos(angleToCar),
            moveY: Math.sin(angleToCar),
            aimAngle: angleToCar,
            actions: InputAction.SPRINT | enterAction,
          };
        }

        const fleeAngle = Math.atan2(bot.y - nearestThreat.player.y, bot.x - nearestThreat.player.x);
        return {
          seq: 0,
          moveX: Math.cos(fleeAngle),
          moveY: Math.sin(fleeAngle),
          aimAngle: fleeAngle,
          actions: InputAction.SPRINT,
        };
      }

      // 脅威が近くにいない場合は武器ピックアップを探すことを優先
      let nearestWeapon: PickupEntity | null = null;
      let bestPickDist = Infinity;
      for (const pk of this.world.pickups) {
        if (pk.kind !== 'weapon' || pk.respawnTimer > 0) continue;
        const d = Math.hypot(pk.x - bot.x, pk.y - bot.y);
        if (d < bestPickDist) {
          bestPickDist = d;
          nearestWeapon = pk;
        }
      }
      if (nearestWeapon) {
        const dx = nearestWeapon.x - bot.x;
        const dy = nearestWeapon.y - bot.y;
        const dist = Math.hypot(dx, dy) || 1;
        return {
          seq: 0,
          moveX: dx / dist,
          moveY: dy / dist,
          aimAngle: Math.atan2(dy, dx),
          actions: InputAction.SPRINT,
        };
      }

      return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
    }

    // 2. 武器所有時: 一番近いプレイヤー (BOT含む) 2名からランダム選定
    if (others.length === 0) {
      return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
    }

    bot.botTargetTimer = Math.max(0, (bot.botTargetTimer ?? 0) - dt);
    const currentTarget = bot.botTargetId ? this.world.players.get(bot.botTargetId) : undefined;
    if (!currentTarget || !currentTarget.alive || bot.botTargetTimer <= 0) {
      const candidates = others.slice(0, Math.min(2, others.length));
      const chosen = candidates[Math.floor(Math.random() * candidates.length)].player;
      bot.botTargetId = chosen.id;
      bot.botTargetTimer = 4.0;
    }

    const target = this.world.players.get(bot.botTargetId!)!;
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    // ターゲットまで距離があるときは一番近い車に乗車して向かう
    if (dist > 26.0) {
      const nearCar = this.findNearestAvailableVehicle(bot.x, bot.y, Math.min(24.0, dist * 0.7));
      if (nearCar) {
        const carDist = Math.hypot(nearCar.x - bot.x, nearCar.y - bot.y);
        const angleToCar = Math.atan2(nearCar.y - bot.y, nearCar.x - bot.x);
        const enterAction = carDist <= 3.0 && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
        return {
          seq: 0,
          moveX: Math.cos(angleToCar),
          moveY: Math.sin(angleToCar),
          aimAngle: angleToCar,
          actions: InputAction.SPRINT | enterAction,
        };
      }
    }

    // 徒歩で接近＆攻撃
    const activeSlot = bot.weapons[bot.activeWeaponIndex] ?? bot.weapons[0];
    const range = WEAPONS[activeSlot.id]?.rangeMeters ?? 18;
    const inRange = dist <= Math.min(22, range);
    const actions = inRange ? InputAction.FIRE : InputAction.SPRINT;
    return {
      seq: 0,
      moveX: dist > 4 ? dx / dist : 0,
      moveY: dist > 4 ? dy / dist : 0,
      aimAngle: angle,
      actions,
    };
  }
}
