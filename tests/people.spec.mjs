import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, bigRoom, storedRoom } from './helpers.mjs';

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
    const api = await openApp(page, { turns: makeTurns(TOTAL), room: { rpMemory: memory() }, prefs: { ...full(50000), rphTuning: { mode: 'off' }, activeModel: `openrouter:${model}` } });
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
  for (const s of ['all', 'observe']) { expect(p[s]).toContain('[나이·생일]'); expect(p[s]).toContain('"identity":"앞집 아이"'); expect(p[s]).toContain('"people_upsert":['); }
  for (const s of ['all', 'memory']) expect(p[s]).toContain('끝에 적힌 이름은 클로이다.');
  expect(p.memory).not.toContain('people_upsert');
});

test('나이가 적힌 기억은 영어로 줄이지 않고, 만 나이를 바꾸지 말라고 알린다', async ({ page }) => {
  const m = { summaryCards: [{ id: 'c1', title: '쌍둥이', summary: '하린의 쌍둥이 아이들은 만 3세이고 어린이집에 다닌다.', enabled: true }, { id: 'c2', title: '창고', summary: '가브리엘은 창고 열쇠를 하린에게 맡겼다.', enabled: true }], relations: [], facts: [{ id: 'f1', statement: '쌍둥이는 올해 세 살이고 생일이 같다.', enabled: true }] };
  const api = await openApp(page, { turns: makeTurns(40), room: { rpMemory: m }, prefs: { ...full(50000), rpEnPackEnabled: true, _v5511EnPackOff: true } });
  await page.evaluate(() => {
    const RP = window.DearestRpHelper;
    const room = window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1');
    // 예전 버전이 이미 저장해 둔 영어 사본
    const say = (statement, enStatement) => ({ statement, enStatement });
    const out = RP.parseSummaryReplyToMemory(JSON.stringify({ newOrUpdatedCards: [{ title: 'x', summary: room.rpMemory.summaryCards[0].summary, enSummary: 'Harin twins age 3, daycare' }, { title: 'y', summary: room.rpMemory.summaryCards[1].summary, enSummary: 'Gabriel gave warehouse key to Harin' }], facts: [say(room.rpMemory.facts[0].statement, 'twins 3yo, same birthday')] }), room.rpMemory, 40, 36);
    room.rpMemory.enPackMap = out.enPackMap;
  });
  await enterRoom(page);
  const sent = await requestFor(page, api, '아이들을 데리러 갔다.');
  expect(sent).toContain('만 3세이고 어린이집');
  expect(sent).toContain('쌍둥이는 올해 세 살이고');
  expect(sent).not.toContain('age 3');
  expect(sent).not.toContain('3yo');
  expect(sent).toContain('Gabriel gave warehouse key'); // 나이가 없는 기억은 그대로 줄여 보낸다
  expect(sent).toContain('만 나이를 한국식 나이로 바꾸거나 더하지 않는다');
});

test('잘못 저장된 나이는 자동 정리가 바로잡고, 직접 고친 것은 건드리지 않는다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const RP = window.DearestRpHelper;
    const facts = [{ id: 'old', statement: '쌍둥이는 다섯 살이다.', enabled: true }, ...Array.from({ length: 20 }, (_, i) => ({ id: `n${i}`, statement: `창고 ${i}번 문은 잠겨 있다.`, enabled: true })), { id: 'mine', statement: '클로이는 여섯 살이다.', enabled: true, userEdited: true }];
    const prev = { facts, actors: [{ id: 'a', name: '클로이', role: '앞집 아이, 만 3세', userEdited: true }] };
    const turn = (i) => ({ id: `t${i}`, user: { content: '말' }, activeIdx: 0, replies: [{ content: '답' }] });
    const prompts = ['observe', 'all'].map((scope) => RP.buildSummaryPromptForRoom({ story: {}, room: { id: 'x', turns: [turn(1), turn(2)], rpMemory: prev }, persona: {}, scope }).prompt);
    const out = RP.parseSummaryReplyToMemory(JSON.stringify({ actors: [{ name: '클로이', role: '앞집 아이, 다섯 살' }], facts: [{ statement: '쌍둥이는 만 3세다.', knows: ['하린'], replaces: '쌍둥이는 다섯 살이다.' }, { statement: '클로이는 만 3세다.', replaces: '클로이는 여섯 살이다.' }, { statement: '비가 온다.', replaces: '없는 문장' }] }), prev, 40, 36, { scope: 'observe' });
    return { seen: prompts.map((p) => p.includes('쌍둥이는 다섯 살이다.') && p.includes('같은 ref로 바로잡은') && p.includes('한국식 나이로 바꾸지')), role: out.actors[0].role, facts: out.facts.map((f) => f.statement), ids: new Set(out.facts.map((f) => f.id)).size };
  });
  expect(r.seen).toEqual([true, true]);
  expect(r.role).toBe('앞집 아이, 만 3세');
  expect(r.facts).not.toContain('쌍둥이는 다섯 살이다.');
  expect(r.facts).toEqual(expect.arrayContaining(['쌍둥이는 만 3세다.', '클로이는 여섯 살이다.', '비가 온다.']));
  expect(r.facts).toHaveLength(24);
  expect(r.ids).toBe(24);
});

test('인물 칸에서 나이를 고치면 다음 요청에 바로 들어가고 직접 고친 것으로 남는다', async ({ page }) => {
  const m = { summaryCards: [], relations: [], actors: [{ id: 'a', name: '클로이', role: '앞집 아이, 다섯 살', profile: '낯을 가린다.' }, { id: 'b', name: '마틴', role: '목수' }] };
  const api = await openApp(page, { turns: makeTurns(40), room: { rpMemory: m }, prefs: full(50000) });
  await enterRoom(page);
  expect(await requestFor(page, api, '클로이를 불렀다.')).toContain('앞집 아이, 다섯 살');
  await page.evaluate(() => { const b = document.getElementById('btnRpHelperMonitor'); b.click(); });
  await page.locator('#qBtnOpenFullRph').click();
  await page.evaluate(() => document.querySelector('[data-rphtab="cognition"]').click());
  await page.locator('#rphPeoplePane [data-mem="acEdit"][data-arg="a"]').click();
  await expect(page.locator('#rmWho')).toHaveValue(/앞집 아이, 다섯 살/);
  await page.locator('#rmWho').fill('앞집 아이, 만 3세. 낯을 가린다.');
  await page.locator('#rmSave').click();
  await expect(page.locator('#rmSave')).toHaveCount(0);
  await page.evaluate(() => document.querySelector('.rph-sw-ticon[data-close-modal]').click());
  await expect.poll(async () => (await storedRoom(page)).rpMemory.actors.map((a) => [[a.role, a.profile].filter(Boolean).join(' '), Boolean(a.userEdited)])).toEqual([['앞집 아이, 만 3세. 낯을 가린다.', true], ['목수', false]]);
  const sent = await requestFor(page, api, '클로이와 놀았다.');
  expect(sent).toContain('앞집 아이, 만 3세');
  expect(sent).not.toContain('앞집 아이, 다섯 살');
});

test('생일로 이야기 속 날짜의 만 나이를 센다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const { withAge, storyToday } = window.DearestRpHelper;
    const turn = (content) => ({ user: { content: '말' }, activeIdx: 0, replies: [{ content }] });
    const age = (text, ...d) => withAge(text, d).slice(text.length);
    return {
      before: age('쌍둥이, 2023년 5월 3일생', 2027, 5, 2),
      on: age('쌍둥이, 2023년 5월 3일생', 2027, 5, 3),
      next: age('쌍둥이, 2023년 5월 3일생', 2028, 12, 31),
      month: age('쌍둥이, 2023년 5월생', 2027, 1, 2),
      dot: age('생일: 2023.05.03 / 낯을 가린다', 2027, 1, 2),
      dash: age('2023-05-03생', 2027, 1, 2),
      baby: age('막내, 2026년 11월 20일생', 2027, 1, 2),
      none: [age('쌍둥이, 만 3세', 2027, 1, 2), age('2023년생', 2027, 1, 2), age('2023년 5월 3일 생각이 났다', 2027, 1, 2), age('2030년 5월 3일생', 2027, 1, 2), withAge('2023년 5월 3일생', null)],
      today: [
        storyToday({ turns: [turn('p. 1\n2026년 12월 30일 수요일 · PM 3시\n집'), turn('p. 2\n**2027년 1월 2일 토요일 · AM 9시**\n집\n\n2019년 3월 5일의 사고가 떠올랐다.')] }, {}),
        storyToday({ turns: [turn('2027.01.02 (토)\n집'), turn('그가 웃었다.\n\n그해 2019년 3월 5일이었다.')] }, {}),
        storyToday({ turns: [turn('그가 웃었다.')] }, { currentSituation: '밤, 2027년 2월 1일. 거실이다.' }),
        storyToday({ turns: [turn('그가 웃었다.')] }, {}),
      ],
    };
  });
  expect(r).toEqual({
    before: ' (지금 만 3세)', on: ' (지금 만 4세)', next: ' (지금 만 5세)', month: ' (지금 만 3세)', dot: ' (지금 만 3세)', dash: ' (지금 만 3세)', baby: ' (지금 생후 1개월)',
    none: ['', '', '', '', '2023년 5월 3일생'],
    today: [[2027, 1, 2], [2027, 1, 2], [2027, 2, 1], null],
  });
});

for (const [name, prefs] of [['전체 전달', full(50000)], ['골라 보내기', smart]]) {
  test(`이야기 속 생일이 지나면 보내는 나이가 저절로 바뀐다 (${name})`, async ({ page }) => {
    const head = (d) => `p. 1\n2027년 5월 ${d}일 · PM 3시\n집\n\n그가 웃었다.`;
    const turns = makeTurns(40, { ai: () => head(1) });
    const m = { summaryCards: [], relations: [], actors: [{ id: 'a', name: '클로이', role: '딸, 2023년 5월 3일생', userEdited: true }, { id: 'b', name: '노아', role: '아들, 2023년 5월 3일생' }] };
    const api = await openApp(page, { turns, room: { rpMemory: m }, prefs });
    await enterRoom(page);
    await api.set({ reply: head(2) });
    const first = await requestFor(page, api, '클로이와 노아를 불렀다.');
    expect(first).toContain('딸, 2023년 5월 3일생 (지금 만 3세)');
    expect(first).toContain('아들, 2023년 5월 3일생 (지금 만 3세)');
    const second = await requestFor(page, api, '클로이와 노아를 재웠다.');
    const base = (s) => s.slice(0, s.indexOf('사용자 메시지'));
    expect(base(second)).toBe(base(first)); // 생일 전에는 날짜가 바뀌어도 앞부분이 그대로라 캐시가 깨지지 않는다
    await api.set({ reply: head(4) });
    await requestFor(page, api, '이틀이 지났다.');
    const after = await requestFor(page, api, '클로이와 노아의 생일이 지났다.');
    expect(after).toContain('딸, 2023년 5월 3일생 (지금 만 4세)');
    expect(after).toContain('아들, 2023년 5월 3일생 (지금 만 4세)');
    expect(after).not.toContain('지금 만 3세');
    expect((await storedRoom(page)).rpMemory.actors.map((a) => a.role)).toEqual(['딸, 2023년 5월 3일생', '아들, 2023년 5월 3일생']);
  });
}

// 아이들이 태어난 장면이 오래전에 있고, 인물 칸에는 생일이 없다
const bornRoom = (actors) => {
  const turns = makeTurns(120, { ai: (i) => `p. ${i}\n${i < 60 ? '2023년 5월' : '2027년 1월'} ${1 + (i % 28)}일 · PM 3시\n집\n\n둘은 창가에서 커피를 마셨다.` });
  turns[30].replies[0].content = 'p. 31\n2023년 5월 3일 · AM 4시\n병원 분만실\n\n새벽부터 진통이 이어졌다.\n\n"노아가 먼저 태어났어요. 2분 뒤에 클로이도 태어났고요."\n\n갓난아이 둘이 나란히 울었다.';
  return { turns, room: { rpMemory: { summaryCards: [], relations: [], actors } } };
};
const kids = () => [{ id: 'a', name: '클로이', role: '딸, 세 살', userEdited: true }, { id: 'b', name: '노아', role: '아들' }, { id: 'c', name: '마틴', role: '목수' }];

test('생일을 적지 않아도 인물 정리가 옛 대화에서 찾아 채우고, 나이가 저절로 맞는다', async ({ page }) => {
  const { turns, room } = bornRoom(kids());
  const api = await openApp(page, { turns, room, prefs: full(50000) });
  await enterRoom(page);
  await api.set({
    reply: 'p. 1\n2027년 1월 9일 · PM 3시\n집\n\n그가 웃었다.',
    summaryReply: JSON.stringify({ births: [{ name: '클로이', date: '2023년 5월 3일' }, { name: '노아', date: '2023-05-03' }, { name: '마틴', date: '1990년 1월 1일' }] }),
  });
  await page.evaluate(async () => {
    const { state } = window.__dearestPainterBridge;
    const r = state.rooms.find((x) => x.id === 'room1');
    const out = await window.DearestRpHelper.organizeRoomMemory({ story: state.stories[0], room: r, persona: state.personas[0], prefs: state.prefs, secrets: state.secrets, scope: 'observe' });
    r.rpMemory = out.memory;
  });
  const ask = (await api.log()).map((x) => x.body).filter((b) => /JSON만 정확히/.test(JSON.stringify(b.messages[0])));
  const prompt = JSON.stringify(ask[0].messages);
  expect(prompt).toContain('[태어난 날을 알 수 있는 지난 기록]');
  expect(prompt).toContain('2023년 5월 3일] ');
  expect(prompt).toContain('노아가 먼저 태어났어요');
  const roles = await page.evaluate(() => window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1').rpMemory.actors.map((a) => a.role));
  expect(roles).toEqual(['딸, 세 살, 2023년 5월 3일생', '아들, 2023년 5월 3일생', '목수']); // 기록에 없는 날짜는 받지 않는다
  const sent = await requestFor(page, api, '클로이와 노아를 불렀다.');
  expect(sent).toContain('아들, 2023년 5월 3일생 (지금 만 3세)');
});

test('찾은 생일은 지우면 다시 넣지 않고, 못 찾으면 계속 묻지 않는다', async ({ page }) => {
  await openApp(page);
  const { turns, room } = bornRoom(kids());
  const r = await page.evaluate(({ turns, room }) => {
    const RP = window.DearestRpHelper;
    const ask = (mem) => RP.buildSummaryPromptForRoom({ story: {}, room: { id: 'x', turns, rpMemory: mem }, persona: {}, scope: 'observe' });
    const has = (p) => p.prompt.includes('[태어난 날을 알 수 있는');
    const apply = (mem, reply) => { const p = ask(mem); return RP.parseSummaryReplyToMemory(JSON.stringify(reply), mem, 120, 118, { scope: 'observe', births: p.births }); };
    const born = { births: [{ name: '클로이', date: '2023년 5월 3일' }] };
    const filled = apply(room.rpMemory, born);
    const kept = apply(filled, { actors: [{ name: '노아', role: '아들, 2023년 5월 3일생, 장난꾸러기' }, { name: '노아', role: '아들이고 장난을 아주 좋아하는 아이' }] });
    const removed = { ...filled, actors: filled.actors.map((a) => (a.id === 'a' ? { ...a, role: '딸' } : a)) };
    let none = room.rpMemory;
    const asked = [0, 1, 2].map(() => { const h = has(ask(none)); none = apply(none, { relations: [{ from: '마틴', to: '하린', relation: '이웃' }] }); return h; });
    const twins = apply({ ...room.rpMemory, actors: [] }, { births: [{ name: '쌍둥이', date: '2023년 5월 3일' }] });
    const at = performance.now();
    ask(room.rpMemory);
    return { noah: kept.actors[1].role, again: apply(removed, born).actors[0].role, asked, twins: twins.facts.map((f) => f.statement), memory: has(RP.buildSummaryPromptForRoom({ story: {}, room: { id: 'x', turns, rpMemory: room.rpMemory }, persona: {}, scope: 'memory' })), ms: performance.now() - at };
  }, { turns, room: room });
  expect(r.noah).toContain('2023년 5월 3일생');
  expect(r.again).toBe('딸');
  expect(r.asked).toEqual([true, true, false]);
  expect(r.twins).toEqual(['쌍둥이: 2023년 5월 3일생']);
  expect(r.memory).toBe(false);
  expect(r.ms).toBeLessThan(800);
});
