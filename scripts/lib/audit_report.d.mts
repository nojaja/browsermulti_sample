export type AuditLevel = 'pass' | 'warn' | 'fail';
export interface AuditResult {
  level: AuditLevel;
  name: string;
  detail: string;
}
export declare const BYTES_PER_MB: number;
export declare function judgeLimit(
  name: string,
  value: number,
  limit: { pass: number; warn?: number; unit?: string },
): AuditResult;
export declare function judgeNone(name: string, found: string[], level?: AuditLevel): AuditResult;
export declare function summarizeAudit(title: string, results: AuditResult[]): { text: string; exitCode: number };
