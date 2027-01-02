import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../motion';

const DURATION_MS = 650;

/** 數字從目前顯示的值跳到新值；沒有資料時直接顯示 format 給的占位文字。 */
export function CountUp({ value, format }: { value: number | null; format: (n: number | null) => string }) {
  const [shown, setShown] = useState(0);
  const current = useRef(0);
  const valid = value !== null;

  useEffect(() => {
    if (!valid) { current.current = 0; return; }
    const from = current.current;
    const apply = (n: number) => { current.current = n; setShown(n); };
    if (from === value || prefersReducedMotion()) return apply(value);
    const start = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const p = Math.min(1, Math.max(0, now - start) / DURATION_MS);
      apply(p === 1 ? value : from + (value - from) * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [value, valid]);

  if (!valid) return <>{format(value)}</>;
  // 跳動途中的小數位數跟最後的值一致，才不會一路閃小數
  const decimals = format(value).split('.')[1]?.length ?? 0;
  return <>{format(Number(shown.toFixed(decimals)))}</>;
}
