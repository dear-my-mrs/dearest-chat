// 폰에서 하던 대화가 컴퓨터에 뜨는지, 두 기기가 서로의 대화를 지우지 않는지 확인한다.
// 드라이브는 가짜이고, 걸리는 시간은 2027-01-02 실제 서버 실행 기록을 줄여서 흉내 낸다.
import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, storedRoom, makeTurns } from './helpers.mjs';

const T0 = Date.parse('2026-12-01T00:00:00Z');
const extra = (id, text, at = T0 + 90 * 60000) => ({
  id, prologue: false, user: { content: `${text} 입력`, createdAt: at }, activeIdx: 0,
  replies: [{ id: `${id}r`, content: text, model: '시험 모델', createdAt: at, illustrations: [] }],
});

// 다른 기기가 올린 파일을 담은 가짜 드라이브
async function drive(page, { wait = {}, files = {} } = {}) {
  const d = { files, log: [], wait };
  await page.route('**/__drive', async (route) => {
    const req = JSON.parse(route.request().postData());
    d.log.push(req.action === 'put' ? `put:${req.kind}` : req.action === 'getBatch' ? `get:${req.fileIds}` : req.action);
    const reply = (o) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, ...o }) }).catch(() => {});
    if (req.action === 'index') {
      const list = (k) => Object.values(d.files).filter((f) => f.kind === k).map((f) => ({ id: f.id, fileId: f.fileId, updatedAt: f.updatedAt }));
      const now = { stories: list('story'), rooms: list('room'), personas: list('persona'), prefs: list('prefs')[0] || null, tombstones: {} };
      await new Promise((r) => setTimeout(r, d.wait.index || 0));
      return reply(now);
    }
    if (req.action === 'getBatch') {
      await new Promise((r) => setTimeout(r, d.wait.getBatch || 0));
      return reply({ items: req.fileIds.map((x) => Object.values(d.files).find((f) => f.fileId === x)).filter(Boolean), hasMore: false });
    }
    if (req.action === 'put') {
      await new Promise((r) => setTimeout(r, d.wait.put || 0));
      const id = req.kind === 'prefs' ? 'main' : req.id;
      d.files[`${req.kind}:${id}`] = { kind: req.kind, id, fileId: `f-${req.kind}-${id}`, updatedAt: req.updatedAt, payload: req.payload };
      return reply({ updatedAt: req.updatedAt });
    }
    return reply({ features: [] });
  });
  await page.addInitScript(() => {
    const before = window.fetch;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      return /script\.google\.com/.test(url) ? before('/__drive', { method: 'POST', body: init.body, signal: init.signal }) : before(input, init);
    };
  });
  d.room = () => d.files['room:room1'];
  d.fromPhone = (turns, at = Date.now()) => {
    d.files['room:room1'] = {
      kind: 'room', id: 'room1', fileId: 'f-room-room1', updatedAt: at,
      payload: { id: 'room1', storyId: 's1', personaId: 'p1', title: '시험 작품', ownerId: 'gd:tester', turns, createdAt: 1, updatedAt: at, rpMemoryEnabled: true },
    };
  };
  return d;
}

// 로그인한 컴퓨터. 처음 맞추기가 끝난 상태에서 시작한다
async function desktop(page, opts) {
  const api = await openApp(page, { script: 'new', open: false });
  const d = await drive(page, opts);
  await page.goto('/index.html');
  await page.waitForFunction(() => window.__dearestPainterBridge?.state?.rooms?.length > 0);
  await page.evaluate(() => document.querySelectorAll('#modalRoot:not([hidden])').forEach((m) => { m.hidden = true; }));
  await expect.poll(() => Boolean(d.room())).toBe(true);
  await settled(page);
  api.sync = () => page.evaluate((m) => { window.__mockApi = m; }, { id: api.id, mode: 'ok', delay: 5 });
  await api.sync();
  d.log.length = 0;
  return { api, d };
}
const settled = (page) => page.waitForFunction(() => {
  const s = window.DearestStorage.getSyncState();
  return !s.activePushes && !localStorage.getItem('dearest_dirty_sync_v1:gd:tester');
});
const ids = (room) => room.turns.map((t) => t.id);
const chat = (page) => page.locator('#chatMessages');

test('폰이 아직 올리는 중일 때 컴퓨터를 열어도, 다 올라오면 저절로 뜬다', async ({ page }) => {
  const { d } = await desktop(page);
  await enterRoom(page);
  await expect.poll(() => d.log.includes('index')).toBe(true);
  await page.waitForTimeout(500);
  d.fromPhone([...makeTurns(3), extra('ph1', '폰에서 받은 답변')]);
  await expect(chat(page)).toContainText('폰에서 받은 답변', { timeout: 15000 });
});

test('켜 둔 컴퓨터로 돌아와 손을 대면 폰에서 한 대화를 가져온다', async ({ page }) => {
  await page.clock.install();
  const { d } = await desktop(page);
  await enterRoom(page);
  await page.clock.runFor(60000);
  d.fromPhone([...makeTurns(3), extra('ph1', '폰에서 받은 답변')], await page.evaluate(() => Date.now()));
  await page.clock.runFor(90000);
  await expect(chat(page)).not.toContainText('폰에서 받은 답변');
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true })));
  await expect(chat(page)).toContainText('폰에서 받은 답변');
});

test('앱을 켤 때 작품과 다른 대화를 다 받기 전에, 마지막으로 하던 대화부터 뜬다', async ({ page }) => {
  await openApp(page, { script: 'new', open: false });
  const d = await drive(page);
  d.fromPhone([...makeTurns(3), extra('ph1', '폰에서 받은 답변')], Date.now() + 1000);
  for (let i = 0; i < 20; i++) d.files[`story:x${i}`] = { kind: 'story', id: `x${i}`, fileId: `f-x${i}`, updatedAt: 5, payload: { id: `x${i}`, title: `작품 ${i}`, ownerId: 'gd:tester' } };
  // 작품을 받는 요청은 끝내 주지 않는다
  await page.route('**/__drive', (route) => {
    const req = JSON.parse(route.request().postData());
    return req.action === 'getBatch' && !req.fileIds.includes('f-room-room1') ? undefined : route.fallback();
  });
  await page.goto('/index.html');
  await page.waitForFunction(() => window.__dearestPainterBridge?.state?.rooms?.some((r) => r.turns.some((t) => t.id === 'ph1')));
});

test('폰에서 한 대화가 오기 전에 컴퓨터에서 먼저 보내도, 폰 대화가 지워지지 않는다', async ({ page }) => {
  const { d } = await desktop(page);
  d.wait.index = 1200;
  d.fromPhone([...makeTurns(3), extra('ph1', '폰에서 받은 답변')]);
  await enterRoom(page);
  await send(page, '컴퓨터에서 보냄');
  await idle(page);
  await expect.poll(() => d.room().payload.turns.length, { timeout: 15000 }).toBe(6);
  await settled(page);
  const cloud = d.room().payload;
  expect(ids(cloud)).toContain('ph1');
  expect(cloud.turns.at(-1).user.content).toBe('컴퓨터에서 보냄');
  await expect.poll(async () => ids(await storedRoom(page))).toEqual(ids(cloud));
  await expect(chat(page)).toContainText('폰에서 받은 답변');
});

test('답변을 받는 중에 폰 대화가 도착해도 받던 답변과 폰 대화가 모두 남는다', async ({ page }) => {
  const { api, d } = await desktop(page);
  await enterRoom(page);
  await page.waitForTimeout(300);
  await page.evaluate((m) => { window.__mockApi = m; }, { id: api.id, mode: 'ok', delay: 150 });
  await send(page, '컴퓨터에서 보냄');
  d.fromPhone([...makeTurns(3), extra('ph1', '폰에서 받은 답변')]);
  await page.evaluate(() => window.DearestStorage.pullLatestFromCloudDelta({ targetRoomId: 'room1' }));
  await idle(page);
  await expect.poll(() => d.room().payload.turns.length, { timeout: 15000 }).toBe(6);
  await settled(page);
  const room = await storedRoom(page);
  expect(ids(room)).toContain('ph1');
  expect(room.turns.at(-1).replies[0].content).toContain('비가 오네');
});

test('컴퓨터에서 보관함만 바꿔도 폰에서 진행한 대화를 옛 내용으로 덮지 않는다', async ({ page }) => {
  const { d } = await desktop(page);
  d.fromPhone([...makeTurns(3), extra('ph1', '폰에서 받은 답변')]);
  await page.evaluate(async () => {
    const room = window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1');
    room.folderId = 'fd1';
    await window.DearestStorage.saveRoom(room);
  });
  await expect.poll(() => d.room().payload.folderId).toBe('fd1');
  expect(ids(d.room().payload)).toContain('ph1');
});

test('컴퓨터에서 지운 대화는 폰 기록과 합쳐도 되살아나지 않는다', async ({ page }) => {
  const { d } = await desktop(page);
  d.fromPhone([...makeTurns(3), extra('ph1', '폰에서 받은 답변')]);
  await page.evaluate(async () => {
    const S = window.DearestStorage;
    const room = window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1');
    S.markDeleted(room, { turns: room.turns.splice(2, 1) });
    await S.saveRoom(room);
  });
  await expect.poll(() => ids(d.room().payload)).toEqual(['t0', 't1', 't3', 'ph1']);
});

test('올리는 동안 바뀐 내용도 이어서 올라간다', async ({ page }) => {
  const { d } = await desktop(page, { wait: { put: 600 } });
  await page.evaluate(async () => {
    const S = window.DearestStorage;
    const room = window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1');
    room.title = '첫 번째';
    await S.saveRoom(room);
    await new Promise((r) => setTimeout(r, 300));
    room.title = '두 번째';
    await S.saveRoom(room);
  });
  await expect.poll(() => d.room().payload.title).toBe('두 번째');
});

test('바뀐 것이 없으면 대화를 다시 내려받거나 올리지 않는다', async ({ page }) => {
  const { d } = await desktop(page);
  await enterRoom(page);
  await page.waitForTimeout(1500);
  expect(d.log.filter((x) => /room/.test(x))).toEqual([]);
});
