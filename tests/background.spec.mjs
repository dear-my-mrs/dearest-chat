// 답변을 받는 중에 폰이 잠들거나 앱이 닫혀도, 구글 스크립트가 받아 둔 답변을 가져오는지 확인한다.
import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, storedRoom, makeTurns, ready } from './helpers.mjs';

const FLEX = { activeModel: 'openrouter:google/gemini-4-carbon:flex' };
const room3 = (script) => ({ turns: makeTurns(3), prefs: FLEX, script });
const last = (room) => room.turns[room.turns.length - 1];
const calls = async (api) => (await api.log()).filter((x) => x.body.stream);
const visibility = (page, v) => page.evaluate((value) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
  document.dispatchEvent(new Event('visibilitychange'));
}, v);
const started = (api) => expect.poll(async () => (await calls(api)).length).toBe(1);

test('반값 답변을 받는 중에 다른 앱을 보고 와도 답변이 오고, 요청은 한 번뿐이다', async ({ page }) => {
  const api = await openApp(page, room3('new'));
  await enterRoom(page);
  await api.set({ delay: 250 });
  await send(page, '안녕');
  await started(api);
  await visibility(page, 'hidden');
  await page.evaluate(() => window.__cutScript());
  await visibility(page, 'visible');
  await idle(page);
  const t = last(await storedRoom(page));
  expect(t.replies).toHaveLength(1);
  expect(t.replies[0].content).toContain('비가 오네');
  expect(t.replies[0].relayJob).toBeUndefined();
  expect(t.replies[0].usage.costUsd).toBe(0.001);
  expect(t.failure).toBeFalsy();
  const sent = await calls(api);
  expect(sent).toHaveLength(1);
  expect([sent[0].body.model, sent[0].body.service_tier]).toEqual(['google/gemini-4-carbon', 'flex']);
});

test('받는 중에 앱이 닫혀도 대화방에 다시 들어오면 답변이 뜨고, 새로 결제되지 않는다', async ({ page }) => {
  const api = await openApp(page, room3('new'));
  await enterRoom(page);
  await api.set({ delay: 250 });
  await send(page, '안녕');
  await started(api);
  await page.reload();
  await ready(page);
  await enterRoom(page);
  await expect(page.locator('#chatMessages')).toContainText('비가 오네', { timeout: 15000 });
  await idle(page);
  const room = await storedRoom(page);
  expect(last(room).user.content).toBe('안녕');
  expect(last(room).replies).toHaveLength(1);
  expect(last(room).failure).toBeFalsy();
  expect(await calls(api)).toHaveLength(1);
});

test('받아 둔 답변이 없으면 저절로 다시 결제하지 않고 알린다', async ({ page }) => {
  const turns = makeTurns(3);
  turns.push({ id: 'tx', prologue: false, user: { content: '안녕', createdAt: 1 }, activeIdx: 0, replies: [{ id: 'rx', content: '', pending: true, relayJob: 'aaaaaaaa-bbbb-cccc-dddd', createdAt: 1, illustrations: [] }] });
  const api = await openApp(page, { turns, prefs: FLEX, script: 'new' });
  await enterRoom(page);
  await expect(page.locator('.gen-fail-title')).toHaveText('받아 둔 답변을 찾지 못했어요.');
  expect(await calls(api)).toHaveLength(0);
  await page.locator('[data-retry-turn]').click();
  await expect(page.locator('#chatMessages')).toContainText('비가 오네');
  expect(await calls(api)).toHaveLength(1);
});

test('긴 답변과 이모지가 깨지지 않고, 같은 번호로 두 번 보내도 요청은 한 번이다', async ({ page }) => {
  const api = await openApp(page, room3('new'));
  await api.set({ reply: '빗소리가 들렸다🌧️. '.repeat(120).trim(), delay: 1 });
  const [same, text] = await page.evaluate(async () => {
    const S = window.DearestStorage;
    const jobId = crypto.randomUUID();
    const body = JSON.stringify({ stream: true, messages: [] });
    const a = await S.relayChatRequest({ jobId, apiKey: 'k', body });
    const b = await S.relayChatRequest({ jobId, apiKey: 'k', body });
    const c = await S.relayChatRequest({ jobId, resumeOnly: true });
    return [a.text === b.text && b.text === c.text, c.text];
  });
  expect(same).toBe(true);
  const joined = text.split('\n').filter((l) => l.startsWith('data: {')).map((l) => JSON.parse(l.slice(6)).choices[0].delta.content || '').join('');
  expect(joined).toBe('빗소리가 들렸다🌧️. '.repeat(120).trim());
  expect(await calls(api)).toHaveLength(1);
});

test('자리가 없을 때의 안내는 그대로 나온다', async ({ page }) => {
  const api = await openApp(page, room3('new'));
  await enterRoom(page);
  await api.set({ mode: 'http503' });
  await send(page, '안녕');
  await idle(page);
  await expect(page.locator('.gen-fail-title')).toHaveText('반값 등급에 지금 자리가 없어요.');
});

test('스크립트가 예전 버전이면 지금처럼 직접 받는다', async ({ page }) => {
  const api = await openApp(page, room3('old'));
  await enterRoom(page);
  await send(page, '안녕');
  await idle(page);
  expect(last(await storedRoom(page)).replies[0].content).toContain('비가 오네');
  expect(await calls(api)).toHaveLength(1);
  expect(await page.evaluate(() => window.__scriptLog.filter((a) => /chatRelay/.test(a)))).toEqual([]);
});

test('생성을 멈추면 멈춘 채로 있고 다시 불러오지 않는다', async ({ page }) => {
  const api = await openApp(page, room3('new'));
  await enterRoom(page);
  await api.set({ delay: 250 });
  await send(page, '안녕');
  await started(api);
  await page.locator('#btnSendChat').click();
  await idle(page);
  const t = last(await storedRoom(page));
  expect(t.failure.kind).toBe('aborted');
  expect(t.failure.relayJob).toBeUndefined();
  await visibility(page, 'visible');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => Boolean(window.__dearestPainterBridge.state.busyAbort))).toBe(false);
  expect(await calls(api)).toHaveLength(1);
});
