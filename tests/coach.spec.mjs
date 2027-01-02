import { test, expect } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, bigRoom, storedRoom } from './helpers.mjs';

// RP 상담이 질문과 관련된 지난 대화를 찾아 함께 보내는지 본다. 모의 API라서 모델이 그것으로 답하는지는 확인하지 않는다.
const TOTAL = 200;
const LATER = ['아이들이 태어난 뒤로 집이 조용한 날이 없었다.', '애들 장난감이 거실에 굴러다녔다.', '아이들은 낮잠을 잤다.'];
function story() {
  const day = (i) => new Date(Date.UTC(2023, 3, 1 + i * 6));
  const turns = makeTurns(TOTAL, { ai: (i) => `p. ${i}\n${day(i).getUTCFullYear()}년 ${day(i).getUTCMonth() + 1}월 ${day(i).getUTCDate()}일 수요일 · PM 3시\n집\n\n${i}번째 장면이다. ${LATER[i % 3]}\n\n"이제 가자."` });
  turns[9].replies[0].content = 'p. 9\n2023년 5월 3일 수요일 · AM 4시 12분\n병원 분만실\n\n새벽부터 진통이 이어졌다. 하린은 그의 손을 꽉 쥐었다.\n\n"노아가 먼저 태어났어요. 2분 뒤에 시온이도 태어났고요."\n\n갓난아이 둘이 나란히 울었다.';
  for (let i = TOTAL - 7; i <= TOTAL; i++) turns[i].replies[0].content = `${turns[i].replies[0].content} ${'비가 내렸다. '.repeat(200)} 최근${i}번 끝.`;
  return turns;
}
async function ask(page, api, q) {
  const n = (await coachCalls(api)).length;
  await page.locator('#rphInpCoachQ').fill(q);
  await page.locator('#rphBtnSendCoach').click();
  await expect.poll(async () => (await coachCalls(api)).length).toBe(n + 1);
  await expect.poll(async () => (await storedRoom(page)).rpCoachMsgs?.at(-1)?.text).toBe('상담 답이다.');
  return (await coachCalls(api)).at(-1);
}
const textOf = (b) => b.messages.map((m) => (typeof m.content === 'string' ? m.content : m.content.map((p) => p.text || '').join('\n'))).join('\n');
const coachCalls = async (api) => (await api.log()).map((x) => textOf(x.body)).filter((t) => t.includes('「RP 상담」'));
const found = (t) => (t.split('### 질문과 관련해 찾은 지난 대화')[1] || '').split('\n###')[0];

test('아이들이 언제 태어났는지 물으면 태어난 대화를 날짜와 함께 보낸다', async ({ page }) => {
  const api = await openApp(page, { turns: story(), story: { mainPrompt: '설정이다. '.repeat(1500) }, room: { rpMemory: bigRoom(TOTAL), userNote: '노트다. '.repeat(600) } });
  await api.set({ reply: '상담 답이다.' });
  await enterRoom(page);
  await page.locator('#btnRpHelperMonitor').click();
  await page.locator('#qBtnOpenFullRph').click();
  await page.evaluate(() => document.querySelector('[data-rphtab="talk"]').click());

  for (const q of ['애들 언제 태어났어?', '우리 애들 생일이 언제야?', '분명히 로그 있는데 다시 찾아봐']) {
    const sent = await ask(page, api, q);
    const hit = found(sent);
    expect(hit, q).toContain('2023년 5월 3일');
    expect(hit, q).toContain('노아가 먼저 태어났어요');
    expect(hit.length).toBeLessThan(4300);
    // 원본과 같은 분량(48,000자) 안에서 보내고, 가장 최근 대화가 잘리지 않는다
    expect(sent.length).toBeLessThan(48500);
    expect(sent).toContain(`최근${TOTAL}번 끝.`);
  }
});

test('장면 자료는 한도를 지키고, 지금 장면을 묻는 단추는 지난 일을 찾지 않는다', async ({ page }) => {
  await openApp(page, { turns: story(), room: { rpMemory: bigRoom(TOTAL), userNote: '노트다. '.repeat(3000), rpSendAllMemory: true } });
  await page.waitForFunction(() => window.__dearestPainterBridge.state.personas?.length > 0 && window.__dearestPainterBridge.state.stories?.length > 0);
  const r = await page.evaluate(() => {
    const RP = window.DearestRpHelper;
    const st = window.__dearestPainterBridge.state;
    const room = st.rooms.find((x) => x.id === 'room1');
    room._rpFullBase = { sig: '그대로', text: '', sent: {}, left_out: {} };
    const at = performance.now();
    const pack = RP.buildCoachScenePacket({ story: st.stories[0], room, persona: st.personas[0], question: '애들 언제 태어났어?', composerDraft: '초안이다.' });
    const ms = performance.now() - at;
    const web = RP.buildManualCoachWebPackage({ story: st.stories[0], room, persona: st.personas[0], question: '애들 언제 태어났어?' }).fullText.length;
    const longRoom = { ...room, rpCoachMsgs: Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? 'ai' : 'me', text: '지난 상담 내용이다. '.repeat(200) })) };
    const webLong = RP.buildManualCoachWebPackage({ story: st.stories[0], room: longRoom, persona: st.personas[0], question: `${'긴 질문이다. '.repeat(700)}`, composerDraft: '초안이다. '.repeat(800) }).fullText.length;
    const moved = { ...room, rpMemory: { ...room.rpMemory, currentSituation: '부두에 도착했다.', lastSummarizedTurn: room.turns.length - 9 } };
    const bridged = RP.buildCoachScenePacket({ story: st.stories[0], room: moved, persona: st.personas[0], question: '뭐라고 답할까?' }).split('### 지금 상황')[1].split('\n### ')[0];
    const preset = RP.buildCoachScenePacket({ story: st.stories[0], room, persona: st.personas[0], question: '지금 장면에서 내 캐릭터가 할 만한 말을 2~3가지 추천해 줘. 분위기가 서로 다르게 [대사] 블록으로 만들어 줘.' });
    return { web, webLong, bridged, len: pack.length, pack, ms, preset, base: room._rpFullBase.sig };
  });
  expect(r.len).toBeLessThanOrEqual(41000);
  // Gemini 웹 입력창이 뒷부분을 자르지 않는 길이
  expect(r.web).toBeLessThanOrEqual(21500);
  expect(r.webLong).toBeLessThanOrEqual(21500);
  expect(r.bridged).toContain('부두에 도착했다.');
  expect(r.bridged).toContain('미정리 최근 대화');
  expect(r.pack).toContain('2023년 5월 3일');
  expect(r.pack).toContain('최근200번 끝.');
  expect(r.pack).toContain('초안이다.');
  expect(r.preset).not.toContain('### 질문과 관련해');
  expect(r.preset).toContain('최근200번 끝.');
  expect(r.base).toBe('그대로'); // 채팅의 캐시를 건드리지 않는다
  expect(r.ms).toBeLessThan(1500);
});

test('비슷한 말이 많은 긴 대화에서도 태어난 날을 찾는다', async ({ page }) => {
  const N = 1200;
  const d = (i) => { const x = new Date(Date.UTC(2022, 6, 1 + Math.floor(i * 1.4))); return `${x.getUTCFullYear()}년 ${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일`; };
  const fill = '그는 창밖을 보며 커피를 마셨다. 빗소리가 들렸다. 하린은 웃으며 고개를 끄덕였다. '.repeat(14);
  const before = ['아기가 태어나면 이름을 뭐라고 할까?', '출산 예정일이 다가왔다.', '배가 점점 불러 왔다.'];
  const after = ['애들이 태어난 뒤로 잠을 못 잤다.', '아이들 생일 선물을 골랐다.', '애들을 재웠다.', '"태어나 줘서 고마워."', '그는 약속했다. 다시는 다투지 않겠다고 사과했다.'];
  const head = (i) => `p. ${i}\n${d(i)} 수요일 · PM 3시\n집\n\n`;
  const turns = makeTurns(N, { user: (i) => `애들 얘기 ${i}`, ai: (i) => `${head(i)}${fill}${i < 215 ? before[i % 3] : after[i % 5]}` });
  turns[215].replies[0].content = `${head(215)}${fill} 진통이 시작됐다. 산부인과로 달렸다.`;
  turns[216].replies[0].content = `${head(216)}${fill}\n\n"아들입니다. 둘 다 건강해요."\n\n분만실에 울음소리가 퍼졌다. ${fill}`;
  turns[476].replies[0].content = `${head(476)}쌍둥이의 첫 생일이었다. 생일 케이크에 초를 꽂았다. 생일 축하 노래를 불렀다. ${fill}`;
  await openApp(page, { turns });
  const questions = ['애들 언제 태어났어?', '이거 애들 언제태어난지 알아?', '애들 생일 언제야', '우리 애들 지금 몇살이야?', '쌍둥이 낳은 날 기억나?'];
  await page.waitForFunction(() => window.__dearestPainterBridge.state.personas?.length > 0 && window.__dearestPainterBridge.state.stories?.length > 0);
  const out = await page.evaluate((qs) => {
    const RP = window.DearestRpHelper, st = window.__dearestPainterBridge.state, room = st.rooms.find((x) => x.id === 'room1');
    return qs.map((question) => RP.buildCoachScenePacket({ story: st.stories[0], room, persona: st.personas[0], question }));
  }, questions);
  out.forEach((pack, k) => {
    if (process.env.SHOW) console.log(`## ${questions[k]}\n${found(pack)}`);
    expect(found(pack), questions[k]).toContain(`[216턴, ${d(216)}]`);
    expect(found(pack), questions[k]).toContain('분만실에 울음소리가 퍼졌다');
    expect(found(pack), questions[k]).toContain('아들입니다');
  });
});

// 5년치 연표와 복선, 자료집까지 있는 방. 기억 전체는 약 29만 자라 어떤 상한으로도 다 들어가지 않는다
function longMemory() {
  const m = bigRoom(TOTAL);
  return {
    ...m,
    timelineList: Array.from({ length: 150 }, (_, i) => ({ id: `t${i}`, when: `${2022 + Math.floor(i / 30)}년 ${1 + (Math.floor(i / 3) % 10)}월 ${1 + (i % 28)}일`, title: i === 20 ? '쌍둥이가 태어남' : `연표제목${i}번`, line: `연표내용${i}번 둘은 부두에서 오래 이야기하고 약속을 나누었다.`, names: ['하린'], enabled: true })),
    threadsList: [{ id: 'th', kind: 'promise', title: '등대에 함께 가기', detail: '봄이 오면 가기로 했다.', who: ['인물1', '하린'], status: 'open', enabled: true }],
    speechRows: [{ id: 'sp', from: '인물1', to: '하린', address: '여보', reg: '반말', note: '' }],
  };
}
const requestText = async (api) => textOf((await api.log()).at(-1).body);

for (const cap of [100000, 50000]) {
  test(`기억이 ${cap / 10000}만 자를 넘어도 상한까지 채우고 연표로 전체 흐름을 보낸다`, async ({ page }) => {
    const api = await openApp(page, { turns: makeTurns(40), room: { rpMemory: { ...longMemory(), lastSummarizedTurn: 40 } }, prefs: { rpMemorySelectionMode: 'all', rpSendAllMemory: true, rpMainBudgetChars: cap } });
    await enterRoom(page);
    await send(page, '창가에 앉았다.');
    await idle(page);
    const all = await requestText(api);
    const toc = all.split('[연표 · 지난 흐름 목차]')[1].split('\n[')[0];
    for (const year of [2022, 2023, 2024, 2025, 2026]) expect(toc).toContain(`${year}년`);
    expect(toc).toContain('연표제목149번');
    expect(toc.length).toBeLessThan(5100);
    if (process.env.SHOW) {
      const part = (a) => (all.includes(a) ? all.split(a)[1].split(/\n\[(?=[가-힣])/)[0].length : 0);
      console.log(cap, '요청 전체', all.length, JSON.stringify(Object.fromEntries(['[장기기억 카드', '[인물 관계 및 인지', '[확정 인지 사실]', '[등장인물 프로필', '[호칭 / 말투 규칙]', '[연표 · 지난 흐름 목차]', '[사건 일지]', '현재 상황:', '복선 / 약속:'].map((k) => [k, part(k)]))));
    }
    for (const must of ['등대에 함께 가기', '여보', '밤, 항구의 창고 앞이다']) expect(all).toContain(must);
    const mem = await page.evaluate(() => { const r = window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1'); return r._rpFullBase.text.length; });
    // 남기는 자리는 다음 묶음까지 새로 생길 기억, 현재 상황, 복선의 몫이다
    expect(mem).toBeGreaterThan(cap * 0.83);
    expect(mem).toBeLessThanOrEqual(cap);

    // 다음 턴에도 같은 묶음을 써서 캐시가 유지된다
    const first = await page.evaluate(() => window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1')._rpFullBase.text);
    await send(page, '차를 마셨다.');
    await idle(page);
    expect(await requestText(api)).toContain(first);

    // 목차에 제목만 들어간 카드도 지우면 바로 빠진다
    const shown = toc.match(/연표제목\d+번/)[0];
    await page.evaluate((title) => { const r = window.__dearestPainterBridge.state.rooms.find((x) => x.id === 'room1'); r.rpMemory.timelineList = r.rpMemory.timelineList.filter((c) => c.title !== title); r.rpMemory.timeline = ''; }, shown);
    await send(page, '문을 닫았다.');
    await idle(page);
    expect(await requestText(api)).not.toContain(shown);
  });
}

test('기억이 상한 안에 다 들어가면 연표를 접지 않고 전부 보낸다', async ({ page }) => {
  const timelineList = longMemory().timelineList;
  const api = await openApp(page, { turns: makeTurns(40), room: { rpMemory: { summaryCards: [{ id: 'c', title: '기록', summary: '창고를 정리했다.', enabled: true }], relations: [], timelineList } }, prefs: { rpMemorySelectionMode: 'all', rpSendAllMemory: true, rpMainBudgetChars: 50000 } });
  await enterRoom(page);
  await send(page, '창가에 앉았다.');
  await idle(page);
  const all = await requestText(api);
  for (const i of [0, 75, 149]) expect(all).toContain(`연표내용${i}번`);
});

test('상담은 원본처럼 연표, 복선, 관계, 아는 사실, 호칭, 자료집, 지난 사건을 모두 보낸다', async ({ page }) => {
  const api = await openApp(page, { turns: makeTurns(60), story: { keywordBook: [{ title: '등대', keywords: ['등대'], body: '등대는 섬 끝에 있다.', enabled: true }] }, room: { rpMemory: longMemory(), userNote: '이 방 노트 내용이다.', coachCharacterMemo: '하린은 존댓말을 쓴다.' } });
  await page.waitForFunction(() => window.__dearestPainterBridge.state.personas?.length > 0 && window.__dearestPainterBridge.state.stories?.length > 0);
  const r = await page.evaluate(() => {
    const RP = window.DearestRpHelper, st = window.__dearestPainterBridge.state, room = st.rooms.find((x) => x.id === 'room1');
    return RP.buildCoachScenePacket({ story: st.stories[0], room, persona: st.personas[0], question: '애들 언제 태어났어?' });
  });
  const heads = [...r.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
  if (process.env.SHOW) console.log(r.length, r.split(/^### /m).slice(1).map((x) => `${x.split('\n')[0].slice(0, 14)} ${x.length}`).join(' | '));
  for (const h of ['내 캐릭터 메모', '내 캐릭터(PC)', '캐릭터 설정', '이 방 노트', '지금 상황', '등장인물', '복선 · 약속', '인물 관계 · 감정선', '아는 것 · 숨기는 것', '호칭 · 말투', '자료집', '연표', '지난 사건', '최근 대화']) expect(heads.some((x) => x.startsWith(h)), h).toBe(true);
  expect(r).toContain('[2022년 7월 21일] 쌍둥이가 태어남');
  expect(r).toContain('등대에 함께 가기');
  expect(r.length).toBeLessThanOrEqual(41000);
});
