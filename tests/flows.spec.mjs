import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, distanceFromBottom, storedPrefs } from './helpers.mjs';

const click = (page, sel) => page.locator(sel).first().evaluate((el) => el.click());
function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::|Did not parse stylesheet/.test(m.text())) errors.push(m.text()); });
  return errors;
}
// 화면 밖으로 나간 요소를 찾는다. 가로 스크롤을 의도한 영역 안은 뺀다.
const overflowing = (page, root) =>
  page.evaluate((root) => {
    const base = document.querySelector(root);
    if (!base || base.hidden) return [];
    const W = document.documentElement.clientWidth;
    const scrolls = (el) => { for (let p = el.parentElement; p && p !== base.parentElement; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) && p.clientWidth <= W) return true; return false; };
    return [...base.querySelectorAll('*')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (r.right > W + 1.5 || r.left < -1.5) && !scrolls(el); })
      .slice(0, 4).map((el) => `${el.tagName}.${String(el.className?.baseVal ?? el.className).slice(0, 40)}#${el.id}`);
  }, root);
const DRAWER = ['drMenuPersona', 'drMenuUserNote', 'drMenuMemory', 'drMenuLengthThink', 'drMenuIllustration', 'drMenuAmbientFx', 'drMenuShortcutsGuide', 'drMenuFont', 'drMenuFolderPick', 'drMenuExport'];
const modalOpen = (page) => page.evaluate(() => !document.getElementById('modalRoot').hidden);
// 삽화는 별도 창(크랙 페인터)으로 열린다
const painterOpen = (page) => page.evaluate(() => Boolean(window.DearestCrackPainter.hasOpenOverlay()));

for (const width of [375, 1280]) {
  test(`창 전수: 채팅방 메뉴의 모든 창이 열리고 ESC와 바깥 클릭으로 닫힌다 (${width})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 800 });
    const errors = watchErrors(page);
    await openApp(page);
    await enterRoom(page);
    for (const id of DRAWER) {
      for (const how of ['esc', 'outside']) {
        if (!(await page.locator('#chatDrawer').isVisible())) await click(page, '#btnToggleDrawer');
        await click(page, `#${id}`);
        if (id === 'drMenuAmbientFx') {
          // 날씨 · 음악 창은 원본 확장의 창이라 따로 떠 있고, 바깥을 눌러도 닫히지 않는다
          await expect(page.locator('#cawf-panel')).toBeVisible();
          expect(await overflowing(page, '#cawf-panel'), id).toEqual([]);
          if (how === 'esc') await page.keyboard.press('Escape');
          else await page.locator('#cawf-panel [data-c="red"]').click();
          await expect(page.locator('#cawf-panel')).toBeHidden();
          continue;
        }
        if (id === 'drMenuExport') {
          // 로그 저장 창도 원본 확장의 창이다. 바깥을 누르면 닫힌다
          const dlg = page.locator('.dlg');
          await expect(dlg).toBeVisible();
          if (how === 'esc') await page.keyboard.press('Escape');
          else await page.locator('.wrap').last().click({ position: { x: 3, y: 3 } });
          await expect(dlg).toHaveCount(0);
          await expect(page.locator('#chatDrawer'), '메뉴는 그대로').toBeVisible();
          continue;
        }
        if (id === 'drMenuIllustration') {
          await click(page, how === 'esc' ? '#popOpenPainterStudio' : '#popOpenPainterGallery');
          await expect.poll(() => painterOpen(page), { message: '삽화 창 열림' }).toBe(true);
          await page.keyboard.press('Escape');
          await expect.poll(() => painterOpen(page), { message: '삽화 창 닫힘' }).toBe(false);
          continue;
        }
        await expect.poll(() => modalOpen(page), { message: `${id} 열림` }).toBe(true);
        expect(await overflowing(page, '#modalRoot'), id).toEqual([]);
        if (how === 'esc') await page.keyboard.press('Escape');
        else await page.evaluate(() => { const r = document.getElementById('modalRoot'); r.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); r.click(); });
        await expect.poll(() => modalOpen(page), { message: `${id} ${how} 닫힘` }).toBe(false);
      }
    }
    expect(errors).toEqual([]);
  });

  test(`창 전수: RP 도우미와 설정의 모든 탭 (${width})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 800 });
    const errors = watchErrors(page);
    await openApp(page);
    await enterRoom(page);
    const walk = async (label) => {
      const seen = new Set();
      for (let guard = 0; guard < 60; guard++) {
        const next = await page.evaluate((seen) => {
          const tabs = [...document.querySelectorAll('#modalRoot [role="tablist"] button, #modalRoot [role="tab"], #modalRoot nav button, #modalRoot .rph-subtabs button, #modalRoot [data-set-tab], #modalRoot [data-rphtab]')].filter((b) => b.offsetParent && !b.disabled);
          const t = tabs.find((b) => !seen.includes(b.textContent.trim()));
          if (!t) return null;
          const name = t.textContent.trim();
          t.click();
          return name;
        }, [...seen]);
        if (next === null) break;
        seen.add(next);
        await page.waitForTimeout(40);
        expect(await modalOpen(page), `${label} ${next}`).toBe(true);
        expect(await overflowing(page, '#modalRoot'), `${label} ${next}`).toEqual([]);
      }
      if (process.env.LIST) console.log(label, width, [...seen].join(' | '));
      return seen.size;
    };
    await page.evaluate(() => document.getElementById('btnOpenSettings').click());
    await expect.poll(() => modalOpen(page)).toBe(true);
    const settingsTabs = await walk('설정');
    await page.keyboard.press('Escape');
    await expect.poll(() => modalOpen(page)).toBe(false);
    await click(page, '#btnToggleDrawer');
    await click(page, '#drMenuMemory');
    await expect.poll(() => modalOpen(page)).toBe(true);
    const rphTabs = await walk('RP 도우미');
    console.log(`탭 수 ${width}: 설정 ${settingsTabs}, RP 도우미 ${rphTabs}`);
    expect(settingsTabs).toBeGreaterThan(2);
    expect(rphTabs).toBeGreaterThan(5);
    await page.keyboard.press('Escape');
    await expect.poll(() => modalOpen(page)).toBe(false);
    expect(errors).toEqual([]);
  });
}

test('뒤로 가기는 창, 대화방, 이전 목록 순서로 한 단계씩 돌아간다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page);
  await page.locator('.ios-tab[data-nav="chats"]').click();
  await page.locator('#viewChats [data-open-room="room1"], #viewChats [data-room-id="room1"]').first().click();
  await expect(page.locator('#viewChatRoom')).toBeVisible();
  await page.locator('#btnToggleDrawer').click();
  await page.locator('#drMenuUserNote').click();
  await expect.poll(() => modalOpen(page)).toBe(true);
  const back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(150); };
  await back();
  expect(await modalOpen(page)).toBe(false);
  await expect(page.locator('#viewChatRoom')).toBeVisible();
  for (let i = 0; i < 3 && (await page.locator('#viewChatRoom').isVisible()); i++) await back();
  await expect(page.locator('#viewChats')).toBeVisible();
  expect(page.url()).toContain('/index.html');
});

test('스토리 정보에서 대화 프로필을 보고 닫으면 스토리 정보로 돌아온다', async ({ page }) => {
  await openApp(page);
  await enterRoom(page);
  await click(page, '#btnChatOpenStoryDetail');
  const startTab = page.locator('[data-st-dtab="start"]');
  if (await startTab.count()) await startTab.evaluate((el) => el.click());
  await click(page, '#btnPickPersonaInStartModal');
  await expect(page.locator('#modalRoot')).toContainText('프로필');
  await expect(page.locator('#btnPickPersonaInStartModal')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#btnPickPersonaInStartModal')).toBeVisible();
});

test('최근 대화를 선택하고 해제할 수 있다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await openApp(page);
  await click(page, '#btnToggleSideRoomSelect');
  const row = '.room-item[data-open-room="room1"]';
  const item = page.locator(row).first();
  const pick = () => page.evaluate((q) => document.querySelector(q).click(), row); // 찾고 누르는 사이에 목록이 다시 그려지면 누름이 사라진다
  await pick();
  await expect(item).toHaveClass(/is-selected/);
  await pick();
  await expect(item).not.toHaveClass(/is-selected/);
  await expect(page.locator('#viewChatRoom')).toBeHidden();
});

test('아직 시작하지 않은 방은 프롤로그 맨 위에서 열린다', async ({ page }) => {
  const turns = makeTurns(0);
  turns[0].replies[0].content = Array.from({ length: 80 }, (_, i) => `프롤로그 ${i}번째 문단이다.`).join('\n\n');
  await openApp(page, { turns });
  await enterRoom(page);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.getElementById('chatScrollArea').scrollTop)).toBe(0);
});

test('설정은 새로고침해도 처음 값으로 돌아가지 않는다', async ({ page }) => {
  const mine = { rpAutoMemoryEveryTurns: 7, rpMainBudgetChars: 100000, rpMemorySelectionMode: 'all', theme: 'keroppi', colorMode: 'dark', rpEnPackEnabled: false, _v534EnPackDefaultOn: true };
  await openApp(page, { prefs: mine });
  await page.reload();
  await page.waitForFunction(() => window.__dearestPainterBridge?.state?.rooms?.length > 0);
  expect(await storedPrefs(page)).toMatchObject(mine);
});

for (const theme of ['kuromi', 'mymelody', 'cinnamoroll', 'keroppi']) {
  for (const colorMode of ['light', 'dark']) {
    test(`테마 ${theme} ${colorMode}: 본문과 버튼이 읽힌다`, async ({ page }) => {
      const errors = watchErrors(page);
      await openApp(page, { prefs: { theme, colorMode, dialogueHighlight: true } });
      await enterRoom(page);
      const bad = await page.evaluate(() => {
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
        const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const bgOf = (el) => { const st = []; for (let p = el; p; p = p.parentElement) { const c = rgba(getComputedStyle(p).backgroundColor); if (c[3]) st.push(c); if (c[3] === 255) break; } let o = [255, 255, 255]; for (const c of st.reverse()) { const a = c[3] / 255; o = o.map((v, i) => v * (1 - a) + c[i] * a); } return o; };
        return ['.ai-md-slot p', '#chatInput', '#btnModelQuick', '.msg-actions .act-btn'].map((sel) => { const el = document.querySelector(`#viewChatRoom ${sel}`); if (!el) return [sel, 0]; const a = lum(rgba(getComputedStyle(el).color)), b = lum(bgOf(el)); return [sel, Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10]; }).filter(([sel, r]) => r < (/act-btn/.test(sel) ? 3 : 4.5));
      });
      expect(bad).toEqual([]);
      expect(errors).toEqual([]);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/theme-${theme}-${colorMode}-${test.info().project.name}.png` });
    });
  }
}

// 실제 키보드는 시뮬레이션할 수 없다. iOS가 알려 주는 보이는 영역 값만 흉내 내어 입력창 위치 계산을 확인한다.
test('키보드가 올라오면 입력창이 보이는 영역 바닥에 붙고 닫으면 원래대로 돌아온다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const vv = new EventTarget();
    Object.assign(vv, { width: 390, height: 844, offsetTop: 0, offsetLeft: 0, pageTop: 0, pageLeft: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
    window.__kb = (height, offsetTop) => { Object.assign(vv, { height, offsetTop }); vv.dispatchEvent(new Event('resize')); vv.dispatchEvent(new Event('scroll')); };
  });
  await openApp(page, { turns: makeTurns(30) });
  await enterRoom(page);
  const at = () => page.evaluate(() => { const c = document.querySelector('.composer-wrap').getBoundingClientRect(); const h = document.querySelector('.chat-header').getBoundingClientRect(); return { top: Math.round(c.top), bottom: Math.round(c.bottom), head: Math.round(h.top) }; });
  const before = await at();
  await page.locator('#chatInput').focus();
  for (const [h, off] of [[508, 0], [508, 180], [460, 120]]) {
    await page.evaluate(([h, o]) => window.__kb(h, o), [h, off]);
    await expect.poll(async () => Math.abs((await at()).bottom - (h + off)), { timeout: 3000 }).toBeLessThanOrEqual(1);
    const now = await at();
    expect(Math.abs(now.head - off)).toBeLessThanOrEqual(1);
    expect(await distanceFromBottom(page)).toBeLessThanOrEqual(2);
  }
  await send(page, '키보드를 연 채로 보낸다.');
  await idle(page);
  expect(Math.abs((await at()).bottom - 580)).toBeLessThanOrEqual(1);
  await page.locator('#chatInput').evaluate((el) => el.blur());
  await page.evaluate(() => window.__kb(844, 0));
  await expect.poll(at, { timeout: 3000 }).toEqual(before);
});

test('입력창은 줄 수에 따라 커지다가 안에서만 스크롤되고 한글 조합 중 Enter로 보내지 않는다', async ({ page }) => {
  await openApp(page);
  await enterRoom(page);
  const box = page.locator('#chatInput');
  const h = () => box.evaluate((el) => el.clientHeight);
  const one = await h();
  await box.fill('한 줄\n두 줄\n세 줄\n네 줄');
  expect(await h()).toBeGreaterThan(one);
  await box.fill(Array.from({ length: 60 }, (_, i) => `${i}줄`).join('\n'));
  const max = await h();
  expect(max).toBeLessThan(260);
  expect(await box.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await box.fill('안녕');
  await box.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })));
  await expect(box).toHaveValue('안녕');
});
// ==================== 저장, 병합, 복원 ====================
const merge = (page, a, b) => page.evaluate(([a, b]) => window.DearestStorage.mergeRoomRecords(a, b), [a, b]);
const T = (...ids) => ids.map((id) => ({ id, user: { content: id }, activeIdx: 0, replies: [{ id: `r${id}`, content: id }] }));
const idsOf = (r) => r.turns.map((t) => t.id);

test('동기화: 방금 지운 대화가 다른 기기의 예전 사본 때문에 되살아나지 않는다', async ({ page }) => {
  await openApp(page);
  const local = { id: 'x', updatedAt: 1_000_000, turns: T('a', 'b', 'c') };
  await page.evaluate((r) => { window.__r = r; window.DearestStorage.markDeleted(r, { turns: r.turns.splice(2) }); }, local);
  const after = await page.evaluate(() => ({ ...window.__r, updatedAt: 1_030_000 }));
  const old = { id: 'x', updatedAt: 1_000_000, turns: T('a', 'b', 'c') };
  expect(idsOf(await merge(page, after, old))).toEqual(['a', 'b']);
  expect(idsOf(await merge(page, old, after))).toEqual(['a', 'b']);
  // 지운 뒤 이어 간 대화는 남는다
  expect(idsOf(await merge(page, { ...after, turns: T('a', 'b', 'd'), updatedAt: 1_060_000 }, old))).toEqual(['a', 'b', 'd']);
});

test('동기화: 한쪽에서 더 이어 간 대화는 시간이 지나도 버리지 않는다', async ({ page }) => {
  await openApp(page);
  const longer = { id: 'x', updatedAt: 1_000_000, turns: T('a', 'b', 'c', 'd') };
  const renamed = { id: 'x', title: '새 제목', updatedAt: 9_000_000, turns: T('a', 'b') };
  const m = await merge(page, longer, renamed);
  expect(idsOf(m)).toEqual(['a', 'b', 'c', 'd']);
  expect(m.title).toBe('새 제목');
});

test('동기화: 지운 중요 기억 카드가 되살아나지 않는다', async ({ page }) => {
  await openApp(page);
  const card = { id: 'c1', title: '중요', summary: '약속', pinned: true };
  const old = { id: 'x', updatedAt: 1, turns: [], rpMemory: { updatedAt: 1, summaryCards: [card] } };
  const now = { id: 'x', updatedAt: 2, turns: [], deletedCardIds: ['c1'], rpMemory: { updatedAt: 2, summaryCards: [] } };
  expect((await merge(page, now, old)).rpMemory.summaryCards).toEqual([]);
  delete now.deletedCardIds;
  expect((await merge(page, now, old)).rpMemory.summaryCards).toHaveLength(1);
});

test('예전 백업을 복원해도 백업에 없는 설정은 지금 값을 유지하고, 백업이 아닌 파일은 거절한다', async ({ page }) => {
  await openApp(page, { prefs: { rpAutoMemoryEveryTurns: 7, favoriteModels: [], rpEnPackEnabled: false, _v534EnPackDefaultOn: true } });
  await page.evaluate(() => document.getElementById('btnOpenSettings').click());
  await page.locator('#modalRoot button', { hasText: '데이터 관리' }).first().evaluate((el) => el.click());
  const put = (obj) => page.locator('#inpRestoreBackup').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(obj)) });
  await put({ hello: 1 });
  await expect(page.locator('body')).toContainText('백업 파일이 아닙니다');
  await put({ kind: 'dearest-chat-backup', stories: [], rooms: [], personas: [], prefs: { enterToSend: false } });
  await expect.poll(async () => (await storedPrefs(page)).enterToSend).toBe(false);
  expect(await storedPrefs(page)).toMatchObject({ rpAutoMemoryEveryTurns: 7, favoriteModels: [], rpEnPackEnabled: false });
});

test('대화 프로필 추가를 두 번 눌러도 하나만 생기고, 수정과 삭제가 저장된다', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.setViewportSize({ width: 1280, height: 860 });
  await openApp(page);
  const list = () => page.evaluate(() => window.DearestStorage.listPersonasForCurrentUser().then((l) => l.map((p) => p.name)));
  const before = await list();
  await page.locator('#navBtnPersonas').click();
  await page.locator('#btnAddPersona').click();
  await page.locator('#inpCrPName').fill('아주아주아주아주긴이름의하린이');
  await page.locator('#btnCrSavePersona').dblclick();
  await expect.poll(list).toEqual(expect.arrayContaining(['아주아주아주아주긴이름의하린이']));
  await page.waitForTimeout(200);
  expect((await list()).length).toBe(before.length + 1);
  expect(await overflowing(page, '#viewPersonas')).toEqual([]);
});

test('새 대화를 두 번 눌러도 방은 하나만 생긴다', async ({ page }) => {
  await openApp(page);
  await enterRoom(page);
  const count = () => page.evaluate(() => window.DearestStorage.listRoomsForCurrentUser().then((l) => l.length));
  const before = await count();
  await click(page, '#btnChatOpenStoryDetail');
  const startTab = page.locator('[data-st-dtab="start"]');
  if (await startTab.count()) await startTab.evaluate((el) => el.click());
  await page.locator('#btnConfirmStartRoom').dblclick();
  await expect.poll(count).toBe(before + 1);
  await page.waitForTimeout(200);
  expect(await count()).toBe(before + 1);
});

test('데이터가 하나도 없어도 모든 화면이 열린다', async ({ page }) => {
  const errors = watchErrors(page);
  await openApp(page);
  await page.evaluate(async () => {
    const S = window.DearestStorage;
    for (const r of await S.listRoomsForCurrentUser()) await S.deleteRoom(r.id);
    for (const s of await S.listStoriesForCurrentUser()) await S.deleteStory(s.id);
  });
  await page.reload();
  await page.waitForFunction(() => window.__dearestPainterBridge?.state);
  for (const nav of ['stories', 'chats', 'personas', 'builder']) {
    await click(page, `[data-nav="${nav}"]`);
    await expect(page.locator(`#view${nav[0].toUpperCase()}${nav.slice(1)}`)).toBeVisible();
    await page.waitForTimeout(100);
    expect(await overflowing(page, `#view${nav[0].toUpperCase()}${nav.slice(1)}`), nav).toEqual([]);
  }
  expect(errors).toEqual([]);
});