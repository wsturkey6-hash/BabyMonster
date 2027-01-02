import { useEffect, useRef } from 'react';

// 動畫共用工具。原則：資料先寫入、動畫後播；使用者開了「減少動態效果」就直接到結果。
// 進場、圖示等固定動畫寫在 styles.css；這裡只放需要量尺寸或要等退場的部分。

export const SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
/** 與 styles.css 的 dialog-out／sheet-out 時間一致。 */
const DIALOG_OUT_MS = 150;

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** 可以「壓扁彈回」的按鈕；分頁列有自己的圖示動畫，不在這裡。 */
const SQUISHY =
  '.btn, .seg button, .stool-cell, .vaccine-chip, .food-pick, button.food-cell, .food-month-nav button, .overdue-items button';

/**
 * 黏土按鈕：放開時抖兩下彈回。用一個 document 監聽處理所有按鈕，新頁面不必另外接。
 * 最後一格刻意不寫，讓瀏覽器補上元素自己的 transform（選取中的大便色塊是放大的）。
 */
export function startSquish(): () => void {
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(SQUISHY);
    if (!el || prefersReducedMotion()) return;
    const k = el.offsetWidth > 200 ? 0.35 : 1; // 寬按鈕橫向變形小一點，才不會撐出卡片
    const s = (x: number, y: number) => `scale(${1 + x * k}, ${y})`;
    el.animate?.(
      [
        { transform: s(0.05, 0.86), offset: 0 },
        { transform: s(-0.06, 1.1), offset: 0.3 },
        { transform: s(0.04, 0.95), offset: 0.55 },
        { transform: s(-0.01, 1.02), offset: 0.78 },
      ],
      { duration: 520, easing: 'ease-out' },
    );
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}

/** 新的一列：推開位置，內容彈出來。 */
export function enterRow(el: HTMLElement): void {
  if (prefersReducedMotion() || !el.animate) return;
  el.style.overflow = 'hidden';
  const a = el.animate(
    [{ height: '0px', paddingBlock: '0px', opacity: 0 }, { height: `${el.offsetHeight}px`, opacity: 1 }],
    { duration: 300, easing: 'ease-out' },
  );
  a.onfinish = a.oncancel = () => { el.style.overflow = ''; };
  el.querySelector('.chips')?.animate([{ transform: 'scale(0.5)' }, { transform: 'none' }], { duration: 480, easing: SPRING });
}

/** 刪掉的一列：壓扁後收合。播完呼叫 done；分頁在背景時動畫不會走，所以另外有計時器保底。 */
export function leaveRow(el: HTMLElement | null, done: () => void): () => void {
  if (!el?.animate || prefersReducedMotion()) {
    done();
    return () => {};
  }
  el.style.overflow = 'hidden';
  const a = el.animate(
    [
      { height: `${el.offsetHeight}px`, transform: 'none', opacity: 1 },
      { height: `${el.offsetHeight}px`, transform: 'scale(1.03, 0.6)', opacity: 0, offset: 0.45 },
      { height: '0px', paddingBlock: '0px', transform: 'scale(1.03, 0.6)', opacity: 0 },
    ],
    { duration: 370, easing: 'ease-in-out', fill: 'forwards' },
  );
  const timer = setTimeout(done, 380);
  return () => {
    clearTimeout(timer);
    a.cancel();
    el.style.overflow = '';
  };
}

/**
 * <dialog> 的開與關：掛載時 showModal()，關閉時先播退場再執行動作（動作通常會讓它卸載）。
 * 退場期間再按一次不會重複執行。
 */
export function useModalDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  function closeThen(action: () => void) {
    if (closing.current) return;
    closing.current = true;
    if (prefersReducedMotion()) return action();
    ref.current?.classList.add('closing');
    setTimeout(action, DIALOG_OUT_MS);
  }

  return { ref, closeThen };
}
