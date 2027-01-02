import { test, expect } from '@playwright/test';
import { openApp, enterRoom, makeTurns, storedRoom } from './helpers.mjs';

const LONG = '낯을 가리고 토끼 인형을 좋아한다. 노아와 같은 어린이집에 다니며 밤마다 책을 읽어 달라고 조른다. '.repeat(3).trim();
const REPLY = '그가 창가에 서서 오래도록 빗소리를 들었다. 아이들은 거실에서 블록을 쌓고 있었다.\n\n'.repeat(14).trim();
const mem = {
  summaryCards: Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, title: `기억 ${i}`, summary: LONG, enabled: true })),
  relations: [{ id: 'r', from: '노아', to: '하린', knows: LONG, secrets: LONG, relation: LONG, trajectory: LONG, unresolved: LONG, speech: LONG }],
  actors: [{ id: 'a', name: '클로이', role: '앞집에 사는 아이, 2023년 5월 3일생, 금발에 파란 눈', profile: LONG }],
  threadsList: [{ id: 't', kind: 'promise', title: '주말에 아이들과 부두에 가서 배를 보기로 한 약속', detail: LONG, status: 'open', enabled: true }],
  timelineList: [{ id: 'l', when: '2027년 1월 2일', title: '쌍둥이의 생일', line: LONG, enabled: true }],
};
// 글이 다 안 보이는 칸을 모은다
const cut = (page) => page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60))))).then(() => page.evaluate(() => [...document.querySelectorAll('.rph-sw-body .sw-stack textarea, .rph-sw-body .sw-stack input.sw-inp')]
  .filter((e) => e.offsetParent && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1))
  .map((e) => Object.keys(e.dataset)[0] || e.id)));
const press = async (page, sel) => { await page.locator(sel).first().waitFor({ state: 'attached' }); await page.evaluate((s) => document.querySelector(s).click(), sel); };

test('폰의 RP 도우미 수정 칸은 글이 잘리지 않고, 고친 값이 저장된다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, { turns: makeTurns(6), room: { rpMemory: mem } });
  await enterRoom(page);
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await press(page, '[data-rphtab="cognition"]');
  // 편집 창은 화면 너비를 다 쓰고 글이 잘리지 않는다
  const ADD = ' 요즘은 공룡 책을 좋아한다.'.repeat(4);
  const fits = () => page.evaluate(() => [...document.querySelectorAll('.rm-sheet textarea')].every((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().width > 300));
  await press(page, '#rphPeoplePane [data-mem="acEdit"]');
  const who = page.locator('#rmWho');
  await expect(who).toBeVisible();
  expect(await fits()).toBe(true);
  await who.fill((await who.inputValue()) + ADD);
  await press(page, '#rmSave');
  await expect.poll(async () => { const a = (await storedRoom(page)).rpMemory.actors[0]; return [a.role, a.profile].join(' '); }).toContain(ADD.trim());
  await expect(who).toHaveCount(0);
  for (const [sub, act, id] of [['speech', 'spEdit', '#rmNote'], ['relationships', 'relEdit', '#rmPath']]) {
    await press(page, `#rphPeoplePane [data-mem="tab"][data-arg="${sub}"]`);
    if (sub === 'relationships') await press(page, '#rphPeoplePane .rm-card [data-mem="fold"]');
    await press(page, `#rphPeoplePane [data-mem="${act}"]`);
    await expect(page.locator(id)).toBeVisible();
    expect(await fits()).toBe(true);
    await press(page, '.rm-sheet [data-close-modal]');
    await expect(page.locator(id)).toHaveCount(0);
  }
  await press(page, '[data-rphtab="threads"]');
  await expect(page.locator('[data-th-title="0"]')).toBeVisible();
  expect(await cut(page)).toEqual([]);
  await press(page, '[data-rphtab="memory"]');
  await press(page, '[data-rph-memsub="timeline"]');
  await expect(page.locator('#rphMemPane .rm-card').first()).toBeVisible();
  expect(await cut(page)).toEqual([]);

  // 고정을 눌러 다시 그려도 보던 자리가 그대로다
  await press(page, '[data-rph-memsub="cards"]');
  await expect(page.locator('[data-ltm-sum="11"]')).toBeVisible();
  expect(await cut(page)).toEqual([]);
  await page.evaluate(() => { const b = document.querySelector('.rph-sw-body'); b.scrollTop = b.scrollHeight; });
  const top = await page.evaluate(() => document.querySelector('.rph-sw-body').scrollTop);
  await press(page, '[data-ltm-pin="11"]');
  await expect(page.locator('[data-ltm-pin="11"]')).toHaveClass(/is-pinned/);
  expect(Math.abs((await page.evaluate(() => document.querySelector('.rph-sw-body').scrollTop)) - top)).toBeLessThanOrEqual(2);

  // 기록 검색 칸은 누르면 넓어진다
  await page.locator('#rphGlobalSearchInp').focus();
  await expect.poll(async () => (await page.locator('#rphGlobalSearchInp').boundingBox()).width).toBeGreaterThan(200);
  await page.locator('#rphGlobalSearchInp').fill('공룡');
  await page.locator('.rph-search-hit').first().click();
  await expect(page.locator('#rphPeoplePane .rm-who').first()).toBeVisible();
});

test('폰에서 답변을 수정하면 글 전체가 펼쳐지고 저장이 늘 보인다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, { turns: makeTurns(6, { ai: () => REPLY }) });
  await enterRoom(page);
  await press(page, '#aiTurnCard_6 [data-more-turn]');
  await press(page, '#popTurnEditAi');
  const ta = page.locator('#inpInlineMsgEdit');
  await expect(ta).toBeVisible();
  expect(await ta.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  // 글 중간을 보고 있어도 저장 단추가 화면 안에 있다
  await page.evaluate(() => { const s = document.getElementById('chatScrollArea'); s.dispatchEvent(new WheelEvent('wheel', { deltaY: -600 })); const t = document.getElementById('inpInlineMsgEdit'); s.scrollTop += t.getBoundingClientRect().top - s.getBoundingClientRect().top + 60; });
  await expect(page.locator('[data-inline-edit-save]')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#btnScrollBottom')).toBeHidden();
  // 보이는 곳을 눌러 쓰는 동안 화면이 움직이지 않는다
  const at = () => page.evaluate(() => document.getElementById('chatScrollArea').scrollTop);
  const held = await at();
  await page.mouse.click(150, 300);
  await page.keyboard.type('비가 왔다. ');
  expect(Math.abs((await at()) - held)).toBeLessThanOrEqual(2);
  // 키보드가 열려 있으면 메시지 입력창 자리까지 수정 칸이 쓴다
  await page.evaluate(() => document.documentElement.classList.add('kb-open'));
  await expect(page.locator('.composer-wrap')).toBeHidden();
  await expect(page.locator('[data-inline-edit-save]')).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => document.documentElement.classList.remove('kb-open'));
  await expect(page.locator('.composer-wrap')).toBeVisible();
  const typed = await ta.inputValue();
  expect(typed).toContain('비가 왔다. ');
  expect(typed.replace('비가 왔다. ', '')).toBe(REPLY);
  await page.locator('[data-inline-edit-save]').click();
  await expect.poll(async () => (await storedRoom(page)).turns[6].replies[0].content).toBe(typed);
});

test('PC의 답변 수정 칸은 전과 같다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openApp(page, { turns: makeTurns(6, { ai: () => REPLY }) });
  await enterRoom(page);
  await press(page, '#aiTurnCard_6 [data-more-turn]');
  await press(page, '#popTurnEditAi');
  const ta = page.locator('#inpInlineMsgEdit');
  await expect(ta).toBeFocused();
  expect((await ta.boundingBox()).height).toBeLessThanOrEqual(361);
});
