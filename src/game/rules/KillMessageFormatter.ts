import killMessagesData from '../data/killMessages.json';
import { KillCause } from './GameRules';

export interface KillMessageEntry {
  tool: string;
  template: string;
}

export interface KillMessagesMaster {
  entries: Record<string, KillMessageEntry>;
}

export interface FormatKillMessageParams {
  attackerName: string | null;
  victimName: string;
  cause: KillCause;
  detail?: string;
}

const master: KillMessagesMaster = killMessagesData;

/**
 * 外部マスタ (killMessages.json) を参照し、「誰が何で何をどうしたか」の死亡メッセージを生成する。
 */
export function formatKillMessage(params: FormatKillMessageParams): string {
  const { attackerName, victimName, cause, detail } = params;
  const entries = master.entries;

  const isSelfKill = attackerName === victimName || detail === 'suicide';
  const isEnvKill = detail === 'water';
  let resolvedAttacker = attackerName;

  let key: string;
  if (isEnvKill) {
    key = 'water';
  } else if (isSelfKill) {
    key = detail && entries[detail] && detail !== 'cop' ? detail : 'suicide';
  } else if (cause === KillCause.SUICIDE_OR_COP) {
    resolvedAttacker = attackerName ?? '警察';
    key = detail && entries[detail] ? detail : 'cop';
  } else if (!resolvedAttacker) {
    resolvedAttacker = '警察';
    key = detail && entries[detail] ? detail : 'cop';
  } else if (detail && entries[detail]) {
    key = detail;
  } else if (cause === KillCause.VEHICLE_RAM) {
    key = 'vehicle_ram';
  } else if (cause === KillCause.CAR_BOMB) {
    key = 'car_bomb';
  } else {
    key = 'default_kill';
  }

  const entry = entries[key] ?? entries.default_kill;
  return entry.template
    .replace(/\{attacker\}/g, resolvedAttacker ?? '')
    .replace(/\{tool\}/g, entry.tool)
    .replace(/\{victim\}/g, victimName);
}
