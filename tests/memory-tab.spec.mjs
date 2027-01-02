import { test, expect } from '@playwright/test';
import { openApp, enterRoom, makeTurns, storedRoom, send, idle } from './helpers.mjs';

// 기억 탭의 현재 상황, 사건 일지, 연표를 원본 RP 도우미처럼 다룰 수 있는지 본다.
const card = (id, title, summary, over = {}) => ({ id, title, summary, enabled: true, pinned: false, userEdited: false, updatedAt: 1, ...over });
const tl = (id, when, title, names = [], over = {}) => ({ id, round: '', when, title, line: `${title}의 계기; 바뀐 것`, names, enabled: true, pinned: false, userEdited: false, updatedTurn: 1, ...over });
const memory = () => ({
  currentSituation: '## 1. 장소\n부두 창고 앞\n\n## 2. 인물 상태\n하린은 지쳐 있다.\n\n## 3. 할 일\n등대에 간다.\n\n## 4. 날씨\n비가 온다.',
  summaryCards: [
    card('c1', '3월 1일｜부두의 약속', '가브리엘이 열쇠를 맡겼다.'),
    card('c2', '2026년 3월 4일｜등대의 밤', '마틴이 편지를 숨겼다.'),
    card('c3', '2026년 3월 4일｜등대의 밤', '마틴이 편지를 태웠다.'),
    card('c4', '2026년 5월 2일｜돌아온 배', '노아가 돌아왔다.'),
    card('c5', '오래된 소문', '창고에 유령이 있다.'),
  ],
  timelineList: [
    tl('t1', '2024년 3월 1일', '첫 만남', ['하린', '가브리엘']),
    tl('t2', '2024년 6월 2일', '등대의 밤', ['하린', '마틴']),
    tl('t3', '2025년 1월 5일', '약혼', ['하린', '가브리엘']),
    tl('t4', '2024년 3월 1일', '되돌아온 봄', ['하린']),
  ],
});
const press = async (page, sel) => { await page.locator(sel).first().waitFor({ state: 'attached' }); await page.evaluate((s) => document.querySelector(s).click(), sel); };
const openMemory = async (page, sub, over = {}) => {
  const api = await openApp(page, { turns: makeTurns(6), room: { rpMemory: memory(), rpMemoryEnabled: true, rpFlags: {} }, ...over });
  await enterRoom(page);
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await press(page, '[data-rphtab="memory"]');
  await press(page, `[data-rph-memsub="${sub}"]`);
  return api;
};
const mem = async (page) => (await storedRoom(page)).rpMemory;
const row = (page, id) => page.locator(`.rm-card[data-key="${id}"]`);
const act = (page, name, arg) => press(page, `[data-mem="${name}"]${arg === undefined ? '' : `[data-arg="${arg}"]`}`);

test('현재 상황은 섹션마다 펼치고 고치고 찾는다', async ({ page }) => {
  await openMemory(page, 'state');
  await expect(page.locator('#rphMemPane .rm-card')).toHaveCount(4);
  await expect(page.locator('.rm-bar')).toContainText('4섹션');
  await page.locator('#rphMemFilter').fill('등대');
  await expect(page.locator('#rphMemPane .rm-card')).toHaveCount(1);
  await expect(page.locator('.rm-cnt')).toHaveText('1 / 4');
  await expect(page.locator('#rphMemFilter')).toBeFocused();
  await act(page, 'clearFilter');
  await act(page, 'toggleCards');
  await expect(page.locator('#rphMemPane .rm-card[open]')).toHaveCount(4);
  await act(page, 'stEdit', '장소');
  await page.locator('#rmText').fill('등대 꼭대기');
  await press(page, '#rmSave');
  await expect(page.locator('#rmText')).toHaveCount(0);
  await expect(row(page, 'st-장소')).toContainText('등대 꼭대기');
  expect((await mem(page)).currentSituation).toBe('## 1. 장소\n등대 꼭대기\n\n## 2. 인물 상태\n하린은 지쳐 있다.\n\n## 3. 할 일\n등대에 간다.\n\n## 4. 날씨\n비가 온다.');
  page.once('dialog', (d) => d.accept());
  await act(page, 'stDel', '날씨');
  await expect(page.locator('#rphMemPane .rm-card')).toHaveCount(3);
  await act(page, 'rawState');
  await expect(page.locator('#rmHint')).toHaveText('저장하면 3섹션으로 나뉘어요.');
  await page.locator('#rmText').fill('그냥 적은 글');
  await expect(page.locator('#rmHint')).toContainText('섹션으로 나뉘지 않아요');
  await press(page, '#rmSave');
  await expect(row(page, 'st-raw')).toBeVisible();
  expect((await mem(page)).currentSituation).toBe('그냥 적은 글');
});

test('사건 일지는 날짜로 묶이고 전달 상태가 실제 요청과 같다', async ({ page }) => {
  const api = await openMemory(page, 'log');
  await expect(page.locator('.rm-date b')).toHaveText(['2026년 5월 2일', '2026년 3월 4일', '3월 1일', '날짜 미상']);
  await expect(page.locator('.rm-state.ok')).toHaveCount(5);

  // 자동 제외하면 빠지고, 직접 선택하면 다시 들어간다
  await act(page, 'logPick');
  await press(page, '[data-month="2026년 5월"]');
  await press(page, '[data-pick="c4"][data-k="pin"]');
  await press(page, '[data-pick="c4"][data-k="ex"]');
  await expect(page.locator('[data-pick="c4"][data-k="pin"]')).toHaveAttribute('aria-pressed', 'false');
  await press(page, '#rmSave');
  await expect(row(page, 'lg-c4').locator('.rm-state')).toHaveText('현재 후보에 없음');
  await expect(row(page, 'lg-c4')).toContainText('자동 제외');
  expect((await mem(page)).summaryCards[3]).toMatchObject({ excluded: true, enabled: false, manual: false });
  await act(page, 'card', 'lg-c4');
  await expect(row(page, 'lg-c4')).toContainText('자동 호출에서 제외한 일지예요');

  await act(page, 'logPick');
  await press(page, '[data-month="2026년 5월"]');
  await press(page, '[data-pick="c4"][data-k="man"]');
  await expect(page.locator('#rmPick .rm-status')).toContainText('직접 선택 1개');
  await press(page, '#rmSave');
  await expect(row(page, 'lg-c4').locator('.rm-state')).toHaveText('전달 중');

  await page.locator('#rphMemLogToggle').click();
  await expect(row(page, 'lg-c1').locator('.rm-state')).toHaveText('사건 일지 전달 꺼짐');
  await page.locator('#rphMemLogToggle').click();
  await expect(row(page, 'lg-c1').locator('.rm-state')).toHaveText('전달 중');

  await press(page, '.rph-sw-shell [data-close-modal]');
  await send(page, '계속');
  await idle(page);
  const body = JSON.stringify((await api.log()).at(-1).body);
  expect(body).toContain('노아가 돌아왔다.');
  expect(body).toContain('창고에 유령이 있다.');
});

test('사건 일지의 날짜와 겹친 블록을 정리한다', async ({ page }) => {
  await openMemory(page, 'log');
  await expect(page.locator('.rm-dup')).toHaveText('중복 1');
  await act(page, 'logNorm');
  await press(page, '#rmAll');
  await page.locator('#rmYear').fill('2026');
  await press(page, '#rmYearGo');
  await press(page, '#rmSave');
  await expect(page.locator('.rm-date b')).toHaveText(['2026년 5월 2일', '2026년 3월 4일', '2026년 3월 1일', '날짜 미상']);
  expect((await mem(page)).summaryCards[0]).toMatchObject({ id: 'c1', title: '2026년 3월 1일｜부두의 약속', summary: '가브리엘이 열쇠를 맡겼다.' });

  await act(page, 'logDedupe');
  await expect(page.locator('.rm-dd')).toHaveCount(2);
  await expect(page.locator('.rm-dd input[type=radio]').nth(1)).toBeChecked();
  await page.locator('#rmDd_0_1').fill('[2026년 3월 4일｜등대의 밤]\n마틴이 편지를 숨겼다가 태웠다.');
  await press(page, '#rmSave');
  await expect(page.locator('.rm-dup')).toHaveCount(0);
  const r = await storedRoom(page);
  expect(r.rpMemory.summaryCards.map((c) => c.id)).toEqual(['c1', 'c3', 'c4', 'c5']);
  expect(r.rpMemory.summaryCards[1].summary).toBe('마틴이 편지를 숨겼다가 태웠다.');
  expect(r.deletedCardIds).toContain('c2');

  // 이미 있는 블록과 날짜·제목이 똑같아지면 저장하지 않는다
  await act(page, 'card', 'lg-c4');
  await act(page, 'lgEdit', 'c4');
  await page.locator('#rmDate').fill('2026년 3월 4일');
  await page.locator('#rmTitle').fill('등대의 밤');
  await press(page, '#rmSave');
  await expect(page.locator('.toast, #toast').first()).toContainText('하나 더 생겨 저장하지 않았습니다');
  await page.locator('#rmTitle').fill('돌아온 배');
  await page.locator('#rmPin').check();
  await press(page, '#rmSave');
  await expect(row(page, 'lg-c4')).toContainText('항상 호출');
  expect((await mem(page)).summaryCards[2]).toMatchObject({ title: '2026년 3월 4일｜돌아온 배', pinned: true, userEdited: true });

  await act(page, 'logCalendar');
  await expect(page.locator('.rm-cal .dayh b')).toHaveText('2026년 3월 4일');
  await expect(page.locator('.rm-cal .day-cards .lc')).toHaveCount(2);
  await press(page, '.rm-cal [data-go="first"]');
  await expect(page.locator('.rm-cal .dayh b')).toHaveText('2026년 3월 1일');
  await expect(page.locator('.rm-cal .nodate')).toContainText('1개');
});

test('연표는 차트와 회차로 보고, 열어 보기만 해서는 바뀌지 않는다', async ({ page }) => {
  await openMemory(page, 'timeline');
  await expect(page.locator('.rm-bar')).toContainText('카드 4장 · 직접 0장');
  await press(page, '[data-rph-memsub="log"]');
  await press(page, '[data-rph-memsub="timeline"]');
  expect((await mem(page)).timelineList.map((c) => c.userEdited)).toEqual([false, false, false, false]);

  // 앞 카드보다 이른 카드에서 다음 회차로 나눈다
  await expect(page.locator('.sp-tl-quick')).toContainText('이른 시기');
  await press(page, '.sp-tl-quick [data-mem="tlRound"]');
  await expect(page.locator('.sp-tl-rhead')).toHaveCount(2);
  await expect(page.locator('.rm-bar')).toContainText('지금은 2회차');
  expect((await mem(page)).timelineList.map((c) => c.round)).toEqual(['1회차', '1회차', '1회차', '2회차']);
  await page.locator('.sp-tl-rhead').first().click();
  await expect(page.locator('.sp-tl-rdet')).toHaveCount(2);
  await page.locator('.sp-tl-rdet').first().locator('.sp-tl-bar', { hasText: '하린' }).first().click();
  await expect(page.locator('.sp-tl-cards .rm-card')).toHaveCount(3);

  await act(page, 'card', 'tl-t2');
  await expect(row(page, 'tl-t2')).toContainText('관련 기록');
  await act(page, 'tlEdit', 't2');
  await page.locator('#rmLine').fill('편지가 사라짐; 마틴을 의심함');
  await press(page, '#rmSave');
  await expect(row(page, 'tl-t2')).toContainText('직접 관리');
  expect((await mem(page)).timelineList.map((c) => c.userEdited)).toEqual([false, true, false, false]);
  expect((await mem(page)).timelineList[1]).toMatchObject({ line: '편지가 사라짐; 마틴을 의심함', round: '1회차', names: ['하린', '마틴'] });

  page.once('dialog', (d) => d.accept());
  await act(page, 'tlRelease', 't2');
  await expect.poll(async () => (await mem(page)).timelineList[1].userEdited).toBe(false);

  await act(page, 'tlNew');
  await page.locator('#rmTitle').fill('새 전환점');
  await page.locator('#rmPos').selectOption('1');
  await press(page, '#rmSave');
  await expect(page.locator('#rmTitle')).toHaveCount(0);
  const list = (await mem(page)).timelineList;
  expect(list.map((c) => c.title)).toEqual(['첫 만남', '새 전환점', '등대의 밤', '약혼', '되돌아온 봄']);
  expect(list[1]).toMatchObject({ round: '1회차', userEdited: true });

  // 여러 줄을 한 번에 고쳐도 그대로 둔 줄은 이름까지 그대로다
  await act(page, 'rawTimeline');
  const text = await page.locator('#rmText').inputValue();
  await page.locator('#rmText').fill(text.replace('약혼 :', '파혼 :'));
  await press(page, '#rmSave');
  await expect(page.locator('#rmText')).toHaveCount(0);
  const after = (await mem(page)).timelineList;
  expect(after.map((c) => [c.id, c.title, c.names.length])).toEqual([['t1', '첫 만남', 2], [list[1].id, '새 전환점', 0], ['t2', '등대의 밤', 2], ['t3', '파혼', 2], ['t4', '되돌아온 봄', 1]]);
  expect(after.map((c) => c.userEdited)).toEqual([false, true, false, true, false]);
});
