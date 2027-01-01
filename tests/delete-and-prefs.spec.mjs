import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, storedRoom, storedPrefs, makeTurns, ready, readStore } from './helpers.mjs';

const FAVS = ['openrouter:google/gemini-4-neon', 'openrouter:anthropic/claude-opus-5.6', 'openrouter:google/gemini-4-carbon'];

test.describe('삭제 범위', () => {
  test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });

  test('답변만 삭제하면 내 메시지는 남고 답변을 다시 받을 수 있다', async ({ page }) => {
    await openApp(page);
    await enterRoom(page);
    await page.locator('#aiTurnCard_3 [data-more-turn]').click();
    await page.locator('#popTurnDelete').click();
    await expect(page.locator('#aiTurnCard_3')).toHaveCount(0);
    let room = await storedRoom(page);
    expect(room.turns).toHaveLength(4);
    expect(room.turns[3].user.content).toBe('사용자 메시지 3');
    expect(room.turns[3].replies).toHaveLength(0);
    await expect(page.locator('#chatMessages')).toContainText('사용자 메시지 3');
    await page.locator('[data-retry-turn="3"]').click();
    await idle(page);
    await expect.poll(async () => (await storedRoom(page)).turns[3].replies.length).toBe(1);
    expect((await storedRoom(page)).turns).toHaveLength(4);
  });

  test('답변 버전이 여러 개면 보고 있는 것만 지워진다', async ({ page }) => {
    await openApp(page);
    await enterRoom(page);
    await page.locator('[data-reroll="3"]').click();
    await idle(page);
    await expect(page.locator('#aiTurnCard_3')).toContainText('2/2');
    await page.locator('[data-prev-rep="3"]').click();
    await expect(page.locator('#aiTurnCard_3')).toContainText('답변 3번');
    await page.locator('[data-next-rep="3"]').click();
    await expect(page.locator('#aiTurnCard_3')).toContainText('비가 오네');
    await page.locator('#aiTurnCard_3 [data-more-turn]').click();
    await page.locator('#popTurnDelete').click();
    await expect(page.locator('#aiTurnCard_3')).toContainText('답변 3번');
    const t = (await storedRoom(page)).turns[3];
    expect(t.replies).toHaveLength(1);
    expect(t.activeIdx).toBe(0);
  });

  test('내 메시지만 삭제하면 답변은 남는다', async ({ page }) => {
    await openApp(page);
    await enterRoom(page);
    await page.locator('[data-user-more="2"]').click();
    await page.locator('#popUserMsgDel').click();
    await expect(page.locator('#chatMessages')).not.toContainText('사용자 메시지 2');
    const room = await storedRoom(page);
    expect(room.turns).toHaveLength(4);
    expect(room.turns[2].replies[0].content).toContain('답변 2번');
  });

  test('여기부터 끝까지 삭제', async ({ page }) => {
    await openApp(page, { turns: makeTurns(6) });
    await enterRoom(page);
    await page.locator('#aiTurnCard_4 [data-more-turn]').click();
    await page.locator('#popDelFrom').click();
    await expect(page.locator('#aiTurnCard_4')).toHaveCount(0);
    expect((await storedRoom(page)).turns).toHaveLength(4);
  });

  test('오래된 대화 하나를 지워도 뒤쪽 기억이 사라지지 않고 정리 위치가 한 칸만 당겨진다', async ({ page }) => {
    const card = (n, a, b) => ({ id: `c${n}`, title: `기억 ${n}`, summary: `기억 내용 ${n}`, enabled: true, sourceTurnStart: a, sourceTurnEnd: b, updatedAt: 1 });
    const summaryCards = [card(1, 1, 10), card(2, 11, 20), card(3, 21, 30), card(4, 31, 40), card(5, 41, 50)];
    await openApp(page, { turns: makeTurns(60), room: { rpMemory: { summaryCards, lastSummarizedTurn: 50, lastMemorySummarizedTurn: 50, lastObserveSummarizedTurn: 50, updatedAt: 1 } } });
    await enterRoom(page);
    await page.evaluate(() => { document.getElementById('chatScrollArea').scrollTop = 0; });
    await page.locator('#aiTurnCard_5').waitFor({ state: 'attached' }).catch(() => {});
    await page.evaluate(() => {
      const r = window.__dearestPainterBridge.state.rooms[0];
      r.turns.splice(5, 1);
      window.DearestRpHelper.reconcileMemoryAfterTurnMutation(r, 5, 'delete');
    });
    const mem = await page.evaluate(() => window.__dearestPainterBridge.state.rooms[0].rpMemory);
    expect(mem.summaryCards.map((c) => [c.id, c.sourceTurnStart, c.sourceTurnEnd, Boolean(c.stale)])).toEqual([
      ['c1', 1, 9, true], ['c2', 10, 19, false], ['c3', 20, 29, false], ['c4', 30, 39, false], ['c5', 40, 49, false],
    ]);
    expect(mem.lastMemorySummarizedTurn).toBe(49);
  });
});

test.describe('모델 즐겨찾기', () => {
  const favs = async (page) => (await storedPrefs(page)).favoriteModels;
  const toggle = async (page, model, tab) => {
    await page.locator('#btnModelQuick').click();
    await page.locator(`[data-mpop-tab="${tab}"]`).click();
    await page.locator(`[data-fav-model="${model}"]`).click();
    await page.keyboard.press('Escape');
  };

  test('고른 세 개가 새로고침과 재실행 뒤에도 그대로다', async ({ page }) => {
    await openApp(page, { prefs: { favoriteModels: FAVS } });
    expect(await favs(page)).toEqual(FAVS);
    for (let i = 0; i < 3; i++) { await page.reload(); await ready(page); }
    expect(await favs(page)).toEqual(FAVS);
    await enterRoom(page);
    await page.locator('#btnModelQuick').click();
    await page.locator('[data-mpop-tab="fav"]').click();
    await expect(page.locator('#popoverRoot .cr-mrow-star.is-fav')).toHaveCount(3);
  });

  test('전부 해제한 빈 목록도 그대로 유지된다', async ({ page }) => {
    await openApp(page, { prefs: { favoriteModels: [FAVS[1]] } });
    await enterRoom(page);
    await toggle(page, FAVS[1], 'claude');
    await expect.poll(() => favs(page)).toEqual([]);
    await page.reload();
    await ready(page);
    expect(await favs(page)).toEqual([]);
    expect(await page.evaluate(() => window.__dearestPainterBridge.state.prefs.favoriteModels)).toEqual([]);
  });

  test('추가와 해제가 저장된다', async ({ page }) => {
    await openApp(page, { prefs: { favoriteModels: [FAVS[0]] } });
    await enterRoom(page);
    await toggle(page, FAVS[1], 'claude');
    await expect.poll(async () => (await favs(page)).slice().sort()).toEqual([FAVS[0], FAVS[1]].sort());
    await toggle(page, FAVS[0], 'gemini');
    await expect.poll(() => favs(page)).toEqual([FAVS[1]]);
  });

  test('처음 설치한 기기의 기본값이 다른 기기에서 고른 즐겨찾기를 덮지 않는다', async ({ page }) => {
    await openApp(page);
    const r = await page.evaluate((FAVS) => {
      const S = window.DearestStorage;
      // 이 기기: 사용자가 손댄 적 없는 최신 시각의 문서 / 서버: 예전에 사용자가 고른 목록
      const local = { favoriteModels: ['기본값'], fontSize: 20, _fieldTimes: { fontSize: 900 }, _baseAt: 0 };
      const remote = { favoriteModels: FAVS, fontSize: 15, _fieldTimes: { favoriteModels: 500, fontSize: 500 }, _baseAt: 400 };
      return [S.mergeAppPrefs(local, 1000, remote, 500), S.mergeAppPrefs(remote, 500, local, 1000)];
    }, FAVS);
    for (const m of r) {
      expect(m.favoriteModels).toEqual(FAVS);
      expect(m.fontSize).toBe(20);
    }
  });

  test('다른 기기에서 모두 해제한 것이 더 최근이면 빈 목록이 된다', async ({ page }) => {
    await openApp(page);
    const m = await page.evaluate((FAVS) => window.DearestStorage.mergeAppPrefs(
      { favoriteModels: FAVS, _fieldTimes: { favoriteModels: 100 }, _baseAt: 0 }, 100,
      { favoriteModels: [], _fieldTimes: { favoriteModels: 200 }, _baseAt: 0 }, 200), FAVS);
    expect(m.favoriteModels).toEqual([]);
  });

  test('앱을 여는 것만으로는 설정 변경 시각이 올라가지 않는다', async ({ page }) => {
    await openApp(page, { prefs: { favoriteModels: FAVS } });
    const at = () => readStore(page, 'kv', 'appPrefs:local').then((r) => r.updatedAt);
    const first = await at();
    await page.waitForTimeout(30);
    for (let i = 0; i < 2; i++) { await page.reload(); await ready(page); await page.waitForTimeout(100); }
    expect(await at()).toBe(first);
    expect(Object.keys((await storedPrefs(page))._fieldTimes || {})).toEqual([]);
  });
});

test('설정 저장이 겹쳐도 먼저 바꾼 항목이 되돌아가지 않는다', async ({ page }) => {
  await openApp(page);
  await page.evaluate(async () => {
    const S = window.DearestStorage;
    const p = window.__dearestPainterBridge.state.prefs;
    const jobs = [];
    for (const [k, v] of [['colorMode', 'dark'], ['rpAutoMemoryEveryTurns', 9], ['enterToSend', false], ['lastActiveRoomId', 'x']]) { p[k] = v; jobs.push(S.saveAppPrefs(p)); }
    await Promise.all(jobs);
  });
  expect(await storedPrefs(page)).toMatchObject({ colorMode: 'dark', rpAutoMemoryEveryTurns: 9, enterToSend: false, lastActiveRoomId: 'x' });
});
