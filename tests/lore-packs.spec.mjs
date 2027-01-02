import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openApp, enterRoom, makeTurns, storedRoom, storedPrefs, send, idle } from './helpers.mjs';

// 자료집 팩을 원본 RP 도우미처럼 켜고 끄고, 고치고, 나누고, 주고받을 수 있는지 본다.
const card = (id, packId, title, body, over = {}) => ({ id, packId, title, type: 'item', body, keywords: [title], anchor: false, enabled: true, updatedAt: 1, ...over });
const AUTO = 'lore:auto:room1';
const book = () => [
  card('a1', AUTO, '놋쇠 열쇠', '등대 지하실 문을 연다.', { auto: true }),
  card('a2', AUTO, '등대 지하실', '축축하고 어둡다.', { type: 'place', auto: true }),
  card('b1', 'lore:off', '비밀 항로', '꺼 둔 팩의 글이다.'),
  card('b2', 'lore:on', '항구 규칙', '밤에는 배를 띄우지 않는다.', { type: 'rule' }),
  card('c1', 'lore:else', '남의 자료', '다른 방에서 자란 글이다.', { auto: true }),
];
const packs = () => [
  { id: AUTO, name: '이 방의 진행형 자료', desc: '', on: true, auto: true, origin: null },
  { id: 'lore:off', name: '꺼 둔 묶음', desc: '', on: false, auto: false, origin: null },
  { id: 'lore:on', name: '켠 묶음', desc: '설명 글', on: true, auto: false, origin: null },
  { id: 'lore:else', name: '옆방 자료', desc: '', on: true, auto: true, origin: null, owner: 'other' },
];
const press = async (page, sel) => { await page.locator(sel).first().waitFor({ state: 'attached' }); await page.evaluate((s) => document.querySelector(s).click(), sel); };
const openLore = async (page, over = {}) => {
  const { room = {}, ...rest } = over;
  const api = await openApp(page, {
    turns: makeTurns(6),
    prefs: { rpMemorySelectionMode: 'all', rpSendAllMemory: true },
    room: { rpMemory: { currentSituation: '부두' }, rpMemoryEnabled: true, rpFlags: {}, lorebook: book(), lorePacks: packs(), ...room },
    ...rest,
  });
  await enterRoom(page);
  await openTab(page);
  return api;
};
const openTab = async (page) => {
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await press(page, '[data-rphtab="lore"]');
  await expect(page.locator('#rphLorePane')).toBeVisible();
};
const leave = async (page) => { await page.evaluate(() => document.querySelector('.rph-sw-shell [data-close-modal], #rphBtnClose')?.click()); await expect(page.locator('.rph-sw-shell')).toHaveCount(0); };
const pack = (page, id) => page.locator(`.rm-pack[data-key="lp-${id}"]`);
const act = (page, name, arg) => press(page, `#rphLorePane [data-mem="${name}"]${arg === undefined ? '' : `[data-arg="${arg}"]`}`);
const openCard = async (page, packId, id) => { if (!(await pack(page, packId).evaluate((e) => e.open))) await act(page, 'fold', `lp-${packId}`); await act(page, 'fold', `le-${packId}|${id}`); };
const loreOf = async (page, id) => (await storedRoom(page)).lorebook.find((c) => c.id === id);

test('켠 팩의 자료만 전부 보내고, 팩을 켜고 끄면 다음 요청이 바뀐다', async ({ page }) => {
  const api = await openLore(page);
  await expect(page.locator('#rphLorePane .rm-group > .rm-date b').filter({ hasText: /자료/ })).toHaveText(['이 방의 진행형 자료', '직접 관리·공용 자료', '다른 방 자료 · 복사 후 사용']);
  await expect(pack(page, AUTO)).toHaveAttribute('open', '');
  await expect(pack(page, 'lore:else')).toContainText('복사 필요');
  await expect(pack(page, 'lore:else').locator('[data-pack-on]')).toHaveCount(0);
  await leave(page);
  await send(page, '인사를 한다');
  await idle(page);
  const sent = JSON.stringify((await api.log()).at(-1).body);
  for (const s of ['등대 지하실 문을 연다', '축축하고 어둡다', '밤에는 배를 띄우지 않는다']) expect(sent, s).toContain(s);
  for (const s of ['꺼 둔 팩의 글이다', '다른 방에서 자란 글이다']) expect(sent, s).not.toContain(s);

  await openTab(page);
  await press(page, '[data-pack-on="lore:off"]');
  await expect.poll(async () => (await storedRoom(page)).lorePacks.find((p) => p.id === 'lore:off').on).toBe(true);
  await press(page, '[data-pack-on="lore:on"]');
  await expect.poll(async () => (await storedRoom(page)).lorePacks.find((p) => p.id === 'lore:on').on).toBe(false);
  await leave(page);
  await send(page, '다시 인사를 한다');
  await idle(page);
  const two = JSON.stringify((await api.log()).at(-1).body);
  expect(two).toContain('꺼 둔 팩의 글이다');
  expect(two).not.toContain('밤에는 배를 띄우지 않는다');
});

test('자료를 찾고, 고치면 보호되고, 켜고 끄기만 하면 자동으로 남는다', async ({ page }) => {
  await openLore(page);
  await page.evaluate(async () => { const r = window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1'); for (const c of r.lorebook) if (c.auto) c.autoSig = window.DearestOrganizer.loreSig(c); await window.DearestStorage.saveRoom(r); });
  await page.locator('#rphLoreFilter').fill('지하실');
  await expect(page.locator('#rphLoreFilter')).toBeFocused();
  await expect(page.locator('#rphLorePane .rm-pack')).toHaveCount(1);
  await expect(page.locator('#rphLorePane .rm-pack .rm-card')).toHaveCount(2);
  await act(page, 'clear');

  await openCard(page, AUTO, 'a1');
  await act(page, 'enEdit', `${AUTO}|a1`);
  await page.locator('#rmAnchor').check();
  await page.locator('#rmSave').click();
  await expect.poll(async () => (await loreOf(page, 'a1')).anchor).toBe(true);
  expect(await loreOf(page, 'a1')).toMatchObject({ auto: true });

  await act(page, 'enEdit', `${AUTO}|a1`);
  await page.locator('#rmFull').fill('');
  await page.locator('#rmSave').click();
  await expect(page.locator('#rmFull')).toBeVisible(); // 빈 내용은 저장되지 않는다
  await page.locator('#rmFull').fill('창고 문을 연다.');
  await page.locator('#rmCompact').fill('창고 열쇠');
  await page.waitForTimeout(450); // 저장 단추는 0.4초 안에 두 번 눌리지 않는다
  await page.locator('#rmSave').click();
  await expect.poll(async () => (await loreOf(page, 'a1')).body).toBe('창고 문을 연다.');
  expect(await loreOf(page, 'a1')).toMatchObject({ auto: false, prot: true, compact: '창고 열쇠', packId: AUTO });

  page.once('dialog', (d) => d.accept());
  await act(page, 'enFree', `${AUTO}|a1`);
  await expect.poll(async () => (await loreOf(page, 'a1')).auto).toBe(true);

  // 호칭·말투 자료는 같은 화자와 상대의 예전 규칙을 바꾼다
  for (const word of ['아가씨', '선장님']) {
    if (!(await pack(page, 'lore:on').evaluate((e) => e.open))) await act(page, 'fold', 'lp-lore:on');
    await act(page, 'enNew', 'lore:on');
    await page.locator('#rmTitle').fill('부르는 말');
    await page.locator('#rmType').selectOption('speech');
    await page.locator('#rmFrom').fill('마틴');
    await page.locator('#rmTo').fill('하린');
    await page.locator('#rmAddress').fill(word);
    await page.locator('#rmSave').click();
    await expect.poll(async () => (await storedRoom(page)).lorebook.filter((c) => c.speech).map((c) => c.speech.address)).toEqual([word]);
  }
});

test('팩을 만들고 나누고 지우고, 파일로 주고받는다', async ({ page }) => {
  await openLore(page);
  page.on('dialog', (d) => d.accept());
  await act(page, 'packNew');
  await page.locator('#rmTitle').fill('세력도');
  await page.locator('#rmSave').click();
  await expect.poll(async () => (await storedRoom(page)).lorePacks.map((p) => p.name)).toContain('세력도');
  const made = (await storedRoom(page)).lorePacks.find((p) => p.name === '세력도');
  await act(page, 'packEdit', made.id);
  await page.locator('#rmDel').click();
  await expect.poll(async () => (await storedRoom(page)).lorePacks.some((p) => p.id === made.id)).toBe(false);

  await act(page, 'split', AUTO);
  await page.locator('#rmFind').fill('지하실');
  await page.locator('#rmList input').first().check();
  await page.locator('#rmSave').click();
  await expect.poll(async () => (await storedRoom(page)).lorePacks.filter((p) => p.origin?.mode === 'split').length).toBe(1);
  const r = await storedRoom(page);
  const cut = r.lorePacks.find((p) => p.origin);
  const moved = r.lorebook.filter((c) => c.packId === cut.id);
  expect(moved).toHaveLength(1);
  expect(moved[0].auto).toBeFalsy();
  expect(r.lorebook).toHaveLength(5);

  await act(page, 'fold', 'lp-lore:on');
  const [dl] = await Promise.all([page.waitForEvent('download'), act(page, 'packExport', 'lore:on')]);
  expect(dl.suggestedFilename()).toBe('RP도우미_자료집_켠 묶음.json');
  const text = fs.readFileSync(await dl.path(), 'utf8');
  expect(JSON.parse(text)).toMatchObject({ scopeId: 'lore:on', kind: 'lore', name: '켠 묶음', autoManaged: false, entries: [{ id: expect.stringContaining('b2'), name: '항구 규칙', type: 'rule', inject: { full: '밤에는 배를 띄우지 않는다.' } }] });
  const take = async (body) => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), act(page, 'packImport')]); await fc.setFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(body) }); };
  await take(text);
  await expect.poll(async () => (await storedRoom(page)).lorePacks.filter((p) => p.name === '켠 묶음 사본' && p.origin?.mode === 'copy' && p.on).length).toBe(1);
  await take(text); // 같은 파일은 한 번만 들어온다
  await expect(page.locator('.toast', { hasText: '기존 사본 1개는 추가하지 않습니다' })).toBeVisible();
  expect((await storedRoom(page)).lorebook).toHaveLength(6);
  await take('{"_rpHelperBackup":true,"rooms":[]}');
  await expect(page.locator('.toast', { hasText: '자료집을 찾지 못했습니다' })).toBeVisible();
  expect((await storedRoom(page)).lorebook).toHaveLength(6);
});

test('글에서 만든 자료는 고른 팩에 들어가고, 같은 이름은 합쳐진다', async ({ page }) => {
  const api = await openLore(page, { room: { lorebook: [card('l1', 'lore:on', '등대', '옛 설명', { type: 'place', anchor: true, enabled: false })] } });
  await api.set({ summaryReply: JSON.stringify({ entries: [{ type: 'location', name: '등대', triggers: ['불빛'], summary: { full: '새 설명', compact: '짧은 설명', micro: '등대' } }, { type: 'object', name: '은빛 열쇠', triggers: ['열쇠'], body: '창고를 연다.' }, { type: 'speech', name: '호칭', speechRule: { speaker: '가브리엘', target: '하린', address: '항해사', register: 'honorific' } }] }) });
  await page.locator('#rphBtnLoreConvert').click();
  await page.locator('#rpLoreTarget').selectOption('lore:on');
  await page.locator('#rpLoreSrc').fill('등대는 항구 끝에 있다. 은빛 열쇠는 창고를 연다. 가브리엘은 하린을 항해사라고 부른다.');
  await page.locator('#rpLoreRun').click();
  await expect.poll(async () => (await storedRoom(page)).lorebook.length).toBe(3);
  const room = await storedRoom(page);
  expect(room.lorebook.find((c) => c.id === 'l1')).toMatchObject({ body: '새 설명', compact: '짧은 설명', anchor: true, enabled: false, packId: 'lore:on', type: 'place' });
  expect(room.lorebook.find((c) => c.speech).speech).toMatchObject({ speaker: '가브리엘', target: '하린', address: '항해사', register: 'honorific' });
  await expect(page.locator('#rphLorePane')).toBeVisible();
});

test('자료집 지금 정리: 읽고 나누는 동안은 부르지 않고, 적용해야 바뀐다', async ({ page }) => {
  const api = await openLore(page);
  await page.evaluate(async () => { const r = window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1'); for (const c of r.lorebook) if (c.auto) c.autoSig = window.DearestOrganizer.loreSig(c); r.lorebook[1] = { ...r.lorebook[1], auto: false, prot: true }; await window.DearestStorage.saveRoom(r); });
  const row = (ref, title, full, over = {}) => ({ ref, type: 'item', title, aliases: [], keywords: [title], full, compact: full, micro: full, anchor: false, ...over });
  await api.set({ summaryReply: JSON.stringify({ schema_version: '1', upsert: [row('NEW_REF_1', '놋쇠 열쇠', '새로 쓴 열쇠 설명'), row('NEW_REF_2', '등대 지하실', '바꾸면 안 되는 글', { type: 'place' }), row('NEW_REF_3', '빈 카드', '')] }) });
  await act(page, 'tidy');
  const go = (k) => page.locator(`.rm-sheet [data-do="${k}"]`);
  await go('read').click();
  await expect(go('run')).toBeVisible();
  await page.locator('#rmTidyCount').fill('2');
  await go('split').click();
  await expect(page.locator('#rmTidy .rm-pickrow')).toHaveCount(2);
  expect(await api.log()).toHaveLength(0);
  await go('run').click();
  await expect(go('apply')).toBeVisible();
  const log = await api.log();
  expect(log).toHaveLength(2);
  const asked = JSON.parse(log[1].body.messages.at(-1).content);
  expect(asked).toMatchObject({ segment: 2, segment_count: 2, history_review: false });
  expect(asked.existing.map((c) => c.title)).toEqual(['놋쇠 열쇠']);
  expect(asked.protected.map((c) => c.title)).toEqual(expect.arrayContaining(['등대 지하실', '항구 규칙']));
  expect(asked.rp).toHaveLength(3);
  expect((await loreOf(page, 'a1')).body).toBe('등대 지하실 문을 연다.'); // 아직 그대로
  await go('apply').click();
  await expect(page.locator('#rmTidy')).toContainText('적용 완료');
  const r = await storedRoom(page);
  expect(r.lorebook.filter((c) => c.packId === AUTO).map((c) => [c.title, c.body, Boolean(c.auto)]).sort()).toEqual([['놋쇠 열쇠', '새로 쓴 열쇠 설명', true], ['등대 지하실', '축축하고 어둡다.', false]].sort());
  expect(r.lorebook).toHaveLength(5);
  expect(r.rpMemory.loreHeld.map((h) => h.target.protectedTitle)).toContain('등대 지하실');

  // 읽은 뒤 자료가 바뀌면 덮어쓰지 않는다
  await go('read').click();
  await expect(go('run')).toBeVisible();
  await page.evaluate(async () => { const x = window.__dearestPainterBridge.state.rooms.find((v) => v.id === 'room1'); x.lorebook[0].title = '바뀐 이름'; await window.DearestStorage.saveRoom(x); });
  await go('run').click();
  await expect(page.locator('#rmTidy [role="alert"]')).toContainText('바뀌었습니다');
  expect(await api.log()).toHaveLength(2);
});

test('모든 방 공용 자료는 팩 하나로 보이고 이 방에서만 끌 수 있다', async ({ page }) => {
  const api = await openLore(page, { prefs: { rpMemorySelectionMode: 'all', rpSendAllMemory: true, globalLorebook: [{ id: 'g1', title: '공용 규칙', type: 'rule', body: '어디서나 쓰는 글이다.', keywords: ['규칙'], enabled: true, anchor: true }] } });
  await expect(page.locator('#rphLorePane')).toContainText('공용 자료');
  await page.locator('[data-pack-on]').last().evaluate((e) => e.id);
  await leave(page);
  await send(page, '인사를 한다');
  await idle(page);
  expect(JSON.stringify((await api.log()).at(-1).body)).toContain('어디서나 쓰는 글이다');
  await openTab(page);
  const id = await page.evaluate(() => window.DearestLorePacks.SHARED);
  await press(page, `[data-pack-on="${id}"]`);
  await expect.poll(async () => (await storedRoom(page)).lorePacksOff).toEqual([id]);
  await leave(page);
  await send(page, '다시 인사를 한다');
  await idle(page);
  expect(JSON.stringify((await api.log()).at(-1).body)).not.toContain('어디서나 쓰는 글이다');
  expect((await storedPrefs(page)).globalLorebook).toHaveLength(1);
});
