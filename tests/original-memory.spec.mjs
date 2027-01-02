import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, storedRoom, storedPrefs, bigRoom } from './helpers.mjs';

// 원본 RP 도우미 3.1.13의 백업과 정리 방식이 디어리스트 챗에서도 그대로 이어지는지 본다.
const full = (n = 50000) => ({ rpMemorySelectionMode: 'all', rpSendAllMemory: true, rpMainBudgetChars: n });
const textOf = (x) => JSON.stringify(x.body.messages).replace(/\\n/g, '\n').replace(/\\"/g, '"');
const isOrganize = (x) => /JSON만 정확히/.test(textOf(x));
const chats = async (api) => (await api.log()).filter((x) => !isOrganize(x));
const talk = async (page, t) => { await send(page, t); await idle(page); };

const LONG = `가브리엘은 비 오는 부두에서 하린에게 놋쇠 열쇠를 맡겼다. ${'둘은 창고 앞에서 오래 이야기했다. '.repeat(30)}마지막에 등대 불이 꺼졌다.`;
const STATE = '## 1. 현재 시각과 장소\n2027년 1월 9일 저녁, 부두 창고 앞.\n\n## 2. 몸 상태\n하린은 왼손을 다쳐 붕대를 감았다.\n\n## 3. 소지품\n- 놋쇠 열쇠: 하린이 가지고 있다.\n- 편지: 마틴의 서랍 안.';
const LOG = `[2026년 3월 1일｜부두의 약속]\n${LONG}\n\n[2026년 3월 4일｜등대의 밤]\n- 마틴이 편지를 숨겼다.\n- 하린은 그 사실을 모른다.\n\n[날짜 미상｜오래된 소문]\n창고에 유령이 있다는 말이 돌았다.`;
const backup = () => ({
  _rpHelperBackup: true, backupSchema: 3, version: '3.1.13',
  rooms: [{
    chatId: 'c1', title: '항구 이야기',
    slots: [{ id: 'currentState', group: 'memory', content: STATE }, { id: 'logSummary', group: 'memory', content: LOG }],
    autoLogPinnedKeys: ['[2026년 3월 1일｜부두의 약속]'], autoLogExcludedKeys: [],
    threads: [{ id: 't1', kind: 'promise', title: '열쇠 돌려주기', detail: '봄이 오기 전에 돌려준다.', who: ['하린'], status: 'open' }, { id: 't2', kind: 'mystery', title: '유령의 정체', status: 'closed', closed: { type: 'done', how: '고양이였다.', date: { display: '2026년 3월 9일' } } }],
    timeline: [{ id: 'l1', when: '2026년 3월 1일', title: '첫 만남', line: '부두에서 만났다.' }],
    relationships: [{ id: 'r1', speaker: '가브리엘', target: '하린', speakerActorId: 'a2', targetActorId: 'a1', current: '하린을 믿지만 걱정한다.', trajectory: '경계에서 신뢰로', unresolved: '열쇠를 맡긴 까닭' }],
    speechRelations: [{ id: 's1', speaker: '가브리엘', target: '하린', speakerActorId: 'a2', targetActorId: 'a1', address: '아가씨', register: 'banmal', note: '짧게 끊어 말한다' }],
    activeLorePackIds: ['p1'],
  }],
  cognitionRooms: [{
    id: 'c1', chatId: 'c1',
    actors: [{ id: 'a1', name: '하린', isPlayer: true }, { id: 'a2', name: '가브리엘', identity: '등대지기, 회녹색 눈', aliases: ['갭'] }, { id: 'a3', name: '마틴', identity: '목수' }],
    facts: [{ id: 'f1', label: '편지의 행방', content: '편지는 마틴의 서랍 안에 있다.' }, { id: 'f2', label: '열쇠의 쓰임', content: '놋쇠 열쇠는 등대 지하실을 연다.' }],
    state: {
      knowledge: { a1: { f1: 'unaware', f2: 'unaware' }, a2: { f1: 'unverified', f2: 'aware' }, a3: { f1: 'aware' } },
      knowledgeDetail: { a1: { f2: { kind: 'misbelieves', note: '창고 열쇠라고 믿는다' } }, a2: { f1: { kind: 'suspects' } } },
      concealments: [{ holderId: 'a3', targetId: 'a1', factId: 'f1', active: true, scope: '편지를 태웠다고 말함' }],
    },
  }],
  characterLibraries: [{ scopeId: 'p1', name: '항구 자료', ownerChatId: 'c1', autoManaged: true, entries: [{ id: 'e1', name: '놋쇠 열쇠', type: 'item', content: '등대 지하실 문을 여는 낡은 열쇠.', keywords: ['열쇠', '지하실'], enabled: true, autoManaged: true }] }],
});
const importInto = (page, data) => page.evaluate(async (data) => {
  const RP = window.DearestRpHelper;
  const { state } = window.__dearestPainterBridge;
  const room = state.rooms.find((r) => r.id === 'room1');
  RP.mergeRpHelperRoomDataIntoRoom(room, RP.parseRpHelperFile(JSON.stringify(data)).rooms[0]);
  return JSON.parse(JSON.stringify({ mem: room.rpMemory, lore: room.lorebook }));
}, data);

test('원본 백업을 가져오면 사건 본문, 상황표, 아는 사람, 숨긴 사실이 그대로 남고 전부 전송된다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(20), prefs: full() });
  await enterRoom(page);
  const { mem, lore } = await importInto(page, backup());
  expect(mem.summaryCards.map((c) => c.title)).toEqual(['2026년 3월 1일｜부두의 약속', '2026년 3월 4일｜등대의 밤', '오래된 소문']);
  expect(mem.summaryCards[0].summary).toBe(LONG);
  expect(mem.summaryCards.map((c) => Boolean(c.pinned))).toEqual([true, false, false]);
  expect(mem.currentSituation).toBe(STATE);
  const [f1, f2] = mem.facts;
  expect([f1.title, f1.statement, f1.knows, f1.suspects, f1.doesNotKnow]).toEqual(['편지의 행방', '편지는 마틴의 서랍 안에 있다.', ['마틴'], ['가브리엘'], ['하린']]);
  expect(f1.concealments[0]).toMatchObject({ hider: '마틴', target: '하린' });
  expect(f2.misbelieves).toEqual([{ who: '하린', believes: '창고 열쇠라고 믿는다' }]);
  expect(mem.actors.find((a) => a.name === '가브리엘').role).toBe('등대지기, 회녹색 눈');
  expect(mem.speechRows[0].reg).toBe('반말');
  expect(mem.threadsList[1].closed.how).toBe('고양이였다.');
  expect(lore[0]).toMatchObject({ title: '놋쇠 열쇠', type: 'item', auto: true });

  const again = await importInto(page, backup()); // 두 번 가져와도 늘어나지 않는다
  for (const k of ['summaryCards', 'facts', 'relations', 'speechRows', 'threadsList', 'timelineList']) expect(again.mem[k], k).toHaveLength(mem[k].length);

  await talk(page, '창가에 앉았다.');
  const sent = textOf((await chats(api))[0]);
  for (const s of [LONG, '하린은 왼손을 다쳐 붕대를 감았다', '편지: 마틴의 서랍 안', '편지의 행방: 편지는 마틴의 서랍', '마틴: 알고 있음', '가브리엘: 의심', '하린: 아직 모름', '창고 열쇠라고 믿는다', '은폐: 마틴은 하린에게', '편지를 태웠다고 말함', '아가씨', '짧게 끊어 말한다', '하린을 믿지만 걱정한다', '첫 만남', '봄이 오기 전에', '마틴이 편지를 숨겼다']) expect(sent, s).toContain(s);
  expect(sent.split('마틴이 편지를 숨겼다').length, '같은 사건을 두 번 보내지 않는다').toBe(2);
  expect(sent).not.toMatch(/^- [^\n:]+ → [^\n:]+: *$/m);
});

test('예전 버전이 줄마다 쪼개 놓은 사건 일지는 한 번만 사건 단위로 다시 묶는다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(({ LOG, LONG }) => {
    const RP = window.DearestRpHelper;
    const old = { eventLog: LOG, summaryCards: [{ id: 'ltm_ev_1', title: '2026년 3월 1일｜부두의 약속', summary: '2026년 3월 1일｜부두의 약속', enabled: true }, { id: 'ltm_chr_2', title: '기록 2', summary: LONG.slice(0, 420), enabled: true }, { id: 'ltm_ev_3', title: '내가 고친 카드', summary: '직접 고친 글', userEdited: true, enabled: true }, { id: 'ltm_x', title: '새로 정리된 일', summary: '창고에 불이 났다.', enabled: true }] };
    const once = RP.ensureRichMemory(old);
    const removed = { ...once, summaryCards: once.summaryCards.slice(1) };
    return { titles: once.summaryCards.map((c) => c.title), body: once.summaryCards[0].summary, n: RP.ensureRichMemory(removed).summaryCards.length };
  }, { LOG, LONG });
  expect(r.titles).toEqual(['2026년 3월 1일｜부두의 약속', '2026년 3월 4일｜등대의 밤', '오래된 소문', '내가 고친 카드', '새로 정리된 일']);
  expect(r.body).toBe(LONG);
  expect(r.n).toBe(4); // 사용자가 지운 카드를 되살리지 않는다
});

const memory = () => ({
  summaryCards: [{ id: 'c1', title: '2026년 3월 1일｜부두의 약속', summary: '가브리엘이 열쇠를 맡겼다.', enabled: true }, { id: 'c2', title: '2026년 3월 4일｜등대의 밤', summary: '내가 적은 글이다.', enabled: true, userEdited: true }],
  currentSituation: STATE,
  threadsList: [{ id: 't1', kind: 'promise', title: '열쇠 돌려주기', detail: '봄이 오기 전', status: 'open', enabled: true }, { id: 't2', kind: 'mystery', title: '유령의 정체', status: 'open', enabled: true }],
  timelineList: [{ id: 'l1', when: '2026년 3월 1일', title: '첫 만남', line: '부두에서 만났다.', enabled: true }],
  actors: [{ id: 'a1', name: '하린', isPlayer: true }, { id: 'a2', name: '가브리엘', role: '등대지기, 회녹색 눈' }, { id: 'a3', name: '마틴', role: '목수' }],
  facts: [{ id: 'f1', title: '편지의 행방', statement: '편지는 마틴의 서랍 안에 있다.', knows: ['마틴'], doesNotKnow: ['하린'], concealments: [{ hider: '마틴', target: '하린', strategy: '숨김', active: true }], enabled: true }],
  relations: [{ id: 'r1', from: '가브리엘', to: '하린', relation: '하린을 믿지만 걱정한다.', trajectory: '경계에서 신뢰로', unresolved: '열쇠를 맡긴 까닭' }],
  speechRows: [], eventLog: '', foreshadowing: '', timeline: '',
});
const REPLY = {
  schema_version: '1',
  memory: {
    events: {
      updates: [{ ref: 'event_0', date: { kind: 'exact', display: '2026년 3월 1일' }, title: '부두의 약속', summary: '가브리엘이 열쇠를 맡기며 지하실 이야기를 꺼냈다.' }, { ref: 'event_1', title: '등대의 밤', summary: '바꾸면 안 되는 글' }],
      additions: [{ ref: 'NEW_EVENT_1', date: { kind: 'exact', display: '2027년 1월 9일' }, title: '서랍 속 편지', summary: LONG }],
      invalidated: [{ ref: 'event_0', evidence: '그런 말은 없었다' }],
    },
    state: { sections: [{ ref: 'state_0', title: '현재 시각과 장소', body: '2027년 1월 9일 밤, 마틴의 작업실.' }, { ref: 'NEW_STATE_1', title: '다음 할 일', body: '지하실에 내려가 본다.' }], retired: [{ ref: 'state_1', evidence: '붕대를 풀었다' }] },
    references: { upsert: [{ ref: 'NEW_REF_1', type: 'item', title: '놋쇠 열쇠', keywords: ['열쇠'], content: '등대 지하실 문을 연다.' }] },
    threads: { upsert: [{ ref: 'NEW_THREAD_1', kind: 'goal', title: '지하실 조사', detail: '둘이 함께 내려간다.', who: ['하린', '가브리엘'] }], close: [{ ref: 'thread_1', type: 'done', how: '고양이였다.', date: { display: '2027년 1월 9일' } }] },
    timeline: { upsert: [{ ref: 'NEW_CARD_1', when: '2027년 1월 9일', title: '편지를 찾음', line: '하린이 서랍에서 편지를 꺼냈다.', names: ['하린'] }], drop: [] },
  },
  observe: {
    people_upsert: [{ ref: 'NEW_PERSON_1', name: '소피', identity: '마틴의 딸, 금발' }],
    facts_upsert: [{ ref: 'fact_0', title: '편지의 행방', content: '편지는 마틴의 서랍 안에 있었고 하린이 꺼냈다.', knows: ['person_0'] }, { ref: 'NEW_FACT_1', title: '지하실의 문', content: '지하실 문은 안쪽에서 잠겨 있다.', knows: ['person_1'], doesNotKnow: ['NEW_PERSON_1'] }],
    speech_upsert: [{ speaker_ref: 'person_1', target_ref: 'person_0', address: '아가씨', register: 'casual', note: '' }],
    concealment_changes: [{ holder_ref: 'person_2', target_ref: 'person_0', fact_ref: 'fact_0', active: false }],
    relationship_upsert: [{ speaker_ref: 'person_1', target_ref: 'person_0', current: '하린을 가족처럼 여긴다.', milestone: '편지를 함께 읽음', unresolved: '', unresolved_action: 'clear' }],
  },
};

test('정리 답은 원본처럼 바뀐 것만 고치고, 적지 않은 항목은 그대로 둔다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(20), prefs: full(), room: { rpMemory: memory() } });
  await enterRoom(page);
  await talk(page, '작업실에 들어갔다.');
  await api.set({ summaryReply: JSON.stringify(REPLY) });
  await page.evaluate(async () => {
    const { state } = window.__dearestPainterBridge;
    const room = state.rooms.find((r) => r.id === 'room1');
    const out = await window.DearestRpHelper.organizeRoomMemory({ story: state.stories[0], room, persona: state.personas[0], prefs: state.prefs, secrets: state.secrets, scope: 'all' });
    room.rpMemory = out.memory;
    window.DearestRpHelper.settleLore(room);
  });
  const ask = (await api.log()).filter(isOrganize);
  expect(ask).toHaveLength(1);
  const prompt = textOf(ask[0]);
  for (const s of ['[기억과 인물 전체 정리]', '내가 적은 글이다.', '몸 상태', '등대지기, 회녹색 눈', '작업실에 들어갔다.', '"ref":"fact_0"']) expect(prompt, s).toContain(s);

  const room = await page.evaluate(() => JSON.parse(JSON.stringify(window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1'))));
  const m = room.rpMemory;
  expect(m.summaryCards.map((c) => [c.title, c.summary])).toEqual([
    ['2026년 3월 1일｜부두의 약속', '가브리엘이 열쇠를 맡기며 지하실 이야기를 꺼냈다.'],
    ['2026년 3월 4일｜등대의 밤', '내가 적은 글이다.'],
    ['2027년 1월 9일｜서랍 속 편지', LONG],
  ]);
  expect(m.currentSituation).toBe('## 1. 현재 시각과 장소\n2027년 1월 9일 밤, 마틴의 작업실.\n\n## 2. 소지품\n- 놋쇠 열쇠: 하린이 가지고 있다.\n- 편지: 마틴의 서랍 안.\n\n## 3. 다음 할 일\n지하실에 내려가 본다.');
  expect(m.threadsList.map((t) => [t.title, t.status, t.closed?.how || ''])).toEqual([['열쇠 돌려주기', 'open', ''], ['유령의 정체', 'closed', '고양이였다.'], ['지하실 조사', 'open', '']]);
  expect(m.timelineList.map((c) => c.title)).toEqual(['첫 만남', '편지를 찾음']);
  expect(m.actors.map((a) => a.name)).toEqual(['하린', '가브리엘', '마틴', '소피']);
  // 다른 내용으로 고쳐 쓴 인지는 원본처럼 새 인지로 더하고, 옛 인지는 그대로 둔 채 검토에 올린다
  expect(m.facts[0]).toMatchObject({ statement: '편지는 마틴의 서랍 안에 있다.', knows: ['마틴'], doesNotKnow: ['하린'] });
  expect(m.facts[1]).toMatchObject({ title: '편지의 행방 (2)', statement: '편지는 마틴의 서랍 안에 있었고 하린이 꺼냈다.', knows: ['하린'] });
  expect(m.reviews).toMatchObject([{ reason: 'auto-fact-rewrite', payload: { fact_id: 'f1', new_fact_id: m.facts[1].id } }]);
  expect(m.facts[2]).toMatchObject({ title: '지하실의 문', knows: ['가브리엘'], doesNotKnow: ['소피'] });
  expect(m.speechRows[0]).toMatchObject({ from: '가브리엘', to: '하린', address: '아가씨', reg: '반말' });
  expect(m.relations[0]).toMatchObject({ relation: '하린을 가족처럼 여긴다.', trajectory: '경계에서 신뢰로\n편지를 함께 읽음', unresolved: '' });
  expect(room.lorebook).toHaveLength(1);
  expect(room.lorebook[0]).toMatchObject({ title: '놋쇠 열쇠', type: 'item', body: '등대 지하실 문을 연다.' });

  // 앞쪽 묶음은 그대로 두고 바뀐 것만 뒤에 붙는다. 끝난 상황 항목은 끝났다고 알린다
  await talk(page, '편지를 펼쳤다.');
  const [a, b] = (await chats(api)).map(textOf);
  const block = (t) => t.slice(t.indexOf('<long_term_memory_cards>'), t.indexOf('</long_term_memory_cards>'));
  expect(block(a).length).toBeGreaterThan(300);
  expect(block(b)).toBe(block(a));
  for (const s of ['2027년 1월 9일 밤, 마틴의 작업실', '끝났거나 다른 항목으로 바뀐 것] 몸 상태', '하린을 가족처럼 여긴다', '안쪽에서 잠겨 있다', LONG, '편지를 찾음', '지하실 조사']) expect(b, s).toContain(s);
});

test('정리 답이 어디서 잘려도 온전한 항목만 받고, 있던 기억은 잃지 않는다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(({ reply, mem }) => {
    const RP = window.DearestRpHelper;
    const full = JSON.stringify(reply);
    const prev = { ...mem, lastSummarizedTurn: 10, lastMemorySummarizedTurn: 10, lastObserveSummarizedTurn: 10 };
    const whole = full + JSON.stringify(mem);
    const bad = [];
    let saved = 0;
    for (let n = 1; n < full.length; n += 1) {
      let out;
      let cut = null;
      try { out = RP.parseSummaryReplyToMemory(full.slice(0, n), JSON.parse(JSON.stringify(prev)), 20, 10, { onCut: (c) => (cut = c) }); } catch (e) { if (!/읽지 못했어요/.test(e.message)) bad.push([n, e.message]); continue; }
      saved++;
      const has = (v) => !v || whole.includes(JSON.stringify(v).slice(1, -1));
      const texts = [...out.summaryCards.map((c) => c.summary), ...out.facts.map((f) => f.statement), ...out.relations.map((x) => x.relation), ...out.threadsList.map((t) => t.detail), ...out.timelineList.map((c) => c.line), ...out.actors.map((a) => a.role), ...(out.pendingLore || []).map((c) => c.body)];
      for (const t of texts) if (!has(t)) bad.push([n, t]);
      if (!out.currentSituation.includes('놋쇠 열쇠: 하린이')) bad.push([n, '상황표가 사라짐']);
      if (out.summaryCards.length < 2 || out.facts.length < 1 || out.timelineList.length < 1 || out.threadsList.length < 2) bad.push([n, '있던 것이 사라짐']);
      const inObserve = n >= full.indexOf('"observe":{') + 11;
      if (cut && out.lastObserveSummarizedTurn !== 10) bad.push([n, '인물 지점이 옮겨짐']);
      if (cut && !inObserve && out.lastMemorySummarizedTurn !== 10) bad.push([n, '기억 지점이 옮겨짐']);
    }
    return { bad: bad.slice(0, 5), saved };
  }, { reply: REPLY, mem: memory() });
  expect(r.bad).toEqual([]);
  expect(r.saved).toBeGreaterThan(1500);
});

test('정리 답에 인물 항목이 통째로 빠지면 기억만 받고 인물은 다음에 이어서 정리한다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(({ reply, mem }) => {
    const RP = window.DearestRpHelper;
    const prev = { ...mem, lastSummarizedTurn: 10, lastMemorySummarizedTurn: 10, lastObserveSummarizedTurn: 10 };
    const run = (data, opts = {}) => {
      let cut = null;
      const out = RP.parseSummaryReplyToMemory(JSON.stringify(data), JSON.parse(JSON.stringify(prev)), 20, 10, { onCut: (c) => (cut = c), ...opts });
      return { at: [out.lastMemorySummarizedTurn, out.lastObserveSummarizedTurn], cut, cards: out.summaryCards.length, facts: out.facts.length };
    };
    const { observe, ...noPeople } = reply;
    const { memory, ...noMemory } = reply;
    const empty = { ...reply, observe: { people_upsert: [], facts_upsert: [], speech_upsert: [], concealment_changes: [], relationship_upsert: [] } };
    let pasted = '';
    try { run(noPeople, { onCut: null }); } catch (e) { pasted = e.message; }
    return { whole: run(reply), noPeople: run(noPeople), blank: run({ ...reply, observe: {} }), noMemory: run(noMemory), empty: run(empty), memoryOnly: run(noPeople, { scope: 'memory' }), nothing: run({ schema_version: '1' }), pasted, before: [mem.summaryCards.length, mem.facts.length] };
  }, { reply: REPLY, mem: memory() });
  expect(r.whole.at).toEqual([20, 20]);
  expect(r.whole.cut).toBeNull();
  expect(r.noPeople.at).toEqual([20, 10]);
  expect(r.noPeople.cut).toEqual({ memory: false, observe: true, missing: true });
  expect(r.noPeople.cards).toBe(r.whole.cards);
  expect(r.noPeople.facts).toBe(r.before[1]);
  expect(r.blank.at).toEqual([20, 10]);
  expect(r.noMemory.at).toEqual([10, 20]);
  expect(r.empty.at).toEqual([20, 20]);
  expect(r.memoryOnly.at).toEqual([20, 10]);
  expect(r.memoryOnly.cut).toBeNull();
  expect(r.nothing.at).toEqual([10, 10]);
  expect(r.pasted).toContain('인물 항목이 빠져');
});

test('전달 방식 표시는 실제로 보내는 방식과 같다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(6), prefs: { ...full(), rpMemorySelectionMode: 'smart', _v55FullMemoryRestored: true }, room: { rpMemory: memory() } });
  await enterRoom(page);
  await page.evaluate(() => document.getElementById('btnRpHelperMonitor').click());
  await page.evaluate(() => document.getElementById('qBtnOpenFullRph').click());
  await expect(page.getByText('AI에게 붙여 보내는 장기기억의 최대 글자 수').first()).toBeAttached();
  await expect(page.getByText('골라 보내는 방식이라 쓰이지 않습니다')).toHaveCount(0);
});

test('전체 전달이면 그사이 바뀐 사실이 몇 개든 모두 보낸다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(20), prefs: full(), room: { rpMemory: memory() } });
  await enterRoom(page);
  await talk(page, '첫 말.');
  await page.evaluate(() => {
    const room = window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1');
    for (let i = 0; i < 15; i++) room.rpMemory.facts.push({ id: `n${i}`, title: `새 정보 ${i}`, statement: `항구의 ${i}번 배는 밤에 떠난다.`, knows: ['마틴'], enabled: true });
  });
  await talk(page, '둘째 말.');
  const sent = textOf((await chats(api))[1]);
  for (let i = 0; i < 15; i++) expect(sent).toContain(`항구의 ${i}번 배는 밤에 떠난다. [마틴: 알고 있음]`);
});

test('긴 상황표는 기억 상한과 상관없이 전부 보내고, 이어지는 요청의 앞부분은 같다', async ({ page }) => {
  const m = bigRoom(60);
  m.currentSituation = Array.from({ length: 12 }, (_, i) => `## ${i + 1}. 항목 ${i}\n${`상태 ${i}번 내용이다. `.repeat(45)}`).join('\n\n');
  const api = await openApp(page, { turns: makeTurns(60), prefs: full(30000), room: { rpMemory: m } });
  await enterRoom(page);
  for (const t of ['첫 말.', '둘째 말.']) await talk(page, t);
  const [a, b] = (await chats(api)).map(textOf);
  for (let i = 0; i < 12; i++) expect(a.split(`상태 ${i}번 내용이다. `).length, `항목 ${i}`).toBeGreaterThanOrEqual(45);
  let same = 0;
  while (a[same] === b[same]) same++;
  expect(same / b.length).toBeGreaterThan(0.75);
});

test('처음부터 다시 정리할 글은 원본 지침을 쓰고, 받은 답을 그대로 읽는다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(10), room: { rpMemory: memory() } });
  const r = await page.evaluate((LONG) => {
    const RP = window.DearestRpHelper;
    const { state } = window.__dearestPainterBridge;
    const room = state.rooms.find((x) => x.id === 'room1');
    const kit = RP.buildManualFullRebuildKit({ story: state.stories[0], room, persona: state.personas[0], prefs: state.prefs });
    const reply = {
      format: 'rph-rebuild-2.3', version: 4,
      stateSections: [{ title: '현재 장소', body: '등대 지하실' }],
      events: [{ date: { kind: 'exact', display: '2026년 3월 1일' }, title: '다시 쓴 사건', summary: LONG, keywords: [] }],
      threads: [{ kind: 'promise', title: '돌아오기', status: 'open', who: ['하린'] }, { kind: 'goal', title: '문 열기', status: 'closed', closed: { type: 'broken', how: '열쇠가 부러졌다.' } }],
      timeline: [{ when: '봄', title: '만남', line: '처음 만났다.' }],
      people: [{ name: '가브리엘', identity: '등대지기' }],
      facts: [{ title: '문의 비밀', content: '문은 안에서 잠겼다.', knows: ['가브리엘'], misbelieves: [{ who: '하린', believes: '밖에서 잠겼다' }] }],
      references: [{ type: 'place', title: '지하실', content: '차고 습하다.' }],
      speech: [{ speaker: '가브리엘', target: '하린', address: '아가씨', register: 'formal' }],
      concealments: [{ holder: '가브리엘', target: '하린', fact_title: '문의 비밀', active: true, scope: '모른 척함' }],
      relationships: [{ speaker: '가브리엘', target: '하린', current: '아낀다.', trajectory: '신뢰', unresolved: '' }],
    };
    const mem = RP.parseSummaryReplyToMemory(JSON.stringify(reply), kit.baseMem, 10, 0, kit.parseOpts);
    return { guide: kit.instructionPrompt, mem };
  }, LONG);
  expect(r.guide).toContain('rph-rebuild-2.3');
  expect(r.guide).toContain('내가 적은 글이다.'); // 직접 고친 카드는 남기고 참고로 보낸다
  const m = r.mem;
  expect(m.summaryCards.map((c) => c.title)).toEqual(['2026년 3월 4일｜등대의 밤', '2026년 3월 1일｜다시 쓴 사건']);
  expect(m.summaryCards[1].summary).toBe(LONG);
  expect(m.currentSituation).toBe('## 1. 현재 장소\n등대 지하실');
  expect(m.threadsList.map((t) => [t.title, t.status, t.closedType])).toEqual([['돌아오기', 'open', ''], ['문 열기', 'closed', '실패']]);
  expect(m.facts[0]).toMatchObject({ knows: ['가브리엘'], misbelieves: [{ who: '하린', believes: '밖에서 잠겼다' }], concealments: [{ hider: '가브리엘', target: '하린', scope: '모른 척함' }] });
  expect(m.speechRows[0].reg).toBe('존댓말');
  expect(m.pendingLore[0]).toMatchObject({ title: '지하실', type: 'place' });
});

test('자동 정리가 만든 자료만 다시 고치고, 사용자가 손댄 자료는 그대로 둔다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const RP = window.DearestRpHelper;
    const room = { rpMemory: RP.createEmptyMemory(), lorebook: [{ id: 'mine', title: '등대', type: 'place', body: '내가 쓴 글', keywords: ['등대'], enabled: true }] };
    const go = (upsert) => {
      room.rpMemory = RP.parseSummaryReplyToMemory(JSON.stringify({ memory: { references: { upsert } } }), room.rpMemory, 4, 0, { scope: 'memory', lorebook: room.lorebook });
      RP.settleLore(room);
      return room.lorebook.map((c) => `${c.title}:${c.body}`);
    };
    const first = go([{ ref: 'NEW_REF_1', type: 'place', title: '등대', content: '바꾸면 안 됨' }, { ref: 'NEW_REF_2', type: 'item', title: '열쇠', content: '놋쇠' }]);
    const second = go([{ ref: 'ref_0', type: 'item', title: '열쇠', content: '놋쇠, 지하실용' }]);
    room.lorebook[1].body = '직접 고침';
    return { first, second, third: go([{ ref: 'NEW_REF_1', type: 'item', title: '열쇠', content: '또 바꿈' }]), left: 'pendingLore' in room.rpMemory };
  });
  expect(r.first).toEqual(['등대:내가 쓴 글', '열쇠:놋쇠']);
  expect(r.second).toEqual(['등대:내가 쓴 글', '열쇠:놋쇠, 지하실용']);
  expect(r.third).toEqual(['등대:내가 쓴 글', '열쇠:직접 고침']);
  expect(r.left).toBe(false);
});

test('인물 칸에서 누가 무엇을 아는지 보고 고치면 다음 요청에 들어간다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(20), prefs: full(), room: { rpMemory: memory() } });
  await enterRoom(page);
  await page.evaluate(() => document.querySelector('#btnRpHelperMonitor').click());
  await page.evaluate(() => document.querySelector('#qBtnOpenFullRph').click());
  await page.evaluate(() => document.querySelector('[data-rphtab="cognition"], [data-rphtab="cog"], [data-rphtab="people"]').click());
  const pane = page.locator('#rphPeoplePane');
  const who = (name) => page.locator('.rm-knowrow', { hasText: name });
  await expect(pane.locator('[data-fact] p').first()).toHaveText('편지는 마틴의 서랍 안에 있다.');
  await pane.locator('[data-mem="ftEdit"]').first().click();
  await expect(who('하린').locator('select')).toHaveValue('unaware');
  await who('하린').locator('select').selectOption('misbelieves');
  await who('하린').locator('input').fill('마틴이 태웠다고 믿는다');
  await page.locator('#rmSave').click();
  await expect(page.locator('#rmSave')).toHaveCount(0);
  await pane.locator('[data-mem="ftNew"]').click();
  await page.locator('#rmTitle').fill('창고의 주인');
  await page.locator('#rmText').fill('창고는 소피의 것이다.');
  await who('가브리엘').locator('select').selectOption('aware');
  await page.waitForTimeout(450);
  await page.locator('#rmSave').click();
  await expect.poll(async () => (await storedRoom(page)).rpMemory.facts.length).toBe(2);
  const facts = (await storedRoom(page)).rpMemory.facts;
  expect(facts[0]).toMatchObject({ knows: ['마틴'], doesNotKnow: [], misbelieves: [{ who: '하린', believes: '마틴이 태웠다고 믿는다' }] });
  expect(facts[1]).toMatchObject({ title: '창고의 주인', statement: '창고는 소피의 것이다.', knows: ['가브리엘'] });
  const wide = await page.evaluate(() => { const el = document.querySelector('#rphPeoplePane [data-fact]'); return el.getBoundingClientRect().right <= window.innerWidth + 1 && el.getBoundingClientRect().width > 200; });
  expect(wide).toBe(true);
  await page.evaluate(() => document.querySelectorAll('#modalRoot:not([hidden])').forEach((m) => { m.hidden = true; }));
  await talk(page, '창고로 갔다.');
  const sent = textOf((await chats(api))[0]);
  expect(sent).toContain('마틴이 태웠다고 믿는다');
  expect(sent).toContain('창고의 주인: 창고는 소피의 것이다. [가브리엘: 알고 있음]');
});

test('영문 압축은 원본 기본값인 꺼짐으로 한 번만 되돌리고, 다시 켜면 그대로 둔다', async ({ page }) => {
  await openApp(page, { prefs: { rpEnPackEnabled: true, _v534EnPackDefaultOn: true } });
  await expect.poll(async () => (await storedPrefs(page)).rpEnPackEnabled).toBe(false);
  const on = await page.evaluate(() => { const s = window.__dearestPainterBridge.state; return [s.prefs.rpEnPackEnabled, s.prefs._v5511EnPackOff]; });
  expect(on).toEqual([false, true]);
});

test('첫 글에 프롤로그 표시가 없는 방도 정리할 때 빠지는 턴이 없다', async ({ page }) => {
  const turns = makeTurns(30);
  turns[0].prologue = false; // 크랙에서 가져온 방 가운데 이런 방이 있다
  await openApp(page, { turns, prefs: full() });
  await enterRoom(page);
  const rpOf = (scope, back) => page.evaluate(({ scope, back }) => {
    const { state } = window.__dearestPainterBridge;
    const RP = window.DearestRpHelper;
    const room = { ...state.rooms.find((r) => r.id === 'room1') };
    const total = RP.countConfirmedRoomTurns(room);
    const at = total - back;
    room.rpMemory = { ...room.rpMemory, lastSummarizedTurn: at, lastMemorySummarizedTurn: at, lastObserveSummarizedTurn: at };
    const k = RP.buildSummaryPromptForRoom({ story: state.stories[0], room, persona: state.personas[0], scope, prefs: state.prefs });
    return [total, k.summarizedRangeCount];
  }, { scope, back });
  expect(await rpOf('observe', 2)).toEqual([31, 2]);
  expect(await rpOf('memory', 4)).toEqual([31, 4]);
  expect(await rpOf('all', 25)).toEqual([31, 25]);
  // 표시가 있는 방은 전과 같다
  await page.evaluate(() => { window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1').turns[0].prologue = true; });
  expect(await rpOf('observe', 2)).toEqual([30, 2]);
});