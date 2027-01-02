import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, storedRoom, bigRoom } from './helpers.mjs';

const CARBON = { activeModel: 'openrouter:google/gemini-4-carbon', rpEnPackEnabled: false, _v534EnPackDefaultOn: true };
const isSummary = (b) => /JSON만 정확히/.test(JSON.stringify(b.messages[0]));
const flat = (b) => b.messages.map((m) => `${m.role}:${m.content}`).join('\u0001');
const chats = async (api) => (await api.log()).map((x) => x.body).filter((b) => !isSummary(b));
const sums = async (api) => (await api.log()).map((x) => x.body).filter(isSummary);
const common = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i / b.length; };
const AUTO = { rpAutoEnabled: true, rpAutoMemoryEveryTurns: 4, rpAutoObserveEveryTurns: 2 };
const talk = async (page, t) => { await send(page, t); await idle(page); };

test('카본: 이어지는 요청은 앞부분이 같고 같은 대화 번호로 보낸다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(41, { ai: (i) => `${i}번 장면이다. ${'비가 내렸다. '.repeat(120)}` }), prefs: CARBON, story: { mainPrompt: '설정이다. '.repeat(1500) }, room: { rpMemory: bigRoom(41, 20) } });
  await enterRoom(page);
  for (const t of ['첫 말.', '둘째 말.', '셋째 말.']) await talk(page, t);
  const b = await chats(api);
  expect(new Set(b.map((x) => x.session_id)).size).toBe(1);
  expect(b[0].session_id).toBeTruthy();
  expect(b[0].provider).toBeUndefined();
  expect(common(flat(b[0]), flat(b[1]))).toBeGreaterThan(0.8);
  expect(common(flat(b[1]), flat(b[2]))).toBeGreaterThan(0.8);
  const last = (await storedRoom(page)).turns.at(-1).replies[0];
  expect(last.usage.provider).toBe('Google AI Studio');
  expect(last.usage.cachedTokens).toBe(400);
});

test('카본: 같은 턴을 다시 만들면 요청이 완전히 같다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(40), prefs: CARBON, room: { rpMemory: bigRoom(40, 20) } });
  const same = await page.evaluate(() => {
    const s = window.__dearestPainterBridge.state;
    const go = () => JSON.stringify(window.DearestLlm.assemblePromptPayload({ story: s.stories[0], room: JSON.parse(JSON.stringify(s.rooms[0])), persona: s.personas[0], prefs: s.prefs, spec: { provKey: 'openrouter', model: 'google/gemini-4-carbon' }, extraUserText: '같은 말.' }));
    return go() === go();
  });
  expect(same).toBe(true);
});

test('가져온 방은 1턴부터 다시 정리하지 않고 새 턴만 정리한다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(200), prefs: { ...CARBON, ...AUTO }, room: { rpMemory: bigRoom(199) } });
  await api.set({ summaryReply: '{"newOrUpdatedCards":[{"title":"새 일","summary":"새로운 사건이 있었다."}]}' });
  await enterRoom(page);
  await talk(page, '안녕.');
  await expect.poll(async () => (await sums(api)).length).toBe(1);
  await page.waitForTimeout(400);
  const list = await sums(api);
  expect(list).toHaveLength(1);
  const p = list[0].messages.at(-1).content;
  expect(p).toContain('안녕.');
  expect(p).not.toContain('사용자 메시지 190');
  expect(p).not.toContain('사용자 메시지 150');
});

test('자동 정리가 많이 밀린 방도 한 번에 한 구간만 요청하고 이어서 정리한다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(120), prefs: { ...CARBON, ...AUTO }, room: { rpMemory: { summaryCards: [], relations: [] } } });
  await api.set({ summaryReply: '{"newOrUpdatedCards":[{"title":"새 일","summary":"새로운 사건이 있었다."}]}' });
  await enterRoom(page);
  await talk(page, '안녕.');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.lastMemorySummarizedTurn).toBe(20);
  expect(await sums(api)).toHaveLength(1);
  await talk(page, '다음.');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.lastMemorySummarizedTurn).toBe(40);
  expect(await sums(api)).toHaveLength(2);
});

test('자동 정리가 계속 실패해도 매 턴 다시 요청하지 않는다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(10), prefs: { ...CARBON, ...AUTO }, room: { rpMemory: { summaryCards: [], relations: [] } } });
  await api.set({ summaryReply: '잘린 응답 {"newOrUpdatedCards":[{"title":' });
  await enterRoom(page);
  for (let i = 0; i < 6; i++) { await talk(page, `말 ${i}`); await page.waitForTimeout(250); }
  const n = (await sums(api)).length;
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(3);
});

test('전체 전달은 정한 상한을 지키고, 정리한 뒤에도 앞쪽 기억을 그대로 둔다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(200), prefs: CARBON, room: { rpMemory: bigRoom(199) } });
  const r = await page.evaluate(() => {
    const room = window.__dearestPainterBridge.state.rooms[0];
    const go = (cap = 100000) => window.DearestRpHelper.buildApiMemoryCarriers(room, { userName: '하린' }, { splitMode: true, sendAll: true, maxChars: cap, currentInput: '안녕.' });
    const size = (c) => c.metrics.injectedMainChars + c.metrics.injectedSubChars;
    const a = go();
    // 정리 한 번: 카드 추가, 관계 하나 변경
    room.rpMemory.summaryCards.push({ id: 'new', title: '새 일', summary: '새카드내용이다.', enabled: true, sourceTurnEnd: 203 });
    room.rpMemory.relations[3] = { ...room.rpMemory.relations[3], relation: '바뀐관계다', updatedTurn: 203 };
    Object.assign(room.rpMemory, { lastSummarizedTurn: 203, lastMemorySummarizedTurn: 203, lastObserveSummarizedTurn: 203 });
    const b = go();
    // 카드 삭제는 바로 반영
    const gone = room.rpMemory.summaryCards.splice(200, 1)[0];
    const c = go();
    return { sizes: [size(a), size(b), size(c), size(go(30000))], same: a.baseBlock === b.baseBlock, stable: b.stableBlock, goneBefore: b.baseBlock.includes(gone.summary.slice(0, 8)), goneAfter: c.mainBlock.includes(gone.summary.slice(0, 8)), rel: a.baseBlock.includes('관계50번'), log: a.baseBlock.length };
  });
  expect(r.sizes[0]).toBeGreaterThan(80000);
  for (const n of r.sizes.slice(0, 3)) expect(n).toBeLessThanOrEqual(100000);
  expect(r.sizes[3]).toBeLessThanOrEqual(30000);
  expect(r.same).toBe(true);
  expect(r.stable).toContain('새카드내용이다.');
  expect(r.stable).toContain('바뀐관계다');
  expect(r.rel).toBe(true);
  expect(r.goneBefore).toBe(true);
  expect(r.goneAfter).toBe(false);
});

test('빠른 창은 저장량을 전송량처럼 보여 주지 않는다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(20), prefs: { ...CARBON, rpMainBudgetChars: 100000 }, room: { rpMemory: bigRoom(20) } });
  await enterRoom(page);
  const head = page.locator('#crsQuickPop .sq-head-t small');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /rp.?quick|btnRpHelper|btnRoomRp/i.test(b.id))?.click());
  if (!(await head.count())) test.skip(true, '빠른 창 버튼을 찾지 못함');
  const [, sent, stored] = (await head.textContent()).match(/^([\d,]+) \/ 100,000자 · 저장 ([\d,]+)자/).map((v) => Number(String(v).replace(/,/g, '')));
  expect(sent).toBeGreaterThan(90000);
  expect(sent).toBeLessThanOrEqual(100000);
  expect(stored).toBeGreaterThan(150000);
});

test('카본 반값: 모델 목록에서 고르면 반값 등급으로 보내고, 자리가 없어도 정가로 바꿔 보내지 않는다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(5) });
  await enterRoom(page);
  await page.locator('#btnModelQuick').click();
  await page.locator('[data-mpop-tab="gemini"]').click();
  expect(await page.evaluate(() => ['openrouter:google/gemini-4-carbon:flex', 'google/gemini-4-carbon:flex'].map((m) => window.DearestLlm.supportsThinkingLevel(m)))).toEqual([true, true]);
  await page.getByText('Gemini 4 Carbon 반값', { exact: true }).first().click();
  await page.keyboard.press('Escape');
  await talk(page, '안녕.');
  const [b] = await chats(api);
  expect(b.model).toBe('google/gemini-4-carbon');
  expect(b.service_tier).toBe('flex');
  const price = await page.evaluate(() => ['google/gemini-4-carbon', 'google/gemini-4-carbon:flex'].map((model) => window.DearestLlm.lookupModelPricingPerM({ provKey: 'openrouter', model })));
  expect(price[1].inPerM).toBe(price[0].inPerM / 2);
  expect(price[1].outPerM).toBe(price[0].outPerM / 2);
  await api.set({ mode: 'http503' });
  const before = (await chats(api)).length;
  await talk(page, '다음.');
  await expect(page.locator('.gen-fail-title')).toHaveText('반값 등급에 지금 자리가 없어요.');
  const after = await chats(api);
  expect(after.length).toBe(before + 1);
  expect(after.every((x) => x.service_tier === 'flex')).toBe(true);
});

test('일반 카본은 등급을 지정하지 않고 보낸다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(5), prefs: CARBON });
  await enterRoom(page);
  await talk(page, '안녕.');
  expect((await chats(api))[0].service_tier).toBeUndefined();
});

test('카본 반값을 기억 정리 모델로 골라도 모델과 등급을 나눠 보낸다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(5) });
  const before = (await api.log()).length;
  await page.evaluate(() => window.DearestRpHelper.runAuxiliaryLlmTask({
    channelPref: 'openrouter:google/gemini-4-carbon:flex', systemPrompt: '정리', userPrompt: '내용', secrets: { keys: { openrouter: 'sk-or-test-000' } },
  }));
  const sent = (await api.log()).slice(before);
  expect(sent.length).toBeGreaterThan(0);
  for (const x of sent) expect([x.body.model, x.body.service_tier]).toEqual(['google/gemini-4-carbon', 'flex']);
});
