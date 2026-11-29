declare module 'pngjs' {
  /**
   * PNG 画像データ型定義
   *
   * テストコードで `pngjs` モジュールの同期読み込み結果を参照するための型宣言。
   * TypeScript の型チェックおよびアセットパイプラインテストの補完を有効にするために定義。
   */
  export class PNG {
    width: number;
    height: number;
    data: Buffer;
    static readonly sync: {
      read(buffer: Buffer): PNG;
    };
  }
}
