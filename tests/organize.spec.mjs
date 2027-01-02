import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, storedRoom } from './helpers.mjs';

// 정리 답변이 길이 한도에서 잘리거나 괄호가 빠져도, 받은 내용을 버리지 않고 기억도 망가뜨리지 않는지 본다.
const REPLY = {
  actors: [{ name: '클로이', role: '앞집에 사는 아이, 세 살', profile: '낯을 가린다.' }, { name: '마틴', role: '클로이의 아빠', profile: '목수다.' }],
  relations: [{ from: '클로이', to: '하린', relation: '이웃', knows: '하린의 이름' }, { from: '마틴', to: '하린', relation: '이웃', speech: '존댓말' }],
  facts: [{ statement: '쌍둥이 아이들은 올해 세 살이다.', knows: ['하린', '마틴'], doesNotKnow: ['클로이'] }],
};
const isObserve = (x) => /인물만 정리/.test(JSON.stringify(x.body.messages));
const isOrganize = (x) => /JSON만 정확히/.test(JSON.stringify(x.body.messages[0]));

test('어디서 잘려도 온전히 받은 항목만 남기고 정리 지점은 옮기지 않는다', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate((reply) => {
    const RP = window.DearestRpHelper;
    const full = JSON.stringify(reply, null, 2);
    const prev = { actors: [{ id: 'p', name: '클로이', role: '앞집에 사는 아이, 세 살, 금발', profile: '토끼 인형을 좋아한다.' }], lastSummarizedTurn: 36, lastMemorySummarizedTurn: 36, lastObserveSummarizedTurn: 36 };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const problems = [];
    let saved = 0;
    for (const head of ['', '```json\n']) {
      for (let n = 1; n < full.length; n++) {
        let cut = null;
        let out;
        try {
          out = RP.parseSummaryReplyToMemory(head + full.slice(0, n), prev, 40, 36, { scope: 'observe', onCut: (c) => (cut = c) });
        } catch (e) {
          if (!/읽지 못했어요/.test(e.message)) problems.push([n, e.message]);
          continue;
        }
        saved++;
        if (!cut?.observe || out.lastObserveSummarizedTurn !== 36) problems.push([n, '정리 지점이 옮겨짐']);
        if (!out.actors[0].role.includes('금발')) problems.push([n, '기존 신상이 사라짐']);
        for (const a of out.actors.slice(1)) if (a.role !== '클로이의 아빠' || a.profile !== '목수다.') problems.push([n, a.role]);
        for (const r of out.relations) { const o = reply.relations.find((x) => x.from === r.from); if (r.relation !== o.relation || r.speech !== (o.speech || '') || r.knows !== (o.knows || '')) problems.push([n, r.relation]); }
        for (const f of out.facts) if (!same(f.knows, ['하린', '마틴']) || !same(f.doesNotKnow, ['클로이'])) problems.push([n, '사실 일부만 담김']);
      }
    }
    return { problems: problems.slice(0, 5), saved };
  }, REPLY);
  expect(bad.problems).toEqual([]);
  expect(bad.saved).toBeGreaterThan(500);
});

test('끝까지 왔지만 괄호, 쉼표, 따옴표가 틀린 답변은 고쳐 읽고 끝난 것으로 친다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate((reply) => {
    const RP = window.DearestRpHelper;
    const full = JSON.stringify(reply);
    const variants = {
      대괄호: full.replace('}],"relations"', '},"relations"'),
      쉼표: full.replace('},{"name"', '}{"name"'),
      끝쉼표: full.replace('}],"relations"', '},],"relations"'),
      중괄호: full.replace('"목수다."}]', '"목수다."]'),
      줄바꿈: full.replace('낯을 가린다.', '낯을\n가린다.'),
      대사: full.replace('낯을 가린다.', '늘 "싫어!" 하고 숨는다.'),
    };
    return Object.fromEntries(Object.entries(variants).map(([k, text]) => {
      let cut = false;
      if (text === full) return [k, '바뀌지 않음'];
      const o = RP.parseSummaryReplyToMemory(text, {}, 40, 36, { scope: 'observe', onCut: () => (cut = true) });
      return [k, [o.actors.length, o.relations.length, o.facts.length, o.lastObserveSummarizedTurn, cut, o.actors[0].profile].join(' ')];
    }));
  }, REPLY);
  const ok = '2 2 1 40 false 낯을 가린다.';
  expect(r).toEqual({ 대괄호: ok, 쉼표: ok, 끝쉼표: ok, 중괄호: ok, 줄바꿈: '2 2 1 40 false 낯을\n가린다.', 대사: '2 2 1 40 false 늘 "싫어!" 하고 숨는다.' });
});

test('기억과 인물을 함께 정리하다 인물에서 잘리면 기억 쪽은 끝난 것으로 친다', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate((reply) => {
    const RP = window.DearestRpHelper;
    const full = JSON.stringify({ newOrUpdatedCards: [{ title: '이웃', summary: '앞집 아이를 만났다.' }], currentSituation: '저녁, 마당.', foreshadowing: '• 주말에 함께 놀기로 함', ...reply });
    const go = (at) => { const o = RP.parseSummaryReplyToMemory(full.slice(0, full.indexOf(at) + 3), { foreshadowing: '• 옛 약속', lastSummarizedTurn: 36, lastMemorySummarizedTurn: 36, lastObserveSummarizedTurn: 36 }, 40, 36, { onCut: () => {} }); return [o.summaryCards.length, o.lastMemorySummarizedTurn, o.lastObserveSummarizedTurn, o.foreshadowing.includes('주말')]; };
    let paste = '';
    try { RP.parseSummaryReplyToMemory(full.slice(0, -30), {}, 40, 36); } catch (e) { paste = e.message; }
    return { inPeople: go('목수다'), inMemory: go('주말에'), paste };
  }, REPLY);
  expect(r.inPeople).toEqual([1, 40, 36, true]);
  expect(r.inMemory).toEqual([1, 36, 36, false]);
  expect(r.paste).toContain('중간에 잘려'); // 직접 붙여넣을 때는 반영하지 않고 알려 준다
});

test('자동 인물 정리가 잘리면 받은 인물을 저장하고, 매 턴이 아니라 다음 차례에 이어서 한다', async ({ page }) => {
  const at = { lastSummarizedTurn: 8, lastMemorySummarizedTurn: 8, lastObserveSummarizedTurn: 8 };
  const api = await openApp(page, { turns: makeTurns(9), prefs: { rpAutoEnabled: true, rpAutoMemoryEveryTurns: 20, rpAutoObserveEveryTurns: 2 }, room: { rpMemory: { summaryCards: [], relations: [], ...at } } });
  const full = JSON.stringify(REPLY);
  await api.set({ summaryReply: full.slice(0, full.indexOf('"speech"')) });
  await enterRoom(page);
  const organized = async () => (await api.log()).filter(isOrganize);
  await send(page, '앞집 아이를 봤다.');
  await idle(page);
  await expect.poll(async () => (await storedRoom(page)).rpMemory.actors?.map((a) => a.name), { timeout: 15000 }).toEqual(expect.arrayContaining(['클로이', '마틴']));
  const mem = (await storedRoom(page)).rpMemory;
  expect(mem.relations.map((r) => r.from)).toEqual(['클로이']);
  expect(mem.lastObserveSummarizedTurn).toBe(8);
  expect(mem.lastSummaryMeta.errorMessage).toContain('받은 데까지만');
  expect((await organized()).map((x) => [isObserve(x), x.body.max_tokens])).toEqual([[true, 16384]]);

  await api.set({ summaryReply: full });
  await send(page, '인사를 했다.');
  await idle(page);
  await page.waitForTimeout(800);
  expect(await organized()).toHaveLength(1);
  await send(page, '집으로 돌아왔다.');
  await idle(page);
  await expect.poll(async () => (await storedRoom(page)).rpMemory.lastObserveSummarizedTurn, { timeout: 15000 }).toBe(12);
  const done = (await storedRoom(page)).rpMemory;
  expect(await organized()).toHaveLength(2);
  expect(JSON.stringify((await organized())[1].body.messages)).toContain('앞집 아이를 봤다.'); // 덜 받은 턴을 다시 본다
  expect(done.actors.filter((a) => a.name === '클로이')).toHaveLength(1);
  expect(done.relations).toHaveLength(2);
  expect(done.facts).toHaveLength(1);
  expect(done.lastSummaryMeta.status).toBe('success');
});

for (const [status, message] of [[400, 'max_tokens: 8192 > 5120, the maximum allowed'], [402, 'This request requires more credits, or fewer max_tokens.']]) {
  test(`길이 한도가 크다고 거절하면 줄여서 한 번만 다시 보낸다 (${status})`, async ({ page }) => {
    await openApp(page);
    const sizes = await page.evaluate(async ({ status, message }) => {
      const RP = window.DearestRpHelper;
      const real = window.fetch;
      const sent = [];
      window.fetch = async (url, init) => {
        if (!/chat\/completions/.test(String(url))) return real(url, init);
        const n = JSON.parse(init.body).max_tokens;
        sent.push(n);
        return n > 5120 ? new Response(JSON.stringify({ error: { message } }), { status }) : new Response(JSON.stringify({ choices: [{ message: { content: '{"actors":[]}' } }] }));
      };
      try {
        await RP.runAuxiliaryLlmTask({ channelPref: 'openrouter:anthropic/claude-haiku-5.5', systemPrompt: 's', userPrompt: 'u', prefs: {}, secrets: { keys: { openrouter: 'test-key' } }, maxTokens: 8192 });
      } finally {
        window.fetch = real;
      }
      return sent;
    }, { status, message });
    expect(sizes).toEqual([8192, 5120]);
  });
}
