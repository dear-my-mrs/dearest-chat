/* 원본 RP 도우미의 "무엇을 먼저 보낼지"(AI가 고르기)와 "뜻이 비슷한 장면까지 찾기".
   둘 다 설정에서 켰을 때만 요청한다. 실패하면 낱말로 찾은 결과만 쓰고 답변은 그대로 보낸다.

   AI가 고르기: 상한에 밀려 빠진 기억만 요약 맡길 AI에게 보여 준다. 답변을 받은 뒤 미리 물어보고, 보낼 때는 기다리지 않는다.
   원본은 매 턴 전체 묶음을 다시 짜지만 그러면 채팅 모델의 캐시를 매번 새로 쓰게 된다. 여기서는 앞 묶음은 두고, 고른 기억을 마지막에 붙인다.
   뜻으로 찾기: 지난 턴과 기억 카드를 숫자로 바꿔 이 기기에 저장하고 가까운 것을 찾는다. 대화 원문을 새로 저장하지 않는다. */
(function (global) {
  'use strict';

  const MODES = { local: {}, priority: { selector: true }, semantic: { semantic: true }, both: { selector: true, semantic: true } };
  const modeOf = (prefs) => MODES[prefs?.rpRecallMode] || MODES.local;
  const wants = (prefs) => Boolean(modeOf(prefs).selector || modeOf(prefs).semantic);

  const hash = (s) => {
    let a = 5381;
    let b = 52711;
    const t = String(s || '');
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (Math.imul(a, 33) ^ c) >>> 0; b = (Math.imul(b, 31) + c) >>> 0; }
    return a.toString(36) + b.toString(36);
  };
  const itemKey = (kind, text) => hash(`${kind}\n${text}`);
  const done = (room) => (room?.turns || []).filter(global.DearestRpHelper.isCompletedTurn);
  const replyText = (t) => String((t?.replies || [])[t?.activeIdx || 0]?.content || '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\[\/\/\]:\s*#.*$/gm, '').trim();
  const lastScene = (room) => { const t = done(room); return t.length ? replyText(t[t.length - 1]) : ''; };
  const sceneKey = (room) => { const s = lastScene(room); return s ? `${room.id}:${hash(s)}` : ''; };
  const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1)}…`);

  // ==================== AI가 고르기 ====================
  // 판단 기준은 원본 지침 그대로다. 답만 줄여 적게 해서 요금을 아낀다
  const guide = () => `${global.DearestRphGuides.text('apiRecall').trim()}

[이번 요청의 입력과 답 모양 — 앞 지침과 다르면 이것을 따른다]
- query는 아직 없다. scene_context.previous_answer와 current_state_excerpt로 다음 턴에 도움이 될 후보를 고른다. candidates의 각 후보는 [id, kind, text] 순서의 배열이다.
- related=true인 후보만 점수가 높은 것부터 최대 30개 적는다. 적지 않은 후보는 related=false로 본다.
- 순수 JSON {"scores":[[id,relevance]]}만 반환한다. 관련 있는 후보가 없으면 {"scores":[]}이다.`;
  const MAX_CHARS = 48000; // 넘으면 후보마다 앞부분만 보여 준다
  const MAX_ITEMS = 400;
  const STORE = 'dearest-recall-scores-v1';
  const pools = new Map();
  const running = new Map();

  const readBook = () => { try { const b = JSON.parse(localStorage.getItem(STORE) || '{}'); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; } catch (_) { return {}; } };
  const writeBook = (b) => { try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(Object.entries(b).sort((x, y) => (y[1]?.at || 0) - (x[1]?.at || 0)).slice(0, 8)))); } catch (_) {} };

  // 방금 보낸 요청에서 상한에 밀려 빠진 기억 [{ kind, text }]
  const notePool = (roomId, items) => { if (roomId) pools.set(roomId, items); };

  // 후보는 늘 같은 순서로 앞에 두고 장면은 맨 뒤에 둔다. 그래야 요약 맡길 AI도 캐시를 다시 쓴다
  function buildAsk(items, room, mode) {
    const list = items.slice(0, MAX_ITEMS);
    const total = list.reduce((n, x) => n + x.text.length + 20, 0);
    const each = total > MAX_CHARS ? Math.max(60, Math.floor(MAX_CHARS / list.length) - 20) : Infinity;
    const scene = lastScene(room);
    const head = JSON.stringify({ candidates: list.map((x, i) => [i, x.kind, clip(x.text, each)]) }).slice(0, -1);
    const tail = JSON.stringify({
      mode: { semantic: Boolean(mode.semantic), selector: Boolean(mode.selector) },
      current_state_excerpt: String(room.rpMemory?.currentSituation || '').slice(0, 5000),
      scene_context: { scope: '읽기 전용 일부 문맥 · 신규 사실 생성 금지', previous_answer: scene.length <= 20000 ? scene : `${scene.slice(0, 10000)}\n…(중략)…\n${scene.slice(-10000)}` },
    });
    return { list, head, user: `${head},${tail.slice(1)}` };
  }

  function parseScores(text, n) {
    const raw = String(text || '');
    const data = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    if (!Array.isArray(data?.scores)) throw new Error('기억 고르기 결과의 형식이 맞지 않습니다.');
    const out = new Map();
    for (const row of data.scores) {
      const [id, rel] = Array.isArray(row) ? row : [row?.id, row?.related === false ? 0 : row?.relevance];
      if (Number.isInteger(id) && id >= 0 && id < n && !out.has(id) && Number.isFinite(rel) && rel > 0 && rel <= 100) out.set(id, Math.round(rel));
    }
    return out;
  }

  async function rank({ room, story, prefs, secrets }) {
    const mode = modeOf(prefs);
    if (!wants(prefs) || room?.rpMemoryEnabled === false) return;
    const items = pools.get(room.id);
    const scene = sceneKey(room);
    if (!items?.length || !scene) return;
    const RP = global.DearestRpHelper;
    const plan = RP.resolveSummarizerPlan(prefs, secrets, room.id);
    if (plan.isManualMode || !plan.callable || /_web$/.test(plan.channel)) return;
    const key = `${scene}:${prefs.rpRecallMode}`;
    if (readBook()[key] || running.get(room.id)?.key === key) return;
    running.get(room.id)?.stop.abort();
    const stop = new AbortController();
    const job = { key, stop };
    running.set(room.id, job);
    const timer = setTimeout(() => stop.abort(), 60000);
    try {
      const { list, head, user } = buildAsk(items, room, mode);
      // 5분 넘게 쉬어 가며 쓰는 방에서는 캐시에 써 두는 값만 더 든다
      const cacheHead = (Number(room._avgTurnIntervalMs) || 0) < 280000 ? head : '';
      const res = await RP.runAuxiliaryLlmTask({ taskKind: 'select', systemPrompt: guide(), userPrompt: user, cacheHead, room, story, prefs, secrets, maxTokens: 4096, temperature: 0, signal: stop.signal });
      const rows = [...parseScores(res.text, list.length)].map(([i, rel]) => [itemKey(list[i].kind, list[i].text), rel]);
      const book = readBook();
      book[key] = { at: Date.now(), rows };
      writeBook(book);
    } catch (e) {
      if (!stop.signal.aborted) RP.recordRpError('보낼 기억 고르기', e, { roomId: room.id, roomTitle: room.title });
    } finally {
      clearTimeout(timer);
      if (running.get(room.id) === job) running.delete(room.id);
    }
  }

  // ==================== 뜻으로 찾기 ====================
  const MODEL = 'google/gemini-embedding-001'; // 원본과 같은 모델과 크기
  const DIMS = 256;
  const SHAPE = `${MODEL}|${DIMS}`;
  const USD_PER_M = 0.15;
  const SKIP_RECENT = 20; // 턴
  const CUE = /(예전|옛날|그때|그 ?날|저번|지난 ?번|전에|기억|했던|했었|하던|또 |다시|처음에|그거|그 ?놀이|그 ?얘기|그 ?이야기|그 ?일)/;
  const indexes = new Map();
  const prepared = new Map();
  const near = new Map();
  const nearL = new Map();
  let building = false;
  let holdUntil = 0;

  const keyOf = (secrets) => String(secrets?.keys?.openrouter || '').trim();
  const deepOn = (prefs, secrets) => prefs?.rpDeepRecall === true && keyOf(secrets).length > 5;

  let opened = null;
  const open = () => opened || (opened = new Promise((res, rej) => {
    const q = indexedDB.open('dearest-recall', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('rooms');
    q.onsuccess = () => res(q.result);
    q.onerror = () => { opened = null; rej(q.error); };
  }));
  const idb = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const tx = db.transaction('rooms', mode);
      const q = fn(tx.objectStore('rooms'));
      tx.oncomplete = () => res(q?.result);
      tx.onerror = tx.onabort = () => rej(tx.error);
    });
  };
  async function loadIndex(roomId) {
    let ix = indexes.get(roomId);
    if (!ix) {
      const saved = await idb('readonly', (s) => s.get(roomId)).catch(() => null);
      ix = new Map();
      if (saved?.shape === SHAPE && saved.vecs instanceof Float32Array) saved.ids.forEach((id, k) => ix.set(id, { hash: saved.hashes[k], vec: saved.vecs.slice(k * DIMS, (k + 1) * DIMS) }));
      indexes.set(roomId, ix);
    }
    return ix;
  }
  function saveIndex(roomId, ix) {
    const vecs = new Float32Array(ix.size * DIMS);
    [...ix.values()].forEach((x, k) => vecs.set(x.vec, k * DIMS));
    return idb('readwrite', (s) => s.put({ shape: SHAPE, ids: [...ix.keys()], hashes: [...ix.values()].map((x) => x.hash), vecs }, roomId)).catch((e) => console.warn('[뜻으로 찾기] 저장 실패', e));
  }

  const unit = (v) => {
    const a = Float32Array.from(v.slice(0, DIMS), Number);
    let n = 0;
    for (const x of a) n += x * x;
    n = Math.sqrt(n);
    return n > 0 && a.length === DIMS ? a.map((x) => x / n) : null;
  };
  const dot = (a, b) => { let s = 0; for (let i = 0; i < DIMS; i++) s += a[i] * b[i]; return s; };

  function splitChunks(text) {
    const out = [];
    let rest = String(text).trim();
    while (rest.length > 2000) {
      const win = rest.slice(0, 2000);
      const at = Math.max(win.lastIndexOf('\n'), win.lastIndexOf('. '));
      const cut = at < 1000 ? 2000 : at + 1;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
    return out;
  }

  async function embed(texts, secrets, spent, timeout = 60000) {
    const groups = texts.map(splitChunks);
    const flat = groups.flat();
    const vecs = [];
    for (let i = 0; i < flat.length; i += 16) {
      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), timeout);
      try {
        const input = flat.slice(i, i + 16);
        const res = await fetch('https://openrouter.ai/api/v1/embeddings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${keyOf(secrets)}`, 'X-Title': 'Dearest Chat' },
          body: JSON.stringify({ model: MODEL, input, dimensions: DIMS, encoding_format: 'float' }),
          signal: stop.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !Array.isArray(data.data) || data.data.length !== input.length) throw Object.assign(new Error(data?.error?.message || `뜻으로 찾기 요청 실패 (HTTP ${res.status})`), { status: res.status });
        for (const row of [...data.data].sort((a, b) => (a.index || 0) - (b.index || 0))) vecs.push(unit(row.embedding || []));
        const tok = Number(data.usage?.prompt_tokens) || global.DearestLlm?.estimateTextTokens?.(input.join('\n')) || 0;
        spent.tokens += tok;
        spent.usd += Number.isFinite(Number(data.usage?.cost)) && data.usage?.cost !== null && data.usage?.cost !== undefined ? Number(data.usage.cost) : (tok * USD_PER_M) / 1e6;
      } finally {
        clearTimeout(timer);
      }
    }
    let at = 0;
    return groups.map((g) => {
      const own = vecs.slice(at, at + g.length);
      at += g.length;
      if (!own.length || own.some((v) => !v)) return null;
      if (own.length === 1) return own[0];
      const sum = new Array(DIMS).fill(0);
      own.forEach((v, k) => { for (let d = 0; d < DIMS; d++) sum[d] += v[d] * g[k].length; });
      return unit(sum);
    });
  }
  function recordSpent(spent, room) {
    if (!spent.tokens) return;
    global.DearestStorage?.recordUsageEntry?.({ ts: Date.now(), storyTitle: room.storySnapshot?.title || '', roomTitle: room.title || '', taskKind: 'embed', modelKey: `openrouter:${MODEL}`, modelLabel: 'Gemini Embedding (OpenRouter)', inputTokens: spent.tokens, uncachedInputTokens: spent.tokens, cachedTokens: 0, cacheWriteTokens: 0, outputTokens: 0, visibleChars: 0, costUsd: spent.usd })?.catch?.(() => {});
  }

  const loreOf = (room) => (global.DearestRpHelper.normalizeRpFlags(room).useLorebook ? global.DearestLorePacks.activeCards(room) : []);
  function entriesOf(room) {
    const turns = done(room).map((t) => ({ id: `t:${t.id}`, text: `${t.user?.content || ''}\n${replyText(t)}`.trim().slice(0, 4000) })).filter((x) => x.text.length >= 40);
    const cards = (room.rpMemory?.summaryCards || []).filter((c) => c?.id && ((c.enabled !== false && !c.excluded) || c.manual) && c.summary).map((c) => ({ id: `c:${c.id}`, text: `${c.title || ''}\n${c.summary}`.slice(0, 4000) }));
    const lore = loreOf(room).map((c) => ({ id: `l:${c.id}`, text: `${c.title || ''}\n${c.body}`.slice(0, 4000) }));
    // 방금 받은 답변과 기억 카드를 먼저, 그다음 최근 턴부터 읽는다
    return [...turns.slice(-1), ...cards, ...lore, ...turns.slice(0, -1).reverse()].map((x) => ({ ...x, hash: hash(x.text) }));
  }

  // 아직 읽지 않은 턴과 기억만 숫자로 바꾼다. 화면을 떠나면 멈추고 다음 답변 뒤에 이어서 한다
  async function tend({ room, prefs, secrets, live = () => true }) {
    if (building || !deepOn(prefs, secrets) || room?.rpMemoryEnabled === false || Date.now() < holdUntil) return;
    building = true;
    const spent = { tokens: 0, usd: 0 };
    let ix = null;
    let changed = false;
    try {
      ix = await loadIndex(room.id);
      const all = entriesOf(room);
      const alive = new Set(all.map((x) => x.id));
      for (const id of ix.keys()) if (!alive.has(id)) { ix.delete(id); changed = true; }
      const todo = all.filter((x) => ix.get(x.id)?.hash !== x.hash);
      for (let i = 0, n = 0; i < todo.length; i += 16) {
        if (i && (!live() || document.hidden || prefs.rpDeepRecall !== true)) break;
        const part = todo.slice(i, i + 16);
        const vecs = await embed(part.map((x) => x.text), secrets, spent);
        part.forEach((x, k) => { if (vecs[k]) { ix.set(x.id, { hash: x.hash, vec: vecs[k] }); changed = true; } });
        if (++n % 5 === 0) { await saveIndex(room.id, ix); changed = false; }
        if (i === 0) noteNear(room, ix);
      }
      noteNear(room, ix);
    } catch (e) {
      holdUntil = Date.now() + (e?.status === 429 ? 60000 : 15000);
      global.DearestRpHelper.recordRpError('뜻이 비슷한 장면 찾기', e, { roomId: room.id, roomTitle: room.title });
    } finally {
      if (ix && changed) await saveIndex(room.id, ix);
      recordSpent(spent, room);
      building = false;
    }
  }

  // 가장 가까운 것이 나머지보다 뚜렷하게 가까울 때만 쓴다
  function stats(rows) {
    const n = rows.length;
    const mean = rows.reduce((s, r) => s + r.v, 0) / n;
    const sd = Math.sqrt(Math.max(0, rows.reduce((s, r) => s + r.v * r.v, 0) / n - mean * mean));
    return rows.map((r) => ({ ...r, z: sd > 0 ? (r.v - mean) / sd : 0 })).sort((a, b) => b.z - a.z);
  }

  // 방금 답변과 뜻이 가까운 기억 카드. 답변을 읽어 둔 숫자를 그대로 쓰므로 요청이 더 들지 않는다
  function noteNear(room, ix) {
    const t = done(room).at(-1);
    const q = t && ix.get(`t:${t.id}`)?.vec;
    nearL.clear();
    if (q) nearL.set(sceneKey(room), new Map([...ix].filter(([id]) => id.startsWith('l:')).map(([id, x]) => [id.slice(2), dot(q, x.vec)]))); // 자료집은 원본처럼 가까운 정도를 그대로 점수에 더한다
    const rows = [...ix].filter(([id]) => id.startsWith('c:')).map(([id, x]) => ({ id: id.slice(2), v: q ? dot(q, x.vec) : 0 }));
    if (!q || rows.length < 20) return;
    near.clear();
    near.set(sceneKey(room), stats(rows).filter((r) => r.z >= 2).slice(0, 4).map((r) => r.id));
  }

  // 예전 일을 꺼내는 말일 때만 가장 가까운 장면 하나를 찾는다. 길어야 5초 기다린다
  async function prepare({ room, input, prefs, secrets }) {
    prepared.delete(room?.id);
    const query = String(input || '').trim();
    if (!query || !CUE.test(query) || !deepOn(prefs, secrets) || room.rpMemoryEnabled === false || Date.now() < holdUntil) return;
    const spent = { tokens: 0, usd: 0 };
    try {
      const ix = await loadIndex(room.id);
      const turns = done(room);
      const old = turns.slice(0, Math.max(0, turns.length - SKIP_RECENT)).map((t, i) => ({ i, vec: ix.get(`t:${t.id}`)?.vec })).filter((x) => x.vec);
      if (old.length < 20) return;
      const [q] = await embed([query.slice(-2000)], secrets, spent, 5000);
      if (!q) return;
      const [best] = stats(old.map((x) => ({ i: x.i, v: dot(q, x.vec) })));
      if (best.z >= Math.max(3, Math.sqrt(2 * Math.log(old.length)))) prepared.set(room.id, { at: Date.now(), count: turns.length, turn: best.i + 1 });
    } catch (e) {
      if (e?.status === 429) holdUntil = Date.now() + 60000;
      console.warn('[뜻으로 찾기]', e);
    } finally {
      recordSpent(spent, room);
    }
  }

  // ==================== 보낼 때 쓰는 결과 ====================
  function picksFor(room, prefs) {
    const key = sceneKey(room);
    const ai = key && wants(prefs) ? readBook()[`${key}:${prefs.rpRecallMode}`] : null;
    return {
      order: Boolean(modeOf(prefs).selector),
      ai: new Map(Array.isArray(ai?.rows) ? ai.rows : []),
      cards: new Set(prefs?.rpDeepRecall === true ? near.get(key) || [] : []),
    };
  }
  const nearLore = (room) => nearL.get(sceneKey(room)) || null;
  function deepScene(room) {
    const p = prepared.get(room?.id);
    const turns = p && Date.now() - p.at < 30000 ? done(room) : [];
    if (!turns.length || turns.length !== p.count) return null;
    const t = turns[p.turn - 1];
    const lines = replyText(t).replace(/[*_`#>]/g, '').split(/\n+/).map((s) => s.trim()).filter((s) => s && !/^p\.\s*\d/i.test(s));
    const user = String(t.user?.content || '').replace(/\s+/g, ' ').trim();
    return { startTurn: p.turn, endTurn: p.turn, present: [], sentences: [user && `유저 입력: ${clip(user, 120)}`, clip(lines.join(' '), 220)].filter(Boolean) };
  }

  // 켜기 전에 처음 한 번 드는 비용을 어림한다
  async function estimateBuild(room) {
    const ix = await loadIndex(room.id);
    const left = entriesOf(room).filter((x) => ix.get(x.id)?.hash !== x.hash);
    return { items: left.length, usd: (left.reduce((n, x) => n + (global.DearestLlm?.estimateTextTokens?.(x.text) || x.text.length), 0) * USD_PER_M) / 1e6 };
  }
  const forget = (roomId) => { indexes.delete(roomId); pools.delete(roomId); return idb('readwrite', (s) => s.delete(roomId)).catch(() => {}); };

  global.DearestRecallAi = { wants, notePool, rank, tend, prepare, picksFor, nearLore, deepScene, itemKey, estimateBuild, forget, CUE };
})(typeof window !== 'undefined' ? window : globalThis);
