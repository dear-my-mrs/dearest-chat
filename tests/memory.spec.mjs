import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, storedRoom } from './helpers.mjs';

// 실제 모델은 부르지 않는다. 여기서 확인하는 것은 저장, 검색, 요청 포함까지이고 모델이 답변에 쓰는지는 확인하지 않는다.
const PLACES = ['시장', '복도', '마당', '응접실', '다락', '창고', '서쪽 탑', '온실'];
const ACTS = ['장부를 정리했다', '찻잔을 닦았다', '지도를 펼쳤다', '문을 고쳤다', '빵을 나눴다', '구두를 닦았다', '신문을 읽었다'];
const filler = (i) => `가브리엘은 ${PLACES[i % PLACES.length]}에서 ${ACTS[i % ACTS.length]}.\n\n"${i}번째 일은 끝났군."\n\n하린은 고개를 끄덕였다.`;
const SCENE = {
  0: ['왜 나를 믿지 않아?', '장마가 시작된 날이었다. 가브리엘은 우산도 없이 선 하린에게 고함을 질렀다.\n\n"네가 먼저 숨겼잖아!"'],
  1: ['나도 미안해.', '가브리엘은 젖은 어깨를 감싸며 사과했다.\n\n"미안하다. 내가 지나쳤어."'],
  2: ['이제 혼자 두지 마.', '둘은 새끼손가락을 걸었다.\n\n"다시는 말없이 떠나지 않겠다고 약속하지."'],
};
function longRoom(total, ago, scene = SCENE) {
  const at = total - ago;
  const s = (i) => scene[i - at];
  return makeTurns(total, { user: (i) => s(i)?.[0] || `${i}번째 일을 마저 하자.`, ai: (i) => s(i)?.[1] || filler(i) });
}
const textOf = (m) => (typeof m.content === 'string' ? m.content : (m.content || []).map((p) => p.text || '').join('\n'));
async function requestFor(page, api, text) {
  await send(page, text);
  await idle(page);
  const log = await api.log();
  const msgs = log[log.length - 1].body.messages;
  return { all: msgs.map(textOf).join('\n'), tail: textOf(msgs[msgs.length - 1]), msgs };
}
const RECALL = '[지금 장면과 이어질 수 있는 지난 일]';
const recallPart = (s) => (s.includes(RECALL) ? s.slice(s.indexOf(RECALL)).split('</rph_scene_focus>')[0] : '');
const mem = (o = {}) => ({ rpMemory: { summaryCards: [], relations: [], ...o } });

for (const [total, ago] of [[30, 20], [70, 50], [120, 100], [330, 300], [540, 500]]) {
  test(`비 오는 날의 다툼, 화해, 약속을 ${ago}턴 뒤에 다시 찾는다`, async ({ page }) => {
    const api = await openApp(page, { turns: longRoom(total, ago), room: mem() });
    await enterRoom(page);
    const { all, tail } = await requestFor(page, api, '창밖에는 어느새 비가 내리고 있었다.');
    const r = recallPart(tail);
    expect(r).toContain('고함');
    expect(r).toContain('사과했다');
    expect(r).toContain('말없이 떠나지 않겠다고 약속');
    expect(r).toContain(`${total - ago - 1}~`);
    expect(all.split('다시는 말없이 떠나지 않겠다고').length - 1).toBe(1); // 같은 내용을 두 번 보내지 않는다
  });
}

test('낱말이 겹치지 않는 간접 표현으로도 찾는다', async ({ page }) => {
  const api = await openApp(page, { turns: longRoom(120, 100), room: mem() });
  await enterRoom(page);
  expect(recallPart((await requestFor(page, api, '빗소리에 잠이 깼다.')).tail)).toContain('사과했다');
});

test('없는 일은 기억으로 넣지 않는다', async ({ page }) => {
  const api = await openApp(page, { turns: longRoom(120, 100), room: mem() });
  await enterRoom(page);
  expect(recallPart((await requestFor(page, api, '함박눈이 쌓인 성당 앞에 섰다.')).tail)).toBe('');
});

test('요약 카드에 단서가 없어도 그 카드가 정리한 대화로 찾는다', async ({ page }) => {
  const cards = Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, title: `일과 ${i}`, summary: `${i}번째 일과를 마치고 장부에 적었다. 특별한 변화는 없었다.`, enabled: true, sourceTurnStart: i * 2 + 1, sourceTurnEnd: i * 2 + 2, updatedAt: 1 }));
  cards[10] = { id: 'hit', title: '둘만의 다짐', summary: '가브리엘과 하린은 오해를 풀고 말없이 떠나지 않기로 했다.', enabled: true, sourceTurnStart: 20, sourceTurnEnd: 23, updatedAt: 1 };
  const api = await openApp(page, { turns: longRoom(120, 100), room: mem({ summaryCards: cards, lastSummarizedTurn: 120, lastMemorySummarizedTurn: 120 }), prefs: { rpMemorySelectionMode: 'smart', rpSendAllMemory: false } });
  await enterRoom(page);
  expect((await requestFor(page, api, '비가 내린다.')).tail).toContain('둘만의 다짐');
});

test('비슷한 사건이 여럿이면 턴 번호로 구분해 넣는다', async ({ page }) => {
  const turns = longRoom(200, 150);
  turns[120].replies[0].content = '소나기가 쏟아졌다. 가브리엘은 약속을 어기고 떠났다.\n\n"미안하다."';
  const api = await openApp(page, { turns, room: mem() });
  await enterRoom(page);
  const r = recallPart((await requestFor(page, api, '비가 내리고 있었다.')).tail);
  expect(r).toContain('말없이 떠나지 않겠다고');
  expect(r).toContain('약속을 어기고');
  expect(r).toContain('뒤 턴의 기록이 맞다');
});

test('그 자리에 없던 인물을 구분할 수 있게 나온 인물을 적는다', async ({ page }) => {
  const api = await openApp(page, { turns: longRoom(120, 100), room: mem({ relations: [{ id: 'r1', from: '가브리엘', to: '하린', relation: '동료' }, { id: 'r2', from: '루시안', to: '하린', relation: '경쟁자' }] }) });
  await enterRoom(page);
  const r = recallPart((await requestFor(page, api, '비가 내리고 있었다.')).tail);
  const who = r.match(/그 자리에 나온 인물: ([^)]*)/)[1];
  expect(who).toContain('가브리엘');
  expect(who).not.toContain('루시안');
});

const bigCards = (n, len) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, title: `기록${i}`, summary: `식별${i}끝 ${'가나다라마바사아자차'.repeat(Math.ceil(len / 10))}`.slice(0, len) + ` 마침${i}끝`, enabled: true, sourceTurnStart: 1, sourceTurnEnd: 2, updatedAt: i }));
const countIn = (s, n, w) => Array.from({ length: n }, (_, i) => i).filter((i) => s.includes(`${w}${i}끝`)).length;

for (const pos of ['hybrid_d', 'assistant_prev', 'user_tail', 'system']) {
  test(`전체 전달(${pos})은 5만 자를 빠짐없이 넣고 저장된 대화는 바꾸지 않는다`, async ({ page }) => {
    const n = 150;
    const api = await openApp(page, {
      turns: makeTurns(12),
      prefs: { rpMemorySelectionMode: 'all', rpInjectionPosition: pos, rpMainBudgetChars: 100000, rpEnPackEnabled: false, _v534EnPackDefaultOn: true },
      room: mem({ summaryCards: bigCards(n, 330), lastSummarizedTurn: 10, lastMemorySummarizedTurn: 10 }),
    });
    await enterRoom(page);
    const before = (await storedRoom(page)).turns.slice(0, 13).map((t) => t.replies[0].content);
    const { all } = await requestFor(page, api, '계속하자.');
    expect(countIn(all, n, '식별')).toBe(n);
    expect(countIn(all, n, '마침')).toBe(n);
    expect((await storedRoom(page)).turns.slice(0, 13).map((t) => t.replies[0].content)).toEqual(before);
  });
}

test('선별 전달은 정한 토큰 예산을 넘지 않는다', async ({ page }) => {
  const api = await openApp(page, { turns: longRoom(120, 100), prefs: { rpEnPackEnabled: false, _v534EnPackDefaultOn: true }, room: mem({ summaryCards: bigCards(150, 330), lastSummarizedTurn: 120, lastMemorySummarizedTurn: 120 }) });
  await enterRoom(page);
  await requestFor(page, api, '비가 내리고 있었다.');
  const m = await page.evaluate(() => {
    const room = window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1');
    return window.DearestRpHelper.buildApiMemoryCarriers(room, { userName: '하린' }, { splitMode: true, tokenBudget: 1850, currentInput: '비가 내리고 있었다.' }).metrics;
  });
  expect(m.totalInjectedTokens).toBeLessThanOrEqual(1850);
  expect(m.recalledEpisodeCount).toBeGreaterThan(0);
});

test('자동 정리는 카드가 220장을 넘어도 오래된 카드를 지우지 않는다', async ({ page }) => {
  await openApp(page);
  const n = await page.evaluate((cards) => window.DearestRpHelper.parseSummaryReplyToMemory(JSON.stringify({ newOrUpdatedCards: [{ title: '새 카드', summary: '완전히 새로운 사건이 일어났다.' }] }), { summaryCards: cards }, 400, 396).summaryCards.length, bigCards(230, 60));
  expect(n).toBe(231);
});

test('정리하는 동안 고친 기억과 지운 기억을 되돌리지 않는다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const RP = window.DearestRpHelper;
    const c = (id, summary) => ({ id, title: id, summary, enabled: true });
    const before = { summaryCards: [c('a', '처음'), c('b', '지울 것')], lastMemorySummarizedTurn: 4, lastObserveSummarizedTurn: 4 };
    const current = { ...before, summaryCards: [c('a', '사용자가 고침'), c('n', '사용자가 추가')] };
    const next = { ...before, summaryCards: [c('a', '처음'), c('b', '지울 것'), c('z', '정리 결과')], lastMemorySummarizedTurn: 8 };
    const out = RP.rebaseOrganizedMemory(before, current, next);
    return { cards: out.summaryCards.map((x) => `${x.id}:${x.summary}`), stale: RP.rebaseOrganizedMemory(before, { ...before, lastMemorySummarizedTurn: 2 }, next) };
  });
  expect(r.cards.sort()).toEqual(['a:사용자가 고침', 'n:사용자가 추가', 'z:정리 결과']);
  expect(r.stale).toBe(null);
});

test('자동 정리는 정한 주기에 돌고 다음 요청에 들어간다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(3), prefs: { rpAutoEnabled: true, rpAutoMemoryEveryTurns: 4, rpAutoObserveEveryTurns: 2 }, room: mem({ lastSummarizedTurn: 0 }) });
  await api.set({ summaryReply: JSON.stringify({ newOrUpdatedCards: [{ title: '항구의 열쇠', summary: '하린은 항구 창고의 열쇠를 맡았다.' }], currentSituation: '항구의 밤' }) });
  await enterRoom(page);
  await send(page, '네 번째 턴이다.');
  await idle(page);
  await expect.poll(async () => (await storedRoom(page)).rpMemory.summaryCards.length, { timeout: 15000 }).toBe(1);
  expect((await requestFor(page, api, '계속하자.')).all).toContain('항구 창고의 열쇠');
});

test('브라우저 번역기가 멈춰도 정리 결과는 저장된다', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'Translator', { value: { availability: () => new Promise(() => {}) }, configurable: true }); });
  const api = await openApp(page, { turns: makeTurns(3), prefs: { rpAutoEnabled: true }, room: mem() });
  await api.set({ summaryReply: JSON.stringify({ newOrUpdatedCards: [{ title: '항구의 열쇠', summary: '하린은 항구 창고의 열쇠를 맡았다.' }] }) });
  await enterRoom(page);
  await send(page, '네 번째 턴이다.');
  await idle(page);
  await expect.poll(async () => (await storedRoom(page)).rpMemory.summaryCards.length, { timeout: 15000 }).toBe(1);
});

// 이름 앞 가로선: 작품이 쓰는 형식만 따른다
const DASH = /—\s*\*\*/;
test('소설체 작품에는 이름 앞 가로선을 지시하지 않는다', async ({ page }) => {
  const api = await openApp(page, { story: { mainPrompt: '소설체로 쓴다. 대사는 큰따옴표만 쓴다.' } });
  await enterRoom(page);
  expect((await requestFor(page, api, '계속하자.')).all).not.toMatch(DASH);
});

test('작품이 정한 이름표 형식은 그대로 지킨다', async ({ page }) => {
  const api = await openApp(page, { story: { mainPrompt: '대사는 반드시 다음 형식으로 쓴다.\n— **이름** "대사"' } });
  await enterRoom(page);
  const { all } = await requestFor(page, api, '계속하자.');
  expect(all).toContain('— **이름** "대사"');
});

test('앞선 앱 답변에 섞인 가로선은 다음 답변이 따라 하지 않게 한다', async ({ page }) => {
  const turns = makeTurns(4);
  turns[4].replies[0].content = '— **가브리엘** "비가 오네."\n\n그가 창을 닫았다.';
  turns[4].replies[0].usage = { inputTokens: 10, outputTokens: 10 };
  const api = await openApp(page, { turns, story: { mainPrompt: '소설체로 쓴다.' } });
  await enterRoom(page);
  const { all } = await requestFor(page, api, '계속하자.');
  expect(all).toContain("That is not this story's format");
  expect((await storedRoom(page)).turns[4].replies[0].content).toContain('— **가브리엘**');
});