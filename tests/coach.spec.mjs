import { test, expect } from '@playwright/test';
import { openApp, enterRoom, makeTurns, bigRoom, storedRoom } from './helpers.mjs';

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
const scene = (t) => t.slice(t.indexOf('[장면 자료]'), t.indexOf('[이번 질문]'));
const found = (t) => (t.split('### 질문과 관련해 찾은 지난 기록')[1] || '').split('\n###')[0];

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
    // 보내는 양은 늘지 않고, 가장 최근 대화가 잘리지 않는다
    expect(scene(sent).length).toBeLessThan(20500 + 6000);
    expect(sent.split('### 질문과')[0].length + hit.length).toBeLessThan(20500);
    expect(sent).toContain(`최근${TOTAL}번 끝.`);
  }
});

test('장면 자료는 한도를 지키고, 지금 장면을 묻는 단추는 지난 일을 찾지 않는다', async ({ page }) => {
  await openApp(page, { turns: story(), room: { rpMemory: bigRoom(TOTAL), userNote: '노트다. '.repeat(3000), rpSendAllMemory: true } });
  const r = await page.evaluate(() => {
    const RP = window.DearestRpHelper;
    const st = window.__dearestPainterBridge.state;
    const room = st.rooms.find((x) => x.id === 'room1');
    room._rpFullBase = { sig: '그대로', text: '', sent: {}, left_out: {} };
    const at = performance.now();
    const pack = RP.buildCoachScenePacket({ story: st.stories[0], room, persona: st.personas[0], question: '애들 언제 태어났어?', composerDraft: '초안이다.' });
    const ms = performance.now() - at;
    RP.buildManualCoachWebPackage({ story: st.stories[0], room, persona: st.personas[0], question: '애들 언제 태어났어?' });
    const preset = RP.buildCoachScenePacket({ story: st.stories[0], room, persona: st.personas[0], question: '지금 장면에서 내 캐릭터가 할 만한 말을 2~3가지 추천해 줘. 분위기가 서로 다르게 [대사] 블록으로 만들어 줘.' });
    return { len: pack.length, pack, ms, preset, base: room._rpFullBase.sig };
  });
  expect(r.len).toBeLessThanOrEqual(20500);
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
