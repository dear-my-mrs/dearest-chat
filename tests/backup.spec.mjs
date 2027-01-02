import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openApp, enterRoom, makeTurns, storedRoom, readStore } from './helpers.mjs';

// 원본 RP 도우미 백업을 가져오고 내보낼 때 글자 하나도 잃지 않는지 본다.
const LOG = '머리말 한 줄\n\n[2026년 3월 1일｜부두의 약속]\n가브리엘이  열쇠를 맡겼다.\n\n\n둘은 오래 이야기했다.\n\n[2026년 3월 4일｜등대의 밤]\n- 마틴이 편지를 숨겼다.\t끝\n\n[날짜 미상｜오래된 소문]\n창고에 유령이 있다.  ';
const room = (id, title, over = {}) => ({
  chatId: id, apiChatId: id, label: title, backupDisplayName: title, maxChars: 50000, _rev: 7, _epoch: 'e-1', 새필드: { 깊은: [null, false, 0, '', '  ', [], {}] },
  slots: [
    { id: 'currentState', title: '현재 상황', group: 'fixed', enabled: true, content: '## 1. 장소\r\n부두 창고 앞 😀 "따옴표"', retentionTurns: 0, aliases: [], 모르는값: '0012' },
    { id: 'logSummary', title: '사건 일지', group: 'fixed', enabled: true, content: LOG, retentionTurns: 0, aliases: [] },
    { id: 'extra-default', title: '기타', group: 'extra', enabled: true, content: '', retentionTurns: 0, aliases: [] },
    { id: 'char-1', title: '노아', group: 'character', enabled: false, content: '조용한 소년. {{user}}와 친하다.', retentionTurns: 0, aliases: ['노아', 'Noah'] },
  ],
  injectionPolicy: { version: 3, currentStateEvery: 1, cognitionEvery: 1, logEvery: 1, loreEvery: 1, characterEvery: 1, extraEvery: 1, timelineEvery: 0 },
  loreConfig: { enabled: true, maxEntries: 4, budgetChars: 4800, semanticEnabled: false }, relationshipConfig: { enabled: true, budget: 3 }, speechConfig: { version: 1, enabled: false },
  autoLogPinnedKeys: [], autoLogExcludedKeys: [], manualLogSelectedKeys: [], activeLorePackIds: ['lore:auto:' + id, 'lore:shared'], autoCharacterLibraryId: '', lastExtraLibraryId: '',
  threads: [{ id: 'th_1', kind: 'promise', title: '열쇠 돌려주기', detail: '봄이 오기 전', who: ['cg_aaaaaaaaaaaaaaaa', 'cg_ffffffffffffffff'], due: '', status: 'open', origin: 'auto', enabled: true, opened: { date: { kind: 'unknown', display: '날짜 미상' }, evidence: 'x', messageId: 'm1', turn: 3 }, closed: null, updatedTurn: 3 }],
  timeline: [{ id: 'tl_1', when: '2026년 3월 1일', title: '첫 만남', line: '부두에서 만났다.', names: ['하린'], origin: 'auto', enabled: false, updatedTurn: 1 }],
  relationships: [
    { current: '믿지만 걱정한다.', trajectory: '', unresolved: '', manual: true, enabled: true, updatedAt: 1767000000000, speaker: '가브리엘', target: '하린', speakerActorId: 'cg_bbbbbbbbbbbbbbbb', targetActorId: 'cg_aaaaaaaaaaaaaaaa', speakerPC: false, targetPC: true, speakerAliases: [], targetAliases: [], id: 'rel-1', pinned: false },
    { current: '서먹하다.', trajectory: '', unresolved: '', manual: true, enabled: false, updatedAt: 1767000000001, speaker: '하린', target: '가브리엘', speakerPC: true, targetPC: false, speakerAliases: [], targetAliases: [], id: 'rel-2', pinned: true },
  ],
  speechRelations: [{ id: 'speech-1', speaker: '가브리엘', target: '하린', address: '아가씨', register: 'honorific', note: '짧게 끊는다', revision: 2, effectiveTurnSeq: 4, effectiveMessageId: 'm2', source: 'manual', active: true, updatedAt: 1767000000000 }],
  unified: { enabled: true, memoryCursorMessageId: 'm9', observeCursorMessageId: 'm9', settings: { memoryEvery: 4 } }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-06-01T00:00:00.000Z', ...over,
});
const lib = (scopeId, ownerChatId, entry) => ({ scopeId, kind: 'lore', format: 'rph-lore-pack', schemaVersion: 1, name: scopeId, description: '', entries: [entry], autoManaged: scopeId.includes('auto'), ownerChatId, revision: 3, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' });
const card = (id, name, full, auto) => ({ id, name, type: 'item', triggers: ['열쇠', '지하실'], summary: { full, compact: full, micro: '짧게' }, inject: { full, compact: full, micro: '짧게' }, anchor: false, enabled: true, priority: 0, entities: [], notes: '', updatedAt: 1, speechRule: null, autoManaged: auto, userProtected: false, embedding: { model: 'x', v: [0.1, -2e-7, 1.0] } });
const cog = (id) => ({
  id, historyPolicy: 'stable-user-v1', rev: 5, editRev: 1, enabled: true,
  actors: [{ id: 'cg_aaaaaaaaaaaaaaaa', name: '하린', aliases: [], isPlayer: true, automatic: false, archived: false }, { id: 'cg_bbbbbbbbbbbbbbbb', name: '가브리엘', aliases: ['갭'], isPlayer: false, automatic: true, archived: false, identity: '등대지기' }, { id: 'cg_cccccccccccccccc', name: '지난 사람', aliases: [], isPlayer: false, automatic: true, archived: true }],
  facts: [{ id: 'cg_f1f1f1f1f1f1f1f1', label: '편지의 행방', content: '편지는 서랍 안에 있다.', type: 'other', automatic: true, archived: false, injectionMode: 'auto', pinned: false }, { id: 'cg_f2f2f2f2f2f2f2f2', label: '치운 사실', content: '보관한 글.', type: 'other', automatic: true, archived: true, injectionMode: 'auto', pinned: false }],
  state: { knowledge: { cg_aaaaaaaaaaaaaaaa: { cg_f1f1f1f1f1f1f1f1: 'unaware' }, cg_bbbbbbbbbbbbbbbb: { cg_f1f1f1f1f1f1f1f1: 'aware' } }, knowledgeDetail: {}, concealments: [{ holderId: 'cg_bbbbbbbbbbbbbbbb', targetId: 'cg_aaaaaaaaaaaaaaaa', factId: 'cg_f1f1f1f1f1f1f1f1', active: true, scope: '', publicName: '' }], present: ['cg_aaaaaaaaaaaaaaaa'], catalog: { actors: ['cg_bbbbbbbbbbbbbbbb'], facts: ['cg_f1f1f1f1f1f1f1f1'] }, evidence: {} },
  snapshots: {}, contextMode: 'smart', updated: 1767000000000,
});
const data = () => ({
  _rpHelperBackup: true, backupSchema: 3, version: '3.1.12', exportedAt: '2026-06-02T00:00:00.000Z',
  rooms: [room('c1', '항구 이야기'), room('c2', '둘째 방', { threads: [], timeline: [] })],
  characterLibraries: [lib('lore:auto:c1', 'c1', card('lore-entry:a', '놋쇠 열쇠', '등대 지하실 문을 여는 열쇠.', true)), lib('lore:shared', '', card('lore-entry:s', '공용 자료', '모두가 쓰는 글.', false)), lib('lore:auto:c2', 'c2', card('lore-entry:b', '둘째 자료', '둘째 글.', true))],
  cognitionRooms: [cog('c1'), cog('c2')],
  runtime: [{ id: 'rt-1', kind: 'x', 큰수: '@@BIG@@' }], autoHistory: [{ id: 'h-1', rows: [1, 2, 3] }],
  guides: { apiCommon: { format: 9, isCustom: false, baseVersion: 5, text: '' } }, defaultExtraPreset: { version: 1, updatedAt: '', items: [] }, cognitionSettings: { auto: true, budget: 1000 }, 미래필드: { a: 1 },
});
// 사람이 들여쓴 파일, 큰 숫자, 유니코드 이스케이프까지 섞는다
const fileText = (space = 2, d = data()) => JSON.stringify(d, null, space).replace('"@@BIG@@"', '12345678901234567890.10').replace('모두가', '\\ubaa8\\ub450가') + (space ? '\n' : '');
const press = async (page, sel) => { await page.locator(sel).first().waitFor({ state: 'attached' }); await page.evaluate((s) => document.querySelector(s).click(), sel); };
const openTools = async (page, tab = 'tools') => {
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await press(page, `[data-rphtab="${tab}"]`);
};
const choose = async (page, text, name = 'RP도우미_백업_2026-06-02.json') => page.locator('#rphInpImportFile').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text, 'utf8') });
const restore = async (page, text, labels) => {
  await choose(page, text);
  await expect(page.locator('#rphRestoreSheet')).toBeVisible();
  for (const l of labels) await page.locator('.rph-pick', { hasText: l }).locator('input').check();
  await page.locator('#rphBtnRestorePicked').click();
  await expect(page.locator('#rphRestoreSheet')).toHaveCount(0);
};
const exported = async (page) => {
  await press(page, '[data-rphtab="tools"]');
  const [dl] = await Promise.all([page.waitForEvent('download'), press(page, '#rphBtnExportJson')]);
  expect(dl.suggestedFilename()).toMatch(/^RP도우미_백업_\d{4}-\d\d-\d\d\.json$/);
  return fs.readFileSync(await dl.path(), 'utf8');
};
// 두 값이 다른 자리를 모두 적는다
const diff = (a, b, at = '') => {
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => diff(a[k], b[k], `${at}.${k}`));
  return Object.is(a, b) ? [] : [at.slice(1)];
};
const room1 = { turns: makeTurns(6), room: { lorebook: [{ id: 'mine', title: '내 자료', body: '내가 적은 글', enabled: true }] } };

test('고치지 않은 백업은 가져와서 다시 내보내도 바이트까지 같다', async ({ page }) => {
  await openApp(page, room1);
  await enterRoom(page);
  await openTools(page);
  const text = fileText(2);
  await restore(page, text, ['항구 이야기']);
  const r = await storedRoom(page);
  expect(r.turns).toHaveLength(7); // 대화는 그대로
  expect(r.sourceChatId).toBe('c1');
  expect(r.rpMemory.summaryCards.map((c) => c.title)).toEqual(['2026년 3월 1일｜부두의 약속', '2026년 3월 4일｜등대의 밤', '오래된 소문']);
  expect(r.rpMemory.relations.map((x) => x.enabled !== false)).toEqual([true, false]);
  expect(r.rpMemory.facts.map((f) => f.title)).toEqual(['편지의 행방']);
  expect(r.rpMemory.threadsList[0].who).toEqual(['하린']); // 찾을 수 없는 번호는 원본처럼 보이지 않는다
  expect(r.rpFlags).toMatchObject({ useTimeline: false, useSpeech: false, useFeelings: true, useThreads: true });
  expect(r.lorebook.map((c) => c.title).sort()).toEqual(['공용 자료', '내 자료', '놋쇠 열쇠'].sort());

  // 이 방에만 있던 자료를 지우면 백업과 같은 상태다
  await page.evaluate(async () => { const R = window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1'); R.lorebook = R.lorebook.filter((c) => c.id !== 'mine'); await window.DearestStorage.saveRoom(R); });
  expect(await exported(page)).toBe(text);

  // 모든 탭을 열었다 닫고 새로고침해도 그대로다
  for (const [t, attr, subs] of [['memory', 'memsub', ['state', 'log', 'threads', 'timeline', 'extra', 'cards']], ['cognition', 'cogsub', ['people', 'speech', 'relationships', 'chars', 'review']], ['lore', '', []], ['threads', '', []], ['check', '', []], ['tools', '', []]]) {
    await press(page, `[data-rphtab="${t}"]`);
    for (const k of subs) await press(page, attr === 'cogsub' ? `#rphPeoplePane [data-mem="tab"][data-arg="${k}"]` : `[data-rph-${attr}="${k}"]`);
  }
  await page.reload();
  await page.waitForFunction(() => window.__dearestPainterBridge?.state?.rooms?.length > 0);
  await enterRoom(page);
  await openTools(page);
  expect(await exported(page)).toBe(text);
});

test('하나를 고치면 그 자리와 저장 시각만 달라진다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(6) });
  await enterRoom(page);
  await openTools(page);
  const text = fileText(0);
  await restore(page, text, ['항구 이야기']);
  await press(page, '[data-rphtab="memory"]');
  await press(page, '[data-rph-memsub="log"]');
  await press(page, '[data-mem="rawLog"]');
  await expect(page.locator('#rmText')).toHaveValue(/머리말 한 줄[\s\S]*\[2026년 3월 4일｜등대의 밤\]\n- 마틴이 편지를 숨겼다/);
  const log = await page.locator('#rmText').inputValue();
  await page.locator('#rmText').fill(log.replace('마틴이 편지를 숨겼다.', '마틴이 편지를 태웠다.'));
  await press(page, '#rmSave');
  await expect(page.locator('#rmText')).toHaveCount(0);
  const out = JSON.parse(await exported(page));
  const src = JSON.parse(text);
  expect(diff(src, out).sort()).toEqual(['exportedAt', 'rooms.0.slots.1.content', 'rooms.0.updatedAt'].sort());
  expect(out.rooms[0].slots[1].content).toContain('마틴이 편지를 태웠다.');
  expect(out.rooms[0].slots[1].content).toContain('가브리엘이  열쇠를 맡겼다.\n\n\n둘은 오래 이야기했다.');
  expect((await storedRoom(page)).rpMemory.eventLog).not.toContain('마틴');

  // 관계를 켜고, 호칭을 고치고, 전달 스위치를 바꾼다
  await press(page, '[data-rphtab="cognition"]');
  await press(page, '#rphPeoplePane [data-mem="tab"][data-arg="relationships"]');
  const second = (await storedRoom(page)).rpMemory.relations[1];
  await press(page, `#rphPeoplePane .rm-card [data-arg*="${second.id}"]`);
  await press(page, `#rphPeoplePane [data-mem="relEdit"][data-arg="${second.id}"]`);
  await press(page, '#rmOn');
  await press(page, '#rmSave');
  await expect(page.locator('#rmSave')).toHaveCount(0);
  await press(page, '#rphPeoplePane [data-mem="tab"][data-arg="speech"]');
  await press(page, '#rphPeoplePane [data-mem="spEdit"]');
  await page.locator('#rmAddress').fill('아씨');
  await page.waitForTimeout(450);
  await press(page, '#rmSave');
  await expect(page.locator('#rmSave')).toHaveCount(0);
  await press(page, '[data-rphtab="check"]');
  await press(page, '#rphSwSpeech');
  await expect.poll(async () => (await storedRoom(page)).rpFlags.useSpeech).toBe(true);
  const two = JSON.parse(await exported(page));
  expect(diff(out, two).filter((k) => !/exportedAt|updatedAt|revision/.test(k)).sort()).toEqual(['rooms.0.relationships.1.enabled', 'rooms.0.speechConfig.enabled', 'rooms.0.speechRelations.0.address'].sort());
  expect(two.rooms[0].speechRelations[0].address).toBe('아씨');

  // 내보낸 파일을 다시 가져와 내보내면 같은 파일이다
  const again = JSON.stringify(two);
  await restore(page, again, ['항구 이야기']);
  expect(await exported(page)).toBe(again);
});

test('꺼 둔 팩은 꺼진 채로 오고, 팩과 자료를 고치면 그 자리만 달라진다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(6) });
  await enterRoom(page);
  await openTools(page);
  const d = data();
  d.rooms[0].activeLorePackIds = ['lore:auto:c1'];
  d.characterLibraries.push(lib('lore:mine', 'c1', card('lore-entry:m', '꺼 둔 자료', '꺼 둔 글.', false)));
  const text = fileText(0, d);
  await restore(page, text, ['항구 이야기']);
  const r = await storedRoom(page);
  expect(r.lorePacks.map((p) => [p.id, p.on])).toEqual(expect.arrayContaining([['lore:auto:c1', true], ['lore:mine', false]]));
  expect(await page.evaluate(() => window.DearestLorePacks.activeCards(window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1')).map((c) => c.title))).toEqual(['놋쇠 열쇠']);
  expect(await exported(page)).toBe(text);

  await press(page, '[data-rphtab="lore"]');
  await press(page, '[data-pack-on="lore:mine"]');
  await expect.poll(async () => (await storedRoom(page)).lorePacks.find((p) => p.id === 'lore:mine').on).toBe(true);
  const one = JSON.parse(await exported(page));
  expect(diff(JSON.parse(text), one).filter((k) => !/exportedAt|updatedAt/.test(k))).toEqual(['rooms.0.activeLorePackIds.1']);
  expect(one.rooms[0].activeLorePackIds).toEqual(['lore:auto:c1', 'lore:mine']);

  await press(page, '[data-rphtab="lore"]');
  await press(page, '[data-mem="fold"][data-arg="lp-lore:mine"]');
  await press(page, '[data-mem="fold"][data-arg="le-lore:mine|lore-entry:m"]');
  await press(page, '[data-mem="enEdit"][data-arg="lore:mine|lore-entry:m"]');
  await page.locator('#rmTitle').fill('새 이름');
  await page.locator('#rmSave').click();
  await expect.poll(async () => (await storedRoom(page)).lorebook.find((c) => c.id === 'lore-entry:m').title).toBe('새 이름');
  const two = JSON.parse(await exported(page));
  expect(diff(one, two).filter((k) => !/exportedAt|updatedAt|revision/.test(k))).toEqual(['characterLibraries.3.entries.0.name']);

  page.on('dialog', (x) => x.accept());
  await press(page, '[data-rphtab="lore"]');
  await press(page, '[data-mem="packEdit"][data-arg="lore:mine"]');
  await page.locator('#rmDel').click();
  await expect.poll(async () => (await storedRoom(page)).lorePacks.some((p) => p.id === 'lore:mine')).toBe(false);
  const three = JSON.parse(await exported(page));
  expect(three.characterLibraries.map((l) => l.scopeId)).toEqual(['lore:auto:c1', 'lore:shared', 'lore:auto:c2']);
  expect(three.rooms[0].activeLorePackIds).toEqual(['lore:auto:c1']);
});
test('여러 방을 골라 복원하고, 꺼 둔 기억은 보내지 않는다', async ({ page }) => {
  const api = await openApp(page, { ...room1, prefs: { rpMemorySelectionMode: 'all', rpSendAllMemory: true } });
  await enterRoom(page);
  await openTools(page);
  await choose(page, fileText(0));
  await expect(page.locator('.rph-pick[data-rph-room], .rph-pick:has([data-rph-room])')).toHaveCount(2);
  await expect(page.locator('.rph-pick', { hasText: '공용 지침·프리셋·인지 설정 복원' })).toHaveCount(1);
  await expect(page.locator('.rph-pick .tag').first()).toHaveText('신규');
  await expect(page.locator('#rphBtnRestorePicked')).toBeDisabled();
  await press(page, '[data-rph-pickset="all"]');
  await expect(page.locator('#rphPickCount')).toHaveText('3개 선택');
  await page.locator('#rphBtnRestorePicked').click();
  await expect(page.locator('#rphRestoreSheet')).toHaveCount(0);
  await page.waitForFunction(() => window.__dearestPainterBridge.state.rooms.length === 3);
  const made = await page.evaluate(() => window.__dearestPainterBridge.state.rooms.map((r) => [r.title, r.sourceChatId || '', r.characterSlots?.length || 0]));
  expect(made).toEqual(expect.arrayContaining([['항구 이야기', 'c1', 1], ['둘째 방', 'c2', 1]]));
  expect((await storedRoom(page)).sourceChatId || '').toBe(''); // 여럿을 고르면 보던 방은 건드리지 않는다

  const sent = await page.evaluate(() => {
    const room = window.__dearestPainterBridge.state.rooms.find((r) => r.sourceChatId === 'c1');
    const c = window.DearestRpHelper.buildApiMemoryCarriers(room, { userName: '하린' }, { sendAll: true, maxChars: 50000 });
    return JSON.stringify(c);
  });
  for (const s of ['믿지만 걱정한다', '마틴이 편지를 숨겼다', '편지는 서랍 안에 있다', '봄이 오기 전']) expect(sent, s).toContain(s);
  for (const s of ['서먹하다', '아가씨', '첫 만남', 'cg_']) expect(sent, s).not.toContain(s);
  expect(await api.log()).toHaveLength(0);
});

test('깨졌거나 잘린 파일은 이유를 알리고 아무것도 바꾸지 않는다', async ({ page }) => {
  await openApp(page, { ...room1, room: { ...room1.room, rpMemory: { currentSituation: '지키고 싶은 글' } } });
  await enterRoom(page);
  await openTools(page);
  const before = JSON.stringify(await storedRoom(page));
  const bad = [fileText(0).slice(0, -40), fileText(0, (() => { const d = data(); d.rooms[1].chatId = 'c1'; return d; })()), fileText(0, (() => { const d = data(); d.cognitionRooms[0].state.present = ['없는 사람']; return d; })()), fileText(0, { ...data(), backupSchema: 9 })];
  for (const t of bad) {
    await choose(page, t);
    await expect(page.locator('#toastHost, .toast-host, .toast').filter({ hasText: /백업/ }).first()).toBeVisible();
    await expect(page.locator('#rphRestoreSheet')).toHaveCount(0);
  }
  expect(JSON.stringify(await storedRoom(page))).toBe(before);
});
