// 크랙 RP 도우미 백업 JSON을 손실 없이 가져오고 내보낸다.
// 가져온 파일은 받은 그대로 이 기기에 두고, 내보낼 때는 디어리스트에서 실제로 바뀐 값만 그 자리에 끼워 넣는다.
// 그래서 앱이 모르는 필드, 키 순서, 숫자 표기, 공백이 모두 남고, 바뀐 것이 없으면 원본과 바이트까지 같다.
(function (global) {
  'use strict';

  const LISTS = ['rooms', 'characterLibraries', 'cognitionRooms', 'runtime', 'autoHistory'];
  const ID_KEY = { rooms: 'chatId', characterLibraries: 'scopeId', cognitionRooms: 'id', runtime: 'id', autoHistory: 'id' };
  const NAME = { rooms: '채팅방', characterLibraries: '설정집', cognitionRooms: '인지 방', runtime: '작업 기록', autoHistory: '자동기억 이력' };
  const CHUNK = 8 * 1024 * 1024;
  const plain = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  const arr = (v) => (Array.isArray(v) ? v : []);
  const str = (v) => String(v ?? '');
  const trim = (v) => str(v).trim();
  const fold = (v) => str(v).normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const uuid = () => (global.crypto?.randomUUID ? global.crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 14)}`);
  const pause = () => new Promise((r) => setTimeout(r, 0));
  const RP = () => global.DearestRpHelper;
  const ORG = () => global.DearestOrganizer;

  function same(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b || !a || !b || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => has(b, k) && same(a[k], b[k]));
  }

  // ==================== 1. 파일 훑기: 큰 파일을 통째로 올리지 않고 항목의 위치만 찾는다 ====================
  async function scan(blob, onProgress) {
    const members = [];
    let depth = 0, inStr = false, esc = false, expect = 'root', last = -1, cur = null, item = -1, keyStart = -1, keyBytes = [], wantItem = false;
    const broken = () => new Error('백업 JSON을 읽지 못했습니다. 파일이 잘렸거나 JSON 문법이 올바르지 않습니다.');
    const endItem = (comma) => {
      if (item >= 0) cur.items.push([item, last + 1]);
      else if (comma || cur.items.length) throw broken();
      item = -1;
    };
    for (let base = 0; base < blob.size; base += CHUNK) {
      const b = new Uint8Array(await blob.slice(base, base + CHUNK).arrayBuffer());
      let i = base === 0 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 3 : 0;
      for (; i < b.length; i++) {
        const c = b[i];
        if (inStr) {
          if (esc) esc = false;
          else if (c === 92) esc = true;
          else if (c === 34) {
            inStr = false;
            last = base + i;
            if (keyStart >= 0) {
              cur = { key: JSON.parse(`"${new TextDecoder().decode(new Uint8Array(keyBytes))}"`), ks: keyStart, start: -1, end: -1 };
              keyStart = -1;
              expect = 'colon';
            }
            continue;
          }
          if (keyStart >= 0) keyBytes.push(c);
          continue;
        }
        if (c === 32 || c === 10 || c === 13 || c === 9) continue;
        const at = base + i;
        if (expect === 'root') {
          if (c !== 123) return null; // 객체가 아닌 파일은 백업이 아니다
          depth = 1; expect = 'first'; last = at;
          continue;
        }
        if (expect === 'done') throw broken();
        if (depth === 1) {
          if (expect === 'first' || expect === 'key') {
            if (c === 34) { inStr = true; keyStart = at; keyBytes = []; continue; }
            if (c === 125 && expect === 'first') { depth = 0; expect = 'done'; last = at; continue; }
            throw broken();
          }
          if (expect === 'colon') {
            if (c !== 58) throw broken();
            expect = 'value'; last = at;
            continue;
          }
          if (c === 44 || c === 125) {
            if (cur.start < 0) throw broken();
            cur.end = last + 1;
            members.push(cur);
            expect = c === 44 ? 'key' : 'done';
            if (c === 125) depth = 0;
            last = at;
            continue;
          }
          if (cur.start < 0) {
            cur.start = at;
            if (c === 91) { cur.items = []; item = -1; }
          }
        } else if (depth === 2 && cur.items) {
          if (c === 44) { endItem(true); last = at; wantItem = true; continue; }
          if (c === 93) { if (wantItem && item < 0) throw broken(); endItem(false); wantItem = false; }
          else if (item < 0) { item = at; wantItem = false; }
        }
        if (c === 34) inStr = true;
        else if (c === 123 || c === 91) depth++;
        else if (c === 125 || c === 93) depth--;
        last = at;
      }
      onProgress?.(Math.min(blob.size, base + CHUNK), blob.size);
      await pause();
    }
    if (expect !== 'done') throw broken();
    return { members, close: last };
  }

  const member = (index, key) => index.members.findLast ? index.members.findLast((m) => m.key === key) : [...index.members].reverse().find((m) => m.key === key);
  const textAt = async (blob, s, e) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await blob.slice(s, e).arrayBuffer());
  const parseText = (t) => {
    try { return JSON.parse(t); } catch (_) { throw new Error('백업 JSON을 읽지 못했습니다. 파일이 잘렸거나 JSON 문법이 올바르지 않습니다.'); }
  };

  // 목록 하나를 항목마다 읽는다. keep이 거짓이면 문법과 ID만 확인하고 내용은 버린다
  async function readList(blob, m, keep, visit) {
    const out = [];
    let buf = null, from = 0, to = 0, seen = 0;
    for (const [s, e] of m.items) {
      if (!buf || e > to) {
        from = s;
        to = Math.min(m.end, Math.max(e, s + CHUNK));
        buf = new Uint8Array(await blob.slice(from, to).arrayBuffer());
        await pause();
      }
      const v = parseText(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buf.subarray(s - from, e - from)));
      visit?.(v, seen++);
      if (keep) out.push(v);
    }
    return out;
  }

  // ==================== 2. 원본과 같은 검사 (crValidateManagerBackup, crValidateCognitionBackup) ====================
  function validate(d, ids) {
    const schema = Number(d.backupSchema ?? 1);
    if (!Number.isInteger(schema) || schema < 1 || schema > 3) throw new Error(`지원하지 않는 백업 schema입니다: ${d.backupSchema}`);
    for (const k of ['rooms', 'characterLibraries']) if (!Array.isArray(d[k])) throw new Error(`백업의 ${k} 배열이 올바르지 않습니다.`);
    for (const k of LISTS) {
      const seen = new Set();
      for (const id of ids[k] || []) {
        if (!id || seen.has(id)) throw new Error(`백업의 ${NAME[k]} ID가 비어 있거나 중복됐습니다.`);
        seen.add(id);
      }
    }
    d.rooms.forEach((room, i) => {
      const at = `백업 채팅방 ${i + 1}`;
      if (!plain(room) || !Array.isArray(room.slots)) throw new Error(`${at}의 slots 배열이 올바르지 않습니다.`);
      const slotIds = new Set();
      room.slots.forEach((slot, n) => {
        const id = str(slot?.id);
        if (!plain(slot) || !id || slotIds.has(id)) throw new Error(`${at}의 슬롯 ${n + 1} ID가 비어 있거나 중복됐습니다.`);
        if (typeof slot.content !== 'string') throw new Error(`${at}의 슬롯 ${n + 1} 본문 형식이 올바르지 않습니다.`);
        if (slot.aliases != null && !Array.isArray(slot.aliases)) throw new Error(`${at}의 슬롯 별칭 배열이 올바르지 않습니다.`);
        slotIds.add(id);
      });
      for (const k of ['activeLorePackIds', 'speechRelations', 'relationships', 'relationshipHeld', 'relationshipHeldResolved', 'autoLogPinnedKeys', 'autoLogExcludedKeys', 'manualLogSelectedKeys', 'timeline', 'threads'])
        if (room[k] != null && !Array.isArray(room[k])) throw new Error(`${at}의 ${k} 배열이 올바르지 않습니다.`);
      for (const k of ['loreConfig', 'loreAutomation']) if (room[k] != null && !plain(room[k])) throw new Error(`${at}의 자료 설정 구조가 올바르지 않습니다.`);
      if (arr(room.threads).some((t) => !plain(t) || typeof t.title !== 'string' || (t.who != null && !Array.isArray(t.who)))) throw new Error(`${at}의 복선 · 약속 형식이 올바르지 않습니다.`);
      const pairs = new Set();
      for (const r of arr(room.relationships)) {
        const bad = !plain(r) || ['speaker', 'target', 'current', 'trajectory', 'unresolved'].some((k) => typeof r[k] !== 'string');
        const pair = bad ? '' : `${fold(r.speaker)}→${fold(r.target)}`;
        if (bad || !r.speaker.trim() || !r.target.trim() || !r.current.trim() || fold(r.speaker) === fold(r.target) || pairs.has(pair)) throw new Error(`${at}의 관계 기록 형식이 올바르지 않습니다.`);
        pairs.add(pair);
      }
    });
    d.characterLibraries.forEach((lib, i) => {
      const at = `백업 설정집 ${i + 1}`;
      if (!plain(lib)) throw new Error(`${at}의 구조가 올바르지 않습니다.`);
      const present = ['entries', 'lore', 'characters', 'extras'].filter((k) => has(lib, k));
      if (!present.length) throw new Error(`${at}에 자료 배열이 없습니다.`);
      for (const k of present) {
        if (!Array.isArray(lib[k]) || lib[k].length > 5000) throw new Error(`${at}의 ${k} 배열이 올바르지 않습니다.`);
        const itemIds = new Set();
        const main = k === 'entries' || k === 'lore';
        lib[k].forEach((it, n) => {
          const one = `${at}의 ${k} ${n + 1}`;
          if (!plain(it)) throw new Error(`${one} 구조가 올바르지 않습니다.`);
          if ((it.id != null && typeof it.id !== 'string') || (main && !trim(it.id))) throw new Error(`${one} ID가 올바르지 않습니다.`);
          if (it.id) { if (itemIds.has(it.id)) throw new Error(`${at}의 ${k} 카드 ID가 중복됐습니다: ${it.id}`); itemIds.add(it.id); }
          if ((it.summary != null && !plain(it.summary)) || (it.inject != null && !plain(it.inject)) || (it.content != null && typeof it.content !== 'string')) throw new Error(`${one} 본문 형식이 올바르지 않습니다.`);
          if (main && !trim(it.summary?.full || it.inject?.full || it.full || it.content || it.text || it.body) && !plain(it.speechRule)) throw new Error(`${one} 본문 또는 호칭 규칙이 비어 있습니다.`);
        });
      }
    });
    for (const c of arr(d.cognitionRooms)) {
      const bad = (why) => { throw new Error(`백업의 ${why}`); };
      const st = c?.state;
      if (!plain(c) || typeof c.id !== 'string' || !c.id.trim() || !Array.isArray(c.actors) || !Array.isArray(c.facts) || !plain(st) || !plain(st.knowledge) || !Array.isArray(st.concealments) || !Array.isArray(st.present)) bad('인지 기록 구조가 올바르지 않습니다.');
      for (const a of c.actors) if (!plain(a) || typeof a.id !== 'string' || !a.id.trim() || !trim(a.name)) bad('인물 ID 또는 이름이 올바르지 않습니다.');
      for (const f of c.facts) if (!plain(f) || typeof f.id !== 'string' || !f.id.trim() || !trim(f.content)) bad('정보 ID 또는 본문이 올바르지 않습니다.');
      const A = new Set(c.actors.map((a) => a.id));
      const F = new Set(c.facts.map((f) => f.id));
      if (A.size !== c.actors.length || F.size !== c.facts.length) bad('인물 또는 정보 ID가 중복됐습니다.');
      if (st.present.some((a) => !A.has(a))) bad('현장 인물 참조가 올바르지 않습니다.');
      for (const [aid, row] of Object.entries(st.knowledge)) {
        if (!plain(row)) bad('인지 상태 묶음이 객체가 아닙니다.');
        for (const [fid, k] of Object.entries(row)) if (!A.has(aid) || !F.has(fid) || !['aware', 'unaware', 'unverified'].includes(k)) bad('인지 상태 참조가 올바르지 않습니다.');
      }
      const seen = new Set();
      for (const x of st.concealments) {
        const key = `${x?.holderId}/${x?.targetId}/${x?.factId}`;
        if (!plain(x) || !A.has(x.holderId) || !A.has(x.targetId) || !F.has(x.factId) || x.holderId === x.targetId || seen.has(key)) bad('은폐 관계 참조가 올바르지 않거나 중복됐습니다.');
        seen.add(key);
      }
    }
    if (d.guides != null && !plain(d.guides)) throw new Error('백업의 공용 지침 구조가 올바르지 않습니다.');
  }

  // 백업 파일을 연다. RP 도우미 백업이 아니면 null (자료집 팩, 재정리 JSON은 기존 경로가 읽는다)
  async function open(file, onProgress) {
    let index;
    try { index = await scan(file, onProgress); } catch (e) {
      if (!/"_rpHelperBackup"/.test(await file.slice(0, 4096).text())) return null;
      throw e;
    }
    const mark = index && member(index, '_rpHelperBackup');
    if (!mark || (await textAt(file, mark.start, mark.end)) !== 'true' || member(index, '_dearestSnapshot')) return null;
    const data = {};
    const ids = {};
    const owners = [];
    for (const m of index.members) {
      if (!LISTS.includes(m.key)) { data[m.key] = parseText(await textAt(file, m.start, m.end)); continue; }
      if (!m.items) { data[m.key] = parseText(await textAt(file, m.start, m.end)); if (data[m.key] !== null) throw new Error(`백업의 ${m.key} 배열이 올바르지 않습니다.`); continue; }
      const keep = m.key !== 'runtime' && m.key !== 'autoHistory';
      ids[m.key] = [];
      const rows = await readList(file, m, keep, (v) => {
        ids[m.key].push(str(v?.[ID_KEY[m.key]]));
        if (m.key === 'characterLibraries') owners.push(str(v?.ownerChatId));
      });
      if (keep) data[m.key] = rows;
    }
    validate(data, ids);
    const names = arr(data.cognitionRooms).flatMap((c) => c.actors.map((a) => [str(a.id), trim(a.name)]));
    return { file, name: file.name || '', data, names, index: { members: index.members, close: index.close, size: file.size, ids, owners } };
  }

  // ==================== 3. 이 기기에 두는 원본 (대화방 기록, 동기화와 따로) ====================
  let dbp = null;
  function db() {
    return (dbp ||= new Promise((res, rej) => {
      const q = indexedDB.open('dearest-rph-vault', 1);
      q.onupgradeneeded = () => {
        q.result.createObjectStore('files', { keyPath: 'id' });
        q.result.createObjectStore('links', { keyPath: 'roomId' });
      };
      q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); dbp = null; }; q.result.onclose = () => { dbp = null; }; res(q.result); };
      q.onerror = () => { dbp = null; rej(q.error); };
    }));
  }
  async function run(stores, mode, work) {
    const d = await db();
    return new Promise((res, rej) => {
      const tx = d.transaction(stores, mode);
      let out;
      tx.oncomplete = () => res(out?.result !== undefined || out instanceof IDBRequest ? out.result : out);
      tx.onerror = tx.onabort = () => rej(tx.error || new Error('백업 보관에 실패했습니다.'));
      out = work(...stores.map((s) => tx.objectStore(s)));
    });
  }
  // 파일을 그대로 넣지 못하는 브라우저(사파리 개인 정보 보호 창)에서는 바이트로 넣는다
  const files = async () => (await run(['files'], 'readonly', (s) => s.getAll())).map((f) => (f.blob ? f : { ...f, blob: new Blob([f.bytes], { type: 'application/json' }) }));
  const links = () => run(['links'], 'readonly', (s) => s.getAll());

  // 가져온 파일을 그대로 보관한다. 어느 방도 쓰지 않는 예전 파일은 비운다
  async function keep(doc) {
    const old = await files();
    const hit = old.find((f) => f.blob.size === doc.file.size && f.exportedAt === str(doc.data.exportedAt) && same(f.index, doc.index));
    const rec = { id: hit?.id || uuid(), name: doc.name, exportedAt: str(doc.data.exportedAt), savedAt: Date.now(), blob: hit?.blob || new Blob([doc.file], { type: 'application/json' }), index: doc.index, names: doc.names };
    const used = new Set((await links()).map((l) => l.file));
    const save = (row) => run(['files'], 'readwrite', (s) => { for (const f of old) if (f.id !== row.id && !used.has(f.id)) s.delete(f.id); s.put(row); });
    try { await save(rec); } catch (e) {
      if (e?.name === 'QuotaExceededError') throw e;
      const { blob, ...rest } = rec;
      await save({ ...rest, bytes: await blob.arrayBuffer() });
    }
    return rec.id;
  }
  const link = (roomId, fileId, chatId, base) => run(['links'], 'readwrite', (s) => s.put({ roomId, file: fileId, chatId, base: JSON.parse(JSON.stringify(base)) }));

  // ==================== 4. JSON 글자 고치기: 달라진 값의 자리만 바꾼다 ====================
  const ws = (t, i) => { while (i < t.length && /\s/.test(t[i])) i++; return i; };
  function skip(t, i) {
    if (t[i] === '"') { for (i++; t[i] !== '"'; i++) if (t[i] === '\\') i++; return i + 1; }
    if (t[i] !== '{' && t[i] !== '[') { while (i < t.length && !/[\s,}\]]/.test(t[i])) i++; return i; }
    let depth = 0;
    for (; i < t.length; i++) {
      const c = t[i];
      if (c === '"') { i = skip(t, i) - 1; continue; }
      if (c === '{' || c === '[') depth++;
      else if ((c === '}' || c === ']') && !--depth) return i + 1;
    }
    return i;
  }
  function parts(t) {
    const obj = t[0] === '{';
    const out = [];
    let i = ws(t, 1);
    while (t[i] !== (obj ? '}' : ']')) {
      const s = i;
      let key, v = i;
      if (obj) { const e = skip(t, i); key = JSON.parse(t.slice(i, e)); v = ws(t, ws(t, e) + 1); }
      const e = skip(t, v);
      out.push({ key, s, v, e });
      i = ws(t, e);
      if (t[i] === ',') i = ws(t, i + 1);
    }
    return out;
  }
  function patch(t, old, next) {
    if (old === next || same(old, next)) return t;
    const obj = plain(old) && plain(next);
    if (!obj && !(Array.isArray(old) && Array.isArray(next))) return JSON.stringify(next);
    const ps = parts(t);
    if (!ps.length) return JSON.stringify(next);
    const sep = ps.length > 1 ? t.slice(ps[0].e, ps[1].s) : ',';
    const before = (n) => (n ? t.slice(ps[n - 1].e, ps[n].s) : sep);
    const rows = [];
    if (obj) {
      const lastOf = new Map(ps.map((p, n) => [p.key, n]));
      ps.forEach((p, n) => {
        if (lastOf.get(p.key) !== n) { if (has(next, p.key)) rows.push([n, t.slice(p.s, p.e)]); return; }
        if (has(next, p.key) && next[p.key] !== undefined) rows.push([n, t.slice(p.s, p.v) + patch(t.slice(p.v, p.e), old[p.key], next[p.key])]);
      });
      const colon = t.slice(ps[0].s, ps[0].v).slice(JSON.stringify(ps[0].key).length).match(/\s*:\s*$/)?.[0] || ':';
      for (const k of Object.keys(next)) if (!has(old, k) && next[k] !== undefined) rows.push([-1, JSON.stringify(k) + colon + JSON.stringify(next[k])]);
    } else {
      const free = new Set(ps.map((_, n) => n));
      const idOf = (x) => (plain(x) && x.id != null ? x.id : undefined);
      const hit = next.map((x) => { const n = typeof x === 'object' && x ? old.findIndex((o, i) => o === x && free.has(i)) : -1; if (n >= 0) free.delete(n); return n; });
      next.forEach((x, i) => {
        if (hit[i] >= 0) return;
        let n = idOf(x) !== undefined ? old.findIndex((o, j) => free.has(j) && idOf(o) === idOf(x)) : old.findIndex((o, j) => free.has(j) && same(o, x));
        if (n < 0 && idOf(x) === undefined && next.length === old.length && free.has(i)) n = i;
        if (n >= 0) { free.delete(n); hit[i] = n; }
      });
      next.forEach((x, i) => rows.push(hit[i] >= 0 ? [hit[i], patch(t.slice(ps[hit[i]].v, ps[hit[i]].e), old[hit[i]], x)] : [-1, JSON.stringify(x === undefined ? null : x)]));
    }
    return t.slice(0, ps[0].s) + rows.map(([n, text], i) => (i ? (n > 0 ? before(n) : sep) : '') + text).join('') + t.slice(ps[ps.length - 1].e);
  }

  // ==================== 5. 디어리스트에서 바뀐 것을 원본 모양으로 ====================
  const lf = (v) => trim(v).replace(/\r\n?/g, '\n'); // 화면의 입력 칸은 줄바꿈을 \n으로 바꿔 돌려준다
  const differs = (a, b) => lf(a) !== lf(b);
  const listKey = (v) => JSON.stringify(arr(v).map(trim).filter(Boolean));
  const REG = { '존댓말': 'honorific', '반말': 'banmal', '상황별 혼용': 'mixed' };
  const regOf = (v) => REG[ORG().registerLabel(v)] || 'other';
  const CLOSE = ['done', 'broken', 'cancelled'];
  const closeType = (t) => CLOSE.find((x) => ORG().closeWord(t.kind, x) === trim(t.closed?.type || t.closedType)) || 'done';
  const KINDS = ['promise', 'schedule', 'goal', 'mystery', 'danger', 'foreshadow', 'other'];
  const LP = () => global.DearestLorePacks;
  const safeId = (v, head) => { const t = str(v); return t.startsWith(head) ? t : head + (t.replace(/[^A-Za-z0-9_-]/g, '_') + '_dearest').slice(0, 80); };

  // 목록 하나를 맞춘다: 가져왔을 때(base)와 지금(cur)을 비교해 원본(src)에 고친 값, 새 항목, 지운 항목을 옮긴다
  function mergeList(src, base, cur, { change, create, drop, strict, accept = () => true }) {
    const srcById = new Map(arr(src).map((x) => [str(x?.id), x]));
    const baseById = new Map(arr(base).filter(Boolean).map((x) => [str(x.id), x]));
    const curById = new Map(arr(cur).filter(Boolean).map((x) => [str(x.id), x]));
    let touched = false;
    const out = [];
    for (const o of arr(src)) {
      const id = str(o?.id);
      const c = curById.get(id);
      const b = baseById.get(id);
      if (!c) {
        if (strict && b) { touched = true; const left = drop?.(o); if (left) out.push(left); } else out.push(o);
        continue;
      }
      const edits = b ? change(c, b, o) : null;
      if (edits && Object.keys(edits).length) { touched = true; out.push({ ...o, ...edits }); } else out.push(o);
    }
    for (const c of arr(cur)) {
      if (!c || srcById.has(str(c.id)) || !accept(c, out)) continue;
      touched = true;
      out.push(create(c));
    }
    return touched ? out : src;
  }
  const pick = (pairs) => Object.fromEntries(pairs.filter(([on]) => on).map(([, k, v]) => [k, v]));

  // 사건 일지: 그대로인 사건은 원문 글자를 쓰고, 고친 사건과 새 사건만 원본 형식으로 적는다
  function logText(text, base, mem) {
    const cards = arr(mem.summaryCards).filter((c) => c && trim(c.summary || c.title));
    const baseCards = arr(base?.summaryCards);
    const key = (c) => `${lf(c.title)}\n${lf(c.summary)}`;
    const unchanged = cards.length === baseCards.length && cards.every((c, i) => c.id === baseCards[i].id && key(c) === key(baseCards[i]));
    const moved = differs(mem.eventLog, base?.eventLog);
    if (base && unchanged && !moved) return text;
    const src = str(text).replace(/\r\n?/g, '\n');
    const raw = new Map();
    const blocks = ORG().readLog(src);
    if (blocks.length === baseCards.length) blocks.forEach((b, i) => raw.set(baseCards[i].id, { text: src.slice(b.start, b.end).trimEnd(), key: key(baseCards[i]), date: b.date }));
    const lead = moved ? (trim(mem.eventLog) ? `${trim(mem.eventLog)}\n\n` : '') : blocks.length ? src.slice(0, blocks[0].start) : '';
    const out = cards.map((c) => {
      const r = raw.get(c.id);
      if (r && r.key === key(c)) return r.text;
      const d = ORG().cardDate(c);
      return `[${trim(d.date) || '날짜 미상'}｜${trim(d.title).replace(/[[\]\r\n]+/g, ' ') || '사건'}]\n${trim(c.summary || c.title)}`;
    });
    return lead + out.join('\n\n');
  }

  function slotsOf(room, src, base, mem, strict) {
    const src0 = arr(src?.slots);
    const fixed = (id, title, content) => ({ id, title, group: 'fixed', enabled: true, content, retentionTurns: 0, aliases: [], autoExcluded: false, autoPinned: false });
    const rest = [
      ...arr(room.characterSlots).map((c) => ({ ...c, group: 'character' })),
      ...arr(room.extraRules).map((c) => ({ ...c, group: 'extra' })),
      ...(trim(room.roomSheet) ? [{ id: 'extra-sheet', title: '방 전용 시트', content: room.roomSheet, group: 'extra', enabled: true }] : []),
    ];
    const baseRest = [...arr(base?.characterSlots), ...arr(base?.extraRules), ...(trim(base?.roomSheet) ? [{ id: 'extra-sheet', title: '방 전용 시트', content: base.roomSheet, enabled: true }] : [])];
    const make = (c) => ({ ...fixed(str(c.id) || `${c.group}-${uuid()}`, trim(c.title) || (c.group === 'character' ? '캐릭터' : '기타'), str(c.content)), group: c.group, enabled: c.enabled !== false, aliases: arr(c.keywords).map(str), autoPinned: Boolean(c.autoPinned), autoExcluded: Boolean(c.autoExcluded) });
    const list = mergeList(src0, baseRest, rest, {
      strict,
      accept: (c) => Boolean(trim(c.content)),
      create: make,
      change: (c, b) => pick([[differs(c.title, b.title), 'title', str(c.title)], [differs(c.content, b.content), 'content', str(c.content)], [(c.enabled !== false) !== (b.enabled !== false), 'enabled', c.enabled !== false], [listKey(c.keywords) !== listKey(b.keywords), 'aliases', arr(c.keywords).map(str)], ...['autoPinned', 'autoExcluded'].map((k) => [Boolean(c[k]) !== Boolean(b[k]), k, Boolean(c[k])])]),
    });
    const put = (rows, id, title, content, at) => {
      const i = rows.findIndex((s) => s?.id === id);
      if (i < 0 && !content && src) return rows; // 백업에 없던 빈 칸은 만들지 않는다
      if (i < 0) { const next = [...rows]; next.splice(at, 0, fixed(id, title, content)); return next; }
      if (rows[i].content === content) return rows;
      const next = [...rows];
      next[i] = { ...rows[i], content };
      return next;
    };
    const now = src0.find((s) => s?.id === 'currentState')?.content ?? '';
    const log = src0.find((s) => s?.id === 'logSummary')?.content ?? '';
    const baseMem = base?.rpMemory;
    let out = put(list, 'currentState', '현재 상황', !baseMem || differs(mem.currentSituation, baseMem.currentSituation) ? str(mem.currentSituation) : now, 0);
    out = put(out, 'logSummary', '사건 일지', baseMem || trim(log) ? logText(log, baseMem, mem) : logText('', null, mem), 1);
    return out;
  }

  function pinsOf(src, base, mem, text) {
    const flags = (m) => JSON.stringify(arr(m?.summaryCards).filter((c) => c?.pinned || c?.manual || c?.excluded || c?.enabled === false).map((c) => [c.title, Boolean(c.pinned), Boolean(c.excluded || c.enabled === false), Boolean(c.manual)]));
    if (base && flags(base) === flags(mem)) return {};
    const blocks = ORG().readLog(text);
    const on = (test) => blocks.filter((b) => arr(mem.summaryCards).some((c) => test(c) && trim(c.title) === trim(ORG().heading(b.date, b.title)) && trim(c.summary) === trim(b.body || b.title))).map((b) => b.key);
    const out = { autoLogPinnedKeys: on((c) => c?.pinned), autoLogExcludedKeys: on((c) => c?.excluded || c?.enabled === false), manualLogSelectedKeys: on((c) => c?.manual) };
    return Object.fromEntries(Object.entries(out).filter(([k, v]) => !same(v, src?.[k] ?? [])));
  }

  function cognitionOf(src, base, mem, apiId, strict) {
    const actorsNow = arr(mem.actors).filter((a) => trim(a?.name));
    const factsNow = arr(mem.facts).filter((f) => trim(f?.statement));
    if (!src && !actorsNow.length && !factsNow.length && !arr(mem.reviews).length) return null;
    const c0 = src || { id: apiId, historyPolicy: 'stable-user-v1', rev: 0, editRev: 0, enabled: true, actors: [], facts: [], state: { knowledge: {}, concealments: [], present: [], catalog: { actors: [], facts: [] }, evidence: {} }, tip: '', snapshots: {}, reviews: [], events: [], journal: null, lastAnalysis: '', pending: [], scanJob: null, deliveries: [], automation: null, analysisPaused: false, autoEveryOverride: null, contextMode: 'smart', updated: Number(mem.updatedAt) || Date.now() };
    const gone = { actors: new Set(), facts: new Set() };
    const auto = { actors: [], facts: [] };
    const lockedId = (a) => global.DearestRphCog.identityLocked(a);
    // 검토에서 합치거나 추적을 끝낸 인지는 원본처럼 지우지 않고 보관 표시를 한다
    const archived = new Map(arr(mem.factArchive).map((f) => [str(f.id), f]));
    const putAway = (o) => { const a = archived.get(str(o.id)); return a && { ...o, archived: true, automatic: Boolean(a.automatic), ...(a.mergedInto ? { mergedInto: a.mergedInto } : {}) }; };
    const release = (k, c) => { if (!c.userEdited && !arr(c0.state.catalog?.[k]).includes(str(c.id))) auto[k].push(str(c.id)); return !c.userEdited; };
    let actors = mergeList(c0.actors, base?.actors, actorsNow, {
      strict,
      drop: (o) => { gone.actors.add(o.id); return null; },
      change: (c, b) => pick([[differs(c.name, b.name), 'name', trim(c.name)], [listKey(c.aliases) !== listKey(b.aliases), 'aliases', arr(c.aliases).map(str)], [differs(c.role, b.role) || differs(c.profile, b.profile), 'identity', [trim(c.role), trim(c.profile)].filter(Boolean).join(' / ')], [Boolean(c.isPlayer) !== Boolean(b.isPlayer), 'isPlayer', Boolean(c.isPlayer)], [lockedId(c) !== lockedId(b), 'identityLocked', lockedId(c)], [Boolean(c.userEdited) !== Boolean(b.userEdited), 'automatic', release('actors', c)]]),
      create: (c) => { if (!c.userEdited && !c.isPlayer) auto.actors.push(str(c.id)); return { id: str(c.id) || `cg_${uuid()}`, name: trim(c.name), aliases: arr(c.aliases).map(str), isPlayer: Boolean(c.isPlayer), automatic: !c.userEdited && !c.isPlayer, archived: false, ...(trim(c.role) || trim(c.profile) ? { identity: [trim(c.role), trim(c.profile)].filter(Boolean).join(' / ') } : {}), ...(lockedId(c) ? { identityLocked: true } : {}) }; },
    });
    let facts = mergeList(c0.facts, base?.facts, factsNow, {
      strict,
      drop: (o) => { const kept = putAway(o); if (!kept) gone.facts.add(o.id); return kept || null; },
      change: (c, b) => pick([[differs(c.title, b.title), 'label', trim(c.title)], [differs(c.statement, b.statement), 'content', trim(c.statement)], [Boolean(c.pinned) !== Boolean(b.pinned), 'pinned', Boolean(c.pinned)], [Boolean(c.pinned) !== Boolean(b.pinned) || (c.enabled === false) !== (b.enabled === false), 'injectionMode', c.enabled === false ? 'exclude' : c.pinned ? 'always' : 'auto'], [differs(c.type || 'other', b.type || 'other'), 'type', c.type || 'other'], [Boolean(c.userEdited) !== Boolean(b.userEdited), 'automatic', release('facts', c)]]),
      create: (c) => { if (!c.userEdited) auto.facts.push(str(c.id)); return { id: str(c.id) || `cg_${uuid()}`, label: trim(c.title) || trim(c.statement).slice(0, 40), content: trim(c.statement), type: trim(c.type) || 'other', automatic: !c.userEdited, archived: false, injectionMode: c.enabled === false ? 'exclude' : c.pinned ? 'always' : 'auto', pinned: Boolean(c.pinned) }; },
    });

    const away = [...archived.values()].filter((f) => trim(f.content) && !facts.some((x) => str(x.id) === str(f.id)));
    if (away.length) facts = [...facts, ...away];

    // 누가 무엇을 아는지: 인물 이름을 원본의 번호로 되돌리고, 달라진 칸만 고친다
    const idOf = new Map();
    for (const a of actors) if (!a.archived) for (const n of [...arr(a.aliases)].reverse().concat(a.name)) if (trim(n)) idOf.set(fold(n), a.id);
    for (const a of actors) if (!a.archived) idOf.set(fold(a.name), a.id);
    const actorId = (name) => {
      const k = fold(name);
      if (!k) return '';
      if (!idOf.has(k)) { const made = { id: `cg_${uuid()}`, name: trim(name), aliases: [], isPlayer: false, automatic: true, archived: false }; auto.actors.push(made.id); actors = [...actors, made]; idOf.set(k, made.id); }
      return idOf.get(k);
    };
    const NOTE = { misbelieves: 'believes', knowsPart: 'part' };
    const COARSE = { knows: 'aware', doesNotKnow: 'unaware', knowsPart: 'unverified', suspects: 'unverified', heardOnly: 'unverified', denies: 'unaware', misbelieves: 'unaware', forgot: 'unaware' };
    const cells = (f) => {
      const m = new Map();
      for (const [k] of ORG().KNOW) for (const row of arr(f?.[k])) {
        const who = trim(typeof row === 'string' ? row : row?.who);
        if (who && !m.has(fold(who))) m.set(fold(who), { who, kind: k, note: NOTE[k] ? trim(row?.[NOTE[k]]).slice(0, 300) : '' });
      }
      return m;
    };
    const hides = (f) => new Map(arr(f?.concealments).filter((x) => x && x.active !== false && trim(x.hider) && trim(x.target) && fold(x.hider) !== fold(x.target)).map((x) => [`${fold(x.hider)}|${fold(x.target)}`, x]));
    const scopeOf = (x) => { const t = trim(x.scope ?? '') || trim(x.strategy); return t === '숨김' || t === '은폐' ? '' : t; };
    const s0 = c0.state;
    const knowledge = { ...s0.knowledge };
    const detail = { ...(s0.knowledgeDetail || {}) };
    let conceal = s0.concealments;
    let knowTouched = false;
    const setCell = (aid, fid, cell) => {
      knowTouched = true;
      knowledge[aid] = { ...(knowledge[aid] || {}), [fid]: cell ? COARSE[cell.kind] : 'unverified' };
      const row = { ...(detail[aid] || {}) };
      delete row[fid];
      if (cell && cell.kind !== 'knows' && cell.kind !== 'doesNotKnow') row[fid] = cell.note ? { kind: cell.kind, note: cell.note } : { kind: cell.kind };
      if (Object.keys(row).length) detail[aid] = row; else delete detail[aid];
    };
    const baseFact = new Map(arr(base?.facts).map((f) => [str(f.id), f]));
    for (const f of factsNow) {
      const fid = str(f.id);
      if (!facts.some((x) => x.id === fid)) continue;
      const b = baseFact.get(fid);
      const was = cells(b);
      const now = cells(f);
      for (const [k, v] of now) { const o = was.get(k); if (!o || o.kind !== v.kind || o.note !== v.note) setCell(actorId(v.who), fid, v); }
      for (const [k, v] of was) if (!now.has(k) && idOf.has(k)) setCell(idOf.get(k), fid, null);
      const hw = hides(b);
      const hn = hides(f);
      for (const [k, v] of hn) {
        const o = hw.get(k);
        if (o && scopeOf(o) === scopeOf(v) && trim(o.publicName) === trim(v.publicName)) continue;
        const [holderId, targetId] = [actorId(v.hider), actorId(v.target)];
        if (holderId === targetId) continue;
        const i = conceal.findIndex((x) => x.holderId === holderId && x.targetId === targetId && x.factId === fid);
        conceal = i < 0 ? [...conceal, { holderId, targetId, factId: fid, active: true, scope: scopeOf(v), publicName: trim(v.publicName) }] : conceal.map((x, n) => (n === i ? { ...x, active: true, scope: scopeOf(v), publicName: trim(v.publicName) } : x));
      }
      for (const [k, v] of hw) if (!hn.has(k)) {
        const [h, t] = [idOf.get(fold(v.hider)), idOf.get(fold(v.target))];
        conceal = conceal.map((x) => (x.holderId === h && x.targetId === t && x.factId === fid ? { ...x, active: false } : x));
      }
    }
    if (gone.actors.size || gone.facts.size) {
      knowTouched = true;
      for (const m of [knowledge, detail]) for (const a of Object.keys(m)) {
        if (gone.actors.has(a)) { delete m[a]; continue; }
        if (Object.keys(m[a]).some((f) => gone.facts.has(f))) m[a] = Object.fromEntries(Object.entries(m[a]).filter(([f]) => !gone.facts.has(f)));
      }
      conceal = conceal.filter((x) => !gone.actors.has(x.holderId) && !gone.actors.has(x.targetId) && !gone.facts.has(x.factId));
    }
    const extra = {};
    for (const k of ['reviews', 'heldResolved', 'factHistory']) if (!same(arr(mem[k]), arr(base?.[k]))) extra[k] = arr(mem[k]);
    const pickOf = (m) => (m?.factPick === 'pick' ? 'pick' : 'all');
    if (pickOf(mem) !== pickOf(base)) extra.selectMode = pickOf(mem);
    const wasHere = new Map(arr(base?.actors).map((a) => [str(a.id), Boolean(a.present)]));
    let present = s0.present.filter((a) => !gone.actors.has(a));
    for (const a of actorsNow) if (Boolean(a.present) !== Boolean(wasHere.get(str(a.id)))) present = a.present ? [...new Set([...present, str(a.id)])] : present.filter((x) => x !== str(a.id));
    if (same(present, s0.present)) present = s0.present;
    if (actors === c0.actors && facts === c0.facts && !knowTouched && conceal === s0.concealments && present === s0.present && !Object.keys(extra).length) return c0;
    const cat = plain(s0.catalog) ? s0.catalog : {};
    const catalog = { ...cat };
    for (const k of ['actors', 'facts']) {
      const next = [...arr(cat[k]).filter((x) => !gone[k].has(x)), ...auto[k]];
      if (!same(next, arr(cat[k]))) catalog[k] = next;
    }
    const state = { ...s0, knowledge: knowTouched ? knowledge : s0.knowledge, concealments: conceal, present, catalog };
    if (Object.keys(detail).length) state.knowledgeDetail = detail; else delete state.knowledgeDetail;
    return { ...c0, ...extra, actors, facts, state, updated: Number(mem.updatedAt) || Date.now() };
  }

  // 자료집: 카드마다 제 자료집의 제자리에서 고친다
  function libsOf(room, src, base, libs, chatId, apiId, strict) {
    const stamp = Date.now();
    const iso = new Date(stamp).toISOString();
    const typeOut = (t) => (t === 'lore' ? 'world' : t || 'other');
    const words = (c) => arr(c.keywords).map(trim).filter(Boolean);
    const level = (c, k) => (c[k] === undefined ? trim(c.body) : trim(c[k]));
    // 정리가 만든 뒤 손으로 고친 카드는 원본처럼 자동 갱신에서 떼어 보호한다
    const autoOf = (c) => ORG().loreEditable(c);
    const protOf = (c) => Boolean(c.prot || (c.auto && !autoOf(c)));
    const ruleOf = (c, o = null) => ({ ...(o || {}), speaker: trim(c.speech.speaker), target: trim(c.speech.target), address: trim(c.speech.address), register: c.speech.register || 'other', note: trim(c.speech.note), effectiveTurnSeq: Number(c.speech.effectiveTurnSeq) || 0, revision: Number(c.speech.revision) || 1 });
    const edit = (c, b, o) => {
      const body = !c.speech && differs(c.body, b.body);
      const short = ['compact', 'micro'].filter((k) => !c.speech && (differs(level(c, k), level(b, k)) || (body && c[k] === undefined)));
      const e = pick([
        [differs(c.title, b.title), 'name', trim(c.title)], [c.type !== b.type, 'type', typeOut(c.type)], [!same(words(c), words(b)), 'triggers', words(c)],
        [Boolean(c.anchor) !== Boolean(b.anchor), 'anchor', Boolean(c.anchor)], [(c.enabled !== false) !== (b.enabled !== false), 'enabled', c.enabled !== false],
        [autoOf(c) !== autoOf(b), 'autoManaged', autoOf(c)], [protOf(c) !== protOf(b), 'userProtected', protOf(c)],
        [c.speech && !same(c.speech, b.speech), 'speechRule', c.speech ? ruleOf(c, o.speechRule) : null], [!c.speech && Boolean(b.speech), 'speechRule', null],
      ]);
      if (body || short.length) {
        const full = trim(c.body);
        const fix = { ...(body ? { full } : {}), ...Object.fromEntries(short.map((k) => [k, level(c, k)])) };
        const had = ['summary', 'inject'].filter((k) => plain(o[k]));
        for (const k of had) e[k] = { ...o[k], ...fix };
        if (!had.length && short.length) for (const k of ['summary', 'inject']) e[k] = { full, compact: level(c, 'compact'), micro: level(c, 'micro') };
        if (body) for (const k of ['full', 'content', 'text', 'body']) if (typeof o[k] === 'string' && trim(o[k]) === trim(b.body)) e[k] = full;
        if (o.embedding) e.embedding = null;
      }
      if (Object.keys(e).length) e.updatedAt = stamp;
      return e;
    };
    // 다른 팩에서 떼어 온 카드는 원래 카드의 나머지 칸도 이어받는다
    const entryAt = (id) => { for (const l of libs) for (const k of ['entries', 'lore']) { const hit = arr(l[k]).find((e) => str(e?.id) === id); if (hit) return hit; } return null; };
    const make = (c) => {
      const tiers = { full: trim(c.body), compact: level(c, 'compact'), micro: level(c, 'micro') };
      const from = c.origin?.sourceEntryId ? entryAt(str(c.origin.sourceEntryId)) : null;
      return { entities: arr(c.aliases).map(trim).filter(Boolean), notes: '', evidence: '', exactQuote: trim(c.quote), quoteSpeaker: '', quoteTarget: '', sceneContext: '', sceneLocation: '', sceneDate: '', ...(from || {}), id: safeId(c.id || uuid(), 'lore-entry:'), name: trim(c.title) || '자료', type: c.speech ? 'speech' : typeOut(c.type), triggers: words(c), summary: tiers, inject: tiers, anchor: !c.speech && Boolean(c.anchor), enabled: c.enabled !== false, priority: Number(c.priority) || 0, updatedAt: Number(c.updatedAt) || stamp, speechRule: c.speech ? ruleOf(c) : null, autoManaged: autoOf(c), ...(c.origin ? { copyOrigin: c.origin } : {}), userProtected: protOf(c), autoLoreKey: str(c.autoKey), sourceMessageIds: [], sourceHash: '', lastSeenMessageId: '', embedding: null };
    };

    // 카드마다 들어 있는 팩을 찾는다. 팩이 적히지 않은 예전 카드는 같은 번호의 카드가 있는 자료집으로 본다
    const byId = new Map(libs.map((l) => [str(l.scopeId), l]));
    const home = new Map(libs.flatMap((l) => ['entries', 'lore', 'characters', 'extras'].flatMap((k) => arr(l[k]).map((e) => [str(e?.id), str(l.scopeId)]))));
    const autoOwn = str(libs.find((l) => l.autoManaged && !l.copyOrigin && l.ownerChatId === chatId)?.scopeId) || `lore:auto:${chatId}`;
    const fix = (id) => (byId.has(id) ? id : id === LP().autoId(room) ? autoOwn : id.startsWith('lore:') ? id : safeId(id, 'lore:'));
    const packOf = (c) => fix(str(c.packId) || home.get(str(c.id)) || LP().packIdOf(room, c));
    const cards = arr(room.lorebook).filter((c) => c && (trim(c.body) || c.speech));
    const rows = new Map();
    for (const p of LP().packs(room)) rows.set(fix(str(p.id)), p);
    for (const c of cards) if (!rows.has(packOf(c))) rows.set(packOf(c), { name: '자료집', on: true });
    const baseRow = new Map(arr(base?.lorePacks).map((p) => [str(p.id), p]));
    const stored = new Set(arr(room.lorePacks).map((p) => fix(str(p.id))));

    const gone = [];
    const out = [];
    for (const lib of libs) {
      const id = str(lib.scopeId);
      const row = rows.get(id);
      if (!row) { if (strict && baseRow.has(id) && Array.isArray(room.lorePacks)) gone.push(id); else out.push(lib); continue; }
      const old = baseRow.get(id);
      const mine = cards.filter((c) => packOf(c) === id);
      const was = old || !base ? arr(base?.loreCards).filter((c) => str(c.packId) === id || (!c.packId && home.get(str(c.id)) === id)) : RP().parseRpHelperFile({ _rpHelperBackup: true, rooms: [], characterLibraries: [lib] }).allLoreCards;
      let next = lib;
      const lists = ['entries', 'lore', 'characters', 'extras'].filter((k) => Array.isArray(lib[k]));
      const all = new Set(lists.flatMap((k) => lib[k].map((e) => str(e?.id))));
      const wasIds = new Set(was.map((c) => str(c.id)));
      for (const k of lists) {
        const ids = new Set(lib[k].map((e) => str(e?.id)));
        const fresh = k === lists[0] ? mine.filter((c) => !all.has(str(c.id)) && !all.has(safeId(c.id, 'lore-entry:')) && !(strict && wasIds.has(str(c.id)))) : [];
        const list = mergeList(lib[k], was.filter((c) => ids.has(str(c.id))), [...mine.filter((c) => ids.has(str(c.id))), ...fresh], { strict, change: edit, create: make });
        if (list !== lib[k]) next = { ...next, [k]: list };
      }
      const named = pick([[old && differs(row.name, old.name), 'name', trim(row.name)], [old && differs(row.desc, old.desc), 'description', trim(row.desc)]]);
      if (next !== lib || Object.keys(named).length) next = { ...next, ...named, revision: (Number(lib.revision) || 0) + 1, updatedAt: iso };
      out.push(next);
    }
    for (const [id, row] of rows) {
      if (byId.has(id)) continue;
      const entries = cards.filter((c) => packOf(c) === id).map(make);
      if (!entries.length && !(stored.has(id) && !LP().isAutoPack(row))) continue;
      out.push({ scopeId: id, kind: 'lore', format: 'rph-lore-pack', schemaVersion: 1, name: trim(row.name).slice(0, 160) || '자료집', description: trim(row.desc).slice(0, 2000), entries, autoManaged: id === autoOwn || LP().isAutoPack(row), ...(row.origin ? { copyOrigin: row.origin } : {}), ownerChatId: row.shared ? '' : row.owner || chatId, ownerApiChatId: row.shared || row.owner ? '' : apiId, revision: 1, createdAt: iso, updatedAt: iso });
    }

    // 켜고 끈 팩만 바꾼다
    const active = arr(src?.activeLorePackIds).filter((id) => !gone.includes(str(id)));
    const made = new Set(out.map((l) => str(l.scopeId)));
    for (const [id, row] of rows) {
      const at = active.findIndex((x) => str(x) === id);
      const old = baseRow.get(id);
      const on = row.on !== false;
      if (!made.has(id) || (old && (old.on !== false) === on)) continue;
      if (on && at < 0) active.push(id);
      if (!on && at >= 0) active.splice(at, 1);
    }
    return { libs: out, active, gone };
  }

  const DATE = (display) => (trim(display) && trim(display) !== '날짜 미상' ? { kind: 'custom', display: trim(display) } : { kind: 'unknown', display: '날짜 미상' });

  // 대화방 하나를 원본 기록 모양으로 만든다. src가 있으면 그 기록에서 바뀐 값만 바꾼다
  function toOriginal(room, { src = null, cog = null, libs = [], base = null, strict = false, title = '', chatId = '', userName = '' }) {
    const mem = RP().ensureRichMemory(room.rpMemory);
    const bm = base ? RP().ensureRichMemory(base.rpMemory) : null;
    const id = str(src?.chatId || chatId);
    const api = str(src?.apiChatId || room.apiChatId || id.split('::')[0]);
    const b = base ? { ...base, rpMemory: bm } : null;
    const user = trim(userName) || '유저';
    const last = Date.parse(str(src?.updatedAt)) || 0;
    const when = Number(mem.updatedAt) > last ? Number(mem.updatedAt) : Date.now();

    const threads = mergeList(src?.threads, bm?.threadsList, arr(mem.threadsList).filter((t) => trim(t?.title)), {
      strict,
      change: (c, o) => pick([
        [c.kind !== o.kind, 'kind', KINDS.includes(c.kind) ? c.kind : 'other'], [differs(c.title, o.title), 'title', trim(c.title)], [differs(c.detail, o.detail), 'detail', trim(c.detail)],
        [listKey(c.who) !== listKey(o.who), 'who', arr(c.who).map(str)], [differs(c.due, o.due), 'due', trim(c.due)], [c.status !== o.status, 'status', c.status === 'closed' ? 'closed' : 'open'],
        [c.status !== o.status || (c.status === 'closed' && (differs(c.closed?.type || c.closedType, o.closed?.type || o.closedType) || differs(c.closed?.how, o.closed?.how))), 'closed', c.status === 'closed' ? { type: closeType(c), how: trim(c.closed?.how), date: DATE(c.closed?.date), evidence: '', messageId: '', turn: 0 } : null],
        [(c.enabled !== false) !== (o.enabled !== false), 'enabled', c.enabled !== false], [c.userEdited && !o.userEdited, 'origin', 'manual'],
      ]),
      create: (c) => ({ id: str(c.id) || `th_${uuid()}`, kind: KINDS.includes(c.kind) ? c.kind : 'other', title: trim(c.title), detail: trim(c.detail), who: arr(c.who).map(str), due: trim(c.due), status: c.status === 'closed' ? 'closed' : 'open', origin: c.userEdited ? 'manual' : 'auto', enabled: c.enabled !== false, opened: { date: DATE(c.openedDate), evidence: '', messageId: '', turn: 0 }, closed: c.status === 'closed' ? { type: closeType(c), how: trim(c.closed?.how), date: DATE(c.closed?.date), evidence: '', messageId: '', turn: 0 } : null, updatedTurn: Number(c.updatedTurn) || 0 }),
    });
    const timeline = mergeList(src?.timeline, bm?.timelineList, arr(mem.timelineList).filter((t) => trim(t?.title)), {
      strict,
      change: (c, o) => pick([[differs(c.when, o.when), 'when', trim(c.when)], [differs(c.title, o.title), 'title', trim(c.title)], [differs(c.line, o.line), 'line', trim(c.line)], [listKey(c.names) !== listKey(o.names), 'names', arr(c.names).map(str)], [differs(c.round, o.round), 'round', trim(c.round)], [(c.enabled !== false) !== (o.enabled !== false), 'enabled', c.enabled !== false], [c.userEdited && !o.userEdited && (differs(c.title, o.title) || differs(c.line, o.line) || differs(c.when, o.when)), 'origin', 'manual'], [!c.userEdited && !c.pinned && Boolean(o.userEdited), 'origin', 'auto']]),
      create: (c) => ({ id: str(c.id) || `tl_${uuid()}`, when: trim(c.when), title: trim(c.title), line: trim(c.line || c.summary || c.event), names: arr(c.names).map(str), origin: c.userEdited ? 'manual' : 'auto', enabled: c.enabled !== false, updatedTurn: Number(c.updatedTurn) || 0, ...(trim(c.round) ? { round: trim(c.round) } : {}) }),
    });
    const pairOf = (a, t) => `${fold(a)}→${fold(t)}`;
    const relationships = mergeList(src?.relationships, bm?.relations, arr(mem.relations).filter((r) => trim(r?.relation)), {
      strict,
      accept: (c, out) => Boolean(trim(c.from)) && fold(c.from) !== fold(c.to || user) && !out.some((x) => pairOf(x.speaker, x.target) === pairOf(c.from, c.to || user)),
      change: (c, o) => pick([[differs(c.relation, o.relation), 'current', trim(c.relation)], [differs(c.trajectory, o.trajectory), 'trajectory', trim(c.trajectory)], [differs(c.unresolved, o.unresolved), 'unresolved', trim(c.unresolved)], [Boolean(c.pinned) !== Boolean(o.pinned), 'pinned', Boolean(c.pinned)], [(c.enabled !== false) !== (o.enabled !== false), 'enabled', c.enabled !== false], [c.userEdited && !o.userEdited, 'manual', true], [differs(c.relation, o.relation) || differs(c.trajectory, o.trajectory) || differs(c.unresolved, o.unresolved), 'updatedAt', when]]),
      create: (c) => ({ current: trim(c.relation), trajectory: trim(c.trajectory), unresolved: trim(c.unresolved), manual: Boolean(c.userEdited), enabled: c.enabled !== false, updatedAt: when, speaker: trim(c.from), target: trim(c.to) || user, speakerPC: false, targetPC: false, speakerAliases: [], targetAliases: [], id: str(c.id).startsWith('rel-') ? c.id : `rel-${trim(c.id) || uuid()}`, pinned: Boolean(c.pinned) }),
    });
    const speech = mergeList(src?.speechRelations, bm?.speechRows, arr(mem.speechRows).filter((r) => trim(r?.from) && (trim(r.address) || trim(r.note) || regOf(r.reg) !== 'other')), {
      strict,
      accept: (c, out) => !out.some((x) => pairOf(x.speaker, x.target) === pairOf(c.from, c.to || user)),
      change: (c, o, s) => { const e = pick([[differs(c.address, o.address), 'address', trim(c.address)], [differs(c.reg, o.reg), 'register', regOf(c.reg)], [differs(c.note, o.note), 'note', trim(c.note)], [c.userEdited && !o.userEdited, 'source', 'manual']]); return Object.keys(e).length ? { ...e, revision: (Number(s.revision) || 0) + 1, updatedAt: when } : e; },
      create: (c) => ({ id: safeId(c.id || uuid(), 'speech-'), speaker: trim(c.from), target: trim(c.to) || user, address: trim(c.address), register: regOf(c.reg), note: trim(c.note), revision: 1, effectiveTurnSeq: 0, effectiveMessageId: '', source: c.userEdited ? 'manual' : 'unified-ai', active: true, updatedAt: when }),
    });
    const slots = slotsOf(room, src, b, mem, strict);
    const lore = libsOf(room, src, b, libs, id, api, strict);
    const edits = {};
    const set = (k, v) => { if (v !== undefined && !same(v, src?.[k])) edits[k] = v; };
    set('slots', slots);
    for (const [k, v] of Object.entries({ threads, timeline, relationships, speechRelations: speech })) if (src ? v !== src[k] : arr(v).length) edits[k] = v || [];
    if (!same(lore.active, arr(src?.activeLorePackIds))) edits.activeLorePackIds = lore.active;
    Object.assign(edits, pinsOf(src, bm, mem, slots.find((s) => s.id === 'logSummary')?.content || ''));
    for (const [k, v] of [['relationHeld', 'relationshipHeld'], ['relationHeldResolved', 'relationshipHeldResolved']]) if (!same(arr(mem[k]), arr(bm?.[k]))) edits[v] = arr(mem[k]);
    const loreHeld = [['loreHeld', 'apiHeldProtected'], ['loreHeldResolved', 'apiHeldResolved']].filter(([k]) => !same(arr(mem[k]), arr(bm?.[k])));
    if (loreHeld.length) edits.loreAutomation = { ...(src?.loreAutomation || {}), ...Object.fromEntries(loreHeld.map(([k, v]) => [v, arr(mem[k])])) };
    const settings = RP().roomSettingsToRph?.(room, src, b);
    if (settings) Object.assign(edits, settings);
    const cognition = cognitionOf(cog, bm, mem, api, strict);
    if (src) return { room: Object.keys(edits).length ? { ...src, ...edits, updatedAt: new Date(when).toISOString() } : src, cog: cognition, libs: lore.libs, gone: lore.gone };
    const iso = new Date(Number(room.createdAt) || when).toISOString();
    return { room: { chatId: id, apiChatId: api, label: title, maxChars: 50000, activeLorePackIds: [], speechRelations: [], relationships: [], autoLogPinnedKeys: [], autoLogExcludedKeys: [], manualLogSelectedKeys: [], ...edits, createdAt: iso, updatedAt: new Date(when).toISOString() }, cog: cognition, libs: lore.libs, gone: lore.gone };
  }

  // ==================== 6. 내보내기 ====================
  const hasMemory = (r) => {
    const m = r?.rpMemory || {};
    return Boolean(trim(m.currentSituation) || trim(m.eventLog) || ['summaryCards', 'threadsList', 'timelineList', 'relations', 'speechRows', 'actors', 'facts'].some((k) => m[k]?.length) || r?.lorebook?.length || r?.characterSlots?.length || r?.extraRules?.length || trim(r?.roomSheet));
  };

  const at = async (f, key, i) => { const t = await textAt(f.blob, ...member(f.index, key).items[i]); return { text: t, value: JSON.parse(t) }; };
  const posOf = (f, key, id) => (f?.index.ids[key] ? f.index.ids[key].indexOf(id) : -1);
  // 대화방 하나가 원본 파일에서 차지하는 기록들. done에는 앞서 고친 기록이 있다
  async function sourceOf(f, chatId, packIds = [], done = null) {
    const srcAt = f ? posOf(f, 'rooms', chatId) : -1;
    const src = srcAt >= 0 ? await at(f, 'rooms', srcAt) : null;
    const api = str(src?.value.apiChatId || chatId.split('::')[0]);
    const cogAt = src ? posOf(f, 'cognitionRooms', api) : -1;
    const cog = cogAt >= 0 ? done?.cognitionRooms.get(api) || (await at(f, 'cognitionRooms', cogAt)) : null;
    const wanted = new Set([...arr(src?.value.activeLorePackIds), src?.value.autoCharacterLibraryId, src?.value.lastExtraLibraryId, `lore:auto:${chatId}`, ...packIds].filter(Boolean).map(str));
    const libs = [];
    if (src) for (let i = 0; i < (f.index.ids.characterLibraries || []).length; i++) {
      const id = f.index.ids.characterLibraries[i];
      if (wanted.has(id) || f.index.owners[i] === chatId) libs.push(done?.characterLibraries.get(id) || (await at(f, 'characterLibraries', i)));
    }
    return { src, cog, libs };
  }
  const readRoom = (f, { src, cog, libs }) => RP().parseRpHelperFile({ _rpHelperBackup: true, rooms: [src.value], cognitionRooms: cog ? [cog.value] : [], characterLibraries: libs.map((x) => x.value) }, '', { names: f.names }).rooms[0];

  // 자료 팩을 구분하지 못하던 때 가져온 방에, 보관해 둔 원본에서 팩과 켜짐 상태, 요약을 찾아 넣는다
  function addPacks(room, item, was) {
    const fresh = new Map(item.loreCards.map((c) => [str(c.id), c]));
    const before = new Map(arr(was?.loreCards).map((c) => [str(c.id), c]));
    room.lorebook = arr(room.lorebook).map((c) => {
      const n = fresh.get(str(c?.id));
      if (!n) return c;
      const b = before.get(str(c.id));
      const plainWords = (x) => listKey(arr(x?.keywords).filter((w) => trim(w) !== trim(x.title)));
      if (n.speech || (b && !differs(c.title, b.title) && !differs(c.body, b.body) && c.type === b.type && plainWords(c) === plainWords(b))) return { ...JSON.parse(JSON.stringify(n)), enabled: c.enabled !== false, anchor: !n.speech && Boolean(c.anchor) };
      return { ...c, packId: n.packId, ...(n.aliases && !c.aliases ? { aliases: n.aliases } : {}), ...(n.autoKey ? { autoKey: n.autoKey } : {}), ...(n.origin ? { origin: n.origin } : {}) };
    });
    LP().joinPacks(room, item.lorePacks, null);
    LP().ensure(room);
  }
  // 검토 후보와 보류 기록, 인물과 인지의 세부 값을 읽지 않던 때 가져온 방에 그 값을 채운다
  function addPeople(room, item, was) {
    const inc = JSON.parse(JSON.stringify(item.rpMemory));
    const mem = (room.rpMemory ||= {});
    const byId = (list) => new Map(arr(list).map((x) => [str(x?.id), x]));
    const old = was?.rpMemory || {};
    for (const [k, fill] of [
      ['actors', (c, n, b) => { const touched = b && (differs(c.role, b.role) || differs(c.profile, b.profile)); c.identityLocked = n.identityLocked || Boolean(touched && c.userEdited); if (n.present) c.present = true; }],
      ['facts', (c, n) => { if (n.type) c.type = n.type; for (const h of arr(c.concealments)) { const o = arr(n.concealments).find((x) => fold(x.hider) === fold(h.hider) && fold(x.target) === fold(h.target)); if (o?.publicName) h.publicName = o.publicName; } }],
      ['speechRows', () => {}],
    ]) {
      const [fresh, before] = [byId(inc[k]), byId(old[k])];
      for (const c of arr(mem[k])) {
        const n = fresh.get(str(c?.id));
        if (!n) continue;
        const b = before.get(str(c.id));
        if (b && Boolean(c.userEdited) === Boolean(b.userEdited)) c.userEdited = n.userEdited;
        fill(c, n, b);
      }
    }
    for (const k of ['reviews', 'heldResolved', 'factHistory', 'relationHeld', 'relationHeldResolved', 'loreHeld', 'loreHeldResolved']) if (arr(inc[k]).length || k === 'reviews') mem[k] = [...arr(inc[k]), ...arr(mem[k])];
    if (inc.factPick && !mem.factPick) mem.factPick = inc.factPick;
    const slots = byId(item.characterSlots);
    for (const c of arr(room.characterSlots)) { const n = slots.get(str(c?.id)); for (const k of ['autoPinned', 'autoExcluded']) if (n?.[k]) c[k] = true; }
    if (item.rpFlags?.autoCharacters && room.rpFlags?.autoCharacters === undefined) room.rpFlags = { ...(room.rpFlags || {}), autoCharacters: true };
    return room;
  }
  const needPacks = (l) => Boolean(l?.base && (!Array.isArray(l.base.lorePacks) || !Array.isArray(l.base.rpMemory?.reviews)));
  // 방을 고치고, 처음 가져온 값(비교 기준)도 같은 모양으로 맞춰 돌려준다
  function renew(room, item, base) {
    const next = { ...base };
    if (!Array.isArray(base.lorePacks)) { addPacks(room, item, base); Object.assign(next, { loreCards: item.loreCards, lorePacks: item.lorePacks }); }
    if (Array.isArray(base.rpMemory?.reviews)) return next;
    addPeople(room, item, base);
    return addPeople(JSON.parse(JSON.stringify(next)), item, base);
  }
  async function upgradeLore(room) {
    const l = room?.sourceChatId && (await links()).find((x) => x.roomId === room.id);
    if (!needPacks(l)) return false;
    const f = (await files()).find((x) => x.id === l.file);
    const found = f && (await sourceOf(f, l.chatId));
    if (!found?.src) return false;
    const item = readRoom(f, found);
    const base = renew(room, item, l.base);
    return () => link(room.id, l.file, l.chatId, base);
  }
  // 팩 하나를 원본과 같은 모양으로 꺼낸다
  async function packJson(room, packId) {
    const l = (await links().catch(() => [])).find((x) => x.roomId === room.id);
    const f = l && (await files()).find((x) => x.id === l.file);
    const chatId = str(l?.chatId || room.sourceChatId || room.id);
    const found = f ? await sourceOf(f, chatId, [packId]) : { src: null, cog: null, libs: [] };
    const res = libsOf(room, found.src?.value || null, l?.base || null, found.libs.map((x) => x.value), chatId, str(found.src?.value.apiChatId || room.apiChatId || chatId), Boolean(l));
    return res.libs.find((x) => str(x.scopeId) === packId) || res.libs.find((x) => x.autoManaged && packId === LP().autoId(room)) || null;
  }

  async function build({ rooms, titleOf = (r) => r.title, userOf = () => '', version = '3.1.13', settings = null }) {
    const store = await files().catch(() => []);
    const tied = new Map((await links().catch(() => [])).map((l) => [l.roomId, l]));
    const latest = store.reduce((a, f) => (!a || f.savedAt > a.savedAt ? f : a), null);
    const fileOf = new Map(store.map((f) => [f.id, f]));

    const taken = new Set();
    const done = { rooms: new Map(), characterLibraries: new Map(), cognitionRooms: new Map() };
    const put = (key, id, before, after) => { done[key].set(id, { value: after, text: before ? patch(before.text, before.value, after) : JSON.stringify(after) }); };
    const order = [...rooms].sort((a, b) => Number(tied.has(b.id)) - Number(tied.has(a.id)));
    let lost = 0;
    const packsGone = new Set();
    const packsKept = new Map();
    for (let room of order) {
      const l = tied.get(room.id);
      if (!l && !hasMemory(room)) continue;
      let f = l ? fileOf.get(l.file) : latest;
      let chatId = l?.chatId || '';
      if (!l) { chatId = [room.sourceChatId, room.apiChatId].map(str).find((x) => x && posOf(latest, 'rooms', x) >= 0) || ''; if (!chatId) f = null; }
      if (room.sourceChatId && !f) lost++;
      if (!chatId || taken.has(chatId)) { chatId = str(room.sourceChatId) && !taken.has(str(room.sourceChatId)) ? str(room.sourceChatId) : str(room.id); f = null; }
      taken.add(chatId);
      const { src, cog, libs } = await sourceOf(f, chatId, arr(room.lorePacks).map((p) => p.id), done);
      const srcTexts = new Map(libs.map((x) => [x.value.scopeId, x]));
      let base = l?.base || (src ? readRoom(f, { src, cog, libs }) : null);
      if (src && needPacks(l)) {
        const item = readRoom(f, { src, cog, libs });
        room = { ...room, rpMemory: JSON.parse(JSON.stringify(room.rpMemory || {})), characterSlots: arr(room.characterSlots).map((c) => ({ ...c })) };
        base = renew(room, item, base);
      }
      const res = toOriginal(room, { src: src?.value || null, cog: cog?.value || null, libs: libs.map((x) => x.value), base, strict: Boolean(l), title: titleOf(room), chatId, userName: userOf(room) });
      if (!src || res.room !== src.value || f !== latest) put('rooms', chatId, src, res.room);
      if (res.cog && (!cog || res.cog !== cog.value || f !== latest)) put('cognitionRooms', res.cog.id, cog, res.cog);
      const renamed = new Map();
      for (const lib of res.libs) {
        const o = srcTexts.get(lib.scopeId);
        // 분기한 방처럼 같은 팩을 따로 가진 방은 제 번호를 쓴다
        if (!o && (packsKept.has(lib.scopeId) || posOf(latest, 'characterLibraries', str(lib.scopeId)) >= 0)) { const id = safeId(`${str(lib.scopeId).slice(5)}-${room.id}`, 'lore:'); renamed.set(lib.scopeId, id); packsKept.set(id, room.id); put('characterLibraries', id, null, { ...lib, scopeId: id }); continue; }
        packsKept.set(lib.scopeId, room.id);
        if (!o || o.value !== lib || f !== latest) put('characterLibraries', str(lib.scopeId), o, lib);
      }
      if (renamed.size) { const r = done.rooms.get(chatId).value; put('rooms', chatId, src, { ...r, activeLorePackIds: arr(r.activeLorePackIds).map((id) => renamed.get(id) || id) }); }
      for (const id of res.gone) packsGone.add(id);
    }

    const check = (v) => validate({ backupSchema: 3, rooms: [...done.rooms.values()].map((x) => x.value), characterLibraries: [...done.characterLibraries.values()].map((x) => x.value), cognitionRooms: [...done.cognitionRooms.values()].map((x) => x.value), ...v }, {});
    check({});
    const changed = settings && latest ? await settingsEdits(latest, settings) : [];
    if (!latest) {
      const list = (k) => `[${[...done[k].values()].map((x) => x.text).join(',')}]`;
      const head = JSON.stringify({ _rpHelperBackup: true, backupSchema: 3, version, exportedAt: new Date().toISOString() }).slice(0, -1);
      const tail = settings ? Object.entries(settings).map(([k, v]) => [k, typeof v === 'function' ? v() : v]).filter(([, v]) => v !== undefined).map(([k, v]) => `,${JSON.stringify(k)}:${JSON.stringify(v)}`).join('') : '';
      return { blob: new Blob([`${head},"rooms":${list('rooms')},"characterLibraries":${list('characterLibraries')},"cognitionRooms":${list('cognitionRooms')},"runtime":[],"autoHistory":[]${tail}}`], { type: 'application/json' }), untouched: false, lost };
    }

    // 바뀐 기록만 제자리에 끼운다
    const cuts = [...changed];
    for (const key of Object.keys(done)) {
      const m = member(latest.index, key);
      const drop = key === 'characterLibraries' ? [...packsGone].filter((id) => !packsKept.has(id)).map((id) => posOf(latest, key, id)).filter((i) => i >= 0) : [];
      if (!done[key].size && !drop.length) continue;
      const extra = [];
      for (const [id, { text }] of done[key]) {
        const i = posOf(latest, key, id);
        if (i >= 0) { const [s, e] = m.items[i]; if (e - s !== new Blob([text]).size || (await textAt(latest.blob, s, e)) !== text) cuts.push({ s, e, text }); } else extra.push(text);
      }
      if (drop.length) {
        // 지운 팩은 앞의 쉼표까지 함께 뺀다. 맨 앞이면 뒤의 쉼표를 뺀다
        const off = new Set(drop);
        const firstLeft = m.items.findIndex((_, i) => !off.has(i));
        if (firstLeft < 0) { cuts.push({ s: m.items[0][0], e: m.items[m.items.length - 1][1], text: extra.join(',') }); continue; }
        if (firstLeft > 0) cuts.push({ s: m.items[0][0], e: m.items[firstLeft][0], text: '' });
        for (let i = firstLeft + 1; i < m.items.length; i++) if (off.has(i)) cuts.push({ s: m.items[i - 1][1], e: m.items[i][1], text: '' });
      }
      if (!extra.length) continue;
      if (!m?.items) cuts.push(m ? { s: m.start, e: m.end, text: `[${extra.join(',')}]` } : { s: latest.index.close, e: latest.index.close, text: `,${JSON.stringify(key)}:[${extra.join(',')}]` });
      else { const p = m.items.length ? m.items[m.items.length - 1][1] : m.start + 1; cuts.push({ s: p, e: p, text: (m.items.length ? ',' : '') + extra.join(',') }); }
    }
    if (!cuts.length) return { blob: latest.blob, untouched: true, lost };
    const ex = member(latest.index, 'exportedAt');
    if (ex) cuts.push({ s: ex.start, e: ex.end, text: JSON.stringify(new Date().toISOString()) });
    cuts.sort((a, b) => a.s - b.s || a.e - b.e);
    const out = [];
    let pos = 0;
    for (const c of cuts) { out.push(latest.blob.slice(pos, c.s), c.text); pos = c.e; }
    out.push(latest.blob.slice(pos));
    return { blob: new Blob(out, { type: 'application/json' }), untouched: false, lost };
  }

  async function settingsEdits(f, settings) {
    const out = [];
    for (const [k, make] of Object.entries(settings)) {
      const m = member(f.index, k);
      const v = typeof make === 'function' ? make(m ? JSON.parse(await textAt(f.blob, m.start, m.end)) : undefined) : make;
      if (v === undefined) continue;
      if (!m) { out.push({ s: f.index.close, e: f.index.close, text: `,${JSON.stringify(k)}:${JSON.stringify(v)}` }); continue; }
      const t = await textAt(f.blob, m.start, m.end);
      const next = patch(t, JSON.parse(t), v);
      if (next !== t) out.push({ s: m.start, e: m.end, text: next });
    }
    return out;
  }

  // 지운 대화방의 연결은 남겨 두지 않는다
  const forget = (roomId) => run(['links'], 'readwrite', (s) => s.delete(roomId)).catch(() => {});

  global.DearestRphBackup = { open, keep, link, links, files, forget, build, patch, validate, toOriginal, upgradeLore, packJson };
})(window);
