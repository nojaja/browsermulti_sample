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

/** 詳細が無いときに死因から選ぶテンプレート */
const KEY_BY_CAUSE: Partial<Record<KillCause, string>> = {
  [KillCause.VEHICLE_RAM]: 'vehicle_ram',
  [KillCause.CAR_BOMB]: 'car_bomb',
};

/**
 * キルメッセージキー解決。
 * 死亡原因と詳細からテンプレートキーを決定する（水没・自殺は詳細キーのテンプレートを使う）。
 * formatKillMessage の条件分岐を整理し認知的複雑度を抑えるため切り出している。
 * @param params キルメッセージ生成パラメータ
 * @returns テンプレートキー
 */
function resolveKillKey(params: FormatKillMessageParams): string {
  const { attackerName, victimName, cause, detail } = params;
  const known = detail && master.entries[detail] ? detail : null;
  if (attackerName === victimName) return known && known !== 'cop' ? known : 'suicide';
  if (known) return known;
  if (cause === KillCause.SUICIDE_OR_COP || !attackerName) return 'cop';
  return KEY_BY_CAUSE[cause] ?? 'default_kill';
}

/**
 * 死亡メッセージ生成。
 * 外部マスタ (killMessages.json) を参照し、「誰が何で何をどうしたか」の死亡メッセージを生成する。
 * 攻撃者名が無ければ警察とみなす。キルフィード表示用の文言フォーマットをマスタ駆動で統一するため。
 * @param params キル要因・攻撃者・被害者などのフォーマット用パラメータ
 * @returns 整形された死亡メッセージ文字列
 */
export function formatKillMessage(params: FormatKillMessageParams): string {
  const entry = master.entries[resolveKillKey(params)];
  return entry.template
    .replaceAll('{attacker}', () => params.attackerName ?? '警察')
    .replaceAll('{tool}', () => entry.tool)
    .replaceAll('{victim}', () => params.victimName);
}
