// 원본 RP 도우미와 같은 결과를 내는지 확인한다
import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, storedRoom, storedPrefs, readStore, bigRoom } from './helpers.mjs';

const openRph = async (page, tab = 'check') => {
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /rp.?quick|btnRpHelper|btnRoomRp/i.test(b.id)).click());
  await page.locator('#qBtnOpenFullRph').click();
  await expect(page.locator('.rph-sw-shell')).toBeVisible();
  await page.evaluate((t) => document.querySelector(`[data-rphtab="${t}"]`).click(), tab);
};
const memory = (over = {}) => ({
  summaryCards: [{ id: 'c1', title: '첫 만남', summary: '둘은 부두에서 만났다.', enabled: true, sourceTurnStart: 1, sourceTurnEnd: 4 }],
  currentSituation: '낮, 부두.', eventLog: '• 부두에서 만났다.',
  actors: [{ id: 'a1', name: '가브리엘', role: '선장' }],
  relations: [{ id: 'r1', from: '가브리엘', to: '하린', relation: '동료' }],
  lastSummarizedTurn: 4, lastMemorySummarizedTurn: 4, lastObserveSummarizedTurn: 4, ...over,
});

test('예전 업데이트가 바꾼 골라 보내기는 전부 보내기로 돌아온다', async ({ page }) => {
  await openApp(page, { prefs: { rpMemorySelectionMode: 'smart', _v53CacheMigrated: true } });
  await expect.poll(async () => (await storedPrefs(page)).rpMemorySelectionMode).toBe('all');
});

test('직접 고른 골라 보내기는 그대로 둔다', async ({ page }) => {
  await openApp(page, { prefs: { rpMemorySelectionMode: 'smart', rpSendAllMemory: false, _v53CacheMigrated: true } });
  await expect.poll(async () => (await storedPrefs(page))._v55FullMemoryRestored).toBe(true);
  expect((await storedPrefs(page)).rpMemorySelectionMode).toBe('smart');
});

test('10만 자로 설정하면 실제 요청에 9만 자 넘게 들어가고, 빠진 기억이 목록에 나온다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(20), room: { rpMemory: bigRoom(20) }, prefs: { rpMainBudgetChars: 100000, rpMemorySelectionMode: 'smart', _v53CacheMigrated: true } });
  await enterRoom(page);
  await send(page, '이어서 걷는다.');
  await idle(page);
  const body = (await api.log()).at(-1).body;
  const all = body.messages.map((m) => (typeof m.content === 'string' ? m.content : m.content.map((c) => c.text || '').join(''))).join('\n');
  const sent = (all.match(/카드\d+번|관계\d+번|사실\d+번|일지\d+번/g) || []).length;
  expect(all.length).toBeGreaterThan(90000);
  await openRph(page);
  const n = Number((await page.locator('#rphSentChars').textContent()).replace(/,/g, ''));
  expect(n).toBeGreaterThan(90000);
  expect(n).toBeLessThanOrEqual(100000);
  await page.locator('[data-rph-sentlist="left"]').click();
  const left = page.locator('.rp-sent-list > div.is-left');
  await expect(left.first()).toBeVisible();
  const text = await left.evaluateAll((els) => els.map((e) => e.querySelector('span').textContent));
  expect(text.length).toBeGreaterThan(10);
  // 목록에 빠졌다고 나온 기억은 실제 요청에도 없다
  for (const t of text.slice(0, 40)) { const id = t.match(/카드\d+번|일지\d+번|사실\d+번/)?.[0]; if (id) expect(all).not.toContain(id + ' '); }
  expect(sent).toBeGreaterThan(200);
});

test('정리 기록이 남고, 정리 전후를 비교할 수 있고, 닫으면 기억 화면으로 돌아온다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(8), room: { rpMemory: memory() } });
  await api.set({ summaryReply: JSON.stringify({ currentSituation: '밤, 창고 안.', summaryCards: [{ title: '창고', summary: '둘은 창고로 들어갔다.' }] }) });
  await enterRoom(page);
  await openRph(page, 'memory');
  await page.locator('#rphBtnRunMemNow').click();
  await expect.poll(async () => (await storedRoom(page)).rpMemory.currentSituation, { timeout: 15000 }).toContain('창고 안');
  await page.locator('#rphMemHistory').click();
  await expect(page.locator('.rp-hist-list button')).toHaveCount(1);
  await expect(page.locator('.rp-hist-view del').first()).toContainText('낮');
  await expect(page.locator('.rp-hist-view ins').first()).toContainText('밤');
  await page.locator('.rp-hist [data-close-modal]').click();
  await expect(page.locator('#rphMemHistory')).toBeVisible();
});

test('정리한 대화를 지우면 현재 상황도 그 전으로 돌아가고, 직접 고친 글은 남는다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(8), room: { rpMemory: memory({ currentSituation: '밤, 창고 안.', lastSummarizedTurn: 8, lastMemorySummarizedTurn: 8 }) } });
  const r = await page.evaluate(async () => {
    const T = window.DearestRpTools;
    const rows = [{ at: 2, turn: 4, afterSituation: '밤, 창고 안.', memory: { currentSituation: '낮, 부두.' } }];
    const auto = { id: 'x', rpMemory: { currentSituation: '밤, 창고 안.', lastSummarizedTurn: 4 } };
    const mine = { id: 'x', rpMemory: { currentSituation: '내가 고친 글.', lastSummarizedTurn: 4 } };
    const locked = { id: 'x', rpMemory: { currentSituation: '밤, 창고 안.', lastSummarizedTurn: 4, userLockedFields: { currentSituation: true } } };
    for (const x of [auto, mine, locked]) await T.rewindSituation(x, rows);
    return [auto, mine, locked].map((x) => x.rpMemory.currentSituation);
  });
  expect(r).toEqual(['낮, 부두.', '내가 고친 글.', '밤, 창고 안.']);
});

test('답변과 기억 맞춰 보기: 꺼져 있으면 부르지 않고, 켜면 고치고 되돌릴 수 있다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(5), room: { rpMemory: memory() } });
  await api.set({ reply: '가브리엘은 요리사였다. 그는 배에 오르지 않고 부두에 서 있었다.', summaryReply: JSON.stringify({ fixes: [{ quote: '요리사였다', fix: '선장이었다', why: '직업이 다름' }, { quote: '없는 구절', fix: '무시' }] }) });
  await enterRoom(page);
  await send(page, '첫 번째');
  await idle(page);
  await page.waitForTimeout(500);
  expect((await api.log()).length).toBe(1);
  await openRph(page, 'settings');
  await page.locator('[data-rph-setsub="memo"]').click();
  await page.locator('#rphSetProof').click();
  await page.evaluate(() => document.querySelector('.rph-sw-shell [data-close-modal], #rphBtnClose')?.click());
  await send(page, '두 번째');
  await idle(page);
  const card = page.locator('#rpProofCard');
  await expect(card).toBeVisible();
  await expect(card.locator('del')).toHaveCount(1);
  expect((await api.log()).length).toBe(3);
  await card.locator('[data-proof="apply"]').click();
  await expect.poll(async () => (await storedRoom(page)).turns.at(-1).replies[0].content).toContain('선장이었다');
  await card.locator('[data-proof="undo"]').click();
  await expect.poll(async () => (await storedRoom(page)).turns.at(-1).replies[0].content).toContain('요리사였다');
  await expect(card).toHaveCount(0);
});

test('글에서 자료 만들기: 자료와 호칭으로 나뉘고, 같은 이름은 합쳐진다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(3), room: { rpMemory: memory(), lorebook: [{ id: 'l1', type: 'place', title: '등대', body: '옛 설명', keywords: ['등대'], anchor: true, enabled: false }] } });
  await api.set({ summaryReply: JSON.stringify({ entries: [{ type: 'place', name: '등대', triggers: ['불빛'], body: '새 설명' }, { type: 'item', name: '은빛 열쇠', triggers: ['열쇠'], body: '창고를 연다.' }, { type: 'speech', name: '호칭', speechRule: { speaker: '가브리엘', target: '하린', address: '항해사', register: 'honorific' } }] }) });
  await enterRoom(page);
  await openRph(page, 'lore');
  await page.locator('#rphBtnLoreConvert').click();
  await page.locator('#rpLoreSrc').fill('등대는 항구 끝에 있다. 은빛 열쇠는 창고를 연다. 가브리엘은 하린을 항해사라고 부른다.');
  await page.locator('#rpLoreRun').click();
  await expect.poll(async () => (await storedRoom(page)).lorebook.length).toBe(2);
  const room = await storedRoom(page);
  expect(room.lorebook.find((c) => c.id === 'l1')).toMatchObject({ body: '새 설명', anchor: true, enabled: false });
  expect(room.rpMemory.speechRows).toEqual(expect.arrayContaining([expect.objectContaining({ from: '가브리엘', address: '항해사', reg: '존댓말' })]));
  await expect(page.locator('#rphBtnLoreConvert')).toBeVisible();
});

test('인물 신상 채우기: 고른 인물만 저장한다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(3), room: { rpMemory: memory({ eventLog: '• 가브리엘은 회녹색 눈동자로 바다를 보았다.' }) } });
  await api.set({ summaryReply: JSON.stringify({ people: [{ id: 'a1', identity: '선장, 회녹색 눈' }] }) });
  await enterRoom(page);
  await openRph(page, 'cognition');
  await page.locator('#rphBtnProfileFill').click();
  await page.locator('#rpProfRun').click();
  await page.locator('#rpProfApply').click();
  await expect.poll(async () => (await storedRoom(page)).rpMemory.actors[0].profile).toBe('선장, 회녹색 눈');
});

test('RP 도우미를 여닫아도 읽던 위치와 쓰던 글이 남는다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(40), room: { rpMemory: memory() } });
  await enterRoom(page);
  await page.locator('#chatInput').fill('쓰던 글이다');
  const top = await page.evaluate(() => { const s = document.getElementById('chatScrollArea'); s.scrollTop = Math.round(s.scrollHeight / 3); return s.scrollTop; });
  await page.waitForTimeout(200);
  await openRph(page, 'memory');
  await page.locator('#rphMemHistory').click();
  await page.locator('.rp-hist [data-close-modal]').click();
  await page.evaluate(() => document.querySelector('.rph-sw-shell [data-close-modal], #rphBtnClose')?.click());
  await expect(page.locator('.rph-sw-shell')).toHaveCount(0);
  await expect(page.locator('#chatInput')).toHaveValue('쓰던 글이다');
  expect(Math.abs((await page.evaluate(() => document.getElementById('chatScrollArea').scrollTop)) - top)).toBeLessThan(5);
});

test('RP 도우미를 열어 보기만 해서는 자동 정리도, 꺼 둔 전달 항목도 바뀌지 않는다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(5), room: { rpMemory: memory(), rpMemoryEnabled: false, rpFlags: { useSummaryCards: true, useSituation: true, useRelations: true } } });
  await enterRoom(page);
  await openRph(page, 'check');
  await expect(page.locator('#rphSwRoomAuto')).not.toBeChecked();
  await page.evaluate(() => document.querySelector('[data-rphtab="memory"]').click());
  await expect(page.locator('#rphMemHistory')).toBeVisible();
  await page.evaluate(() => document.querySelector('[data-rphtab="check"]').click());
  await page.locator('#rphSwMaster').evaluate((el) => el.click());
  await expect.poll(async () => (await storedRoom(page)).rpMemoryEnabled).toBe(true);
  expect((await storedRoom(page)).rpFlags).toMatchObject({ useSummaryCards: true, useSituation: true, useRelations: true });
  expect((await storedPrefs(page)).rpAutoEnabled).toBe(false);
});
