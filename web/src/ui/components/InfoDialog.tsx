import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useModalDialog } from '../motion';

interface InfoDialogProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
}

/**
 * 說明用對話框：點空白處（backdrop）或按 Esc 收回。
 * 內容包一層 .panel，靠 e.target === dialog 判斷點到的是不是 backdrop。
 */
export function InfoDialog({ title, subtitle, children, onClose }: InfoDialogProps) {
  const { ref, closeThen } = useModalDialog();
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // showModal() 預設把焦點放在第一個可聚焦元素；疫苗說明框的第一個是日期欄，
    // iOS 一聚焦就跳出日期選擇器。用 autofocus 指定焦點落在面板本身（tabIndex=-1，不進 Tab 順序）。
    // React 的 autoFocus 不會輸出 HTML 屬性，所以直接設 attribute，
    // 而且要用 layout effect，趕在 useModalDialog 的 showModal() 之前。
    panelRef.current?.setAttribute('autofocus', '');
  }, []);

  return (
    <dialog
      ref={ref}
      className="info-dialog"
      aria-labelledby="info-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        closeThen(onClose);
      }}
      onClick={(e) => {
        if (e.target === ref.current) closeThen(onClose);
      }}
    >
      <div className="panel" ref={panelRef} tabIndex={-1}>
        <p className="title" id="info-dialog-title">{title}</p>
        {subtitle && <p className="subtitle">{subtitle}</p>}
        <div className="body">{children}</div>
        <button className="btn" type="button" onClick={() => closeThen(onClose)}>關閉</button>
      </div>
    </dialog>
  );
}
