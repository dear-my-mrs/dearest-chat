import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns } from './helpers.mjs';

// 음원과 유튜브는 가짜로 막고, 화면 효과와 설정이 원본처럼 도는지만 본다. 실제로 소리가 나는지는 확인하지 않는다.
async function start(page, { scene = '평범한 하루였다.', ...opts } = {}) {
  const outside = [];
  await page.route(/pixabay\.com|youtube\.com/, (r) => { outside.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'text/html', body: '' }); });
  const api = await openApp(page, { turns: makeTurns(6, { ai: (i) => (i === 6 ? scene : `${i}번째 장면이다.`) }), ...opts });
  await enterRoom(page);
  await page.waitForFunction(() => window.DearestAmbient && document.getElementById('cawf-root'));
  return { api, outside };
}
const look = (page) => page.evaluate(() => { const r = document.getElementById('cawf-root'); return { time: r.dataset.timeEffect, effect: r.dataset.effect, shown: r.getAttribute('data-cawf-visible') }; });

test('답변의 시각과 날씨를 읽어 배경과 효과를 바꾸고, 새 답변에 맞춰 다시 바꾼다', async ({ page }) => {
  const { api, outside } = await start(page, { scene: '```\nINFO 2027.01.02 PM 11:20 | 부두\n```\n창밖에 함박눈이 펑펑 쏟아졌다.' });
  await expect.poll(() => look(page)).toEqual({ time: 'night', effect: 'snow', shown: 'true' });
  await api.set({ reply: '```\nINFO 2027.01.03 AM 8:10 | 정원\n```\n장대비가 쏟아지고 빗방울이 창을 때렸다.' });
  await send(page, '아침이 됐다.');
  await idle(page);
  await expect.poll(() => look(page)).toEqual({ time: 'morning', effect: 'rain', shown: 'true' });
  expect(outside).toEqual([]); // 소리와 음악을 켜지 않았으면 바깥에 접속하지 않는다
});

test('효과는 글 뒤에 깔리고 조작을 막지 않으며, 방을 나가면 사라진다', async ({ page }) => {
  await start(page, { scene: '장대비가 쏟아졌다.' });
  await expect.poll(async () => (await look(page)).effect).toBe('rain');
  const hit = await page.evaluate(() => { const c = document.querySelector('.chat-center').getBoundingClientRect(); return !document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2).closest('#cawf-root'); });
  expect(hit).toBe(true);
  await page.goBack();
  await expect(page.locator('#viewChatRoom')).toBeHidden();
  await expect.poll(async () => (await look(page)).shown).toBe('false');
  await expect(page.locator('#cawf-floating-button')).toBeHidden();
});

test('메시지 검색 옆 버튼으로 열고, 뒤로 가기는 설정 창만 닫는다', async ({ page }) => {
  await start(page);
  await page.locator('#cawf-floating-button').click();
  const panel = page.locator('#cawf-panel');
  await expect(panel).toBeVisible();
  expect(await page.evaluate(() => document.getElementById('cawf-floating-button').nextElementSibling.id)).toBe('btnToggleRoomSearch');
  await expect(panel.locator('[data-cawf-tab]')).toHaveCount(6);
  await page.goBack();
  await expect(panel).toBeHidden();
  await expect(page.locator('#viewChatRoom')).toBeVisible();
});

test('방 음악은 켤 때만 나오고, 주소는 그 방에만 저장된다', async ({ page }) => {
  const { outside } = await start(page);
  await page.locator('#cawf-floating-button').click();
  const panel = page.locator('#cawf-panel');
  await panel.locator('[data-cawf-tab="bgm"]').click();
  expect(outside).toEqual([]);
  await panel.locator('[data-cawf-toggle="bgmEnabled"]').click();
  await panel.locator('[data-cawf-room-bgm="custom"]').click();
  await panel.locator('[data-cawf-room-bgm-url]').fill('https://www.youtube.com/watch?v=VLxcY6dqXeU');
  await panel.locator('[data-cawf-room-bgm-apply]').click();
  await expect.poll(() => outside.some((u) => u.includes('/embed/VLxcY6dqXeU'))).toBe(true);
  expect(await page.evaluate(() => JSON.parse(localStorage.cawf_room_audio_v1).rooms.room1.bgmMode)).toBe('custom');
});

test('예전 화면에서 고른 효과와 빗소리를 이어받는다', async ({ page }) => {
  await start(page, { prefs: { weatherEffect: 'petals', ambientSound: 'rain' } });
  await expect.poll(async () => (await look(page)).effect).toBe('sakura');
  await page.locator('#cawf-floating-button').click();
  await expect(page.locator('#cawf-panel [data-cawf-room-sfx="rain"]')).toHaveAttribute('aria-pressed', 'true');
});
