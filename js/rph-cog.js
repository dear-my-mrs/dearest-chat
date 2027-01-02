// 인물 기록(인지, 호칭·말투, 관계)의 보류와 검토, 골라 보내기.
// 판단은 크랙 RP 도우미 원본 함수(js/rph-originals.js의 people)가 하고, 여기서는 디어리스트의 기억을 원본 모양으로 바꿔 건네고 결과를 돌려놓는다.
(function (global) {
  'use strict';

  const P = global.DearestRphOriginals.people;
  const H = P.held;
  const str = (v) => String(v ?? '');
  const trim = (v) => str(v).trim();
  const arr = (v) => (Array.isArray(v) ? v : []);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const fold = (v) => P.fold(v);
  const newId = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const KNOW = () => global.DearestOrganizer.KNOW.map(([k]) => k);
  const CODE = { knows: 'aware', doesNotKnow: 'unaware' };
  const KIND = { aware: 'knows', unaware: 'doesNotKnow' };
  const LIVE = { A: ['relationHeld', 'relationHeldResolved'], C: ['reviews', 'heldResolved'], F: ['loreHeld', 'loreHeldResolved'] };

  // ---------- 보류 제안의 서명 (원본은 비동기 SHA-256을 쓴다. 정리 결과를 한 번에 저장하려고 같은 값을 바로 구한다) ----------
  const K = [];
  const H0 = [];
  for (let n = 2; K.length < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0;
    if (H0.length < 8) H0.push(frac(Math.sqrt(n)));
    K.push(frac(Math.cbrt(n)));
  }
  function sha256(text) {
    const src = new TextEncoder().encode(text);
    const size = ((src.length + 8) >> 6) * 64 + 64;
    const b = new Uint8Array(size);
    b.set(src);
    b[src.length] = 0x80;
    const view = new DataView(b.buffer);
    view.setUint32(size - 8, Math.floor(src.length / 536870912));
    view.setUint32(size - 4, (src.length * 8) >>> 0);
    const h = [...H0];
    const w = new Int32Array(64);
    const r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let at = 0; at < size; at += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getInt32(at + i * 4);
      for (let i = 16; i < 64; i++) {
        const [x, y] = [w[i - 15], w[i - 2]];
        w[i] = (w[i - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10))) | 0;
      }
      let [a, c, d, e, f, g, i2, j] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (j + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & i2)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
        j = i2; i2 = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
      }
      [a, c, d, e, f, g, i2, j].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
    }
    return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  const signed = (rec) => /^[0-9a-f]{64}$/.test(str(rec?.sig));
  const seal = (domain, recs) => { for (const r of arr(recs)) if (!signed(r)) r.sig = sha256(H.keyJson(domain, r)); return recs; };

  // ---------- 디어리스트의 기억 ↔ 원본 모양 ----------
  const identityOf = (a) => [trim(a?.role), trim(a?.profile)].filter(Boolean).join(' / ');
  const identityLocked = (a) => (a?.identityLocked === undefined ? Boolean((a?.userEdited || a?.pinned) && identityOf(a)) : Boolean(a.identityLocked));
  const modeOf = (f) => (f.enabled === false ? 'exclude' : f.pinned ? 'always' : 'auto');
  const noteKey = (k) => P.know.NOTE_KEY[k];
  const whoOf = (row) => trim(typeof row === 'string' ? row : row?.who);
  const scopeOf = (c) => { const t = trim(c?.scope ?? '') || trim(c?.strategy); return t === '숨김' || t === '은폐' ? '' : t; };
  const titleOf = (f) => trim(f.title) || trim(f.statement).slice(0, 40);

  function from(mem) {
    const cog = { id: 'room', contextMode: 'all', selectMode: mem.factPick === 'pick' ? 'pick' : 'all', rev: 0, editRev: 0, actors: [], facts: [], state: { knowledge: {}, concealments: [], present: [], catalog: { actors: [], facts: [] } }, snapshots: {}, reviews: clone(arr(mem.reviews)), heldResolved: clone(arr(mem.heldResolved)), factHistory: clone(arr(mem.factHistory)) };
    const byName = new Map();
    for (const a of arr(mem.actors)) {
      if (!trim(a?.name)) continue;
      if (!a.id) a.id = newId('act');
      cog.actors.push({ id: str(a.id), name: trim(a.name), aliases: arr(a.aliases).map(str), identity: identityOf(a), identityLocked: identityLocked(a), isPlayer: Boolean(a.isPlayer), automatic: !a.userEdited, archived: false });
      if (a.present) cog.state.present.push(str(a.id));
    }
    for (const a of cog.actors) for (const n of a.aliases) if (fold(n) && !byName.has(fold(n))) byName.set(fold(n), a.id);
    for (const a of cog.actors) byName.set(fold(a.name), a.id);
    // 인지에만 이름이 적힌 사람도 번호가 있어야 한다. 인물 목록에는 넣지 않는다
    const idOf = (name) => {
      const k = fold(name);
      if (!byName.has(k)) { const id = `name:${k}`; byName.set(k, id); cog.actors.push({ id, name: trim(name), aliases: [], isPlayer: false, automatic: true, archived: false, unlisted: true }); }
      return byName.get(k);
    };
    for (const f of arr(mem.facts)) {
      if (!trim(f?.statement)) continue;
      if (!f.id) f.id = newId('fact');
      const id = str(f.id);
      cog.facts.push({ id, label: titleOf(f), content: trim(f.statement), type: trim(f.type) || 'other', automatic: !f.userEdited, archived: false, injectionMode: modeOf(f), pinned: Boolean(f.pinned) });
      const seen = new Set();
      for (const k of KNOW()) for (const row of arr(f[k])) {
        const who = whoOf(row);
        if (!who) continue;
        const aid = idOf(who);
        if (seen.has(aid)) continue;
        seen.add(aid);
        P.know.set(cog.state, aid, id, CODE[k] || k, noteKey(k) ? trim(row?.[noteKey(k)]) : '');
      }
      for (const c of arr(f.concealments)) {
        if (!c || c.active === false || !trim(c.hider) || !trim(c.target) || fold(c.hider) === fold(c.target)) continue;
        cog.state.concealments.push({ holderId: idOf(c.hider), targetId: idOf(c.target), factId: id, active: true, scope: scopeOf(c), publicName: trim(c.publicName) });
      }
    }
    for (const f of arr(mem.factArchive)) cog.facts.push({ ...clone(f), archived: true });
    cog.state.catalog = { actors: cog.actors.map((a) => a.id), facts: cog.facts.map((f) => f.id) };
    cog.idOf = idOf;
    cog.cells = new Map(cog.facts.map((f) => [f.id, cellsOf(cog, f.id)]));
    return cog;
  }

  const cellsOf = (cog, fid) => JSON.stringify([
    cog.actors.filter((a) => !a.archived).map((a) => [a.name, P.know.of(cog.state, a.id, fid), P.know.note(cog.state, a.id, fid)]).filter((x) => x[1] !== 'unverified'),
    cog.state.concealments.filter((c) => c.factId === fid && c.active).map((c) => [c.holderId, c.targetId, c.scope, c.publicName || ''].map((v, i) => (i < 2 ? cog.actors.find((a) => a.id === v)?.name || '' : v))),
  ]);

  function into(mem, cog) {
    const wasActor = new Map(arr(mem.actors).map((a) => [str(a?.id), a]));
    const renamed = [];
    mem.actors = cog.actors.filter((a) => !a.archived && !a.unlisted).map((a) => {
      const o = wasActor.get(a.id) || { id: a.id, profile: '', pinned: false };
      if (o.name && o.name !== a.name) renamed.push([o.name, a.name]);
      const next = { ...o, name: a.name, aliases: a.aliases, isPlayer: Boolean(a.isPlayer), userEdited: !a.automatic };
      if (trim(a.identity) !== identityOf(o)) Object.assign(next, { role: trim(a.identity), profile: '' });
      next.identityLocked = Boolean(a.identityLocked);
      next.present = cog.state.present.includes(a.id);
      if (!next.identityLocked && o.identityLocked === undefined && !identityLocked(o)) delete next.identityLocked;
      if (!next.present && o.present === undefined) delete next.present;
      return next;
    });
    for (const [was, now] of renamed) for (const r of [...arr(mem.relations), ...arr(mem.speechRows)]) for (const k of ['from', 'to']) if (r && fold(r[k]) === fold(was)) r[k] = now;
    const wasFact = new Map(arr(mem.facts).map((f) => [str(f?.id), f]));
    const order = new Map(arr(mem.facts).map((f, i) => [str(f?.id), i]));
    const name = (id) => cog.actors.find((a) => a.id === id)?.name || '';
    mem.facts = cog.facts.filter((f) => !f.archived).map((f) => {
      const o = wasFact.get(f.id) || { id: f.id, updatedTurn: 0 };
      const next = { ...o, userEdited: !f.automatic, enabled: f.injectionMode !== 'exclude', pinned: f.injectionMode === 'always' };
      if (trim(f.content) !== trim(o.statement)) next.statement = trim(f.content);
      if (f.label !== (o.statement === undefined ? '' : titleOf(o))) next.title = f.label;
      if (f.type !== (trim(o.type) || 'other')) next.type = f.type;
      if (cog.cells.get(f.id) !== cellsOf(cog, f.id)) {
        for (const k of KNOW()) if (o[k] !== undefined || k === 'knows' || k === 'doesNotKnow') next[k] = [];
        for (const a of cog.actors) {
          const code = a.archived ? 'unverified' : P.know.of(cog.state, a.id, f.id);
          if (code === 'unverified') continue;
          const k = KIND[code] || code;
          (next[k] ||= []).push(noteKey(k) ? { who: a.name, [noteKey(k)]: P.know.note(cog.state, a.id, f.id) } : a.name);
        }
        next.concealments = cog.state.concealments.filter((c) => c.factId === f.id && c.active && name(c.holderId) && name(c.targetId)).map((c) => ({ hider: name(c.holderId), target: name(c.targetId), strategy: trim(c.scope) || '숨김', scope: trim(c.scope), active: true, ...(trim(c.publicName) ? { publicName: trim(c.publicName) } : {}) }));
      }
      return next;
    }).sort((a, b) => (order.get(str(a.id)) ?? 1e9) - (order.get(str(b.id)) ?? 1e9));
    const archive = cog.facts.filter((f) => f.archived);
    if (archive.length || mem.factArchive) mem.factArchive = archive;
    if (cog.factHistory.length || mem.factHistory) mem.factHistory = cog.factHistory;
    mem.reviews = cog.reviews;
    mem.heldResolved = cog.heldResolved;
    return mem;
  }

  // 원본 모양으로 바꿔 고치고 되돌려 놓는다. 중간에 오류가 나면 기억은 그대로다
  function change(mem, work) {
    const cog = from(mem);
    const out = work(cog);
    into(mem, cog);
    return out;
  }

  // ---------- 보류 장부 (A 관계, C 인지·호칭, F 자료집) ----------
  const relRows = (mem) => {
    const actor = (n) => arr(mem.actors).find((a) => fold(a?.name) === fold(n)) || arr(mem.actors).find((a) => arr(a?.aliases).some((x) => fold(x) === fold(n)));
    return arr(mem.relations).filter((r) => r && (r.from || r.to)).map((r) => ({ id: str(r.id), speaker: r.from, target: r.to, speakerActorId: str(actor(r.from)?.id), targetActorId: str(actor(r.to)?.id), current: trim(r.relation), trajectory: trim(r.trajectory), unresolved: trim(r.unresolved), manual: Boolean(r.userEdited) }));
  };
  const live = (mem, domain) => arr(mem?.[LIVE[domain][0]]);
  const queue = (mem, domain) => arr(mem?.heldQueue?.[domain]);
  function add(mem, domain, adds) {
    if (!arr(adds).length) return { added: 0, queued: 0 };
    const [key, done] = LIVE[domain];
    const was = live(mem, domain);
    const res = H.partition(domain, seal(domain, clone(was)), seal(domain, adds), arr(mem[done]), queue(mem, domain), domain === 'A' ? { rows: relRows(mem) } : {});
    const rest = domain === 'C' ? was.filter((r) => !H.isHeld('C', r)) : [];
    const before = was.length - rest.length;
    mem[key] = [...rest, ...res.ledger];
    if (res.queued.length) mem.heldQueue = { ...(mem.heldQueue || {}), [domain]: [...queue(mem, domain), ...res.queued] };
    return { added: res.ledger.length - before, queued: res.queued.length };
  }
  function settle(mem, domain, recs, how) {
    const [key, done] = LIVE[domain];
    const items = seal(domain, clone(arr(recs)));
    const held = domain === 'C' ? items.filter((r) => H.isHeld('C', recs.find((x) => x.id === r.id) || r)) : items;
    const hit = (x) => recs.includes(x) || items.some((r) => r.id === x.id || (signed(x) && H.same(domain, x, r)));
    mem[key] = live(mem, domain).filter((x) => !hit(x));
    if (queue(mem, domain).length) mem.heldQueue = { ...mem.heldQueue, [domain]: queue(mem, domain).filter((x) => !items.some((r) => H.same(domain, x, r))) };
    if (held.length) mem[done] = H.resolve(arr(mem[done]), held, how, Date.now());
  }
  function fromQueue(mem, domain, recs) {
    const before = live(mem, domain).length;
    const rest = queue(mem, domain).filter((x) => !recs.includes(x));
    mem.heldQueue = { ...(mem.heldQueue || {}), [domain]: rest };
    const suppressed = recs.filter((r) => arr(mem[LIVE[domain][1]]).some((t) => t.sig === r.sig && t.resolvedAt >= r.at)).length;
    add(mem, domain, clone(recs));
    return { moved: live(mem, domain).length - before, remaining: queue(mem, domain).length, suppressed };
  }
  const queueWhy = (mem, domain) => P.queueWhy[H.estimate(domain, live(mem, domain), queue(mem, domain), arr(mem[LIVE[domain][1]]), [])] || '';
  const usage = (mem, domain) => Math.max(live(mem, domain).length / H.HELD_TOTAL_MAX, JSON.stringify(live(mem, domain)).length / H.HELD_BYTES_MAX);

  // ---------- 검토 ----------
  function acceptReview(mem, id) {
    const rec = arr(mem.reviews).find((r) => str(r?.id) === str(id));
    if (!rec) throw new Error('이미 처리되었거나 원문이 달라진 후보입니다.');
    change(mem, (cog) => {
      const c = rec.payload || {};
      const kind = rec.kind;
      const actor = (x) => cog.actors.some((a) => a.id === x && !a.archived);
      const fact = (x) => cog.facts.some((f) => f.id === x && !f.archived);
      if (kind === 'fact-maintenance' && /^auto-fact-/.test(str(rec.reason))) {
        const norm = (v) => str(v).normalize('NFC').replace(/\s+/g, ' ').trim();
        const f = cog.facts.find((x) => x.id === c.fact_id && !x.archived);
        if (!f || norm(f.content) !== norm(c.before_content) || [c.target_fact_id, c.new_fact_id].some((x) => x && !fact(x))) throw new Error('그사이 인지가 바뀌거나 없어져 반영하지 않았어요. 이 후보는 제외하고, 필요하면 인물 · 아는 사실에서 직접 정리해 주세요.');
        const kept = [f, cog.facts.find((x) => x.id === c.target_fact_id)].filter(Boolean).map((x) => [x, x.automatic]);
        P.maintain(cog, { ...c, before_content: f.content });
        for (const [x, auto] of kept) x.automatic = auto;
      } else if (kind === 'fact-maintenance') P.maintain(cog, c);
      else if ((kind === 'knowledge' || (kind === 'conflict' && c.code === 'possible_unearned_knowledge')) && actor(c.actor_id) && fact(c.fact_id)) {
        P.know.set(cog.state, c.actor_id, c.fact_id, kind === 'knowledge' ? c.after_kind || c.after || 'aware' : 'aware', kind === 'knowledge' ? c.after_note : '');
      } else if (kind === 'concealment' && actor(c.holder_id) && actor(c.target_id) && fact(c.fact_id)) {
        if (rec.reason === 'manual-fact-body-mismatch' && c.after_active !== false) P.know.set(cog.state, c.holder_id, c.fact_id, 'aware');
        const old = cog.state.concealments.find((x) => x.holderId === c.holder_id && x.targetId === c.target_id && x.factId === c.fact_id);
        const next = { holderId: c.holder_id, targetId: c.target_id, factId: c.fact_id, active: c.after_active !== false, scope: c.scope || '', publicName: old?.publicName || '' };
        if (old) Object.assign(old, next); else cog.state.concealments.push(next);
      } else if (kind === 'scene' && actor(c.actor_id) && ['arrived', 'left'].includes(c.change)) {
        const present = new Set(cog.state.present);
        if (c.change === 'arrived') present.add(c.actor_id); else present.delete(c.actor_id);
        cog.state.present = [...present];
      } else throw new Error('이 후보는 자동 승인할 수 없어 인지 상세 편집이 필요합니다.');
    });
    settle(mem, 'C', arr(mem.reviews).filter((r) => str(r?.id) === str(id)), 'applied');
  }
  function orphan(mem, domain, rec, { loreIds = null } = {}) {
    if (domain === 'A') return !P.rel.heldRow(rec, relRows(mem));
    if (domain === 'F') return !arr(rec.target?.protectedIds).some((id) => loreIds?.has(str(id)));
    const p = rec.payload || {};
    if (rec.kind === 'speech') return !arr(mem.speechRows).some((x) => fold(x?.from) === fold(p.speaker) && fold(x?.to) === fold(p.target));
    const facts = new Set(arr(mem.facts).map((f) => str(f?.id)));
    const ids = rec.kind === 'fact-maintenance' ? [p.fact_id, p.target_fact_id, p.new_fact_id] : [p.fact_id || p.target_fact_id];
    if (ids.filter(Boolean).some((x) => !facts.has(str(x)))) return true;
    const actors = new Set(arr(mem.actors).map((a) => str(a?.id)));
    return [p.actor_id, p.holder_id, p.target_id].filter(Boolean).some((x) => !actors.has(str(x)) && !str(x).startsWith('name:'));
  }

  // 자동 정리가 직접 정한 기록을 바꾸려 할 때 적용하지 않고 검토로 넘긴다
  function holdPeople(next, { facts = new Map(), speech = [], cleanups = [], cutoff = '', bundle = 'unified' }) {
    const cog = from(next);
    const fact = (f) => cog.facts.find((x) => x.id === str(f.id));
    const code = (k) => CODE[k] || k;
    const held = new Map();
    for (const { f, row, cells, conceal } of facts.values()) {
      const item = { fact: fact(f), proposal: row, knows: [], does: [], detail: [], conceal: conceal.map((c) => ({ h: cog.idOf(c.hider), t: cog.idOf(c.target), row: c.row })) };
      for (const [who, k, note] of cells) { const id = cog.idOf(who); if (k === 'knows') item.knows.push(id); else if (k === 'doesNotKnow') item.does.push(id); else item.detail.push([id, code(k), note || '']); }
      held.set(str(f.id), item);
    }
    const out = [];
    const notices = [];
    const bodyKey = (s) => str(s).normalize('NFKC').replace(/\s+/g, ' ').trim().replace(/[.。]+$/u, '');
    P.hold(cog, held, speech, cutoff, { bundle }, notices, bodyKey, out, cleanups.map((c) => ({ operation: c.operation, fact: fact(c.fact), other: fact(c.other) })).filter((c) => c.fact && c.other));
    return out;
  }

  // ---------- 골라서 보내기 ----------
  // 최근 정리 세 번에서 바뀐 인지는 원본처럼 자세히 넣는다
  function context(mem, { scene = '', draft = '', sticky = {}, pick = mem.factPick === 'pick' } = {}) {
    const cog = from(mem);
    const turns = [...new Set(arr(mem.facts).map((f) => Number(f?.updatedTurn) || 0).filter(Boolean))].sort((a, b) => b - a).slice(0, 3);
    for (const t of turns) {
      const ids = cog.facts.map((f) => f.id);
      const changed = new Set(arr(mem.facts).filter((f) => Number(f?.updatedTurn) === t).map((f) => str(f.id)));
      const state = { knowledge: {}, concealments: [], present: [] };
      cog.snapshots[t] = { at: t, before: { ...state, catalog: { actors: [], facts: ids.filter((x) => !changed.has(x)) } }, after: { ...state, catalog: { actors: [], facts: ids } } };
    }
    const out = P.context(cog, cog.state, [str(scene), str(draft)].filter((x) => x.trim()).join('\n\n'), Number.MAX_SAFE_INTEGER, 0, {}, pick ? { sticky, draft: str(draft) } : null);
    const full = new Set(pick ? out.pick.full : out.included);
    return { full, fresh: pick ? out.pick.fresh : [], reasons: out.reasons };
  }
  // 한 번 자세히 넣은 인지는 다음 두 턴에도 자세히 넣는다
  const briefLine = (f) => `${titleOf(f)} (제목만)${global.DearestOrganizer.factKnow(f, true)}`;
  const stickyAt = (room, turn) => Object.fromEntries(Object.entries(room?.factFresh || {}).filter(([, t]) => turn > t && turn - t <= 2).map(([id, t]) => [id, 3 - (turn - t)]));
  function keepFresh(room, turn, ids) {
    const next = Object.fromEntries([...Object.entries(room.factFresh || {}).filter(([, t]) => turn - t < 2 && t < turn), ...arr(ids).map((id) => [id, turn])]);
    if (Object.keys(next).length) room.factFresh = next; else delete room.factFresh;
  }

  // ---------- 캐릭터: 자동 감지를 켜면 최근 장면에 이름이 나온 캐릭터만 넣는다 ----------
  const mention = (scene, slot) => P.mention(str(scene), { title: slot.title, aliases: arr(slot.keywords), content: slot.content });
  function charactersFor(room, scene) {
    const auto = room?.rpFlags?.autoCharacters === true;
    const on = arr(room?.characterSlots).filter((c) => c && c.enabled !== false && !c.autoExcluded && trim(c.content));
    return { auto, fixed: on.filter((c) => (auto ? c.autoPinned : c.alwaysOn !== false || !arr(c.keywords).length)), found: auto && scene ? on.filter((c) => !c.autoPinned && mention(scene, c).accepted) : [] };
  }

  global.DearestRphCog = { from, into, change, add, settle, fromQueue, live, queue, queueWhy, usage, relRows, acceptReview, orphan, holdPeople, context, briefLine, stickyAt, keepFresh, mention, charactersFor, identityOf, identityLocked, titleOf, scopeOf, sha256, originals: P };
})(window);
