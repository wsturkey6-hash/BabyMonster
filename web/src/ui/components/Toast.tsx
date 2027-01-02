import { useEffect, useRef, useState } from 'react';

/** 顯示一段時間後自動消失的訊息；連續顯示時，前一個計時器不會提早清掉新訊息。 */
export function useToast(ms: number) {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  function showToast(msg: string) {
    clearTimeout(timer.current);
    setToast(msg);
    timer.current = setTimeout(() => setToast(null), ms);
  }
  return [toast, showToast] as const;
}

export function Toast({ message }: { message: string | null }) {
  // message 變成 null 之後多留一下，播完退場才移除
  const [shown, setShown] = useState(message);
  if (message !== null && message !== shown) setShown(message);
  useEffect(() => {
    if (message !== null) return;
    const t = setTimeout(() => setShown(null), 180);
    return () => clearTimeout(t);
  }, [message]);

  // aria-live 區域常駐 DOM，訊息變動時螢幕閱讀器才會播報
  return (
    <div role="status" aria-live="polite">
      {shown && <div key={shown} className={'toast' + (message === null ? ' leaving' : '')}>{shown}</div>}
    </div>
  );
}
