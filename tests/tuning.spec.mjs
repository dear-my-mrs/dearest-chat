import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { openApp, enterRoom, makeTurns, send, idle, storedRoom, storedPrefs } from './helpers.mjs';

const press = async (page, sel) => {
  await page.locator(sel).first().waitFor({ state: 'attached' });
  await page.evaluate((s) => document.querySelector(s).click(), sel);
};
const openBridge = async (page, sub) => {
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await press(page, '[data-rphtab="bridge"]');
  await press(page, `[data-rph-bridgesub="${sub}"]`);
};
const again = async (page) => {
  await page.reload();
  await enterRoom(page);
};
const textOf = (body) => JSON.stringify(body.messages).replace(/\\n/g, '\n').replace(/\\"/g, '"');
const chats = async (api) => (await api.log()).map((x) => x.body).filter((r) => r.messages && !/JSON만 정확히|순수 JSON|\[응답 스키마\]/.test(JSON.stringify(r.messages)));
const last = async (api) => (await chats(api)).at(-1);
const head = (s) => s.split('\n')[0].trim();

test('답변 보정 글은 원본 그대로 들어가고 스위치를 끄면 빠진다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(3) });
  await enterRoom(page);
  await send(page, '안녕');
  await idle(page);
  const O = await page.evaluate(() => ({ b: window.DearestRphOriginals.tuning.blocks, p: window.DearestRphOriginals.tuning.profiles }));
  const first = textOf(await last(api));
  for (const s of [O.b.plotTop, O.b.groundTop, O.b.voiceTop, O.p.claude.coreTop]) expect(first).toContain(head(s));
  expect(first).not.toContain(head(O.b.hardcoreTop));
  expect(first).toContain('만 19세 이상 성인 인물 사이에서만');
  // 마무리 지침은 대화 뒤에 온다
  expect(first.lastIndexOf(head(O.b.noNpcLine))).toBeGreaterThan(first.indexOf('마지막 문단이다'));

  await openBridge(page, 'tuning');
  await press(page, '[data-rph-tune="strictPlot"]');
  await press(page, '[data-rph-tune="hardcoreCrisis"]');
  await expect.poll(async () => (await storedPrefs(page)).rphTuning).toMatchObject({ strictPlot: false, hardcoreCrisis: true });
  await again(page);
  await send(page, '또 안녕');
  await idle(page);
  const second = textOf(await last(api));
  expect(second).not.toContain(head(O.b.plotTop));
  expect(second).toContain(head(O.b.hardcoreTop));
});

test('지침 원문을 고치면 요청에 들어가고 기본값으로 되돌릴 수 있다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(3) });
  await enterRoom(page);
  await openBridge(page, 'tuning');
  await press(page, '[data-rph-tune-edit="claude"]');
  await page.locator('#rphTune_top').fill('[내 지침] 고친 글');
  await press(page, '#rphTuneSave');
  await expect.poll(async () => (await storedPrefs(page)).rphTuning.overrides?.claude?.top).toBe('[내 지침] 고친 글');
  await expect(page.locator('#rphTuneSheet')).toHaveCount(0);
  await expect(page.locator('[data-rph-tune-edit="claude"]')).toBeAttached();
  await again(page);
  await send(page, '안녕');
  await idle(page);
  expect(textOf(await last(api))).toContain('[내 지침] 고친 글');
  await openBridge(page, 'tuning');
  await press(page, '[data-rph-tune-edit="claude"]');
  await press(page, '#rphTuneDefault');
  await press(page, '#rphTuneSave');
  await expect.poll(async () => Object.keys((await storedPrefs(page)).rphTuning.overrides || {})).toEqual([]);
});

test('예전 설정은 뜻을 그대로 옮긴다', async ({ page }) => {
  const old = { tuningMode: 'qwen', rpVoiceGuardEnabled: false, commonRules: { enabled: true, proseHygiene: false, hardcoreCrisis: true, commonExtra: '호칭은 선생님' } };
  await openApp(page, { turns: makeTurns(2), prefs: old });
  await enterRoom(page);
  const got = await page.evaluate((p) => {
    window.DearestRphGuides.migrateTuning(p);
    return window.DearestRphGuides.tuningOf(p);
  }, old);
  expect(got).toMatchObject({ mode: 'other', antiRepeat: false, voice: false, hardcoreCrisis: true, commonExtra: '호칭은 선생님', strictPlot: true });
  const off = await page.evaluate(() => {
    const p = { commonRules: { enabled: false } };
    window.DearestRphGuides.migrateTuning(p);
    return p.rphTuning.mode;
  });
  expect(off).toBe('off');
});

test('다시 쓰기는 원본 단계 지시문을 보내고 앞부분은 채팅과 같게 둔다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(3) });
  await enterRoom(page);
  await send(page, '안녕');
  await idle(page);
  const chat = await last(api);
  await openBridge(page, 'rewrite');
  await press(page, '[data-rph-rwlv="4"]');
  await expect.poll(async () => (await storedPrefs(page)).rpRewrite?.level).toBe(4);
  await page.locator('#rphInpRwDirInline').fill('더 차갑게');
  await press(page, '#rphBtnExecRwInline');
  await expect.poll(async () => (await chats(api)).length).toBe(2);
  await idle(page);
  const redo = await last(api);
  const body = textOf(redo);
  expect(body).toContain('<crack_first_pass>');
  expect(body).toContain('「더 차갑게」');
  expect(body).toContain('[마감 점검 — 4단계');
  expect(JSON.stringify(redo.messages[0])).toBe(JSON.stringify(chat.messages[0]));
  await expect.poll(async () => (await storedRoom(page)).turns.at(-1).replies.length).toBe(2);
  expect((await storedRoom(page)).turns.at(-1).activeIdx).toBe(1);
});

test('매 턴 자동 다시 쓰기는 켰을 때만 한 번 더 요청한다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(2), prefs: { rpAutoEnabled: false } });
  await enterRoom(page);
  await send(page, '하나');
  await idle(page);
  expect(await chats(api)).toHaveLength(1);
  await openBridge(page, 'rewrite');
  await press(page, '#rphSwRwAuto');
  await expect.poll(async () => (await storedPrefs(page)).rpRewrite?.auto).toBe(true);
  await again(page);
  await send(page, '둘');
  await expect.poll(async () => (await chats(api)).length).toBe(3);
  await idle(page);
  await expect.poll(async () => (await storedRoom(page)).turns.at(-1).replies.length).toBe(2);
});

test('추가 노트는 요청에 들어가고 원본 형식으로 내보내고 불러온다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(2) });
  await enterRoom(page);
  await openBridge(page, 'notes');
  await press(page, '#rphSwLead');
  await page.locator('#rphInpLead').fill('첫 문구');
  await page.locator('#rphInpGlobalBottom').fill('끝 강조');
  await page.locator('#rphInpRoomMemo').fill('장면 메모');
  const [dl] = await Promise.all([page.waitForEvent('download'), press(page, '#rphBtnNotesExport')]);
  const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  expect(file.format).toBe('rph-studio-notes-v1');
  expect(file.notes).toMatchObject({ leadOn: true, lead: '첫 문구', bottomForce: '끝 강조' });
  expect(Object.values(file.notes.byRoom)[0]).toMatchObject({ memo: '장면 메모' });

  file.notes.topSystem = '불러온 상단';
  file.config.tuning.overrides = { gpt: { top: '가', bottom: '나' } };
  file.config.lang = { foo: 1 };
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), press(page, '#rphBtnNotesImport')]);
  await fc.setFiles({ name: 'n.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await expect.poll(async () => (await storedPrefs(page)).bridgeTopNote).toBe('불러온 상단');
  const p = await storedPrefs(page);
  expect(p.rphTuning.overrides.gpt).toEqual({ top: '가', bottom: '나' });
  expect(p.rphNotesRest.config.lang).toEqual({ foo: 1 });
  await again(page);
  await send(page, '안녕');
  await idle(page);
  const body = textOf(await last(api));
  for (const s of ['첫 문구', '불러온 상단', '끝 강조', '장면 메모']) expect(body).toContain(s);
});
