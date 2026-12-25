import fs from 'node:fs';
import path from 'node:path';
import { buildWalkLegLayers, buildWeaponArmLayers } from './blueprints/characters.mjs';
import { buildSlicesFromSheet, buildVehicleLights, readSpriteSources, resolveSpriteConfig } from './lib/sprite_source.mjs';
import { clearAssetFingerprint, writeAssetFingerprint } from './lib/asset_fingerprint.mjs';
import { paletteToHexMap } from './lib/sprite_palette.mjs';
import { bakeUiIconFromSlices, createDamagedVariant, readPng, writePng } from './lib/sprite_stack_pipeline.mjs';
import { generateAllAudioAssets } from './generate_audio_assets.mjs';
import {
  ensureDefaultBuildingSources,
  ensureGrassClumpSource,
  generateAllBuildingAtlas,
  generateGrassShellTexture,
} from './building_atlas.mjs';
import { generateAllTerrainTextures } from './terrain_textures.mjs';
import { generateAllVfxTextures } from './vfx_textures.mjs';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'assets_src');
/** スプライトのカテゴリ（assets_src / public/assets のディレクトリ名 → atlas メタのカテゴリ） */
const SPRITE_CATEGORIES = { vehicles: 'vehicle', characters: 'character', props: 'prop', items: 'item' };
const OUT_ASSETS_DIR = path.join(ROOT, 'public', 'assets');

/** 使用ライブラリの台帳（手動管理）。生成物ではないためゲーム内クレジットにだけ載せる */
const LIBRARY_MANIFEST = path.join(ROOT, 'assets', 'assets_manifest.csv');

/**
 * ライブラリ台帳を読み込む
 * @returns {Array<Record<string, string>>} 台帳行（キーは CSV の列名）
 */
function readLibraryRows() {
  const [header, ...lines] = fs.readFileSync(LIBRARY_MANIFEST, 'utf-8').trim().split(/\r?\n/);
  const keys = header.split(',');
  return lines.map((line) => {
    const cols = line.split(',');
    return Object.fromEntries(keys.map((key, i) => [key, cols[i]]));
  });
}

const manifestRows = [];
const atlasMeta = {
  palette: 'city64',
  projection: 'topdown_perspective_z_stack',
  squashWorld: 1.0,
  squashUiBake: 0.75,
  assets: {},
};

function addManifest(assetPath, category, sourceName, notes, credit = null) {
  manifestRows.push({
    asset_path: assetPath,
    category,
    source_name: sourceName,
    source_url: credit?.sourceUrl ?? '-',
    author: credit?.author ?? 'Project Team',
    license_type: credit?.license ?? 'Original',
    attribution_required: String(Boolean(credit?.attributionRequired)),
    modification_allowed: 'true',
    notes,
  });
}

/**
 * スプライトソース 1 件の処理
 * assets_src/<cat>/<id>/ の 4面図と <id>.json から、スライスシート・UI アイコン・atlas メタ・台帳行を出力する。
 * @param {ReturnType<typeof readSpriteSources>[number]} source スプライトソース
 * @param {Map<string, number[]>} [colors] 色違いの対応表（パレットの 1 列。省略時は 4面図の色のまま）
 * @returns {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} 出力したスライス
 */
function processSource(source, colors = new Map()) {
  const { category: dir, id, config } = source;
  const category = SPRITE_CATEGORIES[dir];
  const res = buildSlicesFromSheet(source.sheet, config, colors);
  const { sheet, sliceW, sliceH, sliceCount } = res;

  const relPath = `assets/${dir}/${id}_slices.png`;
  writePng(path.join(OUT_ASSETS_DIR, dir, `${id}_slices.png`), sheet);
  const sourceName =
    config.slicer === 'legacy' ? 'Self-made (SpriteCook 4-view + views_to_slices)' : '4-view (SpriteCook-compatible carve)';
  addManifest(relPath, category, sourceName, `${sliceCount} slices ${sliceW}x${sliceH}px outline-stripped`, config.credit);
  atlasMeta.assets[`${dir}/${id}`] = {
    path: relPath,
    category,
    sliceW,
    sliceH,
    sliceCount,
    // 表示サイズの上書き（<id>.json の display。省略時はゲーム側がピクセル数から決める）
    ...(config.display ? { display: config.display } : {}),
  };

  // UIアイコン用途限定の斜め俯瞰事前ベイク (squash=0.75, spacing=1.0)
  if (config.bakeUiIcon) {
    const icon = bakeUiIconFromSlices(sheet, sliceW, sliceH, sliceCount, 32);
    writePng(path.join(OUT_ASSETS_DIR, 'ui', `icon_${id}.png`), icon);
    addManifest(`assets/ui/icon_${id}.png`, 'ui', 'Self-made (Baked from Sprite Stack)', '32x32px UI icon squash=0.75 spacing=1.0');
  }
  return res;
}

/**
 * カラーパレットの 2 列目以降の色違いの出力
 * 列 n の色違いを <id>_c<n> として出力し、元のスプライトの atlas メタに列数 paletteColumns を書く。
 * @param {ReturnType<typeof readSpriteSources>[number]} source 元のスプライトのソース
 */
function processPaletteColumns(source) {
  if (source.palette.length < 2) return;
  const base = atlasMeta.assets[`${source.category}/${source.id}`];
  base.paletteColumns = source.palette.length;
  source.palette.forEach((colors, column) => {
    if (column === 0) return;
    const id = `${source.id}_c${column}`;
    const res = processSource({ ...source, id, config: { ...source.config, bakeUiIcon: false } }, colors);
    const entry = atlasMeta.assets[`${source.category}/${id}`];
    if (source.category === 'vehicles') {
      processVehicleVariants(id, res);
      entry.category = 'vehicle_variant';
      entry.lights = base.lights;
    }
    // 歩行の脚は全員共通の絵なので、実行時に同じ色へ塗り替える
    if (source.category === 'characters') entry.partColors = paletteToHexMap(colors);
  });
}

/**
 * 車両の黒焦げ差分の出力
 * 破損差分 (<id>_damaged_slices.png) は廃止した。走行中の損傷は凹みシェーダで表す
 * (visual_update_daytime_tokyo_spec §8.4)。
 * @param {string} id 車両 ID
 * @param {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} res 通常スライス
 */
function processVehicleVariants(id, res) {
  const burn = createDamagedVariant(res.sheet, res.sliceW, res.sliceH, res.sliceCount, 'burned', 99);
  writePng(path.join(OUT_ASSETS_DIR, 'vehicles', `${id}_burned_slices.png`), burn);
  addManifest(`assets/vehicles/${id}_burned_slices.png`, 'vehicle', 'Self-made (Procedural Burned)', `${res.sliceCount} slices ${res.sliceW}x${res.sliceH}px burned`);
}

/**
 * 車両のサブアセット（分離砲塔）のスプライト生成
 * @param {ReturnType<typeof readSpriteSources>[number]} source 親車両のソース
 */
function processVehicleSubAssets(source) {
  const turretId = typeof source.json?.sprite?.turret === 'string' ? source.json.sprite.turret : null;
  if (!turretId) return;
  const turretSheetPath = path.join(source.dir, `${turretId}_4view.png`);
  if (!fs.existsSync(turretSheetPath)) return;
  const turretJsonPath = path.join(source.dir, `${turretId}.json`);
  const turretJson = fs.existsSync(turretJsonPath) ? JSON.parse(fs.readFileSync(turretJsonPath, 'utf8')) : undefined;
  const turretConfig = resolveSpriteConfig(source.category, turretJson);
  const turretSource = {
    category: source.category,
    id: turretId,
    dir: source.dir,
    json: turretJson,
    config: turretConfig,
    sheet: readPng(turretSheetPath),
    lightsMask: null,
  };
  const turretRes = processSource(turretSource);
  processVehicleVariants(turretId, turretRes);
  const turretEntry = atlasMeta.assets[`vehicles/${turretId}`];
  if (turretEntry) {
    turretEntry.category = 'vehicle_part';
  }
}

async function main() {
  clearAssetFingerprint(ROOT);

  // 0. 廃止済みの車両破損差分 (<id>_damaged_slices.png) が残っていれば削除する
  const vehiclesOutDir = path.join(OUT_ASSETS_DIR, 'vehicles');
  if (fs.existsSync(vehiclesOutDir)) {
    for (const file of fs.readdirSync(vehiclesOutDir)) {
      if (file.endsWith('_damaged_slices.png')) {
        fs.rmSync(path.join(vehiclesOutDir, file), { force: true });
      }
    }
  }

  // 0.5. デフォルト建物モジュール 4面図・草パッチ 4面図ソースの生成（既存があれば保持）
  ensureDefaultBuildingSources(path.join(SRC_DIR, 'buildings'));
  ensureGrassClumpSource(path.join(SRC_DIR, 'props'));

  // 1. スプライト (assets_src/<cat>/<id>/ の 4面図 + <id>.json) と車両の黒焦げ差分
  for (const source of readSpriteSources(SRC_DIR, Object.keys(SPRITE_CATEGORIES))) {
    const res = processSource(source);
    if (source.category === 'vehicles') {
      processVehicleVariants(source.id, res);
      const entry = atlasMeta.assets[`vehicles/${source.id}`];
      // 灯火位置（灯火マスク <id>_lights.png の塗り。無い種類は立体の前面・後面・屋根から自動）
      entry.lights = buildVehicleLights(source.sheet, source.config, source.lightsMask);
      processVehicleSubAssets(source);
    }
    processPaletteColumns(source);
  }

  // 2. 人物のパーツ差分 (歩行脚部・武器腕部は手続き生成)
  for (const walk of buildWalkLegLayers()) {
    const rel = `assets/characters/${walk.id}_slices.png`;
    writePng(path.join(OUT_ASSETS_DIR, 'characters', `${walk.id}_slices.png`), walk.sheet);
    addManifest(rel, 'character', 'Self-made (Part Stack Leg)', `${walk.sliceCount} slices ${walk.sliceW}x${walk.sliceH}px`);
    atlasMeta.assets[`characters/${walk.id}`] = {
      path: rel,
      category: 'character_part',
      sliceW: walk.sliceW,
      sliceH: walk.sliceH,
      sliceCount: walk.sliceCount,
    };
  }
  for (const wpn of buildWeaponArmLayers()) {
    const rel = `assets/characters/${wpn.id}_slices.png`;
    writePng(path.join(OUT_ASSETS_DIR, 'characters', `${wpn.id}_slices.png`), wpn.sheet);
    addManifest(rel, 'character', 'Self-made (Part Stack Arm/Weapon)', `${wpn.sliceCount} slices ${wpn.sliceW}x${wpn.sliceH}px`);
    atlasMeta.assets[`characters/${wpn.id}`] = {
      path: rel,
      category: 'character_part',
      sliceW: wpn.sliceW,
      sliceH: wpn.sliceH,
      sliceCount: wpn.sliceCount,
    };
  }

  // 4.5. 効果音 (SE) & BGM・カーラジオ音声アセット生成 (LUFS 正規化 + MusMus OGG 取得)
  const audioRows = await generateAllAudioAssets(OUT_ASSETS_DIR);
  for (const row of audioRows) {
    manifestRows.push(row);
  }

  // 4.6. 道路・交差点・地形テクスチャ生成
  const terrainRows = generateAllTerrainTextures(OUT_ASSETS_DIR);
  for (const row of terrainRows) {
    manifestRows.push(row);
  }

  // 4.7. 戦闘 VFX テクスチャアトラス生成
  const vfxRows = generateAllVfxTextures(OUT_ASSETS_DIR);
  for (const row of vfxRows) {
    manifestRows.push(row);
  }

  // 4.8. 建物モジュール 4面図テクスチャアトラス・草シェル断面テクスチャ生成
  const buildingRows = generateAllBuildingAtlas(path.join(SRC_DIR, 'buildings'), OUT_ASSETS_DIR);
  for (const row of buildingRows) {
    manifestRows.push(row);
  }
  const grassShellRows = generateGrassShellTexture(OUT_ASSETS_DIR, 16);
  for (const row of grassShellRows) {
    manifestRows.push(row);
  }

  // 5. メタデータ JSON & ライセンス台帳 CSV & クレジット JSON 出力
  fs.mkdirSync(OUT_ASSETS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(OUT_ASSETS_DIR, 'assets_atlas_meta.json'),
    JSON.stringify(atlasMeta, null, 2) + '\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(OUT_ASSETS_DIR, 'credits.json'),
    JSON.stringify(
      [...manifestRows, ...readLibraryRows()].map((r) => ({
        assetPath: r.asset_path,
        category: r.category,
        sourceName: r.source_name,
        sourceUrl: r.source_url,
        author: r.author,
        licenseType: r.license_type,
        attributionRequired: r.attribution_required === 'true',
        notes: r.notes,
      })),
      null,
      2
    ) + '\n',
    'utf-8'
  );

  const csvHeader = 'asset_path,category,source_name,source_url,author,license_type,attribution_required,modification_allowed,notes';
  const csvLines = manifestRows.map((r) =>
    [
      r.asset_path,
      r.category,
      r.source_name,
      r.source_url,
      r.author,
      r.license_type,
      r.attribution_required,
      r.modification_allowed,
      r.notes,
    ].join(',')
  );
  fs.writeFileSync(
    path.join(ROOT, 'assets_manifest.csv'),
    [csvHeader, ...csvLines].join('\n') + '\n',
    'utf-8'
  );

  writeAssetFingerprint(ROOT);
  console.log(`Generated ${manifestRows.length} assets, 4-view sheets, atlas metadata, and assets_manifest.csv.`);
}

main();
