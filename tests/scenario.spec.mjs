import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, ready, makeTurns, distanceFromBottom, storedRoom, storedPrefs } from './helpers.mjs';

// 한 사람이 처음부터 끝까지 이어서 쓰는 29단계. 단계마다 화면, 저장된 기록, 보낸 요청 수를 함께 본다.
test('통합 시나리오 29단계', async ({ page, context }, info) => {
  test.setTimeout(120_000);
  page.on('dialog', (d) => d.accept());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|Did not parse stylesheet/.test(m.text())) errors.push(m.text()); });
  const shot = async (n) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/scenario-${info.project.name}-${n}.png` }); };
  const chatCalls = async () => (await api.log()).filter((x) => !/JSON만 정확히/.test(JSON.stringify(x.body.messages.slice(0, 1))));
  // 찾기와 누르기 사이에 목록이 다시 그려지면 떨어져 나간 요소를 누르게 되므로 한 번에 처리한다
  const tapEval = async (sel) => { await page.locator(sel).first().waitFor({ state: 'attached' }); await page.evaluate((s) => document.querySelector(s).click(), sel); };

  // 오래전 비 오는 날의 약속을 심어 둔다
  const turns = makeTurns(40);
  turns[6].user.content = '빗소리를 들으며 그를 바라본다.';
  turns[6].replies[0].content = '비가 쏟아지는 처마 밑에서 두 사람은 크게 다투었다. 한참 뒤 그가 먼저 사과했다.\n\n"다시는 말없이 떠나지 않겠다."';
  // 1. 접속
  const api = await openApp(page, { turns, prefs: { rpAutoEnabled: true, rpAutoMemoryEveryTurns: 4, rpAutoObserveEveryTurns: 2, dialogueHighlight: true }, room: { rpMemory: { summaryCards: [], lastSummarizedTurn: 40, lastMemorySummarizedTurn: 40, lastObserveSummarizedTurn: 40 } } });
  await page.evaluate(async () => { const S = window.DearestStorage; await S.saveRoom({ id: 'room2', storyId: 's1', personaId: 'p1', title: '다른 방', turns: [{ id: 'z', user: { content: '안녕' }, activeIdx: 0, replies: [{ id: 'zr', content: '다른 방의 답변이다.' }] }] }); });
  await page.reload();
  await ready(page);
  await api.set({ summaryReply: JSON.stringify({ newOrUpdatedCards: [{ title: '등대 열쇠', summary: '하린은 등대의 열쇠를 맡았다.' }] }) });
  // 2~4. 스토리 선택, 프로필 확인, 이전 화면 복귀
  await enterRoom(page);
  await tapEval('#btnChatOpenStoryDetail');
  await tapEval('[data-st-dtab="start"]');
  await tapEval('#btnPickPersonaInStartModal');
  await expect(page.locator('#modalRoot')).toContainText('하린');
  await page.keyboard.press('Escape');
  await expect(page.locator('#btnPickPersonaInStartModal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#modalRoot')).toBeHidden();
  // 5~6. 대화방과 최신 메시지
  await expect(page.locator('#aiTurnCard_40')).toBeInViewport();
  expect(await distanceFromBottom(page)).toBeLessThanOrEqual(2);
  await shot('06');
  // 7~8. 모델과 즐겨찾기
  await page.locator('#btnModelQuick').click();
  const favsBefore = await page.evaluate(() => window.__dearestPainterBridge.state.prefs.favoriteModels.length);
  await tapEval('#popoverRoot .cr-mrow-star.is-fav');
  await expect.poll(async () => (await storedPrefs(page)).favoriteModels?.length).toBe(favsBefore - 1); // 저장이 끝난 뒤의 값을 기준으로 삼는다
  const favs = (await storedPrefs(page)).favoriteModels;
  await shot('08');
  await page.keyboard.press('Escape');
  // 9~12. 입력, 전송, 스트리밍
  await api.set({ delay: 40, reply: '창가에 선 그가 고개를 돌렸다.\n\n"오래 기다렸어?"\n\n'.repeat(12) });
  await page.locator('#chatInput').click();
  await send(page, '창밖에는 어느새 비가 내리고 있었다.');
  await expect(page.locator('#chatInput')).toHaveValue('');
  await expect(page.locator('#aiTurnCard_41')).toContainText('창가에');
  // 13. 생성 중 지난 대화를 본다
  await page.evaluate(() => { const s = document.getElementById('chatScrollArea'); s.dispatchEvent(new WheelEvent('wheel', { deltaY: -600 })); s.scrollTop -= 1200; });
  await page.waitForTimeout(200);
  const held = await page.evaluate(() => document.getElementById('chatScrollArea').scrollTop);
  await page.waitForTimeout(400);
  expect(Math.abs((await page.evaluate(() => document.getElementById('chatScrollArea').scrollTop)) - held)).toBeLessThanOrEqual(2);
  await idle(page);
  // 14. 본문과 형광펜, 22. 회상
  expect((await storedRoom(page)).turns[41].replies[0].content).toContain('오래 기다렸어');
  await expect(page.locator('#aiTurnCard_41 .ai-md-slot')).toContainText('오래 기다렸어');
  const sent = await chatCalls();
  expect(sent).toHaveLength(1);
  expect(JSON.stringify(sent[0].body)).toContain('다시는 말없이 떠나지 않겠다');
  await tapEval('#btnScrollBottom');
  await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(2);
  await shot('14');
  // 15~16. 다시 쓰기와 버전 변경
  await api.set({ delay: 5, reply: '두 번째 판본의 답변이다.' });
  await tapEval('[data-reroll="41"]');
  await expect(page.locator('#aiTurnCard_41')).toContainText('두 번째 판본');
  await idle(page);
  await tapEval('[data-prev-rep="41"]');
  await expect(page.locator('#aiTurnCard_41')).toContainText('오래 기다렸어');
  await tapEval('[data-next-rep="41"]');
  await expect(page.locator('#aiTurnCard_41')).toContainText('두 번째 판본');
  // 17~18. 보고 있는 답변만 삭제, 내 메시지는 그대로
  await tapEval('#aiTurnCard_41 [data-more-turn]');
  await tapEval('#popTurnDelete');
  await expect.poll(async () => (await storedRoom(page)).turns[41].replies.length).toBe(1);
  expect((await storedRoom(page)).turns[41].user.content).toBe('창밖에는 어느새 비가 내리고 있었다.');
  // 19. 내 메시지 수정
  await tapEval('[data-edit-user="41"]');
  await page.locator('#inpInlineMsgEdit').fill('창밖에는 비가 그쳐 있었다.');
  await tapEval('[data-inline-edit-save="41:user"]');
  await expect.poll(async () => (await storedRoom(page)).turns[41].user.content).toBe('창밖에는 비가 그쳐 있었다.');
  expect((await storedRoom(page)).turns[41].replies).toHaveLength(1);
  // 20. 이어쓰기
  await api.set({ reply: '이어진 장면이다.' });
  await tapEval('#aiTurnCard_41 [data-more-turn]');
  if (await page.locator('#popTurnContinue').count()) await tapEval('#popTurnContinue');
  else { await page.keyboard.press('Escape'); await tapEval('[data-continue-turn="41"]'); }
  await expect(page.locator('#aiTurnCard_42')).toContainText('이어진 장면');
  await idle(page);
  // 21. 자동 정리
  for (const t of ['셋째 말.', '넷째 말.']) { await send(page, t); await idle(page); }
  await expect.poll(async () => (await storedRoom(page)).rpMemory.summaryCards.map((c) => c.title), { timeout: 15000 }).toContain('등대 열쇠');
  expect(await chatCalls()).toHaveLength(5);
  // 23~24. 설정 변경, 바깥을 눌러 닫기
  await page.evaluate(() => document.getElementById('btnOpenSettings').click());
  await expect(page.locator('#modalRoot')).toBeVisible();
  await page.evaluate(() => { const r = document.getElementById('modalRoot'); r.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); r.click(); });
  await expect(page.locator('#modalRoot')).toBeHidden();
  await expect(page.locator('#viewChatRoom')).toBeVisible();
  const mode = await page.evaluate(() => document.documentElement.dataset.colorMode);
  await tapEval('#btnTrayNight');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.colorMode)).not.toBe(mode);
  // 25~26. 다른 방에 갔다가 돌아온다
  await tapEval('[data-open-room="room2"]');
  await expect(page.locator('#chatMessages')).toContainText('다른 방의 답변');
  await expect(page.locator('#chatMessages')).not.toContainText('넷째 말');
  await enterRoom(page);
  await expect(page.locator('#aiTurnCard_44')).toBeInViewport();
  expect(await distanceFromBottom(page)).toBeLessThanOrEqual(2);
  // 27. 새로고침
  const kept = await storedRoom(page);
  await page.reload();
  await ready(page);
  await enterRoom(page);
  expect(await distanceFromBottom(page)).toBeLessThanOrEqual(2);
  await shot('27');
  // 28~29. 창을 닫았다 다시 열어도 그대로다
  const again = await context.newPage();
  await page.close();
  await again.goto('/index.html');
  await ready(again);
  const after = await storedRoom(again);
  expect(after.turns.map((t) => [t.user?.content, t.replies.map((r) => r.content)])).toEqual(kept.turns.map((t) => [t.user?.content, t.replies.map((r) => r.content)]));
  expect(after.rpMemory.summaryCards.map((c) => c.title)).toContain('등대 열쇠');
  const prefs = await storedPrefs(again);
  expect(prefs.favoriteModels).toEqual(favs);
  expect(prefs.colorMode).not.toBe(mode);
  expect(errors).toEqual([]);
});