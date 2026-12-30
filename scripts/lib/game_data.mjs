// ゲームパラメータ JSON の集約 (assets_src → src/game-app/game/data)
//   - 車両: assets_src/vehicles/<id>/<id>.json の spec（スプライトの 4面図・sprite 設定とセットで管理）
//     扉の配置 (doors) は灯火マスク <id>_lights.png の塗りから求めて spec に加える
//   - 武器: assets_src/weapons/<id>.json の spec
//   - 全体設定: assets_src/config/game.json / npc.json（定数名をキーにした JSON）
// ゲームはビルド時に src/game-app/game/data/*.json を import し、src/game-app/game/config/*.ts で型付きの定数へ変換して参照する。
import fs from 'node:fs';
import path from 'node:path';
import { buildVehicleDoors, readSpriteSources, resolveDisplayHeight } from './sprite_source.mjs';

/**
 * JSON ファイルの読み込み
 * @param {string} file パス
 */
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/**
 * spec の取り出し
 * @param {object} json パラメータ JSON
 * @param {string} label エラー表示用の識別名
 */
function requireSpec(json, label) {
  if (!json || typeof json.spec !== 'object' || json.spec === null || Array.isArray(json.spec)) {
    throw new Error(`${label}: spec がありません（ゲームパラメータを spec 欄に記述してください）`);
  }
  return json.spec;
}

/**
 * ディレクトリ直下の名前一覧（ID 順）
 * @param {string} dir ディレクトリ
 * @param {(e: fs.Dirent) => boolean} filter 対象の判定
 */
function listSorted(dir, filter) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(filter)
    .map((e) => e.name)
    .sort();
}

/**
 * 灯火マスクに塗った扉の配置 [m]
 * @param {ReturnType<typeof readSpriteSources>[number] | undefined} source 車両のスプライトソース
 * @param {{ lengthMeters: number }} spec 車両の spec
 * @returns {{ doors?: string[] }} 扉の配置。1 枚ずつ「側 前端の前後位置 長さ 下端 上端 種類」（塗りが無ければ空。高さの塗りが無い扉は下端・上端を省く）
 */
function readDoors(source, spec) {
  if (!source) return {};
  let doors;
  try {
    doors = buildVehicleDoors(source.sheet, source.config, source.lightsMask);
  } catch (e) {
    throw new Error(`vehicles/${source.id}: ${e.message}`);
  }
  if (!doors) return {};
  const round = (m) => Math.round(m * 1000) / 1000;
  const heightMeters = resolveDisplayHeight(source.sheet, source.config);
  return {
    doors: doors.map(({ side, hinge, length, bottom, top, use }) => {
      const heights = top === undefined ? [] : [round(bottom * heightMeters), round(top * heightMeters)];
      const along = [round(hinge * spec.lengthMeters), round(length * spec.lengthMeters)];
      return [side === 1 ? 'right' : 'left', ...along, ...heights, use].join(' ');
    }),
  };
}

/**
 * パラメータ JSON の集約
 * @param {string} srcRoot assets_src ディレクトリ
 * @returns {{ vehicles: Record<string, object>, weapons: Record<string, object>, game: object, npc: object }}
 */
export function aggregateGameData(srcRoot) {
  const vehicleEntries = [];
  const sources = new Map(readSpriteSources(srcRoot, ['vehicles']).map((s) => [s.id, s]));
  for (const id of listSorted(path.join(srcRoot, 'vehicles'), (e) => e.isDirectory())) {
    const file = path.join(srcRoot, 'vehicles', id, `${id}.json`);
    if (!fs.existsSync(file)) throw new Error(`vehicles/${id}: ${id}.json がありません`);
    const spec = requireSpec(readJson(file), `vehicles/${id}`);
    vehicleEntries.push([id, { ...spec, ...readDoors(sources.get(id), spec) }]);
  }
  vehicleEntries.sort(([idA, a], [idB, b]) => {
    const orderA = typeof a.syncOrder === 'number' ? a.syncOrder : Number.POSITIVE_INFINITY;
    const orderB = typeof b.syncOrder === 'number' ? b.syncOrder : Number.POSITIVE_INFINITY;
    return orderA - orderB || idA.localeCompare(idB);
  });
  const vehicles = Object.fromEntries(vehicleEntries);
  const weapons = {};
  for (const name of listSorted(path.join(srcRoot, 'weapons'), (e) => e.isFile() && e.name.endsWith('.json'))) {
    const id = path.basename(name, '.json');
    weapons[id] = requireSpec(readJson(path.join(srcRoot, 'weapons', name)), `weapons/${id}`);
  }
  const config = {};
  for (const name of ['game', 'npc']) {
    const file = path.join(srcRoot, 'config', `${name}.json`);
    if (!fs.existsSync(file)) throw new Error(`config/${name}.json がありません`);
    config[name] = readJson(file);
  }
  return { vehicles, weapons, game: config.game, npc: config.npc };
}

/**
 * 集約結果の書き出し
 * @param {ReturnType<typeof aggregateGameData>} data 集約結果
 * @param {string} outDir 出力ディレクトリ（src/game-app/game/data）
 * @returns {string[]} 書き出したファイルパスの配列
 */
export function writeGameData(data, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const writtenFiles = [];
  for (const [name, value] of Object.entries(data)) {
    const filePath = path.join(outDir, `${name}.json`);
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
    writtenFiles.push(filePath);
  }
  return writtenFiles;
}
