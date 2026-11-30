import type { AssetManifest, MapProject } from '../domain/schema/mapSchema';

export interface EditorCommand {
  execute(project: MapProject): MapProject;
  undo(project: MapProject): MapProject;
}

export interface Simple3DPreviewSceneData {
  chunks: Array<{ cx: number; cy: number }>;
  boxes: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; color: string }>;
  roadRibbons: Array<{ points: Array<[number, number, number]>; width: number }>;
}

export class MapEditorStore {
  constructor(_initialProject: MapProject) {
    throw new Error('Not implemented: MapEditorStore');
  }

  getProject(): MapProject {
    throw new Error('Not implemented: getProject');
  }

  applyCommand(_cmd: EditorCommand): void {
    throw new Error('Not implemented: applyCommand');
  }

  undo(): boolean {
    throw new Error('Not implemented: undo');
  }

  redo(): boolean {
    throw new Error('Not implemented: redo');
  }

  buildSimple3DPreview(_centerCx: number, _centerCy: number, _manifest: AssetManifest): Simple3DPreviewSceneData {
    throw new Error('Not implemented: buildSimple3DPreview');
  }

  exportJson(): string {
    throw new Error('Not implemented: exportJson');
  }

  static importJson(_raw: string): MapProject {
    throw new Error('Not implemented: importJson');
  }

  async saveDraftToIndexedDb(_dbName?: string): Promise<void> {
    throw new Error('Not implemented: saveDraftToIndexedDb');
  }

  static async loadDraftFromIndexedDb(_dbName?: string): Promise<MapProject | null> {
    throw new Error('Not implemented: loadDraftFromIndexedDb');
  }

  broadcastPreview(_channelName: string, _focusCx: number, _focusCy: number): void {
    throw new Error('Not implemented: broadcastPreview');
  }
}
