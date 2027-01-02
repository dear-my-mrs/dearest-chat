// 크랙 RP 도우미의 기억 정리(AutoOrganizer)를 디어리스트 챗의 기억 구조에 맞춰 옮긴 것.
// 지침 문장은 organizer-guides.js에 원본 그대로 있고, 여기서는 요청을 만들고 답을 기억에 반영한다.
(function (global) {
  'use strict';

  const GD = global.DearestRphGuides;
  const str = (v) => String(v ?? '').trim();
  const arr = (v) => (Array.isArray(v) ? v : []);
  const flat = (v) => str(v).replace(/\s+/g, ' ');
  const fold = (v) => str(v).normalize('NFKC').replace(/\s+/g, '').toLowerCase();
  const normal = (v) => str(v).normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
  const sig = (v) => str(v).toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
  const uniq = (list, limit = 60) => [...new Set(arr(list).map(flat).filter(Boolean))].slice(0, limit);
  const newId = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const locked = (x) => Boolean(x?.pinned || x?.userEdited);
  const uuid = () => (global.crypto?.randomUUID ? global.crypto.randomUUID() : newId('u'));
  const TRAJECTORY_MAX = 45000;

  const UNKNOWN = '날짜 미상';
  const EVENT_BUDGET = 60000;
  const EVENT_BUDGET_LEAN = 12000;
  const INDEX_BUDGET = 8000;
  const LIST_BUDGET = 40000;
  const LIST_BUDGET_LEAN = 12000;
  const REG_KO = { formal: '존댓말', casual: '반말', mixed: '상황별 혼용' };
  const regCode = (v) => {
    const t = str(v);
    if (/혼용|mixed|섞/.test(t)) return 'mixed';
    if (/존댓|존대|높임|honorific|formal/.test(t)) return 'formal';
    if (/반말|banmal|casual/.test(t)) return 'casual';
    return 'unknown';
  };
  const registerLabel = (v) => REG_KO[regCode(v)] || (/^(?:other|unknown)$/i.test(str(v)) ? '' : str(v));

  // ---------- 현재 상황: "## 번호. 제목" 섹션 ----------
  const HEAD = /^[\s\u200b\ufeff]*##(?!#)[ \t]*(?:(\d+)\s*[.)．]\s*)?(.+?)\s*$/;
  const RULE = /^[\s\u200b\ufeff]*[━─═]{5,}[\s\u200b\ufeff]*$/;
  const BRACKET = /^\s*\[([^\]\n]{1,40})\]\s*(.*)$/;
  function readSections(text) {
    const lines = str(text).replace(/\r\n?/g, '\n').split('\n');
    if (!lines[0]) return [];
    const at = (i) => {
      const h = lines[i].match(HEAD);
      if (h) return { title: h[2], size: 1, rest: '' };
      const r = RULE.test(lines[i]) && RULE.test(lines[i + 2] || '') && (lines[i + 1] || '').trim().match(/^\d+\s*[.)．]\s*(.+?)\s*$/);
      return r ? { title: r[1], size: 3, rest: '' } : null;
    };
    let heads = lines.map((_, i) => ({ i, h: at(i) })).filter((x) => x.h);
    if (!heads.length && BRACKET.test(lines[0])) {
      heads = lines.map((l, i) => ({ i, m: l.match(BRACKET) })).filter((x) => x.m).map(({ i, m }) => ({ i, h: { title: m[1].trim(), size: 1, rest: m[2].trim() } }));
      if (heads.length < 2) heads = [];
    }
    if (!heads.length) return [];
    const out = heads
      .map(({ i, h }, n) => ({ title: flat(h.title), body: [h.rest, ...lines.slice(i + h.size, heads[n + 1]?.i ?? lines.length)].join('\n').trim() }))
      .filter((s) => s.title && s.body);
    const before = lines.slice(0, heads[0].i).join('\n').trim();
    if (before) out.unshift({ title: '기존 현재 상황', body: before });
    // 같은 제목이 두 번 나오면 합친다
    const by = new Map();
    for (const s of out) {
      const old = by.get(s.title);
      if (old) old.body += `\n${s.body}`;
      else by.set(s.title, { ...s });
    }
    return [...by.values()];
  }
  const writeSections = (list) => list.map((s, i) => `## ${i + 1}. ${flat(s.title)}\n${str(s.body).replace(/^(\s*)##(?!#)[ \t]*/gm, '$1')}`).join('\n\n');

  // ---------- 사건: 제목 칸에 "날짜｜사건명" ----------
  const TEMPORAL = /(?:\d\s*(?:년|월|일|시|분|초|주|개월|세기|기|력|째)|오늘|어제|그날|다음\s*날|전날|직전|직후|이후|이전|사흘|나흘|며칠|아침|오전|오후|저녁|밤|새벽|정오|무렵|시점|계절|봄|여름|가을|겨울|축제|즉위|재위|창세|개국|제국력|왕국력|성력|마력|황력|기원전|서기|B\.?C|A\.?D|\d{4}[-/.]\d{1,2})/i;
  function splitHeading(inner) {
    const t = flat(inner);
    let m = t.match(/^(날짜\s*(?:미상|미정|불명|없음))(?:\s*[-–—|｜]\s*(.+))?$/);
    if (m) return { date: '', title: m[2] || '' };
    m = t.match(/^((?:\d{1,6}년\s*)?\d{1,2}월\s*\d{1,2}일)(?:\s*[-–—|｜]\s*(.+))?$/) || t.match(/^(\d{4,6}[-/.]\d{1,2}[-/.]\d{1,2})(?:\s*(?:[|｜–—]|-)\s*(.+))?$/) || t.match(/^(\d{1,6}년)(?:\s*[-–—|｜]\s*(.+))?$/);
    if (m) return { date: m[1], title: m[2] || '' };
    m = t.match(/^(?:시점:\s*)?(.+?)\s*[|｜]\s*(.+)$/);
    if (m) return { date: m[1], title: m[2] };
    m = t.match(/^(.+?)\s*[-–—]\s*(.+)$/);
    return m && TEMPORAL.test(m[1]) ? { date: m[1], title: m[2] } : null;
  }
  const cardDate = (c) => {
    const t = flat(c?.title);
    const h = /[|｜]/.test(t) ? splitHeading(t) : null;
    return h ? { date: h.date, title: h.title || '사건' } : { date: '', title: t || '사건' };
  };
  const heading = (date, title) => {
    const d = flat(date?.display ?? date).replace(/[[\]|｜]/g, ' ').trim();
    const t = flat(title).replace(/[[\]]/g, ' ').trim() || '사건';
    return d && d !== UNKNOWN ? `${d}｜${t}` : t;
  };
  // 원본 사건 일지 글을 [날짜｜제목] 단위로 나눈다. 앞머리의 불릿은 디어리스트가 붙인 것이다
  function readEventBlocks(text) {
    const lines = str(text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/^\s*[•]\s*/, '').trimEnd());
    const out = [];
    let cur = null;
    for (const line of lines) {
      const t = line.trim();
      const inner = t.length >= 3 && t[0] === '[' && t.endsWith(']') ? t.slice(1, -1).trim() : '';
      const h = inner && !inner.includes(']') ? splitHeading(inner) : null;
      if (h) out.push((cur = { ...h, heading: t, lines: [] }));
      // 뒤에 이어 붙은 "[날짜] 제목" 한 줄짜리 기록은 앞 사건의 본문이 아니다
      else if (/^\[[^\]]+\]\s*\S/.test(t) && splitHeading(t.slice(1, t.indexOf(']')) + '｜x')) cur = null;
      else if (cur && t) cur.lines.push(t);
    }
    return out.map((b) => ({ date: b.date, title: b.title || '사건', heading: b.heading, lines: b.lines, body: b.lines.join('\n') }));
  }

  // 원본 CrChronicle.readBlocks와 같은 규칙. 고정과 제외에 쓰는 key까지 같고, 본문은 글자 그대로 둔다
  const CUE = /(?:\d\s*(?:년|월|일|시|분|초|주|개월|세기|기|력|째)|오늘|어제|그제|내일|모레|당일|그날|다음\s*날|전날|직전|직후|이후|이전|사흘|나흘|며칠|아침|오전|오후|저녁|밤|새벽|정오|무렵|시점|계절|봄|여름|가을|겨울|축제|즉위|재위|창세|개국|제국력|왕국력|성력|마력|황력)/iu;
  const ERA = 'B\\.?[ \\t]*C\\.?(?:[ \\t]*E\\.?)?|A\\.?[ \\t]*D\\.?|C\\.?[ \\t]*E\\.?|기원전|서기';
  const ERA_HEAD = new RegExp(`^((${ERA})[ \\t]*(\\d{1,6})(?:년)?(?:[ \\t]*(\\d{1,2})월[ \\t]*(\\d{1,2})일)?(?:[ \\t]*[~～](?:[ \\t]*(?:${ERA}[ \\t]*)?\\d{1,6}(?:년)?(?:[ \\t]*\\d{1,2}월[ \\t]*\\d{1,2}일)?)?)?)(?:[ \\t]*[-–—|｜][ \\t]*(.+))?$`, 'i');
  const fnv36 = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return (h >>> 0).toString(36);
  };
  const two = (n) => String(n).padStart(2, '0');
  function logHead(inner, idx, head) {
    let m = inner.match(/^((?:(\d{1,6})년[ \t]*)?(\d{1,2})월[ \t]*(\d{1,2})일)(?:[ \t]*[-–—|｜][ \t]*(.+))?$/);
    if (m) return { date: m[1], title: m[5], dateKey: `${Number(m[2]) || 'x'}-${two(Number(m[3]))}-${two(Number(m[4]))}` };
    m = inner.match(/^((\d{4,6})[-/.](\d{1,2})[-/.](\d{1,2}))(?:[ \t]*(?:[|｜–—]|-)[ \t]*(.+))?$/);
    if (m) {
      const [y, mo, d] = [m[2], m[3], m[4]].map(Number);
      const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
      if (mo < 1 || mo > 12 || d < 1 || d > [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]) return null;
      return { date: m[1], title: m[5], dateKey: `${y || 'x'}-${two(mo)}-${two(d)}` };
    }
    m = inner.match(/^((\d{1,6})년)(?:[ \t]*[-–—|｜][ \t]*(.+))?$/);
    if (m) return { date: m[1], title: m[3], dateKey: `year-${Number(m[2])}-${fnv36(str(m[3]) || head)}` };
    m = inner.match(/^(날짜[ \t]*(?:미상|미정|불명|없음))(?:[ \t]*[-–—|｜][ \t]*(.+))?$/);
    if (m) return { date: '', title: m[2], dateKey: `unknown-${idx}-${fnv36(head)}` };
    m = inner.match(ERA_HEAD);
    if (m) return { date: str(m[1]), title: m[6], dateKey: `era-${str(m[1]).toLowerCase().replace(/\s+/g, '')}` };
    const pipe = inner.match(/^시점:[ \t]*(.+?)[ \t]+\|[ \t]+(.+)$/) || inner.match(/^(.+?)[ \t]*[|｜][ \t]*(.+)$/);
    const dash = pipe ? null : inner.match(/^(.+?)[ \t]*[-–—][ \t]*(.+)$/);
    m = pipe || (dash && CUE.test(dash[1].normalize('NFKC').trim()) ? dash : null);
    return m ? { date: str(m[1]), title: m[2], dateKey: `custom-${str(m[1]).normalize('NFKC').toLowerCase().replace(/\s+/g, '')}` } : null;
  }
  function readLog(text) {
    const src = String(text ?? '').replace(/\r\n?/g, '\n');
    const heads = [];
    for (let at = 0; at < src.length; ) {
      const nl = src.indexOf('\n', at);
      const end = nl < 0 ? src.length : nl;
      const t = src.slice(at, end).trim();
      const inner = t.length >= 3 && t[0] === '[' && t.endsWith(']') ? t.slice(1, -1).trim() : '';
      const h = inner && !inner.includes(']') ? logHead(inner, heads.length, t) : null;
      if (h) heads.push({ ...h, heading: t, start: at, lineEnd: end });
      at = end + 1;
    }
    return heads.map((h, i) => {
      const end = heads[i + 1]?.start ?? src.length;
      return { date: h.date, title: str(h.title) || '사건', heading: h.heading, key: `${h.dateKey}-${fnv36(h.heading)}`, start: h.start, end, body: src.slice(h.lineEnd, end).trim() };
    });
  }

  // ---------- 인지: 사실마다 누가 어디까지 아는지 ----------
  const KNOW = [
    ['knows', '알고 있음'],
    ['knowsPart', '일부만 앎'],
    ['suspects', '의심'],
    ['heardOnly', '전해 들음'],
    ['denies', '부정'],
    ['misbelieves', '오해'],
    ['forgot', '잊음'],
    ['doesNotKnow', '아직 모름'],
  ];
  const NOTE = { misbelieves: 'believes', knowsPart: 'part' };
  const whoIn = (row) => str(typeof row === 'string' ? row : row?.who);
  const josa = (name) => (/[가-힣]$/.test(name) && (name.charCodeAt(name.length - 1) - 0xac00) % 28 ? '은' : '는');
  // brief는 제목만 보내는 줄이다. 원본처럼 숨기는 범위는 뺀다
  function factKnow(f, brief = false) {
    const parts = [];
    for (const [k, label] of KNOW) {
      const byNote = new Map();
      for (const row of arr(f?.[k])) {
        const who = whoIn(row);
        if (!who) continue;
        const note = NOTE[k] ? flat(row?.[NOTE[k]]).slice(0, 200) : '';
        byNote.set(note, [...(byNote.get(note) || []), who]);
      }
      for (const [note, names] of byNote) parts.push(`${names.join('·')}: ${label}${note ? `(${k === 'misbelieves' ? '대신 믿는 내용' : '아는 부분'}: ${note})` : ''}`);
    }
    for (const c of arr(f?.concealments)) {
      if (!c || c.active === false || (!c.hider && !c.target)) continue;
      const scope = flat(c.scope || c.strategy);
      parts.push(`은폐: ${c.hider || '?'}${josa(c.hider || '?')} ${c.target || '상대'}에게 이를 감춤${c.publicName ? `; 이 상황에서 ${flat(c.publicName)} 사용` : ''}${!brief && scope && !/^(은폐|숨김|지정 상대에게 비공개)$/.test(scope) ? `(${scope.slice(0, 200)})` : ''}`);
    }
    return parts.length ? ` [${parts.join(' / ')}]` : '';
  }
  const KNOW_RULE = '인물은 적힌 범위에서만 알고 믿으며 이후 RP에서 실제로 전달·확인될 때만 바뀐다. 적히지 않은 인물은 아는지 정해지지 않았으므로 단정하지 않는다.';

  // ---------- 자료집 자동 카드 ----------
  const TYPE_IN = { world: 'lore' };
  const TYPE_OUT = { lore: 'world', item: 'item', outfit: 'outfit', key_quote: 'key_quote', place: 'place', organization: 'organization', other: 'other' };
  const loreSig = (c) => sig(`${c?.type}|${c?.title}|${c?.body}`).slice(0, 4000);
  // 정리가 만든 뒤 사용자가 고치지 않은 카드만 정리가 다시 고칠 수 있다
  const loreEditable = (c) => Boolean(c?.auto && !c.prot && c.autoSig === loreSig(c));
  const loreWith = (lorebook, pending) => {
    const by = new Map(arr(lorebook).filter(Boolean).map((c, i) => [c.id || `#${i}`, c]));
    for (const c of arr(pending)) by.set(c.id, c);
    return [...by.values()];
  };
  // 정리 결과와 함께 온 자료집 카드를 방에 옮긴다
  function settleLore(room) {
    const rows = room?.rpMemory?.pendingLore;
    if (!Array.isArray(rows)) return false;
    delete room.rpMemory.pendingLore;
    room.lorebook = arr(room.lorebook);
    for (const c of rows) {
      const i = room.lorebook.findIndex((x) => x?.id === c.id);
      if (i < 0) room.lorebook.push({ ...c, packId: global.DearestLorePacks.autoPack(room).id });
      else if (loreEditable(room.lorebook[i])) { const { enabled, anchor, packId } = room.lorebook[i]; room.lorebook[i] = { ...c, enabled, anchor, ...(packId ? { packId } : {}) }; }
    }
    return rows.length > 0;
  }

  // ---------- 복선과 약속이 끝난 모양 ----------
  const DONE = { promise: '지킴', schedule: '치름', goal: '이룸', mystery: '풀림', danger: '지나감', foreshadow: '회수', other: '끝남' };
  const BROKEN = { promise: '깨짐', goal: '실패', danger: '현실이 됨' };
  const closeWord = (kind, type) => {
    const t = str(type);
    if (t === 'cancelled') return '취소';
    if (t === 'broken' && BROKEN[kind]) return BROKEN[kind];
    return t === 'done' || t === 'broken' ? DONE[kind] || '끝남' : t;
  };

  // ---------- 요청에 쓰는 번호표 ----------
  const keyOf = (x, i) => x?.id || `#${i}`;
  const activeCards = (mem) => arr(mem?.summaryCards).map((c, i) => ({ c, key: keyOf(c, i) })).filter(({ c }) => c && (c.title || c.summary));
  function peopleOf(mem, userName) {
    const rows = arr(mem?.actors).map((a, i) => ({ a, key: keyOf(a, i), name: str(a?.name), aliases: uniq(a?.aliases), isPlayer: Boolean(a?.isPlayer) || fold(a?.name) === fold(userName) })).filter((r) => r.name);
    const seen = new Set(rows.flatMap((r) => [r.name, ...r.aliases]).map(fold));
    const add = (name, isPlayer = false) => {
      const n = str(name);
      if (!n || n === '유저' || seen.has(fold(n))) return;
      seen.add(fold(n));
      rows.push({ a: null, key: '', name: n, aliases: [], isPlayer });
    };
    if (!rows.some((r) => r.isPlayer)) add(userName, true);
    for (const r of [...arr(mem?.relations), ...arr(mem?.speechRows)]) for (const n of [r?.from, r?.to]) add(n, fold(n) === fold(userName));
    for (const f of arr(mem?.facts)) {
      for (const [k] of KNOW) for (const row of arr(f?.[k])) add(whoIn(row));
      for (const c of arr(f?.concealments)) { add(c?.hider); add(c?.target); }
    }
    return rows;
  }
  function makeRefs(mem, { userName = '', lorebook = [] } = {}) {
    const sections = readSections(mem?.currentSituation);
    const raw = str(mem?.currentSituation);
    return {
      events: activeCards(mem).map((x) => x.key),
      bodies: null,
      state: sections.length ? sections.map((s) => s.title) : [],
      raw: !sections.length && raw ? raw : '',
      threads: arr(mem?.threadsList).map((t, i) => ({ t, key: keyOf(t, i) })).filter(({ t }) => t?.title && t.status !== 'closed').map((x) => x.key),
      timeline: arr(mem?.timelineList).map(keyOf),
      people: peopleOf(mem, userName).map(({ name, aliases, isPlayer, key }) => ({ name, aliases, isPlayer, key })),
      facts: arr(mem?.facts).map(keyOf),
      references: loreWith(lorebook, mem?.pendingLore).filter(loreEditable).map((c) => c.id),
    };
  }

  // ---------- 보낼 기존 기억 고르기 (원본 CrStudioMemorySafety.select) ----------
  const terms = (text, limit = 160) => {
    const out = new Set();
    for (const w of normal(text).match(/[\p{L}\p{N}]{2,}/gu) || []) {
      const t = /^[가-힣]{3,}$/.test(w) ? w.replace(/(?:에게서|으로부터|에게|에서|으로|이라고|라고|까지|부터|처럼|하고|이랑|은|는|이|가|을|를|의|에|와|과|도|로|만)$/, '') : w;
      if (t.length >= 2 && !/^\d+$/.test(t)) out.add(t);
      if (out.size >= limit) break;
    }
    return [...out];
  };
  function rank(rows, textOf, query, aliases) {
    const q = [...new Set([...aliases.filter((a) => a.length >= 2 && query.includes(a)), ...terms(query, 400)])].slice(0, 400);
    const docs = rows.map((r) => normal(textOf(r)));
    const df = q.map((t) => docs.reduce((n, d) => n + (d.includes(t) ? 1 : 0), 0));
    return rows
      .map((r, i) => ({ r, i, score: q.reduce((s, t, k) => s + (docs[i].includes(t) && !(rows.length >= 10 && df[k] >= rows.length * 0.3) ? Math.log(1 + rows.length / (1 + df[k])) : 0), 0) / Math.sqrt(1 + docs[i].length / 1000) }))
      .sort((a, b) => b.score - a.score || b.i - a.i);
  }
  function selectEvents(events, query, aliases, budget) {
    const size = (e) => JSON.stringify(e).length + 1;
    const picked = new Set();
    let used = 2;
    const add = (e, limit = budget) => {
      if (picked.has(e) || used + size(e) > limit) return;
      picked.add(e);
      used += size(e);
    };
    for (const e of events.slice(-3).reverse()) add(e, Math.max(budget, 0));
    const ranked = rank(events, (e) => `${e.title} ${e.summary}`, query, aliases);
    for (const x of ranked) if (x.score > 0) add(x.r);
    for (let i = events.length - 1; i >= 0; i--) add(events[i]);
    const index = [];
    let chars = 2;
    for (const { r } of ranked) {
      if (picked.has(r)) continue;
      const row = { ref: r.ref, date: r.date.display, title: r.title };
      const n = JSON.stringify(row).length + 1;
      if (chars + n > INDEX_BUDGET) continue;
      index.push(row);
      chars += n;
    }
    return { events: events.filter((e) => picked.has(e)), index, scope: { total_count: events.length, body_count: picked.size, indexed_count: index.length, index_complete: index.length === events.length - picked.size } };
  }
  function selectRows(rows, textOf, query, aliases, budget, keep = () => false) {
    if (JSON.stringify(rows).length <= budget) return rows;
    const picked = new Set();
    let used = 2;
    const add = (r) => {
      const n = JSON.stringify(r).length + 1;
      if (picked.has(r) || used + n > budget) return;
      picked.add(r);
      used += n;
    };
    rows.filter(keep).forEach(add);
    rows.slice(-10).forEach(add);
    rank(rows, textOf, query, aliases).forEach((x) => add(x.r));
    return rows.filter((r) => picked.has(r));
  }

  const turnText = (rows) => rows.map((t, i) => `[완료 RP ${i + 1}][USER]\n${t.user}\n\n[ASSISTANT]\n${t.reply}`).join('\n\n');
  function continuity(rows) {
    const out = [];
    for (const r of arr(rows).slice(-2).reverse()) {
      if (turnText([r, ...out]).length > 12000) break;
      out.unshift(r);
    }
    return out.length ? turnText(out) : arr(rows).length ? turnText(rows.slice(-1)).slice(-12000) : '';
  }

  const DATE_SHAPE = '{"kind":"exact|month_day|year|era|custom|unknown","display":""}';
  const EVENT_SHAPE = `{"ref":"","date":${DATE_SHAPE},"title":"","summary":"","keywords":[]}`;
  const MEMORY_SHAPE = (delta) => `"memory":{"events":{"updates":[${EVENT_SHAPE}],"additions":[${EVENT_SHAPE}],"invalidated":[{"ref":"","evidence":""}]},"state":${
    delta
      ? '{"base_token":"","updates":[{"ref":"","edits":[{"before":"","after":"","evidence":""}]}],"additions":[{"ref":"","title":"","body":"","evidence":""}],"retired":[{"ref":"","evidence":""}]}'
      : '{"sections":[{"ref":"","title":"","body":""}],"retired":[{"ref":"","evidence":""}]}'
  },"references":{"upsert":[{"ref":"","type":"world|item|outfit|key_quote|place|organization|other","title":"","aliases":[],"keywords":[],"content":""}]},"threads":{"upsert":[{"ref":"","kind":"promise|schedule|goal|mystery|danger|foreshadow|other","title":"","detail":"","who":[],"due":"","date":${DATE_SHAPE},"evidence":""}],"close":[{"ref":"","title":"","type":"done|broken|cancelled","how":"","date":${DATE_SHAPE},"evidence":""}]},"timeline":{"upsert":[{"ref":"","when":"","title":"","line":"","names":[],"round":""}],"drop":[]}}`;
  const OBSERVE_SHAPE = '"observe":{"people_upsert":[{"ref":"","name":"","aliases":[],"isPlayer":false,"identity":"","evidence":""}],"facts_upsert":[{"ref":"","title":"","content":"","keywords":[],"knows":[],"doesNotKnow":[],"suspects":[],"denies":[],"misbelieves":[{"who":"","believes":""}],"knowsPart":[{"who":"","part":""}],"forgot":[],"heardOnly":[],"evidence":""}],"speech_upsert":[{"speaker_ref":"","target_ref":"","address":"","register":"formal|casual|mixed|unknown","note":"","evidence":""}],"concealment_changes":[{"holder_ref":"","target_ref":"","fact_ref":"","active":true,"scope":"","evidence":""}],"relationship_upsert":[{"speaker_ref":"","target_ref":"","current":"","milestone":"","unresolved":"","unresolved_action":"keep|replace|clear","evidence":""}]}';

  const AGE_RULE = `
[나이·생일]
- 나이가 나오면 identity에 "만"까지 포함해 적힌 그대로 쓰고 한국식 나이로 바꾸지 않는다. 생일이 나오면 "2023년 5월 3일생"처럼 연도까지 identity에 쓰고, 생일이 적힌 인물은 나이를 따로 쓰지 않는다.
- 나이나 이름이 서로 다르면 USER가 쓴 글이 맞고, 거기에 없으면 기존 identity가 맞다. 기존 identity에 적힌 이름·가족·나이·생일·외모는 빠뜨리지 않는다.
- 기존 facts의 content에 이름이나 나이가 틀리게 적혀 있으면 같은 ref로 바로잡은 content를 쓴다.
`;
  const MEMO_RULE = `
[예전 인지 메모]
- observe.relationships의 knows_memo·unaware_memo는 예전 방식으로 적어 둔 메모다. 이번 RP와 관련 있는 내용은 facts_upsert로 옮기고, 메모 전체를 옮겼거나 더는 맞지 않으면 그 방향의 relationship_upsert 행에 "memo_moved":true를 더한다.
`;
  const BIRTH_RULE = `
[생일 찾기 — births]
- 입력 끝의 [태어난 날을 알 수 있는 지난 기록]을 보고, 이 이야기의 인물이 태어난 날이 분명하면 최상위 births에 {"name":"인물 이름","date":"2023년 5월 3일"}로 쓴다. 장면에 이름이 없어도 기존 기록으로 누구인지 분명하면 그 이름을 쓰고, 이름이 없는 아이는 "쌍둥이"처럼 기록에서 부르는 말을 쓴다. 날짜는 그 기록에 적힌 것만 쓴다. 태어난 일을 나중에 떠올리는 장면, 예정일, 상상, 생일 잔치의 날짜는 태어난 날이 아니다. 분명하지 않으면 births=[]로 둔다.
`;
  const EN_RULE = `
[영문 전송용 글 — en]
- memory.events의 updates·additions, observe.facts_upsert, observe.relationship_upsert의 각 행에 "en"을 더한다. 각각 summary, content, current를 관사와 군더더기 없이 압축한 영문이다. 인물·장소·물건의 이름, 호칭과 말투, 따옴표 대사, 숫자와 날짜는 번역하지 않고 원문 그대로 둔다.
`;

  // mem: 기존 기억, rows: 정리할 대화 [{user, reply}], before: 그 앞의 대화
  function buildRequest({ mem, scope = 'all', rows, before = [], fixed = '', lorebook = [], userName = '', births = null, delta = false, enPack = false, lean = false, segment = false, areas = null, isAge = () => false }) {
    const memory = scope !== 'observe';
    const observe = scope !== 'memory';
    const G = GD.organizer();
    // 처음부터 정리를 한 영역만 할 때는 원본의 영역 전용 지침을 쓴다
    const bundle = segment && scope !== 'all' ? (memory ? 'apiBundleMemory' : 'apiBundlePeople') : '';
    if (bundle === 'apiBundleMemory') areas = GD.areasOf({ memoryReferences: false });
    const am = memory && areas && !areas.memory.allOn ? areas.memory : null;
    const ao = observe && areas && !areas.observe.allOn ? areas.observe : null;
    const refs = makeRefs(mem, { userName, lorebook });
    const rpText = turnText(rows);
    const query = normal(rpText);
    const people = peopleOf(mem, userName);
    const aliases = [...people.flatMap((p) => [p.name, ...p.aliases]), ...arr(lorebook).flatMap((c) => [c?.title, ...arr(c?.keywords)])].map(normal).filter((x) => x.length >= 2);
    const listBudget = lean ? LIST_BUDGET_LEAN : LIST_BUDGET;
    const data = {};
    refs.off = GD.AREAS.filter(([b, k]) => (b === 'memory' ? am : ao)?.[k] === false);
    delta = delta && memory && refs.state.length > 0 && am?.state !== false && GD.deltaReady();
    const concealments = arr(mem.facts).flatMap((f, i) => arr(f?.concealments).filter((c) => c && c.active !== false).map((c) => ({ c, f, i })));
    const personRef = (name) => {
      const k = fold(name);
      let i = refs.people.findIndex((p) => fold(p.name) === k);
      if (i < 0) i = refs.people.findIndex((p) => p.aliases.some((a) => fold(a) === k));
      if (i < 0 && str(name) === '유저') i = refs.people.findIndex((p) => p.isPlayer);
      return i < 0 ? undefined : `person_${i}`;
    };

    if (memory) {
      const sections = readSections(mem.currentSituation);
      const events = activeCards(mem).map(({ c }, i) => {
        const h = cardDate(c);
        return { ref: `event_${i}`, date: { kind: h.date ? 'custom' : 'unknown', display: h.date || UNKNOWN }, title: h.title, summary: str(c.summary), ...(locked(c) ? { manual: true } : {}) };
      });
      const picked = selectEvents(events, query, aliases, lean ? EVENT_BUDGET_LEAN : EVENT_BUDGET);
      refs.bodies = picked.events.map((e) => e.ref);
      const openThreads = arr(mem.threadsList).filter((t) => t?.title && t.status !== 'closed');
      const tl = arr(mem.timelineList);
      const lore = loreWith(lorebook, mem.pendingLore);
      const references = lore.filter(loreEditable).map((c, i) => ({ ref: `ref_${i}`, type: TYPE_OUT[c.type] || 'other', title: c.title, aliases: arr(c.aliases), keywords: arr(c.keywords), content: c.body }));
      const sentRefs = selectRows(references, (r) => `${r.title} ${r.keywords.join(' ')} ${r.content}`, query, aliases, Math.min(30000, listBudget));
      data.memory = {
        state: sections.length ? sections.map((s, i) => ({ ref: `state_${i}`, title: s.title, body: s.body })) : refs.raw ? [{ ref: 'state_raw', title: '기존 현재 상황', body: refs.raw }] : [],
        events: picked.events,
        event_index: picked.index,
        event_scope: picked.scope,
        references: sentRefs,
        ...(sentRefs.length < references.length ? { reference_index: references.filter((r) => !sentRefs.includes(r)).map(({ ref, type, title }) => ({ ref, type, title })) } : {}),
        threads: openThreads.map((t, i) => ({ ref: `thread_${i}`, kind: t.kind, title: t.title, detail: t.detail || '', who: arr(t.who), due: t.due || '', date: { kind: t.openedDate ? 'custom' : 'unknown', display: t.openedDate || UNKNOWN }, manual: locked(t) })),
        thread_closed_index: arr(mem.threadsList).filter((t) => t?.status === 'closed').slice(-20).reverse().map((t) => ({ title: t.title, kind: t.kind, type: t.closedType || '' })),
        timeline: tl.map((c, i) => ({ ref: `card_${i}`, when: c?.when || UNKNOWN, title: c?.title || '', line: c?.line || '', names: arr(c?.names), round: c?.round || '', manual: locked(c) })).filter((c, i) => i >= tl.length - 40 || c.manual),
        ...(observe ? {} : { concealments: concealments.map(({ c, f }) => ({ fact_title: f.title || '', fact_content: f.statement, holder: c.hider, target: c.target, scope: c.scope || c.strategy || '' })) }),
      };
      if (delta) data.state_delta_base_token = refs.token = newId('state');
    }
    if (observe) {
      refs.correct = arr(mem.facts).map((f, i) => (isAge(f?.statement) ? keyOf(f, i) : null)).filter(Boolean);
      const facts = arr(mem.facts).map((f, i) => ({
        ref: `fact_${i}`,
        title: f?.title || '',
        content: f?.statement || '',
        manual: Boolean(f?.userEdited),
        ...Object.fromEntries(KNOW.map(([k]) => [k, arr(f?.[k]).map((row) => (NOTE[k] ? { who: personRef(whoIn(row)), [NOTE[k]]: row?.[NOTE[k]] || '' } : personRef(whoIn(row)))).filter((x) => (NOTE[k] ? x.who : x))]).filter(([, v]) => v.length)),
      }));
      const sentFacts = selectRows(facts, (f) => `${f.title} ${f.content}`, query, aliases, listBudget, (f) => isAge(f.content));
      data.observe = {
        relationships: selectRows(arr(mem.relations).filter((r) => r && (r.from || r.to)).map((r) => ({ speaker_ref: personRef(r.from), target_ref: personRef(r.to), speaker: r.from, target: r.to, current: r.relation || '', trajectory: r.trajectory || '', unresolved: r.unresolved || '', manual: Boolean(r.userEdited), ...(r.knows ? { knows_memo: r.knows } : {}), ...(r.secrets ? { unaware_memo: r.secrets } : {}) })), (r) => `${r.speaker} ${r.target} ${r.current}`, query, aliases, listBudget),
        people: people.map((p, i) => ({ ref: `person_${i}`, name: p.name, aliases: p.aliases, isPlayer: p.isPlayer, ...(p.a?.role ? { identity: p.a.role } : {}), ...(p.a?.profile ? { memo: p.a.profile } : {}), ...(global.DearestRphCog.identityLocked(p.a) ? { identity_fixed: true } : {}) })),
        facts: sentFacts,
        ...(sentFacts.length < facts.length ? { fact_index: facts.filter((f) => !sentFacts.includes(f)).map((f) => f.title || f.content.slice(0, 40)).slice(0, 200) } : {}),
        speech: arr(mem.speechRows).filter((s) => s?.from).map((s) => ({ speaker_ref: personRef(s.from), target_ref: personRef(s.to), speaker: s.from, target: s.to, address: s.address || '', register: regCode(s.reg), note: s.note || '', manual: locked(s) })),
        concealments: concealments.map(({ c, i }) => ({ holder_ref: personRef(c.hider), target_ref: personRef(c.target), fact_ref: `fact_${i}`, active: true, scope: c.scope || c.strategy || '' })),
      };
      refs.pairs = data.observe.relationships.map((r) => `${fold(r.speaker)}>${fold(r.target)}`);
    }
    const EXTRA = { events: ['event_index', 'event_scope'], references: ['reference_index'], threads: ['thread_closed_index'], facts: ['fact_index'] };
    for (const [b, k] of refs.off) for (const x of [k, ...(EXTRA[k] || [])]) delete data[b][x];
    const back = continuity(before);
    if (back) data.continuityReference = { [memory ? 'memory' : 'observe']: back };
    data.fixed = fixed;
    if (memory && am?.references !== false) {
      const readOnly = loreWith(lorebook, mem.pendingLore).filter((c) => !loreEditable(c) && (c.title || c.body)).map((c) => ({ title: c.title || '', type: c.type || 'other', content: str(c.body) }));
      const sent = selectRows(readOnly, (c) => `${c.title} ${c.content}`, query, aliases, Math.min(20000, listBudget));
      data.readOnlyPacks = readOnly.length ? [{ name: '자료집', entries: readOnly.map((c) => (sent.includes(c) ? c : { title: c.title, type: c.type })) }] : [];
    }
    data.rp = memory && observe ? { shared: rpText } : memory ? { memory: rpText } : { observe: rpText };

    // ---------- 지침 ----------
    const names = [
      memory ? '기존 날짜별 사건=memory.events(본문)·memory.event_index(목록), 기존 현재 상황=memory.state, 기존 자료=memory.references, 기존 연표=memory.timeline' : '',
      observe ? '기존 인물=observe.people, 기존 인지=observe.facts, 현재 호칭·말투=observe.speech, 관계=observe.relationships, 현재 은폐 관계=observe.concealments' : '',
      '사용자 관리 설정=fixed/readOnlyPacks',
    ].filter(Boolean).join(', ');
    const scopeName = scope === 'memory' ? '기억만 정리' : scope === 'observe' ? '인물만 정리' : '기억과 인물 전체 정리';
    let memoryGuide = bundle ? `\n${GD.text(bundle).trim()}\n` : am ? GD.memoryGuide(G.memory, am) : G.memory;
    const observeGuide = bundle ? `\n${GD.text(bundle).trim()}\n` : ao ? GD.observeGuide(G.observe, ao) : G.observe;
    let stateRule = 'memory.state는 변화가 없어도 기존 전체 sections를 보존하고 retired=[]로 둔다. ';
    if (delta) {
      const swap = [
        ['2. 그 사건 판정과 동일한', '2. 같은 원문 사실 기준으로 하위 작업 B의 현재 상황 변경분을 판정한다. 형식은 뒤의 [현재 상황 변경분 출력 계약]을 따른다.'],
        ['- state는 하위 작업 B의 적용 후 전체', '- state는 하위 작업 B의 현재 상황 변경분 객체다.'],
      ];
      const drop = ['6. events에 변화가 없어도', '- 유지·갱신은 기존 ref 그대로 sections', '- 모든 기존 지속 상태가 실제로 끝난 경우 sections=[]', '- sections는 증분 조각이 아니라', '- 내용이 바뀌지 않은 기존 섹션은 가능한 한 기존 body', '- 새 지속 상태도 없고 기존 상태도 없으면 sections=[]'];
      memoryGuide = memoryGuide.split('\n').map((l) => swap.find(([p]) => l.startsWith(p))?.[1] ?? l).filter((l) => !drop.some((p) => l.startsWith(p))).join('\n');
      stateRule = 'memory.state는 별도 변경분 계약을 따른다. ';
    }
    const top = ['"schema_version":"1"', memory ? MEMORY_SHAPE(delta) : '', observe ? OBSERVE_SHAPE : '', births && observe ? '"births":[{"name":"","date":""}]' : ''].filter(Boolean).join(',');
    const system = [
      `JSON만 정확히 출력하는 롤플레잉 장기기억 자동 편집 엔진입니다. 이번 요청은 [${scopeName}]입니다.\n\n[입력 이름 대응]\n${names}다.\n신규 완료 RP=rp.${memory && observe ? 'shared' : memory ? 'memory' : 'observe'}.${observe ? '\n입력의 ref·speaker_ref·target_ref·holder_ref·fact_ref는 답에 그대로 쓰며, speaker_ref·target_ref가 없는 행(인물 특정 불가)은 추측하지 말고 이번 답에서 뺀다.' : ''}\n`,
      G.common,
      memory ? memoryGuide + (am?.threads === false ? '' : G.threads) + (am?.timeline === false ? '' : G.timeline) : '',
      observe ? observeGuide + (bundle || ao?.speech === false ? '' : G.speech) + (bundle || ao?.relationships === false ? '' : G.relationships) + G.people + AGE_RULE : '',
      observe && arr(data.observe.relationships).some((r) => r.knows_memo || r.unaware_memo) ? MEMO_RULE : '',
      memory || bundle ? G.date : '',
      segment ? '\n[구간 전체 재정리]\n기존 기억은 앞 구간까지의 누적 결과다. 이번 구간을 이어 읽고 구간 끝을 임시 최신 시점으로 정리한다. 앞 구간의 사건·인지·호칭·은폐를 침묵만으로 제거하지 않는다. 현재 구간 밖의 원문이나 다음 구간을 추측하지 않는다.\n' : '',
      bundle ? `\n[묶음 구간 계약]\n이 작업은 ${memory ? '기억' : '인물'} 전용이다. 구간을 과거부터 순서대로 처리한다. 입력의 기존 항목은 앞 구간까지의 임시 결과이며 이번 구간 끝을 최신 시점으로 갱신한다. 기존 항목을 미언급만으로 지우지 않는다. 이전 결과 전체를 다시 출력하지 말고 요청 스키마가 정한 변경분을 출력한다. JSON이 길어도 임의로 항목을 생략하지 않는다. 기존 항목은 입력의 ref를 그대로 쓴다. ${memory ? '출력 memory에는 events·state·threads·timeline만 둔다. 현재 상황 sections만 적용 후 전체 목록을 반환한다. 새 항목 ref는 사건 NEW_EVENT_*, 상태 NEW_STATE_*, 복선 · 약속 NEW_THREAD_*, 연표 NEW_CARD_*를 쓴다.' : '새 항목 ref는 인물 NEW_PERSON_*, 인지 NEW_FACT_*를 쓴다.'}\n` : '',
      `\n[통합 출력 계약]\n최상위에는 schema_version="1"과 ${[memory && 'memory', observe && 'observe', births && observe && 'births'].filter(Boolean).join(', ')}만 둔다. ${memory ? 'memory 안에 events/state/threads/references/timeline를 둔다. ' : ''}${observe ? 'observe 안에 people_upsert/facts_upsert/speech_upsert/concealment_changes/relationship_upsert를 둔다. ' : ''}요청하지 않은 묶음은 출력하지 않는다. REF는 입력값 그대로 사용한다. ${memory ? `manual=true 사건과 자료 팩의 수동·보호 카드는 읽기 전용이다. ${stateRule}` : ''}${observe ? 'observe의 변경 없는 배열은 []다. ' : ''}출력 스키마의 설명을 결과 데이터로 복사하지 않는다.\n`,
      memory && data.memory.timeline && arr(mem.timelineList).length > data.memory.timeline.length ? `\n[연표 일부 전송]\nmemory.timeline에는 최근 카드와 수동 카드만 보냈다(전체 ${arr(mem.timelineList).length}장 중 ${data.memory.timeline.length}장). 빠진 옛 카드는 프로그램이 그대로 보존한다. 이번 RP와 이번 답의 events에서 생긴 새 전환점만 더하고, 옛 사건을 새 카드로 다시 만들지 않는다.\n` : '',
      data.memory?.reference_index ? '\n[기존 자료 목차]\nmemory.references는 저장된 자료 중 이번에 본문을 보낸 일부다. 빠진 자료는 프로그램이 보존한다. references.upsert의 기존 ref는 본문을 보낸 자료만 쓰고, 목록의 자료와 같은 대상의 새 자료도 만들지 않는다.\n' : '',
      data.observe?.fact_index ? '\n[기존 인지 목차]\nobserve.facts는 저장된 인지 중 이번에 본문을 보낸 일부다. 빠진 인지는 프로그램이 보존한다. fact_index에 있는 제목과 같은 내용의 새 fact를 만들지 않는다.\n' : '',
      births && observe ? BIRTH_RULE : '',
      enPack ? EN_RULE : '',
      delta ? G.stateDelta : '',
      refs.off.length ? GD.areaBlock(am, ao) : '',
      `\n[출력 형식]\n코드블록이나 해설 없이 아래 모양의 JSON 하나만 쓴다.\n{${top}}\n`,
    ].filter(Boolean).join('');
    const user = `${JSON.stringify(data)}${births && observe ? `\n\n[태어난 날을 알 수 있는 지난 기록]\n${births.text}` : ''}`;
    refs.userText = normal(rows.map((t) => t.user).join('\n'));
    return { system, user, refs };
  }

  // ---------- 답을 기억에 반영 ----------
  const REBUILT = /^rph-(?:relationship-)?rebuild/;
  const isReply = (p) => Boolean(p && typeof p === 'object' && (p.memory || p.observe || p.events || p.state || p.people_upsert || p.facts_upsert || p.relationship_upsert || p.speech_upsert || p.stateSections || REBUILT.test(str(p.format))));

  // 전체 재정리 답(rph-rebuild)을 증분 답과 같은 모양으로 바꾼다
  function fromRebuild(p) {
    const number = (rows, tag) => arr(rows).filter((r) => r && typeof r === 'object').map((r, i) => ({ ...r, ref: `${tag}_${i + 1}` }));
    const facts = number(p.facts, 'NEW_FACT');
    return {
      memory: {
        events: { additions: number(p.events, 'NEW_EVENT') },
        state: { sections: number(p.stateSections, 'NEW_STATE'), retired: [] },
        references: { upsert: number(p.references, 'NEW_REF') },
        threads: { upsert: number(p.threads, 'NEW_THREAD').map((t) => ({ ...t, date: t.opened?.date, ended: t.status === 'closed' ? t.closed || {} : null })) },
        timeline: { upsert: number(p.timeline, 'NEW_CARD') },
      },
      observe: {
        people_upsert: number(p.people, 'NEW_PERSON'),
        facts_upsert: facts,
        speech_upsert: arr(p.speech).map((s) => ({ ...s, speaker_ref: s?.speaker, target_ref: s?.target })),
        concealment_changes: arr(p.concealments).map((c) => ({ ...c, holder_ref: c?.holder, target_ref: c?.target, fact_ref: facts.find((f) => fold(f.title) === fold(c?.fact_title))?.ref || c?.fact_title })),
        relationship_upsert: arr(p.relationships).map((r) => ({ ...r, speaker_ref: r?.speaker, target_ref: r?.target, milestone: r?.trajectory || r?.milestone, unresolved_action: r?.unresolved ? 'replace' : 'keep' })),
      },
    };
  }
  function normalizeReply(p) {
    if (p.stateSections || REBUILT.test(str(p.format))) return { ...p, ...fromRebuild(p) };
    const memory = p.memory || (p.events || p.state || p.references || p.timeline?.upsert || p.threads?.upsert || p.threads?.close ? p : null);
    const observe = p.observe || (p.people_upsert || p.facts_upsert || p.relationship_upsert || p.speech_upsert ? p : null);
    return { ...p, memory, observe };
  }

  // 답에 기억 쪽과 인물 쪽이 들어 있는지. 바뀐 것이 없다는 빈 목록은 들어 있는 것으로 본다
  const partsOf = (p) => {
    const r = normalizeReply(p);
    const some = (x, keys) => Boolean(x && typeof x === 'object' && keys.some((k) => x[k] && typeof x[k] === 'object'));
    return { memory: some(r.memory, ['events', 'state', 'threads', 'references', 'timeline']), observe: some(r.observe, ['people_upsert', 'facts_upsert', 'speech_upsert', 'concealment_changes', 'relationship_upsert']) };
  };

  const num = (ref, name) => {
    const m = str(ref).match(new RegExp(`^${name}[\\s_-]*(\\d+)$`, 'i'));
    return m ? Number(m[1]) : -1;
  };
  const isNew = (ref) => /^NEW[\s_-]/i.test(str(ref));
  const dateText = (d) => {
    const t = flat(typeof d === 'string' ? d : d?.display);
    return t === UNKNOWN ? '' : t;
  };

  function applyMemory(m, prev, { refs, turn = 0, from = 0, cutoff = '', lorebook = [], held = [], saveEn = () => {} }) {
    const lockedText = prev.userLockedFields || {};
    const out = {};

    // 사건
    const cards = arr(prev.summaryCards).map((c) => ({ ...c }));
    const cardAt = (ref) => {
      const key = refs.events[num(ref, '(?:event|ev|사건)')];
      return key === undefined ? -1 : cards.findIndex((c, i) => keyOf(c, i) === key);
    };
    const gone = new Set();
    for (const row of arr(m.events?.updates)) {
      const ref = str(row?.ref);
      const i = cardAt(ref);
      const summary = str(row?.summary);
      if (i < 0 || !summary || locked(cards[i]) || (refs.bodies && !refs.bodies.includes(ref))) continue;
      const title = heading(row.date, row.title || cardDate(cards[i]).title);
      if (title === cards[i].title && summary === cards[i].summary) continue;
      saveEn(summary, row.en);
      cards[i] = { ...cards[i], title, summary, sourceTurnEnd: turn || cards[i].sourceTurnEnd || 0, updatedAt: Date.now() };
    }
    for (const row of arr(m.events?.invalidated)) {
      const i = cardAt(row?.ref);
      const proof = normal(row?.evidence);
      // 사건을 없던 일로 하는 것은 사용자가 직접 바로잡은 글이 있을 때만 받는다
      if (i >= 0 && !locked(cards[i]) && proof.length >= 2 && refs.userText?.includes(proof)) gone.add(cards[i]);
    }
    for (const row of arr(m.events?.additions)) {
      const summary = str(row?.summary);
      if (!summary || !str(row?.title)) continue;
      const title = heading(row.date, row.title);
      const mark = sig(summary).slice(0, 60);
      if (cards.some((c) => c.summary && sig(c.summary).slice(0, 60) === mark)) continue;
      saveEn(summary, row.en);
      // 같은 구간을 다시 정리한 경우에는 앞서 만든 것을 새 글로 바꾼다
      const again = cards.find((c) => !locked(c) && fold(c.title) === fold(title) && Number(c.sourceTurnStart) > from);
      if (again) {
        Object.assign(again, { summary, sourceTurnEnd: turn, updatedAt: Date.now() });
        continue;
      }
      cards.push({ id: newId('ltm'), title, summary, enabled: true, pinned: false, userEdited: false, sourceTurnStart: Math.max(1, from + 1), sourceTurnEnd: turn, updatedAt: Date.now() });
    }
    out.summaryCards = cards.filter((c) => !gone.has(c));

    // 현재 상황
    if (!lockedText.currentSituation && m.state && typeof m.state === 'object') {
      const old = readSections(prev.currentSituation);
      const was = old.length ? old.map((s, i) => ({ ...s, ref: `state_${i}` })) : str(prev.currentSituation) ? [{ ref: 'state_raw', title: '기존 현재 상황', body: str(prev.currentSituation) }] : [];
      const find = (ref) => (/^state[\s_-]*raw$/i.test(str(ref)) ? was.find((s) => s.ref === 'state_raw') : was.find((s) => s.title === refs.state[num(ref, 'state')]));
      const retire = new Set(arr(m.state.retired).filter((r) => str(r?.evidence)).map((r) => find(r?.ref)).filter(Boolean));
      const next = new Map();
      const added = [];
      for (const s of arr(m.state.sections).concat(arr(m.state.additions))) {
        const title = flat(s?.title);
        const body = str(s?.body);
        if (!title || !body) continue;
        const hit = find(s.ref) || was.find((x) => fold(x.title) === fold(title));
        if (hit) {
          retire.delete(hit);
          next.set(hit, { title, body });
        } else if (isNew(s.ref) || !str(s.ref)) added.push({ title, body });
      }
      for (const u of arr(m.state.updates)) {
        const hit = find(u?.ref);
        if (!hit || retire.has(hit)) continue;
        let body = hit.body;
        for (const e of arr(u.edits)) {
          const a = String(e?.before ?? '');
          const b = String(e?.after ?? '');
          if (!a) { if (b.trim() && !body.includes(b.trim())) body += `\n${b.trim()}`; }
          else if (body.split(a).length === 2) body = body.split(a).join(b);
        }
        if (body.trim() && body !== hit.body) next.set(hit, { title: hit.title, body: body.trim() });
      }
      // 디어리스트가 두세 줄로 줄여 적었던 글은 새 상태표가 만들어지면 자리를 내준다
      if (was[0]?.ref === 'state_raw' && !next.has(was[0]) && added.length >= 2 && was[0].body.length < 600) retire.add(was[0]);
      const kept = was.filter((s) => !retire.has(s)).map((s) => next.get(s) || { title: s.title, body: s.body });
      const list = [...kept, ...added.filter((s, i) => !kept.some((k) => fold(k.title) === fold(s.title)) && added.findIndex((x) => fold(x.title) === fold(s.title)) === i)];
      if (next.size || added.length || retire.size) {
        const only = list.length === 1 && was[0]?.ref === 'state_raw' && !added.length && list[0].title === '기존 현재 상황';
        out.currentSituation = only ? list[0].body : writeSections(list);
        const titles = new Set(list.map((s) => s.title));
        out.stateClosed = uniq([...arr(prev.stateClosed), ...was.map((s) => s.title)], 200).filter((t) => !titles.has(t)).slice(-30);
      }
    }

    // 복선과 약속
    if (!lockedText.foreshadowing && m.threads && typeof m.threads === 'object') {
      const KIND = global.DearestRpHelper.THREAD_KIND_LABEL;
      const list = arr(prev.threadsList).map((t) => ({ ...t }));
      const at = (ref) => {
        const key = refs.threads[num(ref, 'thread')];
        return key === undefined ? null : list.find((t, i) => keyOf(t, i) === key) || null;
      };
      const kindOf = (k, d = 'other') => (KIND[str(k)] ? str(k) : Object.keys(KIND).find((x) => KIND[x] === str(k)) || d);
      const close = (t, row) => {
        const word = closeWord(t.kind, str(row?.type) || 'done');
        Object.assign(t, { status: 'closed', closedType: word, closed: { type: word, how: str(row?.how), date: dateText(row?.date) }, updatedTurn: turn });
      };
      const both = new Set(arr(m.threads.close).map((r) => str(r?.ref)).filter(isNew));
      for (const row of arr(m.threads.upsert)) {
        const title = flat(row?.title);
        const t = at(row?.ref);
        if (t && t.status !== 'closed') {
          if (locked(t)) continue;
          const who = uniq(row.who);
          Object.assign(t, { kind: kindOf(row.kind, t.kind), title: title || t.title, detail: str(row.detail) || t.detail, who: who.length ? who : t.who, due: flat(row.due) || t.due, updatedTurn: turn });
        } else if (title && !both.has(str(row?.ref))) {
          const same = list.find((x) => fold(x.title) === fold(title) && (x.status !== 'closed' || x.autoClosed));
          const body = { kind: kindOf(row.kind), title, detail: str(row.detail), who: uniq(row.who), due: flat(row.due), openedDate: dateText(row.date), updatedTurn: turn };
          if (same && locked(same)) continue;
          const made = same ? Object.assign(same, body, { status: 'open', closedType: '', autoClosed: false }) : { id: newId('th'), ...body, status: 'open', closedType: '', enabled: true, pinned: false, userEdited: false };
          if (!same) list.push(made);
          if (row.ended) close(made, row.ended);
        }
      }
      for (const row of arr(m.threads.close)) {
        const t = at(row?.ref);
        if (t && t.status !== 'closed' && !locked(t) && str(row.how)) close(t, row);
      }
      out.threadsList = list;
      out.foreshadowing = global.DearestRpHelper.formatThreadsToText(list, { includeClosed: false });
    }

    // 연표
    if (!lockedText.timeline && m.timeline && typeof m.timeline === 'object') {
      const list = arr(prev.timelineList).map((c) => ({ ...c }));
      const at = (ref) => {
        const key = refs.timeline[num(ref, 'card')];
        return key === undefined ? -1 : list.findIndex((c, i) => keyOf(c, i) === key);
      };
      const drop = new Set(arr(m.timeline.drop).map((r) => list[at(r?.ref ?? r)]).filter((c) => c && !locked(c)));
      const round = str(list[list.length - 1]?.round);
      for (const row of arr(m.timeline.upsert)) {
        const title = flat(row?.title).slice(0, 60);
        if (!title) continue;
        const body = { when: flat(row.when) || UNKNOWN, title, line: flat(row.line).slice(0, 200), names: uniq(row.names, 12), updatedTurn: turn };
        const i = at(row.ref);
        if (i >= 0) {
          if (!locked(list[i])) list[i] = { ...list[i], ...body, when: flat(row.when) || list[i].when, line: body.line || list[i].line, names: body.names.length ? body.names : arr(list[i].names) };
        } else if (!list.some((c) => fold(c.title) === fold(title) && fold(c.when || UNKNOWN) === fold(body.when))) {
          list.push({ id: newId('tl'), round: flat(row.round) || round, ...body, enabled: true, pinned: false, userEdited: false });
        }
      }
      out.timelineList = list.filter((c) => !drop.has(c));
      out.timeline = global.DearestRpHelper.formatTimelineToText(out.timelineList);
    }

    // 자료집
    const lore = loreWith(lorebook, prev.pendingLore);
    const pending = new Map(arr(prev.pendingLore).map((c) => [c.id, c]));
    for (const row of arr(m.references?.upsert)) {
      const title = flat(row?.title);
      const body = str(row?.content);
      if (!title || !body) continue;
      const type = TYPE_IN[row.type] || (TYPE_OUT[row.type] ? row.type : 'other');
      const same = lore.find((c) => c.id && c.id === refs.references[num(row.ref, 'ref')]) || [...lore, ...pending.values()].find((c) => fold(c.title) === fold(title) && ((c.type || 'lore') === type || !loreEditable(c)));
      // 보호한 카드는 고치지 않고 제안만 남긴다
      if (same && !loreEditable(same)) {
        const hits = lore.filter((c) => !loreEditable(c) && (c === same || fold(c.title) === fold(title)));
        held.push({ id: `lh-${uuid()}`, kind: 'lore-protected', reason: same.id && same.id === refs.references[num(row.ref, 'ref')] ? 'protected-id' : 'protected-title', at: Date.now(), sourceMessageId: cutoff, target: { protectedIds: hits.map((c) => str(c.id)), protectedTitle: str(same.title) || title }, proposal: { ref: str(row.ref) || 'NEW_REF_1', type, title, aliases: uniq(row.aliases, 30), keywords: uniq(row.keywords), full: body, compact: str(row.compact) || body, micro: str(row.micro) || body, anchor: row.anchor === true } });
        continue;
      }
      const names = uniq([title, ...arr(row.aliases), ...arr(row.keywords)]).filter((k) => k.length >= 2);
      const card = { anchor: false, enabled: true, ...(same || { id: newId('lore') }), title, type, aliases: uniq(row.aliases, 30), keywords: names, body, auto: true };
      // 내용이 바뀌면 예전 내용으로 만든 요약과 한 줄은 맞지 않는다
      if (same && same.body !== body) { delete card.compact; delete card.micro; delete card.quote; }
      card.updatedAt = Date.now();
      card.autoSig = loreSig(card);
      pending.set(card.id, card);
    }
    if (pending.size) out.pendingLore = [...pending.values()];
    return out;
  }

  const bodyKey = (v) => str(v).normalize('NFKC').replace(/\s+/g, ' ').replace(/[.。]+$/u, '');
  function applyObserve(o, prev, { refs, turn = 0, cutoff = '', bundle = 'unified', held, keepDetail, birthOf, saveEn = () => {} }) {
    const C = global.DearestRphCog;
    const actors = arr(prev.actors).map((a) => ({ ...a }));
    const facts = arr(prev.facts).map((f) => ({ ...f }));
    const speechRows = arr(prev.speechRows).map((s) => ({ ...s }));
    const relations = arr(prev.relations).map((r) => ({ ...r }));
    const fresh = new Map();
    const actorOf = (name) => actors.find((a) => fold(a.name) === fold(name)) || actors.find((a) => arr(a.aliases).some((x) => fold(x) === fold(name)));
    const player = refs.people.find((p) => p.isPlayer);

    for (const row of arr(o.people_upsert)) {
      const given = flat(row?.name);
      const known = refs.people[num(row?.ref, 'person')];
      const name = known?.name || given;
      if (!name) continue;
      const hit = actorOf(name) || (!known && actorOf(given));
      if (!known) fresh.set(str(row.ref).toUpperCase(), hit?.name || name);
      if (known?.isPlayer || (!hit && player && fold(player.name) === fold(name))) continue;
      const identity = flat(row.identity);
      const aliases = uniq([...arr(row.aliases), given]).filter((a) => fold(a) !== fold(name));
      if (!hit) {
        actors.push({ id: newId('act'), name, aliases, role: identity, profile: '', isPlayer: row.isPlayer === true, pinned: false, userEdited: false });
        continue;
      }
      hit.aliases = uniq([...arr(hit.aliases), ...aliases]);
      if (identity && !C.identityLocked(hit)) {
        const born = birthOf(hit.role);
        hit.role = keepDetail(hit.role, identity);
        if (born && !birthOf(hit.role)) hit.role = `${hit.role}, ${born.text}`; // 새로 쓰면서 생일을 빠뜨린 경우
      }
    }
    const nameOf = (v) => {
      const t = str(typeof v === 'string' ? v : v?.who || v?.ref);
      if (!t) return '';
      const known = refs.people[num(t, 'person')]?.name || fresh.get(t.toUpperCase());
      if (known) return known;
      if (/^(?:NEW[\s_-]*)?person[\s_-]*\d+$/i.test(t)) return '';
      return refs.people.find((p) => fold(p.name) === fold(t) || p.aliases.some((a) => fold(a) === fold(t)))?.name || actorOf(t)?.name || (t.length <= 40 ? t : '');
    };

    const factRefs = new Map();
    let factsTouched = false;
    // 직접 적은 인지와 다른 본문은 적용하지 않고 검토로 넘기고, 자동 인지는 덮어쓰지 않고 새 인지로 나눈다
    const heldFacts = new Map();
    const heldSpeech = [];
    const cleanups = [];
    const splitFrom = new Map();
    const before = new Set(facts);
    const answered = new Set(arr(o.facts_upsert).map((r) => refs.facts[num(r?.ref, 'fact')]).filter((k) => k !== undefined));
    const reviewable = (f) => before.has(f) && (bundle === 'unified' || f.userEdited);
    const newFact = (title, content, from = null) => {
      const clash = title ? facts.filter((x) => bodyKey(C.titleOf(x)) === bodyKey(title)) : [];
      let name = title;
      if (clash.length) {
        const m = /^(.*\S) \((\d+)\)$/.exec(title);
        const counted = m && facts.some((x) => bodyKey(C.titleOf(x)) === bodyKey(m[1]));
        for (let n = counted ? Number(m[2]) + 1 : 2; facts.some((x) => bodyKey(C.titleOf(x)) === bodyKey(name)); n++) name = `${counted ? m[1] : title} (${n})`;
      }
      const f = { id: newId('fact'), title: name, statement: content, knows: [], doesNotKnow: [], concealments: [], enabled: true, pinned: false, userEdited: false };
      facts.push(f);
      const other = clash.find((x) => x !== from && reviewable(x));
      if (from && reviewable(from)) cleanups.push({ operation: 'retire', fact: from, other: f });
      if (other) cleanups.push({ operation: 'merge', fact: f, other });
      return f;
    };
    const factAt = (ref) => {
      const key = refs.facts[num(ref, 'fact')];
      return key === undefined ? factRefs.get(str(ref).toUpperCase()) : facts.find((f, i) => keyOf(f, i) === key);
    };
    for (const row of arr(o.facts_upsert)) {
      const title = flat(row?.title);
      const content = str(row?.content);
      let f = factAt(row?.ref);
      if (!f && content) f = facts.find((x) => bodyKey(x.statement) === bodyKey(content));
      const differs = f && content && bodyKey(f.statement) !== bodyKey(content);
      let hold = false;
      if (!f) {
        if (!content) continue;
        f = newFact(title, content);
        saveEn(content, row.en);
      } else if (f.userEdited) hold = differs;
      else if (differs && arr(refs.correct).includes(f.id)) saveEn((f.statement = content), row.en);
      else if (differs) {
        const from = f;
        const used = new Set(factRefs.values());
        f = facts.find((x) => x !== from && !x.userEdited && before.has(x) && !answered.has(x.id) && !used.has(x) && bodyKey(x.statement) === bodyKey(content));
        if (f) { if (reviewable(from)) cleanups.push({ operation: 'retire', fact: from, other: f }); } else { f = newFact(title || from.title, content, from); saveEn(content, row.en); }
        splitFrom.set(f, from);
      } else if (title && !facts.some((x) => x !== f && bodyKey(C.titleOf(x)) === bodyKey(title))) f.title = title;
      factRefs.set(str(row.ref).toUpperCase(), f);
      factsTouched = true;
      const moved = new Set();
      const cells = [];
      for (const [k] of KNOW) {
        for (const item of arr(row[k])) {
          const who = nameOf(item);
          if (!who || moved.has(fold(who))) continue;
          moved.add(fold(who));
          cells.push([who, k, NOTE[k] ? flat(item?.[NOTE[k]]).slice(0, 300) : '']);
        }
      }
      if (hold) { heldFacts.set(f, { f, row: { ...row, title, content }, cells, conceal: [] }); continue; }
      for (const [who, k, note] of cells) {
        for (const [other] of KNOW) if (arr(f[other]).length) f[other] = arr(f[other]).filter((x) => fold(whoIn(x)) !== fold(who));
        f[k] = [...arr(f[k]), NOTE[k] ? { who, [NOTE[k]]: note } : who];
      }
      f.updatedTurn = turn;
    }
    for (const row of arr(o.concealment_changes)) {
      const f = factRefs.get(str(row?.fact_ref).toUpperCase()) || factAt(row?.fact_ref) || facts.find((x) => fold(x.title) && fold(x.title) === fold(row?.fact_ref));
      const hider = nameOf(row?.holder_ref);
      const target = nameOf(row?.target_ref);
      if (!f || !hider || !target || fold(hider) === fold(target)) continue;
      if (heldFacts.has(f)) { heldFacts.get(f).conceal.push({ hider, target, row }); continue; }
      // 나눈 인지에서는 숨기는 사람이 그 내용을 안다고 적혀 있을 때만 숨김을 넣는다
      if (splitFrom.has(f) && row.active !== false && !arr(f.knows).some((x) => fold(whoIn(x)) === fold(hider))) continue;
      const rest = arr(f.concealments).filter((c) => !(fold(c?.hider) === fold(hider) && fold(c?.target) === fold(target)));
      const scope = flat(row.scope);
      f.concealments = row.active === false ? rest : [...rest, { hider, target, strategy: scope || '숨김', scope, active: true }];
      f.updatedTurn = turn;
    }

    const pair = (x, from, to) => fold(x.from) === fold(from) && (fold(x.to) === fold(to) || (str(x.to) === '유저' && player && fold(player.name) === fold(to)));
    for (const row of arr(o.speech_upsert)) {
      const from = nameOf(row?.speaker_ref);
      const to = nameOf(row?.target_ref);
      const address = flat(row?.address).slice(0, 160);
      const note = flat(row?.note).slice(0, 500);
      const reg = REG_KO[regCode(row?.register)] || '';
      if (!from || !to || fold(from) === fold(to) || (!address && !note && !reg)) continue;
      const old = speechRows.find((s) => pair(s, from, to));
      if (old && locked(old)) {
        if ((address && address !== str(old.address)) || (note && note !== str(old.note)) || (reg && reg !== registerLabel(old.reg))) heldSpeech.push({ speaker: old.from, target: to, proposal: { ...row, address, note, register: regCode(row?.register) } });
        continue;
      }
      const next = { address: address || old?.address || '', reg: reg || registerLabel(old?.reg), note: note || old?.note || '' };
      if (old) Object.assign(old, next);
      else speechRows.push({ id: newId('sp'), from, to, ...next, pinned: false, userEdited: false });
      const rel = relations.find((r) => pair(r, from, to));
      if (rel?.speech && !locked(rel)) rel.speech = [next.address, next.reg, next.note].filter(Boolean).join(' / ');
    }

    for (const row of arr(o.relationship_upsert)) {
      const from = nameOf(row?.speaker_ref);
      const to = nameOf(row?.target_ref);
      const current = str(row?.current);
      if (!from || !to || fold(from) === fold(to) || !current) continue;
      saveEn(current, row.en);
      const milestone = str(row.milestone);
      let r = relations.find((x) => pair(x, from, to));
      if (r?.userEdited) continue;
      const history = str(r?.trajectory);
      const parts = history.split(/\n| → | \/ /).map((x) => x.trim());
      const unresolved = str(row.unresolved);
      const action = ['keep', 'replace', 'clear'].includes(row.unresolved_action) ? row.unresolved_action : unresolved ? 'replace' : 'keep';
      const wait = (kind, reason) => {
        const id = (n) => str(actorOf(n)?.id);
        const evidence = typeof row.evidence === 'string' ? (str(row.evidence) ? [{ role: player && fold(player.name) === fold(from) ? 'user' : '', quote: str(row.evidence) }] : []) : arr(row.evidence).filter((e) => str(e?.quote));
        held.A.push({ id: `rh-${uuid()}`, kind, reason, source: { bundle, jobCreatedAt: null, segmentIndex: null, segmentCount: null }, sourceMessageId: cutoff, at: Date.now(), target: { relationId: str(r.id), speaker: from, target: to, speakerActorId: id(from), targetActorId: id(to) }, proposal: { ...row }, checked: { current, milestone, unresolved, unresolvedAction: action, evidence } });
      };
      if (r && refs.pairs && !refs.pairs.includes(`${fold(r.from)}>${fold(r.to)}`)) { wait('change', 'context-missing'); continue; }
      const shifted = r && r.updatedTurn !== turn && (str(r.relation) !== current || (action === 'replace' && str(r.unresolved) !== unresolved) || action === 'clear');
      const added = milestone && (!parts.includes(milestone) || shifted);
      const joined = added ? [history, milestone].filter(Boolean).join('\n') : history;
      const long = added && joined.length > TRAJECTORY_MAX;
      if (long && r) wait('trajectory', 'trajectory-limit');
      if (!r) relations.push((r = { id: newId('rel'), from, to, relation: '', trajectory: '', unresolved: '', speech: '', knows: '', secrets: '', pinned: false, userEdited: false }));
      r.relation = current;
      if (added && !long) r.trajectory = joined;
      if (action === 'clear') r.unresolved = '';
      else if (unresolved) r.unresolved = unresolved;
      if (row.memo_moved === true && factsTouched) r.knows = r.secrets = '';
      r.updatedTurn = turn;
    }
    const names = [...[...heldFacts.values()].flatMap((h) => [...h.cells.map((c) => c[0]), ...h.conceal.flatMap((c) => [c.hider, c.target])])];
    for (const name of names) if (!actorOf(name)) actors.push({ id: newId('act'), name, aliases: [], role: '', profile: '', isPlayer: false, pinned: false, userEdited: false });
    if (heldFacts.size || heldSpeech.length || cleanups.length) held.C.push(...C.holdPeople({ ...prev, actors, facts }, { facts: heldFacts, speech: heldSpeech, cleanups, cutoff, bundle }));
    return { actors, facts, speechRows, relations };
  }

  function apply(parsed, prev, opts) {
    const reply = normalizeReply(parsed);
    const refs = opts.refs || makeRefs(prev, opts);
    // 정리할 항목에서 뺀 것은 답에 적혀 있어도 받지 않는다
    for (const [b, , , , key] of refs.off || []) if (reply[b]) delete (reply[b] = { ...reply[b] })[key];
    const held = { A: [], C: [], F: [] };
    return {
      ...(opts.scope !== 'observe' && reply.memory ? applyMemory(reply.memory, prev, { ...opts, refs, held: held.F }) : {}),
      ...(opts.scope !== 'memory' && reply.observe ? applyObserve(reply.observe, prev, { ...opts, refs, held }) : {}),
      held,
    };
  }

  // ---------- 처음부터 다시 정리 (웹 AI에 붙여 넣는 글) ----------
  const REBUILD_SHAPE = `{"format":"rph-rebuild-2.3","version":4,"stateSections":[{"title":"","body":""}],"events":[{"date":${DATE_SHAPE},"title":"","summary":"","keywords":[]}],"threads":[{"kind":"promise|schedule|goal|mystery|danger|foreshadow|other","title":"","detail":"","who":[],"due":"","status":"open|closed","opened":{"date":${DATE_SHAPE},"evidence":""},"closed":{"type":"|done|broken|cancelled","how":"","date":${DATE_SHAPE},"evidence":""}}],"timeline":[{"when":"","title":"","line":"","names":[]}],"people":[{"name":"","aliases":[],"isPlayer":false,"identity":"","evidence":""}],"facts":[{"title":"","content":"","keywords":[],"knows":[],"doesNotKnow":[],"suspects":[],"denies":[],"misbelieves":[{"who":"","believes":""}],"knowsPart":[{"who":"","part":""}],"forgot":[],"heardOnly":[],"evidence":""}],"references":[{"type":"item|place|organization|world|other|outfit|key_quote","title":"","aliases":[],"keywords":[],"content":""}],"speech":[{"speaker":"","target":"","address":"","register":"formal|casual|mixed|unknown","note":"","evidence":""}],"concealments":[{"holder":"","target":"","fact_title":"","active":true,"scope":"","evidence":""}],"relationships":[{"speaker":"","target":"","current":"","trajectory":"","unresolved":"","evidence":[{"role":"user|assistant","quote":""}]}]}`;
  const PARTS = { memory: ['format', 'version', 'stateSections', 'events', 'threads', 'timeline'], observe: ['format', 'version', 'people', 'facts', 'speech', 'concealments', 'relationships'], relations: ['format', 'version', 'people', 'relationships'] };
  function rebuildParts(scope) {
    const G = GD.organizer();
    if (scope === 'all') return { guide: `${G.rebuild}${AGE_RULE}`, shape: REBUILD_SHAPE, file: 'rph-rebuild-2.3' };
    const guide = scope === 'memory' ? GD.text('externalMemory') + G.part.threads + G.part.timeline : scope === 'observe' ? GD.text('externalPeople') + G.part.person + AGE_RULE : GD.text('externalRelationships') + G.part.person.split('\n[인지 상태 계약')[0];
    const full = JSON.parse(REBUILD_SHAPE);
    const file = scope === 'relations' ? 'rph-relationship-rebuild' : 'rph-rebuild-2.3';
    const shape = JSON.stringify({ ...Object.fromEntries(PARTS[scope].map((k) => [k, full[k]])), format: file, ...(scope === 'relations' ? { version: 1 } : {}) });
    return { guide: `${guide}\n[부분 전체 재정리 출력 계약]\n아래 모양의 칸만 쓴다. 다른 작업 몫의 칸은 만들지 않는다.\n`, shape, file };
  }
  const rebuildGuide = ({ fixed = '', keep = null, scope = 'all' } = {}, { guide, shape, file } = rebuildParts(scope)) => `${guide}\n[출력 형식]\n가능하면 ${file}.json 파일 하나로 첨부하고, 첨부할 수 없으면 \`\`\`json 코드 블록 하나로 출력한다.\n${shape}\n\n[고정 설정 참고]\n${fixed || '없음'}\n\n[수동·보호 자료 참고]\n${JSON.stringify(keep || {})}`;

  global.DearestOrganizer = {
    KNOW,
    KNOW_RULE,
    buildRequest,
    isReply,
    partsOf,
    apply,
    readSections,
    writeSections,
    readEventBlocks,
    readLog,
    cardDate,
    heading,
    closeWord,
    factKnow,
    registerLabel,
    settleLore,
    loreSig,
    loreEditable,
    rebuildGuide,
  };
})(window);
