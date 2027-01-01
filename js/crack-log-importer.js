/* 디어리스트 챗 — 만능 기존 크랙 채팅 + RP 도우미 100% 호환 임포터 (상태 주석 [//]: # · 스와이프 · 기억 커서 무손실 보존)
 * 지원 포맷:
 * 1) 크랙 직접 이주 패키지 (.dearest-room.json / postMessage 브릿지: 메시지 원문 + 페르소나 + 유저노트 + 요약 메모리 + 작품 스냅샷)
 * 2) 크랙 RP 도우미 백업 (_rpHelperBackup v2.6~v3.1.12 / _wishRpManagerBackup / 자료집 팩 / 재정리 JSON — 대화 로그와 동시 드롭 시 자동 매칭 병합!)
 * 3) Crack Chat Downloader (CCD): 단일 HTML · 전체 채팅 백업 HTML(#compressed-chat-data gzip) · TXT([user/assistant message] ===) · JSON(최신순 배열)
 * 4) 플레이로그 TXT ([작품명] ... === [User] ... ===)
 * 5) 크랙 채팅 편의 기능 (crack-chat-plus): TXT(===== TURN N ===== + 다른 버전 보존) · MD(## N턴 + 다른 버전 보존) · HTML(section.t) · JSON · EPUB · 분할 ZIP 자동 합본
 * 6) 크랙 라이브러리 (crack-library): .book.json · 전체 백업(.json / .zip) · 단독 소장본(.html)
 */
(function (global) {
  'use strict';

  const S = global.DearestStorage;

  // 확장 프로그램이 유저 입력/응답에 임시 주입했던 시스템 캐리어 블록만 청소하고,
  // 작품 프롬프트의 숨김 상태 주석([//]: # "U ...|M 1단|...")은 다음 턴 연속성을 위해 100% 그대로 보존합니다!
  const OPEN = '(?:<|&lt;)';
  const CLOSE = '(?:>|&gt;)';
  const FAMILIES = 'CRACK_RP_HELPER|CRACK_RP_SETUP|RP_CONTEXT_MANAGER|WISH_SESSION_SETUP|RP_CTX';
  const RE_EXT_INJECT_BLOCK = new RegExp(
    `(?:(^|\\n)[\\\\?])?${OPEN}!--\\s*(${FAMILIES})(?:_START)?\\b(?:(?!${OPEN}!--\\s*\\2(?:_START)?\\b)[\\s\\S])*?\\2_END\\s*--${CLOSE}`,
    'gi'
  );
  const RE_TAG_BLOCK = (name) =>
    new RegExp(`${OPEN}${name}\\b(?:(?!${OPEN}${name}\\b)[\\s\\S])*?${OPEN}\\/${name}\\s*${CLOSE}`, 'gi');
  const RE_CB_NOTE = /\[(?:CB-NOTE|RPH-EXT-NOTE)\][\s\S]*?\[\/(?:CB-NOTE|RPH-EXT-NOTE)\]/gi;

  function cleanExtensionArtifactsKeepHud(raw) {
    let text = String(raw ?? '').replace(/\r\n?/g, '\n').replace(/\uFEFF/g, '');
    for (let i = 0; i < 3; i++) {
      const before = text;
      text = text
        .replace(RE_EXT_INJECT_BLOCK, (_, nl) => nl || '')
        .replace(RE_TAG_BLOCK('rph_readonly_archive'), '')
        .replace(RE_TAG_BLOCK('rp_context_manager'), '')
        .replace(RE_TAG_BLOCK('ooc_lore_context'), '')
        .replace(RE_CB_NOTE, '');
      if (text === before) break;
    }
    if (global.DearestRpHelper?.stripLeakedInternalPrompt) {
      text = global.DearestRpHelper.stripLeakedInternalPrompt(text);
    }
    return text.replace(/\n{3,}/g, '\n\n').trim();
  }

  function extractInlineCarrierBeforeClean(rawTexts) {
    if (!global.DearestRpHelper?.extractEmbeddedRpHelperCarrier) return { found: false };
    try {
      return global.DearestRpHelper.extractEmbeddedRpHelperCarrier(rawTexts);
    } catch (_) {
      return { found: false };
    }
  }

  function isRpHelperJsonObject(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    if (data._rpHelperBackup || data._wishRpManagerBackup || data._rpCloudSnapshot || data._dearestSnapshot) return true;
    const fmt = String(data.format || '').toLowerCase();
    if (/^rph-/.test(fmt)) return true;
    if (Array.isArray(data.characterLibraries) && !Array.isArray(data.messages) && !Array.isArray(data.turns)) return true;
    if (
      Array.isArray(data.rooms) &&
      data.kind !== 'dearest-chat-backup' &&
      data.kind !== 'dearest-crack-migration' &&
      (data.backupSchema || data.cognitionRooms || data.rooms.some((r) => Array.isArray(r?.slots)))
    ) {
      return true;
    }
    return false;
  }

  // ==================== Deflate / Gzip / ZIP 해제 ====================
  async function decompressBytes(bytes, format) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('이 브라우저는 압축 파일 해제를 지원하지 않습니다.');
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
    if (eocd < 0) throw new Error('올바른 ZIP/EPUB 파일이 아닙니다.');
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

    // 1) parentTurnId 체인 (최신순·오래된순 양방향 모두 지원 + 활성 체인 외 재생성 대안 답변을 swipes로 무손실 보존!)
    const tsOfMsg = (m) => {
      if (typeof m?.createdAt === 'number') return m.createdAt;
      const raw = m?.createdAt || m?.created_at;
      const t = raw ? Date.parse(raw) : idToMs(m?._id || m?.id);
      return Number.isFinite(t) ? t : 0;
    };
    if (list.some((m) => m && m.parentTurnId && m.turnId)) {
      const byTurn = new Map();
      const children = new Map();
      for (const m of list) {
        if (m?.turnId && !byTurn.has(m.turnId)) byTurn.set(m.turnId, m);
        const pk = String(m?.parentTurnId || '');
        if (!children.has(pk)) children.set(pk, []);
        children.get(pk).push(m);
      }
      const first = list[0];
      const last = list[list.length - 1];
      let head = null;
      if (first?.parentTurnId && !last?.parentTurnId) {
        head = first;
      } else if (!first?.parentTurnId && last?.parentTurnId) {
        head = last;
      } else {
        head = tsOfMsg(first) >= tsOfMsg(last) ? first : last;
      }
      if (head?.turnId) {
        const chain = [];
        const seen = new Set();
        let cur = head;
        while (cur && cur.turnId && !seen.has(cur.turnId)) {
          seen.add(cur.turnId);
          chain.push(cur);
          cur = cur.parentTurnId ? byTurn.get(cur.parentTurnId) : null;
        }
        if (chain.length >= Math.min(2, Math.floor(list.length * 0.25))) {
          chain.reverse();
          return chain.map((m) => {
            const rLow = String(m?.role || m?.sender || '').toLowerCase();
            const isUserMsg = rLow === 'user' || rLow === 'human' || rLow === '나' || rLow === '유저' || m?.isMine;
            if (isUserMsg || Array.isArray(m?.swipes) || Array.isArray(m?.alternatives)) return m;
            const sibs = (children.get(String(m?.parentTurnId || '')) || []).filter((x) => {
              const xr = String(x?.role || x?.sender || '').toLowerCase();
              return xr !== 'user' && xr !== 'human' && !x?.isMine;
            });
            if (sibs.length <= 1) return m;
            const sortedSibs = [...sibs].sort((a, b) => tsOfMsg(a) - tsOfMsg(b));
            const activeSwipeIdx = sortedSibs.findIndex((x) => x.turnId === m.turnId);
            return {
              ...m,
              swipes: sortedSibs,
              swipeId: activeSwipeIdx >= 0 ? activeSwipeIdx : sortedSibs.length - 1,
            };
          });
        }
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

    // 4) p. N 또는 【#N】 헤더 비교
    const pageNums = [];
    for (let i = 0; i < list.length; i++) {
      const pm =
        String(list[i]?.content || '').match(/(?:^|\n)\s*>?\s*p\.\s*(\d+)\b/i) ||
        String(list[i]?.content || '').match(/【#(\d+)】/);
      if (pm) pageNums.push(Number(pm[1]));
    }
    if (pageNums.length >= 2 && pageNums[0] !== pageNums[pageNums.length - 1]) {
      return pageNums[0] > pageNums[pageNums.length - 1] ? list.reverse() : list;
    }

    // 5) CCD 최신순 bare [{role, content}] 배열
    const isBare = list.every(
      (m) => m && typeof m === 'object' && !('turn' in m) && !('id' in m) && !('_id' in m) && !('createdAt' in m)
    );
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
      const role =
        rawRole === 'user' || rawRole === 'human' || rawRole === '나' || rawRole === '유저' || rawRole === 'player' || m.isMine
          ? 'user'
          : 'assistant';
      const explicitTurn = Number.isFinite(Number(m.turn)) ? Number(m.turn) : null;
      const msgId = String(m._id || m.id || m.messageId || m.turnId || '').trim();
      const isPrologue = Boolean(
        m.prologue ||
          m.isPrologue ||
          explicitTurn === 0 ||
          (turns.length === 0 && role !== 'user' && !m.parentTurnId)
      );

      const rawBody = m.content ?? m.message ?? '';
      const content = cleanExtensionArtifactsKeepHud(rawBody);
      const imgs = extractMsgImages(m, offlineImages);
      const ts =
        typeof m.createdAt === 'number'
          ? m.createdAt
          : m.createdAt
          ? Date.parse(m.createdAt) || Date.now()
          : idToMs(m._id || m.id) || Date.now();

      if (role === 'user') {
        if (cur && !cur.prologue && cur.user && !cur.replies.length && (explicitTurn == null || cur.no === explicitTurn)) {
          cur.user.content = [cur.user.content, content].filter(Boolean).join('\n\n');
          if (msgId) cur.user.messageId = msgId;
        } else {
          cur = {
            no: explicitTurn,
            messageId: msgId,
            prologue: false,
            user: { content, createdAt: ts, messageId: msgId },
            activeIdx: 0,
            replies: [],
          };
          turns.push(cur);
        }
      } else {
        const buildRep = (bodyTxt, subId, subModel) => ({
          id: S ? S.uid('rep') : `rep_${i}_${Math.random().toString(36).slice(2, 5)}`,
          messageId: subId || msgId,
          content: cleanExtensionArtifactsKeepHud(bodyTxt),
          model: subModel || m.model || m.crackerModel || '크랙 로그',
          createdAt: ts,
          illustrations: imgs.map((u) => ({ url: u, model: '불러온 삽화' })),
        });

        const altList = Array.isArray(m.swipes)
          ? m.swipes
          : Array.isArray(m.alternatives)
          ? m.alternatives
          : Array.isArray(m.versions)
          ? m.versions
          : null;
        const builtReplies = altList && altList.length
          ? altList
              .map((alt) =>
                typeof alt === 'string'
                  ? buildRep(alt, '', '')
                  : buildRep(alt?.content ?? alt?.text ?? '', String(alt?._id || alt?.id || ''), alt?.model || '')
              )
              .filter((r) => r.content || r.illustrations.length)
          : [buildRep(rawBody, msgId, '')];

        const activeSwipeIdx = Number.isFinite(Number(m.swipeId ?? m.activeIdx))
          ? Math.min(Math.max(0, Number(m.swipeId ?? m.activeIdx)), Math.max(0, builtReplies.length - 1))
          : 0;

        if (isPrologue && turns.length === 0) {
          turns.push({
            no: 0,
            messageId: msgId,
            prologue: true,
            user: null,
            activeIdx: activeSwipeIdx,
            replies: builtReplies,
          });
          cur = null;
        } else if (
          cur &&
          !cur.prologue &&
          cur.replies.length > 0 &&
          ((explicitTurn != null && cur.no === explicitTurn) ||
            (m.parentTurnId && cur.parentTurnId && m.parentTurnId === cur.parentTurnId))
        ) {
          // 같은 턴의 대안 스와이프 응답 병합
          cur.replies.push(...builtReplies);
          cur.activeIdx = cur.replies.length - 1;
          if (msgId) cur.messageId = msgId;
        } else if (!cur || cur.replies.length > 0) {
          cur = {
            no: explicitTurn,
            parentTurnId: m.parentTurnId || '',
            messageId: msgId,
            prologue: false,
            user: null,
            activeIdx: activeSwipeIdx,
            replies: builtReplies,
          };
          turns.push(cur);
        } else {
          cur.replies.push(...builtReplies);
          cur.activeIdx = activeSwipeIdx;
          if (msgId) cur.messageId = msgId;
        }
      }
    }
    return turns;
  }

  function cleanFilenameTitle(filename = '') {
    return String(filename || '')
      .replace(/\.[^.]+$/, '')
      .replace(/^플레이로그\s+/i, '')
      .replace(/(?:_\d{4}-\d{2}-\d{2}[_-]\d{4})?$/i, '')
      .replace(/(?:_\d{8}-\d{4})?_(?:프롤로그|\d+(?:-\d+)?턴)(?:_\d+of\d+)?$/i, '')
      .replace(/_\d+of\d+$/i, '')
      .trim();
  }

  function extractStorySnapshotFromRaw(rawStory, fallbackTitle = '') {
    if (!rawStory || typeof rawStory !== 'object') return null;
    const mainPrompt = String(
      rawStory.mainPrompt || rawStory.prompt || rawStory.systemPrompt || rawStory.characterPrompt || rawStory.worldview || ''
    ).trim();
    const description = String(rawStory.description || rawStory.summary || rawStory.intro || '').trim();
    const startingSets = Array.isArray(rawStory.startingSets)
      ? rawStory.startingSets
      : Array.isArray(rawStory.startings)
      ? rawStory.startings.map((s, idx) => ({
          name: String(s.name || s.title || `시작 설정 ${idx + 1}`),
          prologue: String(s.prologue || s.firstMessage || s.greeting || ''),
          situation: String(s.situation || s.sceneSetting || s.prompt || ''),
        }))
      : rawStory.firstMessage || rawStory.greeting
      ? [
          {
            name: '기본 시작',
            prologue: String(rawStory.firstMessage || rawStory.greeting || ''),
            situation: String(rawStory.sceneSetting || rawStory.situation || ''),
          },
        ]
      : [];

    const keywordBook = Array.isArray(rawStory.keywordBook)
      ? rawStory.keywordBook
      : Array.isArray(rawStory.lorebook) || Array.isArray(rawStory.keywords)
      ? (rawStory.lorebook || rawStory.keywords).map((k, idx) => ({
          id: String(k.id || k._id || `kw_${idx + 1}`),
          title: String(k.title || k.name || `키워드 ${idx + 1}`),
          keywords: Array.isArray(k.keywords)
            ? k.keywords
            : Array.isArray(k.triggers)
            ? k.triggers
            : String(k.keyword || '')
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
          body: String(k.body || k.content || k.prompt || ''),
          enabled: k.enabled !== false,
        }))
      : [];

    const mediaMap = rawStory.mediaMap && typeof rawStory.mediaMap === 'object' ? { ...rawStory.mediaMap } : {};
    if (Array.isArray(rawStory.situationImages)) {
      for (const si of rawStory.situationImages) {
        const cat = String(si?.category || si?.character || '').trim();
        const sit = String(si?.situation || si?.emotion || si?.name || '').trim();
        const url = String(si?.url || si?.imageUrl || si?.origin || '').trim();
        if (url && (cat || sit)) {
          const key = cat && sit ? `${cat}::${sit}` : cat || sit;
          mediaMap[key] = url;
        }
      }
    }

    if (!mainPrompt && !description && !startingSets.length && !keywordBook.length && !Object.keys(mediaMap).length) {
      return null;
    }

    return {
      id: String(rawStory.id || rawStory._id || ''),
      title: String(rawStory.title || rawStory.name || fallbackTitle || '크랙 작품').trim(),
      description,
      mainPrompt,
      stateDefinitions: String(rawStory.stateDefinitions || rawStory.statPrompt || '').trim(),
      postHistoryPrompt: String(rawStory.postHistoryPrompt || '').trim(),
      safetyMode: Boolean(rawStory.safetyMode ?? rawStory.isSafety),
      coverUrl: String(rawStory.coverUrl || rawStory.profileImage?.origin || rawStory.profileImage?.w600 || '').trim(),
      startingSets,
      keywordBook,
      mediaMap,
      mediaNotes: rawStory.mediaNotes || {},
      shortcuts: Array.isArray(rawStory.shortcuts) ? rawStory.shortcuts : [],
    };
  }

  function finalizeRoomCandidate(raw) {
    // 0) 청소 전 원문에서 인라인 RP 도우미 캐리어가 들어 있는지 먼저 추출!
    const rawPool = [];
    for (const t of raw.turns || []) {
      if (t?.user?.content) rawPool.push(t.user.content);
      for (const r of t?.replies || []) {
        if (r?.content) rawPool.push(r.content);
      }
    }
    for (const m of raw.rawMessagesForCarrier || []) {
      if (m?.content || m?.message) rawPool.push(m.content || m.message);
    }
    const carrierHit = extractInlineCarrierBeforeClean(rawPool);

    const turns = (raw.turns || [])
      .map((t, idx) => {
        const isPrologue = Boolean(t.prologue || (idx === 0 && !t.user && (t.no === 0 || t.label === '프롤로그')));
        const userText = t.user?.content ? cleanExtensionArtifactsKeepHud(t.user.content) : '';
        const user = userText
          ? {
              content: userText,
              createdAt: t.user.createdAt || Date.now(),
              messageId: String(t.user.messageId || t.messageId || ''),
            }
          : null;
        const replies = (t.replies || [])
          .map((r, ri) => {
            const c = cleanExtensionArtifactsKeepHud(r.content || '');
            const imgs = extractMsgImages(r, raw.offlineImages || {});
            const illusts =
              Array.isArray(r.illustrations) && r.illustrations.length
                ? r.illustrations
                : imgs.map((u) => ({ url: u, model: '불러온 삽화' }));
            return {
              id: r.id || (S ? S.uid('rep') : `rep_${idx}_${ri}`),
              messageId: String(r.messageId || ''),
              content: c,
              model: r.model || '크랙 로그',
              createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.parse(r.createdAt) || Date.now(),
              illustrations: illusts,
            };
          })
          .filter((r) => r.content || r.illustrations.length);

        return {
          id: t.id || (S ? S.uid('turn') : `turn_${idx}`),
          messageId: String(t.messageId || replies[0]?.messageId || user?.messageId || ''),
          no: isPrologue ? 0 : Number.isFinite(Number(t.no)) ? Number(t.no) : idx,
          prologue: isPrologue,
          user,
          activeIdx: Math.min(Math.max(0, Number(t.activeIdx) || 0), Math.max(0, replies.length - 1)),
          replies,
        };
      })
      .filter((t) => t.user || t.replies.length);

    const RPH = global.DearestRpHelper;
    let rpMem = RPH?.ensureRichMemory
      ? RPH.ensureRichMemory(raw.rpMemory)
      : {
          summaryCards: [],
          currentSituation: '',
          eventLog: '',
          foreshadowing: '',
          timeline: '',
          relations: [],
          lastSummarizedTurn: 0,
          updatedAt: 0,
          ...(raw.rpMemory || {}),
        };

    // 크랙 순정 요약 메모리(memories: [{title, summary}])를 요약 카드 + 사건 일지로 무손실 이식
    if (Array.isArray(raw.memories) && raw.memories.length) {
      const existingCardSigs = new Set(
        (rpMem.summaryCards || []).map((c) =>
          `${String(c?.title || '').trim()}|${String(c?.summary || '').trim().slice(0, 40)}`
        )
      );
      raw.memories.forEach((m, mi) => {
        const title = typeof m === 'object' ? String(m.title || `기억 ${mi + 1}`).trim() : `기억 ${mi + 1}`;
        const summary = typeof m === 'object' ? String(m.summary || m.content || '').trim() : String(m || '').trim();
        if (!summary) return;
        const sig = `${title}|${summary.slice(0, 40)}`;
        if (!existingCardSigs.has(sig)) {
          rpMem.summaryCards = rpMem.summaryCards || [];
          rpMem.summaryCards.push({
            id: String((typeof m === 'object' && (m._id || m.id)) || `ltm_crack_${mi + 1}`),
            title: title.slice(0, 32),
            summary: summary.slice(0, 420),
            enabled: true,
            pinned: Boolean(typeof m === 'object' && m.pinned),
            userEdited: false,
            updatedAt: Date.now(),
          });
          existingCardSigs.add(sig);
        }
      });
      if (!rpMem.eventLog) {
        rpMem.eventLog = raw.memories
          .map((m) => (typeof m === 'object' && m.title ? `• [${m.title}] ${m.summary || ''}` : `• ${m?.summary || m}`))
          .filter((s) => s.length > 2)
          .join('\n');
      }
    }

    const realTurnCount = turns.filter((t) => !t.prologue).length;
    const title = String(raw.title || '크랙 대화').trim();

    const candidate = {
      title,
      chatTitle: String(raw.chatTitle || raw.subtitle || '').trim(),
      sourceChatId: String(raw.chatId || raw.sourceChatId || '').trim(),
      apiChatId: String(raw.apiChatId || raw.chatId || raw.sourceChatId || '').trim(),
      sourceStoryId: String(raw.storyId || raw.sourceStoryId || '').trim(),
      startSetName: String(raw.startSetName || '').trim(),
      storyState: String(raw.storyState || '').trim(),
      coverUrl: String(raw.coverImage || raw.coverUrl || '').trim(),
      userNote: String(raw.userNote || '').trim(),
      roomSheet: String(raw.roomSheet || '').trim(),
      roomMemo: String(raw.roomMemo || '').trim(),
      characterSlots: Array.isArray(raw.characterSlots) ? raw.characterSlots : [],
      extraRules: Array.isArray(raw.extraRules) ? raw.extraRules : [],
      lorebook: Array.isArray(raw.lorebook) ? raw.lorebook : [],
      coachCharacterMemo: String(raw.coachCharacterMemo || '').trim(),
      rpCoachMsgs: Array.isArray(raw.rpCoachMsgs) ? raw.rpCoachMsgs : [],
      persona: raw.persona || null,
      storySnapshot: raw.storySnapshot || extractStorySnapshotFromRaw(raw.rawStoryObj, title),
      rpMemory: rpMem,
      turns,
    };

    // 인라인 캐리어에서 복원한 RP 도우미 기억이 있으면 자동 병합!
    if (carrierHit.found && RPH?.mergeRpHelperRoomDataIntoRoom) {
      RPH.mergeRpHelperRoomDataIntoRoom(
        candidate,
        {
          rpMemory: carrierHit.rpMemory,
          extraRules: carrierHit.extraRules,
          characterSlots: carrierHit.characterSlots,
          loreCards: carrierHit.loreCards,
          userNote: carrierHit.extNote,
        },
        { overwriteTextFields: !candidate.rpMemory?.currentSituation }
      );
    }

    // 기존 기억이 존재하는데 lastSummarizedTurn이 0이면 현재 가져온 턴까지 이미 정리된 상태로 인식 (불필요한 재요약 원천 차단!)
    const finalMem = candidate.rpMemory;
    const hasAnyMemory = Boolean(
      finalMem &&
        (finalMem.currentSituation ||
          finalMem.eventLog ||
          finalMem.foreshadowing ||
          (finalMem.summaryCards && finalMem.summaryCards.length) ||
          (finalMem.threadsList && finalMem.threadsList.length) ||
          (finalMem.relations && finalMem.relations.length))
    );
    if (hasAnyMemory && (!finalMem.lastSummarizedTurn || finalMem.lastSummarizedTurn > realTurnCount) && realTurnCount > 0) {
      finalMem.lastSummarizedTurn = realTurnCount;
      finalMem._tentativeLastTurn = true;
      finalMem.updatedAt = Date.now();
    }

    const hasHudComments = turns.some((t) =>
      (t.replies || []).some((r) => /\[(?:\/\/|comment)\]:[ \t]*#/i.test(r.content || ''))
    );

    candidate.stats = {
      realTurnCount,
      totalTurnCount: turns.length,
      swipeCount: turns.reduce((acc, t) => acc + Math.max(0, (t.replies?.length || 1) - 1), 0),
      hasHudComments,
      hasUserNote: Boolean(candidate.userNote),
      hasMemories: hasAnyMemory,
      hasInlineCarrierRecovered: Boolean(carrierHit.found),
      hasRpHelperBackup: Boolean(raw._pairedRphBackup),
      hasStorySnapshot: Boolean(candidate.storySnapshot),
    };

    return candidate;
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
    const merged = finalizeRoomCandidate({
      ...a,
      ...b,
      title: a.title || b.title,
      chatTitle: a.chatTitle || b.chatTitle,
      userNote: b.userNote || a.userNote,
      storySnapshot: b.storySnapshot || a.storySnapshot,
      persona: b.persona || a.persona,
      rpMemory: a.rpMemory,
      turns: [...(prologue ? [prologue] : []), ...sorted, ...loose],
    });
    if (b.rpMemory && global.DearestRpHelper?.mergeRpHelperRoomDataIntoRoom) {
      global.DearestRpHelper.mergeRpHelperRoomDataIntoRoom(merged, {
        rpMemory: b.rpMemory,
        loreCards: b.lorebook,
        characterSlots: b.characterSlots,
        extraRules: b.extraRules,
      });
    }
    return merged;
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
    const data = JSON.parse(String(text || '').replace(/^\uFEFF/, ''));

    // RP 도우미 전용 백업 JSON이 단독으로 들어온 경우 별도 표식으로 반환
    if (isRpHelperJsonObject(data)) {
      const err = new Error('RP_HELPER_BACKUP_JSON');
      err.isRpHelperBackup = true;
      throw err;
    }

    // 0) 디어리스트 챗 전용 원클릭 크랙 이주 패키지 (.dearest-room.json)
    if (data && data.kind === 'dearest-crack-migration') {
      const list = Array.isArray(data.rooms) ? data.rooms : [data.room];
      return list.filter(Boolean).map((r) => {
        const cand = finalizeRoomCandidate({
          ...r,
          rawMessagesForCarrier: r.messages || [],
          turns: Array.isArray(r.turns) ? r.turns : messagesToRoomTurns(r.messages || []),
        });
        const embeddedRph = r.rpHelperBackup || data.rpHelperBackup;
        if (embeddedRph && global.DearestRpHelper?.parseRpHelperFile) {
          try {
            const parsedRph = global.DearestRpHelper.parseRpHelperFile(embeddedRph);
            const matchedRm =
              (parsedRph?.rooms || []).find((rm) => rm.chatId === cand.sourceChatId || rm.apiChatId === cand.sourceChatId) ||
              parsedRph?.rooms?.[0];
            if (matchedRm) {
              global.DearestRpHelper.mergeRpHelperRoomDataIntoRoom(cand, matchedRm, { overwriteTextFields: true });
              cand.stats.hasRpHelperBackup = true;
              cand.stats.hasMemories = true;
            }
          } catch (_) {}
        }
        return cand;
      });
    }

    // 1) CCD 배열 JSON: [{role, content}, ...]
    if (Array.isArray(data)) {
      return [
        finalizeRoomCandidate({
          title: cleanFilenameTitle(filename) || '크랙 대화',
          rawMessagesForCarrier: data,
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

    // 4) 크랙 라이브러리 단일 도서 / crack-chat-plus JSON / 브릿지 JSON / 크랙 원본 API JSON
    const meta = data.meta || {};
    const story = data.story || data.character || {};
    const offlineImages = data.offlineImages && typeof data.offlineImages === 'object' ? data.offlineImages : {};
    const title = data.title || meta.storyName || meta.title || story.name || story.title || cleanFilenameTitle(filename) || '크랙 대화';
    const chatTitle = data.subtitle || meta.chatTitle || (story.name && data.title && story.name !== data.title ? data.title : '');
    const memories = Array.isArray(data.memories)
      ? data.memories
      : Array.isArray(meta.memories)
      ? meta.memories
      : Array.isArray(data.summaryMemories)
      ? data.summaryMemories
      : [];
    const userNote =
      meta.userNote ||
      data.userNote ||
      (typeof story.userNote === 'string' ? story.userNote : story.userNote?.content) ||
      '';
    const coverImage =
      data.coverUrl || meta.coverImage || data.coverImage || story.profileImage?.origin || story.profileImage?.w600 || '';
    const rpMemory = meta.longTermMemory || data.rpMemory || null;
    const rawPersona = data.persona || data.userProfile || meta.persona || null;
    const persona = rawPersona
      ? {
          name: String(rawPersona.name || rawPersona.nickname || meta.personaName || '').trim(),
          gender: String(rawPersona.gender || '').trim(),
          profile: String(rawPersona.profile || rawPersona.description || rawPersona.prompt || '').trim(),
        }
      : meta.personaName
      ? { name: String(meta.personaName).trim(), gender: '', profile: '' }
      : null;

    const rawMessages = Array.isArray(data.messages) ? data.messages : [];
    const turns = Array.isArray(data.turns) ? data.turns : messagesToRoomTurns(rawMessages, offlineImages);

    const candidate = finalizeRoomCandidate({
      title,
      chatTitle,
      coverImage,
      storyId: meta.storyId || data.storyId || story._id || story.id || '',
      chatId: meta.chatId || data.chatId || data._id || data.id || '',
      apiChatId: meta.apiChatId || data.apiChatId || data.chatId || data._id || '',
      startSetName: meta.startSetName || data.startSetName || data.startingName || '',
      storyState: data.storyState || meta.storyState || '',
      userNote,
      memories,
      rpMemory,
      persona,
      rawStoryObj: story,
      storySnapshot: data.storySnapshot || null,
      lorebook: Array.isArray(data.lorebook) ? data.lorebook : [],
      characterSlots: Array.isArray(data.characterSlots) ? data.characterSlots : [],
      extraRules: Array.isArray(data.extraRules) ? data.extraRules : [],
      offlineImages,
      rawMessagesForCarrier: rawMessages,
      turns,
    });

    // JSON 내부에 embedded rpHelperBackup이 함께 들어있는 경우 즉시 병합
    if (data.rpHelperBackup && global.DearestRpHelper?.parseRpHelperFile) {
      try {
        const parsedRph = global.DearestRpHelper.parseRpHelperFile(
          typeof data.rpHelperBackup === 'string' ? data.rpHelperBackup : JSON.stringify(data.rpHelperBackup)
        );
        if (parsedRph?.rooms?.[0]) {
          global.DearestRpHelper.mergeRpHelperRoomDataIntoRoom(candidate, parsedRph.rooms[0]);
          candidate.stats.hasRpHelperBackup = true;
        }
      } catch (_) {}
    }

    return [candidate];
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
      return [
        finalizeRoomCandidate({
          title: fallbackTitle,
          rawMessagesForCarrier: msgs,
          turns: messagesToRoomTurns(msgs),
        }),
      ];
    }

    // B) 플레이로그 TXT: [작품명]\n...\n===\n[User]\n...\n===
    if (/\n[ \t]*===[ \t]*\n+\[[^\]\n]{1,40}\][ \t]*\n/.test('\n' + text.trim())) {
      const rawBlocks = text.split(/\n[ \t]*===[ \t]*\n+/);
      const msgs = [];
      let detectedStoryName = '';
      for (const blk of rawBlocks) {
        const trimmed = blk.trim();
        if (!trimmed) continue;
        const hm = trimmed.match(/^\[([^\]\n]{1,40})\][ \t]*\n([\s\S]*)$/);
        if (!hm) continue;
        const tag = hm[1].trim();
        const body = hm[2].trim();
        const isUser = /^(?:user|user\s+message|human|player|유저|나|플레이어)$/i.test(tag);
        if (!isUser && !detectedStoryName && !/^(?:assistant|ai|character|system)$/i.test(tag)) {
          detectedStoryName = tag;
        }
        msgs.push({ role: isUser ? 'user' : 'assistant', content: body });
      }
      if (msgs.length) {
        return [
          finalizeRoomCandidate({
            title: detectedStoryName || fallbackTitle,
            rawMessagesForCarrier: msgs,
            turns: messagesToRoomTurns(msgs),
          }),
        ];
      }
    }

    // C) crack-chat-plus / 디어리스트 챗 TXT: ===== TURN N ===== (대안 버전 (다른 버전 N) 무손실 보존!)
    if (/(?:^|\n)={4,}\s*(?:TURN\s+[^\n=]+?|프롤로그)\s*={4,}\n/.test(text)) {
      const firstSplit = text.search(/={4,}\s*(?:TURN\s+|프롤로그)/);
      const header = text.slice(0, firstSplit).trim();
      const body = text.slice(firstSplit);
      const title = (header.split('\n')[0] || fallbackTitle).replace(/^[『\[]|[』\]]$/g, '').trim() || fallbackTitle;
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
      const rawCarrierPool = [];
      for (let i = 1; i < parts.length; i += 2) {
        const noStr = parts[i].trim();
        const fullSeg = (parts[i + 1] || '').trim();
        rawCarrierPool.push(fullSeg);

        // 대안 스와이프 버전 추출
        const altSplit = fullSeg.split(/\n\(다른 버전 \d+\)\n/);
        const mainSeg = altSplit[0].trim();
        const extraSwipeBodies = altSplit.slice(1).map((s) => s.trim()).filter(Boolean);

        const isPrologue = noStr === '0' || noStr === '프롤로그';
        const numM = noStr.match(/(\d+)/);
        const no = isPrologue ? 0 : numM ? Number(numM[1]) : null;

        const userParts = [];
        const replies = [];
        if (/^\[(?:USER|CHARACTER)\]\n/m.test(mainSeg)) {
          for (const b of mainSeg.split(/\n(?=\[(?:USER|CHARACTER)\]\n)/)) {
            if (b.startsWith('[USER]\n')) userParts.push(b.slice(7).trim());
            else if (b.startsWith('[CHARACTER]\n')) replies.push({ content: b.slice(12).trim() });
            else if (b.trim()) replies.push({ content: b.trim() });
          }
        } else {
          replies.push({ content: mainSeg });
        }
        for (const sw of extraSwipeBodies) {
          replies.push({ content: sw.replace(/^\[CHARACTER\]\n/, '').trim() });
        }
        turns.push({
          no,
          prologue: isPrologue,
          user: userParts.length ? { content: userParts.join('\n\n') } : null,
          activeIdx: 0,
          replies,
        });
      }
      return [
        finalizeRoomCandidate({
          title,
          chatTitle,
          chatId,
          userNote,
          memories,
          rawMessagesForCarrier: rawCarrierPool.map((c) => ({ content: c })),
          turns,
        }),
      ];
    }

    // D) [USER] / [CHARACTER] / [AI] / [나] 태그 TXT
    if (/^\[(?:USER|CHARACTER|AI|ASSISTANT|나|유저)\]\s*$/im.test(text)) {
      const blocks = ('\n' + text).split(/\n\[((?:USER|CHARACTER|AI|ASSISTANT|나|유저))\][ \t]*\n/i);
      const msgs = [];
      for (let i = 1; i < blocks.length; i += 2) {
        const tag = blocks[i].toUpperCase();
        msgs.push({
          role: tag === 'USER' || tag === '나' || tag === '유저' ? 'user' : 'assistant',
          content: (blocks[i + 1] || '').trim(),
        });
      }
      return [
        finalizeRoomCandidate({
          title: fallbackTitle,
          rawMessagesForCarrier: msgs,
          turns: messagesToRoomTurns(msgs),
        }),
      ];
    }

    throw new Error(`지원되는 크랙 대화 로그 구분자를 찾지 못했습니다 (${filename}).`);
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
    const rawCarrierPool = [];
    for (let i = 0; i < matches.length; i++) {
      const heading = matches[i][1].trim();
      const start = matches[i].index + matches[i][0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
      const rawChunk = text.slice(start, end);
      rawCarrierPool.push({ content: rawChunk });

      const extraSwipes = [];
      const chunk = rawChunk
        .replace(/<details><summary>다른 버전[^<]*<\/summary>([\s\S]*?)<\/details>/gi, (_, altBody) => {
          const cleanedAlt = String(altBody || '').trim();
          if (cleanedAlt) extraSwipes.push(cleanedAlt);
          return '';
        })
        .trim();

      const isPrologue = heading === '프롤로그';
      const noM = heading.match(/(\d+)/);
      const no = isPrologue ? 0 : noM ? Number(noM[1]) : null;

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
      for (const sw of extraSwipes) replies.push({ content: sw });
      turns.push({
        no,
        prologue: isPrologue,
        user: userParts.length ? { content: userParts.join('\n\n') } : null,
        activeIdx: 0,
        replies,
      });
    }
    return [finalizeRoomCandidate({ title, userNote, memories, rawMessagesForCarrier: rawCarrierPool, turns })];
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
          const title = info.name || info.title || roomObj.title || '크랙 대화';
          const userNote = typeof info.userNote === 'string' ? info.userNote : info.userNote?.content || roomObj.userNote || '';
          const memories = Array.isArray(roomObj.memories) ? roomObj.memories : Array.isArray(roomObj.summaryMemories) ? roomObj.summaryMemories : [];
          rooms.push(
            finalizeRoomCandidate({
              title,
              chatTitle: roomObj.title && roomObj.title !== title ? roomObj.title : '',
              coverImage: info.profileImage?.origin || info.profileImage?.w600 || '',
              storyId: info._id || info.id || '',
              chatId: roomObj._id || roomObj.id || '',
              userNote,
              memories,
              rawStoryObj: info,
              rawMessagesForCarrier: roomObj.messages,
              turns: messagesToRoomTurns(roomObj.messages.map((m, idx) => ({ ...m, turn: idx }))),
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
        try {
          userNote = JSON.parse(unM[1]);
        } catch (_) {}
      }
      const msgs = [];
      for (const w of ccdWrappers) {
        const role = w.classList.contains('user') ? 'user' : 'assistant';
        const msgId = w.getAttribute('data-message-id') || w.getAttribute('data-id') || '';
        const content = domBlockToMarkdown(w.querySelector('.message-bubble') || w);
        if (content) msgs.push({ role, content, id: msgId, turn: msgs.length });
      }
      return [finalizeRoomCandidate({ title, userNote, rawMessagesForCarrier: msgs, turns: messagesToRoomTurns(msgs) })];
    }

    // 4) crack-chat-plus / 크랙 라이브러리 / 디어리스트 챗 HTML (section.t)
    const sections = [...doc.querySelectorAll('section.t')];
    if (sections.length) {
      const title = (doc.querySelector('header h1, h1')?.textContent || doc.title || cleanFilenameTitle(filename) || '크랙 대화')
        .replace(/\s*[·/]\s*(?:프롤로그|\d+(?:-\d+)?턴).*$/, '')
        .trim();
      const turns = sections.map((sec, idx) => {
        const label = (sec.querySelector(':scope > h2')?.textContent || '').trim();
        const isPrologue = label === '프롤로그' || sec.id === 'p';
        const noM = label.match(/(\d+)/);
        const no = isPrologue ? 0 : noM ? Number(noM[1]) : idx + 1;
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
      const sorted = [...entries.entries()].sort((a, b) => a[0].localeCompare(b[0], 'ko', { numeric: true }));
      const collected = [];
      const rphPayloads = [];
      for (const [name, bytes] of sorted) {
        if (/(?:^|\/)\.|__MACOSX|_전체목록_요약\.txt$/i.test(name)) continue;
        if (!/\.(?:json|txt|md|html|htm)$/i.test(name)) continue;
        const baseName = name.split('/').pop();
        const rawTxt = dec.decode(bytes);
        try {
          const rooms = await parseTextByFilenameAsync(rawTxt, baseName);
          for (const r of rooms) collected.push({ room: r, filename: baseName });
        } catch (err) {
          if (err?.isRpHelperBackup && global.DearestRpHelper?.parseRpHelperFile) {
            try {
              rphPayloads.push(global.DearestRpHelper.parseRpHelperFile(rawTxt, baseName));
            } catch (_) {}
          }
        }
      }
      const mergedRooms = mergeSplitCandidates(collected);
      if (rphPayloads.length) pairAndMergeRpHelperBackups(mergedRooms, rphPayloads);
      return mergedRooms;
    }

    // EPUB
    const opfDoc = new DOMParser().parseFromString(dec.decode(entries.get(opfEntry)), 'application/xml');
    const title = (opfDoc.querySelector('title')?.textContent || cleanFilenameTitle(file.name))
      .replace(/\s*[·/]\s*(?:프롤로그|\d+(?:-\d+)?턴).*$/, '')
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
          no: isPrologue ? 0 : noM ? Number(noM[1]) : null,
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
    const trimmed = String(text || '').replace(/^\uFEFF/, '').trim();
    if (lower.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return parseJsonLog(text, filename);
      } catch (e) {
        if (e?.isRpHelperBackup || lower.endsWith('.json')) throw e;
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

  function normMatchTitle(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\s[\]『』()·/_-]+/g, '');
  }

  // 동시에 드롭된 크랙 대화방과 RP 도우미 백업 방을 chatId / apiChatId / 제목 / 1:1 단일 매칭으로 자동 결합!
  function pairAndMergeRpHelperBackups(chatRooms, rphParsedList) {
    const RPH = global.DearestRpHelper;
    if (!RPH?.mergeRpHelperRoomDataIntoRoom) return { unmatchedRphRooms: [], extraLoreCards: [] };

    const allRphRooms = rphParsedList.flatMap((p) => p?.rooms || []);
    const allLoreCards = rphParsedList.flatMap((p) => p?.allLoreCards || []);
    const usedRphSet = new Set();

    for (const room of chatRooms) {
      let matched = null;
      // 1순위: chatId / apiChatId 일치
      if (room.sourceChatId || room.apiChatId) {
        matched = allRphRooms.find((rr) => {
          if (usedRphSet.has(rr)) return false;
          const ids = [rr.chatId, rr.apiChatId].filter(Boolean);
          return ids.includes(room.sourceChatId) || ids.includes(room.apiChatId);
        });
      }
      // 2순위: 제목/부제 정규화 일치
      if (!matched) {
        const rt1 = normMatchTitle(room.title);
        const rt2 = normMatchTitle(room.chatTitle);
        matched = allRphRooms.find((rr) => {
          if (usedRphSet.has(rr)) return false;
          const qt = normMatchTitle(rr.title);
          return qt && (qt === rt1 || qt === rt2 || (rt1 && qt.includes(rt1)) || (rt1 && rt1.includes(qt)));
        });
      }
      // 3순위: 대화방 1개 + RP 도우미 방 1개를 함께 올렸을 때 1:1 자동 결합
      if (!matched && chatRooms.length === 1 && allRphRooms.length === 1 && !usedRphSet.has(allRphRooms[0])) {
        matched = allRphRooms[0];
      }

      if (matched) {
        usedRphSet.add(matched);
        RPH.mergeRpHelperRoomDataIntoRoom(room, matched, { overwriteTextFields: true });
        room.stats = room.stats || {};
        room.stats.hasMemories = true;
        room.stats.hasRpHelperBackup = true;
      }
    }

    // 자료집 단독 팩이 함께 올라왔고 대화방이 1개면 해당 대화방에 자동 추가
    if (chatRooms.length === 1 && allLoreCards.length && !allRphRooms.length) {
      const target = chatRooms[0];
      target.lorebook = target.lorebook || [];
      const seen = new Set(target.lorebook.map((x) => `${x.title}|${(x.body || '').slice(0, 30)}`));
      for (const lc of allLoreCards) {
        const sig = `${lc.title}|${(lc.body || '').slice(0, 30)}`;
        if (!seen.has(sig)) {
          target.lorebook.push({ ...lc });
          seen.add(sig);
        }
      }
      target.stats.hasRpHelperBackup = true;
    }

    return {
      unmatchedRphRooms: allRphRooms.filter((r) => !usedRphSet.has(r)),
      extraLoreCards: allLoreCards,
    };
  }

  // 300MB+ 초대용량 RP 도우미 전체 백업(.json)을 브라우저 메모리 초과(OOM) 없이 1초 이내에 고속 파싱하기 위해
  // 최상위(depth=1) 미사용 거대 배열("runtime", "autoHistory" — 전체 용량의 ~76%) 직전 바이트까지만 슬라이스하여 디코딩!
  async function readJsonTextFastForLargeRphBackup(file) {
    if (!file || typeof file.slice !== 'function' || file.size < 25 * 1024 * 1024 || !/\.json$/i.test(file.name || '')) {
      return file.text();
    }
    try {
      const headProbe = await file.slice(0, 1024).text();
      if (!headProbe.includes('"_rpHelperBackup"')) {
        return file.text();
      }
      const CHUNK = 4 * 1024 * 1024;
      const dec = new TextDecoder('utf-8');
      let pos = 0;
      let cutOffset = -1;
      let depth = 0;
      let inStr = false;
      let esc = false;
      let lastCommaAtDepth1 = -1;

      while (pos < file.size) {
        // 청크 경계에 키 문자열("runtime")이 걸리는 경우를 대비해 뒤쪽 32바이트 여유 확보
        const readEnd = Math.min(file.size, pos + CHUNK + 32);
        const stepEnd = Math.min(file.size, pos + CHUNK);
        const u8 = new Uint8Array(await file.slice(pos, readEnd).arrayBuffer());
        const scanLen = stepEnd - pos;

        for (let i = 0; i < scanLen; i++) {
          const b = u8[i];
          if (inStr) {
            if (esc) esc = false;
            else if (b === 92) esc = true;
            else if (b === 34) inStr = false;
          } else if (b === 34) {
            if (depth === 1 && lastCommaAtDepth1 >= 0 && i + 14 <= u8.length) {
              const keyStr = dec.decode(u8.subarray(i, Math.min(u8.length, i + 15)));
              if (keyStr.startsWith('"runtime"') || keyStr.startsWith('"autoHistory"')) {
                cutOffset = lastCommaAtDepth1;
                break;
              }
            }
            inStr = true;
          } else if (b === 44 && depth === 1) {
            lastCommaAtDepth1 = pos + i;
          } else if (b === 123 || b === 91) {
            depth++;
          } else if (b === 125 || b === 93) {
            depth--;
          }
        }
        if (cutOffset > 0) break;
        pos = stepEnd;
      }

      if (cutOffset > 0) {
        const trimmedHead = await file.slice(0, cutOffset).text();
        return `${trimmedHead}\n}`;
      }
    } catch (_) {}
    return file.text();
  }

  async function parseMigrationBundle(fileList) {
    const files = Array.from(fileList || []).sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));
    const collected = [];
    const rphPayloads = [];
    const errors = [];

    for (const file of files) {
      const lower = file.name.toLowerCase();
      try {
        if (lower.endsWith('.zip') || lower.endsWith('.epub')) {
          const rooms = await parseArchiveLogAsync(file);
          for (const r of rooms) collected.push({ room: r, filename: file.name });
        } else {
          const text = await readJsonTextFastForLargeRphBackup(file);
          try {
            const rooms = await parseTextByFilenameAsync(text, file.name);
            for (const r of rooms) collected.push({ room: r, filename: file.name });
          } catch (err) {
            if (err?.isRpHelperBackup && global.DearestRpHelper?.parseRpHelperFile) {
              rphPayloads.push(global.DearestRpHelper.parseRpHelperFile(text, file.name));
            } else {
              throw err;
            }
          }
        }
      } catch (e) {
        errors.push(`${file.name}: ${e.message || e}`);
      }
    }

    const chatRooms = mergeSplitCandidates(collected).filter((r) => r.turns.length > 0);
    const { unmatchedRphRooms, extraLoreCards } = pairAndMergeRpHelperBackups(chatRooms, rphPayloads);

    if (!chatRooms.length && !unmatchedRphRooms.length && !extraLoreCards.length && errors.length) {
      throw new Error(errors.join('\n'));
    }

    return {
      rooms: chatRooms,
      unmatchedRphRooms,
      extraLoreCards,
      errors,
    };
  }

  async function parseLogFiles(fileList) {
    const bundle = await parseMigrationBundle(fileList);
    return bundle.rooms;
  }

  global.DearestLogImporter = {
    cleanExtensionArtifactsKeepHud,
    isRpHelperJsonObject,
    messagesToRoomTurns,
    finalizeRoomCandidate,
    parseJsonLog,
    parseTxtLog,
    parseMdLog,
    parseHtmlLogAsync,
    parseArchiveLogAsync,
    parseTextByFilenameAsync,
    parseMigrationBundle,
    parseLogFiles,
  };
})(window);
