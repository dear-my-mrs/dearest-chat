/* 디어리스트 챗 (Dearest Chat) v3.0 — 크랙 친화 직관적 UX · 4인 캐릭터 파스텔 테마 · 명확한 시각 계층 & 0원 요약 통합 컨트롤러 */
(function () {
  'use strict';

  const P = window.DearestTxtParser;
  const R = window.DearestRenderer;
  const S = window.DearestStorage;
  const L = window.DearestLlm;
  const RP = window.DearestRpHelper;
  const FX = window.DearestFxPainter;
  const TUT = window.DearestTutorial;

  const $ = (id) => document.getElementById(id);
  const esc = R.escHtml;

  const THEME_META = {
    kuromi: { key: 'kuromi', label: '쿠로미', diary: '쿠로미 서재', desc: '코튼캔디 라벤더' },
    mymelody: { key: 'mymelody', label: '마이멜로디', diary: '마이멜로디 서재', desc: '딸기우유 핑크' },
    cinnamoroll: { key: 'cinnamoroll', label: '시나모롤', diary: '시나모롤 서재', desc: '베이비 스카이' },
    keroppi: { key: 'keroppi', label: '케로피', diary: '케로피 서재', desc: '민트 클로버' },
  };

  // 크랙 실화면 & 크랙 RP 도우미 1.75px 단색 SVG 아이콘 세트 (유니코드 컬러 이모지 전면 배제)
  const UI_ICONS = {
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>',
    moreVert: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="18.5" r="1.5"/></svg>',
    branch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.3"/><circle cx="18" cy="8" r="2.3"/><circle cx="6" cy="18" r="2.3"/><path d="M6 8.3v7.4M18 10.3c0 4.2-4.5 4.2-12 5.4"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
    rewrite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="9.5" r="5.5"/><path d="M14.5 9.8a5.5 5.5 0 1 1-4.7 4.7"/></svg>',
    imagePlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="16" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.4"/><path d="m19 14.5-4.2-4.2L6 19"/><path d="M19 2v5M16.5 4.5h5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    length: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h13"/></svg>',
    memory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.8 20 8l-8 4.2L4 8l8-4.2Z"/><path d="M4 12.2 12 16.4l8-4.2M4 16.2 12 20.4l8-4.2"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/></svg>',
    event: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 4.8 3 7.9 7 9 4-1.1 7-4.2 7-9V6l-7-3Z"/></svg>',
    font: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19 9.5 5h1L16 19M6.2 14h7.6M17.5 19v-7M17.5 14.5a2.5 2.5 0 0 1 4.5 0V19"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.5"/><path d="m20.5 15-4.7-4.7L6.5 19.5"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16"/></svg>',
    fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3.5H4.5V8M16 3.5h3.5V8M8 20.5H4.5V16M16 20.5h3.5V16"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.5"/><path d="M15.5 19a4.5 4.5 0 0 1 5-4.4"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19v15.5H6.5A2.5 2.5 0 0 1 4 17V6.5Z"/><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H19"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5.5h14A2.5 2.5 0 0 1 21.5 8v7a2.5 2.5 0 0 1-2.5 2.5H9l-4.5 3v-3H5A2.5 2.5 0 0 1 2.5 15V8A2.5 2.5 0 0 1 5 5.5Z"/></svg>',
    rphBrand: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><defs><linearGradient id="rphBrandBg" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#34A5FF"/><stop offset="1" stop-color="#0066E6"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5" fill="url(#rphBrandBg)"/><path d="M7.6 6.4H16.4C17.73 6.4 18.8 7.47 18.8 8.8V13.1C18.8 14.43 17.73 15.5 16.4 15.5H11.3L7.8 18.1V15.5H7.6C6.27 15.5 5.2 14.43 5.2 13.1V8.8C5.2 7.47 6.27 6.4 7.6 6.4Z" fill="#fff"/><circle cx="12" cy="10.95" r="2.75" stroke="#0066E6" stroke-width="1.35"/><path d="M12 9.45V11.05L13.15 11.75" stroke="#0066E6" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  const COVER_GRADIENTS = [
    'linear-gradient(145deg, #e2d4ff 0%, #ffd6ef 100%)',
    'linear-gradient(145deg, #d2e8ff 0%, #e8dbff 100%)',
    'linear-gradient(145deg, #ffd8e8 0%, #fff0dc 100%)',
    'linear-gradient(145deg, #d2f5e3 0%, #e6f7d4 100%)',
    'linear-gradient(145deg, #f5d6ff 0%, #ffe0ec 100%)',
    'linear-gradient(145deg, #cfe8ff 0%, #ffe4f2 100%)',
  ];

  function pickCoverGradient(title) {
    let h = 0;
    const str = String(title || '');
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return COVER_GRADIENTS[Math.abs(h) % COVER_GRADIENTS.length];
  }

  // 기존 시드 업로드 때 정적 1.png로 올라갔던 10개 작품의 원본 움직이는 썸네일(Animated WebP) 자동 매핑
  const STORY_ANIMATED_COVERS_BY_ID = {
    story_angel_disq: './icons/covers/story_angel_disq.webp',
    story_despised_wife: './icons/covers/story_despised_wife.webp',
    story_hero_salvation: './icons/covers/story_hero_salvation.webp',
    story_tender_extinct: './icons/covers/story_tender_extinct.webp',
    story_seafoam: './icons/covers/story_seafoam.webp',
    story_master_not_human: './icons/covers/story_master_not_human.webp',
    story_confession: './icons/covers/story_confession.webp',
    story_white_night: './icons/covers/story_white_night.webp',
    story_paradise_covets: './icons/covers/story_paradise_covets.webp',
    story_sweet_accomplices: './icons/covers/story_sweet_accomplices.webp',
  };
  const STORY_ANIMATED_COVERS_BY_TITLE = {
    '천사실격!': './icons/covers/story_angel_disq.webp',
    '경멸하는 나의 부인에게': './icons/covers/story_despised_wife.webp',
    '용사의 사랑은 구원이 아니므로': './icons/covers/story_hero_salvation.webp',
    '다정한 멸종': './icons/covers/story_tender_extinct.webp',
    '포말': './icons/covers/story_seafoam.webp',
    '주인님은 나를 사람으로 안 봐': './icons/covers/story_master_not_human.webp',
    '고해': './icons/covers/story_confession.webp',
    '백야의 늪': './icons/covers/story_white_night.webp',
    '낙원은 당신을 탐한다': './icons/covers/story_paradise_covets.webp',
    '나의 다정한 공범들': './icons/covers/story_sweet_accomplices.webp',
  };
  const LEGACY_STATIC_COVER_FILE_IDS = new Set([
    '1q_3Je_E1jrxvZO9H2ReKazo3DJuDYrCO',
    '1l5xM_-YweYzH51oZ7AzDco5-5ADQ_wYy',
    '1dMOoT8xwDvZ-xW7we4EwYpjh6xYGUVNr',
    '1dphZzM4TsU6YGNHy7nz3mpVrwvm6OUyf',
    '1zHE1SZw_pIu0n2GpTTD35MRrW0QtIiiP',
    '1QoO9AX5SIkR0RQadTlWkZZUjZmtg8g1g',
    '1kfZLES1d_9mhHomA6MjURt-044HfyJVe',
    '1E5yISS_umZLC57trmASH5jqDBTMcjcDc',
    '1N-N2hUlOCOt39PpegV-1L99bZOiwww_b',
    '1tGhRtN6LfTfPf6JYkFgSF1KJNHzJ7giV',
  ]);
  const KNOWN_STATIC_ONLY_SEED_IDS = new Set([
    '1fhdMZpXA1kDymeil-cASD85_gxU1CR4s',
    '18XeAQ25pKKPBA_Nhgo7lf2VrEMV8rX5L',
  ]);

  function resolveStoryCoverUrl(story) {
    if (!story) return '';
    const raw = String(story.coverUrl || '').trim();
    const animBuiltin =
      STORY_ANIMATED_COVERS_BY_ID[story.id] ||
      STORY_ANIMATED_COVERS_BY_TITLE[String(story.title || '').trim()] ||
      '';
    const lh3Match = raw.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/);
    const fid = lh3Match ? lh3Match[1] : '';

    // 10개 기본 작품은 기존 정적 lh3 표지(또는 빈 표지)일 때 원본 움직이는 WebP 표지로 즉시 업그레이드!
    // (유저가 새로 올린 움짤 표지는 btnBuilderSave에서 uc?export=view 또는 data:로 저장되므로 그대로 존중)
    if (animBuiltin && (!raw || Boolean(fid) || LEGACY_STATIC_COVER_FILE_IDS.has(fid))) {
      return animBuiltin;
    }
    // 구글 드라이브 lh3 프록시는 애니메이션 WebP/GIF를 1프레임 정적 이미지로 재인코딩하므로,
    // 유저가 직접 올린 표지 파일은 원본 바이트를 그대로 내려주는 uc?export=view 주소로 서빙한다 (오류 시 renderer.js가 lh3로 자동 폴백).
    if (fid && !KNOWN_STATIC_ONLY_SEED_IDS.has(fid)) {
      return `https://drive.google.com/uc?export=view&id=${fid}`;
    }
    return raw;
  }

  function isVideoMediaUrl(url) {
    const s = String(url || '').trim();
    return /^data:video\//i.test(s) || /\.(?:mp4|webm)(?:[?#].*)?$/i.test(s);
  }

  function renderCoverMediaHtml(url, alt = '') {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl) return '';
    if (isVideoMediaUrl(cleanUrl)) {
      return `<video src="${esc(cleanUrl)}" class="cover-media-el" autoplay loop muted playsinline preload="metadata"></video>`;
    }
    return `<img src="${esc(cleanUrl)}" alt="${esc(alt)}" class="cover-media-el" loading="lazy">`;
  }

  // 최근 대화·헤더·드로어·탭 제목에서 '· 시작설정' 및 '(분기 N턴~)' 접미사를 깔끔히 제거해 작품 제목만 반환
  function getCleanRoomTitleInfo(room, story = null) {
    const st = story || (room?.storyId ? state.stories.find((s) => s.id === room.storyId) : null);
    let title = String(room?.title || st?.title || '대화방').trim();
    const hasBranchSuffix = /\(분기\s*\d+턴~\)/.test(title);
    const isBranched = hasBranchSuffix || Boolean(room?.branchedFromRoomId);
    if (hasBranchSuffix) {
      title = title.replace(/\s*\(분기\s*\d+턴~\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    }
    const startName = String(room?.startSetName || '').trim();
    if (startName && title.endsWith(` · ${startName}`)) {
      const stripped = title.slice(0, -` · ${startName}`.length).trim();
      if (stripped) title = stripped;
    }
    const storyTitle = String(st?.title || '').trim();
    if (storyTitle && title.startsWith(`${storyTitle} · `)) {
      const suffix = title.slice(`${storyTitle} · `.length).trim();
      const knownStarts = new Set(
        [
          startName,
          '기본 시작',
          '이어하기',
          ...((st?.startingSets || []).map((x) => String(x?.name || '').trim())),
        ].filter(Boolean)
      );
      if (!suffix || knownStarts.has(suffix) || (st?.startingSets || []).length > 0) {
        title = storyTitle;
      }
    }
    return { title: title || storyTitle || '대화방', isBranched };
  }

  const CHAT_VIEW_MODES = {
    crack_light: { key: 'crack_light', label: '라이트', short: '라이트' },
    crack_dark: { key: 'crack_dark', label: '다크', short: '다크' },
    pastel_theme: { key: 'pastel_theme', label: '홈피', short: '홈피' },
  };

  const PROSE_STYLE_CHOICES = [
    { key: 'default', label: '기본', desc: '제작자 의도대로 · 작품 본연의 문체 유지', sample: '*창밖의 빗소리가 잦아들 무렵, 그가 잔을 내려놓으며 천천히 시선을 들었다.*\n\n— **인물**\n"생각보다 일찍 왔네."' },
    { key: 'lyric', label: '섬세한 서정', desc: '시선·호흡·거리감으로 감정을 길어 올리는 서정 묘사', sample: '*찻잔 끝에서 피어오르던 김이 두 사람 사이의 짧은 침묵 위로 흩어졌고, 먼저 눈을 피하지 못하는 쪽의 숨결만이 미세하게 흔들렸다.*' },
    { key: 'romance', label: '로맨스', desc: '내면과 감정 중심 · 미묘한 텐션과 설렘 부각', sample: '*스치듯 닿은 손등의 온기가 채 가시기도 전에, 짐짓 아무렇지 않은 척 고개를 돌린 그의 귓바퀴가 붉게 물들어 있었다.*' },
    { key: 'hardboiled', label: '하드보일드', desc: '속도감 있는 전개 · 간결한 동선과 날 선 대사', sample: '*문이 닫혔다. 구둣발 소리가 세 걸음 만에 책상 앞에 멈춰 섰다.*\n\n— **인물**\n"용건만 말해. 시간 없으니까."' },
    { key: 'comic', label: '코믹', desc: '가볍고 유쾌한 톤 · 재치 있는 티키타카', sample: '*그는 기가 막힌다는 듯 헛웃음을 터뜨리더니, 보란 듯이 팔짱을 끼고 턱을 치켜들었다.*\n\n— **인물**\n"아니, 양심이 있으면 방금 그 말은 취소해야지?"' },
    { key: 'literary', label: '문학적', desc: '감각적인 묘사 · 빛·공기·질감 중심의 정교한 문장', sample: '*오후 네 시의 비스듬한 햇살이 먼지 낀 유리창을 통과해 마룻바닥 위에 길고 창백한 사각형의 그늘을 드리우고 있었다.*' },
  ];

  const DEFAULT_PREFS = {
    shellMode: 'crack', // crack(100% 크랙 미러링 전체 셸) | home(쿠로미·산리오 파스텔 픽셀 홈피버전)
    theme: 'kuromi', // kuromi | mymelody | cinnamoroll | keroppi | dark
    chatViewMode: 'crack_light', // crack_light(크랙 라이트 풀 셸) | crack_dark(크랙 다크 풀 셸) | pastel_theme(홈피버전)
    _lastCrackTheme: 'crack_light',
    crackChatUi: 'novel', // novel(크랙 스토리 소설형 UI 기본) | bubble(크랙 채팅형 말풍선 UI)
    paper: 'default', // default | cream | sepia | oled
    renderMode: 'auto', // auto | pure | novel
    userBubbleStyle: 'bubble', // bubble | novel
    italicNarration: false,
    fontFamily: 'sans', // sans | serif | pixel
    fontSize: 16,
    lineHeight: 1.65,
    dialogueHighlight: false,
    dialogueStrength: 14,
    enterToSend: true,
    sidebarCollapsed: false,
    winMaximized: false,
    showSituationImages: true,
    userNoteExpanded: false,
    proseStylePreset: 'default',
    roomFolders: [
      { id: 'fld_story', name: '서사' },
      { id: 'fld_fav', name: '애정작' },
      { id: 'fld_done', name: '완결' },
    ],
    userShortcuts: [],
    favoriteModels: [...(L.DEFAULT_FAVORITE_MODELS || [])],

    activeModel: 'gemini:gemini-4-neon',
    thinkLevel: 'medium', // low(빠름) | medium(보통) | high(깊게)
    commonRules: { ...L.DEFAULT_COMMON_RULES_CFG },
    tuningMode: 'auto',
    tuningOverrides: {},
    replyLengthMode: 'dearest_1500', // dearest_1500(1,500~2,000자 기본!) | mid_1200(1,150~1,500자) | compact(750~1,100자) | long(2,100~2,700자) | free
    claudeCacheTtl: '5m', // 5m(기본 1.25x 쓰기) | 1h(리수식 claude1HourCaching 1시간 유지)
    contextMessages: 20, // 리수식 계단식 청크 슬라이딩(20기본 + 12단위 블록 컷)으로 6~16턴 연속 100% 히스토리 캐시 적중!
    maxTokens: 8192,
    temperature: 0.85,
    sendTemperature: true,
    extraModels: {},
    customEndpoints: [],

    bridgeTopNote: '',
    bridgeBottomForce: '',
    bridgePrefill: '',
    storyDefaultNotes: {},
    globalLorebook: [],

    rpAutoEveryTurns: 0,
    rpSummarizerModel: 'same', // same | <provider:model>
    rpFallbackApiModel: 'gemini:gemini-3.8-flash',
    colabBridgeUrl: '',
    oocChips: RP.DEFAULT_OOC_CHIPS,

    naiModel: 'nai-diffusion-4-5-full',
    naiOrientation: 'landscape',
    painterStyleTags: 'masterpiece, very aesthetic, cinematic lighting',
    painterCharTags: '',

    weatherEffect: 'off',
    ambientSound: 'off',
    ambientVolume: 0.25,
    customBgmUrl: '',
    crackLibraryUrl: 'https://dear-my-mrs.github.io/crack-library/',
  };

  const state = {
    nav: 'stories',
    storyFilter: 'all',
    storyQuery: '',
    chatQuery: '',
    stories: [],
    rooms: [],
    personas: [],
    prefs: { ...DEFAULT_PREFS },
    secrets: S.loadSecrets(),
    gdriveCfg: S.loadGDriveConfig(),
    cloudCfg: S.loadCloudConfig(),

    activeRoomId: null,
    sideTab: 'episodes', // episodes | folders
    activeFolderId: '',
    drawerOpen: false,
    drawerTab: 'menu', // menu | memory
    drawerSubView: '', // '' | notes | style | export | events | guide | tuning
    roomMsgSearch: '',
    showRecs: true,
    busyAbort: null,
    liveGenStatus: null,
    openComments: new Set(),

    builderDraft: null,
    builderTab: 'meta',
    builderStartIdx: 0,
  };

  // ==================== 토스트 & 4인 파스텔 테마 엔진 ====================
  let toastTimer = 0;
  function toast(msg, kind = 'ok', ms = 2800) {
    const el = $('toast');
    if (!el) return;
    const dotCls = kind === 'err' ? 'no' : kind === 'warn' ? 'warn' : 'ok';
    el.innerHTML = `<span class="dot ${dotCls}"></span><span style="flex:1;line-height:1.42">${esc(msg)}</span>`;
    el.hidden = false;
    el.onclick = () => { el.hidden = true; };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  function getThemeMascotKey(themeVal = state.prefs.theme) {
    const t = String(themeVal || '').toLowerCase();
    if (THEME_META[t]) return t;
    if (t === 'dark' && THEME_META[state.prefs._prevPastelTheme]) return state.prefs._prevPastelTheme;
    if (t === 'light') return 'mymelody';
    return 'kuromi';
  }

  function pxIcon(fileName, themeKey = '') {
    const mk = THEME_META[themeKey] ? themeKey : getThemeMascotKey();
    return `./icons/px/${mk}/${fileName}`;
  }

  const FONT_LABELS = {
    sans: '프리텐다드',
    bookk: '부크크명조',
    kopub: '코펍바탕',
    ridi: '리디바탕',
    maru: '마루부리',
    serif: '고운바탕',
    dodum: '고운돋움',
    pixel: '네오둥근모',
  };

  function applyVisualPrefs() {
    const root = document.documentElement;
    const p = state.prefs;
    const validThemes = ['kuromi', 'mymelody', 'cinnamoroll', 'keroppi', 'dark'];
    const activeTheme = validThemes.includes(p.theme) ? p.theme : 'kuromi';
    root.setAttribute('data-theme', activeTheme);

    if (S.loadGDriveSession()?.userId && THEME_META[activeTheme]) {
      try { localStorage.setItem('dearest_bound_theme_v1', activeTheme); } catch (_) {}
    }

    const mk = getThemeMascotKey(activeTheme);
    const meta = THEME_META[mk] || THEME_META.kuromi;

    const setSrc = (id, src) => {
      const el = $(id);
      if (el && el.getAttribute('src') !== src) el.setAttribute('src', src);
    };
    const fav = $('favIconLink');
    if (fav) fav.href = `./icons/theme/${mk}_01.png`;

    setSrc('brandMascotImg', `./icons/theme/${mk}_01.png`);
    setSrc('gnbProfileImg', `./icons/theme/${mk}_01.png`);
    setSrc('drawerMascotIco', `./icons/theme/${mk}_02.png`);
    setSrc('sideRibbonSticker', `./icons/theme/${mk}_10.png`);
    setSrc('sideAnimMascot', `./icons/theme/${mk}_01.png`);
    setSrc('winTitleHeart', `./icons/theme/${mk}_08.png`);
    setSrc('startBtnHeart', `./icons/theme/${mk}_08.png`);

    const gdSess = S.loadGDriveSession();
    const diaryTitle = $('sideDiaryTitle');
    if (diaryTitle) {
      diaryTitle.textContent = gdSess?.displayName ? `${gdSess.displayName}님의 서재` : meta.diary;
    }

    const searchSlot = $('searchPxSlot');
    if (searchSlot && !searchSlot.innerHTML && window.DearestPixelIcons?.search) {
      searchSlot.innerHTML = window.DearestPixelIcons.search;
    }

    document.querySelectorAll('.story-sticker-deco').forEach((img) => {
      img.setAttribute('src', `./icons/theme/${mk}_15.png`);
    });
    document.querySelectorAll('.empty-px').forEach((img) => {
      img.setAttribute('src', `./icons/theme/${mk}_01.png`);
    });
    document.querySelectorAll('img[src*="icons/px/"]').forEach((img) => {
      const cur = img.getAttribute('src') || '';
      const m = cur.match(/icons\/px\/(?:(?:kuromi|mymelody|cinnamoroll|keroppi)\/)?(px_[a-z0-9_]+\.png)/i);
      if (m) {
        const nextSrc = `./icons/px/${mk}/${m[1]}`;
        if (cur !== nextSrc) img.setAttribute('src', nextSrc);
      }
    });

    $('appShell')?.classList.toggle('side-collapsed', Boolean(p.sidebarCollapsed));
    $('appShell')?.classList.toggle('win-maximized', Boolean(p.winMaximized));
    $('btnTaskExplorer')?.classList.toggle('on', !p.sidebarCollapsed);

    if (p.paper && p.paper !== 'default') root.setAttribute('data-paper', p.paper);
    else root.removeAttribute('data-paper');

    root.setAttribute('data-user-style', p.userBubbleStyle || 'bubble');
    root.setAttribute('data-italic-nar', p.italicNarration ? 'on' : 'off');

    const fontMap = {
      sans: 'var(--font)',
      bookk: 'var(--font-bookk)',
      kopub: 'var(--font-kopub)',
      ridi: 'var(--font-ridi)',
      maru: 'var(--font-maru)',
      serif: 'var(--font-serif)',
      dodum: 'var(--font-dodum)',
      pixel: 'var(--font-pixel)',
    };
    root.style.setProperty('--chat-font-size', `${Number(p.fontSize) || 16}px`);
    root.style.setProperty('--chat-line-height', String(Number(p.lineHeight) || 1.65));
    root.style.setProperty('--chat-font-family', fontMap[p.fontFamily] || 'var(--font)');
    const alpha = Math.max(0, Math.min(40, Number(p.dialogueStrength) || 14)) / 100;
    const rgbMap = {
      kuromi: '232, 150, 214',
      mymelody: '255, 168, 202',
      cinnamoroll: '140, 202, 255',
      keroppi: '146, 230, 174',
    };
    root.style.setProperty('--dlg-hl', `rgba(${rgbMap[mk] || rgbMap.kuromi}, ${alpha.toFixed(2)})`);

    const themeBgHexMap = {
      kuromi: '#f3ecff',
      mymelody: '#ffeef6',
      cinnamoroll: '#eef7ff',
      keroppi: '#eefbf2',
      dark: '#251f35',
    };
    const tcMeta = $('themeColorMeta');
    if (tcMeta) tcMeta.setAttribute('content', themeBgHexMap[activeTheme] || '#f3ecff');
    applyChatViewMode();
  }

  function isCrackShell() {
    return state.prefs?.chatViewMode !== 'pastel_theme';
  }

  function applyChatViewMode() {
    const raw = state.prefs?.chatViewMode;
    const mode = CHAT_VIEW_MODES[raw] ? raw : 'crack_light';
    state.prefs.chatViewMode = mode;

    const root = document.documentElement;
    const isCrack = mode === 'crack_light' || mode === 'crack_dark';
    const crTheme = mode === 'crack_dark' ? 'dark' : 'light';
    root.setAttribute('data-crack-chat-ui', state.prefs.crackChatUi === 'bubble' ? 'bubble' : 'novel');
    if (isCrack) {
      state.prefs.shellMode = 'crack';
      state.prefs._lastCrackTheme = mode;
      root.setAttribute('data-shell', 'crack');
      root.setAttribute('data-crack-theme', crTheme);
      const tcMeta = $('themeColorMeta');
      if (tcMeta) tcMeta.setAttribute('content', crTheme === 'dark' ? '#141413' : '#ffffff');
      try {
        localStorage.setItem('dearest_shell_mode_v1', 'crack');
        localStorage.setItem('dearest_crack_theme_v1', crTheme);
      } catch (_) {}
    } else {
      state.prefs.shellMode = 'home';
      root.setAttribute('data-shell', 'home');
      try {
        localStorage.setItem('dearest_shell_mode_v1', 'home');
      } catch (_) {}
    }

    const toggleLbl = $('lblCrackThemeToggle');
    if (toggleLbl) {
      toggleLbl.textContent = crTheme === 'dark' ? '다크 모드' : '라이트 모드';
    }

    const chatPane = $('viewChatRoom');
    if (chatPane) chatPane.setAttribute('data-chat-mode', mode);
    const lbl = $('lblChatModeBtn');
    if (lbl) lbl.textContent = CHAT_VIEW_MODES[mode].label;
  }

  async function savePrefs() {
    applyVisualPrefs();
    const uidNow = S.currentUserId();
    await S.setKv(`appPrefs:${uidNow}`, state.prefs);
    if (S.isGDriveConfigured()) {
      S.pushPrefsToGDrive(state.prefs).catch(() => {});
    }
  }

  function fmtTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (isNaN(d)) return '';
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function fmtCrackFooterTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (isNaN(d)) return '';
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}. ${String(
      d.getHours()
    ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function fmtKrwCostBadge(usage, isPrologue = false) {
    if (isPrologue) return '0원';
    if (!usage) return '내역';
    if (usage.isFree || !(Number(usage.costUsd) > 0)) return '0원';
    const rate = Number(state.prefs?.usdToKrw) > 500 ? Number(state.prefs.usdToKrw) : 1450;
    const krw = Number(usage.costUsd) * rate;
    if (krw < 1) return `₩${krw.toFixed(1)}`;
    return `₩${Math.round(krw).toLocaleString()}`;
  }

  // ==================== 데이터 로드 & 사이드바 렌더링 ====================
  async function reloadAllData() {
    const uidNow = S.currentUserId();
    const savedPrefs = (await S.getKv(`appPrefs:${uidNow}`, null)) || (uidNow === 'local' ? await S.getKv('appPrefs', null) : null);
    state.prefs = { ...DEFAULT_PREFS, ...(savedPrefs || {}) };

    // v4.1 자동 마이그레이션: 구형 기본 줄간격(1.78 -> 1.65), 대사 형광펜 OFF, 토큰 여유(8192), 구형 모델(Gemini 2.5 등) 완전 정리, 즐겨찾기 시드
    let prefsMigrated = false;
    if (!state.prefs._v41Migrated) {
      if (!savedPrefs || Number(state.prefs.lineHeight) === 1.78) state.prefs.lineHeight = 1.65;
      if (!savedPrefs || state.prefs.dialogueHighlight === true) state.prefs.dialogueHighlight = false;
      if (!savedPrefs || Number(state.prefs.maxTokens) <= 4096) state.prefs.maxTokens = 8192;
      state.prefs._v41Migrated = true;
      prefsMigrated = true;
    }
    if (!Array.isArray(state.prefs.favoriteModels) || !state.prefs.favoriteModels.length) {
      state.prefs.favoriteModels = [...(L.DEFAULT_FAVORITE_MODELS || [])];
      prefsMigrated = true;
    } else {
      const cleanedFavs = state.prefs.favoriteModels.filter((v) => {
        const mid = String(v || '').split(':').slice(1).join(':');
        return mid && !L.isDeprecatedModelId?.(mid);
      });
      if (cleanedFavs.length !== state.prefs.favoriteModels.length) {
        state.prefs.favoriteModels = cleanedFavs.length ? cleanedFavs : [...(L.DEFAULT_FAVORITE_MODELS || [])];
        prefsMigrated = true;
      }
    }
    if (state.prefs.extraModels && typeof state.prefs.extraModels === 'object') {
      for (const pk of Object.keys(state.prefs.extraModels)) {
        const arr = state.prefs.extraModels[pk];
        if (Array.isArray(arr)) {
          const nextArr = arr.filter((pair) => pair?.[0] && !L.isDeprecatedModelId?.(pair[0]));
          if (nextArr.length !== arr.length) {
            state.prefs.extraModels[pk] = nextArr;
            prefsMigrated = true;
          }
        }
      }
    }

    // 로그인 세션에 서버 귀속 캐릭터 테마가 있으면 자동 적용 (다크 모드 중이 아닐 때)
    const gdSess = S.loadGDriveSession();
    if (gdSess?.theme && THEME_META[gdSess.theme] && state.prefs.theme !== 'dark') {
      state.prefs.theme = gdSess.theme;
    }

    state.secrets = S.loadSecrets();
    state.gdriveCfg = S.loadGDriveConfig();
    state.cloudCfg = S.loadCloudConfig();

    // 이미 입력된 API 키가 있는데 기본 모델의 키가 비어 있거나 구형 지원종료 모델이면 자동으로 최신 모델 선택
    const prevModelBeforePick = state.prefs.activeModel;
    autoPickAvailableModelIfNeeded();
    if (prefsMigrated || state.prefs.activeModel !== prevModelBeforePick) {
      S.setKv(`appPrefs:${uidNow}`, state.prefs).catch(() => {});
    }

    applyVisualPrefs();

    state.stories = await S.listStoriesForCurrentUser();
    state.rooms = await S.listRoomsForCurrentUser();
    state.personas = await S.listPersonasForCurrentUser();

    // 기존 대화방 제목에 자동 부착되어 있던 ' · 시작설정' 및 '(분기 N턴~)' 문자열을 깔끔한 작품 제목으로 자동 정리
    for (const rm of state.rooms) {
      const st = state.stories.find((s) => s.id === rm.storyId);
      const info = getCleanRoomTitleInfo(rm, st);
      if (info.isBranched && !rm.branchedFromRoomId) {
        rm.branchedFromRoomId = 'legacy_branch';
      }
      if (rm.title && info.title && rm.title !== info.title) {
        rm.title = info.title;
        S.saveRoom(rm, { skipCloud: true }).catch(() => {});
      }
    }

    if (!state.personas.length) {
      const def = await S.savePersona(
        {
          name: gdSess?.displayName || '유저',
          gender: '',
          profile: '',
          isDefault: true,
        },
        { skipCloud: true }
      );
      state.personas = [def];
    } else {
      // 백업 복원 등으로 기본 프로필(isDefault)이 2개 이상 겹쳤을 때 가장 최신 1개만 기본으로 정리
      let seenDefault = false;
      for (const ps of state.personas) {
        if (ps.isDefault) {
          if (!seenDefault) seenDefault = true;
          else {
            ps.isDefault = false;
            S.savePersona(ps, { skipCloud: true }).catch(() => {});
          }
        }
      }
      if (!seenDefault && state.personas[0]) {
        state.personas[0].isDefault = true;
        S.savePersona(state.personas[0], { skipCloud: true }).catch(() => {});
      }
    }

    renderSidebarAndCounts();
  }

  function hasAnyLlmKey() {
    const keys = state.secrets?.keys || {};
    const hasBuiltin = Object.values(keys).some((v) => String(v || '').trim().length > 5);
    const hasCustom = (state.prefs.customEndpoints || []).length > 0;
    return hasBuiltin || hasCustom;
  }

  function autoPickAvailableModelIfNeeded() {
    const keys = state.secrets?.keys || {};
    const curVal = String(state.prefs.activeModel || '');
    const curParts = curVal.split(':');
    const curProv = curParts[0] || '';
    const curMid = curParts.slice(1).join(':');
    const isCurDeprecated = /^colab:/i.test(curVal) || Boolean(curMid && L.isDeprecatedModelId?.(curMid));

    if (
      /colab|_web$/i.test(String(state.prefs.rpSummarizerModel || '')) ||
      L.isDeprecatedModelId?.(String(state.prefs.rpSummarizerModel || '').split(':').slice(1).join(':'))
    ) {
      state.prefs.rpSummarizerModel = 'same';
    }
    if (L.isDeprecatedModelId?.(String(state.prefs.rpFallbackApiModel || '').split(':').slice(1).join(':'))) {
      state.prefs.rpFallbackApiModel = 'gemini:gemini-3.8-flash';
    }

    const curReady =
      !isCurDeprecated &&
      (curProv === 'custom'
        ? (state.prefs.customEndpoints || []).some((x) => `custom:${x.id}` === curVal)
        : Boolean(L.BUILTIN_PROVIDERS[curProv] && keys[curProv]));
    if (curReady) return;

    // 1순위: 같은 제공자의 최신 대표 모델로 자동 전환 (예: 구형 Flash -> gemini-4-neon)
    if (curProv && L.BUILTIN_PROVIDERS[curProv] && keys[curProv] && L.BUILTIN_PROVIDERS[curProv]?.presets?.[0]?.[0]) {
      state.prefs.activeModel = `${curProv}:${L.BUILTIN_PROVIDERS[curProv].presets[0][0]}`;
      return;
    }
    // 2순위: 내 즐겨찾기 중 API 키가 연결된 첫 모델
    const allSelectable = L.listSelectableModels(state.prefs, state.secrets) || [];
    const favReady = allSelectable.find((m) => m.isFavorite && m.hasKey);
    if (favReady) {
      state.prefs.activeModel = favReady.value;
      return;
    }
    // 3순위: API 키가 연결된 아무 제공자의 첫 모델
    const anyReady = allSelectable.find((m) => m.hasKey);
    if (anyReady) {
      state.prefs.activeModel = anyReady.value;
      return;
    }
    if (isCurDeprecated || !curVal) {
      state.prefs.activeModel = 'gemini:gemini-4-neon';
    }
  }

  function extractLatestRoomSnippet(room) {
    const turns = room?.turns || [];
    const st = state.stories.find((s) => s.id === room?.storyId);
    const ctx = { userName: room?.userName || '유저', charName: st?.title || '캐릭터' };
    for (let i = turns.length - 1; i >= 0; i--) {
      const t = turns[i];
      const rep = (t?.replies || [])[t?.activeIdx || 0];
      const raw = rep?.content || t?.user?.content || '';
      if (!raw) continue;
      const vis = R.applyMacros(R.splitVisibleAndComments(raw).visible, ctx)
        .replace(/\{\{img::[^}]+\}\}/gi, '')
        .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
        .replace(/```[\s\S]*?```/g, '')
        .replace(/[#>*_`~]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (vis) return vis.slice(0, 56);
    }
    return '새 대화';
  }

  function renderSidebarAndCounts() {
    if ($('cntStories')) $('cntStories').textContent = state.stories.length;

    const dot = $('sideApiDot');
    const txt = $('sideApiText');
    const gdServer = S.isGDriveServerSet();
    const gdSess = S.loadGDriveSession();
    const gdReady = S.isGDriveConfigured();
    const mk = getThemeMascotKey();
    const meta = THEME_META[mk] || THEME_META.kuromi;

    const diaryTitle = $('sideDiaryTitle');
    if (diaryTitle) {
      diaryTitle.textContent = gdSess?.displayName ? `${gdSess.displayName}님의 서재` : meta.diary;
    }

    if (dot && txt) {
      if (gdServer && !gdSess) {
        dot.className = 'dot warn';
        txt.textContent = '클릭해 로그인';
      } else if (gdReady) {
        dot.className = 'dot ok';
        txt.textContent = `${meta.label} · 자동 저장 중`;
      } else {
        dot.className = 'dot ok';
        txt.textContent = '내 기기 저장 중';
      }
    }

    // 첫 세팅 알림 바 (AI 키가 하나도 없을 때만 노출, 있으면 완전 숨김!)
    const hasKeyNow = hasAnyLlmKey();
    const slimBanner = $('slimSetupBanner');
    if (slimBanner) {
      slimBanner.hidden = hasKeyNow;
    }
    const crApiDot = $('crackGnbApiDot');
    if (crApiDot) {
      crApiDot.className = hasKeyNow ? 'dot ok' : 'dot warn';
    }

    const inCrack = isCrackShell();
    const folders = Array.isArray(state.prefs.roomFolders) ? state.prefs.roomFolders : [];
    const activeFldObj = folders.find((f) => f.id === state.activeFolderId) || null;
    if (state.activeFolderId && !activeFldObj) state.activeFolderId = '';

    const folderWrap = $('sideFoldersSection');
    const episodesWrap = $('sideEpisodesSection');
    const folderListEl = $('sideFolderList');
    const resetBtn = $('btnResetFolderFilter');
    const crackFab = $('btnCrackCreateFolderFab');
    const inFolderDrill = Boolean(activeFldObj);

    // 홈피버전·크랙버전 공통: 보관함을 누르면 보관함 목록이 접히고 `< 보관함명  ⋯` 드릴다운 뷰로 깔끔하게 전환!
    if (folderWrap) folderWrap.hidden = inFolderDrill;
    if (crackFab) crackFab.hidden = inFolderDrill || !inCrack;
    if (episodesWrap) {
      episodesWrap.hidden = false;
      episodesWrap.classList.toggle('is-folder-drill', inFolderDrill);
    }
    if (resetBtn) resetBtn.hidden = true;

    const folderHeadSpan = document.querySelector('#sideFoldersSection .side-sec-head > span:first-child');
    if (folderHeadSpan) {
      folderHeadSpan.textContent = inCrack ? '보관함' : '♥ 보관함';
    }

    if (folderListEl && !inFolderDrill) {
      if (!folders.length) {
        folderListEl.innerHTML = `<div class="sub small" style="padding:8px 6px;text-align:center">보관함을 만들어 대화를 정리해 보세요.</div>`;
      } else {
        folderListEl.innerHTML = folders
          .map((fld) => {
            const inFld = state.rooms.filter((r) => r.folderId === fld.id);
            const covers = inFld
              .map((r) => resolveStoryCoverUrl(state.stories.find((s) => s.id === r.storyId)))
              .filter(Boolean)
              .slice(0, 4);
            const collageHtml =
              covers.length >= 2
                ? `<div class="folder-collage">${[0, 1, 2, 3]
                    .map((idx) =>
                      covers[idx]
                        ? `<span>${renderCoverMediaHtml(covers[idx])}</span>`
                        : `<span style="background:var(--fill)"></span>`
                    )
                    .join('')}</div>`
                : covers.length === 1
                ? `<div class="folder-collage" style="display:block"><span style="display:block;width:100%;height:100%">${renderCoverMediaHtml(
                    covers[0]
                  )}</span></div>`
                : `<div class="folder-collage single-ico"><img src="${pxIcon('px_folder.png')}" alt="" width="18" height="18" class="px-img"></div>`;
            const cntHtml = inCrack
              ? `<div class="cr-folder-cnt-pill">${UI_ICONS.chat}<span>${inFld.length}개</span></div>`
              : `<div class="folder-cnt">대화 ${inFld.length}개</div>`;
            return `
              <div class="folder-row ${state.activeFolderId === fld.id ? 'on' : ''}" data-pick-folder="${esc(fld.id)}">
                ${collageHtml}
                <div class="folder-meta">
                  <div class="folder-name">${esc(fld.name)}</div>
                  ${cntHtml}
                </div>
                <button type="button" class="room-more-btn" data-folder-menu="${esc(fld.id)}" title="보관함 메뉴">${
              inCrack ? UI_ICONS.moreVert : '⋯'
            }</button>
              </div>`;
          })
          .join('');
      }
    }

    const filteredSideRooms = activeFldObj
      ? state.rooms.filter((r) => r.folderId === activeFldObj.id)
      : state.rooms;

    const fldNotice = $('activeFolderNotice');
    if (fldNotice) {
      fldNotice.hidden = true;
    }

    const epHeadRow = episodesWrap?.querySelector('.side-sec-head');
    const lblEl = $('sideChatListLabel');
    let drillHdrEl = $('crFolderDrillHeader');
    if (inFolderDrill && activeFldObj) {
      if (epHeadRow) epHeadRow.hidden = true;
      if (!drillHdrEl && episodesWrap) {
        drillHdrEl = document.createElement('div');
        drillHdrEl.id = 'crFolderDrillHeader';
        drillHdrEl.className = 'cr-folder-drill-head';
        episodesWrap.prepend(drillHdrEl);
      }
      if (drillHdrEl) {
        drillHdrEl.hidden = false;
        drillHdrEl.innerHTML = `
          <button type="button" class="cr-drill-back-btn" data-cr-drill-back="1" title="전체 대화 목록으로 돌아가기">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
            <span>${esc(activeFldObj.name)} (${filteredSideRooms.length})</span>
          </button>
          <button type="button" class="room-more-btn" style="opacity:1" data-folder-menu="${esc(activeFldObj.id)}" title="보관함 메뉴">${
          inCrack ? UI_ICONS.more : '⋯'
        }</button>`;
      }
    } else {
      if (drillHdrEl) drillHdrEl.hidden = true;
      if (epHeadRow) epHeadRow.hidden = false;
      if (lblEl) {
        lblEl.innerHTML = inCrack
          ? '채팅 목록'
          : `♥ 최근 대화 (<span id="cntChats">${filteredSideRooms.length}</span>)`;
      }
    }

    const listEl = $('sideRoomList');
    if (listEl) {
      if (!filteredSideRooms.length) {
        listEl.innerHTML = `<div class="sub small" style="padding:16px 10px;text-align:center;line-height:1.5">${
          activeFldObj ? '이 보관함에 담긴 대화가 아직 없어요.' : '스토리를 골라 첫 대화를 시작해 보세요!'
        }</div>`;
      } else {
        listEl.innerHTML = filteredSideRooms
          .slice(0, 80)
          .map((r) => {
            const st = state.stories.find((s) => s.id === r.storyId);
            const { title: rawTitle, isBranched } = getCleanRoomTitleInfo(r, st);
            const snippet = extractLatestRoomSnippet(r);
            const coverUrl = resolveStoryCoverUrl(st);
            const bg = coverUrl ? '' : `background:${pickCoverGradient(rawTitle)}`;
            const thumbInner = coverUrl
              ? renderCoverMediaHtml(coverUrl, rawTitle)
              : esc((rawTitle[0] || 'D').toUpperCase());
            return `
              <div class="room-item ${state.activeRoomId === r.id && state.nav === 'chatroom' ? 'on' : ''}" data-open-room="${esc(
              r.id
            )}" draggable="true" data-drag-room="${esc(r.id)}" title="클릭해 열기 · 보관함으로 끌어다 이동 가능">
                <div class="room-thumb" style="${bg}">${thumbInner}</div>
                <div class="room-info">
                  <div class="room-title">
                    <span class="cr-room-title-txt">${esc(rawTitle)}</span>
                    ${isBranched ? `<span class="cr-branch-ico" title="분기 대화">${UI_ICONS.branch}</span>` : ''}
                  </div>
                  <div class="room-sub">${esc(snippet)}</div>
                </div>
                <button type="button" class="room-more-btn" data-room-menu="${esc(r.id)}" title="대화방 메뉴">${
              inCrack ? UI_ICONS.moreVert : '⋯'
            }</button>
              </div>`;
          })
          .join('');
      }
    }
  }

  function closeMobileSidebar() {
    $('appShell')?.classList.remove('mobile-side-open');
    const bd = $('mobileSideBackdrop');
    if (bd) bd.hidden = true;
  }

  // ==================== 화면 전환 ====================
  function switchNav(nav) {
    state.nav = nav;
    closeMobileSidebar();
    document.body.classList.toggle('is-in-chat', nav === 'chatroom');
    $('appShell').classList.toggle('is-in-chat', nav === 'chatroom');

    $('viewStories').hidden = nav !== 'stories';
    $('viewChats').hidden = nav !== 'chats';
    $('viewBuilder').hidden = nav !== 'builder';
    $('viewPersonas').hidden = nav !== 'personas';
    $('viewChatRoom').hidden = nav !== 'chatroom';

    document.querySelectorAll('.desk-ico-btn[data-nav]').forEach((b) => {
      b.classList.toggle('on', b.dataset.nav === nav);
    });
    document.querySelectorAll('[data-crack-nav]').forEach((b) => {
      b.classList.toggle('on', b.dataset.crackNav === nav);
    });
    document.querySelectorAll('[data-task-nav]').forEach((b) => {
      b.classList.toggle('on', b.dataset.taskNav === nav);
    });
    document.querySelectorAll('#iosTabbar .ios-tab[data-nav]').forEach((b) => {
      b.classList.toggle('on', b.dataset.nav === nav);
    });

    const curCtx = getCurrentChatContext();
    const titles = {
      stories: '스토리 홈',
      chats: '내 대화 목록',
      builder: '스토리 제작',
      personas: '대화 프로필',
      chatroom: curCtx ? getCleanRoomTitleInfo(curCtx.room, curCtx.story).title : '대화방',
    };
    const cleanTitle = titles[nav] || '스토리 홈';
    if ($('winMainTitle')) $('winMainTitle').textContent = cleanTitle;
    if ($('mobileTopTitle')) $('mobileTopTitle').textContent = cleanTitle;
    const savedPonkku = loadSavedPonkkuConfig();
    if (!isStandaloneDisplayMode() && detectMobileOs() === 'ios' && savedPonkku?.hasCustomIcon) {
      document.title = savedPonkku.appName || 'ㅤ';
    } else {
      document.title = cleanTitle;
    }

    if (nav !== 'chatroom') {
      FX.WeatherEngine.setEffect($('weatherCanvas'), 'off');
      FX.SoundEngine.stopAll();
    }

    if (nav === 'stories') renderStoriesGrid();
    else if (nav === 'chats') renderChatRoomsView();
    else if (nav === 'builder') renderBuilderView();
    else if (nav === 'personas') renderPersonasView();
    else if (nav === 'chatroom') renderActiveChatRoom();

    renderSidebarAndCounts();
  }

  // ==================== 1. 스토리 홈 & '스토리 정보' 모달 (100% 별명·아이디별 공개 분리 · 테마 중복 허용 · 신규 가입자 기본 비공개) ====================
  function getOtherPersonChipTargets() {
    const myBareUid = S.normalizeUserId(S.loadGDriveSession()?.userId || '');
    const otherMembers = (S.loadGDriveConfig().knownMembers || []).filter(
      (m) => m && m.userId && S.normalizeUserId(m.userId) !== myBareUid
    );
    const targets = [];
    const seen = new Set();

    for (const m of otherMembers) {
      const mUid = S.normalizeUserId(m.userId);
      if (!mUid || seen.has(mUid)) continue;
      seen.add(mUid);
      const mTheme = THEME_META[m.theme] ? m.theme : 'mymelody';
      const disp = String(m.displayName || m.userId).trim();
      const showSubId = S.normalizeUserId(disp) !== mUid ? `@${mUid}` : THEME_META[mTheme].label;
      targets.push({
        key: mUid,
        matchTokens: [mUid],
        label: disp,
        subLabel: showSubId,
        theme: mTheme,
        registered: true,
      });
    }
    return targets;
  }

  function storyVisibilityBadgeLabel(s) {
    const v = S.normalizeStoryVisibilityRecord(s);
    if (v.visibility === 'private' || !v.allowedUsers.length) return '비공개';
    const targets = getOtherPersonChipTargets();
    const matched = targets.filter((t) => v.allowedUsers.includes(t.key));
    if (matched.length === 1 && v.allowedUsers.length === 1) {
      return `${matched[0].label}`;
    }
    return `${v.allowedUsers.length}명 공개`;
  }

  function openSingleStoryVisModal(storyId, onSaved = null) {
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    const paintVis = () => {
      const personTargets = getOtherPersonChipTargets();
      const cur = S.normalizeStoryVisibilityRecord(story);
      const pickedSet = new Set(cur.allowedUsers);
      openModal(`
        <div class="modal-sheet narrow">
          <div class="modal-header">
            <h2>공개 범위 설정</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:10px">
            <div style="font-weight:700;font-size:14px">${esc(story.title || '제목 없음')}</div>
            <div class="sub small" style="line-height:1.5">
              켜 둔 별명(아이디) 계정에게만 이 스토리가 보이며, 아무도 켜지 않으면 비공개(나만 보기)로 유지됩니다.
            </div>
            ${
              !personTargets.length
                ? `<div class="sub-card" style="padding:14px;text-align:center"><span class="sub small">가입한 다른 멤버 계정이 아직 없습니다.</span></div>`
                : `<div class="vis-chip-bar">
                    ${personTargets
                      .map((t) => {
                        const on = pickedSet.has(t.key);
                        return `<button type="button" class="vis-chip ${on ? 'on' : ''}" data-qvis-uid="${esc(t.key)}">
                          <img src="./icons/theme/${t.theme}_01.png" alt="">
                          <span>${on ? '✓ ' : ''}${esc(t.label)}</span>
                        </button>`;
                      })
                      .join('')}
                  </div>`
            }
          </div>
          <div class="modal-footer">
            <button type="button" class="btn primary" data-close-modal>완료</button>
          </div>
        </div>`);

      document.querySelectorAll('[data-qvis-uid]').forEach((btn) => {
        btn.onclick = async () => {
          const uid = btn.dataset.qvisUid;
          if (pickedSet.has(uid)) pickedSet.delete(uid);
          else pickedSet.add(uid);
          const nextAllow = [...pickedSet];
          story.allowedUsers = nextAllow;
          story.visibility = nextAllow.length ? 'custom' : 'private';
          story.isShared = nextAllow.length > 0;
          await S.saveStory(story);
          state.stories = await S.listStoriesForCurrentUser();
          renderStoriesGrid();
          onSaved?.();
          paintVis();
        };
      });
    };
    paintVis();
  }

  function openStoryOverflowMenu(anchorEl, storyId, { fromDetailModal = false } = {}) {
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    openPopoverNear(
      anchorEl,
      `<div style="display:flex;flex-direction:column;gap:2px">
         <button type="button" class="nav-btn" id="popStoryEdit">수정하기</button>
         <button type="button" class="nav-btn" id="popStoryDelete">삭제하기</button>
         <button type="button" class="nav-btn" id="popStoryVis">공개 범위 설정</button>
       </div>`,
      { compact: true }
    );
    $('popStoryEdit').onclick = () => {
      closePopover();
      if (fromDetailModal) closeModal();
      openBuilderForEdit(story.id);
    };
    $('popStoryDelete').onclick = async () => {
      closePopover();
      await confirmAndDeleteStory(story.id, { closeActiveModal: fromDetailModal });
    };
    $('popStoryVis').onclick = () => {
      closePopover();
      openSingleStoryVisModal(story.id);
    };
  }

  function openBulkStoryVisibilityModal() {
    const uidNow = S.currentUserId();
    const myStories = state.stories.filter((s) => !s.ownerId || s.ownerId === 'local' || s.ownerId === uidNow);
    if (!myStories.length) {
      toast('내가 올린 스토리가 아직 없어요.', 'warn');
      return;
    }

    const paintBulk = () => {
      const personTargets = getOtherPersonChipTargets();
      openModal(`
        <div class="modal-sheet wide">
          <div class="modal-header">
            <h2>내 작품 공개 멤버 관리 (${myStories.length}편)</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:12px">
            <div class="sub-card" style="background:var(--soft-flat);border-color:var(--soft-border)">
              <strong style="font-size:13.5px;color:var(--soft-ink)">별명(아이디)별 철저 분리 · 나중에 가입한 계정엔 기본 비공개</strong>
              <div class="small" style="color:var(--soft-ink);line-height:1.55">
                같은 캐릭터 테마를 여러 사람이 써도 <b>각자 아이디(별명)별로 완전히 따로</b> 공개 여부가 나뉘어요.<br>
                새로 가입한 사람에게는 내 기존 작품이 기본으로 보이지 않으며, 아래에서 그 사람의 별명을 켜 주어야만 보입니다.
              </div>
            </div>

            ${
              !personTargets.length
                ? `<div class="sub-card" style="text-align:center;padding:20px 14px">
                    <strong>아직 가입한 다른 멤버 계정이 없어요</strong>
                    <div class="sub small">다른 멤버가 [새 계정 만들기]로 가입한 뒤 동기화하면 여기에 별명 목록이 자동으로 나타나요.</div>
                  </div>`
                : `<div class="sub-card" style="gap:10px">
                    <strong style="font-size:13.5px">1클릭 전체 켜기 · 끄기 (멤버별)</strong>
                    <div style="display:flex;flex-direction:column;gap:8px">
                      ${personTargets
                        .map((t) => {
                          const enabledCnt = myStories.filter((s) =>
                            S.normalizeStoryVisibilityRecord(s).allowedUsers.includes(t.key)
                          ).length;
                          const allOn = enabledCnt === myStories.length;
                          return `
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--panel);border:1px solid var(--win-border)">
                              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                                <img src="./icons/theme/${t.theme}_01.png" alt="" width="24" height="24" class="px-img">
                                <div>
                                  <strong style="font-size:13px">${esc(t.label)}</strong>
                                  <span class="sub small" style="margin-left:5px">(${esc(t.subLabel)}) · ${enabledCnt}/${myStories.length}편 공개 중</span>
                                </div>
                              </div>
                              <div style="display:flex;gap:6px">
                                <button type="button" class="btn sm ${allOn ? 'primary' : 'soft'}" data-bulk-grant="${esc(t.key)}">전체 켜기</button>
                                <button type="button" class="btn sm" data-bulk-revoke="${esc(t.key)}">전체 끄기</button>
                              </div>
                            </div>`;
                        })
                        .join('')}
                    </div>
                  </div>`
            }
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" id="btnRefreshMembersInBulk">가입 멤버 새로고침</button>
            <button type="button" class="btn primary" data-close-modal>닫기</button>
          </div>
        </div>`);

      $('btnRefreshMembersInBulk')?.addEventListener('click', async () => {
        try {
          await S.pingGDrive();
          paintBulk();
          toast('최신 가입 멤버 목록을 불러왔어요!');
        } catch (err) {
          toast(err.message || '동기화 실패', 'err');
        }
      });

      const applyBulkMember = async (targetUid, turnOn) => {
        toast(`${turnOn ? '공개 권한 켜는 중' : '공개 권한 끄는 중'}…`);
        for (const st of myStories) {
          const cur = S.normalizeStoryVisibilityRecord(st);
          const set = new Set(cur.allowedUsers);
          if (turnOn) set.add(targetUid);
          else set.delete(targetUid);
          const nextAllow = [...set];
          st.allowedUsers = nextAllow;
          st.visibility = nextAllow.length ? 'custom' : 'private';
          st.isShared = nextAllow.length > 0;
          await S.saveStory(st);
        }
        state.stories = await S.listStoriesForCurrentUser();
        renderStoriesGrid();
        paintBulk();
        toast('공개 범위를 일괄 업데이트했어요!');
      };

      document.querySelectorAll('[data-bulk-grant]').forEach((b) => {
        b.onclick = () => applyBulkMember(b.dataset.bulkGrant, true);
      });
      document.querySelectorAll('[data-bulk-revoke]').forEach((b) => {
        b.onclick = () => applyBulkMember(b.dataset.bulkRevoke, false);
      });
    };

    paintBulk();
  }

  function renderStoriesGrid() {
    const tagSlot = $('dynamicTagPills');
    if (tagSlot) {
      const tagSet = new Set();
      state.stories.forEach((s) => (s.tags || []).forEach((t) => { if (t) tagSet.add(t.trim()); }));
      const tags = [...tagSet].slice(0, 14);
      tagSlot.innerHTML = tags
        .map((tg) => {
          const fVal = `tag:${tg}`;
          return `<button type="button" class="cat-pill ${state.storyFilter === fVal ? 'on' : ''}" data-filter="${esc(fVal)}">#${esc(tg)}</button>`;
        })
        .join('');
    }
    document.querySelectorAll('#segStoryFilter > button[data-filter]').forEach((b) => {
      b.classList.toggle('on', b.dataset.filter === state.storyFilter);
    });

    const recentStoryIds = new Set(state.rooms.map((r) => r.storyId).filter(Boolean));
    const q = state.storyQuery.trim().toLowerCase();
    const filter = state.storyFilter;
    const filtered = state.stories.filter((s) => {
      if (filter === 'recent' && !recentStoryIds.has(s.id)) return false;
      if (filter.startsWith('tag:')) {
        const want = filter.slice(4).toLowerCase();
        if (!(s.tags || []).some((t) => String(t).toLowerCase() === want)) return false;
      }
      if (!q) return true;
      const hay = `${s.title || ''} ${s.summary || ''} ${s.description || ''} ${(s.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });

    const grid = $('storyGrid');
    const mk = getThemeMascotKey();
    const uidNow = S.currentUserId();
    const myOwnedCount = state.stories.filter((s) => !s.ownerId || s.ownerId === 'local' || s.ownerId === uidNow).length;
    if ($('btnBulkStoryAccess')) {
      $('btnBulkStoryAccess').hidden = !(myOwnedCount > 0 && S.isGDriveConfigured());
    }

    if (!filtered.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <img src="./icons/theme/${mk}_01.png" alt="" class="empty-px">
          <h3>${state.stories.length ? '찾으시는 스토리가 없어요' : '아직 등록된 스토리가 없어요'}</h3>
          <p>${
            state.stories.length
              ? '다른 검색어나 태그를 선택해 보세요.'
              : '갖고 계신 크랙 작품 폴더나 TXT 파일을 그대로 올리거나 새 스토리를 만들어 바로 대화를 시작할 수 있어요.'
          }</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button type="button" class="btn primary big" id="btnEmptyImport">
              <img src="${pxIcon('px_quill.png')}" alt="" width="16" height="16" class="px-img">
              <span>+ 스토리 올리기</span>
            </button>
            <button type="button" class="btn soft big" id="btnEmptyGuide">
              <span>? 처음 사용법 보기</span>
            </button>
          </div>
        </div>`;
      $('btnEmptyImport')?.addEventListener('click', () => openBuilderForNew(false));
      $('btnEmptyGuide')?.addEventListener('click', () => openTutorial());
      return;
    }

    grid.innerHTML = filtered
      .map((s) => {
        const coverUrl = resolveStoryCoverUrl(s);
        const coverStyle = coverUrl ? '' : `background:${pickCoverGradient(s.title)}`;
        const startCnt = (s.startingSets || []).length;
        const epCnt = state.rooms.filter((r) => r.storyId === s.id).length;
        const firstTag = (s.tags || [])[0] || '';
        const isMine = !s.ownerId || s.ownerId === 'local' || s.ownerId === uidNow;
        const badgeLbl = storyVisibilityBadgeLabel(s);
        return `
          <article class="crack-poster-card" data-story-open="${esc(s.id)}">
            <div class="poster-thumb" style="${coverStyle}">
              ${renderCoverMediaHtml(coverUrl, s.title || '')}
              <div class="poster-top-row">
                <span class="poster-orig-pill">
                  ${badgeLbl === 'ORIGINAL' ? `<span class="bolt">✦</span><span>ORIGINAL</span>` : `<span>${esc(badgeLbl)}</span>`}
                </span>
                ${
                  isMine
                    ? `<div class="poster-quick-btns">
                        <button type="button" class="poster-mini-btn" data-story-menu="${esc(s.id)}" title="메뉴">⋯</button>
                      </div>`
                    : ''
                }
              </div>

              <div class="poster-bot-row">
                ${!coverUrl ? `<div class="poster-fallback-letter">${esc(s.summary || s.title || '')}</div>` : '<span></span>'}
                <div class="poster-corner-badges">
                  <img src="./icons/theme/${mk}_15.png" alt="" class="story-sticker-deco">
                </div>
              </div>
            </div>

            <div class="poster-footer">
              <div class="poster-title">${esc(s.title || '제목 없음')}</div>
              <div class="poster-meta">
                <span>시작 ${startCnt}개</span>
                <span>·</span>
                <span>${epCnt ? `내 대화 ${epCnt}개` : firstTag ? `#${esc(firstTag)}` : '새 스토리'}</span>
              </div>
            </div>
          </article>`;
      })
      .join('');
  }

  async function confirmAndDeleteStory(storyId, { closeActiveModal = false } = {}) {
    const target = state.stories.find((s) => s.id === storyId);
    if (!target) return false;
    if (!confirm(`스토리 「${target.title || '제목 없음'}」을(를) 서재에서 삭제할까요?`)) return false;
    await S.deleteStory(target.id);
    state.stories = await S.listStoriesForCurrentUser();
    if (closeActiveModal) closeModal();
    if (state.nav === 'builder' && state.builderDraft?.id === target.id) {
      switchNav('stories');
    } else {
      renderStoriesGrid();
      renderSidebarAndCounts();
    }
    toast(`「${target.title || '스토리'}」을(를) 삭제했어요.`);
    return true;
  }

  function openStoryStartModal(storyId, initialState = null) {
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    const starts = story.startingSets?.length
      ? story.startingSets
      : [{ name: '기본 시작', prologue: '*이야기가 시작된다.*', situation: '', playGuide: '', recommendations: [] }];
    let selIdx = Math.max(0, Math.min(starts.length - 1, Number(initialState?.selIdx) || 0));
    let selPersonaId =
      initialState?.selPersonaId ||
      (state.personas.find((p) => p.isDefault) || state.personas[0])?.id ||
      '';
    let detailTab = initialState?.detailTab || 'start'; // start | info | episodes
    let customStartNote =
      initialState?.customStartNote !== undefined
        ? initialState.customStartNote
        : String(state.prefs.storyDefaultNotes?.[story.id] || '');
    const existingRooms = state.rooms.filter((r) => r.storyId === story.id);
    const uidNow = S.currentUserId();
    const isMine = !story.ownerId || story.ownerId === 'local' || story.ownerId === uidNow;

    const paint = () => {
      const curStart = starts[selIdx] || starts[0];
      const curPersona = state.personas.find((p) => p.id === selPersonaId) || state.personas[0];
      const ctx = { userName: curPersona?.name || '유저', charName: story.title };
      const prolRendered = R.renderMarkdown(curStart.prologue || '*(등록된 프롤로그가 없습니다.)*', {
        mode: state.prefs.renderMode,
        highlightDialogue: false,
        applyMacro: true,
        ctx,
        story,
      });

      const coverUrl = resolveStoryCoverUrl(story);
      const coverStyle = coverUrl ? '' : `background:${pickCoverGradient(story.title)}`;
      const guideText = String(curStart.playGuide || '').trim();
      const fullDescText = String(story.description || story.summary || '').trim();
      const personaBio = [curPersona?.gender || '', String(curPersona?.profile || '').trim()].filter(Boolean).join(' · ');

      openModal(`
        <div class="modal-sheet wide" style="max-width:760px">
          <div class="modal-header">
            <h2>스토리 정보</h2>
            <div style="display:flex;align-items:center;gap:6px">
              ${
                isMine
                  ? `<button type="button" class="tbtn icon" id="btnDetailMoreMenu" title="수정하기 · 삭제하기 · 공개 범위">⋯</button>`
                  : ''
              }
              <button type="button" class="tbtn icon" data-close-modal>✕</button>
            </div>
          </div>
          <div class="modal-content" style="gap:13px">
            <div class="crack-detail-top">
              <div class="crack-detail-cover" id="btnDetailZoomCover" style="${coverStyle};cursor:${coverUrl ? 'zoom-in' : 'default'}">
                ${renderCoverMediaHtml(coverUrl, story.title || '')}
              </div>
              <div class="crack-detail-info">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="tag blue">${esc(storyVisibilityBadgeLabel(story))}</span>
                  ${(story.events || []).length ? `<span class="tag">이벤트 ${(story.events || []).length}</span>` : ''}
                  ${(story.shortcuts || []).length ? `<span class="tag">단축어 ${(story.shortcuts || []).length}</span>` : ''}
                </div>
                <h3 class="crack-detail-title">${esc(story.title || '제목 없음')}</h3>
                <div class="sub" style="font-size:13.5px;line-height:1.58">${esc(
                  story.summary || fullDescText.slice(0, 160) || '시작 설정과 대화 프로필을 골라 바로 플레이할 수 있어요.'
                )}</div>
                ${
                  (story.tags || []).length
                    ? `<div class="crack-detail-tags">${story.tags
                        .map((t) => `<span class="tag">#${esc(t)}</span>`)
                        .join('')}</div>`
                    : ''
                }
                <div class="faint small">진행 중인 대화 ${existingRooms.length}개 · 시작 설정 ${starts.length}개</div>
              </div>
            </div>

            <div class="st-detail-tabs">
              <button type="button" class="st-dtab ${detailTab === 'start' ? 'on' : ''}" data-st-dtab="start">시작 설정 · 프롤로그</button>
              <button type="button" class="st-dtab ${detailTab === 'info' ? 'on' : ''}" data-st-dtab="info">작품 소개 · 가이드</button>
              ${
                existingRooms.length
                  ? `<button type="button" class="st-dtab ${detailTab === 'episodes' ? 'on' : ''}" data-st-dtab="episodes">내 대화 (${existingRooms.length})</button>`
                  : ''
              }
            </div>

            ${
              detailTab === 'start'
                ? `
                  <div style="display:flex;flex-direction:column;gap:10px">
                    <div style="display:flex;flex-direction:column;gap:5px">
                      <span class="small sub" style="font-weight:700">시작 설정 선택 (${starts.length})</span>
                      <div class="st-start-chips">
                        ${starts
                          .map(
                            (stItem, i) =>
                              `<button type="button" class="st-start-chip ${i === selIdx ? 'on' : ''}" data-pick-st-idx="${i}">${esc(
                                stItem.name || `시작 ${i + 1}`
                              )}</button>`
                          )
                          .join('')}
                      </div>
                    </div>

                    <div class="st-persona-pick-bar" id="btnPickPersonaInStartModal" title="클릭해 대화 프로필 변경 또는 새 프로필 추가">
                      <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                        <div class="cr-persona-avatar" style="width:36px;height:36px;font-size:13.5px">
                          ${
                            curPersona?.avatarUrl
                              ? `<img src="${esc(curPersona.avatarUrl)}" alt="${esc(curPersona.name)}">`
                              : `<span>${esc((curPersona?.name || '나')[0])}</span>`
                          }
                        </div>
                        <div style="min-width:0;flex:1">
                          <div style="display:flex;align-items:center;gap:6px">
                            <span class="small sub" style="font-weight:700">대화 프로필</span>
                            <strong style="font-size:13.5px">${esc(curPersona?.name || '유저')}</strong>
                            ${curPersona?.gender ? `<span class="tag" style="font-size:10.5px;padding:1px 6px">${esc(curPersona.gender)}</span>` : ''}
                          </div>
                          <div class="sub small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(
                            personaBio || '클릭해서 프로필을 고르거나 새 프로필을 추가할 수 있어요'
                          )}</div>
                        </div>
                      </div>
                      <span class="btn sm soft" style="pointer-events:none;flex:none">변경 · 관리 ›</span>
                    </div>

                    ${
                      guideText
                        ? `<details class="st-playguide-box" open>
                             <summary style="cursor:pointer;font-weight:700;font-size:12.5px">플레이 가이드 · ${esc(
                               curStart.name || '시작 설정'
                             )}</summary>
                             <div class="st-playguide-body" style="margin-top:7px">${esc(guideText)}</div>
                           </details>`
                        : ''
                    }

                    <details class="sub-card" style="padding:9px 12px;gap:6px" ${customStartNote.trim() ? 'open' : ''}>
                      <summary class="small sub" style="cursor:pointer;font-weight:700">유저 노트 미리 적기 (선택 · ${
                        customStartNote.trim() ? `${customStartNote.trim().length.toLocaleString()}자 입력됨` : '미입력'
                      })</summary>
                      <textarea class="inp" id="inpModalStartNote" rows="3" style="margin-top:6px" placeholder="플레이 가이드의 추천 기입 항목이나 이 대화방에서 AI가 기억할 설정을 미리 적어 둘 수 있어요.">${esc(
                        customStartNote
                      )}</textarea>
                    </details>

                    <div class="ai-card">${prolRendered.html}</div>
                  </div>`
                : detailTab === 'info'
                ? `
                  <div style="display:flex;flex-direction:column;gap:12px">
                    ${
                      fullDescText
                        ? `<div class="sub-card" style="gap:6px">
                             <strong style="font-size:13.5px">작품 소개</strong>
                             <div style="white-space:pre-wrap;font-size:13.5px;line-height:1.68">${esc(fullDescText)}</div>
                           </div>`
                        : `<div class="sub-card" style="padding:18px;text-align:center"><span class="sub small">등록된 상세 작품 소개가 없습니다.</span></div>`
                    }
                    ${
                      starts.some((s) => (s.playGuide || '').trim())
                        ? `<div class="sub-card" style="gap:8px">
                             <strong style="font-size:13.5px">시작 설정별 플레이 가이드</strong>
                             ${starts
                               .filter((s) => (s.playGuide || '').trim())
                               .map(
                                 (s) => `
                                 <div class="st-playguide-box">
                                   <div style="font-weight:700;margin-bottom:4px">${esc(s.name || '시작 설정')}</div>
                                   <div class="st-playguide-body">${esc(s.playGuide.trim())}</div>
                                 </div>`
                               )
                               .join('')}
                           </div>`
                        : ''
                    }
                    ${
                      (story.shortcuts || []).length
                        ? `<div class="sub-card" style="gap:6px">
                             <strong style="font-size:13.5px">작품 전용 단축어 (${story.shortcuts.length}개)</strong>
                             <div style="display:flex;flex-direction:column;gap:5px">
                               ${story.shortcuts
                                 .map(
                                   (sc) =>
                                     `<div style="font-size:13px"><code>/${esc(sc.name)}</code> — <span class="sub">${esc(
                                       sc.description || sc.body?.slice(0, 70) || ''
                                     )}</span></div>`
                                 )
                                 .join('')}
                             </div>
                           </div>`
                        : ''
                    }
                  </div>`
                : `
                  <div style="display:flex;flex-direction:column;gap:8px">
                    ${existingRooms
                      .map((rm) => {
                        const tCnt = (rm.turns || []).filter((t) => !t.prologue).length;
                        const cleanRm = getCleanRoomTitleInfo(rm, story);
                        const snip = extractLatestRoomSnippet(rm);
                        return `
                          <div class="sub-card" style="flex-direction:row;align-items:center;justify-content:space-between;gap:10px;padding:10px 13px">
                            <div style="min-width:0;flex:1;cursor:pointer" data-resume-ep="${esc(rm.id)}">
                              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                                <strong style="font-size:13.5px">${esc(cleanRm.title)}</strong>
                                ${cleanRm.isBranched ? `<span class="cr-branch-ico" title="분기 대화">${UI_ICONS.branch}</span>` : ''}
                                ${rm.startSetName ? `<span class="tag blue">${esc(rm.startSetName)}</span>` : ''}
                                <span class="tag">${tCnt}턴</span>
                              </div>
                              <div class="sub small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px">${esc(
                                snip
                              )}</div>
                              <div class="faint small" style="margin-top:2px">${fmtTime(rm.updatedAt)} · 프로필: ${esc(rm.userName || '유저')}</div>
                            </div>
                            <button type="button" class="btn sm primary" data-resume-ep="${esc(rm.id)}">이어하기</button>
                          </div>`;
                      })
                      .join('')}
                  </div>`
            }
          </div>
          <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap">
            <div>
              ${
                existingRooms.length
                  ? `<button type="button" class="btn soft" id="btnResumeLatestEpisode">최근 대화 이어하기 (${
                      (existingRooms[0].turns || []).filter((t) => !t.prologue).length
                    }턴)</button>`
                  : `<span class="sub small">시작 설정을 누르면 가이드와 프롤로그가 바로 바뀝니다</span>`
              }
            </div>
            <div style="display:flex;gap:8px">
              <button type="button" class="btn" data-close-modal>닫기</button>
              <button type="button" class="btn primary big" id="btnConfirmStartRoom" style="min-width:146px">새 대화 플레이</button>
            </div>
          </div>
        </div>
      `);

      const syncStartNoteDraft = () => {
        const el = $('inpModalStartNote');
        if (el) customStartNote = el.value;
      };

      $('inpModalStartNote')?.addEventListener('input', syncStartNoteDraft);

      $('btnDetailZoomCover')?.addEventListener('click', () => {
        if (coverUrl && !isVideoMediaUrl(coverUrl)) openImageLightbox(coverUrl);
      });

      document.querySelectorAll('[data-st-dtab]').forEach((b) => {
        b.onclick = () => {
          syncStartNoteDraft();
          detailTab = b.dataset.stDtab;
          paint();
        };
      });

      document.querySelectorAll('[data-pick-st-idx]').forEach((b) => {
        b.onclick = () => {
          syncStartNoteDraft();
          selIdx = Number(b.dataset.pickStIdx);
          paint();
        };
      });

      $('btnPickPersonaInStartModal')?.addEventListener('click', () => {
        syncStartNoteDraft();
        openCrackPersonaModal(null, (pickedPersona) => {
          openStoryStartModal(story.id, {
            selIdx,
            selPersonaId: pickedPersona?.id || selPersonaId,
            detailTab,
            customStartNote,
          });
        });
      });

      document.querySelectorAll('[data-resume-ep]').forEach((el) => {
        el.onclick = () => {
          closeModal();
          state.activeRoomId = el.dataset.resumeEp;
          switchNav('chatroom');
        };
      });

      $('btnDetailMoreMenu')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openStoryOverflowMenu($('btnDetailMoreMenu'), story.id, { fromDetailModal: true });
      });
      $('btnResumeLatestEpisode')?.addEventListener('click', () => {
        closeModal();
        state.activeRoomId = existingRooms[0].id;
        switchNav('chatroom');
      });
      $('btnConfirmStartRoom')?.addEventListener('click', async () => {
        syncStartNoteDraft();
        const noteTrim = String(customStartNote || '').trim();
        if (noteTrim) {
          state.prefs.storyDefaultNotes = state.prefs.storyDefaultNotes || {};
          state.prefs.storyDefaultNotes[story.id] = noteTrim;
          savePrefs().catch(() => {});
        }
        closeModal();
        await startNewChatRoom(story, selIdx, selPersonaId, noteTrim);
      });
    };

    paint();
  }

  async function startNewChatRoom(story, startSetIndex = 0, personaId = '', initialUserNote = '') {
    const starts = story.startingSets?.length
      ? story.startingSets
      : [{ name: '기본 시작', prologue: '', situation: '', playGuide: '', recommendations: [] }];
    const st = starts[startSetIndex] || starts[0];
    const persona = state.personas.find((p) => p.id === personaId) || state.personas[0];

    const turns = [];
    if (st.prologue?.trim()) {
      turns.push({
        id: S.uid('turn'),
        prologue: true,
        user: null,
        activeIdx: 0,
        replies: [
          {
            id: S.uid('rep'),
            content: st.prologue.trim(),
            model: '프롤로그',
            createdAt: Date.now(),
            illustrations: [],
          },
        ],
      });
    }

    const newRoom = await S.saveRoom({
      storyId: story.id,
      title: story.title || st.name || '새 대화',
      startSetIndex,
      startSetName: st.name,
      personaId: persona?.id || '',
      userName: persona?.name || '유저',
      userNote: initialUserNote || String(state.prefs.storyDefaultNotes?.[story.id] || ''),
      roomSheet: '',
      roomMemo: '',
      bottomForce: '',
      prefill: '',
      pendingOoc: '',
      lorebook: [],
      rpMemoryEnabled: true,
      rpMemory: RP.createEmptyMemory(),
      completedEvents: [],
      turns,
    });

    state.rooms = await S.listRoomsForCurrentUser();
    state.activeRoomId = newRoom.id;
    state.showRecs = true;
    switchNav('chatroom');
  }

  // ==================== 2. 모바일 내 대화 목록 ====================
  function renderChatRoomsView() {
    const folders = Array.isArray(state.prefs.roomFolders) ? state.prefs.roomFolders : [];
    const pillBar = $('chatViewFolderPills');
    if (pillBar) {
      pillBar.innerHTML = [
        `<button type="button" class="cat-pill ${!state.activeFolderId ? 'on' : ''}" data-chat-fld="">전체 (${state.rooms.length})</button>`,
        ...folders.map((f) => {
          const cnt = state.rooms.filter((r) => r.folderId === f.id).length;
          return `<button type="button" class="cat-pill ${state.activeFolderId === f.id ? 'on' : ''}" data-chat-fld="${esc(f.id)}">${esc(f.name)} (${cnt})</button>`;
        }),
        `<button type="button" class="cat-pill" id="btnAddFolderFromChats" style="border-style:dashed">+ 새 보관함</button>`,
      ].join('');
      pillBar.querySelectorAll('[data-chat-fld]').forEach((b) => {
        b.onclick = () => {
          state.activeFolderId = b.dataset.chatFld;
          renderChatRoomsView();
          renderSidebarAndCounts();
        };
      });
      $('btnAddFolderFromChats')?.addEventListener('click', () => window.__openCreateFolderModal?.());
    }

    const q = state.chatQuery.trim().toLowerCase();
    const wrap = $('chatRoomGrid');
    const list = state.rooms.filter((r) => {
      if (state.activeFolderId && r.folderId !== state.activeFolderId) return false;
      if (!q) return true;
      const st = state.stories.find((s) => s.id === r.storyId);
      return `${r.title || ''} ${st?.title || ''} ${r.startSetName || ''}`.toLowerCase().includes(q);
    });

    if (!list.length) {
      wrap.innerHTML = `<div class="empty-state"><img src="./icons/theme/${getThemeMascotKey()}_01.png" alt="" class="empty-px"><h3>진행 중인 대화가 없어요</h3><p>스토리 홈에서 작품을 골라 대화를 시작하거나, 기존 크랙 대화 파일을 가져와 이어할 수 있어요.</p></div>`;
      return;
    }

    wrap.innerHTML = list
      .map((r) => {
        const st = state.stories.find((s) => s.id === r.storyId);
        const turnCnt = (r.turns || []).filter((t) => !t.prologue).length;
        const preview = extractLatestRoomSnippet(r);
        const fldObj = folders.find((f) => f.id === r.folderId);
        const { title, isBranched } = getCleanRoomTitleInfo(r, st);
        const coverUrl = resolveStoryCoverUrl(st);
        const bg = coverUrl ? '' : `background:${pickCoverGradient(title)}`;
        return `
          <div class="sub-card" style="flex-direction:row;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:220px;cursor:pointer" data-open-room="${esc(r.id)}">
              <div class="room-thumb" style="${bg};width:44px;height:44px">${
          coverUrl ? renderCoverMediaHtml(coverUrl, title) : esc((title[0] || 'D').toUpperCase())
        }</div>
              <div style="min-width:0;flex:1">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap">
                  <strong style="font-size:14px">${esc(title)}</strong>
                  ${isBranched ? `<span class="cr-branch-ico" title="분기 대화">${UI_ICONS.branch}</span>` : ''}
                  ${r.startSetName ? `<span class="tag blue">${esc(r.startSetName)}</span>` : ''}
                  <span class="tag">${turnCnt}턴</span>
                  ${fldObj ? `<span class="tag green">${esc(fldObj.name)}</span>` : ''}
                </div>
                <div class="sub small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:540px">${esc(preview || '(대화 내용 없음)')}</div>
                <div class="faint small" style="margin-top:2px">${fmtTime(r.updatedAt)} · 프로필: ${esc(r.userName || '유저')}</div>
              </div>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              <button type="button" class="btn sm primary" data-open-room="${esc(r.id)}">이어하기</button>
              <button type="button" class="btn sm" data-room-menu="${esc(r.id)}">⋯</button>
            </div>
          </div>`;
      })
      .join('');
  }

  // ==================== 3. 스토리 제작 스튜디오 (사람별 공개 칩스 · 전용 이미지 업로더) ====================
  function makeEmptyStoryDraft() {
    return {
      id: '',
      title: '',
      summary: '',
      description: '',
      visibility: 'private', // 사람별 칩스를 켠 멤버에게만 공개 (기본: 아무도 안 켠 상태 = 나에게만 보임)
      allowedUsers: [],
      isShared: false,
      tags: [],
      coverUrl: '',
      imageBaseUrl: '',
      imageDefaultExt: 'png',
      mainPrompt: '',
      postHistoryPrompt: '',
      startingSets: [
        { name: '기본 시작', prologue: '', situation: '', playGuide: '', recommendations: [] },
      ],
      keywordBook: [],
      shortcuts: [],
      events: [],
      mediaDescriptions: [],
      mediaMap: {},
      mediaNotes: {},
    };
  }

  function openBuilderForNew() {
    state.builderDraft = makeEmptyStoryDraft();
    state.builderTab = 'meta';
    state.builderStartIdx = 0;
    switchNav('builder');
  }

  function openBuilderForEdit(storyId) {
    const found = state.stories.find((s) => s.id === storyId);
    if (!found) return;
    const vis = S.normalizeStoryVisibilityRecord(found);
    state.builderDraft = {
      ...JSON.parse(JSON.stringify(found)),
      visibility: vis.visibility,
      allowedUsers: vis.allowedUsers,
      isShared: vis.isShared,
    };
    if (!state.builderDraft.startingSets?.length) {
      state.builderDraft.startingSets = [{ name: '기본 시작', prologue: '', situation: '', playGuide: '', recommendations: [] }];
    }
    state.builderTab = 'meta';
    state.builderStartIdx = 0;
    switchNav('builder');
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(file);
    });
  }

  // 바이너리 시그니처로 GIF · 애니메이션 WebP(VP8X Anim Flag / ANIM) · APNG(acTL) · 비디오(MP4/WebM) 감지 — <canvas> 경유 시 프레임이 날아가는 버그 원천 차단!
  function isAnimatedBytes(u8) {
    if (!u8 || u8.length < 16) return false;
    if (u8[0] === 0x47 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x38) return true;
    if (
      u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 &&
      u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50
    ) {
      if (u8[12] === 0x56 && u8[13] === 0x50 && u8[14] === 0x38 && u8[15] === 0x58 && u8.length > 20) {
        if ((u8[20] & 0x02) !== 0) return true;
      }
      const lim = Math.min(u8.length - 4, 512);
      for (let i = 12; i < lim; i++) {
        if (u8[i] === 0x41 && u8[i + 1] === 0x4e && u8[i + 2] === 0x49 && u8[i + 3] === 0x4d) return true;
      }
    }
    if (u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47) {
      const lim = Math.min(u8.length - 4, 4096);
      for (let i = 8; i < lim; i++) {
        if (u8[i] === 0x49 && u8[i + 1] === 0x44 && u8[i + 2] === 0x41 && u8[i + 3] === 0x54) break;
        if (u8[i] === 0x61 && u8[i + 1] === 0x63 && u8[i + 2] === 0x54 && u8[i + 3] === 0x4c) return true;
      }
    }
    return false;
  }

  async function isAnimatedImageFile(file) {
    if (!file) return false;
    const fn = String(file.name || '');
    const tp = String(file.type || '');
    if (/^video\//i.test(tp) || /\.(?:gif|mp4|webm)$/i.test(fn) || tp === 'image/gif' || tp === 'image/apng') {
      return true;
    }
    try {
      const buf = await file.slice(0, 4096).arrayBuffer();
      return isAnimatedBytes(new Uint8Array(buf));
    } catch (_) {
      return false;
    }
  }

  function isAnimatedDataUrl(dataUrl) {
    const s = String(dataUrl || '');
    if (/^data:(?:image\/gif|image\/apng|video\/)/i.test(s)) return true;
    if (!/^data:image\/(?:webp|png);base64,/i.test(s)) return false;
    try {
      const b64 = (s.split(',')[1] || '').slice(0, 1200);
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return isAnimatedBytes(u8);
    } catch (_) {
      return false;
    }
  }

  async function compressImageToDataUrl(file, maxSide = 1280, quality = 0.85) {
    if (await isAnimatedImageFile(file)) {
      return fileToDataUrl(file);
    }
    return new Promise((resolve) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width || 800;
          let h = img.naturalHeight || img.height || 800;
          if (w > maxSide || h > maxSide) {
            const ratio = Math.min(maxSide / w, maxSide / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/webp', quality);
          if (!/^data:image\/webp/i.test(out)) {
            out = canvas.toDataURL('image/jpeg', quality);
          }
          URL.revokeObjectURL(objUrl);
          resolve(out);
        } catch (_) {
          URL.revokeObjectURL(objUrl);
          fileToDataUrl(file).then(resolve);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        fileToDataUrl(file).then(resolve);
      };
      img.src = objUrl;
    });
  }

  async function importCoverImageFile(file) {
    if (!file) return;
    if (
      !/\.(?:png|jpe?g|webp|gif|avif|mp4|webm)$/i.test(file.name) &&
      !/^(?:image|video)\//i.test(file.type || '')
    ) {
      toast('표지 파일(.png, .jpg, .webp, .gif, .mp4, .webm)을 선택해 주세요!', 'warn');
      return;
    }
    const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
    const isAnim = await isAnimatedImageFile(file);
    d.coverUrl = isAnim ? await fileToDataUrl(file) : await compressImageToDataUrl(file, 960, 0.86);
    renderBuilderView();
    toast(isAnim ? '움직이는 표지 썸네일을 원본 프레임 그대로 등록했어요!' : '표지 이미지를 등록했어요!');
  }

  // 크랙 작품 TXT/MD 세트(main·start·keyword·shortcut·event·플레이가이드·추천답변·댓글세트) + 움직이는 표지 원클릭 자동 채우기
  async function importStoryPromptFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
    let loadedSections = [];
    let pendingGuides = null;
    let pendingRecs = null;
    let mediaAdded = 0;

    for (const file of files) {
      const fn = file.name || '';
      if (/\.png$/i.test(fn)) {
        const cardJson = await P.extractPngCardJson(file).catch(() => null);
        if (cardJson) {
          const coverData = await compressImageToDataUrl(file, 960, 0.86);
          const conv = P.convertCharacterCardToStory(cardJson, coverData);
          if (conv) {
            Object.assign(d, {
              title: conv.title || d.title,
              summary: conv.summary || d.summary,
              description: conv.description || d.description,
              tags: conv.tags?.length ? conv.tags : d.tags,
              coverUrl: conv.coverUrl || d.coverUrl,
              mainPrompt: conv.mainPrompt || d.mainPrompt,
              postHistoryPrompt: conv.postHistoryPrompt || d.postHistoryPrompt,
              startingSets: conv.startingSets?.length ? conv.startingSets : d.startingSets,
              keywordBook: conv.keywordBook?.length ? conv.keywordBook : d.keywordBook,
            });
            loadedSections.push('캐릭터 카드');
            continue;
          }
        }
      }

      if (/\.(?:png|jpe?g|webp|gif|avif|mp4|webm)$/i.test(fn) || /^(?:image|video)\//i.test(file.type || '')) {
        if (/썸네일|표지|cover|thumb/i.test(fn) || (files.length === 1 && !d.coverUrl)) {
          const isAnim = await isAnimatedImageFile(file);
          d.coverUrl = isAnim ? await fileToDataUrl(file) : await compressImageToDataUrl(file, 960, 0.86);
          loadedSections.push(isAnim ? '움직이는 표지' : '표지');
        } else if (!/^video\//i.test(file.type || '') && !/\.(?:mp4|webm)$/i.test(fn)) {
          d.mediaMap = d.mediaMap || {};
          const dataUrl = await compressImageToDataUrl(file, 1280, 0.85);
          const key = P.imageFilenameToMediaKey(fn) || fn.replace(/\.[^.]+$/, '').trim();
          if (key) {
            d.mediaMap[key] = dataUrl;
            mediaAdded++;
          }
        }
        continue;
      }

      if (!/\.(?:txt|md|json)$/i.test(fn)) continue;
      const text = await file.text().catch(() => '');
      if (!text.trim()) continue;

      if (/\.json$/i.test(fn)) {
        try {
          const j = JSON.parse(text);
          const conv = P.convertCharacterCardToStory(j, d.coverUrl);
          if (conv) {
            if (!d.title && conv.title) d.title = conv.title;
            if (conv.mainPrompt) d.mainPrompt = conv.mainPrompt;
            if (conv.startingSets?.length) d.startingSets = conv.startingSets;
            if (conv.keywordBook?.length) d.keywordBook = conv.keywordBook;
            loadedSections.push('JSON 카드');
            continue;
          }
        } catch (_) {}
      }

      const cls = P.classifyFilename(fn);
      if (cls.kind === 'ignore') continue;
      if (!d.title && cls.storyTitle) d.title = cls.storyTitle;

      const applyKind = (kind, bodyText) => {
        if (kind === 'main') {
          d.mainPrompt = P.clean(bodyText);
          loadedSections.push('스토리 설정');
        } else if (kind === 'start') {
          const res = P.parseStartDetailed(bodyText);
          if (res.items?.length) {
            d.startingSets = res.items;
            state.builderStartIdx = 0;
            loadedSections.push(`시작 설정 ${res.items.length}개`);
          }
        } else if (kind === 'keyword') {
          const kws = P.parseNumbered(bodyText, true);
          if (kws.length) {
            d.keywordBook = kws;
            loadedSections.push(`키워드북 ${kws.length}개`);
          }
        } else if (kind === 'shortcut') {
          const scs = P.parseShortcuts(bodyText);
          if (scs.length) {
            d.shortcuts = scs;
            loadedSections.push(`단축어 ${scs.length}개`);
          }
        } else if (kind === 'event') {
          const evs = P.parseEvents(bodyText);
          if (evs.length) {
            d.events = evs;
            loadedSections.push(`이벤트 ${evs.length}개`);
          }
        } else if (kind === 'guide') {
          pendingGuides = P.parseGuideDetailed(bodyText).items;
        } else if (kind === 'recs') {
          pendingRecs = P.parseRecsDetailed(bodyText).items;
        } else if (kind === 'comments') {
          const lines = bodyText.replace(/\r\n?/g, '\n').split('\n');
          const startIdx = lines.findIndex((l) => /INTRO\s*[-–—]\s*작품\s*소개/i.test(l));
          const bodyLines = [];
          for (let i = startIdx >= 0 ? startIdx + 1 : 0; i < lines.length; i++) {
            const line = lines[i];
            if (/^—○———○/.test(line.trim())) break;
            if (/^\(대댓\d+\)/.test(line.trim())) {
              if (bodyLines.length > 3) break;
              continue;
            }
            bodyLines.push(line);
          }
          const cleaned = bodyLines.join('\n').replace(/^안녕하세요![^\n]*\n+/m, '').trim();
          if (cleaned) {
            d.description = cleaned.slice(0, 2600);
            const firstPara = cleaned.split('\n').map((x) => x.trim()).find((x) => x && !x.startsWith('[') && !x.startsWith('#'));
            if (firstPara && !d.summary) d.summary = firstPara.replace(/^·\s*/, '').slice(0, 125);
            loadedSections.push('작품 소개');
          }
        }
      };

      if (cls.kind) {
        applyKind(cls.kind, text);
      } else {
        const comb = P.splitCombined(text);
        if (comb.marked) {
          for (const [k, v] of Object.entries(comb.sections)) applyKind(k, v);
        } else if (/프\s*롤\s*로\s*그|시\s*작\s*상\s*황/.test(text)) {
          applyKind('start', text);
        } else {
          applyKind('main', text);
        }
      }
    }

    if (pendingGuides?.length && d.startingSets?.length) {
      const aligned = P.alignExtras(d.startingSets.map((s) => s.name), pendingGuides);
      aligned.forEach((g, idx) => {
        if (g?.body) d.startingSets[idx].playGuide = g.body;
      });
      loadedSections.push('플레이 가이드');
    }
    if (pendingRecs?.length && d.startingSets?.length) {
      const aligned = P.alignExtras(d.startingSets.map((s) => s.name), pendingRecs);
      aligned.forEach((r, idx) => {
        if (r?.items?.length) d.startingSets[idx].recommendations = r.items;
      });
      loadedSections.push('추천답변');
    }
    if (mediaAdded > 0) loadedSections.push(`상황 이미지 ${mediaAdded}장`);

    renderBuilderView();
    if (loadedSections.length) {
      toast(`자동 반영 완료: ${Array.from(new Set(loadedSections)).join(' · ')}`);
    } else {
      toast('인식된 작품 파일이 없어요. 파일 이름을 확인해 주세요.', 'warn');
    }
  }

  async function importMediaImagesOnly(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
    d.mediaMap = d.mediaMap || {};
    d.mediaNotes = d.mediaNotes || {};
    let added = 0;

    for (const file of files) {
      if (!/\.(?:png|jpe?g|webp|gif|avif)$/i.test(file.name) && !/^image\//i.test(file.type || '')) continue;
      const dataUrl = await compressImageToDataUrl(file, 1280, 0.85);
      const key = P.imageFilenameToMediaKey(file.name) || file.name.replace(/\.[^.]+$/, '').trim();
      if (key) {
        d.mediaMap[key] = dataUrl;
        added++;
      }
    }

    if (!added) {
      toast('선택한 파일에서 이미지를 찾지 못했어요.', 'warn');
      return;
    }
    renderBuilderView();
    toast(`상황 이미지 ${added.toLocaleString()}장을 올렸어요! (저장하기를 누르면 구글 드라이브에 함께 저장돼요)`);
  }

  function updateBuilderCounters() {
    const d = state.builderDraft || makeEmptyStoryDraft();
    $('bCntStart').textContent = (d.startingSets || []).length;
    $('bCntKeyword').textContent = (d.keywordBook || []).length;
    $('bCntShortcut').textContent = (d.shortcuts || []).length;
    $('bCntEvent').textContent = (d.events || []).length;
    $('bCntMedia').textContent = Object.keys(d.mediaMap || {}).length;
  }

  function renderBuilderView() {
    const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
    const visNorm = S.normalizeStoryVisibilityRecord(d);
    d.visibility = visNorm.visibility;
    d.allowedUsers = visNorm.allowedUsers;
    d.isShared = visNorm.isShared;

    $('builderHeading').innerHTML = `<img src="${pxIcon('px_quill.png')}" alt="" width="18" height="18" class="px-img"><span>${
      d.id ? `스토리 수정 — ${esc(d.title || '제목 없음')}` : '새 스토리 올리기'
    }</span>`;
    $('btnBuilderDelete').hidden = !d.id;
    updateBuilderCounters();

    document.querySelectorAll('#builderTabs [data-btab]').forEach((b) => {
      b.classList.toggle('on', b.dataset.btab === state.builderTab);
    });

    const pane = $('builderPane');
    const tab = state.builderTab;

    if (tab === 'meta') {
      const personTargets = getOtherPersonChipTargets();
      const isTargetPicked = (t) => d.visibility === 'custom' && (d.allowedUsers || []).includes(t.key);
      const pickedTargets = personTargets.filter(isTargetPicked);

      const visSummary = !personTargets.length
        ? '아직 가입한 다른 멤버가 없어요 — 새 멤버가 가입하면 여기에 별명 칩이 생기며, 켜 준 사람에게만 공개돼요!'
        : pickedTargets.length === 0
        ? '현재 켜 둔 사람이 없어요 — 이 스토리는 내 서재에만 비공개로 보여요.'
        : `켜 둔 사람(${pickedTargets.map((t) => t.label).join(', ')})에게만 보이며, 꺼 둔 사람이나 나중에 새로 가입하는 계정에는 보이지 않아요.`;

      const previewCoverUrl = resolveStoryCoverUrl(d);
      pane.innerHTML = `
        <div class="drop-banner" id="builderPromptDropZone" style="padding:12px 15px;margin-bottom:4px">
          <div style="flex:1;min-width:210px">
            <strong style="font-size:13.5px">크랙 작품 파일 원클릭 자동 채우기</strong>
            <div class="sub small" style="margin-top:2px">
              <code>main · start · keyword · shortcut · 플레이가이드 · 추천답변 · 댓글세트(.txt/.md)</code>와 움직이는 <code>썸네일(.gif/.webp/.mp4)</code>을 한꺼번에 끌어다 놓으면 모든 탭이 자동으로 채워져요.
            </div>
          </div>
          <div>
            <button type="button" class="btn sm soft" id="btnPickPromptBatch">파일 일괄 불러오기</button>
            <input type="file" id="inpPickPromptBatch" multiple accept=".txt,.md,.json,.png,.jpg,.jpeg,.webp,.gif,.avif,.mp4,.webm" hidden>
          </div>
        </div>

        <div class="sub-card">
          <div class="field-block">
            <div class="field-head"><span>스토리 제목</span></div>
            <input class="inp" id="bInpTitle" value="${esc(d.title)}" placeholder="예: 나의 정중한 매수인">
          </div>

          <div class="field-block" id="storyVisibilityChipsWrap">
            <div class="field-head">
              <span>함께 볼 사람 고르기 (별명·아이디별 클릭 — 나중에 추가된 계정엔 기본 비공개)</span>
              ${
                personTargets.length > 1
                  ? `<div style="display:flex;gap:4px">
                      <button type="button" class="btn sm soft" id="btnVisPickAllCur">현재 멤버 모두 켜기</button>
                      <button type="button" class="btn sm" id="btnVisPickNone">모두 끄기</button>
                    </div>`
                  : ''
              }
            </div>
            ${
              personTargets.length
                ? `<div class="vis-chip-bar">
                    ${personTargets
                      .map((t) => {
                        const isPicked = isTargetPicked(t);
                        return `
                          <button type="button" class="vis-chip ${isPicked ? 'on' : ''}" data-vis-person="${esc(t.key)}" title="${esc(
                            t.subLabel
                          )}">
                            <img src="./icons/theme/${t.theme}_01.png" alt="">
                            <span>${isPicked ? '✓ ' : ''}${esc(t.label)}</span>
                          </button>`;
                      })
                      .join('')}
                  </div>`
                : ''
            }
            <div class="sub small">${esc(visSummary)}</div>
          </div>

          <div class="field-block">
            <div class="field-head"><span>한 줄 소개</span></div>
            <input class="inp" id="bInpSummary" value="${esc(d.summary)}" placeholder="포스터 카드에 보일 짧은 소개">
          </div>
          <div class="field-block">
            <div class="field-head"><span>태그 (쉼표로 구분)</span></div>
            <input class="inp" id="bInpTags" value="${esc((d.tags || []).join(', '))}" placeholder="로맨스, 고전, 판타지">
          </div>
          <div class="field-block">
            <div class="field-head"><span>상세 소개</span></div>
            <textarea class="inp" id="bInpDesc" rows="4" placeholder="스토리 정보 창에 보여 줄 작품 소개">${esc(d.description)}</textarea>
          </div>
          <div class="field-block" id="coverDropArea">
            <div class="field-head"><span>표지 썸네일 (움직이는 GIF · 애니메이션 WebP · MP4 · 일반 이미지 모두 지원)</span></div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button type="button" class="btn sm soft" id="btnBrowseCoverFile">내 기기에서 표지 찾아보기</button>
              <input type="file" id="inpCoverFile" accept="image/*,video/mp4,video/webm,.png,.jpg,.jpeg,.webp,.gif,.avif,.mp4,.webm" hidden>
              <input class="inp" id="bInpCover" value="${esc(/^data:/i.test(d.coverUrl || '') ? '' : d.coverUrl || '')}" placeholder="또는 이미지/움짤 웹 주소(URL) 붙여넣기" style="flex:1;min-width:210px">
              ${d.coverUrl ? `<button type="button" class="btn sm danger" id="btnClearCoverImg">표지 지우기</button>` : ''}
            </div>
            ${
              previewCoverUrl
                ? `<div style="display:flex;align-items:center;gap:10px;margin-top:6px">
                    <div style="width:68px;height:102px;position:relative;overflow:hidden;border:2px solid var(--win-border);flex:none">
                      ${renderCoverMediaHtml(previewCoverUrl, d.title || '표지 미리보기')}
                    </div>
                    <span class="sub small">현재 등록된 표지 미리보기 (움직이는 표지도 그대로 재생됩니다)</span>
                  </div>`
                : ''
            }
          </div>
        </div>`;

      $('btnPickPromptBatch')?.addEventListener('click', () => $('inpPickPromptBatch')?.click());
      $('inpPickPromptBatch')?.addEventListener('change', (e) => {
        const fs = e.target.files;
        if (fs?.length) importStoryPromptFiles(fs);
        e.target.value = '';
      });
      const pdz = $('builderPromptDropZone');
      pdz?.addEventListener('dragover', (e) => { e.preventDefault(); pdz.classList.add('dragover'); });
      pdz?.addEventListener('dragleave', () => pdz.classList.remove('dragover'));
      pdz?.addEventListener('drop', (e) => {
        e.preventDefault();
        pdz.classList.remove('dragover');
        if (e.dataTransfer?.files?.length) importStoryPromptFiles(e.dataTransfer.files);
      });

      $('bInpTitle').oninput = (e) => { d.title = e.target.value; };
      $('bInpTags').oninput = (e) => {
        d.tags = e.target.value.split(',').map((t) => t.trim()).filter(Boolean);
      };
      $('bInpSummary').oninput = (e) => { d.summary = e.target.value; };
      $('bInpDesc').oninput = (e) => { d.description = e.target.value; };
      $('bInpCover').oninput = (e) => { d.coverUrl = e.target.value.trim(); };
      $('btnBrowseCoverFile')?.addEventListener('click', () => $('inpCoverFile')?.click());
      $('inpCoverFile')?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) importCoverImageFile(f);
      });
      $('btnClearCoverImg')?.addEventListener('click', () => {
        d.coverUrl = '';
        renderBuilderView();
      });
      const coverBox = $('coverDropArea');
      coverBox?.addEventListener('dragover', (e) => { e.preventDefault(); });
      coverBox?.addEventListener('drop', (e) => {
        e.preventDefault();
        const f = e.dataTransfer?.files?.[0];
        if (f) importCoverImageFile(f);
      });

      $('btnVisPickAllCur')?.addEventListener('click', () => {
        d.allowedUsers = personTargets.map((t) => t.key);
        d.visibility = d.allowedUsers.length ? 'custom' : 'private';
        d.isShared = d.allowedUsers.length > 0;
        renderBuilderView();
      });
      $('btnVisPickNone')?.addEventListener('click', () => {
        d.allowedUsers = [];
        d.visibility = 'private';
        d.isShared = false;
        renderBuilderView();
      });

      pane.querySelectorAll('[data-vis-person]').forEach((btn) => {
        btn.onclick = () => {
          const targetKey = btn.dataset.visPerson;
          const activeKeys = new Set(pickedTargets.map((t) => t.key));
          if (activeKeys.has(targetKey)) activeKeys.delete(targetKey);
          else activeKeys.add(targetKey);

          if (activeKeys.size === 0) {
            d.visibility = 'private';
            d.allowedUsers = [];
            d.isShared = false;
          } else {
            d.visibility = 'custom';
            d.allowedUsers = [...activeKeys];
            d.isShared = true;
          }
          renderBuilderView();
        };
      });
      return;
    }

    if (tab === 'main') {
      pane.innerHTML = `
        <div class="sub-card">
          <div class="field-block">
            <div class="field-head">
              <span>스토리 설정 (세계관 · 등장인물 · 진행 규칙)</span>
              <span class="char-counter" id="bMainLen">${(d.mainPrompt || '').length.toLocaleString()}자 (글자수 제한 없음 · 크랙 기준 7,000자)</span>
            </div>
            <textarea class="inp" id="bInpMain" rows="20" placeholder="크랙 스토리 설정(main.txt) 원문을 그대로 넣거나, 세계관과 등장인물 설정을 적어 주세요. (유저 사칭 방지 등 기본 규칙은 앱이 자동으로 챙겨 줍니다!)">${esc(d.mainPrompt)}</textarea>
          </div>
          <details>
            <summary class="small sub" style="cursor:pointer;font-weight:650">고급: 매 턴 끝에 덧붙일 작품 전용 출력 규칙 (선택)</summary>
            <textarea class="inp" id="bInpPostHist" rows="3" style="margin-top:8px" placeholder="비워 두셔도 됩니다.">${esc(d.postHistoryPrompt || '')}</textarea>
          </details>
        </div>`;
      $('bInpMain').oninput = (e) => {
        d.mainPrompt = e.target.value;
        $('bMainLen').textContent = `${d.mainPrompt.length.toLocaleString()}자 (글자수 제한 없음 · 크랙 기준 7,000자)`;
      };
      $('bInpPostHist')?.addEventListener('input', (e) => { d.postHistoryPrompt = e.target.value; });
      return;
    }

    if (tab === 'start') {
      const sets = d.startingSets;
      if (state.builderStartIdx >= sets.length) state.builderStartIdx = Math.max(0, sets.length - 1);
      const cur = sets[state.builderStartIdx];

      pane.innerHTML = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          ${sets
            .map(
              (s, idx) =>
                `<button type="button" class="btn sm ${idx === state.builderStartIdx ? 'primary' : ''}" data-bstart="${idx}">${esc(
                  s.name || `시작 ${idx + 1}`
                )}</button>`
            )
            .join('')}
          <button type="button" class="btn sm soft" id="btnAddStartSet">+ 시작 설정 추가</button>
          ${sets.length > 1 ? `<button type="button" class="btn sm danger" id="btnDelStartSet">현재 시작 설정 삭제</button>` : ''}
        </div>
        <div class="sub-card">
          <div class="field-block">
            <div class="field-head"><span>시작 설정 이름</span></div>
            <input class="inp" id="bStartName" value="${esc(cur.name)}">
          </div>
          <div class="field-block">
            <div class="field-head">
              <span>프롤로그 (첫 장면)</span>
              <span class="char-counter" id="bProlLen">${(cur.prologue || '').length.toLocaleString()}자</span>
            </div>
            <textarea class="inp" id="bStartProl" rows="12">${esc(cur.prologue)}</textarea>
          </div>
          <div class="field-block">
            <div class="field-head">
              <span>시작 상황 (AI에게만 전달되는 첫 배경 설정)</span>
              <span class="char-counter" id="bSitLen">${(cur.situation || '').length.toLocaleString()}자</span>
            </div>
            <textarea class="inp" id="bStartSit" rows="5">${esc(cur.situation)}</textarea>
          </div>
          <div class="field-block">
            <div class="field-head">
              <span>플레이 가이드 (유저에게 안내할 팁 · 선택)</span>
              <span class="char-counter" id="bGuideLen">${(cur.playGuide || '').length.toLocaleString()}자</span>
            </div>
            <textarea class="inp" id="bStartGuide" rows="3" placeholder="우측 채팅방 설정 › 플레이 가이드에서 확인할 안내 문구">${esc(
              cur.playGuide || ''
            )}</textarea>
          </div>
          <div class="field-block" style="gap:6px">
            <div class="field-head">
              <span>시작 추천답변 (최대 3개 · 첫 턴 입력창 위에 칩으로 표시)</span>
            </div>
            ${[0, 1, 2]
              .map(
                (rIdx) =>
                  `<textarea class="inp" data-bstart-rec="${rIdx}" rows="2" placeholder="추천답변 ${
                    rIdx + 1
                  } (예: *우산을 접으며 다가간다.* &quot;기다렸어?&quot;)">${esc((cur.recommendations || [])[rIdx] || '')}</textarea>`
              )
              .join('')}
          </div>
        </div>`;

      pane.querySelectorAll('[data-bstart]').forEach((b) => {
        b.onclick = () => {
          state.builderStartIdx = Number(b.dataset.bstart);
          renderBuilderView();
        };
      });
      $('btnAddStartSet').onclick = () => {
        sets.push({ name: `설정 ${sets.length + 1}`, prologue: '', situation: '', playGuide: '', recommendations: [] });
        state.builderStartIdx = sets.length - 1;
        renderBuilderView();
      };
      $('btnDelStartSet')?.addEventListener('click', () => {
        sets.splice(state.builderStartIdx, 1);
        state.builderStartIdx = 0;
        renderBuilderView();
      });
      $('bStartName').oninput = (e) => { cur.name = e.target.value; };
      $('bStartProl').oninput = (e) => {
        cur.prologue = e.target.value;
        $('bProlLen').textContent = `${cur.prologue.length.toLocaleString()}자`;
      };
      $('bStartSit').oninput = (e) => {
        cur.situation = e.target.value;
        $('bSitLen').textContent = `${cur.situation.length.toLocaleString()}자`;
      };
      $('bStartGuide').oninput = (e) => {
        cur.playGuide = e.target.value;
        $('bGuideLen').textContent = `${cur.playGuide.length.toLocaleString()}자`;
      };
      const syncStartRecs = () => {
        cur.recommendations = [0, 1, 2]
          .map((i) => (pane.querySelector(`[data-bstart-rec="${i}"]`)?.value || '').trim())
          .filter(Boolean);
      };
      pane.querySelectorAll('[data-bstart-rec]').forEach((ta) => {
        ta.oninput = syncStartRecs;
      });
      return;
    }

    if (tab === 'keyword') {
      pane.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="sub small">대화에 특정 단어가 나오면 그때만 AI에게 추가 설정을 알려 주는 사전이에요.</span>
          <button type="button" class="btn sm soft" id="btnAddKw">+ 키워드 추가</button>
        </div>
        ${(d.keywordBook || [])
          .map(
            (kw, idx) => `
          <div class="sub-card">
            <div style="display:flex;gap:8px;align-items:center">
              <input class="inp" data-kw-title="${idx}" value="${esc(kw.title)}" placeholder="항목 이름" style="max-width:220px">
              <input class="inp" data-kw-words="${idx}" value="${esc((kw.keywords || []).join(', '))}" placeholder="반응할 단어들 (쉼표로 구분)">
              <button type="button" class="btn sm danger" data-kw-del="${idx}">삭제</button>
            </div>
            <textarea class="inp" data-kw-body="${idx}" rows="3" placeholder="설명 내용">${esc(kw.body)}</textarea>
          </div>`
          )
          .join('')}`;

      $('btnAddKw').onclick = () => {
        d.keywordBook.push({ title: `항목 ${d.keywordBook.length + 1}`, keywords: [], body: '', enabled: true });
        renderBuilderView();
      };
      pane.querySelectorAll('[data-kw-title]').forEach((el) => {
        el.oninput = () => { d.keywordBook[Number(el.dataset.kwTitle)].title = el.value; };
      });
      pane.querySelectorAll('[data-kw-words]').forEach((el) => {
        el.oninput = () => {
          d.keywordBook[Number(el.dataset.kwWords)].keywords = el.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
        };
      });
      pane.querySelectorAll('[data-kw-body]').forEach((el) => {
        el.oninput = () => { d.keywordBook[Number(el.dataset.kwBody)].body = el.value; };
      });
      pane.querySelectorAll('[data-kw-del]').forEach((el) => {
        el.onclick = () => {
          d.keywordBook.splice(Number(el.dataset.kwDel), 1);
          renderBuilderView();
        };
      });
      return;
    }

    if (tab === 'shortcut') {
      pane.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="sub small">대화창에서 <code>/이름</code>으로 간편하게 실행할 특수 명령이에요 (예: /일기, /상태창).</span>
          <button type="button" class="btn sm soft" id="btnAddSc">+ 단축어 추가</button>
        </div>
        ${(d.shortcuts || [])
          .map(
            (sc, idx) => `
          <div class="sub-card">
            <div style="display:flex;gap:8px;align-items:center">
              <input class="inp" data-sc-name="${idx}" value="${esc(sc.name)}" placeholder="단축어 이름 (예: 일기)" style="max-width:160px">
              <input class="inp" data-sc-desc="${idx}" value="${esc(sc.description)}" placeholder="한 줄 설명">
              <button type="button" class="btn sm danger" data-sc-del="${idx}">삭제</button>
            </div>
            <textarea class="inp" data-sc-body="${idx}" rows="4" placeholder="단축어를 눌렀을 때 AI에게 보낼 요청">${esc(sc.body)}</textarea>
          </div>`
          )
          .join('')}`;

      $('btnAddSc').onclick = () => {
        d.shortcuts.push({ name: '', description: '', body: '' });
        renderBuilderView();
      };
      pane.querySelectorAll('[data-sc-name]').forEach((el) => {
        el.oninput = () => { d.shortcuts[Number(el.dataset.scName)].name = el.value.replace(/^\//, '').trim(); };
      });
      pane.querySelectorAll('[data-sc-desc]').forEach((el) => {
        el.oninput = () => { d.shortcuts[Number(el.dataset.scDesc)].description = el.value; };
      });
      pane.querySelectorAll('[data-sc-body]').forEach((el) => {
        el.oninput = () => { d.shortcuts[Number(el.dataset.scBody)].body = el.value; };
      });
      pane.querySelectorAll('[data-sc-del]').forEach((el) => {
        el.onclick = () => {
          d.shortcuts.splice(Number(el.dataset.scDel), 1);
          renderBuilderView();
        };
      });
      return;
    }

    if (tab === 'event') {
      pane.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="sub small">크랙 이벤트와 동일하게 조건과 연출을 등록할 수 있어요.</span>
          <button type="button" class="btn sm soft" id="btnAddEv">+ 이벤트 추가</button>
        </div>
        ${(d.events || [])
          .map(
            (ev, idx) => `
          <div class="sub-card">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <input class="inp" data-ev-name="${idx}" value="${esc(ev.name)}" placeholder="이벤트 이름" style="max-width:200px">
              <input class="inp" data-ev-parents="${idx}" value="${esc((ev.parents || []).join(', '))}" placeholder="선행 연결 (선택)" style="flex:1">
              <label class="small" style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-ev-hid="${idx}" ${ev.hidden ? 'checked' : ''}>가려짐</label>
              <label class="small" style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-ev-re="${idx}" ${ev.reenter ? 'checked' : ''}>반복 가능</label>
              <button type="button" class="btn sm danger" data-ev-del="${idx}">삭제</button>
            </div>
            <input class="inp" data-ev-hint="${idx}" value="${esc(ev.hint)}" placeholder="힌트">
            <input class="inp" data-ev-cond="${idx}" value="${esc(ev.condition)}" placeholder="발생 조건">
            <textarea class="inp" data-ev-scene="${idx}" rows="2" placeholder="연출 설명">${esc(ev.scene)}</textarea>
            <textarea class="inp" data-ev-prompt="${idx}" rows="2" placeholder="이벤트 프롬프트">${esc(ev.prompt)}</textarea>
          </div>`
          )
          .join('')}`;

      $('btnAddEv').onclick = () => {
        d.events.push({ name: '', hidden: false, reenter: false, parents: [], hint: '', condition: '', scene: '', prompt: '' });
        renderBuilderView();
      };
      pane.querySelectorAll('[data-ev-name]').forEach((el) => { el.oninput = () => { d.events[Number(el.dataset.evName)].name = el.value; }; });
      pane.querySelectorAll('[data-ev-parents]').forEach((el) => {
        el.oninput = () => { d.events[Number(el.dataset.evParents)].parents = el.value.split(',').map((s) => s.trim()).filter(Boolean); };
      });
      pane.querySelectorAll('[data-ev-hid]').forEach((el) => { el.onchange = () => { d.events[Number(el.dataset.evHid)].hidden = el.checked; }; });
      pane.querySelectorAll('[data-ev-re]').forEach((el) => { el.onchange = () => { d.events[Number(el.dataset.evRe)].reenter = el.checked; }; });
      pane.querySelectorAll('[data-ev-hint]').forEach((el) => { el.oninput = () => { d.events[Number(el.dataset.evHint)].hint = el.value; }; });
      pane.querySelectorAll('[data-ev-cond]').forEach((el) => { el.oninput = () => { d.events[Number(el.dataset.evCond)].condition = el.value; }; });
      pane.querySelectorAll('[data-ev-scene]').forEach((el) => { el.oninput = () => { d.events[Number(el.dataset.evScene)].scene = el.value; }; });
      pane.querySelectorAll('[data-ev-prompt]').forEach((el) => { el.oninput = () => { d.events[Number(el.dataset.evPrompt)].prompt = el.value; }; });
      pane.querySelectorAll('[data-ev-del]').forEach((el) => {
        el.onclick = () => { d.events.splice(Number(el.dataset.evDel), 1); renderBuilderView(); };
      });
      return;
    }

    if (tab === 'media') {
      d.mediaNotes = d.mediaNotes || {};
      const entries = Object.entries(d.mediaMap || {});
      pane.innerHTML = `
        <div class="drop-banner" id="mediaUploadDropZone" style="flex-direction:column;align-items:center;text-align:center;padding:24px 18px;gap:12px">
          <img src="${pxIcon('px_palette.png')}" alt="" width="40" height="40" class="px-img">
          <div>
            <div style="font-family:var(--font-pixel);font-size:15px;margin-bottom:5px">상황 이미지 업로드 (구글 드라이브 자동 저장)</div>
            <div class="sub small" style="line-height:1.58">
              이미지를 올리고 <b>[저장하기]</b>를 누르면 내 구글 드라이브에 작품과 함께 저장되고, 대화 중 분위기에 맞는 순간 <b>AI가 알아서 그림을 띄워 줘요!</b><br>
              파일 이름을 <code>인물_상황.png</code>(예: <code>백야_기쁨.png</code>)로 올리거나, 올린 뒤 아래 칸에서 이름과 상황 설명을 적어 주세요.
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%">
            <button type="button" class="btn primary big" id="btnPickMediaImgs">내 기기에서 이미지 찾아보기</button>
            <input type="file" id="inpPickMediaImgs" multiple accept="image/*,.png,.jpg,.jpeg,.webp,.gif,.avif" hidden>
          </div>
        </div>

        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <strong>올라온 상황 이미지 (${entries.length}장)</strong>
              <div class="sub small">${
                entries.length
                  ? '폰 사진첩(IMG_1234 등)에서 올렸다면 아래 이름 칸을 "인물_기쁨"처럼 고쳐 주면 AI가 더 정확히 불러와요!'
                  : '아직 등록된 상황 이미지가 없어요. 위 [내 기기에서 이미지 찾아보기] 버튼으로 올려 보세요!'
              }</div>
            </div>
            <div style="display:flex;gap:6px">
              ${entries.length ? `<button type="button" class="btn sm danger" id="btnClearMedia">전체 비우기</button>` : ''}
            </div>
          </div>
          ${
            entries.length
              ? `<div class="media-grid">
                  ${entries
                    .slice(0, 120)
                    .map(
                      ([k, url], mIdx) => `
                    <div class="media-tile" style="padding:8px;gap:6px;display:flex;flex-direction:column">
                      <img src="${esc(url)}" alt="${esc(k)}" loading="lazy">
                      <input class="inp" data-media-ren="${mIdx}" data-old-key="${esc(k)}" value="${esc(k.replace(/::/g, '_'))}" placeholder="이름 (예: 백야_기쁨)" style="padding:4px 7px;font-size:12px">
                      <input class="inp" data-media-note="${mIdx}" data-note-key="${esc(k)}" value="${esc(d.mediaNotes[k] || '')}" placeholder="언제 띄울지 설명 (선택)" style="padding:4px 7px;font-size:12px">
                      <button type="button" class="btn sm danger" data-del-media="${esc(k)}" style="width:100%">삭제</button>
                    </div>`
                    )
                    .join('')}
                </div>`
              : ''
          }
          ${entries.length > 120 ? `<div class="sub small">외 ${entries.length - 120}장 더 등록되어 있어요.</div>` : ''}

          <details style="margin-top:4px">
            <summary class="small sub" style="cursor:pointer;font-weight:650">고급: 웹에 올려 둔 이미지 폴더 주소(URL)로 연결하기 (선택)</summary>
            <div class="field-block" style="margin-top:8px">
              <input class="inp" id="bInpImgBase" value="${esc(d.imageBaseUrl || '')}" placeholder="예: https://raw.githubusercontent.com/계정/레포/main/images">
            </div>
          </details>
        </div>`;

      $('btnPickMediaImgs')?.addEventListener('click', () => $('inpPickMediaImgs')?.click());
      $('inpPickMediaImgs')?.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files?.length) importMediaImagesOnly(files);
        e.target.value = '';
      });
      const mdz = $('mediaUploadDropZone');
      mdz?.addEventListener('dragover', (e) => { e.preventDefault(); mdz.classList.add('dragover'); });
      mdz?.addEventListener('dragleave', () => mdz.classList.remove('dragover'));
      mdz?.addEventListener('drop', (e) => {
        e.preventDefault();
        mdz.classList.remove('dragover');
        if (e.dataTransfer?.files?.length) importMediaImagesOnly(e.dataTransfer.files);
      });
      $('bInpImgBase')?.addEventListener('input', (e) => { d.imageBaseUrl = e.target.value.trim(); });

      pane.querySelectorAll('[data-media-note]').forEach((inp) => {
        inp.oninput = () => {
          const nk = inp.dataset.noteKey;
          if (inp.value.trim()) d.mediaNotes[nk] = inp.value.trim();
          else delete d.mediaNotes[nk];
        };
      });
      pane.querySelectorAll('[data-media-ren]').forEach((inp) => {
        inp.onchange = () => {
          const oldK = inp.dataset.oldKey;
          const nextRaw = inp.value.trim();
          if (!nextRaw) {
            inp.value = oldK.replace(/::/g, '_');
            return;
          }
          const nextK = P.imageFilenameToMediaKey(nextRaw + '.png') || nextRaw;
          if (nextK === oldK) return;
          d.mediaMap[nextK] = d.mediaMap[oldK];
          delete d.mediaMap[oldK];
          if (d.mediaNotes[oldK]) {
            d.mediaNotes[nextK] = d.mediaNotes[oldK];
            delete d.mediaNotes[oldK];
          }
          renderBuilderView();
        };
      });

      $('btnClearMedia')?.addEventListener('click', () => {
        if (!confirm('등록된 상황 이미지를 모두 비울까요?')) return;
        d.mediaMap = {};
        d.mediaNotes = {};
        renderBuilderView();
      });
      pane.querySelectorAll('[data-del-media]').forEach((b) => {
        b.onclick = () => {
          delete d.mediaMap[b.dataset.delMedia];
          delete d.mediaNotes[b.dataset.delMedia];
          renderBuilderView();
        };
      });
    }
  }

  // ==================== 4. 내 대화 프로필 관리 (크랙형 원클릭 기본 선택 카드 + 깔끔한 모달 편집) ====================
  function renderPersonasView() {
    const wrap = $('personaListWrap');
    if (!wrap) return;
    const q = String(state.personaQuery || '').trim().toLowerCase();
    const filtered = state.personas.filter((p) => {
      if (!q) return true;
      return `${p.name || ''} ${p.gender || ''} ${p.profile || ''}`.toLowerCase().includes(q);
    });

    wrap.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div class="search-box" style="max-width:320px;flex:1">
          <input type="search" id="inpPersonaViewSearch" value="${esc(state.personaQuery || '')}" placeholder="이름 · 성별 · 설정으로 프로필 검색…">
        </div>
        <span class="sub small">카드를 클릭하면 기본 프로필로 바로 지정되며, <b>[수정]</b>에서 세부 설정과 사진을 바꿀 수 있어요.</span>
      </div>

      ${
        !filtered.length
          ? `<div class="sub-card" style="padding:24px;text-align:center"><span class="sub small">일치하는 대화 프로필이 없습니다.</span></div>`
          : `<div class="home-persona-grid">
              ${filtered
                .map((p) => {
                  const bioText = [p.gender || '', String(p.profile || '').trim()].filter(Boolean).join(' · ');
                  return `
                    <div class="home-persona-card ${p.isDefault ? 'is-default' : ''}" data-pview-pick="${esc(p.id)}">
                      <div class="cr-persona-avatar" style="width:46px;height:46px;font-size:16px">
                        ${
                          p.avatarUrl
                            ? `<img src="${esc(p.avatarUrl)}" alt="${esc(p.name)}">`
                            : `<span>${esc((p.name || '나')[0])}</span>`
                        }
                      </div>
                      <div style="flex:1;min-width:0">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                          <strong style="font-size:14.5px">${esc(p.name || '유저')}</strong>
                          ${p.gender ? `<span class="tag" style="font-size:10.5px;padding:1px 7px">${esc(p.gender)}</span>` : ''}
                          ${p.isDefault ? `<span class="tag blue" style="font-size:10.5px;padding:1px 8px">기본 사용 중</span>` : ''}
                        </div>
                        <div class="cr-persona-bio" style="margin-top:4px">${esc(bioText || '등록된 세부 프로필 정보가 없습니다.')}</div>
                      </div>
                      <div style="display:flex;gap:5px;align-items:center;flex:none">
                        <button type="button" class="btn sm soft" data-pview-edit="${esc(p.id)}">수정</button>
                        ${
                          state.personas.length > 1
                            ? `<button type="button" class="tbtn icon" data-pview-del="${esc(p.id)}" title="삭제">✕</button>`
                            : ''
                        }
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
      }`;

    const sInp = $('inpPersonaViewSearch');
    sInp?.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      state.personaQuery = e.target.value;
      renderPersonasView();
      const next = $('inpPersonaViewSearch');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch (_) {}
      }
    });

    wrap.querySelectorAll('[data-pview-pick]').forEach((card) => {
      card.onclick = async (e) => {
        if (e.target.closest('[data-pview-edit],[data-pview-del]')) return;
        const pid = card.dataset.pviewPick;
        const target = state.personas.find((x) => x.id === pid);
        if (!target) return;
        for (const other of state.personas) {
          const nextDef = other.id === pid;
          if (Boolean(other.isDefault) !== nextDef) {
            other.isDefault = nextDef;
            await S.savePersona(other);
          }
        }
        state.personas = await S.listPersonasForCurrentUser();
        renderPersonasView();
        toast(`기본 대화 프로필: ${target.name}`);
      };
    });

    wrap.querySelectorAll('[data-pview-edit]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        openCrackPersonaModal(null, null, btn.dataset.pviewEdit);
      };
    });

    wrap.querySelectorAll('[data-pview-del]').forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const target = state.personas.find((x) => x.id === btn.dataset.pviewDel);
        if (!target) return;
        if (!confirm(`「${target.name}」 프로필을 삭제할까요?`)) return;
        await S.deletePersona(target.id);
        state.personas = await S.listPersonasForCurrentUser();
        if (!state.personas.some((x) => x.isDefault) && state.personas[0]) {
          state.personas[0].isDefault = true;
          await S.savePersona(state.personas[0]);
          state.personas = await S.listPersonasForCurrentUser();
        }
        renderPersonasView();
        toast('프로필을 삭제했어요.');
      };
    });
  }

  // ==================== 5. 대화방 렌더링 (깔끔한 3버튼 + ⋯ 더보기) ====================
  function getCurrentChatContext() {
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (!room) return null;
    const story = state.stories.find((s) => s.id === room.storyId) || makeEmptyStoryDraft();
    const persona =
      state.personas.find((p) => p.id === room.personaId) ||
      state.personas[0] ||
      { name: room.userName || '유저', gender: '', profile: '' };
    const startSet =
      (story.startingSets || [])[room.startSetIndex || 0] ||
      (story.startingSets || [])[0] ||
      null;
    return { room, story, persona, startSet };
  }

  function getModelAccentSpec(modelValue) {
    const raw = String(modelValue || '').toLowerCase();
    if (/gemini-4-carbon|gemini-3\.1-pro/.test(raw)) return { bg: '#7c5cff', ink: '#ffffff' };
    if (/gemini-helium|gemini-4-hydrogen/.test(raw)) return { bg: '#14b8a6', ink: '#ffffff' };
    if (/gemini/.test(raw)) return { bg: '#558cff', ink: '#ffffff' };
    if (/claude-fable/.test(raw)) return { bg: '#c0569c', ink: '#ffffff' };
    if (/claude-opus/.test(raw)) return { bg: '#d97757', ink: '#ffffff' };
    if (/claude/.test(raw)) return { bg: '#e08a5e', ink: '#ffffff' };
    if (/gpt-6\.3-astra/.test(raw)) return { bg: '#0e9f6e', ink: '#ffffff' };
    if (/openai|gpt-|o3|o4/.test(raw)) return { bg: '#10a37f', ink: '#ffffff' };
    if (/deepseek-v4-pro|deepseek-reasoner|deepseek-r1/.test(raw)) return { bg: '#4d6bfe', ink: '#ffffff' };
    if (/deepseek/.test(raw)) return { bg: '#3b82f6', ink: '#ffffff' };
    if (/qwen|qwq/.test(raw)) return { bg: '#6e56cf', ink: '#ffffff' };
    if (/groq|llama/.test(raw)) return { bg: '#f55036', ink: '#ffffff' };
    const isDark = state.prefs.chatViewMode === 'crack_dark';
    return isDark ? { bg: '#f0efe9', ink: '#141413' } : { bg: '#1a1918', ink: '#ffffff' };
  }

  function refreshModelCapsule() {
    const all = L.listSelectableModels(state.prefs, state.secrets);
    const hit = all.find((m) => m.value === state.prefs.activeModel);
    if ($('chatModelLabel')) {
      $('chatModelLabel').textContent = hit ? hit.shortName : 'AI 연결하기';
    }
    if ($('chatModelDot')) {
      $('chatModelDot').className = hit?.hasKey ? 'dot ok' : 'dot warn';
    }
    const accent = getModelAccentSpec(hit?.value || state.prefs.activeModel);
    const chatPane = $('viewChatRoom');
    if (chatPane) {
      chatPane.style.setProperty('--model-accent', accent.bg);
      chatPane.style.setProperty('--model-accent-ink', accent.ink);
    }
    const bolt = $('chatModelBolt');
    if (bolt) {
      bolt.style.color = accent.bg;
    }
  }

  function formatRecChoiceHtml(rawText) {
    const src = String(rawText || '').trim();
    if (!src) return '';
    const tokens = src.split(/(\*[^*]+\*)/g).filter(Boolean);
    return tokens
      .map((part) => {
        if (/^\*[^*]+\*$/.test(part)) {
          return `<span class="rec-nar">${esc(part)}</span>`;
        }
        const trimmed = part.replace(/^\s*\n+\s*/, ' ').trim();
        if (!trimmed) return '';
        return ` <span class="rec-dlg">${esc(trimmed)}</span>`;
      })
      .join('')
      .trim();
  }

  function buildLiveGenStatusInnerHtml(st) {
    if (!st) return '';
    const elapsedSec = Math.max(1, Math.floor((Date.now() - (st.startedAt || Date.now())) / 1000));
    let phaseTxt = '응답 준비 중…';
    let detailTxt = `${elapsedSec}초`;
    if (st.phase === 'thinking') {
      phaseTxt = '생각 정리 중…';
      detailTxt = st.thoughtChars > 0 ? `${elapsedSec}초 · 추론 ${st.thoughtChars.toLocaleString()}자` : `${elapsedSec}초`;
    } else if (st.phase === 'writing') {
      phaseTxt = '이야기 집필 중…';
      detailTxt = st.visibleChars > 0 ? `${elapsedSec}초 · ${st.visibleChars.toLocaleString()}자` : `${elapsedSec}초`;
    } else if (st.phase === 'retrying') {
      phaseTxt = '본문 출력 보정 중…';
      detailTxt = `${elapsedSec}초`;
    }
    return `<span class="ai-live-spinner" aria-hidden="true"></span><strong>${esc(
      st.modelName || 'AI'
    )}</strong><span>${phaseTxt}</span><span class="ai-live-meta">· ${esc(detailTxt)}</span>`;
  }

  function syncLiveGenStatusBadge() {
    const st = state.liveGenStatus;
    if (!st || st.roomId !== state.activeRoomId) return;
    const card = document.getElementById(`aiCardBody_${st.turnIdx}`);
    if (!card) return;
    let bar = document.getElementById(`aiLiveStatus_${st.turnIdx}`);
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'ai-live-status';
      bar.id = `aiLiveStatus_${st.turnIdx}`;
      card.prepend(bar);
    }
    bar.innerHTML = buildLiveGenStatusInnerHtml(st);
  }

  function renderActiveChatRoom({ scrollToBottom = false } = {}) {
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) {
      switchNav('stories');
      return;
    }
    const { room, story, persona, startSet } = ctxObj;
    const macroCtx = { userName: persona.name || '유저', charName: story.title || '캐릭터' };
    const inCrack = isCrackShell();

    if ($('chatRoomStoryTitle')) {
      $('chatRoomStoryTitle').textContent = story.title || getCleanRoomTitleInfo(room, story).title || '대화방';
    }
    applyChatViewMode();
    refreshModelCapsule();

    // 방별 작성 중이던 임시 초안 복원 (방 전환 직후 1회)
    const chatInpEl = $('chatInput');
    if (chatInpEl && state._draftLoadedRoomId !== room.id) {
      state._draftLoadedRoomId = room.id;
      try {
        const savedDraft = localStorage.getItem(`dearest_draft_${room.id}`) || '';
        chatInpEl.value = savedDraft;
        chatInpEl.style.height = 'auto';
        if (savedDraft) chatInpEl.style.height = `${Math.min(168, chatInpEl.scrollHeight)}px`;
      } catch (_) {}
    }

    const rphStats = RP.getMemoryInjectionStats(room, story, persona, state.prefs);
    const monBtn = $('btnRpHelperMonitor');
    const monArc = $('rphMonArc');
    if (monBtn) {
      monBtn.classList.toggle('is-off', !rphStats.masterOn);
      monBtn.title = !rphStats.masterOn
        ? '크랙 RP 도우미 (장기 기억 꺼짐 · 클릭하여 주입 내역 보기)'
        : `크랙 RP 도우미 · 총 ${rphStats.totalSystemInjectedChars.toLocaleString()}자 주입 중 (기억·노트 ${rphStats.memoryOnlyChars.toLocaleString()}자)`;
    }
    if (monArc) {
      const ratio = !rphStats.masterOn
        ? 0
        : rphStats.totalSystemInjectedChars > 0
        ? Math.max(0.18, Math.min(1, rphStats.memoryOnlyChars > 0 ? rphStats.memoryOnlyChars / 4500 : 0.24))
        : 0.16;
      monArc.style.strokeDashoffset = (81.7 * (1 - ratio)).toFixed(1);
    }

    // 크랙 추천답변 바 (#chatRecBar): 줄 잘림·가로 짤림 0% 스택형 카드 + 지문/대사 구분 + 새로 받기/접기
    const recBar = $('chatRecBar');
    if (recBar) {
      const realTurnsCnt = (room.turns || []).filter((t) => !t.prologue).length;
      const startRecs = realTurnsCnt === 0 && Array.isArray(startSet?.recommendations) ? startSet.recommendations.filter(Boolean) : [];
      const activeRecs = Array.isArray(room._tempRecs) && room._tempRecs.length ? room._tempRecs : startRecs;
      if (state.showRecs && activeRecs.length) {
        recBar.hidden = false;
        recBar.innerHTML = `
          <div class="cr-rec-head">
            <span>추천 답변</span>
            <div class="cr-rec-head-btns">
              ${
                hasAnyLlmKey()
                  ? `<button type="button" class="cr-rec-mini-btn" id="btnRefreshRecInline" title="현재 장면에 맞는 추천 답변 새로 생성">${UI_ICONS.refresh}<span>새로 받기</span></button>`
                  : ''
              }
              <button type="button" class="cr-rec-mini-btn" id="btnHideRecBar" title="추천답변 접기">접기 ✕</button>
            </div>
          </div>
          <div class="cr-rec-list">
            ${activeRecs
              .map((rawRec, idx) => {
                const applied = R.applyMacros(String(rawRec || '').trim(), macroCtx);
                return `<button type="button" class="cr-rec-item" data-pick-rec="${idx}" title="클릭하면 입력창에 들어갑니다">${formatRecChoiceHtml(
                  applied
                )}</button>`;
              })
              .join('')}
          </div>`;
        recBar.querySelectorAll('[data-pick-rec]').forEach((b) => {
          b.onclick = () => {
            const picked = R.applyMacros(String(activeRecs[Number(b.dataset.pickRec)] || '').trim(), macroCtx);
            if (!picked || !chatInpEl) return;
            chatInpEl.value = picked;
            state.showRecs = false;
            recBar.hidden = true;
            chatInpEl.dispatchEvent(new Event('input'));
            chatInpEl.focus();
          };
        });
        $('btnRefreshRecInline')?.addEventListener('click', () => {
          room._tempRecs = null;
          $('btnRecReplies')?.click();
        });
        $('btnHideRecBar')?.addEventListener('click', () => {
          state.showRecs = false;
          recBar.hidden = true;
        });
      } else {
        recBar.hidden = true;
        recBar.innerHTML = '';
      }
    }

    // 이번 턴 지시문(OOC) 적용 대기 상태 스트립 표시
    const jineBody = document.querySelector('#composerCardBox .jine-body');
    let oocStrip = $('pendingOocStrip');
    if (room.pendingOoc?.trim()) {
      if (!oocStrip && jineBody) {
        oocStrip = document.createElement('div');
        oocStrip.id = 'pendingOocStrip';
        oocStrip.className = 'pending-ooc-strip';
        jineBody.prepend(oocStrip);
      }
      if (oocStrip) {
        oocStrip.innerHTML = `
          <span class="ooc-txt">이번 턴 숨김 OOC 대기 중: ${esc(room.pendingOoc.trim())}</span>
          <button type="button" class="tbtn small" id="btnClearPendingOocInline" style="min-height:20px;padding:0 6px">해제</button>`;
        $('btnClearPendingOocInline').onclick = async () => {
          room.pendingOoc = '';
          await S.saveRoom(room);
          renderActiveChatRoom();
        };
      }
    } else if (oocStrip) {
      oocStrip.remove();
    }

    const streamEl = $('chatMessages');
    streamEl.classList.toggle('hide-sit-images', state.prefs.showSituationImages === false);
    const findQ = (state.roomMsgSearch || '').trim().toLowerCase();
    const useDlgHl = !inCrack && state.prefs.dialogueHighlight;
    let hitCnt = 0;

    streamEl.innerHTML = (room.turns || [])
      .map((turn, tIdx) => {
        const parts = [];
        if (turn.user && turn.user.content) {
          const uHit = findQ && turn.user.content.toLowerCase().includes(findQ);
          if (uHit) hitCnt++;
          const uRes = R.renderMarkdown(turn.user.content, {
            mode: state.prefs.renderMode,
            highlightDialogue: useDlgHl,
            applyMacro: true,
            ctx: macroCtx,
            story,
          });
          parts.push(`
            <div class="msg-row user ${uHit ? 'search-hit' : ''}" data-turn-idx="${tIdx}">
              <div class="user-msg-line">
                <div class="user-bubble">${uRes.html}</div>
                ${
                  persona?.avatarUrl
                    ? `<img src="${esc(persona.avatarUrl)}" alt="${esc(persona.name || '나')}" class="user-persona-avatar" data-zoom="1" title="${esc(persona.name || '나')}">`
                    : ''
                }
              </div>
              <div class="msg-footer">
                <div class="msg-actions" style="margin-left:auto">
                  <button type="button" class="act-btn" data-user-more="${tIdx}" title="옵션">${UI_ICONS.more}</button>
                </div>
              </div>
            </div>`);
        }

        const replies = turn.replies || [];
        if (replies.length) {
          const rIdx = Math.min(replies.length - 1, Math.max(0, Number(turn.activeIdx) || 0));
          const rep = replies[rIdx];
          const aHit = findQ && (rep.content || '').toLowerCase().includes(findQ);
          if (aHit) hitCnt++;
          const aRes = R.renderMarkdown(rep.content || '', {
            mode: state.prefs.renderMode,
            highlightDialogue: useDlgHl,
            applyMacro: true,
            ctx: macroCtx,
            story,
          });

          const illustHtml = (rep.illustrations || [])
            .map(
              (il, iIdx) => `
              <figure class="cm-illust nai-gen-illust" style="margin-top:12px">
                <img src="${esc(il.dataUrl || il.url)}" alt="삽화" data-zoom="1">
                <figcaption class="cm-illust-cap">
                  <span>AI 삽화</span>
                  <button type="button" class="act-btn" data-del-illust="${tIdx}:${rIdx}:${iIdx}">삭제</button>
                </figcaption>
              </figure>`
            )
            .join('');

          const cmtKey = `${turn.id || tIdx}_${rIdx}`;
          const showCmt = state.openComments.has(cmtKey);
          const cmtHtml =
            showCmt && aRes.comments.length
              ? `<div class="hidden-comment-box">${esc(aRes.comments.join('\n'))}</div>`
              : '';

          const sentAtText = fmtCrackFooterTime(rep.createdAt);
          const costBadgeText = fmtKrwCostBadge(rep.usage, Boolean(turn.prologue));
          const costTitle = rep.usage
            ? `${rep.usage.modelLabel} · 입력 ${(rep.usage.inputTokens || 0).toLocaleString()}${
                rep.usage.cachedTokens ? ` (캐시 ${rep.usage.cachedTokens.toLocaleString()} 적중)` : ''
              } / 출력 ${(rep.usage.outputTokens || 0).toLocaleString()} 토큰`
            : '내 AI 사용량 · 예상 금액 내역 열기';

          const leftActionsHtml = `${
            !inCrack && !turn.prologue
              ? `<button type="button" class="act-btn" data-open-usage="${tIdx}" title="${esc(costTitle)}">${UI_ICONS.coin}<span>${esc(
                  costBadgeText
                )}</span></button>`
              : ''
          }
          ${
            replies.length > 1
              ? `<button type="button" class="act-btn" data-prev-rep="${tIdx}" aria-label="이전 답변">‹</button>
                 <span class="msg-badge">${rIdx + 1}/${replies.length}</span>
                 <button type="button" class="act-btn" data-next-rep="${tIdx}" aria-label="다음 답변">›</button>`
              : ''
          }
          ${
            !turn.prologue
              ? `<button type="button" class="act-btn" data-rewrite="${tIdx}" title="원하는 방향으로 다시 쓰기">${UI_ICONS.rewrite}<span>다시 쓰기</span></button>`
              : ''
          }`;

          parts.push(`
            <div class="msg-row assistant ${aHit ? 'search-hit' : ''}" id="aiTurnCard_${tIdx}" data-turn-idx="${tIdx}">
              <div class="ai-card" id="aiCardBody_${tIdx}">
                <div class="ai-md-slot">${aRes.html}</div>
                ${illustHtml}
                ${cmtHtml}
              </div>
              <div class="msg-footer">
                <div class="msg-actions">
                  ${leftActionsHtml}
                </div>
                <div class="msg-actions" style="margin-left:auto">
                  <span class="msg-badge">${aRes.charCount.toLocaleString()}자${sentAtText ? ` · ${esc(sentAtText)}` : ''}</span>
                  ${!turn.prologue ? `<button type="button" class="act-btn" data-reroll="${tIdx}" title="재생성">${UI_ICONS.refresh}</button>` : ''}
                  <button type="button" class="act-btn" data-more-turn="${tIdx}:${rIdx}:${aRes.comments.length}" title="옵션">${UI_ICONS.more}</button>
                </div>
              </div>
            </div>`);
        }
        return parts.join('\n');
      })
      .join('\n');

    const searchCntLbl = $('lblRoomSearchCnt');
    if (searchCntLbl) searchCntLbl.textContent = findQ ? `${hitCnt}건` : '';

    const lastTurn = (room.turns || [])[room.turns.length - 1];
    const lastText = (lastTurn?.replies || [])[lastTurn?.activeIdx || 0]?.content || '';
    FX.WeatherEngine.setEffect($('weatherCanvas'), state.prefs.weatherEffect, lastText);

    if (state.drawerOpen) {
      $('chatDrawer').hidden = false;
      renderChatDrawer();
    } else {
      $('chatDrawer').hidden = true;
    }

    if (state.liveGenStatus && state.liveGenStatus.roomId === room.id) {
      syncLiveGenStatusBadge();
    }

    if (scrollToBottom) {
      const sc = $('chatScrollArea');
      sc.scrollTop = sc.scrollHeight;
    }
  }

  function injectTypingBadge(turnIdx, labelText = '이야기를 이어 쓰고 있어요…') {
    const card = document.getElementById(`aiCardBody_${turnIdx}`);
    if (!card || document.getElementById(`pxTyping_${turnIdx}`)) return;
    const badge = document.createElement('div');
    badge.className = 'pixel-typing-badge';
    badge.id = `pxTyping_${turnIdx}`;
    const isPastel = state.prefs.chatViewMode === 'pastel_theme';
    badge.innerHTML = isPastel
      ? `<img src="./icons/theme/${getThemeMascotKey()}_02.png" alt=""><span>${esc(labelText)}</span>`
      : `<span class="dot ok"></span><span>${esc(labelText)}</span>`;
    card.prepend(badge);
  }

  function setBusyState(busy) {
    const btn = $('btnSendChat');
    const ico = $('icoSend');
    const lbl = $('lblSendBtn');
    if (!btn || !ico) return;
    if (busy) {
      btn.classList.add('stop');
      btn.title = '생성 중지';
      if (lbl) lbl.textContent = '중지';
      ico.innerHTML = `<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>`;
    } else {
      btn.classList.remove('stop');
      btn.title = '메시지 보내기';
      if (lbl) lbl.textContent = '보내기';
      ico.innerHTML = `<path d="M8 5.5v13l10.5-6.5L8 5.5z" fill="currentColor"/>`;
      state.busyAbort = null;
    }
  }

  async function executeChatTurn({ userText = '', isContinue = false, rerollTurnIdx = null, forcedEvent = null } = {}) {
    if (state.busyAbort) {
      state.busyAbort.abort();
      setBusyState(false);
      return;
    }
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const { room, story, persona } = ctxObj;
    const macroCtx = { userName: persona.name || '유저', charName: story.title || '캐릭터' };

    autoPickAvailableModelIfNeeded();
    let spec;
    try {
      spec = L.resolveModelSpec(state.prefs.activeModel, state.prefs, state.secrets, room.id);
    } catch (err) {
      toast(err.message || '먼저 [설정 → AI 연결]에서 API 키를 입력해 주세요.', 'warn', 3600);
      openSettingsModal('ai');
      return;
    }

    let targetTurnIndex;
    let payloadRoomSnap;

    if (rerollTurnIdx !== null) {
      targetTurnIndex = rerollTurnIdx;
      const targetTurn = room.turns[targetTurnIndex];
      if (!targetTurn) return;
      payloadRoomSnap = { ...room, turns: room.turns.slice(0, targetTurnIndex) };
      userText = targetTurn.user?.content || '';
      isContinue = !userText;
    } else {
      room._tempRecs = null;
      payloadRoomSnap = JSON.parse(JSON.stringify(room));
      const newTurn = {
        id: S.uid('turn'),
        prologue: false,
        user: userText ? { content: userText, createdAt: Date.now() } : null,
        activeIdx: 0,
        replies: [],
      };
      room.turns.push(newTurn);
      targetTurnIndex = room.turns.length - 1;
    }

    const repObj = {
      id: S.uid('rep'),
      content: '',
      model: spec.providerName,
      createdAt: Date.now(),
      illustrations: [],
    };
    room.turns[targetTurnIndex].replies.push(repObj);
    room.turns[targetTurnIndex].activeIdx = room.turns[targetTurnIndex].replies.length - 1;

    const allModelsNow = L.listSelectableModels(state.prefs, state.secrets) || [];
    const activeModelMeta = allModelsNow.find((m) => m.value === state.prefs.activeModel);
    const liveModelLabel = activeModelMeta?.shortName || spec.model || spec.providerName || 'AI';

    state.liveGenStatus = {
      roomId: room.id,
      turnIdx: targetTurnIndex,
      modelName: liveModelLabel,
      phase: 'connecting',
      thoughtChars: 0,
      visibleChars: 0,
      startedAt: Date.now(),
    };

    renderActiveChatRoom({ scrollToBottom: true });
    syncLiveGenStatusBadge();

    const liveTickTimer = setInterval(() => {
      if (!state.liveGenStatus) return;
      syncLiveGenStatusBadge();
    }, 1000);

    const abortCtrl = new AbortController();
    state.busyAbort = abortCtrl;
    setBusyState(true);

    try {
      const payload = L.assemblePromptPayload({
        story,
        room: payloadRoomSnap,
        persona,
        prefs: state.prefs,
        spec,
        extraUserText: userText,
        isContinue,
        forcedEvent,
      });

      if (room.pendingOoc) room.pendingOoc = '';
      if (forcedEvent && forcedEvent.name) {
        room.completedEvents = Array.from(new Set([...(room.completedEvents || []), forcedEvent.name]));
      }

      const slotEl = () => document.querySelector(`#aiCardBody_${targetTurnIndex} .ai-md-slot`);
      let lastPaint = 0;

      const fullReply = await L.streamLlmCall(
        spec,
        payload,
        state.prefs,
        (partial) => {
          repObj.content = partial;
          if (state.liveGenStatus) {
            state.liveGenStatus.phase = 'writing';
            state.liveGenStatus.visibleChars = R.splitVisibleAndComments(partial).visible.length;
          }
          const now = performance.now();
          if (now - lastPaint > 65) {
            lastPaint = now;
            syncLiveGenStatusBadge();
            const el = slotEl();
            if (el) {
              el.innerHTML = R.renderMarkdown(partial, {
                mode: state.prefs.renderMode,
                highlightDialogue: state.prefs.chatViewMode === 'pastel_theme' && state.prefs.dialogueHighlight,
                applyMacro: true,
                ctx: macroCtx,
                story,
              }).html;
            }
          }
        },
        abortCtrl.signal,
        (stInfo) => {
          if (!state.liveGenStatus || !stInfo) return;
          if (stInfo.phase) state.liveGenStatus.phase = stInfo.phase;
          if (typeof stInfo.thoughtChars === 'number') state.liveGenStatus.thoughtChars = stInfo.thoughtChars;
          syncLiveGenStatusBadge();
        }
      );

      repObj.content = (fullReply || '').trim() || '(빈 응답이 반환되었습니다.)';
      repObj.createdAt = Date.now();
      if (L.streamLlmCall.lastUsage) {
        repObj.usage = L.streamLlmCall.lastUsage;
        S.recordUsageEntry({
          ...repObj.usage,
          ts: repObj.createdAt,
          storyTitle: story.title || '',
          roomTitle: room.title || '',
        }).catch(() => {});
      }
      await S.saveRoom(room);
      state.rooms = await S.listRoomsForCurrentUser();
      renderActiveChatRoom();

      const autoEvery = Number(state.prefs.rpAutoEveryTurns) || 0;
      const realCnt = room.turns.filter((t) => !t.prologue).length;
      const lastSum = room.rpMemory?.lastSummarizedTurn || 0;
      if (room.rpMemoryEnabled !== false && autoEvery > 0 && realCnt - lastSum >= autoEvery) {
        RP.organizeRoomMemory({
          story,
          room,
          persona,
          prefs: state.prefs,
          secrets: state.secrets,
          onStatus: (m) => toast(m, 'ok', 2200),
        })
          .then(async (res) => {
            room.rpMemory = res.memory;
            await S.saveRoom(room);
            renderActiveChatRoom();
            toast(`장기 기억 자동 요약 완료! (${res.usedChannel})`);
          })
          .catch((e) => console.warn('[RP Auto Memory]', e));
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        repObj.content = repObj.content || '*(생성을 멈췄어요.)*';
      } else {
        repObj.content = `*(생성 오류: ${err.message || err})*`;
        toast(err.message || '응답 생성 실패', 'err', 4000);
      }
      await S.saveRoom(room);
      renderActiveChatRoom();
    } finally {
      clearInterval(liveTickTimer);
      state.liveGenStatus = null;
      document.getElementById(`aiLiveStatus_${targetTurnIndex}`)?.remove();
      setBusyState(false);
    }
  }

  // ==================== 6. 크랙 1:1 우측 '채팅방 설정' 패널 (260px) & 크랙 실화면 모달 세트 ====================
  const CRACK_ICONS = {
    guide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 0 2 22.5v-17Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v17h6.5a2.5 2.5 0 0 1 2.5 2.5v-17Z"/></svg>',
    penStyle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.2"/><path d="M6.5 9.5h.01M10 9.5h.01M14 9.5h.01M17.5 9.5h.01M6.5 13h.01M17.5 13h.01M9 15.5h6"/></svg>',
    uiLayout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.2"/><path d="M7 9h10M7 13.5h6"/></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>',
    sendOoc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.5 3.5-10 10"/><path d="m21.5 3.5-6.5 18-3.5-8-8-3.5 18-6.5Z"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.5 2.5 0 0 1 4.8.9c0 1.7-2.3 2.1-2.3 3.4"/><circle cx="12" cy="17" r="0.8" fill="currentColor" stroke="none"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>',
  };

  function ensureRoomMemoryAndFlags(room) {
    if (!room.rpMemory || typeof room.rpMemory !== 'object') {
      room.rpMemory = RP.createEmptyMemory();
    }
    if (!Array.isArray(room.rpMemory.summaryCards)) {
      room.rpMemory.summaryCards = [];
    }
    if (!Array.isArray(room.rpMemory.relations)) {
      room.rpMemory.relations = [];
    }
    room.rpFlags = RP.normalizeRpFlags(room);
    return { mem: room.rpMemory, flags: room.rpFlags };
  }

  function openImageLightbox(srcUrl) {
    if (!srcUrl) return;
    const lb = $('lightboxRoot');
    if (!lb) return;
    lb.innerHTML = `<img src="${esc(srcUrl)}" alt="">`;
    lb.hidden = false;
    lb.onclick = () => {
      lb.hidden = true;
      lb.innerHTML = '';
    };
  }

  function openCrackMediaGalleryModal(story) {
    const entries = Object.entries(story?.mediaMap || {});
    openModal(`
      <div class="modal-sheet wide" style="max-width:680px">
        <div class="modal-header">
          <h2>미디어 보관함 (${entries.length})</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content">
          ${
            !entries.length
              ? `<div class="sub small" style="padding:24px 8px;text-align:center">등록된 상황 미디어가 없습니다.</div>`
              : `<div class="media-grid">
                  ${entries
                    .map(
                      ([k, url]) => `
                    <div class="media-tile" data-gal-zoom="${esc(url)}" style="padding:8px;gap:6px;display:flex;flex-direction:column;cursor:pointer">
                      <img src="${esc(url)}" alt="${esc(k)}" loading="lazy">
                      <span class="small" style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(
                        k.replace(/::/g, ' · ')
                      )}</span>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
        <div class="modal-footer">
          <button type="button" class="btn primary" data-close-modal>닫기</button>
        </div>
      </div>`);
    document.querySelectorAll('[data-gal-zoom]').forEach((el) => {
      el.onclick = () => openImageLightbox(el.dataset.galZoom);
    });
  }

  function openCrackPlayGuideModal(story, startSet) {
    const guideText = (startSet?.playGuide || '').trim();
    const descText = (story?.description || story?.summary || '').trim();
    openModal(`
      <div class="modal-sheet" style="max-width:540px">
        <div class="modal-header">
          <h2>플레이 가이드</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content" style="gap:14px">
          ${
            guideText
              ? `<div class="sub-card" style="gap:6px">
                  <strong style="font-size:13px">${esc(startSet?.name || '시작 설정')} 가이드</strong>
                  <div style="white-space:pre-wrap;font-size:13.5px;line-height:1.65">${esc(guideText)}</div>
                </div>`
              : ''
          }
          ${
            descText
              ? `<div class="sub-card" style="gap:6px">
                  <strong style="font-size:13px">작품 소개</strong>
                  <div style="white-space:pre-wrap;font-size:13.5px;line-height:1.65;color:var(--label-2)">${esc(descText)}</div>
                </div>`
              : ''
          }
          ${
            (story?.shortcuts || []).length
              ? `<div class="sub-card" style="gap:6px">
                  <strong style="font-size:13px">작품 전용 단축어 (${story.shortcuts.length}개)</strong>
                  <div style="display:flex;flex-direction:column;gap:5px">
                    ${story.shortcuts
                      .map(
                        (sc) =>
                          `<div style="font-size:12.5px"><code>/${esc(sc.name)}</code> — <span class="sub">${esc(
                            sc.description || sc.body?.slice(0, 60) || ''
                          )}</span></div>`
                      )
                      .join('')}
                  </div>
                </div>`
              : ''
          }
          ${
            !guideText && !descText && !(story?.shortcuts || []).length
              ? `<div class="sub small" style="padding:20px 8px;text-align:center">이 작품에 별도로 등록된 플레이 가이드가 없습니다.</div>`
              : ''
          }
        </div>
        <div class="modal-footer">
          <button type="button" class="btn primary" style="width:100%" data-close-modal>확인</button>
        </div>
      </div>`);
  }

  // 실제 크랙 444px 대화 프로필 모달 (검색 + 내 프로필 N + 44x44 원형 아바타 + '현재' 알약 배지 + 2줄 소개 + ⋯ + 프로필 추가)
  function openCrackPersonaModal(room = null, onPicked = null, initialEditId = '') {
    let query = '';
    let editingPersona = null;
    const directEditOnly = Boolean(initialEditId);
    if (initialEditId === '__new__') {
      editingPersona = { id: '', name: '', gender: '', profile: '', avatarUrl: '', isDefault: state.personas.length === 0 };
    } else if (initialEditId) {
      const hit = state.personas.find((p) => p.id === initialEditId);
      if (hit) editingPersona = JSON.parse(JSON.stringify(hit));
    }

    const getActivePid = () => {
      if (room?.personaId && state.personas.some((p) => p.id === room.personaId)) return room.personaId;
      return (state.personas.find((p) => p.isDefault) || state.personas[0])?.id || '';
    };

    const paintPersonaModal = () => {
      if (editingPersona) {
        const ep = editingPersona;
        openModal(`
          <div class="modal-sheet cr-profile-modal">
            <div class="modal-header">
              <h2>${ep.id ? '프로필 수정' : '프로필 추가'}</h2>
              <button type="button" class="tbtn icon" id="btnCrPersonaBackList" title="목록으로">✕</button>
            </div>
            <div class="modal-content" style="gap:14px">
              <div style="display:flex;align-items:center;gap:14px">
                <div class="cr-persona-avatar" id="btnCrPickAvatar" style="width:60px;height:60px;font-size:20px;cursor:pointer" title="프로필 이미지 변경">
                  ${ep.avatarUrl ? `<img src="${esc(ep.avatarUrl)}" alt="">` : `<span>${esc((ep.name || '나')[0])}</span>`}
                </div>
                <div style="display:flex;flex-direction:column;gap:5px">
                  <div style="display:flex;gap:6px">
                    <button type="button" class="btn sm soft" id="btnCrUploadAvatar">${ep.avatarUrl ? '이미지 변경' : '이미지 등록'}</button>
                    ${ep.avatarUrl ? `<button type="button" class="btn sm" id="btnCrClearAvatar">제거</button>` : ''}
                  </div>
                  <span class="sub small">대화창과 프로필 목록에 원형 이미지로 표시됩니다.</span>
                  <input type="file" id="inpCrAvatarFile" accept="image/*,.png,.jpg,.jpeg,.webp,.gif,.avif" hidden>
                </div>
              </div>

              <div style="display:grid;grid-template-columns:1fr 120px;gap:8px">
                <div class="field-block">
                  <div class="field-head"><span>이름</span><span class="char-counter" id="crPNameCnt">${(ep.name || '').length}/20</span></div>
                  <input class="inp" id="inpCrPName" maxlength="20" value="${esc(ep.name || '')}" placeholder="캐릭터가 부를 내 이름">
                </div>
                <div class="field-block">
                  <div class="field-head"><span>성별 (선택)</span></div>
                  <input class="inp" id="inpCrPGender" maxlength="16" value="${esc(ep.gender || '')}" placeholder="예: 여성, 남성">
                </div>
              </div>

              <div class="field-block">
                <div class="field-head"><span>내 정보</span><span class="char-counter" id="crPBioCnt">${(ep.profile || '').length}/1000</span></div>
                <textarea class="inp" id="inpCrPBio" rows="5" maxlength="1000" placeholder="외모, 성격, 나이, 관계나 배경 등 AI가 참고할 내 프로필 정보를 적어 주세요.">${esc(
                  ep.profile || ''
                )}</textarea>
              </div>

              <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--panel-2);cursor:pointer">
                <div>
                  <div style="font-weight:600;font-size:13px">기본 대화 프로필로 설정</div>
                  <div class="sub small">새 작품을 시작할 때 이 프로필이 기본으로 선택됩니다.</div>
                </div>
                <input type="checkbox" class="switch" id="chkCrPDefault" ${ep.isDefault ? 'checked' : ''}>
              </label>
            </div>
            <div class="modal-footer" style="gap:8px">
              <button type="button" class="btn" style="flex:1" id="btnCrCancelEdit">취소</button>
              <button type="button" class="btn primary" style="flex:1.4" id="btnCrSavePersona">저장</button>
            </div>
          </div>`);

        const syncDraft = () => {
          ep.name = ($('inpCrPName')?.value || '').trim();
          ep.gender = ($('inpCrPGender')?.value || '').trim();
          ep.profile = $('inpCrPBio')?.value || '';
          ep.isDefault = Boolean($('chkCrPDefault')?.checked);
        };
        $('inpCrPName')?.addEventListener('input', (e) => {
          $('crPNameCnt').textContent = `${e.target.value.length}/20`;
        });
        $('inpCrPBio')?.addEventListener('input', (e) => {
          $('crPBioCnt').textContent = `${e.target.value.length}/1000`;
        });
        $('btnCrPickAvatar').onclick = () => $('inpCrAvatarFile').click();
        $('btnCrUploadAvatar').onclick = () => $('inpCrAvatarFile').click();
        $('btnCrClearAvatar')?.addEventListener('click', () => {
          syncDraft();
          ep.avatarUrl = '';
          paintPersonaModal();
        });
        $('inpCrAvatarFile').onchange = async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          syncDraft();
          ep.avatarUrl = await compressImageToDataUrl(f, 360, 0.88);
          paintPersonaModal();
        };
        const backToList = () => {
          if (directEditOnly) {
            closeModal();
            return;
          }
          editingPersona = null;
          paintPersonaModal();
        };
        $('btnCrPersonaBackList').onclick = backToList;
        $('btnCrCancelEdit').onclick = backToList;
        $('btnCrSavePersona').onclick = async () => {
          syncDraft();
          if (!ep.name) {
            toast('프로필 이름을 입력해 주세요.', 'warn');
            $('inpCrPName')?.focus();
            return;
          }
          if (ep.isDefault) {
            for (const other of state.personas) {
              if (other.id !== ep.id && other.isDefault) {
                other.isDefault = false;
                await S.savePersona(other);
              }
            }
          }
          const saved = await S.savePersona(ep);
          state.personas = await S.listPersonasForCurrentUser();
          if (room && (!room.personaId || room.personaId === saved.id)) {
            room.personaId = saved.id;
            room.userName = saved.name;
            await S.saveRoom(room);
          }
          editingPersona = null;
          if (state.nav === 'personas') renderPersonasView();
          if (state.nav === 'chatroom') renderActiveChatRoom();
          if (directEditOnly) closeModal();
          else paintPersonaModal();
          toast('대화 프로필을 저장했어요.');
        };
        return;
      }

      const activePid = getActivePid();
      const q = query.trim().toLowerCase();
      const filtered = state.personas.filter((ps) => {
        if (!q) return true;
        return `${ps.name || ''} ${ps.gender || ''} ${ps.profile || ''}`.toLowerCase().includes(q);
      });

      openModal(`
        <div class="modal-sheet cr-profile-modal">
          <div class="modal-header">
            <h2>대화 프로필</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:12px">
            <div class="cr-search-input-wrap">
              ${CRACK_ICONS.search}
              <input type="search" id="inpCrPersonaSearch" value="${esc(query)}" placeholder="이름이나 정보로 검색">
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px">
              <span style="font-size:12.5px;font-weight:700;color:var(--label-2)">내 프로필 ${filtered.length}</span>
              <span class="sub small">${room ? '클릭하면 이 채팅방에 바로 적용됩니다' : '클릭하면 기본 프로필로 설정됩니다'}</span>
            </div>

            <div class="cr-persona-list" id="crPersonaListBox">
              ${
                !filtered.length
                  ? `<div class="sub small" style="padding:28px 10px;text-align:center">검색 결과가 없습니다.</div>`
                  : filtered
                      .map((ps) => {
                        const isCur = ps.id === activePid;
                        const bioText = [ps.gender ? `${ps.gender}` : '', (ps.profile || '').trim()]
                          .filter(Boolean)
                          .join(' · ');
                        return `
                          <div class="cr-persona-item ${isCur ? 'is-current' : ''}" data-cr-pick-persona="${esc(ps.id)}">
                            <div class="cr-persona-avatar">
                              ${
                                ps.avatarUrl
                                  ? `<img src="${esc(ps.avatarUrl)}" alt="${esc(ps.name)}">`
                                  : `<span>${esc((ps.name || '나')[0])}</span>`
                              }
                            </div>
                            <div style="flex:1;min-width:0">
                              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                                <strong style="font-size:14px">${esc(ps.name || '유저')}</strong>
                                ${isCur ? `<span class="cr-current-pill">현재</span>` : ''}
                                ${ps.isDefault && !isCur ? `<span class="tag" style="font-size:10.5px;padding:1px 7px">기본</span>` : ''}
                              </div>
                              <div class="cr-persona-bio">${esc(bioText || '등록된 세부 프로필 정보가 없습니다.')}</div>
                            </div>
                            <button type="button" class="room-more-btn" style="opacity:1;align-self:center" data-cr-persona-menu="${esc(
                              ps.id
                            )}" title="프로필 메뉴">⋯</button>
                          </div>`;
                      })
                      .join('')
              }
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn primary big" id="btnCrAddNewPersona" style="width:100%">프로필 추가</button>
          </div>
        </div>`);

      const applyPersonaChoice = async (pid) => {
        const picked = state.personas.find((x) => x.id === pid);
        if (!picked) return;
        if (onPicked) {
          closeModal();
          onPicked(picked);
          return;
        }
        if (room) {
          room.personaId = picked.id;
          room.userName = picked.name;
          await S.saveRoom(room);
          closeModal();
          renderActiveChatRoom();
          toast(`대화 프로필을 「${picked.name}」(으)로 변경했어요.`);
        } else {
          for (const other of state.personas) {
            const nextDef = other.id === picked.id;
            if (Boolean(other.isDefault) !== nextDef) {
              other.isDefault = nextDef;
              await S.savePersona(other);
            }
          }
          state.personas = await S.listPersonasForCurrentUser();
          if (state.nav === 'personas') renderPersonasView();
          paintPersonaModal();
          toast(`기본 대화 프로필: ${picked.name}`);
        }
      };

      const searchInp = $('inpCrPersonaSearch');
      searchInp?.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        query = e.target.value;
        paintPersonaModal();
        const nextInp = $('inpCrPersonaSearch');
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
        }
      });

      $('btnCrAddNewPersona').onclick = () => {
        editingPersona = { id: '', name: '', gender: '', profile: '', avatarUrl: '', isDefault: state.personas.length === 0 };
        paintPersonaModal();
      };

      $('crPersonaListBox')?.addEventListener('click', (e) => {
        const menuBtn = e.target.closest('[data-cr-persona-menu]');
        if (menuBtn) {
          e.stopPropagation();
          const pid = menuBtn.dataset.crPersonaMenu;
          const target = state.personas.find((x) => x.id === pid);
          if (!target) return;
          openPopoverNear(
            menuBtn,
            `<div style="display:flex;flex-direction:column;gap:2px">
               <button type="button" class="nav-btn" id="popCrPersonaUse">${room ? '이 채팅방에 적용' : '기본 프로필로 지정'}</button>
               <button type="button" class="nav-btn" id="popCrPersonaEdit">수정하기</button>
               ${
                 !target.isDefault && room
                   ? `<button type="button" class="nav-btn" id="popCrPersonaMakeDef">기본 프로필로 지정</button>`
                   : ''
               }
               ${
                 state.personas.length > 1
                   ? `<button type="button" class="nav-btn" style="color:var(--down)" id="popCrPersonaDel">삭제하기</button>`
                   : ''
               }
             </div>`,
            { compact: true }
          );
          $('popCrPersonaUse').onclick = () => {
            closePopover();
            applyPersonaChoice(target.id);
          };
          $('popCrPersonaEdit').onclick = () => {
            closePopover();
            editingPersona = JSON.parse(JSON.stringify(target));
            paintPersonaModal();
          };
          $('popCrPersonaMakeDef')?.addEventListener('click', async () => {
            closePopover();
            for (const other of state.personas) {
              const nextDef = other.id === target.id;
              if (Boolean(other.isDefault) !== nextDef) {
                other.isDefault = nextDef;
                await S.savePersona(other);
              }
            }
            state.personas = await S.listPersonasForCurrentUser();
            paintPersonaModal();
            toast(`「${target.name}」 프로필을 기본으로 지정했어요.`);
          });
          $('popCrPersonaDel')?.addEventListener('click', async () => {
            closePopover();
            if (!confirm(`「${target.name}」 프로필을 삭제할까요?`)) return;
            await S.deletePersona(target.id);
            state.personas = await S.listPersonasForCurrentUser();
            if (room && room.personaId === target.id && state.personas[0]) {
              room.personaId = state.personas[0].id;
              room.userName = state.personas[0].name;
              await S.saveRoom(room);
              if (state.nav === 'chatroom') renderActiveChatRoom();
            }
            if (state.nav === 'personas') renderPersonasView();
            paintPersonaModal();
            toast('프로필을 삭제했어요.');
          });
          return;
        }

        const itemEl = e.target.closest('[data-cr-pick-persona]');
        if (itemEl) {
          applyPersonaChoice(itemEl.dataset.crPickPersona);
        }
      });
    };

    paintPersonaModal();
  }

  // 실제 크랙 511px 유저노트 모달 (0/500 카운터 + 유저노트 확장 토글 + 등록)
  function openCrackUserNoteModal(room, story) {
    ensureRoomMemoryAndFlags(room);
    let expanded = Boolean(state.prefs.userNoteExpanded || (room.userNote || '').length > 500);
    let noteVal = room.userNote || '';
    let useNote = room.rpFlags.useUserNote !== false;
    let saveAsStoryDef = false;

    const paintNoteModal = () => {
      const limit = expanded ? 12000 : 500;
      openModal(`
        <div class="modal-sheet" style="max-width:511px">
          <div class="modal-header">
            <h2>유저노트</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:13px">
            <div class="sub" style="font-size:13px;line-height:1.5">이 채팅방에서 AI가 반드시 기억해 줬으면 하는 설정이나 진행 방향을 적어 주세요.</div>

            <div class="field-block" style="gap:6px">
              <textarea class="inp" id="inpCrUserNote" rows="7" ${expanded ? '' : 'maxlength="500"'} placeholder="예: 주인공과 남주는 3년 전 헤어진 사이이며, 아직 서로 연락처를 지우지 못했다.">${esc(
                expanded ? noteVal : noteVal.slice(0, 500)
              )}</textarea>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="sub small">${useNote ? '매 턴 상단 고정 노트로 전달 중' : '현재 전달 꺼짐'}</span>
                <span class="char-counter" id="lblCrUserNoteCnt">${
                  expanded ? `${noteVal.length.toLocaleString()}자 (확장)` : `${Math.min(500, noteVal.length)}/500`
                }</span>
              </div>
            </div>

            <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--panel-2);cursor:pointer">
              <div>
                <div style="font-weight:600;font-size:13px">유저노트 확장</div>
                <div class="sub small">500자 제한을 풀고 긴 세계관·규칙 노트를 자유롭게 입력합니다.</div>
              </div>
              <input type="checkbox" class="switch" id="chkCrNoteExpand" ${expanded ? 'checked' : ''}>
            </label>

            <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--panel-2);cursor:pointer">
              <div style="font-weight:600;font-size:13px">대화에 유저노트 반영</div>
              <input type="checkbox" class="switch" id="chkCrNoteActive" ${useNote ? 'checked' : ''}>
            </label>

            ${
              story?.id
                ? `<label class="small" style="display:flex;align-items:center;gap:7px;cursor:pointer;padding:0 2px">
                    <input type="checkbox" id="chkCrSaveStoryDefNote" ${saveAsStoryDef ? 'checked' : ''}>
                    <span>이 작품에서 새 대화를 시작할 때도 기본 유저노트로 자동 적용</span>
                  </label>`
                : ''
            }

            <details style="padding:2px">
              <summary class="small sub" style="cursor:pointer;font-weight:600">고급 메모 (현재 장면 메모 · 최하단 고정 지침)</summary>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
                <textarea class="inp" id="inpCrSceneMemo" rows="2" placeholder="현재 장면 메모 (선택)">${esc(room.roomMemo || '')}</textarea>
                <textarea class="inp" id="inpCrBottomForce" rows="2" placeholder="매 턴 최하단 고정 지침 (선택)">${esc(room.bottomForce || '')}</textarea>
              </div>
            </details>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn primary big" id="btnCrSaveUserNote" style="width:100%">등록</button>
          </div>
        </div>`);

      $('inpCrUserNote').oninput = (e) => {
        noteVal = e.target.value;
        $('lblCrUserNoteCnt').textContent = expanded
          ? `${noteVal.length.toLocaleString()}자 (확장)`
          : `${Math.min(limit, noteVal.length)}/500`;
      };
      $('chkCrNoteExpand').onchange = (e) => {
        noteVal = $('inpCrUserNote').value;
        useNote = $('chkCrNoteActive').checked;
        saveAsStoryDef = Boolean($('chkCrSaveStoryDefNote')?.checked);
        expanded = e.target.checked;
        paintNoteModal();
      };
      $('chkCrNoteActive').onchange = (e) => {
        useNote = e.target.checked;
      };
      $('btnCrSaveUserNote').onclick = async () => {
        state.prefs.userNoteExpanded = expanded;
        room.userNote = $('inpCrUserNote').value;
        room.rpFlags.useUserNote = $('chkCrNoteActive').checked;
        if ($('inpCrSceneMemo')) room.roomMemo = $('inpCrSceneMemo').value;
        if ($('inpCrBottomForce')) room.bottomForce = $('inpCrBottomForce').value;
        if (story?.id && $('chkCrSaveStoryDefNote')?.checked) {
          state.prefs.storyDefaultNotes = state.prefs.storyDefaultNotes || {};
          const trimmed = room.userNote.trim();
          if (trimmed) state.prefs.storyDefaultNotes[story.id] = trimmed;
          else delete state.prefs.storyDefaultNotes[story.id];
        }
        await savePrefs();
        await S.saveRoom(room);
        closeModal();
        renderActiveChatRoom();
        toast('유저노트를 등록했어요.');
      };
    };

    paintNoteModal();
  }

  // 크랙 '답변 길이 및 생각 조절' 모달
  function openCrackLengthThinkModal() {
    const p = state.prefs;
    let pickedLen = p.replyLengthMode === 'crack_std' || !p.replyLengthMode ? 'dearest_1500' : p.replyLengthMode;
    let pickedThink = ['low', 'medium', 'high'].includes(p.thinkLevel) ? p.thinkLevel : 'medium';

    const lenItems = [
      ['compact', '짧게', '750 ~ 1,100자 · 빠른 대화 호흡'],
      ['mid_1200', '보통', '1,150 ~ 1,500자 · 균형 잡힌 묘사와 대사'],
      ['dearest_1500', '길게 (권장)', '1,500 ~ 2,000자 · 밀도 높은 소설 서사'],
      ['long', '장문', '2,100 ~ 2,700자 · 깊이 있는 장편 호흡'],
      ['free', '자유 분량', '글자 수 제한 없이 모델 자율 출력'],
    ];
    const thinkItems = [
      ['low', '낮게 (빠름)', '생각 시간을 줄여 빠르게 답변'],
      ['medium', '보통 (균형)', '속도와 서사 정합성 균형'],
      ['high', '깊게 (정밀)', '복선·심리·인과를 깊게 추론 (Neon · Opus · Astra 최적화)'],
    ];

    const paint = () => {
      openModal(`
        <div class="modal-sheet" style="max-width:480px">
          <div class="modal-header">
            <h2>답변 길이 및 생각 조절</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:16px">
            <div class="field-block" style="gap:8px">
              <strong style="font-size:13.5px">답변 길이</strong>
              <div class="cr-font-grid">
                ${lenItems
                  .map(
                    ([k, title, sub]) => `
                  <button type="button" class="cr-radio-card ${pickedLen === k ? 'on' : ''}" data-pick-len="${k}">
                    <strong style="font-size:13.5px">${esc(title)}</strong>
                    <span class="sub small">${esc(sub)}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="field-block" style="gap:8px">
              <div>
                <strong style="font-size:13.5px">생각 조절 (추론 깊이)</strong>
                <div class="sub small" style="margin-top:2px">Gemini 4 (Neon/Carbon), Claude 5.6, GPT-6.3 등 추론 지원 모델의 생각 예산을 조절합니다.</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:7px">
                ${thinkItems
                  .map(
                    ([k, title, sub]) => `
                  <button type="button" class="cr-radio-card ${pickedThink === k ? 'on' : ''}" data-pick-think="${k}" style="flex-direction:row;align-items:center;justify-content:space-between;padding:10px 14px">
                    <div>
                      <strong style="font-size:13px">${esc(title)}</strong>
                      <div class="sub small">${esc(sub)}</div>
                    </div>
                    <span style="font-weight:700;color:${pickedThink === k ? '#ff4432' : 'var(--label-3)'}">${pickedThink === k ? '●' : '○'}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" style="flex:1" data-close-modal>취소</button>
            <button type="button" class="btn primary" style="flex:1.4" id="btnSaveLenThink">적용</button>
          </div>
        </div>`);

      document.querySelectorAll('[data-pick-len]').forEach((b) => {
        b.onclick = () => {
          pickedLen = b.dataset.pickLen;
          paint();
        };
      });
      document.querySelectorAll('[data-pick-think]').forEach((b) => {
        b.onclick = () => {
          pickedThink = b.dataset.pickThink;
          paint();
        };
      });
      $('btnSaveLenThink').onclick = async () => {
        p.replyLengthMode = pickedLen;
        p.thinkLevel = pickedThink;
        await savePrefs();
        closeModal();
        if (state.nav === 'chatroom') renderActiveChatRoom();
        toast('답변 길이와 생각 깊이를 적용했어요.');
      };
    };

    paint();
  }

  // 크랙 '문체 변경' 모달
  function openCrackProseStyleModal(room) {
    let picked = String(room?.proseStylePreset || state.prefs.proseStylePreset || 'default');
    let applyGlobal = false;

    const paint = () => {
      const curObj = PROSE_STYLE_CHOICES.find((c) => c.key === picked) || PROSE_STYLE_CHOICES[0];
      openModal(`
        <div class="modal-sheet" style="max-width:500px">
          <div class="modal-header">
            <h2>문체 변경</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:14px">
            <div class="sub small">작품 고유의 설정은 유지하면서 서술의 결만 원하는 분위기로 조율합니다.</div>
            <div class="cr-font-grid">
              ${PROSE_STYLE_CHOICES.map(
                (ch) => `
                <button type="button" class="cr-radio-card ${picked === ch.key ? 'on' : ''}" data-pick-pstyle="${esc(ch.key)}">
                  <strong style="font-size:13.5px">${esc(ch.label)}</strong>
                  <span class="sub small" style="line-height:1.4">${esc(ch.desc)}</span>
                </button>`
              ).join('')}
            </div>

            <div class="sub-card" style="gap:6px">
              <span class="small sub" style="font-weight:700">문체 미리보기 · ${esc(curObj.label)}</span>
              <div style="font-size:13.5px;line-height:1.7">${
                R.renderMarkdown(curObj.sample, { mode: 'auto', highlightDialogue: false, applyMacro: false }).html
              }</div>
            </div>

            <label class="small" style="display:flex;align-items:center;gap:7px;cursor:pointer">
              <input type="checkbox" id="chkProseGlobal" ${applyGlobal ? 'checked' : ''}>
              <span>다른 모든 대화방의 기본 문체로도 함께 적용</span>
            </label>
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" style="flex:1" data-close-modal>취소</button>
            <button type="button" class="btn primary" style="flex:1.4" id="btnConfirmProseStyle">확인</button>
          </div>
        </div>`);

      document.querySelectorAll('[data-pick-pstyle]').forEach((b) => {
        b.onclick = () => {
          applyGlobal = Boolean($('chkProseGlobal')?.checked);
          picked = b.dataset.pickPstyle;
          paint();
        };
      });
      $('btnConfirmProseStyle').onclick = async () => {
        if (room) {
          room.proseStylePreset = picked;
          await S.saveRoom(room);
        }
        if ($('chkProseGlobal')?.checked || !room) {
          state.prefs.proseStylePreset = picked;
          await savePrefs();
        }
        closeModal();
        if (state.nav === 'chatroom') renderActiveChatRoom();
        toast(`문체를 「${curObj.label}」(으)로 변경했어요.`);
      };
    };

    paint();
  }

  // 크랙 '글꼴' 2x2 라디오 카드 모달 (#FF4432 활성 보더 + 미리보기 + 크기/줄간격)
  function openCrackFontModal() {
    const p = state.prefs;
    let fontKey = p.fontFamily || 'sans';
    let fSize = Number(p.fontSize) || 16;
    let lHeight = Number(p.lineHeight) || 1.65;
    let italicNar = Boolean(p.italicNarration);

    const fontChoices = [
      ['sans', '기본 (프리텐다드)', '깔끔하고 선명한 크랙 기본 본문체', 'var(--font)'],
      ['serif', '고운바탕', '부드럽고 단정한 한국어 바탕체', 'var(--font-serif)'],
      ['maru', '마루부리', '따뜻한 인상의 현대 명조체', 'var(--font-maru)'],
      ['kopub', 'KoPub 바탕', '전자책·장편 소설에 최적화된 바탕체', 'var(--font-kopub)'],
      ['bookk', '부크크명조', '종이책 감성의 진한 명조체', 'var(--font-bookk)'],
      ['ridi', '리디바탕', '긴 문장도 눈이 편안한 웹소설 바탕체', 'var(--font-ridi)'],
    ];

    const paint = () => {
      const activeCssFont = (fontChoices.find((f) => f[0] === fontKey) || fontChoices[0])[3];
      openModal(`
        <div class="modal-sheet" style="max-width:480px">
          <div class="modal-header">
            <h2>글꼴 설정</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:14px">
            <div class="cr-font-grid">
              ${fontChoices
                .map(
                  ([k, name, desc, cssF]) => `
                <button type="button" class="cr-radio-card ${fontKey === k ? 'on' : ''}" data-pick-crfont="${k}" style="font-family:${cssF}">
                  <strong style="font-size:14px">${esc(name)}</strong>
                  <span class="sub small" style="font-family:var(--font);line-height:1.38">${esc(desc)}</span>
                </button>`
                )
                .join('')}
            </div>

            <div class="sub-card" id="crFontPreviewBox" style="font-family:${activeCssFont};font-size:${fSize}px;line-height:${lHeight};padding:14px">
              <div style="color:var(--chat-nar-ink);font-style:${italicNar ? 'italic' : 'normal'};margin-bottom:8px">창밖으로 느리게 빗방울이 흘러내리고, 조용한 방 안에는 찻잔을 내려놓는 소리만이 낮게 울렸다.</div>
              <div>"기다리고 있었어. 이리 와 앉아."</div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <div class="field-block">
                <div class="field-head"><span class="small">글자 크기</span><span class="small num" id="lblCrFSize">${fSize}px</span></div>
                <input type="range" min="13" max="22" step="0.5" value="${fSize}" id="rngCrFSize">
              </div>
              <div class="field-block">
                <div class="field-head"><span class="small">줄간격</span><span class="small num" id="lblCrLHeight">${lHeight.toFixed(2)}</span></div>
                <input type="range" min="1.45" max="2.15" step="0.05" value="${lHeight}" id="rngCrLHeight">
              </div>
            </div>

            <label style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:var(--panel-2);cursor:pointer">
              <span style="font-size:13px;font-weight:600">서술 지문 기울임꼴(이탤릭) 표시</span>
              <input type="checkbox" class="switch" id="chkCrItalicNar" ${italicNar ? 'checked' : ''}>
            </label>
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" style="flex:1" data-close-modal>취소</button>
            <button type="button" class="btn primary" style="flex:1.4" id="btnConfirmCrFont">확인</button>
          </div>
        </div>`);

      document.querySelectorAll('[data-pick-crfont]').forEach((b) => {
        b.onclick = () => {
          fontKey = b.dataset.pickCrfont;
          paint();
        };
      });
      $('rngCrFSize').oninput = (e) => {
        fSize = Number(e.target.value);
        $('lblCrFSize').textContent = `${fSize}px`;
        const box = $('crFontPreviewBox');
        if (box) box.style.fontSize = `${fSize}px`;
      };
      $('rngCrLHeight').oninput = (e) => {
        lHeight = Number(e.target.value);
        $('lblCrLHeight').textContent = lHeight.toFixed(2);
        const box = $('crFontPreviewBox');
        if (box) box.style.lineHeight = String(lHeight);
      };
      $('chkCrItalicNar').onchange = (e) => {
        italicNar = e.target.checked;
        const firstDiv = $('crFontPreviewBox')?.firstElementChild;
        if (firstDiv) firstDiv.style.fontStyle = italicNar ? 'italic' : 'normal';
      };
      $('btnConfirmCrFont').onclick = async () => {
        p.fontFamily = fontKey;
        p.fontSize = fSize;
        p.lineHeight = lHeight;
        p.italicNarration = italicNar;
        await savePrefs();
        closeModal();
        if (state.nav === 'chatroom') renderActiveChatRoom();
        toast('글꼴 설정을 적용했어요.');
      };
    };

    paint();
  }

  // 크랙 '요약 메모리' 모달
  function openCrackSummaryMemoryModal(room, story, persona) {
    ensureRoomMemoryAndFlags(room);
    let mTab = 'cards';

    const paint = () => {
      const { mem } = ensureRoomMemoryAndFlags(room);
      const cards = mem.summaryCards;
      openModal(`
        <div class="modal-sheet wide" style="max-width:580px">
          <div class="modal-header">
            <h2>요약 메모리</h2>
            <div style="display:flex;align-items:center;gap:6px">
              <button type="button" class="btn sm soft" id="btnCrMemOpenFullRph">RP 도우미 전체 창 ›</button>
              <button type="button" class="tbtn icon" data-close-modal>✕</button>
            </div>
          </div>
          <div class="modal-content" style="gap:12px">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:var(--panel-2)">
              <div>
                <div style="font-weight:700;font-size:13.5px">대화에 요약 메모리 반영</div>
                <div class="sub small">마지막 요약: ${mem.lastSummarizedTurn || 0}턴 · 활성 카드 ${
                  cards.filter((c) => c.enabled !== false).length
                }/${cards.length}장</div>
              </div>
              <input type="checkbox" class="switch" id="chkCrMemMaster" ${room.rpMemoryEnabled !== false ? 'checked' : ''}>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <div class="seg">
                <button type="button" class="${mTab === 'cards' ? 'on' : ''}" data-crmtab="cards">장기 기억 (${cards.length})</button>
                <button type="button" class="${mTab === 'sit' ? 'on' : ''}" data-crmtab="sit">상황 · 사건 · 복선</button>
                <button type="button" class="${mTab === 'rel' ? 'on' : ''}" data-crmtab="rel">관계도 (${mem.relations.length})</button>
              </div>
              <div style="display:flex;gap:6px">
                <button type="button" class="btn sm primary" id="btnCrMemAutoSum">자동 요약</button>
                ${
                  mTab === 'cards'
                    ? `<button type="button" class="btn sm" id="btnCrMemAddCard">+ 기억 추가</button>`
                    : mTab === 'rel'
                    ? `<button type="button" class="btn sm" id="btnCrMemAddRel">+ 인물 추가</button>`
                    : ''
                }
              </div>
            </div>

            ${
              mTab === 'cards'
                ? `<div style="display:flex;flex-direction:column;gap:8px;max-height:330px;overflow-y:auto">
                    ${
                      !cards.length
                        ? `<div class="sub-card" style="padding:22px 12px;text-align:center"><span class="sub small">저장된 장기 기억 카드가 없습니다. <b>[자동 요약]</b> 또는 <b>[+ 기억 추가]</b>를 눌러 보세요.</span></div>`
                        : cards
                            .map(
                              (c, idx) => `
                            <div class="sub-card" style="padding:10px 12px;gap:6px">
                              <div style="display:flex;align-items:center;gap:8px">
                                <input type="checkbox" class="switch" data-crm-on="${idx}" ${c.enabled !== false ? 'checked' : ''}>
                                <input class="inp" data-crm-title="${idx}" maxlength="24" value="${esc(c.title || '')}" placeholder="제목 (20자 이내)" style="font-weight:700;flex:1;padding:5px 9px">
                                <button type="button" class="tbtn icon" data-crm-del="${idx}" title="삭제">✕</button>
                              </div>
                              <textarea class="inp" data-crm-body="${idx}" rows="2" maxlength="340" placeholder="기억할 핵심 사건 · 관계 변화 · 약속 (300자 이내)">${esc(
                                c.summary || ''
                              )}</textarea>
                            </div>`
                            )
                            .join('')
                    }
                  </div>`
                : mTab === 'sit'
                ? `<div style="display:flex;flex-direction:column;gap:10px">
                    <div class="field-block">
                      <span class="small sub" style="font-weight:600">현재 상황</span>
                      <textarea class="inp" id="inpCrMemSit" rows="2" placeholder="현재 날짜·장소와 직전 장면 요약">${esc(
                        mem.currentSituation || ''
                      )}</textarea>
                    </div>
                    <div class="field-block">
                      <span class="small sub" style="font-weight:600">주요 사건 일지</span>
                      <textarea class="inp" id="inpCrMemLog" rows="3" placeholder="시간순 핵심 사건 요약">${esc(mem.eventLog || '')}</textarea>
                    </div>
                    <div class="field-block">
                      <span class="small sub" style="font-weight:600">미회수 복선 · 약속</span>
                      <textarea class="inp" id="inpCrMemFore" rows="2" placeholder="아직 회수되지 않은 약속·기한·비밀">${esc(
                        mem.foreshadowing || ''
                      )}</textarea>
                    </div>
                  </div>`
                : `<div style="display:flex;flex-direction:column;gap:8px;max-height:330px;overflow-y:auto">
                    ${
                      !mem.relations.length
                        ? `<div class="sub-card" style="padding:22px 12px;text-align:center"><span class="sub small">등록된 인물 관계가 없습니다.</span></div>`
                        : mem.relations
                            .map(
                              (r, idx) => `
                            <div class="sub-card" style="padding:10px 12px;gap:6px">
                              <div style="display:flex;gap:6px;align-items:center">
                                <input class="inp" data-crmr-from="${idx}" value="${esc(r.from || '')}" placeholder="인물명" style="max-width:130px;font-weight:700">
                                <span class="sub small">→</span>
                                <input class="inp" data-crmr-to="${idx}" value="${esc(r.to || persona.name)}" placeholder="상대" style="max-width:120px">
                                <input class="inp" data-crmr-sp="${idx}" value="${esc(r.speech || '')}" placeholder="호칭 · 말투" style="flex:1">
                                <button type="button" class="tbtn icon" data-crmr-del="${idx}">✕</button>
                              </div>
                              <input class="inp" data-crmr-rel="${idx}" value="${esc(r.relation || '')}" placeholder="현재 관계 · 감정선">
                              <input class="inp" data-crmr-kn="${idx}" value="${esc(r.knows || '')}" placeholder="아는 사실 (직접 확인한 것)">
                              <input class="inp" data-crmr-sec="${idx}" value="${esc(r.secrets || '')}" placeholder="모르는 비밀 · 오해 (독심 금지)">
                            </div>`
                            )
                            .join('')
                    }
                  </div>`
            }
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" style="flex:1" data-close-modal>닫기</button>
            <button type="button" class="btn primary" style="flex:1.4" id="btnCrMemSave">저장</button>
          </div>
        </div>`);

      const syncMemDom = () => {
        if ($('chkCrMemMaster')) room.rpMemoryEnabled = $('chkCrMemMaster').checked;
        if (mTab === 'cards') {
          cards.forEach((c, idx) => {
            const onEl = document.querySelector(`[data-crm-on="${idx}"]`);
            const tEl = document.querySelector(`[data-crm-title="${idx}"]`);
            const bEl = document.querySelector(`[data-crm-body="${idx}"]`);
            if (onEl) c.enabled = onEl.checked;
            if (tEl) c.title = tEl.value.trim();
            if (bEl) c.summary = bEl.value.trim();
          });
        } else if (mTab === 'sit') {
          if ($('inpCrMemSit')) mem.currentSituation = $('inpCrMemSit').value;
          if ($('inpCrMemLog')) mem.eventLog = $('inpCrMemLog').value;
          if ($('inpCrMemFore')) mem.foreshadowing = $('inpCrMemFore').value;
        } else if (mTab === 'rel') {
          mem.relations.forEach((r, idx) => {
            r.from = document.querySelector(`[data-crmr-from="${idx}"]`)?.value.trim() || '';
            r.to = document.querySelector(`[data-crmr-to="${idx}"]`)?.value.trim() || '';
            r.speech = document.querySelector(`[data-crmr-sp="${idx}"]`)?.value.trim() || '';
            r.relation = document.querySelector(`[data-crmr-rel="${idx}"]`)?.value.trim() || '';
            r.knows = document.querySelector(`[data-crmr-kn="${idx}"]`)?.value.trim() || '';
            r.secrets = document.querySelector(`[data-crmr-sec="${idx}"]`)?.value.trim() || '';
          });
        }
      };

      document.querySelectorAll('[data-crmtab]').forEach((b) => {
        b.onclick = () => {
          syncMemDom();
          mTab = b.dataset.crmtab;
          paint();
        };
      });
      $('btnCrMemOpenFullRph').onclick = async () => {
        syncMemDom();
        await S.saveRoom(room);
        openRpHelperModal('ltm');
      };
      $('btnCrMemAddCard')?.addEventListener('click', () => {
        syncMemDom();
        cards.unshift({ id: S.uid('ltm'), title: '', summary: '', enabled: true, updatedAt: Date.now() });
        paint();
      });
      $('btnCrMemAddRel')?.addEventListener('click', () => {
        syncMemDom();
        mem.relations.push({ from: '', to: persona.name, relation: '', speech: '', knows: '', secrets: '' });
        paint();
      });
      document.querySelectorAll('[data-crm-del]').forEach((b) => {
        b.onclick = () => {
          syncMemDom();
          cards.splice(Number(b.dataset.crmDel), 1);
          paint();
        };
      });
      document.querySelectorAll('[data-crmr-del]').forEach((b) => {
        b.onclick = () => {
          syncMemDom();
          mem.relations.splice(Number(b.dataset.crmrDel), 1);
          paint();
        };
      });
      $('btnCrMemAutoSum').onclick = async () => {
        if (!hasAnyLlmKey()) {
          closeModal();
          toast('먼저 [설정 → AI 연결]에서 API 키를 등록해 주세요.', 'warn');
          openSettingsModal('ai');
          return;
        }
        syncMemDom();
        const btn = $('btnCrMemAutoSum');
        btn.disabled = true;
        btn.textContent = '요약 중…';
        try {
          const res = await RP.organizeRoomMemory({
            story,
            room,
            persona,
            prefs: state.prefs,
            secrets: state.secrets,
            onStatus: (m) => toast(m, 'ok', 2200),
          });
          room.rpMemory = res.memory;
          room.rpMemoryEnabled = true;
          await S.saveRoom(room);
          renderActiveChatRoom();
          paint();
          toast(`요약 메모리 갱신 완료 (${res.usedChannel})`);
        } catch (err) {
          toast(err.message || '자동 요약 실패', 'err', 4200);
          btn.disabled = false;
          btn.textContent = '자동 요약';
        }
      };
      $('btnCrMemSave').onclick = async () => {
        syncMemDom();
        mem.updatedAt = Date.now();
        await S.saveRoom(room);
        closeModal();
        renderActiveChatRoom();
        toast('요약 메모리를 저장했어요.');
      };
    };

    paint();
  }

  function openCrackShortcutsGuideModal() {
    openModal(`
      <div class="modal-sheet" style="max-width:440px">
        <div class="modal-header">
          <h2>키보드 단축키</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content" style="gap:12px">
          <label style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:var(--panel-2);cursor:pointer">
            <div>
              <div style="font-weight:600;font-size:13px">Enter 키로 바로 전송</div>
              <div class="sub small">끄면 Enter는 줄바꿈으로 작동합니다.</div>
            </div>
            <input type="checkbox" class="switch" id="chkCrEnterSend" ${state.prefs.enterToSend !== false ? 'checked' : ''}>
          </label>
          <div class="sub-card" style="gap:8px;font-size:13px">
            <div style="display:flex;justify-content:space-between"><span>메시지 보내기</span><code>Enter</code></div>
            <div style="display:flex;justify-content:space-between"><span>줄바꿈</span><code>Shift + Enter</code></div>
            <div style="display:flex;justify-content:space-between"><span>상황·행동 지문 입력</span><code>*지문*</code></div>
            <div style="display:flex;justify-content:space-between"><span>단축어 실행</span><code>/단축어이름</code></div>
            <div style="display:flex;justify-content:space-between"><span>열린 모달 · 팝오버 닫기</span><code>Esc</code></div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn primary" style="width:100%" data-close-modal>확인</button>
        </div>
      </div>`);
    $('chkCrEnterSend')?.addEventListener('change', async (e) => {
      state.prefs.enterToSend = e.target.checked;
      await savePrefs();
    });
  }

  function openCrackRoomFolderModal(room) {
    const folders = Array.isArray(state.prefs.roomFolders) ? state.prefs.roomFolders : [];
    openModal(`
      <div class="modal-sheet narrow" style="max-width:400px">
        <div class="modal-header">
          <h2>보관함 지정</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content" style="gap:6px">
          <button type="button" class="nav-btn ${!room.folderId ? 'on' : ''}" data-pick-rmfld="">선택 안 함</button>
          ${folders
            .map(
              (f) =>
                `<button type="button" class="nav-btn ${room.folderId === f.id ? 'on' : ''}" data-pick-rmfld="${esc(f.id)}">${esc(
                  f.name
                )}</button>`
            )
            .join('')}
        </div>
        <div class="modal-footer" style="justify-content:space-between">
          <button type="button" class="btn soft" id="btnCrNewFldInModal">+ 새 보관함 만들기</button>
          <button type="button" class="btn" data-close-modal>닫기</button>
        </div>
      </div>`);

    document.querySelectorAll('[data-pick-rmfld]').forEach((b) => {
      b.onclick = async () => {
        room.folderId = b.dataset.pickRmfld;
        await S.saveRoom(room);
        closeModal();
        renderSidebarAndCounts();
        if (state.nav === 'chatroom') renderActiveChatRoom();
        toast(room.folderId ? '보관함에 담았어요.' : '보관함 지정을 해제했어요.');
      };
    });
    $('btnCrNewFldInModal').onclick = () => {
      closeModal();
      window.__openCreateFolderModal?.();
    };
  }

  function openCrackExportModal(story, room, persona) {
    openModal(`
      <div class="modal-sheet narrow" style="max-width:420px">
        <div class="modal-header">
          <h2>대화 내보내기</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content" style="gap:10px">
          <button type="button" class="btn primary" id="btnCrSendLibrary">크랙 라이브러리 서재로 보내기</button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <button type="button" class="btn" data-crexp-fmt="html">단행본 HTML</button>
            <button type="button" class="btn" data-crexp-fmt="epub">EPUB 전자책</button>
            <button type="button" class="btn" data-crexp-fmt="txt">TXT 텍스트</button>
            <button type="button" class="btn" data-crexp-fmt="json">원본 JSON</button>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" style="width:100%" data-close-modal>닫기</button>
        </div>
      </div>`);
    $('btnCrSendLibrary').onclick = async () => {
      const res = await FX.sendToCrackLibrary(story, room, persona, state.prefs.crackLibraryUrl);
      toast(res.mode === 'direct' ? '크랙 라이브러리 서재로 전송했어요!' : '서재 호환 파일을 저장했어요!');
    };
    document.querySelectorAll('[data-crexp-fmt]').forEach((b) => {
      b.onclick = () => FX.exportRoomLog(b.dataset.crexpFmt, story, room, persona);
    });
  }

  function renderChatDrawer() {
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const { room, story, persona, startSet } = ctxObj;
    const { mem, flags } = ensureRoomMemoryAndFlags(room);
    const body = $('drawerBody');
    const p = state.prefs;
    const folders = Array.isArray(p.roomFolders) ? p.roomFolders : [];

    const thumbEl = $('drawerStoryThumb');
    if (thumbEl) {
      const resolvedCover = resolveStoryCoverUrl(story);
      thumbEl.style.cssText = resolvedCover ? '' : `background:${pickCoverGradient(story.title || room.title)}`;
      thumbEl.innerHTML = resolvedCover ? renderCoverMediaHtml(resolvedCover, story.title) : '';
      thumbEl.onclick = () => {
        if (story.id) openStoryStartModal(story.id);
      };
    }
    if ($('drawerEpisodeTitle')) $('drawerEpisodeTitle').textContent = getCleanRoomTitleInfo(room, story).title;
    if ($('drawerStartMeta')) $('drawerStartMeta').textContent = room.startSetName || startSet?.name || '기본 시작';

    if (state.drawerSubView === 'events') {
      const unlocked = L.findUnlockedEvents(story, room, startSet?.name);
      body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:6px">
          <button type="button" class="btn sm" id="btnDrBackMenu">← 채팅방 설정</button>
          <strong style="font-size:13.5px">스토리 이벤트</strong>
        </div>
        ${
          !unlocked.length
            ? `<div class="sub small" style="padding:18px 8px;text-align:center">현재 열려 있는 이벤트가 없습니다.</div>`
            : unlocked
                .map(
                  (ev, idx) => `
                <div class="sub-card" style="padding:11px;gap:6px">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong style="font-size:13px">${ev.hidden ? '숨겨진 이벤트' : esc(ev.name)}</strong>
                    <button type="button" class="btn sm soft" data-trigger-ev="${idx}">이번 턴 진행</button>
                  </div>
                  <div class="sub small">${esc(ev.hidden ? '조건을 만족하면 열려요.' : ev.hint || ev.condition)}</div>
                </div>`
                )
                .join('')
        }`;
      $('btnDrBackMenu').onclick = () => {
        state.drawerSubView = '';
        renderChatDrawer();
      };
      body.querySelectorAll('[data-trigger-ev]').forEach((b) => {
        b.onclick = () => {
          const ev = unlocked[Number(b.dataset.triggerEv)];
          if (ev) executeChatTurn({ userText: $('chatInput').value.trim(), isContinue: !$('chatInput').value.trim(), forcedEvent: ev });
          $('chatInput').value = '';
        };
      });
      return;
    }

    const stats = RP.getMemoryInjectionStats(room, story, persona, p);
    const mediaEntries = Object.entries(story.mediaMap || {});
    const evCnt = (story.events || []).length;
    const hasPlayGuide = Boolean((startSet?.playGuide || story?.description || story?.summary || '').trim() || (story?.shortcuts || []).length);
    const noteTrimLen = String(room.userNote || '').trim().length;
    const noteStatus = !noteTrimLen ? '미입력' : flags.useUserNote ? `${noteTrimLen.toLocaleString()}자` : '꺼짐';
    const memStatus =
      room.rpMemoryEnabled === false
        ? '꺼짐'
        : stats.cardsActive > 0
        ? `${stats.cardsActive}개`
        : mem.lastSummarizedTurn
        ? `${mem.lastSummarizedTurn}턴`
        : '켜짐';
    const lenShortMap = {
      dearest_1500: '길게',
      crack_std: '길게',
      mid_1200: '보통',
      compact: '짧게',
      long: '장문',
      free: '자유',
    };
    const thinkShortMap = { low: '낮게', medium: '보통', high: '깊게' };
    const proseChoice = PROSE_STYLE_CHOICES.find((c) => c.key === (room.proseStylePreset || p.proseStylePreset || 'default')) || PROSE_STYLE_CHOICES[0];
    const curMode = CHAT_VIEW_MODES[p.chatViewMode] ? p.chatViewMode : 'crack_light';
    const curChatUi = p.crackChatUi === 'bubble' ? 'bubble' : 'novel';
    const antiImpOn = room.preventUserImpersonation !== false && (p.commonRules?.enabled ?? true) !== false;
    const autoSafetyStory = Boolean(
      story?.safetyMode === true || /全年齡|전연령:\s*성행위|^\[세이프티\]/m.test(story?.mainPrompt || '')
    );
    const crackSafetyOn = room.crackSafetyMode !== undefined ? Boolean(room.crackSafetyMode) : autoSafetyStory;
    const activeFldName = folders.find((f) => f.id === room.folderId)?.name || '선택 안 함';

    body.innerHTML = `
      ${
        mediaEntries.length
          ? `<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 8px 2px">
              <span class="drawer-sec-label" style="padding:0;margin:0">미디어 보관함 (${mediaEntries.length})</span>
              <button type="button" class="tbtn small" id="drBtnMediaAll" style="font-size:11.5px;min-height:22px;padding:0 6px">전체 보기 ›</button>
            </div>
            <div class="cr-drawer-media-strip" id="drMediaStrip">
              ${mediaEntries
                .slice(0, 14)
                .map(
                  ([k, url]) =>
                    `<img src="${esc(url)}" alt="${esc(k)}" title="${esc(k.replace(/::/g, ' · '))}" class="cr-drawer-media-thumb" data-dr-zoom="${esc(
                      url
                    )}" loading="lazy">`
                )
                .join('')}
            </div>
            <div class="cr-drawer-divider"></div>`
          : ''
      }

      <div class="drawer-sec-label">채팅방 설정</div>
      <div class="drawer-flat-list">
        <button type="button" class="drawer-flat-row" id="drMenuPlayGuide">
          <span class="drawer-row-left">${CRACK_ICONS.guide}<span>플레이 가이드</span></span>
          <span class="drawer-row-right">${hasPlayGuide ? '보기 ›' : '›'}</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuPersona">
          <span class="drawer-row-left">${UI_ICONS.user}<span>대화 프로필</span></span>
          <span class="drawer-row-right" style="display:inline-flex;align-items:center;gap:5px">
            ${
              persona?.avatarUrl
                ? `<img src="${esc(persona.avatarUrl)}" alt="" style="width:18px;height:18px;border-radius:9999px;object-fit:cover">`
                : ''
            }
            <span>${esc(persona?.name || '유저')}</span>
            <span>›</span>
          </span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuUserNote">
          <span class="drawer-row-left">${UI_ICONS.note}<span>유저 노트</span></span>
          <span class="drawer-row-right">${esc(noteStatus)} ›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuLengthThink">
          <span class="drawer-row-left">${UI_ICONS.length}<span>답변 길이 및 생각 조절</span></span>
          <span class="drawer-row-right">${esc(lenShortMap[p.replyLengthMode] || '길게')} · ${esc(thinkShortMap[p.thinkLevel] || '보통')} ›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuProseStyle">
          <span class="drawer-row-left">${CRACK_ICONS.penStyle}<span>문체 변경</span></span>
          <span class="drawer-row-right">${esc(proseChoice.label)} ›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuMemory">
          <span class="drawer-row-left">${UI_ICONS.memory}<span>요약 메모리</span></span>
          <span class="drawer-row-right">${esc(memStatus)} ›</span>
        </button>
        ${
          evCnt
            ? `<button type="button" class="drawer-flat-row" id="drMenuEvents">
                <span class="drawer-row-left">${UI_ICONS.event}<span>스토리 이벤트</span></span>
                <span class="drawer-row-right">${evCnt}개 ›</span>
              </button>`
            : ''
        }
        <button type="button" class="drawer-flat-row" id="drMenuShortcutsGuide">
          <span class="drawer-row-left">${CRACK_ICONS.keyboard}<span>키보드 단축키</span></span>
          <span class="drawer-row-right">›</span>
        </button>
      </div>

      <div class="cr-drawer-divider"></div>
      <div class="drawer-sec-label">스토리 고급 설정</div>
      <div class="drawer-flat-list">
        <label class="drawer-flat-row" style="cursor:pointer" title="켜면 크랙 순정 세이프티 영문 거절 지침이 적용되며, 언세이프티(성인) 작품에서는 끄고 플레이합니다">
          <span class="drawer-row-left">${UI_ICONS.shield}<span>세이프티</span></span>
          <input type="checkbox" class="switch" id="drChkCrackSafety" ${crackSafetyOn ? 'checked' : ''}>
        </label>
        <label class="drawer-flat-row" style="cursor:pointer">
          <span class="drawer-row-left">${UI_ICONS.shield}<span>유저 사칭 방지</span></span>
          <input type="checkbox" class="switch" id="drChkAntiImp" ${antiImpOn ? 'checked' : ''}>
        </label>
      </div>

      <div class="cr-drawer-divider"></div>
      <div class="drawer-sec-label">전체 설정</div>
      <div class="drawer-flat-list">
        <div class="drawer-flat-row" style="cursor:default">
          <span class="drawer-row-left">${UI_ICONS.sun}<span>화면 모드</span></span>
          <div class="seg" id="drSegChatMode" style="padding:2px;flex-wrap:nowrap;flex:none">
            <button type="button" class="${curMode === 'crack_light' ? 'on' : ''}" data-cmode="crack_light" style="padding:3px 6px;font-size:11px;white-space:nowrap">라이트</button>
            <button type="button" class="${curMode === 'crack_dark' ? 'on' : ''}" data-cmode="crack_dark" style="padding:3px 6px;font-size:11px;white-space:nowrap">다크</button>
            <button type="button" class="${curMode === 'pastel_theme' ? 'on' : ''}" data-cmode="pastel_theme" style="padding:3px 6px;font-size:11px;white-space:nowrap">홈피</button>
          </div>
        </div>
        <div class="drawer-flat-row" style="cursor:default">
          <span class="drawer-row-left">${CRACK_ICONS.uiLayout}<span>대화 UI</span></span>
          <div class="seg" id="drSegCrackUi" style="padding:2px">
            <button type="button" class="${curChatUi === 'novel' ? 'on' : ''}" data-cui="novel" style="padding:3px 8px;font-size:11.5px">소설형</button>
            <button type="button" class="${curChatUi === 'bubble' ? 'on' : ''}" data-cui="bubble" style="padding:3px 8px;font-size:11.5px">채팅형</button>
          </div>
        </div>
        <button type="button" class="drawer-flat-row" id="drMenuFont">
          <span class="drawer-row-left">${UI_ICONS.font}<span>글꼴</span></span>
          <span class="drawer-row-right">${esc(FONT_LABELS[p.fontFamily] || '프리텐다드')} · ${p.fontSize}px ›</span>
        </button>
        <label class="drawer-flat-row" style="cursor:pointer">
          <span class="drawer-row-left">${UI_ICONS.image}<span>상황 미디어 보기</span></span>
          <input type="checkbox" class="switch" id="drChkInlineImg" ${p.showSituationImages !== false ? 'checked' : ''}>
        </label>
      </div>

      <div class="cr-drawer-divider"></div>
      <div class="cr-drawer-meta-row">
        <span>시작설정</span>
        <strong>${esc(room.startSetName || startSet?.name || '기본 시작')}</strong>
      </div>
      <div class="drawer-flat-list">
        <button type="button" class="drawer-flat-row" id="drMenuFolderPick">
          <span class="drawer-row-left">${UI_ICONS.folder}<span>보관함</span></span>
          <span class="drawer-row-right">${esc(activeFldName)} ›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuExport">
          <span class="drawer-row-left">${UI_ICONS.download}<span>대화 내보내기</span></span>
          <span class="drawer-row-right">TXT · EPUB ›</span>
        </button>
      </div>`;

    $('drBtnMediaAll')?.addEventListener('click', () => openCrackMediaGalleryModal(story));
    body.querySelectorAll('[data-dr-zoom]').forEach((img) => {
      img.onclick = () => openImageLightbox(img.dataset.drZoom);
    });
    $('drMenuPlayGuide')?.addEventListener('click', () => openCrackPlayGuideModal(story, startSet));
    $('drMenuPersona').onclick = () => openCrackPersonaModal(room);
    $('drMenuUserNote').onclick = () => openCrackUserNoteModal(room, story);
    $('drMenuLengthThink').onclick = () => openCrackLengthThinkModal();
    $('drMenuProseStyle').onclick = () => openCrackProseStyleModal(room);
    $('drMenuMemory').onclick = () => openCrackSummaryMemoryModal(room, story, persona);
    $('drMenuEvents')?.addEventListener('click', () => {
      state.drawerSubView = 'events';
      renderChatDrawer();
    });
    $('drMenuShortcutsGuide').onclick = () => openCrackShortcutsGuideModal();
    $('drMenuFont').onclick = () => openCrackFontModal();
    $('drMenuFolderPick').onclick = () => openCrackRoomFolderModal(room);
    $('drMenuExport').onclick = () => openCrackExportModal(story, room, persona);

    $('drSegChatMode').querySelectorAll('[data-cmode]').forEach((b) => {
      b.onclick = async () => {
        p.chatViewMode = b.dataset.cmode;
        await savePrefs();
        renderSidebarAndCounts();
        renderActiveChatRoom();
      };
    });
    $('drSegCrackUi')?.querySelectorAll('[data-cui]').forEach((b) => {
      b.onclick = async () => {
        p.crackChatUi = b.dataset.cui;
        await savePrefs();
        renderActiveChatRoom();
      };
    });
    $('drChkInlineImg').onchange = async (e) => {
      p.showSituationImages = e.target.checked;
      await savePrefs();
      renderActiveChatRoom();
    };
    $('drChkCrackSafety')?.addEventListener('change', async (e) => {
      room.crackSafetyMode = e.target.checked;
      await S.saveRoom(room);
      toast(
        e.target.checked
          ? '세이프티 모드를 켰어요 (크랙 순정 세이프티 영문 지침 적용).'
          : '세이프티 모드를 껐어요 (언세이프티 · 성인 서사 허용).'
      );
    });
    $('drChkAntiImp').onchange = async (e) => {
      room.preventUserImpersonation = e.target.checked;
      if (e.target.checked && p.commonRules?.enabled === false) {
        p.commonRules = { ...L.DEFAULT_COMMON_RULES_CFG, ...(p.commonRules || {}), enabled: true };
        await savePrefs();
      }
      await S.saveRoom(room);
      toast(e.target.checked ? '유저 사칭 방지를 켰어요.' : '유저 사칭 방지를 껐어요.');
    };
  }

  // ==================== 원본 크랙 RP 도우미 v3.1.12 macOS Sequoia 창 1:1 이식 (.rph-sw-shell) ====================
  function openRpHelperModal(initialTab = 'status') {
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const { room, story, persona, startSet } = ctxObj;
    ensureRoomMemoryAndFlags(room);
    room.lorebook = Array.isArray(room.lorebook) ? room.lorebook : [];
    room.rpCoachMsgs = Array.isArray(room.rpCoachMsgs) ? room.rpCoachMsgs : [];

    let curTab = initialTab || 'status';
    let oocFilterCat = '전체';
    let expandedPreviewKey = '';
    let coachBusyAbort = null;

    const buildSafePromptPreview = () => {
      const actVal = String(state.prefs.activeModel || 'gemini:gemini-4-neon');
      const colonIdx = actVal.indexOf(':');
      const fakeSpec =
        colonIdx >= 0
          ? { provKey: actVal.slice(0, colonIdx), model: actVal.slice(colonIdx + 1) }
          : { provKey: 'gemini', model: 'gemini-4-neon' };
      try {
        return L.assemblePromptPayload({
          story,
          room,
          persona,
          prefs: state.prefs,
          spec: fakeSpec,
          extraUserText: ($('chatInput')?.value || '').trim(),
          isContinue: false,
        });
      } catch (_) {
        return { systemTop: '', bottomForce: '', messages: [] };
      }
    };

    const paintRph = () => {
      const { mem, flags } = ensureRoomMemoryAndFlags(room);
      const stats = RP.getMemoryInjectionStats(room, story, persona, state.prefs);
      const macroCtx = { userName: persona.name || '유저', charName: story.title || '캐릭터' };
      const isRphDark =
        (isCrackShell() && state.prefs.chatViewMode === 'crack_dark') ||
        (!isCrackShell() && state.prefs.theme === 'dark');

      const tabMeta = {
        status: ['홈 · 주입 현황', '이번 턴 AI에게 실제로 전달되는 모든 기억·지침과 글자 수를 투명하게 확인하고 켜고 끕니다'],
        ltm: ['요약 메모리', '대화가 길어져도 잊지 말아야 할 핵심 사건 카드를 20자 제목 · 300자 요약으로 관리합니다'],
        threads: ['복선 · 약속', '아직 회수되지 않은 약속·기한·단서·비밀을 따로 못 박아 AI가 잊지 않게 합니다'],
        relations: ['인물 · 관계 (독심 방지)', '인물이 직접 확인해 아는 사실과 아직 모르는 비밀을 분리해 전지적 독심을 차단합니다'],
        lore: ['방 자료집 · 백업', '특정 키워드가 나올 때만 주입되는 자료 카드와 크랙 RP 도우미(.json) 백업 호환'],
        tuning: ['답변 보정 · 다시쓰기', '매 턴 자동 주입되는 서사·문체 보호 규칙을 항목별로 조절하거나 직전 답변을 다시 씁니다'],
        write: ['내 글 보내기 (숨김 OOC)', '채팅창을 더럽히지 않고 이번 1턴에만 AI에게 은밀하게 연출 지시를 보냅니다'],
        coach: ['RP 상담', '현재 작품 설정과 장기 기억을 모두 읽은 AI 코치에게 다음 대사나 전개를 상담합니다'],
        guide: ['사용법 안내', '크랙 RP 도우미가 무엇을 어떻게 주입하는지 처음 보는 분도 1분 만에 이해하는 가이드'],
      };

      let bodyHtml = '';

      if (curTab === 'status') {
        const memPreview = RP.buildMemoryPromptBlock(room, macroCtx);
        const totalAll = Math.max(1, stats.totalSystemInjectedChars);
        const segRules = stats.commonRuleChars + stats.tuningChars;
        const segMem = stats.memoryOnlyChars;
        const segPersona = stats.personaChars;
        const segWorld = stats.storyChars + stats.startSitChars;
        const pct = (n) => Math.max(n > 0 ? 4 : 0, Math.round((n / totalAll) * 100));

        const getRawPreviewForKey = (k) => {
          if (k === 'full_xml') {
            const pld = buildSafePromptPreview();
            return `[1. 상단 고정 시스템 프롬프트 (KV 캐시 구간)]\n${pld.systemTop || '(비어 있음)'}\n\n[2. 최하단 절취선 이후 동적 지침 (Post-History)]\n${
              pld.bottomForce || '(비어 있음)'
            }`;
          }
          if (k === 'rules') {
            const cr = { ...L.DEFAULT_COMMON_RULES_CFG, ...(state.prefs.commonRules || {}) };
            if (cr.enabled === false) return '(현재 공통 서사·문체 보호 지침이 꺼져 있습니다.)';
            const B = L.DEAREST_COMMON_SYSTEM_BLOCKS;
            return [
              cr.roleBoundary !== false ? B.roleBoundary.top : '',
              cr.authorOocConsistency !== false ? B.authorOocConsistency.top : '',
              cr.progressionEnding !== false ? B.progressionEnding.top : '',
              cr.proseHygiene !== false ? B.proseHygiene.top : '',
              cr.adultPacing !== false ? B.adultPacing.top : '',
            ]
              .filter(Boolean)
              .join('\n\n');
          }
          if (k === 'tuning') {
            const pld = buildSafePromptPreview();
            const m = (pld.systemTop || '').match(/<model_calibration[\s\S]*?<\/model_calibration>/);
            return m ? m[0] : '(현재 모델별 편향 보정이 꺼져 있습니다.)';
          }
          if (k === 'cards' || k === 'sit' || k === 'rel') {
            return memPreview || '(아직 저장되어 전달 중인 장기 기억 텍스트가 없습니다. [지금 대화 요약]을 누르거나 직접 카드를 추가해 보세요.)';
          }
          if (k === 'lore') {
            const activeRoomCards = (room.lorebook || []).filter((c) => c && c.enabled !== false && c.body);
            const kwCnt = (story.keywordBook || []).length;
            return (
              (activeRoomCards.length
                ? activeRoomCards.map((c) => `[${c.title || '자료'}] (키워드: ${(c.keywords || []).join(', ') || '상시'})\n${c.body}`).join('\n\n')
                : '(이 방에 추가된 자료집 카드가 없습니다.)') +
              (kwCnt ? `\n\n[작품 내장 키워드북 ${kwCnt}개 등록됨 — 대화에 해당 키워드 등장 시 자동 주입]` : '')
            );
          }
          if (k === 'persona') {
            return `[내 대화 프로필]\n${stats.personaText || '(비어 있음)'}\n\n[이 방 유저노트 (${flags.useUserNote ? '반영 중' : '꺼짐'})]\n${
              stats.noteText || '(미입력)'
            }`;
          }
          if (k === 'world') {
            return `[작품 세계관·캐릭터 설정]\n${(story.mainPrompt || '').slice(0, 1800)}${
              (story.mainPrompt || '').length > 1800 ? '\n…(이하 생략 · 위 [전문 열람]에서 전체 확인 가능)' : ''
            }\n\n[시작 상황 (${startSet?.name || '기본'})]\n${startSet?.situation || '(없음)'}`;
          }
          return '';
        };

        const renderInjectRow = ({ key, dotVar, title, chars, active, desc, swId = '', jumpTab = '', extraBtnId = '', extraBtnLbl = '' }) => {
          const isOpen = expandedPreviewKey === key;
          const sharePct = active && chars > 0 ? Math.max(1, Math.round((chars / totalAll) * 100)) : 0;
          return `
          <div class="sw-row sw-catrow" style="flex-direction:column;align-items:stretch;gap:0;padding:0 14px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%">
              <button type="button" class="sw-catbtn" data-rph-preview="${key}" title="클릭하여 실제 주입 원문 열기/닫기">
                <span class="sw-dot" style="background:${dotVar}"></span>
                <div class="sw-rm">
                  <div class="sw-t">${esc(title)}</div>
                  <div class="sw-sub">${esc(desc)}</div>
                </div>
                <span class="sw-val">${active ? `${chars.toLocaleString()}자${sharePct ? ` · ${sharePct}%` : ''}` : '꺼짐'}</span>
                <span class="sw-chev ${isOpen ? 'open' : ''}">›</span>
              </button>
              ${swId ? `<input type="checkbox" class="sw-sw" id="${swId}" ${active ? 'checked' : ''}>` : `<span class="sw-sw-gap"></span>`}
            </div>
            ${
              isOpen
                ? `<div style="padding:2px 0 12px 19px;display:flex;flex-direction:column;gap:8px">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                      <span class="sw-sub">실제 AI 전송 원문</span>
                      <div style="display:flex;gap:6px">
                        ${jumpTab ? `<button type="button" class="sw-btn" data-rph-jump="${jumpTab}">세부 설정 편집 ›</button>` : ''}
                        ${extraBtnId ? `<button type="button" class="sw-btn" id="${extraBtnId}">${esc(extraBtnLbl)} ›</button>` : ''}
                      </div>
                    </div>
                    <pre class="sw-pre">${esc(getRawPreviewForKey(key))}</pre>
                  </div>`
                : ''
            }
          </div>`;
        };

        bodyHtml = `
          <div class="sw-sec-h">
            <span>보내기 · 자동 정리</span>
            <button type="button" class="sw-btn" data-rph-jump="guide">처음이면? 1분 사용법 ›</button>
          </div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">AI에게 장기 기억 보내기</div>
                <div class="sw-sub">${
                  stats.masterOn
                    ? '켜짐 · 요약 메모리·현재 상황·인물 관계를 매 턴 장기 기억 블록으로 전달합니다'
                    : '꺼짐 · 오른쪽 스위치를 켜면 저장된 장기 기억을 AI에게 전달합니다'
                }</div>
              </div>
              <input type="checkbox" class="sw-sw" id="rphSwMaster" ${stats.masterOn ? 'checked' : ''}>
            </div>

            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">대화 자동 요약 정리</div>
                <div class="sw-sub">마지막 정리: ${stats.lastSummarizedTurn}턴 · 일정 턴마다 요약 메모리와 관계도를 자동 갱신합니다</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <select class="sw-inp" id="rphSelAutoEvery" style="width:118px;height:28px;padding:2px 8px">
                  <option value="0" ${!state.prefs.rpAutoEveryTurns ? 'selected' : ''}>수동 실행</option>
                  <option value="5" ${Number(state.prefs.rpAutoEveryTurns) === 5 ? 'selected' : ''}>5턴마다 자동</option>
                  <option value="10" ${Number(state.prefs.rpAutoEveryTurns) === 10 ? 'selected' : ''}>10턴마다 자동</option>
                  <option value="15" ${Number(state.prefs.rpAutoEveryTurns) === 15 ? 'selected' : ''}>15턴마다 자동</option>
                  <option value="20" ${Number(state.prefs.rpAutoEveryTurns) === 20 ? 'selected' : ''}>20턴마다 자동</option>
                </select>
                <button type="button" class="sw-btn pri" id="rphBtnAutoSumNow">지금 대화 요약</button>
              </div>
            </div>

            <div class="sw-row sw-stack">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                <div class="sw-rm">
                  <div class="sw-t">이번 턴 AI에게 전송되는 전체 시스템 프롬프트 (XML 전문)</div>
                  <div class="sw-sub">RP 도우미와 작품 설정이 실제로 어떤 XML 구조로 합쳐져 들어가는지 날것 그대로 확인합니다</div>
                </div>
                <button type="button" class="sw-btn" data-rph-preview="full_xml">${
                  expandedPreviewKey === 'full_xml' ? '전문 닫기' : '전문 열람 ›'
                }</button>
              </div>
              ${expandedPreviewKey === 'full_xml' ? `<pre class="sw-pre">${esc(getRawPreviewForKey('full_xml'))}</pre>` : ''}
            </div>
          </div>

          <div class="sw-sec-h">
            <span>무엇이 들어갔나 (항목별 주입 내역 · 원문 열람 · 개별 ON/OFF)</span>
          </div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-big">
                <b>총 ${stats.totalSystemInjectedChars.toLocaleString()}자</b>
                <span>이번 턴 AI 주입 중 (RP 기억·노트 ${stats.memoryOnlyChars.toLocaleString()}자 · 서사 규칙 ${segRules.toLocaleString()}자 · 프로필·작품 ${(
                  segPersona + segWorld
                ).toLocaleString()}자)</span>
              </div>
              <div class="sw-bar" title="항목별 주입 비중">
                ${segRules > 0 ? `<span style="width:${pct(segRules)}%;background:var(--sw-b1)"></span>` : ''}
                ${segMem > 0 ? `<span style="width:${pct(segMem)}%;background:var(--sw-b2)"></span>` : ''}
                ${segPersona > 0 ? `<span style="width:${pct(segPersona)}%;background:var(--sw-b3)"></span>` : ''}
                ${segWorld > 0 ? `<span style="width:${pct(segWorld)}%;background:var(--sw-b4)"></span>` : ''}
              </div>
              <div class="sw-sub">각 항목 줄을 누르면 이번 턴 AI에게 실제로 들어가는 원문 텍스트를 한 글자도 빠짐없이 열람할 수 있습니다.</div>
            </div>

            ${renderInjectRow({
              key: 'rules',
              dotVar: 'var(--sw-b1)',
              title: '공통 서사 · 문체 보호 규칙',
              chars: stats.commonRuleChars,
              active: stats.commonOn,
              desc: stats.commonOn
                ? `활성(${stats.commonActiveNames.join(' · ')})`
                : '꺼짐 — 작품 원본 프롬프트만 전달합니다',
              swId: 'rphSwCommonRules',
              jumpTab: 'tuning',
            })}

            ${renderInjectRow({
              key: 'tuning',
              dotVar: 'var(--sw-b1)',
              title: `모델별 편향 보정 (${stats.tuningLabel})`,
              chars: stats.tuningChars,
              active: stats.tuningChars > 0,
              desc: '선택한 AI 모델 고유의 요약병·과잉순화·번역투 습관 자동 교정',
              jumpTab: 'tuning',
            })}

            ${renderInjectRow({
              key: 'cards',
              dotVar: 'var(--sw-b2)',
              title: `요약 메모리 카드 (활성 ${stats.cardsActive}/${stats.cardsTotal}장)`,
              chars: stats.cardsChars,
              active: stats.masterOn && flags.useSummaryCards,
              desc: '이전 대화가 컨텍스트 창 밖으로 밀려나도 핵심 사건·약속을 고정 주입',
              swId: 'rphSwCards',
              jumpTab: 'ltm',
            })}

            ${renderInjectRow({
              key: 'sit',
              dotVar: 'var(--sw-b2)',
              title: '현재 상황 · 사건 일지 · 복선 동기화',
              chars: stats.sitChars + stats.anchorChars,
              active: stats.masterOn && flags.useSituation,
              desc: '현재 날짜·장소·직전 HUD 상태 주석과 시간순 사건 일지·미회수 복선',
              swId: 'rphSwSit',
              jumpTab: 'threads',
            })}

            ${renderInjectRow({
              key: 'rel',
              dotVar: 'var(--sw-b2)',
              title: `인물 관계 · 인지 격리 (${stats.relCount}명)`,
              chars: stats.relChars,
              active: stats.masterOn && flags.useRelations,
              desc: '인물이 직접 보고 들어 아는 사실과 모르는 비밀을 분리해 전지적 독심 차단',
              swId: 'rphSwRel',
              jumpTab: 'relations',
            })}

            ${renderInjectRow({
              key: 'lore',
              dotVar: 'var(--sw-b3)',
              title: `방 자료집 · 키워드북 (방 ${stats.loreCount}장 · 작품 ${(story.keywordBook || []).length}개)`,
              chars: stats.loreChars,
              active: flags.useLorebook,
              desc: '대화에 특정 단어가 등장한 턴에만 절취선 아래에 동적 주입',
              swId: 'rphSwLore',
              jumpTab: 'lore',
            })}

            ${renderInjectRow({
              key: 'persona',
              dotVar: 'var(--sw-b3)',
              title: `내 대화 프로필 (${persona.name || '유저'}) · 유저노트`,
              chars: stats.personaChars + (flags.useUserNote ? stats.noteChars : 0),
              active: flags.useUserNote || stats.personaChars > 0,
              desc: `내 프로필 ${stats.personaChars.toLocaleString()}자 · 이 방 유저노트 ${
                flags.useUserNote ? `${stats.noteChars.toLocaleString()}자 반영 중` : '꺼짐'
              }`,
              swId: 'rphSwNote',
              extraBtnId: 'rphBtnEditUserNoteModal',
              extraBtnLbl: '유저노트 편집',
            })}

            ${renderInjectRow({
              key: 'world',
              dotVar: 'var(--sw-b4)',
              title: '작품 세계관 · 시작 상황',
              chars: stats.storyChars + stats.startSitChars,
              active: stats.storyChars + stats.startSitChars > 0,
              desc: `작품 프롬프트 ${stats.storyChars.toLocaleString()}자 · 시작 설정(${startSet?.name || '기본'}) ${stats.startSitChars.toLocaleString()}자`,
            })}
          </div>`;
      } else if (curTab === 'ltm') {
        const cards = mem.summaryCards;
        bodyHtml = `
          <div class="sw-sec-h">
            <span>장기 기억 카드 (${cards.length}장)</span>
            <div style="display:flex;gap:6px">
              <button type="button" class="sw-btn pri" id="rphBtnRunSumInLtm">자동 요약으로 갱신</button>
              <button type="button" class="sw-btn" id="rphBtnAddCard">+ 카드 추가</button>
            </div>
          </div>
          <div class="sw-grp">
            ${
              !cards.length
                ? `<div class="sw-row"><div class="sw-sub">저장된 요약 메모리 카드가 없습니다. 위 <b>[자동 요약으로 갱신]</b>이나 <b>[+ 카드 추가]</b>를 눌러 보세요.</div></div>`
                : cards
                    .map(
                      (c, idx) => `
                    <div class="sw-row sw-stack">
                      <div style="display:flex;align-items:center;gap:8px">
                        <input type="checkbox" class="sw-sw" data-ltm-on="${idx}" ${c.enabled !== false ? 'checked' : ''} title="이 카드 AI 전달 켜기/끄기">
                        <input class="sw-inp" data-ltm-title="${idx}" maxlength="24" value="${esc(c.title || '')}" placeholder="기억 제목 (20자 이내)" style="font-weight:700;flex:1">
                        <button type="button" class="sw-btn danger" data-ltm-del="${idx}">삭제</button>
                      </div>
                      <textarea class="sw-inp" data-ltm-sum="${idx}" rows="2" maxlength="340" placeholder="핵심 사실 · 관계 변화 · 약속 (300자 이내 평서문)">${esc(
                        c.summary || ''
                      )}</textarea>
                    </div>`
                    )
                    .join('')
            }
          </div>

          <div class="sw-sec-h"><span>현재 상황 · 사건 일지 · 연표</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-t">현재 상황 (시점 · 장소 · 직전 맥락)</div>
              <textarea class="sw-inp" id="rphInpCurSit" rows="2" placeholder="예: 2026년 11월 14일 밤 · 자취방 거실. 비를 맞고 들어온 그에게 수건을 건넨 직후.">${esc(
                mem.currentSituation || ''
              )}</textarea>
            </div>
            <div class="sw-row sw-stack">
              <div class="sw-t">주요 사건 일지 (시간순 누적)</div>
              <textarea class="sw-inp" id="rphInpEvLog" rows="4" placeholder="• 핵심 사건들을 시간순 불릿으로 정리합니다.">${esc(
                mem.eventLog || ''
              )}</textarea>
            </div>
            <div class="sw-row sw-stack">
              <div class="sw-t">연표 (날짜별 이정표 · 선택)</div>
              <textarea class="sw-inp" id="rphInpTimeline" rows="2" placeholder="• 11.02 첫 재회 / 11.10 계약 성립">${esc(
                mem.timeline || ''
              )}</textarea>
            </div>
          </div>`;
      } else if (curTab === 'threads') {
        bodyHtml = `
          <div class="sw-sec-h">
            <span>미회수 복선 · 약속 · 기한</span>
            <button type="button" class="sw-btn" id="rphBtnAddThreadBullet">+ 항목 줄 추가</button>
          </div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-sub">AI는 대화가 15~20턴만 지나도 "이번 주말에 보자고 한 약속"이나 "서랍 속에 숨겨 둔 물건"을 잊기 쉽습니다. 여기에 적어 두면 회수될 때까지 매 턴 AI에게 상기시킵니다.</div>
              <textarea class="sw-inp" id="rphInpForeOnly" rows="9" placeholder="• 토요일 저녁 7시에 역 앞 카페에서 만나기로 약속함 (아직 도래 전)\n• 주인공의 왼쪽 손목 흉터의 진짜 이유를 상대는 아직 모름\n• 빌려 간 만년필을 다음 주에 돌려주기로 함">${esc(
                mem.foreshadowing || ''
              )}</textarea>
            </div>
          </div>`;
      } else if (curTab === 'relations') {
        const rels = mem.relations;
        bodyHtml = `
          <div class="sw-sec-h">
            <span>인물별 관계 · 인지 격리 (${rels.length}명)</span>
            <button type="button" class="sw-btn pri" id="rphBtnAddRel">+ 인물 추가</button>
          </div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-sub"><b>왜 필요한가요?</b> AI는 서술자 지문이나 내 프로필에 적힌 비밀을 등장인물이 이미 알고 있는 것처럼 말하는(독심) 실수를 자주 합니다. 각 인물의 <b>아는 사실</b>과 <b>모르는 비밀</b>을 갈라 적어 두면 독심을 강력하게 막아 줍니다.</div>
            </div>
            ${
              !rels.length
                ? `<div class="sw-row"><div class="sw-sub">등록된 인물이 없습니다. <b>[+ 인물 추가]</b> 또는 <b>[홈 › 지금 대화 요약]</b>을 눌러 보세요.</div></div>`
                : rels
                    .map(
                      (r, idx) => `
                    <div class="sw-row sw-stack">
                      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                        <input class="sw-inp" data-rrel-from="${idx}" value="${esc(r.from || '')}" placeholder="인물 이름" style="max-width:150px;font-weight:700">
                        <span class="sw-sub">→</span>
                        <input class="sw-inp" data-rrel-to="${idx}" value="${esc(r.to || persona.name)}" placeholder="상대" style="max-width:130px">
                        <input class="sw-inp" data-rrel-sp="${idx}" value="${esc(r.speech || '')}" placeholder="호칭 · 말투 (예: 반말, 이름 호출)" style="flex:1;min-width:140px">
                        <button type="button" class="sw-btn danger" data-rrel-del="${idx}">삭제</button>
                      </div>
                      <input class="sw-inp" data-rrel-desc="${idx}" value="${esc(r.relation || '')}" placeholder="현재 관계 · 감정선 (예: 겉으로는 무심한 척하나 속으로는 신경 쓰는 구남친)">
                      <input class="sw-inp" data-rrel-knows="${idx}" value="${esc(r.knows || '')}" placeholder="아는 사실 — 이 인물이 직접 눈으로 보거나 들어서 아는 것">
                      <input class="sw-inp" data-rrel-sec="${idx}" value="${esc(r.secrets || '')}" placeholder="모르는 비밀 · 오해 — 절대 독심해서 먼저 알아채면 안 되는 사실">
                    </div>`
                    )
                    .join('')
            }
          </div>`;
      } else if (curTab === 'lore') {
        const lore = room.lorebook;
        bodyHtml = `
          <div class="sw-sec-h"><span>크랙 RP 도우미 백업 호환 (.json / .txt)</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">백업 파일 가져오기 · 내보내기</div>
                <div class="sw-sub">크랙 확장 프로그램 <b>크랙 RP 도우미</b>에서 내보낸 <code>.json</code> 백업 파일과 100% 호환됩니다.</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="sw-btn pri" id="rphBtnImportJson">백업 가져오기</button>
                <button type="button" class="sw-btn" id="rphBtnExportJson">JSON 저장</button>
                <button type="button" class="sw-btn" id="rphBtnExportTxt">TXT 저장</button>
                <input type="file" id="rphInpImportFile" accept=".json,application/json" hidden>
              </div>
            </div>
          </div>

          <div class="sw-sec-h">
            <span>이 대화방 전용 자료집 카드 (${lore.length}장)</span>
            <button type="button" class="sw-btn pri" id="rphBtnAddLore">+ 자료 카드 추가</button>
          </div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-sub">반응 키워드를 적어 두면 최근 대화에 그 단어가 나왔을 때만 AI에게 전달되어 토큰과 캐시를 아껴 줍니다 (키워드를 비우면 매 턴 상시 전달).</div>
            </div>
            ${
              !lore.length
                ? `<div class="sw-row"><div class="sw-sub">등록된 방 자료집 카드가 없습니다.</div></div>`
                : lore
                    .map(
                      (c, idx) => `
                    <div class="sw-row sw-stack">
                      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                        <input type="checkbox" class="sw-sw" data-rlore-on="${idx}" ${c.enabled !== false ? 'checked' : ''}>
                        <input class="sw-inp" data-rlore-title="${idx}" value="${esc(c.title || '')}" placeholder="항목 이름" style="max-width:170px;font-weight:700">
                        <input class="sw-inp" data-rlore-kw="${idx}" value="${esc((c.keywords || []).join(', '))}" placeholder="반응 키워드 (쉼표 구분 · 비우면 상시)" style="flex:1;min-width:160px">
                        <button type="button" class="sw-btn danger" data-rlore-del="${idx}">삭제</button>
                      </div>
                      <textarea class="sw-inp" data-rlore-body="${idx}" rows="2" placeholder="해당 키워드가 등장했을 때 AI가 참고할 세부 설정">${esc(
                        c.body || ''
                      )}</textarea>
                    </div>`
                    )
                    .join('')
            }
          </div>`;
      } else if (curTab === 'tuning') {
        const cr = { ...L.DEFAULT_COMMON_RULES_CFG, ...(state.prefs.commonRules || {}) };
        const masterRulesOn = cr.enabled !== false;
        const ruleRows = [
          ['roleBoundary', '1인 1역 · 유저 대사 대필 및 독심 차단', '내 캐릭터의 말·행동을 AI가 멋대로 지어내거나 말하지 않은 속마음을 읽는 현상을 막습니다.'],
          ['authorOocConsistency', '캐릭터 본성 유지 · 과잉 순화/숭배 방지', '친해졌다고 갑자기 성격이 무르게 풀리거나 주인공을 무조건 떠받드는 현상을 막습니다.'],
          ['progressionEnding', '능동 전개 · 질문/선택지 끝맺음 차단', '"어떻게 할까?" 같은 선택지 질문이나 해설자 총평으로 턴을 끝내지 않고 장면 한가운데서 끊습니다.'],
          ['proseHygiene', '섬세한 서정 묘사 · 아라비아 숫자 · 금칙어 차단', '번역투와 AI 상투어("흉곽", "짐승", "한 박자" 등)를 막고 시간을 아라비아 숫자로 표기합니다.'],
          ['adultPacing', '성인 서사 완급 (1응답 1단계 상한)', '전연령 작품이 아닐 때 성애 장면의 급발진·암전 요약을 막고 물리적 호흡을 세밀하게 유지합니다.'],
        ];
        const lastTurnIdx = (room.turns || []).length - 1;
        const canRewriteLast = lastTurnIdx >= 0 && !room.turns[lastTurnIdx]?.prologue && (room.turns[lastTurnIdx]?.replies || []).length > 0;

        bodyHtml = `
          <div class="sw-sec-h"><span>매 턴 자동 주입되는 서사 · 문체 보호 규칙</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">공통 서사 보호 규칙 전체 사용</div>
                <div class="sw-sub">켜 두면 아래에서 선택한 세부 규칙들이 매 턴 &lt;system_core_rules&gt;에 자동 주입됩니다</div>
              </div>
              <input type="checkbox" class="sw-sw" id="rphTuneMaster" ${masterRulesOn ? 'checked' : ''}>
            </div>
            ${ruleRows
              .map(
                ([rk, title, desc]) => `
              <div class="sw-row" style="opacity:${masterRulesOn ? '1' : '0.48'}">
                <div class="sw-rm">
                  <div class="sw-t">${esc(title)}</div>
                  <div class="sw-sub">${esc(desc)}</div>
                </div>
                <input type="checkbox" class="sw-sw" data-rph-rule="${rk}" ${cr[rk] !== false ? 'checked' : ''} ${masterRulesOn ? '' : 'disabled'}>
              </div>`
              )
              .join('')}
          </div>

          <div class="sw-sec-h"><span>모델별 편향 보정 & 방 고정 지침</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">모델별 문체 튜닝</div>
                <div class="sw-sub">사용 중인 모델(Gemini, Claude, GPT, DeepSeek, Qwen)의 고질적 문체 버릇을 자동 보정합니다</div>
              </div>
              <select class="sw-inp" id="rphSelTuningMode" style="width:180px">
                <option value="auto" ${state.prefs.tuningMode === 'auto' ? 'selected' : ''}>모델 자동 맞춤 (권장)</option>
                <option value="gemini" ${state.prefs.tuningMode === 'gemini' ? 'selected' : ''}>Gemini 서사 호흡</option>
                <option value="claude" ${state.prefs.tuningMode === 'claude' ? 'selected' : ''}>Claude 비숭배·건조</option>
                <option value="gpt" ${state.prefs.tuningMode === 'gpt' ? 'selected' : ''}>GPT 요약병 차단</option>
                <option value="deepseek" ${state.prefs.tuningMode === 'deepseek' ? 'selected' : ''}>DeepSeek 번역투 억제</option>
                <option value="qwen" ${state.prefs.tuningMode === 'qwen' ? 'selected' : ''}>Qwen 한자 혼입 차단</option>
                <option value="off" ${state.prefs.tuningMode === 'off' ? 'selected' : ''}>끄기</option>
              </select>
            </div>
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">상황 이미지 태그 출력 규칙</div>
                <div class="sw-sub">상황 이미지가 등록된 작품에서 AI가 <code>{{img::...}}</code> 태그를 넣는 빈도</div>
              </div>
              <select class="sw-inp" id="rphSelImgRule" style="width:180px">
                <option value="crack_native" ${!cr.imageRuleMode || cr.imageRuleMode === 'crack_native' ? 'selected' : ''}>크랙 순정 (## img rule)</option>
                <option value="auto_2" ${cr.imageRuleMode === 'auto_2' ? 'selected' : ''}>이미지 작품 응답당 2장</option>
                <option value="always_2" ${cr.imageRuleMode === 'always_2' ? 'selected' : ''}>항상 2장 강제</option>
                <option value="off" ${cr.imageRuleMode === 'off' ? 'selected' : ''}>제한 안 함</option>
              </select>
            </div>
            <div class="sw-row sw-stack">
              <div class="sw-t">이 대화방 최하단 고정 노트 (매 턴 Post-History 주입 · 선택)</div>
              <textarea class="sw-inp" id="rphInpRoomBottom" rows="2" placeholder="예: 이 방에서는 호칭을 끝까지 '선배'로 유지할 것.">${esc(
                room.bottomForce || ''
              )}</textarea>
            </div>
          </div>

          ${
            canRewriteLast
              ? `<div class="sw-sec-h"><span>직전 AI 답변 빠른 다시 쓰기 (${lastTurnIdx}턴)</span></div>
                 <div class="sw-grp">
                   <div class="sw-row sw-stack">
                     <div class="sw-sub">방금 받은 마지막 답변이 아쉬울 때 원하는 방향 칩을 눌러 바로 교정본을 새로 생성합니다.</div>
                     <div style="display:flex;gap:6px;flex-wrap:wrap">
                       ${(RP.REWRITE_HINT_CHIPS || [])
                         .map(
                           ([k, lbl]) =>
                             `<button type="button" class="sw-btn" data-rph-quick-rw="${esc(k)}">${esc(lbl)}</button>`
                         )
                         .join('')}
                       <button type="button" class="sw-btn pri" id="rphBtnOpenLastRewrite">세부 단계 골라 다시 쓰기 ›</button>
                     </div>
                   </div>
                 </div>`
              : ''
          }`;
      } else if (curTab === 'write') {
        const allChips = Array.isArray(state.prefs.oocChips) && state.prefs.oocChips.length ? state.prefs.oocChips : RP.DEFAULT_OOC_CHIPS;
        const cats = ['전체', ...Array.from(new Set(allChips.map((c) => c.cat || '기타')))];
        const visibleChips = oocFilterCat === '전체' ? allChips : allChips.filter((c) => (c.cat || '기타') === oocFilterCat);

        bodyHtml = `
          <div class="sw-sec-h"><span>이번 턴 숨김 지시문 (&lt;ooc_override&gt;)</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-sub">여기에 적거나 아래 상용구에서 <b>[이번 턴 숨김 적용]</b>을 누르면, <b>내 채팅 말풍선에는 전혀 남지 않고</b> 다음 메시지를 보낼 때 AI에게만 최우선 지시문으로 1회 전달된 뒤 자동 해제됩니다.</div>
              <textarea class="sw-inp" id="rphInpPendingOoc" rows="3" placeholder="예: 이번 턴에는 사건을 넘기지 말고 방금 내 말에 당황해 시선을 피하는 반응과 대사 위주로 이어 줘.">${esc(
                room.pendingOoc || ''
              )}</textarea>
              <div style="display:flex;justify-content:flex-end;gap:6px">
                ${room.pendingOoc?.trim() ? `<button type="button" class="sw-btn danger" id="rphBtnClearPendingOoc">비우기</button>` : ''}
                <button type="button" class="sw-btn pri" id="rphBtnApplyTypedOoc">이 지시문 예약 저장</button>
              </div>
            </div>
          </div>

          <div class="sw-sec-h">
            <span>원본 크랙 RP 도우미 검증 상용구 (${visibleChips.length}종)</span>
            <div style="display:flex;gap:4px;flex-wrap:wrap">
              ${cats
                .map(
                  (ct) =>
                    `<button type="button" class="sw-btn ${oocFilterCat === ct ? 'pri' : ''}" data-ooc-cat="${esc(
                      ct
                    )}" style="height:23px;padding:0 9px;font-size:11.5px">${esc(ct)}</button>`
                )
                .join('')}
            </div>
          </div>
          <div class="sw-grp">
            ${visibleChips
              .map(
                (ch, idx) => `
              <div class="sw-row sw-stack">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <div style="display:flex;align-items:center;gap:6px">
                    <span class="sw-val" style="padding:1px 7px;border-radius:9999px;background:var(--sw-elev2);font-weight:600">${esc(
                      ch.cat || '지시'
                    )}</span>
                    <strong class="sw-t">${esc(ch.label)}</strong>
                  </div>
                  <div style="display:flex;gap:5px">
                    <button type="button" class="sw-btn pri" data-ooc-apply="${idx}">이번 턴 숨김 적용</button>
                    <button type="button" class="sw-btn" data-ooc-paste="${idx}">입력창에 붙이기</button>
                    ${String(ch.id || '').startsWith('usr_') ? `<button type="button" class="sw-btn danger" data-ooc-del="${esc(ch.id)}">삭제</button>` : ''}
                  </div>
                </div>
                <div class="sw-sub">${esc(ch.text)}</div>
              </div>`
              )
              .join('')}
          </div>

          <div class="sw-sec-h"><span>+ 내 자주 쓰는 상용구 추가</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div style="display:flex;gap:6px">
                <input class="sw-inp" id="rphNewOocCat" placeholder="분류 (예: 전개)" style="width:110px">
                <input class="sw-inp" id="rphNewOocLbl" placeholder="상용구 제목 (예: 다정한 톤 유지)" style="flex:1">
                <button type="button" class="sw-btn pri" id="rphBtnSaveNewOoc">추가</button>
              </div>
              <textarea class="sw-inp" id="rphNewOocTxt" rows="2" placeholder="AI에게 전달할 지시 내용"></textarea>
            </div>
          </div>`;
      } else if (curTab === 'coach') {
        const draftNow = ($('chatInput')?.value || '').trim();
        const renderCoachMsgHtml = (m, mIdx) => {
          if (m.role === 'me') {
            return `<div style="align-self:flex-end;max-width:86%;background:var(--cs-fg);color:var(--cs-sheet);padding:8px 12px;border-radius:10px;font-size:12.5px;line-height:1.5;white-space:pre-wrap">${esc(
              m.text
            )}</div>`;
          }
          const blocks = RP.parseCoachBlocks(m.text || '');
          const inner = blocks
            .map((blk, bIdx) => {
              if (blk.kind === 'text') {
                return `<div style="white-space:pre-wrap;font-size:12.5px;line-height:1.6">${esc(blk.text)}</div>`;
              }
              const badgeMap = {
                line: '추천 대사 · 지문',
                ooc: '이번 턴 숨김 지시문',
                voice: '내 캐릭터 말투 메모',
              };
              const btnHtml =
                blk.kind === 'line'
                  ? `<button type="button" class="sw-btn pri" data-coach-insert="${mIdx}:${bIdx}">채팅 입력창에 넣기</button>
                     <button type="button" class="sw-btn" data-coach-copy="${mIdx}:${bIdx}">복사</button>`
                  : blk.kind === 'ooc'
                  ? `<button type="button" class="sw-btn pri" data-coach-ooc="${mIdx}:${bIdx}">이번 턴 숨김 적용</button>
                     <button type="button" class="sw-btn" data-coach-copy="${mIdx}:${bIdx}">복사</button>`
                  : `<button type="button" class="sw-btn pri" data-coach-voice="${mIdx}:${bIdx}">내 말투 메모에 저장</button>
                     <button type="button" class="sw-btn" data-coach-copy="${mIdx}:${bIdx}">복사</button>`;
              return `
                <div style="padding:10px 12px;border-radius:8px;background:var(--sw-elev);border:0.5px solid var(--cs-line);display:flex;flex-direction:column;gap:6px">
                  <div style="font-size:11px;font-weight:700;color:var(--cs-muted)">${badgeMap[blk.kind] || '제안'}</div>
                  <div style="white-space:pre-wrap;font-size:12.5px;line-height:1.6">${esc(blk.text)}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">${btnHtml}</div>
                </div>`;
            })
            .join('');
          return `<div style="align-self:flex-start;width:100%;background:var(--cs-card);border:0.5px solid var(--cs-line2);padding:10px 12px;border-radius:10px;display:flex;flex-direction:column;gap:7px">${inner}</div>`;
        };

        bodyHtml = `
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
            <button type="button" class="sw-btn" data-coach-quick="next">다음 대사 추천</button>
            <button type="button" class="sw-btn" data-coach-quick="psych">상대 심리 분석</button>
            <button type="button" class="sw-btn" data-coach-quick="voice">내 말투 잡기</button>
            <button type="button" class="sw-btn" data-coach-quick="steer">전개 방향 · 지시문</button>
            <button type="button" class="sw-btn" id="rphBtnPolishDraft">쓰던 글 다듬기${draftNow ? ' (초안 있음)' : ''}</button>
            ${
              room.rpCoachMsgs.length
                ? `<button type="button" class="sw-btn danger" id="rphBtnClearCoach" style="margin-left:auto">내역 비우기</button>`
                : ''
            }
          </div>

          <div class="sw-grp" style="margin-bottom:8px">
            <div class="sw-row sw-stack">
              <div class="sw-t">내 캐릭터 말투 · 상담 메모 ${room.coachCharacterMemo ? `(${room.coachCharacterMemo.length}자)` : '(선택)'}</div>
              <textarea class="sw-inp" id="rphInpCoachMemo" rows="2" placeholder="호칭, 존댓말/반말, 성격 특징을 적어 두면 대사 추천 때 맞춰서 제안합니다.">${esc(
                room.coachCharacterMemo || ''
              )}</textarea>
            </div>
          </div>

          <div id="rphCoachStream" style="display:flex;flex-direction:column;gap:10px;min-height:190px;max-height:310px;overflow-y:auto;padding:4px 2px">
            ${
              !room.rpCoachMsgs.length
                ? `<div class="sw-grp"><div class="sw-row sw-stack"><div class="sw-t">현재 작품 설정 · 장기 기억 · 최근 대화를 모두 읽고 상담합니다</div><div class="sw-sub">위 빠른 버튼을 누르거나 아래에 고민되는 대사·전개를 자유롭게 물어보세요. 추천받은 대사는 버튼 한 번으로 채팅 입력창에 바로 넣을 수 있습니다.</div></div></div>`
                : room.rpCoachMsgs.map((m, i) => renderCoachMsgHtml(m, i)).join('')
            }
          </div>

          <div style="display:flex;gap:7px;align-items:flex-end;margin-top:6px">
            <textarea class="sw-inp" id="rphInpCoachQ" rows="2" placeholder="예: 여기서 너무 순순히 대답하지 않고 능청스럽게 받아치려면 뭐라고 할까?" style="flex:1"></textarea>
            <button type="button" class="sw-btn pri" id="rphBtnSendCoach" style="height:46px;padding:0 14px">질문 보내기</button>
          </div>`;
      } else if (curTab === 'guide') {
        bodyHtml = `
          <div class="sw-sec-h"><span>1. 크랙 RP 도우미는 무슨 역할을 하나요?</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-t">긴 롤플레잉에서도 기억 증발 · 독심 · 캐붕을 막아 주는 서사 보조 장치입니다</div>
              <div class="sw-sub">AI는 최근 20턴 안팎의 대화만 직접 읽을 수 있어서 대화가 길어지면 초반 약속을 잊거나, 서술자 지문에만 나온 내 비밀을 캐릭터가 멋대로 알아채거나(독심), 점점 말투가 순해지는 문제가 생깁니다.<br>RP 도우미는 매 턴 메시지를 보낼 때 <b>요약 메모리 · 미회수 복선 · 인물별 아는 사실/모르는 비밀 · 서사 보호 규칙</b>을 정돈된 XML 태그로 조립해 AI에게 함께 주입합니다.</div>
            </div>
          </div>

          <div class="sw-sec-h"><span>2. 딱 3가지만 기억하면 되는 실전 사용법</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-t">① 10~15턴마다 [홈 › 지금 대화 요약] 누르기 (또는 자동 요약 켜기)</div>
              <div class="sw-sub">지금까지의 대화에서 중요한 사건·약속·관계 변화를 AI가 스스로 읽어 <b>요약 메모리 카드</b>와 <b>인물 관계</b>로 깔끔하게 정리해 줍니다.</div>
            </div>
            <div class="sw-row sw-stack">
              <div class="sw-t">② 내 채팅창을 더럽히지 않고 연출 지시할 땐 [내 글 보내기 (숨김 OOC)]</div>
              <div class="sw-sub">채팅창에 <code>(OOC: 급전개하지 마)</code>처럼 직접 칠 필요 없이, <b>[내 글 보내기]</b> 탭에서 11종 상용구를 고르거나 원하는 지시를 적어 <b>[이번 턴 숨김 적용]</b>을 누르세요. 말풍선에는 남지 않고 이번 턴 AI에게만 은밀하게 전달됩니다.</div>
            </div>
            <div class="sw-row sw-stack">
              <div class="sw-t">③ 캐릭터가 내 비밀을 멋대로 눈치챈다면 [인물 · 관계]에 적기</div>
              <div class="sw-sub">해당 인물의 <b>모르는 비밀 · 오해</b> 칸에 한 줄만 적어 두면 AI가 그 사실을 전지적 시점으로 끌어다 쓰지 못하도록 격리합니다.</div>
            </div>
          </div>

          <div class="sw-sec-h"><span>3. AI에게 실제로 들어가는 순서와 비용 절약 원리</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-t">투명한 주입 순서 (우선순위 높은 순)</div>
              <div class="sw-sub">1순위: 이번 턴 숨김 지시문(<code>&lt;ooc_override&gt;</code>) · 단축어<br>2순위: 공통 서사·문체 보호 규칙(<code>&lt;system_core_rules&gt;</code> · 사칭/독심/질문마감 차단)<br>3순위: 내 대화 프로필 · 유저노트(<code>&lt;player_persona&gt;</code> · <code>&lt;player_notes&gt;</code>)<br>4순위: RP 도우미 장기 기억 · 복선 · 관계도(<code>&lt;long_term_memory&gt;</code>)<br>5순위: 작품 세계관 · 시작 상황 · 키워드북(<code>&lt;story_world_setting&gt;</code>)</div>
            </div>
            <div class="sw-row sw-stack">
              <div class="sw-t">RisuAI식 3단 프롬프트 캐싱 자동 적용</div>
              <div class="sw-sub">변하지 않는 세계관·장기기억은 상단에 고정하고, 매 턴 바뀌는 키워드북과 숨김 지시문만 최하단 절취선 아래에 배치해 API 입력 토큰 비용을 최대 75~90% 절약합니다. <b>[홈 · 주입 현황]</b> 탭에서 언제든 실제 전송 전문을 직접 열어 보실 수 있습니다.</div>
            </div>
          </div>`;
      }

      const [curTitle, curSubtitle] = tabMeta[curTab] || ['크랙 RP 도우미', ''];
      const cr = { ...L.DEFAULT_COMMON_RULES_CFG, ...(state.prefs.commonRules || {}) };
      const activeRuleCnt =
        cr.enabled === false
          ? 0
          : ['roleBoundary', 'authorOocConsistency', 'progressionEnding', 'proseHygiene', 'adultPacing'].filter(
              (k) => cr[k] !== false
            ).length;

      openModal(`
        <div class="rph-sw-shell ${isRphDark ? 'is-dark' : ''}">
          <aside class="rph-sw-side">
            <div class="rph-sw-lights">
              <button type="button" class="rph-sw-light r" data-close-modal title="닫기" aria-label="닫기">×</button>
              <span class="rph-sw-light y"></span>
              <span class="rph-sw-light g"></span>
            </div>
            <div class="rph-sw-brand">
              <span class="rph-sw-bmark">${UI_ICONS.memory}</span>
              <span class="rph-sw-bname">RP 도우미</span>
            </div>
            <div class="rph-sw-roomname">${esc(getCleanRoomTitleInfo(room, story).title)}</div>

            <div class="rph-sw-sec">상태</div>
            <button type="button" class="rph-sw-tab ${curTab === 'status' ? 'on' : ''}" data-rphtab="status">
              ${UI_ICONS.sliders}
              <span>홈 · 주입 현황</span>
              <span class="rph-sw-sdot ${stats.masterOn ? 'ok' : ''}"></span>
            </button>

            <div class="rph-sw-sec">기억 · 설정</div>
            <button type="button" class="rph-sw-tab ${curTab === 'ltm' ? 'on' : ''}" data-rphtab="ltm">
              ${UI_ICONS.memory}
              <span>요약 메모리</span>
              <span class="rph-sw-cnt">${stats.cardsActive}/${stats.cardsTotal}</span>
            </button>
            <button type="button" class="rph-sw-tab ${curTab === 'threads' ? 'on' : ''}" data-rphtab="threads">
              ${CRACK_ICONS.threads}
              <span>복선 · 약속</span>
              <span class="rph-sw-cnt">${(mem.foreshadowing || '').trim() ? 'ON' : '—'}</span>
            </button>
            <button type="button" class="rph-sw-tab ${curTab === 'relations' ? 'on' : ''}" data-rphtab="relations">
              ${UI_ICONS.people}
              <span>인물 · 관계</span>
              <span class="rph-sw-cnt">${mem.relations.length}</span>
            </button>
            <button type="button" class="rph-sw-tab ${curTab === 'lore' ? 'on' : ''}" data-rphtab="lore">
              ${UI_ICONS.archive}
              <span>방 자료집 · 백업</span>
              <span class="rph-sw-cnt">${room.lorebook.length}</span>
            </button>

            <div class="rph-sw-sec">플레이 도우미</div>
            <button type="button" class="rph-sw-tab ${curTab === 'tuning' ? 'on' : ''}" data-rphtab="tuning">
              ${CRACK_ICONS.penStyle}
              <span>답변 보정</span>
              <span class="rph-sw-cnt">${activeRuleCnt}/5</span>
            </button>
            <button type="button" class="rph-sw-tab ${curTab === 'write' ? 'on' : ''}" data-rphtab="write">
              ${CRACK_ICONS.sendOoc}
              <span>내 글 보내기</span>
              <span class="rph-sw-cnt">${room.pendingOoc?.trim() ? '대기' : ''}</span>
            </button>
            <button type="button" class="rph-sw-tab ${curTab === 'coach' ? 'on' : ''}" data-rphtab="coach">
              ${UI_ICONS.chat}
              <span>RP 상담</span>
            </button>
            <button type="button" class="rph-sw-tab ${curTab === 'guide' ? 'on' : ''}" data-rphtab="guide">
              ${CRACK_ICONS.help}
              <span>사용법 안내</span>
            </button>

            <div class="rph-sw-ver">크랙 RP 도우미 v3.1.12</div>
          </aside>

          <div class="rph-sw-main">
            <div class="rph-sw-tb">
              <div class="rph-sw-tbl">
                <h3 class="rph-sw-title">${esc(curTitle)}</h3>
                <div class="rph-sw-subtitle">${esc(curSubtitle)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex:none">
                <button type="button" class="sw-btn pri" id="rphBtnSaveAndClose">저장 후 닫기</button>
                <button type="button" class="sw-btn" data-close-modal title="닫기" style="padding:0 8px">✕</button>
              </div>
            </div>
            <div class="rph-sw-body">${bodyHtml}</div>
          </div>
        </div>`);

      const collectRphDraft = async () => {
        if (curTab === 'status') {
          if ($('rphSwMaster')) room.rpMemoryEnabled = $('rphSwMaster').checked;
          if ($('rphSwCards')) room.rpFlags.useSummaryCards = $('rphSwCards').checked;
          if ($('rphSwSit')) room.rpFlags.useSituation = $('rphSwSit').checked;
          if ($('rphSwRel')) room.rpFlags.useRelations = $('rphSwRel').checked;
          if ($('rphSwLore')) room.rpFlags.useLorebook = $('rphSwLore').checked;
          if ($('rphSwNote')) room.rpFlags.useUserNote = $('rphSwNote').checked;
          if ($('rphSwCommonRules')) {
            state.prefs.commonRules = {
              ...L.DEFAULT_COMMON_RULES_CFG,
              ...(state.prefs.commonRules || {}),
              enabled: $('rphSwCommonRules').checked,
            };
          }
          if ($('rphSelAutoEvery')) {
            state.prefs.rpAutoEveryTurns = Number($('rphSelAutoEvery').value) || 0;
          }
          await savePrefs();
        } else if (curTab === 'ltm') {
          mem.summaryCards.forEach((c, idx) => {
            const onEl = document.querySelector(`[data-ltm-on="${idx}"]`);
            const tEl = document.querySelector(`[data-ltm-title="${idx}"]`);
            const sEl = document.querySelector(`[data-ltm-sum="${idx}"]`);
            if (onEl) c.enabled = onEl.checked;
            if (tEl) c.title = tEl.value.trim();
            if (sEl) c.summary = sEl.value.trim();
          });
          if ($('rphInpCurSit')) mem.currentSituation = $('rphInpCurSit').value;
          if ($('rphInpEvLog')) mem.eventLog = $('rphInpEvLog').value;
          if ($('rphInpTimeline')) mem.timeline = $('rphInpTimeline').value;
        } else if (curTab === 'threads') {
          if ($('rphInpForeOnly')) mem.foreshadowing = $('rphInpForeOnly').value;
        } else if (curTab === 'relations') {
          mem.relations.forEach((r, idx) => {
            r.from = document.querySelector(`[data-rrel-from="${idx}"]`)?.value.trim() || '';
            r.to = document.querySelector(`[data-rrel-to="${idx}"]`)?.value.trim() || '';
            r.speech = document.querySelector(`[data-rrel-sp="${idx}"]`)?.value.trim() || '';
            r.relation = document.querySelector(`[data-rrel-desc="${idx}"]`)?.value.trim() || '';
            r.knows = document.querySelector(`[data-rrel-knows="${idx}"]`)?.value.trim() || '';
            r.secrets = document.querySelector(`[data-rrel-sec="${idx}"]`)?.value.trim() || '';
          });
        } else if (curTab === 'lore') {
          room.lorebook.forEach((c, idx) => {
            const onEl = document.querySelector(`[data-rlore-on="${idx}"]`);
            const tEl = document.querySelector(`[data-rlore-title="${idx}"]`);
            const kwEl = document.querySelector(`[data-rlore-kw="${idx}"]`);
            const bEl = document.querySelector(`[data-rlore-body="${idx}"]`);
            if (onEl) c.enabled = onEl.checked;
            if (tEl) c.title = tEl.value.trim();
            if (kwEl) c.keywords = kwEl.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
            if (bEl) c.body = bEl.value;
          });
        } else if (curTab === 'tuning') {
          const nextCr = { ...L.DEFAULT_COMMON_RULES_CFG, ...(state.prefs.commonRules || {}) };
          if ($('rphTuneMaster')) nextCr.enabled = $('rphTuneMaster').checked;
          document.querySelectorAll('[data-rph-rule]').forEach((chk) => {
            nextCr[chk.dataset.rphRule] = chk.checked;
          });
          if ($('rphSelImgRule')) nextCr.imageRuleMode = $('rphSelImgRule').value;
          state.prefs.commonRules = nextCr;
          if ($('rphSelTuningMode')) state.prefs.tuningMode = $('rphSelTuningMode').value;
          if ($('rphInpRoomBottom')) room.bottomForce = $('rphInpRoomBottom').value;
          await savePrefs();
        } else if (curTab === 'write') {
          if ($('rphInpPendingOoc')) room.pendingOoc = $('rphInpPendingOoc').value.trim();
        } else if (curTab === 'coach') {
          if ($('rphInpCoachMemo')) room.coachCharacterMemo = $('rphInpCoachMemo').value;
        }
        await S.saveRoom(room);
      };

      document.querySelectorAll('[data-rphtab]').forEach((b) => {
        b.onclick = async () => {
          if (coachBusyAbort) {
            coachBusyAbort.abort();
            coachBusyAbort = null;
          }
          await collectRphDraft();
          curTab = b.dataset.rphtab;
          paintRph();
        };
      });

      document.querySelectorAll('[data-rph-jump]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          curTab = b.dataset.rphJump;
          paintRph();
        };
      });

      if (curTab === 'status') {
        ['rphSwMaster', 'rphSwCards', 'rphSwSit', 'rphSwRel', 'rphSwLore', 'rphSwNote', 'rphSwCommonRules', 'rphSelAutoEvery'].forEach(
          (swId) => {
            $(swId)?.addEventListener('change', async () => {
              await collectRphDraft();
              renderActiveChatRoom();
              paintRph();
            });
          }
        );
        document.querySelectorAll('[data-rph-preview]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const k = b.dataset.rphPreview;
            expandedPreviewKey = expandedPreviewKey === k ? '' : k;
            paintRph();
          };
        });
        $('rphBtnEditUserNoteModal')?.addEventListener('click', async () => {
          await collectRphDraft();
          openCrackUserNoteModal(room, story);
        });
        $('rphBtnAutoSumNow')?.addEventListener('click', async () => {
          if (!hasAnyLlmKey()) {
            closeModal();
            toast('먼저 [설정 → AI 연결]에서 API 키를 등록해 주세요.', 'warn');
            openSettingsModal('ai');
            return;
          }
          const btn = $('rphBtnAutoSumNow');
          btn.disabled = true;
          btn.textContent = '요약 중…';
          try {
            const res = await RP.organizeRoomMemory({
              story,
              room,
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              onStatus: (m) => toast(m, 'ok', 2200),
            });
            room.rpMemory = res.memory;
            room.rpMemoryEnabled = true;
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
            toast(`장기 기억 요약 완료 (${res.usedChannel})`);
          } catch (err) {
            toast(err.message || '요약 실패', 'err', 4200);
            btn.disabled = false;
            btn.textContent = '지금 대화 요약';
          }
        });
      }

      if (curTab === 'ltm') {
        $('rphBtnAddCard').onclick = async () => {
          await collectRphDraft();
          mem.summaryCards.unshift({ id: S.uid('ltm'), title: '', summary: '', enabled: true, updatedAt: Date.now() });
          paintRph();
        };
        document.querySelectorAll('[data-ltm-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            mem.summaryCards.splice(Number(b.dataset.ltmDel), 1);
            await S.saveRoom(room);
            paintRph();
          };
        });
        $('rphBtnRunSumInLtm').onclick = async () => {
          if (!hasAnyLlmKey()) {
            closeModal();
            toast('먼저 [설정 → AI 연결]에서 API 키를 등록해 주세요.', 'warn');
            openSettingsModal('ai');
            return;
          }
          const btn = $('rphBtnRunSumInLtm');
          btn.disabled = true;
          btn.textContent = '요약 중…';
          try {
            await collectRphDraft();
            const res = await RP.organizeRoomMemory({
              story,
              room,
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              onStatus: (m) => toast(m, 'ok', 2200),
            });
            room.rpMemory = res.memory;
            room.rpMemoryEnabled = true;
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
            toast('요약 메모리 카드를 최신 대화 기준으로 갱신했어요!');
          } catch (err) {
            toast(err.message || '요약 실패', 'err', 4200);
            btn.disabled = false;
            btn.textContent = '자동 요약으로 갱신';
          }
        };
      }

      if (curTab === 'threads') {
        $('rphBtnAddThreadBullet').onclick = () => {
          const ta = $('rphInpForeOnly');
          if (!ta) return;
          const cur = ta.value.trim();
          ta.value = cur ? `${cur}\n• ` : '• ';
          ta.focus();
        };
      }

      if (curTab === 'relations') {
        $('rphBtnAddRel').onclick = async () => {
          await collectRphDraft();
          mem.relations.push({ from: '', to: persona.name, relation: '', speech: '', knows: '', secrets: '' });
          paintRph();
        };
        document.querySelectorAll('[data-rrel-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            mem.relations.splice(Number(b.dataset.rrelDel), 1);
            await S.saveRoom(room);
            paintRph();
          };
        });
      }

      if (curTab === 'lore') {
        $('rphBtnAddLore').onclick = async () => {
          await collectRphDraft();
          room.lorebook.unshift({ id: S.uid('lore'), title: '', keywords: [], body: '', enabled: true });
          paintRph();
        };
        document.querySelectorAll('[data-rlore-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            room.lorebook.splice(Number(b.dataset.rloreDel), 1);
            await S.saveRoom(room);
            paintRph();
          };
        });
        $('rphBtnImportJson').onclick = () => $('rphInpImportFile').click();
        $('rphInpImportFile').onchange = async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          await collectRphDraft();
          await handleRpHelperFileImport(f, room, () => paintRph());
        };
        $('rphBtnExportJson').onclick = async () => {
          await collectRphDraft();
          const backupObj = RP.buildRpHelperBackupJson({ room, story, persona });
          const safeTitle = String(room.title || story?.title || '대화방').replace(/[\\/:*?"<>|]/g, '_');
          const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          downloadBlobFile(JSON.stringify(backupObj, null, 2), `RP도우미_백업_${safeTitle}_${ymd}.json`, 'application/json;charset=utf-8');
          toast('RP 도우미 백업(.json)을 저장했어요.');
        };
        $('rphBtnExportTxt').onclick = async () => {
          await collectRphDraft();
          const txt = RP.buildRpHelperReadableTxt({ room, story, persona });
          const safeTitle = String(room.title || story?.title || '대화방').replace(/[\\/:*?"<>|]/g, '_');
          downloadBlobFile(txt, `장기기억_${safeTitle}.txt`, 'text/plain;charset=utf-8');
          toast('장기 기억(.txt)을 저장했어요.');
        };
      }

      if (curTab === 'tuning') {
        $('rphTuneMaster')?.addEventListener('change', async () => {
          await collectRphDraft();
          paintRph();
        });
        document.querySelectorAll('[data-rph-rule], #rphSelTuningMode, #rphSelImgRule').forEach((el) => {
          el.addEventListener('change', async () => {
            await collectRphDraft();
          });
        });
        $('rphBtnOpenLastRewrite')?.addEventListener('click', async () => {
          await collectRphDraft();
          openRewriteModal((room.turns || []).length - 1);
        });
        document.querySelectorAll('[data-rph-quick-rw]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const hit = (RP.REWRITE_HINT_CHIPS || []).find((x) => x[0] === b.dataset.rphQuickRw);
            const tIdx = (room.turns || []).length - 1;
            openRewriteModal(tIdx, hit ? hit[2] : '');
          };
        });
      }

      if (curTab === 'write') {
        const allChips = Array.isArray(state.prefs.oocChips) && state.prefs.oocChips.length ? state.prefs.oocChips : RP.DEFAULT_OOC_CHIPS;
        const visibleChips = oocFilterCat === '전체' ? allChips : allChips.filter((c) => (c.cat || '기타') === oocFilterCat);

        document.querySelectorAll('[data-ooc-cat]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            oocFilterCat = b.dataset.oocCat;
            paintRph();
          };
        });
        $('rphBtnApplyTypedOoc')?.addEventListener('click', async () => {
          await collectRphDraft();
          renderActiveChatRoom();
          paintRph();
          toast(room.pendingOoc ? '이번 턴 숨김 지시문으로 예약했어요!' : '숨김 지시문을 비웠어요.');
        });
        $('rphBtnClearPendingOoc')?.addEventListener('click', async () => {
          room.pendingOoc = '';
          if ($('rphInpPendingOoc')) $('rphInpPendingOoc').value = '';
          await S.saveRoom(room);
          renderActiveChatRoom();
          paintRph();
          toast('예약된 숨김 지시문을 해제했어요.');
        });
        document.querySelectorAll('[data-ooc-apply]').forEach((b) => {
          b.onclick = async () => {
            const ch = visibleChips[Number(b.dataset.oocApply)];
            if (!ch) return;
            const cur = ($('rphInpPendingOoc')?.value || room.pendingOoc || '').trim();
            room.pendingOoc = cur && !cur.includes(ch.text) ? `${cur}\n${ch.text}` : ch.text;
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
            toast(`「${ch.label}」 지시문을 이번 턴 숨김 적용했어요!`);
          };
        });
        document.querySelectorAll('[data-ooc-paste]').forEach((b) => {
          b.onclick = async () => {
            const ch = visibleChips[Number(b.dataset.oocPaste)];
            if (!ch) return;
            await collectRphDraft();
            closeModal();
            const inp = $('chatInput');
            if (inp) {
              const cur = inp.value.trim();
              inp.value = cur ? `${cur}\n(OOC: ${ch.text})` : `(OOC: ${ch.text})`;
              inp.dispatchEvent(new Event('input'));
              inp.focus();
            }
            toast('채팅 입력창에 지시문을 붙였어요.');
          };
        });
        document.querySelectorAll('[data-ooc-del]').forEach((b) => {
          b.onclick = async () => {
            state.prefs.oocChips = allChips.filter((x) => x.id !== b.dataset.oocDel);
            await savePrefs();
            paintRph();
          };
        });
        $('rphBtnSaveNewOoc')?.addEventListener('click', async () => {
          const cat = ($('rphNewOocCat')?.value || '').trim() || '내 상용구';
          const label = ($('rphNewOocLbl')?.value || '').trim();
          const text = ($('rphNewOocTxt')?.value || '').trim();
          if (!label || !text) {
            toast('상용구 제목과 내용을 모두 입력해 주세요.', 'warn');
            return;
          }
          state.prefs.oocChips = [...allChips, { id: `usr_${Date.now().toString(36)}`, cat, label, text }];
          await savePrefs();
          oocFilterCat = '전체';
          paintRph();
          toast(`「${label}」 상용구를 추가했어요.`);
        });
      }

      if (curTab === 'coach') {
        const streamBox = $('rphCoachStream');
        if (streamBox) streamBox.scrollTop = streamBox.scrollHeight;

        const runCoachQuestion = async (qText) => {
          const q = String(qText || '').trim();
          if (!q) return;
          if (!hasAnyLlmKey()) {
            closeModal();
            toast('먼저 [설정 → AI 연결]에서 API 키를 등록해 주세요.', 'warn');
            openSettingsModal('ai');
            return;
          }
          await collectRphDraft();
          room.rpCoachMsgs.push({ role: 'me', text: q, ts: Date.now() });
          const replyMsg = { role: 'coach', text: '상담 답변을 정리하고 있어요…', ts: Date.now() };
          room.rpCoachMsgs.push(replyMsg);
          paintRph();

          const sendBtn = $('rphBtnSendCoach');
          if (sendBtn) {
            sendBtn.disabled = true;
            sendBtn.textContent = '답변 중…';
          }
          const abortCtrl = new AbortController();
          coachBusyAbort = abortCtrl;

          try {
            const res = await RP.askRpCoach({
              story,
              room: { ...room, rpCoachMsgs: room.rpCoachMsgs.slice(0, -2) },
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              question: q,
              composerDraft: ($('chatInput')?.value || '').trim(),
              onChunk: (partial) => {
                replyMsg.text = partial;
                const sc = $('rphCoachStream');
                const lastCard = sc?.lastElementChild;
                if (lastCard) {
                  lastCard.innerHTML = `<div style="white-space:pre-wrap;font-size:12.5px;line-height:1.6">${esc(partial)}</div>`;
                  sc.scrollTop = sc.scrollHeight;
                }
              },
              signal: abortCtrl.signal,
            });
            replyMsg.text = res.text || '(빈 응답)';
            await S.saveRoom(room);
            paintRph();
          } catch (err) {
            replyMsg.text = `*(RP 상담 오류: ${err.message || err})*`;
            await S.saveRoom(room);
            paintRph();
          } finally {
            coachBusyAbort = null;
          }
        };

        document.querySelectorAll('[data-coach-quick]').forEach((b) => {
          b.onclick = () => {
            const preset = RP.RP_COACH_QUICK_PROMPTS[b.dataset.coachQuick];
            if (preset) runCoachQuestion(preset.prompt);
          };
        });
        $('rphBtnPolishDraft')?.addEventListener('click', () => {
          const draft = ($('chatInput')?.value || '').trim();
          if (!draft) {
            toast('먼저 채팅 입력창에 다듬고 싶은 대사나 지문 초안을 적어 주세요!', 'warn');
            return;
          }
          runCoachQuestion(`채팅 입력창에 쓰던 초안을 캐릭터 성격과 지금 장면 호흡에 맞게 자연스러운 2가지 버전의 [대사]로 다듬어 줘:\n${draft}`);
        });
        $('rphBtnClearCoach')?.addEventListener('click', async () => {
          room.rpCoachMsgs = [];
          await S.saveRoom(room);
          paintRph();
        });
        $('rphBtnSendCoach')?.addEventListener('click', () => {
          const q = ($('rphInpCoachQ')?.value || '').trim();
          if (!q) return;
          $('rphInpCoachQ').value = '';
          runCoachQuestion(q);
        });
        $('rphInpCoachQ')?.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
            ev.preventDefault();
            $('rphBtnSendCoach')?.click();
          }
        });

        const getCoachBlockText = (code) => {
          const [mi, bi] = String(code || '').split(':').map(Number);
          const msg = room.rpCoachMsgs[mi];
          if (!msg) return '';
          const blocks = RP.parseCoachBlocks(msg.text || '');
          return blocks[bi]?.text || '';
        };

        document.querySelectorAll('[data-coach-insert]').forEach((b) => {
          b.onclick = async () => {
            const txt = getCoachBlockText(b.dataset.coachInsert);
            if (!txt) return;
            await collectRphDraft();
            closeModal();
            const inp = $('chatInput');
            if (inp) {
              inp.value = txt;
              inp.dispatchEvent(new Event('input'));
              inp.focus();
            }
            toast('추천 대사를 채팅 입력창에 넣었어요!');
          };
        });
        document.querySelectorAll('[data-coach-ooc]').forEach((b) => {
          b.onclick = async () => {
            const txt = getCoachBlockText(b.dataset.coachOoc);
            if (!txt) return;
            room.pendingOoc = txt;
            await collectRphDraft();
            renderActiveChatRoom();
            toast('이번 턴 숨김 지시문으로 적용했어요!');
          };
        });
        document.querySelectorAll('[data-coach-voice]').forEach((b) => {
          b.onclick = async () => {
            const txt = getCoachBlockText(b.dataset.coachVoice);
            if (!txt) return;
            room.coachCharacterMemo = txt;
            await S.saveRoom(room);
            paintRph();
            toast('내 캐릭터 말투 메모에 저장했어요!');
          };
        });
        document.querySelectorAll('[data-coach-copy]').forEach((b) => {
          b.onclick = async () => {
            const txt = getCoachBlockText(b.dataset.coachCopy);
            if (!txt) return;
            try {
              await navigator.clipboard.writeText(txt);
              toast('클립보드에 복사했어요.');
            } catch (_) {}
          };
        });
      }

      $('rphBtnSaveAndClose').onclick = async () => {
        if (coachBusyAbort) {
          coachBusyAbort.abort();
          coachBusyAbort = null;
        }
        await collectRphDraft();
        closeModal();
        renderActiveChatRoom();
      };
    };

    paintRph();
  }

  // ==================== 7. 모달 (다시 쓰기 · NAI 삽화 · 설정 · 로그인/캐릭터 선택) ====================
  let activeQrCleanup = null;

  function openModal(html) {
    if (activeQrCleanup) {
      try { activeQrCleanup(); } catch (_) {}
      activeQrCleanup = null;
    }
    const root = $('modalRoot');
    root.innerHTML = html;
    root.hidden = false;
    root.querySelectorAll('[data-close-modal]').forEach((b) => {
      b.onclick = closeModal;
    });
  }

  function closeModal() {
    if (activeQrCleanup) {
      try { activeQrCleanup(); } catch (_) {}
      activeQrCleanup = null;
    }
    $('modalRoot').hidden = true;
    $('modalRoot').innerHTML = '';
  }

  function openRewriteModal(turnIdx, prefillDirection = '') {
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const models = L.listSelectableModels(state.prefs, state.secrets);

    openModal(`
      <div class="modal-sheet" style="max-width:540px">
        <div class="modal-header">
          <h2>답변 다시 쓰기</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content">
          <div class="field-block">
            <div class="field-head"><span>어떻게 고쳐 쓸까요?</span></div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${RP.REWRITE_LEVELS.map(
                (lv) => `
                <label class="sub-card" style="padding:10px 12px;cursor:pointer;flex-direction:row;align-items:flex-start;gap:9px">
                  <input type="radio" name="rwLv" value="${lv.level}" ${lv.level === 3 ? 'checked' : ''} style="margin-top:3px">
                  <div>
                    <strong style="font-size:13px">${esc(lv.name)}</strong>
                    <div class="sub small">${esc(lv.desc)}</div>
                  </div>
                </label>`
              ).join('')}
            </div>
          </div>
          <div class="field-block" style="gap:6px">
            <div class="field-head"><span>빠른 교정 방향 칩 · 추가 요청 (선택)</span></div>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              ${(RP.REWRITE_HINT_CHIPS || [])
                .map(
                  ([k, lbl]) =>
                    `<button type="button" class="btn sm soft" data-rw-hint="${esc(k)}">+ ${esc(lbl)}</button>`
                )
                .join('')}
            </div>
            <textarea class="inp" id="rwInpDir" rows="3" placeholder="예: 대사를 조금 더 차갑게 해 줘, 시선과 감정 묘사를 더 길게 써 줘">${esc(
              prefillDirection
            )}</textarea>
          </div>
          <details>
            <summary class="small sub" style="cursor:pointer;font-weight:650">다른 AI 모델로 다시 쓰기 (선택)</summary>
            <select class="inp" id="rwSelModel" style="margin-top:6px">
              ${models
                .map(
                  (m) =>
                    `<option value="${esc(m.value)}" ${m.value === state.prefs.activeModel ? 'selected' : ''}>${esc(m.label)}${
                      m.hasKey ? ' ✓' : ' (키 미등록)'
                    }</option>`
                )
                .join('')}
            </select>
          </details>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" data-close-modal>취소</button>
          <button type="button" class="btn primary" id="btnExecRewrite">다시 쓰기</button>
        </div>
      </div>`);

    document.querySelectorAll('[data-rw-hint]').forEach((b) => {
      b.onclick = () => {
        const hit = (RP.REWRITE_HINT_CHIPS || []).find((x) => x[0] === b.dataset.rwHint);
        const ta = $('rwInpDir');
        if (!hit || !ta) return;
        const cur = ta.value.trim();
        ta.value = cur ? `${cur}\n${hit[2]}` : hit[2];
        ta.focus();
      };
    });

    $('btnExecRewrite').onclick = async () => {
      const checked = document.querySelector('input[name="rwLv"]:checked');
      const selLv = checked ? Number(checked.value) : 3;
      const engineOverride = $('rwSelModel')?.value || state.prefs.activeModel;
      const direction = $('rwInpDir').value.trim();
      closeModal();

      const { room, story, persona } = ctxObj;
      const turn = room.turns[turnIdx];
      if (!turn) return;

      const repObj = {
        id: S.uid('rep'),
        content: '',
        model: '다시 쓰는 중…',
        createdAt: Date.now(),
        illustrations: [],
      };
      turn.replies.push(repObj);
      turn.activeIdx = turn.replies.length - 1;
      renderActiveChatRoom();
      injectTypingBadge(turnIdx, '문장을 정성껏 다시 다듬고 있어요…');

      const abortCtrl = new AbortController();
      state.busyAbort = abortCtrl;
      setBusyState(true);

      try {
        const res = await RP.rewriteTurnReply({
          story,
          room,
          persona,
          prefs: state.prefs,
          secrets: state.secrets,
          turnIndex: turnIdx,
          level: selLv,
          direction,
          engineOverride,
          onChunk: (partial) => {
            repObj.content = partial;
            const slot = document.querySelector(`#aiCardBody_${turnIdx} .ai-md-slot`);
            if (slot) {
              slot.innerHTML = R.renderMarkdown(partial, {
                mode: state.prefs.renderMode,
                highlightDialogue: state.prefs.chatViewMode === 'pastel_theme' && state.prefs.dialogueHighlight,
                applyMacro: true,
                ctx: { userName: persona.name || '유저', charName: story.title || '캐릭터' },
                story,
              }).html;
            }
          },
          signal: abortCtrl.signal,
        });
        repObj.content = (res.text || '').trim();
        repObj.model = res.modelName;
        await S.saveRoom(room);
        renderActiveChatRoom();
        toast('다시 쓰기가 완료되었어요! (‹ › 버튼으로 이전 답변과 비교할 수 있어요)');
      } catch (err) {
        repObj.content = `*(다시 쓰기 오류: ${err.message || err})*`;
        renderActiveChatRoom();
        toast(err.message || '다시 쓰기 실패', 'err', 4000);
      } finally {
        setBusyState(false);
      }
    };
  }

  async function runFastNaiPaint(turnIdx) {
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const { room, story } = ctxObj;
    const turn = room.turns[turnIdx];
    const rep = (turn?.replies || [])[turn?.activeIdx || 0];
    if (!rep?.content) return;

    if (!state.secrets.naiKey) {
      toast('설정 → 제작자 고급 탭에서 NovelAI 토큰(pst-...)을 먼저 입력해 주세요.', 'warn', 3500);
      openSettingsModal('advanced');
      return;
    }

    toast('현재 장면을 분석해 삽화를 그리고 있어요…', 'ok', 4000);
    try {
      const plan = await FX.buildScenePromptFromTurn({
        turnText: rep.content,
        story,
        prefs: state.prefs,
        secrets: state.secrets,
      });
      const base = [state.prefs.painterStyleTags, plan.base].filter(Boolean).join(', ');
      const chars = [plan.char1, plan.char2].filter(Boolean);
      const img = await FX.generateNaiIllustration({
        naiKey: state.secrets.naiKey,
        proxyUrl: state.secrets.naiProxyUrl,
        model: state.prefs.naiModel,
        basePrompt: base,
        charPrompts: chars,
        orientation: state.prefs.naiOrientation,
      });
      rep.illustrations = rep.illustrations || [];
      rep.illustrations.push(img);
      await S.saveRoom(room);
      renderActiveChatRoom();
      toast(`삽화 생성 완료! (남은 Anlas: ${img.anlasLeft.toLocaleString()})`);
    } catch (err) {
      toast(err.message || '삽화 생성 실패', 'err', 4800);
    }
  }

  // ==================== 깔끔한 2뎁스 설정 모달 (통합 1화면 'AI 연결' + 연결 테스트 + OpenRouter 완전 제거) ====================
  const SETTINGS_SECTIONS = {
    ai: 'AI 연결',
    usage: '사용량 · 예상 금액',
    account: '내 계정 · 테마',
    ponkku: '바탕화면 아이콘 추가',
    advanced: '고급 설정',
  };

  function openSettingsModal(initialSection = '', preselectProv = '', preselectModel = '') {
    const aliasMap = {
      api: 'ai',
      keys: 'ai',
      model: 'ai',
      cloud: 'account',
      rp: 'advanced',
      summary: 'advanced',
      bridge: 'advanced',
      nai: 'advanced',
    };
    const resolved = aliasMap[initialSection] || initialSection || '';
    let curSection = SETTINGS_SECTIONS[resolved] ? resolved : '';
    let selectedAiProv = preselectProv || '';
    let pendingModelOverride = preselectModel || '';

    const renderSettings = async () => {
      const p = state.prefs;
      const sec = state.secrets;
      const gd = S.loadGDriveConfig();
      const gdSess = S.loadGDriveSession();
      const models = L.listSelectableModels(p, sec);
      const mk = getThemeMascotKey();
      const activeHit = models.find((m) => m.value === p.activeModel) || models[0];
      const connectedProvs = Object.keys(L.BUILTIN_PROVIDERS).filter(
        (k) => String(sec.keys?.[k] || '').trim().length > 5
      );
      const connectedKeyCount = connectedProvs.length + (p.customEndpoints || []).length;

      // ===== 1뎁스: 전체 설정 항목 한눈에 보기 (5줄 고정 · 제목 1:1 통일) =====
      if (!curSection) {
        const ledger = await S.getUsageLedger().catch(() => ({ totalCalls: 0, totalUsd: 0 }));
        const rate = Number(p.usdToKrw) > 500 ? Number(p.usdToKrw) : 1450;
        const totalWon = (Number(ledger.totalUsd) || 0) * rate;
        const wonLabel = totalWon <= 0 ? '0원' : totalWon < 10 ? `₩${totalWon.toFixed(1)}` : `₩${Math.round(totalWon).toLocaleString()}`;
        const lenShortMap = {
          dearest_1500: '1,500~2,000자',
          crack_std: '1,500~2,000자',
          mid_1200: '1,150~1,500자',
          compact: '750~1,100자',
          long: '2,100~2,700자',
          free: '자유 분량',
        };
        const savedPonkku = loadSavedPonkkuConfig();
        const crOn = (p.commonRules?.enabled ?? true) !== false;

        openModal(`
          <div class="modal-sheet" style="max-width:520px">
            <div class="modal-header">
              <h2>설정</h2>
              <button type="button" class="tbtn icon" data-close-modal>✕</button>
            </div>
            <div class="modal-content" style="padding:12px">
              <div class="depth1-list">
                <button type="button" class="depth1-row" data-go-sec="ai">
                  <span class="depth1-left">AI 연결</span>
                  <span class="depth1-right">
                    <span class="dot ${activeHit?.hasKey ? 'ok' : connectedKeyCount > 0 ? 'ok' : 'warn'}"></span>
                    <span>${
                      activeHit?.hasKey
                        ? `${esc(activeHit.shortName)} · ${esc(lenShortMap[p.replyLengthMode] || '1,500~2,000자')}`
                        : connectedKeyCount > 0
                        ? `${connectedKeyCount}개 연결됨`
                        : 'API 키 미연결'
                    }</span>
                    <span>›</span>
                  </span>
                </button>
                <button type="button" class="depth1-row" data-go-sec="usage">
                  <span class="depth1-left">사용량 · 예상 금액</span>
                  <span class="depth1-right">
                    <span>누적 ${esc(wonLabel)} (${(ledger.totalCalls || 0).toLocaleString()}회)</span>
                    <span>›</span>
                  </span>
                </button>
                <button type="button" class="depth1-row" data-go-sec="account">
                  <span class="depth1-left">내 계정 · 테마</span>
                  <span class="depth1-right">
                    <span class="dot ${gdSess ? 'ok' : 'idle'}"></span>
                    <span>${esc(gdSess ? `${gdSess.displayName} · ${THEME_META[mk]?.label || '쿠로미'}` : THEME_META[mk]?.label || '쿠로미')}</span>
                    <span>›</span>
                  </span>
                </button>
                <button type="button" class="depth1-row" data-go-sec="ponkku">
                  <span class="depth1-left">바탕화면 아이콘 추가</span>
                  <span class="depth1-right">
                    <span>${savedPonkku?.hasCustomIcon ? '아이콘 적용됨' : '전체화면 웹앱'}</span>
                    <span>›</span>
                  </span>
                </button>
                <button type="button" class="depth1-row" data-go-sec="advanced">
                  <span class="depth1-left">고급 설정</span>
                  <span class="depth1-right">
                    <span>규칙 ${crOn ? '켜짐' : '꺼짐'}${sec.naiKey ? ' · NAI 연결됨' : ''}</span>
                    <span>›</span>
                  </span>
                </button>
              </div>
            </div>
          </div>`);

        document.querySelectorAll('[data-go-sec]').forEach((row) => {
          row.onclick = () => {
            curSection = row.dataset.goSec;
            renderSettings();
          };
        });
        return;
      }

      // ===== 2뎁스: 선택한 세부 설정 페이지 =====
      const secTitle = SETTINGS_SECTIONS[curSection] || '설정';
      let paneHtml = '';

      if (curSection === 'ai') {
        const curModelProv = String(p.activeModel || '').split(':')[0];
        if (!selectedAiProv) {
          selectedAiProv =
            curModelProv === 'custom'
              ? 'custom'
              : L.BUILTIN_PROVIDERS[curModelProv]
              ? curModelProv
              : connectedProvs[0] || 'gemini';
        }
        const isCustomProv = selectedAiProv === 'custom';
        const provMeta = !isCustomProv ? L.BUILTIN_PROVIDERS[selectedAiProv] || L.BUILTIN_PROVIDERS.gemini : null;
        const savedKeyVal = !isCustomProv ? String(sec.keys?.[selectedAiProv] || '') : '';
        const hasThisKey = savedKeyVal.trim().length > 5;
        const provModels = models.filter((m) => m.provKey === selectedAiProv);
        const curPickedModel =
          (pendingModelOverride && provModels.find((m) => m.value === pendingModelOverride)?.value) ||
          provModels.find((m) => m.value === p.activeModel)?.value ||
          provModels[0]?.value ||
          '';
        pendingModelOverride = '';

        const allProvQuickList = [
          ['gemini', 'Google Gemini'],
          ['claude', 'Anthropic Claude'],
          ['openai', 'OpenAI (GPT)'],
          ['deepseek', 'DeepSeek'],
          ['openrouter', 'OpenRouter'],
          ['groq', 'Groq'],
          ['qwen', 'Qwen'],
          ['custom', `커스텀${(p.customEndpoints || []).length ? ` (${p.customEndpoints.length})` : ''}`],
        ];

        paneHtml = `
          <div id="stAiConnectBox" style="display:flex;flex-direction:column;gap:12px">
            <div class="sub small" style="line-height:1.5">
              <b>Google Gemini · Anthropic Claude · OpenAI (GPT) · DeepSeek · OpenRouter · Groq · Qwen · 커스텀</b> 중 원하는 AI 서비스를 모두 연결해 두고 대화창에서 자유롭게 골라 쓸 수 있습니다. (API 키는 내 기기·내 계정에만 단독 저장됩니다.)
            </div>

            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:var(--panel-2);border:1px solid var(--border-subtle)">
              ${allProvQuickList
                .map(([pk, lbl]) => {
                  const isConn =
                    pk === 'custom'
                      ? (p.customEndpoints || []).length > 0
                      : String(sec.keys?.[pk] || '').trim().length > 5;
                  return `<button type="button" class="btn sm ${selectedAiProv === pk ? 'primary' : 'soft'}" data-quick-ai-prov="${esc(
                    pk
                  )}"><span class="dot ${isConn ? 'ok' : 'idle'}"></span><span>${esc(lbl)}</span></button>`;
                })
                .join('')}
            </div>

            <div class="sub-card" style="gap:12px">
              <div class="field-block">
                <div class="field-head"><span>1. 사용할 AI 서비스</span></div>
                <select class="inp" id="stAiProvSelect" style="font-weight:650">
                  ${Object.entries(L.BUILTIN_PROVIDERS)
                    .map(([pk, meta]) => {
                      const ok = String(sec.keys?.[pk] || '').trim().length > 5;
                      return `<option value="${esc(pk)}" ${selectedAiProv === pk ? 'selected' : ''}>${esc(meta.name)}${
                        meta.badge ? ` (${esc(meta.badge)})` : ''
                      }${ok ? ' · 키 저장됨 ✓' : ''}</option>`;
                    })
                    .join('')}
                  <option value="custom" ${isCustomProv ? 'selected' : ''}>커스텀 OpenAI 호환 서버${
                    (p.customEndpoints || []).length ? ` (${p.customEndpoints.length}개)` : ''
                  }</option>
                </select>
              </div>

              ${
                !isCustomProv
                  ? `<div class="field-block">
                      <div class="field-head">
                        <span style="display:inline-flex;align-items:center;gap:6px">
                          <span>2. ${esc(provMeta.name)} API 키</span>
                          <span class="tag ${hasThisKey ? 'green' : ''}">${hasThisKey ? '저장됨' : '미입력'}</span>
                        </span>
                        <a href="${esc(provMeta.keyHelpUrl)}" target="_blank" rel="noopener" class="btn sm soft">키 발급 페이지 열기 ↗</a>
                      </div>
                      <div style="display:flex;gap:6px;align-items:center">
                        <input type="password" class="inp" id="stSingleApiKey" value="${esc(savedKeyVal)}" placeholder="${esc(
                          provMeta.keyPlaceholder
                        )}" autocomplete="off" spellcheck="false" style="flex:1">
                        <button type="button" class="btn sm" id="btnToggleSingleKeyVis">표시</button>
                        ${hasThisKey ? `<button type="button" class="btn sm danger" id="btnClearSingleKey">지우기</button>` : ''}
                      </div>
                    </div>`
                  : `<div class="field-block" style="gap:8px">
                      <div class="field-head"><span>2. 커스텀 OpenAI 호환 서버 등록</span></div>
                      <input class="inp" id="inpCustLabel" placeholder="표시 이름 (예: 내 프록시 서버)">
                      <input class="inp" id="inpCustBase" placeholder="서버 주소 Base URL (예: https://api.together.xyz/v1)">
                      <input class="inp" id="inpCustModel" placeholder="모델 ID">
                      <input type="password" class="inp" id="inpCustKey" placeholder="API Key (없으면 비워 두세요)">
                      <button type="button" class="btn sm soft" id="btnAddCustomEp">+ 이 커스텀 모델 추가</button>
                      ${(p.customEndpoints || [])
                        .map(
                          (ep, idx) => `
                        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border-radius:8px;border:1px solid var(--border-subtle)">
                          <span class="small"><b>${esc(ep.label || ep.modelId)}</b> · <span class="sub">${esc(ep.baseUrl)}</span></span>
                          <button type="button" class="btn sm danger" data-del-cust-ep="${idx}">삭제</button>
                        </div>`
                        )
                        .join('')}
                    </div>`
              }

              <div class="field-block" style="gap:7px">
                <div class="field-head" style="flex-wrap:wrap;gap:6px">
                  <span>3. 대화 모델 (${provModels.length}종)</span>
                  ${
                    !isCustomProv
                      ? `<button type="button" class="btn sm soft" id="btnFetchLiveModelsFromApi">↻ API에서 최신 모델 목록 불러오기</button>`
                      : ''
                  }
                </div>
                <select class="inp" id="stActiveModel" ${!provModels.length ? 'disabled' : ''} style="font-weight:650">
                  ${
                    !provModels.length
                      ? `<option value="">먼저 위에서 커스텀 모델을 추가해 주세요</option>`
                      : provModels
                          .map(
                            (m) =>
                              `<option value="${esc(m.value)}" ${m.value === curPickedModel ? 'selected' : ''}>${esc(
                                m.label
                              )} (${esc(m.costEst?.badge || '1회 0원')})</option>`
                          )
                          .join('')
                  }
                </select>
                ${
                  !isCustomProv
                    ? `<details style="margin-top:2px">
                        <summary class="small sub" style="cursor:pointer;font-weight:600">+ 원하는 모델 ID 직접 추가하기 (신규 출시·프리뷰 모델)</summary>
                        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
                          <input class="inp" id="inpExtraModelId" placeholder="모델 ID (예: gemini-4-neon, claude-opus-5-6, gpt-6.3-astra)" style="flex:1.2;min-width:180px">
                          <input class="inp" id="inpExtraModelLabel" placeholder="표시 이름 (선택)" style="flex:1;min-width:140px">
                          <button type="button" class="btn sm primary" id="btnAddExtraModelId">추가</button>
                        </div>
                      </details>`
                    : ''
                }
              </div>

              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">
                <div class="field-block">
                  <div class="field-head"><span>1턴 답변 분량</span></div>
                  <select class="inp" id="stReplyLengthMode">
                    <option value="dearest_1500" ${['dearest_1500', 'crack_std', ''].includes(p.replyLengthMode || '') ? 'selected' : ''}>길게 (권장) · 1,500~2,000자</option>
                    <option value="mid_1200" ${p.replyLengthMode === 'mid_1200' ? 'selected' : ''}>보통 · 1,150~1,500자</option>
                    <option value="compact" ${p.replyLengthMode === 'compact' ? 'selected' : ''}>짧게 · 750~1,100자</option>
                    <option value="long" ${p.replyLengthMode === 'long' ? 'selected' : ''}>장문 · 2,100~2,700자</option>
                    <option value="free" ${p.replyLengthMode === 'free' ? 'selected' : ''}>제한 없음</option>
                  </select>
                </div>

                <div class="field-block">
                  <div class="field-head"><span>생각 깊이 (추론 수준)</span></div>
                  <select class="inp" id="stThinkLevel">
                    <option value="low" ${p.thinkLevel === 'low' ? 'selected' : ''}>낮게 (빠른 답변)</option>
                    <option value="medium" ${!p.thinkLevel || p.thinkLevel === 'medium' ? 'selected' : ''}>보통 (균형 · 권장)</option>
                    <option value="high" ${p.thinkLevel === 'high' ? 'selected' : ''}>깊게 (정밀 심리·인과 추론)</option>
                  </select>
                </div>
              </div>

              <div id="stLiveOneTurnCostHint" style="padding:8px 10px;border-radius:8px;background:var(--panel-2);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.5"></div>
              <div id="stAiTestResultBox" hidden style="padding:10px 12px;border-radius:8px;border:1px solid var(--border-subtle);font-size:13px;line-height:1.5"></div>
            </div>

            <details class="sub-card" style="padding:10px 13px">
              <summary class="small sub" style="cursor:pointer;font-weight:700">세부 설정 (기억 대화 수 · 최대 토큰 · 창의성 · 캐시 유지 시간)</summary>
              <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
                <div class="field-block">
                  <span class="small sub">클로드 프롬프트 캐시 유지 시간 (RisuAI 3단 캐싱 기본 적용)</span>
                  <select class="inp" id="stClaudeCacheTtl">
                    <option value="5m" ${(p.claudeCacheTtl || '5m') !== '1h' ? 'selected' : ''}>5분 기본 캐시 (연속 대화 시 가장 저렴)</option>
                    <option value="1h" ${p.claudeCacheTtl === '1h' ? 'selected' : ''}>1시간 확장 캐시 (5분 이상 쉬며 읽을 때 유리)</option>
                  </select>
                </div>
                <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
                  <div class="field-block">
                    <span class="small sub">기억 대화 수</span>
                    <input type="number" class="inp" id="stCtxMsgs" value="${p.contextMessages}" min="6" max="400">
                  </div>
                  <div class="field-block">
                    <span class="small sub">최대 출력 토큰</span>
                    <input type="number" class="inp" id="stMaxTok" value="${p.maxTokens}" min="1024" max="32768">
                  </div>
                  <div class="field-block">
                    <span class="small sub">창의성 (Temperature)</span>
                    <input type="number" class="inp" id="stTemp" value="${p.temperature}" min="0" max="1.5" step="0.05">
                  </div>
                </div>
              </div>
            </details>
          </div>`;
      } else if (curSection === 'usage') {
        paneHtml = `<div id="usageSettingsSlot" style="display:flex;flex-direction:column;gap:12px"></div>`;
      } else if (curSection === 'account') {
        paneHtml = `
          ${
            gdSess
              ? `<div class="sub-card" style="background:var(--panel)">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
                    <div style="display:flex;align-items:center;gap:10px">
                      <img src="./icons/theme/${mk}_01.png" alt="" width="36" height="36" class="px-img">
                      <div>
                        <strong style="font-size:14.5px">${esc(gdSess.displayName)}님의 서재 (<code>${esc(gdSess.userId)}</code>)</strong>
                        <div class="sub small">대화 · 프로필 · 유저 노트 · 내 키가 내 서재에 단독 동기화 중입니다.</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px">
                      <button type="button" class="btn sm soft" id="btnTestAndSyncGDrive">지금 동기화</button>
                      <button type="button" class="btn sm danger" id="btnGdLogoutInSettings">로그아웃</button>
                    </div>
                  </div>
                </div>`
              : `<div class="sub-card" style="align-items:center;text-align:center">
                  <div class="sub small">로그인하면 기기 어디서나 내 서재와 테마가 이어집니다.</div>
                  <div style="display:flex;gap:8px;justify-content:center">
                    <button type="button" class="btn primary" id="btnOpenGdLoginSheet">로그인</button>
                    <button type="button" class="btn soft" id="btnOpenGdRegisterSheet">새 계정 만들기</button>
                  </div>
                </div>`
          }

          <div class="sub-card">
            <strong style="font-size:13.5px">내 서재 캐릭터 테마</strong>
            <div class="char-pick-grid" id="settingsThemeGrid">
              ${Object.values(THEME_META)
                .map((tm) => {
                  const isOn = mk === tm.key;
                  return `
                    <button type="button" class="char-pick-card ${isOn ? 'on' : ''}" data-pick-my-theme="${tm.key}">
                      <img src="./icons/theme/${tm.key}_01.png" alt="">
                      <div class="char-pick-info">
                        <div class="char-pick-name">${esc(tm.label)}</div>
                        <div class="char-pick-desc">${esc(tm.desc)}</div>
                      </div>
                      <span class="char-pick-badge">${isOn ? '사용 중' : '선택'}</span>
                    </button>`;
                })
                .join('')}
            </div>
          </div>

          <details class="sub-card" style="padding:10px 13px">
            <summary class="small sub" style="cursor:pointer;font-weight:700">백업 파일 저장 · 서버 연결 관리</summary>
            <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
              <div style="display:flex;gap:7px;flex-wrap:wrap">
                <button type="button" class="btn sm" id="btnExportFullBackup">내 서재(.json) 백업</button>
                <button type="button" class="btn sm" id="btnImportFullBackup">백업 복원</button>
                <input type="file" id="inpRestoreBackup" accept=".json" hidden>
              </div>
              <div class="field-block">
                <span class="small sub">동기화 서버 URL</span>
                <div style="display:flex;gap:6px">
                  <input class="inp" id="stGdUrl" value="${esc(gd.scriptUrl || '')}" style="flex:1">
                  <button type="button" class="btn sm" id="btnSaveGdUrlOnly">저장</button>
                </div>
              </div>
              <label class="small" style="display:flex;align-items:center;gap:6px;cursor:pointer">
                <input type="checkbox" id="stGdSyncKeys" ${gd.syncApiKeys !== false ? 'checked' : ''}>
                <span>내 계정에 내 API 키 암호화 동기화</span>
              </label>
            </div>
          </details>`;
      } else if (curSection === 'ponkku') {
        paneHtml = `<div id="ponkkuSettingsSlot" style="display:flex;flex-direction:column;gap:12px"></div>`;
      } else if (curSection === 'advanced') {
        const cr = { ...L.DEFAULT_COMMON_RULES_CFG, ...(p.commonRules || {}) };
        paneHtml = `
          <div class="sub-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
              <div>
                <strong style="font-size:13.5px">공통 시스템 규칙 (사칭·독심 방지 · 일본 여성향 섬세한 감정 서사 · 이미지 규칙)</strong>
                <div class="sub small">유저 대사 대필 차단, 일본 여성향 특유의 섬세한 감정 묘사와 서사 기본 적용, 상황 이미지 2장 출력, HUD 빈 줄 보호</div>
              </div>
              <input type="checkbox" class="switch" id="stCrEnabled" ${cr.enabled !== false ? 'checked' : ''}>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:4px">
              <div class="field-block">
                <span class="small sub">상황 이미지 출력 개수</span>
                <select class="inp" id="stCrImgMode">
                  <option value="crack_native" ${!cr.imageRuleMode || cr.imageRuleMode === 'crack_native' ? 'selected' : ''}>크랙 순정 (## img rule)</option>
                  <option value="auto_2" ${cr.imageRuleMode === 'auto_2' ? 'selected' : ''}>이미지 있는 작품 응답당 2장</option>
                  <option value="always_2" ${cr.imageRuleMode === 'always_2' ? 'selected' : ''}>항상 2장</option>
                  <option value="off" ${cr.imageRuleMode === 'off' ? 'selected' : ''}>제한 안 함</option>
                </select>
              </div>
              <div class="field-block">
                <span class="small sub">모델별 문체 보정</span>
                <select class="inp" id="stTuningMode">
                  <option value="auto" ${p.tuningMode === 'auto' ? 'selected' : ''}>모델 자동 맞춤</option>
                  <option value="claude" ${p.tuningMode === 'claude' ? 'selected' : ''}>Claude 건조·비숭배</option>
                  <option value="gemini" ${p.tuningMode === 'gemini' ? 'selected' : ''}>Gemini 서사 호흡</option>
                  <option value="deepseek" ${p.tuningMode === 'deepseek' ? 'selected' : ''}>DeepSeek 번역투 억제</option>
                  <option value="qwen" ${p.tuningMode === 'qwen' ? 'selected' : ''}>Qwen 한자 차단</option>
                  <option value="gpt" ${p.tuningMode === 'gpt' ? 'selected' : ''}>GPT 요약병 차단</option>
                  <option value="off" ${p.tuningMode === 'off' ? 'selected' : ''}>끄기</option>
                </select>
              </div>
            </div>
          </div>

          <div class="sub-card">
            <strong style="font-size:13.5px">RP 장기 기억 자동 요약</strong>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">
              <div class="field-block">
                <span class="small sub">요약에 사용할 AI</span>
                <select class="inp" id="stRpModel">
                  <option value="same" ${!p.rpSummarizerModel || p.rpSummarizerModel === 'same' ? 'selected' : ''}>현재 대화 AI 모델과 동일</option>
                  ${models
                    .filter((m) => m.hasKey)
                    .map(
                      (m) =>
                        `<option value="${esc(m.value)}" ${p.rpSummarizerModel === m.value ? 'selected' : ''}>${esc(m.label)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="field-block">
                <span class="small sub">자동 요약 주기 (0 = 수동 실행)</span>
                <input type="number" class="inp" id="stRpEvery" value="${p.rpAutoEveryTurns || 0}" min="0" max="50">
              </div>
            </div>
          </div>

          <div class="sub-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <strong style="font-size:13.5px">NovelAI 실시간 삽화 토큰 (선택)</strong>
              <span class="tag green">내 계정 전용 · 타인 비공유</span>
            </div>
            <div class="sub small">공용이 아니며 내 계정(<code>${esc(S.currentUserId())}</code>) 개인 서재에만 단독 보관됩니다. (V5 무료 배터리 보호 내장)</div>
            <input type="password" class="inp" id="stNaiKey" value="${esc(sec.naiKey || '')}" placeholder="NovelAI Persistent Token (pst-...)">
            <input class="inp" id="stNaiProxy" value="${esc(sec.naiProxyUrl || '')}" placeholder="iOS용 CORS Worker URL (선택)">
          </div>`;
      }

      openModal(`
        <div class="modal-sheet wide" style="max-width:680px;max-height:min(88dvh,720px)">
          <div class="modal-header">
            <div style="display:flex;align-items:center;gap:8px">
              <button type="button" class="btn sm" id="btnSettingsBackDepth1">← 설정</button>
              <h2>${esc(secTitle)}</h2>
            </div>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content">${paneHtml}</div>
          <div class="modal-footer" style="justify-content:space-between">
            <button type="button" class="btn" id="btnSettingsBackFooter">← 목록</button>
            <div style="display:flex;gap:8px">
              ${curSection === 'ai' ? `<button type="button" class="btn soft" id="btnTestAiConnection">연결 테스트</button>` : ''}
              <button type="button" class="btn primary" id="btnSaveSettingsDone">저장 후 닫기</button>
            </div>
          </div>
        </div>`);

      if (curSection === 'ponkku' && $('ponkkuSettingsSlot')) {
        mountPonkkuConfigurator($('ponkkuSettingsSlot'));
      }
      if (curSection === 'usage' && $('usageSettingsSlot')) {
        mountUsageLedgerPane($('usageSettingsSlot'));
      }
      if (curSection === 'ai' && $('stLiveOneTurnCostHint')) {
        const refreshApiCostHint = () => {
          const hintBox = $('stLiveOneTurnCostHint');
          if (!hintBox) return;
          const selVal = $('stActiveModel')?.value || p.activeModel;
          if (!selVal) {
            hintBox.textContent = '모델을 선택하면 1회 답변 예상 금액이 표시됩니다.';
            return;
          }
          const selLen = $('stReplyLengthMode')?.value || p.replyLengthMode || 'dearest_1500';
          const selTtl = $('stClaudeCacheTtl')?.value || p.claudeCacheTtl || '5m';
          const est = L.estimateModelOneTurnCost?.(selVal, { ...p, replyLengthMode: selLen, claudeCacheTtl: selTtl });
          if (!est) return;
          hintBox.innerHTML = est.isFree
            ? `<strong>1회 답변 예상 금액: 0원 (무료 티어 지원)</strong>`
            : `<strong>1회 답변 예상 금액: ${esc(est.badge)}</strong> <span class="sub small">(${esc(
                est.detail
              )} · 미캐싱 시 약 ${Math.round(est.noCacheKrw)}원)</span>`;
        };
        refreshApiCostHint();
        $('stActiveModel')?.addEventListener('change', refreshApiCostHint);
        $('stReplyLengthMode')?.addEventListener('change', refreshApiCostHint);
        $('stClaudeCacheTtl')?.addEventListener('change', refreshApiCostHint);
      }

      const collectCurrentSectionValues = async () => {
        if (curSection === 'ai') {
          if (selectedAiProv && selectedAiProv !== 'custom' && $('stSingleApiKey')) {
            const nextKeys = { ...(state.secrets?.keys || {}) };
            nextKeys[selectedAiProv] = $('stSingleApiKey').value.trim();
            state.secrets = S.saveSecrets({ keys: nextKeys });
          }
          if ($('stActiveModel')?.value) p.activeModel = $('stActiveModel').value;
          if ($('stReplyLengthMode')) p.replyLengthMode = $('stReplyLengthMode').value;
          if ($('stThinkLevel')) p.thinkLevel = $('stThinkLevel').value;
          if ($('stClaudeCacheTtl')) p.claudeCacheTtl = $('stClaudeCacheTtl').value;
          if ($('stCtxMsgs')) p.contextMessages = Number($('stCtxMsgs').value) || 20;
          if ($('stMaxTok')) p.maxTokens = Number($('stMaxTok').value) || 8192;
          if ($('stTemp')) p.temperature = Number($('stTemp').value) || 0.85;
        } else if (curSection === 'account') {
          if ($('stGdUrl')) {
            state.gdriveCfg = S.saveGDriveConfig({
              enabled: true,
              scriptUrl: $('stGdUrl').value.trim(),
              syncApiKeys: $('stGdSyncKeys')?.checked !== false,
            });
          }
        } else if (curSection === 'advanced') {
          p.commonRules = {
            ...L.DEFAULT_COMMON_RULES_CFG,
            ...(p.commonRules || {}),
            enabled: $('stCrEnabled')?.checked !== false,
            imageRuleMode: $('stCrImgMode')?.value || 'crack_native',
          };
          if ($('stTuningMode')) p.tuningMode = $('stTuningMode').value;
          if ($('stRpModel')) p.rpSummarizerModel = $('stRpModel').value;
          if ($('stRpEvery')) p.rpAutoEveryTurns = Number($('stRpEvery').value) || 0;
          if ($('stNaiKey')) {
            state.secrets = S.saveSecrets({
              naiKey: $('stNaiKey').value.trim(),
              naiProxyUrl: ($('stNaiProxy')?.value || '').trim(),
            });
          }
        }
        await savePrefs();
      };

      const switchAiProvInModal = async (nextProv) => {
        await collectCurrentSectionValues();
        selectedAiProv = nextProv;
        if (nextProv !== 'custom' && L.BUILTIN_PROVIDERS[nextProv]?.presets?.[0]?.[0]) {
          const curP = String(p.activeModel || '').split(':')[0];
          if (curP !== nextProv) {
            p.activeModel = `${nextProv}:${L.BUILTIN_PROVIDERS[nextProv].presets[0][0]}`;
          }
        } else if (nextProv === 'custom' && (p.customEndpoints || [])[0]?.id) {
          p.activeModel = `custom:${p.customEndpoints[0].id}`;
        }
        renderSettings();
      };

      $('stAiProvSelect')?.addEventListener('change', (e) => switchAiProvInModal(e.target.value));
      document.querySelectorAll('[data-quick-ai-prov]').forEach((b) => {
        b.onclick = () => switchAiProvInModal(b.dataset.quickAiProv);
      });
      $('btnToggleSingleKeyVis')?.addEventListener('click', () => {
        const inp = $('stSingleApiKey');
        const btn = $('btnToggleSingleKeyVis');
        if (!inp || !btn) return;
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.textContent = show ? '숨김' : '표시';
      });
      $('btnClearSingleKey')?.addEventListener('click', async () => {
        if ($('stSingleApiKey')) $('stSingleApiKey').value = '';
        await collectCurrentSectionValues();
        renderSettings();
        toast('API 키를 지웠어요.');
      });

      $('btnFetchLiveModelsFromApi')?.addEventListener('click', async () => {
        await collectCurrentSectionValues();
        const btn = $('btnFetchLiveModelsFromApi');
        const keyNow = String(state.secrets?.keys?.[selectedAiProv] || '').trim();
        if (!keyNow) {
          toast('먼저 위 API 키 입력칸에 키를 붙여넣어 주세요.', 'warn');
          $('stSingleApiKey')?.focus();
          return;
        }
        if (btn) {
          btn.disabled = true;
          btn.textContent = '최신 모델 조회 중…';
        }
        try {
          const fetched = await L.fetchLiveProviderModels(selectedAiProv, keyNow);
          p.extraModels = p.extraModels || {};
          const existing = Array.isArray(p.extraModels[selectedAiProv]) ? p.extraModels[selectedAiProv] : [];
          const seen = new Set(existing.map((x) => x[0]));
          let addedCnt = 0;
          for (const [id, lbl] of fetched) {
            if (!seen.has(id)) {
              existing.push([id, lbl]);
              seen.add(id);
              addedCnt++;
            }
          }
          p.extraModels[selectedAiProv] = existing;
          await savePrefs();
          renderSettings();
          toast(
            addedCnt > 0
              ? `API 서버에서 신규 모델 ${addedCnt}종을 추가로 불러왔어요!`
              : '이미 최신 모델 목록이 모두 반영되어 있습니다.'
          );
        } catch (err) {
          toast(err.message || '모델 목록 불러오기 실패', 'err', 4200);
          if (btn) {
            btn.disabled = false;
            btn.textContent = '↻ API에서 최신 모델 목록 불러오기';
          }
        }
      });

      $('btnAddExtraModelId')?.addEventListener('click', async () => {
        const rawId = ($('inpExtraModelId')?.value || '').trim();
        const rawLbl = ($('inpExtraModelLabel')?.value || '').trim();
        if (!rawId) {
          toast('추가할 모델 ID를 입력해 주세요.', 'warn');
          $('inpExtraModelId')?.focus();
          return;
        }
        await collectCurrentSectionValues();
        p.extraModels = p.extraModels || {};
        const list = Array.isArray(p.extraModels[selectedAiProv]) ? p.extraModels[selectedAiProv] : [];
        if (!list.some((x) => x[0] === rawId)) {
          list.unshift([rawId, rawLbl || rawId]);
        }
        p.extraModels[selectedAiProv] = list;
        p.activeModel = `${selectedAiProv}:${rawId}`;
        await savePrefs();
        renderSettings();
        toast(`모델 [${rawLbl || rawId}]을(를) 추가하고 선택했어요!`);
      });

      $('btnTestAiConnection')?.addEventListener('click', async () => {
        await collectCurrentSectionValues();
        const box = $('stAiTestResultBox');
        const btn = $('btnTestAiConnection');
        if (!box || !btn) return;
        box.hidden = false;
        box.style.background = 'var(--panel-2)';
        box.style.borderColor = 'var(--border-subtle)';
        box.style.color = 'var(--label)';
        box.textContent = '선택한 AI 모델로 연결을 확인하고 있습니다…';
        btn.disabled = true;
        btn.textContent = '확인 중…';
        try {
          const spec = L.resolveModelSpec(p.activeModel, p, state.secrets);
          const reply = await L.streamLlmCall(
            spec,
            {
              systemTop: 'You are verifying an API connection. Reply briefly with OK.',
              systemStatic: '',
              systemDynamic: '',
              bottomForce: '',
              prefill: '',
              messages: [{ role: 'user', content: '연결 테스트입니다. OK 두 글자만 답하세요.' }],
            },
            { ...p, maxTokens: 1024, temperature: 0, thinkLevel: 'low', _isConnectionTest: true },
            null,
            null
          );
          box.style.background = 'rgba(22, 163, 74, 0.10)';
          box.style.borderColor = 'rgba(22, 163, 74, 0.45)';
          box.innerHTML = `<strong>연결 성공 (${esc(spec.providerName)})</strong> — 응답 확인 완료 (${esc(
            String(reply || 'OK').trim().slice(0, 40)
          )}). 바로 대화할 수 있습니다.`;
          refreshModelCapsule();
          renderSidebarAndCounts();
        } catch (err) {
          box.style.background = 'rgba(220, 38, 38, 0.09)';
          box.style.borderColor = 'rgba(220, 38, 38, 0.45)';
          box.innerHTML = `<strong>연결 실패:</strong> ${esc(err.message || String(err))}`;
        } finally {
          btn.disabled = false;
          btn.textContent = '연결 테스트';
        }
      });

      const goBackToDepth1 = async () => {
        await collectCurrentSectionValues();
        curSection = '';
        renderSettings();
      };
      $('btnSettingsBackDepth1').onclick = goBackToDepth1;
      $('btnSettingsBackFooter').onclick = goBackToDepth1;

      document.querySelectorAll('[data-pick-my-theme]').forEach((card) => {
        card.onclick = async () => {
          const picked = card.dataset.pickMyTheme;
          if (!THEME_META[picked]) return;
          p.theme = picked;
          p._prevPastelTheme = picked;
          await savePrefs();
          if (S.isGDriveConfigured()) {
            S.updateGDriveProfile({ theme: picked }).catch(() => {});
          }
          renderSettings();
          toast(`${THEME_META[picked].label} 테마로 변경했어요.`);
        };
      });

      $('btnAddCustomEp')?.addEventListener('click', async () => {
        const baseUrl = ($('inpCustBase')?.value || '').trim();
        const modelId = ($('inpCustModel')?.value || '').trim();
        const label = ($('inpCustLabel')?.value || '').trim() || modelId;
        const apiKey = ($('inpCustKey')?.value || '').trim();
        if (!baseUrl || !modelId) {
          toast('Base URL과 모델 ID를 모두 입력해 주세요.', 'warn');
          return;
        }
        await collectCurrentSectionValues();
        const epId = S.uid('ep');
        p.customEndpoints = p.customEndpoints || [];
        p.customEndpoints.push({ id: epId, label, baseUrl, modelId, apiKey });
        p.activeModel = `custom:${epId}`;
        await savePrefs();
        renderSettings();
        toast(`커스텀 모델 [${label}]을(를) 추가했어요!`);
      });

      document.querySelectorAll('[data-del-cust-ep]').forEach((b) => {
        b.onclick = async () => {
          await collectCurrentSectionValues();
          p.customEndpoints = p.customEndpoints || [];
          p.customEndpoints.splice(Number(b.dataset.delCustEp), 1);
          await savePrefs();
          renderSettings();
        };
      });

      $('btnSaveGdUrlOnly')?.addEventListener('click', async () => {
        await collectCurrentSectionValues();
        toast('서버 주소를 저장했어요.');
        renderSettings();
      });
      $('btnOpenGdLoginSheet')?.addEventListener('click', async () => {
        await collectCurrentSectionValues();
        openGDriveAuthModal({ canClose: true, defaultMode: 'login' });
      });
      $('btnOpenGdRegisterSheet')?.addEventListener('click', async () => {
        await collectCurrentSectionValues();
        openGDriveAuthModal({ canClose: true, defaultMode: 'register' });
      });
      $('btnGdLogoutInSettings')?.addEventListener('click', async () => {
        await collectCurrentSectionValues();
        await performGDriveLogout();
      });
      $('btnTestAndSyncGDrive')?.addEventListener('click', async () => {
        await collectCurrentSectionValues();
        const btn = $('btnTestAndSyncGDrive');
        btn.disabled = true;
        btn.textContent = '동기화 중…';
        try {
          await S.pingGDrive();
          await S.syncAllWithGDrive();
          await reloadAllData();
          renderSettings();
          toast('내 서재 동기화 완료!');
        } catch (err) {
          toast(err.message || '동기화 실패', 'err', 4200);
          btn.disabled = false;
          btn.textContent = '지금 동기화';
        }
      });

      $('btnExportFullBackup')?.addEventListener('click', async () => {
        const dump = {
          kind: 'dearest-chat-backup',
          version: 3,
          exportedAt: new Date().toISOString(),
          stories: await S.listStoriesForCurrentUser(),
          rooms: await S.listRoomsForCurrentUser(),
          personas: await S.listPersonasForCurrentUser(),
          prefs: state.prefs,
        };
        downloadBlobFile(
          JSON.stringify(dump, null, 2),
          `디어리스트챗_내서재백업_${new Date().toISOString().slice(0, 10)}.json`
        );
      });

      $('btnImportFullBackup')?.addEventListener('click', () => $('inpRestoreBackup')?.click());
      $('inpRestoreBackup')?.addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const j = JSON.parse(await f.text());
          for (const st of j.stories || []) await S.saveStory(st);
          for (const rm of j.rooms || []) await S.saveRoom(rm);
          for (const ps of j.personas || []) await S.savePersona(ps);
          if (j.prefs) {
            state.prefs = { ...DEFAULT_PREFS, ...j.prefs };
            await savePrefs();
          }
          await reloadAllData();
          switchNav(state.nav);
          toast('백업 복원이 완료되었어요!');
        } catch (err) {
          toast('백업 파일을 읽지 못했어요: ' + err.message, 'err');
        }
      });

      $('btnSaveSettingsDone').onclick = async () => {
        await collectCurrentSectionValues();
        autoPickAvailableModelIfNeeded();
        await savePrefs();
        closeModal();
        refreshModelCapsule();
        renderSidebarAndCounts();
        if (state.nav === 'stories') renderStoriesGrid();
        else if (state.nav === 'chatroom') renderActiveChatRoom();
        toast('설정을 저장했어요.');
      };
    };

    renderSettings();
  }

  // ==================== 4인 캐릭터 테마 자동 귀속 로그인 & 계정 생성 ====================
  async function performGDriveLogout() {
    const prevUid = S.currentUserId();
    S.signOutGDrive();
    try { localStorage.removeItem('dearest_bound_theme_v1'); } catch (_) {}
    await S.purgeAccountLocalCache(prevUid);
    state.activeRoomId = null;
    await reloadAllData();
    switchNav('stories');
    toast('로그아웃되었어요. 내 개인 대화 캐시를 안전하게 닫았습니다.');
    if (S.isGDriveServerSet() && S.loadGDriveConfig().requireLoginGate !== false) {
      openGDriveAuthModal({ canClose: false, defaultMode: 'login' });
    }
  }

  function downloadBlobFile(contentStr, filename, mimeType = 'application/json;charset=utf-8') {
    const blob = new Blob([contentStr], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 300);
  }

  async function applyParsedRpHelperRoom(targetRoom, parsedItem, extraLoreCards = []) {
    if (targetRoom && parsedItem?.rpMemory) {
      targetRoom.rpMemory = {
        ...RP.createEmptyMemory(),
        ...parsedItem.rpMemory,
        updatedAt: Date.now(),
      };
      if (parsedItem.roomSheet) {
        targetRoom.roomSheet = [targetRoom.roomSheet, parsedItem.roomSheet].filter(Boolean).join('\n\n');
      }
      const incomingLore = [...(parsedItem.loreCards || []), ...extraLoreCards];
      if (incomingLore.length) {
        const existingTitles = new Set((targetRoom.lorebook || []).map((c) => c.title));
        targetRoom.lorebook = [
          ...(targetRoom.lorebook || []),
          ...incomingLore.filter((c) => c.title && !existingTitles.has(c.title)),
        ];
      }
      await S.saveRoom(targetRoom);
    } else if (extraLoreCards.length) {
      const existingTitles = new Set((state.prefs.globalLorebook || []).map((c) => c.title));
      state.prefs.globalLorebook = [
        ...(state.prefs.globalLorebook || []),
        ...extraLoreCards.filter((c) => c.title && !existingTitles.has(c.title)),
      ];
      await savePrefs();
    }
  }

  async function handleRpHelperFileImport(file, targetRoom = null, onAfter = null) {
    try {
      const raw = await file.text();
      const parsed = RP.parseRpHelperFile(raw, file.name);

      if (!parsed.rooms.length && parsed.allLoreCards.length) {
        if (targetRoom) {
          await applyParsedRpHelperRoom(targetRoom, { rpMemory: targetRoom.rpMemory }, parsed.allLoreCards);
          renderActiveChatRoom();
          toast(`이 대화방에 자료집 카드 ${parsed.allLoreCards.length}장을 가져왔어요!`);
        } else {
          await applyParsedRpHelperRoom(null, null, parsed.allLoreCards);
          toast(`전역 자료집에 카드 ${parsed.allLoreCards.length}장을 가져왔어요!`);
        }
        onAfter?.();
        return;
      }

      if (parsed.rooms.length === 1) {
        const item = parsed.rooms[0];
        if (targetRoom) {
          await applyParsedRpHelperRoom(targetRoom, item);
          renderActiveChatRoom();
          toast(`「${item.title}」 장기 기억을 현재 방에 반영했어요!`);
        } else {
          const created = await S.saveRoom({
            storyId: findMatchingStoryId(item.title),
            title: item.title,
            userName: state.personas[0]?.name || '유저',
            personaId: state.personas[0]?.id || '',
            rpMemoryEnabled: true,
            rpMemory: item.rpMemory,
            roomSheet: item.roomSheet || '',
            lorebook: item.loreCards || [],
            turns: [],
          });
          state.rooms = await S.listRoomsForCurrentUser();
          state.activeRoomId = created.id;
          closeModal();
          switchNav('chatroom');
          toast(`「${item.title}」 장기 기억으로 새 대화방을 열었어요!`);
        }
        onAfter?.();
        return;
      }

      openModal(`
        <div class="modal-sheet">
          <div class="modal-header">
            <h2>가져올 대화 기억 선택 (${parsed.rooms.length}개)</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content">
            <div style="display:flex;flex-direction:column;gap:7px;max-height:360px;overflow-y:auto">
              ${parsed.rooms
                .map(
                  (rm, idx) => `
                <button type="button" class="sub-card" data-pick-rph-room="${idx}" style="text-align:left;cursor:pointer;padding:10px 12px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%">
                    <strong style="font-size:13px">${esc(rm.title)}</strong>
                    <span class="tag blue">관계 ${(rm.rpMemory.relations || []).length}</span>
                  </div>
                  <div class="sub small" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">
                    ${esc((rm.rpMemory.currentSituation || rm.rpMemory.eventLog || '저장된 기억').slice(0, 110))}
                  </div>
                </button>`
                )
                .join('')}
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" data-close-modal>닫기</button>
          </div>
        </div>`);

      document.querySelectorAll('[data-pick-rph-room]').forEach((btn) => {
        btn.onclick = async () => {
          const item = parsed.rooms[Number(btn.dataset.pickRphRoom)];
          closeModal();
          if (targetRoom) {
            await applyParsedRpHelperRoom(targetRoom, item);
            renderActiveChatRoom();
            toast(`「${item.title}」 기억을 현재 대화방에 적용했어요!`);
          } else {
            const created = await S.saveRoom({
              storyId: findMatchingStoryId(item.title),
              title: item.title,
              userName: state.personas[0]?.name || '유저',
              personaId: state.personas[0]?.id || '',
              rpMemoryEnabled: true,
              rpMemory: item.rpMemory,
              roomSheet: item.roomSheet || '',
              lorebook: item.loreCards || [],
              turns: [],
            });
            state.rooms = await S.listRoomsForCurrentUser();
            state.activeRoomId = created.id;
            switchNav('chatroom');
            toast(`「${item.title}」 기억으로 새 대화방을 열었어요!`);
          }
        };
      });
    } catch (err) {
      toast(err.message || 'RP 도우미 파일 읽기 실패', 'err', 4500);
    }
  }

  async function openGDriveAuthModal({ canClose = true, defaultMode = 'login', defaultTheme = '' } = {}) {
    let mode = defaultMode;
    let takenThemes = [];
    let canRegister = true;
    let chosenTheme =
      defaultTheme ||
      (/[?&]melo\b/i.test(location.search || '')
        ? 'mymelody'
        : /[?&]cinna\b/i.test(location.search || '')
        ? 'cinnamoroll'
        : /[?&]keroppi\b/i.test(location.search || '')
        ? 'keroppi'
        : getThemeMascotKey());
    const unclaimed = await S.countUnclaimedLocalItems();

    const paintAuth = () => {
      const mk = THEME_META[chosenTheme] ? chosenTheme : 'kuromi';
      openModal(`
        <div class="modal-sheet narrow">
          <div class="modal-header">
            <h2>
              <img src="./icons/theme/${mk}_01.png" alt="" width="20" height="20" class="px-img">
              <span>내 서재 로그인</span>
            </h2>
            ${canClose ? `<button type="button" class="tbtn icon" data-close-modal>✕</button>` : ''}
          </div>
          <div class="modal-content">
            <div class="seg" style="display:grid;grid-template-columns:1fr 1fr;width:100%">
              <button type="button" class="${mode === 'login' ? 'on' : ''}" data-authmode="login">로그인</button>
              <button type="button" class="${mode === 'register' ? 'on' : ''}" data-authmode="register">새 계정 만들기</button>
            </div>

            ${
              mode === 'register'
                ? `<div class="field-block">
                    <span class="small sub" style="font-weight:700">내 전용 캐릭터 테마 고르기 (로그인할 때마다 자동 적용!)</span>
                    <div class="char-pick-grid">
                      ${Object.values(THEME_META)
                        .map((tm) => {
                          const isOn = chosenTheme === tm.key;
                          return `
                            <button type="button" class="char-pick-card ${isOn ? 'on' : ''}" data-auth-theme="${tm.key}">
                              <img src="./icons/theme/${tm.key}_01.png" alt="">
                              <div class="char-pick-info">
                                <div class="char-pick-name">${esc(tm.label)}</div>
                                <div class="char-pick-desc">${esc(tm.desc)}</div>
                              </div>
                              <span class="char-pick-badge">${isOn ? '선택 ✓' : '선택'}</span>
                            </button>`;
                        })
                        .join('')}
                    </div>
                  </div>`
                : `<div class="sub small" style="line-height:1.5">내 아이디로 로그인하면 내가 고른 캐릭터 테마와 나만의 비공개 대화 서재가 바로 열려요.</div>`
            }

            <div class="field-block">
              <span class="small sub" style="font-weight:700">${mode === 'login' ? '아이디 (또는 내 닉네임)' : '아이디'}</span>
              <input class="inp" id="gdAuthUid" placeholder="${
                mode === 'login' ? '아이디 또는 닉네임 입력' : '영문 · 숫자 · 한글 2자 이상'
              }" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off">
            </div>

            ${
              mode === 'register'
                ? `<div class="field-block">
                    <span class="small sub" style="font-weight:700">닉네임 (서재 이름 · 작품 공유 칩스에 표시)</span>
                    <input class="inp" id="gdAuthName" placeholder="예: 우지, 아내, 친구 이름" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off">
                  </div>`
                : ''
            }

            <div class="field-block">
              <span class="small sub" style="font-weight:700">비밀번호</span>
              <div style="display:flex;gap:6px;align-items:center">
                <input type="password" class="inp" id="gdAuthPw" placeholder="4자리 이상" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" style="flex:1">
                <button type="button" class="btn sm" id="btnToggleAuthPwVis" style="flex:none">표시</button>
              </div>
            </div>

            <label class="small" style="display:flex;align-items:center;gap:7px;cursor:pointer">
              <input type="checkbox" id="gdAuthRemember" checked>
              <span>이 기기에서 로그인 유지</span>
            </label>

            ${
              unclaimed.total > 0
                ? `<label class="small" style="display:flex;align-items:flex-start;gap:7px;cursor:pointer;padding:9px 11px;border-radius:7px;border:1px solid var(--soft-border);background:var(--soft-flat)">
                    <input type="checkbox" id="gdAuthAdoptLocal" checked style="margin-top:2px">
                    <span>로그인 전 이 기기에 만들어 둔 작품(${unclaimed.stories}개)·대화(${unclaimed.rooms}개)를 내 서재로 가져오기</span>
                  </label>`
                : ''
            }
          </div>
          <div class="modal-footer" style="flex-direction:column;gap:6px">
            <button type="button" class="btn primary big" id="btnExecGdAuth" style="width:100%" ${
              mode === 'register' && !canRegister ? 'disabled' : ''
            }>
              ${
                mode === 'login'
                  ? '로그인'
                  : canRegister
                  ? `<img src="./icons/theme/${mk}_08.png" alt="" width="15" height="15" class="px-img"><span>${esc(THEME_META[mk].label)} 서재로 시작하기</span>`
                  : '현재 신규 가입이 닫혀 있어요'
              }
            </button>
            <button type="button" class="tbtn small" id="btnSkipAuthBrowse" style="width:100%">로그인 없이 이 기기에서 먼저 둘러보기</button>
          </div>
        </div>`);

      document.querySelectorAll('[data-authmode]').forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.authmode;
          paintAuth();
        };
      });

      document.querySelectorAll('[data-auth-theme]').forEach((card) => {
        card.onclick = () => {
          const typedUid = $('gdAuthUid')?.value || '';
          const typedName = $('gdAuthName')?.value || '';
          const typedPw = $('gdAuthPw')?.value || '';
          chosenTheme = card.dataset.authTheme;
          state.prefs.theme = chosenTheme;
          applyVisualPrefs();
          paintAuth();
          if ($('gdAuthUid')) $('gdAuthUid').value = typedUid;
          if ($('gdAuthName')) $('gdAuthName').value = typedName;
          if ($('gdAuthPw')) $('gdAuthPw').value = typedPw;
        };
      });

      const submitAuth = async () => {
        const userId = $('gdAuthUid').value.trim();
        const password = $('gdAuthPw').value;
        const remember = $('gdAuthRemember').checked;
        const shouldAdopt = Boolean($('gdAuthAdoptLocal')?.checked);
        const btn = $('btnExecGdAuth');
        btn.disabled = true;
        btn.textContent = mode === 'login' ? '서재 여는 중…' : '계정 만드는 중…';

        try {
          let boundTheme = chosenTheme;
          if (mode === 'register') {
            const displayName = $('gdAuthName')?.value.trim() || userId;
            const regInfo = await S.registerGDriveAccount({
              userId,
              password,
              displayName,
              theme: chosenTheme,
              remember,
            });
            boundTheme = regInfo.theme || chosenTheme;
            const newUidKey = S.currentUserId();
            const initPrefs = { ...DEFAULT_PREFS, theme: boundTheme, _prevPastelTheme: boundTheme };
            await S.setKv(`appPrefs:${newUidKey}`, initPrefs);
            try { localStorage.setItem('dearest_bound_theme_v1', boundTheme); } catch (_) {}
            await S.pushPrefsToGDrive(initPrefs).catch(() => {});
          } else {
            const loginInfo = await S.signInGDriveAccount({ userId, password, remember });
            if (loginInfo.theme && THEME_META[loginInfo.theme]) {
              boundTheme = loginInfo.theme;
              try { localStorage.setItem('dearest_bound_theme_v1', boundTheme); } catch (_) {}
            }
          }

          if (shouldAdopt) {
            await S.adoptLocalDataToCurrentAccount().catch((e) => console.warn('[Adopt Local]', e));
          }

          await S.syncAllWithGDrive().catch((e) => console.warn('[Initial Sync]', e));
          await reloadAllData().catch((e) => console.warn('[Reload Data]', e));
          closeModal();
          switchNav('stories');
          const tMeta = THEME_META[getThemeMascotKey()] || THEME_META.kuromi;
          toast(`반가워요, ${S.loadGDriveSession()?.displayName || userId}님! ${tMeta.diary}가 열렸어요.`);
        } catch (err) {
          const rawMsg = String(err?.message || err || '');
          const friendly = /can't|cannot|undefined|load failed|failed to fetch/i.test(rawMsg)
            ? `브라우저 캐시를 새로고침 중이에요. 페이지를 새로고침(F5)한 뒤 다시 눌러 주세요! (${rawMsg.slice(0, 60)})`
            : rawMsg || '로그인에 실패했어요.';
          toast(friendly, 'err', 4600);
          btn.disabled = false;
          btn.textContent = mode === 'login' ? '로그인' : '시작하기';
        }
      };

      $('btnToggleAuthPwVis')?.addEventListener('click', () => {
        const pwInp = $('gdAuthPw');
        const visBtn = $('btnToggleAuthPwVis');
        if (!pwInp || !visBtn) return;
        const nextText = pwInp.type === 'password';
        pwInp.type = nextText ? 'text' : 'password';
        visBtn.textContent = nextText ? '숨김' : '표시';
      });
      $('btnExecGdAuth').onclick = submitAuth;
      $('btnSkipAuthBrowse')?.addEventListener('click', () => {
        try { sessionStorage.setItem('dearest_skip_gate_once', '1'); } catch (_) {}
        closeModal();
      });
      $('gdAuthPw').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitAuth();
      });
    };

    paintAuth();

    S.checkGDriveServerInfo()
      .then((info) => {
        if (!info || !$('gdAuthUid')) return;
        takenThemes = Array.isArray(info.takenThemes) ? info.takenThemes : [];
        canRegister = info.canRegister !== false;
        const cnt = Number(info.accountCount) || 0;
        const typed = Boolean($('gdAuthUid')?.value.trim() || $('gdAuthPw')?.value);

        if (!defaultTheme) {
          const firstFree = Object.keys(THEME_META).find((k) => !takenThemes.includes(k));
          if (firstFree) chosenTheme = firstFree;
        }
        if (cnt === 0 && !typed) {
          mode = 'register';
        }
        if (!typed) {
          if (mode === 'register') {
            state.prefs.theme = chosenTheme;
            applyVisualPrefs();
          }
          paintAuth();
        }
      })
      .catch(() => {});
  }

  function checkAndShowLoginGate() {
    try {
      if (sessionStorage.getItem('dearest_skip_gate_once') === '1') return false;
    } catch (_) {}
    if (S.isGDriveServerSet() && S.loadGDriveConfig().requireLoginGate !== false && !S.loadGDriveSession()) {
      openGDriveAuthModal({ canClose: false, defaultMode: 'login' });
      return true;
    }
    return false;
  }

  // ==================== 8. 팝오버 & 기존 크랙 로그 가져오기 & 튜토리얼 연결 ====================
  function openPopoverNear(anchorEl, html, { compact = false, extraClass = '', widthHint = 0 } = {}) {
    const pop = $('popoverRoot');
    if (!anchorEl || !pop) return;
    pop.className = `popover-panel${compact ? ' compact' : ''}${extraClass ? ` ${extraClass}` : ''}`;
    pop.innerHTML = html;
    pop.hidden = false;
    const r = anchorEl.getBoundingClientRect();
    const baseW = widthHint || (compact ? 176 : 320);
    const pw = Math.min(baseW, window.innerWidth - 24);
    const preferRightAlign = compact ? r.right > pw + 16 : r.left + r.width / 2 > window.innerWidth * 0.52;
    const rawLeft = preferRightAlign ? r.right - pw : r.left;
    const left = Math.max(12, Math.min(rawLeft, window.innerWidth - pw - 12));
    if (r.top > 340) {
      pop.style.bottom = `${window.innerHeight - r.top + 8}px`;
      pop.style.top = 'auto';
    } else {
      pop.style.top = `${r.bottom + 8}px`;
      pop.style.bottom = 'auto';
    }
    pop.style.left = `${left}px`;
  }
  function closePopover() {
    const pop = $('popoverRoot');
    if (!pop) return;
    pop.hidden = true;
    pop.className = 'popover-panel';
  }

  function findMatchingStoryId(candidateTitle) {
    const fold = P.foldName(candidateTitle || '');
    if (!fold) return '';
    const exact = state.stories.find((s) => P.foldName(s.title) === fold);
    if (exact) return exact.id;
    const partial = state.stories.find(
      (s) => P.foldName(s.title) && (fold.includes(P.foldName(s.title)) || P.foldName(s.title).includes(fold))
    );
    return partial ? partial.id : '';
  }

  function openCrackLogImportModal(preloadedCandidates = null) {
    let candidates = Array.isArray(preloadedCandidates) ? preloadedCandidates : [];
    let selectedSet = new Set(candidates.map((_, i) => i));
    let storyAssign = candidates.map((c) => findMatchingStoryId(c.title));

    const renderImportSheet = () => {
      openModal(`
        <div class="modal-sheet wide">
          <div class="modal-header">
            <h2>기존 크랙 대화 가져와서 이어하기</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content">
            <div class="drop-banner" id="logDropZone" style="margin-bottom:4px">
              <div>
                <div style="font-weight:750;font-size:14px;margin-bottom:3px">크랙에서 저장해 둔 대화 파일을 여기에 끌어다 놓으세요</div>
                <div class="sub small">
                  <code>.json</code> · <code>.txt</code> · <code>.md</code> · <code>.html</code> · <code>.epub</code> · <code>.zip</code> 파일을 모두 지원하며, 숨김 상태 주석(<code>[//]: #</code>)까지 그대로 보존해 이어 대화할 수 있어요!
                </div>
              </div>
              <div>
                <button type="button" class="btn primary" id="btnPickLogFiles">대화 파일 고르기</button>
                <input type="file" id="inpPickLogFiles" multiple accept=".json,.txt,.md,.html,.htm,.epub,.zip" hidden>
              </div>
            </div>

            ${
              !candidates.length
                ? `<div class="sub small" style="text-align:center;padding:18px 8px">파일을 선택하면 자동으로 대화 턴을 분석해 보여 드려요 (여러 파일 동시 선택 가능).</div>`
                : `
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>인식된 대화방 (${candidates.length}개 · 선택 ${selectedSet.size}개)</strong>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="btn sm" id="btnLogSelAll">전체 선택</button>
                    <button type="button" class="btn sm" id="btnLogSelNone">전체 해제</button>
                  </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto">
                  ${candidates
                    .map(
                      (c, idx) => `
                    <div class="sub-card" style="padding:11px;gap:8px">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <input type="checkbox" data-log-chk="${idx}" ${selectedSet.has(idx) ? 'checked' : ''}>
                        <strong style="font-size:13.5px">${esc(c.title)}</strong>
                        <span class="tag blue">${c.stats.realTurnCount.toLocaleString()}턴</span>
                        ${c.stats.hasHudComments ? `<span class="tag green">상태주석 보존 ✓</span>` : ''}
                        ${c.stats.hasMemories ? `<span class="tag">요약기억 ✓</span>` : ''}
                      </div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <span class="small sub">연결할 스토리:</span>
                        <select class="inp" data-log-story="${idx}" style="flex:1;min-width:210px">
                          <option value="" ${!storyAssign[idx] ? 'selected' : ''}>[스토리 설정 없이 대화 맥락만으로 바로 이어하기]</option>
                          ${state.stories
                            .map(
                              (s) =>
                                `<option value="${esc(s.id)}" ${storyAssign[idx] === s.id ? 'selected' : ''}>${esc(s.title)}</option>`
                            )
                            .join('')}
                        </select>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
            }
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" data-close-modal>닫기</button>
            ${
              candidates.length
                ? `<button type="button" class="btn primary big" id="btnConfirmLogImport">선택한 ${selectedSet.size}개 대화 이어하기</button>`
                : ''
            }
          </div>
        </div>`);

      const handlePicked = async (fileList) => {
        if (!fileList?.length) return;
        try {
          toast('대화 파일을 읽고 있어요…');
          const parsed = await window.DearestLogImporter.parseLogFiles(fileList);
          if (!parsed.length) throw new Error('대화 내용을 찾지 못했어요.');
          candidates = parsed;
          selectedSet = new Set(candidates.map((_, i) => i));
          storyAssign = candidates.map((c) => findMatchingStoryId(c.title));
          renderImportSheet();
          toast(`${candidates.length}개의 대화방을 찾았어요!`);
        } catch (err) {
          toast('파일 읽기 실패: ' + (err.message || err), 'err', 4200);
        }
      };

      $('btnPickLogFiles').onclick = () => $('inpPickLogFiles').click();
      $('inpPickLogFiles').onchange = (e) => handlePicked(e.target.files);
      const ldz = $('logDropZone');
      ldz.addEventListener('dragover', (e) => { e.preventDefault(); ldz.classList.add('dragover'); });
      ldz.addEventListener('dragleave', () => ldz.classList.remove('dragover'));
      ldz.addEventListener('drop', (e) => {
        e.preventDefault();
        ldz.classList.remove('dragover');
        handlePicked(e.dataTransfer?.files);
      });

      $('btnLogSelAll')?.addEventListener('click', () => {
        selectedSet = new Set(candidates.map((_, i) => i));
        renderImportSheet();
      });
      $('btnLogSelNone')?.addEventListener('click', () => {
        selectedSet.clear();
        renderImportSheet();
      });
      document.querySelectorAll('[data-log-chk]').forEach((chk) => {
        chk.onchange = () => {
          const i = Number(chk.dataset.logChk);
          if (chk.checked) selectedSet.add(i);
          else selectedSet.delete(i);
          const btn = $('btnConfirmLogImport');
          if (btn) btn.textContent = `선택한 ${selectedSet.size}개 대화 이어하기`;
        };
      });
      document.querySelectorAll('[data-log-story]').forEach((sel) => {
        sel.onchange = () => {
          storyAssign[Number(sel.dataset.logStory)] = sel.value;
        };
      });

      $('btnConfirmLogImport')?.addEventListener('click', async () => {
        const indices = [...selectedSet].sort((a, b) => a - b);
        if (!indices.length) {
          toast('가져올 대화를 하나 이상 선택해 주세요.', 'warn');
          return;
        }
        let lastCreatedId = '';
        for (const i of indices) {
          const c = candidates[i];
          const linkedStoryId = storyAssign[i] || '';
          const linkedStory = state.stories.find((s) => s.id === linkedStoryId);

          let persona = state.personas.find((p) => p.isDefault) || state.personas[0];
          if (c.persona?.name) {
            const existingP = state.personas.find((p) => p.name === c.persona.name);
            if (existingP) persona = existingP;
            else {
              persona = await S.savePersona({
                name: c.persona.name,
                gender: c.persona.gender || '',
                profile: c.persona.profile || '',
                isDefault: false,
              });
              state.personas = await S.listPersonasForCurrentUser();
            }
          }

          const saved = await S.saveRoom({
            storyId: linkedStoryId,
            title: c.title || linkedStory?.title || '대화방',
            startSetIndex: 0,
            startSetName: c.chatTitle || linkedStory?.startingSets?.[0]?.name || '이어하기',
            personaId: persona?.id || '',
            userName: persona?.name || '유저',
            userNote: c.userNote || '',
            importedStorySummary: c.storySnapshot?.description || c.storySnapshot?.summary || '',
            rpMemoryEnabled: true,
            rpMemory: c.rpMemory || RP.createEmptyMemory(),
            turns: c.turns,
          });
          lastCreatedId = saved.id;
        }

        state.rooms = await S.listRoomsForCurrentUser();
        closeModal();
        if (indices.length === 1 && lastCreatedId) {
          state.activeRoomId = lastCreatedId;
          switchNav('chatroom');
          setTimeout(() => {
            const sc = $('chatScrollArea');
            if (sc) sc.scrollTop = sc.scrollHeight;
          }, 60);
          toast('기존 크랙 대화를 가져왔어요! 아래 입력창에서 바로 다음 대사를 이어 치세요.');
        } else {
          state.sideTab = 'episodes';
          renderSidebarAndCounts();
          toast(`총 ${indices.length}개의 대화를 가져왔어요!`);
        }
      });
    };

    renderImportSheet();
  }

  function getTutorialHooks() {
    return {
      openModal,
      closeModal,
      toast,
      switchNav,
      openSettings: (tab) => openSettingsModal(tab ?? ''),
      ensureSidebarOpen: () => {
        if (window.innerWidth <= 860) {
          $('appShell').classList.add('mobile-side-open');
          $('mobileSideBackdrop').hidden = false;
        } else if (state.prefs.sidebarCollapsed) {
          state.prefs.sidebarCollapsed = false;
          applyVisualPrefs();
        }
      },
      setSideTab: (tab) => {
        state.sideTab = tab;
        renderSidebarAndCounts();
      },
      openBuilderMeta: () => {
        if (!state.builderDraft) state.builderDraft = makeEmptyStoryDraft();
        state.builderTab = 'meta';
        switchNav('builder');
      },
      ensureDemoOrActiveChat: () => {
        closeModal();
        if (state.activeRoomId && state.rooms.some((r) => r.id === state.activeRoomId)) {
          switchNav('chatroom');
          return;
        }
        if (state.rooms.length) {
          state.activeRoomId = state.rooms[0].id;
          switchNav('chatroom');
          return;
        }
        // 진행 중인 방이 아직 없으면 체험용 미리보기 방을 임시로 보여 줌
        const tempRoom = {
          id: '__tut_preview__',
          storyId: state.stories[0]?.id || '',
          title: '가이드 미리보기 대화방',
          startSetName: '기본 시작',
          userName: state.personas[0]?.name || '유저',
          rpMemoryEnabled: true,
          rpMemory: RP.createEmptyMemory(),
          turns: [
            {
              id: 't_demo',
              prologue: true,
              user: null,
              activeIdx: 0,
              replies: [
                {
                  id: 'r_demo',
                  content: '*가이드 체험용 미리보기 화면입니다. 아래 입력창과 우측 상단 [채팅방 설정] 위치를 확인해 보세요!*',
                  model: '가이드',
                  createdAt: Date.now(),
                  illustrations: [],
                },
              ],
            },
          ],
        };
        state.rooms.unshift(tempRoom);
        state.activeRoomId = tempRoom.id;
        switchNav('chatroom');
      },
      openChatDrawer: (tab) => {
        state.drawerOpen = true;
        state.drawerTab = tab || 'menu';
        state.drawerSubView = '';
        renderActiveChatRoom();
      },
    };
  }

  function openTutorial(topicId = '') {
    if (!TUT) return;
    const hooks = getTutorialHooks();
    if (topicId) TUT.startTopic(topicId, hooks);
    else TUT.openTutorialHub(hooks);
  }

  // ==================== 9. 이벤트 바인딩 & 초기화 ====================
  function bindGlobalEvents() {
    window.addEventListener('message', (e) => {
      if (e.data?.type === 'DEAREST_CHAT_PING') {
        try { e.source?.postMessage({ type: 'DEAREST_CHAT_READY', version: '3.0.0' }, e.origin); } catch (_) {}
        return;
      }
      if (e.data?.type === 'DEAREST_CHAT_IMPORT_PACKAGE' && e.data.payload) {
        try {
          const parsed = window.DearestLogImporter.parseJsonLog(JSON.stringify(e.data.payload), 'crack_live.json');
          e.source?.postMessage({ type: 'DEAREST_CHAT_IMPORT_OK' }, e.origin);
          openCrackLogImportModal(parsed);
        } catch (err) {
          toast('크랙 대화 수신 오류: ' + err.message, 'err');
        }
      }
    });

    $('btnOpenSettings')?.addEventListener('click', () => openSettingsModal(''));
    $('btnOpenSettingsMobile')?.addEventListener('click', () => openSettingsModal(''));
    $('btnHeroApiSetup')?.addEventListener('click', () => openSettingsModal('ai'));

    // ==================== 크랙버전 상단 GNB & 크랙/홈피 듀얼 셸 이벤트 ====================
    $('btnCrackSidebarToggle')?.addEventListener('click', async () => {
      if (window.innerWidth <= 860) {
        const open = !$('appShell').classList.contains('mobile-side-open');
        $('appShell').classList.toggle('mobile-side-open', open);
        $('mobileSideBackdrop').hidden = !open;
        return;
      }
      state.prefs.sidebarCollapsed = !state.prefs.sidebarCollapsed;
      await savePrefs();
    });
    $('btnCrackBrandHome')?.addEventListener('click', () => switchNav('stories'));
    document.querySelectorAll('[data-crack-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.rooms = state.rooms.filter((r) => r.id !== '__tut_preview__');
        if (state.activeRoomId === '__tut_preview__') state.activeRoomId = null;
        if (btn.dataset.crackNav === 'builder') openBuilderForNew(false);
        else switchNav(btn.dataset.crackNav);
      });
    });
    $('btnCrackOpenPersonas')?.addEventListener('click', () => {
      openCrackPersonaModal(state.nav === 'chatroom' ? getCurrentChatContext()?.room || null : null);
    });
    $('btnCrackImportLog')?.addEventListener('click', () => openCrackLogImportModal());
    $('inpCrackGnbSearch')?.addEventListener('input', (e) => {
      state.storyQuery = e.target.value;
      if ($('inpStorySearch') && $('inpStorySearch').value !== e.target.value) {
        $('inpStorySearch').value = e.target.value;
      }
      if (state.nav !== 'stories') switchNav('stories');
      else renderStoriesGrid();
    });
    $('btnCrackThemeToggle')?.addEventListener('click', async () => {
      state.prefs.chatViewMode = state.prefs.chatViewMode === 'crack_dark' ? 'crack_light' : 'crack_dark';
      await savePrefs();
      renderSidebarAndCounts();
      if (state.nav === 'chatroom') renderActiveChatRoom();
    });
    $('btnSwitchToHomeMode')?.addEventListener('click', async () => {
      state.prefs.chatViewMode = 'pastel_theme';
      await savePrefs();
      renderSidebarAndCounts();
      if (state.nav === 'chatroom') renderActiveChatRoom();
      toast('홈피버전으로 전환했어요. (우측 상단 [✦ 크랙버전]으로 돌아올 수 있어요)');
    });
    $('btnSwitchToCrackMode')?.addEventListener('click', async () => {
      state.prefs.chatViewMode = state.prefs._lastCrackTheme === 'crack_dark' ? 'crack_dark' : 'crack_light';
      await savePrefs();
      renderSidebarAndCounts();
      if (state.nav === 'chatroom') renderActiveChatRoom();
      toast('크랙버전으로 전환했어요.');
    });
    $('btnCrackOpenSettings')?.addEventListener('click', () => openSettingsModal(''));
    document.querySelectorAll('[data-cr-sidetab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.crSideMode = btn.dataset.crSidetab;
        if (state.crSideMode === 'all') state.activeFolderId = '';
        renderSidebarAndCounts();
      });
    });
    $('btnCrackCreateFolderFab')?.addEventListener('click', () => window.__openCreateFolderModal?.());

    // 따라하기 튜토리얼 버튼들
    $('btnOpenTutorialSide')?.addEventListener('click', () => openTutorial());
    $('btnOpenTutorialTop')?.addEventListener('click', () => openTutorial());
    $('btnOpenTutorialBar')?.addEventListener('click', () => openTutorial());
    $('btnOpenTutorialMobile')?.addEventListener('click', () => openTutorial());
    $('btnSlimTutorial')?.addEventListener('click', () => openTutorial('first_ai'));

    // 좌측 사이드바 « 접기 / » 펼치기 & 창 컨트롤
    $('btnBrandHome')?.addEventListener('click', () => switchNav('stories'));
    const toggleExplorerWindow = async () => {
      if (window.innerWidth <= 860) {
        closeMobileSidebar();
        return;
      }
      state.prefs.sidebarCollapsed = !state.prefs.sidebarCollapsed;
      await savePrefs();
    };
    $('btnToggleSidebar')?.addEventListener('click', toggleExplorerWindow);
    $('btnExpandSidebarTop')?.addEventListener('click', toggleExplorerWindow);
    $('btnTaskExplorer')?.addEventListener('click', toggleExplorerWindow);

    $('btnWinMaximize')?.addEventListener('click', async () => {
      state.prefs.winMaximized = !state.prefs.winMaximized;
      await savePrefs();
    });
    $('btnWinGoHome')?.addEventListener('click', () => switchNav('stories'));

    $('btnTaskActiveRoom')?.addEventListener('click', () => {
      if (state.activeRoomId) switchNav('chatroom');
    });
    document.querySelectorAll('[data-task-nav]').forEach((b) => {
      b.addEventListener('click', () => switchNav(b.dataset.taskNav));
    });

    $('btnStartMenu')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openProfileMenuPopover($('btnStartMenu'));
    });

    $('btnTrayNight')?.addEventListener('click', async () => {
      if (state.prefs.theme === 'dark') {
        state.prefs.theme = state.prefs._prevPastelTheme || S.loadGDriveSession()?.theme || 'kuromi';
      } else {
        state.prefs._prevPastelTheme = getThemeMascotKey();
        state.prefs.theme = 'dark';
      }
      await savePrefs();
      toast(state.prefs.theme === 'dark' ? '밤 모드로 전환했어요.' : '내 파스텔 테마로 돌아왔어요.');
    });

    $('btnMobileMenu')?.addEventListener('click', () => {
      const open = !$('appShell').classList.contains('mobile-side-open');
      $('appShell').classList.toggle('mobile-side-open', open);
      $('mobileSideBackdrop').hidden = !open;
    });
    $('mobileSideBackdrop')?.addEventListener('click', closeMobileSidebar);

    const openProfileMenuPopover = (anchor) => {
      const gdServer = S.isGDriveServerSet();
      const gdSess = S.loadGDriveSession();
      const gdOk = S.isGDriveConfigured();
      const mk = getThemeMascotKey();
      const meta = THEME_META[mk] || THEME_META.kuromi;

      openPopoverNear(
        anchor,
        `<div style="display:flex;align-items:center;gap:10px;padding:4px 6px 10px;border-bottom:1px solid var(--border-subtle);margin-bottom:6px">
           <img src="./icons/theme/${mk}_01.png" alt="" width="32" height="32" class="px-img">
           <div style="flex:1;min-width:0">
             <div style="font-weight:800;font-size:13.5px">${gdSess ? esc(gdSess.displayName) : '디어리스트 챗'}</div>
             <div class="sub small">${gdOk ? esc(meta.diary) : gdServer ? '로그인 필요' : '기기 단독 모드'}</div>
           </div>
           ${
             gdOk
               ? `<button type="button" class="btn sm soft" id="popBtnQuickGdSync">동기화</button>`
               : gdServer
               ? `<button type="button" class="btn sm primary" id="popBtnOpenLogin">로그인</button>`
               : ''
           }
         </div>
         <div style="display:flex;flex-direction:column;gap:2px">
           <button type="button" class="nav-btn" id="popGoAi">AI 연결</button>
           <button type="button" class="nav-btn" id="popGoUsage">사용량 · 예상 금액</button>
           <button type="button" class="nav-btn" id="popGoAccount">내 계정 · 테마</button>
           <button type="button" class="nav-btn" id="popGoPonkku">바탕화면 아이콘 추가</button>
           <button type="button" class="nav-btn" id="popGoTutorial">? 사용법</button>
           ${
             !isCrackShell()
               ? `<div style="border-top:1px solid var(--border-subtle);margin-top:4px;padding-top:4px;display:flex;flex-direction:column;gap:2px">
                    <button type="button" class="nav-btn" id="popQuickToggleNight">${
                      state.prefs.theme === 'dark' ? '☀ 내 파스텔 테마로 전환' : '☾ 밤 모드 켜기'
                    }</button>
                    <button type="button" class="nav-btn" id="popQuickSwitchCrack">✦ 크랙버전으로 전환</button>
                  </div>`
               : ''
           }
           ${
             gdSess
               ? `<div style="border-top:1px solid var(--border-subtle);margin-top:4px;padding-top:4px">
                    <button type="button" class="nav-btn" style="color:var(--down)" id="popBtnLogout">로그아웃 (계정 전환)</button>
                  </div>`
               : ''
           }
         </div>`
      );
      $('popBtnQuickGdSync')?.addEventListener('click', async () => {
        closePopover();
        toast('내 서재 동기화 중…');
        try {
          await S.syncAllWithGDrive();
          await reloadAllData();
          switchNav(state.nav);
          toast('동기화 완료!');
        } catch (err) {
          toast(err.message, 'err');
        }
      });
      $('popBtnOpenLogin')?.addEventListener('click', () => {
        closePopover();
        openGDriveAuthModal({ canClose: true, defaultMode: 'login' });
      });
      $('popGoAi').onclick = () => { closePopover(); openSettingsModal('ai'); };
      $('popGoUsage').onclick = () => { closePopover(); openSettingsModal('usage'); };
      $('popGoAccount').onclick = () => { closePopover(); openSettingsModal('account'); };
      $('popGoPonkku').onclick = () => { closePopover(); openSettingsModal('ponkku'); };
      $('popGoTutorial').onclick = () => { closePopover(); openTutorial(); };
      $('popQuickToggleNight')?.addEventListener('click', () => {
        closePopover();
        $('btnTrayNight')?.click();
      });
      $('popQuickSwitchCrack')?.addEventListener('click', () => {
        closePopover();
        $('btnSwitchToCrackMode')?.click();
      });
      $('popBtnLogout')?.addEventListener('click', () => {
        closePopover();
        performGDriveLogout();
      });
    };

    $('btnProfilePopover')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (S.isGDriveServerSet() && !S.loadGDriveSession()) {
        openGDriveAuthModal({ canClose: true, defaultMode: 'login' });
      } else {
        openProfileMenuPopover($('btnProfilePopover'));
      }
    });
    $('btnProfileMobile')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openProfileMenuPopover($('btnProfileMobile'));
    });

    // 사이드바 탭 (최근 대화 | 보관함)
    $('sideModeTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sidetab]');
      if (!btn) return;
      state.sideTab = btn.dataset.sidetab;
      renderSidebarAndCounts();
    });

    const clearFolderFilter = () => {
      state.activeFolderId = '';
      renderSidebarAndCounts();
      if (state.nav === 'chats') renderChatRoomsView();
    };
    $('btnResetFolderFilter')?.addEventListener('click', clearFolderFilter);
    $('btnClearActiveFolderInline')?.addEventListener('click', clearFolderFilter);

    const openTextInputModal = ({ title, label, placeholder = '', initialValue = '', confirmText = '확인', onConfirm }) => {
      openModal(`
        <div class="modal-sheet narrow">
          <div class="modal-header">
            <h2>${esc(title)}</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content">
            <div class="field-block">
              <span class="small sub" style="font-weight:700">${esc(label)}</span>
              <input class="inp" id="inpQuickTextModal" value="${esc(initialValue)}" placeholder="${esc(placeholder)}">
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" data-close-modal>취소</button>
            <button type="button" class="btn primary" id="btnConfirmQuickText">${esc(confirmText)}</button>
          </div>
        </div>`);
      const inp = $('inpQuickTextModal');
      setTimeout(() => {
        inp?.focus();
        inp?.select();
      }, 30);
      const runOk = async () => {
        const val = (inp?.value || '').trim();
        if (!val) {
          toast('이름을 입력해 주세요!', 'warn');
          return;
        }
        closeModal();
        await onConfirm(val);
      };
      $('btnConfirmQuickText').onclick = runOk;
      inp?.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && !ev.isComposing) {
          ev.preventDefault();
          runOk();
        }
      });
    };

    window.__openCreateFolderModal = async () => {
      openTextInputModal({
        title: '새 보관함 만들기',
        label: '보관함 이름',
        placeholder: '예: 최애작, 로맨스, 완결 대화…',
        confirmText: '만들기',
        onConfirm: async (name) => {
          state.prefs.roomFolders = Array.isArray(state.prefs.roomFolders) ? state.prefs.roomFolders : [];
          state.prefs.roomFolders.push({ id: S.uid('fld'), name });
          await savePrefs();
          renderSidebarAndCounts();
          if (state.nav === 'chats') renderChatRoomsView();
          toast(`보관함 「${name}」을(를) 만들었어요!`);
        },
      });
    };

    const openFolderOverflowPopover = (anchorEl, fid) => {
      const folders = state.prefs.roomFolders || [];
      const fld = folders.find((f) => f.id === fid);
      if (!fld) return;
      openPopoverNear(
        anchorEl,
        `<div style="font-weight:750;font-size:12.5px;padding:4px 6px 8px">${esc(fld.name)}</div>
         <button type="button" class="nav-btn" id="popRenFld">이름 바꾸기</button>
         <button type="button" class="nav-btn" style="color:var(--down)" id="popDelFld">삭제하기 (대화는 유지)</button>`,
        { compact: true }
      );
      $('popRenFld').onclick = () => {
        closePopover();
        openTextInputModal({
          title: '보관함 이름 바꾸기',
          label: '새 이름',
          initialValue: fld.name,
          confirmText: '저장',
          onConfirm: async (next) => {
            fld.name = next;
            await savePrefs();
            renderSidebarAndCounts();
            if (state.nav === 'chats') renderChatRoomsView();
          },
        });
      };
      $('popDelFld').onclick = async () => {
        closePopover();
        state.prefs.roomFolders = folders.filter((f) => f.id !== fid);
        if (state.activeFolderId === fid) state.activeFolderId = '';
        await savePrefs();
        renderSidebarAndCounts();
        if (state.nav === 'chats') renderChatRoomsView();
        toast(`보관함 「${fld.name}」을(를) 삭제했어요.`);
      };
    };

    $('btnCreateFolderFab')?.addEventListener('click', () => window.__openCreateFolderModal());
    $('btnCreateFolderInline')?.addEventListener('click', () => window.__openCreateFolderModal());
    $('sideEpisodesSection')?.addEventListener('click', (e) => {
      const backBtn = e.target.closest('[data-cr-drill-back]');
      if (backBtn) {
        e.stopPropagation();
        state.activeFolderId = '';
        renderSidebarAndCounts();
        return;
      }
      const drillMenu = e.target.closest('[data-folder-menu]');
      if (drillMenu) {
        e.stopPropagation();
        openFolderOverflowPopover(drillMenu, drillMenu.dataset.folderMenu);
      }
    });
    $('sideFolderList')?.addEventListener('click', (e) => {
      const menuBtn = e.target.closest('[data-folder-menu]');
      if (menuBtn) {
        e.stopPropagation();
        openFolderOverflowPopover(menuBtn, menuBtn.dataset.folderMenu);
        return;
      }
      const row = e.target.closest('[data-pick-folder]');
      if (row) {
        const fid = row.dataset.pickFolder;
        state.activeFolderId = state.activeFolderId === fid ? '' : fid;
        renderSidebarAndCounts();
      }
    });

    // 사이드바 대화방 → 보관함 드래그 앤 드롭 (홈피버전 · 크랙버전 공통)
    $('sideRoomList')?.addEventListener('dragstart', (e) => {
      const row = e.target.closest('[data-drag-room]');
      if (!row || !e.dataTransfer) return;
      e.dataTransfer.setData('text/plain', row.dataset.dragRoom);
      e.dataTransfer.effectAllowed = 'move';
    });
    $('sideFolderList')?.addEventListener('dragover', (e) => {
      const row = e.target.closest('[data-pick-folder]');
      if (!row) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      $('sideFolderList').querySelectorAll('.is-drop-target').forEach((el) => {
        if (el !== row) el.classList.remove('is-drop-target');
      });
      row.classList.add('is-drop-target');
    });
    $('sideFolderList')?.addEventListener('dragleave', (e) => {
      const row = e.target.closest('[data-pick-folder]');
      if (row && !row.contains(e.relatedTarget)) row.classList.remove('is-drop-target');
    });
    $('sideFolderList')?.addEventListener('drop', async (e) => {
      const row = e.target.closest('[data-pick-folder]');
      $('sideFolderList')?.querySelectorAll('.is-drop-target').forEach((el) => el.classList.remove('is-drop-target'));
      if (!row) return;
      e.preventDefault();
      const rid = e.dataTransfer?.getData('text/plain') || '';
      const room = state.rooms.find((r) => r.id === rid);
      const fid = row.dataset.pickFolder;
      const fld = (state.prefs.roomFolders || []).find((f) => f.id === fid);
      if (!room || !fid) return;
      room.folderId = fid;
      await S.saveRoom(room);
      renderSidebarAndCounts();
      if (state.nav === 'chats') renderChatRoomsView();
      toast(`보관함 「${fld?.name || '보관함'}」(으)로 옮겼어요!`);
    });

    // 네비게이션 버튼
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        // 가이드 미리보기용 임시 방 정리
        state.rooms = state.rooms.filter((r) => r.id !== '__tut_preview__');
        if (state.activeRoomId === '__tut_preview__') state.activeRoomId = null;

        if (btn.dataset.nav === 'builder') openBuilderForNew(false);
        else switchNav(btn.dataset.nav);
      });
    });

    $('btnNewStoryTop')?.addEventListener('click', () => openBuilderForNew(false));
    $('btnBulkStoryAccess')?.addEventListener('click', () => openBulkStoryVisibilityModal());
    $('btnImportChatLogHome')?.addEventListener('click', () => openCrackLogImportModal());
    $('btnImportChatLog')?.addEventListener('click', () => openCrackLogImportModal());

    $('inpStorySearch')?.addEventListener('input', (e) => {
      state.storyQuery = e.target.value;
      if (state.nav !== 'stories') switchNav('stories');
      else renderStoriesGrid();
    });
    $('segStoryFilter')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      state.storyFilter = btn.dataset.filter;
      renderStoriesGrid();
    });
    $('storyGrid')?.addEventListener('click', (e) => {
      const menuBtn = e.target.closest('[data-story-menu]');
      if (menuBtn) {
        e.stopPropagation();
        openStoryOverflowMenu(menuBtn, menuBtn.dataset.storyMenu);
        return;
      }
      const delBtn = e.target.closest('[data-story-delete]');
      if (delBtn) {
        e.stopPropagation();
        confirmAndDeleteStory(delBtn.dataset.storyDelete);
        return;
      }
      const editBtn = e.target.closest('[data-story-edit]');
      if (editBtn) {
        e.stopPropagation();
        openBuilderForEdit(editBtn.dataset.storyEdit);
        return;
      }
      const openEl = e.target.closest('[data-story-open]');
      if (openEl) openStoryStartModal(openEl.dataset.storyOpen);
    });

    // 대화방 컨텍스트 메뉴
    const openRoomContextMenu = (anchorBtn, roomId) => {
      const r = state.rooms.find((x) => x.id === roomId);
      if (!r) return;
      const cleanTitle = getCleanRoomTitleInfo(r).title;
      const folders = state.prefs.roomFolders || [];
      openPopoverNear(
        anchorBtn,
        `<div style="font-weight:750;font-size:12.5px;padding:4px 6px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cleanTitle)}</div>
         <div style="display:flex;flex-direction:column;gap:2px">
           <button type="button" class="nav-btn" id="popRmRename">제목 바꾸기</button>
           <div style="padding:6px 8px;display:flex;align-items:center;gap:6px">
             <span class="small sub" style="white-space:nowrap">보관함:</span>
             <select class="inp" id="popRmFolderSel" style="padding:3px 8px;font-size:12px">
               <option value="">선택 안 함</option>
               ${folders.map((f) => `<option value="${esc(f.id)}" ${r.folderId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
             </select>
           </div>
           <button type="button" class="nav-btn" style="color:var(--down)" id="popRmDelete">삭제하기</button>
         </div>`
      );
      $('popRmRename').onclick = () => {
        closePopover();
        openTextInputModal({
          title: '대화 제목 바꾸기',
          label: '새 제목',
          initialValue: cleanTitle,
          confirmText: '저장',
          onConfirm: async (next) => {
            r.title = next;
            await S.saveRoom(r);
            renderChatRoomsView();
            renderSidebarAndCounts();
            if (state.nav === 'chatroom' && state.activeRoomId === r.id) renderActiveChatRoom();
          },
        });
      };
      $('popRmFolderSel').onchange = async (ev) => {
        r.folderId = ev.target.value;
        await S.saveRoom(r);
        closePopover();
        renderChatRoomsView();
        renderSidebarAndCounts();
        toast(r.folderId ? '보관함으로 옮겼어요!' : '보관함 지정을 해제했어요.');
      };
      $('popRmDelete').onclick = async () => {
        closePopover();
        if (!confirm('이 대화를 삭제할까요?')) return;
        await S.deleteRoom(r.id);
        state.rooms = await S.listRoomsForCurrentUser();
        if (state.activeRoomId === r.id) {
          state.activeRoomId = null;
          if (state.nav === 'chatroom') switchNav('stories');
        }
        renderChatRoomsView();
        renderSidebarAndCounts();
      };
    };

    const onRoomClick = async (e) => {
      const menuBtn = e.target.closest('[data-room-menu]');
      if (menuBtn) {
        e.stopPropagation();
        openRoomContextMenu(menuBtn, menuBtn.dataset.roomMenu);
        return;
      }
      const openEl = e.target.closest('[data-open-room]');
      if (openEl) {
        state.rooms = state.rooms.filter((r) => r.id !== '__tut_preview__');
        state.activeRoomId = openEl.dataset.openRoom;
        switchNav('chatroom');
      }
    };
    $('sideRoomList')?.addEventListener('click', onRoomClick);
    $('chatRoomGrid')?.addEventListener('click', onRoomClick);
    $('inpChatSearch')?.addEventListener('input', (e) => {
      state.chatQuery = e.target.value;
      renderChatRoomsView();
    });

    // 스토리 제작 이벤트
    $('btnBuilderCancel').onclick = () => switchNav('stories');
    $('builderTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-btab]');
      if (!btn) return;
      state.builderTab = btn.dataset.btab;
      renderBuilderView();
    });

    $('btnBuilderSave').onclick = async () => {
      const d = state.builderDraft;
      if (!d.title?.trim()) {
        toast('스토리 제목을 입력해 주세요!', 'warn');
        state.builderTab = 'meta';
        renderBuilderView();
        return;
      }
      const saveBtn = $('btnBuilderSave');
      if (saveBtn) saveBtn.disabled = true;
      try {
        if (!d.id) d.id = S.uid('story');
        // 구글 드라이브 연결 상태면 표지·상황 이미지(data:image|video/...)를 별도 드라이브 파일로 업로드해 JSON 비대화를 방지하고 움짤 원본 바이트를 보존!
        if (S.isGDriveConfigured()) {
          const extFromMime = (m) => {
            const low = String(m || '').toLowerCase();
            if (low.includes('gif')) return 'gif';
            if (low.includes('png')) return 'png';
            if (low.includes('mp4')) return 'mp4';
            if (low.includes('webm')) return 'webm';
            if (low.includes('jpeg') || low.includes('jpg')) return 'jpg';
            return 'webp';
          };
          const toDirectDriveMediaUrl = (item, keepRawBytes) => {
            if (!item?.url) return '';
            if (!keepRawBytes) return item.url;
            const fid = item.fileId || (String(item.url).match(/\/d\/([a-zA-Z0-9_-]{15,})/) || [])[1] || '';
            return fid ? `https://drive.google.com/uc?export=view&id=${fid}` : item.url;
          };
          const pendingUploads = [];
          const animatedKeys = new Set();
          if (/^data:(?:image|video)\//i.test(d.coverUrl || '')) {
            const [hdr, b64] = String(d.coverUrl).split(',');
            const mime = (hdr.match(/:(.*?);/) || [])[1] || 'image/webp';
            if (isAnimatedDataUrl(d.coverUrl)) animatedKeys.add('__cover__');
            pendingUploads.push({ key: '__cover__', fileName: `cover.${extFromMime(mime)}`, mimeType: mime, base64: b64 });
          }
          for (const [mkKey, mVal] of Object.entries(d.mediaMap || {})) {
            if (/^data:(?:image|video)\//i.test(mVal || '')) {
              const [hdr, b64] = String(mVal).split(',');
              const mime = (hdr.match(/:(.*?);/) || [])[1] || 'image/webp';
              if (isAnimatedDataUrl(mVal)) animatedKeys.add(mkKey);
              const safeFn = `${mkKey.replace(/::/g, '_').replace(/[\\/:*?"<>|]/g, '_')}.${extFromMime(mime)}`;
              pendingUploads.push({ key: mkKey, fileName: safeFn, mimeType: mime, base64: b64 });
            }
          }
          if (pendingUploads.length) {
            toast(`구글 드라이브에 미디어 ${pendingUploads.length}개 저장 중…`, 'ok', 6000);
            const uploaded = await S.uploadStoryMediaBatchToGDrive(d.id, pendingUploads);
            for (const item of uploaded) {
              const finalUrl = toDirectDriveMediaUrl(item, animatedKeys.has(item.key));
              if (item.key === '__cover__' && finalUrl) d.coverUrl = finalUrl;
              else if (item.key && finalUrl) d.mediaMap[item.key] = finalUrl;
            }
          }
        }
        await S.saveStory(d);
        state.stories = await S.listStoriesForCurrentUser();
        switchNav('stories');
        toast(`스토리 「${d.title}」을(를) 저장했어요!`);
      } catch (err) {
        toast('저장 실패: ' + (err.message || err), 'err', 4200);
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    };

    $('btnBuilderDelete').onclick = async () => {
      const d = state.builderDraft;
      if (!d?.id) return;
      await confirmAndDeleteStory(d.id);
    };

    $('btnAddPersona').onclick = () => {
      openCrackPersonaModal(null, null, '__new__');
    };

    // 대화방 상단 바 & 우측 드로어
    $('btnChatBack').onclick = () => switchNav('stories');
    $('btnChatOpenStoryDetail')?.addEventListener('click', () => {
      const ctxObj = getCurrentChatContext();
      if (ctxObj?.story?.id) openStoryStartModal(ctxObj.story.id);
    });
    $('btnRenameRoomInline')?.addEventListener('click', () => {
      const ctxObj = getCurrentChatContext();
      if (!ctxObj) return;
      openTextInputModal({
        title: '대화 제목 바꾸기',
        label: '새 제목',
        initialValue: getCleanRoomTitleInfo(ctxObj.room, ctxObj.story).title,
        confirmText: '저장',
        onConfirm: async (next) => {
          ctxObj.room.title = next;
          await S.saveRoom(ctxObj.room);
          renderActiveChatRoom();
          renderSidebarAndCounts();
        },
      });
    });

    $('btnToggleRoomSearch')?.addEventListener('click', () => {
      const bar = $('chatFindBar');
      bar.hidden = !bar.hidden;
      if (!bar.hidden) $('inpRoomMsgSearch').focus();
      else {
        state.roomMsgSearch = '';
        $('inpRoomMsgSearch').value = '';
        renderActiveChatRoom();
      }
    });
    $('btnCloseRoomSearch')?.addEventListener('click', () => {
      $('chatFindBar').hidden = true;
      state.roomMsgSearch = '';
      $('inpRoomMsgSearch').value = '';
      renderActiveChatRoom();
    });
    $('inpRoomMsgSearch')?.addEventListener('input', (e) => {
      state.roomMsgSearch = e.target.value;
      renderActiveChatRoom();
      document.querySelector('#chatMessages .search-hit')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    const scArea = $('chatScrollArea');
    const scFab = $('btnScrollBottom');
    scArea?.addEventListener('scroll', () => {
      if (!scFab) return;
      const dist = scArea.scrollHeight - scArea.scrollTop - scArea.clientHeight;
      scFab.hidden = dist < 240;
    });
    scFab?.addEventListener('click', () => {
      scArea.scrollTo({ top: scArea.scrollHeight, behavior: 'smooth' });
    });

    $('btnRpHelperMonitor')?.addEventListener('click', () => openRpHelperModal('status'));

    $('btnToggleDrawer').onclick = () => {
      state.drawerOpen = !state.drawerOpen;
      state.drawerSubView = '';
      renderActiveChatRoom();
    };
    $('btnCloseDrawer').onclick = () => {
      state.drawerOpen = false;
      $('chatDrawer').hidden = true;
    };

    // 크랙 대화 모델 선택 팝오버 (★ 즐겨찾기 기본 탭 + 별표 1클릭 고정/해제 + 빠른 검색 + 모델별 대표색 표시!)
    $('btnModelQuick').onclick = (e) => {
      e.stopPropagation();
      const curProv = String(state.prefs.activeModel || '').split(':')[0];
      let mTab = 'fav';
      let mQuery = '';

      const toggleFavModel = async (val) => {
        const curList = Array.isArray(state.prefs.favoriteModels)
          ? [...state.prefs.favoriteModels]
          : [...(L.DEFAULT_FAVORITE_MODELS || [])];
        const idx = curList.indexOf(val);
        if (idx >= 0) curList.splice(idx, 1);
        else curList.unshift(val);
        state.prefs.favoriteModels = curList;
        await savePrefs();
      };

      const paintModelPop = () => {
        const models = L.listSelectableModels(state.prefs, state.secrets);
        const favCount = models.filter((m) => m.isFavorite).length;
        const provTabs = [
          ['fav', `★ 즐겨찾기 (${favCount})`, models.some((m) => m.isFavorite && m.hasKey)],
          ['all', '전체', models.some((m) => m.hasKey)],
          ['gemini', 'Gemini', Boolean(state.secrets?.keys?.gemini)],
          ['claude', 'Claude', Boolean(state.secrets?.keys?.claude)],
          ['openai', 'GPT', Boolean(state.secrets?.keys?.openai)],
          ['deepseek', 'DeepSeek', Boolean(state.secrets?.keys?.deepseek)],
          ['openrouter', 'OpenRouter', Boolean(state.secrets?.keys?.openrouter)],
          ['other', '기타 · 커스텀', models.some((m) => ['groq', 'qwen', 'custom'].includes(m.provKey) && m.hasKey)],
        ];

        let filteredModels;
        if (mTab === 'fav') {
          const favs = models.filter((m) => m.isFavorite);
          filteredModels = [...favs.filter((m) => m.hasKey), ...favs.filter((m) => !m.hasKey)];
        } else if (mTab === 'all') {
          const connected = models.filter((m) => m.hasKey);
          const unconn = models.filter((m) => !m.hasKey);
          filteredModels = [...connected, ...unconn];
        } else if (mTab === 'other') {
          filteredModels = models.filter((m) => ['groq', 'qwen', 'custom'].includes(m.provKey));
        } else {
          filteredModels = models.filter((m) => m.provKey === mTab);
        }

        const qTrim = mQuery.trim().toLowerCase();
        if (qTrim) {
          filteredModels = models.filter((m) =>
            `${m.label} ${m.model} ${m.providerTitle || ''} ${m.provKey}`.toLowerCase().includes(qTrim)
          );
        }

        const curThink = ['low', 'medium', 'high'].includes(state.prefs.thinkLevel) ? state.prefs.thinkLevel : 'medium';

        openPopoverNear(
          $('btnModelQuick'),
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex:none">
             <strong style="font-size:13.5px">대화 모델 선택</strong>
             <div style="display:inline-flex;align-items:center;gap:4px">
               <span class="sub small" style="margin-right:2px">생각 깊이:</span>
               ${[
                 ['low', '낮게'],
                 ['medium', '보통'],
                 ['high', '깊게'],
               ]
                 .map(
                   ([tk, tlbl]) =>
                     `<button type="button" class="cr-mpop-tab ${curThink === tk ? 'on' : ''}" data-mpop-think="${tk}" style="height:24px;padding:0 9px;font-size:11.5px">${tlbl}</button>`
                 )
                 .join('')}
             </div>
           </div>

           <div class="cr-mpop-tabs">
             ${provTabs
               .map(
                 ([tk, tlbl, ok]) =>
                   `<button type="button" class="cr-mpop-tab ${!qTrim && mTab === tk ? 'on' : ''}" data-mpop-tab="${tk}">
                      ${tk !== 'all' && tk !== 'fav' ? `<span class="dot ${ok ? 'ok' : 'idle'}"></span>` : ''}
                      <span>${esc(tlbl)}</span>
                    </button>`
               )
               .join('')}
           </div>

           <label class="cr-mpop-search">
             ${CRACK_ICONS.search}
             <input type="search" id="inpModelPopSearch" value="${esc(mQuery)}" placeholder="모델명 빠른 검색 (예: Neon, Opus 5.6, V4 Pro, GPT-6.3)…">
           </label>

           <div class="cr-mpop-grid">
             ${
               !filteredModels.length
                 ? `<div class="sub small" style="grid-column:1/-1;padding:24px 8px;text-align:center;line-height:1.55">${
                     mTab === 'fav' && !qTrim
                       ? '즐겨찾기한 모델이 없습니다. 다른 탭에서 모델 오른쪽 상단 <b>☆</b> 별표를 눌러 내 즐겨찾기에 담아 보세요.'
                       : '일치하는 모델이 없습니다. 아래 <b>[AI 키 연결 · 최신 모델 불러오기]</b>에서 직접 추가할 수 있습니다.'
                   }</div>`
                 : filteredModels
                     .map((m) => {
                       const isCur = m.value === state.prefs.activeModel;
                       const parts = String(m.label || '').split('·');
                       const titleTxt = (parts[0] || m.shortName).trim();
                       const subTxt = parts.slice(1).join('·').trim() || m.providerTitle || m.model;
                       const mAccent = getModelAccentSpec(m.value);
                       return `
                         <div class="cr-mcard-wrap">
                           <button type="button" class="cr-mcard ${isCur ? 'on' : ''}" style="${
                         isCur ? `border-color:${mAccent.bg}` : ''
                       }" data-pick-model="${esc(m.value)}" data-pick-prov="${esc(m.provKey)}" data-has-key="${
                         m.hasKey ? '1' : '0'
                       }">
                             <div class="cr-mcard-top">
                               <span style="width:8px;height:8px;border-radius:9999px;background:${mAccent.bg};flex:none"></span>
                               <span class="cr-mcard-name">${esc(titleTxt)}</span>
                               ${
                                 m.hasKey
                                   ? `<span class="tag ${m.costEst?.isFree ? 'green' : ''}" style="font-size:10.5px;padding:1px 6px;flex:none">${esc(
                                       m.costEst?.shortBadge || '0원'
                                     )}</span>`
                                   : `<span class="tag" style="font-size:10.5px;padding:1px 6px;flex:none">키 연결 ›</span>`
                               }
                             </div>
                             <div class="cr-mcard-meta">
                               <span class="cr-mcard-prov">${esc(m.providerTitle || m.provKey)}</span>
                               <span class="cr-mcard-desc">${esc(subTxt)}</span>
                             </div>
                           </button>
                           <button type="button" class="cr-mcard-star ${m.isFavorite ? 'is-fav' : ''}" data-fav-model="${esc(
                         m.value
                       )}" title="${m.isFavorite ? '즐겨찾기 해제' : '즐겨찾기에 추가'}">${m.isFavorite ? '★' : '☆'}</button>
                         </div>`;
                     })
                     .join('')
             }
           </div>

           <div style="border-top:1px solid var(--border-subtle);padding-top:8px;display:flex;gap:6px;flex-wrap:wrap;flex:none">
             <button type="button" class="btn sm soft" style="flex:1.4" id="btnPopOpenApiSettings">AI 키 연결 · 최신 모델 불러오기</button>
             <button type="button" class="btn sm" style="flex:1" id="btnPopOpenUsageLedger">사용량 · 예상 금액</button>
           </div>`,
          { extraClass: 'cr-model-pop', widthHint: 576 }
        );

        const searchInp = $('inpModelPopSearch');
        if (searchInp) {
          searchInp.oninput = (ev) => {
            mQuery = ev.target.value;
            const pos = ev.target.selectionStart;
            paintModelPop();
            const nextInp = $('inpModelPopSearch');
            if (nextInp) {
              nextInp.focus();
              try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
            }
          };
        }

        $('popoverRoot').querySelectorAll('[data-mpop-tab]').forEach((b) => {
          b.onclick = (ev) => {
            ev.stopPropagation();
            mTab = b.dataset.mpopTab;
            mQuery = '';
            paintModelPop();
          };
        });
        $('popoverRoot').querySelectorAll('[data-mpop-think]').forEach((b) => {
          b.onclick = async (ev) => {
            ev.stopPropagation();
            state.prefs.thinkLevel = b.dataset.mpopThink;
            await savePrefs();
            paintModelPop();
          };
        });
        $('popoverRoot').querySelectorAll('[data-fav-model]').forEach((b) => {
          b.onclick = async (ev) => {
            ev.stopPropagation();
            await toggleFavModel(b.dataset.favModel);
            paintModelPop();
          };
        });
        $('popoverRoot').querySelectorAll('[data-pick-model]').forEach((b) => {
          b.onclick = async () => {
            const val = b.dataset.pickModel;
            const prov = b.dataset.pickProv;
            const hasK = b.dataset.hasKey === '1';
            closePopover();
            if (!hasK) {
              toast(`${L.BUILTIN_PROVIDERS[prov]?.name || prov} API 키를 입력하면 바로 이 모델로 대화할 수 있어요!`);
              openSettingsModal('ai', prov, val);
              return;
            }
            state.prefs.activeModel = val;
            await savePrefs();
            refreshModelCapsule();
            const pickedObj = models.find((x) => x.value === val);
            toast(`대화 모델: ${pickedObj?.shortName || val}`);
          };
        });
        $('btnPopOpenApiSettings').onclick = () => {
          const targetProv = !['all', 'fav', 'other'].includes(mTab) ? mTab : curProv;
          closePopover();
          openSettingsModal('ai', L.BUILTIN_PROVIDERS[targetProv] ? targetProv : '');
        };
        $('btnPopOpenUsageLedger').onclick = () => {
          closePopover();
          openSettingsModal('usage');
        };
      };

      paintModelPop();
    };

    $('btnShortcutMenu').onclick = (e) => {
      e.stopPropagation();
      let scTab = 'all';
      const paintScPop = () => {
        const ctxObj = getCurrentChatContext();
        const creatorScs = (ctxObj?.story?.shortcuts || []).map((s) => ({ ...s, _src: 'creator' }));
        const userScs = (state.prefs.userShortcuts || []).map((s, idx) => ({ ...s, _src: 'custom', _uIdx: idx }));
        const list = scTab === 'creator' ? creatorScs : scTab === 'custom' ? userScs : [...creatorScs, ...userScs];

        openPopoverNear(
          $('btnShortcutMenu'),
          `<button type="button" class="btn soft" style="width:100%;margin-bottom:8px" id="popBtnContinueTurn">▶ 내 대사 없이 다음 장면 이어가기</button>
           <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
             <strong style="font-size:13px">／ 단축어</strong>
             <button type="button" class="btn sm soft" id="btnScAddTab">+ 내 단축어</button>
           </div>
           <div class="seg" style="display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:8px;width:100%">
             <button type="button" class="${scTab === 'all' ? 'on' : ''}" data-sctab="all">전체 (${creatorScs.length + userScs.length})</button>
             <button type="button" class="${scTab === 'creator' ? 'on' : ''}" data-sctab="creator">작품 (${creatorScs.length})</button>
             <button type="button" class="${scTab === 'custom' ? 'on' : ''}" data-sctab="custom">내 것 (${userScs.length})</button>
           </div>
           ${
             scTab === 'add'
               ? `<div style="display:flex;flex-direction:column;gap:6px">
                    <input class="inp" id="inpNewScName" placeholder="이름 (예: 속마음)">
                    <input class="inp" id="inpNewScDesc" placeholder="한 줄 설명">
                    <textarea class="inp" id="inpNewScBody" rows="3" placeholder="AI에게 보낼 요청 내용"></textarea>
                    <button type="button" class="btn sm primary" id="btnSaveUserSc">저장</button>
                  </div>`
               : !list.length
               ? `<div class="sub small" style="padding:12px 6px;text-align:center">등록된 단축어가 없어요.</div>`
               : `<div style="display:flex;flex-direction:column;gap:3px;max-height:220px;overflow-y:auto">
                    ${list
                      .map(
                        (s, idx) => `
                      <div style="display:flex;align-items:center;gap:4px">
                        <button type="button" class="nav-btn" data-pick-sc="${idx}" style="flex:1;flex-direction:column;align-items:flex-start;gap:2px">
                          <strong>/${esc(s.name)}</strong>
                          <span class="sub small">${esc(s.description || s.body?.slice(0, 42) || '')}</span>
                        </button>
                        ${s._src === 'custom' ? `<button type="button" class="tbtn icon" data-del-usc="${s._uIdx}" title="삭제">✕</button>` : ''}
                      </div>`
                      )
                      .join('')}
                  </div>`
           }`
        );

        $('popBtnContinueTurn')?.addEventListener('click', () => {
          closePopover();
          executeChatTurn({ isContinue: true });
        });
        $('popoverRoot').querySelectorAll('[data-sctab]').forEach((b) => {
          b.onclick = (ev) => { ev.stopPropagation(); scTab = b.dataset.sctab; paintScPop(); };
        });
        $('btnScAddTab')?.addEventListener('click', (ev) => { ev.stopPropagation(); scTab = 'add'; paintScPop(); });
        $('btnSaveUserSc')?.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          const nm = ($('inpNewScName').value || '').replace(/^\//, '').trim();
          const body = ($('inpNewScBody').value || '').trim();
          if (!nm || !body) {
            toast('이름과 내용을 입력해 주세요.', 'warn');
            return;
          }
          state.prefs.userShortcuts = state.prefs.userShortcuts || [];
          state.prefs.userShortcuts.push({ name: nm, description: $('inpNewScDesc').value.trim(), body });
          await savePrefs();
          scTab = 'custom';
          paintScPop();
          toast(`/${nm} 단축어를 저장했어요!`);
        });
        $('popoverRoot').querySelectorAll('[data-del-usc]').forEach((b) => {
          b.onclick = async (ev) => {
            ev.stopPropagation();
            state.prefs.userShortcuts.splice(Number(b.dataset.delUsc), 1);
            await savePrefs();
            paintScPop();
          };
        });
        $('popoverRoot').querySelectorAll('[data-pick-sc]').forEach((b) => {
          b.onclick = () => {
            const sc = list[Number(b.dataset.pickSc)];
            closePopover();
            if (!sc) return;
            const inp = $('chatInput');
            if (sc._src === 'custom') {
              if (ctxObj) ctxObj.room.pendingOoc = [ctxObj.room.pendingOoc, `[단축어 /${sc.name}] ${sc.body}`].filter(Boolean).join('\n');
              renderActiveChatRoom();
              toast(`/${sc.name} 요청이 이번 턴에 예약되었어요!`);
            } else {
              inp.value = `/${sc.name} `;
              inp.focus();
            }
          };
        });
      };
      paintScPop();
    };

    const chatInp = $('chatInput');

    // 크랙 입력창 좌측 '*' (상황 지문 삽입) 버튼 & '추천답변' 버튼
    $('btnInsertAsterisk')?.addEventListener('click', () => {
      if (!chatInp) return;
      const s = chatInp.selectionStart ?? chatInp.value.length;
      const ePos = chatInp.selectionEnd ?? chatInp.value.length;
      const before = chatInp.value.slice(0, s);
      const selected = chatInp.value.slice(s, ePos);
      const after = chatInp.value.slice(ePos);
      if (selected) {
        chatInp.value = `${before}*${selected}*${after}`;
        chatInp.focus();
        chatInp.setSelectionRange(s + 1, ePos + 1);
      } else {
        chatInp.value = `${before}**${after}`;
        chatInp.focus();
        chatInp.setSelectionRange(s + 1, s + 1);
      }
      chatInp.dispatchEvent(new Event('input'));
    });

    $('btnRecReplies')?.addEventListener('click', async () => {
      const ctxObj = getCurrentChatContext();
      if (!ctxObj) return;
      const { room, story, persona, startSet } = ctxObj;
      const realTurnsCnt = (room.turns || []).filter((t) => !t.prologue).length;
      const startRecs = realTurnsCnt === 0 && Array.isArray(startSet?.recommendations) ? startSet.recommendations.filter(Boolean) : [];
      if (!state.showRecs && ((Array.isArray(room._tempRecs) && room._tempRecs.length) || startRecs.length)) {
        state.showRecs = true;
        renderActiveChatRoom();
        return;
      }
      if (!hasAnyLlmKey()) {
        if (startRecs.length) {
          state.showRecs = !state.showRecs;
          renderActiveChatRoom();
          return;
        }
        toast('먼저 [설정 → AI 연결]에서 API 키를 등록하면 추천답변을 생성할 수 있어요.', 'warn');
        openSettingsModal('ai');
        return;
      }
      const btn = $('btnRecReplies');
      if (btn) btn.disabled = true;
      toast('직전 장면에 맞는 추천답변 3개를 만들고 있어요…', 'ok', 2500);
      try {
        const recs = await RP.generateRecommendedReplies({
          story,
          room,
          persona,
          prefs: state.prefs,
          secrets: state.secrets,
        });
        room._tempRecs = recs;
        state.showRecs = true;
        renderActiveChatRoom();
      } catch (err) {
        toast(err.message || '추천답변 생성 실패', 'err', 3800);
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    // 크랙 스타일 '/' 실시간 단축어 자동완성 바 (#chatSlashBar)
    let slashMatches = [];
    let slashActiveIdx = 0;

    const hideSlashAutocomplete = () => {
      slashMatches = [];
      slashActiveIdx = 0;
      const bar = $('chatSlashBar');
      if (bar) {
        bar.hidden = true;
        bar.innerHTML = '';
      }
    };

    const pickSlashCandidate = (cand) => {
      if (!cand || !chatInp) return;
      hideSlashAutocomplete();
      if (cand._kind === 'continue') {
        chatInp.value = '';
        chatInp.style.height = 'auto';
        if (state.activeRoomId) {
          try { localStorage.removeItem(`dearest_draft_${state.activeRoomId}`); } catch (_) {}
        }
        executeChatTurn({ isContinue: true });
        return;
      }
      chatInp.value = `/${cand.name} `;
      chatInp.focus();
      chatInp.dispatchEvent(new Event('input'));
    };

    const syncSlashAutocomplete = () => {
      const bar = $('chatSlashBar');
      if (!bar || !chatInp) return;
      const rawVal = chatInp.value || '';
      if (!rawVal.startsWith('/') || rawVal.includes('\n') || /^\/\S+\s/.test(rawVal)) {
        hideSlashAutocomplete();
        return;
      }
      const q = rawVal.slice(1).trim().toLowerCase();
      const ctxObj = getCurrentChatContext();
      const allCands = [
        ...(ctxObj?.story?.shortcuts || []).map((s) => ({
          name: s.name,
          description: s.description || (s.body || '').slice(0, 56),
          _kind: 'creator',
          _badge: '작품 단축어',
        })),
        ...(state.prefs.userShortcuts || []).map((s) => ({
          name: s.name,
          description: s.description || (s.body || '').slice(0, 56),
          _kind: 'custom',
          _badge: '내 단축어',
        })),
        {
          name: '이어가기',
          description: '내 대사 없이 다음 장면을 자연스럽게 이어 씁니다',
          _kind: 'continue',
          _badge: '진행',
        },
      ];
      slashMatches = allCands.filter((c) => !q || String(c.name || '').toLowerCase().includes(q));
      if (!slashMatches.length) {
        hideSlashAutocomplete();
        return;
      }
      slashActiveIdx = Math.max(0, Math.min(slashActiveIdx, slashMatches.length - 1));
      bar.hidden = false;
      bar.innerHTML = `
        <div class="cr-slash-head">
          <span>／ 단축어 빠른 실행</span>
          <span>↑↓ 이동 · Enter/Tab 선택 · Esc 닫기</span>
        </div>
        ${slashMatches
          .map(
            (c, idx) => `
          <button type="button" class="cr-slash-item ${idx === slashActiveIdx ? 'is-active' : ''}" data-slash-idx="${idx}">
            <span class="cr-slash-cmd">/${esc(c.name)}</span>
            <span class="cr-slash-desc">${esc(c.description || '')}</span>
            <span class="cr-slash-badge">${esc(c._badge)}</span>
          </button>`
          )
          .join('')}`;
      bar.querySelectorAll('[data-slash-idx]').forEach((btn) => {
        btn.addEventListener('mousedown', (ev) => ev.preventDefault());
        btn.addEventListener('click', () => {
          pickSlashCandidate(slashMatches[Number(btn.dataset.slashIdx)]);
        });
      });
    };

    chatInp.addEventListener('input', () => {
      chatInp.style.height = 'auto';
      chatInp.style.height = `${Math.min(168, chatInp.scrollHeight)}px`;
      if (state.activeRoomId) {
        try {
          if (chatInp.value) localStorage.setItem(`dearest_draft_${state.activeRoomId}`, chatInp.value);
          else localStorage.removeItem(`dearest_draft_${state.activeRoomId}`);
        } catch (_) {}
      }
      syncSlashAutocomplete();
    });
    chatInp.addEventListener('blur', () => {
      setTimeout(hideSlashAutocomplete, 120);
    });
    chatInp.addEventListener('keydown', (e) => {
      const slashBar = $('chatSlashBar');
      if (slashBar && !slashBar.hidden && slashMatches.length && !e.isComposing) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          slashActiveIdx = (slashActiveIdx + 1) % slashMatches.length;
          syncSlashAutocomplete();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          slashActiveIdx = (slashActiveIdx - 1 + slashMatches.length) % slashMatches.length;
          syncSlashAutocomplete();
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          pickSlashCandidate(slashMatches[slashActiveIdx]);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          hideSlashAutocomplete();
          return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
          const exactHit = slashMatches.find((c) => `/${String(c.name || '').toLowerCase()}` === chatInp.value.trim().toLowerCase());
          if (!exactHit || exactHit._kind === 'continue') {
            e.preventDefault();
            pickSlashCandidate(exactHit || slashMatches[slashActiveIdx]);
            return;
          }
          hideSlashAutocomplete();
        }
      }
      const isMobile = window.innerWidth <= 820;
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !isMobile && state.prefs.enterToSend) {
        e.preventDefault();
        $('btnSendChat').click();
      }
    });
    $('btnSendChat').onclick = () => {
      if (state.busyAbort) {
        state.busyAbort.abort();
        return;
      }
      hideSlashAutocomplete();
      const txt = chatInp.value.trim();
      if (!txt) return;
      if (state.activeRoomId) {
        try { localStorage.removeItem(`dearest_draft_${state.activeRoomId}`); } catch (_) {}
      }
      chatInp.value = '';
      chatInp.style.height = 'auto';
      if (txt === '/이어가기') {
        executeChatTurn({ isContinue: true });
        return;
      }
      executeChatTurn({ userText: txt });
    };

    // 메시지 액션 (깔끔한 기본 액션 + ⋯ 더보기 팝오버)
    $('chatMessages').addEventListener('click', async (e) => {
      const zoomImg = e.target.closest('img[data-zoom]');
      if (zoomImg) {
        const lb = $('lightboxRoot');
        lb.innerHTML = `<img src="${esc(zoomImg.src)}" alt="">`;
        lb.hidden = false;
        lb.onclick = () => { lb.hidden = true; lb.innerHTML = ''; };
        return;
      }

      const ctxObj = getCurrentChatContext();
      if (!ctxObj) return;
      const { room, story } = ctxObj;

      const prevBtn = e.target.closest('[data-prev-rep]');
      if (prevBtn) {
        const t = room.turns[Number(prevBtn.dataset.prevRep)];
        if (t && t.activeIdx > 0) {
          t.activeIdx--;
          await S.saveRoom(room);
          renderActiveChatRoom();
        }
        return;
      }
      const nextBtn = e.target.closest('[data-next-rep]');
      if (nextBtn) {
        const t = room.turns[Number(nextBtn.dataset.nextRep)];
        if (t && t.activeIdx < t.replies.length - 1) {
          t.activeIdx++;
          await S.saveRoom(room);
          renderActiveChatRoom();
        }
        return;
      }

      const usageBtn = e.target.closest('[data-open-usage]');
      if (usageBtn) {
        openSettingsModal('usage');
        return;
      }

      const paintDirectBtn = e.target.closest('[data-paint-turn]');
      if (paintDirectBtn) {
        runFastNaiPaint(Number(paintDirectBtn.dataset.paintTurn));
        return;
      }

      const rerollBtn = e.target.closest('[data-reroll]');
      if (rerollBtn) {
        executeChatTurn({ rerollTurnIdx: Number(rerollBtn.dataset.reroll) });
        return;
      }

      const rwBtn = e.target.closest('[data-rewrite]');
      if (rwBtn) {
        openRewriteModal(Number(rwBtn.dataset.rewrite));
        return;
      }

      const branchDirectBtn = e.target.closest('[data-branch-turn]');
      if (branchDirectBtn) {
        const ti = Number(branchDirectBtn.dataset.branchTurn);
        const cloned = JSON.parse(JSON.stringify(room));
        delete cloned.id;
        cloned.title = getCleanRoomTitleInfo(room, story).title;
        cloned.branchedFromRoomId = room.id;
        cloned.branchTurn = ti;
        cloned.turns = cloned.turns.slice(0, ti + 1);
        const created = await S.saveRoom(cloned);
        state.rooms = await S.listRoomsForCurrentUser();
        state.activeRoomId = created.id;
        renderActiveChatRoom();
        renderSidebarAndCounts();
        toast(`⑂ ${ti}턴부터 갈라지는 새 분기 대화방을 열었어요! (이후 대화와 요약은 원래 방과 별개로 저장돼요)`);
        return;
      }

      const userMoreBtn = e.target.closest('[data-user-more]');
      if (userMoreBtn) {
        e.stopPropagation();
        const ti = Number(userMoreBtn.dataset.userMore);
        openPopoverNear(
          userMoreBtn,
          `<div style="display:flex;flex-direction:column;gap:2px">
             <button type="button" class="nav-btn" id="popUserMsgEdit">수정하기</button>
             <button type="button" class="nav-btn" id="popUserMsgBranch">이 지점에서 새 분기 열기</button>
             <button type="button" class="nav-btn" style="color:var(--down)" id="popUserMsgDel">삭제하기</button>
           </div>`,
          { compact: true }
        );
        $('popUserMsgBranch').onclick = async () => {
          closePopover();
          const cloned = JSON.parse(JSON.stringify(room));
          delete cloned.id;
          cloned.title = getCleanRoomTitleInfo(room, story).title;
          cloned.branchedFromRoomId = room.id;
          cloned.branchTurn = ti;
          cloned.turns = cloned.turns.slice(0, ti + 1);
          const created = await S.saveRoom(cloned);
          state.rooms = await S.listRoomsForCurrentUser();
          state.activeRoomId = created.id;
          renderActiveChatRoom();
          renderSidebarAndCounts();
          toast(`${ti}턴부터 이어지는 새 분기 대화방을 열었어요!`);
        };
        $('popUserMsgEdit').onclick = () => {
          closePopover();
          const t = room.turns[ti];
          if (!t) return;
          openModal(`
            <div class="modal-sheet">
              <div class="modal-header">
                <h2>메시지 수정</h2>
                <button type="button" class="tbtn icon" data-close-modal>✕</button>
              </div>
              <div class="modal-content">
                <textarea class="inp" id="inpEditMsgRaw" rows="10">${esc(t.user?.content || '')}</textarea>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn" data-close-modal>취소</button>
                <button type="button" class="btn primary" id="btnSaveEditedMsg">저장</button>
              </div>
            </div>`);
          $('btnSaveEditedMsg').onclick = async () => {
            t.user = t.user || {};
            t.user.content = $('inpEditMsgRaw').value;
            await S.saveRoom(room);
            closeModal();
            renderActiveChatRoom();
            toast('메시지를 수정했어요.');
          };
        };
        $('popUserMsgDel').onclick = async () => {
          closePopover();
          if (!confirm('이 메시지를 삭제할까요?')) return;
          room.turns.splice(ti, 1);
          await S.saveRoom(room);
          renderActiveChatRoom();
        };
        return;
      }

      const moreBtn = e.target.closest('[data-more-turn]');
      if (moreBtn) {
        e.stopPropagation();
        const [ti, ri, cmtCnt] = moreBtn.dataset.moreTurn.split(':').map(Number);
        const cmtKey = `${room.turns[ti]?.id || ti}_${ri}`;
        const isCmtOpen = state.openComments.has(cmtKey);

        openPopoverNear(
          moreBtn,
          `<div style="display:flex;flex-direction:column;gap:2px">
             <button type="button" class="nav-btn" id="popTurnEditAi">수정하기</button>
             <button type="button" class="nav-btn" id="popTurnBranch">이 지점에서 새 분기 열기</button>
             <button type="button" class="nav-btn" id="popTurnCapture">장면 이미지로 저장</button>
             ${
               cmtCnt > 0
                 ? `<button type="button" class="nav-btn" id="popTurnComment">숨김 주석 ${isCmtOpen ? '닫기' : '보기'}</button>`
                 : ''
             }
             <button type="button" class="nav-btn" id="popTurnUsage">사용량 · 예상 금액</button>
             <button type="button" class="nav-btn" id="popTurnPaint">AI 삽화 그리기 (NovelAI)</button>
             ${
               ti > 0
                 ? `<div style="border-top:1px solid var(--border-subtle);margin-top:3px;padding-top:3px">
                      <button type="button" class="nav-btn" style="color:var(--down)" id="popTurnDelete">삭제하기</button>
                    </div>`
                 : ''
             }
           </div>`,
          { compact: true, widthHint: 196 }
        );

        $('popTurnUsage').onclick = () => {
          closePopover();
          openSettingsModal('usage');
        };

        $('popTurnEditAi').onclick = () => {
          closePopover();
          const t = room.turns[ti];
          if (!t) return;
          const curText = (t.replies || [])[t.activeIdx || 0]?.content || '';
          openModal(`
            <div class="modal-sheet">
              <div class="modal-header">
                <h2>메시지 수정</h2>
                <button type="button" class="tbtn icon" data-close-modal>✕</button>
              </div>
              <div class="modal-content">
                <textarea class="inp" id="inpEditMsgRaw" rows="14">${esc(curText)}</textarea>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn" data-close-modal>취소</button>
                <button type="button" class="btn primary" id="btnSaveEditedMsg">저장</button>
              </div>
            </div>`);
          $('btnSaveEditedMsg').onclick = async () => {
            t.replies[t.activeIdx || 0].content = $('inpEditMsgRaw').value;
            await S.saveRoom(room);
            closeModal();
            renderActiveChatRoom();
            toast('메시지를 수정했어요.');
          };
        };

        $('popTurnBranch').onclick = async () => {
          closePopover();
          const cloned = JSON.parse(JSON.stringify(room));
          delete cloned.id;
          cloned.title = getCleanRoomTitleInfo(room, story).title;
          cloned.branchedFromRoomId = room.id;
          cloned.branchTurn = ti;
          cloned.turns = cloned.turns.slice(0, ti + 1);
          const created = await S.saveRoom(cloned);
          state.rooms = await S.listRoomsForCurrentUser();
          state.activeRoomId = created.id;
          renderActiveChatRoom();
          renderSidebarAndCounts();
          toast(`${ti}턴부터 이어지는 새 분기 대화방을 열었어요!`);
        };
        $('popTurnCapture').onclick = () => {
          closePopover();
          const cardEl = document.getElementById(`aiCardBody_${ti}`);
          if (cardEl) {
            toast('대화 카드를 이미지로 저장하고 있어요…');
            FX.captureElementAsPng(cardEl, `${story.title || '디어리스트챗'}_${ti}턴.png`).catch((err) =>
              toast(err.message, 'err')
            );
          }
        };
        $('popTurnComment')?.addEventListener('click', () => {
          closePopover();
          if (state.openComments.has(cmtKey)) state.openComments.delete(cmtKey);
          else state.openComments.add(cmtKey);
          renderActiveChatRoom();
        });
        $('popTurnPaint').onclick = () => {
          closePopover();
          runFastNaiPaint(ti);
        };
        $('popTurnDelete')?.addEventListener('click', async () => {
          closePopover();
          if (!confirm('이 턴을 삭제할까요?')) return;
          room.turns.splice(ti, 1);
          await S.saveRoom(room);
          renderActiveChatRoom();
        });
        return;
      }

      const delIllBtn = e.target.closest('[data-del-illust]');
      if (delIllBtn) {
        const [ti, ri, ii] = delIllBtn.dataset.delIllust.split(':').map(Number);
        room.turns[ti]?.replies?.[ri]?.illustrations?.splice(ii, 1);
        await S.saveRoom(room);
        renderActiveChatRoom();
        return;
      }

      const editUserBtn = e.target.closest('[data-edit-user]');
      const editAiBtn = e.target.closest('[data-edit-ai]');
      if (editUserBtn || editAiBtn) {
        const isUser = Boolean(editUserBtn);
        const ti = Number((editUserBtn || editAiBtn).dataset[isUser ? 'editUser' : 'editAi']);
        const t = room.turns[ti];
        if (!t) return;
        const curText = isUser ? t.user?.content || '' : (t.replies || [])[t.activeIdx || 0]?.content || '';
        openModal(`
          <div class="modal-sheet">
            <div class="modal-header">
              <h2>메시지 수정</h2>
              <button type="button" class="tbtn icon" data-close-modal>✕</button>
            </div>
            <div class="modal-content">
              <textarea class="inp" id="inpEditMsgRaw" rows="14">${esc(curText)}</textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn" data-close-modal>취소</button>
              <button type="button" class="btn primary" id="btnSaveEditedMsg">저장</button>
            </div>
          </div>`);
        $('btnSaveEditedMsg').onclick = async () => {
          const val = $('inpEditMsgRaw').value;
          if (isUser) {
            t.user = t.user || {};
            t.user.content = val;
          } else {
            t.replies[t.activeIdx || 0].content = val;
          }
          await S.saveRoom(room);
          closeModal();
          renderActiveChatRoom();
          toast('메시지를 수정했어요.');
        };
        return;
      }

      const delTurnBtn = e.target.closest('[data-del-turn]');
      if (delTurnBtn) {
        const ti = Number(delTurnBtn.dataset.delTurn);
        if (!confirm('이 메시지를 삭제할까요?')) return;
        room.turns.splice(ti, 1);
        await S.saveRoom(room);
        renderActiveChatRoom();
      }
    });

    document.addEventListener('click', (e) => {
      const pop = $('popoverRoot');
      if (pop && !pop.hidden && !pop.contains(e.target)) closePopover();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const lb = $('lightboxRoot');
      if (lb && !lb.hidden) {
        lb.hidden = true;
        lb.innerHTML = '';
        return;
      }
      const pop = $('popoverRoot');
      if (pop && !pop.hidden) {
        closePopover();
        return;
      }
      const mod = $('modalRoot');
      if (mod && !mod.hidden && mod.querySelector('[data-close-modal]')) {
        closeModal();
      }
    });

    $('btnOpenPonkkuMobile')?.addEventListener('click', () => openPonkkuAppModal());
    $('btnMobileFullscreen')?.addEventListener('click', () => toggleBrowserFullscreen({ fallbackToModal: true }));
    $('btnChatFullscreen')?.addEventListener('click', () => toggleBrowserFullscreen({ fallbackToModal: true }));

    const syncFsBtns = () => {
      const inFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      [$('btnMobileFullscreen'), $('btnChatFullscreen')].forEach((b) => {
        if (!b) return;
        b.classList.toggle('primary', inFs);
        b.textContent = inFs ? '✕' : '⛶';
        b.title = inFs ? '전체화면 나가기' : '주소창 숨기기 · 전체화면 전환';
      });
    };
    document.addEventListener('fullscreenchange', syncFsBtns);
    document.addEventListener('webkitfullscreenchange', syncFsBtns);
  }

  // ==================== 10. 내 폰꾸 아이콘 · 주소창 없는 100% 전체화면 앱 빌더 (iOS & Android) ====================
  const PONKKU_LS_KEY = 'dearest_ponkku_app_v1';
  const PONKKU_CACHE_NAME = 'dearest-ponkku-pwa-v1';
  let deferredInstallPrompt = null;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    toast('바탕화면 아이콘 추가가 완료되었어요.');
  });

  function isStandaloneDisplayMode() {
    return Boolean(
      window.navigator.standalone === true ||
        window.matchMedia?.('(display-mode: standalone)').matches ||
        window.matchMedia?.('(display-mode: fullscreen)').matches
    );
  }

  function detectMobileOs() {
    const ua = navigator.userAgent || '';
    const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/i.test(ua) || isIpadOs) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }

  function isKakaoInAppBrowser() {
    return /KAKAOTALK/i.test(navigator.userAgent || '');
  }

  function loadSavedPonkkuConfig() {
    try {
      const raw = localStorage.getItem(PONKKU_LS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl || '').split(',');
    const mimeMatch = (parts[0] || '').match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const bin = atob(parts[1] || '');
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: mime });
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('이미지를 불러오지 못했어요. 다른 사진으로 시도해 주세요!'));
      img.src = src;
    });
  }

  function drawCenterSquarePng(img, size, bgFill = '#ffffff') {
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, size, size);
    const sw = img.naturalWidth || img.width || size;
    const sh = img.naturalHeight || img.height || size;
    const side = Math.min(sw, sh);
    const sx = Math.max(0, (sw - side) / 2);
    const sy = Math.max(0, (sh - side) / 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    return cv.toDataURL('image/png');
  }

  async function imageSourceToPonkkuSet(srcUrl, bgFill = '#ffffff') {
    const img = await loadImageElement(srcUrl);
    return {
      dataUrl512: drawCenterSquarePng(img, 512, bgFill),
      dataUrl192: drawCenterSquarePng(img, 192, bgFill),
      dataUrl180: drawCenterSquarePng(img, 180, bgFill),
    };
  }

  function refreshDynamicManifestLink(ts = Date.now()) {
    const oldLink = $('manifestLink');
    const nextHref = `./manifest.webmanifest?ponkku=${ts}`;
    if (!oldLink) return;
    const fresh = document.createElement('link');
    fresh.rel = 'manifest';
    fresh.id = 'manifestLink';
    fresh.href = nextHref;
    oldLink.replaceWith(fresh);
  }

  async function syncPonkkuCacheForSw(cfg) {
    if (!('caches' in window) || !cfg?.dataUrl512) return;
    try {
      const baseDir = new URL('./', location.href).href;
      const key192 = new URL('icons/ponkku-192.png', baseDir).href;
      const key512 = new URL('icons/ponkku-512.png', baseDir).href;
      const keyMeta = new URL('__ponkku_meta.json', baseDir).href;
      const themeHex = $('themeColorMeta')?.getAttribute('content') || '#f3ecff';
      const ts = cfg.ts || Date.now();

      const c = await caches.open(PONKKU_CACHE_NAME);
      const b192 = dataUrlToBlob(cfg.dataUrl192 || cfg.dataUrl512);
      const b512 = dataUrlToBlob(cfg.dataUrl512);
      await c.put(key192, new Response(b192, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } }));
      await c.put(key512, new Response(b512, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } }));
      await c.put(
        keyMeta,
        new Response(
          JSON.stringify({
            hasCustomIcon: true,
            appName: cfg.appName !== undefined ? cfg.appName : '디어리스트 챗',
            themeColor: themeHex,
            ts,
          }),
          { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }
        )
      );
      if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
        await Promise.race([
          navigator.serviceWorker.ready.catch(() => null),
          new Promise((r) => setTimeout(r, 600)),
        ]);
      }
      refreshDynamicManifestLink(ts);
    } catch (e) {
      console.warn('[Ponkku SW Cache]', e);
    }
  }

  async function applyCustomPonkkuConfig({ dataUrl512, dataUrl192, dataUrl180, appName, presetKey = 'custom', silent = false }) {
    const labelStr = appName !== undefined ? String(appName) : '디어리스트 챗';
    const effectiveTitle = labelStr.trim() ? labelStr.trim() : 'ㅤ';
    const ts = Date.now();
    const record = {
      hasCustomIcon: true,
      dataUrl512,
      dataUrl192: dataUrl192 || dataUrl512,
      dataUrl180: dataUrl180 || dataUrl192 || dataUrl512,
      appName: effectiveTitle,
      presetKey,
      ts,
    };
    try {
      localStorage.setItem(PONKKU_LS_KEY, JSON.stringify(record));
    } catch (e) {
      console.warn('[Ponkku Save LS]', e);
    }

    const appleLink = $('appleTouchIconLink');
    if (appleLink && record.dataUrl180) {
      appleLink.href = record.dataUrl180;
    }
    const appleTitle = $('appleAppTitleMeta');
    if (appleTitle) {
      appleTitle.setAttribute('content', effectiveTitle);
    }
    if (!isStandaloneDisplayMode()) {
      document.title = effectiveTitle;
    }

    await syncPonkkuCacheForSw(record);
    if (!silent) {
      toast('선택한 아이콘 이미지가 바로 적용되었어요. 아래 안내대로 바탕화면에 추가해 보세요.');
    }
    return record;
  }

  async function restoreSavedPonkkuOnBoot() {
    const saved = loadSavedPonkkuConfig();
    if (!saved?.hasCustomIcon || !saved.dataUrl512) return;
    const appleLink = $('appleTouchIconLink');
    if (appleLink && (saved.dataUrl180 || saved.dataUrl512)) {
      appleLink.href = saved.dataUrl180 || saved.dataUrl512;
    }
    const appleTitle = $('appleAppTitleMeta');
    if (appleTitle && saved.appName) {
      appleTitle.setAttribute('content', saved.appName);
    }
    await syncPonkkuCacheForSw(saved);
  }

  function escapeXmlText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function makeDeterministicUuid(seedStr) {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    const s = String(seedStr || 'dearest-chat');
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
    }
    const hex = (n, len) => n.toString(16).padStart(len, '0').slice(0, len);
    return `${hex(h1, 8)}-${hex(h2, 4)}-4${hex(h1 >>> 4, 3)}-a${hex(h2 >>> 4, 3)}-${hex(h1, 6)}${hex(h2, 6)}`.toUpperCase();
  }

  function downloadIosWebClipProfile({ dataUrl512, appName }) {
    const cleanBase = /^https?:$/i.test(location.protocol)
      ? new URL('./', location.href).href
      : 'https://dear-my-mrs.github.io/dearest-chat/';
    const b64 = String(dataUrl512 || '').split(',')[1] || '';
    if (!b64) {
      toast('먼저 아이콘 이미지를 골라 주세요!', 'warn');
      return;
    }
    const wrappedB64 = (b64.match(/.{1,64}/g) || [b64]).join('\n        ');
    const label = (appName && String(appName).trim()) ? String(appName).trim() : 'ㅤ';
    const clipUuid = makeDeterministicUuid(`webclip:${cleanBase}`);
    const rootUuid = makeDeterministicUuid(`profile:${cleanBase}`);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>Icon</key>
      <data>
        ${wrappedB64}
      </data>
      <key>IgnoreManifestScope</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>${escapeXmlText(label)}</string>
      <key>PayloadDescription</key>
      <string>디어리스트 챗 전체화면 바탕화면 아이콘</string>
      <key>PayloadDisplayName</key>
      <string>디어리스트 챗 바탕화면 아이콘</string>
      <key>PayloadIdentifier</key>
      <string>io.github.dearmymrs.dearestchat.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>${clipUuid}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${escapeXmlText(cleanBase)}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>선택한 아이콘 이미지로 주소창 없는 전체화면 디어리스트 챗을 바탕화면에 추가합니다.</string>
  <key>PayloadDisplayName</key>
  <string>디어리스트 챗 (${escapeXmlText(label === 'ㅤ' ? '이름 없음' : label)})</string>
  <key>PayloadIdentifier</key>
  <string>io.github.dearmymrs.dearestchat.profile</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${rootUuid}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>`;

    const blob = new Blob([xml], { type: 'application/x-apple-aspen-config' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dearest-chat-ponkku.mobileconfig';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1200);
    toast('프로파일 다운로드 완료 — 아이폰 [설정 앱 → 프로파일이 다운로드됨 → 설치]를 눌러 주세요.', 'ok', 5200);
  }

  async function toggleBrowserFullscreen({ fallbackToModal = true } = {}) {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (_) {}
      return;
    }
    const root = document.documentElement;
    const reqFn = root.requestFullscreen || root.webkitRequestFullscreen;
    if (reqFn) {
      try {
        await reqFn.call(root, { navigationUI: 'hide' });
        toast('주소창을 숨기고 전체화면으로 전환했어요. (다시 누르면 원래대로 돌아와요)');
        return;
      } catch (_) {}
    }
    if (isStandaloneDisplayMode()) {
      toast('이미 주소창 없는 전체화면 앱 모드로 실행 중입니다.');
      return;
    }
    if (fallbackToModal) {
      openPonkkuAppModal();
    }
  }

  function openPonkkuAppModal() {
    openSettingsModal('ponkku');
  }

  async function mountPonkkuConfigurator(hostEl) {
    if (!hostEl) return;
    const mk = getThemeMascotKey();
    const detectedOs = detectMobileOs();
    let activeOsTab = detectedOs === 'android' ? 'android' : 'ios';
    const presets = [
      { key: 'heart', label: '하트창', url: './icons/icon-512.png' },
      { key: 'kuromi', label: '쿠로미', url: './icons/app_kuromi.png' },
      { key: 'mymelody', label: '마이멜로디', url: './icons/app_mymelody.png' },
      { key: 'cinnamoroll', label: '시나모롤', url: './icons/app_cinnamoroll.png' },
      { key: 'keroppi', label: '케로피', url: './icons/app_keroppi.png' },
    ];

    let curCfg = loadSavedPonkkuConfig();
    if (!curCfg?.dataUrl512) {
      const defPreset = presets.find((p) => p.key === mk) || presets[0];
      try {
        const gen = await imageSourceToPonkkuSet(defPreset.url, '#f4edff');
        curCfg = await applyCustomPonkkuConfig({
          ...gen,
          appName: '디어리스트 챗',
          presetKey: defPreset.key,
          silent: true,
        });
      } catch (_) {
        curCfg = { dataUrl512: './icons/icon-512.png', appName: '디어리스트 챗', presetKey: 'heart' };
      }
    }

    const paintPane = () => {
      if (!hostEl.isConnected) return;
      const isNameless = !curCfg.appName || curCfg.appName === 'ㅤ';
      const displayInputVal = isNameless ? '' : curCfg.appName;
      const inStandalone = isStandaloneDisplayMode();
      const inKakao = isKakaoInAppBrowser();

      hostEl.innerHTML = `
        ${
          inKakao
            ? `<div class="sub-card" style="background:#fff2f7;border:2px solid #e99ec0;color:#7a2e53">
                <strong>지금 카카오톡 인앱 창으로 열려 있습니다</strong>
                <div class="small" style="line-height:1.55">
                  카톡 창에서는 바탕화면 아이콘 추가가 제한됩니다. <b>아이폰</b>은 우측 하단 <b>사파리</b>, <b>안드로이드</b>는 우측 상단 <b>[더보기 → 다른 브라우저로 열기(Chrome)]</b>로 연 뒤 여기서 추가해 주세요.
                </div>
              </div>`
            : ''
        }
        ${
          inStandalone
            ? `<div class="sub-card" style="background:var(--soft-flat);border-color:var(--soft-border)">
                <strong style="color:var(--soft-ink)">지금 이미 주소창 없는 전체화면으로 실행 중입니다</strong>
                <div class="small sub">다른 아이콘 이미지로 새로 추가하려면 사파리 또는 크롬 브라우저에서 열어 진행해 주세요.</div>
              </div>`
            : ''
        }

        <!-- STEP 1: 바탕화면 아이콘 이미지 & 이름 고르기 -->
        <div class="sub-card" style="gap:11px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <strong style="font-size:13.5px">STEP 1 · 바탕화면에 쓸 아이콘 이미지 고르기</strong>
              <div class="sub small">내 기기에 저장된 원하는 아이콘 이미지를 고르면 정사각형 아이콘으로 바로 적용됩니다.</div>
            </div>
            <span class="tag green">실시간 적용됨</span>
          </div>

          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:var(--panel);border:1.5px dashed var(--win-border);padding:11px" id="ponkkuDropArea">
            <div style="display:flex;flex-direction:column;align-items:center;gap:5px;min-width:86px;padding:8px 10px;background:var(--window);border:1.5px solid var(--win-frame)">
              <div style="width:62px;height:62px;border-radius:14px;overflow:hidden;background:#fff;flex:none;border:1px solid var(--border-subtle)">
                <img id="imgPonkkuPreview" src="${esc(curCfg.dataUrl512)}" alt="바탕화면 아이콘 미리보기" style="width:100%;height:100%;object-fit:cover;display:block">
              </div>
              <span id="lblPonkkuPreviewName" style="font-size:11px;font-weight:700;max-width:78px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:14px">${
                isNameless ? '' : esc(curCfg.appName)
              }</span>
            </div>

            <div style="flex:1;min-width:170px;display:flex;flex-direction:column;gap:8px">
              <div>
                <button type="button" class="btn primary" id="btnPickPonkkuPhoto">내 아이콘 이미지 고르기</button>
                <input type="file" id="inpPonkkuPhoto" accept="image/*" hidden>
              </div>
              <div class="sub small">또는 기본 파스텔 픽셀 아이콘 선택:</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                ${presets
                  .map(
                    (pr) => `
                  <button type="button" class="btn sm ${curCfg.presetKey === pr.key ? 'primary' : 'soft'}" data-ponkku-preset="${esc(
                      pr.key
                    )}" data-ponkku-url="${esc(pr.url)}">
                    <img src="${esc(pr.url)}" alt="" style="width:15px;height:15px;border-radius:3px;object-fit:cover">
                    <span>${esc(pr.label)}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">
            <span class="small sub" style="font-weight:700;white-space:nowrap">아이콘 이름:</span>
            <input class="inp" id="inpPonkkuAppName" value="${esc(displayInputVal)}" placeholder="비워 두면 글자 없는 깔끔한 아이콘이 됩니다" style="flex:1;min-width:140px">
            <button type="button" class="btn sm soft" id="btnMakeNamelessPonkku">${
              isNameless ? '이름 비움' : '글자 비우기'
            }</button>
          </div>
        </div>

        <!-- STEP 2: 기종별 바탕화면 아이콘 추가 -->
        <div class="sub-card" style="gap:11px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:13.5px">STEP 2 · 휴대폰 바탕화면에 아이콘 추가하기 (주소창 숨김)</strong>
            <div class="seg" id="segPonkkuOs">
              <button type="button" class="${activeOsTab === 'ios' ? 'on' : ''}" data-pos="ios">아이폰 (iOS)</button>
              <button type="button" class="${activeOsTab === 'android' ? 'on' : ''}" data-pos="android">안드로이드</button>
            </div>
          </div>

          ${
            activeOsTab === 'ios'
              ? `
            <div style="display:flex;flex-direction:column;gap:9px">
              <div style="background:var(--panel);border:1.5px solid var(--win-border);padding:11px 12px;line-height:1.58;font-size:13px">
                <div style="font-weight:800;font-size:13.5px;margin-bottom:4px">방법 1 · 사파리 [홈 화면에 추가] (권장)</div>
                <div>1. 위에서 아이콘 이미지를 고르면 현재 페이지 아이콘에 즉시 반영됩니다.</div>
                <div>2. 사파리 하단 <b>[공유] → [홈 화면에 추가] → [추가]</b>를 누르면 선택한 아이콘과 주소창 없는 전체화면으로 추가됩니다.</div>
              </div>

              <div style="background:var(--panel);border:1px dashed var(--win-border);padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div style="flex:1;min-width:170px">
                  <strong style="font-size:12.5px">방법 2 · 프로파일(.mobileconfig)로 추가하기 (선택)</strong>
                  <div class="sub small">다운로드 후 <b>[아이폰 설정 앱 → 프로파일이 다운로드됨 → 설치]</b>를 누르면 됩니다.</div>
                </div>
                <button type="button" class="btn sm soft" id="btnDownloadIosMobileConfig">프로파일 받기</button>
              </div>
            </div>`
              : `
            <div style="display:flex;flex-direction:column;gap:9px">
              <div style="background:var(--panel);border:1.5px solid var(--win-border);padding:11px 12px;line-height:1.58;font-size:13px">
                <div style="font-weight:800;font-size:13.5px;margin-bottom:6px">선택한 아이콘 그대로 바탕화면에 추가하기</div>
                <button type="button" class="btn primary" style="width:100%;margin-bottom:8px" id="btnTriggerAndroidPwaInstall">
                  바탕화면에 아이콘 바로 추가
                </button>
                <div>자동 창이 안 뜨면 <b>크롬 우측 상단 메뉴 → [앱 설치]</b> (또는 <b>[홈 화면에 추가 → 앱 설치]</b>)를 눌러 주세요.</div>
                <div style="color:var(--soft-ink);font-weight:700;margin-top:4px">'바로 가기 만들기'가 아닌 <b>[앱 설치]</b>를 눌러야 브라우저 마크와 주소창이 완전히 사라집니다.</div>
              </div>

              <div style="background:var(--panel);border:1px dashed var(--win-border);padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div style="flex:1;min-width:170px">
                  <strong style="font-size:12.5px">다른 런처 바로가기로 열었다면</strong>
                  <div class="sub small">여기서 또는 <b>[사이드 패널 → 전체화면 전환]</b>을 누르면 주소창이 숨겨집니다.</div>
                </div>
                <button type="button" class="btn sm soft" id="btnEnterInstantFsInModal">전체화면 켜기</button>
              </div>
            </div>`
          }
        </div>`;

      const handleCustomFile = async (file) => {
        if (!file || !/^image\//i.test(file.type)) {
          toast('이미지 파일을 선택해 주세요!', 'warn');
          return;
        }
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const gen = await imageSourceToPonkkuSet(String(reader.result || ''), '#ffffff');
            const typedName = hostEl.querySelector('#inpPonkkuAppName')?.value ?? curCfg.appName;
            curCfg = await applyCustomPonkkuConfig({
              ...gen,
              appName: typedName,
              presetKey: 'custom',
              silent: false,
            });
            paintPane();
          } catch (err) {
            toast(err.message || '아이콘 변환에 실패했어요.', 'err');
          }
        };
        reader.readAsDataURL(file);
      };

      hostEl.querySelector('#btnPickPonkkuPhoto')?.addEventListener('click', () => hostEl.querySelector('#inpPonkkuPhoto')?.click());
      hostEl.querySelector('#inpPonkkuPhoto')?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) handleCustomFile(f);
      });

      const dropArea = hostEl.querySelector('#ponkkuDropArea');
      dropArea?.addEventListener('dragover', (e) => { e.preventDefault(); dropArea.classList.add('dragover'); });
      dropArea?.addEventListener('dragleave', () => dropArea.classList.remove('dragover'));
      dropArea?.addEventListener('drop', (e) => {
        e.preventDefault();
        dropArea.classList.remove('dragover');
        const f = e.dataTransfer?.files?.[0];
        if (f) handleCustomFile(f);
      });

      hostEl.querySelectorAll('[data-ponkku-preset]').forEach((btn) => {
        btn.onclick = async () => {
          try {
            const gen = await imageSourceToPonkkuSet(btn.dataset.ponkkuUrl, '#f4edff');
            const typedName = hostEl.querySelector('#inpPonkkuAppName')?.value ?? curCfg.appName;
            curCfg = await applyCustomPonkkuConfig({
              ...gen,
              appName: typedName,
              presetKey: btn.dataset.ponkkuPreset,
              silent: false,
            });
            paintPane();
          } catch (err) {
            toast(err.message || '아이콘 적용 실패', 'err');
          }
        };
      });

      let nameDebounce = 0;
      hostEl.querySelector('#inpPonkkuAppName')?.addEventListener('input', (e) => {
        const val = e.target.value;
        const prevLbl = hostEl.querySelector('#lblPonkkuPreviewName');
        if (prevLbl) prevLbl.textContent = val.trim();
        clearTimeout(nameDebounce);
        nameDebounce = setTimeout(async () => {
          curCfg = await applyCustomPonkkuConfig({
            dataUrl512: curCfg.dataUrl512,
            dataUrl192: curCfg.dataUrl192,
            dataUrl180: curCfg.dataUrl180,
            appName: val.trim() ? val.trim() : 'ㅤ',
            presetKey: curCfg.presetKey,
            silent: true,
          });
        }, 220);
      });

      hostEl.querySelector('#btnMakeNamelessPonkku')?.addEventListener('click', async () => {
        const currentlyBlank = !curCfg.appName || curCfg.appName === 'ㅤ';
        const nextName = currentlyBlank ? '디어리스트 챗' : 'ㅤ';
        curCfg = await applyCustomPonkkuConfig({
          dataUrl512: curCfg.dataUrl512,
          dataUrl192: curCfg.dataUrl192,
          dataUrl180: curCfg.dataUrl180,
          appName: nextName,
          presetKey: curCfg.presetKey,
          silent: true,
        });
        paintPane();
        toast(nextName === 'ㅤ' ? '아이콘 아래 글자를 비웠어요.' : '아이콘 이름을 다시 표시했어요.');
      });

      hostEl.querySelectorAll('#segPonkkuOs [data-pos]').forEach((b) => {
        b.onclick = () => {
          activeOsTab = b.dataset.pos;
          paintPane();
        };
      });

      hostEl.querySelector('#btnDownloadIosMobileConfig')?.addEventListener('click', () => {
        downloadIosWebClipProfile({ dataUrl512: curCfg.dataUrl512, appName: curCfg.appName });
      });

      hostEl.querySelector('#btnTriggerAndroidPwaInstall')?.addEventListener('click', async () => {
        await syncPonkkuCacheForSw(curCfg);
        if (deferredInstallPrompt) {
          try {
            deferredInstallPrompt.prompt();
            const choice = await deferredInstallPrompt.userChoice;
            if (choice?.outcome === 'accepted') {
              deferredInstallPrompt = null;
            }
            return;
          } catch (_) {}
        }
        toast('크롬 우측 상단 메뉴 → [앱 설치] (또는 [홈 화면에 추가 → 앱 설치])를 눌러 주세요. 선택한 아이콘으로 바탕화면에 추가됩니다.', 'ok', 5600);
      });

      hostEl.querySelector('#btnEnterInstantFsInModal')?.addEventListener('click', () => {
        closeModal();
        toggleBrowserFullscreen({ fallbackToModal: false });
      });
    };

    paintPane();
  }

  async function mountUsageLedgerPane(hostEl) {
    if (!hostEl) return;
    const paintLedger = async () => {
      if (!hostEl.isConnected) return;
      const ledger = await S.getUsageLedger();
      const rate = Number(state.prefs?.usdToKrw) > 500 ? Number(state.prefs.usdToKrw) : 1450;
      const now = new Date();
      const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
      const monthKey = `${now.getFullYear()}-${now.getMonth()}`;

      let todayUsd = 0;
      let monthUsd = 0;
      let todayCalls = 0;
      const hist = Array.isArray(ledger.history) ? ledger.history : [];
      for (const h of hist) {
        const d = new Date(h.ts || 0);
        const dk = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        const mk = `${d.getFullYear()}-${d.getMonth()}`;
        if (dk === todayKey) {
          todayUsd += Number(h.costUsd) || 0;
          todayCalls += 1;
        }
        if (mk === monthKey) {
          monthUsd += Number(h.costUsd) || 0;
        }
      }
      const totalUsd = Number(ledger.totalUsd) || 0;
      const fmtWon = (usd) => {
        const w = usd * rate;
        if (w <= 0) return '0원';
        if (w < 10) return `₩${w.toFixed(1)}`;
        return `₩${Math.round(w).toLocaleString()}`;
      };

      const modelRows = Object.values(ledger.byModel || {}).sort((a, b) => (b.calls || 0) - (a.calls || 0));
      const lenLabelMap = {
        dearest_1500: '기본 분량 (1,500~2,000자)',
        crack_std: '기본 분량 (1,500~2,000자)',
        mid_1200: '중간 호흡 (1,150~1,500자)',
        compact: '가벼운 티키타카 (750~1,100자)',
        long: '장문 소설 호흡 (2,100~2,700자)',
        free: '자유 분량',
      };
      const curLenMode = state.prefs?.replyLengthMode || 'dearest_1500';
      const refSpecs = [
        ['Gemini 3.8 Flash 무료 티어 · Groq', 'gemini:gemini-3.8-flash'],
        ['DeepSeek V4.1 Flash / V3 (초고속·초저가)', 'deepseek:deepseek-flash'],
        ['DeepSeek V4 Pro (고밀도 추론)', 'deepseek:deepseek-v4-pro'],
        ['GPT-6 Luna / GPT-5 Mini (경량·저가)', 'openai:gpt-6-luna'],
        ['Gemini 4 Neon · Helium (고밀도 서사·추론)', 'gemini:gemini-4-neon'],
        ['Gemini 4 Carbon (최상위 플래그십)', 'gemini:gemini-4-carbon'],
        ['GPT-6.2 Sol (주력 밸런스)', 'openai:gpt-6.2-sol'],
        ['GPT-6.3 Astra (최상위 추론·서사)', 'openai:gpt-6.3-astra'],
        ['Claude Sonnet 5.6 (속도·필력 균형)', 'claude:claude-sonnet-5-6'],
        ['Claude Opus 5.6 / Fable 5.2 (살아 숨쉬는 서사)', 'claude:claude-opus-5-6'],
      ];

      hostEl.innerHTML = `
        <div class="sub small" style="padding:2px 2px 4px">내 계정에만 단독 집계되며, RisuAI식 3단 프롬프트 캐싱(입력비 최대 90% 할인)이 기본 적용됩니다.</div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px">
          <div class="sub-card" style="background:var(--panel)">
            <span class="sub small">오늘 사용 예상 금액 (${todayCalls}회)</span>
            <strong style="font-family:var(--font-pixel);font-size:18px;color:var(--accent)">${fmtWon(todayUsd)}</strong>
            <span class="sub small">$${todayUsd.toFixed(4)}</span>
          </div>
          <div class="sub-card" style="background:var(--panel)">
            <span class="sub small">이번 달 예상 금액</span>
            <strong style="font-family:var(--font-pixel);font-size:18px;color:var(--accent)">${fmtWon(monthUsd)}</strong>
            <span class="sub small">$${monthUsd.toFixed(4)}</span>
          </div>
          <div class="sub-card" style="background:var(--panel)">
            <span class="sub small">누적 총 예상 금액 (${(ledger.totalCalls || 0).toLocaleString()}회)</span>
            <strong style="font-family:var(--font-pixel);font-size:18px">${fmtWon(totalUsd)}</strong>
            <span class="sub small">입력 ${(ledger.totalInputTokens || 0).toLocaleString()} · 출력 ${(
              ledger.totalOutputTokens || 0
            ).toLocaleString()} tok</span>
          </div>
        </div>

        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <strong style="font-size:13px">모델별 1번 답변 예상 금액</strong>
              <div class="sub small">현재 분량 설정(<b>${esc(lenLabelMap[curLenMode] || lenLabelMap.crack_std)}</b>) · 환율 ${rate.toLocaleString()}원/$ · 7,000자 작품 3단 캐싱 적용 기준</div>
            </div>
            <button type="button" class="btn sm soft" id="btnJumpApiLenFromUsage">분량 바꾸기 ›</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            ${refSpecs
              .map(([title, val]) => {
                const est = L.estimateModelOneTurnCost?.(val, { ...state.prefs, usdToKrw: rate });
                if (!est) return '';
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 9px;background:var(--panel);border:1px solid var(--border-subtle);font-size:12.5px">
                    <div style="min-width:0;flex:1">
                      <strong>${esc(title)}</strong>
                      ${
                        est.isFree
                          ? ''
                          : `<div class="sub small">${esc(est.detail)} (미캐싱 시 약 ${Math.round(est.noCacheKrw)}원)</div>`
                      }
                    </div>
                    <span class="tag ${est.isFree ? 'green' : 'blue'}" style="font-weight:800">${esc(est.badge)}</span>
                  </div>`;
              })
              .join('')}
          </div>
        </div>

        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:13px">모델별 누적 사용량</strong>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="small sub">환율(1$):</span>
              <input type="number" class="inp" id="inpUsageKrwRate" value="${rate}" min="900" max="2500" style="width:84px;padding:3px 7px">
              <span class="small sub">원</span>
              ${
                ledger.totalCalls > 0
                  ? `<button type="button" class="btn sm danger" id="btnResetUsageLedger">내역 비우기</button>`
                  : ''
              }
            </div>
          </div>
          ${
            !modelRows.length
              ? `<div class="sub small" style="padding:10px 4px">아직 기록된 AI 호출 내역이 없어요. 대화를 한 턴 보내면 여기에 토큰 수와 예상 금액이 바로 쌓여요!</div>`
              : `<div style="display:flex;flex-direction:column;gap:6px">
                  ${modelRows
                    .map(
                      (m) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 9px;background:var(--panel);border:1px solid var(--border-subtle)">
                      <div style="min-width:0">
                        <strong style="font-size:12.5px">${esc(m.label)}</strong>
                        <div class="sub small">${m.calls.toLocaleString()}회 · 입력 ${(m.inputTokens || 0).toLocaleString()} / 출력 ${(
                          m.outputTokens || 0
                        ).toLocaleString()} 토큰</div>
                      </div>
                      <span class="tag ${m.costUsd > 0 ? 'blue' : 'green'}">${fmtWon(m.costUsd || 0)}</span>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>

        ${
          hist.length
            ? `<div class="sub-card">
                <strong style="font-size:13px">최근 턴별 상세 내역 (최신 ${Math.min(50, hist.length)}건)</strong>
                <div style="display:flex;flex-direction:column;gap:5px;max-height:240px;overflow-y:auto">
                  ${hist
                    .slice(0, 50)
                    .map(
                      (h) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 8px;background:var(--panel);border:1px dashed var(--border-subtle);font-size:12px">
                      <div style="min-width:0;flex:1">
                        <div><b>${esc(h.storyTitle || h.roomTitle || '대화')}</b> · <span class="sub">${esc(h.modelLabel)}</span></div>
                        <div class="sub small">${esc(fmtCrackFooterTime(h.ts))} · 입력 ${(h.inputTokens || 0).toLocaleString()} / 출력 ${(
                          h.outputTokens || 0
                        ).toLocaleString()} tok${h.estimated ? ' (추정)' : ''}</div>
                      </div>
                      <strong style="font-family:var(--font-pixel)">${fmtWon(h.costUsd || 0)}</strong>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }`;

      hostEl.querySelector('#btnJumpApiLenFromUsage')?.addEventListener('click', () => {
        openSettingsModal('ai');
      });

      hostEl.querySelector('#inpUsageKrwRate')?.addEventListener('change', async (e) => {
        const nextRate = Math.max(900, Math.min(2500, Number(e.target.value) || 1450));
        state.prefs.usdToKrw = nextRate;
        await savePrefs();
        paintLedger();
        if (state.nav === 'chatroom') renderActiveChatRoom();
      });

      hostEl.querySelector('#btnResetUsageLedger')?.addEventListener('click', async () => {
        if (!confirm('누적 사용량·금액 내역을 초기화할까요? (대화 내용은 그대로 유지돼요)')) return;
        await S.clearUsageLedger();
        paintLedger();
        toast('사용량 내역을 초기화했어요.');
      });
    };

    paintLedger();
  }

  async function init() {
    if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
      let swReloading = false;
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading || state.busyAbort) return;
        swReloading = true;
        location.reload();
      });
      navigator.serviceWorker
        .register('./sw.js?v=4.2.1')
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
    restoreSavedPonkkuOnBoot().catch(() => {});
    bindGlobalEvents();
    await reloadAllData();

    if (!checkAndShowLoginGate()) {
      if (S.isAnyCloudReady()) {
        S.syncAllWithCloud()
          .then(() => {
            if (state.busyAbort) return;
            return reloadAllData().then(() => {
              if (state.busyAbort) return;
              if (state.nav === 'stories') renderStoriesGrid();
              else if (state.nav === 'chats') renderChatRoomsView();
              else if (state.nav === 'chatroom') renderActiveChatRoom();
            });
          })
          .catch((e) => console.warn('[Auto Cloud Sync]', e));
      }
    }

    let lastVisSyncAt = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || state.busyAbort || !S.isAnyCloudReady()) return;
      if (Date.now() - lastVisSyncAt < 25000) return;
      lastVisSyncAt = Date.now();
      S.syncAllWithCloud()
        .then(() => reloadAllData())
        .then(() => {
          if (state.nav === 'stories') renderStoriesGrid();
          else if (state.nav === 'chats') renderChatRoomsView();
          else if (state.nav === 'chatroom') renderActiveChatRoom();
        })
        .catch(() => {});
    });

    switchNav('stories');
  }

  init();
})();
