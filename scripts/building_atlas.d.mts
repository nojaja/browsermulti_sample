export const BUILDING_MODULE_IDS: readonly string[];

export function ensureDefaultBuildingSources(srcBuildingsDir: string): void;

export function ensureGrassClumpSource(srcPropsDir: string): void;

export function generateAllBuildingAtlas(
  srcBuildingsDir: string,
  outAssetsDir: string,
): Array<Record<string, string>>;

export function generateGrassShellTexture(
  outAssetsDir: string,
  layers?: number,
): Array<Record<string, string>>;
