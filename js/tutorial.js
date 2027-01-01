/* 디어리스트 챗 — 설정 > 사용법 내부 단일 제공 스텝투스텝 가이드 엔진 (v4.3.0) */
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

  const TOPICS = [
    {
      id: 'first_ai',
      title: '1. OpenRouter API 연결 및 화면 설정',
      summary: 'OpenRouter API 키 하나로 모든 모델을 연결하고 테마와 바탕화면 아이콘을 설정합니다.',
      steps: [
        {
          target: '#stAiConnectBox',
          prepare: (ctx) => { ctx.openSettings('api'); },
          title: 'OpenRouter API 키 연결',
          desc: 'OpenRouter 키 하나만 등록하면 Gemini, Claude, GPT, DeepSeek 모델을 모두 사용할 수 있으며 프롬프트 캐싱이 자동 적용됩니다.',
        },
        {
          target: '#ponkkuSettingsSlot',
          prepare: (ctx) => { ctx.openSettings('appearance'); },
          title: '테마 / 다크 모드 / 바탕화면 아이콘',
          desc: '화면 및 테마 메뉴에서 쿠로미 등 캐릭터 테마와 다크 모드, 휴대폰 전체화면 앱 아이콘을 설정할 수 있습니다.',
        },
      ],
    },
    {
      id: 'play_story',
      title: '2. 스토리 시작 / 공개 범위 다중 선택 / 보관함',
      summary: '홈에서 작품 공개 범위를 일괄 관리하고 보관함으로 대화를 분류합니다.',
      steps: [
        {
          target: '#viewStories .scroll-body',
          prepare: (ctx) => { ctx.closeModal(); ctx.switchNav('stories'); },
          title: '스토리 홈 정렬 및 다중 선택 공개 범위 변경',
          desc: '상단 [선택] 버튼을 누르면 여러 작품을 한 번에 골라 공개 범위를 일괄 변경할 수 있습니다.',
        },
        {
          target: '#leftSidebar',
          prepare: (ctx) => { ctx.closeModal(); ctx.ensureSidebarOpen(); },
          title: '내 서재 보관함과 최근 대화 자동 동기화',
          desc: 'PC와 모바일에서 진행한 대화와 장기기억이 별도 저장 작업 없이 자동으로 이어집니다.',
        },
      ],
    },
    {
      id: 'chat_controls',
      title: '3. 모델 선택 / 답변 길이 / 우측 삽화 메뉴',
      summary: '계열별 모델 선택창과 단계형 슬라이더, 우측 메뉴의 실시간 삽화 기능을 사용합니다.',
      steps: [
        {
          target: '#composerCardBox',
          prepare: (ctx) => { ctx.ensureDemoOrActiveChat(); },
          title: '하단 입력창: 상황 지문(*) / 단축어(/) / 계열별 모델 선택 / 장기기억',
          desc: 'Gemini, Claude, GPT, 기타 모델로 정리된 선택창에서 원하는 모델을 고르고 바로 대화합니다.',
        },
        {
          target: '#btnToggleDrawer',
          prepare: (ctx) => { ctx.ensureDemoOrActiveChat(); },
          title: '채팅방 오른쪽 메뉴 (삽화 / 답변 길이 / 유저 노트)',
          desc: '채팅 중 자주 쓰는 NovelAI 삽화 생성, 분위기 효과, 답변 길이 및 생각 수준 슬라이더, 유저 노트를 바로 엽니다.',
        },
      ],
    },
    {
      id: 'rp_helper',
      title: '4. 자동화된 장기기억 (최대 10만자)',
      summary: '별도 조작 없이 10턴마다 사건, 인물 관계, 복선이 자동 정리되고 기기 간 동기화됩니다.',
      steps: [
        {
          target: '#btnRpHelperMonitor',
          prepare: (ctx) => { ctx.ensureDemoOrActiveChat(); },
          title: '통합 장기기억 확인 / 검색 / 중요 기억 고정',
          desc: '평소에는 자동으로 작동하며, 필요할 때만 열어 기억을 검색·편집하거나 중요 기억을 고정할 수 있습니다.',
        },
      ],
    },
    {
      id: 'share_and_import',
      title: '5. 작품 올리기 / 기존 대화 로그 이어하기',
      summary: '작품 프롬프트 일괄 업로드와 기존 대화 파일 이어하기 방법입니다.',
      steps: [
        {
          target: '#builderTabs',
          prepare: (ctx) => { ctx.closeModal(); ctx.openBuilderMeta(); },
          title: '스토리 제작에서 작품 파일 일괄 불러오기',
          desc: 'main, start, keyword, shortcut 파일과 움직이는 표지·상황 이미지를 끌어다 놓으면 각 탭이 자동으로 채워집니다.',
        },
      ],
    },
  ];

  let activeState = null;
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
          p.scrollTop += er.top - pr.top - pr.height * 0.25;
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
            <button type="button" class="win-ctrl-btn" id="btnTutClose" title="닫기">×</button>
          </div>
          <div class="tut-card-body">
            <h3 class="tut-step-title">${esc(step.title)}</h3>
            <p class="tut-step-desc">${esc(step.desc)}</p>
          </div>
          <div class="tut-card-foot">
            <button type="button" class="btn sm" id="btnTutHub">목록</button>
            <div style="display:flex;gap:6px">
              ${stepIdx > 0 ? `<button type="button" class="btn sm" id="btnTutPrev">이전</button>` : ''}
              <button type="button" class="btn sm primary" id="btnTutNext">${isLast ? '완료' : '다음'}</button>
            </div>
          </div>
        </div>`;

      const cardEl = document.getElementById('tutFloatingCard');
      if (cardEl) {
        const cw = cardEl.offsetWidth || 350;
        const ch = cardEl.offsetHeight || 200;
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
        h?.openSettings?.('data');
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
          h?.toast?.('안내를 완료했습니다. [설정 > 사용법]에서 언제든 다시 볼 수 있습니다.');
          h?.openSettings?.('data');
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

  function mountSettingsGuidePane(hostEl, hooks) {
    if (!hostEl) return;
    const done = loadDoneSet();
    hostEl.innerHTML = `
      <div class="tut-topic-grid">
        ${TOPICS.map((t) => {
          const isDone = done.has(t.id);
          return `
            <button type="button" class="tut-topic-btn" data-start-tut="${esc(t.id)}">
              <div class="tut-topic-head">
                <span>${esc(t.title)}</span>
                ${isDone ? `<span class="tag green">완료</span>` : `<span class="tag">${t.steps.length}단계</span>`}
              </div>
              <div class="sub small" style="line-height:1.5">${esc(t.summary)}</div>
            </button>`;
        }).join('')}
      </div>`;

    hostEl.querySelectorAll('[data-start-tut]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.getAttribute('data-start-tut');
        hooks.closeModal();
        startTopic(tid, hooks);
      });
    });
  }

  function openTutorialHub(hooks) {
    hooks?.openSettings?.('guide');
  }

  global.DearestTutorial = {
    TOPICS,
    mountSettingsGuidePane,
    openTutorialHub,
    startTopic,
    stopTutorial,
  };
})(window);
