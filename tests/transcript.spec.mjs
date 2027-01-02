import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { openApp, enterRoom, makeTurns } from './helpers.mjs';

// 저장 결과는 내려받은 파일 내용으로 확인한다
async function save(page, setup) {
  if (!(await page.locator('.dlg').count())) {
    if (!(await page.locator('#chatDrawer').isVisible())) await page.locator('#btnToggleDrawer').click();
    await page.locator('#drMenuExport').click();
  }
  await setup?.(page.locator('.dlg'));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.dlg [data-act="save"]').click()]);
  const text = fs.readFileSync(await dl.path(), 'utf8');
  await expect(page.locator('.dlg [data-act="save"]')).toBeEnabled();
  return { name: dl.suggestedFilename(), text };
}
const pick = (dlg, name, value) => dlg.locator(`label:has(> input[name="${name}"][value="${value}"])`).click();
// 아이폰은 공유 창으로 저장하므로 시험에서는 내려받기로 보낸다
test.beforeEach(({ page }) => page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); }));
const turns = () => {
  const t = makeTurns(12);
  t[3].replies.push({ id: 'r3b', content: '다시 만든 세 번째 답변이다.', createdAt: t[3].replies[0].createdAt + 1, illustrations: [] });
  t[3].activeIdx = 1;
  t[5].replies[0].content += '\n\n<!-- 숨은 메모 -->';
  return t;
};

test('로그 저장: 전체를 TXT로 저장하면 프롤로그부터 지금 고른 답변까지 들어가고 숨은 메모는 빠진다', async ({ page }) => {
  await openApp(page, { turns: turns() });
  await enterRoom(page);
  const { name, text } = await save(page);
  expect(name).toMatch(/_1-12턴\.txt$/);
  expect(text).toContain('===== TURN 0 =====');
  expect(text).toContain('===== TURN 12 =====');
  expect(text).toContain('다시 만든 세 번째 답변이다.');
  expect(text).not.toContain('답변 3번 첫 문단');
  expect(text).not.toContain('숨은 메모');
});

test('로그 저장: 구간, 다른 버전, 최근, 새 턴만이 고른 대로 저장된다', async ({ page }) => {
  await openApp(page, { turns: turns() });
  await enterRoom(page);
  const range = await save(page, async (d) => {
    await pick(d, 'mode', 'range'); await d.locator('[name="from"]').fill('3'); await d.locator('[name="to"]').fill('4');
    await pick(d, 'tab', 'more'); await d.locator('label:has([name="alts"])').click(); await pick(d, 'tab', 'main');
  });
  expect(range.text.match(/===== TURN \d+ =====/g)).toEqual(['===== TURN 3 =====', '===== TURN 4 =====']);
  expect(range.text).toContain('(다른 버전 1)\n답변 3번 첫 문단');
  const recent = await save(page, async (d) => { await pick(d, 'mode', 'recent'); await d.locator('[name="recent"]').fill('2'); await pick(d, 'format', 'md'); });
  expect(recent.name).toMatch(/_11-12턴\.md$/);
  await pick(page.locator('.dlg'), 'mode', 'new');
  await page.locator('.dlg [data-act="save"]').click();
  await expect(page.locator('.dlg .msg')).toContainText('새로 생긴 턴이 없어요');
  await page.reload();
});

test('로그 저장: 고른 형식은 새로고침 뒤에도 남고 HTML, JSON, EPUB도 만들어진다', async ({ page }) => {
  await openApp(page, { turns: turns() });
  await enterRoom(page);
  const html = await save(page, (d) => pick(d, 'format', 'html'));
  expect(html.text).toContain('턴 번호로 이동');
  const json = await save(page, (d) => pick(d, 'format', 'json'));
  expect(JSON.parse(json.text).messages).toHaveLength(25);
  const epub = await save(page, (d) => pick(d, 'format', 'epub'));
  expect(epub.text.startsWith('PK')).toBe(true);
  expect(await page.evaluate(() => JSON.parse(localStorage['dearest_transcript:options']).format)).toBe('epub');
});
