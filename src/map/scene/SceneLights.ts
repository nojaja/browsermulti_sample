/**
 * 信号機・高速道路の標識・航空障害灯・夜の光をシーンへ加える
 */
import * as THREE from 'three';
import type { StreetDressingPlan } from '../../domain/placement/streetDressing';
import { getProjectStreetFront } from '../../domain/placement/streetFront';
import { type StreetLightPlacement, deckStreetLight } from '../../domain/placement/streetLights';
import { type SubwayEntrance, subwayEntranceShadowCaster } from '../../domain/placement/subwayEntrances';
import type { DeckFittings } from '../../domain/road/deckFittings';
import type { ExpresswaySign } from '../../domain/road/expressway';
import { type SignalPole, planSignalPoles } from '../../domain/road/signalPoles';
import type { MapProject } from '../../domain/schema/mapSchema';
import {
  type RooftopOptions,
  addAviationLights,
  buildAviationLights,
  createBiomeLookup,
  shareAviationLightUniforms,
} from '../buildings/RooftopLayer';
import { buildSubwayEntrancesGroup } from '../buildings/SubwayEntranceMesh';
import {
  addNightGlow,
  buildNightGlowMesh,
  buildNightGlowMeshInSlices,
  collectNightGlowQuads,
} from '../lighting/NightGlowMesh';
import { type GroundHeightFn, buildShadowCastersMesh } from '../lighting/WorldShadowBuilder';
import { buildDeckLightsMesh, buildSoundWallsGroup } from '../roads/DeckFittingsMesh';
import { buildExpresswaySignsGroup } from '../roads/ExpresswaySignMesh';
import { TrafficSignalLights, buildSignalPoleMesh, signalShadowCasters } from '../roads/TrafficSignalMesh';
import { ensureChunkEntry, markNoOcclusion, pushByChunk, reusableChunkFilter, toChunkIdx } from './ChunkMeshes';
import type {
  ChunkBuildingLights,
  PopulateV3SceneOptions,
  PreviewSceneDescriptor,
  V3ChunkRenderEntry,
  V3PreviewSceneCache,
} from './SceneTypes';

/**
 * 信号機の灯火と路面光をグループへ追加する
 * @param parent 追加先グループ
 * @param poles 対象の柱一覧
 * @returns 生成した灯火コントローラ
 */
function mountTrafficSignalLights(parent: THREE.Group, poles: readonly SignalPole[]): TrafficSignalLights {
  const lights = new TrafficSignalLights(poles);
  lights.update(0);
  parent.add(markNoOcclusion(lights.mesh));
  // 灯りが照らす路面の光（§10.12。強さは灯りの強さ）
  parent.add(markNoOcclusion(lights.glowMesh));
  return lights;
}

/**
 * 1 チャンク分の信号柱・影・（プレビュー時は）灯火をグループへ追加する
 * @param group チャンクのグループ
 * @param list チャンク内の信号柱
 * @param groundAt 路面の高さ
 * @param includeLights チャンク内に灯火も含めるか
 */
function mountSignalChunk(
  group: THREE.Group,
  list: SignalPole[],
  groundAt: GroundHeightFn,
  includeLights: boolean,
): void {
  const shadow = markNoOcclusion(buildShadowCastersMesh(list.flatMap(signalShadowCasters), groundAt));
  if (shadow) group.add(shadow);
  const mesh = markNoOcclusion(buildSignalPoleMesh(list));
  if (mesh) group.add(mesh);
  if (includeLights) mountTrafficSignalLights(group, list);
}

/**
 * 信号柱のチャンク別辞書を取得または構築する（プレビュー時はキャッシュを再利用する）
 * @param project マッププロジェクト
 * @param groundAt 路面の高さ
 * @param cache プレビュー用キャッシュ（任意）
 * @returns チャンク別信号柱辞書
 */
function resolveSignalPolesByChunk(
  project: MapProject,
  groundAt: GroundHeightFn,
  cache?: V3PreviewSceneCache,
): Map<string, SignalPole[]> {
  if (cache?.signalPolesByChunk) return cache.signalPolesByChunk;
  const poles = planSignalPoles(project.nodes, project.edges, groundAt);
  const map = new Map<string, SignalPole[]>();
  for (const p of poles) pushByChunk(map, p);
  if (cache) cache.signalPolesByChunk = map;
  return map;
}

/**
 * 日本の信号機を置く（柱・灯器の箱はチャンクごとの静的メッシュと影、灯は通常時マップ全体で 1 つの InstancedMesh。Phase 7 フィードバック）
 * @param worldGroup 追加先
 * @param project マッププロジェクト
 * @param groundAt 路面の高さ
 * @param chunkEntries チャンクエントリ辞書
 * @param options 範囲指定時は対象チャンクの柱・灯火のみを構築し（逐次読込では全域）、編集プレビューではチャンクごとに灯火を配置する
 */
export function addTrafficSignals(
  worldGroup: THREE.Group,
  project: MapProject,
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  options: PopulateV3SceneOptions,
): void {
  const byChunk = resolveSignalPolesByChunk(project, groundAt, options.preview?.cache);
  const filter = reusableChunkFilter(options);
  const batches = [...byChunk].filter(([key]) => filter?.has(key) !== false);
  for (const [key, list] of batches) {
    const [cx, cy] = key.split(',').map(Number);
    mountSignalChunk(
      ensureChunkEntry(chunkEntries, worldGroup, cx, cy).group,
      list,
      groundAt,
      Boolean(options.preview),
    );
  }
  if (options.preview) return;
  const lightPoles = batches.flatMap(([, list]) => list);
  if (lightPoles.length === 0) return;
  worldGroup.userData.trafficSignalLights = mountTrafficSignalLights(worldGroup, lightPoles);
}

/**
 * 位置を持つ物を、立っているチャンクごとに組み立てて置く
 *
 * チャンクの読み込みを続ける場合は、後から使う範囲外のチャンクの分も作っておく（道路のメッシュと同じく待機へ回る）
 * @param worldGroup 追加先
 * @param items 置く物
 * @param build 1 チャンク分を組み立てる処理（無ければ null）
 * @param chunkEntries チャンクエントリ辞書
 * @param options 構築する範囲の指定
 */
export function addByChunk<T extends { x: number; y: number }>(
  worldGroup: THREE.Group,
  items: readonly T[],
  build: (list: T[]) => THREE.Object3D | null,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  options: PopulateV3SceneOptions,
): void {
  const byChunk = new Map<string, T[]>();
  for (const item of items) pushByChunk(byChunk, item);
  const filter = reusableChunkFilter(options);
  for (const [key, list] of byChunk) {
    if (filter?.has(key) === false) continue;
    const [cx, cy] = key.split(',').map(Number);
    const object = markNoOcclusion(build(list));
    if (object) ensureChunkEntry(chunkEntries, worldGroup, cx, cy).group.add(object);
  }
}

/**
 * 高速道路の標識を置く（road_geometry_and_junction §9.7）
 * @param worldGroup 追加先
 * @param signs 標識
 * @param chunkEntries チャンクエントリ辞書
 * @param options 構築する範囲の指定
 */
export function addExpresswaySigns(
  worldGroup: THREE.Group,
  signs: readonly ExpresswaySign[],
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  options: PopulateV3SceneOptions,
): void {
  addByChunk(worldGroup, signs, buildExpresswaySignsGroup, chunkEntries, options);
}

/**
 * 地下鉄の出入口と、その影を置く（roppongi_plateau_map §6.4）
 * @param worldGroup 追加先
 * @param entrances 出入口
 * @param groundAt 地面の高さ
 * @param chunkEntries チャンクエントリ辞書
 * @param options 構築する範囲の指定
 */
export function addSubwayEntrances(
  worldGroup: THREE.Group,
  entrances: readonly SubwayEntrance[],
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  options: PopulateV3SceneOptions,
): void {
  /**
   * 1 チャンク分の影
   * @param list 出入口
   * @returns 影のメッシュ
   */
  const shadowOf = (list: SubwayEntrance[]) => buildShadowCastersMesh(list.map(subwayEntranceShadowCaster), groundAt);
  addByChunk(worldGroup, entrances, shadowOf, chunkEntries, options);
  addByChunk(worldGroup, entrances, buildSubwayEntrancesGroup, chunkEntries, options);
}

/**
 * 高架道路の防音壁と照明柱を置く（同 §9.8。照明柱は街灯の表示設定に従う）
 * @param worldGroup 追加先
 * @param fittings 防音壁と照明柱
 * @param chunkEntries チャンクエントリ辞書
 * @param options 構築する範囲の指定
 * @returns 夜に光る照明柱（街灯と同じ形。出さないときは空）
 */
export function addDeckFittings(
  worldGroup: THREE.Group,
  fittings: DeckFittings | undefined,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  options: PopulateV3SceneOptions,
): StreetLightPlacement[] {
  if (!fittings) return [];
  const walls = fittings.walls.map((w) => ({ ...w, x: w.x0, y: w.y0 }));
  addByChunk(worldGroup, walls, buildSoundWallsGroup, chunkEntries, options);
  if (!options.streetLights) return [];
  addByChunk(worldGroup, fittings.lights, buildDeckLightsMesh, chunkEntries, options);
  return fittings.lights.map(deckStreetLight);
}

/**
 * 航空障害灯（§5.3）と、ネオン看板・街灯の光（§10.3）を置く
 * @param worldGroup ワールド
 * @param project マップ
 * @param buildings 全建物
 * @param groundAt 地面の高さ
 * @param options シーン構築の指定
 * @param streetLights 道路沿いの街灯（§10.8）
 * @param chunkEntries 範囲指定プレビューのチャンクエントリ
 * @param previewStreetDressing プレビュー用に事前計算した通り沿いの配置（任意）
 */
export function addSceneLights(
  worldGroup: THREE.Group,
  project: MapProject,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  groundAt: GroundHeightFn,
  options: PopulateV3SceneOptions,
  streetLights: readonly StreetLightPlacement[],
  chunkEntries?: Map<string, V3ChunkRenderEntry>,
  previewStreetDressing?: StreetDressingPlan,
): void {
  const scoped = options.preview && chunkEntries;
  // 逐次読込では、建物の光を建物と同じチャンクが持つ（addChunkBuildingLights）
  const worldBuildings = options.enableStreamCache ? [] : buildings;
  addSceneAviationLights(worldGroup, worldBuildings, project, options.rooftop, scoped);
  if (!options.nightLights) return;
  // 屋上広告塔は屋上設備を描くときだけ置かれる
  const biomeAt = options.rooftop?.equipment ? createBiomeLookup(project) : null;
  // 道路沿いの街灯の光・窓明かりのこぼれ光・店舗の 1 階の明かりも同じメッシュへ（§10.8・§10.10・§10.11）
  // 店先の明かりは日除けを描くなら日除けの下、描かないなら入口の前（§10.11）
  const front = previewStreetDressing ?? getProjectStreetFront(project);
  const args: Parameters<typeof collectNightGlowQuads> = [
    project,
    worldBuildings,
    groundAt,
    biomeAt,
    {
      streetLights,
      windowSpill: true,
      shopFront: { awnings: front.awnings, entrances: front.entrances, underAwnings: options.streetDressing === true },
    },
  ];
  if (scoped && options.chunkKeysFilter) {
    preparePreviewNightGlow(worldGroup, scoped, options.chunkKeysFilter, args);
  } else if (chunkEntries && options.chunkKeysFilter && !options.enableStreamCache) {
    addChunkNightGlows(worldGroup, chunkEntries, options.chunkKeysFilter, args);
  } else {
    addNightGlow(worldGroup, ...args);
  }
}

/**
 * 逐次読込で、建物の光をチャンクごとに作る指定を用意する
 * @param worldGroup ワールド（航空障害灯の大きさ・点滅の更新を受ける）
 * @param project マップ
 * @param groundAt 地面の高さ
 * @param options シーン構築の指定
 * @returns 建物の光の指定
 */
export function planChunkBuildingLights(
  worldGroup: THREE.Group,
  project: MapProject,
  groundAt: GroundHeightFn,
  options: PopulateV3SceneOptions,
): ChunkBuildingLights {
  return {
    project: { ...project, objects: [] },
    groundAt,
    biomeAt: options.rooftop?.equipment ? createBiomeLookup(project) : null,
    nightLights: options.nightLights === true,
    aviation: options.rooftop?.aviationLights ? shareAviationLightUniforms(worldGroup) : undefined,
  };
}

/**
 * 1 チャンクの建物の夜の光と航空障害灯を加える。
 * マップ全体で 1 つにすると広いマップで頂点データが 80MB を超えるため、建物と一緒に作り、離れたら一緒に捨てる。
 * @param group チャンクのグループ
 * @param buildings チャンクの建物
 * @param lights 建物の光の指定
 * @param pause 入力と描画に制御を返す処理
 * @returns 加え終わったら完了（夜の光も、入力と描画に制御を返しながら作る）
 */
export async function addChunkBuildingLights(
  group: THREE.Group,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  lights: ChunkBuildingLights,
  pause: () => Promise<void>,
): Promise<void> {
  const { project, groundAt, biomeAt } = lights;
  const aviation = lights.aviation ? buildAviationLights(buildings, biomeAt, lights.aviation) : null;
  await pause();
  const quads = lights.nightLights
    ? collectNightGlowQuads(project, buildings, groundAt, biomeAt, { windowSpill: true })
    : null;
  if (quads) await pause();
  const glow = quads ? await buildNightGlowMeshInSlices(quads, groundAt) : null;
  for (const mesh of [aviation, glow]) {
    if (!mesh) continue;
    mesh.userData.v3TerrainOrEnv = true;
    group.add(mesh);
  }
}

/**
 * 航空障害灯を、増分表示では建物のチャンクへ、通常描画ではワールドへ置く
 * @param worldGroup ワールド
 * @param buildings 対象の建物
 * @param project マップ
 * @param options 屋上の描画設定
 * @param entries 増分構築中のチャンク
 */
function addSceneAviationLights(
  worldGroup: THREE.Group,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  project: MapProject,
  options?: RooftopOptions,
  entries?: Map<string, V3ChunkRenderEntry>,
): void {
  if (!options?.aviationLights) return;
  const biomeAt = options.equipment ? createBiomeLookup(project) : null;
  if (!entries) {
    addAviationLights(worldGroup, buildings, biomeAt);
    return;
  }
  const byChunk = new Map<string, typeof buildings>();
  for (const building of buildings) pushByChunk(byChunk, building);
  for (const [key, items] of byChunk) {
    const entry = entries.get(key);
    if (entry) addAviationLights(entry.group, items, biomeAt);
  }
}

/**
 * 光の配置だけを準備する。建物の明かりは発生元のチャンクに保持する。
 * @param worldGroup ワールド
 * @param entries 構築中のチャンク
 * @param filter 構築対象
 * @param args 光の配置を求める引数
 */
function preparePreviewNightGlow(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  filter: Set<string>,
  args: Parameters<typeof collectNightGlowQuads>,
): void {
  const [project, buildings, groundAt, biomeAt, extra] = args;
  const globalGlow = collectNightGlowQuads(project, [], groundAt, null, extra);
  const byChunk = groupNightGlowQuads(worldGroup, entries, filter, globalGlow);
  const buildingGroups = new Map<string, Array<(typeof buildings)[number]>>();
  for (const building of buildings) pushByChunk(buildingGroups, building);
  const noPlacedLamps = { ...project, objects: [] };
  for (const [key, items] of buildingGroups) {
    const quads = collectNightGlowQuads(noPlacedLamps, items, groundAt, biomeAt, { windowSpill: true });
    const existing = byChunk.get(key);
    if (existing) byChunk.set(key, existing.concat(quads));
    else byChunk.set(key, quads);
  }
  for (const [key, quads] of byChunk) {
    const entry = entries.get(key);
    // 光る板の無いチャンクに空の配置を持たせると、プレビューの光の生成がそこで打ち切られる
    if (entry && quads.length > 0) entry.nightGlow = { quads, groundAt };
  }
}

/**
 * 夜の光をチャンクに分け、範囲内の光だまりだけを地形に沿って分割する
 * @param worldGroup ワールド
 * @param entries チャンクエントリ辞書
 * @param filter 描画対象のチャンク
 * @param args 光の配置を求める引数
 */
function addChunkNightGlows(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  filter: Set<string>,
  args: Parameters<typeof collectNightGlowQuads>,
): void {
  const byChunk = groupNightGlowQuads(worldGroup, entries, filter, collectNightGlowQuads(...args));
  for (const [key, quads] of byChunk) {
    const mesh = buildNightGlowMesh(quads, args[2]);
    if (mesh) entries.get(key)?.group.add(mesh);
  }
}

/**
 * 固定位置の光を中心座標のチャンクに振り分ける
 * @param worldGroup ワールド
 * @param entries 構築中のチャンク
 * @param filter 構築対象
 * @param quads 光る板
 * @returns チャンク別の光る板
 */
function groupNightGlowQuads(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  filter: Set<string>,
  quads: ReturnType<typeof collectNightGlowQuads>,
): Map<string, typeof quads> {
  const byChunk = new Map<string, typeof quads>();
  for (const quad of quads) {
    const [a, , c] = quad.corners;
    const cx = toChunkIdx((a[0] + c[0]) * 0.5);
    const cy = toChunkIdx((a[1] + c[1]) * 0.5);
    const key = `${cx},${cy}`;
    if (!filter.has(key)) continue;
    ensureChunkEntry(entries, worldGroup, cx, cy);
    const list = byChunk.get(key) ?? [];
    list.push(quad);
    byChunk.set(key, list);
  }
  return byChunk;
}
