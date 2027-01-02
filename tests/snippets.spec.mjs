import { test, expect } from '@playwright/test';
import { openApp, enterRoom, makeTurns, send, idle, storedRoom, storedPrefs } from './helpers.mjs';

const press = async (page, sel) => {
  await page.locator(sel).first().waitFor({ state: 'attached' });
  await page.evaluate((s) => document.querySelector(s).click(), sel);
};
const openWrite = async (page) => {
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await press(page, '[data-rphtab="write"]');
};
const leave = async (page) => {
  await page.reload();
  await enterRoom(page);
};
const lastBody = async (api) => JSON.stringify((await api.log()).at(-1).body.messages);

test('직접 쓴 (OOC: …) 줄은 말풍선에 안 보이고 AI에게는 간다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(2) });
  await enterRoom(page);
  await send(page, '손을 잡았다.\n(OOC: 천천히 이어 줘)');
  await idle(page);
  const bubble = page.locator('.msg-row.user .user-bubble').last();
  await expect(bubble).toHaveText('손을 잡았다.');
  expect((await storedRoom(page)).turns.at(-1).user.content).toBe('손을 잡았다.\n\n[//]: # (OOC: 천천히 이어 줘)');
  expect(await lastBody(api)).toContain('OOC: 천천히 이어 줘');
  // 다음 턴에도 대화 기록에 그대로 남아 앞부분이 바뀌지 않는다
  await send(page, '다음');
  await idle(page);
  expect(await lastBody(api)).toContain('OOC: 천천히 이어 줘');
});

test('자동 숨기기를 끄면 쓴 그대로 보낸다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(2) });
  await enterRoom(page);
  await openWrite(page);
  await press(page, '[data-rph-oocopt="rphAutoHideSend"]');
  await expect.poll(async () => (await storedPrefs(page)).rphAutoHideSend).toBe(false);
  await leave(page);
  await send(page, '(OOC: 그대로 보여 줘)');
  await idle(page);
  await expect(page.locator('.msg-row.user .user-bubble').last()).toHaveText('(OOC: 그대로 보여 줘)');
});

test('상용구를 붙이고 고치고 지우고 새로 만든다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(2), prefs: { oocChips: [{ id: 'sn_1', cat: '전개', label: '옛 이름', text: '옛 글' }, { id: 'usr_a', cat: '내 것', label: '내 문구', text: '내가 쓴 글' }] } });
  await enterRoom(page);
  await openWrite(page);
  await expect(page.locator('[data-snip-use]')).toHaveCount(12);
  await press(page, '[data-snip-use="usr_a"]');
  expect(await page.locator('#chatInput').inputValue()).toBe('[//]: # (OOC: 내가 쓴 글)');
  await leave(page);

  await openWrite(page);
  await press(page, '[data-rph-oocopt="rphHideOoc"]');
  await expect.poll(async () => (await storedPrefs(page)).rphHideOoc).toBe(false);
  await page.evaluate(() => { document.querySelector('#chatInput').value = ''; });
  await press(page, '[data-snip-use="usr_a"]');
  expect(await page.locator('#chatInput').inputValue()).toBe('(OOC: 내가 쓴 글)');
  await leave(page);

  await openWrite(page);
  await press(page, '[data-snip-edit="sn_2"]');
  await press(page, '#rphSnipDel');
  await expect(page.locator('[data-snip-use]')).toHaveCount(11);
  await press(page, '[data-snip-edit="usr_a"]');
  await page.locator('#rphSnipTitle').fill('새 이름');
  await press(page, '#rphSnipSave');
  await expect(page.locator('#rphSnipSheet')).toHaveCount(0);
  await press(page, '#rphSnipNew');
  await page.locator('#rphSnipTitle').fill('방금 만든 것');
  await page.locator('#rphSnipBody').fill('새 지시');
  await page.evaluate(() => { document.querySelector('#rphSnipHidden').checked = true; });
  await press(page, '#rphSnipSave');
  await expect(page.locator('[data-snip-use]')).toHaveCount(12);
  await leave(page);
  await openWrite(page);
  await expect(page.locator('[data-snip-use="sn_2"]')).toHaveCount(0);
  const list = (await storedPrefs(page)).rphSnippets;
  expect(list[0]).toMatchObject({ title: '방금 만든 것', body: '[//]: # (OOC: 새 지시)' });
  expect(list.find((x) => x.id === 'usr_a').title).toBe('새 이름');
});