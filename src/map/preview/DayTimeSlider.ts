import { formatDayClock } from '../../domain/vfx/dayCycle';

/**
 * 3D 簡易プレビューの時刻スライダー（visual_update_daytime_tokyo.md §10.7）
 *
 * 0:00〜23:59 を 1 分刻みで選び、時刻 [時] を渡す。「昼固定」ボタンで開始時間「なし」と同じ見え方（null）に戻す。
 */

/** 1 日の分数 */
const MINUTES_PER_DAY = 1440;
/** 昼固定の表示 */
const FIXED_LABEL = '昼固定';

/** 置いたスライダー */
export interface DayTimeSliderHandle {
  /** スライダー・時刻の表示・昼固定ボタンを入れた要素 */
  element: HTMLDivElement;
  /** スライダーと表示ラベルを指定時刻へ同期する（onChange は発火しない） */
  setHours: (hours: number | null) => void;
}

/**
 * 時刻スライダーを置く（プレビューの左上。右上はカメラモードの選択）
 * @param container 置き先（プレビューの入れ物）
 * @param onChange 時刻 [時]（昼固定は null）を受け取る
 * @returns 置いたスライダー
 */
export function mountDayTimeSlider(
  container: HTMLElement,
  onChange: (hours: number | null) => void,
): DayTimeSliderHandle {
  const element = document.createElement('div');
  element.className = 'day-time-slider';
  element.style.cssText =
    'position:absolute;top:12px;left:12px;z-index:21;display:flex;gap:6px;align-items:center;' +
    'padding:4px 8px;border-radius:6px;background:rgba(15,23,42,0.8);color:#e2e8f0;font-size:12px;';
  const title = document.createElement('span');
  title.textContent = '時刻';
  const input = document.createElement('input');
  input.type = 'range';
  input.min = '0';
  input.max = String(MINUTES_PER_DAY - 1);
  input.step = '1';
  input.value = '720';
  input.style.width = '180px';
  const label = document.createElement('span');
  label.className = 'day-time-label';
  label.style.minWidth = '3.5em';
  label.textContent = FIXED_LABEL;
  const fixed = document.createElement('button');
  fixed.type = 'button';
  fixed.textContent = FIXED_LABEL;
  element.append(title, input, label, fixed);
  // スライダー上の操作でプレビューの視点が動かないようにする
  element.addEventListener('mousedown', (e) => e.stopPropagation());
  element.addEventListener('wheel', (e) => e.stopPropagation());

  input.addEventListener('input', () => {
    const hours = Number(input.value) / 60;
    label.textContent = formatDayClock(hours);
    onChange(hours);
  });
  fixed.addEventListener('click', () => {
    input.value = '720';
    label.textContent = FIXED_LABEL;
    onChange(null);
  });
  container.appendChild(element);
  /**
   * スライダー位置と表示ラベルを指定時刻へ同期する
   * @param hours 時刻 [時]（null は昼固定）
   */
  const setHours = (hours: number | null): void => {
    if (hours === null) {
      input.value = '720';
      label.textContent = FIXED_LABEL;
      return;
    }
    const mins = Math.max(0, Math.min(MINUTES_PER_DAY - 1, Math.round(hours * 60)));
    input.value = String(mins);
    label.textContent = formatDayClock(hours);
  };
  return { element, setHours };
}
