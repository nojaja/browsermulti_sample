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
    const id = data.id || path.basename(file, '.json');
    const spec = data.spec || {
      id,
      name: id,
      description: `v3 Map (${id})`,
      width: Math.round((data.chunksX || 2) * 50),
      height: Math.round((data.chunksY || 2) * 50),
      seed: data.seed ?? 101,
      hasCircularTrain: false,
    };

    fs.copyFileSync(srcPath, outPath);
    catalog.push({
      id,
      name: spec.name,
      description: spec.description,
      width: spec.width,
      height: spec.height,
      seed: spec.seed ?? data.seed ?? 101,
      hasCircularTrain: Boolean(spec.hasCircularTrain),
      file,
    });
  }

  fs.writeFileSync(path.join(OUT_V3_MAPS_DIR, 'index.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
  console.log(`[build:v3-maps] copied ${files.length} maps and generated public/maps/v3/index.json`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildV3MapCatalog();
}
