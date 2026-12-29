/**
 * 処理名: 単一選択ボタン群の配線
 *
 * 処理概要:
 * data 属性を持つボタン群で、押したボタンだけを active にして値を通知する
 *
 * 実装理由:
 * エッジ種別・タイルモード・ロール・ブラシ形状・オブジェクト種別のボタン群で同じ配線を繰り返さないため
 * @param attr 対象の data 属性名（例: data-tile-mode）
 * @param onSelect 押されたボタンの data 属性値を受け取る処理
 */
export function bindExclusiveButtons(attr: string, onSelect: (value: string) => void): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[${attr}]`);
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      onSelect(btn.getAttribute(attr) ?? '');
    });
  });
}

/**
 * 処理名: 〇〇配置ボタンとサブメニューの配線
 *
 * 処理概要:
 * 配置ボタンを押すとそのボタンの下にサブメニューを開き（同じボタンをもう一度押すと閉じる）、項目を選ぶと配置対象と項目を通知して閉じる
 *
 * 実装理由:
 * グラフ層（線種 × 描画方式）とタイル層（区画役割 × 描画方式）で同じ操作体系を共有するため
 * 項目の `data-only-for` は、その配置対象のときだけ表示する。`data-place-as` は、通知する配置対象を置き換える
 * @param placeAttr 配置ボタンの data 属性名（値が配置対象）
 * @param menu サブメニュー要素
 * @param itemAttr サブメニュー項目の data 属性名（値が描画方式）
 * @param onChoose 選んだ配置対象と描画方式を受け取る処理
 * @returns サブメニューを閉じる関数
 */
export function bindPlaceMenu(
  placeAttr: string,
  menu: HTMLElement,
  itemAttr: string,
  onChoose: (place: string, item: string) => void,
): () => void {
  let current = '';
  /** サブメニューを閉じる */
  const close = () => {
    menu.classList.remove('open');
  };
  // 配置ボタンは後から作り直されることがある（バイオームのボタンなど）ので、画面全体のクリックで受けて押されたボタンを探す
  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest(`[${placeAttr}]`) : null;
    if (!btn) {
      close();
      return;
    }
    const place = btn.getAttribute(placeAttr) ?? '';
    const open = !(menu.classList.contains('open') && current === place);
    current = place;
    for (const item of menu.querySelectorAll<HTMLElement>('[data-only-for]')) {
      item.style.display = item.dataset.onlyFor === place ? '' : 'none';
    }
    btn.parentElement?.appendChild(menu);
    menu.classList.toggle('open', open);
  });
  menu.querySelectorAll<HTMLButtonElement>(`[${itemAttr}]`).forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      close();
      onChoose(btn.dataset.placeAs ?? current, btn.getAttribute(itemAttr) ?? '');
    });
  });
  return close;
}
