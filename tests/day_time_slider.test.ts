// @vitest-environment happy-dom
import fs from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDayClock } from '../src/domain/vfx/dayCycle';
import { mountDayTimeSlider } from '../src/map/DayTimeSlider';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('時刻の表示（visual_update_daytime_tokyo_spec §10.7）', () => {
  it('時:分（分は 2 桁）', () => {
    expect(formatDayClock(0)).toBe('0:00');
    expect(formatDayClock(6.5)).toBe('6:30');
    expect(formatDayClock(21)).toBe('21:00');
    expect(formatDayClock(23 + 59 / 60)).toBe('23:59');
    expect(formatDayClock(9 + 5 / 60)).toBe('9:05');
  });
});

describe('3D 簡易プレビューの時刻スライダー（§10.7）', () => {
  it('0〜1439 分の 1 分刻み。既定は昼固定で、動かすと時刻 [時] を、昼固定ボタンで null を渡す', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const onChange = vi.fn();
    const ui = mountDayTimeSlider(host, onChange);
    expect(host.contains(ui.element)).toBe(true);
    const input = ui.element.querySelector('input[type="range"]') as HTMLInputElement;
    const label = ui.element.querySelector('.day-time-label') as HTMLElement;
    const fixed = ui.element.querySelector('button') as HTMLButtonElement;
    expect(input.min).toBe('0');
    expect(input.max).toBe('1439');
    expect(input.step).toBe('1');
    expect(label.textContent).toBe('昼固定');
    expect(fixed.textContent).toBe('昼固定');

    input.value = '1110';
    input.dispatchEvent(new Event('input'));
    expect(onChange).toHaveBeenLastCalledWith(18.5);
    expect(label.textContent).toBe('18:30');

    fixed.click();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(label.textContent).toBe('昼固定');
  });

  it('スライダー上の操作はプレビューの視点ドラッグへ伝えない', () => {
    const host = document.createElement('div');
    const onHostDown = vi.fn();
    host.addEventListener('mousedown', onHostDown);
    const ui = mountDayTimeSlider(host, () => {});
    ui.element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(onHostDown).not.toHaveBeenCalled();
  });

  it('エディタの 3D 簡易プレビューに置き、ゲーム本体と同じ反映を使う', () => {
    const editor = fs.readFileSync('src/editor/main.ts', 'utf8');
    expect(editor).toContain('mountDayTimeSlider(container3d');
    expect(editor).toContain('computeDayLook(');
    expect(editor).toContain('applyDayLookToScene(');
    expect(editor).toContain('applyDayLookToShared(');
    expect(editor).toContain('postFx3d?.setDayBlend(');
  });
});
