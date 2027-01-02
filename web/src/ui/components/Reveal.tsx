import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { SPRING, prefersReducedMotion } from '../motion';

/** 條件欄位的展開與收合。收合期間沿用最後一次的內容，文字才不會在消失前先變掉。 */
export function Reveal({ show, children }: { show: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(show);
  const ref = useRef<HTMLDivElement>(null);
  const shownBefore = useRef(show);
  const lastChildren = useRef(children);
  if (show) lastChildren.current = children;
  if (show && !mounted) setMounted(true);

  useLayoutEffect(() => {
    if (shownBefore.current === show) return;
    shownBefore.current = show;
    const el = ref.current;
    if (!el?.animate || prefersReducedMotion()) {
      if (!show) setMounted(false);
      return;
    }
    const frames = [{ height: '0px', opacity: 0 }, { height: `${el.offsetHeight}px`, opacity: 1 }];
    el.style.overflow = 'hidden';
    const a = el.animate(show ? frames : frames.reverse(), {
      duration: show ? 280 : 160, easing: 'ease-out', fill: show ? 'none' : 'forwards',
    });
    if (show) el.firstElementChild?.animate([{ transform: 'scale(0.9)' }, { transform: 'none' }], { duration: 400, easing: SPRING });
    const timer = setTimeout(() => {
      el.style.overflow = '';
      if (!show) setMounted(false);
    }, show ? 280 : 170);
    return () => {
      clearTimeout(timer);
      a.cancel();
      el.style.overflow = '';
    };
  }, [show]);

  return mounted ? <div ref={ref} className="reveal">{lastChildren.current}</div> : null;
}
