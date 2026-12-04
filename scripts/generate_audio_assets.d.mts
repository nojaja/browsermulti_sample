/** assets_src/audio/ から変換・コピーする外部 SE の 1 件 */
export interface ExternalSeAsset {
  relPath: string;
  srcFile: string;
  mode: 'normalize_wav' | 'normalize_mp3' | 'copy';
  sourceName: string;
  sourceUrl: string;
  author: string;
  licenseType: string;
  attributionRequired: string;
  modificationAllowed: string;
  notes: string;
}

export const EXTERNAL_SE_ASSETS: ExternalSeAsset[];

export function convertMp3ToNormalizedWav(srcPath: string, outPath: string): void;

export function generateAllAudioAssets(outAssetsDir: string): Promise<Array<Record<string, string>>>;
