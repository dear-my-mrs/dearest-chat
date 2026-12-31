/* 디어리스트 챗 — 만능 기존 크랙 로그 임포터 (이어하기 전용 · 상태 주석 [//]: # 무손실 보존)
 * 지원 포맷:
 * 1) 크랙 직접 이주 패키지 (.dearest-room.json / postMessage 브릿지: 메시지 원문 + 페르소나 + 유저노트 + 요약 메모리 + 작품 정보)
 * 2) Crack Chat Downloader (CCD): 단일 HTML · 전체 채팅 백업 HTML(#compressed-chat-data gzip) · TXT([user/assistant message] ===) · JSON(최신순 배열)
 * 3) 크랙 채팅 편의 기능 (crack-chat-plus): TXT(===== TURN N =====) · MD(## N턴) · HTML(section.t) · JSON · EPUB · 분할 저장 ZIP 자동 합본
 * 4) 크랙 라이브러리 (crack-library): .book.json · 전체 백업(.json / .zip) · 단독 소장본(.html)
 */
(function (global) {
  'use strict';

  const S = global.DearestStorage;

  // 확장 프로그램이 유저 입력 뒤에 임시 주입했던 시스템 블록만 청소하고,
  // 작품 프롬프트의 숨김 상태 주석([//]: # "U ...|M 1단|...")은 다음 턴 연속성을 위해 100% 그대로 보존합니다!
  const OPEN = '(?:<|&lt;)';
  const CLOSE = '(?:>|&gt;)';
  const FAMILIES = 'RP_CONTEXT_MANAGER|WISH_SESSION_SETUP|RP_CTX';
  const RE_EXT_INJECT_BLOCK = new RegExp(
    `(?:(^|\\n)[\\\\?])?${OPEN}!--\\s*(${FAMILIES})(?:_START)?\\b(?:(?!${OPEN}!--\\s*\\2(?:_START)?\\b)[\\s\\S])*?\\2_END\\s*--${CLOSE}`,
    'gi'
  );
  const RE_TAG_BLOCK = (name) =>
    new RegExp(`${OPEN}${name}\\b(?:(?!${OPEN}${name}\\b)[\\s\\S])*?${OPEN}\\/${name}\\s*${CLOSE}`, 'gi');
  const RE_CB_NOTE = /\[CB-NOTE\][\s\S]*?\[\/CB-NOTE\]/gi;

  function cleanExtensionArtifactsKeepHud(raw) {
    let text = String(raw ?? '').replace(/\r\n?/g, '\n').replace(/\uFEFF/g, '');
    for (let i = 0; i < 3; i++) {
      const before = text;
      text = text
        .replace(RE_EXT_INJECT_BLOCK, (_, nl) => nl || '')
        .replace(RE_TAG_BLOCK('rp_context_manager'), '')
        .replace(RE_TAG_BLOCK('ooc_lore_context'), '')
        .replace(RE_CB_NOTE, '');
      if (text === before) break;
    }
    return text.replace(/\n{3,}/g, '\n\n').trim();
  }

  // ==================== Deflate / Gzip / ZIP 해제 ====================
  async function decompressBytes(bytes, format) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('이 브라우저는 압축 파일 해제를 지원하지 않아요.');
    }
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const out = [];
    const reader = ds.readable.getReader();
    let total = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      out.push(value);
      total += value.byteLength;
    }
    const merged = new Uint8Array(total);
    let off = 0;
    for (const chunk of out) {
      merged.set(chunk, off);
      off += chunk.byteLength;
    }
    return merged;
  }

  const inflateRaw = (bytes) => decompressBytes(bytes, 'deflate-raw');
  const gunzipBytes = (bytes) => decompressBytes(bytes, 'gzip');

  function base64ToU8(b64) {
    const bin = atob(String(b64 || '').replace(/\s+/g, ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function unzipBuffer(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    const dec = new TextDecoder('utf-8');
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error('올바른 ZIP/EPUB 파일이 아니에요.');
    const count = dv.getUint16(eocd + 10, true);
    let cdPos = dv.getUint32(eocd + 16, true);
    const files = new Map();
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(cdPos, true) !== 0x02014b50) break;
      const method = dv.getUint16(cdPos + 10, true);
      const compSize = dv.getUint32(cdPos + 20, true);
      const nameLen = dv.getUint16(cdPos + 28, true);
      const extraLen = dv.getUint16(cdPos + 30, true);
      const cmtLen = dv.getUint16(cdPos + 32, true);
      const localOff = dv.getUint32(cdPos + 42, true);
      const name = dec.decode(u8.subarray(cdPos + 46, cdPos + 46 + nameLen));
      cdPos += 46 + nameLen + extraLen + cmtLen;
      if (name.endsWith('/')) continue;
      const lNameLen = dv.getUint16(localOff + 26, true);
      const lExtraLen = dv.getUint16(localOff + 28, true);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const slice = u8.subarray(dataStart, dataStart + compSize);
      let raw = null;
      if (method === 0) raw = slice;
      else if (method === 8) raw = await inflateRaw(slice);
      if (raw) files.set(name, raw);
    }
    return files;
  }

  // ==================== 메시지 시간순 정렬 및 턴 조립 ====================
  function idToMs(id) {
    return /^[0-9a-f]{24}$/i.test(String(id || ''))
      ? parseInt(String(id).slice(0, 8), 16) * 1000
      : null;
  }

  function extractMsgImages(m, offlineImages = {}) {
    const out = [];
    if (!m || typeof m !== 'object') return out;
    for (const src of [m.images, m.situationImages, m.imageUrls, m.media, m.attachments, m.illustrations]) {
      if (!Array.isArray(src)) continue;
      for (const it of src) {
        let u = typeof it === 'string' ? it : (it?.dataUrl || it?.url || it?.imageUrl || it?.origin || it?.src);
        if (u && offlineImages[u]) u = offlineImages[u];
        if (u && !out.includes(String(u))) out.push(String(u));
      }
    }
    return out;
  }

  function ensureChronologicalMessages(messages) {
    if (!Array.isArray(messages) || messages.length <= 1) return messages || [];
    const list = [...messages];

    // 1) parentTurnId 체인
    if (list.some((m) => m && m.parentTurnId && m.turnId)) {
      const byTurn = new Map();
      for (const m of list) if (m?.turnId && !byTurn.has(m.turnId)) byTurn.set(m.turnId, m);
      const first = list[0];
      const last = list[list.length - 1];
      if (first?.parentTurnId && !last?.parentTurnId) {
        const chain = [];
        const seen = new Set();
        let cur = first;
        while (cur && !seen.has(cur.turnId)) {
          seen.add(cur.turnId);
          chain.push(cur);
          cur = cur.parentTurnId ? byTurn.get(cur.parentTurnId) : null;
        }
        if (chain.length >= Math.min(2, list.length)) return chain.reverse();
      }
    }

    // 2) 명시적 turn 번호
    const firstNo = list.find((m) => Number.isFinite(Number(m?.turn)))?.turn;
    const lastNo = [...list].reverse().find((m) => Number.isFinite(Number(m?.turn)))?.turn;
    if (firstNo != null && lastNo != null && Number(firstNo) !== Number(lastNo)) {
      return Number(firstNo) > Number(lastNo) ? list.reverse() : list;
    }

    // 3) createdAt 또는 MongoDB _id 시각
    const tsOf = (m) => {
      if (typeof m?.createdAt === 'number') return m.createdAt;
      const raw = m?.createdAt || m?.created_at;
      const t = raw ? Date.parse(raw) : idToMs(m?._id || m?.id);
      return Number.isFinite(t) ? t : null;
    };
    const t0 = tsOf(list[0]);
    const t1 = tsOf(list[list.length - 1]);
    if (t0 != null && t1 != null && t0 !== t1) {
      return t0 > t1 ? list.reverse() : list;
    }

    // 4) p. N 페이지 헤더 비교
    const pageNums = [];
    for (let i = 0; i < list.length; i++) {
      const pm = String(list[i]?.content || '').match(/(?:^|\n)\s*>?\s*p\.\s*(\d+)\b/i);
      if (pm) pageNums.push(Number(pm[1]));
    }
    if (pageNums.length >= 2 && pageNums[0] !== pageNums[pageNums.length - 1]) {
      return pageNums[0] > pageNums[pageNums.length - 1] ? list.reverse() : list;
    }

    // 5) CCD 최신순 bare [{role, content}] 배열
    const isBare = list.every((m) => m && typeof m === 'object' && !('turn' in m) && !('id' in m) && !('_id' in m) && !('createdAt' in m));
    if (isBare) {
      const firstRole = String(list[0]?.role || '').toLowerCase();
      if (firstRole !== 'user' && firstRole !== 'system') return list.reverse();
    }

    return list;
  }

  function messagesToRoomTurns(rawMessages, offlineImages = {}) {
    const ordered = ensureChronologicalMessages(rawMessages);
    const turns = [];
    let cur = null;

    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      if (!m || typeof m !== 'object') continue;
      const rawRole = String(m.role || m.sender || '').toLowerCase();
      if (rawRole === 'system') continue;
      const role = rawRole === 'user' || rawRole === 'human' || rawRole === '나' || m.isMine ? 'user' : 'assistant';
      const explicitTurn = Number.isFinite(Number(m.turn)) ? Number(m.turn) : null;
      const isPrologue = Boolean(
        m.prologue || m.isPrologue || explicitTurn === 0 ||
        (turns.length === 0 && role !== 'user' && !m.parentTurnId)
      );

      const content = cleanExtensionArtifactsKeepHud(m.content ?? m.message ?? '');
      const imgs = extractMsgImages(m, offlineImages);
      const ts = typeof m.createdAt === 'number'
        ? m.createdAt
        : (m.createdAt ? Date.parse(m.createdAt) || Date.now() : idToMs(m._id || m.id) || Date.now());

      if (role === 'user') {
        if (cur && !cur.prologue && cur.user && !cur.replies.length && (explicitTurn == null || cur.no === explicitTurn)) {
          cur.user.content = [cur.user.content, content].filter(Boolean).join('\n\n');
        } else {
          cur = {
            no: explicitTurn,
            prologue: false,
            user: { content, createdAt: ts },
            activeIdx: 0,
            replies: [],
          };
          turns.push(cur);
        }
      } else {
        const rep = {
          id: S ? S.uid('rep') : `rep_${i}`,
          content,
          model: m.model || m.crackerModel || '크랙 로그',
          createdAt: ts,
          illustrations: imgs.map((u) => ({ url: u, model: '불러온 삽화' })),
        };
        if (isPrologue && turns.length === 0) {
          turns.push({ no: 0, prologue: true, user: null, activeIdx: 0, replies: [rep] });
          cur = null;
        } else if (!cur || cur.replies.length > 0) {
          cur = { no: explicitTurn, prologue: false, user: null, activeIdx: 0, replies: [rep] };
          turns.push(cur);
        } else {
          cur.replies.push(rep);
        }
      }
    }
    return turns;
  }

  function cleanFilenameTitle(filename = '') {
    return String(filename || '')
      .replace(/\.[^.]+$/, '')
      .replace(/(?:_\d{8}-\d{4})?_(?:프롤로그|\d+(?:-\d+)?턴)(?:_\d+of\d+)?$/i, '')
      .replace(/_\d+of\d+$/i, '')
      .trim();
  }

  function finalizeRoomCandidate(raw) {
    const turns = (raw.turns || [])
      .map((t, idx) => {
        const isPrologue = Boolean(t.prologue || (idx === 0 && !t.user && (t.no === 0 || t.label === '프롤로그')));
        const userText = t.user?.content ? cleanExtensionArtifactsKeepHud(t.user.content) : '';
        const user = userText ? { content: userText, createdAt: t.user.createdAt || Date.now() } : null;
        const replies = (t.replies || [])
          .map((r, ri) => {
            const c = cleanExtensionArtifactsKeepHud(r.content || '');
            const imgs = extractMsgImages(r, raw.offlineImages || {});
            const illusts = Array.isArray(r.illustrations) && r.illustrations.length
              ? r.illustrations
              : imgs.map((u) => ({ url: u, model: '불러온 삽화' }));
            return {
              id: r.id || (S ? S.uid('rep') : `rep_${idx}_${ri}`),
              content: c,
              model: r.model || '크랙 로그',
              createdAt: typeof r.createdAt === 'number' ? r.createdAt : (Date.parse(r.createdAt) || Date.now()),
              illustrations: illusts,
            };
          })
          .filter((r) => r.content || r.illustrations.length);

        return {
          id: t.id || (S ? S.uid('turn') : `turn_${idx}`),
          no: isPrologue ? 0 : (Number.isFinite(Number(t.no)) ? Number(t.no) : idx),
          prologue: isPrologue,
          user,
          activeIdx: Math.min(Math.max(0, Number(t.activeIdx) || 0), Math.max(0, replies.length - 1)),
          replies,
        };
      })
      .filter((t) => t.user || t.replies.length);

    // 크랙 요약 메모리(memories: [{title, summary}])가 있으면 RP 도우미 장기기억으로 자동 이식!
    const rpMem = raw.rpMemory && typeof raw.rpMemory === 'object'
      ? { ...raw.rpMemory }
      : {
          currentSituation: '',
          eventLog: '',
          foreshadowing: '',
          timeline: '',
          relations: [],
          lastSummarizedTurn: 0,
          updatedAt: 0,
        };

    if (Array.isArray(raw.memories) && raw.memories.length && !rpMem.eventLog) {
      rpMem.eventLog = raw.memories
        .map((m) => (m.title ? `• [${m.title}] ${m.summary || ''}` : `• ${m.summary || m}`))
        .filter((s) => s.length > 2)
        .join('\n');
      rpMem.lastSummarizedTurn = turns.filter((t) => !t.prologue).length;
      rpMem.updatedAt = Date.now();
    }

    // 숨김 상태 주석([//]: #) 포함 여부 진단
    const hasHudComments = turns.some((t) =>
      (t.replies || []).some((r) => /\[(?:\/\/|comment)\]:[ \t]*#/i.test(r.content || ''))
    );

    const realTurnCount = turns.filter((t) => !t.prologue).length;
    const title = String(raw.title || '크랙 대화').trim();

    return {
      title,
      chatTitle: String(raw.chatTitle || raw.subtitle || '').trim(),
      sourceChatId: String(raw.chatId || '').trim(),
      sourceStoryId: String(raw.storyId || '').trim(),
      coverUrl: String(raw.coverImage || raw.coverUrl || '').trim(),
      userNote: String(raw.userNote || '').trim(),
      persona: raw.persona || null, // { name, gender, profile }
      storySnapshot: raw.storySnapshot || null, // 크랙 사이트에서 직접 이주할 때 딸려오는 작품 정보
      rpMemory: rpMem,
      turns,
      stats: {
        realTurnCount,
        totalTurnCount: turns.length,
        hasHudComments,
        hasUserNote: Boolean(raw.userNote && String(raw.userNote).trim()),
        hasMemories: Boolean(rpMem.eventLog || rpMem.currentSituation),
      },
    };
  }

  // 분할 저장 파일(1of2, 2of2 등) 같은 방 자동 병합
  function mergeTwoCandidates(a, b) {
    const prologue = a.turns.find((t) => t.prologue) || b.turns.find((t) => t.prologue) || null;
    const byNo = new Map();
    const loose = [];
    for (const list of [a.turns, b.turns]) {
      for (const t of list) {
        if (t.prologue) continue;
        if (Number.isFinite(t.no) && t.no > 0) {
          const prev = byNo.get(t.no);
          if (!prev) byNo.set(t.no, t);
          else {
            byNo.set(t.no, {
              ...prev,
              user: t.user?.content ? t.user : prev.user,
              replies: t.replies?.length ? t.replies : prev.replies,
            });
          }
        } else {
          loose.push(t);
        }
      }
    }
    const sorted = [...byNo.entries()].sort((x, y) => x[0] - y[0]).map(([, v]) => v);
    return finalizeRoomCandidate({
      ...a,
      ...b,
      title: a.title || b.title,
      chatTitle: a.chatTitle || b.chatTitle,
      userNote: b.userNote || a.userNote,
      rpMemory: b.rpMemory?.eventLog ? b.rpMemory : a.rpMemory,
      turns: [...(prologue ? [prologue] : []), ...sorted, ...loose],
    });
  }

  function mergeSplitCandidates(items) {
    if (items.length <= 1) return items.map((x) => x.room);
    const groups = new Map();
    const out = [];
    for (const it of items) {
      const fn = String(it.filename || '').replace(/\.[^.]+$/, '');
      const splitM =
        fn.match(/^(.+?)(?:_\d{8}-\d{4})?_(?:프롤로그|\d+(?:-\d+)?턴)(?:_\d+of\d+)?$/i) ||
        fn.match(/^(.+?)_(?:part|split)?\d+of\d+$/i);
      const key = it.room.sourceChatId
        ? `cid:${it.room.sourceChatId}`
        : splitM
        ? `sp:${splitM[1].trim()}`
        : '';
      if (!key) {
        out.push(it.room);
        continue;
      }
      if (!groups.has(key)) {
        groups.set(key, it.room);
        out.push(it.room);
      } else {
        const prev = groups.get(key);
        const merged = mergeTwoCandidates(prev, it.room);
        groups.set(key, merged);
        out[out.indexOf(prev)] = merged;
      }
    }
    return out;
  }

  // ==================== 포맷별 파서 ====================
  function parseJsonLog(text, filename = '') {
    const data = JSON.parse(text);

    // 0) 디어리스트 챗 전용 원클릭 크랙 이주 패키지 (.dearest-room.json)
    if (data && data.kind === 'dearest-crack-migration') {
      const list = Array.isArray(data.rooms) ? data.rooms : [data.room];
      return list.filter(Boolean).map((r) =>
        finalizeRoomCandidate({
          ...r,
          turns: Array.isArray(r.turns) ? r.turns : messagesToRoomTurns(r.messages || []),
        })
      );
    }

    // 1) CCD 배열 JSON: [{role, content}, ...]
    if (Array.isArray(data)) {
      return [
        finalizeRoomCandidate({
          title: cleanFilenameTitle(filename) || '크랙 대화',
          turns: messagesToRoomTurns(data),
        }),
      ];
    }

    // 2) 크랙 라이브러리 전체 백업 JSON
    if (data && data.crackLibraryBackup && Array.isArray(data.books)) {
      return data.books.map((b) => finalizeRoomCandidate(b));
    }

    // 3) 디어리스트 챗 전체 백업 JSON
    if (data && data.kind === 'dearest-chat-backup' && Array.isArray(data.rooms)) {
      return data.rooms.map((r) => finalizeRoomCandidate(r));
    }

    // 4) 크랙 라이브러리 단일 도서 / crack-chat-plus JSON / 브릿지 JSON
    const meta = data.meta || {};
    const story = data.story || data.character || {};
    const offlineImages = data.offlineImages && typeof data.offlineImages === 'object' ? data.offlineImages : {};
    const title = data.title || meta.storyName || meta.title || story.name || cleanFilenameTitle(filename) || '크랙 대화';
    const chatTitle = data.subtitle || meta.chatTitle || (story.name && data.title && story.name !== data.title ? data.title : '');
    const memories = Array.isArray(data.memories) ? data.memories : (Array.isArray(meta.memories) ? meta.memories : []);
    const userNote = meta.userNote || data.userNote || (typeof story.userNote === 'string' ? story.userNote : story.userNote?.content) || '';
    const coverImage = data.coverUrl || meta.coverImage || data.coverImage || story.profileImage?.origin || story.profileImage?.w600 || '';
    const rpMemory = meta.longTermMemory || data.rpMemory || null;
    const persona = data.persona || (meta.personaName ? { name: meta.personaName } : null);

    let turns = [];
    if (Array.isArray(data.turns)) {
      turns = data.turns;
    } else if (Array.isArray(data.messages)) {
      turns = messagesToRoomTurns(data.messages, offlineImages);
    }

    return [
      finalizeRoomCandidate({
        title,
        chatTitle,
        coverImage,
        storyId: meta.storyId || data.storyId || story._id || '',
        chatId: meta.chatId || data.chatId || data._id || '',
        userNote,
        memories,
        rpMemory,
        persona,
        offlineImages,
        turns,
      }),
    ];
  }

  function parseTxtLog(raw, filename = '') {
    const text = String(raw || '').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    const fallbackTitle = cleanFilenameTitle(filename) || '크랙 대화';

    // A) CCD TXT: [user message] / [assistant message]
    if (/^\[(?:user|assistant)\s+message\]\s*$/im.test(text)) {
      const chunks = ('\n' + text.trim()).split(/\n(?:[ \t]*===[ \t]*\n+)?\[((?:user|assistant))\s+message\][ \t]*\n+/i);
      const msgs = [];
      for (let i = 1; i < chunks.length; i += 2) {
        const role = chunks[i].toLowerCase() === 'user' ? 'user' : 'assistant';
        const body = (chunks[i + 1] || '').replace(/\n+[ \t]*===[ \t]*$/, '').trim();
        msgs.push({ role, content: body });
      }
      return [finalizeRoomCandidate({ title: fallbackTitle, turns: messagesToRoomTurns(msgs) })];
    }

    // B) crack-chat-plus / 디어리스트 챗 TXT: ===== TURN N =====
    if (/(?:^|\n)={4,}\s*(?:TURN\s+[^\n=]+?|프롤로그)\s*={4,}\n/.test(text)) {
      const firstSplit = text.search(/={4,}\s*(?:TURN\s+|프롤로그)/);
      const header = text.slice(0, firstSplit).trim();
      const body = text.slice(firstSplit);
      const title = ((header.split('\n')[0] || fallbackTitle).replace(/^[『\[]|[』\]]$/g, '')).trim() || fallbackTitle;
      const chatTitle = header.match(/^대화:\s*(.+)$/m)?.[1]?.trim() || '';
      const chatId = header.match(/^채팅방\s*ID:\s*(\S+)$/m)?.[1]?.trim() || '';

      let userNote = '';
      const memories = [];
      const memIdx = header.search(/^장기기억\s+[\d,]+개:/m);
      const unIdx = header.search(/^유저노트:/m);
      if (unIdx >= 0) {
        userNote = header.slice(unIdx, memIdx > unIdx ? memIdx : undefined).replace(/^유저노트:\s*\n?/, '').trim();
      }
      if (memIdx >= 0) {
        for (const l of header.slice(memIdx).split('\n').slice(1)) {
          const s = l.replace(/^-\s*/, '').trim();
          if (!s) continue;
          const colon = s.indexOf(': ');
          if (colon > 0 && colon < 40) memories.push({ title: s.slice(0, colon), summary: s.slice(colon + 2) });
          else memories.push({ title: '', summary: s });
        }
      }

      const parts = body.split(/={4,}\s*(?:TURN\s+)?([^\n=]+?)\s*={4,}\n/);
      const turns = [];
      for (let i = 1; i < parts.length; i += 2) {
        const noStr = parts[i].trim();
        const seg = (parts[i + 1] || '').replace(/\n?\(다른 버전 \d+\)\n[\s\S]*$/, '').trim();
        const isPrologue = noStr === '0' || noStr === '프롤로그';
        const numM = noStr.match(/(\d+)/);
        const no = isPrologue ? 0 : (numM ? Number(numM[1]) : null);

        const userParts = [];
        const replies = [];
        if (/^\[(?:USER|CHARACTER)\]\n/m.test(seg)) {
          for (const b of seg.split(/\n(?=\[(?:USER|CHARACTER)\]\n)/)) {
            if (b.startsWith('[USER]\n')) userParts.push(b.slice(7).trim());
            else if (b.startsWith('[CHARACTER]\n')) replies.push({ content: b.slice(12).trim() });
            else if (b.trim()) replies.push({ content: b.trim() });
          }
        } else {
          replies.push({ content: seg });
        }
        turns.push({
          no,
          prologue: isPrologue,
          user: userParts.length ? { content: userParts.join('\n\n') } : null,
          replies,
        });
      }
      return [finalizeRoomCandidate({ title, chatTitle, chatId, userNote, memories, turns })];
    }

    // C) [USER] / [CHARACTER] / [AI] / [나] 태그 TXT
    if (/^\[(?:USER|CHARACTER|AI|ASSISTANT|나)\]\s*$/im.test(text)) {
      const blocks = ('\n' + text).split(/\n\[((?:USER|CHARACTER|AI|ASSISTANT|나))\][ \t]*\n/i);
      const msgs = [];
      for (let i = 1; i < blocks.length; i += 2) {
        const tag = blocks[i].toUpperCase();
        msgs.push({ role: tag === 'USER' || tag === '나' ? 'user' : 'assistant', content: (blocks[i + 1] || '').trim() });
      }
      return [finalizeRoomCandidate({ title: fallbackTitle, turns: messagesToRoomTurns(msgs) })];
    }

    throw new Error(`지원되는 크랙 대화 로그 구분자를 찾지 못했어요 (${filename}).`);
  }

  function parseMdLog(raw, filename = '') {
    const text = String(raw || '').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    const title = text.match(/^#\s+(.+)$/m)?.[1]?.trim() || cleanFilenameTitle(filename) || '크랙 대화';
    const turnHeaderRe = /^##\s+(프롤로그|\d+\s*턴|최근\s+\d+)\s*\n+/gm;
    const matches = [...text.matchAll(turnHeaderRe)];
    if (!matches.length) return parseTxtLog(text, filename);

    const headerPart = text.slice(0, matches[0].index);
    let userNote = '';
    const memories = [];
    const unMatch = headerPart.match(/^##\s+유저노트\s*\n+([\s\S]*?)(?=\n##\s+|\n---+\s*(?:\n|$)|$)/m);
    if (unMatch) userNote = unMatch[1].split('\n').map((l) => l.replace(/^>\s?/, '')).join('\n').trim();
    const memMatch = headerPart.match(/^##\s+장기기억(?:\s*\([\d,]+개\))?\s*\n+([\s\S]*?)(?=\n##\s+|\n---+\s*(?:\n|$)|$)/m);
    if (memMatch) {
      for (const line of memMatch[1].split('\n')) {
        const s = line.replace(/^-\s*/, '').trim();
        if (!s) continue;
        const bm = s.match(/^\*\*(.+?)\*\*\s*(?:—|–|-|:)\s*(.+)$/);
        if (bm) memories.push({ title: bm[1].trim(), summary: bm[2].trim() });
        else memories.push({ title: '', summary: s });
      }
    }

    const turns = [];
    for (let i = 0; i < matches.length; i++) {
      const heading = matches[i][1].trim();
      const start = matches[i].index + matches[i][0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
      const chunk = text.slice(start, end).replace(/<details><summary>다른 버전[\s\S]*?<\/details>/g, '').trim();
      const isPrologue = heading === '프롤로그';
      const noM = heading.match(/(\d+)/);
      const no = isPrologue ? 0 : (noM ? Number(noM[1]) : null);

      const userParts = [];
      const replies = [];
      if (/(?:^|\n)\*\*(?:나|AI|프롤로그)\*\*[ \t]*\n/.test('\n' + chunk)) {
        const roleBlocks = ('\n' + chunk).split(/\n\*\*(나|AI|프롤로그)\*\*[ \t]*\n+/);
        for (let k = 1; k < roleBlocks.length; k += 2) {
          const who = roleBlocks[k];
          const c = (roleBlocks[k + 1] || '').trim();
          if (who === '나') userParts.push(c);
          else if (c) replies.push({ content: c });
        }
      } else {
        // 디어리스트 챗 MD 내보내기 형식 (> **유저이름** 인용 블록)
        const quoteM = chunk.match(/^(?:>\s*\*\*[^*\n]+\*\*[^\n]*\n(?:>[^\n]*\n?)+)\n*([\s\S]*)$/);
        if (quoteM) {
          const uRaw = chunk
            .slice(0, chunk.length - quoteM[1].length)
            .split('\n')
            .slice(1)
            .map((l) => l.replace(/^>\s?/, ''))
            .join('\n')
            .trim();
          if (uRaw) userParts.push(uRaw);
          if (quoteM[1].trim()) replies.push({ content: quoteM[1].trim() });
        } else {
          replies.push({ content: chunk });
        }
      }
      turns.push({
        no,
        prologue: isPrologue,
        user: userParts.length ? { content: userParts.join('\n\n') } : null,
        replies,
      });
    }
    return [finalizeRoomCandidate({ title, userNote, memories, turns })];
  }

  function domBlockToMarkdown(rootEl) {
    if (!rootEl) return '';
    const clone = rootEl.cloneNode(true);
    clone.querySelectorAll('.message-actions, script, style, button, .who').forEach((el) => el.remove());
    clone.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src') || '';
      const alt = img.getAttribute('alt') || '';
      if (src) img.replaceWith(`\n![${alt}](${src})\n`);
    });
    clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    clone.querySelectorAll('hr').forEach((hr) => hr.replaceWith('\n\n---\n\n'));
    clone.querySelectorAll('p, div, li, blockquote, pre, h1, h2, h3, h4').forEach((blk) => blk.append('\n\n'));
    return (clone.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  async function parseHtmlLogAsync(raw, filename = '') {
    // 1) 크랙 라이브러리 단독 소장본 HTML
    const embedMatch = raw.match(/<script[^>]*id="crack-library-book-data"[^>]*>([\s\S]*?)<\/script>/i);
    if (embedMatch) return parseJsonLog(embedMatch[1].trim(), filename);

    const doc = new DOMParser().parseFromString(raw, 'text/html');

    // 2) CCD 전체 채팅 백업 HTML (#compressed-chat-data gzip)
    const ccdFullEl = doc.getElementById('compressed-chat-data');
    if (ccdFullEl && ccdFullEl.textContent) {
      const store = JSON.parse(ccdFullEl.textContent);
      const dec = new TextDecoder('utf-8');
      const rooms = [];
      for (const b64 of Object.values(store)) {
        if (!b64) continue;
        try {
          const ungzipped = await gunzipBytes(base64ToU8(b64));
          const roomObj = JSON.parse(dec.decode(ungzipped));
          if (!Array.isArray(roomObj?.messages) || !roomObj.messages.length) continue;
          const info = roomObj.story || roomObj.character || {};
          const title = info.name || roomObj.title || '크랙 대화';
          const userNote = typeof info.userNote === 'string' ? info.userNote : (info.userNote?.content || '');
          // CCD 전체 백업은 이미 시간순 배열
          rooms.push(
            finalizeRoomCandidate({
              title,
              chatTitle: roomObj.title && roomObj.title !== title ? roomObj.title : '',
              coverImage: info.profileImage?.origin || info.profileImage?.w600 || '',
              storyId: info._id || '',
              chatId: roomObj._id || '',
              userNote,
              turns: messagesToRoomTurns(
                roomObj.messages.map((m, idx) => ({ ...m, turn: idx }))
              ),
            })
          );
        } catch (_) {}
      }
      if (rooms.length) return rooms;
    }

    // 3) CCD 단일 HTML (.message-wrapper.user / .assistant)
    const ccdWrappers = [...doc.querySelectorAll('.chat-container .message-wrapper, .message-wrapper.user, .message-wrapper.assistant')];
    if (ccdWrappers.length) {
      const title = (doc.querySelector('.character-name')?.textContent || doc.title || cleanFilenameTitle(filename) || '크랙 대화')
        .replace(/\s*(?:Chat Log|-\s*채팅 로그)\s*$/i, '')
        .trim();
      let userNote = '';
      const unM = raw.match(/const\s+userNoteContent\s*=\s*("(?:\\.|[^"\\])*")\s*;/);
      if (unM) {
        try { userNote = JSON.parse(unM[1]); } catch (_) {}
      }
      const msgs = [];
      for (const w of ccdWrappers) {
        const role = w.classList.contains('user') ? 'user' : 'assistant';
        const content = domBlockToMarkdown(w.querySelector('.message-bubble') || w);
        if (content) msgs.push({ role, content, turn: msgs.length });
      }
      return [finalizeRoomCandidate({ title, userNote, turns: messagesToRoomTurns(msgs) })];
    }

    // 4) crack-chat-plus / 크랙 라이브러리 / 디어리스트 챗 HTML (section.t)
    const sections = [...doc.querySelectorAll('section.t')];
    if (sections.length) {
      const title = (doc.querySelector('header h1, h1')?.textContent || doc.title || cleanFilenameTitle(filename) || '크랙 대화')
        .replace(/\s*·\s*(?:프롤로그|\d+(?:-\d+)?턴).*$/, '')
        .trim();
      const turns = sections.map((sec, idx) => {
        const label = (sec.querySelector(':scope > h2')?.textContent || '').trim();
        const isPrologue = label === '프롤로그' || sec.id === 'p';
        const noM = label.match(/(\d+)/);
        const no = isPrologue ? 0 : (noM ? Number(noM[1]) : idx + 1);
        const userParts = [];
        const replies = [];
        for (const mEl of sec.querySelectorAll(':scope > .m')) {
          const isUser = mEl.classList.contains('u');
          const content = domBlockToMarkdown(mEl.querySelector('.tx') || mEl);
          if (isUser) {
            if (content) userParts.push(content);
          } else if (content) {
            replies.push({ content });
          }
        }
        return {
          no,
          prologue: isPrologue,
          user: userParts.length ? { content: userParts.join('\n\n') } : null,
          replies,
        };
      });
      return [finalizeRoomCandidate({ title, turns })];
    }

    return parseTxtLog(doc.body?.textContent || raw, filename);
  }

  async function parseArchiveLogAsync(file) {
    const entries = await unzipBuffer(await file.arrayBuffer());
    const dec = new TextDecoder('utf-8');

    if (entries.has('crack-library-backup.json')) {
      return parseJsonLog(dec.decode(entries.get('crack-library-backup.json')), file.name);
    }

    const opfEntry = [...entries.keys()].find((k) => k.endsWith('.opf'));
    if (!opfEntry) {
      // 분할 ZIP 또는 크랙 전체 채팅방 내보내기 ZIP
      const sorted = [...entries.entries()].sort((a, b) => a[0].localeCompare(b[0], 'ko', { numeric: true }));
      const collected = [];
      for (const [name, bytes] of sorted) {
        if (/(?:^|\/)\.|__MACOSX|_전체목록_요약\.txt$/i.test(name)) continue;
        if (!/\.(?:json|txt|md|html|htm)$/i.test(name)) continue;
        const baseName = name.split('/').pop();
        try {
          const rooms = await parseTextByFilenameAsync(dec.decode(bytes), baseName);
          for (const r of rooms) collected.push({ room: r, filename: baseName });
        } catch (_) {}
      }
      return mergeSplitCandidates(collected);
    }

    // EPUB (crack-chat-plus / 디어리스트 챗 EPUB)
    const opfDoc = new DOMParser().parseFromString(dec.decode(entries.get(opfEntry)), 'application/xml');
    const title = (opfDoc.querySelector('title')?.textContent || cleanFilenameTitle(file.name))
      .replace(/\s*·\s*(?:프롤로그|\d+(?:-\d+)?턴).*$/, '')
      .trim();
    const chapterKeys = [...entries.keys()]
      .filter((k) => /\.xhtml$/i.test(k) && !/(?:nav|info)\.xhtml$/i.test(k))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

    const turns = [];
    for (const key of chapterKeys) {
      const doc = new DOMParser().parseFromString(dec.decode(entries.get(key)), 'application/xhtml+xml');
      for (const sec of doc.querySelectorAll('section.t')) {
        const label = (sec.querySelector(':scope > h2')?.textContent || '').trim();
        const isPrologue = label === '프롤로그';
        const noM = label.match(/(\d+)/);
        const userParts = [];
        const replies = [];
        for (const mEl of sec.querySelectorAll(':scope > div.m')) {
          const isU = mEl.classList.contains('u');
          const pList = [...mEl.querySelectorAll('p:not(.who):not(.img)')];
          const content = pList
            .map((p) => {
              const c = p.cloneNode(true);
              c.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
              return c.textContent || '';
            })
            .join('\n\n')
            .trim();
          if (isU && content) userParts.push(content);
          else if (!isU && content) replies.push({ content });
        }
        turns.push({
          no: isPrologue ? 0 : (noM ? Number(noM[1]) : null),
          prologue: isPrologue,
          user: userParts.length ? { content: userParts.join('\n\n') } : null,
          replies,
        });
      }
    }
    return [finalizeRoomCandidate({ title, turns })];
  }

  async function parseTextByFilenameAsync(text, filename = '') {
    const lower = String(filename || '').toLowerCase();
    const trimmed = String(text || '').trim();
    if (lower.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return parseJsonLog(text, filename);
      } catch (e) {
        if (lower.endsWith('.json')) throw e;
      }
    }
    if (lower.endsWith('.html') || lower.endsWith('.htm') || /^<!doctype html|^<html/i.test(trimmed)) {
      return parseHtmlLogAsync(text, filename);
    }
    if (lower.endsWith('.md') && !/={4,}\s*TURN\s+/.test(text)) {
      return parseMdLog(text, filename);
    }
    return parseTxtLog(text, filename);
  }

  async function parseLogFiles(fileList) {
    const files = Array.from(fileList || []).sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));
    const collected = [];
    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.zip') || lower.endsWith('.epub')) {
        const rooms = await parseArchiveLogAsync(file);
        for (const r of rooms) collected.push({ room: r, filename: file.name });
      } else {
        const text = await file.text();
        const rooms = await parseTextByFilenameAsync(text, file.name);
        for (const r of rooms) collected.push({ room: r, filename: file.name });
      }
    }
    return mergeSplitCandidates(collected).filter((r) => r.turns.length > 0);
  }

  global.DearestLogImporter = {
    cleanExtensionArtifactsKeepHud,
    messagesToRoomTurns,
    finalizeRoomCandidate,
    parseJsonLog,
    parseTxtLog,
    parseMdLog,
    parseHtmlLogAsync,
    parseArchiveLogAsync,
    parseTextByFilenameAsync,
    parseLogFiles,
  };
})(window);
