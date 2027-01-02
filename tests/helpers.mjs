import { expect } from '@playwright/test';

export const REAL_HOSTS = /openrouter\.ai|anthropic\.com|googleapis\.com|openai\.com|deepseek\.com|script\.google\.com|novelai\.net/;

export function makeTurns(n, { user = (i) => `사용자 메시지 ${i}`, ai = (i) => `답변 ${i}번 첫 문단이다.\n\n"${i}번째 대사."\n\n답변 ${i}번 마지막 문단이다.` } = {}) {
  const t0 = Date.parse('2026-12-01T00:00:00Z');
  const turns = [{ id: 't0', prologue: true, user: null, activeIdx: 0, replies: [{ id: 'r0', content: '프롤로그 장면이다.', model: '', createdAt: t0, illustrations: [] }] }];
  for (let i = 1; i <= n; i++) {
    turns.push({
      id: `t${i}`,
      prologue: false,
      user: { content: user(i), createdAt: t0 + i * 60000 },
      activeIdx: 0,
      replies: [{ id: `r${i}`, content: ai(i), model: '시험 모델', createdAt: t0 + i * 60000, illustrations: [] }],
    });
  }
  return turns;
}

// 시험용 데이터만 담은 새 브라우저 저장소를 만들고 앱을 연다. 실제 API 주소는 전부 모의 서버로 돌린다.
export async function openApp(page, { turns = makeTurns(3), prefs = {}, room = {}, story = {}, testId = '', open = true, script = '' } = {}) {
  const uid = script ? 'gd:tester' : 'local';
  const id = testId || `t${Math.random().toString(36).slice(2)}`;
  const api = { id, mode: 'ok', delay: 5, reply: '', blocked: [] };
  await page.route(REAL_HOSTS, async (route) => {
    const url = route.request().url();
    if (!/chat\/completions/.test(url)) {
      api.blocked.push(url);
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"data":[]}' });
    }
    return route.abort();
  });
  await page.addInitScript(({ id, script }) => {
    window.__mockApi = { id };
    window.__scriptLog = [];
    // 요청 주소만 모의 서버로 바꾸고 fetch, 스트림, 오류는 브라우저의 실제 동작을 쓴다
    const realFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/chat\/completions/.test(url)) {
        const m = window.__mockApi || {};
        const body = JSON.parse(init.body);
        const isSummary = /JSON만 정확히|순수 JSON|\[응답 스키마\]/.test(JSON.stringify(body.messages.slice(0, 1)));
        const q = new URLSearchParams({
          t: m.id || 'default',
          mode: isSummary ? 'ok' : m.mode || 'ok',
          delay: String(m.delay || 5),
          reply: isSummary ? m.summaryReply || '{}' : m.reply || '',
        });
        return realFetch(`/__mock/chat?${q}`, init);
      }
      if (script && /script\.google\.com/.test(url)) {
        const m = window.__mockApi;
        const action = JSON.parse(init.body).action;
        window.__scriptLog.push(action);
        if (script === 'old' && action === 'serverInfo') return Promise.resolve(new Response('{"ok":true,"version":"2.2.0"}'));
        if (!/serverInfo|chatRelay/.test(action)) return Promise.resolve(new Response('{"ok":false,"error":"시험용 서버"}'));
        const cut = new AbortController();
        if (action === 'chatRelayStart') window.__cutScript = () => cut.abort();
        const q = new URLSearchParams({ t: m.id, mode: m.mode || 'ok', delay: String(m.delay || 5), reply: m.reply || '' });
        return realFetch(`/__mock/script?${q}`, { ...init, signal: cut.signal });
      }
      return realFetch(input, init);
    };
  }, { id, script });
  await page.goto('/icons/icon.svg');
  await page.evaluate(
    async ({ turns, prefs, room, story, script, uid }) => {
      localStorage.setItem('dearest_api_secrets_v1', JSON.stringify({ keys: { openrouter: 'mock-key-for-tests' }, naiKey: '', naiProxyUrl: '' }));
      localStorage.setItem('dearest_gdrive_cfg_v2', JSON.stringify(script ? { scriptUrl: 'https://script.google.com/macros/s/test/exec' } : { enabled: false })); // 평소에는 로그인 창과 서버 동기화를 쓰지 않는다
      if (script) localStorage.setItem('dearest_gdrive_sess_v2', JSON.stringify({ userId: 'tester', password: 'test-pass', remember: true }));
      if (script) localStorage.setItem(`dearest_api_secrets_v2:${uid}`, localStorage.getItem('dearest_api_secrets_v1'));
      const db = await new Promise((res, rej) => {
        const q = indexedDB.open('dearest-chat-db', 1);
        q.onupgradeneeded = () => {
          for (const s of ['stories', 'rooms', 'personas', 'illustrations']) q.result.createObjectStore(s, { keyPath: 'id' });
          q.result.createObjectStore('kv', { keyPath: 'key' });
        };
        q.onsuccess = () => res(q.result);
        q.onerror = () => rej(q.error);
      });
      const tx = db.transaction(['stories', 'rooms', 'personas', 'kv'], 'readwrite');
      const now = Date.now();
      tx.objectStore('stories').put({ id: 's1', title: '시험 작품', ownerId: uid, mainPrompt: '세계관: 비 오는 항구 도시.', startingSets: [], createdAt: now, updatedAt: now, ...story });
      tx.objectStore('personas').put({ id: 'p1', name: '하린', isDefault: true, ownerId: uid, updatedAt: now });
      tx.objectStore('rooms').put({ id: 'room1', storyId: 's1', personaId: 'p1', title: '시험 작품', ownerId: uid, turns, createdAt: now, updatedAt: now, rpMemoryEnabled: true, ...room });
      tx.objectStore('kv').put({ key: `appPrefs:${uid}`, value: { activeModel: 'openrouter:anthropic/claude-opus-5.6', rpAutoEnabled: false, rpAutoEveryTurns: 10, ...prefs }, updatedAt: now });
      await new Promise((r) => { tx.oncomplete = r; });
      db.close();
    },
    { turns, prefs, room, story, script, uid }
  );
  if (open) {
    await page.goto('/index.html');
    await ready(page);
  }
  const sync = () => page.evaluate((m) => { window.__mockApi = m; }, { id: api.id, mode: api.mode, delay: api.delay, reply: api.reply, summaryReply: api.summaryReply });
  api.set = async (patch) => { Object.assign(api, patch); await sync(); };
  api.log = () => page.evaluate((t) => fetch(`/__mock/log?t=${t}`).then((r) => r.json()), id);
  if (open) await sync();
  return api;
}

export async function ready(page) {
  await page.waitForFunction(() => window.__dearestPainterBridge?.state?.rooms?.length > 0);
  await page.evaluate(() => document.querySelectorAll('#modalRoot:not([hidden])').forEach((m) => { m.hidden = true; }));
}

export async function enterRoom(page) {
  const sel = '[data-open-room="room1"]';
  await page.locator(sel).first().waitFor({ state: 'attached' });
  await page.evaluate((s) => document.querySelector(s).click(), sel);
  await expect(page.locator('#viewChatRoom')).toBeVisible();
  await expect(page.locator('#chatMessages .msg-row').first()).toBeAttached();
}

export async function send(page, text) {
  await page.locator('#chatInput').fill(text);
  await page.locator('#btnSendChat').click();
}

export const idle = (page) => page.waitForFunction(() => !window.__dearestPainterBridge.state.busyAbort);

// 화면 상태가 아니라 실제로 저장된 기록을 읽는다
export const storedRoom = (page) => readStore(page, 'rooms', 'room1');
export const storedPrefs = async (page) => (await readStore(page, 'kv', 'appPrefs:local'))?.value;
export function readStore(page, store, key) {
  return page.evaluate(
    ([store, key]) =>
      new Promise((res, rej) => {
        const q = indexedDB.open('dearest-chat-db');
        q.onsuccess = () => {
          const g = q.result.transaction(store).objectStore(store).get(key);
          g.onsuccess = () => { q.result.close(); res(g.result); };
          g.onerror = () => rej(g.error);
        };
        q.onerror = () => rej(q.error);
      }),
    [store, key]
  );
}

export const distanceFromBottom = (page) =>
  page.evaluate(() => {
    const s = document.getElementById('chatScrollArea');
    return Math.round(s.scrollHeight - s.scrollTop - s.clientHeight);
  });

// 가져온 방의 모양: 기억은 많고 전체 정리 지점만 있으며 기억·인물 지점은 0이다
export const bigRoom = (total, cardCount = 217) => {
  const s = (n, t) => `${t} `.repeat(Math.ceil(n / (t.length + 1))).slice(0, n);
  return {
    summaryCards: Array.from({ length: cardCount }, (_, i) => ({ id: `c${i}`, title: `기록 ${i}`, summary: `카드${i}번 ${s(330, `가브리엘은 ${i}번 창고를 정리했다.`)}`, enabled: true })),
    relations: Array.from({ length: 53 }, (_, i) => ({ id: `r${i}`, from: `인물${i}`, to: '하린', relation: `관계${i}번 ${s(330, '서로를 믿지만 말을 아낀다.')}`, speech: '존댓말', knows: s(150, '열쇠의 위치를 안다.'), secrets: s(120, '편지의 내용을 모른다.') })),
    actors: Array.from({ length: 53 }, (_, i) => ({ id: `a${i}`, name: `인물${i}`, role: '상인', profile: s(150, '꼼꼼하고 조용하다.') })),
    facts: Array.from({ length: 80 }, (_, i) => ({ id: `f${i}`, statement: `사실${i}번 ${s(100, '창고는 잠겨 있다.')}`, enabled: true })),
    eventLog: Array.from({ length: 900 }, (_, i) => `• 일지${i}번 ${s(105, '둘은 부두를 걸었다.')}`).join('\n'),
    currentSituation: s(1500, '밤, 항구의 창고 앞이다.'),
    lastSummarizedTurn: total, lastMemorySummarizedTurn: 0, lastObserveSummarizedTurn: 0,
  };
};
