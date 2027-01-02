import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { openApp, enterRoom, send, idle, makeTurns, storedRoom, storedPrefs } from './helpers.mjs';

// 인물 탭: 원본 RP 도우미의 인지 전달 방식, 보류 제안, 검토, 캐릭터 자동 감지, 관계도
const full = { rpMemorySelectionMode: 'all', rpSendAllMemory: true, rpMainBudgetChars: 50000, rphTuning: { mode: 'off' } };
const memory = (more = {}) => ({
  summaryCards: [], threadsList: [], timelineList: [], eventLog: '', currentSituation: '',
  actors: [{ id: 'a1', name: '가브리엘', aliases: ['선장'], role: '선장, 회녹색 눈', userEdited: true }, { id: 'a2', name: '마틴', role: '목수' }, { id: 'a3', name: '하린', isPlayer: true }],
  facts: [
    { id: 'f1', title: '편지의 행방', statement: '편지는 마틴의 서랍 안에 있다.', knows: ['마틴'], doesNotKnow: ['하린'], enabled: true },
    { id: 'f2', title: '등대 열쇠', statement: '등대 열쇠는 지하 창고의 세 번째 선반에 있다.', knows: ['가브리엘'], doesNotKnow: [], enabled: true, userEdited: true },
  ],
  speechRows: [{ id: 's1', from: '가브리엘', to: '하린', address: '아가씨', reg: '존댓말', note: '다정하게' }],
  relations: [{ id: 'r1', from: '가브리엘', to: '하린', relation: '오래 기다린 사람을 대하듯 조심스럽다.', trajectory: '항구에서 처음 만났다.', unresolved: '편지를 숨긴 까닭' }, { id: 'r2', from: '하린', to: '가브리엘', relation: '믿고 싶어 한다.' }],
  ...more,
});
const press = async (page, sel) => { await page.locator(sel).first().waitFor({ state: 'attached' }); await page.evaluate((s) => document.querySelector(s).click(), sel); };
const save = async (page) => { await page.waitForTimeout(450); await press(page, '#rmSave'); await expect(page.locator('#rmSave')).toHaveCount(0); };
async function people(page, sub = 'people') {
  await press(page, '#btnRpHelperMonitor');
  await press(page, '#qBtnOpenFullRph');
  await press(page, '[data-rphtab="cognition"]');
  if (sub !== 'people') await press(page, `#rphPeoplePane [data-mem="tab"][data-arg="${sub}"]`);
  return page.locator('#rphPeoplePane');
}
const closeAll = (page) => page.evaluate(() => document.querySelectorAll('#modalRoot:not([hidden])').forEach((m) => { m.hidden = true; }));
async function talk(page, api, text) {
  await closeAll(page);
  await send(page, text);
  await idle(page);
  const body = (await api.log()).map((x) => x.body).filter((b) => !/JSON만 정확히|순수 JSON|\[응답 스키마\]/.test(JSON.stringify(b.messages[0]))).at(-1);
  return body.messages.map((m) => (typeof m.content === 'string' ? m.content : m.content.map((p) => p.text || '').join('\n'))).join('\n');
}
const ok = (page) => page.on('dialog', (d) => d.accept());

test('골라서 보내기: 지금 장면과 관련된 인지만 자세히 가고 나머지는 한 줄로 간다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(6, { ai: () => '그가 창밖을 보았다.' }), prefs: full, room: { rpMemory: memory() } });
  await enterRoom(page);
  const p = await people(page);
  await expect(p).toContainText('정보 2개 · 이번 턴 선택 2개');
  await press(page, '#rphPeoplePane [data-mem="factPick"][data-arg="pick"]');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.factPick).toBe('pick');
  await expect(p).toContainText('자세히');
  const sent = await talk(page, api, '편지의 행방을 물었다.');
  expect(sent).toContain('편지는 마틴의 서랍 안에 있다.');
  expect(sent).not.toContain('세 번째 선반');
  expect(sent).toContain('등대 열쇠 (제목만)');
});

test('등장인물 프로필 스위치는 아는 사실과 따로이고 모든 방에 같이 적용된다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(6), prefs: full, room: { rpMemory: memory() } });
  await enterRoom(page);
  await people(page);
  await press(page, '#rphPeopleRoster');
  await expect.poll(async () => (await storedPrefs(page)).rpRosterOff).toBe(true);
  await expect(page.locator('#rphPeopleFacts')).toBeChecked();
  let sent = await talk(page, api, '문을 열었다.');
  expect(sent).not.toContain('목수');
  expect(sent).toContain('편지는 마틴의 서랍 안에 있다.');
  // 반대로 아는 사실만 끄면 프로필은 간다
  await page.evaluate(() => { document.querySelector('#modalRoot').hidden = true; });
  await people(page);
  await press(page, '#rphPeopleRoster');
  await expect.poll(async () => (await storedPrefs(page)).rpRosterOff).toBe(false);
  await press(page, '#rphPeopleFacts');
  await expect.poll(async () => (await storedRoom(page)).rpFlags.useFacts).toBe(false);
  sent = await talk(page, api, '다시 문을 열었다.');
  expect(sent).toContain('목수');
  expect(sent).not.toContain('편지는 마틴의 서랍 안에 있다.');
  await press(page, '#btnRpHelperMonitor');
  await press(page, '#qBtnOpenFullRph');
  await press(page, '[data-rphtab="check"]');
  await expect(page.locator('#rphSwRoster')).toBeChecked();
  await expect(page.locator('#rphSwFacts')).not.toBeChecked();
});

test('인물 편집: 이름이 겹치면 막고, 한 줄 소개를 고치면 잠기고, 비우면 풀린다', async ({ page }) => {
  ok(page);
  await openApp(page, { turns: makeTurns(3), room: { rpMemory: memory() } });
  await enterRoom(page);
  await people(page);
  await press(page, '#rphPeoplePane [data-mem="acNew"]');
  await page.locator('#rmName').fill('마틴');
  await press(page, '#rmSave');
  await expect(page.locator('#toast, .toast').filter({ hasText: '같은 이름의 인물이 있습니다.' }).first()).toBeVisible();
  await page.locator('#rmName').fill('소피');
  await page.locator('#rmAlias').fill('꽃집 주인, 소피아');
  await page.locator('#rmWho').fill('꽃집 주인, 붉은 머리');
  await page.locator('#rmHere').check();
  await save(page);
  let a = (await storedRoom(page)).rpMemory.actors.find((x) => x.name === '소피');
  expect(a).toMatchObject({ aliases: ['꽃집 주인', '소피아'], role: '꽃집 주인, 붉은 머리', userEdited: true, identityLocked: true, present: true });
  await press(page, `#rphPeoplePane [data-mem="acEdit"][data-arg="${a.id}"]`);
  await page.locator('#rmWho').fill('');
  await save(page);
  a = (await storedRoom(page)).rpMemory.actors.find((x) => x.name === '소피');
  expect([a.role, a.identityLocked]).toEqual(['', false]);
  await press(page, `#rphPeoplePane [data-mem="acEdit"][data-arg="a2"]`);
  await page.locator('#rmDel').click();
  await expect.poll(async () => (await storedRoom(page)).rpMemory.actors.some((x) => x.name === '마틴')).toBe(false);
});

test('인지 편집: 숨김 관계를 더하면 숨기는 사람은 아는 것으로 바뀌고, 전달 방식만 바꾸면 보호되지 않는다', async ({ page }) => {
  ok(page);
  const api = await openApp(page, { turns: makeTurns(3), prefs: full, room: { rpMemory: memory() } });
  await enterRoom(page);
  const p = await people(page);
  await page.locator('[data-fact-mode="f1"]').selectOption('always');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.facts[0].pinned).toBe(true);
  expect(Boolean((await storedRoom(page)).rpMemory.facts[0].userEdited)).toBe(false);
  await press(page, '[data-fact="f1"] [data-mem="ftEdit"]');
  await press(page, '#rmConAdd');
  await page.locator('#rmHolder').selectOption({ label: '가브리엘' });
  await page.locator('#rmTarget').selectOption({ label: '하린' });
  await page.locator('#rmScope').fill('묻기 전에는 말하지 않음');
  await page.locator('#rmPublic').fill('모르는 척한다');
  await press(page, '#rmConSave');
  await expect(page.locator('#rmCons')).toContainText('가브리엘 → 하린');
  await save(page);
  const f = (await storedRoom(page)).rpMemory.facts[0];
  expect(f.concealments).toMatchObject([{ hider: '가브리엘', target: '하린', scope: '묻기 전에는 말하지 않음', publicName: '모르는 척한다' }]);
  expect(f.knows.sort()).toEqual(['가브리엘', '마틴']);
  await expect(p).toContainText('에게 숨김 · 묻기 전에는 말하지 않음');
  await expect(p.locator('[data-fact="f2"] [data-mem="ftFree"]')).toHaveCount(1);
  await press(page, '[data-fact="f2"] [data-mem="ftFree"]');
  await expect.poll(async () => Boolean((await storedRoom(page)).rpMemory.facts[1].userEdited)).toBe(false);
  await press(page, '[data-fact="f2"] [data-mem="ftDel"]');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.facts.length).toBe(1);
  expect(await talk(page, api, '물었다.')).toContain('모르는 척한다');
});

test('호칭·말투: 추가, 같은 방향 하나만 유지, 삭제', async ({ page }) => {
  ok(page);
  await openApp(page, { turns: makeTurns(3), room: { rpMemory: memory() } });
  await enterRoom(page);
  const p = await people(page, 'speech');
  await expect(p).toContainText('“아가씨”라고 부름');
  await press(page, '#rphPeoplePane [data-mem="spNew"]');
  await page.locator('#rmFrom').fill('가브리엘');
  await page.locator('#rmTo').fill('가브리엘');
  await page.locator('#rmAddress').fill('하린 양');
  await press(page, '#rmSave');
  await expect(page.locator('#rmSave')).toHaveCount(1);
  await page.locator('#rmTo').fill('하린');
  await page.locator('#rmReg').selectOption('banmal');
  await save(page);
  const rows = (await storedRoom(page)).rpMemory.speechRows;
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ id: 's1', address: '하린 양', reg: '반말', userEdited: true });
  await expect(p).toContainText('“하린 양”이라고 부름');
  await press(page, '#rphPeoplePane [data-mem="spDel"]');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.speechRows.length).toBe(0);
});

const heldRel = { id: 'h1', kind: 'change', reason: 'manual-protected', at: 1700000000000, sourceMessageId: '', target: { speaker: '가브리엘', target: '하린' }, proposal: { current: '이제는 마음을 숨기지 않는다.' }, checked: { current: '이제는 마음을 숨기지 않는다.', milestone: '등대에서 고백했다.', unresolvedAction: 'clear', unresolved: '', evidence: [{ role: 'user', quote: '나도 기다렸어요.' }] } };
test('관계 보류 제안: 펼쳐 보고 반영하면 이력에 더해지고 장부에서 빠진다', async ({ page }) => {
  ok(page);
  await openApp(page, { turns: makeTurns(3), room: { rpMemory: memory({ relationHeld: [heldRel, { ...heldRel, id: 'h2', target: { speaker: '소피', target: '하린' } }] }) } });
  await enterRoom(page);
  const p = await people(page, 'relationships');
  await expect(p).toContainText('보류 제안 2건');
  await expect(p).toContainText('관계 행이 없는 보류 제안');
  await press(page, '#rphPeoplePane .rm-card [data-arg^="relpair-"]');
  await press(page, '#rphPeoplePane [data-arg="rel-held-r1"]');
  await press(page, '#rphPeoplePane [data-mem="heldRel"][data-arg="h1"]');
  await expect(page.locator('#rmNow')).toHaveValue('이제는 마음을 숨기지 않는다.');
  await expect(page.locator('#rmPath')).toHaveValue('항구에서 처음 만났다.\n등대에서 고백했다.');
  await expect(page.locator('#rmIssue')).toHaveValue('');
  await save(page);
  const m = (await storedRoom(page)).rpMemory;
  expect(m.relations[0]).toMatchObject({ relation: '이제는 마음을 숨기지 않는다.', unresolved: '' });
  expect(m.relationHeld.map((x) => x.id)).toEqual(['h2']);
  expect(m.relationHeldResolved).toHaveLength(1);
  await press(page, '#rphPeoplePane [data-mem="heldDrop"]');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.relationHeld.length).toBe(0);
});

test('검토: 호칭 후보는 편집창으로, 모두 제외는 확정 기록을 남긴다', async ({ page }) => {
  ok(page);
  const reviews = [
    { id: 'v1', kind: 'speech', reason: 'manual-speech-protected', at: 1, sourceMessageId: '', payload: { speaker: '가브리엘', target: '하린' }, proposal: { speaker: '가브리엘', target: '하린', address: '하린', register: 'casual', note: '둘만 있을 때' } },
    { id: 'v2', kind: 'knowledge', payload: { actor_id: 'a1', fact_id: 'f1', state: 'aware' }, evidence: '가브리엘이 서랍을 열었다.' },
  ];
  await openApp(page, { turns: makeTurns(3), room: { rpMemory: memory({ reviews }) } });
  await enterRoom(page);
  const p = await people(page, 'review');
  await expect(p.locator('.rph-subtabs')).toContainText('검토 2');
  await press(page, '#rphPeoplePane [data-mem="rvSpeech"]');
  await expect(page.locator('#rmAddress')).toHaveValue('하린');
  await expect(page.locator('#rmReg')).toHaveValue('banmal');
  await save(page);
  let m = (await storedRoom(page)).rpMemory;
  expect(m.speechRows).toHaveLength(1);
  expect(m.speechRows[0]).toMatchObject({ address: '하린', reg: '반말', note: '둘만 있을 때' });
  expect(m.reviews.map((x) => x.id)).toEqual(['v2']);
  await press(page, '#rphPeoplePane [data-mem="rvClear"]');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.reviews.length).toBe(0);
  m = (await storedRoom(page)).rpMemory;
  expect(m.facts).toHaveLength(2);
});

test('캐릭터 자동 감지: 이름이나 별칭이 장면에 나온 캐릭터만 간다', async ({ page }) => {
  const slots = [{ id: 'c1', title: '소피', content: '꽃집 주인이고 붉은 머리다.', keywords: ['꽃집 주인'], alwaysOn: true, enabled: true }, { id: 'c2', title: '레온', content: '우체부이고 다리를 전다.', keywords: [], alwaysOn: true, enabled: true }];
  const api = await openApp(page, { turns: makeTurns(6, { ai: () => '그가 창밖을 보았다.' }), prefs: full, room: { rpMemory: memory(), characterSlots: slots } });
  await enterRoom(page);
  const p = await people(page, 'chars');
  await expect(p).toContainText('켜져 있으면 계속 포함');
  await press(page, '#rphPeopleAuto');
  await expect.poll(async () => (await storedRoom(page)).rpFlags.autoCharacters).toBe(true);
  const sent = await talk(page, api, '소피를 불렀다.');
  expect(sent).toContain('붉은 머리다');
  expect(sent).not.toContain('다리를 전다');
});

test('모아보기와 관계도는 저장된 기록만으로 그린다', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const api = await openApp(page, { turns: makeTurns(3), room: { rpMemory: memory() } });
  await enterRoom(page);
  await people(page);
  await press(page, '#rphPeoplePane [data-mem="dossier"]');
  await page.locator('#rmPerson').selectOption('actor:a2');
  await expect(page.locator('#rmList')).toContainText('편지의 행방');
  await page.locator('#rmKind').selectOption('관계·감정선');
  await expect(page.locator('#rmList')).toContainText('이 분류에서 확인되는 기록이 없어요.');
  await page.locator('#rmPerson').selectOption('actor:a1');
  await expect(page.locator('#rmList .rm-card')).toHaveCount(2);
  await press(page, '#rmList .rm-card summary');
  await press(page, '#rmList [data-do="open"]');
  await expect(page.locator('#rmNow')).toBeVisible();
  await press(page, '.rm-sheet [data-close-modal]');
  await expect(page.locator('#rmNow')).toHaveCount(0);
  await press(page, '#rphPeoplePane [data-mem="map"]');
  const map = page.locator('.rph-map');
  await expect(map).toContainText('등장 3명 · 연결');
  await expect(map.locator('.node')).toHaveCount(2);
  await map.locator('[data-q]').fill('가브');
  await map.locator('[data-q]').press('Enter');
  await expect(map.locator('[data-det]')).toContainText('오래 기다린 사람을 대하듯');
  expect(errors).toEqual([]);
  expect((await api.log()).length).toBe(0);
});

test('보호 자료를 바꾸자는 제안은 자료집 탭에 모인다', async ({ page }) => {
  ok(page);
  const loreHeld = [{ id: 'l1', reason: 'protected-title', at: 5, target: { protectedIds: ['k1'], protectedTitle: '놋쇠 열쇠' }, proposal: { title: '놋쇠 열쇠', type: 'item', full: '이제 은빛이다.' } }];
  await openApp(page, { turns: makeTurns(3), room: { lorebook: [{ id: 'k1', title: '놋쇠 열쇠', body: '놋쇠로 만들었다.', type: 'item', prot: true, enabled: true }], rpMemory: memory({ loreHeld }) } });
  await enterRoom(page);
  await press(page, '#btnRpHelperMonitor');
  await press(page, '#qBtnOpenFullRph');
  await press(page, '[data-rphtab="lore"]');
  const p = page.locator('#rphLorePane');
  await expect(p).toContainText('보호 카드 변경 제안 1건');
  await press(page, '#rphLorePane [data-arg^="held-f-"]');
  await expect(p).toContainText('이제 은빛이다.');
  await press(page, '#rphLorePane [data-mem="heldDrop"]');
  await expect.poll(async () => (await storedRoom(page)).rpMemory.loreHeld.length).toBe(0);
});

test('보류 제안의 서명은 표준 SHA-256과 같다', async ({ page }) => {
  await openApp(page);
  const texts = ['', 'abc', '가나다 😀', 'x'.repeat(55), 'x'.repeat(56), '한'.repeat(3000)];
  const mine = await page.evaluate((t) => t.map((x) => window.DearestRphCog.sha256(x)), texts);
  expect(mine).toEqual(texts.map((t) => createHash('sha256').update(t, 'utf8').digest('hex')));
});