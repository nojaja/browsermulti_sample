import killMessagesData from '../data/killMessages.json';

export enum KillCause {
  VEHICLE_RAM = 'vehicle_ram',
  WEAPON = 'weapon',
  CAR_BOMB = 'car_bomb',
  SUICIDE_OR_COP = 'suicide_or_cop',
}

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
 * キルメッセージキー・攻撃者名解決。
 * 死亡原因と詳細からテンプレートキーおよび表示用攻撃者名を決定する。
 * formatKillMessage の条件分岐を整理し認知的複雑度を抑えるため切り出している。
 * @param params キルメッセージ生成パラメータ
 * @param entries テンプレート定義マップ
 * @returns テンプレートキーと解決済み攻撃者名
 */
function resolveKillKeyAndAttacker(
  params: FormatKillMessageParams,
  entries: Record<string, KillMessageEntry>,
): { key: string; resolvedAttacker: string | null } {
  const { attackerName, victimName, cause, detail } = params;
  if (detail === 'water') {
    return { key: 'water', resolvedAttacker: attackerName };
  }

  const hasDetailEntry = Boolean(detail && entries[detail]);
  if (attackerName === victimName || detail === 'suicide') {
    const key = hasDetailEntry && detail !== 'cop' ? (detail as string) : 'suicide';
    return { key, resolvedAttacker: attackerName };
  }

  if (cause === KillCause.SUICIDE_OR_COP || !attackerName) {
    return { key: hasDetailEntry ? (detail as string) : 'cop', resolvedAttacker: attackerName ?? '警察' };
  }

  if (hasDetailEntry) {
    return { key: detail as string, resolvedAttacker: attackerName };
  }

  const keyByCause: Partial<Record<KillCause, string>> = {
    [KillCause.VEHICLE_RAM]: 'vehicle_ram',
    [KillCause.CAR_BOMB]: 'car_bomb',
  };
  return { key: keyByCause[cause] ?? 'default_kill', resolvedAttacker: attackerName };
}

/**
 * 死亡メッセージ生成。
 * 外部マスタ (killMessages.json) を参照し、「誰が何で何をどうしたか」の死亡メッセージを生成する。
 * キルフィード表示用の文言フォーマットをマスタ駆動で統一するため。
 * @param params キル要因・攻撃者・被害者などのフォーマット用パラメータ
 * @returns 整形された死亡メッセージ文字列
 */
export function formatKillMessage(params: FormatKillMessageParams): string {
  const entries = master.entries;
  const { key, resolvedAttacker } = resolveKillKeyAndAttacker(params, entries);

  const entry = entries[key] ?? entries.default_kill;
  return entry.template
    .replace(/\{attacker\}/g, resolvedAttacker ?? '')
    .replace(/\{tool\}/g, entry.tool)
    .replace(/\{victim\}/g, params.victimName);
}
