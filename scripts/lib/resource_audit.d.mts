import type { AuditSnapshot } from './audit_probe.mjs';
import type { AuditResult } from './audit_report.mjs';
export interface ResourceSample {
  heapBytes: number;
  arrayBytes: number;
  nodes: number;
  listeners: number;
  transferredBytes: number;
  webgl: AuditSnapshot;
}
export interface ResourceCycle {
  playing: ResourceSample;
  left: ResourceSample;
}
export declare function growthPerMatch(values: number[]): number;
export declare function judgeResources(cycles: ResourceCycle[], errors: string[]): AuditResult[];
export declare function formatCycles(cycles: ResourceCycle[]): string;
