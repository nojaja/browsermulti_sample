export interface AssetManifestEntry {
  assetPath: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  author: string;
  licenseType: string;
  attributionRequired: boolean;
  modificationAllowed: boolean;
  notes: string;
}

export interface ManifestValidationReport {
  ok: boolean;
  errors: string[];
  attributions: AssetManifestEntry[];
}

export function parseAssetsManifest(csvText: string): AssetManifestEntry[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= 1) return [];

  const entries: AssetManifestEntry[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (cols.length < 9) continue;
    entries.push({
      assetPath: cols[0],
      category: cols[1],
      sourceName: cols[2],
      sourceUrl: cols[3],
      author: cols[4],
      licenseType: cols[5],
      attributionRequired: cols[6].toLowerCase() === 'true',
      modificationAllowed: cols[7].toLowerCase() === 'true',
      notes: cols.slice(8).join(','),
    });
  }
  return entries;
}

export function validateManifest(entries: AssetManifestEntry[]): ManifestValidationReport {
  const seen = new Set<string>();
  const errors: string[] = [];
  const attributions: AssetManifestEntry[] = [];

  for (const e of entries) {
    if (!e.assetPath || !e.licenseType) {
      errors.push(`Missing required fields in entry: ${e.sourceName}`);
    }
    if (seen.has(e.assetPath)) {
      errors.push(`Duplicate asset_path: ${e.assetPath}`);
    }
    seen.add(e.assetPath);
    if (e.attributionRequired) {
      attributions.push(e);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    attributions,
  };
}
