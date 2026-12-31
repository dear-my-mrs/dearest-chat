/* 디어리스트 챗 — 크랙만 써 본 사용자도 1분 만에 따라 하는 스텝투스텝 스포트라이트 튜토리얼 엔진 (크랙 RP 도우미 스타일) */
(function (global) {
  'use strict';

  const DONE_KEY = 'dearest_tutorial_done_v1';

  function loadDoneSet() {
    try {
      const raw = localStorage.getItem(DONE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  function markTopicDone(topicId) {
    const s = loadDoneSet();
    s.add(topicId);
    try {
      localStorage.setItem(DONE_KEY, JSON.stringify([...s]));
    } catch (_) {}
  }

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  // 크랙 사용자 눈높이에 맞춘 5가지 단계별 따라하기 코스
  const TOPICS = [
    {
      id: 'first_ai',
      title: '1. 처음 한 번 · AI 연결 및 바탕화면 아이콘 추가',
      summary: '사용할 AI 서비스 하나를 골라 키를 넣고 연결 테스트를 누르면 바로 대화할 수 있어요.',
      steps: [
        {
          target: '#btnOpenSettings',
          prepare: (ctx) => { ctx.ensureSidebarOpen(); ctx.closeModal(); },
          title: '맨 왼쪽 아이콘 GNB에서 [설정]을 눌러요',
          desc: '[설정 → AI 연결]에서 사용할 AI 서비스를 고르고 API 키를 한 번만 저장해 두면 다음부터는 크랙처럼 바로 대화할 수 있어요.',
          tip: '입력한 API 키는 내 계정에만 단독 보관되며 다른 멤버와 공유되지 않아요.',
        },
        {
          target: '#stAiConnectBox',
          prepare: (ctx) => { ctx.openSettings('ai'); },
          title: 'AI 서비스 선택 → API 키 입력 → [연결 테스트]',
          desc: 'Google Gemini, Anthropic Claude, DeepSeek, OpenAI, Groq, Qwen 중 쓸 서비스 하나를 고르고 키를 넣은 뒤 [연결 테스트]로 정상 응답을 확인해요.',
        },
        {
          target: '#ponkkuSettingsSlot',
          prepare: (ctx) => { ctx.openSettings('ponkku'); },
          title: '[바탕화면 아이콘 추가]로 주소창 없는 웹앱으로 열어요',
          desc: '원하는 아이콘 이미지를 고른 뒤 아이폰(사파리 홈 화면에 추가)이나 안드로이드(크롬 앱 설치)로 바탕화면에 두면 전체화면으로 바로 열려요.',
        },
      ],
    },
    {
      id: 'play_story',
      title: '2. 스토리 고르고 대화 프로필로 시작하기',
      summary: '크랙과 동일하게 시작 설정과 대화 프로필을 골라 대화를 시작해요.',
      steps: [
        {
          target: '#navBtnPersonas',
          prepare: (ctx) => { ctx.closeModal(); ctx.ensureSidebarOpen(); ctx.switchNav('personas'); },
          title: '[대화 프로필]에서 이야기 속 내 이름과 사진을 등록해요',
          desc: '주인공 이름, 성별, 특징과 프로필 사진을 적어 두면 모든 스토리의 {{user}} 자리에 자동 반영돼요.',
        },
        {
          target: '#viewStories .scroll-body',
          prepare: (ctx) => { ctx.closeModal(); ctx.switchNav('stories'); },
          title: '[스토리 홈]에서 작품 포스터를 눌러 대화를 시작해요',
          desc: '포스터를 누르면 시작 설정별 프롤로그를 미리 읽어 보고 바로 대화를 열 수 있어요.',
        },
        {
          target: '#leftSidebar',
          prepare: (ctx) => { ctx.closeModal(); ctx.ensureSidebarOpen(); },
          title: '내 서재의 [보관함]과 [최근 대화]에서 이어해요',
          desc: '위쪽 [보관함]에 원하는 폴더를 만들어 대화를 분류하고, 아래 [최근 대화]에서 언제든 이어할 수 있어요.',
        },
      ],
    },
    {
      id: 'chat_controls',
      title: '3. 대화방 화면 모드(라이트/다크) · 유저 노트 · 다시 쓰기',
      summary: '크랙처럼 깔끔한 흰색/검정색 화면에서 몰입해 읽고 답변을 다듬는 방법이에요.',
      steps: [
        {
          target: '#composerCardBox',
          prepare: (ctx) => { ctx.ensureDemoOrActiveChat(); },
          title: '하단 입력창: 좌측 [/ 단축어]와 우측 [모델 선택 · RP 도우미 · 보내기]',
          desc: '[/] 버튼으로 작품 단축어나 다음 장면 이어가기를 실행하고, 우측 하단에서 사용할 AI 모델과 RP 도우미, 보내기를 바로 눌러요.',
        },
        {
          target: '#btnToggleDrawer',
          prepare: (ctx) => { ctx.ensureDemoOrActiveChat(); },
          title: '우측 상단 사이드 패널 버튼에서 화면 모드와 유저 노트를 설정해요',
          desc: '대화방 화면 모드(라이트/다크/테마), 유저 노트, 답변 길이, 요약 메모리, 글꼴·크기가 크랙과 동일한 우측 패널에 모여 있어요.',
        },
      ],
    },
    {
      id: 'rp_helper',
      title: '4. 내장 RP 도우미 (기억 전달 · 요약 메모리 · RP 상담)',
      summary: '모델 선택과 보내기 사이의 RP 도우미 버튼에서 장기 기억과 RP 상담을 쓰는 방법이에요.',
      steps: [
        {
          target: '#btnRpHelperMonitor',
          prepare: (ctx) => { ctx.ensureDemoOrActiveChat(); },
          title: '모델 선택과 보내기 버튼 사이의 원형 [RP 도우미]를 눌러요',
          desc: '크랙 RP 도우미와 동일한 위치에서 열리며, 기억 전달 현황, 요약 메모리, 인물·관계, 자료집, 그리고 다음 대사 추천과 심리 분석을 돕는 [RP 상담]까지 한 창에서 바로 쓸 수 있어요.',
        },
      ],
    },
    {
      id: 'share_and_import',
      title: '5. 내 작품 올리기(별명별 공개) 및 크랙 대화 이어하기',
      summary: '작품을 올리고 누구에게 보여 줄지 별명 칩스로 고르는 방법이에요.',
      steps: [
        {
          target: '#storyVisibilityChipsWrap',
          prepare: (ctx) => { ctx.closeModal(); ctx.openBuilderMeta(); },
          title: '[함께 볼 사람] 칩스로 보여 줄 멤버만 켜요',
          desc: '아무도 켜지 않으면 내 서재에만 보이고, 칩스를 켠 멤버에게만 작품이 보여요. 나중에 새로 가입한 계정에는 기본 비공개로 유지됩니다.',
        },
        {
          target: '#builderTabs',
          prepare: (ctx) => { ctx.closeModal(); ctx.openBuilderMeta(); },
          title: '[상황 이미지] 탭에서 내 기기 이미지를 찾아 올려요',
          desc: '이미지를 올리고 저장하면 내 구글 드라이브에 자동 저장되고 대화 중 AI가 상황에 맞춰 띄워 줍니다.',
        },
        {
          target: '#btnImportChatLogHome',
          prepare: (ctx) => { ctx.closeModal(); ctx.ensureSidebarOpen(); ctx.setSideTab('episodes'); },
          title: '[로그 가져오기]로 기존 크랙 대화를 이어해요',
          desc: '저장해 둔 크랙 대화 파일(.json, .txt, .html, .zip)을 불러오면 숨김 주석까지 그대로 이어서 플레이할 수 있어요.',
        },
      ],
    },
  ];

  let activeState = null; // { topic, stepIdx, hooks }
  let resizeHandler = null;

  function stopTutorial() {
    activeState = null;
    const root = document.getElementById('tutorialRoot');
    if (root) {
      root.hidden = true;
      root.innerHTML = '';
    }
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
  }

  function scrollTargetInsideContainer(el) {
    if (!el) return;
    let p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const st = getComputedStyle(p);
      if (/(auto|scroll)/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 4) {
        const er = el.getBoundingClientRect();
        const pr = p.getBoundingClientRect();
        if (er.top < pr.top + 16 || er.bottom > pr.bottom - 16) {
          const offset = er.top - pr.top - pr.height * 0.25;
          p.scrollTop += offset;
        }
        break;
      }
      p = p.parentElement;
    }
  }

  function renderActiveStep() {
    if (!activeState) return;
    const { topic, stepIdx, hooks } = activeState;
    const step = topic.steps[stepIdx];
    if (!step) {
      stopTutorial();
      return;
    }

    try {
      step.prepare?.(hooks);
    } catch (_) {}

    requestAnimationFrame(() => {
      const root = document.getElementById('tutorialRoot');
      if (!root || !activeState) return;
      root.hidden = false;

      let targetEl = step.target ? document.querySelector(step.target) : null;
      if (targetEl) {
        const r0 = targetEl.getBoundingClientRect();
        if (r0.width === 0 && r0.height === 0) targetEl = null;
      }
      if (targetEl) scrollTargetInsideContainer(targetEl);

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 6;
      let rect = null;
      if (targetEl) {
        const tr = targetEl.getBoundingClientRect();
        if (tr.width > 0 && tr.height > 0) {
          rect = {
            left: Math.max(2, Math.round(tr.left - pad)),
            top: Math.max(2, Math.round(tr.top - pad)),
            right: Math.min(vw - 2, Math.round(tr.right + pad)),
            bottom: Math.min(vh - 2, Math.round(tr.bottom + pad)),
          };
          rect.width = Math.max(12, rect.right - rect.left);
          rect.height = Math.max(12, rect.bottom - rect.top);
        }
      }

      const masksHtml = rect
        ? `
          <div class="tut-mask" style="left:0;top:0;width:${vw}px;height:${rect.top}px"></div>
          <div class="tut-mask" style="left:0;top:${rect.top}px;width:${rect.left}px;height:${rect.height}px"></div>
          <div class="tut-mask" style="left:${rect.right}px;top:${rect.top}px;width:${Math.max(0, vw - rect.right)}px;height:${rect.height}px"></div>
          <div class="tut-mask" style="left:0;top:${rect.bottom}px;width:${vw}px;height:${Math.max(0, vh - rect.bottom)}px"></div>
          <div class="tut-ring" style="left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px"></div>`
        : `<div class="tut-mask" style="inset:0"></div>`;

      const isLast = stepIdx === topic.steps.length - 1;
      root.innerHTML = `
        ${masksHtml}
        <div class="tut-card" id="tutFloatingCard">
          <div class="tut-card-bar">
            <span>${esc(topic.title)} (${stepIdx + 1}/${topic.steps.length})</span>
            <button type="button" class="win-ctrl-btn" id="btnTutClose" title="가이드 닫기">×</button>
          </div>
          <div class="tut-card-body">
            <h3 class="tut-step-title">${esc(step.title)}</h3>
            <p class="tut-step-desc">${esc(step.desc)}</p>
            ${step.tip ? `<div class="tut-step-tip">참고: ${esc(step.tip)}</div>` : ''}
          </div>
          <div class="tut-card-foot">
            <button type="button" class="btn sm" id="btnTutHub">전체 목록</button>
            <div style="display:flex;gap:6px">
              ${stepIdx > 0 ? `<button type="button" class="btn sm" id="btnTutPrev">이전</button>` : ''}
              <button type="button" class="btn sm primary" id="btnTutNext">${isLast ? '완료' : '다음'}</button>
            </div>
          </div>
        </div>`;

      const cardEl = document.getElementById('tutFloatingCard');
      if (cardEl) {
        const cw = cardEl.offsetWidth || 350;
        const ch = cardEl.offsetHeight || 210;
        let cx = Math.round((vw - cw) / 2);
        let cy = Math.round((vh - ch) / 2);

        if (rect) {
          const spaceBelow = vh - rect.bottom;
          const spaceAbove = rect.top;
          const spaceRight = vw - rect.right;
          const spaceLeft = rect.left;

          if (spaceBelow >= ch + 18) {
            cy = rect.bottom + 12;
            cx = Math.min(vw - cw - 10, Math.max(10, rect.left));
          } else if (spaceAbove >= ch + 18) {
            cy = rect.top - ch - 12;
            cx = Math.min(vw - cw - 10, Math.max(10, rect.left));
          } else if (spaceRight >= cw + 18) {
            cx = rect.right + 12;
            cy = Math.min(vh - ch - 10, Math.max(10, rect.top));
          } else if (spaceLeft >= cw + 18) {
            cx = rect.left - cw - 12;
            cy = Math.min(vh - ch - 10, Math.max(10, rect.top));
          } else {
            cx = Math.min(vw - cw - 10, Math.max(10, Math.round((vw - cw) / 2)));
            cy = Math.max(10, vh - ch - 16);
          }
        }
        cardEl.style.left = `${Math.max(8, cx)}px`;
        cardEl.style.top = `${Math.max(8, cy)}px`;
      }

      document.getElementById('btnTutClose')?.addEventListener('click', stopTutorial);
      document.getElementById('btnTutHub')?.addEventListener('click', () => {
        const h = activeState?.hooks;
        stopTutorial();
        if (h) openTutorialHub(h);
      });
      document.getElementById('btnTutPrev')?.addEventListener('click', () => {
        if (!activeState || activeState.stepIdx <= 0) return;
        activeState.stepIdx--;
        renderActiveStep();
      });
      document.getElementById('btnTutNext')?.addEventListener('click', () => {
        if (!activeState) return;
        if (activeState.stepIdx < activeState.topic.steps.length - 1) {
          activeState.stepIdx++;
          renderActiveStep();
        } else {
          const finishedTopicId = activeState.topic.id;
          const h = activeState.hooks;
          markTopicDone(finishedTopicId);
          stopTutorial();
          h?.toast?.('가이드를 완료했어요. 언제든 [? 사용법]에서 다시 볼 수 있어요.');
          if (h) openTutorialHub(h);
        }
      });
    });
  }

  function startTopic(topicId, hooks) {
    const topic = TOPICS.find((t) => t.id === topicId) || TOPICS[0];
    stopTutorial();
    activeState = { topic, stepIdx: 0, hooks };
    resizeHandler = () => renderActiveStep();
    window.addEventListener('resize', resizeHandler);
    renderActiveStep();
  }

  function openTutorialHub(hooks) {
    stopTutorial();
    const done = loadDoneSet();
    hooks.openModal(`
      <div class="modal-sheet wide" style="max-width:700px">
        <div class="modal-header">
          <h2>? 처음 써 보는 분을 위한 따라하기 가이드</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content">
          <div class="sub-card" style="background:var(--livebar-bg)">
            <strong style="font-size:13.5px">단계별 화면 안내</strong>
            <div class="sub small" style="line-height:1.55">
              궁금한 항목을 누르면 화면의 실제 버튼 위치에 표시 틀이 뜨면서 1단계씩 안내합니다.<br>
              처음 오셨다면 <b>1번(AI 연결)</b>만 한 번 따라 하시면 바로 플레이하실 수 있습니다.
            </div>
          </div>

          <div class="tut-topic-grid">
            ${TOPICS.map((t) => {
              const isDone = done.has(t.id);
              return `
                <button type="button" class="tut-topic-btn" data-start-tut="${esc(t.id)}">
                  <div class="tut-topic-head">
                    <span>${esc(t.title)}</span>
                    ${isDone ? `<span class="tag green">완료</span>` : `<span class="tag blue">${t.steps.length}단계</span>`}
                  </div>
                  <div class="sub small" style="line-height:1.5">${esc(t.summary)}</div>
                </button>`;
            }).join('')}
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" data-close-modal>닫기</button>
          <button type="button" class="btn primary" id="btnStartFirstTut">1번부터 시작하기</button>
        </div>
      </div>
    `);

    document.querySelectorAll('[data-start-tut]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-start-tut');
        hooks.closeModal();
        startTopic(tid, hooks);
      });
    });
    document.getElementById('btnStartFirstTut')?.addEventListener('click', () => {
      hooks.closeModal();
      startTopic('first_ai', hooks);
    });
  }

  global.DearestTutorial = {
    TOPICS,
    openTutorialHub,
    startTopic,
    stopTutorial,
  };
})(window);
