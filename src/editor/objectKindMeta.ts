import type { MapObjectKind } from '../domain/schema/mapSchema';

/**
 * 処理名: オブジェクト種別の表示メタ情報
 *
 * 処理概要:
 * 配置オブジェクト種別ごとの日本語ラベルと描画色を定義する
 *
 * 実装理由:
 * エディタ UI（EditorLayerController / main）とストア（MapEditorStore）の双方から参照されるため、
 * 両者の循環依存を避けて独立したモジュールに置く
 */
export const OBJECT_KIND_META: Record<MapObjectKind, { label: string; color: string }> = {
  pickup_weapon: { label: '武器アイテム', color: '#ef4444' },
  pickup_health: { label: '回復アイテム', color: '#22c55e' },
  pickup_armor: { label: 'アーマー', color: '#38bdf8' },
  pickup_powerup: { label: '特殊パワーアップ', color: '#a855f7' },
  lamp: { label: '街灯', color: '#facc15' },
  vending: { label: '自販機', color: '#0ea5e9' },
  paint_shop: { label: '塗装修理ショップ', color: '#eab308' },
  crusher: { label: 'カークラッシャー', color: '#dc2626' },
  subway_entrance: { label: '地下鉄の出入口', color: '#2563eb' },
  vehicle: { label: '車両（テスト配置）', color: '#f97316' },
};
