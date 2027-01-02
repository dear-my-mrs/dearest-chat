import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, bigRoom, storedPrefs, readStore } from './helpers.mjs';

const textOf = (body) => JSON.stringify(body.messages).replace(/\\n/g, '\n').replace(/\\"/g, '"');
const full = { rpMemorySelectionMode: 'all', rpSendAllMemory: true, rpMainBudgetChars: 50000 };
// 가장 오래된 카드와 마지막 관계는 5만 자 상한에 밀려 빠진다
const memory = () => {
  const m = bigRoom(40);
  m.summaryCards[3] = { id: 'c3', title: '등대의 열쇠', summary: `선장이 놋쇠 열쇠를 하린에게 맡겼다. ${'등대 계단은 길고 어두웠다. '.repeat(24)}`, enabled: true };
  m.relations[2] = { id: 'r2', from: '선장', to: '하린', relation: `빚을 진 사이라 부탁을 거절하지 못한다. ${'서로 말을 아낀다. '.repeat(50)}` };
  return m;
};
const isSelect = (r) => /우선순위 평가기/.test(textOf(r.body));
const chats = async (api) => (await api.log()).filter((r) => !isSelect(r));
const selects = async (api) => (await api.log()).filter(isSelect);
const candidatesOf = (r) => JSON.parse([r.body.messages.at(-1).content].flat().map((c) => c.text ?? c).join(''));

test('AI가 고르기: 상한에 밀려 빠진 기억을 AI가 고르고 다음 요청에 담는다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(40), room: { rpMemory: memory() }, prefs: { ...full, rpRecallMode: 'both', rphTuning: { mode: 'off' } } });
  await enterRoom(page);
  await send(page, '창가에 앉았다.');
  await idle(page);
  await expect.poll(async () => (await selects(api)).length).toBe(1);
  const first = candidatesOf((await selects(api))[0]);
  const key = first.candidates.find((c) => c[2].includes('놋쇠 열쇠'));
  const rel = first.candidates.find((c) => c[2].includes('빚을 진 사이'));
  expect(key, '빠진 카드가 후보에 있다').toBeTruthy();
  expect(rel, '빠진 관계가 후보에 있다').toBeTruthy();
  // 이미 보낸 기억은 다시 묻지 않는다
  const sent = textOf((await chats(api))[0].body);
  const base = sent.split('<long_term_memory_cards>')[1].split('</long_term_memory_cards>')[0];
  const again = first.candidates.filter((c) => c[1] === 'card' && base.includes(c[2].slice(0, 30)));
  expect(again).toEqual([]);
  expect(sent).not.toContain('놋쇠 열쇠');

  await api.set({ summaryReply: JSON.stringify({ scores: [[key[0], 95], [rel[0], 90]] }) });
  await send(page, '차를 마셨다.');
  await idle(page);
  await expect.poll(async () => (await selects(api)).length).toBe(2);
  // 장면만 바뀌고 후보 목록의 앞부분은 그대로라 캐시를 다시 쓸 수 있다
  const heads = (await selects(api)).map((r) => r.body.messages.at(-1).content[0]);
  expect(heads[1]).toEqual(heads[0]);
  expect(heads[0].cache_control).toEqual({ type: 'ephemeral' });
  expect(heads[0].text.length).toBeLessThan(52000);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('dearest-recall-scores-v1')?.split('95').length || 0)).toBeGreaterThan(1);

  await send(page, '문을 닫았다.');
  await idle(page);
  const third = textOf((await chats(api))[2].body);
  expect(third).toContain('놋쇠 열쇠');
  expect(third).toContain('빚을 진 사이');
  // 앞쪽 묶음은 그대로라 채팅 모델의 캐시가 유지되고, 전체 양도 상한을 지킨다
  expect(third).toContain(base);
  expect(third.length).toBeLessThan(50000 + 6000);
});

test('AI가 고르기: 기본값에서는 요청이 없고, 켜도 기억이 다 들어가면 부르지 않는다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(40), room: { rpMemory: memory() }, prefs: full });
  await enterRoom(page);
  await send(page, '창가에 앉았다.');
  await idle(page);
  await page.evaluate(() => {
    const st = window.__dearestPainterBridge.state;
    st.prefs.rpRecallMode = 'both';
    const m = st.rooms.find((r) => r.id === 'room1').rpMemory;
    Object.assign(m, { summaryCards: m.summaryCards.slice(0, 5), relations: [], actors: [], facts: [], eventLog: '', timeline: '' });
  });
  await send(page, '차를 마셨다.');
  await idle(page);
  await page.waitForTimeout(600);
  expect(await selects(api)).toHaveLength(0);
  expect(api.blocked.filter((u) => /embeddings/.test(u))).toHaveLength(0);
});

test('AI가 고르기: 실패하거나 엉뚱한 답이 와도 채팅은 그대로 이어진다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(40), room: { rpMemory: memory() }, prefs: { ...full, rpRecallMode: 'semantic' } });
  await enterRoom(page);
  for (const reply of ['골랐습니다', '{"scores":[[99999,90],["x",1],[0,500]]}']) {
    await api.set({ summaryReply: reply });
    const n = (await selects(api)).length;
    await send(page, '창가에 앉았다.');
    await idle(page);
    await expect.poll(async () => (await selects(api)).length).toBeGreaterThan(n);
  }
  await page.waitForTimeout(200);
  await send(page, '문을 닫았다.');
  await idle(page);
  expect(await chats(api)).toHaveLength(3);
  await expect(page.locator('#chatMessages')).not.toContainText('오류');
});

// 글의 주제만 방향으로 바꾸는 모의 임베딩. 낱말이 아니라 주제가 같으면 가깝다
async function mockEmbeddings(page) {
  const calls = [];
  await page.route(/openrouter\.ai\/api\/v1\/embeddings/, async (route) => {
    const body = route.request().postDataJSON();
    calls.push(body);
    const data = body.input.map((t, index) => {
      const v = Array.from({ length: 256 }, (_, d) => Math.sin((t.length + 3) * (d + 1) * 0.37) * 0.05);
      v[0] = 1;
      if (/반딧불|벌레 잡던/.test(t)) v[7] = 3;
      return { index, embedding: v };
    });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data, usage: { prompt_tokens: 100, cost: 0.00001 } }) });
  });
  return calls;
}

test('뜻으로 찾기: 낱말이 겹치지 않아도 예전 장면을 찾아 보낸다', async ({ page }) => {
  const turns = makeTurns(120, { ai: (i) => (i === 30 ? '반딧불이가 유리병 안에서 깜빡였다. 하린은 뚜껑을 열어 모두 놓아주었다. 둘은 오래 웃었다.' : `답변 ${i}번 문단이다. 둘은 부두를 따라 걸으며 그날의 짐을 정리했다.`) });
  const api = await openApp(page, { turns, room: { rpMemory: { summaryCards: [], relations: [] } }, prefs: { ...full, rpDeepRecall: true } });
  const calls = await mockEmbeddings(page);
  await enterRoom(page);
  await send(page, '창가에 앉았다.');
  await idle(page);
  await expect.poll(() => page.evaluate(() => new Promise((res) => {
    const q = indexedDB.open('dearest-recall', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('rooms');
    q.onsuccess = () => { const g = q.result.transaction('rooms').objectStore('rooms').get('room1'); g.onsuccess = () => { q.result.close(); res(g.result?.ids.length || 0); }; };
  })), { timeout: 15000 }).toBe(121);
  expect(calls[0].model).toBe('google/gemini-embedding-001');

  const before = calls.length;
  await send(page, '그때 벌레 잡던 거 생각나?');
  await idle(page);
  const sent = textOf((await api.log()).at(-1).body);
  expect(sent).toContain('[30턴]');
  expect(sent).toContain('유리병 안에서');
  // 다음부터는 새 글만 읽는다
  await expect.poll(() => calls.length).toBe(before + 2);
  expect(calls.slice(before).every((c) => c.input.length === 1)).toBe(true);

  // 예전 일을 꺼내는 말이 아니면 찾지 않는다
  await send(page, '창문을 닫았다.');
  await idle(page);
  expect(textOf((await api.log()).at(-1).body)).not.toContain('유리병 안에서');
});

test('뜻으로 찾기: 연결이 안 되면 기다리지 않고 보낸다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(60), prefs: { ...full, rpDeepRecall: true } });
  await page.route(/openrouter\.ai\/api\/v1\/embeddings/, (r) => r.fulfill({ status: 429, contentType: 'application/json', body: '{"error":{"message":"limit"}}' }));
  await enterRoom(page);
  for (const t of ['창가에 앉았다.', '그때 기억나?']) { await send(page, t); await idle(page); }
  expect(await api.log()).toHaveLength(2);
});

test('설정에서 두 기능을 켜고 끄면 저장된다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(60), prefs: full });
  await mockEmbeddings(page);
  await enterRoom(page);
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await page.locator('[data-rphtab="settings"]').first().dispatchEvent('click');
  await page.locator('[data-rph-setsub="send"]').first().dispatchEvent('click');
  const mode = page.locator('#rphSelRecallMode');
  await expect(mode).toHaveValue('local');
  await expect(page.locator('#rphDeepCost')).toContainText('원이 들어요');
  await mode.selectOption('both');
  await expect(page.locator('#rphSelRecallMode')).toHaveValue('both');
  await page.locator('#rphSetDeepRecall').check();
  await expect.poll(async () => { const p = await storedPrefs(page); return [p.rpRecallMode, p.rpDeepRecall]; }).toEqual(['both', true]);
  const box = await page.locator('#rphSelRecallMode').boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  if (process.env.SHOT) await page.screenshot({ path: `test-results/recall-${test.info().project.name}.png` });
});
