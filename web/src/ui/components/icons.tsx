// 統一的圓潤線條 icon（Lucide 風格路徑），搭配黏土風可愛主題。
// 帶 className 的部件有各自的小動作，動畫寫在 styles.css「圖示動畫」。
// 結構性 icon 一律用 SVG（不用 emoji），大小/顏色由 CSS currentColor 控制。

import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function PencilIcon() {
  return (
    <Icon>
      <g className="pencil">
        <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
        <path d="m15 5 4 4" />
      </g>
      <path className="pencil-line" pathLength="1" d="M10 22h11" />
    </Icon>
  );
}

export function ChartIcon() {
  return (
    <Icon>
      <path d="M3 3v18h18" />
      <path className="bar" d="M8 17v-3" />
      <path className="bar" d="M13 17V5" />
      <path className="bar" d="M18 17V9" />
    </Icon>
  );
}

export function SyringeIcon() {
  return (
    <Icon>
      <g className="plunger">
        <path d="m18 2 4 4" />
        <path d="m17 7 3-3" />
      </g>
      <path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5z" />
      <path d="m9 11 4 4" />
      <path d="m5 19-3 3" />
      <circle className="drop" cx="1.5" cy="22.5" r="1.3" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function SettingsIcon() {
  return (
    <Icon>
      <path className="gear" d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  );
}

export function BowlIcon() {
  return (
    <Icon>
      <path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z" />
      <path d="M7 21h10" />
      <path d="M19.5 12 22 6" />
      <path className="steam" d="M16.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.73 1.62" />
      <path className="steam" d="M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62" />
      <path className="steam" d="M6.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.74 1.62" />
    </Icon>
  );
}

export function CheckIcon() {
  return (
    <Icon>
      <path className="check" pathLength="1" d="M20 6 9 17l-5-5" />
    </Icon>
  );
}

export function AlertIcon() {
  return (
    <Icon>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

/** 自繪寶寶臉：圓臉 + 呆毛 + 腮紅，放在標題旁增加可愛感。 */
export function BabyFaceIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="13.5" r="8" />
      <path className="hair" d="M12 5.5q-.3-2.8 2.4-3.3" />
      <g className="eyes" fill="currentColor" stroke="none">
        <circle cx="9" cy="13" r="0.6" />
        <circle cx="15" cy="13" r="0.6" />
      </g>
      <path d="M10 16.4q2 1.4 4 0" />
      <circle cx="6.8" cy="15.4" r="0.9" fill="currentColor" stroke="none" opacity="0.35" />
      <circle cx="17.2" cy="15.4" r="0.9" fill="currentColor" stroke="none" opacity="0.35" />
    </svg>
  );
}
