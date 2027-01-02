export interface HudBox {
  name: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** 円形か */
  round: boolean;
}
export declare const HUD_SELECTORS: string[];
export declare function readVisibleBoxes(selectors: string[]): HudBox[];
export declare function findOverlaps(boxes: HudBox[]): string[];
export declare function findOutside(boxes: HudBox[], viewport: { width: number; height: number }): string[];
