import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_V3_MAPS_DIR = path.join(ROOT, 'assets', 'map', 'v3');
const OUT_V3_MAPS_DIR = path.join(ROOT, 'public', 'maps', 'v3');

export function buildV3MapCatalog() {
  if (!fs.existsSync(SRC_V3_MAPS_DIR)) {
    throw new Error(`assets/map/v3 directory not found: ${SRC_V3_MAPS_DIR}`);
  }
  fs.mkdirSync(OUT_V3_MAPS_DIR, { recursive: true });

  const files = fs
    .readdirSync(SRC_V3_MAPS_DIR)
    .filter((f) => f.endsWith('.json') && f !== 'index.json')
    .sort();

  const catalog = [];
  for (const file of files) {
    const srcPath = path.join(SRC_V3_MAPS_DIR, file);
    const outPath = path.join(OUT_V3_MAPS_DIR, file);
    const raw = fs.readFileSync(srcPath, 'utf8');
    const data = JSON.parse(raw);
    const id = data.spec?.id ?? data.id ?? path.basename(file, '.json');
    const spec = data.spec;
    if (!spec || typeof spec.chunksX !== 'number' || typeof spec.chunksY !== 'number') {
      throw new Error(`Invalid v3 map spec in ${file}: spec.chunksX and spec.chunksY are required`);
    }

    fs.copyFileSync(srcPath, outPath);
    catalog.push({
      id,
      name: spec.name,
      description: spec.description,
      chunksX: spec.chunksX,
      chunksY: spec.chunksY,
      seed: spec.seed,
      hasCircularTrain: Boolean(spec.hasCircularTrain),
      biomes: spec.biomes ?? [],
      file,
    });
  }

  fs.writeFileSync(path.join(OUT_V3_MAPS_DIR, 'index.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
  console.log(`[build:v3-maps] copied ${files.length} maps and generated public/maps/v3/index.json`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildV3MapCatalog();
}
