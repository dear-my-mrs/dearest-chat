import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, distanceFromBottom } from './helpers.mjs';

// 답변을 읽는 동안 화면이 저절로 움직이지 않는지 본다. 사파리는 내용이 바뀔 때 스크롤 위치를 스스로 지켜 주지 않는다.
const IMG = 'https://img.example.test/';
const LONG = Array.from({ length: 40 }, (_, i) => `${i + 1}번째 문단이다. 그는 창가에 서서 오래도록 비를 바라보았다.`).join('\n\n');
const serveImages = (page, wait = 0) =>
  page.route(`${IMG}**`, async (r) => {
    if (wait) await new Promise((s) => setTimeout(s, wait));
    await r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"/>' });
  });
const scrollTop = (page) => page.evaluate(() => document.getElementById('chatScrollArea').scrollTop);
// 화면 맨 위 기준으로 글자가 보이는 높이
const yOf = (page, text) =>
  page.evaluate((t) => {
    const p = [...document.querySelectorAll('#chatMessages .ai-md-slot p')].find((x) => x.textContent.startsWith(t));
    return p ? Math.round(p.getBoundingClientRect().top - document.getElementById('chatScrollArea').getBoundingClientRect().top) : null;
  }, text);
const scrollToText = (page, text) =>
  page.evaluate(async (t) => {
    const s = document.getElementById('chatScrollArea');
    const p = [...document.querySelectorAll('#chatMessages .ai-md-slot p')].find((x) => x.textContent.startsWith(t));
    s.scrollTop += p.getBoundingClientRect().top - s.getBoundingClientRect().top - 60;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, text);

for (const way of ['한 번에', '조금씩']) {
  test(`긴 답변이 ${way} 와도 답변 첫머리에서 멈추고 끝으로 내려가지 않는다`, async ({ page }) => {
    const once = way === '한 번에';
    const api = await openApp(page, { turns: makeTurns(12), script: once ? 'new' : '', prefs: once ? { activeModel: 'openrouter:google/gemini-4-carbon:flex' } : {} });
    await enterRoom(page);
    await api.set({ reply: LONG, delay: once ? 5 : 30 });
    await send(page, '길게 써 줘');
    await idle(page);
    await page.waitForTimeout(300);
    const y = await yOf(page, '1번째 문단');
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThan(160);
    expect(await distanceFromBottom(page)).toBeGreaterThan(200);
    await expect(page.locator('#btnScrollBottom')).toBeVisible();
    await page.locator('#btnScrollBottom').click();
    await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(2);
  });
}

test('생성 중에 맨 아래까지 내려서 읽어도 글이 밀려 올라가지 않는다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(12) });
  await enterRoom(page);
  await api.set({ reply: LONG, delay: 60 });
  await send(page, '길게 써 줘');
  await expect.poll(() => distanceFromBottom(page)).toBeGreaterThan(80);
  await page.evaluate(() => { const s = document.getElementById('chatScrollArea'); s.scrollTop = s.scrollHeight; });
  await page.waitForTimeout(60);
  const at = await scrollTop(page);
  await page.waitForTimeout(600);
  expect(Math.abs((await scrollTop(page)) - at)).toBeLessThanOrEqual(2);
  await idle(page);
  await page.waitForTimeout(300);
  expect(Math.abs((await scrollTop(page)) - at)).toBeLessThanOrEqual(50);
});

test('생성 중인 답변의 이미지는 새로 만들지 않고 높이도 줄지 않는다', async ({ page }) => {
  await serveImages(page);
  const api = await openApp(page, { turns: makeTurns(3) });
  await enterRoom(page);
  await api.set({ reply: `첫 문단이다.\n\n![장면](${IMG}live.png)\n\n${LONG}`, delay: 40 });
  await send(page, '장면을 보여 줘');
  await page.waitForFunction(() => { const im = document.querySelector('#aiTurnCard_4 .cm-illust img'); return im?.complete && im.naturalHeight > 0 && im.clientHeight > 50; });
  await page.evaluate(() => {
    const first = document.querySelector('#aiTurnCard_4 .cm-illust img');
    window.__seen = { swaps: 0, min: first.clientHeight };
    let last = first;
    const tick = () => {
      const im = document.querySelector('#aiTurnCard_4 .cm-illust img');
      if (im !== last) { window.__seen.swaps++; last = im; }
      window.__seen.min = Math.min(window.__seen.min, im?.clientHeight || 0);
      window.__raf = requestAnimationFrame(tick);
    };
    tick();
  });
  const full = await page.evaluate(() => window.__seen.min);
  await idle(page);
  await page.waitForTimeout(300);
  const seen = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__seen; });
  expect(seen.min).toBeGreaterThanOrEqual(full - 1);
  expect(seen.swaps).toBe(0);
});

test('지난 대화를 읽는 중에 답변이 끝나도 읽던 줄이 그대로다', async ({ page }) => {
  await serveImages(page);
  const turns = makeTurns(14, { ai: (i) => `시작 ${i}이다.\n\n![장면](${IMG}old-${i}.png)\n\n읽는 줄 ${i}이다.\n\n끝 ${i}이다.` });
  const api = await openApp(page, { turns });
  await enterRoom(page);
  await api.set({ reply: LONG, delay: 40 });
  await send(page, '이어서 써 줘');
  await scrollToText(page, '읽는 줄 9');
  await page.waitForTimeout(500);
  await scrollToText(page, '읽는 줄 9');
  const y = await yOf(page, '읽는 줄 9');
  await page.evaluate(() => {
    window.__y = [];
    const s = document.getElementById('chatScrollArea');
    const tick = () => {
      const p = [...document.querySelectorAll('#chatMessages .ai-md-slot p')].find((x) => x.textContent.startsWith('읽는 줄 9'));
      window.__y.push(p ? Math.round(p.getBoundingClientRect().top - s.getBoundingClientRect().top) : -9999);
      window.__raf = requestAnimationFrame(tick);
    };
    tick();
  });
  await idle(page);
  await page.waitForTimeout(400);
  const moved = await page.evaluate((y0) => { cancelAnimationFrame(window.__raf); return Math.max(...window.__y.map((v) => Math.abs(v - y0))); }, y);
  expect(moved).toBeLessThanOrEqual(4);
});

test('위쪽 이미지가 늦게 떠도 읽던 줄이 밀리지 않는다', async ({ page }) => {
  await serveImages(page, 900);
  const turns = makeTurns(8, { ai: (i) => `시작 ${i}이다.\n\n![장면](${IMG}late-${i}.png)\n\n읽는 줄 ${i}이다.\n\n${LONG.slice(0, 900)}` });
  await openApp(page, { turns });
  await enterRoom(page);
  await scrollToText(page, '읽는 줄 5');
  const y = await yOf(page, '읽는 줄 5');
  await page.waitForFunction(() => { const im = document.querySelector('#aiTurnCard_5 .cm-illust img'); return im?.complete && im.clientHeight > 50; });
  await page.waitForTimeout(300);
  expect(Math.abs((await yOf(page, '읽는 줄 5')) - y)).toBeLessThanOrEqual(4);
});

test('답변을 새로 받는 동안 앞 답변의 AI 삽화가 사라졌다 나타나지 않는다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(3) });
  await enterRoom(page);
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    const row = document.querySelector('#aiTurnCard_3');
    const md = row.querySelector('.crack-md');
    const fig = document.createElement('div');
    fig.className = 'kp-figure';
    fig.style.height = '300px';
    md.insertBefore(fig, md.children[1]);
    window.__fig = fig;
    window.__gone = 0;
    const tick = () => { if (!fig.isConnected) window.__gone++; window.__raf = requestAnimationFrame(tick); };
    // 삽화 기록이 없는 시험이라 페인터가 지우지 못하게 한다
    window.__rm = fig.remove;
    fig.remove = () => { if (/scan/.test(new Error().stack)) return; window.__rm.call(fig); };
    tick();
  });
  await api.set({ delay: 20 });
  await send(page, '안녕');
  await idle(page);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return { gone: window.__gone, home: window.__fig.closest('.msg-row')?.id, at: [...window.__fig.parentNode.children].indexOf(window.__fig) }; });
  expect(r).toEqual({ gone: 0, home: 'aiTurnCard_3', at: 1 });
});
