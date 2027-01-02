import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, bigRoom } from './helpers.mjs';

// 이웃 아이의 이름이나 아이들 나이처럼 잠깐 나온 사실을 잊지 않는지 본다. 모의 API라서 모델이 답변에 쓰는지는 확인하지 않는다.
const TOTAL = 199;
const full = (cap) => ({ rpMemorySelectionMode: 'all', rpSendAllMemory: true, rpMainBudgetChars: cap });
const smart = { rpMemorySelectionMode: 'smart', rpSendAllMemory: false };
function memory() {
  const m = bigRoom(TOTAL);
  m.actors[5] = { id: 'a5', name: '클로이', role: '앞집에 사는 아이, 세 살', profile: '낯을 가린다.' };
  m.facts[3] = { id: 'f3', statement: '쌍둥이 아이들은 올해 세 살이다.', enabled: true };
  return m;
}
async function requestFor(page, api, text) {
  await send(page, text);
  await idle(page);
  const chats = (await api.log()).map((x) => x.body).filter((b) => !/JSON만 정확히/.test(JSON.stringify(b.messages[0])));
  return chats.at(-1).messages.map((m) => (typeof m.content === 'string' ? m.content : m.content.map((p) => p.text || '').join('\n'))).join('\n');
}

for (const model of ['google/gemini-4-carbon', 'google/gemini-4-carbon:flex']) {
  test(`기억이 상한을 넘어도 인물 신상과 확정 사실은 먼저 보낸다 (${model.split('/')[1]})`, async ({ page }) => {
    const api = await openApp(page, { turns: makeTurns(TOTAL), room: { rpMemory: memory() }, prefs: { ...full(50000), activeModel: `openrouter:${model}` } });
    await enterRoom(page);
    const all = await requestFor(page, api, '문을 열고 들어갔다.');
    expect(all).toContain('클로이: 앞집에 사는 아이, 세 살');
    expect(all).toContain('쌍둥이 아이들은 올해 세 살이다.');
    expect((all.match(/카드\d+번/g) || []).length).toBeGreaterThan(30); // 사건 기억도 함께 간다
    expect(all.length).toBeLessThan(54000);
  });
}

for (const [name, prefs] of [['1만 자', full(10000)], ['골라 보내기', smart]]) {
  test(`${name}에서도 장면에 나온 말로 인물과 사실을 찾는다`, async ({ page }) => {
    const api = await openApp(page, { turns: makeTurns(TOTAL), room: { rpMemory: memory() }, prefs });
    await enterRoom(page);
    expect(await requestFor(page, api, '앞집 애가 놀러 왔네.')).toContain('클로이: 앞집에 사는 아이, 세 살');
    expect(await requestFor(page, api, '애들은 거실에서 놀고 있어?')).toContain('쌍둥이 아이들은 올해 세 살이다.');
    expect(await requestFor(page, api, '클로이를 불렀다.')).toContain('클로이: 앞집에 사는 아이, 세 살');
  });
}

test('정리된 기억에 없어도 이름을 말한 옛 대화를 찾는다', async ({ page }) => {
  const turns = makeTurns(TOTAL);
  turns[20].user.content = '앞집 애는 이름이 뭐야?';
  turns[20].replies[0].content = '그가 웃었다.\n\n"클로이래. 우리 애들처럼 세 살이야."';
  turns[90].user.content = '앞집 불이 꺼졌네.';
  const api = await openApp(page, { turns, room: { rpMemory: { summaryCards: [], relations: [] } } });
  await enterRoom(page);
  expect(await requestFor(page, api, '앞집 애가 놀러 왔네.')).toContain('클로이래. 우리 애들처럼 세 살이야');
});

test('자동 정리는 먼저 적힌 신상과 카드 내용을 지우지 않는다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const RP = window.DearestRpHelper;
    const cards = Array.from({ length: 15 }, (_, i) => ({ id: `c${i}`, title: `기록 ${i}`, summary: `${i}번째 일이다. 앞집 아이는 클로이다.`, enabled: true }));
    const prev = { summaryCards: cards, actors: [{ id: 'a', name: '클로이', role: '앞집에 사는 아이, 세 살, 금발', profile: '낯을 가리고 토끼 인형을 좋아한다.' }] };
    const reply = { newOrUpdatedCards: [{ title: '기록 1', summary: '오래된 카드의 새 소식이다.', supersedesTitle: '기록 1' }, { title: '기록 14', summary: '최근 카드의 새 소식이다. 앞집 아이는 클로이다.', supersedesTitle: '기록 14' }], actors: [{ name: '클로이', role: '아이', profile: '그네를 탔다.' }] };
    const out = RP.parseSummaryReplyToMemory(JSON.stringify(reply), prev, 40, 36);
    return { role: out.actors[0].role, profile: out.actors[0].profile, n: out.summaryCards.length, old: out.summaryCards[1].summary, recent: out.summaryCards[14].summary };
  });
  expect(r.role).toBe('앞집에 사는 아이, 세 살, 금발');
  expect(r.profile).toContain('토끼 인형');
  expect(r.profile).toContain('그네를 탔다');
  expect(r.n).toBe(16);
  expect(r.old).toContain('클로이');
  expect(r.recent).toContain('최근 카드의 새 소식');
});

test('자동 정리 요청은 인물 신상을 적게 하고 고칠 카드의 본문을 함께 보낸다', async ({ page }) => {
  await openApp(page);
  const p = await page.evaluate(() => {
    const t = (i) => ({ id: `t${i}`, user: { content: '말' }, activeIdx: 0, replies: [{ content: '답' }] });
    const room = { id: 'x', turns: [t(1), t(2), t(3)], rpMemory: { summaryCards: [{ id: 'c', title: '이웃', summary: `${'가'.repeat(150)} 끝에 적힌 이름은 클로이다.`, enabled: true }], actors: [{ name: '클로이', role: '앞집 아이' }] } };
    return Object.fromEntries(['all', 'observe', 'memory'].map((scope) => [scope, window.DearestRpHelper.buildSummaryPromptForRoom({ story: {}, room, persona: {}, scope }).prompt]));
  });
  for (const s of ['all', 'observe']) { expect(p[s]).toContain('인물 신상:'); expect(p[s]).toContain('"role":"앞집 아이"'); expect(p[s]).toContain('"actors": ['); }
  for (const s of ['all', 'memory']) expect(p[s]).toContain('끝에 적힌 이름은 클로이다.');
  expect(p.memory).not.toContain('인물 신상:');
});
