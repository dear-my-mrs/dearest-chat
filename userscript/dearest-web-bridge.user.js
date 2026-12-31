// ==UserScript==
// @name         디어리스트 챗 PC 브릿지 — 크랙(crack.wrtn.ai) 대화 원클릭 이주 & 구독형 웹 창 연동
// @namespace    https://github.com/dear-my-mrs/dearest-chat
// @version      1.1.0
// @description  크랙(crack.wrtn.ai) 채팅방의 1턴~최신 턴 원문(숨김 주석 보존)·페르소나·유저노트·장기기억을 버튼 한 번에 디어리스트 챗으로 가져와 이어 플레이하고, 구독형 웹 창(Claude·ChatGPT·Gemini) 요약 및 NAI CORS 프리패스를 지원합니다.
// @author       dear-my-mrs
// @match        https://crack.wrtn.ai/*
// @match        http://localhost:*/*
// @match        http://127.0.0.1:*/*
// @match        https://dear-my-mrs.github.io/*
// @match        https://chatgpt.com/*
// @match        https://claude.ai/*
// @match        https://gemini.google.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_openInTab
// @grant        unsafeWindow
// @connect      api.novelai.net
// @connect      image.novelai.net
// @connect      crack-api.wrtn.ai
// @connect      *
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const HOST = location.hostname;
  const DEFAULT_DEAREST_URL = 'https://dear-my-mrs.github.io/dearest-chat/';

  function getDearestUrl() {
    try {
      return GM_getValue('dearestChatUrl', DEFAULT_DEAREST_URL) || DEFAULT_DEAREST_URL;
    } catch (_) {
      return DEFAULT_DEAREST_URL;
    }
  }

  // ==================== A. 크랙(crack.wrtn.ai) 채팅방 -> 디어리스트 챗 원클릭 이주 ====================
  if (HOST === 'crack.wrtn.ai') {
    const GEN_API = 'https://crack-api.wrtn.ai/crack-gen';
    const PAGE_LIMITS = [500, 200, 100];
    const ROW_MARK = 'data-dearest-chat-migrate';

    function readToken() {
      const m = document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/);
      return m ? decodeURIComponent(m[1]) : '';
    }

    function routeChat(path = location.pathname) {
      const s = String(path);
      const m = s.match(/\/stories\/([^/]+)\/episodes\/([0-9a-f]{24})/i);
      if (m) return { storyId: m[1], chatId: m[2] };
      const c = s.match(/\/(?:episodes|chats|chat|c)\/([0-9a-f]{24})(?:[/?#]|$)/i);
      return c ? { storyId: '', chatId: c[1] } : null;
    }

    async function crackApi(url) {
      const res = await fetch(url, {
        headers: {
          accept: 'application/json, text/plain, */*',
          authorization: `Bearer ${readToken()}`,
          platform: 'web',
          'wrtn-locale': 'ko-KR',
        },
      });
      if (!res.ok) throw new Error(`크랙 API 응답 오류 (HTTP ${res.status})`);
      const body = await res.json();
      return body && typeof body === 'object' && 'data' in body ? body.data : body;
    }

    // 2,000턴+ 장편 채팅방도 프롤로그~최신 턴까지 단 1턴도 빠짐없이 원문([//]: # 숨김 주석 포함) 조회
    async function fetchAllCrackMessages(chatId, onProgress) {
      const ends = [false, true].map((asc) => ({ asc, list: [], cursor: null, cursors: new Set(), done: false }));
      const owner = new Map();
      let sizeIdx = 0;
      let pages = 0;

      for (;;) {
        let got;
        try {
          got = await Promise.all(
            ends.map((e) =>
              e.done || (e.asc && !pages)
                ? null
                : crackApi(
                    `${GEN_API}/v3/chats/${chatId}/messages?limit=${PAGE_LIMITS[sizeIdx]}${
                      e.asc ? '&sortOrder=asc' : ''
                    }${e.cursor ? `&cursor=${encodeURIComponent(e.cursor)}` : ''}`
                  )
            )
          );
        } catch (err) {
          if (sizeIdx < PAGE_LIMITS.length - 1) {
            sizeIdx++;
            continue;
          }
          throw err;
        }
        pages++;
        let met = false;
        for (const [i, e] of ends.entries()) {
          const data = got[i];
          if (!data) continue;
          const list = Array.isArray(data.messages) ? data.messages : [];
          for (const m of list) {
            if (!m || !m._id) continue;
            const has = owner.get(m._id);
            if (has === undefined) {
              owner.set(m._id, i);
              e.list.push(m);
            } else if (has !== i) {
              met = true;
            }
          }
          const next = data.nextCursor ? String(data.nextCursor) : '';
          if (!data.hasNext || !next || !list.length || e.cursors.has(next)) {
            e.done = true;
            if (!e.asc || ends[0].done) met = true;
            continue;
          }
          e.cursors.add(next);
          e.cursor = next;
        }
        onProgress?.(owner.size);
        if (met || (ends[0].done && ends[1].done)) {
          // ends[0]은 최신->과거, ends[1]은 과거->최신 → 시간순(과거->최신)으로 정렬 반환
          return ends[1].list.concat(ends[0].list.reverse());
        }
        await sleep(55);
      }
    }

    async function fetchCrackSummaries(chatId) {
      const list = [];
      let cursor = '';
      for (let page = 0; page < 80; page++) {
        try {
          const data = await crackApi(
            `${GEN_API}/v3/chats/${chatId}/summaries?limit=20&type=longTerm&orderBy=oldest&filter=all${
              cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
            }`
          );
          const items = Array.isArray(data?.summaries) ? data.summaries : [];
          for (const s of items) {
            if (s?._id) list.push({ title: String(s.title || '').trim(), summary: String(s.summary || '').trim() });
          }
          if (!data?.nextCursor || !items.length) break;
          cursor = String(data.nextCursor);
        } catch (_) {
          break;
        }
      }
      return list;
    }

    async function collectCurrentRoomMigrationPackage(onStatus) {
      const route = routeChat();
      if (!route?.chatId) throw new Error('크랙 채팅방 화면 안에서 실행해 주세요.');

      onStatus?.('채팅방 설정·페르소나·유저노트를 읽는 중…');
      const roomDetail = await crackApi(`${GEN_API}/v3/chats/${route.chatId}`).catch(() => ({}));
      const storyObj = roomDetail?.story || roomDetail?.character || {};
      const storyId = route.storyId || storyObj._id || storyObj.id || roomDetail?.storyId || '';

      let publicStory = null;
      if (storyId) {
        publicStory = await crackApi(`https://crack-api.wrtn.ai/crack-api/stories/${storyId}`).catch(() => null);
        if (publicStory?.story) publicStory = publicStory.story;
      }

      const messages = await fetchAllCrackMessages(route.chatId, (cnt) => {
        onStatus?.(`대화 원문 불러오는 중… (${cnt.toLocaleString()}개 메시지)`);
      });

      onStatus?.('장기기억 요약 메모리를 가져오는 중…');
      const memories = await fetchCrackSummaries(route.chatId);

      const pRaw = roomDetail?.persona || {};
      const persona = {
        name: String(pRaw.name || roomDetail?.userName || '유저').trim(),
        gender: String(pRaw.gender || '').trim(),
        profile: String(pRaw.information || pRaw.description || pRaw.profile || '').trim(),
      };
      const userNote = String(
        typeof roomDetail?.userNote === 'string'
          ? roomDetail.userNote
          : pRaw.userNote || ''
      ).trim();

      const sRef = publicStory || storyObj || {};
      const title = String(sRef.name || roomDetail?.title || '크랙 대화').trim();
      const coverImage =
        sRef.profileImage?.origin || sRef.profileImage?.w600 || sRef.profileImage?.url || '';

      return {
        kind: 'dearest-crack-migration',
        exportedAt: new Date().toISOString(),
        room: {
          chatId: route.chatId,
          storyId,
          title,
          chatTitle: roomDetail?.title || '',
          coverImage,
          userNote,
          persona,
          memories,
          storySnapshot: {
            title,
            summary: String(sRef.simpleDescription || sRef.summary || '').trim(),
            description: String(sRef.description || '').trim(),
            coverUrl: coverImage,
            startingSets: Array.isArray(sRef.startingSets)
              ? sRef.startingSets.map((st, idx) => ({
                  name: st.name || `시작 ${idx + 1}`,
                  prologue: Array.isArray(st.initialMessages)
                    ? (typeof st.initialMessages[0] === 'string' ? st.initialMessages[0] : st.initialMessages[0]?.content || '')
                    : '',
                  situation: '',
                  playGuide: st.playGuide || '',
                  recommendations: Array.isArray(st.recommendMessages) ? st.recommendMessages.slice(0, 3) : [],
                }))
              : [],
          },
          messages,
        },
      };
    }

    function openMigrateDialog() {
      const old = document.getElementById('dc-migrate-modal');
      if (old) old.remove();

      const wrap = document.createElement('div');
      wrap.id = 'dc-migrate-modal';
      wrap.style.cssText =
        'position:fixed;inset:0;z-index:999999;background:rgba(0,0,0,.52);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;font:13.5px/1.5 -apple-system,BlinkMacSystemFont,"Pretendard Variable",sans-serif;';
      wrap.innerHTML = `
        <div style="width:100%;max-width:440px;background:#1f1f24;color:#f2f2f5;border-radius:16px;padding:18px 20px;box-shadow:0 24px 64px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.12)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <strong style="font-size:15px">💬 디어리스트 챗으로 가져가서 이어하기</strong>
            <button id="dcMigClose" style="border:0;background:transparent;color:#aaa;font-size:16px;cursor:pointer">✕</button>
          </div>
          <div style="font-size:12.5px;color:#b5b5be;margin-bottom:12px">
            현재 채팅방의 <b>1턴~최신 턴 원문(숨김 주석 <code>[//]: #</code> 포함) · 내 페르소나 · 유저노트 · 요약 메모리</b>를 통째로 가져갑니다.
          </div>
          <div style="margin-bottom:12px">
            <div style="font-size:11.5px;color:#9d9da6;margin-bottom:4px">내 디어리스트 챗 주소 (로컬 또는 GitHub Pages 주소)</div>
            <input id="dcMigUrl" value="${getDearestUrl().replace(/"/g, '&quot;')}" style="width:100%;box-sizing:border-box;padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:#2b2b31;color:#fff;font-size:12.5px">
          </div>
          <div id="dcMigStatus" style="font-size:12px;color:#6aaeff;min-height:18px;margin-bottom:12px"></div>
          <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
            <button id="dcMigDownload" style="padding:7px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:#2f2f36;color:#fff;cursor:pointer;font-size:12.5px">파일(.json)로 저장</button>
            <button id="dcMigPush" style="padding:7px 14px;border-radius:8px;border:0;background:#0a84ff;color:#fff;font-weight:600;cursor:pointer;font-size:12.5px">디어리스트 챗 열어서 바로 이어하기</button>
          </div>
        </div>`;
      document.body.appendChild(wrap);

      const statusEl = document.getElementById('dcMigStatus');
      document.getElementById('dcMigClose').onclick = () => wrap.remove();

      document.getElementById('dcMigDownload').onclick = async () => {
        try {
          const pkg = await collectCurrentRoomMigrationPackage((m) => { statusEl.textContent = m; });
          const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${pkg.room.title.replace(/[\\/:*?"<>|]/g, '_')}_디어리스트이주.json`;
          a.click();
          statusEl.textContent = '✓ 저장 완료! 디어리스트 챗 [크랙 로그 가져오기]에 이 파일을 넣으세요.';
        } catch (e) {
          statusEl.textContent = '오류: ' + e.message;
        }
      };

      document.getElementById('dcMigPush').onclick = async () => {
        const targetUrl = document.getElementById('dcMigUrl').value.trim() || DEFAULT_DEAREST_URL;
        try { GM_setValue('dearestChatUrl', targetUrl); } catch (_) {}
        let targetOrigin;
        try { targetOrigin = new URL(targetUrl).origin; } catch (_) {
          statusEl.textContent = '올바른 URL 형식이 아니에요.';
          return;
        }
        const win = window.open(targetUrl, 'dearest_chat_window');
        if (!win) {
          statusEl.textContent = '팝업 차단을 허용하거나 [파일로 저장]을 눌러 주세요.';
          return;
        }
        try {
          const pkg = await collectCurrentRoomMigrationPackage((m) => { statusEl.textContent = m; });
          statusEl.textContent = '디어리스트 챗 창과 연결하는 중…';
          const ok = await new Promise((resolve) => {
            let finished = false;
            const ping = setInterval(() => {
              try { win.postMessage({ type: 'DEAREST_CHAT_PING' }, targetOrigin); } catch (_) {}
            }, 350);
            const timer = setTimeout(() => {
              if (finished) return;
              finished = true;
              clearInterval(ping);
              window.removeEventListener('message', onMsg);
              resolve(false);
            }, 6000);
            function onMsg(e) {
              if (e.origin !== targetOrigin) return;
              if (e.data?.type === 'DEAREST_CHAT_READY') {
                clearInterval(ping);
                win.postMessage({ type: 'DEAREST_CHAT_IMPORT_PACKAGE', payload: pkg }, targetOrigin);
              } else if (e.data?.type === 'DEAREST_CHAT_IMPORT_OK') {
                finished = true;
                clearInterval(ping);
                clearTimeout(timer);
                window.removeEventListener('message', onMsg);
                resolve(true);
              }
            }
            window.addEventListener('message', onMsg);
          });
          if (ok) {
            statusEl.textContent = '✓ 디어리스트 챗으로 이주 완료! 열린 탭에서 바로 이어 플레이하세요.';
            setTimeout(() => wrap.remove(), 1200);
          } else {
            statusEl.textContent = '창 연결 대기 시간이 초과되어 파일로 대신 내려받습니다.';
            document.getElementById('dcMigDownload').click();
          }
        } catch (e) {
          statusEl.textContent = '오류: ' + e.message;
        }
      };
    }

    function injectCrackButton() {
      if (!routeChat()) return;
      for (const panel of document.querySelectorAll('div.bg-background.border-l')) {
        if (panel.querySelector(`[${ROW_MARK}]`)) continue;
        const heading = [...panel.querySelectorAll('span,p')].find((e) => !e.children.length && e.textContent.trim() === '채팅방 설정');
        let anchor = null;
        for (let el = heading?.nextElementSibling; el && el.querySelector?.('[role="button"]'); el = el.nextElementSibling) anchor = el;
        if (!anchor) {
          anchor = [...panel.querySelectorAll('[role="button"]')].find((r) => /^(키보드 단축키|요약 메모리|유저 노트)$/.test(r.textContent.trim()))?.parentElement || null;
        }
        const sample = anchor?.querySelector('[role="button"]');
        if (!anchor || !sample) continue;

        const wrap = document.createElement('div');
        wrap.className = anchor.className;
        wrap.setAttribute(ROW_MARK, '');
        const row = document.createElement('div');
        row.setAttribute('role', 'button');
        row.tabIndex = 0;
        row.className = sample.className;
        row.innerHTML = `<span class="${sample.firstElementChild?.className || 'flex space-x-2 items-center'}"><span style="font-size:15px">💬</span><span class="${
          sample.querySelector('span span')?.className || ''
        }">디어리스트 챗으로 이어하기</span></span>`;
        row.addEventListener('click', (e) => { e.stopPropagation(); openMigrateDialog(); });
        wrap.appendChild(row);
        anchor.after(wrap);
      }
    }

    try {
      GM_registerMenuCommand('💬 지금 채팅방 디어리스트 챗으로 가져가기', openMigrateDialog);
    } catch (_) {}

    setInterval(injectCrackButton, 1200);
    return;
  }

  // ==================== B. 구독형 AI 웹 창 워커 (ChatGPT / Claude / Gemini) ====================
  if (HOST === 'chatgpt.com' || HOST === 'claude.ai' || HOST === 'gemini.google.com') {
    const q = new URLSearchParams(location.search);
    const jobId = q.get('dc_web_job');
    if (!jobId) return;

    const kind = HOST === 'claude.ai' ? 'claude' : HOST === 'gemini.google.com' ? 'gemini' : 'chatgpt';
    const vis = (el) => !!el && el.isConnected && el.getClientRects().length > 0;

    const findInput = () => {
      const list = [...document.querySelectorAll('textarea,[contenteditable="true"],div[role="textbox"]')].filter(vis);
      if (kind === 'chatgpt') return list.find((e) => e.id === 'prompt-textarea') || list[0];
      if (kind === 'claude') return list.find((e) => e.matches('div.ProseMirror')) || list[0];
      return list.find((e) => e.matches('.ql-editor')) || list[0];
    };

    const isBusy = () =>
      [...document.querySelectorAll('button')].some(
        (b) => vis(b) && /\bstop\b|중지|중단/i.test(`${b.getAttribute('aria-label') || ''} ${b.getAttribute('data-testid') || ''}`)
      );

    const getReplies = () => {
      const sel =
        kind === 'claude'
          ? '.font-claude-response, .font-claude-message, [data-testid="assistant-message"]'
          : kind === 'gemini'
          ? 'model-response message-content, [data-test-id="model-response"]'
          : '[data-message-author-role="assistant"]';
      return [...document.querySelectorAll(sel)].filter(vis);
    };

    (async () => {
      try {
        const job = GM_getValue(`dc_job_${jobId}`, null);
        if (!job?.prompt) return;

        let inputEl = null;
        for (let i = 0; i < 30 && !inputEl; i++) {
          inputEl = findInput();
          if (!inputEl) await sleep(500);
        }
        if (!inputEl) throw new Error('웹 창 입력칸을 찾지 못했어요 (로그인 확인).');

        inputEl.focus();
        const dt = new DataTransfer();
        dt.setData('text/plain', job.prompt);
        inputEl.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
        await sleep(500);
        if ((inputEl.value || inputEl.textContent || '').trim().length < 15) {
          document.execCommand('insertText', false, job.prompt);
          await sleep(400);
        }

        const beforeCount = getReplies().length;
        const sendBtn = [...document.querySelectorAll('button')].find(
          (b) =>
            vis(b) &&
            !b.disabled &&
            /send|보내기|전송|submit/i.test(
              `${b.id} ${b.getAttribute('aria-label') || ''} ${b.getAttribute('data-testid') || ''} ${b.getAttribute('data-test-id') || ''}`
            )
        );
        if (sendBtn) sendBtn.click();
        else inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));

        let started = false;
        for (let i = 0; i < 40; i++) {
          await sleep(500);
          if (isBusy() || getReplies().length > beforeCount) {
            started = true;
            break;
          }
        }
        if (!started) throw new Error('웹 창에서 응답 생성이 시작되지 않았어요.');

        let stableTicks = 0;
        let lastText = '';
        for (let i = 0; i < 240; i++) {
          await sleep(650);
          const reps = getReplies();
          const curText = reps.length ? reps[reps.length - 1].innerText.trim() : '';
          if (!isBusy() && curText && curText === lastText) {
            stableTicks++;
            if (stableTicks >= 3) {
              GM_setValue(`dc_res_${jobId}`, { ok: true, text: curText, at: Date.now() });
              setTimeout(() => window.close(), 400);
              return;
            }
          } else {
            stableTicks = 0;
            lastText = curText;
          }
        }
        throw new Error('웹 창 응답 완료 대기가 시간 초과되었어요.');
      } catch (err) {
        GM_setValue(`dc_res_${jobId}`, { ok: false, error: err.message || String(err), at: Date.now() });
      }
    })();
    return;
  }

  // ==================== C. 디어리스트 챗 프론트엔드 페이지 브릿지 ====================
  if (!document.getElementById('appShell')) return;

  document.documentElement.setAttribute('data-dearest-web-bridge', 'ready');
  const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  pageWin.__DEAREST_WEB_BRIDGE__ = {
    version: '1.1.0',
    gmFetchBuffer(url, { method = 'GET', headers = {}, body = null } = {}) {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method,
          url,
          headers,
          data: body,
          responseType: 'arraybuffer',
          timeout: 180000,
          onload(resp) {
            if (resp.status >= 200 && resp.status < 300) resolve(resp.response);
            else reject(new Error(`HTTP ${resp.status}`));
          },
          onerror: () => reject(new Error('네트워크 요청 실패')),
          ontimeout: () => reject(new Error('요청 시간 초과')),
        });
      });
    },
  };

  window.addEventListener('message', (e) => {
    if (e.source !== window || e.data?.type !== 'DEAREST_WEB_BRIDGE_RUN') return;
    const { requestId, target, prompt } = e.data;
    const jobId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    GM_setValue(`dc_job_${jobId}`, { prompt, createdAt: Date.now() });

    const baseUrl =
      target === 'claude_web'
        ? 'https://claude.ai/new'
        : target === 'gemini_web'
        ? 'https://gemini.google.com/app'
        : 'https://chatgpt.com/';

    const tab = GM_openInTab(`${baseUrl}?dc_web_job=${encodeURIComponent(jobId)}`, { active: false, insert: true });

    const listenerId = GM_addValueChangeListener(`dc_res_${jobId}`, (_name, _oldVal, newVal) => {
      if (!newVal) return;
      GM_removeValueChangeListener(listenerId);
      try { GM_deleteValue(`dc_job_${jobId}`); GM_deleteValue(`dc_res_${jobId}`); } catch (_) {}
      try { tab?.close?.(); } catch (_) {}
      window.postMessage(
        {
          type: 'DEAREST_WEB_BRIDGE_RESULT',
          requestId,
          ok: Boolean(newVal.ok),
          text: newVal.text || '',
          error: newVal.error || '',
        },
        '*'
      );
    });
  });
})();
