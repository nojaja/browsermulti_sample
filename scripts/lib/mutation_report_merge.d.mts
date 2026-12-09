export declare const STATUS_ORDER: readonly string[];

export interface MutationFileSummary {
  file: string;
  total: number;
  counts: Record<string, number>;
  score: number | undefined;
}

export interface MutationReportSummary {
  counts: Record<string, number>;
  total: number;
  score: number | undefined;
  files: MutationFileSummary[];
}

// biome-ignore lint/suspicious/noExplicitAny: mutation-testing-elements 形式の JSON をそのまま扱う
export declare function mergeMutationReports(reports: readonly any[]): any;
// biome-ignore lint/suspicious/noExplicitAny: mutation-testing-elements 形式の JSON をそのまま扱う
export declare function summarizeMutationReport(report: any): MutationReportSummary;
// biome-ignore lint/suspicious/noExplicitAny: mutation-testing-elements 形式の JSON をそのまま扱う
export declare function formatUndetected(report: any, options?: { max?: number }): string[];
