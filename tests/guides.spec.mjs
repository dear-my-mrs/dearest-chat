import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openApp, enterRoom, makeTurns, storedRoom, storedPrefs } from './helpers.mjs';

// 원본의 지침 고치기, 정리할 항목, 기본 프리셋, 공용 설정 백업이 실제 요청과 방에 쓰이는지 본다.
const press = async (page, sel) => { await page.locator(sel).first().waitFor({ state: 'attached' }); await page.evaluate((s) => document.querySelector(s).click(), sel); };
const openTab = async (page, tab, sub = '') => {
  if (!(await page.locator('[data-rphtab]').count())) { await page.locator('#btnRpHelperMonitor').click(); await page.locator('#qBtnOpenFullRph').click(); }
  await press(page, `[data-rphtab="${tab}"]`);
  if (sub) await press(page, sub);
};
const ask = (page, opt = {}) => page.evaluate((opt) => {
  const st = window.__dearestPainterBridge.state;
  const room = st.rooms.find((r) => r.id === 'room1');
  const r = window.DearestRpHelper.buildSummaryPromptForRoom({ story: st.stories[0], room, persona: st.personas[0], prefs: st.prefs, areas: window.DearestRphGuides.areas(), ...opt });
  return { system: r.systemPrompt, data: JSON.parse(r.userPrompt.split('\n\n[태어난')[0]), prompt: r.prompt };
}, opt);
const memory = {
  currentSituation: '## 1. 장소\n부두 창고',
  summaryCards: [{ id: 'c1', title: '[3월 1일] 부두의 약속', summary: '가브리엘이 열쇠를 맡겼다.', enabled: true }],
  threadsList: [{ id: 'th1', kind: 'promise', title: '열쇠 돌려주기', detail: '봄 전', status: 'open' }],
  timelineList: [{ id: 'tl1', when: '3월 1일', title: '첫 만남', line: '부두' }],
  actors: [{ id: 'a1', name: '가브리엘', role: '등대지기' }],
  facts: [{ id: 'f1', title: '편지', statement: '서랍에 있다.', knows: ['가브리엘'] }],
  relations: [{ id: 'r1', from: '가브리엘', to: '하린', relation: '믿는다' }],
  speechRows: [{ id: 's1', from: '가브리엘', to: '하린', address: '아가씨', reg: '존댓말' }],
};

test('지침을 고치면 다음 정리 요청에 그대로 들어가고 기본값으로 돌아온다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(4), room: { rpMemory: memory } });
  await enterRoom(page);
  const plain = await ask(page);
  await openTab(page, 'settings', '[data-rph-setsub="link"]');
  await press(page, '[data-rph-guides="api"]');
  await expect(page.locator('#rphGuideText')).toHaveValue(/공통|JSON|규칙/);
  await page.locator('#rphGuidePick').selectOption('apiMemory');
  const original = await page.locator('#rphGuideText').inputValue();
  await page.locator('#rphGuideText').fill(`${original}\n- 시험 줄: 날씨를 반드시 적는다.`);
  await page.locator('#rphGuidePick').selectOption('apiThreads');
  await page.locator('#rphGuideText').fill('복선 시험 지침');
  await page.locator('#rphGuideSave').click();
  await expect(page.locator('#rphGuideSheet')).toHaveCount(0);
  await expect(page.locator('[data-rphtab]:visible').first()).toBeVisible();
  const edited = await ask(page);
  expect(edited.system).toContain('- 시험 줄: 날씨를 반드시 적는다.');
  expect(edited.system).toContain('복선 시험 지침');
  expect(edited.data).toEqual(plain.data);

  await page.reload();
  await page.waitForFunction(() => window.__dearestPainterBridge?.state?.rooms?.length > 0);
  expect((await ask(page)).system).toBe(edited.system);
  await enterRoom(page);
  await openTab(page, 'settings', '[data-rph-setsub="link"]');
  await press(page, '[data-rph-guides="api"]');
  for (const id of ['apiMemory', 'apiThreads']) { await page.locator('#rphGuidePick').selectOption(id); await page.locator('#rphGuideDefault').click(); }
  await page.locator('#rphGuideSave').click();
  await expect(page.locator('#rphGuideSheet')).toHaveCount(0);
  expect((await ask(page)).system).toBe(plain.system);
  expect((await storedPrefs(page)).rphGuides).toEqual({});
});

test('빈 지침은 저장하지 않는다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(3) });
  await enterRoom(page);
  await openTab(page, 'tools');
  await press(page, '[data-rph-guides="external"]');
  await page.locator('#rphGuideText').fill('   ');
  await page.locator('#rphGuideSave').click();
  await expect(page.locator('#rphGuideSheet')).toBeVisible();
  expect((await storedPrefs(page))?.rphGuides).toBeUndefined();
});

test('끈 항목은 묻지도 받지도 않고 저장된 내용은 남는다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(4), room: { rpMemory: memory }, prefs: { rpAutoEnabled: true } });
  await enterRoom(page);
  await openTab(page, 'settings', '[data-rph-setsub="auto"]');
  for (const k of ['memoryEvents', 'observeFacts']) { await page.locator(`[data-rph-area="${k}"]`).uncheck(); await expect(page.locator(`[data-rph-area="${k}"]`)).not.toBeChecked(); }
  await expect(page.locator('[data-rph-area="memoryTimeline"]')).toBeDisabled(); // 사건 일지에 딸린 항목
  await expect(page.locator('[data-rph-area="observeConcealments"]')).toBeDisabled();
  const { system, data } = await ask(page);
  for (const k of ['events', 'event_index', 'timeline']) expect(data.memory[k]).toBeUndefined();
  for (const k of ['facts', 'concealments']) expect(data.observe[k]).toBeUndefined();
  expect(data.memory.state).toHaveLength(1);
  expect(data.observe.speech).toHaveLength(1);
  expect(system).toContain('[이번 요청에서 다루지 않는 영역]');
  expect(system).not.toContain('# 하위 작업 A:');
  expect(system).not.toContain('[연표 — timeline]');
  expect(system).toContain('# 하위 작업 B:');

  const after = await page.evaluate(() => {
    const st = window.__dearestPainterBridge.state;
    const room = st.rooms.find((r) => r.id === 'room1');
    const RP = window.DearestRpHelper;
    const q = RP.buildSummaryPromptForRoom({ story: st.stories[0], room, persona: st.personas[0], prefs: st.prefs, areas: window.DearestRphGuides.areas() });
    const reply = { memory: { events: { additions: [{ ref: 'NEW_EVENT_1', title: '몰래 넣은 사건', summary: '받으면 안 된다.' }] }, state: { sections: [{ ref: 'state_0', title: '장소', body: '등대' }], retired: [] } }, observe: { facts_upsert: [{ ref: 'NEW_FACT_1', title: 'x', content: '받으면 안 된다.' }] } };
    const m = RP.parseSummaryReplyToMemory(JSON.stringify(reply), room.rpMemory, 4, 0, { refs: q.refs });
    return { cards: m.summaryCards.length, facts: m.facts.length, sit: m.currentSituation };
  });
  expect(after).toMatchObject({ cards: 1, facts: 1 });
  expect(after.sit).toContain('등대');

  // 마지막 하나는 끌 수 없다
  for (const k of ['memoryState', 'memoryReferences']) await page.locator(`[data-rph-area="${k}"]`).uncheck();
  await expect(page.locator('[data-rph-area="memoryThreads"]')).toBeDisabled();
});

test('기본 프리셋은 새 방에 들어가고 이 방에도 적용할 수 있다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(3), room: { extraRules: [{ id: 'e1', title: '호칭', content: '존댓말을 지킨다.', enabled: false }] } });
  await enterRoom(page);
  await openTab(page, 'memory', '[data-rph-memsub="extra"]');
  await press(page, '[data-rph-presets="extra"]');
  await page.locator('#rphPresetLoad').click();
  await expect(page.locator('[data-preset] [data-p="title"]')).toHaveValue('호칭');
  await page.locator('#rphPresetAdd').click();
  await page.locator('[data-preset="1"] [data-p="title"]').fill('문체');
  await page.locator('[data-preset="1"] [data-p="content"]').fill('짧게 쓴다.');
  await page.locator('#rphPresetApply').click();
  await expect(page.locator('#rphPresetSheet')).toHaveCount(0);
  const r = await storedRoom(page);
  expect(r.extraRules.map((x) => [x.title, x.content, x.enabled])).toEqual([['호칭', '존댓말을 지킨다.', false], ['문체', '짧게 쓴다.', true]]);
  const made = await page.evaluate(() => window.DearestRphSheets.initialSlots());
  expect(made.extraRules.map((x) => x.title)).toEqual(['호칭', '문체']);
  expect(made.characterSlots).toEqual([]);
});

test('한 영역만 처음부터 정리하면 나머지 기억은 그대로다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(4), room: { rpMemory: { ...memory, summaryCards: [...memory.summaryCards, { id: 'c2', title: '고정', summary: '남긴다.', pinned: true, enabled: true }] } } });
  await enterRoom(page);
  const kits = await page.evaluate(() => {
    const st = window.__dearestPainterBridge.state;
    const room = st.rooms.find((r) => r.id === 'room1');
    return Object.fromEntries(['all', 'memory', 'observe', 'relations'].map((scope) => {
      const k = window.DearestRpHelper.buildManualFullRebuildKit({ story: st.stories[0], room, persona: st.personas[0], scope });
      return [scope, { text: k.instructionPrompt, mem: k.baseMem, opts: k.parseOpts }];
    }));
  });
  expect(kits.memory.mem.summaryCards.map((c) => c.id)).toEqual(['c2']);
  expect(kits.memory.mem.facts).toHaveLength(1);
  expect(kits.observe.mem.facts).toHaveLength(0);
  expect(kits.observe.mem.summaryCards).toHaveLength(2);
  expect(kits.relations.mem.relations).toHaveLength(0);
  expect(kits.relations.mem.speechRows).toHaveLength(1);
  expect(kits.memory.text).toContain('"stateSections"');
  expect(kits.memory.text).not.toContain('"facts"');
  expect(kits.relations.text).toContain('rph-relationship-rebuild');
  const rel = await page.evaluate((mem) => {
    const reply = { format: 'rph-relationship-rebuild', version: 1, people: [{ name: '가브리엘', aliases: [], isPlayer: false }], relationships: [{ speaker: '가브리엘', target: '하린', current: '아낀다.', trajectory: '', unresolved: '' }] };
    const m = window.DearestRpHelper.parseSummaryReplyToMemory(JSON.stringify(reply), mem, 4, 0, { scope: 'observe', userName: '하린' });
    return [m.relations.map((r) => r.relation), m.facts.length, m.speechRows.length, m.summaryCards.length];
  }, kits.relations.mem);
  expect(rel).toEqual([['아낀다.'], 1, 1, 2]);
});

test('공용 지침과 프리셋을 백업에서 복원하고 바이트까지 같게 내보낸다', async ({ page }) => {
  await openApp(page, { turns: makeTurns(3) });
  await enterRoom(page);
  await openTab(page, 'tools');
  const slots = { chatId: 'c1', label: '항구', _rev: 1, slots: [{ id: 'currentState', title: '현재 상황', group: 'fixed', enabled: true, content: '부두', retentionTurns: 0, aliases: [] }], updatedAt: '2026-06-01T00:00:00.000Z' };
  const guide = (isCustom, text = '') => ({ format: 'rph-guide', isCustom, baseVersion: '2.6.5', text });
  const text = JSON.stringify({
    _rpHelperBackup: true, backupSchema: 3, version: '3.1.13', rooms: [slots], characterLibraries: [], cognitionRooms: [], runtime: [], autoHistory: [],
    guides: { apiCommon: guide(false), apiDate: guide(true, '내 날짜 지침'), 옛지침: guide(true, '모르는 칸') },
    defaultExtraPreset: { version: 1, updatedAt: '2026-05-05T00:00:00.000Z', items: [{ id: 'preset-aaaaaaaa1', title: '문체', content: '짧게.', enabled: true, retentionTurns: 0, 더: 1 }] },
    cognitionSettings: { auto: true, budget: 1000, 미래: [1] },
  }, null, 1);
  await page.locator('#rphInpImportFile').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text, 'utf8') });
  await page.locator('.rph-pick', { hasText: '항구' }).locator('input').check();
  await page.locator('.rph-pick', { hasText: '공용 지침·프리셋·인지 설정 복원' }).locator('input').check();
  await page.locator('#rphBtnRestorePicked').click();
  await expect(page.locator('#rphRestoreSheet')).toHaveCount(0);
  const p = await storedPrefs(page);
  expect(Object.keys(p.rphGuides)).toEqual(['apiDate']);
  expect(p.rphPresets.extra.items[0].title).toBe('문체');
  expect(p.rphCognition).toEqual({ auto: true, budget: 1000, 미래: [1] });
  const save = async () => {
    await press(page, '[data-rphtab="tools"]');
    const [dl] = await Promise.all([page.waitForEvent('download'), press(page, '#rphBtnExportJson')]);
    return fs.readFileSync(await dl.path(), 'utf8');
  };
  expect(await save()).toBe(text);
  await page.evaluate(() => window.DearestRphGuides.save(window.__dearestPainterBridge.state.prefs, { apiDate: '바꾼 지침' }));
  const now = JSON.parse(await save());
  const was = JSON.parse(text);
  expect(now.guides.apiDate).toEqual({ format: 'rph-guide', isCustom: true, baseVersion: '2.6.7', text: '바꾼 지침' });
  expect({ ...now.guides, apiDate: 0 }).toMatchObject({ ...was.guides, apiDate: 0 });
  expect(now.defaultExtraPreset).toEqual(was.defaultExtraPreset);
});