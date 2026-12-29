import { describe, expect, it } from 'vitest';
import {
  GLYPH_ACTION_LABELS,
  renderGlyphActionHtml,
  renderGlyphBarHtml,
  renderTutorialDescriptionHtml,
  resolveGlyphInputDevice,
} from '../src/shared/ControllerGlyphs';

describe('ControllerGlyphs', () => {
  it('プリセットとデバイス状態から適切なグリフデバイス種別を判定する', () => {
    expect(resolveGlyphInputDevice('type1', false, false)).toBe('keyboard_type1');
    expect(resolveGlyphInputDevice('casual', false, false)).toBe('keyboard_casual');
    expect(resolveGlyphInputDevice('type1', true, false)).toBe('touch');
    expect(resolveGlyphInputDevice('casual', true, true)).toBe('gamepad');
  });

  it('各デバイス種別で SVG を含むグリフ HTML を描画する', () => {
    expect(renderGlyphActionHtml('jump', 'keyboard_type1')).toContain('Space');
    expect(renderGlyphActionHtml('attack', 'keyboard_casual')).toContain('左クリック');
    expect(renderGlyphActionHtml('enter_exit', 'gamepad')).toContain('>Y<');
    expect(renderGlyphActionHtml('enter_exit', 'touch')).toContain('乗降');
    expect(renderGlyphActionHtml('minimap', 'keyboard_type1')).toContain('左下マップ');
  });

  it('説明文中の {glyph:...} を展開しつつ HTML タグをエスケープする', () => {
    const html = renderTutorialDescriptionHtml('<script>x</script>{glyph:move} と {glyph:jump}', 'gamepad');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('data-glyph="move"');
    expect(html).toContain('data-glyph="jump"');
  });

  it('グリフバーにアクションごとのラベルと SVG を出力する', () => {
    const html = renderGlyphBarHtml(['move', 'attack'], 'keyboard_type1');
    expect(html).toContain(GLYPH_ACTION_LABELS.move);
    expect(html).toContain(GLYPH_ACTION_LABELS.attack);
    expect(html).toContain('ctrl-glyph-chip');
    expect(renderGlyphBarHtml([], 'keyboard_type1')).toBe('');
  });
});
