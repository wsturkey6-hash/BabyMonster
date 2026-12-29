import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { getSyncStatus, runSync } from '../src/sync/autoSync';

afterEach(() => vi.unstubAllGlobals());

const html401 = () => new Response('<html>', { status: 401, headers: { 'content-type': 'text/html' } });

it('登入過期後背景重試期間維持 needsLogin（按鈕不消失），同步成功才解除', async () => {
  vi.stubGlobal('fetch', async () => html401());
  await runSync();
  expect(getSyncStatus().phase).toBe('needsLogin');

  const during: string[] = [];
  vi.stubGlobal('fetch', async () => {
    during.push(getSyncStatus().phase);
    return html401();
  });
  await runSync();
  expect(during).toEqual(['needsLogin']);

  vi.stubGlobal('fetch', async () => Response.json({ cursor: 0, changes: [] }));
  await runSync();
  expect(getSyncStatus().phase).toBe('idle');
});

it('Cloudflare 把 502 換成 HTML 錯誤頁時是伺服器連不上，不是登入過期', async () => {
  for (const code of [502, 504]) {
    vi.stubGlobal('fetch', async () => new Response('<html>', { status: code, headers: { 'content-type': 'text/html' } }));
    await runSync();
    expect(getSyncStatus().phase).toBe('serverDown');
  }
});
