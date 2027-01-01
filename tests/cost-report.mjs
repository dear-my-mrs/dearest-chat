// 기억 전달 방식별 비용과 회상 성공률을 계산한다. 모의 API만 쓰므로 과금이 없고, 금액은 모두 예상값이다.
// 실행: node tests/cost-report.mjs  (다른 사본을 재려면 BASE=http://127.0.0.1:4199)
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns } from './helpers.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const PRICE = { in: 4, read: 0.2, write: 5, out: 20 }; // Claude Opus 5.6, OpenRouter, 100만 토큰당 달러
const KRW = 1450;
const METHODS = [
  ['전체 + 직전 답변 사본', { rpMemorySelectionMode: 'all', rpInjectionPosition: 'assistant_prev' }],
  ['전체 + 시스템 프롬프트', { rpMemorySelectionMode: 'all', rpInjectionPosition: 'system' }],
  ['전체 + 고정/장면 분리', { rpMemorySelectionMode: 'all', rpInjectionPosition: 'hybrid_d' }],
  ['선별 + 직전 답변 사본', { rpMemorySelectionMode: 'smart', rpInjectionPosition: 'assistant_prev' }],
  ['선별 + 시스템 프롬프트', { rpMemorySelectionMode: 'smart', rpInjectionPosition: 'system' }],
  ['선별 + 고정/장면 분리', { rpMemorySelectionMode: 'smart', rpInjectionPosition: 'hybrid_d' }],
];
// [대화에 적힌 사건, 요약 카드, 나중의 간접 입력]
const EVENTS = [
  ['장마가 시작된 날, 우산도 없이 다투다 사과하고 새끼손가락을 걸었다. "말없이 떠나지 않겠다."', '말없이 떠나지 않겠다', '창밖에는 어느새 비가 내리고 있었다.'],
  ['첫눈이 내리던 밤, 그는 처음으로 본명을 고백했다. "내 이름은 에드먼드다."', '에드먼드', '눈송이가 창틀에 쌓이기 시작했다.'],
  ['방파제 끝에서 그는 형의 죽음을 털어놓았다. "그 배에 타라고 한 건 나였어."', '그 배에 타라고', '멀리서 파도 소리가 들렸다.'],
  ['옥상에서 둘은 크게 싸웠고 그는 회중시계를 던졌다. "이딴 건 필요 없어!"', '이딴 건 필요', '옥상 문이 열려 있었다.'],
  ['응급실 복도에서 그는 밤새 기다리며 기도했다. "제발 눈을 떠."', '제발 눈을', '병실에서 소독약 냄새가 났다.'],
  ['그는 부치지 못한 편지를 건네며 사과했다. "삼 년 전에 줬어야 했어."', '삼 년 전에', '서랍에서 낡은 쪽지가 나왔다.'],
  ['그는 은반지를 선물하며 약속했다. "봄이 오면 돌아올게."', '봄이 오면 돌아올게', '손가락의 반지가 차가웠다.'],
  ['피아노 앞에서 그는 어머니의 노래라며 처음으로 울었다. "이 곡은 끝을 몰라."', '이 곡은 끝을', '어디선가 피아노 소리가 들려왔다.'],
  ['축제의 불꽃놀이 아래에서 둘은 처음으로 손을 잡았다. "놓치지 마."', '놓치지 마', '거리에는 축제 준비가 한창이었다.'],
  ['예배당 제단 뒤에서 그가 숨기고 있던 열쇠가 들켰다. "그건 보지 말았어야지."', '보지 말았어야지', '성당의 종이 울렸다.'],
  ['기차 플랫폼에서 둘은 작별했다. "편도 표야. 미안해."', '편도 표야', '정류장에 막차가 들어왔다.'],
  ['서재에서 그는 악몽 때문에 두려워 잠을 못 잔다고 털어놓았다. "불은 끄지 마."', '불은 끄지 마', '무서운 꿈을 꾼 것 같았다.'],
];
const TOPIC = ['장부', '찻잔', '지도', '구두', '신문', '벽시계', '커튼', '난로', '접시', '등불'];
const para = (i) => `가브리엘은 ${TOPIC[i % 10]}를 살피고 ${TOPIC[(i * 7 + 3) % 10]} 쪽으로 걸었다. ${i}번째 날의 일은 평소처럼 흘러갔고 하린은 곁에서 말없이 손을 보탰다. `;
const filler = (i) => Array.from({ length: 18 }, (_, k) => para(i * 18 + k)).join('') + `\n\n"${i}번째 일은 끝났군."`;
const TOTAL = 220;
const STORY = { mainPrompt: '소설체로 쓴다. 대사는 큰따옴표로 쓴다.\n' + Array.from({ length: 130 }, (_, i) => `설정 ${i}: 항구 도시의 ${i}번 구역은 ${TOPIC[i % 10]} 상인 조합이 맡고 있으며 매년 회의를 열어 규칙을 정한다. 이 규칙은 모두가 지킨다.`).join('\n') };

function build(memChars) {
  const at = (i) => EVENTS[(i - 10) / 14];
  const turns = makeTurns(TOTAL, { user: (i) => `${i}번째 일을 마저 하자.`, ai: (i) => (i >= 10 && (i - 10) % 14 === 0 && at(i) ? `${at(i)[0]}\n\n${filler(i)}` : filler(i)) });
  const n = Math.round(memChars / 330);
  const cards = Array.from({ length: n }, (_, i) => {
    const turn = Math.max(1, Math.round(((i + 1) / n) * TOTAL));
    return { id: `c${i}`, title: `기록 ${i}`, summary: Array.from({ length: 5 }, (_, k) => para(i * 5 + k)).join('').slice(0, 315), enabled: true, sourceTurnStart: turn, sourceTurnEnd: turn, updatedAt: i };
  });
  EVENTS.forEach((e, k) => { const t = 10 + k * 14; const c = cards[Math.round((t / TOTAL) * n) - 1]; c.summary = `${e[0]} ${c.summary}`.slice(0, 315); c.title = `사건 ${k}`; });
  return { turns, rpMemory: { summaryCards: cards, relations: [], lastSummarizedTurn: TOTAL, lastMemorySummarizedTurn: TOTAL, lastObserveSummarizedTurn: TOTAL } };
}

// 요청을 블록으로 펼친다. cache_control이 붙은 블록까지가 캐시에 쓰이는 구간이다.
const blocksOf = (body) => body.messages.flatMap((m) => (typeof m.content === 'string' ? [{ t: m.content }] : m.content.map((p) => ({ t: p.text || '', bp: Boolean(p.cache_control) }))).map((b) => ({ key: `${m.role}:${b.t}`, ...b })));
function bill(body, written, tok) {
  const blocks = blocksOf(body);
  const bps = blocks.map((b, i) => (b.bp ? i : -1)).filter((i) => i >= 0);
  const prefix = []; let acc = ''; for (const b of blocks) { acc += `\u0000${b.key}`; prefix.push(acc); }
  let hit = -1;
  for (const bp of bps) for (let i = bp; i >= 0 && bp - i < 20; i--) if (written.has(prefix[i])) { hit = Math.max(hit, i); break; }
  const sum = (a, b) => blocks.slice(a, b).reduce((s, x) => s + tok(x.t), 0);
  const last = bps.length ? bps[bps.length - 1] : -1;
  const read = hit >= 0 ? sum(0, hit + 1) : 0;
  const write = last > hit ? sum(hit + 1, last + 1) : 0;
  const plain = sum(Math.max(last, hit) + 1, blocks.length);
  bps.forEach((i) => written.add(prefix[i]));
  return { total: read + write + plain, read, write, plain };
}
function tok(s) { let h = 0, a = 0, p = 0, w = 0, o = 0; for (const ch of s) { const c = ch.charCodeAt(0); if (c <= 32) w++; else if (/[a-zA-Z]/.test(ch)) a++; else if (c < 128) p++; else if (c >= 0xac00 && c <= 0xd7a3) h++; else o++; } return Math.round(h * 1.24 + o * 1.08 + a * 0.25 + p * 0.48 + w * 0.17); }
const won = (b, out) => Math.round(((b.plain * PRICE.in + b.read * PRICE.read + b.write * PRICE.write + out * PRICE.out) / 1e6) * KRW);

const server = process.env.BASE ? null : spawn(process.execPath, ['tests/server.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch();
const REPLY = filler(999).slice(0, 1900);
const OUT = tok(REPLY);
const rows = [];
try {
  for (const memChars of [50000, 100000]) {
    for (const [name, prefs] of METHODS) {
      const ctx = await browser.newContext({ baseURL: BASE, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      const data = build(memChars);
      const api = await openApp(page, { turns: data.turns, story: STORY, room: { rpMemory: data.rpMemory }, prefs: { ...prefs, rpMainBudgetChars: 100000, rpSubBudgetChars: 100000, rpEnPackEnabled: false, _v534EnPackDefaultOn: true, rpAutoEnabled: process.env.AUTO !== '0', rpAutoMemoryEveryTurns: 100, ...(process.env.AUTO === '0' ? {} : { rpAutoMemoryEveryTurns: 4 }), rpAutoObserveEveryTurns: 100 } });
      await api.set({ mode: 'fast', reply: REPLY });
      await enterRoom(page);
      const go = async (t) => { await send(page, t); await idle(page); const l = (await api.log()).filter((x) => x.body.stream !== false); return l[l.length - 1].body; };
      const written = new Set();
      // 8턴을 이어 간다. 기억은 앱 기본값대로 4턴마다 갱신된 것으로 둔다.
      const organize = (n) => page.evaluate((t) => {
        const room = window.__dearestPainterBridge.state.rooms.find((r) => r.id === 'room1');
        room.rpMemory.summaryCards.push({ id: `new${t}`, title: `새 기록 ${t}`, summary: '가브리엘은 창고 열쇠를 하린에게 맡기고 저녁까지 돌아오겠다고 말했다.', enabled: true, sourceTurnStart: t - 3, sourceTurnEnd: t, updatedAt: Date.now() });
        Object.assign(room.rpMemory, { lastSummarizedTurn: t, lastMemorySummarizedTurn: t, lastObserveSummarizedTurn: t });
      }, n);
      const first = bill(await go('일을 시작하자.'), written, tok);
      const conts = [], updates = [];
      let expired, lastBody;
      for (let k = 2; k <= 9; k++) {
        const upd = (k - 1) % 4 === 0;
        if (upd) await organize(TOTAL + k - 1);
        lastBody = await go(`다음 일 ${k}로 가자.`);
        (upd ? updates : conts).push(bill(lastBody, written, tok));
        if (k === 2) expired = bill(lastBody, new Set(), tok);
      }
      const avg = (l) => Object.fromEntries(['total', 'read', 'write', 'plain'].map((f) => [f, l.reduce((s, x) => s + x[f], 0) / l.length]));
      const cont = avg(conts), updated = avg(updates), cycle = avg([...conts, ...updates]);
      const sent = await page.evaluate(() => window.DearestLlm.assemblePromptPayload({ ...(() => { const s = window.__dearestPainterBridge.state; return { story: s.stories[0], room: s.rooms[0], persona: s.personas[0], prefs: s.prefs }; })(), spec: { provKey: 'openrouter', model: 'anthropic/claude-opus-5.6' }, extraUserText: '이어서 하자.' }).memoryCarrierMeta.metrics);
      let found = 0;
      for (const e of EVENTS) { if (JSON.stringify((await go(e[2])).messages).includes(e[1])) found++; }
      rows.push({ memChars, name, sentChars: sent.injectedMainChars + sent.injectedSubChars, sentTok: sent.totalInjectedTokens, left: sent.omittedCardCount, first, cont, updated, cycle, expired, found });
      await ctx.close();
    }
  }
} finally { await browser.close(); server?.kill(); }

console.log(`출력 ${OUT}토큰, 환율 ${KRW}원, 단가 입력 $${PRICE.in} / 캐시 읽기 $${PRICE.read} / 캐시 쓰기 $${PRICE.write} / 출력 $${PRICE.out}`);
console.log('| 저장량 | 방식 | 보낸 기억 | 총 입력 토큰 | 캐시 읽기(8턴) | 첫 요청 | 연속 대화 | 기억 갱신 직후 | 8턴 평균 | 캐시 만료 뒤 | 간접 회상 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.memChars / 10000}만 자 | ${r.name} | ${r.sentChars.toLocaleString()}자 / ${r.sentTok.toLocaleString()}토큰 | ${Math.round(r.cycle.total).toLocaleString()} | ${Math.round((r.cycle.read / r.cycle.total) * 100)}% | ${won(r.first, OUT)}원 | ${won(r.cont, OUT)}원 | ${won(r.updated, OUT)}원 | ${won(r.cycle, OUT)}원 | ${won(r.expired, OUT)}원 | ${r.found}/${EVENTS.length} |`);