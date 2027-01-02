import type { AuditResult } from './audit_report.mjs';
export interface AuditFile {
  name: string;
  data: Buffer;
}
export declare function readFiles(dir: string): AuditFile[];
export declare function readPngSize(data: Buffer): { width: number; height: number } | null;
export declare function findUnreferenced(files: AuditFile[]): string[];
export declare function findUncappedPixelRatio(sources: AuditFile[]): string[];
export declare function auditDist(files: AuditFile[], sources: AuditFile[]): AuditResult[];
