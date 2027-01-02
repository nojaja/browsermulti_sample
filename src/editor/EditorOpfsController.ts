import type { MapProject } from '../domain/schema/mapSchema';
import {
  deleteOpfsMap,
  listOpfsMaps,
  loadFullProjectFromOpfs,
  type OpfsMapSummary,
  saveProjectToOpfs,
} from '../map/storage/opfsMapStorage';
import { invalidateV3MapProjectCache } from '../map/V3RuntimeBridge';

/**
 * 現在のマッププロジェクトを OPFS (`custom` スコープ) へチャンク分割して保存する
 * @param project 保存するマッププロジェクト
 * @param overrideId 別名保存する場合のマップ ID（省略時は `project.spec.id` を使用）
 * @returns 保存されたマップ ID
 */
export async function saveEditorOpfsMap(project: MapProject, overrideId?: string): Promise<string> {
  const targetId = (overrideId?.trim() || project.spec.id || project.id || 'untitled').replaceAll(
    /[^a-zA-Z0-9_-]/g,
    '_',
  );
  const toSave: MapProject = {
    ...project,
    id: targetId,
    spec: {
      ...project.spec,
      id: targetId,
    },
  };
  await saveProjectToOpfs(toSave, 'custom');
  invalidateV3MapProjectCache(targetId);
  return targetId;
}

/**
 * OPFS (`custom` スコープ) に保存されているマップ一覧を取得する
 * @returns マップ概要配列
 */
export async function listEditorOpfsMaps(): Promise<OpfsMapSummary[]> {
  return listOpfsMaps('custom');
}

/**
 * OPFS (`custom` スコープ) から指定マップを読み込む
 * @param mapId マップ ID
 * @returns 読み込んだ MapProject（未存在時は null）
 */
export async function loadEditorOpfsMap(mapId: string): Promise<MapProject | null> {
  return loadFullProjectFromOpfs(mapId, 'custom');
}

/**
 * OPFS (`custom` スコープ) から指定マップを削除する
 * @param mapId マップ ID
 */
export async function deleteEditorOpfsMap(mapId: string): Promise<void> {
  await deleteOpfsMap(mapId, 'custom');
  invalidateV3MapProjectCache(mapId);
}
