import fs from 'node:fs';
import path from 'node:path';
import { buildWalkLegLayers, buildWeaponArmLayers } from './blueprints/characters.mjs';
import { buildSlicesFromSheet, buildVehicleLights, readSpriteSources } from './lib/sprite_source.mjs';
import { bakeUiIconFromSlices, createDamagedVariant, writePng } from './lib/sprite_stack_pipeline.mjs';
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
 * @returns {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} 出力したスライス
 */
function processSource(source) {
  const { category: dir, id, config } = source;
  const category = SPRITE_CATEGORIES[dir];
  const res = buildSlicesFromSheet(source.sheet, config);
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
 * 車両の破損・黒焦げ差分の出力
 * @param {string} id 車両 ID
 * @param {{ sheet: object, sliceW: number, sliceH: number, sliceCount: number }} res 通常スライス
 * @param {boolean} generateDamaged 破損差分を作るか（黒焦げ差分は全車種で作る）
 */
function processVehicleVariants(id, res, generateDamaged) {
  if (generateDamaged) {
    const dmg = createDamagedVariant(res.sheet, res.sliceW, res.sliceH, res.sliceCount, 'damaged', 42);
    writePng(path.join(OUT_ASSETS_DIR, 'vehicles', `${id}_damaged_slices.png`), dmg);
    addManifest(`assets/vehicles/${id}_damaged_slices.png`, 'vehicle', 'Self-made (Procedural Damage)', `${res.sliceCount} slices ${res.sliceW}x${res.sliceH}px damaged`);
  }
  const burn = createDamagedVariant(res.sheet, res.sliceW, res.sliceH, res.sliceCount, 'burned', 99);
  writePng(path.join(OUT_ASSETS_DIR, 'vehicles', `${id}_burned_slices.png`), burn);
  addManifest(`assets/vehicles/${id}_burned_slices.png`, 'vehicle', 'Self-made (Procedural Burned)', `${res.sliceCount} slices ${res.sliceW}x${res.sliceH}px burned`);
}

async function main() {
  // 0. デフォルト建物モジュール 4面図・草パッチ 4面図ソースの生成（既存があれば保持）
  ensureDefaultBuildingSources(path.join(SRC_DIR, 'buildings'));
  ensureGrassClumpSource(path.join(SRC_DIR, 'props'));

  // 1. スプライト (assets_src/<cat>/<id>/ の 4面図 + <id>.json) と車両の破損・黒焦げ差分
  for (const source of readSpriteSources(SRC_DIR, Object.keys(SPRITE_CATEGORIES))) {
    const res = processSource(source);
    if (source.category === 'vehicles') {
      processVehicleVariants(source.id, res, source.config.generateDamaged);
      const entry = atlasMeta.assets[`vehicles/${source.id}`];
      // 破損差分の有無をメタに記録し、ゲーム側は車種の固定リストを持たずにメタから読み込む
      if (source.config.generateDamaged) entry.hasDamaged = true;
      // 灯火位置（灯火マスク <id>_lights.png の塗り。無い種類は立体の前面・後面・屋根から自動）
      entry.lights = buildVehicleLights(source.sheet, source.config, source.lightsMask);
    }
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
      manifestRows.map((r) => ({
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

  console.log(`Generated ${manifestRows.length} assets, 4-view sheets, atlas metadata, and assets_manifest.csv.`);
}

main();
