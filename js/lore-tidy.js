/* 자료집 묶음 정리: 전체 대화를 구간으로 나눠 읽고 이 방의 진행형 자료 팩만 새로 만든다 (원본 NativeBundles의 lore).
   끝난 구간은 이 기기에 저장해 이어서 할 수 있고, 결과는 [결과 적용]을 눌러야 방에 들어간다. */
(function (global) {
  'use strict';

  const LP = global.DearestLorePacks;
  const O = global.DearestOrganizer;
  const RP = global.DearestRpHelper;
  const GD = global.DearestRphGuides;
  const S = () => global.DearestStorage;
  const GUIDE = 'apiLoreBundle';
  const LABEL = '자료집 묶음 정리';
  const TYPES = new Set(['world', 'item', 'outfit', 'key_quote', 'place', 'organization', 'other']);
  const arr = (v) => (Array.isArray(v) ? v : []);
  const trim = (v) => String(v ?? '').trim();
  const kvKey = (room) => `rphLoreTidy:${room.id}`;
  let active = null; // { roomId, cancel, ctl }

  const typeOut = (t) => (t === 'lore' ? 'world' : t || 'other');
  const isAuto = (c) => O.loreEditable(c) && !c.speech;
  const quoteLine = (c) => {
    if (c.type !== 'key_quote') return '';
    const own = trim(c.quote).normalize('NFKC');
    const text = own || trim(c.body ?? c.full).normalize('NFKC');
    const hit = own ? null : text.match(/“([^”]+)”|"([^"]+)"|「([^」]+)」|『([^』]+)』/);
    return ((hit && hit.slice(1).find((x) => x?.trim())) || text).replace(/[\s"'“”‘’「」『』]/g, '');
  };
  const titleKey = (c) => `${typeOut(c.type)}:${LP.fold(c.title)}`;

  // ---------- 읽을 대화 ----------
  function rowsOf(room, persona) {
    const R = global.DearestRenderer;
    const ctx = { userName: persona?.name || room?.userName || '유저', charName: room?.storySnapshot?.title || room?.title || '캐릭터' };
    const visible = (v) => R.applyMacros(R.splitVisibleAndComments(v || '').visible || '', ctx).trim();
    return arr(room?.turns).filter(RP.isCompletedTurn).map((t) => ({ id: String(t.id), user: visible(t.user?.content), reply: visible(arr(t.replies)[t.activeIdx || 0]?.content) }));
  }
  const textOf = (rows) => rows.map((t, i) => `[완료 RP ${i + 1}][USER]\n${t.user}\n\n[ASSISTANT]\n${t.reply}`).join('\n\n');
  async function digest(v) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(v)));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // 글 길이가 비슷하도록 AI 답변 끝에서 나눈다
  function chunks(rows, count, offset = 0) {
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1 || n > rows.length) throw Error(`구간 수는 1부터 남은 완료 대화 수(${rows.length})까지의 정수입니다.`);
    const sum = [0];
    for (const r of rows) sum.push(sum[sum.length - 1] + textOf([r]).length + 2);
    const out = [];
    let start = 0;
    for (let part = 0; part < n; part++) {
      let end = rows.length;
      if (part < n - 1) {
        const target = sum[start] + (sum[sum.length - 1] - sum[start]) / (n - part);
        let lo = start + 1, hi = rows.length - (n - part - 1);
        while (lo < hi) { const mid = (lo + hi) >> 1; if (sum[mid] < target) lo = mid + 1; else hi = mid; }
        end = lo;
        if (end > start + 1 && Math.abs(sum[end - 1] - target) <= Math.abs(sum[end] - target)) end--;
      }
      out.push({ index: out.length + 1, start: start + offset, end: end + offset, chars: textOf(rows.slice(start, end)).length, status: 'pending', error: '' });
      start = end;
    }
    return out;
  }

  // ---------- 작업 저장: 대화는 번호와 지문만 적고 방에서 다시 읽는다 ----------
  async function load(room) {
    const j = await S().getKv(kvKey(room), null);
    return j?.version === 1 && j.status !== 'dropped' ? j : null;
  }
  async function save(room, j) {
    const next = { ...j, updatedAt: Date.now() };
    await S().setKv(kvKey(room), next);
    return next;
  }
  const memoryMark = (room) => { const m = room.rpMemory || {}; return [m.updatedAt, room.characterSlots, room.extraRules]; };
  const basis = (room) => digest([arr(room.lorebook), arr(room.lorePacks), ...memoryMark(room)]);
  async function source(room, persona, until = '') {
    let rows = rowsOf(room, persona);
    if (until) { const at = rows.findIndex((r) => r.id === until); rows = at < 0 ? [] : rows.slice(0, at + 1); }
    if (!rows.length) throw Error(until ? '읽어 둔 확정 대화가 바뀌었습니다. 새 대화로 작업을 다시 준비해 주세요.' : 'AI 답변으로 끝나는 확정 대화가 없습니다.');
    return { rows, hash: await digest(rows) };
  }
  async function verify(room, persona, j) {
    const s = await source(room, persona, j.anchor);
    if (s.hash !== j.sourceHash) throw Error('읽어 둔 확정 대화가 바뀌었습니다. 새 대화로 작업을 다시 준비해 주세요.');
    if ((await basis(room)) !== j.basis) throw Error('정리 시작 뒤 기억·인물·자료 또는 설정이 바뀌었습니다. 현재 데이터에 이전 결과를 덮어쓰지 않았습니다.');
    return s;
  }
  async function exclusive(room, fn) {
    if (active) throw Error('진행 중인 생성·정리 작업이 끝난 뒤 실행해 주세요.');
    const token = (active = { roomId: room.id, cancel: false });
    try { return await fn(token); } finally { active = null; }
  }

  async function read(room, persona) {
    return exclusive(room, async () => {
      LP.autoPack(room);
      await S().saveRoom(room);
      const s = await source(room, persona);
      const count = Math.min(s.rows.length, Math.max(1, Math.ceil(textOf(s.rows).length / 300000)));
      return save(room, { version: 1, status: 'ready', anchor: s.rows[s.rows.length - 1].id, turns: s.rows.length, chars: s.rows.reduce((n, t) => n + textOf([t]).length, 0), sourceHash: s.hash, basis: await basis(room), cards: [], held: [], notices: [], segments: chunks(s.rows, count), settingsKey: '', guideHash: '', message: '대화 읽기 완료 · 구간 수를 정해 주세요.', createdAt: Date.now() });
    });
  }
  async function split(room, persona, j, count) {
    if (j.status === 'complete' || j.status === 'applied') throw Error('완료된 작업은 다시 분할하지 않습니다.');
    const s = await verify(room, persona, j);
    const done = j.segments.filter((x) => x.status === 'complete');
    const start = done.length ? done[done.length - 1].end : 0;
    return save(room, { ...j, status: 'ready', message: '남은 구간을 균등 배분했습니다.', segments: [...done, ...chunks(s.rows.slice(start), count, start)].map((x, i) => ({ ...x, index: i + 1 })) });
  }

  // ---------- 요청 ----------
  const CONTRACT = `\n[묶음 구간 계약]\n이 작업은 ${LABEL} 전용이다. 구간을 과거부터 순서대로 처리한다. 입력의 기존 항목은 앞 구간까지의 임시 결과이며 이번 구간 끝을 최신 시점으로 갱신한다. 기존 항목을 미언급만으로 지우지 않는다. 이전 결과 전체를 다시 출력하지 말고 요청 스키마가 정한 변경분을 출력한다. JSON이 길어도 임의로 항목을 생략하지 않는다. 기존 항목은 입력의 ref를 그대로 쓴다. continuityReference는 대명사·맥락 해석용 앞 문맥이며 그 내용을 이번 구간의 새 변화로 기록하지 않는다. 자료집 출력에는 evidence 필드가 없으므로 출력하지 않는다. 새 카드 ref는 NEW_REF_*를 쓴다. protected는 식별 색인이다. micro에 없는 내용이 없다고 단정하지 않는다. enabled=false 카드를 포함해 같은 type·title의 새 카드를 만들거나 수정하지 않는다.\n최상위는 schema_version "1"과 upsert뿐이다. upsert의 각 카드에는 ref·type·title·aliases·keywords·full·compact·micro·anchor 9개 키를 모두 쓰고 다른 키는 쓰지 않는다. aliases·keywords는 문자열 배열이고(없으면 [], 각 80개·항목당 160자 이내), ref·type·title·full·compact·micro는 비우지 않는다. 길이는 title 160자·compact 12,000자·micro 4,000자·full 45,000자 이내다(넘으면 그 카드는 적용되지 않는다). type은 world·item·outfit·key_quote·place·organization·other 중 소문자 영문 하나, anchor는 따옴표 없는 true/false다. 기존 카드는 existing의 ref를 그대로, 새 카드만 NEW_REF_1처럼 쓴다.\n`;
  const apiCard = (c) => ({ ref: c.id, type: typeOut(c.type), title: c.title, aliases: arr(c.aliases), keywords: arr(c.keywords), full: LP.textAt(c), compact: LP.textAt(c, 'compact'), micro: LP.textAt(c, 'micro'), anchor: Boolean(c.anchor) });
  const protectedCard = (c) => ({ ref: c.id, type: typeOut(c.type), title: c.title, aliases: arr(c.aliases), keywords: arr(c.keywords), ...(c.enabled !== false ? { micro: LP.textAt(c, 'micro') } : { enabled: false }) });
  const protectedOf = (room) => { const auto = LP.autoId(room); return LP.writable(room).filter((c) => !(LP.packIdOf(room, c) === auto && isAuto(c))); };
  function request(room, j, rows, seg) {
    const turn = (t) => ({ user: t.user, assistant: t.reply });
    const on = (list) => arr(list).filter((c) => c && c.enabled !== false).map((c) => ({ title: c.title, content: c.content }));
    return {
      system: `${GD.text(GUIDE)}${CONTRACT}`,
      user: JSON.stringify({ existing: j.cards.map(apiCard), protected: protectedOf(room).map(protectedCard), fixed: [...on(room.characterSlots), ...on(room.extraRules)], continuityReference: rows.slice(Math.max(0, seg.start - 1), seg.start).map(turn), rp: rows.slice(seg.start, seg.end).map(turn), segment: seg.index, segment_count: j.segments.length, history_review: false }),
    };
  }

  // ---------- 답을 카드에 합친다 (원본 crLoreApiMerge) ----------
  function merge(cards, data, guarded, notes, held) {
    if (!data || String(data.schema_version) !== '1' || !Array.isArray(data.upsert) || Object.keys(data).some((k) => !['schema_version', 'upsert'].includes(k))) throw Error('자료집 전용 응답 형식이 올바르지 않습니다.');
    if (data.upsert.length > 1000) throw Error('한 구간의 자료 변경이 1,000개를 넘습니다.');
    const next = cards.map((c) => ({ ...c }));
    const KEYS = ['ref', 'type', 'title', 'aliases', 'keywords', 'full', 'compact', 'micro', 'anchor'];
    const same = (c, raw) => titleKey(c) === titleKey(raw) && quoteLine(c) === quoteLine(raw);
    const refs = new Set(), targets = new Set();
    for (const raw of data.upsert) {
      try {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('자료 카드 형식 오류');
        if (Object.keys(raw).some((k) => !KEYS.includes(k)) || KEYS.some((k) => !Object.hasOwn(raw, k))) throw Error('자료 카드 필드 오류');
        for (const k of ['ref', 'type', 'title', 'full', 'compact', 'micro']) if (typeof raw[k] !== 'string' || !raw[k].trim()) throw Error(`자료 카드의 ${k} 값이 비었습니다.`);
        for (const k of ['aliases', 'keywords']) if (!Array.isArray(raw[k]) || raw[k].length > 80 || raw[k].some((x) => typeof x !== 'string')) throw Error('자료 검색어 형식 오류');
        if (typeof raw.anchor !== 'boolean' || !TYPES.has(raw.type)) throw Error('자료 종류 또는 고정 설정 오류');
        if (raw.title.length > 160 || [...raw.aliases, ...raw.keywords].some((x) => x.length > 160) || raw.full.length > 45000 || raw.compact.length > 12000 || raw.micro.length > 4000) throw Error('자료 필드가 저장 한도를 넘습니다. 기존 자료는 유지했습니다.');
        if (refs.has(raw.ref)) throw Error('중복 자료 ref');
        refs.add(raw.ref);
        const hits = guarded.filter((c) => String(c.id) === raw.ref || same(c, raw));
        if (hits.length) {
          held.push({ id: `lh-${crypto.randomUUID()}`, kind: 'lore-protected', at: Date.now(), target: { protectedIds: hits.map((c) => c.id), protectedTitle: hits[0].title }, proposal: raw });
          continue;
        }
        let old = next.find((c) => String(c.id) === raw.ref);
        if (!old && !/^NEW_REF_[A-Za-z0-9_-]+$/.test(raw.ref)) throw Error('알 수 없는 자료 ref');
        old ||= next.find((c) => same(c, raw));
        const target = old ? String(old.id) : `${titleKey(raw)}|${quoteLine(raw)}`;
        if (targets.has(target)) throw Error('같은 자료를 한 응답에서 중복 변경했습니다.');
        if (old && raw.type !== 'key_quote' && next.some((c) => c !== old && titleKey(c) === titleKey(raw))) throw Error('다른 기존 자료와 이름이 충돌합니다.');
        targets.add(target);
        const body = raw.full.trim();
        const card = { id: old?.id || LP.newCardId(), title: raw.title.trim(), type: LP.typeIn(raw.type), aliases: raw.aliases.map(trim).filter(Boolean), keywords: raw.keywords.map(trim).filter(Boolean), body, anchor: raw.type !== 'key_quote' && raw.anchor, enabled: old ? old.enabled !== false : true, auto: true, prot: false, updatedAt: Date.now() };
        for (const k of ['compact', 'micro']) if (raw[k].trim() !== body) card[k] = raw[k].trim();
        card.autoKey = old?.autoKey || `api:${titleKey(raw)}`;
        card.autoSig = O.loreSig(card);
        if (old) next[next.indexOf(old)] = card; else next.push(card);
      } catch (e) {
        if (e instanceof TypeError || e instanceof ReferenceError) throw e;
        notes.push(`${trim(raw?.title) ? `‘${trim(raw.title).slice(0, 160)}’ 카드: ` : ''}${e.message}`);
      }
    }
    if (next.length > 5000) throw Error('자료집 저장 항목 한도를 넘습니다.');
    return next;
  }

  const settingsKeyOf = (plan) => JSON.stringify([plan.spec?.provKey || plan.providerLabel, plan.modelId, plan.routeLabel || '']);
  async function run({ room, story, persona, prefs, secrets, onChange }) {
    return exclusive(room, async (token) => {
      let j = await load(room);
      if (!j?.segments?.length) throw Error('대화를 먼저 읽어 주세요.');
      if (['complete', 'applied'].includes(j.status)) return j;
      const plan = RP.resolveSummarizerPlan(prefs, secrets, room.id);
      if (!plan.callable || plan.isManualMode) throw Error('요약 맡길 AI 연결 설정이 필요합니다.');
      const settingsKey = settingsKeyOf(plan);
      const guideHash = await digest(GD.text(GUIDE));
      if (j.segments.some((s) => s.status === 'complete') && (j.settingsKey !== settingsKey || j.guideHash !== guideHash)) throw Error(`완료 구간 이후 ${j.settingsKey !== settingsKey ? '모델 설정이' : '지침이'} 바뀌었습니다. 대화를 새로 읽어 일관된 설정으로 시작해 주세요.`);
      const { rows } = await verify(room, persona, j);
      const guarded = protectedOf(room);
      const put = async (v) => { j = await save(room, v); onChange?.(j); };
      j = { ...j, settingsKey, guideHash };
      try {
        for (let i = 0; i < j.segments.length; i++) {
          if (j.segments[i].status === 'complete') continue;
          if (token.cancel) throw Error('중단했습니다. 완료 구간은 저장되어 있습니다.');
          if ((await digest(GD.text(GUIDE))) !== guideHash) throw Error('진행 중 지침이 바뀌었습니다. 기존 완료 구간은 보존했습니다.');
          const q = request(room, j, rows, j.segments[i]);
          const mark = (status, error = '') => j.segments.map((s, n) => (n === i ? { ...s, status, error } : s));
          await put({ ...j, status: 'running', message: `${i + 1}/${j.segments.length}구간 분석 중 · 실제 요청 ${(q.system.length + q.user.length).toLocaleString('ko-KR')}자`, segments: mark('running') });
          const res = await RP.runAuxiliaryLlmTask({ taskKind: 'lore_tidy', systemPrompt: q.system, userPrompt: q.user, room, story, prefs, secrets, maxTokens: 32768, temperature: 0.2 });
          const data = global.DearestRpTools.parseJson(res?.text ?? res, 'upsert');
          if (!data) throw Error('AI 답이 올바른 JSON이 아닙니다.');
          if (!('schema_version' in data)) data.schema_version = '1';
          const notes = [], held = [];
          const cards = merge(j.cards, data, guarded, notes, held);
          await put({ ...j, cards, held: [...j.held, ...held], notices: [...new Set([...j.notices, ...notes])], segments: mark('complete'), message: `${i + 1}구간 결과 저장 완료` });
        }
        await put({ ...j, status: 'complete', message: '전체 구간 완료 · 변경 내역을 확인하고 적용해 주세요.' });
        return j;
      } catch (e) {
        const message = String(e.message || e);
        await put({ ...j, status: token.cancel ? 'paused' : 'failed', message, segments: j.segments.map((s) => (s.status === 'running' ? { ...s, status: 'failed', error: message } : s)) });
        throw e;
      }
    });
  }

  const current = (room) => LP.cardsOf(room, LP.autoId(room)).filter(isAuto);
  function stats(room, j) {
    const key = (c) => JSON.stringify([c.title, c.type, arr(c.aliases), arr(c.keywords), LP.textAt(c), LP.textAt(c, 'compact'), LP.textAt(c, 'micro'), Boolean(c.anchor)]);
    const a = new Map(current(room).map((c) => [String(c.id), c]));
    const b = new Map(j.cards.map((c) => [String(c.id), c]));
    return { added: [...b.keys()].filter((k) => !a.has(k)).length, removed: [...a.keys()].filter((k) => !b.has(k)).length, changed: [...b].filter(([k, c]) => a.has(k) && key(a.get(k)) !== key(c)).length };
  }
  async function apply(room, persona) {
    return exclusive(room, async () => {
      let j = await load(room);
      if (j?.status !== 'complete') throw Error('모든 구간을 완료한 뒤 적용해 주세요.');
      await verify(room, persona, j);
      const pack = LP.autoPack(room);
      const was = room.lorebook;
      // 켜짐과 항상 참고는 같은 종류·이름의 예전 카드에서 이어받는다
      const old = new Map();
      for (const c of current(room)) { const k = `${titleKey(c)}|${quoteLine(c)}`; old.set(k, old.has(k) ? null : c); }
      const fresh = j.cards.map((c) => { const o = old.get(`${titleKey(c)}|${quoteLine(c)}`); return { ...c, packId: pack.id, ...(o ? { enabled: o.enabled !== false, anchor: o.anchor === true } : {}) }; });
      const gone = new Set(current(room));
      room.lorebook = [...was.filter((c) => !gone.has(c)), ...fresh];
      const mem = room.rpMemory;
      if (j.held.length) { room.rpMemory = JSON.parse(JSON.stringify(mem || {})); global.DearestRphCog.add(room.rpMemory, 'F', JSON.parse(JSON.stringify(j.held))); }
      try { await S().saveRoom(room); } catch (e) { room.lorebook = was; room.rpMemory = mem; throw e; }
      j = await save(room, { ...j, status: 'applied', message: '적용 완료', cards: [], basis: '' });
      return j;
    });
  }

  global.DearestLoreTidy = { GUIDE, LABEL, load, read, split, run, apply, stats, chunks, merge, request, rowsOf, busy: (roomId) => active?.roomId === roomId, stop: () => { if (active) active.cancel = true; } };
})(window);
