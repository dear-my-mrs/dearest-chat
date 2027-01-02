// Gemini 4 Carbon 연속 대화의 캐시 재사용 가능 범위와 예상 비용. 모의 API만 쓰므로 과금이 없다.
// 실행: node tests/carbon-report.mjs  (다른 사본과 비교: BASE=http://127.0.0.1:4199)
// 캐시 적중은 구글이 정하므로 "재사용 가능"은 상한이지 보장이 아니다.
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { openApp, enterRoom, send, idle, makeTurns, bigRoom } from './helpers.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const CAP = Number(process.env.CAP) || 100000;
const KRW = 1450, OUT = 1205, TURNS = 12, TOTAL = 199;
const P = { in: 4, read: 0.2, out: 20 }; // 100만 토큰당 달러, OpenRouter 카본 일반 등급
const H = { inp: 0.1, out: 0.5 }; // 정리용 Haiku 5.5. 입력이 10만 토큰을 넘으면 5배
const tok = (s) => { let h = 0, a = 0, p = 0, w = 0, o = 0; for (const ch of s) { const c = ch.charCodeAt(0); if (c <= 32) w++; else if (/[a-zA-Z]/.test(ch)) a++; else if (c < 128) p++; else if (c >= 0xac00 && c <= 0xd7a3) h++; else o++; } return h * 1.07 + o * 0.93 + a * 0.22 + p * 0.41 + w * 0.15; }; // 실측 24,723토큰에 맞춘 추정
const flat = (b) => b.messages.map((m) => `${m.role}:${m.content}`).join('\u0001');
const isSum = (b) => /JSON만 정확히/.test(JSON.stringify(b.messages[0]));
const server = process.env.BASE ? null : spawn(process.execPath, ['tests/server.mjs'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch();
const LINE = ['가브리엘은 창가에 서서 부두의 불빛을 오래 바라보았다.', '하린은 젖은 외투를 벗어 난로 곁에 걸었다.', '"오늘은 돌아가지 마."', '파도 소리가 낮게 이어졌다.'];
const scene = (i) => Array.from({ length: 66 }, (_, k) => `${LINE[(i + k) % 4]}`).join(' ') + ` ${i}번째 밤이었다.`;
const one = async (mode) => {
  const ctx = await browser.newContext({ baseURL: BASE, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const api = await openApp(page, {
    turns: makeTurns(TOTAL, { user: (i) => `${i}번째 이야기를 이어서 하자. 나는 문 쪽을 돌아보았다.`, ai: scene }),
    story: { mainPrompt: Array.from({ length: 290 }, (_, i) => `설정 ${i}: 항구 도시의 ${i}번 구역은 상인 조합이 맡고 매년 규칙을 정한다.`).join('\n') },
    room: { rpMemory: bigRoom(TOTAL), userNote: '유저 노트다. 차분하게 쓴다. '.repeat(90) },
    prefs: { activeModel: 'openrouter:google/gemini-4-carbon', rpMemorySelectionMode: mode, rpSendAllMemory: mode === 'all', rpInjectionPosition: 'hybrid_d', rpMainBudgetChars: CAP, rpMemoryTokenBudget: 1850, recentRawTurns: 6, rpEnPackEnabled: false, _v534EnPackDefaultOn: true, rpAutoEnabled: true, rpAutoMemoryEveryTurns: 4, rpAutoObserveEveryTurns: 2 },
  });
  await api.set({ mode: 'fast', reply: scene(7), summaryReply: JSON.stringify({ newOrUpdatedCards: [{ title: '부두의 밤', summary: '둘은 부두에서 열쇠를 나눠 가졌다.' }], currentSituation: '밤, 부두다.', relations: [{ from: '인물1', to: '하린', relation: '조금 더 가까워졌다.' }] }) });
  await enterRoom(page);
  for (let k = 0; k < TURNS; k++) { await send(page, `${['창밖을 보자', '문을 열자', '불을 켜자', '자리에 앉자'][k % 4]}. ${k}번째 말이다.`); await idle(page); await page.waitForFunction(() => !window.DearestRpHelper.isRoomSummaryRunning('room1'), null, { timeout: 20000 }); await page.waitForTimeout(60); }
  const all = (await api.log()).map((x) => x.body);
  await ctx.close();
  const chats = all.filter((b) => !isSum(b)), sums = all.filter(isSum);
  const rows = chats.slice(1).map((b, i) => { const x = flat(chats[i]), y = flat(b); let n = 0; while (n < x.length && x[n] === y[n]) n++; return { total: tok(y), hit: tok(y.slice(0, n)) }; });
  const avg = (f) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
  const won = (r, h) => (((r.total - h) * P.in + h * P.read + OUT * P.out) / 1e6) * KRW;
  const sumIn = sums.map((b) => tok(b.messages.map((m) => m.content).join('\n')) * 1.3);
  const sumWon = sumIn.reduce((s, n) => s + ((n * H.inp + 1200 * H.out) * (n > 1e5 ? 5 : 1) / 1e6) * KRW, 0) / TURNS;
  const best = Math.min(...rows.map((r) => won(r, r.hit)));
  return [mode === 'all' ? `전체 전달(${CAP / 10000}만 자)` : '선별 전달', Math.round(avg((r) => r.total)).toLocaleString(), `${((avg((r) => r.hit) / avg((r) => r.total)) * 100).toFixed(1)}%`, `${Math.min(...rows.map((r) => (r.hit / r.total) * 100)).toFixed(0)}~${Math.max(...rows.map((r) => (r.hit / r.total) * 100)).toFixed(0)}%`, `${avg((r) => won(r, 0)).toFixed(0)}원`, `${avg((r) => won(r, r.hit)).toFixed(0)}원`, `${best.toFixed(0)}원`, `${sums.length}회 / 평균 ${Math.round(sumIn.reduce((a, b) => a + b, 0) / Math.max(1, sumIn.length)).toLocaleString()}토큰`, `${sumWon.toFixed(0)}원`];
};
try {
  const out = await Promise.all(['smart', 'all'].map(one));
  console.log('| 방식 | 평균 입력 | 재사용 가능(평균) | 턴별 범위 | 전부 미적중 | 적중 | 가장 싼 턴 | 정리 요청(12턴) | 턴당 정리 비용 |\n|---|---|---|---|---|---|---|---|---|');
  for (const r of out) console.log(`| ${r.join(' | ')} |`);
} finally { await browser.close(); server?.kill(); }
