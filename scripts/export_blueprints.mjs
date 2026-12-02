// blueprint (scripts/blueprints/*.mjs) の絵を assets_src/<cat>/<id>/ へ書き出す（オーサリングツール）
// 使い方: node scripts/export_blueprints.mjs   (npm run assets:export-blueprints)
//   - <id>_4view.png: 立体に寄与しない余剰ピクセルを除いた 2x2 4面図
//   - <id>.json: sprite 欄（legacy スライサー・現行の描画枠・差分生成の有無）だけを更新し、
//     spec / display / credit など他の欄は保持する（無ければ既定のクレジットを付ける）
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTER_BLUEPRINTS, DOWNED_CHARACTER_BLUEPRINTS } from './blueprints/characters.mjs';
import { ITEM_BLUEPRINTS, PROP_BLUEPRINTS } from './blueprints/props_items.mjs';
import { VEHICLE_BLUEPRINTS } from './blueprints/vehicles.mjs';
import { buildBlueprintSource, shouldExportBlueprint } from './lib/sprite_source.mjs';
import { writePng } from './lib/sprite_stack_pipeline.mjs';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'assets_src');
const DEFAULT_CREDIT = { author: 'Project Team', license: 'Original', attributionRequired: false };

const TARGETS = [
  ...VEHICLE_BLUEPRINTS.map((bp) => ({ bp, category: 'vehicles', options: { generateDamaged: bp.generateDamaged, bakeUiIcon: true } })),
  ...CHARACTER_BLUEPRINTS.map((bp) => ({ bp, category: 'characters', options: {} })),
  ...DOWNED_CHARACTER_BLUEPRINTS.map((bp) => ({ bp, category: 'characters', options: {} })),
  ...PROP_BLUEPRINTS.map((bp) => ({ bp, category: 'props', options: {} })),
  ...ITEM_BLUEPRINTS.map((bp) => ({ bp, category: 'items', options: { bakeUiIcon: true } })),
];

let skipped = 0;
for (const { bp, category, options } of TARGETS) {
  const dir = path.join(SRC_DIR, category, bp.id);
  const jsonPath = path.join(dir, `${bp.id}.json`);
  const json = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : {};
  // 提供された 4面図 (cook) は blueprint の絵で上書きしない
  if (!shouldExportBlueprint(json)) {
    skipped++;
    continue;
  }
  fs.mkdirSync(dir, { recursive: true });
  const { sheet, sprite } = buildBlueprintSource(bp, { ...options, hasOutline: bp.hasOutline });
  writePng(path.join(dir, `${bp.id}_4view.png`), sheet);
  const next = { sprite, ...Object.fromEntries(Object.entries(json).filter(([k]) => k !== 'sprite')) };
  next.credit ??= DEFAULT_CREDIT;
  fs.writeFileSync(jsonPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
}
console.log(`[export-blueprints] ${TARGETS.length - skipped} sprites -> assets_src/<category>/<id>/ (提供 4面図のため対象外: ${skipped})`);
