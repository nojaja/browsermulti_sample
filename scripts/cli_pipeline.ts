import type { AssetManifest, MapProject } from '../domain/schema/mapSchema';

export interface BuildAssetsOptions {
  roadZipPath: string;
  commercialZipPath: string;
  outDir: string;
  cacheFilePath: string;
}

export interface BuildAssetsResult {
  manifest: AssetManifest;
  processedCount: number;
  skippedCount: number;
}

export async function runBuildAssets(_options: BuildAssetsOptions): Promise<BuildAssetsResult> {
  throw new Error('Not implemented: runBuildAssets');
}

export interface ImportMapOptions {
  osmInput: unknown;
  demInput?: unknown;
  existingProject?: MapProject;
  mergeBounds?: { minX: number; minY: number; maxX: number; maxY: number };
}

export function runImportMap(_options: ImportMapOptions): MapProject {
  throw new Error('Not implemented: runImportMap');
}

export interface LintIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  x: number;
  y: number;
}

export function runLintMap(_project: MapProject, _manifest: AssetManifest): LintIssue[] {
  throw new Error('Not implemented: runLintMap');
}

export interface BuildMapOutput {
  worldMetaJson: string;
  globalGraphBin: Uint8Array;
  chunkSummariesBin: Uint8Array;
  regions: Record<string, Uint8Array>;
}

export function runBuildMap(_project: MapProject, _manifest: AssetManifest): BuildMapOutput {
  throw new Error('Not implemented: runBuildMap');
}
