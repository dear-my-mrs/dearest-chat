import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, storedRoom, makeTurns } from './helpers.mjs';

const last = (room) => room.turns[room.turns.length - 1];

test('메시지를 보내면 답변이 저장되고 입력창이 비워진다', async ({ page }) => {
  const api = await openApp(page);
  await enterRoom(page);
  await send(page, '안녕');
  await idle(page);
  await expect(page.locator('#chatInput')).toHaveValue('');
  const t = last(await storedRoom(page));
  expect(t.user.content).toBe('안녕');
  expect(t.replies).toHaveLength(1);
  expect(t.replies[0].content).toContain('비가 오네');
  expect(t.replies[0].pending).toBeFalsy();
  expect(t.failure).toBeFalsy();
  expect(await api.log()).toHaveLength(1);
});

for (const [mode, kind] of [['refuse', 'network'], ['cut', 'network'], ['sse-error', 'api'], ['http402', 'api'], ['http500', 'api']]) {
  test(`실패(${mode})해도 내 메시지가 남고, 오류 문구가 답변으로 저장되지 않고, 다시 시도가 된다`, async ({ page }) => {
    const api = await openApp(page);
    await enterRoom(page);
    await api.set({ mode });
    await send(page, '오늘 비가 와');
    await idle(page);

    const card = page.locator('.gen-fail-card');
    await expect(card).toBeVisible();
    await expect(page.locator('#chatMessages')).not.toContainText('생성 오류');
    let room = await storedRoom(page);
    const n = room.turns.length;
    expect(last(room).user.content).toBe('오늘 비가 와');
    expect(last(room).replies).toHaveLength(0);
    expect(last(room).failure.kind).toBe(kind);
    // 실패한 답변에는 정상 답변용 버튼이 없다
    await expect(page.locator('.gen-fail-row .msg-footer')).toHaveCount(0);

    await api.set({ mode: 'ok' });
    const before = (await api.log()).length;
    await page.locator('[data-retry-turn]').click();
    await idle(page);
    await expect(card).toHaveCount(0);
    room = await storedRoom(page);
    expect(room.turns).toHaveLength(n); // 같은 사용자 메시지가 두 번 생기지 않는다
    expect(last(room).replies[0].content).toContain('비가 오네');
    expect(last(room).failure).toBeFalsy();

    const log = await api.log();
    expect(log).toHaveLength(before + 1);
    const sent = JSON.stringify(log.at(-1).body.messages);
    expect(sent).not.toMatch(/생성 오류|Load failed|Failed to fetch|mock upstream|Insufficient/);
    expect(sent.split('오늘 비가 와').length - 1).toBe(1);
  });
}

test('전송 버튼을 연달아 눌러도 요청은 한 번만 간다', async ({ page }) => {
  const api = await openApp(page);
  await enterRoom(page);
  await api.set({ delay: 40 });
  await page.locator('#chatInput').fill('한 번만');
  await page.evaluate(() => { const b = document.getElementById('btnSendChat'); b.click(); });
  await page.evaluate(() => document.getElementById('chatInput').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  await idle(page);
  expect(await api.log()).toHaveLength(1);
  expect((await storedRoom(page)).turns.filter((t) => t.user?.content === '한 번만')).toHaveLength(1);
});

test('예전에 저장된 생성 오류 문구는 실패 표시로 바뀌고 요청에서 빠진다', async ({ page }) => {
  const turns = makeTurns(2);
  turns.push({ id: 't3', prologue: false, user: { content: '마지막 말', createdAt: 1 }, activeIdx: 0, replies: [{ id: 'r3', content: '*(생성 오류: Load failed)*', createdAt: 2, illustrations: [] }] });
  const api = await openApp(page, { turns });
  await enterRoom(page);
  await expect(page.locator('.gen-fail-card')).toBeVisible();
  await expect(page.locator('#chatMessages')).not.toContainText('Load failed');
  await page.locator('[data-retry-turn]').click();
  await idle(page);
  expect(JSON.stringify((await api.log())[0].body.messages)).not.toContain('생성 오류');
  const room = await storedRoom(page);
  expect(room.turns).toHaveLength(4);
  expect(last(room).replies.at(-1).content).toContain('비가 오네');
});

test('생성 중에 앱이 닫혀도 다시 열면 메시지가 남고 다시 시도할 수 있다', async ({ page }) => {
  const api = await openApp(page);
  await enterRoom(page);
  await api.set({ delay: 400 });
  await send(page, '닫히기 직전');
  await expect.poll(async () => last(await storedRoom(page)).user?.content).toBe('닫히기 직전');
  await page.reload();
  await page.waitForFunction(() => window.__dearestPainterBridge?.state?.rooms?.length > 0);
  await enterRoom(page);
  await expect(page.locator('.gen-fail-card')).toBeVisible();
  await expect(page.locator('[data-retry-turn]')).toBeEnabled();
});

test('재생성이 실패해도 기존 답변은 그대로다', async ({ page }) => {
  const api = await openApp(page);
  await enterRoom(page);
  await api.set({ mode: 'refuse' });
  await page.locator('[data-reroll="3"]').click();
  await expect(page.locator('.gen-fail-card')).toBeVisible();
  await idle(page);
  const t = last(await storedRoom(page));
  expect(t.replies).toHaveLength(1);
  expect(t.replies[0].content).toContain('답변 3번');
});
