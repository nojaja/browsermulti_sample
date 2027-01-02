export interface AuditSnapshot {
  textures: number;
  buffers: number;
  renderbuffers: number;
  /** 残っている資源の推定バイト数 */
  bytes: number;
  contexts: number;
  unexpectedLost: number;
  linkErrors: number;
  maxTextureSize: number;
}
export declare function installAuditProbe(): void;
