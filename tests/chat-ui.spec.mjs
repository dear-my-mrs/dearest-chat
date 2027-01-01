import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, distanceFromBottom, ready } from './helpers.mjs';

const top = (page) => page.evaluate(() => document.getElementById('chatScrollArea').scrollTop);
const SVG = (h) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="${h}"/>`)}`;

test.describe('스크롤', () => {
  for (const n of [10, 100, 500]) {
    test(`${n}턴 방은 마지막 대화에서 열린다`, async ({ page }) => {
      await openApp(page, { turns: makeTurns(n) });
      await enterRoom(page);
      await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(2);
      await expect(page.locator(`#aiTurnCard_${n}`)).toBeInViewport();
    });
  }

  test('목록에 갔다 다시 들어와도, 새로고침해도 마지막 대화다', async ({ page }) => {
    await openApp(page, { turns: makeTurns(60) });
    await enterRoom(page);
    await page.evaluate(() => { document.getElementById('chatScrollArea').scrollTop = 300; });
    await page.locator('[data-nav="stories"], [data-crack-nav="stories"]').first().evaluate((el) => el.click());
    await expect(page.locator('#viewChatRoom')).toBeHidden();
    await enterRoom(page);
    await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(2);
    await page.reload();
    await ready(page);
    await enterRoom(page);
    await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(2);
  });

  test('늦게 뜨는 삽화 때문에 위로 밀리지 않는다', async ({ page }) => {
    const turns = makeTurns(20);
    await page.route('**/slow-*.png', async (r) => {
      await new Promise((s) => setTimeout(s, 700));
      await r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"/>' });
    });
    for (let i = 10; i <= 20; i++) turns[i].replies[0].illustrations = [{ id: `i${i}`, url: `/slow-${i}.png` }];
    await openApp(page, { turns });
    await enterRoom(page);
    await page.waitForFunction(() => { const im = document.querySelector('#aiTurnCard_20 .cm-illust img'); return im?.complete && im.naturalHeight > 0; });
    await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(2);
  });

  test('생성 중 위로 올리면 따라 내려가지 않고, 최신으로 버튼으로 돌아온다', async ({ page }) => {
    const api = await openApp(page, { turns: makeTurns(40) });
    await enterRoom(page);
    await api.set({ delay: 40, reply: '긴 답변이 이어진다.\n\n'.repeat(40) });
    await send(page, '길게 써 줘');
    await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(4);
    await page.evaluate(() => { const s = document.getElementById('chatScrollArea'); s.scrollTop -= 600; });
    await page.waitForTimeout(150);
    const a = await top(page);
    await page.waitForTimeout(700);
    expect(Math.abs((await top(page)) - a)).toBeLessThanOrEqual(2);
    await idle(page);
    expect(Math.abs((await top(page)) - a)).toBeLessThanOrEqual(4);
    await expect(page.locator('#btnScrollBottom')).toBeVisible();
    await page.locator('#btnScrollBottom').click();
    await expect.poll(() => distanceFromBottom(page)).toBeLessThanOrEqual(2);
  });

  test('이전 대화를 더 불러와도 보던 자리가 유지된다', async ({ page }) => {
    await openApp(page, { turns: makeTurns(200) });
    await enterRoom(page);
    const seen = await page.evaluate(async () => {
      const s = document.getElementById('chatScrollArea');
      s.scrollTop = 160;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const at = s.getBoundingClientRect().top;
      const row = [...s.querySelectorAll('.msg-row[data-turn-idx]')].find((x) => x.getBoundingClientRect().bottom > at + 1);
      window.__row = [row.dataset.turnIdx, row.classList.contains('user')];
      window.__first = s.querySelector('.msg-row[data-turn-idx]').dataset.turnIdx;
      const y = row.getBoundingClientRect().top - at;
      s.scrollTop = 140;
      return y + 20;
    });
    await page.waitForFunction(() => document.querySelector('.msg-row[data-turn-idx]').dataset.turnIdx !== window.__first);
    await page.waitForTimeout(200);
    const now = await page.evaluate(() => {
      const s = document.getElementById('chatScrollArea');
      const [i, u] = window.__row;
      return s.querySelector(`.msg-row${u ? '.user' : ':not(.user)'}[data-turn-idx="${i}"]`).getBoundingClientRect().top - s.getBoundingClientRect().top;
    });
    expect(Math.abs(now - seen)).toBeLessThanOrEqual(6);
  });
});

test.describe('배치', () => {
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    test(`폭 ${width}에서 가로로 넘치지 않고 하단 액션이 한 줄이며 입력창이 본문을 가리지 않는다`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 800 });
      const turns = makeTurns(12);
      turns[12].replies.push({ ...turns[12].replies[0], id: 'r12b' });
      await openApp(page, { turns });
      await enterRoom(page);
      const m = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const acts = [...document.querySelectorAll('#aiTurnCard_12 .msg-footer button')].filter((b) => b.offsetParent);
        const mids = acts.map((b) => box(b).top + box(b).height / 2);
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          stream: (() => { const s = document.getElementById('chatScrollArea'); return s.scrollWidth - s.clientWidth; })(),
          spread: Math.max(...mids) - Math.min(...mids),
          minH: Math.min(...acts.map((b) => box(b).height)),
          right: Math.max(...acts.map((b) => box(b).right)),
          labels: acts.map((b) => b.getAttribute('aria-label') || b.textContent.trim()),
          gap: box(document.querySelector('.composer-wrap')).top - box(document.querySelector('#aiTurnCard_12 .msg-footer')).bottom,
        };
      });
      expect(m.overflow).toBeLessThanOrEqual(0);
      expect(m.stream).toBeLessThanOrEqual(0);
      expect(m.spread).toBeLessThanOrEqual(1.5);
      expect(m.right).toBeLessThanOrEqual(width);
      expect(m.gap).toBeGreaterThanOrEqual(0);
      if (width <= 860) {
        expect(m.minH).toBeGreaterThanOrEqual(40);
        expect(m.labels.join()).not.toMatch(/이어쓰기|삽화|내역/);
        await expect(page.locator('#aiTurnCard_12 .msg-badge.act-pc')).toBeHidden();
      } else {
        expect(m.labels.join()).toMatch(/이어쓰기/);
      }
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-chat-${width}.png` });
    });
  }

  test('모바일에서 뺀 기능은 더보기에서 쓸 수 있다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await openApp(page);
    await enterRoom(page);
    await page.locator('#aiTurnCard_3 [data-more-turn]').click();
    const pop = page.locator('#popoverRoot');
    for (const t of ['이어쓰기', '메시지 정보', '삽화 스튜디오 열기', '답변만 삭제']) await expect(pop).toContainText(t);
    await page.locator('#popTurnUsage').click();
    await expect(pop).toContainText('글자');
  });

  test('입력창은 여러 줄이면 커지다가 안에서 스크롤되고, 전송하면 원래 높이로 돌아온다', async ({ page }) => {
    await openApp(page);
    await enterRoom(page);
    const h = () => page.locator('#chatInput').evaluate((el) => [el.offsetHeight, el.scrollHeight]);
    const [h0] = await h();
    await page.locator('#chatInput').fill('가\n나\n다');
    const [h1] = await h();
    expect(h1).toBeGreaterThan(h0);
    await page.locator('#chatInput').fill('줄\n'.repeat(40));
    const [h2, s2] = await h();
    expect(h2).toBeLessThanOrEqual(180);
    expect(s2).toBeGreaterThan(h2);
    await page.locator('#btnSendChat').click();
    await idle(page);
    expect((await h())[0]).toBe(h0);
  });

  test('한글 조합 중 Enter는 전송되지 않는다', async ({ page }) => {
    const api = await openApp(page);
    await enterRoom(page);
    await page.locator('#chatInput').fill('안녕하세');
    await page.evaluate(() => document.getElementById('chatInput').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true })));
    await page.waitForTimeout(150);
    expect(await api.log()).toHaveLength(0);
    await expect(page.locator('#chatInput')).toHaveValue('안녕하세');
  });
});

test('형광펜은 글자에만 칠해지고 생성이 끝나거나 다시 열어도 유지된다', async ({ page }, info) => {
  const long = '"비가 이렇게 오래 내릴 줄은 정말 몰랐어. 우산을 하나 더 가져올걸 그랬네. 조금만 더 기다렸다가 같이 걸어가자. 어차피 급한 일도 없잖아."';
  await page.setViewportSize({ width: 390, height: 800 });
  await openApp(page, { prefs: { dialogueHighlight: true, _v41Migrated: true }, turns: makeTurns(2, { ai: () => `그는 창밖을 오래 바라보았다.\n\n${long}\n\n빗소리가 커졌다.` }) });
  const check = async () => {
    const m = await page.evaluate(() => {
      const card = [...document.querySelectorAll('.ai-md-slot')].at(-1);
      const marks = [...card.querySelectorAll('.dlg-quote, mark')];
      const el = marks[0];
      const cs = getComputedStyle(el);
      return {
        n: marks.length, text: marks.map((x) => x.textContent).join(''), display: cs.display,
        lines: el.getClientRects().length, clone: cs.boxDecorationBreak || cs.webkitBoxDecorationBreak,
        bg: cs.backgroundColor + cs.backgroundImage,
        full: el.getBoundingClientRect().width - card.getBoundingClientRect().width,
      };
    });
    expect(m.n).toBeGreaterThan(0);
    expect(m.text).not.toContain('창밖을');
    expect(m.text).not.toContain('빗소리');
    expect(m.display).toBe('inline');
    expect(m.lines).toBeGreaterThan(1);
    expect(m.clone).toBe('clone');
    return m;
  };
  await enterRoom(page);
  const a = await check();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-highlight-390.png` });
  await page.reload();
  await ready(page);
  await enterRoom(page);
  expect((await check()).bg).toBe(a.bg);
});

test('대사 형광펜은 따옴표 모양, 줄바꿈, 지문 기호와 상관없이 대사에만 칠해진다', async ({ page }) => {
  await openApp(page);
  const marks = (src) => page.evaluate((s) => {
    const d = document.createElement('div');
    d.innerHTML = window.DearestRenderer.renderMarkdown(s, { highlightDialogue: true, mode: 'auto' }).html;
    return [...d.querySelectorAll('.dlg-quote')].map((e) => e.textContent);
  }, src);
  const cases = [
    ['그가 말했다. "안녕." 그리고 웃었다.', ['"안녕."']],
    ['“안녕" 하고 “그래” 했다.', ['“안녕"', '“그래”']],
    ['"안녕” 하고 "그래" 했다.', ['"안녕”', '"그래"']],
    ['"첫 줄이다.\n둘째 줄이다." 그가 웃었다.', ['"첫 줄이다.둘째 줄이다."']],
    ['"닫지 않은 대사\n"다음 대사." 그가 웃었다.', ['"닫지 않은 대사', '"다음 대사."']],
    ['"**정말** 그래?" 그가 물었다.', ['"정말 그래?"']],
    ['＂전각이다＂ 그가 웃었다.', ['＂전각이다＂']],
    ['화면은 6" 크기다. "작네." 그가 말했다.', ['"작네."']],
    ['그는 아무 말도 하지 않았다.', []],
  ];
  for (const [src, want] of cases) expect(await marks(src), src).toEqual(want);
});
