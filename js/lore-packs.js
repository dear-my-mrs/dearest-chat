/* 자료집 팩: 어느 팩이 켜져 있는지, 어떤 카드를 보낼지 정한다. 고르는 규칙은 원본 RP 도우미(CrLoreRanker, crLoreRecallItems)를 따른다.
   방에는 room.lorePacks = [{ id, name, desc, on, auto, origin, shared }]와 카드마다 packId가 있다. */
(function (global) {
  'use strict';

  const arr = (v) => (Array.isArray(v) ? v : []);
  const trim = (v) => String(v ?? '').trim();
  const fold = (v) => trim(v).normalize('NFKC').replace(/\s+/g, '').toLowerCase();
  const SHARED = 'prefs:global-lore'; // 모든 방이 같이 쓰는 카드(prefs.globalLorebook)의 자리
  const MAX_RELATED = 4; // 원본 loreConfig.maxEntries
  const BUDGET = 4800; // 원본 loreConfig.budgetChars
  const NEAR = 0.34; // 원본 cosineFloor
  const TYPE_LABEL = { lore: '세계관', item: '아이템', outfit: '복장', key_quote: '핵심 대사', ability: '능력', speech: '호칭·말투', place: '장소', organization: '조직', faction: '세력', rule: '규칙', character: '인물', event: '사건', other: '기타' };

  const REG = { honorific: '존댓말', banmal: '반말', mixed: '상황별 혼용', other: '기타' };

  const uuid = () => global.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  const newPackId = () => `lore:${uuid()}`;
  const newCardId = () => `lore-entry:${uuid()}`;

  // ==================== 팩 ====================
  const isAutoPack = (p) => Boolean(p?.auto && !p.origin);
  const autoId = (room) => arr(room?.lorePacks).find(isAutoPack)?.id || `lore:auto:${room?.sourceChatId || room?.id || 'room'}`;
  const ownId = (room) => `lore:own-${room?.id || 'room'}`;
  const packIdOf = (room, c) => c?.packId || (c?.auto ? autoId(room) : ownId(room));

  // 저장된 팩과, 팩 없이 들어 있던 카드들이 쓰는 팩
  function packs(room) {
    const out = arr(room?.lorePacks).filter((p) => p?.id);
    const have = new Set(out.map((p) => p.id));
    const auto = autoId(room);
    const more = [];
    for (const c of arr(room?.lorebook)) {
      if (!c) continue;
      const id = packIdOf(room, c);
      if (have.has(id)) continue;
      have.add(id);
      more.push({ id, name: id === auto ? '이 방의 진행형 자료' : '이 방 자료', desc: '', on: true, auto: id === auto, origin: null });
    }
    return more.length ? [...out, ...more] : out;
  }
  // 화면이나 내보내기에서 고치기 전에 모든 카드에 팩을 적어 둔다
  function ensure(room) {
    room.lorebook = arr(room.lorebook);
    room.lorePacks = packs(room);
    for (const c of room.lorebook) {
      if (!c) continue;
      if (!c.packId) c.packId = packIdOf(room, c);
      if (!c.id) c.id = newCardId();
    }
    return room.lorePacks;
  }
  function autoPack(room) {
    ensure(room);
    const id = autoId(room);
    let p = room.lorePacks.find((x) => x.id === id);
    if (!p) room.lorePacks.push((p = { id, name: '이 방의 진행형 자료', desc: '', on: true, auto: true, origin: null }));
    return p;
  }
  // 다른 방이 가진 자동 팩은 원본처럼 이 방에서 쓰지 않는다
  const live = (p) => p.on !== false && !(p.owner && p.auto);
  const cardsOf = (room, packId) => arr(room?.lorebook).filter((c) => c && packIdOf(room, c) === packId);
  const sharedOn = (room) => !arr(room?.lorePacksOff).includes(SHARED);

  const isSpeech = (c) => c?.type === 'speech' || Boolean(c?.speech);
  const usable = (c) => Boolean(c && c.enabled !== false && !isSpeech(c) && trim(c.body));
  // 켜진 팩의 켜진 카드. 팩 순서와 카드 순서를 지킨다
  function activeCards(room, prefs = null) {
    const on = new Map(packs(room).filter(live).map((p, i) => [p.id, i]));
    const own = arr(room?.lorebook).filter((c) => usable(c) && on.has(packIdOf(room, c)));
    own.sort((a, b) => on.get(packIdOf(room, a)) - on.get(packIdOf(room, b)));
    return [...own, ...(sharedOn(room) ? arr(prefs?.globalLorebook).filter(usable) : [])];
  }
  // 정리 AI가 보는 카드: 켜진 팩과 이 방의 자동 팩
  function writable(room) {
    const auto = autoId(room);
    const ids = new Set(packs(room).filter((p) => live(p) || p.id === auto).map((p) => p.id));
    return arr(room?.lorebook).filter((c) => c && ids.has(packIdOf(room, c)));
  }

  // ==================== 원본 기록에서 읽기 ====================
  const TYPE_IN = { world: 'lore', location: 'place', object: 'item', identity: 'character' };
  function typeIn(v) {
    const t = trim(v).toLowerCase() || 'other';
    return TYPE_IN[t] || (TYPE_LABEL[t] ? t : /^(char|인물)/.test(t) ? 'character' : /^장소/.test(t) ? 'place' : /^규칙/.test(t) ? 'rule' : t);
  }
  const typeLabel = (t) => TYPE_LABEL[t] || TYPE_LABEL.other;
  function speechOf(r) {
    if (!r || typeof r !== 'object') return null;
    const [speaker, target, address] = [r.speaker, r.target, r.address].map(trim);
    return speaker && target && address ? { speaker, target, address, register: trim(r.register) || 'other', note: trim(r.note), effectiveTurnSeq: Number(r.effectiveTurnSeq) || 0, revision: Number(r.revision) || 1 } : null;
  }
  const speechText = (s) => `${s.speaker} → ${s.target}: “${s.address}”${REG[s.register] && s.register !== 'other' ? ` · ${REG[s.register]}` : ''}${s.note ? ` · ${s.note}` : ''}`;
  // 자료집 기록 하나를 이 방의 팩 줄로 만든다
  const packRow = (lib, { on = true, chatId = '' } = {}) => ({ id: String(lib.scopeId), name: trim(lib.name || lib.packName) || '자료집', desc: trim(lib.description), on, auto: lib.autoManaged === true, origin: lib.copyOrigin && typeof lib.copyOrigin === 'object' ? lib.copyOrigin : null, ...(trim(lib.ownerChatId) ? (chatId && trim(lib.ownerChatId) !== chatId ? { owner: trim(lib.ownerChatId) } : {}) : { shared: true }) });
  // 가져온 팩을 방에 옮긴다. 백업에 없는 이 방의 팩은 카드가 남아 있으면 그대로 둔다
  function joinPacks(room, next, was = null, addOnly = false) {
    if (!arr(next).length && !arr(room.lorePacks).length) return;
    const now = arr(room.lorePacks);
    const ids = new Set(arr(next).map((p) => p.id));
    const gone = new Set(arr(was).map((p) => p.id));
    const used = new Set(arr(room.lorebook).map((c) => c?.packId));
    if (addOnly) room.lorePacks = [...now, ...arr(next).filter((p) => !now.some((x) => x.id === p.id)).map((p) => ({ ...p }))];
    else room.lorePacks = [...arr(next).map((p) => ({ ...p })), ...now.filter((p) => !ids.has(p.id) && (used.has(p.id) || !gone.has(p.id)) && !(isAutoPack(p) && !used.has(p.id)))];
  }

  // ==================== 글 길이 단계 ====================
  function cutAtSentence(text, keep) {
    let end = 0;
    for (const m of text.slice(0, keep + 1).matchAll(/(?:[^\s\d.]\.|[^\s][!?。！？])["'”’」』)\]]*(?=\s)/g)) end = m.index + m[0].length;
    return end && end * 2 >= keep ? `${text.slice(0, end)}…` : `${text.slice(0, keep).trimEnd()}…`;
  }
  function textAt(c, level = 'full') {
    const full = trim(c?.body);
    const compact = c?.compact === undefined ? full : trim(c.compact);
    const micro = c?.micro === undefined ? full : trim(c.micro);
    if (level === 'full') return full || compact || micro;
    if (level === 'micro') return micro || (compact || full).slice(0, 420);
    return compact || (full.length > 1000 ? cutAtSentence(full, 1000) : full) || micro;
  }

  // ==================== 관련도 ====================
  const COMMON = new Set(['그리고', '하지만', '그래서', '그러나', '그런데', '지금', '현재', '오늘', '어제', '내일', '정도', '때문', '대한', '하는', '했다', '한다', '있다', '없다', '된다', '되어', '있는', '없는', '에게', '에서', '으로', '로서', '같이', '그냥', '정말', '너무', '다시', '이미', '직접', '최신', '사실', '상태', '장면', '내용', '말함', '확정', '미확정', '자동', '금지', '유지', '사용자', '캐릭터', 'user', 'assistant']);
  const termsOf = (low) => [...new Set((low.match(/[\p{L}\p{N}_'-]{2,}/gu) || []).filter((w) => !COMMON.has(w) && !/^\d+$/.test(w)))];
  const scrub = (v) => String(v || '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/^\s*\[\/\/\]:\s*#.*$/gm, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').toLowerCase();

  function similarity(a, b) {
    [a, b] = [a, b].map((x) => String(x || '').toLowerCase().replace(/\s+/g, ''));
    if (!a || !b) return 0;
    if (a === b) return 1;
    const bag = (s) => {
      const m = new Map();
      if (s.length === 1) return m.set(s, 1);
      for (let i = 0; i < s.length - 1; i++) {
        const g2 = s.slice(i, i + 2);
        m.set(g2, (m.get(g2) || 0) + 1);
        if (i + 3 <= s.length) { const g3 = s.slice(i, i + 3); m.set(g3, (m.get(g3) || 0) + 0.5); }
      }
      return m;
    };
    const A = bag(a), B = bag(b);
    let overlap = 0, union = 0;
    for (const k of new Set([...A.keys(), ...B.keys()])) {
      overlap += Math.min(A.get(k) || 0, B.get(k) || 0);
      union += Math.max(A.get(k) || 0, B.get(k) || 0);
    }
    return union > 0 ? Math.min(1, (overlap / union) * 1.18) : 0;
  }
  // 키워드 한 칸의 뜻: "가 && 나"는 둘 다 나올 때, "~가"는 비슷한 말도, 그 밖에는 그대로 나올 때
  function triggerHit(keywords, low) {
    let score = 0, matched = '', words = null;
    for (const raw of arr(keywords)) {
      const t = trim(raw);
      if (!t) continue;
      if (t.includes('&&')) {
        const all = t.split('&&').map((s) => s.trim().toLowerCase()).filter(Boolean);
        if (all.length && all.every((c) => low.includes(c)) && score < 12) { score = 12; matched = t; }
      } else if (t[0] === '~') {
        const want = t.slice(1).trim().toLowerCase();
        if (!want) continue;
        if (low.includes(want)) { if (score < 8) { score = 8; matched = t; } continue; }
        words ||= low.split(/[\s,.!?;:"'()[\]{}]+/).filter(Boolean);
        const best = words.reduce((m, w) => Math.max(m, similarity(w, want)), 0);
        if (best >= 0.72 && score < 5 * best) { score = 5 * best; matched = t; }
      } else if (low.includes(t.toLowerCase()) && score < 10) { score = 10; matched = t; }
    }
    return { score, matched };
  }
  function rank(cards, query, { near = null, picked = null, all = false } = {}) {
    const low = scrub(query);
    const terms = termsOf(low);
    const rows = [];
    for (const c of cards) {
      const hit = triggerHit(c.keywords, low);
      const title = trim(c.title).toLowerCase();
      const text = [c.title, c.type === 'lore' ? 'world' : c.type, ...arr(c.keywords), ...arr(c.aliases), c.body, c.compact].map(trim).filter(Boolean).join('\n').slice(0, 16000).toLowerCase();
      let lex = hit.score;
      if (title.length >= 2 && low.includes(title)) lex += 9;
      for (const t of terms) if (text.includes(t)) lex += title.includes(t) ? 2.8 : 0.7;
      const cos = Number(near?.get?.(String(c.id))) || 0;
      const anchor = c.anchor === true;
      const pick = Number(picked?.get?.(String(c.id))) || 0; // 기억 고르기 AI가 고른 자료
      const matched = lex >= 1.4 || cos >= NEAR || pick > 0;
      if (!all && !anchor && !matched) continue;
      rows.push({ c, anchor, matched, lex, trigger: hit.matched, score: (anchor ? 100 : 0) + lex + (cos >= NEAR ? cos * 11 : 0) + (pick >= 1 ? Math.min(pick, 1100) * 0.11 : 0) + (Number(c.priority) || 0) * 0.18 });
    }
    return rows.sort((a, b) => Number(b.anchor) - Number(a.anchor) || b.score - a.score || (Number(b.c.updatedAt) || 0) - (Number(a.c.updatedAt) || 0));
  }
  // 지금 장면과 관련된 카드. 항상 참고하는 카드(앵커)는 따로 보낸다
  function related(cards, query, { near = null, picked = null, full = false } = {}) {
    const out = [];
    let used = 0;
    for (const r of rank(cards.filter((c) => c.anchor !== true), query, { near, picked }).slice(0, MAX_RELATED)) {
      const text = (full ? ['full', 'compact', 'micro'] : ['compact', 'micro']).map((l) => textAt(r.c, l)).find((t) => t && used + t.length <= BUDGET);
      if (!text) continue;
      used += text.length;
      out.push({ ...r, text });
    }
    return out;
  }
  const line = (c, text = trim(c.body)) => `[${trim(c.title) || '자료'}]\n${text}`;

  // 호칭·말투 카드는 본문으로 보내지 않고 호칭 규칙으로 쓴다. 방에 직접 적힌 규칙이 먼저다
  function speechRows(room, have = []) {
    const taken = new Set(have.map((r) => `${fold(r?.from)}>${fold(r?.to)}`));
    const on = new Set(packs(room).filter(live).map((p) => p.id));
    const best = new Map();
    for (const c of arr(room?.lorebook)) {
      const s = c?.speech;
      if (!s?.speaker || !s.target || c.enabled === false || !on.has(packIdOf(room, c))) continue;
      const key = `${fold(s.speaker)}>${fold(s.target)}`;
      if (taken.has(key)) continue;
      const old = best.get(key)?.speech;
      const [a, b] = [s, old || {}].map((x) => [Number(x.effectiveTurnSeq) || 0, Number(x.revision) || 0]);
      if (!old || a[0] > b[0] || (a[0] === b[0] && a[1] >= b[1])) best.set(key, c);
    }
    return [...best.values()].map((c) => ({ id: `lore:${c.id}`, from: c.speech.speaker, to: c.speech.target, address: c.speech.address || '', reg: REG[c.speech.register] || '', note: c.speech.note || '', fromLore: true }));
  }

  // ==================== 독립 사본 ====================
  const origin = ({ room = null, name = '', pack, card = null, mode = 'copy' }) => ({ sourceRoomId: String(room?.sourceChatId || room?.id || ''), sourceApiChatId: String(room?.apiChatId || room?.sourceChatId || room?.id || ''), sourceRoomName: name, sourcePackId: String(pack?.id || ''), sourcePackName: String(pack?.name || ''), ...(card ? { sourceEntryId: String(card.id || '') } : {}), copiedAt: new Date().toISOString(), mode });
  function copyCard(c, from, packId) {
    const { auto, autoSig, autoKey, ...rest } = JSON.parse(JSON.stringify(c));
    return { ...rest, id: newCardId(), packId, origin: from, updatedAt: Date.now(), ...(rest.speech ? { speech: { ...rest.speech, effectiveTurnSeq: 0 } } : {}) };
  }
  const meaning = (c) => JSON.stringify([trim(c.title), c.type, arr(c.keywords), textAt(c), textAt(c, 'compact'), textAt(c, 'micro'), c.anchor === true, c.enabled !== false, c.speech ? { ...c.speech, effectiveTurnSeq: 0 } : null]);

  global.DearestLorePacks = { SHARED, TYPE_LABEL, REG, newPackId, newCardId, isAutoPack, autoId, ownId, packIdOf, typeIn, typeLabel, speechOf, speechText, packRow, joinPacks, packs, ensure, autoPack, cardsOf, sharedOn, isSpeech, usable, activeCards, writable, textAt, rank, related, line, triggerHit, speechRows, origin, copyCard, meaning, fold };
})(typeof window !== 'undefined' ? window : globalThis);
