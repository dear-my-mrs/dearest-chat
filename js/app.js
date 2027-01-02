/* 디어리스트 챗 (Dearest Chat) v3.0 — 크랙 친화 직관적 UX · 4인 캐릭터 파스텔 테마 · 명확한 시각 계층 & 0원 요약 통합 컨트롤러 */
(function () {
  'use strict';

  const P = window.DearestTxtParser;
  const R = window.DearestRenderer;
  const S = window.DearestStorage;
  const L = window.DearestLlm;
  const RP = window.DearestRpHelper;
  const RA = window.DearestRecallAi;
  const RT = window.DearestRpTools;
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

  // 크랙 실화면 & 크랙 RP 도우미 1.75px 단색 규격화 SVG 아이콘 세트 (0 0 24 24 · 시각 크기·선 굵기 완전 통일)
  const UI_ICONS = {
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="18.5" cy="12" r="1.65"/></svg>',
    moreVert: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="12" cy="18.5" r="1.65"/></svg>',
    branch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.3"/><circle cx="18" cy="8" r="2.3"/><circle cx="6" cy="18" r="2.3"/><path d="M6 8.3v7.4M18 10.3c0 4.2-4.5 4.2-12 5.4"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6.02"/><path d="M20.5 3.5v5.5H15"/></svg>',
    rewrite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 8.5-8.5 9.2 9.2 0 0 0-6.36 2.58L3.5 8.2"/><path d="M3.5 3.5v4.8h4.8"/></svg>',
    continuePlay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 5 10 7-10 7V5Z"/><path d="M19 5v14"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h8.5"/><path d="M16.2 4.2a2.1 2.1 0 0 1 3 3L7.5 18.9 3.8 19.8l.9-3.7L16.2 4.2Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.5h15"/><path d="M9.5 6.5V4.8a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7"/><path d="M6.8 6.5 7.6 19a1.8 1.8 0 0 0 1.8 1.7h5.2a1.8 1.8 0 0 0 1.8-1.7l.8-12.5"/><path d="M10 10.8v5.5M14 10.8v5.5"/></svg>',
    chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>',
    chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>',
    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.75v6.5"/></svg>',
    imagePlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="15.5" height="15.5" rx="2.3"/><circle cx="8.5" cy="9.5" r="1.4"/><path d="m19 14.5-4.2-4.2L6 19"/><path d="M19 2.5v5M16.5 5h5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    length: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h13"/></svg>',
    memory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.8 20 8l-8 4.2L4 8l8-4.2Z"/><path d="M4 12.2 12 16.4l8-4.2M4 16.2 12 20.4l8-4.2"/></svg>',
    folder: '<svg class="px-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.75 7.25A1.75 1.75 0 0 1 5.5 5.5h3.85c.47 0 .91.18 1.24.51l1.15 1.15c.33.33.77.51 1.24.51h5.52a1.75 1.75 0 0 1 1.75 1.75v7.83a1.75 1.75 0 0 1-1.75 1.75H5.5a1.75 1.75 0 0 1-1.75-1.75V7.25Z"/></svg>',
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
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/></svg>',
    palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18h1.4a2.1 2.1 0 0 0 0-4.2H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 21 8.3C21 5.3 16.9 3 12 3Z"/><circle cx="7.5" cy="10.5" r="1.1" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1.1" fill="currentColor"/><circle cx="15" cy="7.5" r="1.1" fill="currentColor"/></svg>',
    rphBrand: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><defs><linearGradient id="rphBrandBg" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#34A5FF"/><stop offset="1" stop-color="#0066E6"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5" fill="url(#rphBrandBg)"/><path d="M7.6 6.4H16.4C17.73 6.4 18.8 7.47 18.8 8.8V13.1C18.8 14.43 17.73 15.5 16.4 15.5H11.3L7.8 18.1V15.5H7.6C6.27 6.4 5.2 14.43 5.2 13.1V8.8C5.2 7.47 6.27 6.4 7.6 6.4Z" fill="#fff"/><circle cx="12" cy="10.95" r="2.75" stroke="#0066E6" stroke-width="1.35"/><path d="M12 9.45V11.05L13.15 11.75" stroke="#0066E6" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  const COVER_GRADIENTS = [
    'linear-gradient(145deg, #e2d4ff 0%, #ffd6ef 100%)',
    'linear-gradient(145deg, #d2e8ff 0%, #e8dbff 100%)',
    'linear-gradient(145deg, #ffd8e8 0%, #fff0dc 100%)',
    'linear-gradient(145deg, #d2f5e3 0%, #e6f7d4 100%)',
    'linear-gradient(145deg, #f5d6ff 0%, #ffe0ec 100%)',
    'linear-gradient(145deg, #cfe8ff 0%, #ffe4f2 100%)',
  ];
  const DARK_COVER_GRADIENTS = [
    'linear-gradient(145deg, #352b4a 0%, #442f42 100%)',
    'linear-gradient(145deg, #28364a 0%, #362e4a 100%)',
    'linear-gradient(145deg, #452c39 0%, #3e322e 100%)',
    'linear-gradient(145deg, #273c32 0%, #313d2e 100%)',
    'linear-gradient(145deg, #3c2c4d 0%, #452d3c 100%)',
    'linear-gradient(145deg, #29384a 0%, #402e3e 100%)',
  ];

  function pickCoverGradient(title) {
    let h = 0;
    const str = String(title || '');
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    const pool =
      document.documentElement.getAttribute('data-color-mode') === 'dark' ? DARK_COVER_GRADIENTS : COVER_GRADIENTS;
    return pool[Math.abs(h) % pool.length];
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

  // 최근 대화 및 보관함 썸네일 정지 엔진 (움짤 WebP/GIF/비디오 1프레임 정지 캐시 — 애니메이션 재생 0%)
  const STATIC_BLANK_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const staticThumbCache = new Map();
  const staticThumbInflight = new Map();

  function toStaticDriveThumbUrl(url) {
    const s = String(url || '').trim();
    const m =
      s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/) ||
      s.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/) ||
      s.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})/);
    return m ? `https://lh3.googleusercontent.com/d/${m[1]}=s160` : s;
  }

  function freezeImageToFirstFrame(srcUrl) {
    const targetUrl = toStaticDriveThumbUrl(srcUrl);
    if (!targetUrl) return Promise.resolve('');
    if (staticThumbCache.has(targetUrl)) return Promise.resolve(staticThumbCache.get(targetUrl));
    if (staticThumbInflight.has(targetUrl)) return staticThumbInflight.get(targetUrl);

    const job = new Promise((resolve) => {
      const img = new Image();
      if (/^https?:\/\//i.test(targetUrl) && !targetUrl.startsWith(location.origin)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        try {
          const w = img.naturalWidth || 96;
          const h = img.naturalHeight || 96;
          const side = 96;
          const scale = Math.max(side / w, side / h);
          const dw = Math.round(w * scale);
          const dh = Math.round(h * scale);
          const cv = document.createElement('canvas');
          cv.width = side;
          cv.height = side;
          const cx = cv.getContext('2d');
          cx.drawImage(img, Math.round((side - dw) / 2), Math.round((side - dh) / 2), dw, dh);
          const frozen = cv.toDataURL('image/webp', 0.86);
          staticThumbCache.set(targetUrl, frozen);
          resolve(frozen);
        } catch (_) {
          // 외부 CORS 제한 시 정적 lh3 URL 또는 원본 정적 주소로 안전 폴백
          staticThumbCache.set(targetUrl, targetUrl);
          resolve(targetUrl);
        }
      };
      img.onerror = () => {
        resolve(targetUrl);
      };
      img.src = targetUrl;
    }).finally(() => {
      staticThumbInflight.delete(targetUrl);
    });

    staticThumbInflight.set(targetUrl, job);
    return job;
  }

  function renderStaticThumbHtml(url, alt = '') {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl) return '';
    if (isVideoMediaUrl(cleanUrl)) {
      return `<video src="${esc(cleanUrl)}#t=0.1" class="cover-media-el is-static-thumb" muted playsinline preload="metadata"></video>`;
    }
    const normUrl = toStaticDriveThumbUrl(cleanUrl);
    const cached = staticThumbCache.get(normUrl);
    if (cached) {
      return `<img src="${esc(cached)}" alt="${esc(alt)}" class="cover-media-el is-static-thumb" data-frozen="1">`;
    }
    return `<img src="${STATIC_BLANK_PIXEL}" data-static-src="${esc(normUrl)}" alt="${esc(alt)}" class="cover-media-el is-static-thumb">`;
  }

  function hydrateStaticThumbs(rootEl = document) {
    if (!rootEl) return;
    rootEl.querySelectorAll('video.is-static-thumb').forEach((v) => {
      try { v.pause(); v.removeAttribute('autoplay'); v.removeAttribute('loop'); } catch (_) {}
    });
    rootEl.querySelectorAll('img[data-static-src]').forEach((imgEl) => {
      const target = imgEl.getAttribute('data-static-src') || '';
      if (!target) return;
      imgEl.removeAttribute('data-static-src');
      freezeImageToFirstFrame(target).then((frozen) => {
        if (frozen && imgEl.isConnected) {
          imgEl.src = frozen;
          imgEl.setAttribute('data-frozen', '1');
        }
      });
    });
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

  const DEFAULT_PREFS = {
    shellMode: 'home',
    theme: 'kuromi', // kuromi | mymelody | cinnamoroll | keroppi
    colorMode: 'light', // light | dark
    crackChatUi: 'novel', // novel(소설형 UI 기본) | bubble(채팅형 말풍선 UI)
    paper: 'default', // default | cream | sepia | oled
    renderMode: 'auto', // auto | pure | novel
    userBubbleStyle: 'bubble', // bubble | novel
    italicNarration: false,
    fontFamily: 'sans', // sans | serif | pixel
    fontSize: 16,
    lineHeight: 1.65,
    dialogueHighlight: false,
    dialogueStrength: 26,
    enterToSend: true,
    sidebarCollapsed: false,
    winMaximized: false,
    showSituationImages: true,
    userNoteExpanded: true,
    roomFolders: [
      { id: 'fld_story', name: '서사' },
      { id: 'fld_fav', name: '애정작' },
      { id: 'fld_done', name: '완결' },
    ],
    userShortcuts: [],
    favoriteModels: [...(L.DEFAULT_FAVORITE_MODELS || [])],
    storySort: 'latest', // latest | recent_chat | title_asc | title_desc
    foldersCollapsed: false,
    lastActiveRoomId: '',

    activeModel: 'openrouter:anthropic/claude-opus-5.6',
    thinkLevel: 'off', // off | low | medium | high
    commonRules: { ...L.DEFAULT_COMMON_RULES_CFG },
    replyLengthMode: 'dearest_1500', // compact(~900) | mid_1200(~1300) | dearest_1500(~1750) | mid_long(~2200) | long(~2700)
    replyTargetChars: 1750,
    claudeCacheTtl: '5m', // 5m | 1h | auto | off
    openrouterZdr: false,
    contextMessages: 16,
    recentRawTurns: 6,
    maxTokens: 6144,
    temperature: 0.85,
    sendTemperature: true,
    extraModels: {},
    customEndpoints: [],

    bridgeTopNote: '',
    bridgeBottomForce: '',
    bridgePrefill: '',
    bridgeLeadOn: false,
    storyDefaultNotes: {},
    globalLorebook: [],

    rpAutoEnabled: true,
    rpAutoEveryTurns: 4,
    rpAutoMemoryEnabled: true,
    rpAutoObserveEnabled: true,
    rpAutoMemoryEveryTurns: 4,
    rpAutoObserveEveryTurns: 2,
    rpWebMemoryEveryTurns: 10,
    rpWebObserveEveryTurns: 5,
    rpEconomyDelta: false,
    rpStaleThreadsHint: false,
    rpAwayPeopleHint: false,
    rpProof: false, // 답변과 기억 맞춰 보기
    rpProofAuto: false,
    rpMomentNotes: false, // 작은 에피소드 기록
    rpMainBudgetChars: 50000, // 기본 5만자, 최대 100,000자(10만자) 완벽 지원
    rpSubBudgetChars: 50000,
    rpSubCarrierEnabled: true,
    rpRecallMode: 'local', // 분량이 넘칠 때 무엇을 먼저 보낼지: local | priority | semantic | both
    rpDeepRecall: false, // 뜻이 비슷한 장면까지 찾기
    rpMemorySelectionMode: 'all', // all (원본처럼 상한까지 전부 전달) | smart (관련 기억만 선별, 직접 고른 경우에만)
    rpMemoryTokenBudget: 1850,
    rpBudgetOverflowPolicy: 'compress_fit', // compress_fit(예산 내 의미 압축) | strict_priority(우선순위 순 원문 선별) | all(전체 기억 전달)
    rpInjectionPosition: 'hybrid_d', // hybrid_d(고정 기준+변동 장면 분리 혼합, 기본 최저 비용) | assistant_prev | system | user_tail
    rpCardKeepMode: 'pinned_first',
    rpSummarizerModel: 'auto_cheap',
    rpCoachEngine: 'auto_cheap',
    rpCopyMemoryOnBranch: true,
    rpEnPackEnabled: false, // 원본 기본값
    rpFallbackApiModel: 'openrouter:google/gemini-3.5-flash-lite',
    colabBridgeUrl: '',

    naiModel: 'nai-diffusion-4-5-full',
    naiOrientation: 'landscape',
    naiProxyUrl: '',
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

    storySelectMode: false,
    selectedStoryIds: new Set(),
    roomSelectMode: false,
    selectedRoomIds: new Set(),
    syncStatus: 'synced',

    activeRoomId: null,
    sideTab: 'episodes',
    activeFolderId: '',
    drawerOpen: false,
    drawerTab: 'menu',
    drawerSubView: '',
    roomMsgSearch: '',
    editingMsg: null,
    busyAbort: null,
    liveGenStatus: null,
    openComments: new Set(),

    builderDraft: null,
    builderTab: 'meta',
    builderStartIdx: 0,
    builderReturnTarget: null,
    builderShowAllMedia: false,
    _lastMediaUploadReport: null,
    _initialBuilderSnap: '',
    _lastBoundUid: '',
    _windowedRoomId: null,
    roomWinStart: 0,
    roomWinEnd: null,
    _histScrollLock: false,
    searchResultLimit: 60,
  };

  // ==================== 토스트 · 실시간 업로드 진행률 HUD & 4인 파스텔 테마 엔진 ====================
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

  let uploadHudTimer = 0;
  function hideUploadProgress() {
    clearTimeout(uploadHudTimer);
    const el = $('uploadProgressHud');
    if (el) {
      el.hidden = true;
      el.classList.remove('is-done', 'is-error');
    }
  }

  function showUploadProgress({ title = '파일 업로드 중…', current = 0, total = 0, detail = '' } = {}) {
    const el = $('uploadProgressHud');
    if (!el) return;
    clearTimeout(uploadHudTimer);
    el.classList.remove('is-done', 'is-error');
    const hasTotal = Number(total) > 0;
    const safeCur = Math.max(0, Math.min(hasTotal ? Number(total) : 0, Number(current) || 0));
    const pct = hasTotal ? Math.min(100, Math.round((safeCur / Number(total)) * 100)) : 0;
    const countTxt = hasTotal ? `${safeCur.toLocaleString()} / ${Number(total).toLocaleString()} (${pct}%)` : '처리 중…';
    el.innerHTML = `
      <div class="up-hud-top">
        <span class="up-hud-spin" aria-hidden="true"></span>
        <span class="up-hud-title">${esc(title)}</span>
        <span class="up-hud-pct">${esc(countTxt)}</span>
        <button type="button" class="up-hud-close" data-close-up-hud="1" title="닫기" aria-label="닫기">✕</button>
      </div>
      <div class="up-hud-bar">
        <div class="up-hud-fill ${hasTotal ? '' : 'is-indeterminate'}" style="width:${hasTotal ? pct : 42}%"></div>
      </div>
      ${detail ? `<div class="up-hud-sub">${esc(detail)}</div>` : ''}`;
    el.hidden = false;
    const closeBtn = el.querySelector('[data-close-up-hud]');
    if (closeBtn) closeBtn.onclick = hideUploadProgress;
  }

  function finishUploadProgress(title = '업로드 완료', detail = '', ms = 4600) {
    const el = $('uploadProgressHud');
    if (!el) return;
    clearTimeout(uploadHudTimer);
    el.classList.remove('is-error');
    el.classList.add('is-done');
    el.innerHTML = `
      <div class="up-hud-top">
        <span class="up-hud-mark" aria-hidden="true">✓</span>
        <span class="up-hud-title">${esc(title)}</span>
        <span class="up-hud-pct">완료</span>
        <button type="button" class="up-hud-close" data-close-up-hud="1" title="닫기" aria-label="닫기">✕</button>
      </div>
      <div class="up-hud-bar">
        <div class="up-hud-fill" style="width:100%"></div>
      </div>
      ${detail ? `<div class="up-hud-sub">${esc(detail)}</div>` : ''}`;
    el.hidden = false;
    const closeBtn = el.querySelector('[data-close-up-hud]');
    if (closeBtn) closeBtn.onclick = hideUploadProgress;
    if (ms > 0) uploadHudTimer = setTimeout(hideUploadProgress, ms);
  }

  function failUploadProgress(title = '업로드 실패', detail = '', ms = 6800) {
    const el = $('uploadProgressHud');
    if (!el) return;
    clearTimeout(uploadHudTimer);
    el.classList.remove('is-done');
    el.classList.add('is-error');
    el.innerHTML = `
      <div class="up-hud-top">
        <span class="up-hud-mark" aria-hidden="true">!</span>
        <span class="up-hud-title">${esc(title)}</span>
        <span class="up-hud-pct" style="color:var(--down,#d6456b)">확인 필요</span>
        <button type="button" class="up-hud-close" data-close-up-hud="1" title="닫기" aria-label="닫기">✕</button>
      </div>
      <div class="up-hud-bar">
        <div class="up-hud-fill" style="width:100%"></div>
      </div>
      ${detail ? `<div class="up-hud-sub">${esc(detail)}</div>` : ''}`;
    el.hidden = false;
    const closeBtn = el.querySelector('[data-close-up-hud]');
    if (closeBtn) closeBtn.onclick = hideUploadProgress;
    if (ms > 0) uploadHudTimer = setTimeout(hideUploadProgress, ms);
  }

  window.__dearestUploadHud = {
    show: showUploadProgress,
    finish: finishUploadProgress,
    fail: failUploadProgress,
    hide: hideUploadProgress,
  };

  // 저장소에서 다시 읽은 사본이 생성 중인 방 객체를 대체하면 받던 답변이 화면과 저장에서 분리된다.
  async function refreshRooms() {
    const rooms = await S.listRoomsForCurrentUser();
    const live = state.liveGenRoom;
    state.rooms = live ? rooms.map((r) => (r.id === live.id ? live : r)) : rooms;
  }

  // 다른 기기에서 온 대화를 지금 쓰는 기록에 넣는다. 진행 중인 작업이 들고 있는 방과 대화 객체는 바꾸지 않는다.
  window.addEventListener('dearest:room-arrived', (ev) => {
    const incoming = S.normalizeRoomGenerationState(ev.detail.room);
    if (state.busyAbort && (!state.liveGenRoom || state.liveGenRoom.id === incoming.id)) {
      ev.detail.applied = false;
      return;
    }
    const room = state.rooms.find((r) => r.id === incoming.id);
    if (room) {
      const mine = new Map((room.turns || []).map((t) => [t.id, t]));
      const turns = (incoming.turns || []).map((t) => {
        const own = t.id && mine.get(t.id);
        return own && JSON.stringify(own) === JSON.stringify(t) ? own : t;
      });
      Object.assign(room, incoming, { turns });
    }
    upsertRoomInState(room || incoming);
    renderSidebarAndCounts();
    if (state.nav === 'chats') renderChatRoomsView();
    else if (state.nav === 'chatroom' && state.activeRoomId === incoming.id) renderActiveChatRoom();
  });

  // 폰이 아직 올리는 중이었을 수 있으므로, 새 내용이 없으면 잠시 뒤 두 번 더 확인한다.
  let pullAgainTimer = 0;
  function pullFromOtherDevice(targetRoomId, later = [8000, 20000]) {
    clearTimeout(pullAgainTimer);
    S.pullLatestFromCloudDelta({ targetRoomId })
      .then(async (res) => {
        if (res?.changed) {
          if (!res.others || state.busyAbort) return;
          await reloadAllData();
          if (state.nav === 'stories') renderStoriesGrid();
          else if (state.nav === 'chats') renderChatRoomsView();
          else if (state.nav === 'chatroom') renderActiveChatRoom();
          return;
        }
        if (!res?.ok || !later.length) return;
        clearTimeout(pullAgainTimer);
        pullAgainTimer = setTimeout(() => {
          const still = state.nav === 'chatroom' ? state.activeRoomId || '' : '';
          if (document.visibilityState === 'hidden' || state.busyAbort || still !== targetRoomId) return;
          pullFromOtherDevice(targetRoomId, later.slice(1));
        }, later[0]);
      })
      .catch(() => {});
  }

  function upsertRoomInState(savedRoom) {
    if (!savedRoom?.id) return;
    const idx = state.rooms.findIndex((r) => r.id === savedRoom.id);
    if (idx >= 0) state.rooms[idx] = savedRoom;
    else state.rooms.unshift(savedRoom);
    state.rooms.sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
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

  function resolveEffectiveChatFontWeight(fontKey, weightPref = 'auto') {
    if (weightPref === '700' || weightPref === 700 || weightPref === 'bold') return '700';
    if (weightPref === '400' || weightPref === 400 || weightPref === 'regular') return '400';
    // 부크크명조(BookkMyungjo-Lt가 너무 가늘음)와 고운바탕은 기본 굵기를 실제 700 볼드 파일로 선명하게 적용
    return fontKey === 'bookk' || fontKey === 'serif' ? '700' : '400';
  }

  function applyVisualPrefs() {
    const root = document.documentElement;
    const p = state.prefs;
    if (p.theme === 'dark') {
      p.colorMode = 'dark';
      p.theme = THEME_META[p._prevPastelTheme] ? p._prevPastelTheme : (S.loadGDriveSession()?.theme || 'kuromi');
    }
    const activeTheme = THEME_META[p.theme] ? p.theme : 'kuromi';
    const activeColorMode = p.colorMode === 'dark' ? 'dark' : 'light';
    p.theme = activeTheme;
    p.colorMode = activeColorMode;
    p.shellMode = 'home';

    root.setAttribute('data-shell', 'home');
    root.setAttribute('data-theme', activeTheme);
    root.setAttribute('data-color-mode', activeColorMode);

    try {
      localStorage.setItem('dearest_color_mode_v1', activeColorMode);
      localStorage.setItem('dearest_shell_mode_v1', 'home');
      if (S.loadGDriveSession()?.userId && THEME_META[activeTheme]) {
        localStorage.setItem('dearest_bound_theme_v1', activeTheme);
      }
    } catch (_) {}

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
    root.setAttribute('data-crack-chat-ui', p.crackChatUi === 'bubble' ? 'bubble' : 'novel');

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
    root.style.setProperty('--chat-font-weight', resolveEffectiveChatFontWeight(p.fontFamily || 'sans', p.chatFontWeight));
    const rawStrength = Math.max(10, Math.min(55, Number(p.dialogueStrength) || 26));
    const isDarkHl = activeColorMode === 'dark';
    const hlOn = Boolean(p.dialogueHighlight);
    if (!hlOn) {
      root.style.setProperty('--dlg-hl', 'transparent');
      root.style.setProperty('--dlg-hl-ink', 'inherit');
      root.style.setProperty('--dlg-hl-line', 'transparent');
    } else if (isDarkHl) {
      // 다크 모드: 어떤 캐릭터 테마(쿠로미/마이멜로디/시나모롤/케로피)를 쓰든 100% 불투명 순백색(#ffffff) + 짙은 먹색(#141318) 글자로 최고 선명도 보장!
      root.style.setProperty('--dlg-hl', '#ffffff');
      root.style.setProperty('--dlg-hl-ink', '#141318');
      root.style.setProperty('--dlg-hl-line', '#ffffff');
    } else {
      const lightRgbMap = {
        kuromi: '218, 156, 252',
        mymelody: '255, 162, 204',
        cinnamoroll: '132, 204, 255',
        keroppi: '138, 234, 172',
      };
      const rgb = lightRgbMap[mk] || lightRgbMap.kuromi;
      const effAlpha = Math.min(0.56, Math.max(0.20, (rawStrength / 100) * 1.12));
      const lineAlpha = Math.min(0.82, effAlpha * 1.55);
      root.style.setProperty('--dlg-hl', `rgba(${rgb}, ${effAlpha.toFixed(2)})`);
      root.style.setProperty('--dlg-hl-ink', '#141318');
      root.style.setProperty('--dlg-hl-line', `rgba(${rgb}, ${lineAlpha.toFixed(2)})`);
    }

    const lightBgHexMap = {
      kuromi: '#f3ecff',
      mymelody: '#ffeef6',
      cinnamoroll: '#eef7ff',
      keroppi: '#eefbf2',
    };
    const darkBgHexMap = {
      kuromi: '#1c1b23',
      mymelody: '#1f1b1e',
      cinnamoroll: '#191d24',
      keroppi: '#191e1b',
    };
    const tcMeta = $('themeColorMeta');
    if (tcMeta) {
      tcMeta.setAttribute(
        'content',
        activeColorMode === 'dark' ? darkBgHexMap[activeTheme] || '#1c1b23' : lightBgHexMap[activeTheme] || '#f3ecff'
      );
    }

    const icoNight = $('icoTrayNight');
    const lblNight = $('lblTrayNight');
    if (icoNight) icoNight.textContent = activeColorMode === 'dark' ? '☀' : '☾';
    if (lblNight) lblNight.textContent = activeColorMode === 'dark' ? '라이트' : '다크';
  }

  function isCrackShell() {
    return false;
  }

  function applyChatViewMode() {
    const root = document.documentElement;
    root.setAttribute('data-crack-chat-ui', state.prefs.crackChatUi === 'bubble' ? 'bubble' : 'novel');
  }

  async function savePrefs() {
    applyVisualPrefs();
    const uidNow = S.currentUserId();
    await S.saveAppPrefs(state.prefs, { uid: uidNow });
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
    if (usage.isFree) return '0원';
    if (usage.costUnknown) return '단가 미확인';
    if (usage.costUsd == null || (!(Number(usage.costUsd) > 0) && !usage.exactCost)) return '단가 미확인';
    const rate = Number(state.prefs?.usdToKrw) > 500 ? Number(state.prefs.usdToKrw) : 1450;
    const krw = Number(usage.costUsd) * rate;
    if (krw < 1) return `₩${krw.toFixed(1)}`;
    return `₩${Math.round(krw).toLocaleString()}`;
  }

  // 크랙 페인터 <-> 디어리스트 챗 실시간 브릿지
  window.__dearestPainterBridge = {
    get state() {
      return state;
    },
    get room() {
      return getCurrentChatContext()?.room || null;
    },
    get story() {
      return getCurrentChatContext()?.story || null;
    },
    get persona() {
      return getCurrentChatContext()?.persona || null;
    },
    get secrets() {
      return state.secrets;
    },
    get prefs() {
      return state.prefs;
    },
    getRoom: () => getCurrentChatContext()?.room || null,
    getStory: () => getCurrentChatContext()?.story || null,
    getPersona: () => getCurrentChatContext()?.persona || null,
    onSecretsUpdated: (merged) => {
      if (merged && typeof merged === 'object') {
        state.secrets = merged;
        if (merged.naiProxyUrl !== undefined && state.prefs) {
          state.prefs.naiProxyUrl = merged.naiProxyUrl;
        }
      }
      refreshModelCapsule();
      if (state.drawerOpen) renderChatDrawer();
    },
    saveSecrets: (patch = {}) => {
      state.secrets = S.saveSecrets(patch);
      return state.secrets;
    },
    savePrefs: (patch = {}) => {
      Object.assign(state.prefs, patch);
      return savePrefs();
    },
  };

  // ==================== 데이터 로드 & 사이드바 렌더링 ====================
  window.DearestRphGuides.use(() => state.prefs);
  window.DearestRphSheets.use({ state, savePrefs: () => savePrefs(), openModal: (...a) => openModal(...a), closeModal: (...a) => closeModal(...a), toast: (...a) => toast(...a), esc, uid: S.uid });
  async function reloadAllData() {
    const uidNow = S.currentUserId();
    if (state._lastBoundUid && state._lastBoundUid !== uidNow) {
      FX.Painter?.resetAccountCache?.();
    }
    state._lastBoundUid = uidNow;
    const savedPrefs = await S.loadAppPrefs(uidNow);
    // 기본값 객체를 그대로 공유하면 한 계정의 변경이 기본값에 남으므로 복사해서 쓴다
    state.prefs = { ...structuredClone(DEFAULT_PREFS), ...(savedPrefs || {}) };

    // v5.2 장기기억 주기 OFF->ON 복구 & 원문 유지 턴 수 분리 마이그레이션
    let v52Migrated = false;
    if (Number(state.prefs.rpAutoEveryTurns) === 0) {
      state.prefs.rpAutoEnabled = false;
      state.prefs.rpAutoEveryTurns =
        Number(state.prefs._savedRpAutoEveryTurns) >= 2 ? Number(state.prefs._savedRpAutoEveryTurns) : 10;
      v52Migrated = true;
    } else {
      if (typeof state.prefs.rpAutoEnabled !== 'boolean') {
        state.prefs.rpAutoEnabled = true;
        v52Migrated = true;
      }
      state.prefs.rpAutoEveryTurns = Math.max(2, Number(state.prefs.rpAutoEveryTurns) || 10);
      state.prefs._savedRpAutoEveryTurns = state.prefs.rpAutoEveryTurns;
    }
    if (!Number(state.prefs.recentRawTurns) || Number(state.prefs.recentRawTurns) < 1) {
      const fromCtx = Math.round((Number(state.prefs.contextMessages) || 12) / 2);
      state.prefs.recentRawTurns = Math.max(2, Math.min(30, fromCtx || 6));
      v52Migrated = true;
    }

    // v4.1 자동 마이그레이션: 구형 기본 줄간격(1.78 -> 1.65), 대사 형광펜 OFF, 토큰 여유(8192), 구형 모델(Gemini 2.5 등) 완전 정리, 즐겨찾기 시드
    let prefsMigrated = window.DearestRphGuides.migrateTuning(state.prefs);
    if (window.DearestRphSheets.migrateSnippets(state.prefs)) prefsMigrated = true;
    if (!state.prefs._v41Migrated) {
      if (!savedPrefs || Number(state.prefs.lineHeight) === 1.78) state.prefs.lineHeight = 1.65;
      if (!savedPrefs) state.prefs.dialogueHighlight = false;
      if (!savedPrefs || Number(state.prefs.maxTokens) <= 4096) state.prefs.maxTokens = 6144;
      state.prefs._v41Migrated = true;
      prefsMigrated = true;
    }
    if (!state.prefs._v53HlAndRphMigrated) {
      if (!Number(state.prefs.dialogueStrength) || Number(state.prefs.dialogueStrength) <= 14) {
        state.prefs.dialogueStrength = 26;
      }
      if (!Number(state.prefs.rpAutoMemoryEveryTurns)) {
        const prevCustom = Number(state.prefs.rpAutoEveryTurns);
        state.prefs.rpAutoMemoryEveryTurns = prevCustom > 0 && prevCustom !== 10 ? prevCustom : 4;
      }
      if (!Number(state.prefs.rpAutoObserveEveryTurns)) {
        state.prefs.rpAutoObserveEveryTurns = 2;
      }
      if (state.prefs.rpAutoMemoryEnabled === undefined) state.prefs.rpAutoMemoryEnabled = true;
      if (state.prefs.rpAutoObserveEnabled === undefined) state.prefs.rpAutoObserveEnabled = true;
      state.prefs._v53HlAndRphMigrated = true;
      prefsMigrated = true;
    }
    // 예전 버전이 모두에게 켜 두었던 영문 압축을 원본 기본값(꺼짐)으로 한 번 되돌린다
    if (!state.prefs._v5511EnPackOff) {
      state.prefs.rpEnPackEnabled = false;
      state.prefs._v5511EnPackOff = true;
      prefsMigrated = true;
    }
    if (!state.prefs._v538UserNoteDefaultOn) {
      state.prefs.userNoteExpanded = true;
      state.prefs._v538UserNoteDefaultOn = true;
      prefsMigrated = true;
    }
    // v4.3 비용 절감 마이그레이션: 추론 기본 OFF 전환(숨은 추론 과금 제거), 보조 AI 저비용 분리, 스마트 규칙 중복 생략, 16메시지 윈도우
    if (!state.prefs._v43CostMigrated) {
      if (!savedPrefs || state.prefs.thinkLevel === 'medium') state.prefs.thinkLevel = 'off';
      if (!state.prefs.rpSummarizerModel || state.prefs.rpSummarizerModel === 'same') {
        state.prefs.rpSummarizerModel = 'auto_cheap';
      }
      if (!savedPrefs || Number(state.prefs.contextMessages) === 20) state.prefs.contextMessages = 16;
      state.prefs.commonRules = {
        ...L.DEFAULT_COMMON_RULES_CFG,
        ...(state.prefs.commonRules || {}),
      };
      state.prefs._v43CostMigrated = true;
      prefsMigrated = true;
    }
    // v4.4 원본 크랙 RP 도우미 기준 마이그레이션: 기억 자동 정리 기본값 10턴 & 메인 분량 상한 20,000자
    if (!state.prefs._v44RphMigrated) {
      if (!Number(state.prefs.rpAutoEveryTurns)) {
        state.prefs.rpAutoEveryTurns = 10;
      }
      if (!Number(state.prefs.rpMainBudgetChars)) {
        state.prefs.rpMainBudgetChars = 20000;
      }
      state.prefs._v44RphMigrated = true;
      prefsMigrated = true;
    }
    // v5.0 디자인 시스템 / OpenRouter 단일화 / 장기기억 최대 10만자 복원 마이그레이션
    if (!state.prefs._v50Migrated) {
      if (state.prefs.theme === 'dark' || state.prefs.chatViewMode === 'crack_dark') {
        state.prefs.colorMode = 'dark';
      }
      if (!THEME_META[state.prefs.theme]) {
        state.prefs.theme = THEME_META[state.prefs._prevPastelTheme] ? state.prefs._prevPastelTheme : 'kuromi';
      }
      state.prefs.shellMode = 'home';
      if (!Number(state.prefs.rpMainBudgetChars) || Number(state.prefs.rpMainBudgetChars) === 20000) {
        state.prefs.rpMainBudgetChars = 50000;
      }
      if (state.prefs.activeModel && !String(state.prefs.activeModel).startsWith('openrouter:')) {
        state.prefs.activeModel = L.normalizeToOpenRouterModel(state.prefs.activeModel);
      }
      delete state.prefs.proseStylePreset;
      state.prefs._v50Migrated = true;
      prefsMigrated = true;
    }
    // v5.3 OpenRouter 스티키 캐싱 정상화 & HypaV3 토큰 예산 기본값 마이그레이션
    if (!state.prefs._v53CacheMigrated) {
      // 이전 기본값 openrouterZdr:true가 provider.data_collection:'deny'로 공급자 노드를 파편화해 캐시 재사용을 방해하던 문제를 해제
      state.prefs.openrouterZdr = false;
      if (!Number(state.prefs.rpMemoryTokenBudget)) state.prefs.rpMemoryTokenBudget = 1850;
      if (state.prefs.rpSubCarrierEnabled === undefined) state.prefs.rpSubCarrierEnabled = true;
      state.prefs._v53CacheMigrated = true;
      prefsMigrated = true;
    }
    // v5.3이 묻지 않고 '골라 보내기'로 바꾼 설정을 원래대로 되돌린다. 버튼으로 직접 고른 기록(rpSendAllMemory=false)이 있으면 그대로 둔다
    if (!state.prefs._v55FullMemoryRestored) {
      if (state.prefs.rpSendAllMemory !== false) {
        state.prefs.rpMemorySelectionMode = 'all';
        state.prefs.rpSendAllMemory = true;
      }
      state.prefs._v55FullMemoryRestored = true;
      prefsMigrated = true;
    }
    L.fetchOpenRouterCatalog?.().catch(() => {});
    // 즐겨찾기는 사용자가 고른 그대로 둔다. 기본값은 저장된 설정이 전혀 없을 때만 쓰며, 빈 목록도 정상 값이다.
    // 예전 형식의 모델 주소만 새 형식으로 바꾼다.
    if (Array.isArray(state.prefs.favoriteModels)) {
      state.prefs.favoriteModels = [
        ...new Set(state.prefs.favoriteModels.filter(Boolean).map((v) => L.normalizeToOpenRouterModel(v))),
      ];
    }

    // 로그인 세션에 서버 귀속 캐릭터 테마가 있으면 자동 적용 (다크 모드 여부와 독립적으로 테마 캐릭터 유지!)
    const gdSess = S.loadGDriveSession();
    if (gdSess?.theme && THEME_META[gdSess.theme]) {
      state.prefs.theme = gdSess.theme;
    }

    state.secrets = S.loadSecrets();
    state.gdriveCfg = S.loadGDriveConfig();
    state.cloudCfg = S.loadCloudConfig();

    // 이미 입력된 API 키가 있는데 기본 모델의 키가 비어 있거나 구형 지원종료 모델이면 자동으로 최신 모델 선택
    autoPickAvailableModelIfNeeded();
    // 시작할 때의 보정은 사용자가 바꾼 것으로 기록하지 않는다. 그래야 다른 기기의 설정을 덮지 않는다.
    await S.saveAppPrefs(state.prefs, { uid: uidNow, system: true });

    applyVisualPrefs();

    state.stories = await S.listStoriesForCurrentUser();
    await refreshRooms();
    state.personas = await S.listPersonasForCurrentUser();

    // 기존 대화방 제목에 자동 부착되어 있던 ' · 시작설정' 및 '(분기 N턴~)' 문자열을 깔끔한 작품 제목으로 자동 정리 + 유저노트 반영 기본값 보장
    const needUserNoteFlagMigration = !state.prefs._v538RoomNoteFlagChecked;
    for (const rm of state.rooms) {
      const st = state.stories.find((s) => s.id === rm.storyId);
      const info = getCleanRoomTitleInfo(rm, st);
      let roomTouched = false;
      if (info.isBranched && !rm.branchedFromRoomId) {
        rm.branchedFromRoomId = 'legacy_branch';
      }
      if (rm.title && info.title && rm.title !== info.title) {
        rm.title = info.title;
        roomTouched = true;
      }
      if (needUserNoteFlagMigration && rm.rpFlags && rm.rpFlags.useUserNote === false && !rm._userNoteExplicitlyMuted) {
        rm.rpFlags.useUserNote = true;
        roomTouched = true;
      }
      if (roomTouched) {
        S.saveRoom(rm, { skipCloud: true }).catch(() => {});
      }
    }
    if (needUserNoteFlagMigration) {
      state.prefs._v538RoomNoteFlagChecked = true;
      await S.saveAppPrefs(state.prefs, { uid: uidNow, system: true });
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
    const hasColab = Boolean(L.getColabPipelineUrl?.(state.prefs));
    return hasBuiltin || hasCustom || hasColab;
  }

  function autoPickAvailableModelIfNeeded() {
    const rawCur = String(state.prefs.activeModel || '');
    const normCur = L.normalizeToOpenRouterModel(rawCur);
    if (normCur !== rawCur) {
      state.prefs.activeModel = normCur;
    }
    const curMid = normCur.split(':').slice(1).join(':');
    const isCurDeprecated = Boolean(curMid && L.isDeprecatedModelId?.(curMid));

    const sumModel = String(state.prefs.rpSummarizerModel || '');
    if (
      !sumModel ||
      (sumModel.includes(':') && L.isDeprecatedModelId?.(sumModel.split(':').slice(1).join(':')))
    ) {
      state.prefs.rpSummarizerModel = 'auto_cheap';
    }

    const allSelectable = L.listSelectableModels(state.prefs, state.secrets) || [];
    const curHit = allSelectable.find((m) => m.value === state.prefs.activeModel);
    if (curHit && curHit.hasKey && !isCurDeprecated) return;

    const favReady = allSelectable.find((m) => m.isFavorite && m.hasKey);
    if (favReady) {
      state.prefs.activeModel = favReady.value;
      return;
    }
    const anyReady = allSelectable.find((m) => m.hasKey);
    if (anyReady) {
      state.prefs.activeModel = anyReady.value;
      return;
    }
    if (isCurDeprecated || !state.prefs.activeModel) {
      state.prefs.activeModel = 'openrouter:anthropic/claude-opus-5.6';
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

  // ==================== 03. 최근 대화 및 보관함 내부 선택 모드 ====================
  function getVisibleRoomsForCurrentScope(applyChatSearch = false) {
    const q = applyChatSearch ? state.chatQuery.trim().toLowerCase() : '';
    return state.rooms.filter((r) => {
      if (state.activeFolderId && r.folderId !== state.activeFolderId) return false;
      if (!q) return true;
      const st = state.stories.find((s) => s.id === r.storyId);
      return `${r.title || ''} ${st?.title || ''} ${r.startSetName || ''}`.toLowerCase().includes(q);
    });
  }

  function setRoomSelectMode(nextOn) {
    if (nextOn && !state.rooms.length) {
      toast('선택할 대화 내역이 아직 없습니다.', 'warn');
      return;
    }
    state.roomSelectMode = Boolean(nextOn);
    if (!state.roomSelectMode) state.selectedRoomIds.clear();
    renderSidebarAndCounts();
    if (state.nav === 'chats') renderChatRoomsView();
  }

  function toggleRoomSelected(roomId) {
    if (!roomId) return;
    if (state.selectedRoomIds.has(roomId)) state.selectedRoomIds.delete(roomId);
    else state.selectedRoomIds.add(roomId);
    renderSidebarAndCounts();
    if (state.nav === 'chats') renderChatRoomsView();
  }

  function openBatchRoomFolderModal(targetRoomIds = null) {
    const ids = Array.isArray(targetRoomIds) && targetRoomIds.length ? targetRoomIds : [...state.selectedRoomIds];
    const pickedRooms = state.rooms.filter((r) => ids.includes(r.id));
    if (!pickedRooms.length) {
      toast('이동할 대화를 먼저 선택해 주세요.', 'warn');
      return;
    }
    const paintBatchFld = () => {
      const folders = Array.isArray(state.prefs.roomFolders) ? state.prefs.roomFolders : [];
      openModal(
        `
        <div class="modal-sheet narrow" style="max-width:400px">
          <div class="modal-header">
            <h2>보관함 일괄 이동 (${pickedRooms.length}개)</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:6px">
            <button type="button" class="nav-btn" data-batch-rmfld="">보관함 해제 (최근 대화만 유지)</button>
            ${folders
              .map(
                (f) =>
                  `<button type="button" class="nav-btn" data-batch-rmfld="${esc(f.id)}">${esc(f.name)}</button>`
              )
              .join('')}
          </div>
          <div class="modal-footer" style="justify-content:space-between">
            <button type="button" class="btn soft" id="btnBatchNewFldInModal">+ 새 보관함 만들기</button>
            <button type="button" class="btn" data-close-modal>취소</button>
          </div>
        </div>`,
        {
          key: 'batch-room-folder',
          onReturn: () => paintBatchFld(),
        }
      );

      document.querySelectorAll('[data-batch-rmfld]').forEach((b) => {
        b.onclick = async () => {
          const nextFid = b.dataset.batchRmfld || '';
          for (const rm of pickedRooms) {
            rm.folderId = nextFid;
            await S.saveRoom(rm);
          }
          const fldName = folders.find((f) => f.id === nextFid)?.name || '';
          closeModal();
          setRoomSelectMode(false);
          if (state.nav === 'chatroom') renderActiveChatRoom();
          toast(
            nextFid
              ? `대화 ${pickedRooms.length}개를 「${fldName}」 보관함으로 옮겼어요.`
              : `대화 ${pickedRooms.length}개의 보관함 지정을 해제했어요.`
          );
        };
      });
      $('btnBatchNewFldInModal')?.addEventListener('click', () => {
        window.__openCreateFolderModal?.();
      });
    };
    paintBatchFld();
  }

  async function confirmBatchDeleteSelectedRooms() {
    const ids = [...state.selectedRoomIds];
    const pickedRooms = state.rooms.filter((r) => ids.includes(r.id));
    if (!pickedRooms.length) {
      toast('삭제할 대화를 먼저 선택해 주세요.', 'warn');
      return;
    }
    if (!confirm(`선택한 대화 ${pickedRooms.length}개를 삭제할까요?\n삭제한 대화와 장기기억은 되돌릴 수 없습니다.`)) {
      return;
    }
    for (const rm of pickedRooms) {
      await S.deleteRoom(rm.id);
    }
    await refreshRooms();
    if (state.activeRoomId && ids.includes(state.activeRoomId)) {
      state.activeRoomId = null;
      if (state.nav === 'chatroom') switchNav('stories');
    }
    setRoomSelectMode(false);
    toast(`대화 ${pickedRooms.length}개를 삭제했어요.`);
  }

  function renderRoomSelectBarInto(barEl, visibleRooms, isWide = false) {
    if (!barEl) return;
    if (!state.roomSelectMode) {
      barEl.hidden = true;
      barEl.innerHTML = '';
      return;
    }
    // 삭제 등으로 사라진 ID 자동 정리
    const existingSet = new Set(state.rooms.map((r) => r.id));
    for (const id of [...state.selectedRoomIds]) {
      if (!existingSet.has(id)) state.selectedRoomIds.delete(id);
    }
    const selCnt = state.selectedRoomIds.size;
    const allPicked = visibleRooms.length > 0 && visibleRooms.every((r) => state.selectedRoomIds.has(r.id));

    barEl.hidden = false;
    barEl.innerHTML = `
      <div class="room-select-bar-top">
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="btn sm" data-rmsel-all="1">${
            allPicked ? '선택 해제' : `전체 선택 (${visibleRooms.length})`
          }</button>
          <span class="room-select-cnt">${selCnt}개 선택됨</span>
        </div>
        ${!isWide ? `<button type="button" class="btn sm" data-rmsel-cancel="1">취소</button>` : ''}
      </div>
      <div class="room-select-bar-acts">
        <button type="button" class="btn sm primary" data-rmsel-move="1" ${selCnt === 0 ? 'disabled' : ''} style="${
          !isWide ? 'flex:1' : ''
        }">보관함 이동</button>
        <button type="button" class="btn sm danger" data-rmsel-del="1" ${selCnt === 0 ? 'disabled' : ''} style="${
          !isWide ? 'flex:1' : ''
        }">삭제</button>
        ${isWide ? `<button type="button" class="btn sm" data-rmsel-cancel="1">취소</button>` : ''}
      </div>`;

    barEl.querySelector('[data-rmsel-all]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (allPicked) {
        visibleRooms.forEach((r) => state.selectedRoomIds.delete(r.id));
      } else {
        visibleRooms.forEach((r) => state.selectedRoomIds.add(r.id));
      }
      renderSidebarAndCounts();
      if (state.nav === 'chats') renderChatRoomsView();
    });
    barEl.querySelector('[data-rmsel-move]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openBatchRoomFolderModal();
    });
    barEl.querySelector('[data-rmsel-del]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      confirmBatchDeleteSelectedRooms();
    });
    barEl.querySelector('[data-rmsel-cancel]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      setRoomSelectMode(false);
    });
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
        if (state.syncStatus === 'syncing') {
          dot.className = 'dot warn';
          txt.textContent = '동기화 중…';
        } else if (state.syncStatus === 'offline' || state.syncStatus === 'pending') {
          dot.className = 'dot warn';
          txt.textContent = '연결 시 자동 동기화';
        } else {
          dot.className = 'dot ok';
          txt.textContent = `${meta.label} / 모든 기기 동기화됨`;
        }
      } else {
        dot.className = 'dot ok';
        txt.textContent = '내 기기 자동 저장 중';
      }
    }

    const hasKeyNow = hasAnyLlmKey();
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
    const crackFab = $('btnCrackCreateFolderFab');
    const inFolderDrill = Boolean(activeFldObj);
    const isCollapsed = Boolean(state.prefs.foldersCollapsed);

    // 홈피버전 / 크랙버전 모두 크랙과 동일한 보관함 + 최근 대화 UX 적용
    if (folderWrap) folderWrap.hidden = inFolderDrill;
    if (crackFab) crackFab.hidden = inFolderDrill || !inCrack;
    if (episodesWrap) {
      episodesWrap.hidden = false;
      episodesWrap.classList.toggle('is-folder-drill', inFolderDrill);
    }

    const toggleBtn = $('btnToggleFoldersCollapse');
    const chevEl = $('icoFoldersChev');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    if (chevEl) chevEl.classList.toggle('is-collapsed', isCollapsed);
    if (folderListEl) folderListEl.hidden = isCollapsed;

    if (folderListEl && !inFolderDrill && !isCollapsed) {
      if (!folders.length) {
        folderListEl.innerHTML = `<div class="sub small" style="padding:8px 6px;text-align:center">우측 + 버튼으로 보관함을 만들 수 있습니다.</div>`;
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
                        ? `<span>${renderStaticThumbHtml(covers[idx])}</span>`
                        : `<span style="background:var(--fill)"></span>`
                    )
                    .join('')}</div>`
                : covers.length === 1
                ? `<div class="folder-collage" style="display:block"><span style="display:block;width:100%;height:100%">${renderStaticThumbHtml(
                    covers[0]
                  )}</span></div>`
                : `<div class="folder-collage single-ico">${UI_ICONS.folder}</div>`;
            return `
              <div class="folder-row ${state.activeFolderId === fld.id ? 'on' : ''}" data-pick-folder="${esc(fld.id)}">
                ${collageHtml}
                <div class="folder-meta">
                  <div class="folder-name">${esc(fld.name)}</div>
                  <div class="cr-folder-cnt-pill">${UI_ICONS.chat}<span>${inFld.length}개</span></div>
                </div>
                <button type="button" class="room-more-btn" data-folder-menu="${esc(fld.id)}" title="보관함 메뉴" aria-label="보관함 메뉴">${UI_ICONS.moreVert}</button>
              </div>`;
          })
          .join('');
        hydrateStaticThumbs(folderListEl);
      }
    }

    const filteredSideRooms = activeFldObj
      ? state.rooms.filter((r) => r.folderId === activeFldObj.id)
      : state.rooms;

    const epHeadRow = $('sideRecentHeadRow') || episodesWrap?.querySelector('.side-sec-head');
    const lblEl = $('sideChatListLabel');
    const sideSelTrig = $('btnToggleSideRoomSelect');
    if (sideSelTrig) {
      sideSelTrig.hidden = filteredSideRooms.length === 0 && !state.roomSelectMode;
      sideSelTrig.classList.toggle('on', state.roomSelectMode);
      sideSelTrig.textContent = state.roomSelectMode ? '취소' : '선택';
    }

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
          ${
            filteredSideRooms.length > 0 || state.roomSelectMode
              ? `<button type="button" class="side-select-trigger ${state.roomSelectMode ? 'on' : ''}" data-drill-room-select="1">${
                  state.roomSelectMode ? '취소' : '선택'
                }</button>`
              : ''
          }
          <button type="button" class="room-more-btn" style="opacity:1" data-folder-menu="${esc(activeFldObj.id)}" title="보관함 메뉴" aria-label="보관함 메뉴">${UI_ICONS.more}</button>`;
      }
    } else {
      if (drillHdrEl) drillHdrEl.hidden = true;
      if (epHeadRow) epHeadRow.hidden = false;
      if (lblEl) lblEl.textContent = '최근 대화';
    }

    const visibleSideSlice = filteredSideRooms.slice(0, 80);
    renderRoomSelectBarInto($('sideRoomSelectBar'), visibleSideSlice, false);

    const listEl = $('sideRoomList');
    if (listEl) {
      if (!filteredSideRooms.length) {
        listEl.innerHTML = `<div class="sub small" style="padding:16px 10px;text-align:center;line-height:1.5">${
          activeFldObj ? '보관함에 담긴 대화가 없습니다.' : '진행 중인 대화가 없습니다.'
        }</div>`;
      } else {
        listEl.innerHTML = visibleSideSlice
          .map((r) => {
            const st = state.stories.find((s) => s.id === r.storyId);
            const { title: rawTitle, isBranched } = getCleanRoomTitleInfo(r, st);
            const snippet = extractLatestRoomSnippet(r);
            const coverUrl = resolveStoryCoverUrl(st);
            const bg = coverUrl ? '' : `background:${pickCoverGradient(rawTitle)}`;
            const thumbInner = coverUrl
              ? renderStaticThumbHtml(coverUrl, rawTitle)
              : esc((rawTitle[0] || 'D').toUpperCase());
            const isSel = state.roomSelectMode && state.selectedRoomIds.has(r.id);
            const isCurRoom = !state.roomSelectMode && state.activeRoomId === r.id && state.nav === 'chatroom';
            return `
              <div class="room-item ${isCurRoom ? 'on' : ''} ${state.roomSelectMode ? 'is-selectable' : ''} ${
              isSel ? 'is-selected' : ''
            }" data-open-room="${esc(r.id)}" draggable="${state.roomSelectMode ? 'false' : 'true'}" data-drag-room="${esc(
              r.id
            )}" title="${state.roomSelectMode ? '클릭하여 선택 / 해제' : '클릭해 열기 / 보관함으로 끌어다 이동'}">
                ${
                  state.roomSelectMode
                    ? `<span class="room-select-check" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg></span>`
                    : ''
                }
                <div class="room-thumb" style="${bg}">${thumbInner}</div>
                <div class="room-info">
                  <div class="room-title">
                    <span class="cr-room-title-txt">${esc(rawTitle)}</span>
                    ${isBranched ? `<span class="cr-branch-ico" title="분기 대화">${UI_ICONS.branch}</span>` : ''}
                  </div>
                  <div class="room-sub">${esc(snippet)}</div>
                </div>
                ${
                  !state.roomSelectMode
                    ? `<button type="button" class="room-more-btn" data-room-menu="${esc(r.id)}" title="대화방 메뉴" aria-label="대화방 메뉴">${UI_ICONS.moreVert}</button>`
                    : ''
                }
              </div>`;
          })
          .join('');
        hydrateStaticThumbs(listEl);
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
    if (nav !== 'chatroom') {
      FX.SelectiveCapture?.stop?.();
    }
    // 다른 화면에서 대화방으로 들어오면 항상 마지막 대화부터 보여준다
    if (nav === 'chatroom' && state.nav !== 'chatroom') {
      state._navBeforeChat = state.nav === 'chats' ? 'chats' : 'stories';
      state._enteringRoom = true;
      state.chatStick = true;
      state.roomWinStart = null;
      state.roomWinEnd = null;
    }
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

    if (nav !== 'stories' && state.storySelectMode) {
      state.storySelectMode = false;
      state.selectedStoryIds.clear();
    }

    if (nav !== 'chatroom') {
      syncAmbient();
    } else if (state.activeRoomId) {
      if (state.activeRoomId !== '__tut_preview__') {
        if (state.prefs.lastActiveRoomId !== state.activeRoomId) {
          state.prefs.lastActiveRoomId = state.activeRoomId;
          S.saveAppPrefs(state.prefs).catch(() => {});
          if (S.isGDriveConfigured()) S.pushPrefsToGDrive(state.prefs).catch(() => {});
        }
        // 다른 기기(PC <-> 모바일)에서 진행한 최신 대화/기억이 있으면 입장 시 즉시 증분 동기화
        if (S.isGDriveConfigured() && !state.busyAbort) {
          const enteringRoomId = state.activeRoomId;
          pullFromOtherDevice(enteringRoomId);
        }
      }
    }

    if (nav === 'stories') renderStoriesGrid();
    else if (nav === 'chats') renderChatRoomsView();
    else if (nav === 'builder') renderBuilderView();
    else if (nav === 'personas') renderPersonasView();
    else if (nav === 'chatroom') renderActiveChatRoom();

    renderSidebarAndCounts();
  }

  // ==================== 1. 스토리 홈 & '스토리 정보' 모달 (나만 보기 / 우리 모두 공유 / 특정 멤버에게만 공유 통일) ====================
  function getOtherPersonChipTargets(extraSavedIds = []) {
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

    // 멤버 목록이 아직 동기화되기 전이더라도 기존 저장된 공유 대상(allowedUsers)이 유실되지 않도록 보존 노출
    for (const rawId of Array.isArray(extraSavedIds) ? extraSavedIds : []) {
      const cleanId = S.normalizeUserId(String(rawId || '').replace(/^gd:/i, ''));
      if (!cleanId || cleanId === myBareUid || seen.has(cleanId)) continue;
      seen.add(cleanId);
      targets.push({
        key: cleanId,
        matchTokens: [cleanId],
        label: cleanId,
        subLabel: `@${cleanId}`,
        theme: 'mymelody',
        registered: false,
      });
    }
    return targets;
  }

  const VISIBILITY_SCOPE_OPTIONS = [
    ['private', '나만 보기'],
    ['public', '우리 모두 공유'],
    ['partial', '특정 멤버에게만 공유'],
  ];

  function getStoryVisibilityChipSpec(s) {
    const v = S.normalizeStoryVisibilityRecord(s);
    if (v.visibilityScope === 'public') {
      return { scope: 'public', label: '우리 모두 공유', cls: 'vis-public' };
    }
    if (v.visibilityScope === 'partial' || (v.visibility === 'custom' && v.allowedUsers.length > 0)) {
      return { scope: 'partial', label: '특정 멤버에게만 공유', cls: 'vis-partial' };
    }
    return { scope: 'private', label: '나만 보기', cls: 'vis-private' };
  }

  function storyVisibilityBadgeLabel(s) {
    return getStoryVisibilityChipSpec(s).label;
  }

  function applyVisibilityScopeToStoryObject(targetObj, nextScope, personTargets = null) {
    const myBareUid = S.normalizeUserId(S.loadGDriveSession()?.userId || '');
    const resolvedTargets = personTargets || getOtherPersonChipTargets(targetObj?.allowedUsers || []);
    const allKeys = resolvedTargets.map((t) => t.key);
    if (nextScope === 'public') {
      targetObj.visibilityScope = 'public';
      targetObj.allowedUsers = allKeys;
      targetObj.visibility = allKeys.length ? 'custom' : 'all';
      targetObj.isShared = true;
      return;
    }
    if (nextScope === 'partial') {
      const curAllow = Array.isArray(targetObj.allowedUsers)
        ? Array.from(
            new Set(
              targetObj.allowedUsers
                .map((k) => S.normalizeUserId(String(k || '').replace(/^gd:/i, '')))
                .filter((k) => k && k !== myBareUid)
            )
          )
        : [];
      targetObj.visibilityScope = 'partial';
      targetObj.allowedUsers = curAllow;
      targetObj.visibility = curAllow.length ? 'custom' : 'private';
      targetObj.isShared = curAllow.length > 0;
      return;
    }
    targetObj.visibilityScope = 'private';
    targetObj.allowedUsers = [];
    targetObj.visibility = 'private';
    targetObj.isShared = false;
  }

  function openSingleStoryVisModal(storyId, onSaved = null) {
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    let uiScope = getStoryVisibilityChipSpec(story).scope;

    const paintVis = () => {
      const cur = S.normalizeStoryVisibilityRecord(story);
      const personTargets = getOtherPersonChipTargets(cur.allowedUsers);
      const pickedSet = new Set(cur.allowedUsers);
      const allMembersPicked = personTargets.length > 0 && personTargets.every((t) => pickedSet.has(t.key));
      const scopeDesc =
        uiScope === 'public'
          ? '가입된 모든 멤버의 서재에 이 작품이 공유됩니다.'
          : uiScope === 'partial'
          ? !personTargets.length
            ? '아직 가입한 다른 멤버가 없습니다. 현재는 나에게만 보이며, 멤버가 추가되면 아래에서 복수 선택할 수 있습니다.'
            : pickedSet.size === 0
            ? '공유할 멤버를 1명 이상 선택해 주세요. 아무도 선택하지 않으면 나에게만 보입니다.'
            : `선택한 멤버 ${pickedSet.size}명(${personTargets
                .filter((t) => pickedSet.has(t.key))
                .map((t) => t.label)
                .join(', ')})에게만 공유됩니다.`
          : '나만 볼 수 있으며 다른 멤버의 서재에는 보이지 않습니다.';

      openModal(
        `
        <div class="modal-sheet narrow" style="max-width:460px">
          <div class="modal-header">
            <h2>공개 범위 설정</h2>
            <button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button>
          </div>
          <div class="modal-content" style="gap:12px">
            <div style="font-weight:700;font-size:14px">${esc(story.title || '제목 없음')}</div>

            <div class="vis-chip-bar">
              ${VISIBILITY_SCOPE_OPTIONS.map(
                ([scKey, scLbl]) => `
                <button type="button" class="vis-chip ${uiScope === scKey ? 'on' : ''}" data-qvis-scope="${scKey}">
                  <span>${uiScope === scKey ? '✓ ' : ''}${scLbl}</span>
                </button>`
              ).join('')}
            </div>

            <div class="sub small" style="line-height:1.5">${esc(scopeDesc)}</div>

            ${
              uiScope === 'partial'
                ? `<div style="display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px solid var(--border-subtle)">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                      <span class="small sub" style="font-weight:700">공유 멤버 선택 (${pickedSet.size}/${personTargets.length})</span>
                      <div style="display:flex;gap:6px">
                        ${
                          personTargets.length > 0
                            ? `<button type="button" class="tbtn small" id="btnSingleVisToggleAll">${
                                allMembersPicked ? '전체 해제' : '전체 선택'
                              }</button>`
                            : ''
                        }
                        ${
                          S.isGDriveConfigured()
                            ? `<button type="button" class="tbtn small" id="btnSingleVisRefreshMembers">멤버 새로고침</button>`
                            : ''
                        }
                      </div>
                    </div>
                    ${
                      personTargets.length
                        ? `<div class="vis-chip-bar">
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
                        : ''
                    }
                  </div>`
                : ''
            }
          </div>
          <div class="modal-footer">
            <button type="button" class="btn primary" style="width:100%" data-close-modal>확인</button>
          </div>
        </div>`,
        { key: 'single-story-vis' }
      );

      const persistStoryVis = async () => {
        await S.saveStory(story);
        state.stories = await S.listStoriesForCurrentUser();
        renderStoriesGrid();
        onSaved?.();
        paintVis();
      };

      document.querySelectorAll('[data-qvis-scope]').forEach((btn) => {
        btn.onclick = async () => {
          const prevScope = cur.visibilityScope;
          uiScope = btn.dataset.qvisScope;
          if (uiScope === 'partial' && prevScope === 'public') {
            story.allowedUsers = [];
          }
          applyVisibilityScopeToStoryObject(story, uiScope, personTargets);
          await persistStoryVis();
        };
      });

      document.querySelectorAll('[data-qvis-uid]').forEach((btn) => {
        btn.onclick = async () => {
          const uid = btn.dataset.qvisUid;
          if (pickedSet.has(uid)) pickedSet.delete(uid);
          else pickedSet.add(uid);
          const nextAllow = [...pickedSet];
          story.visibilityScope = 'partial';
          story.allowedUsers = nextAllow;
          story.visibility = nextAllow.length ? 'custom' : 'private';
          story.isShared = nextAllow.length > 0;
          uiScope = 'partial';
          await persistStoryVis();
        };
      });

      $('btnSingleVisToggleAll')?.addEventListener('click', async () => {
        const nextAllow = allMembersPicked ? [] : personTargets.map((t) => t.key);
        story.visibilityScope = 'partial';
        story.allowedUsers = nextAllow;
        story.visibility = nextAllow.length ? 'custom' : 'private';
        story.isShared = nextAllow.length > 0;
        uiScope = 'partial';
        await persistStoryVis();
      });

      $('btnSingleVisRefreshMembers')?.addEventListener('click', async () => {
        try {
          await S.pingGDrive();
          paintVis();
          toast('최신 멤버 목록을 불러왔습니다.');
        } catch (err) {
          toast(err.message || '멤버 조회 실패', 'err');
        }
      });
    };
    paintVis();
  }

  async function duplicateStoryRecord(story) {
    if (!story) return null;
    const cloned = JSON.parse(JSON.stringify(story));
    cloned.id = S.uid('story');
    cloned.title = `${story.title || '스토리'} (사본)`;
    cloned.ownerId = S.currentUserId();
    cloned.visibility = 'private';
    cloned.visibilityScope = 'private';
    cloned.allowedUsers = [];
    cloned.isShared = false;
    delete cloned._driveFileId;
    delete cloned._driveIsShared;
    const saved = await S.saveStory(cloned);
    state.stories = await S.listStoriesForCurrentUser();
    renderStoriesGrid();
    renderSidebarAndCounts();
    toast(`「${saved.title}」 사본을 내 서재(나만 보기)로 복제했어요.`);
    return saved;
  }

  function exportSingleStoryJson(story) {
    if (!story) return;
    const safeTitle = String(story.title || '스토리').replace(/[\\/:*?"<>|]/g, '_').slice(0, 48) || '스토리';
    downloadBlobFile(JSON.stringify(story, null, 2), `${safeTitle}_작품설정.json`, 'application/json;charset=utf-8');
    toast('작품 설정 JSON 파일을 저장했어요.');
  }

  function openStoryOverflowMenu(anchorEl, storyId, { fromDetailModal = false, returnDetailState = null } = {}) {
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    const uidNow = S.currentUserId();
    const isMine = !story.ownerId || story.ownerId === 'local' || story.ownerId === uidNow;
    const ownerTag = story.ownerId && story.ownerId !== 'local' ? String(story.ownerId).replace(/^gd:/i, '@') : '';

    if (!isMine) {
      const start0 = (story.startingSets || [])[returnDetailState?.selIdx || 0] || (story.startingSets || [])[0] || null;
      openPopoverNear(
        anchorEl,
        `<div style="display:flex;flex-direction:column;gap:2px">
           ${
             ownerTag
               ? `<div class="sub small" style="padding:4px 8px 6px;border-bottom:1px solid var(--border-subtle)">공유 작품 (${esc(
                   ownerTag
                 )} · 읽기 전용)</div>`
               : ''
           }
           <button type="button" class="nav-btn" id="popStorySharedStart">새 대화 시작하기</button>
         </div>`,
        { compact: true, widthHint: 192 }
      );
      $('popStorySharedStart').onclick = async () => {
        closePopover();
        if (fromDetailModal) closeModal({ all: true });
        const defNote = String(state.prefs.storyDefaultNotes?.[story.id] || '').trim();
        await startNewChatRoom(
          story,
          returnDetailState?.selIdx || 0,
          returnDetailState?.selPersonaId || '',
          defNote
        );
      };
      return;
    }

    openPopoverNear(
      anchorEl,
      `<div style="display:flex;flex-direction:column;gap:2px">
         <button type="button" class="nav-btn" id="popStoryEdit">스토리 수정</button>
         <button type="button" class="nav-btn" id="popStoryVis">공개 범위 설정</button>
         <button type="button" class="nav-btn" id="popStoryClone">사본으로 복제</button>
         <button type="button" class="nav-btn" id="popStoryExport">작품 파일 백업 (.json)</button>
         <div style="border-top:1px solid var(--border-subtle);margin-top:3px;padding-top:3px">
           <button type="button" class="nav-btn" style="color:var(--down)" id="popStoryDelete">스토리 삭제</button>
         </div>
       </div>`,
      { compact: true, widthHint: 192 }
    );
    $('popStoryEdit').onclick = () => {
      closePopover();
      const prevNav = state.nav;
      if (fromDetailModal) closeModal({ all: true });
      openBuilderForEdit(story.id, {
        nav: prevNav,
        storyId: story.id,
        reopenDetail: fromDetailModal,
        detailState: returnDetailState,
      });
    };
    $('popStoryVis').onclick = () => {
      closePopover();
      openSingleStoryVisModal(story.id);
    };
    $('popStoryClone').onclick = async () => {
      closePopover();
      await duplicateStoryRecord(story);
    };
    $('popStoryExport').onclick = () => {
      closePopover();
      exportSingleStoryJson(story);
    };
    $('popStoryDelete').onclick = async () => {
      closePopover();
      await confirmAndDeleteStory(story.id, { closeActiveModal: fromDetailModal });
    };
  }

  // 홈/서재 다중 선택 기반 작품 공개 범위 일괄 변경 (§9)
  function getEditableStoriesInCurrentFilter() {
    const uidNow = S.currentUserId();
    const q = state.storyQuery.trim().toLowerCase();
    return state.stories.filter((s) => {
      const isMine = !s.ownerId || s.ownerId === 'local' || s.ownerId === uidNow;
      if (!isMine) return false;
      if (!q) return true;
      return `${s.title || ''} ${s.summary || ''}`.toLowerCase().includes(q);
    });
  }

  function syncStorySelectToolbar() {
    const bar = $('storyBatchBar');
    const toggleBtn = $('btnToggleStorySelectMode');
    if (toggleBtn) {
      toggleBtn.classList.toggle('primary', state.storySelectMode);
      toggleBtn.classList.toggle('soft', !state.storySelectMode);
      toggleBtn.innerHTML = `<span>${state.storySelectMode ? '선택 종료' : '선택'}</span>`;
    }
    if (!bar) return;
    bar.hidden = !state.storySelectMode;
    if (!state.storySelectMode) return;

    const editable = getEditableStoriesInCurrentFilter();
    const cnt = state.selectedStoryIds.size;
    if ($('lblSelectedStoryCnt')) $('lblSelectedStoryCnt').textContent = String(cnt);
    const batchBtn = $('btnBatchStoryVis');
    if (batchBtn) batchBtn.disabled = cnt === 0;
    const allBtn = $('btnStorySelectAllToggle');
    if (allBtn) {
      const allSelected = editable.length > 0 && editable.every((s) => state.selectedStoryIds.has(s.id));
      allBtn.textContent = allSelected ? '선택 해제' : `전체 선택 (${editable.length})`;
    }
  }

  function setStorySelectMode(nextOn) {
    const uidNow = S.currentUserId();
    const myCount = state.stories.filter((s) => !s.ownerId || s.ownerId === 'local' || s.ownerId === uidNow).length;
    if (nextOn && myCount === 0) {
      toast('내가 등록한 작품이 있을 때 공개 범위를 선택 변경할 수 있습니다.', 'warn');
      return;
    }
    state.storySelectMode = Boolean(nextOn);
    if (!state.storySelectMode) state.selectedStoryIds.clear();
    renderStoriesGrid();
  }

  function openBatchSelectedVisibilityModal(targetIds = null) {
    const effectiveIds =
      Array.isArray(targetIds) && targetIds.length ? targetIds : [...state.selectedStoryIds];
    const uidNow = S.currentUserId();
    const selectedStories = state.stories.filter(
      (s) => effectiveIds.includes(s.id) && (!s.ownerId || s.ownerId === 'local' || s.ownerId === uidNow)
    );
    if (!selectedStories.length) {
      toast('변경할 작품을 먼저 하나 이상 선택해 주세요.', 'warn');
      return;
    }

    const firstSpec = getStoryVisibilityChipSpec(selectedStories[0]);
    let pickedScope = firstSpec.scope;
    const initialMemberUnion = new Set();
    const distinctSigs = new Set();
    for (const st of selectedStories) {
      const v = S.normalizeStoryVisibilityRecord(st);
      v.allowedUsers.forEach((u) => initialMemberUnion.add(u));
      distinctSigs.add(`${v.visibilityScope}:${[...v.allowedUsers].sort().join(',')}`);
    }
    const hasMixedExisting = distinctSigs.size > 1;
    let pickedMembers = new Set(initialMemberUnion);

    const paintBatchModal = () => {
      const personTargets = getOtherPersonChipTargets([...pickedMembers]);
      const allBatchMembersPicked = personTargets.length > 0 && personTargets.every((t) => pickedMembers.has(t.key));
      const scopeDesc =
        pickedScope === 'public'
          ? '가입된 모든 멤버의 서재에 선택한 작품이 공유됩니다.'
          : pickedScope === 'partial'
          ? !personTargets.length
            ? '아직 가입한 다른 멤버가 없습니다. 멤버가 가입한 뒤 개별 권한을 지정할 수 있습니다.'
            : pickedMembers.size === 0
            ? '공유할 멤버를 1명 이상 선택해 주세요. 아무도 선택하지 않으면 나만 보기로 유지됩니다.'
            : `선택한 멤버 ${pickedMembers.size}명에게만 선택한 작품이 공유됩니다.`
          : '나만 볼 수 있으며 다른 멤버의 서재에는 노출되지 않습니다.';

      const previewNames = selectedStories
        .slice(0, 4)
        .map((s) => `「${s.title || '제목 없음'}」`)
        .join(', ');
      const extraCnt = Math.max(0, selectedStories.length - 4);

      openModal(
        `
        <div class="modal-sheet" style="max-width:520px">
          <div class="modal-header">
            <h2>선택한 작품 공개 범위 변경 (${selectedStories.length}개)</h2>
            <button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button>
          </div>
          <div class="modal-content" style="gap:14px">
            <div class="sub-card" style="padding:10px 12px;gap:4px">
              <div style="font-size:12px;font-weight:700;color:var(--label-2)">적용 대상 (${selectedStories.length}편)</div>
              <div style="font-size:13px;line-height:1.45">${esc(previewNames)}${extraCnt > 0 ? ` 외 ${extraCnt}편` : ''}</div>
            </div>

            ${
              hasMixedExisting || selectedStories.length > 1
                ? `<div class="sub-card" style="padding:10px 12px;background:var(--soft-flat);border-color:var(--soft-border);gap:3px">
                     <strong style="font-size:12.5px;color:var(--soft-ink)">기존 공개 권한 덮어쓰기 안내</strong>
                     <div class="small" style="color:var(--soft-ink);line-height:1.48">
                       ${
                         hasMixedExisting
                           ? '선택한 작품들의 현재 공개 범위가 서로 다릅니다. 변경을 적용하면 선택한 모든 작품의 기존 권한이 아래에서 고른 새 설정으로 일괄 덮어써집니다.'
                           : '변경을 적용하면 선택한 작품들의 공개 권한이 아래 설정으로 일괄 변경됩니다.'
                       }
                     </div>
                   </div>`
                : ''
            }

            <div class="field-block" style="gap:8px">
              <span class="small sub" style="font-weight:700">변경할 공개 범위</span>
              <div class="vis-chip-bar">
                ${VISIBILITY_SCOPE_OPTIONS.map(
                  ([scKey, scLbl]) => `
                  <button type="button" class="vis-chip ${pickedScope === scKey ? 'on' : ''}" data-bvis-pick-scope="${scKey}">
                    <span>${pickedScope === scKey ? '✓ ' : ''}${scLbl}</span>
                  </button>`
                ).join('')}
              </div>
              <div class="sub small" style="line-height:1.5">${esc(scopeDesc)}</div>
            </div>

            ${
              pickedScope === 'partial'
                ? `<div class="field-block" style="gap:8px;padding-top:6px;border-top:1px solid var(--border-subtle)">
                     <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                       <span class="small sub" style="font-weight:700">공유 멤버 선택 (${pickedMembers.size}/${personTargets.length})</span>
                       <div style="display:flex;gap:6px">
                         ${
                           personTargets.length > 0
                             ? `<button type="button" class="tbtn small" id="btnBatchToggleAllMembers">${
                                 allBatchMembersPicked ? '전체 해제' : '전체 선택'
                               }</button>`
                             : ''
                         }
                         ${
                           S.isGDriveConfigured()
                             ? `<button type="button" class="tbtn small" id="btnBatchRefreshMembers">멤버 새로고침</button>`
                             : ''
                         }
                       </div>
                     </div>
                     ${
                       personTargets.length
                         ? `<div class="vis-chip-bar">
                              ${personTargets
                                .map((t) => {
                                  const on = pickedMembers.has(t.key);
                                  return `<button type="button" class="vis-chip ${on ? 'on' : ''}" data-bvis-member="${esc(t.key)}">
                                    <img src="./icons/theme/${t.theme}_01.png" alt="">
                                    <span>${on ? '✓ ' : ''}${esc(t.label)} (${esc(t.subLabel)})</span>
                                  </button>`;
                                })
                                .join('')}
                            </div>`
                         : `<div class="sub small">가입된 다른 멤버 계정이 아직 없습니다.</div>`
                     }
                   </div>`
                : ''
            }
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" data-close-modal>취소</button>
            <button type="button" class="btn primary" id="btnConfirmBatchVisApply">${UI_ICONS.check}<span>${selectedStories.length}개 작품에 변경 적용</span></button>
          </div>
        </div>`,
        { key: 'batch-story-vis' }
      );

      document.querySelectorAll('[data-bvis-pick-scope]').forEach((b) => {
        b.onclick = () => {
          pickedScope = b.dataset.bvisPickScope;
          paintBatchModal();
        };
      });
      document.querySelectorAll('[data-bvis-member]').forEach((b) => {
        b.onclick = () => {
          const k = b.dataset.bvisMember;
          if (pickedMembers.has(k)) pickedMembers.delete(k);
          else pickedMembers.add(k);
          paintBatchModal();
        };
      });
      $('btnBatchToggleAllMembers')?.addEventListener('click', () => {
        if (allBatchMembersPicked) pickedMembers.clear();
        else personTargets.forEach((t) => pickedMembers.add(t.key));
        paintBatchModal();
      });
      $('btnBatchRefreshMembers')?.addEventListener('click', async () => {
        try {
          await S.pingGDrive();
          paintBatchModal();
          toast('최신 멤버 목록을 불러왔습니다.');
        } catch (err) {
          toast(err.message || '멤버 조회 실패', 'err');
        }
      });
      $('btnConfirmBatchVisApply').onclick = async () => {
        const btn = $('btnConfirmBatchVisApply');
        btn.disabled = true;
        btn.textContent = '적용 중…';
        const personTargetsNow = getOtherPersonChipTargets([...pickedMembers]);
        for (const st of selectedStories) {
          if (pickedScope === 'partial') {
            const allow = [...pickedMembers].filter((k) => personTargetsNow.some((t) => t.key === k));
            st.visibilityScope = 'partial';
            st.allowedUsers = allow;
            st.visibility = allow.length ? 'custom' : 'private';
            st.isShared = allow.length > 0;
          } else {
            applyVisibilityScopeToStoryObject(st, pickedScope, personTargetsNow);
          }
          await S.saveStory(st);
        }
        state.stories = await S.listStoriesForCurrentUser();
        closeModal();
        setStorySelectMode(false);
        toast(`${selectedStories.length}개 작품의 공개 범위를 변경했습니다.`);
      };
    };

    paintBatchModal();
  }

  function openBulkStoryVisibilityModal() {
    setStorySelectMode(true);
    if (state.nav !== 'stories') switchNav('stories');
  }

  const VALID_STORY_SORTS = new Set(['latest', 'recent_chat', 'title_asc', 'title_desc']);

  function renderStoriesGrid() {
    const sortSel = $('selStorySort');
    const sortMode = VALID_STORY_SORTS.has(state.prefs.storySort) ? state.prefs.storySort : 'latest';
    if (state.prefs.storySort !== sortMode) state.prefs.storySort = sortMode;
    if (sortSel && sortSel.value !== sortMode) {
      sortSel.value = sortMode;
    }

    const q = state.storyQuery.trim().toLowerCase();
    const latestRoomAtByStory = new Map();
    for (const rm of state.rooms) {
      if (!rm.storyId) continue;
      const prev = latestRoomAtByStory.get(rm.storyId) || 0;
      const ts = Number(rm.updatedAt || rm.createdAt) || 0;
      if (ts > prev) latestRoomAtByStory.set(rm.storyId, ts);
    }

    const filtered = state.stories
      .filter((s) => {
        if (!q) return true;
        return `${s.title || ''} ${s.summary || ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (sortMode === 'title_asc') {
          return String(a.title || '').localeCompare(String(b.title || ''), 'ko-KR', { numeric: true });
        }
        if (sortMode === 'title_desc') {
          return String(b.title || '').localeCompare(String(a.title || ''), 'ko-KR', { numeric: true });
        }
        if (sortMode === 'recent_chat') {
          const ar = latestRoomAtByStory.get(a.id) || 0;
          const br = latestRoomAtByStory.get(b.id) || 0;
          if (br !== ar) return br - ar;
        }
        return (Number(b.updatedAt || b.createdAt) || 0) - (Number(a.updatedAt || a.createdAt) || 0);
      });

    if ($('cntStories')) $('cntStories').textContent = filtered.length;
    syncStorySelectToolbar();

    const grid = $('storyGrid');
    const mk = getThemeMascotKey();
    const uidNow = S.currentUserId();

    if (!filtered.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <img src="./icons/theme/${mk}_01.png" alt="" class="empty-px">
          <h3>${state.stories.length ? '일치하는 작품이 없습니다' : '등록된 작품이 없습니다'}</h3>
          <p>${
            state.stories.length
              ? '다른 검색어로 다시 찾아보세요.'
              : '작품 프롬프트 파일을 올리거나 새 스토리를 작성해 대화를 시작할 수 있습니다.'
          }</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button type="button" class="btn primary big" id="btnEmptyImport">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
              <span>스토리 올리기</span>
            </button>
          </div>
        </div>`;
      $('btnEmptyImport')?.addEventListener('click', () => openBuilderForNew(false));
      return;
    }

    grid.innerHTML = filtered
      .map((s) => {
        const coverUrl = resolveStoryCoverUrl(s);
        const coverStyle = coverUrl ? '' : `background:${pickCoverGradient(s.title)}`;
        const epCnt = state.rooms.filter((r) => r.storyId === s.id).length;
        const isMine = !s.ownerId || s.ownerId === 'local' || s.ownerId === uidNow;
        const visSpec = getStoryVisibilityChipSpec(s);
        const isSelMode = state.storySelectMode && isMine;
        const isChecked = isSelMode && state.selectedStoryIds.has(s.id);
        return `
          <article class="crack-poster-card ${isSelMode ? 'is-selectable' : ''} ${isChecked ? 'is-selected' : ''}" data-story-card-id="${esc(
          s.id
        )}" data-story-open="${esc(
          s.id
        )}" data-story-mine="${isMine ? '1' : '0'}">
            <div class="poster-thumb" style="${coverStyle}">
              ${renderCoverMediaHtml(coverUrl, s.title || '')}
              <div class="poster-top-row">
                ${
                  isSelMode
                    ? `<span class="poster-select-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg></span>`
                    : `<span></span>`
                }
                ${
                  isMine && !state.storySelectMode
                    ? `<div class="poster-quick-btns">
                        <button type="button" class="poster-mini-btn" data-story-menu="${esc(s.id)}" title="작품 메뉴" aria-label="작품 메뉴">⋯</button>
                      </div>`
                    : ''
                }
              </div>
              ${!coverUrl ? `<div class="poster-bot-row"><div class="poster-fallback-letter">${esc(s.title || '')}</div></div>` : ''}
            </div>

            <div class="poster-footer">
              <div class="poster-title">${esc(s.title || '제목 없음')}</div>
              <div class="poster-chip-row">
                ${
                  isMine && !state.storySelectMode
                    ? `<button type="button" class="poster-meta-chip ${visSpec.cls}" data-story-vis-chip="${esc(
                        s.id
                      )}" title="공개 범위 변경">${esc(visSpec.label)}</button>`
                    : `<span class="poster-meta-chip ${visSpec.cls}">${esc(visSpec.label)}</span>`
                }
                ${epCnt > 0 ? `<span class="poster-meta-chip chat-cnt">대화 ${epCnt}개</span>` : ''}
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
    let story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    let selIdx = 0;
    let selPersonaId =
      initialState?.selPersonaId ||
      (state.personas.find((p) => p.isDefault) || state.personas[0])?.id ||
      '';
    let detailTab = initialState?.detailTab === 'episodes' ? 'episodes' : 'start';

    const paint = () => {
      story = state.stories.find((s) => s.id === storyId) || story;
      const starts = story.startingSets?.length
        ? story.startingSets
        : [{ name: '기본 시작', prologue: '*이야기가 시작된다.*', situation: '', playGuide: '', recommendations: [] }];
      if (initialState && initialState.selIdx != null && selIdx === 0) {
        selIdx = Math.max(0, Math.min(starts.length - 1, Number(initialState.selIdx) || 0));
        initialState = { ...initialState, selIdx: null };
      } else {
        selIdx = Math.max(0, Math.min(starts.length - 1, selIdx));
      }
      const existingRooms = state.rooms.filter((r) => r.storyId === story.id);
      if (detailTab === 'episodes' && !existingRooms.length) detailTab = 'start';
      const uidNow = S.currentUserId();
      const isMine = !story.ownerId || story.ownerId === 'local' || story.ownerId === uidNow;

      const curStart = starts[selIdx] || starts[0];
      const curPersona = state.personas.find((p) => p.id === selPersonaId) || state.personas[0];
      if (curPersona?.id) selPersonaId = curPersona.id;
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
      const personaBio = [curPersona?.gender || '', String(curPersona?.profile || '').trim()].filter(Boolean).join(' / ');
      const storyIntroText = String(story.description || story.summary || '').trim();
      const storyTags = Array.isArray(story.tags) ? story.tags.filter(Boolean) : [];

      openModal(
        `
        <div class="modal-sheet wide" style="max-width:700px">
          <div class="modal-header">
            <h2>스토리 정보</h2>
            <div style="display:flex;align-items:center;gap:4px">
              <button type="button" class="tbtn icon" id="btnDetailMoreMenu" title="${
                isMine ? '수정 / 공개 범위 / 복제 / 삭제' : '작품 메뉴'
              }" aria-label="작품 더보기 메뉴">${UI_ICONS.more}</button>
              <button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button>
            </div>
          </div>
          <div class="modal-content" style="gap:14px">
            <div class="crack-detail-compact-head">
              <div class="crack-detail-cover-sm" id="btnDetailZoomCover" style="${coverStyle};cursor:${coverUrl ? 'zoom-in' : 'default'}">
                ${renderCoverMediaHtml(coverUrl, story.title || '')}
              </div>
              <div class="crack-detail-info" style="flex:1;min-width:0;gap:8px">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  ${
                    isMine
                      ? `<button type="button" class="poster-meta-chip ${getStoryVisibilityChipSpec(story).cls}" id="btnDetailVisChip" title="공개 범위 변경">${esc(
                          storyVisibilityBadgeLabel(story)
                        )}</button>`
                      : `<span class="poster-meta-chip ${getStoryVisibilityChipSpec(story).cls}">${esc(
                          storyVisibilityBadgeLabel(story)
                        )}</span>`
                  }
                  ${(story.shortcuts || []).length ? `<span class="poster-meta-chip">단축어 ${(story.shortcuts || []).length}</span>` : ''}
                  ${storyTags.map((tg) => `<span class="poster-meta-chip">#${esc(tg)}</span>`).join('')}
                </div>
                <h3 class="crack-detail-title">${esc(story.title || '제목 없음')}</h3>
                ${
                  storyIntroText
                    ? `<div class="sub small" style="line-height:1.56;white-space:pre-wrap;max-height:86px;overflow-y:auto">${esc(
                        storyIntroText
                      )}</div>`
                    : ''
                }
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
            </div>

            ${
              existingRooms.length
                ? `<div class="st-detail-tabs">
                    <button type="button" class="st-dtab ${detailTab === 'start' ? 'on' : ''}" data-st-dtab="start">새 대화 시작</button>
                    <button type="button" class="st-dtab ${detailTab === 'episodes' ? 'on' : ''}" data-st-dtab="episodes">진행 중인 대화 (${existingRooms.length})</button>
                  </div>`
                : ''
            }

            ${
              detailTab === 'start'
                ? `
                  <div style="display:flex;flex-direction:column;gap:10px">
                    <div class="st-persona-pick-bar" id="btnPickPersonaInStartModal" title="대화 프로필 변경">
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
                          ${
                            personaBio
                              ? `<div class="sub small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(personaBio)}</div>`
                              : ''
                          }
                        </div>
                      </div>
                      <span class="small sub" style="font-weight:600;flex:none">변경 ›</span>
                    </div>

                    <div class="ai-card">${prolRendered.html}</div>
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
                                ${rm.startSetName ? `<span class="tag accent">${esc(rm.startSetName)}</span>` : ''}
                                <span class="tag">${tCnt}턴</span>
                              </div>
                              <div class="sub small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px">${esc(
                                snip
                              )}</div>
                              <div class="faint small" style="margin-top:2px">${fmtTime(rm.updatedAt)} / ${esc(rm.userName || '유저')}</div>
                            </div>
                            <button type="button" class="btn sm soft" data-resume-ep="${esc(rm.id)}">이어하기</button>
                          </div>`;
                      })
                      .join('')}
                  </div>`
            }
          </div>
          <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap">
            <div>
              ${
                existingRooms.length && detailTab === 'start'
                  ? `<button type="button" class="btn soft" id="btnResumeLatestEpisode">최근 대화 이어하기 (${
                      (existingRooms[0].turns || []).filter((t) => !t.prologue).length
                    }턴)</button>`
                  : ''
              }
            </div>
            <button type="button" class="btn primary big" id="btnConfirmStartRoom" style="min-width:154px">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5z"/></svg>
              <span>대화 시작하기</span>
            </button>
          </div>
        </div>
      `,
        {
          key: 'story-start',
          onReturn: () => paint(),
        }
      );

      $('btnDetailZoomCover')?.addEventListener('click', () => {
        if (coverUrl && !isVideoMediaUrl(coverUrl)) openImageLightbox(coverUrl);
      });

      document.querySelectorAll('[data-st-dtab]').forEach((b) => {
        b.onclick = () => {
          detailTab = b.dataset.stDtab;
          paint();
        };
      });

      document.querySelectorAll('[data-pick-st-idx]').forEach((b) => {
        b.onclick = () => {
          selIdx = Number(b.dataset.pickStIdx);
          if (detailTab !== 'start') detailTab = 'start';
          paint();
        };
      });

      $('btnPickPersonaInStartModal')?.addEventListener('click', () => {
        openCrackPersonaModal(null, (pickedPersona) => {
          if (pickedPersona?.id) selPersonaId = pickedPersona.id;
        }, '', selPersonaId);
      });

      document.querySelectorAll('[data-resume-ep]').forEach((el) => {
        el.onclick = () => {
          closeModal({ all: true });
          state.activeRoomId = el.dataset.resumeEp;
          switchNav('chatroom');
        };
      });

      $('btnDetailMoreMenu')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openStoryOverflowMenu($('btnDetailMoreMenu'), story.id, {
          fromDetailModal: true,
          returnDetailState: { selIdx, selPersonaId, detailTab },
        });
      });
      $('btnDetailVisChip')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openSingleStoryVisModal(story.id);
      });
      $('btnResumeLatestEpisode')?.addEventListener('click', () => {
        closeModal({ all: true });
        state.activeRoomId = existingRooms[0].id;
        switchNav('chatroom');
      });
      $('btnConfirmStartRoom')?.addEventListener('click', async () => {
        const defaultNote = String(state.prefs.storyDefaultNotes?.[story.id] || '').trim();
        closeModal({ all: true });
        await startNewChatRoom(story, selIdx, selPersonaId, defaultNote);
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
      ...window.DearestRphSheets.initialSlots(),
      rpMemoryEnabled: true,
      rpMemory: RP.createEmptyMemory(),
      completedEvents: [],
      turns,
    });

    await refreshRooms();
    state.activeRoomId = newRoom.id;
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

    const list = getVisibleRoomsForCurrentScope(true);
    const chatsSelBtn = $('btnToggleChatsRoomSelect');
    if (chatsSelBtn) {
      chatsSelBtn.hidden = list.length === 0 && !state.roomSelectMode;
      chatsSelBtn.classList.toggle('primary', state.roomSelectMode);
      chatsSelBtn.classList.toggle('soft', !state.roomSelectMode);
      chatsSelBtn.textContent = state.roomSelectMode ? '선택 종료' : '선택';
    }
    renderRoomSelectBarInto($('chatsRoomSelectBar'), list, true);

    const wrap = $('chatRoomGrid');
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
        const isSel = state.roomSelectMode && state.selectedRoomIds.has(r.id);
        return `
          <div class="sub-card ${isSel ? 'is-selected' : ''}" style="flex-direction:row;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;cursor:${
          state.roomSelectMode ? 'pointer' : 'default'
        }" ${state.roomSelectMode ? `data-open-room="${esc(r.id)}"` : ''}>
            <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:200px;cursor:pointer" data-open-room="${esc(r.id)}">
              ${
                state.roomSelectMode
                  ? `<span class="room-select-check" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg></span>`
                  : ''
              }
              <div class="room-thumb" style="${bg};width:44px;height:44px">${
          coverUrl ? renderStaticThumbHtml(coverUrl, title) : esc((title[0] || 'D').toUpperCase())
        }</div>
              <div style="min-width:0;flex:1">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap">
                  <strong style="font-size:14px">${esc(title)}</strong>
                  ${isBranched ? `<span class="cr-branch-ico" title="분기 대화">${UI_ICONS.branch}</span>` : ''}
                  ${r.startSetName ? `<span class="tag accent">${esc(r.startSetName)}</span>` : ''}
                  <span class="tag">${turnCnt}턴</span>
                  ${fldObj ? `<span class="tag">${esc(fldObj.name)}</span>` : ''}
                </div>
                <div class="sub small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:540px">${esc(preview || '(대화 내용 없음)')}</div>
                <div class="faint small" style="margin-top:2px">${fmtTime(r.updatedAt)} / 프로필: ${esc(r.userName || '유저')}</div>
              </div>
            </div>
            ${
              !state.roomSelectMode
                ? `<div style="display:flex;gap:6px;align-items:center">
                    <button type="button" class="btn sm primary" data-open-room="${esc(r.id)}">이어하기</button>
                    <button type="button" class="btn sm" data-room-menu="${esc(r.id)}">⋯</button>
                  </div>`
                : ''
            }
          </div>`;
      })
      .join('');
    hydrateStaticThumbs(wrap);
  }

  // ==================== 3. 스토리 제작 스튜디오 (나만 보기 / 우리 모두 공유 / 특정 멤버에게만 공유 통일) ====================
  function makeEmptyStoryDraft() {
    return {
      id: '',
      title: '',
      summary: '',
      description: '',
      visibility: 'private',
      visibilityScope: 'private',
      allowedUsers: [],
      isShared: false,
      tags: [],
      coverUrl: '',
      painterCharTags: '',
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
    state.builderReturnTarget = { nav: state.nav !== 'builder' ? state.nav : 'stories', reopenDetail: false };
    state.builderDraft = makeEmptyStoryDraft();
    state._initialBuilderSnap = JSON.stringify(state.builderDraft);
    state.builderTab = 'meta';
    state.builderStartIdx = 0;
    switchNav('builder');
  }

  function openBuilderForEdit(storyId, returnTarget = null) {
    const found = state.stories.find((s) => s.id === storyId);
    if (!found) return;
    state.builderReturnTarget = returnTarget || {
      nav: state.nav !== 'builder' ? state.nav : 'stories',
      storyId,
      reopenDetail: false,
    };
    const vis = S.normalizeStoryVisibilityRecord(found);
    state.builderDraft = {
      ...JSON.parse(JSON.stringify(found)),
      visibility: vis.visibility,
      visibilityScope: vis.visibilityScope,
      allowedUsers: vis.allowedUsers,
      isShared: vis.isShared,
    };
    if (!state.builderDraft.startingSets?.length) {
      state.builderDraft.startingSets = [{ name: '기본 시작', prologue: '', situation: '', playGuide: '', recommendations: [] }];
    }
    state._initialBuilderSnap = JSON.stringify(state.builderDraft);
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
    const browseBtn = $('btnBrowseCoverFile');
    const prevBtnTxt = browseBtn ? browseBtn.textContent : '';
    if (browseBtn) {
      browseBtn.disabled = true;
      browseBtn.textContent = '표지 불러오는 중…';
    }
    showUploadProgress({
      title: '표지 썸네일 불러오는 중…',
      current: 0,
      total: 1,
      detail: file.name || '',
    });
    await new Promise((r) => setTimeout(r, 0));
    try {
      const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
      const isAnim = await isAnimatedImageFile(file);
      d.coverUrl = isAnim ? await fileToDataUrl(file) : await compressImageToDataUrl(file, 960, 0.86);
      renderBuilderView();
      const doneMsg = isAnim ? '움직이는 표지 썸네일 등록 완료!' : '표지 이미지 등록 완료!';
      finishUploadProgress(
        doneMsg,
        S.isGDriveConfigured() ? `${file.name} · 상단 [저장하기] 클릭 시 드라이브에 저장됩니다.` : file.name
      );
      toast(doneMsg);
    } catch (err) {
      failUploadProgress('표지 불러오기 실패', err?.message || String(err));
      toast('표지 불러오기 실패: ' + (err?.message || err), 'err');
    } finally {
      const btnAfter = $('btnBrowseCoverFile');
      if (btnAfter && btnAfter.disabled) {
        btnAfter.disabled = false;
        if (prevBtnTxt) btnAfter.textContent = prevBtnTxt;
      }
    }
  }

  // 크랙 작품 TXT/MD 세트(main·start·keyword·shortcut·event·플레이가이드·추천답변·댓글세트) + 움직이는 표지 원클릭 자동 채우기
  async function importStoryPromptFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
    let loadedSections = [];
    let pendingGuides = null;
    let mediaAdded = 0;

    const batchBtn = $('btnPickPromptBatch');
    if (batchBtn) {
      batchBtn.disabled = true;
      batchBtn.textContent = `불러오는 중 (0/${files.length})…`;
    }
    showUploadProgress({
      title: '작품 파일 일괄 불러오는 중…',
      current: 0,
      total: files.length,
      detail: files[0]?.name || '',
    });
    await new Promise((r) => setTimeout(r, 0));

    try {
      for (let fIdx = 0; fIdx < files.length; fIdx++) {
        const file = files[fIdx];
        const fn = file.name || '';
        showUploadProgress({
          title: '작품 파일 일괄 불러오는 중…',
          current: fIdx,
          total: files.length,
          detail: fn,
        });
        if (batchBtn) batchBtn.textContent = `불러오는 중 (${fIdx + 1}/${files.length})…`;
        if (fIdx % 3 === 0) await new Promise((r) => setTimeout(r, 0));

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
              updateBuilderCounters();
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
          } else if (kind === 'guide') {
            pendingGuides = P.parseGuideDetailed(bodyText).items;
          } else if (kind === 'recs') {
            // 추천답변 파일은 사용하지 않으므로 무시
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
      }
      if (mediaAdded > 0) loadedSections.push(`상황 이미지 ${mediaAdded}장`);

      renderBuilderView();
      if (loadedSections.length) {
        const sumTxt = Array.from(new Set(loadedSections)).join(' / ');
        finishUploadProgress('작품 파일 불러오기 완료!', sumTxt);
        toast(`자동 반영 완료: ${sumTxt}`);
      } else {
        failUploadProgress('인식된 작품 파일이 없습니다', '파일 확장자(.txt, .md, 이미지)와 파일 이름을 확인해 주세요.');
        toast('인식된 작품 파일이 없습니다. 파일 이름을 확인해 주세요.', 'warn');
      }
    } catch (err) {
      failUploadProgress('파일 일괄 불러오기 실패', err?.message || String(err));
      toast('파일 불러오기 오류: ' + (err?.message || err), 'err');
    } finally {
      const btnAfter = $('btnPickPromptBatch');
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.textContent = '파일 일괄 불러오기';
      }
    }
  }

  async function importMediaImagesOnly(fileList) {
    const rawFiles = Array.from(fileList || []);
    if (!rawFiles.length) return;
    const validFiles = rawFiles.filter(
      (f) => /\.(?:png|jpe?g|webp|gif|avif)$/i.test(f.name || '') || /^image\//i.test(f.type || '')
    );
    const skippedCount = rawFiles.length - validFiles.length;
    if (!validFiles.length) {
      failUploadProgress('선택한 파일에 이미지가 없습니다', '.png, .jpg, .webp, .gif, .avif 이미지를 선택해 주세요.');
      toast('선택한 파일에서 이미지를 찾지 못했어요.', 'warn');
      return;
    }

    const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
    d.mediaMap = d.mediaMap || {};
    d.mediaNotes = d.mediaNotes || {};
    let added = 0;
    let newCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    let processed = 0;

    const pickBtn = $('btnPickMediaImgs');
    if (pickBtn) {
      pickBtn.disabled = true;
      pickBtn.textContent = `이미지 등록 중 (0/${validFiles.length.toLocaleString()})…`;
    }
    showUploadProgress({
      title: '상황 이미지 등록 중…',
      current: 0,
      total: validFiles.length,
      detail: validFiles[0]?.name || '',
    });
    await new Promise((r) => setTimeout(r, 0));

    const CHUNK = 4;
    for (let i = 0; i < validFiles.length; i += CHUNK) {
      const slice = validFiles.slice(i, i + CHUNK);
      const results = await Promise.all(
        slice.map(async (file) => {
          try {
            const dataUrl = await compressImageToDataUrl(file, 1280, 0.85);
            const key = P.imageFilenameToMediaKey(file.name) || file.name.replace(/\.[^.]+$/, '').trim();
            return { ok: Boolean(key && dataUrl), key, dataUrl, name: file.name };
          } catch (_) {
            return { ok: false, key: '', dataUrl: '', name: file.name };
          }
        })
      );
      let lastName = '';
      for (const r of results) {
        processed++;
        lastName = r.name || lastName;
        if (r.ok) {
          if (Object.prototype.hasOwnProperty.call(d.mediaMap, r.key)) updatedCount++;
          else newCount++;
          d.mediaMap[r.key] = r.dataUrl;
          added++;
        } else {
          failedCount++;
        }
      }
      updateBuilderCounters();
      showUploadProgress({
        title: '상황 이미지 등록 중…',
        current: processed,
        total: validFiles.length,
        detail: lastName,
      });
      if (pickBtn) {
        pickBtn.textContent = `이미지 등록 중 (${processed.toLocaleString()}/${validFiles.length.toLocaleString()})…`;
      }
      await new Promise((r) => setTimeout(r, 0));
    }

    if (!added) {
      if (pickBtn) {
        pickBtn.disabled = false;
        pickBtn.textContent = '내 기기에서 이미지 찾아보기';
      }
      failUploadProgress('이미지 등록 실패', '파일을 읽을 수 없습니다.');
      toast('선택한 이미지를 등록하지 못했어요.', 'err');
      return;
    }

    state._lastMediaUploadReport = {
      draftKey: d.id || '__new__',
      added,
      newCount,
      updatedCount,
      failedCount: failedCount + skippedCount,
      totalNow: Object.keys(d.mediaMap || {}).length,
      at: Date.now(),
    };
    renderBuilderView();
    const detailParts = [
      `신규 ${newCount.toLocaleString()}장`,
      updatedCount > 0 ? `교체 ${updatedCount.toLocaleString()}장` : '',
      failedCount > 0 ? `실패 ${failedCount}장` : '',
      S.isGDriveConfigured() ? '상단 [저장하기] 클릭 시 드라이브에 최종 업로드됩니다.' : '[저장하기]를 누르면 최종 저장됩니다.',
    ].filter(Boolean);
    finishUploadProgress(`상황 이미지 ${added.toLocaleString()}장 등록 완료!`, detailParts.join(' · '), 5500);
    toast(`상황 이미지 ${added.toLocaleString()}장 등록 완료! (총 ${Object.keys(d.mediaMap).length.toLocaleString()}장)`);
  }

  function updateBuilderCounters() {
    const d = state.builderDraft || makeEmptyStoryDraft();
    if ($('bCntStart')) $('bCntStart').textContent = (d.startingSets || []).length;
    if ($('bCntKeyword')) $('bCntKeyword').textContent = (d.keywordBook || []).length;
    if ($('bCntShortcut')) $('bCntShortcut').textContent = (d.shortcuts || []).length;
    if ($('bCntMedia')) $('bCntMedia').textContent = Object.keys(d.mediaMap || {}).length;
  }

  function renderBuilderView() {
    const d = state.builderDraft || (state.builderDraft = makeEmptyStoryDraft());
    const visNorm = S.normalizeStoryVisibilityRecord(d);
    d.visibility = visNorm.visibility;
    d.visibilityScope = visNorm.visibilityScope;
    d.allowedUsers = visNorm.allowedUsers;
    d.isShared = visNorm.isShared;

    $('builderHeading').innerHTML = `<img src="${pxIcon('px_quill.png')}" alt="" width="18" height="18" class="px-img"><span>${
      d.id ? `스토리 수정 · ${esc(d.title || '제목 없음')}` : '새 스토리 올리기'
    }</span>`;
    $('btnBuilderDelete').hidden = !d.id;
    updateBuilderCounters();

    document.querySelectorAll('#builderTabs [data-btab]').forEach((b) => {
      b.classList.toggle('on', b.dataset.btab === state.builderTab);
    });

    const pane = $('builderPane');
    const tab = state.builderTab;

    if (tab === 'meta') {
      const personTargets = getOtherPersonChipTargets(d.allowedUsers || []);
      const curScope = getStoryVisibilityChipSpec(d).scope;
      const pickedSet = new Set(d.allowedUsers || []);
      const allBuilderMembersPicked = personTargets.length > 0 && personTargets.every((t) => pickedSet.has(t.key));
      const visSummary =
        curScope === 'public'
          ? '우리 모두 공유: 가입된 모든 멤버의 서재에 이 스토리가 공유됩니다.'
          : curScope === 'partial'
          ? !personTargets.length
            ? '아직 가입한 다른 멤버가 없습니다. 현재는 나에게만 보이며, 새 멤버가 가입하면 아래에서 복수 선택할 수 있습니다.'
            : pickedSet.size === 0
            ? '공유할 멤버를 1명 이상 선택해 주세요. 아무도 선택하지 않으면 나에게만 보입니다.'
            : `특정 멤버에게만 공유: 선택한 ${pickedSet.size}명(${personTargets
                .filter((t) => pickedSet.has(t.key))
                .map((t) => t.label)
                .join(', ')})에게만 공개됩니다.`
          : '나만 보기: 내 서재에만 보이며 다른 멤버에게는 노출되지 않습니다.';

      const previewCoverUrl = resolveStoryCoverUrl(d);
      pane.innerHTML = `
        <div class="drop-banner" id="builderPromptDropZone" style="padding:12px 15px;margin-bottom:4px">
          <div style="flex:1;min-width:210px">
            <strong style="font-size:13.5px">크랙 작품 파일 원클릭 자동 채우기</strong>
            <div class="sub small" style="margin-top:2px">
              <code>main / start / keyword / shortcut / 댓글세트(.txt/.md)</code>와 움직이는 <code>썸네일(.gif/.webp/.mp4)</code>을 한꺼번에 끌어다 놓으면 각 탭이 자동으로 채워집니다.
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
              <span>공개 범위</span>
              ${
                curScope === 'partial'
                  ? `<div style="display:flex;gap:6px">
                      ${
                        personTargets.length > 0
                          ? `<button type="button" class="tbtn small" id="btnBuilderVisToggleAll">${
                              allBuilderMembersPicked ? '전체 해제' : '전체 선택'
                            }</button>`
                          : ''
                      }
                      ${
                        S.isGDriveConfigured()
                          ? `<button type="button" class="tbtn small" id="btnBuilderVisRefresh">멤버 새로고침</button>`
                          : ''
                      }
                    </div>`
                  : ''
              }
            </div>
            <div class="vis-chip-bar">
              ${VISIBILITY_SCOPE_OPTIONS.map(
                ([scKey, scLbl]) => `
                <button type="button" class="vis-chip ${curScope === scKey ? 'on' : ''}" data-bvis-scope="${scKey}">
                  <span>${curScope === scKey ? '✓ ' : ''}${scLbl}</span>
                </button>`
              ).join('')}
            </div>
            ${
              curScope === 'partial' && personTargets.length
                ? `<div class="vis-chip-bar" style="margin-top:4px;padding-top:8px;border-top:1px solid var(--border-subtle)">
                    ${personTargets
                      .map((t) => {
                        const isPicked = pickedSet.has(t.key);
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
          <div class="field-block">
            <div class="field-head"><span>NovelAI 삽화용 캐릭터 외형 기본 태그 (선택)</span></div>
            <input class="inp" id="bInpPainterCharTagsMeta" value="${esc(
              d.painterCharTags || ''
            )}" placeholder="예: 1boy, black hair, half updo, dark eyes, tall, military uniform">
          </div>
          <div class="field-block" id="coverDropArea">
            <div class="field-head"><span>표지 썸네일 (움직이는 GIF / 애니메이션 WebP / MP4 / 일반 이미지 모두 지원)</span></div>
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
                    <div style="display:flex;flex-direction:column;gap:4px">
                      <span class="media-status-badge ${
                        /^https?:\/\//i.test(d.coverUrl || '') ? 'is-cloud' : 'is-draft'
                      }" style="width:fit-content">${
                        /^https?:\/\//i.test(d.coverUrl || '')
                          ? '☁ 클라우드 업로드 완료 ✓'
                          : S.isGDriveConfigured()
                          ? '✓ 표지 등록됨 ([저장하기] 클릭 시 드라이브 저장)'
                          : '✓ 표지 등록됨'
                      }</span>
                      <span class="sub small">현재 등록된 표지 미리보기 (움직이는 표지도 그대로 재생됩니다)</span>
                    </div>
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
      $('bInpPainterCharTagsMeta')?.addEventListener('input', (e) => {
        d.painterCharTags = e.target.value;
      });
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

      pane.querySelectorAll('[data-bvis-scope]').forEach((btn) => {
        btn.onclick = () => {
          const nextSc = btn.dataset.bvisScope;
          if (nextSc === 'partial' && d.visibilityScope === 'public') {
            d.allowedUsers = [];
          }
          applyVisibilityScopeToStoryObject(d, nextSc, personTargets);
          renderBuilderView();
        };
      });

      pane.querySelectorAll('[data-vis-person]').forEach((btn) => {
        btn.onclick = () => {
          const targetKey = btn.dataset.visPerson;
          if (pickedSet.has(targetKey)) pickedSet.delete(targetKey);
          else pickedSet.add(targetKey);
          const nextAllow = [...pickedSet];
          d.visibilityScope = 'partial';
          d.allowedUsers = nextAllow;
          d.visibility = nextAllow.length ? 'custom' : 'private';
          d.isShared = nextAllow.length > 0;
          renderBuilderView();
        };
      });
      $('btnBuilderVisToggleAll')?.addEventListener('click', () => {
        const nextAllow = allBuilderMembersPicked ? [] : personTargets.map((t) => t.key);
        d.visibilityScope = 'partial';
        d.allowedUsers = nextAllow;
        d.visibility = nextAllow.length ? 'custom' : 'private';
        d.isShared = nextAllow.length > 0;
        renderBuilderView();
      });
      $('btnBuilderVisRefresh')?.addEventListener('click', async () => {
        try {
          await S.pingGDrive();
          renderBuilderView();
          toast('최신 멤버 목록을 불러왔습니다.');
        } catch (err) {
          toast(err.message || '멤버 조회 실패', 'err');
        }
      });
      return;
    }

    if (tab === 'main') {
      pane.innerHTML = `
        <div class="sub-card">
          <div class="field-block">
            <div class="field-head">
              <span>스토리 설정 (세계관 / 등장인물 / 진행 규칙)</span>
              <span class="char-counter" id="bMainLen">${(d.mainPrompt || '').length.toLocaleString()}자 (글자수 제한 없음 / 크랙 기준 7,000자)</span>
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
        $('bMainLen').textContent = `${d.mainPrompt.length.toLocaleString()}자 (글자수 제한 없음 / 크랙 기준 7,000자)`;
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
        </div>`;

      pane.querySelectorAll('[data-bstart]').forEach((b) => {
        b.onclick = () => {
          state.builderStartIdx = Number(b.dataset.bstart);
          renderBuilderView();
        };
      });
      $('btnAddStartSet').onclick = () => {
        sets.push({ name: `설정 ${sets.length + 1}`, prologue: '', situation: '', playGuide: '' });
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

    if (tab === 'media') {
      d.mediaNotes = d.mediaNotes || {};
      const entries = Object.entries(d.mediaMap || {});
      let cloudCnt = 0;
      for (const [, u] of entries) {
        if (/^https?:\/\//i.test(u || '') || (u && !/^data:/i.test(u))) cloudCnt++;
      }
      const draftCnt = entries.length - cloudCnt;
      const gdriveOn = S.isGDriveConfigured();
      const rep =
        state._lastMediaUploadReport && state._lastMediaUploadReport.draftKey === (d.id || '__new__')
          ? state._lastMediaUploadReport
          : null;
      const shownEntries = state.builderShowAllMedia ? entries : entries.slice(0, 120);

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

        ${
          rep
            ? `<div class="media-upload-summary-banner">
                <span>✓ 방금 상황 이미지 ${rep.added.toLocaleString()}장이 정상 등록되었습니다 (신규 ${rep.newCount.toLocaleString()}장${
                rep.updatedCount > 0 ? ` · 교체 ${rep.updatedCount.toLocaleString()}장` : ''
              }${rep.failedCount > 0 ? ` · 제외/실패 ${rep.failedCount}개` : ''})</span>
                <span class="sub small">${
                  gdriveOn && draftCnt > 0 ? '우측 상단 [저장하기]를 누르면 구글 드라이브에 업로드됩니다.' : '현재 총 ' + entries.length.toLocaleString() + '장 등록됨'
                }</span>
              </div>`
            : ''
        }

        <div class="sub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <strong>올라온 상황 이미지 (${entries.length.toLocaleString()}장)</strong>
              ${
                entries.length
                  ? `<div class="media-status-badges">
                      ${
                        cloudCnt > 0
                          ? `<span class="media-status-badge is-cloud">☁ 클라우드 업로드 완료 ${cloudCnt.toLocaleString()}장 ✓</span>`
                          : ''
                      }
                      ${
                        draftCnt > 0
                          ? `<span class="media-status-badge is-draft">${
                              gdriveOn
                                ? `⏳ 드라이브 저장 대기 ${draftCnt.toLocaleString()}장 (상단 [저장하기] 클릭 시 업로드)`
                                : `✓ 기기 등록 완료 ${draftCnt.toLocaleString()}장 ([저장하기] 클릭 시 저장)`
                            }</span>`
                          : ''
                      }
                    </div>`
                  : ''
              }
              <div class="sub small" style="margin-top:4px">${
                entries.length
                  ? '폰 사진첩(IMG_1234 등)에서 올렸다면 아래 이름 칸을 "인물_기쁨"처럼 고쳐 주면 AI가 더 정확히 불러와요!'
                  : '아직 등록된 상황 이미지가 없어요. 위 [내 기기에서 이미지 찾아보기] 버튼으로 올려 보세요!'
              }</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${
                entries.length > 120
                  ? `<button type="button" class="btn sm soft" id="btnToggleShowAllMedia">${
                      state.builderShowAllMedia ? '120장만 접어 보기' : `전체 ${entries.length.toLocaleString()}장 모두 보기`
                    }</button>`
                  : ''
              }
              ${entries.length ? `<button type="button" class="btn sm danger" id="btnClearMedia">전체 비우기</button>` : ''}
            </div>
          </div>
          ${
            entries.length
              ? `<div class="media-grid">
                  ${shownEntries
                    .map(([k, url], mIdx) => {
                      const isCloud = /^https?:\/\//i.test(url || '') || (url && !/^data:/i.test(url));
                      return `
                    <div class="media-tile" style="padding:8px;gap:6px;display:flex;flex-direction:column">
                      <div class="media-tile-head">
                        <img src="${esc(url)}" alt="${esc(k)}" loading="lazy" data-media-tile-img="1">
                        <span class="media-state-pill ${isCloud ? 'cloud' : 'draft'}">${
                        isCloud ? '업로드됨 ✓' : gdriveOn ? '저장 대기' : '등록됨 ✓'
                      }</span>
                      </div>
                      <input class="inp" data-media-ren="${mIdx}" data-old-key="${esc(k)}" value="${esc(k.replace(/::/g, '_'))}" placeholder="이름 (예: 백야_기쁨)" style="padding:4px 7px;font-size:12px">
                      <input class="inp" data-media-note="${mIdx}" data-note-key="${esc(k)}" value="${esc(d.mediaNotes[k] || '')}" placeholder="언제 띄울지 설명 (선택)" style="padding:4px 7px;font-size:12px">
                      <button type="button" class="btn sm danger" data-del-media="${esc(k)}" style="width:100%">삭제</button>
                    </div>`;
                    })
                    .join('')}
                </div>`
              : ''
          }
          ${
            !state.builderShowAllMedia && entries.length > 120
              ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:4px">
                  <span class="sub small">화면 속도를 위해 먼저 120장만 표시 중입니다 (외 ${(entries.length - 120).toLocaleString()}장 더 정상 등록됨).</span>
                  <button type="button" class="btn sm soft" id="btnShowAllMediaBottom">나머지 ${(entries.length - 120).toLocaleString()}장 모두 펼치기</button>
                </div>`
              : ''
          }

          <details style="margin-top:4px">
            <summary class="small sub" style="cursor:pointer;font-weight:650">이 작품의 실시간 삽화(NovelAI) 기본 외형 태그 (선택)</summary>
            <div class="field-block" style="margin-top:8px;gap:6px">
              <span class="small sub">채팅방 오른쪽 메뉴에서 실시간 삽화를 그릴 때 이 작품의 등장인물 기본 외형으로 자동 사용됩니다.</span>
              <textarea class="inp" id="bInpPainterCharTags" rows="2" placeholder="예: 1boy, black hair, sharp golden eyes, tall, military uniform">${esc(
                d.painterCharTags || ''
              )}</textarea>
            </div>
          </details>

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
      $('bInpPainterCharTags')?.addEventListener('input', (e) => { d.painterCharTags = e.target.value; });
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
        state._lastMediaUploadReport = null;
        renderBuilderView();
      });
      const toggleAllMedia = () => {
        state.builderShowAllMedia = !state.builderShowAllMedia;
        renderBuilderView();
      };
      $('btnToggleShowAllMedia')?.addEventListener('click', toggleAllMedia);
      $('btnShowAllMediaBottom')?.addEventListener('click', toggleAllMedia);
      pane.querySelectorAll('img[data-media-tile-img]').forEach((imgEl) => {
        imgEl.addEventListener(
          'error',
          () => {
            const pill = imgEl.parentElement?.querySelector('.media-state-pill');
            if (pill) {
              pill.className = 'media-state-pill broken';
              pill.textContent = '로드 실패';
            }
          },
          { once: true }
        );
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
          <input type="search" id="inpPersonaViewSearch" value="${esc(state.personaQuery || '')}" placeholder="이름 / 성별 / 설정으로 프로필 검색…">
        </div>
        <span class="sub small">카드를 클릭하면 기본 프로필로 바로 지정되며, 우측 <b>⋯</b>에서 수정 / 삭제할 수 있습니다.</span>
      </div>

      ${
        !filtered.length
          ? `<div class="sub-card" style="padding:24px;text-align:center"><span class="sub small">일치하는 대화 프로필이 없습니다.</span></div>`
          : `<div class="home-persona-grid">
              ${filtered
                .map((p) => {
                  const bioText = [p.gender || '', String(p.profile || '').trim()].filter(Boolean).join(' / ');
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
                          ${p.isDefault ? `<span class="tag accent" style="font-size:10.5px;padding:1px 8px">기본 사용 중</span>` : ''}
                        </div>
                        <div class="cr-persona-bio" style="margin-top:4px">${esc(bioText || '등록된 세부 프로필 정보가 없습니다.')}</div>
                      </div>
                      <div style="display:flex;gap:4px;align-items:center;flex:none">
                        <button type="button" class="room-more-btn" style="opacity:1" data-pview-menu="${esc(p.id)}" title="프로필 메뉴" aria-label="프로필 메뉴">⋯</button>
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

    const setAsDefaultPersona = async (pid) => {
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

    wrap.querySelectorAll('[data-pview-pick]').forEach((card) => {
      card.onclick = async (e) => {
        if (e.target.closest('[data-pview-menu]')) return;
        await setAsDefaultPersona(card.dataset.pviewPick);
      };
    });

    wrap.querySelectorAll('[data-pview-menu]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const target = state.personas.find((x) => x.id === btn.dataset.pviewMenu);
        if (!target) return;
        openPopoverNear(
          btn,
          `<div style="display:flex;flex-direction:column;gap:2px">
             ${
               !target.isDefault
                 ? `<button type="button" class="nav-btn" id="popPViewMakeDef">기본 프로필로 지정</button>`
                 : ''
             }
             <button type="button" class="nav-btn" id="popPViewEdit">수정하기</button>
             ${
               state.personas.length > 1
                 ? `<button type="button" class="nav-btn" style="color:var(--down)" id="popPViewDel">삭제하기</button>`
                 : ''
             }
           </div>`,
          { compact: true }
        );
        $('popPViewMakeDef')?.addEventListener('click', async () => {
          closePopover();
          await setAsDefaultPersona(target.id);
        });
        $('popPViewEdit').onclick = () => {
          closePopover();
          openCrackPersonaModal(null, null, target.id);
        };
        $('popPViewDel')?.addEventListener('click', async () => {
          closePopover();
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
        });
      };
    });
  }

  // ==================== 5. 대화방 렌더링 (깔끔한 3버튼 + ⋯ 더보기) ====================
  function getCurrentChatContext() {
    const room = state.rooms.find((r) => r.id === state.activeRoomId);
    if (!room) return null;
    const story = state.stories.find((s) => s.id === room.storyId) || room.storySnapshot || makeEmptyStoryDraft();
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

  function getModelAccentSpec() {
    // §4 테마별 컬러 시스템 통일: 모델별로 초록·파랑·주황이 뒤섞이지 않고 현재 선택된 테마의 Primary 계열을 일관되게 사용
    return {
      bg: 'var(--cta-bg)',
      ink: 'var(--cta-ink)',
      dot: 'var(--accent)',
      border: 'var(--win-frame)',
    };
  }

  function syncSendButtonState() {
    const btn = $('btnSendChat');
    const inp = $('chatInput');
    if (!btn) return;
    if (state.busyAbort) {
      btn.disabled = false;
      btn.classList.remove('is-disabled');
      return;
    }
    const empty = !String(inp?.value || '').trim();
    btn.disabled = empty;
    btn.classList.toggle('is-disabled', empty);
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
    const bolt = $('chatModelBolt');
    if (bolt) {
      bolt.style.color = 'var(--accent)';
    }
    syncSendButtonState();
  }

  function buildLiveGenStatusInnerHtml(st) {
    if (!st) return '';
    const elapsedSec = Math.max(1, Math.floor((Date.now() - (st.startedAt || Date.now())) / 1000));
    let phaseTxt = '응답 준비 중…';
    let detailTxt = `${elapsedSec}초`;
    if (st.phase === 'thinking') {
      phaseTxt = '생각 정리 중…';
      detailTxt = st.thoughtChars > 0 ? `${elapsedSec}초 / 추론 ${st.thoughtChars.toLocaleString()}자` : `${elapsedSec}초`;
    } else if (st.phase === 'writing') {
      phaseTxt = '이야기 집필 중…';
      detailTxt = st.visibleChars > 0 ? `${elapsedSec}초 / ${st.visibleChars.toLocaleString()}자` : `${elapsedSec}초`;
    } else if (st.phase === 'retrying') {
      phaseTxt = '본문 출력 보정 중…';
      detailTxt = `${elapsedSec}초`;
    }
    return `<span class="ai-live-spinner" aria-hidden="true"></span><strong>${esc(
      st.modelName || 'AI'
    )}</strong><span>${phaseTxt}</span><span class="ai-live-meta">/ ${esc(detailTxt)}</span>`;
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
        ? 'RP 도우미 (꺼짐 / 클릭하여 열기)'
        : `RP 도우미 / 저장된 기억 ${rphStats.memoryOnlyChars.toLocaleString()}자`;
    }
    if (monArc) {
      const mainCap = Math.max(3000, Number(state.prefs.rpMainBudgetChars) || 50000);
      const ratio = !rphStats.masterOn
        ? 0
        : rphStats.totalSystemInjectedChars > 0
        ? Math.max(0.16, Math.min(1, rphStats.memoryOnlyChars > 0 ? rphStats.memoryOnlyChars / mainCap : 0.22))
        : 0.14;
      monArc.style.strokeDashoffset = (81.7 * (1 - ratio)).toFixed(1);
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
    const useDlgHl = Boolean(state.prefs.dialogueHighlight);
    const allTurns = room.turns || [];
    const totalTurns = allTurns.length;
    const INIT_WIN = 36;
    const MAX_DOM_WIN = 160;

    const scrollEl = $('chatScrollArea');
    if (scrollToBottom || state._windowedRoomId !== room.id) state.chatStick = true;
    if (findQ) state.chatStick = false;
    // 아직 대화를 시작하지 않은 방은 프롤로그를 처음부터 읽도록 맨 위에서 연다 (크랙과 같음)
    if ((state._enteringRoom || state._windowedRoomId !== room.id) && state.liveGenRoom !== room) state.readFrom = null;
    const openAtTop = (state._enteringRoom || state._windowedRoomId !== room.id) && !allTurns.some((t) => t.user);
    state._enteringRoom = false;
    if (openAtTop) state.chatStick = false;
    const keepAnchor = state.chatStick ? null : captureChatAnchor(scrollEl);

    if (state._windowedRoomId !== room.id) {
      state._windowedRoomId = room.id;
      state.roomWinEnd = null;
      state.roomWinStart = Math.max(0, totalTurns - INIT_WIN);
      state.searchResultLimit = 60;
    }
    if (scrollToBottom) {
      state.roomWinEnd = null;
      if (totalTurns - (state.roomWinStart || 0) > MAX_DOM_WIN || state.roomWinStart >= totalTurns) {
        state.roomWinStart = Math.max(0, totalTurns - INIT_WIN);
      }
    }

    let winEnd = state.roomWinEnd === null ? totalTurns : Math.min(totalTurns, Math.max(1, Number(state.roomWinEnd) || totalTurns));
    if (winEnd >= totalTurns) {
      winEnd = totalTurns;
      state.roomWinEnd = null;
    }
    let winStart =
      totalTurns === 0
        ? 0
        : Math.max(
            0,
            Math.min(winEnd - 1, Number.isInteger(state.roomWinStart) ? state.roomWinStart : Math.max(0, totalTurns - INIT_WIN))
          );
    if (totalTurns > 0 && state.roomWinEnd === null && winEnd - winStart < Math.min(INIT_WIN, totalTurns)) {
      winStart = Math.max(0, winEnd - INIT_WIN);
    }
    if (state.editingMsg?.roomId === room.id && Number.isInteger(state.editingMsg.turnIdx)) {
      const eti = state.editingMsg.turnIdx;
      if (eti < winStart) winStart = Math.max(0, eti - 4);
      if (eti >= winEnd) winEnd = Math.min(totalTurns, eti + 6);
    }
    if (state.liveGenStatus?.roomId === room.id && Number.isInteger(state.liveGenStatus.turnIdx)) {
      const lti = state.liveGenStatus.turnIdx;
      if (lti < winStart) winStart = Math.max(0, lti - 4);
      if (lti >= winEnd) {
        winEnd = totalTurns;
        state.roomWinEnd = null;
      }
    }
    state.roomWinStart = winStart;

    let hitCnt = 0;
    let renderIndices = [];
    let topWindowBarHtml = '';
    let bottomWindowBarHtml = '';

    if (findQ) {
      const matchedTurns = [];
      for (let ti = 0; ti < totalTurns; ti++) {
        const trn = allTurns[ti];
        const uHit = Boolean(trn?.user?.content && trn.user.content.toLowerCase().includes(findQ));
        const reps = trn?.replies || [];
        const rIdx = reps.length ? Math.min(reps.length - 1, Math.max(0, Number(trn.activeIdx) || 0)) : 0;
        const aHit = Boolean(reps[rIdx]?.content && reps[rIdx].content.toLowerCase().includes(findQ));
        if (uHit) hitCnt++;
        if (aHit) hitCnt++;
        if (uHit || aHit) matchedTurns.push(ti);
      }
      const lim = Math.max(20, Number(state.searchResultLimit) || 60);
      renderIndices = matchedTurns.slice(-lim);
      if (matchedTurns.length > renderIndices.length) {
        topWindowBarHtml = `
          <div class="chat-hist-window-bar" id="chatSearchMoreBar">
            <span>검색 일치 총 <strong>${hitCnt.toLocaleString()}건</strong> (${matchedTurns.length.toLocaleString()}개 턴 중 최신 ${renderIndices.length}개 표시 중)</span>
            <div class="chat-hist-window-actions">
              <button type="button" class="btn sm soft" data-search-more="80">이전 검색 결과 더 보기</button>
            </div>
          </div>`;
      } else if (matchedTurns.length === 0) {
        topWindowBarHtml = `<div class="chat-hist-window-bar"><span>「${esc(state.roomMsgSearch.trim())}」 검색 결과가 없습니다 (전체 ${totalTurns.toLocaleString()}턴 검색 완료).</span></div>`;
      }
    } else {
      for (let ti = winStart; ti < winEnd; ti++) renderIndices.push(ti);
      if (winStart > 0) {
        topWindowBarHtml = `
          <div class="chat-hist-window-bar" id="chatHistoryLoadBar">
            <span>이전 대화 <strong>${winStart.toLocaleString()}개 턴</strong> 접힘 · 현재 ${(winStart + 1).toLocaleString()}~${winEnd.toLocaleString()}턴 표시 중 (전체 ${totalTurns.toLocaleString()}턴)</span>
            <div class="chat-hist-window-actions">
              <button type="button" class="btn sm soft" data-hist-prev="60">↑ 이전 60턴 더 보기</button>
              <button type="button" class="btn sm" data-hist-first="1">프롤로그 · 1턴</button>
              <button type="button" class="btn sm" data-hist-jump="1">턴 번호 이동…</button>
            </div>
          </div>`;
      }
      if (winEnd < totalTurns) {
        bottomWindowBarHtml = `
          <div class="chat-hist-window-bar is-bottom" id="chatHistoryNextBar">
            <span>이후 대화 <strong>${(totalTurns - winEnd).toLocaleString()}개 턴</strong> 더 있음 (현재 ${(winStart + 1).toLocaleString()}~${winEnd.toLocaleString()}턴)</span>
            <div class="chat-hist-window-actions">
              <button type="button" class="btn sm soft" data-hist-next="60">↓ 다음 60턴 더 보기</button>
              <button type="button" class="btn sm primary" data-hist-latest="1">⚡ 최신 대화(${totalTurns.toLocaleString()}턴)로 이동</button>
            </div>
          </div>`;
      }
    }

    const cvCutoffIdx = renderIndices.length > 8 ? renderIndices[renderIndices.length - 6] : -1;
    const turnHtml = renderIndices
      .map((tIdx) => {
        const turn = allTurns[tIdx];
        if (!turn) return '';
        const parts = [];
        const isLastTurn = tIdx === totalTurns - 1;
        const cvCls = !findQ && tIdx < cvCutoffIdx ? 'is-cv-auto' : '';
        if (turn.user && turn.user.content) {
          const uHit = Boolean(findQ && turn.user.content.toLowerCase().includes(findQ));
          const isEditingUser = state.editingMsg?.roomId === room.id && state.editingMsg?.turnIdx === tIdx && state.editingMsg?.role === 'user';
          if (isEditingUser) {
            parts.push(`
              <div class="msg-row user" data-turn-idx="${tIdx}">
                <div class="msg-inline-editor">
                  <textarea class="inp" id="inpInlineMsgEdit" rows="4">${esc(state.editingMsg.draft ?? turn.user.content)}</textarea>
                  <div class="msg-inline-editor-foot">
                    <button type="button" class="btn sm" data-inline-edit-cancel="1">취소</button>
                    <button type="button" class="btn sm soft" data-inline-edit-resubmit="${tIdx}">수정 후 다시 받기</button>
                    <button type="button" class="btn sm primary" data-inline-edit-save="${tIdx}:user">저장</button>
                  </div>
                </div>
              </div>`);
          } else {
            const uRes = R.renderMarkdown(turn.user.content, {
              mode: state.prefs.renderMode,
              highlightDialogue: useDlgHl,
              applyMacro: true,
              ctx: macroCtx,
              story,
            });
            parts.push(`
              <div class="msg-row user ${cvCls} ${uHit ? 'search-hit' : ''}" data-turn-idx="${tIdx}">
                <div class="user-msg-line">
                  <div class="user-bubble">${uRes.html}</div>
                  ${
                    persona?.avatarUrl
                      ? `<img src="${esc(persona.avatarUrl)}" alt="${esc(persona.name || '나')}" class="user-persona-avatar" data-zoom="1" title="${esc(persona.name || '나')}">`
                      : ''
                  }
                </div>
                <div class="msg-footer">
                  <div class="msg-actions">
                    ${findQ ? `<button type="button" class="act-btn" data-jump-turn-ctx="${tIdx}"><span>#${tIdx}턴 문맥 열기</span></button>` : ''}
                    <button type="button" class="act-btn ico-only" data-edit-user="${tIdx}" title="메시지 수정" aria-label="메시지 수정">${UI_ICONS.edit}</button>
                    <button type="button" class="act-btn ico-only" data-copy-user="${tIdx}" title="메시지 복사" aria-label="메시지 복사">${UI_ICONS.copy}</button>
                    <button type="button" class="act-btn ico-only" data-user-more="${tIdx}" title="더보기" aria-label="더보기">${UI_ICONS.more}</button>
                  </div>
                </div>
              </div>`);
          }
        }

        const replies = turn.replies || [];
        if (!replies.length && !turn.failure && turn.user?.content && !findQ) {
          parts.push(`
            <div class="msg-row assistant gen-fail-row" data-turn-idx="${tIdx}">
              <div class="gen-fail-actions">
                <button type="button" class="btn sm" data-retry-turn="${tIdx}" ${state.busyAbort ? 'disabled' : ''}>답변 받기</button>
              </div>
            </div>`);
        }
        if (replies.length) {
          const rIdx = Math.min(replies.length - 1, Math.max(0, Number(turn.activeIdx) || 0));
          const rep = replies[rIdx];
          const aHit = Boolean(findQ && (rep.content || '').toLowerCase().includes(findQ));
          const isEditingAi = state.editingMsg?.roomId === room.id && state.editingMsg?.turnIdx === tIdx && state.editingMsg?.role === 'assistant';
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
            ? `${rep.usage.modelLabel} / 입력 ${(rep.usage.inputTokens || 0).toLocaleString()}${
                rep.usage.cachedTokens ? ` (캐시 ${rep.usage.cachedTokens.toLocaleString()} 적중)` : ''
              } / 출력 ${(rep.usage.outputTokens || 0).toLocaleString()}${
                rep.usage.thoughtTokens ? ` (추론 ${rep.usage.thoughtTokens.toLocaleString()})` : ''
              } 토큰`
            : '이번 턴 사용량 및 금액 확인';

          const leftActionsHtml = `${
            findQ ? `<button type="button" class="act-btn" data-jump-turn-ctx="${tIdx}"><span>#${tIdx}턴 문맥 열기</span></button>` : ''
          }
          ${
            !inCrack && !turn.prologue && rep.usage
              ? `<button type="button" class="act-btn act-pc" data-open-usage="${tIdx}" title="${esc(costTitle)}">${UI_ICONS.coin}<span>${esc(
                  costBadgeText
                )}</span></button>`
              : ''
          }
          ${
            replies.length > 1
              ? `<button type="button" class="act-btn ico-only" data-prev-rep="${tIdx}" title="이전 답변" aria-label="이전 답변">${UI_ICONS.chevronLeft}</button>
                 <span class="msg-badge">${rIdx + 1}/${replies.length}</span>
                 <button type="button" class="act-btn ico-only" data-next-rep="${tIdx}" title="다음 답변" aria-label="다음 답변">${UI_ICONS.chevronRight}</button>`
              : ''
          }
          ${
            !turn.prologue
              ? `<button type="button" class="act-btn" data-rewrite="${tIdx}" title="원하는 방향으로 다시 쓰기">${UI_ICONS.rewrite}<span>다시 쓰기</span></button>`
              : ''
          }
          ${
            isLastTurn && !state.busyAbort
              ? `<button type="button" class="act-btn act-pc" data-continue-turn="${tIdx}" title="내 대사 없이 다음 장면 이어쓰기">${UI_ICONS.continuePlay}<span>이어쓰기</span></button>`
              : ''
          }`;

          parts.push(`
            <div class="msg-row assistant ${cvCls} ${aHit ? 'search-hit' : ''}" id="aiTurnCard_${tIdx}" data-turn-idx="${tIdx}" data-message-key="dc_${esc(
            turn.id || `t${tIdx}`
          )}_${esc(rep.id || `r${rIdx}`)}">
              <div class="ai-card" id="aiCardBody_${tIdx}">
                ${
                  isEditingAi
                    ? `<div class="msg-inline-editor">
                        <textarea class="inp" id="inpInlineMsgEdit" rows="10">${esc(state.editingMsg.draft ?? rep.content)}</textarea>
                        <div class="msg-inline-editor-foot">
                          <button type="button" class="btn sm" data-inline-edit-cancel="1">취소</button>
                          <button type="button" class="btn sm primary" data-inline-edit-save="${tIdx}:assistant">저장</button>
                        </div>
                      </div>`
                    : `<div class="ai-md-slot">${aRes.html}</div>`
                }
                ${illustHtml}
                ${cmtHtml}
              </div>
              <div class="msg-footer" ${rep.pending ? 'hidden' : ''}>
                <div class="msg-actions">
                  ${leftActionsHtml}
                </div>
                <div class="msg-actions" style="margin-left:auto">
                  <span class="msg-badge act-pc" title="표시 본문 글자 수 (숨김 상태주석 및 이미지 태그 제외)">${aRes.charCount.toLocaleString()}자${sentAtText ? ` / ${esc(sentAtText)}` : ''}</span>
                  <button type="button" class="act-btn ico-only" data-copy-ai="${tIdx}" title="답변 복사" aria-label="답변 복사">${UI_ICONS.copy}</button>
                  ${!turn.prologue ? `<button type="button" class="act-btn ico-only" data-reroll="${tIdx}" title="재생성" aria-label="재생성">${UI_ICONS.refresh}</button>` : ''}
                  <button type="button" class="act-btn ico-only" data-more-turn="${tIdx}:${rIdx}:${aRes.comments.length}" title="더보기" aria-label="더보기">${UI_ICONS.more}</button>
                </div>
              </div>
            </div>`);
        }
        if (turn.failure && !replies.some((r) => r.pending)) {
          parts.push(
            buildGenFailureHtml(turn, tIdx, (txt) =>
              R.renderMarkdown(txt, {
                mode: state.prefs.renderMode,
                highlightDialogue: useDlgHl,
                applyMacro: true,
                ctx: macroCtx,
                story,
              }).html
            )
          );
        }
        return [tIdx, parts.join('\n')];
      });

    paintChatRows(streamEl, room.id, [['top', topWindowBarHtml], ...turnHtml, ['bottom', bottomWindowBarHtml]]);

    const searchCntLbl = $('lblRoomSearchCnt');
    if (searchCntLbl) searchCntLbl.textContent = findQ ? `${hitCnt}건` : '';

    syncAmbient();

    if (state.drawerOpen) {
      $('chatDrawer').hidden = false;
      if ($('chatDrawerBackdrop')) $('chatDrawerBackdrop').hidden = false;
      renderChatDrawer();
    } else {
      $('chatDrawer').hidden = true;
      if ($('chatDrawerBackdrop')) $('chatDrawerBackdrop').hidden = true;
    }

    if (state.liveGenStatus && state.liveGenStatus.roomId === room.id) {
      syncLiveGenStatusBadge();
    }
    syncSendButtonState();

    // 크랙 페인터 인라인 문단 캐러셀 및 하단 삽화 버튼 마운트
    FX.Painter?.scan?.({ room, story }).catch(() => {});

    if (state.chatStick) pinChatToBottom();
    else if (openAtTop) scrollEl.scrollTop = 0;
    else restoreChatAnchor(scrollEl, keepAnchor);
    noteReadingSpot();
    resumeRelayReply();
  }

  // 받는 중에 나갔던 답변을 구글 스크립트에서 가져온다. 결과만 묻기 때문에 새로 결제되지 않는다.
  const relayTried = new Set();
  function resumeRelayReply() {
    const room = state.nav === 'chatroom' ? state.rooms.find((r) => r.id === state.activeRoomId) : null;
    const idx = (room?.turns || []).length - 1;
    const jobId = room?.turns?.[idx]?.failure?.relayJob;
    if (!jobId || state.busyAbort || document.visibilityState === 'hidden' || relayTried.has(jobId)) return;
    relayTried.add(jobId);
    setTimeout(() => executeChatTurn({ rerollTurnIdx: idx, relayOnly: true }), 0);
  }
  const retryRelayReply = () => {
    relayTried.clear();
    resumeRelayReply();
  };
  document.addEventListener('visibilitychange', retryRelayReply);
  window.addEventListener('online', retryRelayReply);

  // ---------- 대화 그리기 ----------
  // 이미지를 새로 만들면 잠깐 높이가 0이 되어 화면이 흔들린다. 그래서 내용이 같은 요소는 버리지 않고 그대로 둔다.
  const IMG_DIMS_KEY = 'dearest_img_dims_v1';
  const imgDims = (() => {
    try {
      return new Map(JSON.parse(localStorage.getItem(IMG_DIMS_KEY) || '[]'));
    } catch (_) {
      return new Map();
    }
  })();
  let imgDimsTimer = 0;
  const imgDimKey = (src) => (src.length > 300 ? `${src.length}:${src.slice(-60)}` : src);

  function rememberImgSize(img) {
    const src = img.getAttribute('src') || '';
    if (!src || !img.naturalWidth || !img.naturalHeight || !img.closest('.cm-illust')) return;
    img.setAttribute('width', img.naturalWidth);
    img.setAttribute('height', img.naturalHeight);
    const key = imgDimKey(src);
    const known = imgDims.get(key);
    if (known && known[0] === img.naturalWidth && known[1] === img.naturalHeight) return;
    imgDims.set(key, [img.naturalWidth, img.naturalHeight]);
    clearTimeout(imgDimsTimer);
    imgDimsTimer = setTimeout(() => {
      try {
        localStorage.setItem(IMG_DIMS_KEY, JSON.stringify([...imgDims].slice(-600)));
      } catch (_) {}
    }, 1000);
  }

  // 크기를 아는 이미지는 뜨기 전에도 자리를 잡아 둔다
  function parseChatHtml(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    for (const img of tpl.content.querySelectorAll('.cm-illust img')) {
      const d = imgDims.get(imgDimKey(img.getAttribute('src') || ''));
      if (!d) continue;
      img.setAttribute('width', d[0]);
      img.setAttribute('height', d[1]);
    }
    return tpl.content;
  }

  const sameAttrs = (a, b) =>
    a.attributes.length === b.attributes.length && [...a.attributes].every((x) => b.getAttribute(x.name) === x.value);

  function morphChildren(from, to) {
    const olds = [...from.childNodes];
    const news = [...to.childNodes];
    news.forEach((n, i) => {
      const o = olds[i];
      if (!o) from.appendChild(n);
      else if (o.isEqualNode(n)) return;
      else if (o.nodeType === 3 && n.nodeType === 3) o.data = n.data;
      else if (o.nodeType === 1 && n.nodeType === 1 && o.tagName === n.tagName && o.tagName !== 'IMG' && sameAttrs(o, n)) morphChildren(o, n);
      else o.replaceWith(n);
    });
    olds.slice(news.length).forEach((o) => o.remove());
  }

  const paintReplySlot = (slot, html) => morphChildren(slot, parseChatHtml(html));

  // 버튼만 바뀐 답변은 본문을 옮겨 쓴다. 크랙 페인터가 본문에 끼운 삽화도 같이 옮겨진다.
  function keepReplyBody(oldRows, frag) {
    for (const row of oldRows) {
      const key = row.dataset?.messageKey;
      const oldMd = key && row.querySelector('.ai-md-slot > .crack-md');
      const fresh = oldMd && [...frag.children].find((x) => x.dataset.messageKey === key);
      const newMd = fresh?.querySelector('.ai-md-slot > .crack-md');
      if (!newMd) continue;
      const fig = oldMd.querySelector(':scope > .kp-figure');
      if (fig) {
        const next = fig.nextSibling;
        fig.remove();
        const same = oldMd.isEqualNode(newMd);
        oldMd.insertBefore(fig, next);
        if (!same) continue;
      } else {
        morphChildren(oldMd, newMd);
      }
      newMd.replaceWith(oldMd);
    }
  }

  let chatRows = { roomId: '', map: new Map() };
  function paintChatRows(streamEl, roomId, entries) {
    const old = chatRows.roomId === roomId ? chatRows.map : new Map();
    const map = new Map();
    const wanted = [];
    for (const [key, html] of entries) {
      if (!html) continue;
      const prev = old.get(key);
      const intact = prev && prev.nodes.every((n) => n.parentNode === streamEl);
      let nodes;
      // 수정 창은 입력 중인 상태가 있어 늘 새로 만든다
      if (intact && prev.html === html && !html.includes('msg-inline-editor')) nodes = prev.nodes;
      else {
        const frag = parseChatHtml(html);
        if (intact) keepReplyBody(prev.nodes, frag);
        nodes = [...frag.children];
      }
      map.set(key, { html, nodes });
      wanted.push(...nodes);
    }
    const keep = new Set(wanted);
    for (const n of [...streamEl.childNodes]) if (!keep.has(n)) n.remove();
    let at = streamEl.firstChild;
    for (const n of wanted) {
      if (n === at) at = at.nextSibling;
      else streamEl.insertBefore(n, at);
    }
    chatRows = { roomId, map };
    if (state.editingMsg) fitEditors(streamEl);
  }

  // ---------- 대화 스크롤 ----------
  // chatStick이 켜져 있는 동안에는 이미지, 글꼴, 스트리밍, 키보드로 높이가 바뀌어도 최하단을 유지한다.
  // 새로 받는 답변(readFrom)은 첫머리가 화면 위에 닿으면 멈춘다. 그 뒤로는 사용자가 움직일 때만 움직인다.
  function pinChatToBottom() {
    const sc = $('chatScrollArea');
    if (!sc) return;
    const head = state.readFrom?.roomId === state.activeRoomId ? $(`aiTurnCard_${state.readFrom.turnIdx}`) : null;
    const headTop = head ? sc.scrollTop + head.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8 : Infinity;
    if (headTop < sc.scrollHeight - sc.clientHeight - 1) {
      state.chatStick = false;
      if (headTop > sc.scrollTop) sc.scrollTop = headTop;
    } else {
      sc.scrollTop = sc.scrollHeight;
    }
    state._pinTop = sc.scrollTop;
    noteReadingSpot();
    syncScrollFab();
  }

  // 지금 읽고 있을 만한 줄(화면 위쪽 3분의 1)을 기억해 둔다. 그 위쪽 높이가 바뀌면 밀린 만큼 되돌린다.
  let readingSpot = null;
  function noteReadingSpot() {
    const sc = $('chatScrollArea');
    const inner = $('chatMessages');
    readingSpot = null;
    if (!sc || !inner || state.chatStick) return;
    const box = sc.getBoundingClientRect();
    if (!box.height) return;
    let el = null;
    for (const part of [0.33, 0.37, 0.28, 0.45, 0.2, 0.55, 0.1]) {
      const hit = document.elementsFromPoint(box.left + box.width / 2, box.top + box.height * part).find((x) => x !== inner && inner.contains(x));
      const block = hit?.closest('.crack-md > *');
      el = block || el || hit?.closest('.msg-row') || null;
      if (block) break;
    }
    // 대화 안에서의 위치라서 스크롤해도 바뀌지 않는다. 바뀌었다면 위쪽 내용이 늘거나 준 것이다
    if (el) readingSpot = { el, pos: el.getBoundingClientRect().top - box.top + sc.scrollTop };
  }
  function holdReadingSpot() {
    const sc = $('chatScrollArea');
    if (!sc || state.chatStick || !readingSpot?.el.isConnected) return;
    const pos = readingSpot.el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
    const moved = pos - readingSpot.pos;
    if (Math.abs(moved) < 1) return;
    readingSpot.pos = pos;
    sc.scrollTop += moved;
  }

  function captureChatAnchor(sc) {
    if (!sc) return null;
    const top = sc.getBoundingClientRect().top;
    for (const row of sc.querySelectorAll('.msg-row[data-turn-idx]')) {
      if (row.getBoundingClientRect().bottom > top + 1) {
        const slot = row.querySelector('.ai-md-slot');
        return {
          turn: row.dataset.turnIdx,
          isUser: row.classList.contains('user'),
          slot: Boolean(slot),
          offset: (slot || row).getBoundingClientRect().top - top,
        };
      }
    }
    return null;
  }

  function restoreChatAnchor(sc, anchor) {
    if (!sc || !anchor) return;
    const row = sc.querySelector(`.msg-row${anchor.isUser ? '.user' : ':not(.user)'}[data-turn-idx="${anchor.turn}"]`);
    if (!row) return;
    const el = (anchor.slot && row.querySelector('.ai-md-slot')) || row;
    sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - anchor.offset;
  }

  function syncScrollFab() {
    const sc = $('chatScrollArea');
    const fab = $('btnScrollBottom');
    if (!sc || !fab) return;
    const dist = sc.scrollHeight - sc.scrollTop - sc.clientHeight;
    fab.hidden = state.roomWinEnd === null && (state.chatStick || dist < 160);
  }

  function setupChatScroll() {
    const sc = $('chatScrollArea');
    const inner = $('chatMessages');
    if (!sc || !inner) return;
    let lastTop = sc.scrollTop;
    let touchY = null;
    const release = () => {
      if (sc.scrollHeight > sc.clientHeight + 4 && sc.scrollTop > 0) state.chatStick = false;
    };
    sc.addEventListener('scroll', () => {
      const dist = sc.scrollHeight - sc.scrollTop - sc.clientHeight;
      if (dist <= 4 && state.roomWinEnd === null && !state.roomMsgSearch?.trim() && !state.editingMsg) state.chatStick = true;
      // 앱이 내린 것과 사용자가 바로 올린 것이 한 번의 신호로 합쳐져 오기도 해서, 마지막으로 내린 자리와도 비교한다
      else if (sc.scrollTop < lastTop - 1 || (state.chatStick && sc.scrollTop < (state._pinTop || 0) - 1)) state.chatStick = false;
      holdReadingSpot();
      lastTop = sc.scrollTop;
      noteReadingSpot();
      syncScrollFab();
    }, { passive: true });
    inner.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') rememberImgSize(e.target); }, true);
    sc.addEventListener('wheel', (e) => { if (e.deltaY < 0) release(); }, { passive: true });
    sc.addEventListener('touchstart', (e) => { touchY = e.touches[0]?.clientY ?? null; }, { passive: true });
    sc.addEventListener('touchmove', (e) => {
      const y = e.touches[0]?.clientY;
      if (touchY !== null && y > touchY + 3) release();
    }, { passive: true });
    const ro = new ResizeObserver(() => {
      // 방금 위로 올린 움직임의 scroll 이벤트가 아직 안 왔을 수 있다. 내용이 줄어 밀린 게 아니면 사용자가 올린 것이다.
      const max = sc.scrollHeight - sc.clientHeight;
      if (state.chatStick && sc.scrollTop < state._pinTop - 1 && max >= state._pinTop - 1) state.chatStick = false;
      if (state.nav === 'chatroom' && state.chatStick) pinChatToBottom();
      else {
        holdReadingSpot();
        if (!readingSpot?.el.isConnected) noteReadingSpot();
        syncScrollFab();
      }
    });
    ro.observe(sc);
    ro.observe(inner);
  }

  // ---------- 생성 실패 표시 ----------
  function describeGenFailure(f) {
    const st = Number(f?.status) || 0;
    switch (f?.kind) {
      case 'aborted':
        return { title: '생성을 멈췄어요.', desc: '' };
      case 'interrupted':
        return { title: '답변을 받는 중에 앱이 닫혔어요.', desc: '보낸 메시지는 그대로 남아 있습니다.' };
      case 'empty':
        return { title: 'AI가 빈 답변을 보냈어요.', desc: '다시 시도하거나 다른 모델로 바꿔 보세요.' };
      case 'relay-gone':
        return { title: '받아 둔 답변을 찾지 못했어요.', desc: '다시 시도하면 새로 요청합니다.' };
      case 'flex-busy':
        return {
          title: '반값 등급에 지금 자리가 없어요.',
          desc: `잠시 뒤 다시 시도하거나 모델을 Gemini 4 Carbon으로 바꿔 주세요. (HTTP ${st})`,
        };
      case 'network':
        return {
          title: f.partial ? '답변을 받는 중에 연결이 끊겼어요.' : '연결이 끊겨 답변을 받지 못했어요.',
          desc: f.wasHidden
            ? '생성 중에 화면이 꺼지거나 다른 앱으로 이동하면 연결이 끊길 수 있습니다.'
            : navigator.onLine === false
            ? '인터넷 연결을 확인한 뒤 다시 시도해 주세요.'
            : '네트워크 상태를 확인한 뒤 다시 시도해 주세요.',
        };
      default: {
        // 기억 전체 전달이 모델의 입력 한도를 넘은 경우. 실제 한도 숫자는 제공자 문구에 들어 있어 그대로 보여 준다
        if (/context.{0,24}(length|limit|window)|prompt is too long|input.{0,20}too long|maximum.{0,20}tokens/i.test(String(f?.detail || ''))) {
          return {
            title: '보낸 기억과 대화가 이 모델이 받을 수 있는 길이를 넘었어요.',
            desc: `기억은 지워지지 않았습니다. 기억 상한을 줄이거나 선별 전달로 바꾼 뒤 다시 시도해 주세요. ${f.detail}`,
          };
        }
        const title =
          st === 401 || st === 403
            ? 'API 키를 확인해 주세요.'
            : st === 402
            ? 'API 잔액이 부족합니다.'
            : st === 429
            ? '요청이 많아 잠시 제한됐어요.'
            : 'AI 제공자가 요청을 처리하지 못했어요.';
        return { title, desc: [f?.detail, st ? `(HTTP ${st})` : ''].filter(Boolean).join(' ') };
      }
    }
  }

  function buildGenFailureHtml(turn, tIdx, renderMd) {
    const f = turn.failure;
    const { title, desc } = describeGenFailure(f);
    return `
      <div class="msg-row assistant gen-fail-row" data-turn-idx="${tIdx}" role="status">
        ${f.partial ? `<div class="ai-card gen-fail-partial"><div class="ai-md-slot">${renderMd(f.partial)}</div></div>` : ''}
        <div class="gen-fail-card">
          <p class="gen-fail-title">${esc(title)}</p>
          ${desc ? `<p class="gen-fail-desc">${esc(desc)}</p>` : ''}
          <div class="gen-fail-actions">
            <button type="button" class="btn sm primary" data-retry-turn="${tIdx}" ${state.busyAbort ? 'disabled' : ''}>다시 시도</button>
            ${f.partial ? `<button type="button" class="btn sm" data-keep-partial="${tIdx}">받은 데까지 남기기</button>` : ''}
            ${turn.user?.content ? `<button type="button" class="btn sm" data-edit-user="${tIdx}">메시지 수정</button>` : ''}
            ${(turn.replies || []).length ? `<button type="button" class="btn sm" data-dismiss-failure="${tIdx}">닫기</button>` : ''}
          </div>
        </div>
      </div>`;
  }

  // 생성 중에 화면이 자동으로 꺼져 연결이 끊기는 것을 막는다. 지원하지 않는 브라우저에서는 아무 일도 하지 않는다.
  function holdScreenAwake() {
    let lock = null;
    let released = false;
    let wasHidden = document.visibilityState === 'hidden';
    const acquire = async () => {
      if (released || document.visibilityState !== 'visible' || !navigator.wakeLock?.request) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (released) lock.release().catch(() => {});
      } catch (_) {}
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') wasHidden = true;
      else acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    acquire();
    return {
      wasHidden: () => wasHidden,
      release: () => {
        released = true;
        document.removeEventListener('visibilitychange', onVis);
        lock?.release?.().catch(() => {});
      },
    };
  }

  function toGenFailure(err, { partial = '', model = '', wasHidden = false } = {}) {
    const aborted = err?.name === 'AbortError';
    return {
      kind: aborted ? 'aborted' : err?.kind || 'api',
      detail: aborted ? '' : String(err?.kind === 'network' ? err.detail || '' : err?.message || err).slice(0, 400),
      status: Number(err?.status) || 0,
      partial: String(partial || err?.partial || '').trim(),
      model,
      wasHidden,
      at: Date.now(),
    };
  }

  function removeReply(turn, rep, prevActiveIdx) {
    const i = turn.replies.indexOf(rep);
    if (i >= 0) turn.replies.splice(i, 1);
    turn.activeIdx = Math.max(0, Math.min(turn.replies.length - 1, prevActiveIdx));
  }

  // 다시 쓰기: 빠른 창, RP 도우미, 답변 메뉴가 모두 이 함수를 쓴다.
  async function runRewriteOnTurn({ room, story, persona, turnIdx, level, direction = '', engineOverride = '' }) {
    if (state.busyAbort) return;
    const turn = room.turns[turnIdx];
    const prevActiveIdx = Math.max(0, Number(turn?.activeIdx) || 0);
    const draftText = turn?.replies?.[prevActiveIdx]?.content || '';
    if (!draftText.trim()) {
      toast('다시 쓸 AI 답변이 아직 없습니다.', 'warn');
      return;
    }
    const repObj = { id: S.uid('rep'), content: '', pending: true, model: '', createdAt: Date.now(), illustrations: [] };
    const abortCtrl = new AbortController();
    state.busyAbort = abortCtrl;
    state.liveGenRoom = room;
    const awake = holdScreenAwake();
    turn.replies.push(repObj);
    turn.activeIdx = turn.replies.length - 1;
    setBusyState(true);
    state.readFrom = { roomId: room.id, turnIdx };
    renderActiveChatRoom();
    injectTypingBadge(turnIdx, '답변을 다시 쓰고 있어요…');
    try {
      const res = await RP.rewriteTurnReply({
        story,
        room,
        persona,
        prefs: state.prefs,
        secrets: state.secrets,
        turnIndex: turnIdx,
        level,
        direction,
        draftText,
        engineOverride,
        onChunk: (partial) => {
          repObj.content = partial;
          const slot = document.querySelector(`#aiCardBody_${turnIdx} .ai-md-slot`);
          if (slot) {
            paintReplySlot(slot, R.renderMarkdown(partial, {
              mode: state.prefs.renderMode,
              highlightDialogue: Boolean(state.prefs.dialogueHighlight),
              applyMacro: true,
              ctx: { userName: persona.name || '유저', charName: story.title || '캐릭터' },
              story,
            }).html);
          }
        },
        signal: abortCtrl.signal,
      });
      const text = (res.text || '').trim();
      if (!text) throw Object.assign(new Error('AI가 빈 답변을 보냈어요.'), { kind: 'empty' });
      repObj.content = text;
      repObj.model = res.modelName;
      repObj.createdAt = Date.now();
      if (res.usage) repObj.usage = { ...res.usage, taskKind: 'rewrite' };
      delete repObj.pending;
      await reconcileMemory(room, turnIdx, 'reroll');
      room.updatedAt = (await S.saveRoom(room)).updatedAt;
      upsertRoomInState(room);
    } catch (err) {
      // 원래 답변이 그대로 있으므로 실패한 시도만 걷어낸다
      removeReply(turn, repObj, prevActiveIdx);
      const { title, desc } = describeGenFailure(toGenFailure(err, { wasHidden: awake.wasHidden() }));
      toast(err?.name === 'AbortError' ? '다시 쓰기를 멈췄어요.' : `${title} ${desc}`.trim(), err?.name === 'AbortError' ? 'info' : 'err', 4000);
    } finally {
      awake.release();
      state.liveGenRoom = null;
      setBusyState(false);
      renderActiveChatRoom();
    }
  }

  function injectTypingBadge(turnIdx, labelText = '이야기를 이어 쓰고 있어요…') {
    const card = document.getElementById(`aiCardBody_${turnIdx}`);
    if (!card || document.getElementById(`pxTyping_${turnIdx}`)) return;
    const badge = document.createElement('div');
    badge.className = 'pixel-typing-badge';
    badge.id = `pxTyping_${turnIdx}`;
    badge.innerHTML = `<img src="./icons/theme/${getThemeMascotKey()}_02.png" alt=""><span>${esc(labelText)}</span>`;
    card.prepend(badge);
  }

  function setBusyState(busy) {
    const btn = $('btnSendChat');
    const ico = $('icoSend');
    const lbl = $('lblSendBtn');
    if (!btn || !ico) return;
    if (busy) {
      btn.classList.add('stop');
      btn.classList.remove('is-disabled');
      btn.disabled = false;
      btn.title = '생성 중지';
      if (lbl) lbl.textContent = '중지';
      ico.innerHTML = `<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>`;
    } else {
      btn.classList.remove('stop');
      btn.title = '메시지 보내기';
      if (lbl) lbl.textContent = '보내기';
      ico.innerHTML = `<path d="M8 5.5v13l10.5-6.5L8 5.5z" fill="currentColor"/>`;
      state.busyAbort = null;
      syncSendButtonState();
    }
  }

  // 직접 쓴 (OOC: …) 줄을 말풍선에 안 보이는 줄로 바꾼다 (원본 normalizeOutgoingSocketFrame)
  const hideOocLines = (text) => window.DearestRphOriginals.ooc.normalize(text, { convertVisibleOoc: state.prefs.rphAutoHideSend !== false });

  async function executeChatTurn({ userText = '', isContinue = false, rerollTurnIdx = null, relayOnly = false, onStarted = null } = {}) {
    // 이미 생성 중이면 새 요청을 만들지 않는다. 중지는 보내기 버튼이 따로 처리한다.
    if (state.busyAbort) return;
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const { room, story, persona } = ctxObj;
    const macroCtx = { userName: persona.name || '유저', charName: story.title || '캐릭터' };

    autoPickAvailableModelIfNeeded();
    let spec;
    try {
      spec = L.resolveModelSpec(state.prefs.activeModel, state.prefs, state.secrets, room.id);
    } catch (err) {
      toast(err.message || '먼저 [설정 → API]에서 OpenRouter API 키를 입력해 주세요.', 'warn', 3600);
      openSettingsModal('api');
      return;
    }

    let targetTurnIndex;
    let payloadRoomSnap;

    if (rerollTurnIdx !== null) {
      targetTurnIndex = rerollTurnIdx;
      const existing = room.turns[targetTurnIndex];
      if (!existing) return;
      payloadRoomSnap = { ...room, turns: room.turns.slice(0, targetTurnIndex) };
      userText = existing.user?.content || '';
      isContinue = !userText;
    } else {
      // 이어쓰기가 실패해 아무 내용도 없이 남은 턴은 다음 전송 때 정리한다
      const tail = room.turns[room.turns.length - 1];
      if (tail && !tail.prologue && !tail.user?.content && !(tail.replies || []).length) room.turns.pop();
      payloadRoomSnap = { ...room, turns: (room.turns || []).slice() };
      room.turns.push({
        id: S.uid('turn'),
        prologue: false,
        user: userText ? { content: userText, createdAt: Date.now() } : null,
        activeIdx: 0,
        replies: [],
      });
      targetTurnIndex = room.turns.length - 1;
      state.roomWinEnd = null;
      if (targetTurnIndex - (state.roomWinStart || 0) > 160) {
        state.roomWinStart = Math.max(0, room.turns.length - 36);
      }
    }

    const targetTurn = room.turns[targetTurnIndex];
    const prevActiveIdx = Math.max(0, Number(targetTurn.activeIdx) || 0);
    const hadReplies = (targetTurn.replies || []).length > 0;
    const relayResumeId = targetTurn.failure?.relayJob || '';
    delete targetTurn.failure;

    // pending인 동안에는 답변으로 취급하지 않는다. 앱이 도중에 종료되면 다음에 열 때 실패 상태로 바뀐다.
    const repObj = {
      id: S.uid('rep'),
      content: '',
      pending: true,
      model: spec.providerName,
      createdAt: Date.now(),
      illustrations: [],
    };
    targetTurn.replies = targetTurn.replies || [];
    targetTurn.replies.push(repObj);
    targetTurn.activeIdx = targetTurn.replies.length - 1;

    const allModelsNow = L.listSelectableModels(state.prefs, state.secrets) || [];
    const activeModelMeta = allModelsNow.find((m) => m.value === state.prefs.activeModel);
    const liveModelLabel = activeModelMeta?.shortName || spec.model || spec.providerName || 'AI';

    const abortCtrl = new AbortController();
    state.busyAbort = abortCtrl;
    state.liveGenRoom = room;
    state.liveGenStatus = {
      roomId: room.id,
      turnIdx: targetTurnIndex,
      modelName: liveModelLabel,
      phase: 'connecting',
      thoughtChars: 0,
      visibleChars: 0,
      startedAt: Date.now(),
    };
    setBusyState(true);
    const awake = holdScreenAwake();
    const liveTickTimer = setInterval(() => {
      if (state.liveGenStatus) syncLiveGenStatusBadge();
    }, 1000);

    onStarted?.();
    state.readFrom = { roomId: room.id, turnIdx: targetTurnIndex };
    // 받아 둔 답변을 가져올 때는 사용자가 보던 자리를 옮기지 않는다
    renderActiveChatRoom({ scrollToBottom: !relayOnly && targetTurnIndex === room.turns.length - 1 });
    syncLiveGenStatusBadge();

    const nowTurnAt = Date.now();
    if (room._lastTurnSentAt && nowTurnAt > room._lastTurnSentAt) {
      const gap = nowTurnAt - room._lastTurnSentAt;
      room._lastTurnGapMs = gap;
      room._avgTurnIntervalMs = room._avgTurnIntervalMs
        ? Math.round(room._avgTurnIntervalMs * 0.6 + gap * 0.4)
        : gap;
      payloadRoomSnap._lastTurnGapMs = room._lastTurnGapMs;
      payloadRoomSnap._avgTurnIntervalMs = room._avgTurnIntervalMs;
    }
    room._lastTurnSentAt = nowTurnAt;

    // 모바일에서 앱이 종료돼도 보낸 메시지가 사라지지 않도록 요청 전에 기기에 먼저 저장한다
    const preSave = S.saveRoom(room, { skipCloud: true }).catch((e) => console.warn('[chat] 전송 전 저장 실패', e));

    let streamErr = null;
    let cleanedReply = '';
    try {
      await RA.prepare({ room: payloadRoomSnap, input: userText, prefs: state.prefs, secrets: state.secrets });
      const payload = L.assemblePromptPayload({
        story,
        room: payloadRoomSnap,
        persona,
        prefs: state.prefs,
        spec,
        extraUserText: userText,
        isContinue,
      });
      if (payloadRoomSnap._rpFullBase) room._rpFullBase = payloadRoomSnap._rpFullBase;
      // 앱이 닫혀도 돌아와서 받을 수 있게 답변 번호를 방에 적어 둔다
      if (relayResumeId) repObj.relayJob = relayResumeId;
      Object.assign(payload, {
        relayResumeId,
        relayOnly,
        onRelayJob: async (jobId) => {
          if (jobId) repObj.relayJob = jobId;
          else delete repObj.relayJob;
          if (jobId) await S.saveRoom(room, { skipCloud: true }).catch(() => {});
        },
      });
      const slotEl = () => document.querySelector(`#aiCardBody_${targetTurnIndex} .ai-md-slot`);
      let lastPaint = 0;

      const askOnce = (prefs) => L.streamLlmCall(
        spec,
        payload,
        prefs,
        (raw) => {
          const partial = RP.tidyReply(raw, state.prefs);
          repObj.content = partial;
          if (state.liveGenStatus) {
            state.liveGenStatus.phase = 'writing';
            state.liveGenStatus.visibleChars = R.countVisibleProseChars(partial, { applyMacro: true, ctx: macroCtx });
          }
          const now = performance.now();
          if (now - lastPaint > 65) {
            lastPaint = now;
            syncLiveGenStatusBadge();
            const el = slotEl();
            if (el && state.activeRoomId === room.id) {
              paintReplySlot(el, R.renderMarkdown(partial, {
                mode: state.prefs.renderMode,
                highlightDialogue: Boolean(state.prefs.dialogueHighlight),
                applyMacro: true,
                ctx: macroCtx,
                story,
              }).html);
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
      cleanedReply = RP.tidyReply(await askOnce(state.prefs), state.prefs).trim();
      if (!cleanedReply && window.DearestRphGuides.tuningOf(state.prefs).retryOnFilter !== false) {
        // 빈 답에도 입력 요금은 붙으므로 사용량을 따로 남긴다
        if (L.streamLlmCall.lastUsage) S.recordUsageEntry({ ...L.streamLlmCall.lastUsage, taskKind: 'chat', ts: Date.now(), storyTitle: story.title || '', roomTitle: room.title || '' }).catch(() => {});
        payload.relayResumeId = '';
        cleanedReply = RP.tidyReply(await askOnce({ ...state.prefs, temperature: 0.92 }), state.prefs).trim();
      }
      if (!cleanedReply) {
        throw Object.assign(new Error('AI가 빈 답변을 보냈어요.'), { kind: 'empty' });
      }
    } catch (err) {
      streamErr = err;
      if (err?.name !== 'AbortError') console.error('[chat] 생성 실패', err?.kind || '', err?.status || '', err?.detail || err?.message, err);
    }

    const wasHidden = awake.wasHidden();
    awake.release();
    clearInterval(liveTickTimer);
    await preSave;

    if (streamErr) {
      const partial = repObj.content;
      if (streamErr.name === 'AbortError' && partial.trim()) {
        // 사용자가 직접 멈춘 경우에는 받은 데까지를 답변으로 남긴다
        repObj.content = partial.trim();
        repObj.stopped = true;
        delete repObj.pending;
      } else {
        removeReply(targetTurn, repObj, prevActiveIdx);
        targetTurn.failure = toGenFailure(streamErr, { partial, model: repObj.model, wasHidden });
        if (repObj.relayJob && targetTurn.failure.kind === 'network') targetTurn.failure.relayJob = repObj.relayJob;
      }
    } else {
      repObj.content = cleanedReply;
      repObj.createdAt = Date.now();
      delete repObj.pending;
      room.pendingOoc = '';
      if (hadReplies) await reconcileMemory(room, targetTurnIndex, 'reroll');
      if (L.streamLlmCall.lastUsage) {
        repObj.usage = {
          ...L.streamLlmCall.lastUsage,
          taskKind: 'chat',
          visibleChars: R.countVisibleProseChars(cleanedReply, { applyMacro: true, ctx: macroCtx }),
        };
        S.recordUsageEntry({
          ...repObj.usage,
          ts: repObj.createdAt,
          storyTitle: story.title || '',
          roomTitle: room.title || '',
        }).catch(() => {});
      }
    }

    // 생성 결과와 저장 결과는 따로 다룬다. 저장에 실패해도 받은 답변을 오류로 바꾸지 않는다.
    try {
      const saved = await S.saveRoom(room);
      room.updatedAt = saved.updatedAt;
      upsertRoomInState(room);
    } catch (e) {
      console.error('[chat] 저장 실패', e);
      toast('답변을 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.', 'err', 6000);
    }
    state.liveGenStatus = null;
    state.liveGenRoom = null;
    setBusyState(false);
    renderSidebarAndCounts();
    if (state.nav === 'chatroom' && state.activeRoomId === room.id) renderActiveChatRoom();
    if (streamErr) return;

    const rwSet = RP.rewriteSetup(state.prefs);
    if (rwSet.auto && !repObj.stopped) {
      await runRewriteOnTurn({ room, story, persona, turnIdx: targetTurnIndex, level: rwSet.level });
    }
    const shownReply = targetTurn.replies[targetTurn.activeIdx] || repObj;

    // 크랙 페인터 자동 삽화 생성 조건 체크 (켜져 있고 조건 충족 시 실행)
    const prevTurnObj = targetTurnIndex > 0 ? room.turns[targetTurnIndex - 1] : null;
    const prevTurnText = (prevTurnObj?.replies || [])[prevTurnObj?.activeIdx || 0]?.content || '';
    FX.Painter?.maybeAutoGenerateAfterReply?.(targetTurnIndex, prevTurnText, shownReply.content).catch(() => {});

    runAfterReplyCheck({ room, story, persona, turnIdx: targetTurnIndex, reply: shownReply }).catch((e) => {
      console.warn('[RP 도우미] 답변 확인', e);
      RP.recordRpError?.('답변과 기억 맞춰 보기', e);
    });

    RA.rank({ room, story, prefs: state.prefs, secrets: state.secrets });
    RA.tend({ room, prefs: state.prefs, secrets: state.secrets, live: () => state.activeRoomId === room.id });

    const autoPlan = RP.planAutoOrganize ? RP.planAutoOrganize(room, state.prefs) : null;
    if (autoPlan?.due && autoPlan.scope !== 'none') {
      const prevMemBackup = JSON.parse(JSON.stringify(room.rpMemory || RP.createEmptyMemory()));
      RP.organizeRoomMemory({
        story,
        room,
        persona,
        prefs: state.prefs,
        secrets: state.secrets,
        scope: autoPlan.scope,
        auto: true,
      })
        .then(async (res) => {
          const merged = RP.rebaseOrganizedMemory(prevMemBackup, room.rpMemory, res.memory);
          if (!merged) return;
          await RT.saveCheckpoint(room, prevMemBackup, merged, 'auto');
          room.rpMemory = merged;
          RP.settleLore(room);
          room._rpNeedsRefresh = false;
          room._rpRetryPending = false;
          room._rpRetryCount = 0;
          // 덜 받은 부분은 원래 정리할 차례에 이어서 한다. 매 턴 다시 요청하면 그만큼 비용이 든다
          room._rpRetryAtTurn = res.cut ? autoPlan.confirmedTurns + Math.min(autoPlan.rules.observeEvery, autoPlan.rules.memoryEvery) : 0;
          await S.saveRoom(room);
          if (state.nav === 'chatroom' && state.activeRoomId === room.id) {
            renderActiveChatRoom();
          }
        })
        .catch(async (e) => {
          console.warn('[Auto Long-Term Memory]', e);
          room._rpRetryCount = (Number(room._rpRetryCount) || 0) + 1;
          room._rpRetryPending = room._rpRetryCount <= 2;
          room._rpRetryAtTurn = autoPlan.confirmedTurns + (room._rpRetryCount >= 2 ? Math.max(4, autoPlan.rules.memoryEvery) : 1);
          await S.saveRoom(room).catch(() => {});
        });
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
    if (RP.ensureRoomRpFields) {
      RP.ensureRoomRpFields(room);
    } else {
      if (!room.rpMemory || typeof room.rpMemory !== 'object') {
        room.rpMemory = RP.createEmptyMemory();
      }
      if (!Array.isArray(room.rpMemory.summaryCards)) room.rpMemory.summaryCards = [];
      if (!Array.isArray(room.rpMemory.relations)) room.rpMemory.relations = [];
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
                        k.replace(/::/g, ' / ')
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

  // 실제 크랙 444px 대화 프로필 모달 (상위 스토리 정보/채팅방 스택 보존 + 신규 생성 시 즉시 선택 반영)
  function openCrackPersonaModal(room = null, onPicked = null, initialEditId = '', currentSelectedId = '') {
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
      if (currentSelectedId && state.personas.some((p) => p.id === currentSelectedId)) return currentSelectedId;
      if (room?.personaId && state.personas.some((p) => p.id === room.personaId)) return room.personaId;
      return (state.personas.find((p) => p.isDefault) || state.personas[0])?.id || '';
    };

    const paintPersonaModal = () => {
      if (editingPersona) {
        const ep = editingPersona;
        openModal(
          `
          <div class="modal-sheet cr-profile-modal">
            <div class="modal-header">
              <h2>${ep.id ? '프로필 수정' : '프로필 추가'}</h2>
              <button type="button" class="tbtn icon" id="btnCrPersonaBackList" title="${directEditOnly ? '닫기' : '목록으로'}">✕</button>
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
          </div>`,
          {
            key: directEditOnly ? 'persona-edit-direct' : 'persona-picker',
            onBeforeClose: ({ reason }) => {
              if (!directEditOnly && (reason === 'backdrop' || reason === 'esc')) {
                const dirty =
                  (($('inpCrPName')?.value || '').trim() !== (ep.name || '').trim()) ||
                  (($('inpCrPBio')?.value || '') !== (ep.profile || ''));
                if (dirty && !confirm('작성 중인 프로필 변경사항이 있습니다. 목록으로 돌아갈까요?')) {
                  return false;
                }
                editingPersona = null;
                paintPersonaModal();
                return false;
              }
              return true;
            },
          }
        );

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
          showUploadProgress({ title: '프로필 이미지 적용 중…', current: 0, total: 1, detail: f.name });
          try {
            ep.avatarUrl = await compressImageToDataUrl(f, 360, 0.88);
            paintPersonaModal();
            finishUploadProgress('프로필 이미지 적용 완료!', f.name, 3200);
          } catch (err) {
            failUploadProgress('프로필 이미지 적용 실패', err?.message || String(err));
          }
        };
        const backToList = () => {
          if (directEditOnly) {
            closeModal({ force: true });
            return;
          }
          editingPersona = null;
          paintPersonaModal();
        };
        $('btnCrPersonaBackList').onclick = backToList;
        $('btnCrCancelEdit').onclick = backToList;
        $('btnCrSavePersona').onclick = async () => {
          const wasNew = !ep.id;
          syncDraft();
          if (!ep.name) {
            toast('프로필 이름을 입력해 주세요.', 'warn');
            $('inpCrPName')?.focus();
            return;
          }
          $('btnCrSavePersona').disabled = true;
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
          if (room && (wasNew || !room.personaId || room.personaId === saved.id)) {
            room.personaId = saved.id;
            room.userName = saved.name;
            await S.saveRoom(room);
          }
          editingPersona = null;
          if (state.nav === 'personas') renderPersonasView();
          if (state.nav === 'chatroom') renderActiveChatRoom();
          if (onPicked && (wasNew || currentSelectedId === saved.id)) {
            currentSelectedId = saved.id;
            onPicked(saved);
            if (wasNew) {
              closeModal({ force: true });
              toast(`새 프로필 「${saved.name}」을(를) 생성하고 선택했어요.`);
              return;
            }
          }
          if (directEditOnly) closeModal({ force: true });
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

      openModal(
        `
        <div class="modal-sheet cr-profile-modal">
          <div class="modal-header">
            <h2>대화 프로필</h2>
            <button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button>
          </div>
          <div class="modal-content" style="gap:12px">
            <div class="cr-search-input-wrap">
              ${CRACK_ICONS.search}
              <input type="search" id="inpCrPersonaSearch" value="${esc(query)}" placeholder="이름이나 정보로 검색">
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px">
              <span style="font-size:12.5px;font-weight:700;color:var(--label-2)">내 프로필 ${filtered.length}</span>
              <span class="sub small">${
                onPicked ? '클릭하면 이번 대화 시작 프로필로 적용됩니다' : room ? '클릭하면 이 채팅방에 바로 적용됩니다' : '클릭하면 기본 프로필로 설정됩니다'
              }</span>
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
                          .join(' / ');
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
        </div>`,
        { key: 'persona-picker' }
      );

      const applyPersonaChoice = async (pid) => {
        const picked = state.personas.find((x) => x.id === pid);
        if (!picked) return;
        if (onPicked) {
          currentSelectedId = picked.id;
          onPicked(picked);
          closeModal();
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

  // 실제 크랙 511px 유저노트 모달 (유저노트 확장 및 대화 반영 모두 기본 ON)
  function openCrackUserNoteModal(room, story) {
    ensureRoomMemoryAndFlags(room);
    let expanded = state.prefs.userNoteExpanded !== false || (room.userNote || '').length > 500;
    let noteVal = room.userNote || '';
    const hadNoteInitially = Boolean(noteVal.trim());
    let useNote = room.rpFlags.useUserNote !== false;
    let explicitlyToggledActiveInSession = false;
    let saveAsStoryDef = false;

    const paintNoteModal = () => {
      const limit = expanded ? 50000 : 500;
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
                <span class="sub small" id="lblCrNoteActiveState">${useNote ? '매 턴 상단 고정 노트로 전달 중' : '현재 전달 꺼짐'}</span>
                <span class="char-counter" id="lblCrUserNoteCnt">${
                  expanded ? `${noteVal.length.toLocaleString()}자 (확장)` : `${Math.min(500, noteVal.length)}/500`
                }</span>
              </div>
            </div>

            <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--panel-2);cursor:pointer">
              <div>
                <div style="font-weight:600;font-size:13px">유저노트 확장</div>
                <div class="sub small">500자 제한 없이 긴 세계관·규칙 노트를 자유롭게 입력합니다 (기본 켜짐).</div>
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
              <summary class="small sub" style="cursor:pointer;font-weight:600">고급 메모 (현재 장면 메모 / 최하단 고정 지침)</summary>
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
        if (!hadNoteInitially && noteVal.trim() && !explicitlyToggledActiveInSession && !useNote) {
          useNote = true;
          if ($('chkCrNoteActive')) $('chkCrNoteActive').checked = true;
          if ($('lblCrNoteActiveState')) $('lblCrNoteActiveState').textContent = '매 턴 상단 고정 노트로 전달 중';
        }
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
        explicitlyToggledActiveInSession = true;
        if ($('lblCrNoteActiveState')) {
          $('lblCrNoteActiveState').textContent = useNote ? '매 턴 상단 고정 노트로 전달 중' : '현재 전달 꺼짐';
        }
      };
      $('btnCrSaveUserNote').onclick = async () => {
        state.prefs.userNoteExpanded = expanded;
        room.userNote = $('inpCrUserNote').value;
        room.rpFlags.useUserNote = $('chkCrNoteActive').checked;
        room._userNoteExplicitlyMuted = !room.rpFlags.useUserNote;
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

  // 공통 HIG 단계형 슬라이더 (터치 및 드래그 모두 지원)
  function normalizeLengthStepKey(rawMode) {
    if (['compact', 'short_mid', 'mid_1200', 'dearest_1500', 'long'].includes(rawMode)) return rawMode;
    if (rawMode === 'crack_std') return 'dearest_1500';
    return 'dearest_1500';
  }

  function renderSteppedSliderHtml({ id, steps, currentKey, extraBadgeMap = null }) {
    const validSteps = Array.isArray(steps) && steps.length ? steps : [];
    let idx = validSteps.findIndex((s) => s.key === currentKey);
    if (idx < 0) idx = 0;
    const pct = validSteps.length > 1 ? (idx / (validSteps.length - 1)) * 100 : 0;
    const activeStep = validSteps[idx] || { label: '', desc: '' };
    const badgeHtml = extraBadgeMap && extraBadgeMap[activeStep.key] ? extraBadgeMap[activeStep.key] : '';
    return `
      <div class="ds-step-slider" id="${esc(id)}" data-step-count="${validSteps.length}" data-step-idx="${idx}">
        <div class="ds-step-track-wrap" data-slider-track="${esc(id)}">
          <div class="ds-step-track">
            <div class="ds-step-fill" style="width:${pct.toFixed(2)}%"></div>
          </div>
          <div class="ds-step-nodes">
            ${validSteps
              .map(
                (st, i) => `
              <button type="button" class="ds-step-node ${i === idx ? 'is-active' : i < idx ? 'is-passed' : ''}" data-step-key="${esc(
                st.key
              )}" data-step-i="${i}" aria-label="${esc(st.label)}" aria-pressed="${i === idx ? 'true' : 'false'}">
                <span class="ds-step-dot"></span>
                <span class="ds-step-lbl">${esc(st.label)}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
        <div class="ds-step-desc-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <strong class="ds-step-active-title">${esc(activeStep.label)}</strong>
            ${badgeHtml}
          </div>
          <div class="sub small ds-step-active-desc">${esc(activeStep.desc || '')}</div>
        </div>
      </div>`;
  }

  function bindSteppedSlider(rootEl, sliderId, steps, onPickKey) {
    const wrap = (rootEl || document).querySelector(`#${sliderId}`);
    if (!wrap || !Array.isArray(steps) || !steps.length) return;
    const trackWrap = wrap.querySelector(`[data-slider-track="${sliderId}"]`);
    let lastPickedKey = steps[Number(wrap.dataset.stepIdx) || 0]?.key || steps[0].key;

    const commitIndex = (nextIdx, fireCallback = true) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, nextIdx));
      const nextStep = steps[clamped];
      if (!nextStep) return;
      const pct = steps.length > 1 ? (clamped / (steps.length - 1)) * 100 : 0;
      const fill = wrap.querySelector('.ds-step-fill');
      if (fill) fill.style.width = `${pct.toFixed(2)}%`;
      wrap.dataset.stepIdx = String(clamped);
      wrap.querySelectorAll('.ds-step-node').forEach((nd, i) => {
        nd.classList.toggle('is-active', i === clamped);
        nd.classList.toggle('is-passed', i < clamped);
        nd.setAttribute('aria-pressed', i === clamped ? 'true' : 'false');
      });
      const titleEl = wrap.querySelector('.ds-step-active-title');
      const descEl = wrap.querySelector('.ds-step-active-desc');
      if (titleEl) titleEl.textContent = nextStep.label;
      if (descEl) descEl.textContent = nextStep.desc || '';
      if (fireCallback && nextStep.key !== lastPickedKey) {
        lastPickedKey = nextStep.key;
        onPickKey?.(nextStep.key, nextStep);
      }
    };

    wrap.querySelectorAll('.ds-step-node').forEach((btn) => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        commitIndex(Number(btn.dataset.stepI) || 0, true);
      };
    });

    if (trackWrap && steps.length > 1) {
      let dragging = false;
      const pickFromClientX = (clientX) => {
        const rect = trackWrap.getBoundingClientRect();
        if (!rect.width) return;
        const pad = 22;
        const usable = Math.max(1, rect.width - pad * 2);
        const ratio = Math.max(0, Math.min(1, (clientX - (rect.left + pad)) / usable));
        const idx = Math.round(ratio * (steps.length - 1));
        commitIndex(idx, true);
      };
      trackWrap.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('.ds-step-node')) return;
        dragging = true;
        try {
          trackWrap.setPointerCapture(ev.pointerId);
        } catch (_) {}
        pickFromClientX(ev.clientX);
      });
      trackWrap.addEventListener('pointermove', (ev) => {
        if (!dragging) return;
        pickFromClientX(ev.clientX);
      });
      const endDrag = () => {
        dragging = false;
      };
      trackWrap.addEventListener('pointerup', endDrag);
      trackWrap.addEventListener('pointercancel', endDrag);
    }
  }

  // '답변 길이 / 생각 수준' 모달 (HIG 5단계 / 4단계 슬라이더, 모델 지원 여부 자동 반영)
  function openCrackLengthThinkModal() {
    const p = state.prefs;
    let pickedLen = normalizeLengthStepKey(p.replyLengthMode);
    const canThink = L.supportsThinkingLevel(p.activeModel);
    const strictReasoner = L.isStrictReasoningModel?.(p.activeModel);
    const lenSteps = L.REPLY_LENGTH_STEPS || [
      { key: 'compact', label: '짧게', targetChars: 900, desc: '빠른 대화 호흡과 간결한 묘사 (약 900자)' },
      { key: 'short_mid', label: '조금 짧게', targetChars: 1150, desc: '가볍고 자연스러운 대화와 장면 전환 (약 1,150자)' },
      { key: 'mid_1200', label: '보통', targetChars: 1400, desc: '대사와 서술이 균형 잡힌 기본 호흡 (약 1,400자)' },
      { key: 'dearest_1500', label: '조금 길게', targetChars: 1750, desc: '섬세한 감정선과 밀도 높은 소설 서사 (약 1,750자)' },
      { key: 'long', label: '길게', targetChars: 2300, desc: '깊이 있는 장편 호흡과 풍부한 묘사 (약 2,300자)' },
    ];
    const rawThinkSteps = L.THINKING_LEVEL_STEPS || [
      { key: 'off', label: '끄기', desc: '추가 추론 없이 빠르고 경제적으로 답변합니다' },
      { key: 'low', label: '낮음', desc: '짧게 맥락을 점검한 뒤 자연스럽게 이어 씁니다' },
      { key: 'medium', label: '보통', desc: '인물 심리와 상황 정합성을 한 번 더 정리합니다' },
      { key: 'high', label: '높음', desc: '복잡한 복선과 다중 인물 관계를 깊이 추론합니다' },
    ];
    const thinkSteps = strictReasoner ? rawThinkSteps.filter((s) => s.key !== 'off') : rawThinkSteps;
    let pickedThink = thinkSteps.some((s) => s.key === p.thinkLevel)
      ? p.thinkLevel
      : thinkSteps[0]?.key || 'off';

    const paint = () => {
      const thinkBadges = {};
      if (canThink) {
        thinkSteps.forEach((st) => {
          const est = L.estimateModelOneTurnCost?.(p.activeModel, {
            ...p,
            replyLengthMode: pickedLen,
            thinkLevel: st.key,
          });
          if (est?.shortBadge) {
            thinkBadges[st.key] = `<span class="tag ${st.key === 'off' ? 'accent' : ''}" style="font-size:11px;padding:2px 8px">${esc(
              est.shortBadge
            )}/턴</span>`;
          }
        });
      }

      openModal(`
        <div class="modal-sheet" style="max-width:480px">
          <div class="modal-header">
            <h2>답변 길이${canThink ? ' / 생각 수준' : ''}</h2>
            <button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button>
          </div>
          <div class="modal-content" style="gap:18px">
            <div class="field-block" style="gap:10px">
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px">
                <strong style="font-size:14px">답변 길이</strong>
                <span class="sub small">단계 터치 또는 드래그</span>
              </div>
              ${renderSteppedSliderHtml({
                id: 'modalLenStepSlider',
                steps: lenSteps,
                currentKey: pickedLen,
              })}
            </div>

            ${
              canThink
                ? `<div class="field-block" style="gap:10px">
                    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px">
                      <strong style="font-size:14px">생각 수준</strong>
                      <span class="sub small">${strictReasoner ? '추론 전용 모델' : '일반 대화는 끄기 권장'}</span>
                    </div>
                    ${renderSteppedSliderHtml({
                      id: 'modalThinkStepSlider',
                      steps: thinkSteps,
                      currentKey: pickedThink,
                      extraBadgeMap: thinkBadges,
                    })}
                  </div>`
                : ''
            }
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" style="flex:1" data-close-modal>취소</button>
            <button type="button" class="btn primary" style="flex:1.4" id="btnSaveLenThink">${UI_ICONS.check}<span>적용</span></button>
          </div>
        </div>`);

      const modalRoot = $('modalRoot');
      bindSteppedSlider(modalRoot, 'modalLenStepSlider', lenSteps, (nextKey) => {
        pickedLen = nextKey;
        if (canThink) paint();
      });
      if (canThink) {
        bindSteppedSlider(modalRoot, 'modalThinkStepSlider', thinkSteps, (nextKey) => {
          pickedThink = nextKey;
          paint();
        });
      }

      $('btnSaveLenThink').onclick = async () => {
        const hitStep = lenSteps.find((s) => s.key === pickedLen);
        p.replyLengthMode = pickedLen;
        if (hitStep?.targetChars) p.replyTargetChars = hitStep.targetChars;
        if (canThink) p.thinkLevel = pickedThink;
        await savePrefs();
        closeModal();
        if (state.nav === 'chatroom') renderActiveChatRoom();
        toast('답변 길이와 생각 수준을 적용했어요.');
      };
    };

    paint();
  }

  // 크랙 '글꼴' 2x2 라디오 카드 모달 (#FF4432 활성 보더 + 미리보기 + 굵기/크기/줄간격)
  function openCrackFontModal() {
    const p = state.prefs;
    let fontKey = p.fontFamily || 'sans';
    let weightPref = p.chatFontWeight || 'auto';
    let fSize = Number(p.fontSize) || 16;
    let lHeight = Number(p.lineHeight) || 1.65;
    let italicNar = Boolean(p.italicNarration);
    let dlgHl = Boolean(p.dialogueHighlight);
    let dlgStrength = Math.max(10, Math.min(55, Number(p.dialogueStrength) || 26));

    const fontChoices = [
      ['sans', '기본 (프리텐다드)', '깔끔하고 선명한 크랙 기본 본문체', 'var(--font)'],
      ['serif', '고운바탕', '부드럽고 선명한 한국어 바탕체', 'var(--font-serif)'],
      ['maru', '마루부리', '따뜻한 인상의 현대 명조체', 'var(--font-maru)'],
      ['kopub', 'KoPub 바탕', '전자책·장편 소설에 최적화된 바탕체', 'var(--font-kopub)'],
      ['bookk', '부크크명조', '종이책 감성의 진하고 선명한 명조체', 'var(--font-bookk)'],
      ['ridi', '리디바탕', '긴 문장도 눈이 편안한 웹소설 바탕체', 'var(--font-ridi)'],
    ];

    const paint = () => {
      const activeCssFont = (fontChoices.find((f) => f[0] === fontKey) || fontChoices[0])[3];
      const resolvedW = resolveEffectiveChatFontWeight(fontKey, weightPref);
      const isCrispDefaultSerif = fontKey === 'bookk' || fontKey === 'serif';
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
                  ([k, name, desc, cssF]) => {
                    const cardW = fontKey === k ? resolvedW : resolveEffectiveChatFontWeight(k, 'auto');
                    return `
                <button type="button" class="cr-radio-card ${fontKey === k ? 'on' : ''}" data-pick-crfont="${k}" style="font-family:${cssF};font-synthesis-weight:none">
                  <strong style="font-size:14px;font-weight:${cardW}">${esc(name)}</strong>
                  <span class="sub small" style="font-family:var(--font);font-weight:400;line-height:1.38">${esc(desc)}</span>
                </button>`;
                  }
                )
                .join('')}
            </div>

            <div class="field-block" style="gap:6px">
              <div class="field-head">
                <span class="small" style="font-weight:600">본문 글자 굵기</span>
                <span class="small sub">${isCrispDefaultSerif ? '부크크명조·고운바탕은 선명한 700 굵기가 기본입니다' : '선택한 서체의 본문 획 굵기'}</span>
              </div>
              <div class="seg" id="segCrFontWeight">
                ${
                  isCrispDefaultSerif
                    ? `<button type="button" class="${resolvedW === '700' ? 'on' : ''}" data-pick-crweight="700">선명하게 (기본 700)</button>
                       <button type="button" class="${resolvedW === '400' ? 'on' : ''}" data-pick-crweight="400">일반 (가늘게 400)</button>`
                    : `<button type="button" class="${resolvedW === '400' ? 'on' : ''}" data-pick-crweight="400">일반 (기본 400)</button>
                       <button type="button" class="${resolvedW === '700' ? 'on' : ''}" data-pick-crweight="700">굵게 (700)</button>`
                }
              </div>
            </div>

            <div class="sub-card" id="crFontPreviewBox" style="font-family:${activeCssFont};font-weight:${resolvedW};font-synthesis-weight:none;font-size:${fSize}px;line-height:${lHeight};padding:14px">
              <div style="color:var(--chat-nar-ink);font-style:${italicNar ? 'italic' : 'normal'};margin-bottom:8px">창밖으로 느리게 빗방울이 흘러내리고, 12시 30분의 조용한 방 안에는 찻잔을 내려놓는 소리만이 낮게 울렸다.</div>
              <div><span id="crPreviewQuoteSpan" class="${dlgHl ? 'dlg-quote' : ''}">"기다리고 있었어. 이리 와 앉아."</span></div>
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

            <div style="display:flex;flex-direction:column;gap:8px;padding:9px 12px;border-radius:10px;background:var(--panel-2)">
              <label style="display:flex;align-items:center;justify-content:space-between;cursor:pointer">
                <span style="font-size:13px;font-weight:600">대사 형광펜 강조</span>
                <input type="checkbox" class="switch" id="chkCrDlgHl" ${dlgHl ? 'checked' : ''}>
              </label>
              <div id="crDlgStrengthRow" style="display:${
                dlgHl && document.documentElement.getAttribute('data-color-mode') !== 'dark' ? 'flex' : 'none'
              };align-items:center;justify-content:space-between;gap:10px">
                <span class="small sub">형광펜 진하기 (라이트 모드)</span>
                <input type="range" min="12" max="50" step="2" value="${dlgStrength}" id="rngCrDlgStrength" style="flex:1">
                <span class="small num" id="lblCrDlgStrength" style="min-width:34px;text-align:right">${dlgStrength}%</span>
              </div>
              ${
                document.documentElement.getAttribute('data-color-mode') === 'dark'
                  ? `<div class="small sub" id="crDlgDarkWhiteNote" style="display:${dlgHl ? 'block' : 'none'}">다크 모드에서는 모든 테마 공통 불투명 흰색(#FFFFFF) 형광펜으로 선명하게 표시됩니다.</div>`
                  : ''
              }
            </div>
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" style="flex:1" data-close-modal>취소</button>
            <button type="button" class="btn primary" style="flex:1.4" id="btnConfirmCrFont">확인</button>
          </div>
        </div>`);

      document.querySelectorAll('[data-pick-crfont]').forEach((b) => {
        b.onclick = () => {
          const nextFont = b.dataset.pickCrfont;
          if (nextFont !== fontKey && p.chatFontWeight !== '400' && p.chatFontWeight !== '700') {
            weightPref = 'auto';
          }
          fontKey = nextFont;
          paint();
        };
      });
      document.querySelectorAll('[data-pick-crweight]').forEach((b) => {
        b.onclick = () => {
          const pickedW = b.dataset.pickCrweight;
          const naturalDefault = resolveEffectiveChatFontWeight(fontKey, 'auto');
          weightPref = pickedW === naturalDefault && (!p.chatFontWeight || p.chatFontWeight === 'auto') ? 'auto' : pickedW;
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
      const syncPreviewHl = () => {
        const isDarkNow = document.documentElement.getAttribute('data-color-mode') === 'dark';
        const mk = p.theme || 'kuromi';
        const lightRgbMap = { kuromi: '218, 156, 252', mymelody: '255, 162, 204', cinnamoroll: '132, 204, 255', keroppi: '138, 234, 172' };
        const rgb = lightRgbMap[mk] || lightRgbMap.kuromi;
        const effA = Math.min(0.56, Math.max(0.20, (dlgStrength / 100) * 1.12));
        const sp = $('crPreviewQuoteSpan');
        if (sp) {
          sp.className = dlgHl ? 'dlg-quote' : '';
          sp.style.background = !dlgHl ? 'transparent' : isDarkNow ? '#ffffff' : `rgba(${rgb}, ${effA.toFixed(2)})`;
          sp.style.color = dlgHl ? '#141318' : 'inherit';
          sp.style.boxShadow = 'none';
        }
      };
      syncPreviewHl();
      $('chkCrItalicNar').onchange = (e) => {
        italicNar = e.target.checked;
        const firstDiv = $('crFontPreviewBox')?.firstElementChild;
        if (firstDiv) firstDiv.style.fontStyle = italicNar ? 'italic' : 'normal';
      };
      $('chkCrDlgHl').onchange = (e) => {
        dlgHl = e.target.checked;
        const isDarkNow = document.documentElement.getAttribute('data-color-mode') === 'dark';
        const row = $('crDlgStrengthRow');
        if (row) row.style.display = dlgHl && !isDarkNow ? 'flex' : 'none';
        const note = $('crDlgDarkWhiteNote');
        if (note) note.style.display = dlgHl ? 'block' : 'none';
        syncPreviewHl();
      };
      $('rngCrDlgStrength').oninput = (e) => {
        dlgStrength = Number(e.target.value) || 26;
        const lbl = $('lblCrDlgStrength');
        if (lbl) lbl.textContent = `${dlgStrength}%`;
        syncPreviewHl();
      };
      $('btnConfirmCrFont').onclick = async () => {
        p.fontFamily = fontKey;
        p.chatFontWeight = weightPref;
        p.fontSize = fSize;
        p.lineHeight = lHeight;
        p.italicNarration = italicNar;
        p.dialogueHighlight = dlgHl;
        p.dialogueStrength = dlgStrength;
        await savePrefs();
        closeModal();
        if (state.nav === 'chatroom') renderActiveChatRoom();
        toast('글꼴 및 형광펜 설정을 적용했어요.');
      };
    };

    paint();
  }

  function canRunAuxiliarySummary() {
    if (hasAnyLlmKey()) return true;
    const ch = String(state.prefs.rpSummarizerModel || '');
    return ch === 'manual_copy' || ch === 'colab_zero' || /_web$/.test(ch);
  }

  // 원본 크랙 RP 도우미 0원 수동 복사 / .txt 첨부 요약 모달 (전체·기억만·인물만 선택 범위 일관 유지)
  function openManualZeroSummaryModal({ story, room, persona, scope = 'all', onApplied = null }) {
    const normScope = scope === 'memory' ? 'memory' : scope === 'observe' ? 'observe' : 'all';
    const scopeTitle = normScope === 'memory' ? '기억만' : normScope === 'observe' ? '인물만' : '기억·인물 전체';
    const { prompt: summaryPrompt, refs, userName, births, prevMem, totalTurns, fromTurn, summarizedRangeCount } = RP.buildSummaryPromptForRoom({
      story,
      room,
      persona,
      scope: normScope,
      prefs: state.prefs,
    });
    const safeTitle = String(story?.title || room?.title || '대화방').replace(/[\\/:*?"<>|]/g, '_');

    openModal(`
      <div class="modal-sheet wide" style="max-width:600px">
        <div class="modal-header">
          <h2>0원 수동 정리 (${scopeTitle})</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content" style="gap:12px">
          <div class="sub small" style="line-height:1.5">
            API 비용 없이 평소 구독 중인 <b>ChatGPT / Gemini / Claude 웹</b>에 요약 요청문(${summaryPrompt.length.toLocaleString()}자 / 최근 ${summarizedRangeCount}턴)을 붙여넣거나 <code>.txt</code> 파일로 첨부한 뒤, 돌아온 JSON 답변을 아래에 붙여넣어 주세요.
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;background:var(--panel-2)">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn sm primary" id="btnZeroCopyPrompt">${UI_ICONS.copy}<span>1. 요약 요청문 복사</span></button>
              <button type="button" class="btn sm" id="btnZeroDownloadPromptTxt">.txt 파일로 받기</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <a href="https://chatgpt.com/" target="_blank" rel="noopener" class="btn sm soft">ChatGPT ↗</a>
              <a href="https://gemini.google.com/app" target="_blank" rel="noopener" class="btn sm soft">Gemini ↗</a>
              <a href="https://claude.ai/new" target="_blank" rel="noopener" class="btn sm soft">Claude ↗</a>
            </div>
          </div>

          <details>
            <summary class="small sub" style="cursor:pointer;font-weight:600">요약 요청문 미리보기 (${summaryPrompt.length.toLocaleString()}자)</summary>
            <textarea class="inp" rows="5" readonly style="margin-top:6px;font-size:12px">${esc(summaryPrompt)}</textarea>
          </details>

          <div class="field-block">
            <div class="field-head"><span>2. 웹 AI가 출력한 JSON 결과 붙여넣기</span></div>
            <textarea class="inp" id="inpZeroPastedJson" rows="8" placeholder="웹 AI가 출력한 JSON 코드블록 답변 전체를 그대로 붙여넣어 주세요."></textarea>
          </div>
        </div>
        <div class="modal-footer" style="gap:8px">
          <button type="button" class="btn" style="flex:1" data-close-modal>취소</button>
          <button type="button" class="btn primary" style="flex:1.5" id="btnZeroApplyMemory">${UI_ICONS.check}<span>기억 반영하기</span></button>
        </div>
      </div>`);

    $('btnZeroCopyPrompt').onclick = async () => {
      try {
        await navigator.clipboard.writeText(summaryPrompt);
        toast('요약 요청문을 복사했어요. 웹 AI 창에 붙여넣어 주세요!');
      } catch (_) {
        toast('클립보드 복사에 실패했어요. [.txt 파일로 받기]를 이용해 주세요.', 'warn');
      }
    };
    $('btnZeroDownloadPromptTxt').onclick = () => {
      downloadBlobFile(summaryPrompt, `RP요약요청_${safeTitle}_${totalTurns}턴.txt`, 'text/plain;charset=utf-8');
      toast('요약 요청 .txt 파일을 저장했어요. 웹 AI 입력창에 첨부해 보세요!');
    };
    $('btnZeroApplyMemory').onclick = async () => {
      const raw = ($('inpZeroPastedJson')?.value || '').trim();
      if (!raw) {
        toast('웹 AI가 출력한 JSON 결과를 붙여넣어 주세요.', 'warn');
        $('inpZeroPastedJson')?.focus();
        return;
      }
      try {
        const nextMem = RP.parseSummaryReplyToMemory(raw, prevMem, totalTurns, fromTurn || 0, { scope: normScope, births, refs, userName, lorebook: room.lorebook });
        await RT.saveCheckpoint(room, prevMem, nextMem, 'paste');
        room.rpMemory = nextMem;
        RP.settleLore(room);
        room.rpMemoryEnabled = true;
        await S.saveRoom(room);
        closeModal();
        renderActiveChatRoom();
        toast(`0원 수동 정리(${scopeTitle}) 결과를 반영했어요!`);
        if (onApplied) onApplied();
      } catch (err) {
        toast(err.message || 'JSON 형식을 읽지 못했어요. 코드블록 전체를 붙여넣었는지 확인해 주세요.', 'err', 4200);
      }
    };
  }

  // 대화를 고치거나 지운 뒤 기억을 맞춘다. 정리 지점이 되감기면 현재 상황도 정리 기록에서 그 시점 것으로 되돌린다
  async function reconcileMemory(room, turnIdx, kind, rows = null) {
    const pending = room._rpNeedsRefresh;
    room._rpNeedsRefresh = false;
    RP.reconcileMemoryAfterTurnMutation(room, turnIdx, kind);
    const rewound = room._rpNeedsRefresh;
    room._rpNeedsRefresh = pending || rewound;
    if (rewound) await RT.rewindSituation(room, rows).catch((e) => console.warn('[RP 도우미] 되감기', e));
  }

  // 지금 보낼 요청을 만들어 실제로 들어가는 기억을 센다
  function measureSentMemory({ room, story, persona }) {
    const act = String(state.prefs.activeModel || 'openrouter:anthropic/claude-opus-5.6');
    const i = act.indexOf(':');
    const spec = i >= 0 ? { provKey: act.slice(0, i), model: act.slice(i + 1) } : { provKey: 'openrouter', model: act };
    let payload = { systemTop: '', systemStatic: '', systemDynamic: '', bottomForce: '', messages: [] };
    try {
      payload = L.assemblePromptPayload({ story, room, persona, prefs: state.prefs, spec, extraUserText: ($('chatInput')?.value || '').trim(), isContinue: false });
    } catch (e) {
      console.warn('[RP 도우미] 전달량 계산', e);
    }
    const metrics = payload.memoryCarrierMeta?.metrics || {};
    const items = Array.isArray(metrics.items) ? metrics.items : [];
    const left = items.filter((x) => !x.sent);
    return {
      payload,
      metrics,
      items,
      left,
      chars: (Number(metrics.injectedMainChars) || 0) + (Number(metrics.injectedSubChars) || 0),
      tokens: Number(metrics.totalInjectedTokens) || 0,
      leftCount: items.length ? left.length : Number(metrics.omittedCardCount) || 0,
      leftChars: left.reduce((n, x) => n + x.text.length, 0),
    };
  }

  // ---- 정리 전후 비교 ----
  async function openMemoryHistoryModal(room, onReturn) {
    const rows = (await RT.listCheckpoints(room.id)).slice(0, RT.HISTORY_SHOWN);
    let at = 0;
    let tab = '';
    let mode = 'diff';
    const when = (t) => {
      const d = new Date(t);
      return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    };
    const results = rows.map((r, i) => RT.compareMemory(r.memory, i === 0 ? room.rpMemory : rows[i - 1].memory));
    const delta = (res) => {
      const all = Object.values(res).flatMap((s) => s.rows);
      const n = (k) => all.filter((x) => x.kind === k).length;
      return [['add', '+'], ['chg', '~'], ['del', '−']].map(([k, s]) => (n(k) ? `<i class="${k}">${s}${n(k)}</i>` : '')).join('') || '<i>변경 없음</i>';
    };
    const paint = () => {
      const res = results[at];
      if (res && !res[tab]?.rows.length) tab = Object.keys(res).find((k) => res[k].rows.length) || 'state';
      const list = res ? res[tab].rows.filter((x) => mode === 'diff' || x.kind !== 'del') : [];
      openModal(
        `<div class="modal-sheet wide rp-hist" data-modal-key="rp_history">
          <div class="modal-header"><h2>정리 전후 비교</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div>
          ${
            !rows.length
              ? '<div class="modal-content"><p class="rp-hist-empty">아직 정리 기록이 없어요.<br>기억을 정리할 때마다 자동으로 저장돼요.</p></div>'
              : `<div class="modal-content rp-hist-body">
                  <div class="rp-hist-list" role="tablist" aria-label="정리 기록">${rows
                    .map((r, i) => `<button type="button" role="tab" aria-selected="${i === at}" data-hist-at="${i}"><b>${esc(RT.REASON[r.reason] || '기억 변경')}</b><span>${when(r.at)}</span><em>${delta(results[i])}</em></button>`)
                    .join('')}</div>
                  <div class="rp-hist-view">
                    <div class="rp-hist-tabs">${Object.entries(RT.SECTION_LABEL)
                      .map(([k, l]) => `<button type="button" class="${k === tab ? 'on' : ''}" data-hist-tab="${k}">${l} ${res[k].rows.length}</button>`)
                      .join('')}</div>
                    <div class="rp-hist-tabs"><button type="button" class="${mode === 'diff' ? 'on' : ''}" data-hist-mode="diff">바뀐 곳</button><button type="button" class="${mode === 'after' ? 'on' : ''}" data-hist-mode="after">정리 후</button></div>
                    ${
                      list
                        .map(
                          (x) => `<div class="rp-hist-card ${x.kind}"><div><b>${esc(x.title)}</b><span>${{ add: '추가', chg: '변경', del: '삭제' }[x.kind]}</span></div><p>${
                            mode === 'after' ? esc(x.after) : RT.diffHtml(x.before, x.after)
                          }</p></div>`
                        )
                        .join('') || '<p class="rp-hist-empty">바뀐 내용이 없어요.</p>'
                    }
                  </div>
                </div>`
          }
        </div>`,
        { key: 'rp_history', onReturn }
      );
      const root = $('modalRoot');
      root.querySelectorAll('[data-hist-at]').forEach((b) => (b.onclick = () => { at = Number(b.dataset.histAt); tab = ''; paint(); }));
      root.querySelectorAll('[data-hist-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.histTab; results[at][tab].rows.length ? paint() : toast('이 항목은 바뀐 내용이 없어요.'); }));
      root.querySelectorAll('[data-hist-mode]').forEach((b) => (b.onclick = () => { mode = b.dataset.histMode; paint(); }));
    };
    paint();
  }

  function openVersionDiffModal(turn, onReturn) {
    const first = turn.replies[0];
    const cur = turn.replies[Math.min(turn.replies.length - 1, turn.activeIdx || 0)];
    const other = cur === first ? turn.replies[turn.replies.length - 1] : cur;
    openModal(
      `<div class="modal-sheet wide rp-hist">
        <div class="modal-header"><h2>바뀐 곳 비교</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div>
        <div class="modal-content"><div class="rp-hist-card chg"><div><b>버전 1과 버전 ${turn.replies.indexOf(other) + 1}</b></div><p>${RT.diffHtml(first.content, other.content)}</p></div></div>
      </div>`,
      { key: 'rp_verdiff', onReturn }
    );
  }

  // ---- 글에서 자료 만들기 ----
  function openLoreConvertModal({ room, story, onReturn }) {
    const api = canRunAuxiliarySummary();
    let via = api ? 'api' : 'manual';
    let src = '';
    let answer = '';
    let busy = false;
    const keep = () => {
      src = $('rpLoreSrc')?.value ?? src;
      answer = $('rpLoreAnswer')?.value ?? answer;
    };
    const paint = () => {
      openModal(
        `<div class="modal-sheet wide">
          <div class="modal-header"><h2>글에서 자료 만들기</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div>
          <div class="modal-content" style="display:grid;gap:12px">
            <label class="fld"><span>변환할 AI</span><select class="inp" id="rpLoreVia">${api ? `<option value="api" ${via === 'api' ? 'selected' : ''}>요약 맡길 AI</option>` : ''}<option value="manual" ${via === 'manual' ? 'selected' : ''}>직접 복사 · 붙여넣기</option></select></label>
            <label class="fld"><span>변환할 원문</span><textarea class="inp" id="rpLoreSrc" rows="9" placeholder="세계관·인물·장소·규칙 원문을 여기에 붙여 넣기 (20자 이상)">${esc(src)}</textarea></label>
            ${
              via === 'manual'
                ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" id="rpLoreCopy">변환 요청문 복사</button><button type="button" class="btn sm" id="rpLoreTxt">TXT로 받기</button></div>
                   <label class="fld"><span>외부 AI의 답 JSON</span><textarea class="inp" id="rpLoreAnswer" rows="6">${esc(answer)}</textarea></label>`
                : ''
            }
          </div>
          <div class="modal-footer"><button type="button" class="btn" data-close-modal>취소</button><button type="button" class="btn primary" id="rpLoreRun" ${busy ? 'disabled' : ''}>${busy ? '변환 중…' : via === 'manual' ? '답 확인 · 자료 만들기' : 'AI로 변환'}</button></div>
        </div>`,
        { key: 'rp_lore_convert', onReturn }
      );
      $('rpLoreVia').onchange = (e) => { keep(); via = e.target.value; paint(); };
      const request = () => { keep(); return RT.loreRequest(src).manualText; };
      if ($('rpLoreCopy')) $('rpLoreCopy').onclick = async () => {
        try {
          await navigator.clipboard.writeText(request());
          toast('변환 요청문을 복사했어요.');
        } catch (e) {
          toast(e.message || '복사하지 못했어요. [TXT로 받기]를 눌러 주세요.', 'warn');
        }
      };
      if ($('rpLoreTxt')) $('rpLoreTxt').onclick = () => {
        try {
          downloadBlobFile(request(), '자료변환요청.txt', 'text/plain;charset=utf-8');
        } catch (e) {
          toast(e.message, 'warn');
        }
      };
      $('rpLoreRun').onclick = async () => {
        keep();
        try {
          let result;
          if (via === 'manual') result = RT.parseLoreAnswer(answer);
          else {
            RT.loreRequest(src);
            busy = true;
            paint();
            result = await RT.convertLore({ source: src, room, story, prefs: state.prefs, secrets: state.secrets });
          }
          const { added, updated } = RT.applyLore(room, result);
          await S.saveRoom(room);
          busy = false;
          if ($('rpLoreRun')) await closeModal({ force: true });
          toast(`자료 ${added}개를 만들었어요.${updated ? ` 같은 이름 ${updated}개는 내용을 바꿨어요.` : ''}`);
        } catch (e) {
          busy = false;
          if ($('rpLoreRun')) paint();
          toast(e.message || '자료로 바꾸지 못했어요.', 'err', 5000);
        }
      };
    };
    paint();
  }

  // ---- 인물 신상 채우기 ----
  function openProfileFillModal({ room, story, onReturn }) {
    const rows = RT.profileCandidates(room);
    const api = canRunAuxiliarySummary();
    let busy = false;
    let answer = '';
    let found = null;
    const paint = () => {
      openModal(
        `<div class="modal-sheet wide">
          <div class="modal-header"><h2>인물 신상 채우기</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div>
          <div class="modal-content" style="display:grid;gap:12px">
            ${
              found
                ? found
                    .map((p, i) => `<label class="rp-pick"><input type="checkbox" data-prof="${i}" checked><span><b>${esc(p.name)}</b>${p.before ? `<del>${esc(p.before)}</del>` : ''}<ins>${esc(p.identity)}</ins></span></label>`)
                    .join('') || '<p class="rp-hist-empty">새로 채울 내용이 없어요.</p>'
                : !rows.length
                ? '<p class="rp-hist-empty">신상이 비었거나 외모가 빠진 인물이 없어요.</p>'
                : `<p>${rows.map((r) => esc(r.name)).join(', ')}</p>${
                    api
                      ? ''
                      : `<div><button type="button" class="btn sm" id="rpProfCopy">요청문 복사</button></div><label class="fld"><span>외부 AI의 답 JSON</span><textarea class="inp" id="rpProfAnswer" rows="6">${esc(answer)}</textarea></label>`
                  }`
            }
          </div>
          <div class="modal-footer"><button type="button" class="btn" data-close-modal>${found || rows.length ? '취소' : '닫기'}</button>${
            found?.length
              ? '<button type="button" class="btn primary" id="rpProfApply">고른 것 저장</button>'
              : !found && rows.length
              ? `<button type="button" class="btn primary" id="rpProfRun" ${busy ? 'disabled' : ''}>${busy ? '채우는 중…' : api ? `${rows.length}명 채우기` : '답 확인'}</button>`
              : ''
          }</div>
        </div>`,
        { key: 'rp_profile_fill', onReturn }
      );
      if ($('rpProfCopy')) $('rpProfCopy').onclick = async () => {
        try {
          await navigator.clipboard.writeText(RT.profileRequest(room, story, rows).manualText);
          toast('요청문을 복사했어요.');
        } catch (_) {
          toast('복사하지 못했어요.', 'warn');
        }
      };
      if ($('rpProfRun')) $('rpProfRun').onclick = async () => {
        answer = $('rpProfAnswer')?.value ?? '';
        try {
          if (api) {
            busy = true;
            paint();
            found = await RT.fillProfiles({ room, story, prefs: state.prefs, secrets: state.secrets, rows });
          } else found = RT.parseProfiles(answer, rows);
        } catch (e) {
          toast(e.message || '신상을 채우지 못했어요.', 'err', 5000);
        }
        const open = Boolean($('rpProfRun'));
        busy = false;
        if (open) paint();
      };
      if ($('rpProfApply')) $('rpProfApply').onclick = async () => {
        const picked = found.filter((_, i) => document.querySelector(`[data-prof="${i}"]`)?.checked);
        const n = RT.applyProfiles(room, picked);
        await S.saveRoom(room);
        await closeModal({ force: true });
        toast(`${n}명의 신상을 저장했어요.`);
      };
    };
    paint();
  }

  // ---- 답변이 끝난 뒤: 기억과 맞춰 보기, 에피소드 기록 ----
  function closeProofCard() {
    $('rpProofCard')?.remove();
  }
  function showProofCard({ room, turnIdx, replyId, fixes, done = false }) {
    closeProofCard();
    if (!fixes.length || state.nav !== 'chatroom' || state.activeRoomId !== room.id) return;
    const card = document.createElement('div');
    card.id = 'rpProofCard';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', '답변과 기억 맞춰 보기');
    card.innerHTML = `<div class="rp-proof-h"><b>${done ? `${fixes.length}곳을 고쳤어요` : '기억과 어긋난 곳이 있어요'}</b><button type="button" data-proof="close" aria-label="닫기">✕</button></div>
      <div class="rp-proof-list">${fixes
        .map((f, i) => `<label class="rp-pick">${done ? '' : `<input type="checkbox" data-proof-i="${i}" checked>`}<span><del>${esc(f.quote)}</del><ins>${esc(f.fix)}</ins>${f.why ? `<small>${esc(f.why)}</small>` : ''}</span></label>`)
        .join('')}</div>
      <div class="rp-proof-acts">${done ? '<button type="button" class="btn sm" data-proof="undo">되돌리기</button>' : '<button type="button" class="btn sm" data-proof="close">그대로 두기</button><button type="button" class="btn sm primary" data-proof="apply">고른 것 고치기</button>'}</div>`;
    document.body.appendChild(card);
    card.onclick = async (e) => {
      const act = e.target.closest('[data-proof]')?.dataset.proof;
      if (!act) return;
      if (act === 'close') return closeProofCard();
      const picked = act === 'undo' ? fixes : fixes.filter((_, i) => card.querySelector(`[data-proof-i="${i}"]`)?.checked);
      if (!picked.length) return closeProofCard();
      const changed = await applyProofFixes({ room, turnIdx, replyId, fixes: picked, back: act === 'undo' });
      if (act === 'undo') {
        closeProofCard();
        toast(changed.length ? '원래 답변으로 되돌렸어요.' : '답변이 바뀌어 되돌리지 못했어요.', changed.length ? 'ok' : 'warn');
      } else showProofCard({ room, turnIdx, replyId, fixes: changed, done: true });
      if (!changed.length && act === 'apply') toast('답변이 바뀌어 고치지 못했어요.', 'warn');
    };
  }
  async function applyProofFixes({ room, turnIdx, replyId, fixes, back = false }) {
    const rep = (room.turns?.[turnIdx]?.replies || []).find((r) => r.id === replyId);
    if (!rep || rep.pending || state.busyAbort) return [];
    const { out, done } = RT.swapFixes(rep.content, fixes, back);
    if (!done.length) return [];
    rep.content = out;
    await S.saveRoom(room);
    if (state.nav === 'chatroom' && state.activeRoomId === room.id) {
      const sc = $('chatScrollArea');
      const top = sc?.scrollTop;
      renderActiveChatRoom();
      if (sc && !state.chatStick) sc.scrollTop = top;
    }
    return done;
  }
  async function runAfterReplyCheck({ room, story, persona, turnIdx, reply }) {
    const proof = state.prefs.rpProof === true && room.rpMemoryEnabled !== false;
    const moments = state.prefs.rpMomentNotes === true;
    if ((!proof && !moments) || !canRunAuxiliarySummary()) return;
    const { fixes, added } = await RT.checkReply({ room, story, persona, prefs: state.prefs, secrets: state.secrets, turnIdx, proof, moments });
    if (added) await S.saveRoom(room);
    if (!fixes.length) return;
    if (state.prefs.rpProofAuto) {
      const changed = await applyProofFixes({ room, turnIdx, replyId: reply.id, fixes });
      if (changed.length) return showProofCard({ room, turnIdx, replyId: reply.id, fixes: changed, done: true });
    }
    showProofCard({ room, turnIdx, replyId: reply.id, fixes });
  }

  let momentFill = null; // { roomId, done, total, added, stop }
  async function startMomentFill({ room, story, lastN, onChange }) {
    if (momentFill) return;
    const batches = RT.momentBatches(room, lastN);
    if (!batches.length) return toast('새로 모을 대화가 없어요.');
    if (!confirm(`지난 대화에서 작은 에피소드를 모을까요?\n요약 맡길 AI를 ${batches.length}번 부릅니다. 중간에 멈춰도 읽은 데까지는 남습니다.`)) return;
    momentFill = { roomId: room.id, done: 0, total: batches.length, added: 0, stop: false };
    onChange();
    try {
      const added = await RT.fillMoments({
        room, story, prefs: state.prefs, secrets: state.secrets, batches,
        isStopped: () => momentFill.stop,
        onProgress: async (done, total, n) => {
          Object.assign(momentFill, { done, total, added: n });
          await S.saveRoom(room);
          onChange();
        },
      });
      toast(`에피소드 ${added}줄을 모았어요.`);
    } catch (e) {
      toast(e.message || '에피소드를 모으지 못했어요.', 'err', 5000);
    } finally {
      momentFill = null;
      onChange();
    }
  }

  // 통합 장기기억 창 진입 (기존 요약 메모리와 RP 도우미 단일화)
  function openCrackSummaryMemoryModal() {
    openRpHelperModal('memory');
  }

  // 기존 확장프로그램 복원 1: 채팅방 오른쪽 메뉴 > 삽화 (NovelAI) 스튜디오
  function openChatIllustrationModal(room, story, targetTurnIdxOverride = null) {
    if (!room) return;
    const aiTurnChoices = (room.turns || [])
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => (t.replies || []).length > 0);
    let selTurnIdx =
      targetTurnIdxOverride !== null && aiTurnChoices.some((x) => x.idx === targetTurnIdxOverride)
        ? targetTurnIdxOverride
        : aiTurnChoices.length
        ? aiTurnChoices[aiTurnChoices.length - 1].idx
        : -1;
    let showKeySetup = !Boolean((state.secrets.naiKey || '').trim());

    const collectRoomIllustrations = () => {
      const list = [];
      (room.turns || []).forEach((t, ti) => {
        const rIdx = Math.min((t.replies || []).length - 1, Math.max(0, Number(t.activeIdx) || 0));
        const rep = (t.replies || [])[rIdx];
        (rep?.illustrations || []).forEach((il, ii) => {
          list.push({ ti, rIdx, ii, url: il.dataUrl || il.url || '', prompt: il.prompt || '', createdAt: il.createdAt });
        });
      });
      return list.reverse();
    };

    const paint = () => {
      const p = state.prefs;
      const hasNaiKey = Boolean((state.secrets.naiKey || '').trim());
      const charTagsVal =
        room.painterCharTags !== undefined ? room.painterCharTags : story?.painterCharTags || '';
      const styleTagsVal =
        p.painterStyleTags || 'masterpiece, best quality, very aesthetic, absurdres, anime coloring, detailed background, dramatic lighting';
      const gallery = collectRoomIllustrations();

      openModal(`
        <div class="modal-sheet wide" style="max-width:580px">
          <div class="modal-header">
            <h2>삽화 (NovelAI)</h2>
            <button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button>
          </div>
          <div class="modal-content" style="gap:14px">
            <div class="sub-card" style="padding:12px 14px;gap:10px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <div>
                  <strong style="font-size:13.5px">현재 장면 삽화 그리기</strong>
                  <div class="sub small">선택한 대화 턴의 장면을 읽어 NovelAI 삽화를 생성하고 말풍선 아래에 바로 첨부합니다.</div>
                </div>
                <span class="tag ${hasNaiKey ? 'green' : ''}">${hasNaiKey ? 'NovelAI 연결됨' : '토큰 연결 필요'}</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <select class="inp" id="selIllustTurn" style="flex:1;min-width:180px">
                  ${
                    !aiTurnChoices.length
                      ? `<option value="-1">그릴 대화 턴이 아직 없습니다</option>`
                      : aiTurnChoices
                          .slice()
                          .reverse()
                          .map(({ t, idx }) => {
                            const rep = (t.replies || [])[t.activeIdx || 0];
                            const snip = String(rep?.content || '')
                              .replace(/\{\{img::[^}]+\}\}/g, '')
                              .replace(/\s+/g, ' ')
                              .trim()
                              .slice(0, 34);
                            return `<option value="${idx}" ${idx === selTurnIdx ? 'selected' : ''}>#${idx + 1}턴 · ${esc(
                              snip || '장면'
                            )}…</option>`;
                          })
                          .join('')
                  }
                </select>
                <button type="button" class="btn primary" id="btnGenerateRoomIllust" ${
                  !aiTurnChoices.length ? 'disabled' : ''
                }>${UI_ICONS.palette}<span>삽화 생성</span></button>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              <div class="field-block">
                <span class="small sub" style="font-weight:600">모델</span>
                <select class="inp" id="selIllustModel">
                  <option value="nai-diffusion-4-5-full" ${
                    (p.naiModel || 'nai-diffusion-4-5-full') === 'nai-diffusion-4-5-full' ? 'selected' : ''
                  }>NAI Diffusion V4.5 Full</option>
                  <option value="nai-diffusion-4-5-curated" ${
                    p.naiModel === 'nai-diffusion-4-5-curated' ? 'selected' : ''
                  }>NAI Diffusion V4.5 Curated</option>
                  <option value="nai-diffusion-5-preview" ${
                    p.naiModel === 'nai-diffusion-5-preview' ? 'selected' : ''
                  }>NAI Diffusion V5 (무료 배터리 보호)</option>
                </select>
              </div>
              <div class="field-block">
                <span class="small sub" style="font-weight:600">구도 / 비율</span>
                <select class="inp" id="selIllustOrient">
                  <option value="landscape" ${(p.naiOrientation || 'landscape') === 'landscape' ? 'selected' : ''}>가로 와이드 (1216×832)</option>
                  <option value="square" ${p.naiOrientation === 'square' ? 'selected' : ''}>정사각형 (1024×1024)</option>
                  <option value="portrait" ${p.naiOrientation === 'portrait' ? 'selected' : ''}>세로 포트레이트 (832×1216)</option>
                </select>
              </div>
            </div>

            <div class="field-block" style="gap:6px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <span class="small sub" style="font-weight:600">등장인물 고정 외형 태그 (영문 단부루 태그)</span>
                ${
                  story?.id
                    ? `<label class="small sub" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer">
                        <input type="checkbox" id="chkSaveCharTagsToStory" checked>
                        <span>이 작품의 기본 태그로도 저장</span>
                      </label>`
                    : ''
                }
              </div>
              <textarea class="inp" id="inpIllustCharTags" rows="2" placeholder="예: 1boy, tall, black hair, half updo, dark eyes, military uniform">${esc(
                charTagsVal
              )}</textarea>
            </div>

            <div class="field-block" style="gap:6px">
              <span class="small sub" style="font-weight:600">기본 화풍 / 퀄리티 태그</span>
              <textarea class="inp" id="inpIllustStyleTags" rows="2">${esc(styleTagsVal)}</textarea>
            </div>

            ${
              gallery.length
                ? `<div class="field-block" style="gap:8px">
                    <span class="small sub" style="font-weight:600">이 대화방 삽화 보관함 (${gallery.length}장)</span>
                    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;max-height:200px;overflow-y:auto">
                      ${gallery
                        .map(
                          (g) => `
                        <div style="position:relative;border-radius:10px;overflow:hidden;border:1px solid var(--sep);aspect-ratio:4/3;background:var(--panel-2)">
                          <img src="${esc(g.url)}" alt="삽화" data-illust-zoom="${esc(g.url)}" style="width:100%;height:100%;object-fit:cover;cursor:zoom-in">
                          <button type="button" class="tbtn small" data-illust-del="${g.ti}:${g.rIdx}:${g.ii}" style="position:absolute;top:5px;right:5px;min-height:24px;padding:0 7px;background:rgba(20,18,26,0.72);color:#fff;border-radius:999px">삭제</button>
                        </div>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }

            <details ${showKeySetup ? 'open' : ''} class="sub-card" style="padding:10px 12px">
              <summary style="cursor:pointer;font-weight:650;font-size:13px">NovelAI 토큰 연결 및 잔액 확인</summary>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
                <div style="display:flex;gap:6px">
                  <input type="password" class="inp" id="inpModalNaiKey" value="${esc(
                    state.secrets.naiKey || ''
                  )}" placeholder="NovelAI Persistent API Token (pst-...)" style="flex:1">
                  <button type="button" class="btn sm" id="btnCheckNaiQuota">잔액 확인</button>
                </div>
                <input type="text" class="inp" id="inpModalNaiProxy" value="${esc(
                  p.naiProxyUrl || ''
                )}" placeholder="CORS 중계 프록시 주소 (선택 / 비워 두면 직접 호출)">
                <div class="sub small" id="lblNaiQuotaStatus">V5 선택 시 무료 배터리(freeHigh &le; 3)가 소진되면 유료 안라스 보호를 위해 자동 중단됩니다.</div>
              </div>
            </details>
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" style="flex:1" data-close-modal>닫기</button>
            <button type="button" class="btn primary" style="flex:1.3" id="btnSaveIllustConfig">${UI_ICONS.check}<span>설정 저장</span></button>
          </div>
        </div>`);

      const saveFormFields = async () => {
        p.naiModel = $('selIllustModel')?.value || 'nai-diffusion-4-5-full';
        p.naiOrientation = $('selIllustOrient')?.value || 'landscape';
        p.painterStyleTags = ($('inpIllustStyleTags')?.value || '').trim();
        if ($('inpModalNaiProxy')) p.naiProxyUrl = $('inpModalNaiProxy').value.trim();
        if ($('inpModalNaiKey')) {
          state.secrets.naiKey = $('inpModalNaiKey').value.trim();
          await S.saveSecrets(state.secrets);
        }
        const nextCharTags = ($('inpIllustCharTags')?.value || '').trim();
        room.painterCharTags = nextCharTags;
        if (story?.id && $('chkSaveCharTagsToStory')?.checked) {
          story.painterCharTags = nextCharTags;
          await S.saveStory(story);
        }
        await savePrefs();
        await S.saveRoom(room);
      };

      document.querySelectorAll('[data-illust-zoom]').forEach((img) => {
        img.onclick = () => openImageLightbox(img.dataset.illustZoom);
      });
      document.querySelectorAll('[data-illust-del]').forEach((btn) => {
        btn.onclick = async () => {
          const [ti, ri, ii] = btn.dataset.illustDel.split(':').map(Number);
          const rep = room.turns?.[ti]?.replies?.[ri];
          if (!rep?.illustrations) return;
          rep.illustrations.splice(ii, 1);
          await S.saveRoom(room);
          renderActiveChatRoom();
          paint();
        };
      });
      $('btnCheckNaiQuota')?.addEventListener('click', async () => {
        await saveFormFields();
        const lbl = $('lblNaiQuotaStatus');
        if (!state.secrets.naiKey) {
          toast('NovelAI Persistent API Token(pst-...)을 먼저 입력해 주세요.', 'warn');
          return;
        }
        if (lbl) lbl.textContent = 'NovelAI 잔액과 V5 배터리를 확인하고 있어요…';
        try {
          const st = await FX.checkNovelAiAccountStatus({
            apiKey: state.secrets.naiKey,
            proxyUrl: state.prefs.naiProxyUrl,
          });
          if (lbl) {
            lbl.textContent = `보유 안라스: ${(st.anlasTotal || 0).toLocaleString()} Anlas${
              st.v5FreeHigh !== null ? ` / V5 무료 배터리: ${st.v5FreeHigh}` : ''
            }`;
          }
          toast('NovelAI 연결을 확인했어요!');
        } catch (err) {
          if (lbl) lbl.textContent = `확인 실패: ${err.message || err}`;
        }
      });
      $('btnSaveIllustConfig').onclick = async () => {
        await saveFormFields();
        closeModal();
        if (state.nav === 'chatroom') renderActiveChatRoom();
        toast('삽화 설정을 저장했어요.');
      };
      $('btnGenerateRoomIllust')?.addEventListener('click', async () => {
        await saveFormFields();
        const pickedIdx = Number($('selIllustTurn')?.value ?? selTurnIdx);
        if (!state.secrets.naiKey) {
          showKeySetup = true;
          paint();
          toast('아래 [NovelAI 토큰 연결]에 pst-... 토큰을 입력해 주세요.', 'warn');
          return;
        }
        if (pickedIdx < 0) return;
        closeModal();
        await runFastNaiPaint(pickedIdx);
      });
    };

    paint();
  }

  // ==================== 날씨 · 시간대 · 음악 (원본 확장을 옮긴 js/ambient-weather.js) ====================
  // 대화방에 처음 들어갈 때 불러온다. 설정은 원본과 같은 자리(localStorage cawf_*)에 저장된다.
  let ambientLoading = null;
  function loadAmbient() {
    if (ambientLoading) return ambientLoading;
    const p = state.prefs;
    const sound = { rain: 'rain', fireplace: 'fire', fire: 'fire', cafe: 'cafe', wind: 'wind' }[p.ambientSound];
    if (!localStorage.getItem('cawf_settings_v1')) {
      // 예전 화면에서 고른 효과와 소리를 이어받는다
      const effect = { petals: 'sakura', rain: 'rain', snow: 'snow', fireflies: 'fireflies' }[p.weatherEffect];
      localStorage.setItem('cawf_settings_v1', JSON.stringify({ ...(effect ? { effect } : {}), ...(sound ? { soundEnabled: true } : {}) }));
    }
    window.DearestAmbientHost = {
      roomId: () => (state.nav === 'chatroom' && state.activeRoomId !== '__tut_preview__' ? state.activeRoomId : ''),
      storyId: () => state.rooms.find((r) => r.id === state.activeRoomId)?.storyId || '',
      stage: () => document.querySelector('#viewChatRoom .chat-layout'),
      latest: () => {
        const turns = getCurrentChatContext()?.room?.turns || [];
        for (let i = turns.length - 1; i >= 0; i--) {
          const text = (turns[i].replies || [])[turns[i].activeIdx || 0]?.content;
          if (text) return text;
        }
        return '';
      },
      isDark: () => state.prefs.colorMode === 'dark',
      initialSfx: sound || '',
    };
    ambientLoading = new Promise((resolve) => {
      const el = document.createElement('script');
      el.src = `./js/ambient-weather.js${new URL(document.querySelector('script[src*="js/app.js"]').src).search}`;
      el.onload = () => resolve(window.DearestAmbient || null);
      el.onerror = () => { ambientLoading = null; resolve(null); };
      document.head.appendChild(el);
    });
    return ambientLoading;
  }
  function syncAmbient() {
    if (state.nav !== 'chatroom') {
      window.DearestAmbient?.close();
      window.DearestAmbient?.sync();
    } else if (!state.busyAbort) {
      if (window.DearestAmbient) window.DearestAmbient.sync();
      else loadAmbient();
    }
  }
  async function openAmbientPanel() {
    const fx = await loadAmbient();
    if (!fx) return toast('날씨 · 음악 기능을 불러오지 못했어요. 연결을 확인해 주세요.', 'err');
    fx.open();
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
            <div style="display:flex;justify-content:space-between"><span>상황/행동 지문 입력</span><code>*지문*</code></div>
            <div style="display:flex;justify-content:space-between"><span>단축어 실행</span><code>/단축어이름</code></div>
            <div style="display:flex;justify-content:space-between"><span>열린 모달 / 팝오버 닫기</span><code>Esc</code></div>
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
    const paintRoomFld = () => {
      const folders = Array.isArray(state.prefs.roomFolders) ? state.prefs.roomFolders : [];
      openModal(
        `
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
        </div>`,
        {
          key: 'room-folder-pick',
          onReturn: () => paintRoomFld(),
        }
      );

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
        window.__openCreateFolderModal?.();
      };
    };
    paintRoomFld();
  }

  // ==================== 로그 저장 (원본 확장을 옮긴 js/transcript.js) ====================
  let transcriptLoading = null;
  function loadTranscript() {
    if (transcriptLoading) return transcriptLoading;
    const roomOf = (id) => state.rooms.find((r) => r.id === id);
    const storyOf = (room) => state.stories.find((s) => s.id === room?.storyId);
    window.DearestTranscriptHost = {
      route: () => (state.nav === 'chatroom' && state.activeRoomId ? { chatId: state.activeRoomId, storyId: roomOf(state.activeRoomId)?.storyId || '' } : null),
      title: () => { const room = roomOf(state.activeRoomId); return storyOf(room)?.title || room?.title || ''; },
      isDark: () => state.prefs.colorMode === 'dark',
      chat: (id) => {
        const room = roomOf(id);
        const last = [...(room.turns || [])].reverse().find((t) => t.replies?.length);
        return {
          title: room.title || '',
          createdAt: room.createdAt || null,
          model: last?.replies[last.activeIdx || 0]?.model || '',
          story: { name: storyOf(room)?.title || '', userNote: room.userNote || '' },
        };
      },
      messages: (id, withImages) => FX.transcriptMessages(roomOf(id), storyOf(roomOf(id)), getCurrentChatContext()?.persona, withImages),
      memories: (id) => {
        const { mem } = ensureRoomMemoryAndFlags(roomOf(id));
        const lines = (v) => String(v || '').split('\n').map((l) => l.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean).map((summary) => ({ title: '', summary, createdAt: null }));
        const list = [...lines(mem.timeline), ...lines(mem.eventLog), ...(mem.summaryCards || []).map((c) => ({ title: String(c.title || ''), summary: String(c.summary || ''), createdAt: null }))];
        return { memories: list, total: list.length, failure: '' };
      },
      download: async (files, signal) => {
        for (const [i, f] of files.entries()) {
          if (i) await new Promise((r) => setTimeout(r, 400));
          if (signal?.aborted) throw new DOMException('cancelled', 'AbortError');
          await FX.shareOrDownloadBlob(f.blob, f.name);
        }
      },
    };
    transcriptLoading = new Promise((resolve) => {
      const el = document.createElement('script');
      el.src = `./js/transcript.js${new URL(document.querySelector('script[src*="js/app.js"]').src).search}`;
      el.onload = () => resolve(window.DearestTranscript || null);
      el.onerror = () => { transcriptLoading = null; resolve(null); };
      document.head.appendChild(el);
    });
    return transcriptLoading;
  }
  async function openTranscript() {
    const tr = await loadTranscript();
    if (!tr) return toast('로그 저장 창을 불러오지 못했어요. 연결을 확인해 주세요.', 'err');
    tr.open();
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

    const stats = RP.getMemoryInjectionStats(room, story, persona, p);
    const mediaEntries = Object.entries(story.mediaMap || {});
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
      compact: '짧게',
      short_mid: '조금 짧게',
      mid_1200: '보통',
      dearest_1500: '조금 길게',
      crack_std: '조금 길게',
      long: '길게',
      custom: `${(Number(p.replyTargetChars) || 1750).toLocaleString()}자`,
      free: '자유',
    };
    const thinkShortMap = { off: '끄기', low: '낮음', medium: '보통', high: '높음' };
    const canThinkNow = L.supportsThinkingLevel(p.activeModel);
    const lenThinkSummary = canThinkNow
      ? `${lenShortMap[p.replyLengthMode] || '조금 길게'} / ${thinkShortMap[p.thinkLevel] || '끄기'}`
      : lenShortMap[p.replyLengthMode] || '조금 길게';
    const curColorMode = p.colorMode === 'dark' ? 'dark' : 'light';
    const curChatUi = p.crackChatUi === 'bubble' ? 'bubble' : 'novel';
    const antiImpOn = room.preventUserImpersonation !== false;
    const crackSafetyOn = L.isSafetyRoom(story, room);
    const activeFldName = folders.find((f) => f.id === room.folderId)?.name || '선택 안 함';
    const illustCount = (room.turns || []).reduce((acc, t) => {
      const rep = (t.replies || [])[t.activeIdx || 0];
      return acc + ((rep?.illustrations || []).length || 0);
    }, 0);
    const fxActiveLabel = window.DearestAmbient?.label() || '자동';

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
                    `<img src="${esc(url)}" alt="${esc(k)}" title="${esc(k.replace(/::/g, ' / '))}" class="cr-drawer-media-thumb" data-dr-zoom="${esc(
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
        <button type="button" class="drawer-flat-row" id="drMenuMemory">
          <span class="drawer-row-left">${UI_ICONS.memory}<span>RP 도우미</span></span>
          <span class="drawer-row-right">${esc(memStatus)} ›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuLengthThink">
          <span class="drawer-row-left">${UI_ICONS.length}<span>답변 길이${canThinkNow ? ' / 생각 수준' : ''}</span></span>
          <span class="drawer-row-right">${esc(lenThinkSummary)} ›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuIllustration">
          <span class="drawer-row-left">${UI_ICONS.palette}<span>삽화 (크랙 페인터)</span></span>
          <span class="drawer-row-right" id="drPainterStatusTxt">${
            !FX.Painter?.isEnabled?.()
              ? '꺼짐 ›'
              : illustCount > 0
              ? `${illustCount}장 ›`
              : state.secrets.naiKey
              ? '연결됨 ›'
              : '설정 ›'
          }</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuAmbientFx">
          <span class="drawer-row-left">${UI_ICONS.sparkle}<span>분위기 / 환경음</span></span>
          <span class="drawer-row-right">${esc(fxActiveLabel)} ›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuShortcutsGuide">
          <span class="drawer-row-left">${CRACK_ICONS.keyboard}<span>키보드 단축키</span></span>
          <span class="drawer-row-right">›</span>
        </button>
      </div>

      <div class="cr-drawer-divider"></div>
      <div class="drawer-sec-label">스토리 고급 설정</div>
      <div class="drawer-flat-list">
        <label class="drawer-flat-row" style="cursor:pointer" title="켜면 세이프티 영문 거절 지침이 적용되며, 언세이프티(성인) 작품에서는 끄고 플레이합니다">
          <span class="drawer-row-left">${UI_ICONS.shield}<span>세이프티</span></span>
          <input type="checkbox" class="switch" id="drChkCrackSafety" ${crackSafetyOn ? 'checked' : ''}>
        </label>
        <label class="drawer-flat-row" style="cursor:pointer">
          <span class="drawer-row-left">${UI_ICONS.shield}<span>유저 사칭 방지</span></span>
          <input type="checkbox" class="switch" id="drChkAntiImp" ${antiImpOn ? 'checked' : ''}>
        </label>
      </div>

      <div class="cr-drawer-divider"></div>
      <div class="drawer-sec-label">화면 표시</div>
      <div class="drawer-flat-list">
        <div class="drawer-flat-row" style="cursor:default">
          <span class="drawer-row-left">${UI_ICONS.sun}<span>화면 모드</span></span>
          <div class="seg" id="drSegChatMode" style="padding:2px;flex-wrap:nowrap;flex:none">
            <button type="button" class="${curColorMode === 'light' ? 'on' : ''}" data-cmode="light" style="padding:3px 10px;font-size:11.5px;white-space:nowrap">라이트</button>
            <button type="button" class="${curColorMode === 'dark' ? 'on' : ''}" data-cmode="dark" style="padding:3px 10px;font-size:11.5px;white-space:nowrap">다크</button>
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
          <span class="drawer-row-right">${esc(FONT_LABELS[p.fontFamily] || '프리텐다드')} / ${p.fontSize}px ›</span>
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
          <span class="drawer-row-left">${UI_ICONS.download}<span>로그 저장</span></span>
          <span class="drawer-row-right">›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuSendLibrary">
          <span class="drawer-row-left">${UI_ICONS.book || UI_ICONS.folder}<span>크랙 라이브러리로 보내기</span></span>
          <span class="drawer-row-right">›</span>
        </button>
        <button type="button" class="drawer-flat-row" id="drMenuSelectiveCapture">
          <span class="drawer-row-left">${UI_ICONS.image}<span>대화 캡처</span></span>
          <span class="drawer-row-right">선택 저장 ›</span>
        </button>
      </div>`;

    $('drBtnMediaAll')?.addEventListener('click', () => openCrackMediaGalleryModal(story));
    body.querySelectorAll('[data-dr-zoom]').forEach((img) => {
      img.onclick = () => openImageLightbox(img.dataset.drZoom);
    });
    $('drMenuPersona').onclick = () => openCrackPersonaModal(room);
    $('drMenuUserNote').onclick = () => openCrackUserNoteModal(room, story);
    $('drMenuMemory').onclick = () => openRpHelperModal('memory');
    $('drMenuLengthThink').onclick = () => openCrackLengthThinkModal();
    if (FX.Painter?.countRoomShots && FX.Painter.isEnabled()) {
      FX.Painter.countRoomShots(room.id)
        .then((cnt) => {
          const total = Math.max(illustCount, Number(cnt) || 0);
          const el = $('drPainterStatusTxt');
          if (el && total > 0) el.textContent = `${total}장 ›`;
        })
        .catch(() => {});
    }
    $('drMenuIllustration').onclick = (ev) => {
      ev.stopPropagation();
      if (!FX.Painter) {
        openChatIllustrationModal(room, story);
        return;
      }
      const painterOn = FX.Painter.isEnabled();
      openPopoverNear(
        $('drMenuIllustration'),
        `<div style="display:flex;flex-direction:column;gap:3px">
           <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 8px;border-bottom:1px solid var(--border-subtle);cursor:pointer">
             <span style="font-weight:650;font-size:12.5px">채팅방 삽화 표시</span>
             <input type="checkbox" class="switch" id="popChkPainterEnable" ${painterOn ? 'checked' : ''}>
           </label>
           <button type="button" class="nav-btn" id="popOpenPainterStudio">삽화 스튜디오 열기</button>
           <button type="button" class="nav-btn" id="popOpenPainterGallery">삽화 갤러리 (보관함)</button>
           <button type="button" class="nav-btn" id="popOpenPainterChars">등장인물 / 외형 관리</button>
           <button type="button" class="nav-btn" id="popOpenPainterSettings">페인터 전체 설정 (모델·프리셋)</button>
         </div>`,
        { widthHint: 244 }
      );
      $('popChkPainterEnable')?.addEventListener('change', (e) => {
        FX.Painter.setEnabled(e.target.checked);
        renderChatDrawer();
        renderActiveChatRoom();
      });
      $('popOpenPainterStudio').onclick = () => {
        closePopover();
        if (!FX.Painter.isEnabled()) FX.Painter.setEnabled(true);
        FX.Painter.openStudioForTurn();
      };
      $('popOpenPainterGallery').onclick = () => {
        closePopover();
        FX.Painter.openGallery();
      };
      $('popOpenPainterChars').onclick = () => {
        closePopover();
        FX.Painter.openSettings('characters');
      };
      $('popOpenPainterSettings').onclick = () => {
        closePopover();
        FX.Painter.openSettings('connect');
      };
    };
    $('drMenuAmbientFx').onclick = () => openAmbientPanel();
    $('drMenuShortcutsGuide').onclick = () => openCrackShortcutsGuideModal();
    $('drMenuFont').onclick = () => openCrackFontModal();
    $('drMenuFolderPick').onclick = () => openCrackRoomFolderModal(room);
    $('drMenuExport').onclick = () => openTranscript();
    $('drMenuSendLibrary').onclick = async () => {
      const res = await FX.sendToCrackLibrary(story, room, persona, state.prefs.crackLibraryUrl);
      toast(res.mode === 'direct' ? '크랙 라이브러리 서재로 전송했어요!' : '서재 호환 파일을 저장했어요!');
    };
    $('drMenuSelectiveCapture')?.addEventListener('click', () => {
      if (window.innerWidth <= 960) {
        state.drawerOpen = false;
        $('chatDrawer').hidden = true;
        if ($('chatDrawerBackdrop')) $('chatDrawerBackdrop').hidden = true;
      }
      if (FX.SelectiveCapture?.start) {
        FX.SelectiveCapture.start(room.id);
      } else {
        toast('대화 캡처 모듈을 불러오지 못했습니다.', 'warn');
      }
    });

    $('drSegChatMode').querySelectorAll('[data-cmode]').forEach((b) => {
      b.onclick = async () => {
        p.colorMode = b.dataset.cmode === 'dark' ? 'dark' : 'light';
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
          : '세이프티 모드를 껐어요 (언세이프티 / 성인 서사 허용).'
      );
    });
    $('drChkAntiImp').onchange = async (e) => {
      room.preventUserImpersonation = e.target.checked;
      await S.saveRoom(room);
      toast(e.target.checked ? '유저 사칭 방지를 켰어요.' : '유저 사칭 방지를 껐어요.');
    };
  }

  // ==================== 원본 크랙 RP 도우미 v3.0.35+ macOS Sequoia 창 1:1 복원 (.rph-sw-shell) ====================
  const RPH_MAC_ICONS = {
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.8 20 8l-8 4.2L4 8l8-4.2Z"/><path d="M4 12.2 12 16.4l8-4.2M4 16.2 12 20.4l8-4.2"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4.5" width="16" height="15.5" rx="2.5"/><path d="M8 9.2h8M8 13h8M8 16.6h5"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.6 5.6c2.7 0 5.7.9 8.4 2.7v11.4c-2.7-1.7-5.7-2.5-8.4-2.5V5.6Zm16.8 0c-2.7 0-5.7.9-8.4 2.7v11.4c2.7-1.7 5.7-2.5 8.4-2.5V5.6Z"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.6" cy="8.2" r="3.1"/><path d="M4 18.8c.6-3 2.8-4.8 5.6-4.8s5 1.8 5.6 4.8"/><circle cx="16.8" cy="9" r="2.3"/><path d="M16.4 14.4c2 .3 3.5 1.7 3.9 4.2"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.8v16.4M6 4.8h11.6l-2.4 4.1 2.4 4.1H6"/></svg>',
    bridge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2.4"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx="1"/><path d="M9.5 3.6v2.9M14.5 3.6v2.9M9.5 17.5v2.9M14.5 17.5v2.9M3.6 9.5h2.9M3.6 14.5h2.9M17.5 9.5h2.9M17.5 14.5h2.9"/></svg>',
    wing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.6 5.4c-4.5.4-8.6 2.6-11.4 6.4L4.8 19.2l7.4-2.4c3.8-2.8 6-6.9 6.4-11.4ZM4.8 19.2l5.6-5.6"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.2 5h13.6A2.2 2.2 0 0 1 21 7.2v7.4a2.2 2.2 0 0 1-2.2 2.2h-8.4L5.6 20v-3.2h-.4A2.2 2.2 0 0 1 3 14.6V7.2A2.2 2.2 0 0 1 5.2 5Z"/><path d="M8.2 10.9h7.6M8.2 13.5h4.6"/></svg>',
    tray: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 13.2 6 5.8A2 2 0 0 1 8 4.3h8a2 2 0 0 1 2 1.5l1.8 7.4v4.3a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2v-4.3Z"/><path d="M4.3 13.5h4.4a3.3 3.3 0 0 0 6.6 0h4.4"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7.5h16M4 16.5h16"/><circle cx="9.5" cy="7.5" r="2.1" fill="var(--sw-side,#fff)"/><circle cx="14.8" cy="16.5" r="2.1" fill="var(--sw-side,#fff)"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.5" cy="12" r="4"/><path d="M12.5 12H21M18 12v3M21 12v2.2"/></svg>',
  };

  // 원본 크랙 RP 도우미 vQuick() 빠른 제어창 (일반 클릭 시 표시 / 길게 누르면 전체 창 열기)
  function openRpQuickPopover(anchorEl) {
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const { room, story, persona } = ctxObj;
    const { mem, flags } = ensureRoomMemoryAndFlags(room);
    let qRwLevel = RP.rewriteSetup(state.prefs).level;
    let qRwHint = String(state.prefs._rphQuickRwHint || '');

    const renderQuickPop = () => {
      const stats = RP.getMemoryInjectionStats(room, story, persona, state.prefs);
      const mCap = Math.max(3000, Math.min(100000, Number(state.prefs.rpMainBudgetChars) || 50000));
      const subOn = state.prefs.rpSubCarrierEnabled !== false;
      const sent = stats.masterOn ? measureSentMemory({ room, story, persona }) : null;
      const errLogs = RP.getRpErrorLogs ? RP.getRpErrorLogs() : [];
      const latestErr = mem.lastSummaryMeta?.status === 'error' ? mem.lastSummaryMeta.errorMessage : errLogs[0]?.message || '';
      const lvList = [
        [1, '1 문체'],
        [2, '2 말투'],
        [3, '3 개연성'],
        [4, '4 재구성'],
        [5, '5 새로'],
      ];
      const itemRows = [
        ['useSituation', '현재 상황', stats.stateChars, flags.useSituation],
        ['useThreads', '복선 · 약속', stats.threadChars, flags.useThreads],
        ['useTimeline', '연표', stats.timelineChars, flags.useTimeline],
        ['useSummaryCards', `장기기억 카드 (${stats.cardsActive}장)`, stats.cardsChars + stats.logChars, flags.useSummaryCards],
        ['useRelations', `인물 · 관계 · 인지 (${stats.relCount}건)`, stats.relChars + stats.charSlotChars, flags.useRelations],
        ['useLorebook', `자료집 (${room.lorebook?.length || 0}개)`, stats.loreChars, flags.useLorebook],
        ['useUserNote', '유저 노트', (stats.noteText || '').length, flags.useUserNote],
      ];

      openPopoverNear(
        anchorEl,
        `<div class="rph-quick-pop" id="crsQuickPop">
          ${
            latestErr
              ? `<div class="sq-alert">
                  <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">최근 알림: ${esc(latestErr)}</span>
                  <button type="button" class="sw-cap-p" id="qBtnOpenErrTab">자세히</button>
                </div>`
              : ''
          }
          <div class="sq-head">
            <div class="sq-head-t">
              <b>보내는 기억</b>
              <small>${
                stats.masterOn
                  ? `${sent.chars.toLocaleString()} / ${mCap.toLocaleString()}자 · 저장 ${stats.memoryOnlyChars.toLocaleString()}자${sent.leftCount ? ` · 빠짐 ${sent.leftCount}개` : ''}`
                  : `전달 꺼짐 · 상한 ${mCap.toLocaleString()}자`
              }</small>
            </div>
            <div class="sq-head-r">
              <input type="checkbox" class="switch" id="qSwMasterArm" ${stats.masterOn ? 'checked' : ''} aria-label="기억 전달 켜고 끄기">
              <button type="button" class="sq-close-btn" id="qBtnCloseQuick" aria-label="닫기">✕</button>
            </div>
          </div>

          <div class="sq-ctrl">
            <label class="sq-subchk">
              <input type="checkbox" id="qChkSubCarrier" ${subOn ? 'checked' : ''}>
              <span>서브에도 넣기</span>
            </label>
            <span class="sq-capgrp" title="메인 분량 상한">
              <small>상한</small>
              ${[10000, 30000, 50000, 100000]
                .map(
                  (n) =>
                    `<button type="button" class="sw-cap-p ${mCap === n ? 'is-on' : ''}" data-q-cap="${n}">${n / 10000}만</button>`
                )
                .join('')}
            </span>
          </div>

          <div class="sq-ctrl">
            <span class="sq-subchk" style="cursor:default">
              <span>단계</span>
              <button type="button" class="sq-lv-more" id="qBtnOpenBridgeDetail" title="1~5단계 상세 및 답변 보정">상세…</button>
            </span>
            <span class="sq-lv-seg" role="radiogroup" aria-label="다시 쓰기 단계">
              ${lvList
                .map(
                  ([lv, lbl]) =>
                    `<button type="button" role="radio" aria-checked="${qRwLevel === lv}" class="${qRwLevel === lv ? 'is-on' : ''}" data-q-rwlv="${lv}">${esc(lbl)}</button>`
                )
                .join('')}
            </span>
          </div>

          <div class="sq-ctrl">
            <div class="sq-hint-wrap">
              <input type="text" class="sq-hint-in" id="qInpRwHint" value="${esc(qRwHint)}" placeholder="방향 지시 (선택 · Enter 실행)" aria-label="재생성 방향 지시">
              ${qRwHint.trim() ? `<button type="button" class="sq-hint-clr" id="qBtnClearRwHint" title="지시 비우기" aria-label="지시 비우기">×</button>` : ''}
            </div>
            <button type="button" class="sq-redo-btn" id="qBtnRunRewrite" ${state.busyAbort ? 'disabled' : ''}>${
              state.busyAbort ? '작성 중…' : '다시 쓰기'
            }</button>
          </div>

          <div class="sq-list">
            ${
              !stats.masterOn
                ? `<div class="sub small" style="padding:18px 8px;text-align:center">전달 중인 기억 항목이 없습니다. 저장된 기억은 그대로 보존됩니다.</div>`
                : `<div class="sq-gt">저장된 전달 항목 ${itemRows.filter((r) => r[3]).length}</div>` +
                  itemRows
                    .map(
                      ([fk, lbl, chCnt, isOn]) => `
                  <label class="sq-row ${isOn ? '' : 'is-off'}">
                    <span class="sq-row-l">
                      <input type="checkbox" data-q-flag="${fk}" ${isOn ? 'checked' : ''}>
                      <span>${esc(lbl)}</span>
                    </span>
                    <span class="sq-row-r">${isOn ? `${chCnt.toLocaleString()}자` : '제외됨'}</span>
                  </label>`
                    )
                    .join('')
            }
          </div>

          <div class="sq-foot">
            <span class="sq-foot-hint">길게 누르면 전체 창</span>
            <button type="button" class="sq-full-btn" id="qBtnOpenFullRph">전체 열기</button>
          </div>
        </div>`,
        { extraClass: 'rph-quick-sheet', widthHint: 364 }
      );

      $('qBtnCloseQuick')?.addEventListener('click', () => closePopover());
      $('qBtnOpenFullRph')?.addEventListener('click', () => {
        closePopover();
        openRpHelperModal('check');
      });
      $('qBtnOpenBridgeDetail')?.addEventListener('click', () => {
        closePopover();
        openRpHelperModal('bridge');
      });
      $('qBtnClearRwHint')?.addEventListener('click', () => {
        qRwHint = '';
        state.prefs._rphQuickRwHint = '';
        renderQuickPop();
      });
      $('qBtnOpenErrTab')?.addEventListener('click', () => {
        closePopover();
        openRpHelperModal('settings_adv');
      });
      $('qSwMasterArm')?.addEventListener('change', async (e) => {
        room.rpMemoryEnabled = Boolean(e.target.checked);
        await S.saveRoom(room);
        renderActiveChatRoom();
        renderQuickPop();
      });
      $('qChkSubCarrier')?.addEventListener('change', async (e) => {
        state.prefs.rpSubCarrierEnabled = Boolean(e.target.checked);
        await savePrefs();
        renderQuickPop();
      });
      document.querySelectorAll('[data-q-cap]').forEach((b) => {
        b.onclick = async () => {
          state.prefs.rpMainBudgetChars = Number(b.dataset.qCap) || 50000;
          await savePrefs();
          renderActiveChatRoom();
          renderQuickPop();
        };
      });
      document.querySelectorAll('[data-q-flag]').forEach((chk) => {
        chk.onchange = async () => {
          RP.setRpFlag(room, chk.dataset.qFlag, chk.checked);
          if (chk.dataset.qFlag === 'useUserNote') {
            room._userNoteExplicitlyMuted = !chk.checked;
          }
          await S.saveRoom(room);
          renderActiveChatRoom();
          renderQuickPop();
        };
      });
      document.querySelectorAll('[data-q-rwlv]').forEach((b) => {
        b.onclick = () => {
          qRwLevel = Number(b.dataset.qRwlv) || 3;
          state.prefs.rpRewrite = { ...(state.prefs.rpRewrite || {}), level: qRwLevel };
          savePrefs();
          qRwHint = $('qInpRwHint')?.value || qRwHint;
          renderQuickPop();
        };
      });
      const execQuickRewrite = async () => {
        if (state.busyAbort) return;
        const tIdx = (room.turns || []).length - 1;
        if (tIdx < 0 || !(room.turns[tIdx]?.replies || []).length) {
          toast('다시 쓸 AI 답변이 아직 없습니다.', 'warn');
          return;
        }
        qRwHint = ($('qInpRwHint')?.value || '').trim();
        state.prefs._rphQuickRwHint = qRwHint;
        closePopover();
        if (!hasAnyLlmKey()) {
          const kitText = RP.buildManualRewriteKit({ story, room, persona, prefs: state.prefs, turnIndex: tIdx, level: qRwLevel, direction: qRwHint });
          try { await navigator.clipboard.writeText(kitText); } catch (_) {}
          toast('API 키가 없어 수동 다시 쓰기 요청문을 클립보드에 복사했습니다.', 'info');
          openRpHelperModal('bridge');
          return;
        }
        await runRewriteOnTurn({ room, story, persona, turnIdx: tIdx, level: qRwLevel, direction: qRwHint });
      };
      $('qBtnRunRewrite')?.addEventListener('click', execQuickRewrite);
      $('qInpRwHint')?.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && !ev.isComposing) {
          ev.preventDefault();
          execQuickRewrite();
        }
      });
    };

    renderQuickPop();
  }

  function openRpHelperModal(initialTab = 'check') {
    const ctxObj = getCurrentChatContext();
    if (!ctxObj) return;
    const { room, story, persona } = ctxObj;
    ensureRoomMemoryAndFlags(room);

    const legacyTabAlias = {
      status: 'check',
      ltm: 'memory',
      relations: 'cognition',
      tuning: 'bridge',
      coach: 'talk',
      guide: 'check',
      settings_adv: 'settings',
    };
    const GDS = window.DearestRphGuides;
    let curTab = legacyTabAlias[initialTab] || initialTab || 'check';
    let memSub = 'state'; // 기억 탭은 항상 '현재 상황'(state)으로 기본 진입!
    let cogSub = 'people'; // people | speech | relationships | chars
    let factEditId = ''; // 누가 아는지 고치고 있는 사실
let cogViewMode = 'list'; // list | dossier | graph
    let bridgeSub = 'tuning'; // tuning | notes | rewrite | prev
    let setSub = initialTab === 'settings_adv' ? 'adv' : 'link'; // link | auto | send | memo | adv
    let runScopeMenuOpen = false;
    let rphWinPos = null; // PC 전용 창 드래그/리사이즈 좌표 (모바일에서는 미적용)
    let threadFilter = 'open'; // open | closed | all
    let threadTextMode = false;
    let timelineTextMode = false;
    let loreSearchQ = '';
    let oocFilterCat = '전체';
    let oocSearchQ = '';
    let cardSearchQ = '';
    let globalSearchQ = '';
    let expandedPreviewKey = '';
    let talkMeOpen = false;
    let talkQuickOpen = false;
    let talkManualPkg = null; // { prompt, targetUrl, question }
    let talkPrevDraft = null;
    const talkAppliedMap = new Map();
    let rwPickLevel = RP.rewriteSetup(state.prefs).level;
    let rwGuideOpen = false;
    let rwAdvOpen = false;
    let rwDirDraft = '';
    let mobMoreOpen = false;
    const copySecFlags = { sit: true, cards: true, threads: true, rels: true, lore: true, notes: false };
    let coachBusyAbort = null;
    // 관계만 다시 만드는 것은 원본도 직접 복붙으로만 한다
    const REBUILD_SCOPES = [['all', '기억과 인물 전체'], ['memory', '기억만'], ['observe', '인물만'], ['relations', '관계만 (직접 복붙)']];
    let rebuildScope = 'all';
    let saveStateText = '자동 저장됨';
    let autoSaveTimer = 0;

    const getSumSourceKind = (modelPref = state.prefs.rpSummarizerModel) => {
      const m = String(modelPref || 'auto_cheap');
      if (m === 'manual_copy') return 'manual';
      if (m === 'colab_zero' || /_web$/.test(m)) return 'web';
      return 'api';
    };

    const countLines = (txt) =>
      String(txt || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean).length;

    const openManualFullRebuildModal = () => {
      const kit = RP.buildManualFullRebuildKit({ story, room, persona, scope: rebuildScope });
      const safeTitle = String(story?.title || room?.title || '대화방').replace(/[\\/:*?"<>|]/g, '_');
      openModal(`
        <div class="modal-sheet wide" style="max-width:620px">
          <div class="modal-header">
            <h2>직접 붙여넣기로 처음부터 정리 (0원)</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content" style="gap:12px">
            <div class="sub small" style="line-height:1.55">
              전체 대화(${kit.realTurnCount}턴)를 <code>.txt</code>로 내려받아 구독 중인 웹 AI(ChatGPT / Gemini / Claude)에 첨부하고, 아래 정리 지침을 붙여넣은 뒤 나온 JSON 답변을 붙여넣어 주세요.
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;background:var(--panel-2)">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn sm primary" id="btnRebuildCopyInst">1. 정리 지침 복사</button>
                <button type="button" class="btn sm" id="btnRebuildDownTxt">2. 전체 대화 .txt 받기</button>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <a href="https://chatgpt.com/" target="_blank" rel="noopener" class="btn sm soft">ChatGPT ↗</a>
                <a href="https://gemini.google.com/app" target="_blank" rel="noopener" class="btn sm soft">Gemini ↗</a>
                <a href="https://claude.ai/new" target="_blank" rel="noopener" class="btn sm soft">Claude ↗</a>
              </div>
            </div>
            <textarea class="inp" id="inpFullRebuildJson" rows="8" placeholder="웹 AI가 출력한 JSON 코드블록 전체를 여기에 붙여넣어 주세요."></textarea>
          </div>
          <div class="modal-footer" style="gap:8px">
            <button type="button" class="btn" id="btnBackToRphTools">돌아가기</button>
            <button type="button" class="btn primary" id="btnApplyFullRebuildJson">전체 기억 반영하기</button>
          </div>
        </div>`,
        { key: 'manual-full-rebuild' }
      );
      $('btnBackToRphTools').onclick = () => closeModal();
      $('btnRebuildCopyInst').onclick = async () => {
        try {
          await navigator.clipboard.writeText(kit.instructionPrompt);
          toast('정리 지침을 복사했습니다.');
        } catch (_) {}
      };
      $('btnRebuildDownTxt').onclick = () => {
        downloadBlobFile(kit.transcriptTxt, `대화전문_${safeTitle}_${kit.realTurnCount}턴.txt`, 'text/plain;charset=utf-8');
        toast('전체 대화 .txt 파일을 저장했습니다.');
      };
      $('btnApplyFullRebuildJson').onclick = async () => {
        const raw = ($('inpFullRebuildJson')?.value || '').trim();
        if (!raw) {
          toast('JSON 결과를 붙여넣어 주세요.', 'warn');
          return;
        }
        try {
          const oldMem = RP.ensureRichMemory(room.rpMemory);
          const nextMem = RP.parseSummaryReplyToMemory(raw, kit.baseMem, kit.realTurnCount, 0, kit.parseOpts);
          await RT.saveCheckpoint(room, oldMem, nextMem, 'rebuild');
          room.rpMemory = nextMem;
          RP.settleLore(room);
          room.rpMemoryEnabled = true;
          await S.saveRoom(room);
          renderActiveChatRoom();
          openRpHelperModal('memory');
          toast('처음부터 다시 정리한 기억을 반영했습니다.');
        } catch (err) {
          toast(err.message || 'JSON 파싱 실패', 'err', 4200);
        }
      };
    };

    const runSummaryNow = async (triggerBtnId = '', afterTab = '', { fullRebuild = false, scope = 'all' } = {}) => {
      const normScope = scope === 'memory' ? 'memory' : scope === 'observe' ? 'observe' : 'all';
      const scopeLabel = normScope === 'memory' ? '기억만' : normScope === 'observe' ? '인물만' : '기억과 인물';
      const sumSrc = getSumSourceKind();
      if (sumSrc === 'manual' || !canRunAuxiliarySummary()) {
        if (fullRebuild) openManualFullRebuildModal();
        else {
          openManualZeroSummaryModal({
            story,
            room,
            persona,
            scope: normScope,
            onApplied: () => openRpHelperModal(afterTab || curTab),
          });
        }
        return;
      }
      const btn = triggerBtnId ? $(triggerBtnId) : null;
      const origTxt = btn ? btn.textContent : '';
      if (btn) {
        btn.disabled = true;
        btn.textContent = fullRebuild ? '구간 정리 중…' : `${scopeLabel} 정리 중…`;
      }
      const memBefore = JSON.parse(JSON.stringify(room.rpMemory || RP.createEmptyMemory()));
      try {
        const res = fullRebuild
          ? await RP.rebuildRoomMemoryFromScratch({
              story,
              room,
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              scope: rebuildScope === 'relations' ? 'observe' : rebuildScope,
              preservePinned: true,
              onStatus: (m) => {
                if (btn) btn.textContent = m.slice(0, 18);
                toast(m, 'ok', 2200);
              },
            })
          : await RP.organizeRoomMemory({
              story,
              room,
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              scope: normScope,
              onStatus: (m) => toast(m, 'ok', 2200),
            });
        const merged = fullRebuild ? res.memory : RP.rebaseOrganizedMemory(memBefore, room.rpMemory, res.memory);
        if (!merged) throw new Error('정리하는 동안 대화가 바뀌었어요. 다시 정리해 주세요.');
        await RT.saveCheckpoint(room, memBefore, merged, fullRebuild ? 'rebuild' : 'manual');
        room.rpMemory = merged;
        RP.settleLore(room);
        room.rpMemoryEnabled = true;
        await S.saveRoom(room);
        renderActiveChatRoom();
        paintRph();
        if (res.cut) toast(res.memory.lastSummaryMeta.errorMessage, 'warn', 4200);
        else toast(
          fullRebuild
            ? `전체 대화 ${res.segmentsCount || 1}구간 재정리 완료 (${res.usedChannel})`
            : `${scopeLabel} 정리 완료 (${res.usedChannel})`
        );
      } catch (err) {
        if (err?.isManualZeroMode) {
          if (fullRebuild) openManualFullRebuildModal();
          else {
            openManualZeroSummaryModal({
              story,
              room,
              persona,
              scope: err.scope || normScope,
              onApplied: () => openRpHelperModal(afterTab || curTab),
            });
          }
          return;
        }
        toast(err.message || '정리 실패', 'err', 4200);
        if (btn) {
          btn.disabled = false;
          btn.textContent = origTxt || '지금 정리';
        }
      }
    };

    // 정리할 항목 고르기. 못 바꾸는 항목은 눌렀을 때 이유를 알려 준다
    const AREA_WHY = {
      manual: '직접 복사 · 붙여넣기에서는 항목 구분 없이 전부 정리합니다.',
      off: '위 스위치를 켜면 바꿀 수 있습니다.',
      events: '사건 일지가 꺼져 있어 연표도 쉽니다. 연표는 사건 일지를 재료로 만듭니다.',
      facts: '인지가 꺼져 있어 은폐도 쉽니다. 은폐는 인지 항목을 가리킵니다.',
      last: '기억에서 하나는 켜 두어야 합니다. 기억을 모두 쉬게 하려면 위 스위치를 꺼 주세요.',
      people: '인물 목록은 다른 항목이 쓰기 때문에 늘 정리합니다.',
    };
    const areaChecks = (group, on) => {
      const areas = GDS.areas();
      const rest = getSumSourceKind() === 'manual' ? 'manual' : on ? '' : 'off';
      const box = (label, key, checked, why) => `<label class="rph-area ${checked ? 'is-on' : ''} ${why ? 'is-locked' : ''}"${why ? ` data-rph-areawhy="${why}"` : ''}><input type="checkbox" ${key ? `data-rph-area="${key}"` : ''} ${checked ? 'checked' : ''} ${why ? 'disabled' : ''}><span>${label}</span></label>`;
      return `<div class="sw-row"><div class="rph-areas">${group === 'observe' ? box('인물', '', true, rest || 'people') : ''}${GDS.AREAS.filter((r) => r[0] === group)
        .map(([, k, key, label]) => box(label, key, areas[group][k], rest || areas.lock[group][k] || ''))
        .join('')}</div></div>`;
    };

    const renderThreadsManagerHtml = (mem) => {
      const allThreads = Array.isArray(mem.threadsList) ? mem.threadsList : [];
      const openCnt = allThreads.filter((t) => t && t.status !== 'closed').length;
      const closedCnt = allThreads.filter((t) => t && t.status === 'closed').length;
      const isLocked = Boolean(mem.userLockedFields?.foreshadowing);
      const filtered = allThreads
        .map((t, idx) => ({ t, idx }))
        .filter(({ t }) => {
          if (!t) return false;
          if (threadFilter === 'open') return t.status !== 'closed';
          if (threadFilter === 'closed') return t.status === 'closed';
          return true;
        });

      return `
        <div class="sw-sec-h" style="flex-wrap:wrap;gap:8px">
          <span>복선 / 약속 (진행중 ${openCnt} / 완료 ${closedCnt})</span>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <button type="button" class="ltm-pin-btn ${isLocked ? 'is-pinned' : ''}" id="rphToggleLockThreads" title="잠금 보호를 켜면 자동 요약이 복선 목록을 덮어쓰지 않습니다">${
        isLocked ? '🔒 잠금 보호 중' : '🔓 자동 갱신 허용'
      }</button>
            <button type="button" class="sw-btn" id="rphToggleThreadMode">${threadTextMode ? '카드 보기로' : '텍스트 일괄 편집'}</button>
            ${!threadTextMode ? `<button type="button" class="sw-btn pri" id="rphBtnAddThreadCard">+ 복선 추가</button>` : ''}
          </div>
        </div>
        ${
          threadTextMode
            ? `<div class="sw-grp">
                <div class="sw-row sw-stack">
                  <div class="sw-sub">한 줄에 하나씩 열린 약속·복선·기한을 적으면 카드 목록과 자동으로 동기화됩니다.</div>
                  <textarea class="sw-inp" id="rphInpForeOnly" rows="10" placeholder="• [약속 / 진행중] 토요일 저녁 7시에 역 앞 카페에서 만나기로 함">${esc(
                    mem.foreshadowing || ''
                  )}</textarea>
                </div>
              </div>`
            : `<div class="rph-cap-chips" style="margin-bottom:10px">
                <button type="button" class="rph-cap-chip ${threadFilter === 'open' ? 'is-on' : ''}" data-th-filter="open">진행중 (${openCnt})</button>
                <button type="button" class="rph-cap-chip ${threadFilter === 'closed' ? 'is-on' : ''}" data-th-filter="closed">회수/완료 (${closedCnt})</button>
                <button type="button" class="rph-cap-chip ${threadFilter === 'all' ? 'is-on' : ''}" data-th-filter="all">전체 (${allThreads.length})</button>
              </div>
              <div class="sw-grp">
                ${
                  !filtered.length
                    ? `<div class="sw-row"><div class="sw-sub">${
                        threadFilter === 'closed'
                          ? '완료 처리된 복선이나 약속이 아직 없습니다.'
                          : '열려 있는 복선이나 약속이 없습니다. 대화 중 자동으로 수집되거나 [+ 복선 추가]로 직접 적을 수 있습니다.'
                      }</div></div>`
                    : filtered
                        .map(
                          ({ t, idx }) => `
                        <div class="sw-row sw-stack" style="opacity:${t.status === 'closed' ? '0.72' : '1'}">
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                            <input type="checkbox" class="sw-sw" data-th-on="${idx}" ${t.enabled !== false ? 'checked' : ''}>
                            <select class="sw-inp" data-th-kind="${idx}" style="width:94px;height:28px;padding:2px 6px">
                              ${Object.entries(RP.THREAD_KIND_LABEL || { foreshadow: '복선', promise: '약속', goal: '목표', mystery: '수수께끼', schedule: '예정', danger: '위험', other: '기타' })
                                .map(([k, lbl]) => `<option value="${k}" ${t.kind === k ? 'selected' : ''}>${lbl}</option>`)
                                .join('')}
                            </select>
                            <textarea class="sw-inp sw-fit" data-th-title="${idx}" rows="1" placeholder="약속 / 복선 제목" style="flex:1;min-width:140px;font-weight:700">${esc(t.title || '')}</textarea>
                            <button type="button" class="ltm-pin-btn ${t.pinned ? 'is-pinned' : ''}" data-th-pin="${idx}">${t.pinned ? '★ 고정' : '☆ 고정'}</button>
                            <button type="button" class="sw-btn" data-th-close="${idx}">${t.status === 'closed' ? '다시 열기' : '회수 완료'}</button>
                            <button type="button" class="sw-btn danger" data-th-del="${idx}">삭제</button>
                          </div>
                          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                            <input class="sw-inp" data-th-who="${idx}" value="${esc((t.who || []).join(', '))}" placeholder="관련 인물 (쉼표 구분)">
                            <input class="sw-inp" data-th-due="${idx}" value="${esc(t.due || '')}" placeholder="기한 / 예정 시점 (선택)">
                          </div>
                          <textarea class="sw-inp sw-fit" data-th-detail="${idx}" rows="1" placeholder="세부 정황이나 단서 메모 (선택)">${esc(t.detail || '')}</textarea>
                        </div>`
                        )
                        .join('')
                }
              </div>`
        }`;
    };

    const renderRelationshipGraphSvg = (rels, centerName) => {
      const active = (rels || []).filter((r) => r && (r.from || r.to));
      if (!active.length) {
        return `<div class="sw-sub" style="padding:18px;text-align:center">아직 표시할 인물 관계 데이터가 없습니다.</div>`;
      }
      const names = new Set([centerName]);
      active.forEach((r) => {
        if (r.from) names.add(r.from.trim());
        if (r.to) names.add(r.to.trim());
      });
      const others = [...names].filter((n) => n && n !== centerName).slice(0, 10);
      const W = 540;
      const H = 320;
      const cx = W / 2;
      const cy = H / 2;
      const rx = 185;
      const ry = 112;
      const posMap = new Map([[centerName, { x: cx, y: cy, isCenter: true }]]);
      others.forEach((nm, i) => {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, others.length);
        posMap.set(nm, { x: Math.round(cx + rx * Math.cos(ang)), y: Math.round(cy + ry * Math.sin(ang)), isCenter: false });
      });

      const edgesSvg = active
        .map((r) => {
          const p1 = posMap.get((r.from || '').trim());
          const p2 = posMap.get((r.to || centerName).trim());
          if (!p1 || !p2 || p1 === p2) return '';
          const mx = Math.round((p1.x + p2.x) / 2);
          const my = Math.round((p1.y + p2.y) / 2);
          const shortLbl = String(r.speech || r.relation || '').slice(0, 14);
          return `
            <line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="var(--win-border)" stroke-width="1.6" />
            ${
              shortLbl
                ? `<rect x="${mx - 44}" y="${my - 10}" width="88" height="19" rx="6" fill="var(--panel-2)" stroke="var(--border-subtle)" />
                   <text x="${mx}" y="${my + 3}" text-anchor="middle" font-size="10.5" fill="var(--label-2)">${esc(shortLbl)}</text>`
                : ''
            }`;
        })
        .join('');

      const nodesSvg = [...posMap.entries()]
        .map(
          ([nm, p]) => `
          <g>
            <rect x="${p.x - 46}" y="${p.y - 16}" width="92" height="32" rx="16" fill="${
            p.isCenter ? 'var(--cta-bg)' : 'var(--panel)'
          }" stroke="${p.isCenter ? 'var(--win-frame)' : 'var(--win-border)'}" stroke-width="1.6" />
            <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${
            p.isCenter ? 'var(--cta-ink)' : 'var(--label)'
          }">${esc(nm.slice(0, 8))}</text>
          </g>`
        )
        .join('');

      return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:540px;height:auto;display:block;font-family:var(--ds-font-ui)">${edgesSvg}${nodesSvg}</svg>`;
    };

    let sentListView = '';
    let rphShown = false;
    // 저장하는 사이에 더 적은 글과 커서는 화면을 다시 그려도 그대로 옮겨 준다
    const typedSinceCollect = () => {
      const moved = [...document.querySelectorAll('#rphStudioShell input, #rphStudioShell textarea')].flatMap((el) => {
        const active = el === document.activeElement;
        const more = el._collected !== undefined && el.value !== el._collected;
        if (/^(?:checkbox|radio|file|range)$/.test(el.type) || (!active && !more)) return [];
        const attr = el.id ? null : [...el.attributes].find((a) => a.name.startsWith('data-'));
        const sel = el.id ? `#${CSS.escape(el.id)}` : attr && `[${attr.name}="${CSS.escape(attr.value)}"]`;
        return sel ? [{ sel, value: more ? el.value : null, was: el._collected, cursor: active && [el.selectionStart, el.selectionEnd] }] : [];
      });
      return () => moved.forEach(({ sel, value, was, cursor }) => {
        const next = document.querySelector(`#rphStudioShell ${sel}`);
        if (!next) return;
        if (value !== null) {
          next.value = value;
          next._collected = was;
        }
        if (!cursor) return;
        next.focus({ preventScroll: true });
        try { next.setSelectionRange(...cursor); } catch (_) { /* 숫자 칸 등은 커서 위치를 정할 수 없다 */ }
      });
    };
    const paintRph = () => {
      // 저장이 끝나기 전에 창을 닫았거나 위에 다른 창이 떠 있으면 다시 그리지 않는다
      if (rphShown && modalStack[modalStack.length - 1]?.key !== 'rp-helper') return;
      rphShown = true;
      const { mem, flags } = ensureRoomMemoryAndFlags(room);
      const stats = RP.getMemoryInjectionStats(room, story, persona, state.prefs);
      const macroCtx = { userName: persona.name || '유저', charName: story.title || '캐릭터' };
      const isRphDark = state.prefs.colorMode === 'dark';
      const rphThemeKey = state.prefs.theme || 'kuromi';

      const mainCap = Math.max(3000, Math.min(100000, Number(state.prefs.rpMainBudgetChars) || 50000));
      const everyTurns = Number(state.prefs.rpAutoEveryTurns) ?? 10;
      const realTurnsCnt = (room.turns || []).filter((t) => !t.prologue).length;
      const turnsSinceLast = Math.max(0, realTurnsCnt - (Number(mem.lastSummarizedTurn) || 0));
      const turnsLeft = everyTurns > 0 ? Math.max(0, everyTurns - turnsSinceLast) : 0;
      const sumSrc = getSumSourceKind();
      const autoOnForRoom = state.prefs.rpAutoEnabled !== false && everyTurns > 0 && room.rpAutoPaused !== true && sumSrc !== 'manual';

      const cr = { ...L.DEFAULT_COMMON_RULES_CFG, ...(state.prefs.commonRules || {}) };
      const cleanRoomName = getCleanRoomTitleInfo(room, story).title;

      const logLineCnt = countLines(mem.eventLog) + (mem.summaryCards?.length || 0);
      const threadCnt = (mem.threadsList || []).filter((t) => t && t.status !== 'closed' && t.enabled !== false).length;
      const loreCnt = room.lorebook.length;
      const peopleCnt = Math.max(mem.relations.length, mem.actors.length);

      const titlesMap = {
        check: 'AI에게 보내는 기억',
        memory: '기억',
        lore: '자료집',
        cognition: '인물 / 관계',
        threads: '복선 / 약속',
        bridge: '답변 보정',
        write: '내 글 보내기',
        talk: 'RP 상담',
        tools: '자료 관리',
        settings: '설정',
      };
      const subsMap = {
        check:
          (story.title && story.title !== cleanRoomName ? `${story.title} / ` : '') +
          (stats.masterOn
            ? `저장된 기억 ${stats.memoryOnlyChars.toLocaleString()}자`
            : '기억 전달 꺼짐 / 저장된 기억은 그대로 유지됩니다'),
        memory: '현재 상황 / 사건 일지 / 복선 / 연표 / 기타 OOC / 장기기억 카드',
        lore: '세계관 / 인물 / 장소 / 사물 / 자료 팩 호환',
        cognition: '등장인물 프로필 / 아는 사실 / 호칭 / 관계 / 캐릭터 슬롯',
        threads: '열린 약속, 복선, 기한 관리 및 회수 처리',
        bridge: `문체와 서사 보호(${stats.tuningLabel}) / 추가 노트 / 1~5단계 다시 쓰기 / 이전 답변 비교`,
        write: '쓰던 글 자동 보관 / 입력창 다듬기 / 자주 쓰는 숨김 OOC 상용구',
        talk: '현재 설정, 기억, 최근 대화를 읽고 대사 추천과 전개 상담을 도와드립니다',
        tools: '크랙 RP 도우미 .json 백업 및 복원 / 선택 복사 / 장편 구간 재정리',
        settings: '요약 연결 / 자동 정리 주기 / 시점 잇기 / 영문 압축 / RP 보조',
      };

      const renderSubTabs = (items, curVal, attrName) =>
        `<div class="rph-subtabs" role="tablist">${items
          .map(
            ([k, lbl]) =>
              `<button type="button" class="${curVal === k ? 'on' : ''}" data-${attrName}="${esc(k)}">${esc(lbl)}</button>`
          )
          .join('')}</div>`;

      let bodyHtml = '';

      // 1) AI에게 보내는 기억 (원본 vCheck 1:1 + v3.1.9 시점 잇기 표시)
      if (curTab === 'check') {
        // 저장된 양이 아니라 지금 보낼 요청에서 실제로 들어간 기억을 꺼내 보여 준다
        const sent = measureSentMemory({ room, story, persona });
        const sendPreview = sent.payload;
        const sentMetrics = sent.metrics;
        const sentMemText = [sendPreview.systemStatic, ...(sendPreview.messages || []).map((m) => m.content), sendPreview.bottomForce]
          .join('\n')
          .match(/<(rph_milestone_archive|long_term_memory_base|long_term_memory_cards|long_term_memory|rph_scene_focus|rph_readonly_archive)>[\s\S]*?<\/\1>/g);
        const sentChars = sent.chars;
        const sentTokens = sent.tokens;
        const leftOut = sent.leftCount;
        const memPreview = (sentMemText || []).join('\n\n');
        const totalMemBase = Math.max(1, stats.memoryOnlyChars || 1);
        const totalSysAll = Math.max(1, stats.totalSystemInjectedChars);
        const segSit = stats.sitChars;
        const segCards = stats.cardsChars;
        const segRel = stats.relChars;
        const segNote = flags.useUserNote ? stats.noteChars : 0;
        const barPct = (n) => Math.min(100, Math.max(n > 0 ? 3 : 0, Math.round((n / mainCap) * 100)));

        const getRawPreviewForKey = (k) => {
          if (k === 'full_xml') {
            const pld = sendPreview;
            return `[1. 상단 고정 시스템 프롬프트 (프롬프트 캐시 불변 구간)]\n${pld.systemStatic || pld.systemTop || '(비어 있음)'}\n\n[2. 대화에 붙여 보내는 기억]\n${memPreview || '(비어 있음)'}\n\n[3. 하단 동적 지침 (Post-History)]\n${
              [pld.systemDynamic, pld.bottomForce].filter(Boolean).join('\n\n') || '(비어 있음)'
            }`;
          }
          if (k === 'mem_only') {
            return memPreview || '(아직 전달 중인 기억이 없습니다.)';
          }
          if (k === 'sit') {
            return (
              [
                mem.currentSituation || '',
              ]
                .filter(Boolean)
                .join('\n\n') || '(저장된 현재 상황이 없습니다.)'
            );
          }
          if (k === 'bridge_recent') {
            return stats.recentBridgeText || '(현재 모든 대화가 컨텍스트 창 안에 있거나 시점 헤더가 없습니다.)';
          }
          if (k === 'cards') {
            const act = (mem.summaryCards || []).filter((c) => c && c.enabled !== false && (c.title || c.summary));
            return [mem.eventLog, act.map((c) => `• ${c.pinned ? '[중요] ' : ''}[${c.title || '기억'}] ${c.summary || ''}`).join('\n')].filter((t) => String(t || '').trim()).join('\n\n') || '(저장된 사건 일지가 없습니다.)';
          }
          if (k === 'rel') {
            return (
              (mem.relations || [])
                .filter((r) => r && r.enabled !== false && (r.relation || r.trajectory || r.unresolved))
                .map((r) => `• ${r.from || '?'} → ${r.to || persona.name}: ${r.relation || ''}${r.trajectory ? ` / 전환: ${r.trajectory}` : ''}${r.unresolved ? ` / 쟁점: ${r.unresolved}` : ''}`)
                .join('\n') || '(저장된 관계 기록이 없습니다.)'
            );
          }
          if (k === 'speech') {
            const said = (mem.speechRows || []).filter((r) => r?.from && (r.address || r.reg || r.note));
            const pairs = new Set(said.map((r) => `${r.from}→${r.to}`));
            return (
              [
                ...said.map((r) => `• ${r.from} → ${r.to || persona.name}: ${[r.address, r.reg, r.note].filter(Boolean).join(' / ')}`),
                ...(mem.relations || []).filter((r) => r?.speech && !pairs.has(`${r.from}→${r.to}`)).map((r) => `• ${r.from} → ${r.to || persona.name}: ${r.speech}`),
              ].join('\n') || '(저장된 호칭 / 말투가 없습니다.)'
            );
          }
          if (k === 'facts') {
            return (
              [
                ...(mem.actors || []).filter((a) => a?.name && !a.isPlayer && (a.role || a.profile)).map((a) => `• ${a.name}: ${[a.role, a.profile].filter(Boolean).join(' / ')}`),
                ...(mem.facts || []).filter((f) => f?.statement && f.enabled !== false).map((f) => `• ${f.title ? `${f.title}: ` : ''}${f.statement}${window.DearestOrganizer.factKnow(f)}`),
                ...(mem.relations || []).filter((r) => r?.knows || r?.secrets).map((r) => `• ${r.from}${r.knows ? ` 아는 것: ${r.knows}` : ''}${r.secrets ? ` 모르는 것: ${r.secrets}` : ''}`),
              ].join('\n') || '(저장된 인물 / 아는 사실이 없습니다.)'
            );
          }
          if (k === 'timeline') return RP.formatTimelineToText(mem.timelineList) || String(mem.timeline || '').trim() || '(저장된 연표가 없습니다.)';
          if (k === 'chars' || k === 'extra') {
            const list = (k === 'chars' ? room.characterSlots : room.extraRules) || [];
            return list.filter((c) => c?.content && c.enabled !== false).map((c) => `[${c.title || ''}]\n${c.content}`).join('\n\n') || '(비어 있음)';
          }
          if (k === 'threads') {
            return (
              RP.formatThreadsToText(mem.threadsList, { includeClosed: false }) ||
              mem.foreshadowing?.trim() ||
              '(열려 있는 복선 / 약속이 없습니다.)'
            );
          }
          if (k === 'lore') {
            const activeRoomCards = (room.lorebook || []).filter((c) => c && c.enabled !== false && c.body);
            const kwCnt = (story.keywordBook || []).length;
            return (
              (activeRoomCards.length
                ? activeRoomCards
                    .map(
                      (c) =>
                        `[${c.title || '자료'}] (${c.anchor ? '항상 참고' : `키워드: ${(c.keywords || []).join(', ') || '상시'}`})\n${c.body}`
                    )
                    .join('\n\n')
                : '(이 방에 추가된 자료집 카드가 없습니다.)') +
              (kwCnt ? `\n\n[작품 내장 키워드북 ${kwCnt}개 · 관련 단어가 나올 때 자동 포함]` : '')
            );
          }
          if (k === 'note') {
            return `[이 방 유저노트 (${flags.useUserNote ? '켜짐' : '꺼짐'})]\n${stats.noteText || '(비어 있음)'}\n\n[방 고정 진행 지침 / 추가 노트]\n${
              [
                ...(room.extraRules || []).filter((e) => e.enabled !== false).map((e) => `• ${e.content}`),
                room.roomSheet,
                room.roomMemo,
              ]
                .filter(Boolean)
                .join('\n\n') || '(비어 있음)'
            }`;
          }
          if (k === 'rules') {
            const pld = measureSentMemory({ room, story, persona }).payload;
            const m1 = (pld.systemTop || '').match(/<system_core_rules>[\s\S]*?<\/system_core_rules>/);
            const m2 = (pld.systemTop || '').match(/<model_calibration[\s\S]*?<\/model_calibration>/);
            return [m1?.[0], m2?.[0]].filter(Boolean).join('\n\n') || '(진행 규칙 / 문체 다듬기가 꺼져 있습니다.)';
          }
          return '';
        };

        const renderCatRow = ({ key, dotVar, title, desc, chars, active, swId = '', jumpTab = '', jumpSub = '' }) => {
          const isOpen = expandedPreviewKey === key;
          const pctTxt =
            active && chars > 0 && stats.memoryOnlyChars > 0
              ? ` / ${Math.max(1, Math.round((chars / Math.max(totalMemBase, totalSysAll)) * 100))}%`
              : '';
          const valTxt = !active ? '꺼짐' : chars > 0 ? `${chars.toLocaleString()}자${pctTxt}` : '비어 있음';
          return `
            <div class="sw-row sw-catrow" style="flex-direction:column;align-items:stretch;gap:0;padding:0 14px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%">
                <button type="button" class="sw-catbtn" data-rph-preview="${key}">
                  <span class="sw-dot" style="background:${active && chars > 0 ? dotVar : 'var(--sw-track)'}"></span>
                  <div class="sw-rm">
                    <div class="sw-t">${esc(title)}</div>
                    <div class="sw-sub">${esc(desc)}</div>
                  </div>
                  <span class="sw-val">${esc(valTxt)}</span>
                  <span class="sw-chev ${isOpen ? 'open' : ''}">›</span>
                </button>
                ${swId ? `<input type="checkbox" class="sw-sw" id="${swId}" ${active ? 'checked' : ''}>` : `<span class="sw-sw-gap"></span>`}
              </div>
              ${
                isOpen
                  ? `<div style="padding:2px 0 12px 19px;display:flex;flex-direction:column;gap:8px">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                        <span class="sw-sub">저장된 원문</span>
                        ${
                          jumpTab
                            ? `<button type="button" class="sw-btn" data-rph-jump="${jumpTab}" data-rph-jumpsub="${jumpSub}">편집 화면으로 ›</button>`
                            : ''
                        }
                      </div>
                      <pre class="sw-pre">${esc(getRawPreviewForKey(key))}</pre>
                    </div>`
                  : ''
              }
            </div>`;
        };

        const unifiedAuto = RP.resolveUnifiedAutoRules ? RP.resolveUnifiedAutoRules(state.prefs, room) : { memoryEvery: everyTurns, observeEvery: 2, memoryEnabled: true, observeEnabled: true };
        const memCurNow = Math.max(0, Number(mem.lastMemorySummarizedTurn ?? mem.lastSummarizedTurn) || 0);
        const obsCurNow = Math.max(0, Number(mem.lastObserveSummarizedTurn ?? mem.lastSummarizedTurn) || 0);
        const autoSubText =
          sumSrc === 'manual'
            ? '직접 복사 / 붙여넣기 방식이라 [지금 정리]에서 범위를 골라 진행합니다'
            : !hasAnyLlmKey() && sumSrc === 'api'
            ? `설정 > API에서 OpenRouter 키를 등록하면 기억 ${unifiedAuto.memoryEvery}턴 · 인물 ${unifiedAuto.observeEvery}턴마다 자동 정리합니다`
            : state.prefs.rpAutoEnabled === false || (!unifiedAuto.memoryEnabled && !unifiedAuto.observeEnabled)
            ? '자동 정리가 꺼져 있습니다 / 설정 > 자동 정리에서 기억·인물 주기를 정할 수 있습니다'
            : room.rpAutoPaused === true
            ? `이 방에서 잠깐 멈춰 있습니다 (기억 ${unifiedAuto.memoryEvery}턴 · 인물 ${unifiedAuto.observeEvery}턴)`
            : `기억 ${unifiedAuto.memoryEvery}턴(마지막 ${memCurNow}턴) · 인물 ${unifiedAuto.observeEvery}턴(마지막 ${obsCurNow}턴) 주기 작동 중`;

        const manualBoxHtml =
          sumSrc === 'manual'
            ? `<div class="sw-sec-h"><span>직접 복사 / 붙여넣기</span></div>
               <div class="sw-grp">
                 <div class="sw-row">
                   <div class="sw-rm">
                     <div class="sw-t">미정리 대화 ${turnsSinceLast}턴</div>
                     <div class="sw-sub">요약 요청문을 받아 외부 웹 AI에 붙여넣고 나온 JSON 답을 반영합니다</div>
                   </div>
                   <button type="button" class="sw-btn pri" id="rphBtnOpenManualSheet">요청문 받기 / 답 붙여넣기</button>
                 </div>
               </div>`
            : '';


        bodyHtml = `
          ${manualBoxHtml}

          <div class="sw-sec-h"><span>보내기</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">AI에게 기억 보내기</div>
                <div class="sw-sub">끄면 AI가 기억 없이 답하며, 저장된 기억은 지워지지 않고 유지됩니다.</div>
              </div>
              <input type="checkbox" class="sw-sw" id="rphSwMaster" ${stats.masterOn ? 'checked' : ''}>
            </div>
            <div class="sw-row">
              <div class="sw-rm"><div class="sw-t">상태</div></div>
              <span class="sw-state ${stats.masterOn ? 'ok' : ''}"><i></i>${
                stats.masterOn
                  ? '켜져 있음'
                  : '꺼져 있음 · 저장된 기억은 그대로 보존됨'
              }</span>
            </div>
            <div class="sw-row sw-stack" style="padding-top:0;padding-bottom:0">
              <button type="button" class="sw-catbtn" data-rph-preview="full_xml" style="width:100%">
                <div class="sw-rm">
                  <div class="sw-t">전체 전송 프롬프트 미리보기</div>
                  <div class="sw-sub">AI가 실제로 받는 상단 캐시 구간과 하단 동적 지침을 그대로 확인합니다</div>
                </div>
                <span class="sw-chev ${expandedPreviewKey === 'full_xml' ? 'open' : ''}">›</span>
              </button>
              ${
                expandedPreviewKey === 'full_xml'
                  ? `<div style="padding:0 0 12px"><pre class="sw-pre">${esc(getRawPreviewForKey('full_xml'))}</pre></div>`
                  : ''
              }
            </div>
          </div>

          <div class="sw-sec-h"><span>분량</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-rm">
                <div class="sw-t">기억 전달 분량 상한 (최대 10만자)</div>
                <div class="sw-sub">${state.prefs.rpMemorySelectionMode === 'all' ? 'AI에게 붙여 보내는 장기기억의 최대 글자 수 / 3,000~100,000자 (기본 50,000자)' : "'전체 기억 전달'일 때의 한도입니다. 지금은 관련 기억만 골라 보내는 방식이라 쓰이지 않습니다"}</div>
              </div>
              <div class="rph-cap-bar">
                <span class="rph-cap-chips">
                  ${[
                    [10000, '1만'],
                    [30000, '3만'],
                    [50000, '5만'],
                    [70000, '7만'],
                    [100000, '10만'],
                  ]
                    .map(
                      ([n, lbl]) =>
                        `<button type="button" class="rph-cap-chip ${mainCap === n ? 'is-on' : ''}" data-rph-cap="${n}">${lbl}</button>`
                    )
                    .join('')}
                </span>
                <input type="number" class="sw-inp" id="rphInpMainCap" value="${mainCap}" min="3000" max="100000" step="1000" style="width:96px;height:28px;padding:2px 8px;text-align:right">
                <span class="sw-sub">자</span>
              </div>
            </div>
          </div>

          <div class="sw-sec-h"><span>자동 정리</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">자동 정리</div>
                <div class="sw-sub">${esc(autoSubText)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex:none">
                <div style="position:relative;display:inline-flex;align-items:center">
                  <button type="button" class="sw-btn" id="rphBtnAutoSumNow" aria-haspopup="menu">지금 정리 ▾</button>
                </div>
                <input type="checkbox" class="sw-sw" id="rphSwRoomAuto" ${autoOnForRoom ? 'checked' : ''} ${
                  sumSrc === 'manual' ? 'disabled' : ''
                } title="이 방에서 자동 정리 켜기/잠시 멈추기">
              </div>
            </div>
          </div>

          <div class="sw-sec-h"><span>이번 요청에 들어가는 기억</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-big">
                <b id="rphSentChars">${sentChars.toLocaleString()}</b>
                <span>자 전달 / 상한 ${mainCap.toLocaleString()}자 / 저장 ${stats.memoryOnlyChars.toLocaleString()}자 (약 ${sentTokens.toLocaleString()}토큰)</span>
              </div>
              ${
                leftOut > 0
                  ? `<div class="sw-sub" id="rphLeftOut">${
                      sentMetrics.mode === 'all'
                        ? `상한을 넘어 ${leftOut}개, ${sent.leftChars.toLocaleString()}자가 빠집니다.`
                        : `지금 장면과 관련이 적은 기억 카드 ${leftOut}장은 이번 요청에 넣지 않습니다.`
                    }</div>`
                  : ''
              }
              <div class="sw-bar" title="기억 분량 비중">
                ${segSit > 0 ? `<span style="width:${barPct(segSit)}%;background:var(--sw-b1)"></span>` : ''}
                ${segCards > 0 ? `<span style="width:${barPct(segCards)}%;background:var(--sw-b2)"></span>` : ''}
                ${segRel > 0 ? `<span style="width:${barPct(segRel)}%;background:var(--sw-b3)"></span>` : ''}
                ${segNote > 0 ? `<span style="width:${barPct(segNote)}%;background:var(--sw-b4)"></span>` : ''}
              </div>
              ${
                sent.items.length
                  ? `<div class="rph-cap-chips"><button type="button" class="rph-cap-chip ${sentListView === 'all' ? 'is-on' : ''}" data-rph-sentlist="all">항목 전부 보기 ${sent.items.length}</button><button type="button" class="rph-cap-chip ${sentListView === 'left' ? 'is-on' : ''}" data-rph-sentlist="left">빠진 것만 ${leftOut}</button></div>${
                      sentListView
                        ? `<div class="rp-sent-list">${
                            (sentListView === 'left' ? sent.left : sent.items)
                              .map((x) => `<div class="${x.sent ? '' : 'is-left'}"><em>${{ card: '기억', rel: '관계', fact: '인지', actor: '인물', speech: '호칭', timeline: '연표', log: '사건', closed: '복선' }[x.sec] || '기억'}</em><span>${esc(x.text.length > 120 ? `${x.text.slice(0, 120)}…` : x.text)}</span><small>${x.sent ? '' : '상한 초과 · '}${x.text.length.toLocaleString()}자</small></div>`)
                              .join('') || '<p class="rp-hist-empty">빠진 기억이 없어요.</p>'
                          }</div>`
                        : ''
                    }`
                  : ''
              }
            </div>

            ${renderCatRow({
              key: 'sit',
              dotVar: 'var(--sw-b1)',
              title: '현재 상황',
              desc: '현재 장소와 상태',
              chars: stats.stateChars,
              active: stats.masterOn && flags.useSituation,
              swId: 'rphSwSit',
              jumpTab: 'memory',
              jumpSub: 'state',
            })}
            ${renderCatRow({
              key: 'bridge_recent',
              dotVar: 'var(--sw-b1)',
              title: `미정리 최근 대화 시점 잇기 (미정리 ${turnsSinceLast}턴 / 0원)`,
              desc: '아직 요약 전인 최근 대화의 시간·장소·상태 주석을 캐시 손상 없이 하단에서 이어 줍니다',
              chars: stats.recentBridgeChars,
              active: stats.masterOn && flags.useSituation && flags.useRecentBridge,
              swId: 'rphSwRecentBridge',
              jumpTab: 'settings',
              jumpSub: 'send',
            })}
            ${renderCatRow({
              key: 'cards',
              dotVar: 'var(--sw-b2)',
              title: `사건 일지 / 장기기억 카드 (${stats.cardsActive}/${stats.cardsTotal}장)`,
              desc: '지나간 주요 사건을 시간순으로 적은 기록',
              chars: stats.cardsChars + stats.logChars,
              active: stats.masterOn && flags.useSummaryCards,
              swId: 'rphSwCards',
              jumpTab: 'memory',
              jumpSub: 'log',
            })}
            ${renderCatRow({
              key: 'threads',
              dotVar: 'var(--sw-b1)',
              title: `복선 / 약속 (진행중 ${threadCnt}건)`,
              desc: '아직 회수되지 않은 열린 약속·기한·단서',
              chars: stats.threadChars,
              active: stats.masterOn && flags.useThreads,
              swId: 'rphSwThreads',
              jumpTab: 'threads',
            })}
            ${renderCatRow({
              key: 'timeline',
              dotVar: 'var(--sw-b1)',
              title: `연표 (${stats.timelineCount}건)`,
              desc: '시점별로 한 줄씩 정리한 기록',
              chars: stats.timelineChars,
              active: stats.masterOn && flags.useTimeline,
              swId: 'rphSwTimeline',
              jumpTab: 'memory',
              jumpSub: 'timeline',
            })}
            ${renderCatRow({
              key: 'facts',
              dotVar: 'var(--sw-b3)',
              title: `인물 / 아는 사실 (${stats.actorsCount + stats.factsCount}건)`,
              desc: '인물 정보와 누가 무엇을 알고 모르는지',
              chars: stats.factChars,
              active: stats.masterOn && flags.useRelations && flags.useFacts,
              swId: 'rphSwFacts',
              jumpTab: 'cognition',
              jumpSub: 'people',
            })}
            ${renderCatRow({
              key: 'speech',
              dotVar: 'var(--sw-b3)',
              title: `호칭 / 말투 (${stats.speechCount}건)`,
              desc: '누가 누구를 어떻게 부르는지',
              chars: stats.speechChars,
              active: stats.masterOn && flags.useRelations && flags.useSpeech,
              swId: 'rphSwSpeech',
              jumpTab: 'cognition',
              jumpSub: 'speech',
            })}
            ${renderCatRow({
              key: 'rel',
              dotVar: 'var(--sw-b3)',
              title: `관계 / 감정선 (${stats.relCount}건)`,
              desc: '현재 태도, 감정 전환, 남은 쟁점',
              chars: stats.feelingChars,
              active: stats.masterOn && flags.useRelations && flags.useFeelings,
              swId: 'rphSwRel',
              jumpTab: 'cognition',
              jumpSub: 'relationships',
            })}
            ${renderCatRow({
              key: 'chars',
              dotVar: 'var(--sw-b3)',
              title: `캐릭터 (${stats.charSlotCount}건)`,
              desc: '방 전용 캐릭터 시트',
              chars: stats.charSlotChars,
              active: stats.masterOn && flags.useCharacterSlots,
              swId: 'rphSwChars',
              jumpTab: 'cognition',
              jumpSub: 'chars',
            })}
            ${renderCatRow({
              key: 'extra',
              dotVar: 'var(--sw-b4)',
              title: `기타 / OOC (${stats.extraRuleCount}건)`,
              desc: '이 방에만 적용하는 지침',
              chars: stats.extraRuleChars,
              active: stats.masterOn && flags.useExtraRules,
              swId: 'rphSwExtra',
              jumpTab: 'memory',
              jumpSub: 'extra',
            })}
            ${renderCatRow({
              key: 'lore',
              dotVar: 'var(--sw-b4)',
              title: `자료집 (${stats.loreCount}장 / 작품 키워드북 ${(story.keywordBook || []).length}개)`,
              desc: '항상 참고(고정) 카드 및 키워드 등장 시 자동 호출되는 자료',
              chars: stats.loreChars,
              active: flags.useLorebook,
              swId: 'rphSwLore',
              jumpTab: 'lore',
            })}
            ${renderCatRow({
              key: 'note',
              dotVar: 'var(--sw-b4)',
              title: '유저노트 / 방 고정 지침 / 추가 노트',
              desc: '이 대화방에 상시 적용되는 설정 메모와 진행 규칙',
              chars: stats.noteChars + stats.extraRuleChars + (room.roomSheet || '').length + (room.roomMemo || '').length,
              active: flags.useUserNote,
              swId: 'rphSwNote',
              jumpTab: 'bridge',
              jumpSub: 'notes',
            })}
            ${renderCatRow({
              key: 'rules',
              dotVar: 'var(--sw-b2)',
              title: `진행 규칙 / 모델 편향 보정 (${stats.tuningLabel})`,
              desc: stats.commonOn ? stats.commonActiveNames.join(' / ') : '꺼짐 / 작품 원본 설정만 전달',
              chars: stats.commonRuleChars + stats.tuningChars,
              active: stats.commonOn,
              swId: 'rphSwCommonRules',
              jumpTab: 'bridge',
              jumpSub: 'tuning',
            })}
          </div>`;
      }

      // 2) 기억 (원본 vMemory 1:1 — 현재 상황 | 사건 일지 | 복선 / 약속 | 연표 | 기타 / OOC | 장기기억 카드)
      else if (curTab === 'memory') {
        const cards = mem.summaryCards || [];
        const sitLocked = Boolean(mem.userLockedFields?.currentSituation);
        const logLocked = Boolean(mem.userLockedFields?.eventLog);
        bodyHtml = `
          <div class="sw-sec-h">
            <span>기억 (${stats.lastSummarizedTurn ? `마지막 정리 ${stats.lastSummarizedTurn}턴 / 전체 ${realTurnsCnt}턴` : '아직 정리 전'})</span>
            <div style="display:flex;gap:6px">
              <button type="button" class="sw-btn quiet" id="rphMemHistory">정리 기록</button>
              <button type="button" class="sw-btn quiet" id="rphMemGoAutoSet">자동 정리 설정</button>
              <button type="button" class="sw-btn pri" id="rphBtnRunMemNow">기억 지금 정리</button>
            </div>
          </div>
          ${renderSubTabs(
            [
              ['state', '현재 상황'],
              ['log', '사건 일지'],
              ['threads', `복선 / 약속 (${threadCnt})`],
              ['timeline', '연표'],
              ['extra', `기타 / OOC (${(room.extraRules || []).length})`],
              ['cards', `장기기억 카드 (${cards.length})`],
            ],
            memSub,
            'rph-memsub'
          )}
          ${
            memSub === 'state'
              ? `<div class="sw-grp">
                  <div class="sw-row">
                    <div class="sw-rm">
                      <div class="sw-t">현재 상황 전달</div>
                      <div class="sw-sub">현재 날짜·장소·인물 상태와 직전 장면 맥락을 AI에게 전달합니다</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px">
                      <button type="button" class="ltm-pin-btn ${sitLocked ? 'is-pinned' : ''}" id="rphToggleLockSit" title="잠금 보호를 켜면 자동 요약이 현재 상황을 덮어쓰지 않습니다">${
                  sitLocked ? '🔒 잠금 보호 중' : '🔓 자동 갱신 허용'
                }</button>
                      <input type="checkbox" class="sw-sw" id="rphMemSitToggle" ${flags.useSituation ? 'checked' : ''}>
                    </div>
                  </div>
                  <div class="sw-row sw-stack">
                    <textarea class="sw-inp" id="rphInpCurSit" rows="9" placeholder="예: 2026년 11월 14일 밤 / 자취방 거실. 비를 맞고 들어온 상대에게 수건을 건넨 직후이며 아직 어색한 침묵이 흐르고 있다.">${esc(
                      mem.currentSituation || ''
                    )}</textarea>
                  </div>
                </div>`
              : memSub === 'log'
              ? `<div class="sw-grp">
                  <div class="sw-row">
                    <div class="sw-rm">
                      <div class="sw-t">사건 일지 (${(mem.summaryCards || []).length}건)</div>
                      <div class="sw-sub">지나간 주요 사건들이 시간순으로 누적됩니다. 직접 수정할 수 있습니다.</div>
                    </div>
                    <button type="button" class="ltm-pin-btn ${logLocked ? 'is-pinned' : ''}" id="rphToggleLockLog">${
                  logLocked ? '🔒 잠금 보호 중' : '🔓 자동 누적 허용'
                }</button>
                  </div>
                  <div class="sw-row sw-stack">
                    <textarea class="sw-inp" id="rphInpEvLog" rows="11" placeholder="[2026년 3월 1일｜사건 제목]&#10;있었던 일">${esc(
                      RP.logTextOf(mem)
                    )}</textarea>
                  </div>
                </div>`
              : memSub === 'threads'
              ? renderThreadsManagerHtml(mem)
              : memSub === 'timeline'
              ? `<div class="sw-sec-h">
                  <span>연표 (${(mem.timelineList || []).length}건)</span>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="sw-btn" id="rphToggleTimelineMode">${timelineTextMode ? '카드 보기로' : '텍스트 일괄 편집'}</button>
                    ${!timelineTextMode ? `<button type="button" class="sw-btn pri" id="rphBtnAddTimelineRow">+ 연표 추가</button>` : ''}
                  </div>
                </div>
                ${
                  timelineTextMode
                    ? `<div class="sw-grp">
                        <div class="sw-row sw-stack">
                          <textarea class="sw-inp" id="rphInpTimeline" rows="9" placeholder="• [11월 2일] 첫 재회 : 비 오는 역 앞에서 우연히 마주침">${esc(
                            mem.timeline || ''
                          )}</textarea>
                        </div>
                      </div>`
                    : `<div class="sw-grp">
                        ${
                          !(mem.timelineList || []).length
                            ? `<div class="sw-row"><div class="sw-sub">아직 기록된 연표가 없습니다. 날짜나 회차 전환점이 생기면 자동으로 추가되거나 [+ 연표 추가]로 직접 적을 수 있습니다.</div></div>`
                            : mem.timelineList
                                .map(
                                  (tl, idx) => `
                                <div class="sw-row sw-stack">
                                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                                    <input type="checkbox" class="sw-sw" data-tl-on="${idx}" ${tl.enabled !== false ? 'checked' : ''}>
                                    <input class="sw-inp" data-tl-when="${idx}" value="${esc(tl.when || '')}" placeholder="시점 (예: 11월 2일)" style="width:130px;font-weight:700">
                                    <textarea class="sw-inp sw-fit" data-tl-title="${idx}" rows="1" placeholder="전환점 제목" style="flex:1;min-width:140px;font-weight:700">${esc(tl.title || '')}</textarea>
                                    <button type="button" class="sw-btn danger" data-tl-del="${idx}">삭제</button>
                                  </div>
                                  <textarea class="sw-inp sw-fit" data-tl-line="${idx}" rows="1" placeholder="한 줄 요약 설명">${esc(tl.line || '')}</textarea>
                                </div>`
                                )
                                .join('')
                        }
                      </div>`
                }`
              : memSub === 'extra'
              ? `<div class="sw-sec-h">
                  <span>방 고정 진행 규칙 카드 (${(room.extraRules || []).filter((e) => e.enabled !== false).length}/${(room.extraRules || []).length}개 활성)</span>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="sw-btn" data-rph-presets="extra">기본 프리셋</button>
                    <button type="button" class="sw-btn pri" id="rphBtnAddExtraRule">+ 규칙 카드 추가</button>
                  </div>
                </div>
                <div class="sw-grp">
                  ${
                    !(room.extraRules || []).length
                      ? `<div class="sw-row"><div class="sw-sub">이 방에서 매 턴 계속 유지할 개별 규칙 카드(또는 RP 상담에서 [매 턴 보내기]로 등록한 지시문)가 여기에 표시됩니다.</div></div>`
                      : (room.extraRules || [])
                          .map(
                            (er, idx) => `
                          <div class="sw-row sw-stack">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                              <input type="checkbox" class="sw-sw" data-exrule-on="${idx}" ${er.enabled !== false ? 'checked' : ''}>
                              <input class="sw-inp" data-exrule-title="${idx}" value="${esc(er.title || '')}" placeholder="규칙 이름 (예: 호칭 유지)" style="flex:1;font-weight:700">
                              <button type="button" class="sw-btn danger" data-exrule-del="${idx}">삭제</button>
                            </div>
                            <textarea class="sw-inp" data-exrule-body="${idx}" rows="2" placeholder="매 턴 AI에게 전달할 진행 규칙">${esc(
                              er.content || ''
                            )}</textarea>
                          </div>`
                          )
                          .join('')
                  }
                </div>
                <div class="sw-sec-h"><span>하단 강제 OOC 메모</span></div>
                <div class="sw-grp">
                  <div class="sw-row sw-stack">
                    <textarea class="sw-inp" id="rphInpRoomBottomInMem" rows="5" placeholder="예: 두 사람이 서로 존댓말을 유지하며 사건을 급하게 건너뛰지 말고 일상 대화를 촘촘히 이어 갈 것.">${esc(
                      room.bottomForce || ''
                    )}</textarea>
                  </div>
                </div>`
              : `<div class="sw-sec-h" style="flex-wrap:wrap;gap:8px">
                  <span>장기기억 카드 (${cards.filter((c) => c.enabled !== false).length}/${cards.length}장 켜짐${
                  cards.some((c) => c.pinned) ? ` / 고정 ${cards.filter((c) => c.pinned).length}장` : ''
                })</span>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <input type="search" class="sw-inp" id="rphInpCardSearch" value="${esc(
                      cardSearchQ
                    )}" placeholder="기억 검색…" style="width:160px;height:28px;padding:3px 9px">
                    <button type="button" class="sw-btn pri" id="rphBtnAddCard">+ 카드 추가</button>
                  </div>
                </div>
                <div class="sw-grp">
                  ${(() => {
                    const qNorm = cardSearchQ.trim().toLowerCase();
                    const indexedCards = cards
                      .map((c, idx) => ({ c, idx }))
                      .filter(
                        ({ c }) =>
                          !qNorm ||
                          (c.title || '').toLowerCase().includes(qNorm) ||
                          (c.summary || '').toLowerCase().includes(qNorm)
                      );
                    if (!cards.length) {
                      return `<div class="sw-row"><div class="sw-sub">아직 장기기억 카드가 없습니다. 대화하면 10턴마다 자동으로 쌓이며, 필요할 때만 <b>[기억 지금 정리]</b>나 <b>[+ 카드 추가]</b>로 편집할 수 있습니다.</div></div>`;
                    }
                    if (!indexedCards.length) {
                      return `<div class="sw-row"><div class="sw-sub">「${esc(cardSearchQ)}」 검색어와 일치하는 기억 카드가 없습니다.</div></div>`;
                    }
                    return (
                      indexedCards
                        .map(
                          ({ c, idx }) => `
                          <div class="sw-row sw-stack" data-ltm-card-row="${idx}">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                              <input type="checkbox" class="sw-sw" data-ltm-on="${idx}" ${c.enabled !== false ? 'checked' : ''}>
                              <input class="sw-inp" data-ltm-title="${idx}" maxlength="120" value="${esc(
                                c.title || ''
                              )}" placeholder="날짜｜제목" style="font-weight:700;flex:1;min-width:130px">
                              <button type="button" class="ltm-pin-btn ${c.pinned ? 'is-pinned' : ''}" data-ltm-pin="${idx}" title="중요 기억 고정 (자동 정리나 분량 초과 시에도 항상 최우선 유지)">${
                                c.pinned ? '★ 고정됨' : '☆ 고정'
                              }</button>
                              <button type="button" class="sw-btn danger" data-ltm-del="${idx}">삭제</button>
                            </div>
                            <textarea class="sw-inp" data-ltm-sum="${idx}" rows="2" maxlength="4000" placeholder="기억할 핵심 사건 / 약속 / 관계 변화">${esc(
                              c.summary || ''
                            )}</textarea>
                          </div>`
                        )
                        .join('') +
                      `<div class="sw-row" id="rphCardSearchEmptyRow" hidden><div class="sw-sub">검색어와 일치하는 기억 카드가 없습니다.</div></div>`
                    );
                  })()}
                </div>`
          }`;
      }

      // 3) 자료집 (원본 vLore 1:1 — 검색 + 분류/고정 참고(anchor) + 자료 팩 가져오기/내보내기)
      else if (curTab === 'lore') {
        const lore = room.lorebook;
        const activeLoreCnt = lore.filter((c) => c && c.enabled !== false).length;
        const qLore = loreSearchQ.trim().toLowerCase();
        const filteredLore = lore
          .map((c, idx) => ({ c, idx }))
          .filter(
            ({ c }) =>
              !qLore ||
              (c.title || '').toLowerCase().includes(qLore) ||
              (c.body || '').toLowerCase().includes(qLore) ||
              (c.keywords || []).some((k) => String(k).toLowerCase().includes(qLore))
          );
        bodyHtml = `
          <div class="sw-sec-h" style="flex-wrap:wrap;gap:8px">
            <span>자료집 ${activeLoreCnt} / ${lore.length}개 활성 (작품 키워드북 ${(story.keywordBook || []).length}개 별도)</span>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <input type="search" class="sw-inp" id="rphInpLoreSearch" value="${esc(loreSearchQ)}" placeholder="자료 검색…" style="width:140px;height:27px;padding:2px 8px">
              <button type="button" class="sw-btn" id="rphBtnImportLorePack">팩 가져오기</button>
              <button type="button" class="sw-btn" id="rphBtnExportLorePack">팩 내보내기</button>
              <input type="file" id="rphInpLorePackFile" accept=".json,application/json" hidden>
              <button type="button" class="sw-btn" id="rphBtnLoreConvert">글에서 자료 만들기</button>
              <button type="button" class="sw-btn pri" id="rphBtnAddLore">+ 자료 추가</button>
              <input type="checkbox" class="sw-sw" id="rphLoreMasterToggle" ${flags.useLorebook ? 'checked' : ''} title="자료집 전달 켜기/끄기">
            </div>
          </div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-sub"><b>[키워드 호출]</b>은 대화에 해당 단어가 나왔을 때만 전달되어 토큰을 아끼고, <b>[항상 참고]</b>는 상단 고정 캐시에 항상 포함됩니다.</div>
            </div>
            ${
              !lore.length
                ? `<div class="sw-row"><div class="sw-sub">이 방에 추가된 자료 카드가 없습니다. <b>[+ 자료 추가]</b> 또는 <b>[팩 가져오기]</b>를 눌러 등록해 보세요.</div></div>`
                : !filteredLore.length
                ? `<div class="sw-row"><div class="sw-sub">「${esc(loreSearchQ)}」 검색 결과가 없습니다.</div></div>`
                : filteredLore
                    .map(
                      ({ c, idx }) => `
                    <div class="sw-row sw-stack">
                      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                        <input type="checkbox" class="sw-sw" data-rlore-on="${idx}" ${c.enabled !== false ? 'checked' : ''}>
                        <select class="sw-inp" data-rlore-type="${idx}" style="width:90px;height:28px;padding:2px 6px">
                          ${Object.entries(RP.LORE_TYPE_LABEL || { lore: '세계관', character: '인물', place: '장소', item: '사물/단서', rule: '진행 규칙' })
                            .map(([tk, tlbl]) => `<option value="${tk}" ${(c.type || 'lore') === tk ? 'selected' : ''}>${tlbl}</option>`)
                            .join('')}
                        </select>
                        <input class="sw-inp" data-rlore-title="${idx}" value="${esc(c.title || '')}" placeholder="자료 이름" style="max-width:165px;font-weight:700">
                        <select class="sw-inp" data-rlore-anchor="${idx}" style="width:108px;height:28px;padding:2px 6px">
                          <option value="0" ${!c.anchor ? 'selected' : ''}>키워드 호출</option>
                          <option value="1" ${c.anchor ? 'selected' : ''}>항상 참고(고정)</option>
                        </select>
                        <input class="sw-inp" data-rlore-kw="${idx}" value="${esc((c.keywords || []).join(', '))}" placeholder="${
                        c.anchor ? '항상 참고 중 (키워드 선택)' : '호출 키워드 (쉼표 구분)'
                      }" style="flex:1;min-width:130px">
                        <button type="button" class="sw-btn danger" data-rlore-del="${idx}">삭제</button>
                      </div>
                      <textarea class="sw-inp" data-rlore-body="${idx}" rows="2" placeholder="AI가 참고할 설정·단서·기억 설명">${esc(
                        c.body || ''
                      )}</textarea>
                    </div>`
                    )
                    .join('')
            }
          </div>`;
      }

      // 4) 인물 / 관계 (원본 vCog 1:1 — 인물/아는 사실 | 호칭/말투 | 관계/감정선 | 캐릭터 + 인물별 모아보기 & 관계도)
      else if (curTab === 'cognition') {
        const rels = mem.relations || [];
        const actors = mem.actors || [];
        const speechRows = mem.speechRows || [];
        const charSlots = room.characterSlots || [];
        const saidPairs = new Set(speechRows.map((s) => `${s?.from}→${s?.to}`));
        const loneSpeech = (r) => Boolean(r?.speech) && !saidPairs.has(`${r.from}→${r.to}`);

        // 인물별 모아보기 집계
        const buildDossierList = () => {
          const byName = new Map();
          const ensure = (nm) => {
            const k = String(nm || '').trim();
            if (!k || k === persona.name) return null;
            if (!byName.has(k)) byName.set(k, { name: k, role: '', profile: '', rels: [], speeches: [], knows: [], secrets: [] });
            return byName.get(k);
          };
          actors.forEach((a) => {
            if (a?.isPlayer) return;
            const d = ensure(a?.name);
            if (d) {
              d.role = a.role || d.role;
              d.profile = a.profile || d.profile;
            }
          });
          rels.forEach((r) => {
            const d = ensure(r?.from);
            if (!d) return;
            if (r.relation || r.trajectory || r.unresolved) {
              d.rels.push(
                `→ ${r.to || persona.name}: ${[r.relation, r.trajectory ? `전환(${r.trajectory})` : '', r.unresolved ? `쟁점(${r.unresolved})` : '']
                  .filter(Boolean)
                  .join(' / ')}`
              );
            }
            if (r.speech) d.speeches.push(`→ ${r.to || persona.name}: ${r.speech}`);
            if (r.knows) d.knows.push(r.knows);
            if (r.secrets) d.secrets.push(r.secrets);
          });
          speechRows.forEach((sp) => {
            const d = ensure(sp?.from);
            if (d && (sp.address || sp.reg || sp.note)) {
              const line = `→ ${sp.to || persona.name}: ${[sp.address, sp.reg, sp.note].filter(Boolean).join(' / ')}`;
              if (!d.speeches.includes(line)) d.speeches.push(line);
            }
          });
          const FACT_KNOW = { knows: '', doesNotKnow: '' };
          (mem.facts || []).forEach((f) => {
            if (!f?.statement || f.enabled === false) return;
            for (const [k, label] of window.DearestOrganizer.KNOW) {
              for (const row of f[k] || []) {
                const d = ensure(row?.who || row);
                if (d) (k === 'doesNotKnow' ? d.secrets : d.knows).push(`${f.title || f.statement}${k in FACT_KNOW ? '' : ` (${label})`}`);
              }
            }
          });
          return [...byName.values()];
        };
        // 아는 것 · 모르는 것: 사실마다 누가 어디까지 아는지 보여 주고 고친다
        const renderFactRow = (f, idx) => {
          const KNOW = window.DearestOrganizer.KNOW;
          const NOTED = ['misbelieves', 'knowsPart']; // 무엇을 잘못 아는지, 어디까지 아는지 적는 상태
          const names = [...new Set([persona.name, ...actors.map((a) => a?.name), ...KNOW.flatMap(([k]) => (f[k] || []).map((x) => x?.who || x))].map((n) => String(n || '').trim()).filter(Boolean))];
          const open = factEditId && factEditId === f.id;
          const at = (nm) => KNOW.find(([k]) => (f[k] || []).some((x) => (x?.who || x) === nm))?.[0] || '';
          const noteOf = (nm) => { const row = [...(f.misbelieves || []), ...(f.knowsPart || [])].find((x) => x?.who === nm); return row?.believes || row?.part || ''; };
          const opts = names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
          const know = window.DearestOrganizer.factKnow(f).trim().slice(1, -1);
          return `
            <div class="sw-row sw-stack">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                <input type="checkbox" class="sw-sw" data-rfact-on="${idx}" ${f.enabled !== false ? 'checked' : ''}>
                <input class="sw-inp" data-rfact-title="${idx}" value="${esc(f.title || '')}" placeholder="정보 이름" style="flex:1;min-width:130px;font-weight:700">
                <button type="button" class="sw-btn" data-rfact-edit="${idx}">${open ? '닫기' : '아는 사람 편집'}</button>
                <button type="button" class="sw-btn danger" data-rfact-del="${idx}">삭제</button>
              </div>
              <textarea class="sw-inp sw-fit" data-rfact-body="${idx}" rows="1" placeholder="실제 사실">${esc(f.statement || '')}</textarea>
              ${open
                ? `${names.map((n) => `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                    <span class="sw-sub" style="min-width:90px">${esc(n)}</span>
                    <select class="sw-inp" data-rfk="${esc(n)}" style="flex:1;min-width:110px;max-width:170px"><option value="">확인 안 됨</option>${KNOW.map(([k, label]) => `<option value="${k}" ${at(n) === k ? 'selected' : ''}>${label}</option>`).join('')}</select>
                    <input class="sw-inp" data-rfn="${esc(n)}" ${NOTED.includes(at(n)) ? '' : 'hidden'} value="${esc(noteOf(n))}" placeholder="오해한 내용 / 아는 부분" style="flex:1;min-width:120px">
                  </div>`).join('')}
                  ${(f.concealments || []).map((c, ci) => `<div style="display:flex;gap:6px;align-items:center"><span class="sw-sub" style="flex:1">${esc(c?.hider || '?')} → ${esc(c?.target || '상대')}에게 숨김${c?.scope ? ` · ${esc(c.scope)}` : ''}</span><button type="button" class="sw-btn" data-rfc-del="${ci}">숨김 해제</button></div>`).join('')}
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><select class="sw-inp" id="rphFactHider" style="flex:1;min-width:90px;max-width:170px">${opts}</select><span class="sw-sub">→</span><select class="sw-inp" id="rphFactTarget" style="flex:1;min-width:90px;max-width:170px">${opts}</select><button type="button" class="sw-btn" id="rphBtnFactHide">숨김 추가</button></div>`
                : know ? `<div class="sw-sub">${esc(know)}</div>` : ''}
            </div>`;
        };

        bodyHtml = `
          <div class="sw-sec-h" style="flex-wrap:wrap;gap:8px">
            <span>인물 / 관계 (${Math.max(rels.length, actors.length)}건)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <div class="sw-seg">
                <button type="button" class="${cogViewMode === 'list' ? 'on' : ''}" data-cog-view="list">목록 편집</button>
                <button type="button" class="${cogViewMode === 'dossier' ? 'on' : ''}" data-cog-view="dossier">인물별 모아보기</button>
                <button type="button" class="${cogViewMode === 'graph' ? 'on' : ''}" data-cog-view="graph">관계도</button>
              </div>
              <button type="button" class="sw-btn" id="rphBtnProfileFill">인물 신상 채우기</button>
              <button type="button" class="sw-btn pri" id="rphBtnRunCogNow">인물 지금 정리</button>
            </div>
          </div>

          ${
            cogViewMode === 'graph'
              ? `<div class="rph-rel-graph-box">
                  ${renderRelationshipGraphSvg(rels, persona.name || '유저')}
                  <div class="sw-sub">중심 캐릭터(${esc(persona.name || '유저')})와 주변 인물의 현재 관계·호칭 연결도입니다.</div>
                </div>`
              : cogViewMode === 'dossier'
              ? (() => {
                  const dossiers = buildDossierList();
                  return !dossiers.length
                    ? `<div class="sw-grp"><div class="sw-row"><div class="sw-sub">아직 모아서 볼 인물 기록이 없습니다. <b>[인물 지금 정리]</b>를 누르거나 목록 편집에서 추가해 보세요.</div></div></div>`
                    : `<div class="rph-dossier-grid">
                        ${dossiers
                          .map(
                            (d) => `
                          <div class="rph-dossier-card">
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                              <strong style="font-size:14px">${esc(d.name)}</strong>
                              ${d.role ? `<span class="tag accent">${esc(d.role)}</span>` : ''}
                            </div>
                            ${d.profile ? `<div class="sw-sub">${esc(d.profile)}</div>` : ''}
                            ${d.rels.length ? `<div class="sw-sub"><b>관계:</b> ${esc(d.rels.join(' | '))}</div>` : ''}
                            ${d.speeches.length ? `<div class="sw-sub"><b>호칭/말투:</b> ${esc(d.speeches.join(' | '))}</div>` : ''}
                            ${d.knows.length ? `<div class="sw-sub"><b>아는 사실:</b> ${esc(d.knows.join('; '))}</div>` : ''}
                            ${d.secrets.length ? `<div class="sw-sub"><b>모르는 비밀:</b> ${esc(d.secrets.join('; '))}</div>` : ''}
                          </div>`
                          )
                          .join('')}
                      </div>`;
                })()
              : `
                ${renderSubTabs(
                  [
                    ['people', '인물 / 아는 사실'],
                    ['speech', `호칭 / 말투 (${speechRows.length + rels.filter(loneSpeech).length})`],
                    ['relationships', `관계 / 감정선 (${rels.length})`],
                    ['chars', `캐릭터 (${charSlots.length})`],
                  ],
                  cogSub,
                  'rph-cogsub'
                )}
                ${
                  cogSub === 'chars'
                    ? `<div class="sw-sec-h">
                        <span>방 전용 캐릭터 슬롯 (${charSlots.length}개)</span>
                        <div style="display:flex;gap:6px">
                       <button type="button" class="sw-btn" data-rph-presets="character">기본 프리셋</button>
                       <button type="button" class="sw-btn pri" id="rphBtnAddCharSlot">+ 캐릭터 슬롯 추가</button>
                     </div>
                      </div>
                      <div class="sw-grp">
                        ${
                          !charSlots.length
                            ? `<div class="sw-row"><div class="sw-sub">이 방에서 새로 등장한 조연이나 추가 캐릭터 시트를 등록해 두면 상시 또는 이름 등장 시 자동 반영됩니다.</div></div>`
                            : charSlots
                                .map(
                                  (cs, idx) => `
                                <div class="sw-row sw-stack">
                                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                                    <input type="checkbox" class="sw-sw" data-cslot-on="${idx}" ${cs.enabled !== false ? 'checked' : ''}>
                                    <input class="sw-inp" data-cslot-title="${idx}" value="${esc(cs.title || '')}" placeholder="캐릭터 이름" style="max-width:160px;font-weight:700">
                                    <select class="sw-inp" data-cslot-mode="${idx}" style="width:118px;height:28px;padding:2px 6px">
                                      <option value="1" ${cs.alwaysOn !== false ? 'selected' : ''}>항상 포함</option>
                                      <option value="0" ${cs.alwaysOn === false ? 'selected' : ''}>키워드 등장 시</option>
                                    </select>
                                    <input class="sw-inp" data-cslot-kw="${idx}" value="${esc((cs.keywords || []).join(', '))}" placeholder="호출 이름 / 별칭 (쉼표 구분)" style="flex:1;min-width:130px">
                                    <button type="button" class="sw-btn danger" data-cslot-del="${idx}">삭제</button>
                                  </div>
                                  <textarea class="sw-inp" data-cslot-body="${idx}" rows="3" placeholder="외형, 성격, 말투, 주인공과의 배경 설정">${esc(
                                    cs.content || ''
                                  )}</textarea>
                                </div>`
                                )
                                .join('')
                        }
                      </div>`
                    : `<div class="sw-grp">
                        <div class="sw-row">
                          <div class="sw-rm">
                            <div class="sw-t">${
                              cogSub === 'people'
                                ? '등장인물 프로필과 아는 사실 / 모르는 비밀 (독심 차단)'
                                : cogSub === 'speech'
                                ? '화자 → 상대별 호칭과 높임 / 말투 규칙'
                                : '현재 태도 / 핵심 전환 / 남은 쟁점'
                            }</div>
                            <div class="sw-sub">오른쪽 스위치를 끄면 기록은 보존한 채 인물 / 관계 전달만 잠시 멈춥니다</div>
                          </div>
                          <div style="display:flex;align-items:center;gap:8px">
                            <button type="button" class="sw-btn" id="rphBtnAddRel">+ 인물 행 추가</button>
                            <input type="checkbox" class="sw-sw" id="rphCogMasterToggle" ${flags.useRelations ? 'checked' : ''}>
                          </div>
                        </div>
                        ${
                          cogSub === 'speech' && speechRows.length
                            ? speechRows
                                .map(
                                  (s, idx) => `
                                <div class="sw-row sw-stack">
                                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                                    <input class="sw-inp" data-rsp-from="${idx}" value="${esc(s.from || '')}" placeholder="화자" style="max-width:155px;font-weight:700">
                                    <span class="sw-sub">→</span>
                                    <input class="sw-inp" data-rsp-to="${idx}" value="${esc(s.to || persona.name)}" placeholder="상대" style="max-width:145px">
                                    <select class="sw-inp" data-rsp-reg="${idx}" aria-label="높임" style="width:118px;height:28px;padding:2px 6px">
                                      ${['존댓말', '반말', '상황별 혼용', ''].map((v) => `<option value="${v}" ${window.DearestOrganizer.registerLabel(s.reg) === v || (!v && !['존댓말', '반말', '상황별 혼용'].includes(window.DearestOrganizer.registerLabel(s.reg))) ? 'selected' : ''}>${v || '정하지 않음'}</option>`).join('')}
                                    </select>
                                    <button type="button" class="sw-btn danger" data-rsp-del="${idx}" style="margin-left:auto">삭제</button>
                                  </div>
                                  <textarea class="sw-inp sw-fit" data-rsp-address="${idx}" rows="1" placeholder="부르는 호칭">${esc(s.address || '')}</textarea>
                                  <textarea class="sw-inp sw-fit" data-rsp-note="${idx}" rows="1" placeholder="말투 메모 (선택)">${esc(s.note || '')}</textarea>
                                </div>`
                                )
                                .join('')
                            : ''
                        }
                        ${
                          cogSub === 'speech' && speechRows.length && !rels.some(loneSpeech)
                            ? ''
                            : !rels.length
                            ? `<div class="sw-row"><div class="sw-sub">아직 인물 기록이 없습니다. <b>[인물 지금 정리]</b>를 누르거나 <b>[+ 인물 행 추가]</b>로 직접 적어 보세요.</div></div>`
                            : rels
                                .map(
                                  (r, idx) => cogSub === 'speech' && speechRows.length && !loneSpeech(r) ? '' : `
                                <div class="sw-row sw-stack">
                                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                                    ${cogSub === 'relationships' ? `<input type="checkbox" class="sw-sw" data-rrel-on="${idx}" ${r.enabled !== false ? 'checked' : ''} aria-label="이 관계 전달">` : ''}
                                    <input class="sw-inp" data-rrel-from="${idx}" value="${esc(r.from || '')}" placeholder="화자 / 인물 이름" style="max-width:155px;font-weight:700">
                                    <span class="sw-sub">→</span>
                                    <input class="sw-inp" data-rrel-to="${idx}" value="${esc(r.to || persona.name)}" placeholder="상대 이름" style="max-width:145px">
                                    <button type="button" class="ltm-pin-btn ${r.pinned ? 'is-pinned' : ''}" data-rrel-pin="${idx}" style="margin-left:auto">${
                                    r.pinned ? '★ 고정됨' : '☆ 고정'
                                  }</button>
                                    <button type="button" class="sw-btn danger" data-rrel-del="${idx}">삭제</button>
                                  </div>
                                  ${
                                    cogSub === 'people'
                                      ? `<textarea class="sw-inp sw-fit" data-rrel-knows="${idx}" rows="1" placeholder="아는 사실: 직접 보거나 들어서 아는 것">${esc(r.knows || '')}</textarea>
                                         <textarea class="sw-inp sw-fit" data-rrel-sec="${idx}" rows="1" placeholder="모르는 비밀 / 은폐: 아직 몰라서 알아채면 안 되는 것">${esc(r.secrets || '')}</textarea>`
                                      : cogSub === 'speech'
                                      ? `<textarea class="sw-inp sw-fit" data-rrel-sp="${idx}" rows="1" placeholder="부르는 호칭 / 높임 / 말투 (예: 선배라고 부름 / 공손한 존댓말)">${esc(r.speech || '')}</textarea>`
                                      : `<textarea class="sw-inp" data-rrel-desc="${idx}" rows="2" placeholder="현재 태도와 관계 요약">${esc(
                                          r.relation || ''
                                        )}</textarea>
                                         <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                                           <textarea class="sw-inp sw-fit" data-rrel-traj="${idx}" rows="1" placeholder="핵심 감정 전환 (선택)">${esc(r.trajectory || '')}</textarea>
                                           <textarea class="sw-inp sw-fit" data-rrel-unres="${idx}" rows="1" placeholder="남은 갈등 / 쟁점 (선택)">${esc(r.unresolved || '')}</textarea>
                                         </div>`
                                  }
                                </div>`
                                )
                                .join('')
                        }
                      </div>
                      ${
                        cogSub === 'people'
                          ? `<div class="sw-sec-h">
                              <span>등장인물 프로필 (${actors.length}명)</span>
                              <button type="button" class="sw-btn" id="rphBtnAddActor">+ 프로필 추가</button>
                            </div>
                            <div class="sw-grp">
                              ${
                                !actors.length
                                  ? `<div class="sw-row"><div class="sw-sub">크랙 RP 도우미 백업의 등장인물 로스터가 있거나 직접 프로필을 추가하면 여기에 표시됩니다.</div></div>`
                                  : actors
                                      .map(
                                        (a, aIdx) => `
                                      <div class="sw-row sw-stack">
                                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                                          <input class="sw-inp" data-ract-name="${aIdx}" value="${esc(a.name || '')}" placeholder="이름" style="max-width:150px;font-weight:700">
                                          <textarea class="sw-inp sw-fit" data-ract-role="${aIdx}" rows="1" placeholder="역할 / 소속" style="max-width:150px">${esc(a.role || '')}</textarea>
                                          <input class="sw-inp" data-ract-alias="${aIdx}" value="${esc((a.aliases || []).join(', '))}" placeholder="별칭 (쉼표 구분)" style="flex:1;min-width:120px">
                                          <button type="button" class="sw-btn danger" data-ract-del="${aIdx}">삭제</button>
                                        </div>
                                        <textarea class="sw-inp sw-fit" data-ract-prof="${aIdx}" rows="1" placeholder="핵심 인물 메모">${esc(a.profile || '')}</textarea>
                                      </div>`
                                      )
                                      .join('')
                              }
                            </div>
                            <div class="sw-sec-h">
                              <span>아는 것 · 모르는 것 (${(mem.facts || []).length}개)</span>
                              <button type="button" class="sw-btn" id="rphBtnAddFact">+ 정보 추가</button>
                            </div>
                            <div class="sw-grp">${(mem.facts || []).map(renderFactRow).join('') || '<div class="sw-row"><div class="sw-sub">아직 적힌 정보가 없습니다.</div></div>'}</div>`
                          : ''
                      }`
                }
              `
          }`;
      }

      // 5) 복선 / 약속 (원본 mThreads 1:1 — 구조형 카드 + 잠금 보호 + 회수 처리)
      else if (curTab === 'threads') {
        bodyHtml = renderThreadsManagerHtml(mem);
      }

      // 6) 답변 보정 (원본 vBridge 1:1 — 문체/서사 보호 | 추가 노트 | 1~5단계 다시 쓰기 | 이전 답변 비교)
      else if (curTab === 'bridge') {
        const tune = GDS.tuningOf(state.prefs);
        const tuneOff = tune.mode === 'off';
        const nowSpec = (() => {
          const v = String(state.prefs.activeModel || '');
          const i = v.indexOf(':');
          return { provKey: v.slice(0, i), model: v.slice(i + 1) };
        })();
        const nowProfile = tuneOff ? null : GDS.PROFILES[tune.mode === 'auto' ? L.detectModelFamily(nowSpec) : tune.mode];
        const tuneRow = (key, title, desc, free) => `
          <div class="sw-row" style="opacity:${tuneOff && !free ? '0.48' : '1'}">
            <div class="sw-rm"><div class="sw-t">${title}</div><div class="sw-sub">${desc}</div></div>
            <input type="checkbox" class="sw-sw" data-rph-tune="${key}" aria-label="${title}" ${tune[key] ? 'checked' : ''} ${tuneOff && !free ? 'disabled' : ''}>
          </div>`;
        const repeats = bridgeSub === 'tuning' ? RP.findRoomRepeats(room, story, persona) : [];
        const edited = (id) => Boolean(tune.overrides[id]?.top || tune.overrides[id]?.bottom);
        const rwSet = RP.rewriteSetup(state.prefs);
        const lastTurnIdx = (room.turns || []).length - 1;
        const sentPreviewRow = (desc) => `<button type="button" class="sw-catbtn" data-rph-sentpreview style="width:100%;padding-left:14px;padding-right:14px">
                     <div class="sw-rm"><div class="sw-t">보내는 내용 미리보기</div><div class="sw-sub">${desc}</div></div>
                     <span class="sw-chev">›</span>
                   </button>`;
        const canRewriteLast =
          lastTurnIdx >= 0 && !room.turns[lastTurnIdx]?.prologue && (room.turns[lastTurnIdx]?.replies || []).length > 0;
        const multiReplyTurns = (room.turns || [])
          .map((t, ti) => ({ t, ti }))
          .filter(({ t }) => !t.prologue && (t.replies || []).length > 1)
          .slice(-8)
          .reverse();

        bodyHtml = `
          ${renderSubTabs(
            [
              ['tuning', '문체 / 서사 보호'],
              ['notes', '추가 노트'],
              ['rewrite', '다시 쓰기'],
              ['prev', `이전 답변 (${multiReplyTurns.length})`],
            ],
            bridgeSub,
            'rph-bridgesub'
          )}
          ${
            bridgeSub === 'tuning'
              ? `<div class="sw-sec-h"><span>어느 모델에 맞출지</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">맞출 모델</div>
                       <div class="sw-sub">${nowProfile ? esc(`${nowProfile.shortLabel} · ${nowProfile.desc}`) : '끔 · 작품 설정과 직접 적은 지침만 보내요'}</div>
                     </div>
                     <select class="sw-inp" id="rphSelTuningMode" style="width:190px" aria-label="맞출 모델">
                       ${[['auto', '지금 모델에 맞춰 자동'], ['claude', 'Claude · 하이퍼챗'], ['gemini', 'Gemini 4 · 울트라챗'], ['deepseek', 'DeepSeek'], ['gpt', 'GPT'], ['other', '기타 모델 (Grok · Qwen · 로컬)'], ['generic', '기본 서사'], ['off', '끄기']]
                         .map(([v, name]) => `<option value="${v}" ${tune.mode === v ? 'selected' : ''}>${name}</option>`)
                         .join('')}
                     </select>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>전개 · 캐릭터</span></div>
                 <div class="sw-grp">
                   ${tuneRow('strictPlot', '긍정편향 끄기 · 뜬금없는 난입 막기', '편의적 구원·성급한 용서·주인공 특례와 맥락 없는 NPC 난입·성관계 중 돌발 사건을 막아요')}
                   ${tuneRow('hardcoreCrisis', '사건 · 역경 난이도 높이기', '액션·수사·느와르용 · 진행 중 사건에 변수·오판·차질·실질적 피해를 자율 생성해요 (일상·로맨스 방은 꺼 두세요)')}
                   ${tuneRow('grounded', '내 조종권 · 인지격리 · 설정 한계 지키기', '내 대사·심리 대필과 독심(CCTV·소문 날조, 사소한 단서 비약), 약한 상대에게 억지로 지는 전개를 막아요')}
                   ${tuneRow('voice', '살아 있는 현대 구어 · AI 상투어 금지', '2020년대 실제 입말을 살리고 서늘한 시선·턱선·흉곽 같은 클리셰, 노년 화법(허허·~하구나), 만화 의성어를 막아요')}
                   ${tuneRow('antiRepeat', '되풀이되는 지문 줄이기', `최근 답변의 지문에서 여러 번 나온 표현을 찾아, 다음 답변에서는 다르게 쓰도록 알려 줘요 · ${repeats.length ? `지금 찾은 표현: ${esc(repeats.join(', '))}` : '아직 찾은 표현이 없어요'}`)}
                   ${tuneRow('antiSycophancy', '무지성 착해짐 · 금사빠 · 사과봇 막기', '한 번 자거나 친해졌다고 간·쓸개 다 빼주는 헌신·굴종 모드로 무너지지 않고 고유 자존심과 결함을 지켜요')}
                   ${tuneRow('feel', '고능한 악감정 · 입체적 본성 살리기', '치졸한 독점욕·모순적 애정·자기혐오 등 캐릭터 본성을 미화하지 않고, 끼니·수면 권유 루틴 치환을 막아요')}
                   ${tuneRow('erpContinuity', '친밀한 장면 · 서사 연속성 지키기', '정형 신음(큭·흐윽)·낡은 야설어·일상 자동 정사화를 막고, 장면 후에도 성격 급변 없이 앞선 서사를 이어 가요')}
                   ${tuneRow('cncHeader', '성인 · CNC 선호 알리기', '성인이고 직접 고른 픽션이라는 것과 동의된 비동의(CNC) 선호를 알려요 · 답이 막히면 꺼 두세요')}
                 </div>

                 <div class="sw-sec-h"><span>글 모양</span></div>
                 <div class="sw-grp">
                   ${tuneRow('noQuestionEnd', '질문 · 클리프행어 · 말미 총평 금지', '응답 유도용 물음표·선택지·돌발 훅·마지막 줄 분위기 총평 없이 자연스러운 행동·대화 호흡에서 끊어요')}
                   ${tuneRow('unitRule', '모든 수치는 아라비아 숫자로 쓰기', '18시 30분 · 287일 동안 · 3번 · 186cm · 45kg 등 모든 숫자를 열여덟 시·이백팔십칠 일처럼 한글로 풀지 않게 해요')}
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">상황 이미지 태그 규칙</div>
                       <div class="sw-sub">상황 이미지가 있는 작품에서 <code>{{img::...}}</code> 태그를 출력하는 기준</div>
                     </div>
                     <select class="sw-inp" id="rphSelImgRule" style="width:184px">
                       <option value="crack_native" ${!cr.imageRuleMode || cr.imageRuleMode === 'crack_native' ? 'selected' : ''}>크랙 기본 (## img rule)</option>
                       <option value="auto_2" ${cr.imageRuleMode === 'auto_2' ? 'selected' : ''}>이미지 작품 응답당 2장</option>
                       <option value="always_2" ${cr.imageRuleMode === 'always_2' ? 'selected' : ''}>항상 2장 고정</option>
                       <option value="off" ${cr.imageRuleMode === 'off' ? 'selected' : ''}>제한 안 함</option>
                     </select>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>답변 뒷정리</span></div>
                 <div class="sw-grp">
                   ${tuneRow('stripEcho', '답변에 딸려 나온 지침 지우기', '모델이 답변 끝에 기억이나 지침 글을 그대로 따라 쓰면 자동으로 지워요', true)}
                   ${tuneRow('retryOnFilter', '빈 답변이면 다시 받기', 'API에서 가끔 빈 답이 오면 한 번 더 요청해요', true)}
                 </div>

                 <div class="sw-sec-h"><span>직접 적기 · 고치기</span></div>
                 <div class="sw-grp">
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">내가 덧붙이는 지침</div>
                       <div class="sw-sub">여기에 적으면 어떤 모델로 대화하든 항상 함께 들어가요 (${(tune.commonExtra || '').length.toLocaleString()}자)</div>
                     </div>
                     <textarea class="sw-inp" id="rphInpCommonExtra" rows="3" placeholder="예: 특정 호칭 고정, 피하고 싶은 말버릇, 서술 밀도 규칙 등을 자유롭게 적어 두세요. ({{user}}, {{char}} 사용 가능)">${esc(tune.commonExtra || '')}</textarea>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">모든 모델에 들어가는 지침 원문</div>
                       <div class="sw-sub">위 스위치로 켜고 끄는 지침의 실제 글이에요 · 열어서 고칠 수 있어요</div>
                     </div>
                     ${edited('common') ? '<span class="sw-sub">직접 수정</span>' : ''}
                     <button type="button" class="sw-btn" data-rph-tune-edit="common">보기 · 고치기…</button>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>모델마다 따로 들어가는 지침</span></div>
                 <div class="sw-grp">
                   ${Object.values(GDS.PROFILES)
                     .map(
                       (pr) => `<div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">${esc(pr.shortLabel)}</div><div class="sw-sub">${esc(pr.desc)}</div></div>
                     ${nowProfile?.id === pr.id ? '<span class="sw-state ok"><i></i>적용 중</span>' : edited(pr.id) ? '<span class="sw-sub">직접 수정</span>' : ''}
                     <button type="button" class="sw-btn" data-rph-tune-edit="${pr.id}" aria-label="${esc(pr.shortLabel)} 지침 편집">편집…</button>
                   </div>`
                     )
                     .join('')}
                 </div>`
              : bridgeSub === 'notes'
              ? `<div class="sw-sec-h"><span>이 방 전용 노트 (${esc(cleanRoomName)})</span></div>
                 <div class="sw-grp">
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">이 방의 배경 / 인물 설정</div>
                       <div class="sw-sub">이 대화방에서만 덧붙일 세계관이나 세부 설정 (${(room.roomSheet || '').length.toLocaleString()}자)</div>
                     </div>
                     <textarea class="sw-inp" id="rphInpRoomSheet" rows="4" placeholder="이 방에만 적용할 배경 설정이나 관계 맥락을 적어 보세요.">${esc(
                       room.roomSheet || ''
                     )}</textarea>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">지금 장면 메모</div>
                       <div class="sw-sub">이번 장면의 분위기나 당장 지켜야 할 진행 방향 (${(room.roomMemo || '').length.toLocaleString()}자)</div>
                     </div>
                     <textarea class="sw-inp" id="rphInpRoomMemo" rows="3" placeholder="예: 아직 화해하지 않은 냉전 상태 유지, 내일 아침 일정 전까지 의심을 거두지 말 것">${esc(
                       room.roomMemo || ''
                     )}</textarea>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">하단 강조 노트 (이 방 전용)</div>
                       <div class="sw-sub">대화 맨 끝에 한 번 더 붙여 가장 강하게 반영됩니다 (${(room.bottomForce || '').length.toLocaleString()}자)</div>
                     </div>
                     <textarea class="sw-inp" id="rphInpRoomBottom" rows="3" placeholder="호칭 고정, 내 대사 대필 금지 등 꼭 지킬 규칙을 적어 두세요.">${esc(
                       room.bottomForce || ''
                     )}</textarea>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>모든 방 공통 노트</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">맨 앞 문구 넣기</div>
                       <div class="sw-sub">AI에게 보내는 지침의 가장 첫머리에 넣어요</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSwLead" ${state.prefs.bridgeLeadOn ? 'checked' : ''}>
                   </div>
                   ${
                     state.prefs.bridgeLeadOn
                       ? `<div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">맨 앞 문구</div>
                       <div class="sw-sub">직접 고칠 수 있어요 · 비우면 넣지 않아요</div>
                     </div>
                     <textarea class="sw-inp" id="rphInpLead" rows="3" placeholder="지침 맨 앞에 넣을 문구를 적어 주세요.">${esc(state.prefs.bridgeLead ?? window.DearestRphOriginals.lead)}</textarea>
                   </div>`
                       : ''
                   }
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">상단 기본 노트</div>
                       <div class="sw-sub">모든 대화방의 지침 위쪽에 항상 들어갑니다</div>
                     </div>
                     <textarea class="sw-inp" id="rphInpGlobalTopNote" rows="3" placeholder="모든 방에서 공통으로 지킬 원칙을 적어 두세요.">${esc(
                       state.prefs.bridgeTopNote || ''
                     )}</textarea>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">하단 강조 노트</div>
                       <div class="sw-sub">대화 맨 끝에 한 번 더 붙여 가장 강하게 반영돼요 (${(state.prefs.bridgeBottomForce || '').length.toLocaleString()}자)</div>
                     </div>
                     <textarea class="sw-inp" id="rphInpGlobalBottom" rows="3" placeholder="분량, 대사 · 지문 표기법, 내 대사 대신 쓰기 금지 등 꼭 지킬 규칙을 적어 두세요.">${esc(state.prefs.bridgeBottomForce || '')}</textarea>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">답변 첫머리 고정 (Prefill)</div>
                       <div class="sw-sub">답변을 정해 둔 글자로 시작하게 합니다 (비워 두면 사용 안 함)</div>
                     </div>
                     <input class="sw-inp" id="rphInpGlobalPrefill" value="${esc(
                       state.prefs.bridgePrefill || ''
                     )}" placeholder="예: * 또는 p.">
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>백업</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">노트 · 지침 백업</div>
                       <div class="sw-sub">적어 둔 추가 노트와 수정한 문체 지침을 파일로 저장하거나 불러와요</div>
                     </div>
                     <button type="button" class="sw-btn" id="rphBtnNotesExport">백업 저장</button>
                     <button type="button" class="sw-btn" id="rphBtnNotesImport">백업 복원</button>
                   </div>
                   ${sentPreviewRow('노트와 기억이 합쳐진 실제 지침을 확인해요')}
                 </div>`
              : bridgeSub === 'rewrite'
              ? `<div class="sw-sec-h"><span>매 턴 자동 다시 쓰기</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">답변 다시 쓰기</div>
                       <div class="sw-sub">${rwSet.auto ? '켜짐 · 답변을 받은 뒤 아래에서 고른 단계대로 문장·묘사를 새로 써요 · 요청을 한 번 더 보내므로 비용도 그만큼 더 들어요' : '꺼짐 · 평소엔 받은 답을 그대로 두고, 필요할 때만 말풍선 아래 [다시 쓰기]나 아래에서 새로 받아요'}</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSwRwAuto" ${rwSet.auto ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">다시 쓸 AI</div>
                       <div class="sw-sub">자동과 아래 [다시 쓰기]에 함께 쓰여요</div>
                     </div>
                     <select class="sw-inp" id="rphSelRwEngine" style="max-width:210px" aria-label="다시 쓸 AI">
                       <option value="" ${rwSet.engine ? '' : 'selected'}>채팅과 같은 모델</option>
                       ${L.listSelectableModels(state.prefs, state.secrets).map((m) => `<option value="${esc(m.value)}" ${m.value === rwSet.engine ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
                     </select>
                   </div>
                   ${sentPreviewRow('AI에게 실제로 전달되는 지난 대화와 지침을 확인해요')}
                 </div>
                 <div class="sw-sec-h"><span>방금 답변 다시 쓰기</span></div>
                 <div class="sw-grp">
                   ${
                     !canRewriteLast
                       ? `<div class="sw-row"><div class="sw-sub">아직 다시 쓸 AI 답변이 없습니다. 대화를 한 턴 이상 진행한 뒤 사용할 수 있습니다.</div></div>`
                       : `<div class="sw-row sw-stack">
                            <div class="sw-rm">
                              <div class="sw-t">강도 선택 (마지막 ${lastTurnIdx}턴 / 원래 답변은 이전 버전으로 자동 보존)</div>
                              <div class="sw-sub">${esc((RP.REWRITE_LEVELS.find((x) => x.level === rwPickLevel) || RP.REWRITE_LEVELS[2]).desc)}</div>
                              <button type="button" class="sw-btn quiet" id="rphBtnRwGuide" aria-expanded="${rwGuideOpen}">${rwGuideOpen ? '단계 설명 접기 ▴' : '1~5단계 비교 ▾'}</button>
                            </div>
                            <div class="rph-rw-grid5">
                              ${RP.REWRITE_LEVELS.map(
                                (lv) => `
                                <button type="button" class="rph-rw-lvbtn ${rwPickLevel === lv.level ? 'is-on' : ''}" data-rph-rwlv="${lv.level}">
                                  <strong>${lv.level}단계</strong>
                                  <span>${esc((lv.shortTitle || lv.name).replace(/^\d+\s*·\s*/, ''))}</span>
                                </button>`
                              ).join('')}
                            </div>
                            ${
                              rwGuideOpen
                                ? RP.REWRITE_LEVELS.map(
                                    (lv) => `<button type="button" class="sw-catbtn" data-rph-rwlv="${lv.level}" style="width:100%">
                                  <div class="sw-rm"><div class="sw-t">${esc(lv.shortTitle)} · ${esc(lv.badge)}</div><div class="sw-sub">${esc(lv.desc)}</div></div>
                                </button>`
                                  ).join('')
                                : ''
                            }
                            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">
                              ${(RP.REWRITE_HINT_CHIPS || [])
                                .map(
                                  ([k, lbl]) =>
                                    `<button type="button" class="rph-cap-chip" data-rph-rwhint="${esc(k)}">+ ${esc(lbl)}</button>`
                                )
                                .join('')}
                            </div>
                            <div style="display:flex;gap:6px;align-items:center">
                              <input type="text" class="sw-inp" id="rphInpRwDirInline" value="${esc(rwDirDraft)}" placeholder="교정 방향 지시 (선택 / Enter로 바로 실행)" style="flex:1">
                              ${rwDirDraft ? `<button type="button" class="sw-btn quiet" id="rphBtnClearRwDir" title="비우기">✕</button>` : ''}
                              <button type="button" class="sw-btn pri" id="rphBtnExecRwInline">다시 쓰기</button>
                            </div>
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:4px">
                              <button type="button" class="sw-btn" id="rphBtnManualWebRw">웹 복붙 / TXT로 다시 쓰기 (0원)</button>
                              <button type="button" class="sw-btn quiet" id="rphBtnOpenLastRewrite">모델 변경해서 다시 쓰기 ›</button>
                            </div>
                          </div>`
                   }
                 </div>
                 <div class="sw-grp" style="margin-top:12px">
                   <button type="button" class="sw-catbtn" id="rphBtnRwAdv" aria-expanded="${rwAdvOpen}" style="width:100%;padding-left:14px;padding-right:14px">
                     <div class="sw-rm">
                       <div class="sw-t">세부 설정 · 참고 자료</div>
                       <div class="sw-sub">${rwSet.maxTokens ? `최대 ${rwSet.maxTokens.toLocaleString()}토큰` : '길이는 채팅과 같게'} · ${rwSet.contextTurns ? `최근 ${rwSet.contextTurns}개 대화` : '지난 대화는 채팅과 같게'} · ${rwSet.includeMemory ? '장기 기억 포함' : '장기 기억 제외'}</div>
                     </div>
                     <span class="sw-chev ${rwAdvOpen ? 'open' : ''}">›</span>
                   </button>
                   ${
                     rwAdvOpen
                       ? `<div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">읽을 지난 대화</div><div class="sw-sub">함께 보낼 최근 대화 개수 · 비우면 채팅과 같아요</div></div>
                     <input type="number" class="sw-inp" data-rph-rwset="contextTurns" value="${rwSet.contextTurns || ''}" min="10" max="300" step="10" placeholder="채팅과 같게" style="width:110px" aria-label="읽을 지난 대화 수">
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">보관 중인 장기 기억 함께 보내기</div><div class="sw-sub">이 방의 상황 · 사건 기록 · 인물 · 관계 · 자료집을 함께 전달해요</div></div>
                     <input type="checkbox" class="sw-sw" data-rph-rwset="includeMemory" ${rwSet.includeMemory ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">작품 소개 · 내 프로필 보내기</div><div class="sw-sub">작품 설정과 내 대화 프로필을 함께 전달해요</div></div>
                     <input type="checkbox" class="sw-sw" data-rph-rwset="includeStory" ${rwSet.includeStory ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">답변 최대 길이</div><div class="sw-sub">한 번에 받을 최대 토큰 · 비우면 채팅과 같아요</div></div>
                     <input type="number" class="sw-inp" data-rph-rwset="maxTokens" value="${rwSet.maxTokens || ''}" min="512" max="16384" step="256" placeholder="채팅과 같게" style="width:110px" aria-label="답변 최대 토큰">
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">창의성</div><div class="sw-sub">0.0 ~ 2.0 · 보통 0.8 ~ 0.95 · 비우면 채팅과 같아요</div></div>
                     <input type="number" class="sw-inp" data-rph-rwset="temperature" value="${rwSet.temperature ?? ''}" min="0" max="2" step="0.05" placeholder="채팅과 같게" style="width:110px">
                   </div>`
                       : ''
                   }
                 </div>`
              : `<div class="sw-sec-h"><span>이전 답변 버전 비교 및 복원</span></div>
                 <div class="sw-grp">
                   ${
                     !multiReplyTurns.length
                       ? `<div class="sw-row"><div class="sw-sub">여러 버전(다시 쓰기 / 재생성)이 저장된 턴이 아직 없습니다. 다시 쓰기를 실행하면 원래 답변과 새 답변을 여기서 바로 비교하고 되돌릴 수 있습니다.</div></div>`
                       : multiReplyTurns
                           .map(({ t, ti }) => {
                             const curIdx = Math.min((t.replies || []).length - 1, Math.max(0, Number(t.activeIdx) || 0));
                             return `
                               <div class="sw-row sw-stack">
                                 <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                                   <strong class="sw-t">${ti}턴 답변 (${t.replies.length}개 버전)</strong>
                                   <div class="rph-cap-chips">
                                     ${t.replies
                                       .map(
                                         (rep, ri) =>
                                           `<button type="button" class="rph-cap-chip ${ri === curIdx ? 'is-on' : ''}" data-rph-pick-ver="${ti}:${ri}">버전 ${
                                             ri + 1
                                           }${ri === curIdx ? ' ✓' : ''}</button>`
                                       )
                                       .join('')}
                                     <button type="button" class="rph-cap-chip" data-rph-verdiff="${ti}">바뀐 곳 비교</button>
                                   </div>
                                 </div>
                                 <pre class="sw-pre" style="max-height:150px">${esc((t.replies[curIdx]?.content || '').slice(0, 700))}${
                               (t.replies[curIdx]?.content || '').length > 700 ? '…' : ''
                             }</pre>
                               </div>`;
                           })
                           .join('')
                   }
                 </div>`
          }`;
      }

      // 7) 내 글 보내기 (원본 vWrite 1:1 — 활성 지침 상태바 + 초안 보관/다듬기/OOC 추출 + 상용구 검색)
      else if (curTab === 'write') {
        let savedDraftTxt = ($('chatInput')?.value || '').trim();
        if (!savedDraftTxt) {
          try {
            savedDraftTxt = (localStorage.getItem(`dearest_draft_${room.id}`) || '').trim();
          } catch (_) {}
        }
        const SH = window.DearestRphSheets;
        const allSnips = SH.snippets(state.prefs);
        const cats = ['전체', ...new Set(allSnips.map((c) => c.cat || '기타'))];
        if (!cats.includes(oocFilterCat)) oocFilterCat = '전체';
        const shownSnips = SH.filterSnippets(allSnips, oocFilterCat, oocSearchQ);
        const hideOoc = state.prefs.rphHideOoc !== false;
        const tuneOn = window.DearestRphGuides.tuningOn(state.prefs);

        bodyHtml = `
          <div class="sw-sec-h"><span>매 턴 자동 전송되는 전체 전개 · 문체 지침</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">전체 전개 · 문체 · 숫자 지침 자동 전송</div>
                <div class="sw-sub">${
                  tuneOn
                    ? '켜짐 · 대화마다 전체 전개·문체·숫자·악감정 지침이 자동으로 함께 전송돼요'
                    : '꺼짐 · 지금은 전체 전개·문체 지침 자동 전송이 꺼져 있어요 ([문체 다듬기]에서 켤 수 있어요)'
                }</div>
              </div>
              <span class="sw-state ${tuneOn ? 'ok' : ''}"><i></i>${tuneOn ? '자동 전송 중' : '꺼짐'}</span>
              <button type="button" class="sw-btn" data-rph-jump="bridge" data-rph-jumpsub="tuning">문체 다듬기…</button>
            </div>
          </div>

          <div class="sw-sec-h"><span>쓰던 글 자동 보관</span><span class="sw-sub">쓰는 동안 이 브라우저에 자동 보관</span></div>
          <div class="sw-grp">
            ${
              savedDraftTxt
                ? `<div class="sw-row sw-stack">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                      <div class="sw-rm">
                        <div class="sw-t">자동 보관된 초안 (${savedDraftTxt.length.toLocaleString()}자)</div>
                        <div class="sw-sub">새로고침하거나 창이 닫혀도 작성 중이던 대사를 복원할 수 있습니다</div>
                      </div>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="sw-btn pri" id="rphDraftRestore">입력창에 복원</button>
                        <button type="button" class="sw-btn" id="rphDraftCopy">복사</button>
                        <button type="button" class="sw-btn danger" id="rphDraftClear">비우기</button>
                      </div>
                    </div>
                    <pre class="sw-pre" style="max-height:110px">${esc(savedDraftTxt.slice(0, 600))}${
                    savedDraftTxt.length > 600 ? '…' : ''
                  }</pre>
                  </div>`
                : `<div class="sw-row">
                    <div class="sw-rm">
                      <div class="sw-t">아직 보관된 글이 없습니다</div>
                      <div class="sw-sub">채팅 입력창에 글을 쓰기 시작하면 브라우저에 자동 보관됩니다</div>
                    </div>
                  </div>`
            }
          </div>

          <div class="sw-sec-h" style="flex-wrap:wrap;gap:8px">
            <span>이번 턴에만 덧붙이는 문구 (상용구)</span>
            <span style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="sw-btn" id="rphWritePolishInTalk">입력창 글 다듬기</button>
              <button type="button" class="sw-btn" id="rphWriteExtractOoc">입력창 OOC 숨기기</button>
              <button type="button" class="sw-btn" id="rphSnipNew">새 상용구</button>
            </span>
          </div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">말풍선에 안 보이게 넣기</div>
                <div class="sw-sub">아래 상용구를 [입력창에 붙이기] 했을 때 내 말풍선에는 안 보이고 AI만 읽게 붙여요</div>
              </div>
              <input type="checkbox" class="sw-sw" data-rph-oocopt="rphHideOoc" aria-label="말풍선에 안 보이게 넣기" ${hideOoc ? 'checked' : ''}>
            </div>
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">직접 쓴 (OOC: …) 줄도 자동으로 숨기기</div>
                <div class="sw-sub">입력창에 (OOC: …)라고 직접 쓴 줄도 보낼 때 말풍선에서 안 보이게 바꿔요</div>
              </div>
              <input type="checkbox" class="sw-sw" data-rph-oocopt="rphAutoHideSend" aria-label="직접 쓴 OOC 줄도 자동으로 숨기기" ${state.prefs.rphAutoHideSend !== false ? 'checked' : ''}>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:10px 0">
            <div class="rph-cap-chips">
              ${cats
                .map((ct) => `<button type="button" class="rph-cap-chip ${oocFilterCat === ct ? 'is-on' : ''}" data-ooc-cat="${esc(ct)}">${esc(ct)}</button>`)
                .join('')}
            </div>
            <input type="search" class="sw-inp" id="rphInpOocSearch" value="${esc(oocSearchQ)}" placeholder="상용구 제목 · 내용 찾기" style="flex:1;min-width:150px">
          </div>
          <div class="sw-grp">
            ${
              shownSnips
                .map((sn) => {
                  const text = SH.snippetPreview(sn);
                  return `
              <div class="sw-row sw-stack">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <div class="sw-rm">
                    <div class="sw-t">${esc(sn.title)}</div>
                    <div class="sw-sub">${esc(sn.cat || '기타')}${hideOoc && sn.body.startsWith('[//]:') ? ' · 말풍선 숨김' : ''} · ${esc(text.slice(0, 90))}${text.length > 90 ? '…' : ''}</div>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap">
                    <button type="button" class="sw-btn pri" data-snip-use="${esc(sn.id)}">입력창에 붙이기</button>
                    <button type="button" class="sw-btn" data-snip-copy="${esc(sn.id)}">복사</button>
                    <button type="button" class="sw-btn" data-snip-edit="${esc(sn.id)}">편집</button>
                    <button type="button" class="sw-btn" data-snip-every="${esc(sn.id)}">매 턴 고정</button>
                  </div>
                </div>
              </div>`;
                })
                .join('') ||
              `<div class="sw-row"><div class="sw-rm"><div class="sw-t">${allSnips.length ? '검색어와 일치하는 상용구가 없어요' : '등록된 상용구가 없어요'}</div><div class="sw-sub">${allSnips.length ? '다른 검색어로 찾거나 필터를 비워 보세요' : '자주 덧붙이는 OOC 지시나 문구를 저장해 두면 한 번에 붙일 수 있어요'}</div></div></div>`
            }
          </div>

          <div class="sw-sec-h"><span>다음 메시지에만 몰래 보낼 지시</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div class="sw-sub">말풍선에는 보이지 않고, 다음 메시지를 보낼 때 AI만 읽은 뒤 자동으로 비워집니다.</div>
              <textarea class="sw-inp" id="rphInpPendingOoc" rows="3" placeholder="예: 사건을 급하게 넘기지 말고 방금 내 말에 당황해 시선을 피하는 반응과 대사 위주로 이어 주세요.">${esc(
                room.pendingOoc || ''
              )}</textarea>
              ${
                room.pendingOoc?.trim()
                  ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="sw-btn danger" id="rphBtnClearPendingOoc">비우기</button></div>`
                  : ''
              }
            </div>
          </div>`;
      }

      // 8) RP 상담 (원본 v3.1.12 vTalk 전체 높이 Flex 레이아웃 1:1 복원)
      else if (curTab === 'talk') {
        const draftNow = ($('chatInput')?.value || '').trim();
        const coachEng = state.prefs.rpCoachEngine || state.prefs.rpSummarizerModel || 'auto_cheap';
        const memoTrim = (room.coachCharacterMemo || '').trim();
        const memoPreview = memoTrim
          ? memoTrim.replace(/\s+/g, ' ').slice(0, 56) + (memoTrim.length > 56 ? '…' : '')
          : persona.profile
          ? `프로필 연동됨 (${persona.profile.replace(/\s+/g, ' ').slice(0, 38)}…)`
          : '말투나 연기 메모를 적어 두면 상담에 반영됩니다';
        const hasMsgs = (room.rpCoachMsgs || []).length > 0;

        const renderCoachMsgHtml = (m, mIdx) => {
          if (m.role === 'me') {
            return `
              <div class="sk-msg me">
                <div class="sk-bubble-me">${esc(m.text)}</div>
              </div>`;
          }
          const blocks = RP.parseCoachBlocks(m.text || '');
          const inner = blocks
            .map((blk, bIdx) => {
              if (blk.kind === 'text') {
                return `<div class="sk-p">${esc(blk.text)}</div>`;
              }
              const code = `${mIdx}:${bIdx}`;
              const appliedLabel = talkAppliedMap.get(code) || '';
              const badgeMap = {
                line: '추천 대사 / 그대로 보낼 글',
                ooc: '지시문 / RP AI에게',
                voice: '말투 메모 / 내 캐릭터',
              };
              const btnHtml =
                blk.kind === 'line'
                  ? `<button type="button" class="sw-btn pri" data-coach-insert="${code}">입력창에 넣기</button>
                     ${
                       talkPrevDraft !== null && appliedLabel
                         ? `<button type="button" class="sw-btn" data-coach-undo-draft="${code}">되돌리기</button>`
                         : ''
                     }
                     <button type="button" class="sw-btn" data-coach-copy="${code}">복사</button>`
                  : blk.kind === 'ooc'
                  ? `<button type="button" class="sw-btn pri" data-coach-ooc="${code}">이번 턴 숨김 적용</button>
                     <button type="button" class="sw-btn" data-coach-ooc-paste="${code}">입력창에 붙이기</button>
                     <button type="button" class="sw-btn" data-coach-ooc-every="${code}">매 턴 보내기</button>
                     <button type="button" class="sw-btn" data-coach-copy="${code}">복사</button>`
                  : `<button type="button" class="sw-btn pri" data-coach-voice="${code}">내 캐릭터에 저장</button>
                     <button type="button" class="sw-btn" data-coach-copy="${code}">복사</button>`;
              return `
                <div class="sk-blk">
                  <div class="sk-blk-head">
                    <span style="font-size:11px;font-weight:700;color:var(--accent)">${badgeMap[blk.kind] || '제안'}</span>
                    ${appliedLabel ? `<span class="tag accent" style="font-size:10.5px;padding:1px 7px">✓ ${esc(appliedLabel)}</span>` : ''}
                  </div>
                  <div class="sk-blk-body">${esc(blk.text)}</div>
                  <div class="sk-blk-acts">${btnHtml}</div>
                </div>`;
            })
            .join('');
          return `
            <div class="sk-msg coach">
              ${m.via ? `<div class="sk-via">${esc(m.via)}</div>` : ''}
              <div class="sk-bubble-coach">${inner || `<div class="sk-p">${esc(m.text || '')}</div>`}</div>
            </div>`;
        };

        const quickCards = [
          ['next', '대사 추천', '분위기가 다른 내 캐릭터의 다음 대사 2~3가지'],
          ['polish', `쓰던 글 다듬기${draftNow ? ' (초안 있음)' : ''}`, '채팅 입력창에 쓰던 대사를 내 말투로 윤문'],
          ['psych', '상대 심리', '지금 장면에서 상대의 속내·관계·숨긴 의도 분석'],
          ['steer', '전개 / 지시문', '흥미로운 다음 전개 방향과 OOC 지시문 제안'],
        ];

        bodyHtml = `
          <div class="wt">
            <div class="sk-me">
              <div class="sk-me-head">
                <div class="sk-me-sum">
                  <strong>내 캐릭터 (${esc(persona.name || '유저')})</strong>
                  <span>${esc(memoPreview)}</span>
                </div>
                <div style="display:flex;gap:5px;flex:none">
                  ${
                    talkMeOpen
                      ? `<button type="button" class="sw-btn" id="rphTalkAiVoiceGen">AI 말투 정리</button>`
                      : ''
                  }
                  <button type="button" class="sw-btn quiet" id="rphTalkToggleMe">${
          talkMeOpen ? '접기 ▴' : memoTrim ? '편집' : '적기'
        }</button>
                </div>
              </div>
              ${
                talkMeOpen
                  ? `<div class="sk-me-body">
                      <textarea class="sw-inp" id="rphInpCoachMemo" rows="3" placeholder="내 캐릭터의 성격, 상대에 대한 호칭·높임말, 자주 쓰는 표현이나 피할 말투를 적어 두면 상담할 때마다 반영됩니다.">${esc(
                        room.coachCharacterMemo || ''
                      )}</textarea>
                      <div class="sw-sub">입력하는 즉시 이 대화방에 자동 저장됩니다. [AI 말투 정리]를 누르면 최근 내 대사를 분석해 요약해 줍니다.</div>
                    </div>`
                  : ''
              }
            </div>

            <div class="sk-list" id="rphCoachStream">
              ${
                !hasMsgs && !talkManualPkg
                  ? `<div class="sk-empty">
                      <div class="sk-empty-title">막힌 장면이나 다음 대사를 함께 고민해 드려요</div>
                      <div class="sk-empty-sub">현재 작품 설정, 장기기억, 인물 관계, 복선, 최근 대화${
                        draftNow ? ', 입력창에 쓰던 초안' : ''
                      }을 함께 읽고 바로 쓸 수 있는 대사와 지시문 카드로 답합니다.</div>
                      <div class="sk-qgrid">
                        ${quickCards
                          .map(
                            ([qk, qt, qd]) => `
                          <button type="button" class="sk-qcard" data-coach-quick="${qk}">
                            <strong>${esc(qt)}</strong>
                            <span>${esc(qd)}</span>
                          </button>`
                          )
                          .join('')}
                      </div>
                      <button type="button" class="sw-btn" id="rphTalkOpenWebHero" style="height:32px;padding:0 14px">전체 맥락 들고 새 웹 창에서 대화 ↗</button>
                    </div>`
                  : (room.rpCoachMsgs || []).map((m, i) => renderCoachMsgHtml(m, i)).join('')
              }

              ${
                talkManualPkg
                  ? `<div class="sk-manual">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                        <strong style="font-size:13px">웹 AI 직접 복붙 상담 (0원 / ${talkManualPkg.prompt.length.toLocaleString()}자)</strong>
                        <button type="button" class="sw-btn quiet" id="rphTalkCloseManual">닫기 ✕</button>
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                        <button type="button" class="sw-btn pri" id="rphTalkManualCopy">프롬프트 복사</button>
                        <button type="button" class="sw-btn" id="rphTalkManualTxt">TXT 저장</button>
                        <a href="https://chatgpt.com/" target="_blank" rel="noopener" class="sw-btn">ChatGPT ↗</a>
                        <a href="https://gemini.google.com/app" target="_blank" rel="noopener" class="sw-btn">Gemini ↗</a>
                        <a href="https://claude.ai/new" target="_blank" rel="noopener" class="sw-btn">Claude ↗</a>
                      </div>
                      <textarea class="sw-inp" id="rphTalkManualReplyInp" rows="4" placeholder="웹 AI의 답변([대사] / [지시문] / [말투] 포함)을 그대로 붙여넣으면 버튼 카드로 변환됩니다."></textarea>
                      <div style="display:flex;justify-content:flex-end">
                        <button type="button" class="sw-btn pri" id="rphTalkManualApply">답변 적용하기</button>
                      </div>
                    </div>`
                  : ''
              }
            </div>

            <div class="sk-compose">
              ${
                talkQuickOpen || (hasMsgs && talkQuickOpen)
                  ? `<div class="sk-chips">
                      <button type="button" class="rph-cap-chip" data-coach-quick="next">대사 추천</button>
                      <button type="button" class="rph-cap-chip" data-coach-quick="polish">쓰던 글 다듬기</button>
                      <button type="button" class="rph-cap-chip" data-coach-quick="psych">상대 심리</button>
                      <button type="button" class="rph-cap-chip" data-coach-quick="steer">전개 / 지시문</button>
                      <button type="button" class="rph-cap-chip" data-coach-quick="voice">내 말투 잡기</button>
                    </div>`
                  : ''
              }
              <div class="sk-bar">
                <select class="sk-eng-sel" id="rphSelCoachEngine" title="상담 엔진 선택">
                  <option value="auto_cheap" ${coachEng === 'auto_cheap' ? 'selected' : ''}>API (보조 모델 자동 / ~1원)</option>
                  <option value="same" ${coachEng === 'same' ? 'selected' : ''}>현재 대화 모델과 동일</option>
                  <option value="colab_zero" ${coachEng === 'colab_zero' ? 'selected' : ''}>구글 코랩 0원 서버</option>
                  <option value="chatgpt_web" ${coachEng === 'chatgpt_web' ? 'selected' : ''}>ChatGPT 웹 창 (0원)</option>
                  <option value="gemini_web" ${coachEng === 'gemini_web' ? 'selected' : ''}>Gemini 웹 창 (0원)</option>
                  <option value="claude_web" ${coachEng === 'claude_web' ? 'selected' : ''}>Claude 웹 창 (0원)</option>
                  <option value="manual_copy" ${coachEng === 'manual_copy' ? 'selected' : ''}>직접 복붙 / TXT (0원)</option>
                </select>
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                  <button type="button" class="sw-btn quiet" id="rphTalkToggleQuick">빠른 질문 ${talkQuickOpen ? '▾' : '▴'}</button>
                  <button type="button" class="sw-btn quiet" id="rphTalkOpenWebBar">웹 대화 ↗</button>
                  ${hasMsgs ? `<button type="button" class="sw-btn danger" id="rphBtnClearCoach">새 대화</button>` : ''}
                </div>
              </div>
              <div class="sk-in-row">
                <textarea class="sk-ta" id="rphInpCoachQ" rows="1" placeholder="지금 장면에서 궁금한 점이나 원하는 대사 톤을 물어보세요 (Enter 전송 / Shift+Enter 줄바꿈)"></textarea>
                ${
                  coachBusyAbort
                    ? `<button type="button" class="sw-btn danger" id="rphBtnAbortCoach" style="height:36px;padding:0 13px">중단</button>`
                    : `<button type="button" class="sw-btn pri" id="rphBtnSendCoach" style="height:36px;padding:0 15px">${
                        coachEng === 'manual_copy' ? '복사 / 열기' : '보내기'
                      }</button>`
                }
              </div>
            </div>
          </div>`;
      }

      // 9) 자료 관리 (원본 vTools 1:1 — 백업 / 항목별 선택 복사 / 분기 시 자동 복사 / 구간 분할 전체 재정리)
      else if (curTab === 'tools') {
        const otherRoomsWithMem = state.rooms.filter(
          (r) =>
            r.id !== room.id &&
            ((r.rpMemory?.summaryCards || []).length ||
              (r.rpMemory?.currentSituation || '').trim() ||
              (r.rpMemory?.eventLog || '').trim() ||
              (r.rpMemory?.relations || []).length ||
              (r.lorebook || []).length)
        );
        bodyHtml = `
          <div class="sw-sec-h"><span>파일 백업 및 호환</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">크랙 RP 도우미 백업 저장 / 복원 (.json)</div>
                <div class="sw-sub">크랙 RP 도우미의 <code>.json</code> 백업과 자료집 팩을 그대로 읽고, 같은 형식으로 저장합니다</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="sw-btn pri" id="rphBtnExportJson">백업 저장 (.json)</button>
                <button type="button" class="sw-btn" id="rphBtnImportJson">백업 복원</button>
                <button type="button" class="sw-btn" id="rphBtnExportTxt">읽기용 TXT</button>
                <input type="file" id="rphInpImportFile" accept=".json,application/json" hidden>
              </div>
            </div>
          </div>

          <div class="sw-sec-h"><span>다른 방 기억 선택 복사 / 분기 설정</span></div>
          <div class="sw-grp">
            <div class="sw-row sw-stack">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <div class="sw-rm">
                  <div class="sw-t">다른 대화방에서 원하는 항목만 선택 복사</div>
                  <div class="sw-sub">원본 방은 그대로 두고 선택한 영역만 현재 방으로 가져옵니다</div>
                </div>
                ${
                  otherRoomsWithMem.length
                    ? `<div style="display:flex;gap:6px;align-items:center">
                        <select class="sw-inp" id="rphSelCopyRoom" style="width:190px;height:27px;padding:2px 8px">
                          ${otherRoomsWithMem
                            .map((rm) => {
                              const st = state.stories.find((s) => s.id === rm.storyId);
                              const nm = getCleanRoomTitleInfo(rm, st).title;
                              return `<option value="${esc(rm.id)}">${esc(nm)}</option>`;
                            })
                            .join('')}
                        </select>
                        <button type="button" class="sw-btn pri" id="rphBtnCopyFromRoom">선택 항목 복사</button>
                      </div>`
                    : `<span class="sw-sub">기억이 저장된 다른 방이 아직 없습니다</span>`
                }
              </div>
              ${
                otherRoomsWithMem.length
                  ? `<div style="display:flex;gap:12px;flex-wrap:wrap;padding-top:4px">
                      ${[
                        ['sit', '현재 상황 / 연표'],
                        ['cards', '사건 일지 / 장기기억 카드'],
                        ['threads', '복선 / 약속'],
                        ['rels', '인물 / 관계 / 호칭'],
                        ['lore', '자료집'],
                        ['notes', '방 노트 / 진행 규칙'],
                      ]
                        .map(
                          ([ck, clbl]) =>
                            `<label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer">
                              <input type="checkbox" data-copy-sec="${ck}" ${copySecFlags[ck] ? 'checked' : ''}>
                              <span>${esc(clbl)}</span>
                            </label>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">대화를 분기할 때 기억과 자료집 자동 복사</div>
                <div class="sw-sub">특정 턴에서 새 분기 대화방을 열 때 그 시점까지의 기억을 독립 사본으로 자동 복제합니다</div>
              </div>
              <input type="checkbox" class="sw-sw" id="rphSwCopyOnBranch" ${
                state.prefs.rpCopyMemoryOnBranch !== false ? 'checked' : ''
              }>
            </div>
          </div>

          <div class="sw-sec-h"><span>처음부터 다시 정리 / 초기화</span></div>
          <div class="sw-grp">
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">지난 대화 처음부터 다시 정리 (구간 자동 분할)</div>
                <div class="sw-sub">수백 턴 장편 대화도 20턴씩 구간을 나누어 누락 없이 처음부터 다시 정리합니다 (고정 기억 보존)</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <select class="sw-inp" id="rphSelRebuildScope" aria-label="다시 정리할 영역" style="width:auto">
                  ${REBUILD_SCOPES.map(([k, l]) => `<option value="${k}" ${rebuildScope === k ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
                <button type="button" class="sw-btn" data-rph-guides="external">지침</button>
                <button type="button" class="sw-btn" id="rphBtnManualFullRebuild">직접 복붙 정리 (0원)</button>
                <button type="button" class="sw-btn pri" id="rphBtnRebuildAll" ${rebuildScope === 'relations' ? 'hidden' : ''}>다시 정리</button>
              </div>
            </div>
            <div class="sw-row">
              <div class="sw-rm">
                <div class="sw-t">현재 방 기억 초기화</div>
                <div class="sw-sub">채팅 대화 내역은 그대로 두고 이 방에 저장된 RP 도우미 기억과 자료집만 비웁니다</div>
              </div>
              <button type="button" class="sw-btn danger" id="rphBtnResetRoomMem">이 방 기억 비우기</button>
            </div>
          </div>`;
      }

      // 10) 설정 (원본 vSettings + 12대 요약 작동 현황 투명 공개 + 2/4/5/10/15/20/직접 설정 주기 및 원문 유지 턴 복원)
      else if (curTab === 'settings') {
        const curAuxPref = state.prefs.rpSummarizerModel || 'auto_cheap';
        const connectedApiModels = (L.listSelectableModels(state.prefs, state.secrets) || []).filter((m) => m.hasKey);
        const colabReady = Boolean(L.getColabPipelineUrl?.(state.prefs));
        const webBridgeReady = RP.isWebBridgeAvailable();
        const enPackCount = Object.keys(mem.enPackMap || {}).length;
        const sumRt = RP.describeSummarizerRuntime({
          prefs: state.prefs,
          secrets: state.secrets,
          room,
          story,
          persona,
        });
        const autoPlanOnly = RP.resolveSummarizerPlan(state.prefs, state.secrets, room?.id || '', {
          channelOverride: 'auto_cheap',
        });
        const autoOptionModelHint = autoPlanOnly?.modelLabel ? ` · ${autoPlanOnly.modelLabel}` : '';
        const autoMasterOn = state.prefs.rpAutoEnabled !== false;
        const unifiedCfg = RP.resolveUnifiedAutoRules ? RP.resolveUnifiedAutoRules(state.prefs, room) : { memoryEvery: 4, observeEvery: 2, memoryEnabled: true, observeEnabled: true, isWebOrManual: false };
        const cycleVal = unifiedCfg.memoryEvery;
        const obsCycleVal = unifiedCfg.observeEvery;
        const memAutoOn = state.prefs.rpAutoMemoryEnabled !== false;
        const obsAutoOn = state.prefs.rpAutoObserveEnabled !== false;
        const rawTurnsVal = Math.max(1, Number(state.prefs.recentRawTurns) || 6);
        const QUICK_CYCLES = [2, 4, 5, 10, 15, 20];
        const QUICK_RAW_TURNS = [2, 4, 6, 8, 10];
        const isCustomCycle = !QUICK_CYCLES.includes(cycleVal);
        const isCustomObsCycle = !QUICK_CYCLES.includes(obsCycleVal);
        const isCustomRaw = !QUICK_RAW_TURNS.includes(rawTurnsVal);
        const errLogsList = RP.getRpErrorLogs ? RP.getRpErrorLogs() : [];

        const sumSourceDesc =
          sumSrc === 'api'
            ? '연결된 API의 지정 보조 모델로 정한 턴마다 자동 정리합니다 (실제 분량·모델 단가 기준 산출)'
            : sumSrc === 'web'
            ? '내 계정으로 로그인해 둔 웹 AI 창(유저스크립트) 또는 구글 코랩 노트북에 맡깁니다 (유료 API 호출 0회)'
            : '유료 API 호출 없이 요약 요청문(.txt)을 받아 원하는 웹 AI에 붙여넣고 답을 반영하는 수동 방식입니다';

        const statusBadgeCls =
          sumRt.statusKey === 'blocked' || sumRt.statusKey === 'error'
            ? 'color:var(--cs-danger)'
            : sumRt.statusKey === 'running'
            ? 'color:var(--cs-accent)'
            : '';

        bodyHtml = `
          ${renderSubTabs(
            [
              ['link', '연결'],
              ['auto', '자동 정리'],
              ['send', '보내는 기억'],
              ['memo', 'RP 보조'],
              ['adv', '고급'],
            ],
            setSub,
            'rph-setsub'
          )}
          ${
            setSub === 'link'
              ? `<div class="sw-sec-h"><span>요약 맡길 AI</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">요약을 맡길 곳</div>
                       <div class="sw-sub">${esc(sumSourceDesc)}</div>
                     </div>
                     <select class="sw-inp" id="rphSetSumSource">
                       <option value="api" ${sumSrc === 'api' ? 'selected' : ''}>OpenRouter / 연결 API (권장)</option>
                       <option value="web" ${sumSrc === 'web' ? 'selected' : ''}>로그인한 웹 창 / 코랩 (0원)</option>
                       <option value="manual" ${sumSrc === 'manual' ? 'selected' : ''}>직접 복사 / 붙여넣기 (0원)</option>
                     </select>
                   </div>

                   ${
                     sumSrc === 'api'
                       ? `<div class="sw-row">
                            <div class="sw-rm">
                              <div class="sw-t">연결 / 보조 모델</div>
                              <div class="sw-sub">${
                                hasAnyLlmKey()
                                  ? `호출 예정: ${esc(sumRt.plannedModelLabel)}${
                                      sumRt.plannedModelId ? ` (${esc(sumRt.plannedModelId)})` : ''
                                    }`
                                  : '등록된 API 키가 없습니다. [API 설정…]에서 키를 등록해 주세요'
                              }</div>
                            </div>
                            <div class="sw-ctrl-inline">
                              <select class="sw-inp" id="rphSetApiAuxModel">
                                <option value="auto_cheap" ${curAuxPref === 'auto_cheap' ? 'selected' : ''}>저비용 보조 모델 자동 선택${esc(
                                  autoOptionModelHint
                                )}</option>
                                <option value="same" ${curAuxPref === 'same' ? 'selected' : ''}>현재 대화 모델과 동일</option>
                                ${connectedApiModels
                                  .map(
                                    (m) =>
                                      `<option value="${esc(m.value)}" ${curAuxPref === m.value ? 'selected' : ''}>${esc(
                                        m.shortName
                                      )} (${esc(m.costEst?.shortBadge || '단가 확인')})</option>`
                                  )
                                  .join('')}
                              </select>
                              <button type="button" class="sw-btn" id="rphBtnGoMainAiSettings">API 설정…</button>
                            </div>
                          </div>`
                       : sumSrc === 'web'
                       ? `<div class="sw-row">
                            <div class="sw-rm">
                              <div class="sw-t">웹 / 코랩 연결</div>
                              <div class="sw-sub">${
                                curAuxPref === 'colab_zero'
                                  ? `구글 코랩 노트북 서버 (${colabReady ? '연결됨' : '미연결, 유료 API로 임의 전환하지 않음'})`
                                  : `브라우저 로그인 + 브릿지 유저스크립트 (${
                                      webBridgeReady ? '브릿지 감지됨' : '미감지, 유료 API로 임의 전환하지 않음'
                                    })`
                              }</div>
                            </div>
                            <select class="sw-inp" id="rphSetWebSite">
                              <option value="chatgpt_web" ${curAuxPref === 'chatgpt_web' ? 'selected' : ''}>ChatGPT 웹 창</option>
                              <option value="claude_web" ${curAuxPref === 'claude_web' ? 'selected' : ''}>Claude 웹 창</option>
                              <option value="gemini_web" ${curAuxPref === 'gemini_web' ? 'selected' : ''}>Gemini 웹 창</option>
                              <option value="colab_zero" ${curAuxPref === 'colab_zero' ? 'selected' : ''}>구글 코랩 노트북</option>
                            </select>
                          </div>`
                       : `<div class="sw-row">
                            <div class="sw-rm">
                              <div class="sw-t">직접 복사 / 붙여넣기 안내</div>
                              <div class="sw-sub">[지금 정리]를 누르면 요약 요청문을 복사하거나 .txt로 받아 원하는 웹 AI에 붙여넣습니다 (유료 API 호출 없음).</div>
                            </div>
                            <button type="button" class="sw-btn" id="rphSetOpenManualNow">요청문 창 열기</button>
                          </div>`
                   }

                   ${
                     !sumRt.callable
                       ? `<div class="sw-row" style="background:rgba(204,88,124,0.10)">
                            <div class="sw-rm">
                              <div class="sw-t" style="color:var(--cs-danger)">현재 선택한 요약 모델을 호출할 수 없습니다</div>
                              <div class="sw-sub">${esc(
                                sumRt.unavailableReason || 'API 키 또는 브릿지 연결 상태를 확인해 주세요. 고가 모델이나 유료 API로 몰래 전환하지 않습니다.'
                              )}</div>
                            </div>
                          </div>`
                       : ''
                   }

                   <div class="sw-row sw-stack rph-sum-runtime-box">
                     <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                       <strong style="font-size:12.5px">장기기억 요약 작동 현황</strong>
                       <span class="sw-val" style="font-weight:700;${statusBadgeCls}">${esc(sumRt.statusLabel)}</span>
                     </div>
                     <div class="rph-sum-rt-grid">
                       <div class="rph-sum-rt-item">
                         <span>현재 요약 방식</span>
                         <strong>${esc(sumRt.modeLabel)}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>실제 호출 예정 모델</span>
                         <strong>${esc(sumRt.plannedModelLabel)}${
                           sumRt.plannedModelId ? ` (${esc(sumRt.plannedModelId)})` : ''
                         }</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>제공자 및 연결 경로</span>
                         <strong>${esc(sumRt.providerLabel)} · ${esc(sumRt.routeLabel)}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>최근 요약에 사용된 모델</span>
                         <strong>${esc(sumRt.lastUsedModelLabel)}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>선택 / 자동 선택 이유</span>
                         <strong>${esc(sumRt.autoReason || '사용자 지정 설정 적용')}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>대체 모델 사용 여부</span>
                         <strong>${esc(sumRt.fallbackText)}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>요약 대상 및 범위</span>
                         <strong>${esc(sumRt.targetScopeText)}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>마지막 요약 시점 · 정리된 턴</span>
                         <strong>${esc(sumRt.lastSummaryText)}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>다음 요약 예정 턴</span>
                         <strong>${esc(sumRt.nextSummaryText)}</strong>
                       </div>
                       <div class="rph-sum-rt-item">
                         <span>요약 1회 예상 비용 / 최근 실제 비용</span>
                         <strong>예상 ${esc(sumRt.estimatedOneRunCostText)} / 최근 ${esc(sumRt.lastActualCostText)}</strong>
                       </div>
                     </div>
                   </div>

                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">API 사용량 및 비용 내역</div>
                       <div class="sw-sub">대화 및 자동 요약 호출 횟수·캐시 적중률·절감액을 확인합니다</div>
                     </div>
                     <button type="button" class="sw-btn" id="rphBtnGoUsageLedger">내역 보기</button>
                   </div>
                   <div class="sw-row">
                      <div class="sw-rm">
                        <div class="sw-t">정리 지침</div>
                        <div class="sw-sub">요약을 맡길 때 함께 보내는 규칙 글입니다 (모든 방 공통)</div>
                      </div>
                      <button type="button" class="sw-btn" data-rph-guides="api">지침 고치기</button>
                    </div>
                 </div>`
              : setSub === 'auto'
              ? `<div class="sw-sec-h"><span>자동 정리 (기억 / 인물 주기 분리)</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">전체 자동 정리 마스터</div>
                       <div class="sw-sub">끄더라도 기억(${cycleVal}턴)·인물(${obsCycleVal}턴) 설정값은 초기화되지 않으며 다시 켜면 그대로 복원됩니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetGlobalAutoOn" ${autoMasterOn ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">기억 자동 정리 (현재 상황 · 사건 · 복선 · 카드)</div>
                       <div class="sw-sub">API 기본 4턴 · 끄면 기억은 자동으로 정리하지 않고 수동 [지금 정리]로만 갱신합니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetMemAutoOn" ${memAutoOn ? 'checked' : ''}>
                   </div>
                    ${areaChecks('memory', autoMasterOn && memAutoOn)}
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">기억 정리 주기</div>
                       <div class="sw-sub">프롤로그·미확정 턴을 제외한 확정 대화 턴 기준 (마지막 정리 ${Math.max(0, Number(mem.lastMemorySummarizedTurn ?? mem.lastSummarizedTurn) || 0)}턴)</div>
                     </div>
                     <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                       <div class="rph-stepper">
                         <button type="button" id="rphStepEveryMinus" aria-label="기억 주기 줄이기">−</button>
                         <strong>${cycleVal}</strong>
                         <button type="button" id="rphStepEveryPlus" aria-label="기억 주기 늘리기">+</button>
                       </div>
                       <input type="number" class="sw-inp" id="rphInpEveryDirect" min="2" max="100" value="${cycleVal}" style="width:62px;padding:4px 6px;text-align:center" aria-label="기억 정리 주기 직접 입력">
                       <span class="sw-sub">턴마다</span>
                     </div>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="rph-cap-chips" style="flex-wrap:wrap">
                       ${QUICK_CYCLES.map(
                         (n) =>
                           `<button type="button" class="rph-cap-chip ${cycleVal === n ? 'is-on' : ''}" data-rph-every-chip="${n}">${n}턴</button>`
                       ).join('')}
                       <button type="button" class="rph-cap-chip ${isCustomCycle ? 'is-on' : ''}" id="rphChipEveryCustom">직접 설정</button>
                     </div>
                   </div>

                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">인물 자동 정리 (관계 · 호칭 · 아는 사실 · 은폐)</div>
                       <div class="sw-sub">API 기본 2턴 · 확정 2턴에는 인물만, 확정 4턴에는 기억과 인물이 함께 정리됩니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetObsAutoOn" ${obsAutoOn ? 'checked' : ''}>
                   </div>
                    ${areaChecks('observe', autoMasterOn && obsAutoOn)}
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">인물 정리 주기</div>
                       <div class="sw-sub">등장인물 태도·호칭·인지 경계를 갱신하는 간격 (마지막 정리 ${Math.max(0, Number(mem.lastObserveSummarizedTurn ?? mem.lastSummarizedTurn) || 0)}턴)</div>
                     </div>
                     <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                       <div class="rph-stepper">
                         <button type="button" id="rphStepObsMinus" aria-label="인물 주기 줄이기">−</button>
                         <strong>${obsCycleVal}</strong>
                         <button type="button" id="rphStepObsPlus" aria-label="인물 주기 늘리기">+</button>
                       </div>
                       <input type="number" class="sw-inp" id="rphInpObsDirect" min="2" max="100" value="${obsCycleVal}" style="width:62px;padding:4px 6px;text-align:center" aria-label="인물 정리 주기 직접 입력">
                       <span class="sw-sub">턴마다</span>
                     </div>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="rph-cap-chips" style="flex-wrap:wrap">
                       ${QUICK_CYCLES.map(
                         (n) =>
                           `<button type="button" class="rph-cap-chip ${obsCycleVal === n ? 'is-on' : ''}" data-rph-obs-chip="${n}">${n}턴</button>`
                       ).join('')}
                       <button type="button" class="rph-cap-chip ${isCustomObsCycle ? 'is-on' : ''}" id="rphChipObsCustom">직접 설정</button>
                     </div>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>최근 대화 원문 유지 턴 수 (슬라이딩 윈도우)</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">원문 그대로 보내는 최근 턴 수</div>
                       <div class="sw-sub">장기기억과 별개로 AI에게 대사·서술 원문 그대로 전달하는 최신 턴 수입니다 (2턴 설정 = 직전 2턴 원문 유지 + 이전 대화는 장기기억으로 대체하여 입력 토큰 절감, 미요약 구간은 자동 보호)</div>
                     </div>
                     <div style="display:flex;align-items:center;gap:6px">
                       <div class="rph-stepper">
                         <button type="button" id="rphStepRawMinus" aria-label="원문 유지 턴 줄이기">−</button>
                         <strong>${rawTurnsVal}</strong>
                         <button type="button" id="rphStepRawPlus" aria-label="원문 유지 턴 늘리기">+</button>
                       </div>
                       <input type="number" class="sw-inp" id="rphInpRawDirect" min="1" max="30" value="${rawTurnsVal}" style="width:58px;padding:4px 6px;text-align:center" aria-label="원문 유지 턴 직접 입력">
                       <span class="sw-sub">턴</span>
                     </div>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="rph-cap-chips" style="flex-wrap:wrap">
                       ${QUICK_RAW_TURNS.map(
                         (n) =>
                           `<button type="button" class="rph-cap-chip ${rawTurnsVal === n ? 'is-on' : ''}" data-rph-raw-chip="${n}">${n}턴 유지</button>`
                       ).join('')}
                       <button type="button" class="rph-cap-chip ${isCustomRaw ? 'is-on' : ''}" id="rphChipRawCustom">직접 설정</button>
                     </div>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>요약 대상 범위 및 기준 위치</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">현재 요약 대상 범위</div>
                       <div class="sw-sub">${esc(sumRt.targetScopeText)} · 다시쓰기/재생성 시 턴이 중복 계산되지 않으며, 분기·수정·삭제 시 정합성이 자동 보정됩니다</div>
                     </div>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">이미 진행한 대화 건너뛰기</div>
                       <div class="sw-sub">이전 대화(${realTurnsCnt}턴)는 재요약하지 않고 이후 새 대화부터 정리합니다 (고정·기존 기억 보존)</div>
                     </div>
                     <button type="button" class="sw-btn" id="rphBtnSkipPastTurns">지금(${realTurnsCnt}턴)부터 정리</button>
                   </div>
                 </div>`
              : setSub === 'send'
              ? `<div class="sw-sec-h"><span>AI에게 전송하는 기억 분량 및 카드 관리</span></div>
                 <div class="sw-grp">
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">기억 전달 방식</div>
                       <div class="sw-sub">상한을 넘으면 중요 표시한 기억과 최근 기억부터 보냅니다</div>
                     </div>
                     <div class="rph-cap-chips" style="flex-wrap:wrap">
                       <button type="button" class="rph-cap-chip ${state.prefs.rpMemorySelectionMode !== 'smart' ? 'is-on' : ''}" data-rph-sel-mode="all">전부 보내기 (최대 ${mainCap.toLocaleString()}자)</button>
                       <button type="button" class="rph-cap-chip ${state.prefs.rpMemorySelectionMode === 'smart' ? 'is-on' : ''}" data-rph-sel-mode="smart">관련 기억만 골라 보내기 (약 ${(Number(state.prefs.rpMemoryTokenBudget) || 1850).toLocaleString()}토큰)</button>
                     </div>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <label class="sw-t" for="rphSelRecallMode">무엇을 먼저 보낼지</label>
                       <div class="sw-sub">${
                         { priority: '지금 장면 · 약속과 바로 이어지는 기억을 AI가 앞에 놓아요', semantic: '낱말이 달라도 지금 장면과 관련 있는지 AI가 살펴봐요', both: '관련 있는지 살펴보고 순서도 AI가 정해요' }[state.prefs.rpRecallMode] || '최근 기억과 검색으로 찾은 기억을 순서대로 넣어요'
                       }${state.prefs.rpRecallMode && state.prefs.rpRecallMode !== 'local' ? '. 기억이 넘칠 때만 답변마다 요약 맡길 AI를 한 번 더 써요' : ''}</div>
                     </div>
                     <select class="sw-inp" id="rphSelRecallMode" style="width:190px">
                       ${[['local', '검색 순서대로 (AI 안 씀)'], ['priority', 'AI가 순서 정하기'], ['semantic', 'AI가 관련 있는지 보기'], ['both', 'AI가 둘 다 보기']].map(([v, t]) => `<option value="${v}" ${(state.prefs.rpRecallMode || 'local') === v ? 'selected' : ''}>${t}</option>`).join('')}
                     </select>
                   </div>
                   ${
                     state.prefs.rpMemorySelectionMode === 'smart'
                       ? `<div class="sw-row sw-stack">
                            <div class="sw-rm">
                              <div class="sw-t">턴당 기억 토큰 예산 하드 상한 (현재 ${(Number(state.prefs.rpMemoryTokenBudget) || 1850).toLocaleString()}토큰)</div>
                              <div class="sw-sub">메인(기준 기억) + 서브/장면 기억 + 래퍼 태그를 모두 합산한 총 전송 상한이며, 예산 초과 시 조용히 추가 과금하지 않고 아래 정책대로 처리합니다</div>
                            </div>
                            <div class="rph-cap-chips" style="flex-wrap:wrap">
                              ${[1200, 1850, 2800, 4200]
                                .map(
                                  (tb) =>
                                    `<button type="button" class="rph-cap-chip ${(Number(state.prefs.rpMemoryTokenBudget) || 1850) === tb ? 'is-on' : ''}" data-rph-tok-budget="${tb}">${tb.toLocaleString()}토큰</button>`
                                )
                                .join('')}
                            </div>
                          </div>
                          <div class="sw-row sw-stack">
                            <div class="sw-rm">
                              <div class="sw-t">예산 초과 시 처리 방식</div>
                              <div class="sw-sub">원본 기억은 삭제하지 않으며, 초과분을 문장·불릿 단위로 압축할지 우선순위 컷할지 선택합니다</div>
                            </div>
                            <div class="rph-cap-chips" style="flex-wrap:wrap">
                              <button type="button" class="rph-cap-chip ${(state.prefs.rpBudgetOverflowPolicy || 'compress_fit') === 'compress_fit' ? 'is-on' : ''}" data-rph-ov-pol="compress_fit">의미 단위 압축 수납 (권장)</button>
                              <button type="button" class="rph-cap-chip ${state.prefs.rpBudgetOverflowPolicy === 'strict_priority' ? 'is-on' : ''}" data-rph-ov-pol="strict_priority">우선순위 순 원문 선별</button>
                            </div>
                          </div>`
                       : ''
                   }
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">기억 삽입 위치 및 캐싱 전략</div>
                       <div class="sw-sub">D는 잘 바뀌지 않는 기억을 앞쪽에 두어 캐시로 다시 쓰고, 지금 장면과 관련된 기억만 마지막에 붙입니다. 5분 넘게 쉬면 캐시가 사라져 다음 한 번은 비용이 커집니다</div>
                     </div>
                     <div class="rph-cap-chips" style="flex-wrap:wrap">
                       <button type="button" class="rph-cap-chip ${(state.prefs.rpInjectionPosition || 'hybrid_d') === 'hybrid_d' ? 'is-on' : ''}" data-rph-inj-pos="hybrid_d">D. 기준+장면 분리 혼합 (권장)</button>
                       <button type="button" class="rph-cap-chip ${state.prefs.rpInjectionPosition === 'assistant_prev' ? 'is-on' : ''}" data-rph-inj-pos="assistant_prev">A. 직전 AI 답변 사본</button>
                       <button type="button" class="rph-cap-chip ${state.prefs.rpInjectionPosition === 'user_tail' ? 'is-on' : ''}" data-rph-inj-pos="user_tail">C. 현재 입력 인접</button>
                       <button type="button" class="rph-cap-chip ${state.prefs.rpInjectionPosition === 'system' ? 'is-on' : ''}" data-rph-inj-pos="system">B. 시스템 프롬프트</button>
                     </div>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">서브 캐리어 (그 앞 AI 답변 보조 전달)</div>
                       <div class="sw-sub">메인(직전 AI 답변) 상한을 넘는 추가 기억이 있을 때 그 앞 AI 답변 사본에 나눠 전달합니다 (원본 대화 불변)</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetSubCarrier" ${state.prefs.rpSubCarrierEnabled !== false ? 'checked' : ''}>
                   </div>
                   <div class="sw-row sw-stack">
                     <div class="sw-rm">
                       <div class="sw-t">AI에게 전송하는 기억 분량 상한 (현재 최대 ${mainCap.toLocaleString()}자)</div>
                       <div class="sw-sub">${state.prefs.rpMemorySelectionMode === 'all' ? '장기기억·인물 관계·복선·자료집 합산 주입 한도입니다 (최대 100,000자 지원)' : "위에서 '전체 기억 전달'을 골랐을 때의 한도입니다. 지금은 관련 기억만 골라 보내므로 쓰이지 않습니다"}</div>
                     </div>
                     <div class="rph-cap-chips" style="flex-wrap:wrap">
                       ${[15000, 30000, 50000, 80000, 100000]
                         .map(
                           (capVal) =>
                             `<button type="button" class="rph-cap-chip ${mainCap === capVal ? 'is-on' : ''}" data-rph-budget-chip="${capVal}">${(
                               capVal / 10000
                             ).toFixed(capVal % 10000 === 0 ? 0 : 1)}만자</button>`
                         )
                         .join('')}
                       <button type="button" class="sw-btn" data-rph-jump="check">세부 조정</button>
                     </div>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">기억 카드 유지 및 관리 방식</div>
                       <div class="sw-sub">핀(고정)한 기억과 사용자가 직접 수정한 카드는 자동 요약·전체 재정리·실패 시에도 영구 보존되며, 분량 상한 내에서는 고정 카드 우선 + 최신 사건 카드 순으로 전송됩니다</div>
                     </div>
                     <button type="button" class="sw-btn" data-rph-jump="memory" data-rph-jumpsub="cards">카드 관리 (${
                       (mem.summaryCards || []).length
                     })</button>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">미정리 최근 대화 시점 잇기 (0원 / 기본 켜짐)</div>
                       <div class="sw-sub">마지막 요약 이후 아직 정리되지 않은 최근 턴의 날짜·장소·상태 주석을 고정 프롬프트 캐시 무효화 없이 이어 줍니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetRecentBridge" ${flags.useRecentBridge ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <label class="sw-t" for="rphSetDeepRecall">뜻이 비슷한 장면까지 찾기</label>
                       <div class="sw-sub">낱말이 겹치지 않아도 뜻이 가까운 예전 장면을 찾아요<span id="rphDeepCost"></span></div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetDeepRecall" ${state.prefs.rpDeepRecall === true ? 'checked' : ''}>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>영문으로 줄여 보내기 (선택 · 추가 호출 0회)</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">영문 압축 전송</div>
                       <div class="sw-sub">내 화면은 한국어 그대로 두고 AI 전송본만 개조식 영문으로 압축합니다 (2·4턴 자동 요약 시 추가 API 호출 없이 동시 생성)</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetEnPack" ${state.prefs.rpEnPackEnabled !== false ? 'checked' : ''}>
                   </div>
                   ${
                     state.prefs.rpEnPackEnabled !== false
                       ? `<div class="sw-row">
                            <div class="sw-rm">
                              <div class="sw-t">압축 캐시 (${enPackCount}개 항목)</div>
                              <div class="sw-sub">한 번 압축된 기억은 재호출 없이 다음 턴에도 즉시 재사용됩니다</div>
                            </div>
                            <div style="display:flex;gap:6px">
                              <button type="button" class="sw-btn pri" id="rphBtnRunEnPack">지금 압축</button>
                              <button type="button" class="sw-btn" id="rphBtnClearEnPack">캐시 비우기</button>
                            </div>
                          </div>`
                       : ''
                   }
                 </div>`
              : setSub === 'memo'
              ? `<div class="sw-sec-h"><span>보낼 때 귀띔 · RP 보조</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">미정리 최근 대화 시점 잇기 (0원)</div>
                       <div class="sw-sub">자동 정리 이후 진행된 최근 대화의 시점·장소·흐름을 고정 캐시 훼손 없이 이어 줍니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetMemoBridge" ${flags.useRecentBridge ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">오래된 복선 귀띔</div>
                       <div class="sw-sub">열린 복선·약속 가운데 지금 장면과 단어가 겹치는 항목을 우선 보존해 알려 줍니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetStaleThreads" ${state.prefs.rpStaleThreadsHint ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">안 보이는 인물 귀띔</div>
                       <div class="sw-sub">현재 장면에 없는 배경 인물은 1줄 역할·관계로 압축해 맥락을 놓치지 않게 합니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetAwayPeople" ${state.prefs.rpAwayPeopleHint !== false ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">되풀이되는 지문 자동 억제 (0원)</div>
                       <div class="sw-sub">최근 AI 답변 8개의 지문에서 3회 이상 반복된 구절을 자동 탐지해 다음 답변에서 다른 표현을 쓰도록 유도합니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetVoiceGuard" ${
                       GDS.tuningOf(state.prefs).antiRepeat !== false ? 'checked' : ''
                     }>
                   </div>
                 </div>
                 <div class="sw-sec-h"><span>답변이 끝난 뒤</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">작은 에피소드 기록</div><div class="sw-sub">놀이 · 농담 · 별명 같은 장면에 한 줄 제목을 붙여 모아 둬요 · 답변마다 요약 AI 1회</div></div>
                     <input type="checkbox" class="sw-sw" id="rphSetMoments" ${state.prefs.rpMomentNotes ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">지난 대화의 에피소드 모으기</div><div class="sw-sub">${
                       momentFill?.roomId === room.id ? `모으는 중 · ${momentFill.done} / ${momentFill.total}묶음` : `지금 ${(room.rpMoments || []).length}줄 모여 있어요`
                     }</div></div>
                     <div style="display:flex;gap:6px;flex-wrap:wrap">${
                       momentFill?.roomId === room.id
                         ? '<button type="button" class="sw-btn" id="rphMomentStop">멈추기</button>'
                         : [[200, '최근 200턴'], [500, '최근 500턴'], [0, '전체']].map(([n, l]) => `<button type="button" class="sw-btn" data-rph-momentfill="${n}">${l}</button>`).join('')
                     }<button type="button" class="sw-btn" id="rphMomentList">목록 보기</button></div>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">답변과 기억 맞춰 보기</div><div class="sw-sub">새 답변이 기억과 어긋난 곳을 찾아 고칠지 물어봐요 · 답변마다 요약 AI 1회</div></div>
                     <input type="checkbox" class="sw-sw" id="rphSetProof" ${state.prefs.rpProof ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm"><div class="sw-t">찾으면 바로 고치기</div><div class="sw-sub">어긋난 곳을 묻지 않고 고친 뒤 되돌리기를 남겨요</div></div>
                     <input type="checkbox" class="sw-sw" id="rphSetProofAuto" ${state.prefs.rpProofAuto ? 'checked' : ''}>
                   </div>
                 </div>`
              : `<div class="sw-sec-h"><span>API 요금 줄이기</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">지금 상황은 바뀐 곳만 고치기 (델타 요약)</div>
                       <div class="sw-sub">기억 정리 시 현재 상황을 처음부터 다시 쓰지 않고 실제로 달라진 부분만 갱신해 출력 토큰을 줄입니다</div>
                     </div>
                     <input type="checkbox" class="sw-sw" id="rphSetEcoDelta" ${state.prefs.rpEconomyDelta ? 'checked' : ''}>
                   </div>
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">켜기 전에 백업</div>
                       <div class="sw-sub">모든 대화방의 기억·인물·자료집을 .json 파일로 내려받습니다</div>
                     </div>
                     <button type="button" class="sw-btn" id="rphBtnAdvBackup">백업 받기</button>
                   </div>
                 </div>

                 <div class="sw-sec-h"><span>문제 해결 · 오류 기록</span></div>
                 <div class="sw-grp">
                   <div class="sw-row">
                     <div class="sw-rm">
                       <div class="sw-t">오류 기록 (${errLogsList.length}건)</div>
                       <div class="sw-sub">최근 자동 정리·보조 AI 호출 중 실패했거나 주의가 필요했던 내역입니다 (API 키는 자동으로 가려집니다)</div>
                     </div>
                     <div style="display:flex;gap:6px">
                       <button type="button" class="sw-btn" id="rphBtnCopyErrLogs" ${!errLogsList.length ? 'disabled' : ''}>기록 복사</button>
                       <button type="button" class="sw-btn danger" id="rphBtnClearErrLogs" ${!errLogsList.length ? 'disabled' : ''}>비우기</button>
                     </div>
                   </div>
                   ${
                     !errLogsList.length
                       ? `<div class="sw-row"><div class="sw-sub">기록된 오류가 없습니다.</div></div>`
                       : errLogsList
                           .slice(0, 15)
                           .map(
                             (er) => `
                           <div class="sw-row sw-stack" style="gap:3px">
                             <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px">
                               <strong>${esc(er.stage)}${er.scope ? ` (${esc(er.scope)})` : ''}</strong>
                               <span class="sw-sub">${esc(new Date(er.ts).toLocaleString('ko-KR'))}</span>
                             </div>
                             <div class="sw-sub" style="color:var(--cs-danger);word-break:break-all">${esc(er.message)}</div>
                           </div>`
                           )
                           .join('')
                   }
                 </div>`
          }`;
      }

      const brandMarkInner = `<img src="./icons/theme/${getThemeMascotKey()}_01.png" alt="" class="rph-theme-mascot">`;

      const sideTabHtml = (tabKey, iconHtml, label, cntVal = '', dotHtml = '') => `
        <button type="button" class="rph-sw-tab ${curTab === tabKey ? 'on' : ''}" data-rphtab="${tabKey}">
          ${iconHtml}
          <span>${esc(label)}</span>
          ${dotHtml}
          ${cntVal !== '' && cntVal != null && cntVal !== 0 ? `<span class="rph-sw-cnt">${esc(String(cntVal))}</span>` : ''}
        </button>`;

      const searchHits = globalSearchQ.trim() ? RP.searchRoomRpRecords(room, story, state.prefs, globalSearchQ) : [];
      const moreTabsSet = new Set(['threads', 'bridge', 'write', 'tools', 'settings']);

      const winInlineStyle =
        rphWinPos && window.innerWidth > 768
          ? `style="position:fixed;left:${Math.round(rphWinPos.left)}px;top:${Math.round(rphWinPos.top)}px;width:${Math.round(
              rphWinPos.width
            )}px;height:${Math.round(rphWinPos.height)}px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);margin:0"`
          : '';

      const typing = typedSinceCollect();
      openModal(`
        <div class="rph-sw-shell ${isRphDark ? 'is-dark' : ''} ${rphWinPos ? 'is-placed' : ''}" id="rphStudioShell" data-rph-theme="${esc(
          rphThemeKey
        )}" ${winInlineStyle}>
          <aside class="rph-sw-side" aria-label="RP 도우미 메뉴">
            <div class="rph-sw-brand">
              <span class="rph-sw-bmark">${brandMarkInner}</span>
              <span class="rph-sw-bname">RP 도우미</span>
            </div>
            <button type="button" class="rph-sw-roombtn" id="rphBtnRenameRoomSide" title="채팅방 이름 바꾸기">${esc(
              cleanRoomName
            )}</button>

            ${sideTabHtml(
              'check',
              RPH_MAC_ICONS.send,
              'AI에게 보내는 기억',
              '',
              `<span class="rph-sw-sdot ${stats.masterOn ? 'ok' : ''}"></span>`
            )}
            ${sideTabHtml('memory', RPH_MAC_ICONS.clock, '기억', logLineCnt || '')}
            ${sideTabHtml('lore', RPH_MAC_ICONS.archive, '자료집', loreCnt || '')}
            ${sideTabHtml('cognition', RPH_MAC_ICONS.people, '인물 / 관계', peopleCnt || '')}
            ${sideTabHtml('threads', RPH_MAC_ICONS.flag, '복선 / 약속', threadCnt || '')}

            <div class="rph-sw-sec">채팅 / 연출</div>
            ${sideTabHtml(
              'bridge',
              RPH_MAC_ICONS.bridge,
              '답변 보정',
              '',
              `<span class="rph-sw-sdot ${cr.enabled !== false ? 'ok' : ''}"></span>`
            )}
            ${sideTabHtml('write', RPH_MAC_ICONS.wing, '내 글 보내기', room.pendingOoc?.trim() ? '대기' : '')}
            ${sideTabHtml('talk', RPH_MAC_ICONS.chat, 'RP 상담')}

            <div class="rph-sw-sec">관리</div>
            ${sideTabHtml('tools', RPH_MAC_ICONS.tray, '자료 관리')}

            <div class="rph-sw-grow"></div>
            <button type="button" class="rph-sw-tab" id="rphBtnOpenGuideSide">
              ${UI_ICONS.note}
              <span>사용법</span>
            </button>
            ${sideTabHtml('settings', RPH_MAC_ICONS.sliders, '설정')}
            <div class="rph-sw-ver" id="rphLiveVerText">RP 도우미 v3.1.13 / ${esc(saveStateText)}</div>
          </aside>

          <div class="rph-sw-main" style="position:relative">
            <header class="rph-sw-tb" data-rph-drag="1">
              <div class="rph-sw-tbl">
                <h3 class="rph-sw-title">${esc(titlesMap[curTab] || 'RP 도우미')}</h3>
                <div class="rph-sw-subtitle">${esc(subsMap[curTab] || '')}</div>
              </div>
              <div class="rph-sw-tbr">
                <div class="rph-sw-search-wrap">
                  <svg class="rph-sw-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                  <input type="search" class="rph-sw-search-inp" id="rphGlobalSearchInp" value="${esc(globalSearchQ)}" placeholder="기록 검색…" aria-label="RP 도우미 전체 기록 검색">
                  <span class="rph-sw-search-kbd">Ctrl K</span>
                  ${
                    globalSearchQ.trim()
                      ? `<div class="rph-sw-search-pop" id="rphGlobalSearchPop">
                          ${
                            !searchHits.length
                              ? `<div class="sw-sub" style="padding:12px 10px;text-align:center">「${esc(globalSearchQ)}」 일치 항목이 없습니다.</div>`
                              : searchHits
                                  .map(
                                    (h, hi) => `
                                  <button type="button" class="rph-search-hit" data-rph-shit="${hi}">
                                    <div class="rph-search-hit-top">
                                      <span class="rph-search-hit-cat">${esc(h.category)}</span>
                                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(h.title)}</span>
                                    </div>
                                    <div class="rph-search-hit-snip">${esc(h.snippet)}</div>
                                  </button>`
                                  )
                                  .join('')
                          }
                        </div>`
                      : ''
                  }
                </div>
                ${
                  curTab === 'check'
                    ? `<button type="button" class="rph-sw-ticon" id="rphTbRunNow" aria-haspopup="menu" aria-expanded="${runScopeMenuOpen}" title="지금 정리 (범위 선택)" aria-label="지금 정리">${UI_ICONS.refresh}</button>`
                    : ''
                }
                <button type="button" class="rph-sw-ticon" id="rphTbGoTools" title="백업 / 자료 관리" aria-label="백업 / 자료 관리">${RPH_MAC_ICONS.tray}</button>
                <button type="button" class="rph-sw-ticon" id="rphTbGoLink" title="자동 정리 설정" aria-label="자동 정리 설정">${RPH_MAC_ICONS.sliders}</button>
                <button type="button" class="rph-sw-ticon" data-close-modal title="닫기" aria-label="닫기">✕</button>
              </div>
            </header>
            ${
              runScopeMenuOpen && curTab === 'check'
                ? `<div class="rph-run-menu" id="rphRunScopeMenu" role="menu">
                    <button type="button" role="menuitem" data-rph-run-scope="all">기억과 인물 지금 정리 (전체)</button>
                    <button type="button" role="menuitem" data-rph-run-scope="memory">기억만 정리</button>
                    <button type="button" role="menuitem" data-rph-run-scope="observe">인물만 정리</button>
                  </div>`
                : ''
            }
            <div class="rph-sw-body ${curTab === 'talk' ? 'is-talk-pane' : ''}">${bodyHtml}</div>
          </div>
          <div class="rph-resize-grip" id="rphResizeGrip" aria-hidden="true"></div>

          <div class="rph-mobmore-drawer ${mobMoreOpen ? 'is-open' : ''}" id="rphMobMoreDrawer">
            <div class="rph-mobmore-grid">
              <button type="button" class="rph-mobmore-item ${curTab === 'threads' ? 'on' : ''}" data-rphtab="threads">${RPH_MAC_ICONS.flag}<span>복선 / 약속</span></button>
              <button type="button" class="rph-mobmore-item ${curTab === 'bridge' ? 'on' : ''}" data-rphtab="bridge">${RPH_MAC_ICONS.bridge}<span>답변 보정</span></button>
              <button type="button" class="rph-mobmore-item ${curTab === 'write' ? 'on' : ''}" data-rphtab="write">${RPH_MAC_ICONS.wing}<span>내 글 보내기</span></button>
              <button type="button" class="rph-mobmore-item ${curTab === 'tools' ? 'on' : ''}" data-rphtab="tools">${RPH_MAC_ICONS.tray}<span>자료 관리</span></button>
              <button type="button" class="rph-mobmore-item" id="rphMobBtnCloudSync">${UI_ICONS.refresh}<span>클라우드 동기화</span></button>
              <button type="button" class="rph-mobmore-item ${curTab === 'settings' ? 'on' : ''}" data-rphtab="settings">${RPH_MAC_ICONS.sliders}<span>설정</span></button>
            </div>
          </div>

          <nav class="rph-bottomnav" aria-label="RP 도우미 모바일 메뉴">
            <button type="button" class="rph-bnav-btn ${curTab === 'check' && !mobMoreOpen ? 'on' : ''}" data-rphtab="check">${RPH_MAC_ICONS.send}<span>홈</span></button>
            <button type="button" class="rph-bnav-btn ${curTab === 'memory' && !mobMoreOpen ? 'on' : ''}" data-rphtab="memory">${RPH_MAC_ICONS.clock}<span>기억</span></button>
            <button type="button" class="rph-bnav-btn ${curTab === 'lore' && !mobMoreOpen ? 'on' : ''}" data-rphtab="lore">${RPH_MAC_ICONS.archive}<span>자료집</span></button>
            <button type="button" class="rph-bnav-btn ${curTab === 'cognition' && !mobMoreOpen ? 'on' : ''}" data-rphtab="cognition">${RPH_MAC_ICONS.people}<span>인물</span></button>
            <button type="button" class="rph-bnav-btn ${curTab === 'talk' && !mobMoreOpen ? 'on' : ''}" data-rphtab="talk">${RPH_MAC_ICONS.chat}<span>상담</span></button>
            <button type="button" class="rph-bnav-btn ${mobMoreOpen || moreTabsSet.has(curTab) ? 'on' : ''}" id="rphBtnMobMoreToggle">${RPH_MAC_ICONS.sliders}<span>더보기 ${mobMoreOpen ? '▾' : '▴'}</span></button>
          </nav>
        </div>`,
        {
          key: 'rp-helper',
          onReturn: () => paintRph(),
          onBeforeClose: async () => {
            if (state._rphKeyHandler) {
              window.removeEventListener('keydown', state._rphKeyHandler);
              state._rphKeyHandler = null;
            }
            if (coachBusyAbort) {
              coachBusyAbort.abort();
              coachBusyAbort = null;
            }
            await collectRphDraft({ updateRoomUi: true });
            return true;
          },
        }
      );

      typing();
      const setVerSaved = (label = '자동 저장됨') => {
        saveStateText = label;
        const el = $('rphLiveVerText');
        if (el) el.textContent = `RP 도우미 v3.1.13 / ${label}`;
      };

      const syncThreadsDraftFromDom = () => {
        if ($('rphInpForeOnly')) {
          mem.foreshadowing = $('rphInpForeOnly').value;
          mem.threadsList = RP.parseThreadsTextToList(mem.foreshadowing);
        } else if (document.querySelector('[data-th-title]')) {
          mem.threadsList.forEach((t, idx) => {
            const onEl = document.querySelector(`[data-th-on="${idx}"]`);
            const kEl = document.querySelector(`[data-th-kind="${idx}"]`);
            const tEl = document.querySelector(`[data-th-title="${idx}"]`);
            const wEl = document.querySelector(`[data-th-who="${idx}"]`);
            const dEl = document.querySelector(`[data-th-due="${idx}"]`);
            const dtEl = document.querySelector(`[data-th-detail="${idx}"]`);
            if (onEl) t.enabled = onEl.checked;
            if (kEl) t.kind = kEl.value;
            if (tEl && tEl.value.trim() !== (t.title || '')) { t.title = tEl.value.trim(); t.userEdited = true; }
            if (wEl) t.who = wEl.value.split(/[,，]/).map((x) => x.trim()).filter(Boolean);
            if (dEl) t.due = dEl.value.trim();
            if (dtEl) t.detail = dtEl.value.trim();
          });
          mem.foreshadowing = RP.formatThreadsToText(mem.threadsList, { includeClosed: false });
        }
      };

      const collectRphDraft = async ({ updateRoomUi = false } = {}) => {
        clearTimeout(autoSaveTimer);
        document.querySelectorAll('#rphStudioShell input, #rphStudioShell textarea').forEach((el) => { el._collected = el.value; });
        let prefsDirty = false;
        const memState = () => JSON.stringify([room.rpMemory, room.lorebook, room.characterSlots, room.extraRules, room.rpFlags]);
        const memWas = memState();

        if (curTab === 'check') {
          // 전달이 꺼져 있으면 항목 스위치도 꺼져 보인다. 화면에 보이는 값이 아니라 사용자가 바꾼 것만 저장한다
          const touched = (id) => {
            const el = $(id);
            if (!el || el.disabled || el.checked === el.defaultChecked) return false;
            el.defaultChecked = el.checked;
            return true;
          };
          if (touched('rphSwMaster')) room.rpMemoryEnabled = $('rphSwMaster').checked;
          for (const [id, flag] of [['rphSwCards', 'useSummaryCards'], ['rphSwSit', 'useSituation'], ['rphSwRecentBridge', 'useRecentBridge'], ['rphSwRel', 'useFeelings'], ['rphSwSpeech', 'useSpeech'], ['rphSwFacts', 'useFacts'], ['rphSwThreads', 'useThreads'], ['rphSwTimeline', 'useTimeline'], ['rphSwChars', 'useCharacterSlots'], ['rphSwExtra', 'useExtraRules'], ['rphSwLore', 'useLorebook']]) {
            if (touched(id)) RP.setRpFlag(room, flag, $(id).checked);
          }
          if (touched('rphSwNote')) {
            room.rpFlags.useUserNote = $('rphSwNote').checked;
            room._userNoteExplicitlyMuted = !$('rphSwNote').checked;
          }
          if (touched('rphSwRoomAuto')) {
            const on = $('rphSwRoomAuto').checked;
            room.rpAutoPaused = !on;
            if (on) {
              state.prefs.rpAutoEnabled = true;
              if (!(Number(state.prefs.rpAutoEveryTurns) >= 2)) {
                state.prefs.rpAutoEveryTurns = Number(state.prefs._savedRpAutoEveryTurns) >= 2 ? Number(state.prefs._savedRpAutoEveryTurns) : 10;
              }
              prefsDirty = true;
            }
          }
          if ($('rphInpMainCap')) {
            const cap = Math.max(3000, Math.min(100000, Number($('rphInpMainCap').value) || 50000));
            if (state.prefs.rpMainBudgetChars !== cap) {
              state.prefs.rpMainBudgetChars = cap;
              prefsDirty = true;
            }
          }
          if (touched('rphSwCommonRules')) {
            GDS.switchTuning(state.prefs, $('rphSwCommonRules').checked);
            prefsDirty = true;
          }
        } else if (curTab === 'memory') {
          if ($('rphMemSitToggle')) room.rpFlags.useSituation = $('rphMemSitToggle').checked;
          if ($('rphInpCurSit')) mem.currentSituation = $('rphInpCurSit').value;
          const logEl = $('rphInpEvLog');
          if (logEl && logEl.value !== logEl.defaultValue) {
            S.markDeleted(room, { cards: RP.writeLogText(mem, logEl.value) });
            logEl.defaultValue = logEl.value;
          }
          if (memSub === 'threads') syncThreadsDraftFromDom();
          if (memSub === 'timeline') {
            if ($('rphInpTimeline')) {
              mem.timeline = $('rphInpTimeline').value;
              mem.timelineList = RP.parseTimelineTextToList(mem.timeline);
            } else if (document.querySelector('[data-tl-title]')) {
              mem.timelineList.forEach((tl, idx) => {
                const onEl = document.querySelector(`[data-tl-on="${idx}"]`);
                const wEl = document.querySelector(`[data-tl-when="${idx}"]`);
                const tEl = document.querySelector(`[data-tl-title="${idx}"]`);
                const lEl = document.querySelector(`[data-tl-line="${idx}"]`);
                if (onEl) tl.enabled = onEl.checked;
                if (wEl) tl.when = wEl.value.trim();
                if (tEl) tl.title = tEl.value.trim();
                if (lEl) tl.line = lEl.value.trim();
                tl.userEdited = true;
              });
              mem.timeline = RP.formatTimelineToText(mem.timelineList);
            }
          }
          if (memSub === 'extra') {
            if ($('rphInpRoomBottomInMem')) room.bottomForce = $('rphInpRoomBottomInMem').value;
            (room.extraRules || []).forEach((er, idx) => {
              const onEl = document.querySelector(`[data-exrule-on="${idx}"]`);
              const tEl = document.querySelector(`[data-exrule-title="${idx}"]`);
              const bEl = document.querySelector(`[data-exrule-body="${idx}"]`);
              if (onEl) er.enabled = onEl.checked;
              if (tEl) er.title = tEl.value.trim();
              if (bEl) er.content = bEl.value;
            });
          }
          if (memSub === 'cards') {
            mem.summaryCards.forEach((c, idx) => {
              const onEl = document.querySelector(`[data-ltm-on="${idx}"]`);
              const tEl = document.querySelector(`[data-ltm-title="${idx}"]`);
              const sEl = document.querySelector(`[data-ltm-sum="${idx}"]`);
              if (onEl) c.enabled = onEl.checked;
              if (tEl) {
                const nextT = tEl.value.trim();
                if (nextT !== (c.title || '')) {
                  c.title = nextT;
                  c.userEdited = true;
                  c.updatedAt = Date.now();
                }
              }
              if (sEl) {
                const nextS = sEl.value.trim();
                if (nextS !== (c.summary || '')) {
                  c.summary = nextS;
                  c.userEdited = true;
                  c.updatedAt = Date.now();
                }
              }
            });
          }
        } else if (curTab === 'lore') {
          if ($('rphLoreMasterToggle')) room.rpFlags.useLorebook = $('rphLoreMasterToggle').checked;
          room.lorebook.forEach((c, idx) => {
            const onEl = document.querySelector(`[data-rlore-on="${idx}"]`);
            const tyEl = document.querySelector(`[data-rlore-type="${idx}"]`);
            const anEl = document.querySelector(`[data-rlore-anchor="${idx}"]`);
            const tEl = document.querySelector(`[data-rlore-title="${idx}"]`);
            const kwEl = document.querySelector(`[data-rlore-kw="${idx}"]`);
            const bEl = document.querySelector(`[data-rlore-body="${idx}"]`);
            if (onEl) c.enabled = onEl.checked;
            if (tyEl) c.type = tyEl.value;
            if (anEl) c.anchor = anEl.value === '1';
            if (tEl) c.title = tEl.value.trim();
            if (kwEl) c.keywords = kwEl.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
            if (bEl) c.body = bEl.value;
          });
        } else if (curTab === 'cognition') {
          const cogAll = $('rphCogMasterToggle');
          if (cogAll && cogAll.checked !== cogAll.defaultChecked) {
            RP.setRpFlag(room, 'useRelations', cogAll.checked);
            cogAll.defaultChecked = cogAll.checked;
          }
          if (cogSub === 'chars') {
            (room.characterSlots || []).forEach((cs, idx) => {
              const onEl = document.querySelector(`[data-cslot-on="${idx}"]`);
              const tEl = document.querySelector(`[data-cslot-title="${idx}"]`);
              const mEl = document.querySelector(`[data-cslot-mode="${idx}"]`);
              const kwEl = document.querySelector(`[data-cslot-kw="${idx}"]`);
              const bEl = document.querySelector(`[data-cslot-body="${idx}"]`);
              if (onEl) cs.enabled = onEl.checked;
              if (tEl) cs.title = tEl.value.trim();
              if (mEl) cs.alwaysOn = mEl.value !== '0';
              if (kwEl) cs.keywords = kwEl.value.split(/[,，]/).map((x) => x.trim()).filter(Boolean);
              if (bEl) cs.content = bEl.value;
            });
          } else {
            mem.relations.forEach((r, idx) => {
              const fEl = document.querySelector(`[data-rrel-from="${idx}"]`);
              const toEl = document.querySelector(`[data-rrel-to="${idx}"]`);
              const spEl = document.querySelector(`[data-rrel-sp="${idx}"]`);
              const descEl = document.querySelector(`[data-rrel-desc="${idx}"]`);
              const trEl = document.querySelector(`[data-rrel-traj="${idx}"]`);
              const unEl = document.querySelector(`[data-rrel-unres="${idx}"]`);
              const knEl = document.querySelector(`[data-rrel-knows="${idx}"]`);
              const secEl = document.querySelector(`[data-rrel-sec="${idx}"]`);
              let touched = false;
              const onEl = document.querySelector(`[data-rrel-on="${idx}"]`);
              if (onEl && onEl.checked !== (r.enabled !== false)) r.enabled = onEl.checked;
              if (fEl && fEl.value.trim() !== (r.from || '')) { r.from = fEl.value.trim(); touched = true; }
              if (toEl && toEl.value.trim() !== (r.to || '')) { r.to = toEl.value.trim(); touched = true; }
              if (spEl && spEl.value.trim() !== (r.speech || '')) { r.speech = spEl.value.trim(); touched = true; }
              if (descEl && descEl.value.trim() !== (r.relation || '')) { r.relation = descEl.value.trim(); touched = true; }
              if (trEl && trEl.value.trim() !== (r.trajectory || '')) { r.trajectory = trEl.value.trim(); touched = true; }
              if (unEl && unEl.value.trim() !== (r.unresolved || '')) { r.unresolved = unEl.value.trim(); touched = true; }
              if (knEl && knEl.value.trim() !== (r.knows || '')) { r.knows = knEl.value.trim(); touched = true; }
              if (secEl && secEl.value.trim() !== (r.secrets || '')) { r.secrets = secEl.value.trim(); touched = true; }
              if (touched) r.userEdited = true;
            });
            (mem.speechRows || []).forEach((s, idx) => {
              const at = (k) => document.querySelector(`[data-rsp-${k}="${idx}"]`);
              if (!at('from')) return;
              const was = { ...s };
              for (const k of ['from', 'to', 'address', 'note']) if (at(k).value.trim() !== String(s[k] || '').trim()) s[k] = at(k).value.trim();
              const reg = at('reg');
              if (reg.value !== [...reg.options].find((o) => o.defaultSelected)?.value) s.reg = reg.value;
              if (!['from', 'to', 'address', 'note', 'reg'].some((k) => was[k] !== s[k])) return;
              s.userEdited = true;
              s.updatedAt = Date.now();
              for (const r of mem.relations) if (r?.speech && r.from === was.from && r.to === was.to) r.speech = [s.address, s.reg, s.note].filter(Boolean).join(' / ');
              for (const o of reg.options) o.defaultSelected = o.value === reg.value;
            });
            (mem.actors || []).forEach((a, aIdx) => {
              const nEl = document.querySelector(`[data-ract-name="${aIdx}"]`);
              const rEl = document.querySelector(`[data-ract-role="${aIdx}"]`);
              const alEl = document.querySelector(`[data-ract-alias="${aIdx}"]`);
              const pEl = document.querySelector(`[data-ract-prof="${aIdx}"]`);
              // 직접 고친 프로필은 표시해 두어 자동 정리가 덮어쓰지 않게 한다
              const before = JSON.stringify([a.name || '', a.role || '', a.profile || '']);
              if (nEl) a.name = nEl.value.trim();
              if (rEl) a.role = rEl.value.trim();
              if (alEl) a.aliases = alEl.value.split(/[,，]/).map((x) => x.trim()).filter(Boolean);
              if (pEl) a.profile = pEl.value.trim();
              if (JSON.stringify([a.name || '', a.role || '', a.profile || '']) !== before) a.userEdited = true;
            });
            (mem.facts || []).forEach((f, idx) => {
              const onEl = document.querySelector(`[data-rfact-on="${idx}"]`);
              const tEl = document.querySelector(`[data-rfact-title="${idx}"]`);
              const bEl = document.querySelector(`[data-rfact-body="${idx}"]`);
              if (!bEl) return;
              f.enabled = onEl.checked;
              const before = `${f.title || ''}|${f.statement || ''}`;
              if (tEl.value.trim() !== (f.title || '')) f.title = tEl.value.trim();
              if (bEl.value.trim() !== (f.statement || '').trim()) f.statement = bEl.value.trim();
              if (`${f.title || ''}|${f.statement || ''}` !== before) f.userEdited = true;
              if (!factEditId || f.id !== factEditId) return;
              const next = {};
              document.querySelectorAll('[data-rfk]').forEach((el) => {
                if (!el.value) return;
                const who = el.dataset.rfk;
                const note = [...document.querySelectorAll('[data-rfn]')].find((x) => x.dataset.rfn === who)?.value.trim() || '';
                (next[el.value] ||= []).push(el.value === 'misbelieves' ? { who, believes: note } : el.value === 'knowsPart' ? { who, part: note } : who);
              });
              if (document.querySelector('[data-rfk]')) for (const [k] of window.DearestOrganizer.KNOW) f[k] = next[k] || [];
            });
}
        } else if (curTab === 'threads') {
          syncThreadsDraftFromDom();
        } else if (curTab === 'bridge') {
          if (bridgeSub === 'tuning') {
            const patch = {};
            document.querySelectorAll('[data-rph-tune]').forEach((chk) => { patch[chk.dataset.rphTune] = chk.checked; });
            if ($('rphInpCommonExtra')) patch.commonExtra = $('rphInpCommonExtra').value;
            if ($('rphSelTuningMode')) patch.mode = $('rphSelTuningMode').value;
            GDS.setTuning(state.prefs, patch);
            if ($('rphSelImgRule')) state.prefs.commonRules.imageRuleMode = $('rphSelImgRule').value;
            prefsDirty = true;
          } else if (bridgeSub === 'notes') {
            if ($('rphInpRoomSheet')) room.roomSheet = $('rphInpRoomSheet').value;
            if ($('rphInpRoomMemo')) room.roomMemo = $('rphInpRoomMemo').value;
            if ($('rphInpRoomBottom')) room.bottomForce = $('rphInpRoomBottom').value;
            if ($('rphInpGlobalTopNote')) {
              state.prefs.bridgeTopNote = $('rphInpGlobalTopNote').value;
              prefsDirty = true;
            }
            for (const [id, key] of [['rphInpGlobalBottom', 'bridgeBottomForce'], ['rphInpLead', 'bridgeLead']]) {
              if ($(id)) {
                state.prefs[key] = $(id).value;
                prefsDirty = true;
              }
            }
            if ($('rphSwLead')) state.prefs.bridgeLeadOn = $('rphSwLead').checked;
            if ($('rphInpGlobalPrefill')) {
              state.prefs.bridgePrefill = $('rphInpGlobalPrefill').value;
              prefsDirty = true;
            }
          } else if (bridgeSub === 'rewrite') {
            if ($('rphInpRwDirInline')) rwDirDraft = $('rphInpRwDirInline').value;
            const next = { ...(state.prefs.rpRewrite || {}), level: rwPickLevel };
            if ($('rphSwRwAuto')) next.auto = $('rphSwRwAuto').checked;
            if ($('rphSelRwEngine')) next.engine = $('rphSelRwEngine').value;
            const LIMIT = { contextTurns: [10, 300], maxTokens: [512, 16384], temperature: [0, 2] };
            document.querySelectorAll('[data-rph-rwset]').forEach((el) => {
              const k = el.dataset.rphRwset;
              if (el.type === 'checkbox') next[k] = el.checked;
              else next[k] = el.value.trim() === '' ? (k === 'temperature' ? null : 0) : Math.max(LIMIT[k][0], Math.min(LIMIT[k][1], Number(el.value) || 0));
            });
            state.prefs.rpRewrite = next;
            prefsDirty = true;
          }
        } else if (curTab === 'write') {
          if ($('rphInpPendingOoc')) room.pendingOoc = $('rphInpPendingOoc').value.trim();
        } else if (curTab === 'talk') {
          if ($('rphInpCoachMemo')) room.coachCharacterMemo = $('rphInpCoachMemo').value;
          if ($('rphSelCoachEngine')) {
            state.prefs.rpCoachEngine = $('rphSelCoachEngine').value;
            prefsDirty = true;
          }
        } else if (curTab === 'tools') {
          if ($('rphSwCopyOnBranch')) {
            state.prefs.rpCopyMemoryOnBranch = $('rphSwCopyOnBranch').checked;
            prefsDirty = true;
          }
        } else if (curTab === 'settings') {
          if ($('rphSetApiAuxModel')) {
            state.prefs.rpSummarizerModel = $('rphSetApiAuxModel').value;
            prefsDirty = true;
          }
          if ($('rphSetWebSite')) {
            state.prefs.rpSummarizerModel = $('rphSetWebSite').value;
            prefsDirty = true;
          }
          if ($('rphSetRecentBridge')) {
            room.rpFlags.useRecentBridge = $('rphSetRecentBridge').checked;
          }
          if ($('rphSetEnPack')) {
            state.prefs.rpEnPackEnabled = $('rphSetEnPack').checked;
            prefsDirty = true;
          }
          if ($('rphSetVoiceGuard')) {
            GDS.setTuning(state.prefs, { antiRepeat: $('rphSetVoiceGuard').checked });
            prefsDirty = true;
          }
        }

        if (prefsDirty) await savePrefs();
        if (memState() !== memWas) mem.updatedAt = Date.now();
        await S.saveRoom(room);
        setVerSaved('저장됨');
        if (updateRoomUi && state.nav === 'chatroom') renderActiveChatRoom();
      };

      const scheduleDebouncedAutoSave = () => {
        setVerSaved('저장 중…');
        clearTimeout(autoSaveTimer);
        autoSaveTimer = setTimeout(() => {
          collectRphDraft({ updateRoomUi: true }).catch(() => {});
        }, 320);
      };

      const onRphKeyDown = (ev) => {
        if (!$('modalRoot') || $('modalRoot').hidden) {
          window.removeEventListener('keydown', onRphKeyDown);
          return;
        }
        // 하위 모달(API 설정 등)이 스택 상단에 열려 있을 때는 대기
        if (!document.querySelector('#modalRoot > .rph-sw-shell')) return;
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
          ev.preventDefault();
          $('rphGlobalSearchInp')?.focus();
          $('rphGlobalSearchInp')?.select();
        }
      };
      if (state._rphKeyHandler) {
        window.removeEventListener('keydown', state._rphKeyHandler);
      }
      state._rphKeyHandler = onRphKeyDown;
      window.addEventListener('keydown', onRphKeyDown);

      document.querySelectorAll('#modalRoot > .rph-sw-shell [data-close-modal]').forEach((btn) => {
        btn.onclick = () => closeModal();
      });

      document
        .querySelectorAll('.rph-sw-body textarea.sw-inp, .rph-sw-body input[type="text"].sw-inp, .rph-sw-body input:not([type]).sw-inp')
        .forEach((el) => {
          if (
            el.id === 'rphInpCoachQ' ||
            el.id === 'rphTalkManualReplyInp' ||
            el.id === 'rphNewOocCat' ||
            el.id === 'rphNewOocLbl' ||
            el.id === 'rphNewOocTxt'
          ) {
            return;
          }
          el.addEventListener('input', scheduleDebouncedAutoSave);
        });

      // 전역 기록 검색 (Ctrl+K)
      const gSearchInp = $('rphGlobalSearchInp');
      if (gSearchInp) {
        gSearchInp.oninput = (ev) => {
          globalSearchQ = ev.target.value || '';
          const pos = ev.target.selectionStart;
          paintRph();
          const nextEl = $('rphGlobalSearchInp');
          if (nextEl) {
            nextEl.focus();
            try { nextEl.setSelectionRange(pos, pos); } catch (_) {}
          }
        };
      }
      document.querySelectorAll('[data-rph-shit]').forEach((btn) => {
        btn.onclick = async () => {
          const hit = searchHits[Number(btn.dataset.rphShit)];
          if (!hit) return;
          await collectRphDraft();
          globalSearchQ = '';
          mobMoreOpen = false;
          if (hit.tab === 'relations') {
            curTab = 'cognition';
            cogViewMode = 'list';
            cogSub = hit.subtab === 'speech' ? 'speech' : hit.subtab === 'feeling' ? 'relationships' : hit.subtab === 'chars' ? 'chars' : 'people';
          } else if (hit.tab === 'memory') {
            curTab = 'memory';
            memSub = hit.subtab === 'situation' ? 'state' : hit.subtab || 'state';
          } else {
            curTab = hit.tab || 'check';
          }
          paintRph();
        };
      });

      // 모바일 하단 더보기 드로어
      $('rphBtnMobMoreToggle')?.addEventListener('click', () => {
        mobMoreOpen = !mobMoreOpen;
        paintRph();
      });
      $('rphMobBtnCloudSync')?.addEventListener('click', async () => {
        mobMoreOpen = false;
        await collectRphDraft({ updateRoomUi: true });
        if (!S.isAnyCloudReady()) {
          openSettingsModal('data');
          return;
        }
        toast('클라우드 동기화 중…');
        try {
          await S.syncAllWithCloud();
          await reloadAllData();
          paintRph();
          toast('동기화가 완료되었습니다.');
        } catch (err) {
          toast(err.message || '동기화 오류', 'err');
        }
      });

      $('rphBtnRenameRoomSide')?.addEventListener('click', async () => {
        await collectRphDraft();
        const next = prompt('채팅방 이름을 입력해 주세요.', cleanRoomName);
        if (next && next.trim()) {
          room.title = next.trim();
          await S.saveRoom(room);
          renderSidebarAndCounts();
          renderActiveChatRoom();
          paintRph();
        }
      });

      $('rphTbRunNow')?.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        await collectRphDraft();
        runScopeMenuOpen = !runScopeMenuOpen;
        paintRph();
      });
      document.querySelectorAll('[data-rph-run-scope]').forEach((b) => {
        b.onclick = async (ev) => {
          ev.stopPropagation();
          const pickedScope = b.dataset.rphRunScope || 'all';
          runScopeMenuOpen = false;
          paintRph();
          await runSummaryNow('rphBtnAutoSumNow', 'check', { scope: pickedScope });
        };
      });
      $('rphBtnOpenGuideSide')?.addEventListener('click', () => {
        openModal(
          `<div class="modal-sheet" style="max-width:480px">
            <div class="modal-header">
              <h2>RP 도우미 사용법</h2>
              <button type="button" class="tbtn icon" data-close-modal>✕</button>
            </div>
            <div class="modal-content" style="gap:10px;font-size:13.5px;line-height:1.6">
              <div class="sub-card"><strong>1. 빠른 제어창과 전체 창</strong><div class="sub small" style="margin-top:4px">채팅 입력창의 기억 아이콘을 <b>일반 클릭</b>하면 빠른 제어창이 열리고, <b>길게 누르면</b> 전체 스튜디오 창이 바로 열립니다.</div></div>
              <div class="sub-card"><strong>2. 기억·인물 주기 분리</strong><div class="sub small" style="margin-top:4px">API 연결 기준 인물·관계는 기본 <b>2턴</b>마다, 기억·사건은 기본 <b>4턴</b>마다 자동 정리됩니다. 상단 [지금 정리]에서 전체 / 기억만 / 인물만을 골라 실행할 수도 있습니다.</div></div>
              <div class="sub-card"><strong>3. 캐시 보존형 기억 전달</strong><div class="sub small" style="margin-top:4px">저장된 전체 기억을 보존하면서 현재 대화와 관련된 기억만 선별해 직전 AI 답변 사본에 담아 보내므로 프롬프트 캐시가 깨지지 않습니다.</div></div>
            </div>
            <div class="modal-footer"><button type="button" class="btn primary" style="width:100%" data-close-modal>확인</button></div>
          </div>`,
          { key: 'rph-guide-sheet' }
        );
      });

      // PC 전용 창 이동(드래그) 및 우하단 리사이즈 핸들 (모바일 <= 768px 에서는 고정하지 않음)
      const shellEl = $('rphStudioShell');
      const dragBar = shellEl?.querySelector('[data-rph-drag]');
      if (shellEl && dragBar && window.innerWidth > 768) {
        dragBar.onmousedown = (ev) => {
          if (ev.button !== 0 || ev.target.closest('button, input, select, a')) return;
          const rect = shellEl.getBoundingClientRect();
          const startX = ev.clientX;
          const startY = ev.clientY;
          rphWinPos = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
          const onMove = (mv) => {
            rphWinPos.left = Math.max(8, Math.min(window.innerWidth - 120, rect.left + (mv.clientX - startX)));
            rphWinPos.top = Math.max(8, Math.min(window.innerHeight - 80, rect.top + (mv.clientY - startY)));
            shellEl.style.position = 'fixed';
            shellEl.style.margin = '0';
            shellEl.style.left = `${Math.round(rphWinPos.left)}px`;
            shellEl.style.top = `${Math.round(rphWinPos.top)}px`;
            shellEl.style.width = `${Math.round(rphWinPos.width)}px`;
            shellEl.style.height = `${Math.round(rphWinPos.height)}px`;
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };
      }
      const gripEl = $('rphResizeGrip');
      if (shellEl && gripEl && window.innerWidth > 768) {
        gripEl.onmousedown = (ev) => {
          if (ev.button !== 0) return;
          ev.preventDefault();
          ev.stopPropagation();
          const rect = shellEl.getBoundingClientRect();
          const startX = ev.clientX;
          const startY = ev.clientY;
          rphWinPos = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
          const onMove = (mv) => {
            rphWinPos.width = Math.max(580, Math.min(window.innerWidth - rect.left - 8, rect.width + (mv.clientX - startX)));
            rphWinPos.height = Math.max(420, Math.min(window.innerHeight - rect.top - 8, rect.height + (mv.clientY - startY)));
            shellEl.style.position = 'fixed';
            shellEl.style.margin = '0';
            shellEl.style.left = `${Math.round(rphWinPos.left)}px`;
            shellEl.style.top = `${Math.round(rphWinPos.top)}px`;
            shellEl.style.width = `${Math.round(rphWinPos.width)}px`;
            shellEl.style.height = `${Math.round(rphWinPos.height)}px`;
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };
      }
      $('rphTbGoTools')?.addEventListener('click', async () => {
        await collectRphDraft();
        curTab = 'tools';
        mobMoreOpen = false;
        paintRph();
      });
      $('rphTbGoLink')?.addEventListener('click', async () => {
        await collectRphDraft();
        curTab = 'settings';
        setSub = 'link';
        mobMoreOpen = false;
        paintRph();
      });

      document.querySelectorAll('[data-rphtab]').forEach((b) => {
        b.onclick = async () => {
          if (coachBusyAbort) {
            coachBusyAbort.abort();
            coachBusyAbort = null;
          }
          await collectRphDraft({ updateRoomUi: true });
          curTab = b.dataset.rphtab;
          mobMoreOpen = false;
          paintRph();
        };
      });

      document.querySelectorAll('[data-rph-jump]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft({ updateRoomUi: true });
          curTab = b.dataset.rphJump;
          const sub = b.dataset.rphJumpsub || '';
          if (curTab === 'memory' && sub) memSub = sub;
          if (curTab === 'cognition' && sub) cogSub = sub;
          if (curTab === 'bridge' && sub) bridgeSub = sub;
          if (curTab === 'settings' && sub) setSub = sub;
          mobMoreOpen = false;
          paintRph();
        };
      });

      document.querySelectorAll('[data-rph-memsub]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          memSub = b.dataset.rphMemsub;
          paintRph();
        };
      });
      document.querySelectorAll('[data-rph-cogsub]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          cogSub = b.dataset.rphCogsub;
          paintRph();
        };
      });
      document.querySelectorAll('[data-cog-view]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          cogViewMode = b.dataset.cogView;
          paintRph();
        };
      });
      document.querySelectorAll('[data-rph-bridgesub]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          bridgeSub = b.dataset.rphBridgesub;
          paintRph();
        };
      });
      document.querySelectorAll('[data-rph-setsub]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          setSub = b.dataset.rphSetsub;
          paintRph();
        };
      });

      // 복선 / 약속 공통 바인딩 (threads 탭 및 기억 > 복선 서브탭 공통)
      const bindThreadsEvents = () => {
        $('rphToggleLockThreads')?.addEventListener('click', async () => {
          await collectRphDraft();
          mem.userLockedFields = mem.userLockedFields || {};
          mem.userLockedFields.foreshadowing = !mem.userLockedFields.foreshadowing;
          await S.saveRoom(room);
          paintRph();
        });
        $('rphToggleThreadMode')?.addEventListener('click', async () => {
          await collectRphDraft();
          threadTextMode = !threadTextMode;
          paintRph();
        });
        document.querySelectorAll('[data-th-filter]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            threadFilter = b.dataset.thFilter;
            paintRph();
          };
        });
        $('rphBtnAddThreadCard')?.addEventListener('click', async () => {
          await collectRphDraft();
          threadFilter = 'open';
          mem.threadsList.unshift({
            id: S.uid('th'),
            kind: 'foreshadow',
            title: '',
            detail: '',
            who: [],
            due: '',
            status: 'open',
            enabled: true,
            pinned: false,
            userEdited: true,
          });
          await S.saveRoom(room);
          paintRph();
        });
        document.querySelectorAll('[data-th-on], [data-th-kind]').forEach((el) => {
          el.onchange = async () => {
            await collectRphDraft({ updateRoomUi: true });
          };
        });
        document.querySelectorAll('[data-th-pin]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const th = mem.threadsList[Number(b.dataset.thPin)];
            if (!th) return;
            th.pinned = !th.pinned;
            await S.saveRoom(room);
            paintRph();
          };
        });
        document.querySelectorAll('[data-th-close]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const th = mem.threadsList[Number(b.dataset.thClose)];
            if (!th) return;
            th.status = th.status === 'closed' ? 'open' : 'closed';
            th.closedType = th.status === 'closed' ? '회수' : '';
            th.userEdited = true;
            mem.foreshadowing = RP.formatThreadsToText(mem.threadsList, { includeClosed: false });
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
          };
        });
        document.querySelectorAll('[data-th-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            mem.threadsList.splice(Number(b.dataset.thDel), 1);
            mem.foreshadowing = RP.formatThreadsToText(mem.threadsList, { includeClosed: false });
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
          };
        });
      };

      if (curTab === 'check') {
        ['rphSwMaster', 'rphSwCards', 'rphSwSit', 'rphSwRecentBridge', 'rphSwRel', 'rphSwSpeech', 'rphSwFacts', 'rphSwThreads', 'rphSwTimeline', 'rphSwChars', 'rphSwExtra', 'rphSwLore', 'rphSwNote', 'rphSwCommonRules', 'rphSwRoomAuto'].forEach(
          (swId) => {
            $(swId)?.addEventListener('change', async () => {
              await collectRphDraft({ updateRoomUi: true });
              paintRph();
            });
          }
        );
        document.querySelectorAll('[data-rph-cap]').forEach((b) => {
          b.onclick = async () => {
            state.prefs.rpMainBudgetChars = Number(b.dataset.rphCap) || 50000;
            await savePrefs();
            renderActiveChatRoom();
            paintRph();
          };
        });
        $('rphInpMainCap')?.addEventListener('change', async () => {
          await collectRphDraft({ updateRoomUi: true });
          paintRph();
        });
        document.querySelectorAll('[data-rph-sentlist]').forEach((b) => {
          b.onclick = () => {
            sentListView = sentListView === b.dataset.rphSentlist ? '' : b.dataset.rphSentlist;
            paintRph();
          };
        });
        document.querySelectorAll('[data-rph-preview]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const k = b.dataset.rphPreview;
            expandedPreviewKey = expandedPreviewKey === k ? '' : k;
            paintRph();
          };
        });
        $('rphBtnOpenManualSheet')?.addEventListener('click', async () => {
          await collectRphDraft();
          openManualZeroSummaryModal({
            story,
            room,
            persona,
            onApplied: () => openRpHelperModal('check'),
          });
        });
        $('rphBtnAutoSumNow')?.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          await collectRphDraft();
          openPopoverNear(
            $('rphBtnAutoSumNow'),
            `<div style="display:flex;flex-direction:column;gap:2px">
              <button type="button" class="nav-btn" data-pop-run-scope="all">기억과 인물 지금 정리 (전체)</button>
              <button type="button" class="nav-btn" data-pop-run-scope="memory">기억만 정리</button>
              <button type="button" class="nav-btn" data-pop-run-scope="observe">인물만 정리</button>
            </div>`,
            { compact: true, widthHint: 210 }
          );
          document.querySelectorAll('[data-pop-run-scope]').forEach((b) => {
            b.onclick = async () => {
              const sc = b.dataset.popRunScope || 'all';
              closePopover();
              await runSummaryNow('rphBtnAutoSumNow', 'check', { scope: sc });
            };
          });
        });
      }

      if (curTab === 'memory') {
        $('rphMemSitToggle')?.addEventListener('change', async () => {
          await collectRphDraft({ updateRoomUi: true });
          paintRph();
        });
        $('rphToggleLockSit')?.addEventListener('click', async () => {
          await collectRphDraft();
          mem.userLockedFields = mem.userLockedFields || {};
          mem.userLockedFields.currentSituation = !mem.userLockedFields.currentSituation;
          await S.saveRoom(room);
          paintRph();
        });
        $('rphToggleLockLog')?.addEventListener('click', async () => {
          await collectRphDraft();
          mem.userLockedFields = mem.userLockedFields || {};
          mem.userLockedFields.eventLog = !mem.userLockedFields.eventLog;
          await S.saveRoom(room);
          paintRph();
        });
        $('rphMemHistory')?.addEventListener('click', async () => {
          await collectRphDraft();
          openMemoryHistoryModal(room, () => paintRph());
        });
        $('rphMemGoAutoSet')?.addEventListener('click', async () => {
          await collectRphDraft();
          curTab = 'settings';
          setSub = 'auto';
          paintRph();
        });
        $('rphBtnRunMemNow')?.addEventListener('click', async () => {
          await collectRphDraft();
          await runSummaryNow('rphBtnRunMemNow', 'memory', { scope: 'memory' });
        });
        if (memSub === 'threads') bindThreadsEvents();
        if (memSub === 'timeline') {
          $('rphToggleTimelineMode')?.addEventListener('click', async () => {
            await collectRphDraft();
            timelineTextMode = !timelineTextMode;
            paintRph();
          });
          $('rphBtnAddTimelineRow')?.addEventListener('click', async () => {
            await collectRphDraft();
            mem.timelineList.push({
              id: S.uid('tl'),
              round: '',
              when: '',
              title: '',
              line: '',
              enabled: true,
              userEdited: true,
            });
            await S.saveRoom(room);
            paintRph();
          });
          document.querySelectorAll('[data-tl-on]').forEach((chk) => {
            chk.onchange = async () => {
              await collectRphDraft({ updateRoomUi: true });
            };
          });
          document.querySelectorAll('[data-tl-del]').forEach((b) => {
            b.onclick = async () => {
              await collectRphDraft();
              mem.timelineList.splice(Number(b.dataset.tlDel), 1);
              mem.timeline = RP.formatTimelineToText(mem.timelineList);
              await S.saveRoom(room);
              paintRph();
            };
          });
        }
        if (memSub === 'extra') {
          $('rphBtnAddExtraRule')?.addEventListener('click', async () => {
            await collectRphDraft();
            room.extraRules.unshift({ id: S.uid('ex'), title: '', content: '', retentionTurns: 0, enabled: true });
            await S.saveRoom(room);
            paintRph();
          });
          document.querySelectorAll('[data-exrule-on]').forEach((chk) => {
            chk.onchange = async () => {
              await collectRphDraft({ updateRoomUi: true });
              paintRph();
            };
          });
          document.querySelectorAll('[data-exrule-del]').forEach((b) => {
            b.onclick = async () => {
              await collectRphDraft();
              room.extraRules.splice(Number(b.dataset.exruleDel), 1);
              await S.saveRoom(room);
              renderActiveChatRoom();
              paintRph();
            };
          });
        }
        $('rphBtnAddCard')?.addEventListener('click', async () => {
          await collectRphDraft();
          cardSearchQ = '';
          mem.summaryCards.unshift({
            id: S.uid('ltm'),
            title: '',
            summary: '',
            enabled: true,
            pinned: false,
            userEdited: true,
            updatedAt: Date.now(),
          });
          await S.saveRoom(room);
          paintRph();
        });
        $('rphInpCardSearch')?.addEventListener('input', (e) => {
          cardSearchQ = e.target.value || '';
          const qLow = cardSearchQ.trim().toLowerCase();
          let visCnt = 0;
          document.querySelectorAll('[data-ltm-card-row]').forEach((row) => {
            const idx = row.dataset.ltmCardRow;
            const tVal = (row.querySelector(`[data-ltm-title="${idx}"]`)?.value || '').toLowerCase();
            const sVal = (row.querySelector(`[data-ltm-sum="${idx}"]`)?.value || '').toLowerCase();
            const match = !qLow || tVal.includes(qLow) || sVal.includes(qLow);
            row.hidden = !match;
            if (match) visCnt++;
          });
          const emptyRow = $('rphCardSearchEmptyRow');
          if (emptyRow) emptyRow.hidden = visCnt > 0;
        });
        document.querySelectorAll('[data-ltm-pin]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const targetCard = mem.summaryCards[Number(b.dataset.ltmPin)];
            if (!targetCard) return;
            targetCard.pinned = !targetCard.pinned;
            targetCard.updatedAt = Date.now();
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
          };
        });
        document.querySelectorAll('[data-ltm-on]').forEach((chk) => {
          chk.onchange = async () => {
            await collectRphDraft({ updateRoomUi: true });
            paintRph();
          };
        });
        document.querySelectorAll('[data-ltm-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            S.markDeleted(room, { cards: mem.summaryCards.splice(Number(b.dataset.ltmDel), 1) });
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
          };
        });
      }

      if (curTab === 'lore') {
        $('rphLoreMasterToggle')?.addEventListener('change', async () => {
          await collectRphDraft({ updateRoomUi: true });
          paintRph();
        });
        $('rphInpLoreSearch')?.addEventListener('input', (ev) => {
          loreSearchQ = ev.target.value || '';
          const pos = ev.target.selectionStart;
          paintRph();
          const el = $('rphInpLoreSearch');
          if (el) {
            el.focus();
            try { el.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
        $('rphBtnImportLorePack')?.addEventListener('click', () => $('rphInpLorePackFile')?.click());
        $('rphInpLorePackFile')?.addEventListener('change', async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          await collectRphDraft();
          await handleRpHelperFileImport(f, room, () => paintRph());
        });
        $('rphBtnExportLorePack')?.addEventListener('click', async () => {
          await collectRphDraft();
          const packObj = RP.buildLorePackJson({ room, story, cards: room.lorebook });
          const safeTitle = String(cleanRoomName || '대화방').replace(/[\\/:*?"<>|]/g, '_');
          downloadBlobFile(JSON.stringify(packObj, null, 2), `자료집팩_${safeTitle}.json`, 'application/json;charset=utf-8');
          toast('자료집 팩(.json)을 내보냈습니다.');
        });
        $('rphBtnLoreConvert')?.addEventListener('click', async () => {
          await collectRphDraft();
          openLoreConvertModal({ room, story, onReturn: () => paintRph() });
        });
        $('rphBtnAddLore')?.addEventListener('click', async () => {
          await collectRphDraft();
          loreSearchQ = '';
          room.lorebook.unshift({ id: S.uid('lore'), title: '', type: 'lore', anchor: false, keywords: [], body: '', enabled: true });
          await S.saveRoom(room);
          paintRph();
        });
        document.querySelectorAll('[data-rlore-on], [data-rlore-type], [data-rlore-anchor]').forEach((el) => {
          el.onchange = async () => {
            await collectRphDraft({ updateRoomUi: true });
            paintRph();
          };
        });
        document.querySelectorAll('[data-rlore-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            room.lorebook.splice(Number(b.dataset.rloreDel), 1);
            await S.saveRoom(room);
            paintRph();
          };
        });
      }

      if (curTab === 'cognition') {
        $('rphCogMasterToggle')?.addEventListener('change', async () => {
          await collectRphDraft({ updateRoomUi: true });
          paintRph();
        });
        $('rphBtnProfileFill')?.addEventListener('click', async () => {
          await collectRphDraft();
          openProfileFillModal({ room, story, onReturn: () => paintRph() });
        });
        $('rphBtnRunCogNow')?.addEventListener('click', async () => {
          await collectRphDraft();
          await runSummaryNow('rphBtnRunCogNow', 'cognition', { scope: 'observe' });
        });
        $('rphBtnAddRel')?.addEventListener('click', async () => {
          await collectRphDraft();
          if (cogSub === 'speech') {
            mem.speechRows.push({ id: S.uid('speech'), from: '', to: persona.name, address: '', reg: '', note: '', userEdited: true });
            await S.saveRoom(room);
            paintRph();
            return;
          }
          mem.relations.push({
            id: S.uid('rel'),
            from: '',
            to: persona.name,
            relation: '',
            trajectory: '',
            unresolved: '',
            speech: '',
            knows: '',
            secrets: '',
            userEdited: true,
          });
          await S.saveRoom(room);
          paintRph();
        });
        $('rphBtnAddFact')?.addEventListener('click', async () => {
          await collectRphDraft();
          factEditId = S.uid('fact');
          mem.facts.push({ id: factEditId, title: '', statement: '', knows: [], doesNotKnow: [], concealments: [], enabled: true, userEdited: true });
          await S.saveRoom(room);
          paintRph();
        });
        const factAction = (sel, run) =>
          document.querySelectorAll(sel).forEach((b) => {
            b.onclick = async () => {
              await collectRphDraft();
              run(b);
              await S.saveRoom(room);
              paintRph();
            };
          });
        const factOpen = () => mem.facts.find((f) => f.id === factEditId);
        document.querySelectorAll('[data-rfk]').forEach((el) => {
            el.onchange = () => { el.nextElementSibling.hidden = !['misbelieves', 'knowsPart'].includes(el.value); };
          });
          factAction('[data-rfact-edit]', (b) => {
          const f = mem.facts[Number(b.dataset.rfactEdit)];
          if (!f.id) f.id = S.uid('fact');
          factEditId = factEditId === f.id ? '' : f.id;
        });
        factAction('[data-rfact-del]', (b) => mem.facts.splice(Number(b.dataset.rfactDel), 1));
        factAction('[data-rfc-del]', (b) => factOpen()?.concealments.splice(Number(b.dataset.rfcDel), 1));
        factAction('#rphBtnFactHide', () => {
          const f = factOpen();
          const hider = $('rphFactHider').value;
          const target = $('rphFactTarget').value;
          if (f && hider && target && hider !== target) f.concealments = [...(f.concealments || []), { hider, target, strategy: '숨김', scope: '', active: true }];
        });
        $('rphBtnAddActor')?.addEventListener('click', async () => {
          await collectRphDraft();
          mem.actors.push({ id: S.uid('act'), name: '', role: '', aliases: [], profile: '', isPlayer: false, userEdited: true });
          await S.saveRoom(room);
          paintRph();
        });
        document.querySelectorAll('[data-ract-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            mem.actors.splice(Number(b.dataset.ractDel), 1);
            await S.saveRoom(room);
            paintRph();
          };
        });
        $('rphBtnAddCharSlot')?.addEventListener('click', async () => {
          await collectRphDraft();
          room.characterSlots.push({ id: S.uid('cs'), title: '', keywords: [], content: '', alwaysOn: true, enabled: true });
          await S.saveRoom(room);
          paintRph();
        });
        document.querySelectorAll('[data-cslot-on], [data-cslot-mode]').forEach((el) => {
          el.onchange = async () => {
            await collectRphDraft({ updateRoomUi: true });
            paintRph();
          };
        });
        document.querySelectorAll('[data-cslot-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            room.characterSlots.splice(Number(b.dataset.cslotDel), 1);
            await S.saveRoom(room);
            paintRph();
          };
        });
        document.querySelectorAll('[data-rrel-pin]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const targetRel = mem.relations[Number(b.dataset.rrelPin)];
            if (!targetRel) return;
            targetRel.pinned = !targetRel.pinned;
            await S.saveRoom(room);
            paintRph();
          };
        });
        document.querySelectorAll('[data-rrel-on]').forEach((chk) => {
          chk.onchange = async () => {
            await collectRphDraft({ updateRoomUi: true });
            paintRph();
          };
        });
        document.querySelectorAll('[data-rsp-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            const [gone] = mem.speechRows.splice(Number(b.dataset.rspDel), 1);
            for (const r of mem.relations) if (r?.speech && r.from === gone?.from && r.to === gone?.to) r.speech = '';
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
          };
        });
        document.querySelectorAll('[data-rrel-del]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            mem.relations.splice(Number(b.dataset.rrelDel), 1);
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
          };
        });
      }

      if (curTab === 'threads') {
        bindThreadsEvents();
      }

      if (curTab === 'bridge') {
        document.querySelectorAll('[data-rph-tune], #rphSelTuningMode, #rphSelImgRule, #rphSwLead, #rphSwRwAuto, #rphSelRwEngine, [data-rph-rwset]').forEach((el) => {
          el.addEventListener('change', async () => {
            await collectRphDraft({ updateRoomUi: true });
            if (['rphSelTuningMode', 'rphSwLead', 'rphSwRwAuto'].includes(el.id) || el.dataset.rphRwset) paintRph();
          });
        });
        document.querySelectorAll('[data-rph-tune-edit]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            window.DearestRphSheets.openTuning(b.dataset.rphTuneEdit, () => paintRph());
          };
        });
        document.querySelectorAll('[data-rph-sentpreview]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft({ updateRoomUi: true });
            curTab = 'check';
            expandedPreviewKey = 'full_xml';
            paintRph();
            document.querySelector('[data-rph-preview="full_xml"]')?.scrollIntoView({ block: 'start' });
          };
        });
        $('rphBtnNotesExport')?.addEventListener('click', async () => {
          await collectRphDraft();
          downloadBlobFile(JSON.stringify(window.DearestRphSheets.exportNotes(), null, 2), `RP도우미_채팅모델_추가노트_${Date.now()}.json`);
          toast('추가 노트 · 문체 지침 백업 파일을 저장했어요. (API 키는 포함되지 않아요)');
        });
        $('rphBtnNotesImport')?.addEventListener('click', () => {
          const inp = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
          inp.onchange = async () => {
            const file = inp.files?.[0];
            if (!file) return;
            try {
              if (file.size > 10 * 1024 * 1024) throw new Error('10MB보다 큰 파일이에요.');
              const changed = window.DearestRphSheets.importNotes(JSON.parse(await file.text()));
              await savePrefs();
              for (const r of changed) await S.saveRoom(r);
              paintRph();
              toast('추가 노트 · 문체 지침 백업을 불러왔어요.');
            } catch (err) {
              toast(`불러오지 못했어요: ${err.message}`, 'err', 5000);
            }
          };
          inp.click();
        });
        $('rphBtnRwGuide')?.addEventListener('click', async () => {
          await collectRphDraft();
          rwGuideOpen = !rwGuideOpen;
          paintRph();
        });
        $('rphBtnRwAdv')?.addEventListener('click', async () => {
          await collectRphDraft();
          rwAdvOpen = !rwAdvOpen;
          paintRph();
        });
        document.querySelectorAll('[data-rph-rwlv]').forEach((b) => {
          b.onclick = async () => {
            rwPickLevel = Number(b.dataset.rphRwlv) || 3;
            await collectRphDraft();
            paintRph();
          };
        });
        document.querySelectorAll('[data-rph-rwhint]').forEach((b) => {
          b.onclick = () => {
            const hit = (RP.REWRITE_HINT_CHIPS || []).find((x) => x[0] === b.dataset.rphRwhint);
            const inp = $('rphInpRwDirInline');
            if (!hit || !inp) return;
            rwDirDraft = inp.value.trim() ? `${inp.value.trim()} / ${hit[2]}` : hit[2];
            inp.value = rwDirDraft;
            inp.focus();
          };
        });
        $('rphBtnClearRwDir')?.addEventListener('click', () => {
          rwDirDraft = '';
          paintRph();
        });
        const runInlineRewrite = async () => {
          const tIdx = (room.turns || []).length - 1;
          if (tIdx < 0) return;
          if (!hasAnyLlmKey()) {
            toast('먼저 [설정 > API]에서 OpenRouter API 키를 등록해 주세요.', 'warn');
            openSettingsModal('api');
            return;
          }
          const dir = ($('rphInpRwDirInline')?.value || rwDirDraft || '').trim();
          await collectRphDraft();
          window.removeEventListener('keydown', onRphKeyDown);
          closeModal();
          await runRewriteOnTurn({ room, story, persona, turnIdx: tIdx, level: rwPickLevel, direction: dir });
        };
        $('rphBtnExecRwInline')?.addEventListener('click', runInlineRewrite);
        $('rphInpRwDirInline')?.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' && !ev.isComposing) {
            ev.preventDefault();
            runInlineRewrite();
          }
        });
        $('rphBtnManualWebRw')?.addEventListener('click', async () => {
          const tIdx = (room.turns || []).length - 1;
          if (tIdx < 0) return;
          const dir = ($('rphInpRwDirInline')?.value || rwDirDraft || '').trim();
          const kitText = RP.buildManualRewriteKit({ story, room, persona, prefs: state.prefs, turnIndex: tIdx, level: rwPickLevel, direction: dir });
          try { await navigator.clipboard.writeText(kitText); } catch (_) {}
          openModal(`
            <div class="modal-sheet wide" style="max-width:580px">
              <div class="modal-header">
                <h2>웹 복붙 / TXT로 다시 쓰기 (0원)</h2>
                <button type="button" class="tbtn icon" data-close-modal>✕</button>
              </div>
              <div class="modal-content" style="gap:10px">
                <div class="sub small">다시 쓰기 요청문을 클립보드에 복사했습니다. 구독 중인 웹 AI에 붙여넣고 나온 새 본문을 아래에 붙여넣으면 새 버전으로 추가됩니다.</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn sm primary" id="btnCopyManRw">요청문 다시 복사</button>
                  <button type="button" class="btn sm" id="btnTxtManRw">.txt 받기</button>
                  <a href="https://chatgpt.com/" target="_blank" rel="noopener" class="btn sm soft">ChatGPT ↗</a>
                  <a href="https://gemini.google.com/app" target="_blank" rel="noopener" class="btn sm soft">Gemini ↗</a>
                  <a href="https://claude.ai/new" target="_blank" rel="noopener" class="btn sm soft">Claude ↗</a>
                </div>
                <textarea class="inp" id="inpManRwBody" rows="9" placeholder="웹 AI가 새로 쓴 본문을 여기에 붙여넣어 주세요."></textarea>
              </div>
              <div class="modal-footer" style="gap:8px">
                <button type="button" class="btn" id="btnBackManRw">돌아가기</button>
                <button type="button" class="btn primary" id="btnApplyManRw">새 버전으로 반영</button>
              </div>
            </div>`);
          $('btnBackManRw').onclick = () => openRpHelperModal('bridge');
          $('btnCopyManRw').onclick = async () => { try { await navigator.clipboard.writeText(kitText); toast('복사했습니다.'); } catch (_) {} };
          $('btnTxtManRw').onclick = () => downloadBlobFile(kitText, `다시쓰기_${tIdx}턴.txt`, 'text/plain;charset=utf-8');
          $('btnApplyManRw').onclick = async () => {
            const txt = ($('inpManRwBody')?.value || '').trim();
            if (!txt) return;
            const turn = room.turns[tIdx];
            turn.replies.push({ id: S.uid('rep'), content: txt, model: `수동 다시쓰기 (${rwPickLevel}단계)`, createdAt: Date.now(), illustrations: [] });
            turn.activeIdx = turn.replies.length - 1;
            await S.saveRoom(room);
            closeModal();
            renderActiveChatRoom();
            toast('새 버전으로 반영했습니다.');
          };
        });
        $('rphBtnOpenLastRewrite')?.addEventListener('click', async () => {
          await collectRphDraft();
          window.removeEventListener('keydown', onRphKeyDown);
          openRewriteModal((room.turns || []).length - 1, rwDirDraft);
        });
        document.querySelectorAll('[data-rph-verdiff]').forEach((b) => {
          b.onclick = () => openVersionDiffModal(room.turns[Number(b.dataset.rphVerdiff)], () => paintRph());
        });
        document.querySelectorAll('[data-rph-pick-ver]').forEach((b) => {
          b.onclick = async () => {
            const [ti, ri] = b.dataset.rphPickVer.split(':').map(Number);
            if (room.turns[ti]) {
              room.turns[ti].activeIdx = ri;
              await S.saveRoom(room);
              renderActiveChatRoom();
              paintRph();
              toast(`${ti}턴 답변을 버전 ${ri + 1}(으)로 전환했습니다.`);
            }
          };
        });
      }

      if (curTab === 'write') {
        const SH = window.DearestRphSheets;
        const OOC = window.DearestRphOriginals.ooc;
        const snipOf = (id) => SH.snippets(state.prefs).find((x) => x.id === id);
        const fillChat = (text) => {
          const inp = $('chatInput');
          inp.value = text;
          inp.dispatchEvent(new Event('input'));
        };

        $('rphWritePolishInTalk')?.addEventListener('click', async () => {
          await collectRphDraft();
          curTab = 'talk';
          paintRph();
          setTimeout(() => {
            document.querySelector('[data-coach-quick="polish"]')?.click();
          }, 30);
        });
        $('rphWriteExtractOoc')?.addEventListener('click', async () => {
          const inp = $('chatInput');
          const cur = (inp?.value || '').trim();
          if (!cur) {
            toast('채팅 입력창에 작성 중인 글이 없습니다.', 'warn');
            return;
          }
          let next = OOC.normalize(cur, { convertVisibleOoc: true });
          if (next === cur && !cur.includes('[//]: #') && !/["“”*]/.test(cur)) next = OOC.hide(cur);
          if (next === cur) {
            toast('이미 말풍선 숨김 형식이거나 변환할 (OOC: …) 줄이 없어요.', 'warn');
            return;
          }
          fillChat(next);
          toast('입력창의 OOC 지시문을 말풍선에 안 보이게 바꿨어요.');
        });

        $('rphDraftRestore')?.addEventListener('click', async () => {
          let txt = '';
          try { txt = localStorage.getItem(`dearest_draft_${room.id}`) || ''; } catch (_) {}
          await collectRphDraft();
          window.removeEventListener('keydown', onRphKeyDown);
          closeModal();
          const inp = $('chatInput');
          if (inp && txt) {
            inp.value = txt;
            inp.dispatchEvent(new Event('input'));
            inp.focus();
            toast('자동 보관된 글을 입력창에 복원했습니다.');
          }
        });
        $('rphDraftCopy')?.addEventListener('click', async () => {
          let txt = ($('chatInput')?.value || '').trim();
          if (!txt) {
            try { txt = (localStorage.getItem(`dearest_draft_${room.id}`) || '').trim(); } catch (_) {}
          }
          if (!txt) return;
          try {
            await navigator.clipboard.writeText(txt);
            toast('보관된 글을 클립보드에 복사했습니다.');
          } catch (_) {}
        });
        $('rphDraftClear')?.addEventListener('click', () => {
          try { localStorage.removeItem(`dearest_draft_${room.id}`); } catch (_) {}
          if ($('chatInput')) {
            $('chatInput').value = '';
            $('chatInput').style.height = 'auto';
          }
          paintRph();
          toast('보관된 초안을 비웠습니다.');
        });

        $('rphInpOocSearch')?.addEventListener('input', (ev) => {
          oocSearchQ = ev.target.value || '';
          const pos = ev.target.selectionStart;
          paintRph();
          const el = $('rphInpOocSearch');
          if (el) {
            el.focus();
            try { el.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
        document.querySelectorAll('[data-ooc-cat]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            oocFilterCat = b.dataset.oocCat;
            paintRph();
          };
        });
        $('rphBtnClearPendingOoc')?.addEventListener('click', async () => {
          room.pendingOoc = '';
          if ($('rphInpPendingOoc')) $('rphInpPendingOoc').value = '';
          await S.saveRoom(room);
          renderActiveChatRoom();
          paintRph();
          toast('예약된 숨김 지시문을 비웠습니다.');
        });
        document.querySelectorAll('[data-rph-oocopt]').forEach((el) => {
          el.addEventListener('change', async () => {
            state.prefs[el.dataset.rphOocopt] = el.checked;
            await savePrefs();
            await collectRphDraft();
            paintRph();
          });
        });
        document.querySelectorAll('[data-snip-use]').forEach((b) => {
          b.onclick = async () => {
            const sn = snipOf(b.dataset.snipUse);
            const text = SH.snippetForUse(state.prefs, sn);
            fillChat(OOC.append($('chatInput').value, text));
            toast(text.startsWith('[//]:') ? `‘${sn.title}’ 지시문을 말풍선에 안 보이게 붙였어요.` : `‘${sn.title}’ 문구를 입력창에 붙였어요.`);
            if (window.innerWidth > 768) return;
            await collectRphDraft();
            window.removeEventListener('keydown', onRphKeyDown);
            closeModal();
            $('chatInput').focus({ preventScroll: true });
          };
        });
        document.querySelectorAll('[data-snip-copy]').forEach((b) => {
          b.onclick = async () => {
            try {
              await navigator.clipboard.writeText(SH.snippetForUse(state.prefs, snipOf(b.dataset.snipCopy)));
              toast('상용구를 복사했어요.');
            } catch (_) {
              toast('복사하지 못했어요.', 'err');
            }
          };
        });
        const editSnip = async (id) => {
          await collectRphDraft();
          SH.openSnippet(id, () => paintRph());
        };
        document.querySelectorAll('[data-snip-edit]').forEach((b) => {
          b.onclick = () => editSnip(b.dataset.snipEdit);
        });
        $('rphSnipNew')?.addEventListener('click', () => editSnip(''));
        document.querySelectorAll('[data-snip-every]').forEach((b) => {
          b.onclick = async () => {
            const sn = snipOf(b.dataset.snipEvery);
            const text = SH.snippetPreview(sn);
            room.extraRules = room.extraRules || [];
            if (!room.extraRules.some((e) => e.content === text)) {
              room.extraRules.push({ id: S.uid('ex'), title: sn.title, content: text, retentionTurns: 0, enabled: true });
              await S.saveRoom(room);
              renderActiveChatRoom();
              paintRph();
            }
            toast(`‘${sn.title}’ 문구를 이 방의 매 턴 고정 규칙으로 추가했습니다.`);
          };
        });
      }

      if (curTab === 'talk') {
        const streamBox = $('rphCoachStream');
        if (streamBox) streamBox.scrollTop = streamBox.scrollHeight;

        const coachTa = $('rphInpCoachQ');
        if (coachTa) {
          coachTa.addEventListener('input', () => {
            coachTa.style.height = 'auto';
            coachTa.style.height = `${Math.min(112, coachTa.scrollHeight)}px`;
          });
        }

        $('rphTalkToggleMe')?.addEventListener('click', async () => {
          await collectRphDraft();
          talkMeOpen = !talkMeOpen;
          paintRph();
        });
        $('rphTalkAiVoiceGen')?.addEventListener('click', async () => {
          if (!hasAnyLlmKey() && state.prefs.rpCoachEngine !== 'colab_zero') {
            toast('먼저 [설정 > API]에서 OpenRouter API 키를 등록해 주세요.', 'warn');
            return;
          }
          const btn = $('rphTalkAiVoiceGen');
          if (btn) {
            btn.disabled = true;
            btn.textContent = '분석 중…';
          }
          try {
            const memoOut = await RP.summarizeMyCharacterVoice({
              story,
              room,
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              currentMemo: $('rphInpCoachMemo')?.value || room.coachCharacterMemo || '',
            });
            room.coachCharacterMemo = memoOut;
            await S.saveRoom(room);
            paintRph();
            toast('내 캐릭터 말투 메모를 정리했습니다.');
          } catch (err) {
            toast(err.message || '말투 정리 실패', 'err');
            if (btn) {
              btn.disabled = false;
              btn.textContent = 'AI 말투 정리';
            }
          }
        });

        $('rphSelCoachEngine')?.addEventListener('change', async () => {
          await collectRphDraft();
          paintRph();
        });
        $('rphTalkToggleQuick')?.addEventListener('click', () => {
          talkQuickOpen = !talkQuickOpen;
          paintRph();
        });

        const openWebCoachPackage = async (qOverride = '') => {
          await collectRphDraft();
          const q = qOverride || ($('rphInpCoachQ')?.value || '').trim();
          const pkg = RP.buildManualCoachWebPackage({
            story,
            room,
            persona,
            question: q,
            composerDraft: ($('chatInput')?.value || '').trim(),
            prefs: state.prefs,
          });
          talkManualPkg = { prompt: pkg.fullText, question: q };
          try {
            await navigator.clipboard.writeText(pkg.fullText);
            toast('현재 설정·기억·최근 대화 묶음을 복사했습니다. 원하는 웹 AI 창을 열어 붙여넣어 주세요.');
          } catch (_) {}
          paintRph();
        };

        $('rphTalkOpenWebHero')?.addEventListener('click', () => openWebCoachPackage(''));
        $('rphTalkOpenWebBar')?.addEventListener('click', () => openWebCoachPackage(''));
        $('rphTalkCloseManual')?.addEventListener('click', () => {
          talkManualPkg = null;
          paintRph();
        });
        $('rphTalkManualCopy')?.addEventListener('click', async () => {
          if (!talkManualPkg?.prompt) return;
          try {
            await navigator.clipboard.writeText(talkManualPkg.prompt);
            toast('상담 프롬프트를 클립보드에 복사했습니다.');
          } catch (_) {}
        });
        $('rphTalkManualTxt')?.addEventListener('click', () => {
          if (!talkManualPkg?.prompt) return;
          const safeTitle = String(cleanRoomName || '대화방').replace(/[\\/:*?"<>|]/g, '_');
          downloadBlobFile(talkManualPkg.prompt, `RP상담_${safeTitle}.txt`, 'text/plain;charset=utf-8');
        });
        $('rphTalkManualApply')?.addEventListener('click', async () => {
          const pasted = ($('rphTalkManualReplyInp')?.value || '').trim();
          if (!pasted) {
            toast('웹 AI의 답변을 붙여넣어 주세요.', 'warn');
            return;
          }
          if (talkManualPkg?.question) {
            room.rpCoachMsgs.push({ role: 'me', text: talkManualPkg.question, ts: Date.now() });
          }
          room.rpCoachMsgs.push({ role: 'coach', text: pasted, via: '웹 AI 복붙 (0원)', ts: Date.now() });
          talkManualPkg = null;
          await S.saveRoom(room);
          paintRph();
        });

        const runCoachQuestion = async (qText) => {
          const q = String(qText || '').trim();
          if (!q) return;
          await collectRphDraft();
          const eng = state.prefs.rpCoachEngine || state.prefs.rpSummarizerModel || 'auto_cheap';
          if (eng === 'manual_copy') {
            await openWebCoachPackage(q);
            return;
          }
          const hasLiveAux = hasAnyLlmKey() || eng === 'colab_zero' || /_web$/.test(eng);
          if (!hasLiveAux) {
            await openWebCoachPackage(q);
            return;
          }

          room.rpCoachMsgs.push({ role: 'me', text: q, ts: Date.now() });
          const replyMsg = { role: 'coach', text: '상담 답변을 정리하고 있습니다…', via: '응답 생성 중…', ts: Date.now() };
          room.rpCoachMsgs.push(replyMsg);
          talkQuickOpen = false;
          const abortCtrl = new AbortController();
          coachBusyAbort = abortCtrl;
          paintRph();

          try {
            const res = await RP.askRpCoach({
              story,
              room: { ...room, rpCoachMsgs: room.rpCoachMsgs.slice(0, -2) },
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              question: q,
              composerDraft: ($('chatInput')?.value || '').trim(),
              engineOverride: eng,
              onChunk: (partial) => {
                replyMsg.text = partial;
                const sc = $('rphCoachStream');
                const lastBubble = sc?.querySelector('.sk-msg.coach:last-of-type .sk-bubble-coach');
                if (lastBubble) {
                  lastBubble.innerHTML = `<div class="sk-p">${esc(partial)}</div>`;
                  sc.scrollTop = sc.scrollHeight;
                }
              },
              signal: abortCtrl.signal,
            });
            replyMsg.text = res.text || '(빈 응답)';
            replyMsg.via = res.via || 'RP 상담 코치';
            await S.saveRoom(room);
          } catch (err) {
            if (err?.isManualCoachMode) {
              room.rpCoachMsgs.pop();
              room.rpCoachMsgs.pop();
              talkManualPkg = { prompt: err.promptPackage, question: q };
              try { await navigator.clipboard.writeText(err.promptPackage); } catch (_) {}
              if (err.targetWeb) {
                try { window.open(err.targetWeb, '_blank', 'noopener'); } catch (_) {}
              }
            } else {
              replyMsg.text = `*(RP 상담 오류: ${err.message || err})*`;
              replyMsg.via = '오류';
              await S.saveRoom(room);
            }
          } finally {
            coachBusyAbort = null;
            paintRph();
          }
        };

        $('rphBtnAbortCoach')?.addEventListener('click', () => {
          if (coachBusyAbort) {
            coachBusyAbort.abort();
            coachBusyAbort = null;
            paintRph();
          }
        });

        document.querySelectorAll('[data-coach-quick]').forEach((b) => {
          b.onclick = () => {
            const key = b.dataset.coachQuick;
            if (key === 'polish') {
              const draft = ($('chatInput')?.value || '').trim();
              if (draft) {
                runCoachQuestion(`채팅 입력창에 쓰던 초안을 내 캐릭터 성격과 지금 장면 호흡에 맞게 자연스러운 2가지 버전의 [대사] 블록으로 다듬어 줘:\n${draft}`);
                return;
              }
            }
            const preset = RP.RP_COACH_QUICK_PROMPTS[key];
            if (preset) runCoachQuestion(preset.prompt);
          };
        });
        $('rphBtnClearCoach')?.addEventListener('click', async () => {
          room.rpCoachMsgs = [];
          talkManualPkg = null;
          talkAppliedMap.clear();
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
            const code = b.dataset.coachInsert;
            const txt = getCoachBlockText(code);
            if (!txt) return;
            const inp = $('chatInput');
            if (inp) {
              if (talkPrevDraft === null && inp.value.trim()) talkPrevDraft = inp.value;
              inp.value = txt;
              inp.dispatchEvent(new Event('input'));
            }
            talkAppliedMap.set(code, '입력창 반영됨');
            await collectRphDraft({ updateRoomUi: true });
            paintRph();
            toast('추천 대사를 채팅 입력창에 반영했습니다.');
          };
        });
        document.querySelectorAll('[data-coach-undo-draft]').forEach((b) => {
          b.onclick = () => {
            const code = b.dataset.coachUndoDraft;
            const inp = $('chatInput');
            if (inp && talkPrevDraft !== null) {
              inp.value = talkPrevDraft;
              inp.dispatchEvent(new Event('input'));
              talkPrevDraft = null;
            }
            talkAppliedMap.delete(code);
            paintRph();
            toast('이전 입력창 초안으로 되돌렸습니다.');
          };
        });
        document.querySelectorAll('[data-coach-ooc]').forEach((b) => {
          b.onclick = async () => {
            const code = b.dataset.coachOoc;
            const txt = getCoachBlockText(code);
            if (!txt) return;
            room.pendingOoc = txt;
            talkAppliedMap.set(code, '이번 턴 숨김 적용됨');
            await collectRphDraft({ updateRoomUi: true });
            paintRph();
            toast('이번 턴 숨김 지시문으로 적용했습니다.');
          };
        });
        document.querySelectorAll('[data-coach-ooc-paste]').forEach((b) => {
          b.onclick = async () => {
            const code = b.dataset.coachOocPaste;
            const txt = getCoachBlockText(code);
            if (!txt) return;
            const inp = $('chatInput');
            if (inp) {
              const clean = /^\(?OOC/i.test(txt) ? txt : `(OOC: ${txt})`;
              inp.value = inp.value.trim() ? `${inp.value.trim()}\n${clean}` : clean;
              inp.dispatchEvent(new Event('input'));
            }
            talkAppliedMap.set(code, '입력창에 붙임');
            paintRph();
            toast('채팅 입력창에 지시문을 붙였습니다.');
          };
        });
        document.querySelectorAll('[data-coach-ooc-every]').forEach((b) => {
          b.onclick = async () => {
            const code = b.dataset.coachOocEvery;
            const txt = getCoachBlockText(code);
            if (!txt) return;
            room.extraRules = room.extraRules || [];
            if (!room.extraRules.some((e) => e.content === txt)) {
              room.extraRules.push({ id: S.uid('ex'), title: 'RP 상담 고정 지시', content: txt, retentionTurns: 0, enabled: true });
            }
            talkAppliedMap.set(code, '매 턴 고정 규칙 저장됨');
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
            toast('이 방의 매 턴 고정 진행 규칙에 추가했습니다.');
          };
        });
        document.querySelectorAll('[data-coach-voice]').forEach((b) => {
          b.onclick = async () => {
            const code = b.dataset.coachVoice;
            const txt = getCoachBlockText(code);
            if (!txt) return;
            room.coachCharacterMemo = txt;
            talkAppliedMap.set(code, '내 캐릭터 저장됨');
            await S.saveRoom(room);
            paintRph();
            toast('내 캐릭터 메모에 저장했습니다.');
          };
        });
        document.querySelectorAll('[data-coach-copy]').forEach((b) => {
          b.onclick = async () => {
            const txt = getCoachBlockText(b.dataset.coachCopy);
            if (!txt) return;
            try {
              await navigator.clipboard.writeText(txt);
              toast('클립보드에 복사했습니다.');
            } catch (_) {}
          };
        });
      }

      if (curTab === 'tools') {
        document.querySelectorAll('[data-copy-sec]').forEach((chk) => {
          chk.onchange = () => {
            copySecFlags[chk.dataset.copySec] = chk.checked;
          };
        });
        $('rphSwCopyOnBranch')?.addEventListener('change', async () => {
          await collectRphDraft();
        });
        $('rphBtnImportJson')?.addEventListener('click', () => $('rphInpImportFile')?.click());
        $('rphInpImportFile')?.addEventListener('change', async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          await handleRpHelperFileImport(f, room, () => paintRph());
        });
        $('rphBtnExportJson')?.addEventListener('click', async () => {
          await collectRphDraft();
          await saveRphBackup();
        });
        $('rphBtnExportTxt')?.addEventListener('click', () => {
          const txt = RP.buildRpHelperReadableTxt({ room, story, persona });
          const safeTitle = String(cleanRoomName || '대화방').replace(/[\\/:*?"<>|]/g, '_');
          downloadBlobFile(txt, `RP도우미_${safeTitle}.txt`, 'text/plain;charset=utf-8');
          toast('읽기용 장기기억(.txt)을 저장했습니다.');
        });
        $('rphBtnCopyFromRoom')?.addEventListener('click', async () => {
          const srcId = $('rphSelCopyRoom')?.value || '';
          const srcRoom = state.rooms.find((r) => r.id === srcId);
          if (!srcRoom) return;
          if (!Object.values(copySecFlags).some(Boolean)) {
            toast('복사할 항목을 하나 이상 체크해 주세요.', 'warn');
            return;
          }
          const srcMem = RP.ensureRichMemory(JSON.parse(JSON.stringify(srcRoom.rpMemory || {})));
          if (copySecFlags.sit) {
            mem.currentSituation = srcMem.currentSituation;
            mem.timeline = srcMem.timeline;
            mem.timelineList = srcMem.timelineList;
          }
          if (copySecFlags.cards) {
            mem.eventLog = [mem.eventLog, srcMem.eventLog].map((t) => String(t || '').trim()).filter((t, i, a) => t && a.indexOf(t) === i).join('\n\n');
            const seen = new Set(mem.summaryCards.map((c) => `${c.title}|${(c.summary || '').slice(0, 30)}`));
            for (const c of srcMem.summaryCards) {
              const sig = `${c.title}|${(c.summary || '').slice(0, 30)}`;
              if (!seen.has(sig)) {
                mem.summaryCards.push(c);
                seen.add(sig);
              }
            }
          }
          if (copySecFlags.threads) {
            mem.threadsList = srcMem.threadsList;
            mem.foreshadowing = srcMem.foreshadowing;
          }
          if (copySecFlags.rels) {
            mem.relations = srcMem.relations;
            mem.speechRows = srcMem.speechRows;
            mem.actors = srcMem.actors;
            mem.facts = srcMem.facts;
          }
          if (copySecFlags.lore) {
            const incomingLore = JSON.parse(JSON.stringify(srcRoom.lorebook || []));
            const existingTitles = new Set((room.lorebook || []).map((c) => c.title));
            room.lorebook = [
              ...(room.lorebook || []),
              ...incomingLore.filter((c) => c.title && !existingTitles.has(c.title)),
            ];
          }
          if (copySecFlags.notes) {
            if (srcRoom.roomSheet) room.roomSheet = srcRoom.roomSheet;
            if (srcRoom.roomMemo) room.roomMemo = srcRoom.roomMemo;
            if (Array.isArray(srcRoom.extraRules)) room.extraRules = JSON.parse(JSON.stringify(srcRoom.extraRules));
          }
          mem.updatedAt = Date.now();
          await S.saveRoom(room);
          renderActiveChatRoom();
          paintRph();
          toast('선택한 항목을 현재 대화방으로 복사했습니다.');
        });
        $('rphSelRebuildScope').onchange = (e) => {
          rebuildScope = e.target.value;
          paintRph();
        };
        $('rphBtnManualFullRebuild')?.addEventListener('click', async () => {
          await collectRphDraft();
          openManualFullRebuildModal();
        });
        $('rphBtnRebuildAll')?.addEventListener('click', async () => {
          await collectRphDraft();
          await runSummaryNow('rphBtnRebuildAll', 'memory', { fullRebuild: true });
        });
        $('rphBtnResetRoomMem')?.addEventListener('click', async () => {
          if (!confirm('이 방의 RP 도우미 기억과 자료집을 모두 비울까요? (채팅 대화 내용은 지워지지 않습니다)')) return;
          await RT.saveCheckpoint(room, room.rpMemory, null, 'reset');
          room.rpMemory = RP.createEmptyMemory();
          room.lorebook = [];
          room.characterSlots = [];
          room.extraRules = [];
          await S.saveRoom(room);
          renderActiveChatRoom();
          paintRph();
          toast('이 방의 기억과 자료집을 초기화했습니다.');
        });
      }

      document.querySelectorAll('[data-rph-guides]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          window.DearestRphSheets.openGuides(b.dataset.rphGuides);
        };
      });
      document.querySelectorAll('[data-rph-presets]').forEach((b) => {
        b.onclick = async () => {
          await collectRphDraft();
          window.DearestRphSheets.openPresets(b.dataset.rphPresets, room, async (applied) => {
            if (!applied) return;
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
          });
        };
      });
      if (curTab === 'settings') {
        document.querySelectorAll('[data-rph-setsub]').forEach((b) => {
          b.onclick = async () => {
            await collectRphDraft();
            setSub = b.dataset.rphSetsub;
            paintRph();
          };
        });
        $('rphSetSumSource')?.addEventListener('change', async (e) => {
          const v = e.target.value;
          if (v === 'api') state.prefs.rpSummarizerModel = 'auto_cheap';
          else if (v === 'web') state.prefs.rpSummarizerModel = 'chatgpt_web';
          else state.prefs.rpSummarizerModel = 'manual_copy';
          await savePrefs();
          paintRph();
        });
        $('rphSetApiAuxModel')?.addEventListener('change', async () => {
          await collectRphDraft();
          paintRph();
        });
        $('rphSetWebSite')?.addEventListener('change', async () => {
          await collectRphDraft();
          paintRph();
        });
        $('rphSetOpenManualNow')?.addEventListener('click', async () => {
          await collectRphDraft();
          openManualZeroSummaryModal({
            story,
            room,
            persona,
          });
        });
        $('rphBtnGoMainAiSettings')?.addEventListener('click', async () => {
          await collectRphDraft();
          openSettingsModal('api');
        });
        $('rphBtnGoUsageLedger')?.addEventListener('click', async () => {
          await collectRphDraft();
          openSettingsModal('api');
        });
        const applyEveryCycle = async (val) => {
          const clamped = Math.max(2, Math.min(100, Math.round(Number(val) || 4)));
          state.prefs.rpAutoMemoryEveryTurns = clamped;
          state.prefs.rpAutoEveryTurns = clamped;
          state.prefs._savedRpAutoEveryTurns = clamped;
          state.prefs.rpAutoEnabled = true;
          state.prefs.rpAutoMemoryEnabled = true;
          room.rpAutoPaused = false;
          await savePrefs();
          await S.saveRoom(room);
          paintRph();
        };
        const applyObsCycle = async (val) => {
          const clamped = Math.max(2, Math.min(100, Math.round(Number(val) || 2)));
          state.prefs.rpAutoObserveEveryTurns = clamped;
          state.prefs.rpAutoEnabled = true;
          state.prefs.rpAutoObserveEnabled = true;
          room.rpAutoPaused = false;
          await savePrefs();
          await S.saveRoom(room);
          paintRph();
        };
        $('rphStepEveryMinus')?.addEventListener('click', () => {
          const base = Math.max(2, Number(state.prefs.rpAutoMemoryEveryTurns || state.prefs.rpAutoEveryTurns) || 4);
          applyEveryCycle(base - 1);
        });
        $('rphStepEveryPlus')?.addEventListener('click', () => {
          const base = Math.max(2, Number(state.prefs.rpAutoMemoryEveryTurns || state.prefs.rpAutoEveryTurns) || 4);
          applyEveryCycle(base + 1);
        });
        $('rphInpEveryDirect')?.addEventListener('change', (e) => {
          applyEveryCycle(e.target.value);
        });
        $('rphChipEveryCustom')?.addEventListener('click', () => {
          $('rphInpEveryDirect')?.focus();
          $('rphInpEveryDirect')?.select();
        });
        document.querySelectorAll('[data-rph-every-chip]').forEach((b) => {
          b.onclick = () => applyEveryCycle(b.dataset.rphEveryChip);
        });
        document.querySelectorAll('[data-rph-area]').forEach((el) => {
          el.onchange = async () => {
            state.prefs.rphAreas = { ...(state.prefs.rphAreas || {}), [el.dataset.rphArea]: el.checked };
            await savePrefs();
            paintRph();
          };
        });
        document.querySelectorAll('[data-rph-areawhy]').forEach((el) => {
          el.onclick = () => toast(AREA_WHY[el.dataset.rphAreawhy], 'info', 3200);
        });
        $('rphSetMemAutoOn')?.addEventListener('change', async (e) => {
          state.prefs.rpAutoMemoryEnabled = Boolean(e.target.checked);
          await savePrefs();
          paintRph();
        });
        $('rphSetObsAutoOn')?.addEventListener('change', async (e) => {
          state.prefs.rpAutoObserveEnabled = Boolean(e.target.checked);
          await savePrefs();
          paintRph();
        });
        $('rphStepObsMinus')?.addEventListener('click', () => {
          const base = Math.max(2, Number(state.prefs.rpAutoObserveEveryTurns) || 2);
          applyObsCycle(base - 1);
        });
        $('rphStepObsPlus')?.addEventListener('click', () => {
          const base = Math.max(2, Number(state.prefs.rpAutoObserveEveryTurns) || 2);
          applyObsCycle(base + 1);
        });
        $('rphInpObsDirect')?.addEventListener('change', (e) => {
          applyObsCycle(e.target.value);
        });
        $('rphChipObsCustom')?.addEventListener('click', () => {
          $('rphInpObsDirect')?.focus();
          $('rphInpObsDirect')?.select();
        });
        document.querySelectorAll('[data-rph-obs-chip]').forEach((b) => {
          b.onclick = () => applyObsCycle(b.dataset.rphObsChip);
        });
        $('rphSetMemoBridge')?.addEventListener('change', async (e) => {
          room.rpFlags.useRecentBridge = Boolean(e.target.checked);
          await S.saveRoom(room);
          paintRph();
        });
        for (const [id, key] of [['rphSetMoments', 'rpMomentNotes'], ['rphSetProof', 'rpProof'], ['rphSetProofAuto', 'rpProofAuto']]) {
          $(id)?.addEventListener('change', async (e) => {
            state.prefs[key] = Boolean(e.target.checked);
            await savePrefs();
          });
        }
        document.querySelectorAll('[data-rph-momentfill]').forEach((b) => {
          b.onclick = () => {
            if (!canRunAuxiliarySummary()) return toast('요약 맡길 AI를 API로 연결해야 모을 수 있어요.', 'warn');
            startMomentFill({ room, story, lastN: Number(b.dataset.rphMomentfill), onChange: () => { if (curTab === 'settings' && setSub === 'memo' && $('rphSetMoments')) paintRph(); } });
          };
        });
        $('rphMomentStop')?.addEventListener('click', () => { if (momentFill) momentFill.stop = true; });
        $('rphMomentList')?.addEventListener('click', () => {
          openModal(
            `<div class="modal-sheet wide rp-hist"><div class="modal-header"><h2>작은 에피소드 ${(room.rpMoments || []).length}줄</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div><div class="modal-content"><div class="rp-sent-list">${
              (room.rpMoments || []).slice().reverse().map((m) => `<div><em>${Math.max(0, room.turns.findIndex((t) => t.id === m.turnId))}턴</em><span>${esc(m.title)}</span></div>`).join('') || '<p class="rp-hist-empty">아직 모인 에피소드가 없어요.</p>'
            }</div></div></div>`,
            { key: 'rp_moments', onReturn: () => paintRph() }
          );
        });
        $('rphSetStaleThreads')?.addEventListener('change', async (e) => {
          state.prefs.rpStaleThreadsHint = Boolean(e.target.checked);
          await savePrefs();
        });
        $('rphSetAwayPeople')?.addEventListener('change', async (e) => {
          state.prefs.rpAwayPeopleHint = Boolean(e.target.checked);
          await savePrefs();
        });
        $('rphSetEcoDelta')?.addEventListener('change', async (e) => {
          state.prefs.rpEconomyDelta = Boolean(e.target.checked);
          await savePrefs();
        });
        $('rphBtnAdvBackup')?.addEventListener('click', async () => {
          await collectRphDraft();
          await saveRphBackup();
        });
        $('rphBtnCopyErrLogs')?.addEventListener('click', async () => {
          const logs = RP.getRpErrorLogs ? RP.getRpErrorLogs() : [];
          const txt = logs.map((l) => `[${new Date(l.ts).toISOString()}] ${l.stage}: ${l.message}`).join('\n');
          try {
            await navigator.clipboard.writeText(txt);
            toast('오류 기록을 복사했습니다.');
          } catch (_) {}
        });
        $('rphBtnClearErrLogs')?.addEventListener('click', () => {
          RP.clearRpErrorLogs?.();
          paintRph();
          toast('오류 기록을 비웠습니다.');
        });
        $('rphSetGlobalAutoOn')?.addEventListener('change', async (e) => {
          state.prefs.rpAutoEnabled = Boolean(e.target.checked);
          if (!(Number(state.prefs.rpAutoEveryTurns) >= 2)) {
            state.prefs.rpAutoEveryTurns =
              Number(state.prefs._savedRpAutoEveryTurns) >= 2 ? Number(state.prefs._savedRpAutoEveryTurns) : 10;
          } else {
            state.prefs._savedRpAutoEveryTurns = state.prefs.rpAutoEveryTurns;
          }
          if (e.target.checked) room.rpAutoPaused = false;
          await savePrefs();
          await S.saveRoom(room);
          paintRph();
        });

        const applyRawTurns = async (val) => {
          const clamped = Math.max(1, Math.min(30, Math.round(Number(val) || 6)));
          state.prefs.recentRawTurns = clamped;
          state.prefs.contextMessages = clamped * 2;
          await savePrefs();
          paintRph();
        };
        $('rphStepRawMinus')?.addEventListener('click', () => {
          applyRawTurns((Number(state.prefs.recentRawTurns) || 6) - 1);
        });
        $('rphStepRawPlus')?.addEventListener('click', () => {
          applyRawTurns((Number(state.prefs.recentRawTurns) || 6) + 1);
        });
        $('rphInpRawDirect')?.addEventListener('change', (e) => {
          applyRawTurns(e.target.value);
        });
        $('rphChipRawCustom')?.addEventListener('click', () => {
          $('rphInpRawDirect')?.focus();
          $('rphInpRawDirect')?.select();
        });
        document.querySelectorAll('[data-rph-raw-chip]').forEach((b) => {
          b.onclick = () => applyRawTurns(b.dataset.rphRawChip);
        });
        document.querySelectorAll('[data-rph-sel-mode]').forEach((b) => {
          b.onclick = async () => {
            state.prefs.rpMemorySelectionMode = b.dataset.rphSelMode === 'all' ? 'all' : 'smart';
            state.prefs.rpSendAllMemory = state.prefs.rpMemorySelectionMode === 'all';
            await savePrefs();
            renderActiveChatRoom();
            paintRph();
          };
        });
        document.querySelectorAll('[data-rph-tok-budget]').forEach((b) => {
          b.onclick = async () => {
            state.prefs.rpMemoryTokenBudget = Math.max(600, Number(b.dataset.rphTokBudget) || 1850);
            if (room) delete room._rpStableSnapCache;
            await savePrefs();
            renderActiveChatRoom();
            paintRph();
          };
        });
        document.querySelectorAll('[data-rph-ov-pol]').forEach((b) => {
          b.onclick = async () => {
            state.prefs.rpBudgetOverflowPolicy = b.dataset.rphOvPol || 'compress_fit';
            if (room) delete room._rpStableSnapCache;
            await savePrefs();
            renderActiveChatRoom();
            paintRph();
          };
        });
        document.querySelectorAll('[data-rph-inj-pos]').forEach((b) => {
          b.onclick = async () => {
            state.prefs.rpInjectionPosition = b.dataset.rphInjPos || 'hybrid_d';
            await savePrefs();
            renderActiveChatRoom();
            paintRph();
          };
        });
        $('rphSelRecallMode')?.addEventListener('change', async (e) => {
          state.prefs.rpRecallMode = e.target.value;
          await savePrefs();
          paintRph();
        });
        $('rphSetDeepRecall')?.addEventListener('change', async (e) => {
          state.prefs.rpDeepRecall = Boolean(e.target.checked);
          await savePrefs();
          paintRph();
          if (room) RA.tend({ room, prefs: state.prefs, secrets: state.secrets, live: () => state.activeRoomId === room.id });
        });
        if ($('rphDeepCost') && room) {
          RA.estimateBuild(room).then(({ items, usd }) => {
            const el = $('rphDeepCost');
            const won = Math.ceil(usd * (Number(state.prefs.usdToKrw) > 500 ? Number(state.prefs.usdToKrw) : 1450));
            if (el && items > 20) el.textContent = `. 이 방의 지난 대화를 처음 읽을 때 약 ${won.toLocaleString()}원이 들어요`;
          }).catch(() => {});
        }
        $('rphSetSubCarrier')?.addEventListener('change', async (e) => {
          state.prefs.rpSubCarrierEnabled = Boolean(e.target.checked);
          await savePrefs();
          paintRph();
        });
        document.querySelectorAll('[data-rph-budget-chip]').forEach((b) => {
          b.onclick = async () => {
            state.prefs.rpMainBudgetChars = Math.max(3000, Math.min(100000, Number(b.dataset.rphBudgetChip) || 50000));
            await savePrefs();
            renderActiveChatRoom();
            paintRph();
          };
        });
        $('rphBtnSkipPastTurns')?.addEventListener('click', async () => {
          mem.lastSummarizedTurn = realTurnsCnt;
          await S.saveRoom(room);
          paintRph();
          toast(`지금(${realTurnsCnt}턴) 이후의 새 대화부터 정리하도록 기준 위치를 맞췄습니다.`);
        });
        $('rphSetRecentBridge')?.addEventListener('change', async () => {
          await collectRphDraft({ updateRoomUi: true });
          paintRph();
        });
        $('rphSetEnPack')?.addEventListener('change', async () => {
          await collectRphDraft({ updateRoomUi: true });
          paintRph();
        });
        $('rphBtnClearEnPack')?.addEventListener('click', async () => {
          mem.enPackMap = {};
          await S.saveRoom(room);
          renderActiveChatRoom();
          paintRph();
          toast('영문 압축 캐시를 비웠습니다.');
        });
        $('rphBtnRunEnPack')?.addEventListener('click', async () => {
          const btn = $('rphBtnRunEnPack');
          if (btn) {
            btn.disabled = true;
            btn.textContent = '압축 중…';
          }
          try {
            const res = await RP.compressMemoryObjectToEnglish({
              mem: room.rpMemory,
              room,
              story,
              persona,
              prefs: state.prefs,
              secrets: state.secrets,
              onStatus: (m) => toast(m, 'ok', 2200),
            });
            state.prefs.rpEnPackEnabled = true;
            await savePrefs();
            await S.saveRoom(room);
            renderActiveChatRoom();
            paintRph();
            toast(
              res.compressedCount > 0
                ? `기억 ${res.compressedCount}건을 영문 메모로 압축했습니다.`
                : '새로 압축할 미압축 기억 항목이 없습니다.'
            );
          } catch (err) {
            toast(err.message || '영문 압축 실패', 'err', 4000);
            if (btn) {
              btn.disabled = false;
              btn.textContent = '지금 압축';
            }
          }
        });
        $('rphSetVoiceGuard')?.addEventListener('change', async () => {
          await collectRphDraft();
        });
      }
    };

    paintRph();
  }

  // ==================== 7. DOM 보존형 모달 스택 (상위 화면 상태·스크롤·입력 100% 보존 & 순차 닫기) ====================
  let activeQrCleanup = null;
  const modalStack = [];
  const MODAL_SCROLL_SELECTORS = ['.modal-content', '.rph-sw-body', '.hig-settings-pane', '.cr-persona-list'];

  function inferModalKey(html) {
    const s = String(html || '');
    if (s.includes('rph-sw-shell')) return 'rp-helper';
    if (s.includes('hig-settings-modal')) return 'settings';
    if (s.includes('cr-profile-modal')) return 'persona-picker';
    const m = s.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    if (m) {
      const clean = m[1].replace(/<[^>]+>/g, '').replace(/\(\d+[^)]*\)/g, '').trim();
      if (clean) return `h2:${clean}`;
    }
    return `modal_${Date.now()}`;
  }

  function captureModalScrollMap(rootEl) {
    const list = [];
    for (const sel of MODAL_SCROLL_SELECTORS) {
      rootEl.querySelectorAll(sel).forEach((el, idx) => {
        list.push({ sel, idx, top: el.scrollTop });
      });
    }
    return list;
  }

  function restoreModalScrollMap(rootEl, list) {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      const el = rootEl.querySelectorAll(item.sel)[item.idx];
      if (el) el.scrollTop = item.top;
    }
  }

  function snapshotModalFormInputs(rootEl) {
    if (!rootEl) return '';
    // 자동 실시간 저장형 모달(설정, RP 도우미, 공개범위 단건, 분위기/글꼴/답변길이)은 더티 경고 대상에서 제외
    if (rootEl.querySelector('.rph-sw-shell, .hig-settings-modal')) return '';
    const vals = [];
    rootEl.querySelectorAll('textarea, input[type="text"], input:not([type])').forEach((el) => {
      if (el.type === 'search' || el.readOnly || el.disabled) return;
      vals.push(`${el.id || el.name || vals.length}:${el.value}`);
    });
    return vals.join('||');
  }

  // 수정 칸을 글 길이만큼 늘린다. PC에서는 한 줄 칸(.sw-fit)만, 폰에서는 여러 줄 칸과 답변 수정 칸까지 늘린다
  const FIT_SEL = '.rph-sw-body .sw-stack textarea.sw-inp, #inpInlineMsgEdit';
  function fitEditors(rootEl = document, only = null) {
    const phone = window.matchMedia('(max-width: 860px)').matches;
    const els = (only ? [only] : [...rootEl.querySelectorAll(FIT_SEL)]).filter((el) => phone || el.classList.contains('sw-fit'));
    if (!els.length) return;
    const sc = els[0].closest('.rph-sw-body, #chatScrollArea');
    const top = sc ? sc.scrollTop : 0;
    for (const el of els) el.style.height = 'auto';
    const sizes = els.map((el) => el.scrollHeight + el.offsetHeight - el.clientHeight);
    els.forEach((el, i) => { if (sizes[i] > 0) el.style.height = `${sizes[i]}px`; });
    // 칸이 늘어 스크롤 막대가 생기면 폭이 줄어 줄이 더 늘 수 있다. 모자란 만큼 더 늘린다
    const more = els.map((el) => el.scrollHeight - el.clientHeight);
    els.forEach((el, i) => { if (sizes[i] > 0 && more[i] > 0) el.style.height = `${sizes[i] + more[i]}px`; });
    if (sc && sc.scrollTop !== top) sc.scrollTop = top;
  }

  function bindCloseModalButtons(rootEl) {
    rootEl.querySelectorAll('[data-close-modal]').forEach((b) => {
      b.onclick = () => closeModal({ reason: 'button' });
    });
  }

  function openModal(html, opts = {}) {
    closePopover();
    if (activeQrCleanup) {
      try { activeQrCleanup(); } catch (_) {}
      activeQrCleanup = null;
    }
    const root = $('modalRoot');
    if (!root) return;
    const key = opts.key || inferModalKey(html);
    const top = modalStack[modalStack.length - 1] || null;

    if (top && top.key === key && !opts.pushNew) {
      const prevScrolls = captureModalScrollMap(root);
      root.innerHTML = html;
      root.hidden = false;
      top.canClose = opts.canClose !== undefined ? opts.canClose : top.canClose;
      if (opts.onReturn !== undefined) top.onReturn = opts.onReturn;
      if (opts.onBeforeClose !== undefined) top.onBeforeClose = opts.onBeforeClose;
      bindCloseModalButtons(root);
      fitEditors(root);
      restoreModalScrollMap(root, prevScrolls);
      top.initialSnap = snapshotModalFormInputs(root);
      return;
    }

    if (top) {
      top.scrolls = captureModalScrollMap(root);
      const frag = document.createDocumentFragment();
      while (root.firstChild) {
        frag.appendChild(root.firstChild);
      }
      top.fragment = frag;
    }

    root.innerHTML = html;
    root.hidden = false;
    bindCloseModalButtons(root);
    fitEditors(root);
    modalStack.push({
      key,
      canClose: opts.canClose !== false,
      onReturn: opts.onReturn || null,
      onBeforeClose: opts.onBeforeClose || null,
      fragment: null,
      scrolls: [],
      initialSnap: snapshotModalFormInputs(root),
    });
  }

  async function closeModal(opts = {}) {
    const isEvent = opts && typeof opts.preventDefault === 'function';
    const options = isEvent ? { reason: 'button' } : (opts || {});
    const root = $('modalRoot');
    if (!root) return false;

    if (options.all) {
      if (activeQrCleanup) {
        try { activeQrCleanup(); } catch (_) {}
        activeQrCleanup = null;
      }
      if (state._rphKeyHandler) {
        window.removeEventListener('keydown', state._rphKeyHandler);
        state._rphKeyHandler = null;
      }
      modalStack.length = 0;
      root.hidden = true;
      root.innerHTML = '';
      document.body.style.overflow = '';
      return true;
    }

    const top = modalStack[modalStack.length - 1];
    if (!top) {
      root.hidden = true;
      root.innerHTML = '';
      document.body.style.overflow = '';
      return false;
    }

    if (!options.force && top.canClose === false) {
      return false;
    }

    if (!options.force && typeof top.onBeforeClose === 'function') {
      const ok = await top.onBeforeClose({ reason: options.reason || 'button' });
      if (ok === false) return false;
    } else if (!options.force && (options.reason === 'backdrop' || options.reason === 'esc')) {
      const curSnap = snapshotModalFormInputs(root);
      if (top.initialSnap !== null && curSnap && curSnap !== top.initialSnap) {
        if (!confirm('저장하지 않은 입력 내용이 있습니다. 창을 닫을까요?')) {
          return false;
        }
      }
    }

    if (activeQrCleanup) {
      try { activeQrCleanup(); } catch (_) {}
      activeQrCleanup = null;
    }

    modalStack.pop();
    const parent = modalStack[modalStack.length - 1];
    if (parent && parent.fragment) {
      root.innerHTML = '';
      root.appendChild(parent.fragment);
      parent.fragment = null;
      root.hidden = false;
      restoreModalScrollMap(root, parent.scrolls);
      if (typeof parent.onReturn === 'function') {
        parent.onReturn();
      }
      return true;
    }

    root.hidden = true;
    root.innerHTML = '';
    document.body.style.overflow = '';
    return true;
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
                  <input type="radio" name="rwLv" value="${lv.level}" ${lv.level === RP.rewriteSetup(state.prefs).level ? 'checked' : ''} style="margin-top:3px">
                  <div>
                    <strong style="font-size:13px">${esc(lv.name)}</strong>
                    <div class="sub small">${esc(lv.desc)}</div>
                  </div>
                </label>`
              ).join('')}
            </div>
          </div>
          <div class="field-block" style="gap:6px">
            <div class="field-head"><span>빠른 교정 방향 칩 / 추가 요청 (선택)</span></div>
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
                    `<option value="${esc(m.value)}" ${m.value === (RP.rewriteSetup(state.prefs).engine || state.prefs.activeModel) ? 'selected' : ''}>${esc(m.label)}${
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
      await runRewriteOnTurn({ room, story, persona, turnIdx, level: selLv, direction, engineOverride });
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
      toast('NovelAI 토큰(pst-...)을 연결하면 바로 현재 장면 삽화를 그릴 수 있어요.', 'warn', 3500);
      openChatIllustrationModal(room, story, turnIdx);
      return;
    }

    toast('현재 장면을 분석해 삽화를 그리고 있어요…', 'ok', 4000);
    try {
      const plan = await FX.buildScenePromptFromTurn({
        turnText: rep.content,
        story,
        room,
        prefs: state.prefs,
        secrets: state.secrets,
      });
      const base = [state.prefs.painterStyleTags, plan.base].filter(Boolean).join(', ');
      const chars = [plan.char1, plan.char2].filter(Boolean);
      const img = await FX.generateNaiIllustration({
        naiKey: state.secrets.naiKey,
        proxyUrl: state.prefs.naiProxyUrl || state.secrets.naiProxyUrl,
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

  // ==================== Apple HIG / macOS 시스템 설정 스타일 5분류 설정 모달 ====================
  const SETTINGS_SECTIONS = {
    account: '내 계정',
    appearance: '화면 및 테마',
    chat: '채팅',
    api: 'API',
    data: '데이터 관리',
  };

  const SETTINGS_NAV_ICONS = {
    account: UI_ICONS.user,
    appearance: UI_ICONS.palette,
    chat: UI_ICONS.chat || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>',
    api: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.5" cy="12" r="4"/><path d="M12.5 12H21M18 12v3M21 12v2.2"/></svg>',
    data: UI_ICONS.folder,
  };

  function openSettingsModal(initialSection = '', _legacyProv = '', preselectModel = '') {
    const aliasMap = {
      account: 'account',
      cloud: 'account',
      profile: 'account',
      appearance: 'appearance',
      theme: 'appearance',
      ponkku: 'appearance',
      display: 'appearance',
      chat: 'chat',
      model: 'chat',
      api: 'api',
      ai: 'api',
      keys: 'api',
      usage: 'api',
      data: 'data',
      backup: 'data',
      sync: 'data',
      guide: 'data',
      tutorial: 'data',
      help: 'data',
      advanced: 'chat',
    };
    const hasOrKeyBoot = String(state.secrets?.keys?.openrouter || '').trim().length > 5;
    const defaultCat = initialSection
      ? aliasMap[initialSection] || 'account'
      : hasOrKeyBoot
      ? 'account'
      : 'api';
    let curSection = SETTINGS_SECTIONS[defaultCat] ? defaultCat : 'account';
    let openPonkkuSub = initialSection === 'ponkku';
    let openGuideSub = initialSection === 'guide' || initialSection === 'tutorial' || initialSection === 'help';
    if (preselectModel) {
      state.prefs.activeModel = L.normalizeToOpenRouterModel(preselectModel);
    }

    const renderSettings = async () => {
      const p = state.prefs;
      const sec = state.secrets;
      const gd = S.loadGDriveConfig();
      const gdSess = S.loadGDriveSession();
      const models = L.listSelectableModels(p, sec);
      const mk = getThemeMascotKey();
      const activeColorMode = p.colorMode === 'dark' ? 'dark' : 'light';
      const savedOrKey = String(sec.keys?.openrouter || '');
      const hasOrKey = savedOrKey.trim().length > 5;

      const navHtml = Object.entries(SETTINGS_SECTIONS)
        .map(
          ([key, label]) => `
          <button type="button" class="hig-settings-nav-btn ${curSection === key ? 'is-active' : ''}" data-hig-sec="${key}">
            <span class="hig-snav-ico">${SETTINGS_NAV_ICONS[key] || ''}</span>
            <span class="hig-snav-lbl">${esc(label)}</span>
            ${
              key === 'api'
                ? `<span class="dot ${hasOrKey ? 'ok' : 'warn'}" style="margin-left:auto"></span>`
                : ''
            }
          </button>`
        )
        .join('');

      let paneHtml = '';

      if (curSection === 'account') {
        paneHtml = `
          <div class="hig-sec-group">
            <div class="hig-sec-label">프로필 및 계정</div>
            ${
              gdSess
                ? `<div class="sub-card" style="gap:12px">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                      <div style="display:flex;align-items:center;gap:12px">
                        <img src="./icons/theme/${mk}_01.png" alt="" width="44" height="44" class="px-img" style="border-radius:12px;background:var(--panel-2);padding:4px">
                        <div>
                          <strong style="font-size:15px">${esc(gdSess.displayName)}</strong>
                          <div class="sub small">아이디 <code>${esc(gdSess.userId)}</code> / ${esc(
                            THEME_META[mk]?.label || '쿠로미'
                          )} 서재 연결됨</div>
                        </div>
                      </div>
                      <button type="button" class="btn sm danger" id="btnGdLogoutInSettings">로그아웃</button>
                    </div>
                    <div class="field-block" style="gap:6px">
                      <span class="small sub" style="font-weight:600">표시 이름 (닉네임)</span>
                      <div style="display:flex;gap:8px">
                        <input class="inp" id="inpAccountDisplayName" value="${esc(
                          gdSess.displayName || ''
                        )}" placeholder="서재 및 공개 범위 칩스에 표시할 이름" style="flex:1">
                        <button type="button" class="btn sm primary" id="btnSaveAccountDisplayName">이름 저장</button>
                      </div>
                    </div>
                  </div>`
                : `<div class="sub-card" style="align-items:flex-start;gap:10px">
                    <div style="display:flex;align-items:center;gap:10px">
                      <img src="./icons/theme/${mk}_01.png" alt="" width="40" height="40" class="px-img">
                      <div>
                        <strong style="font-size:14.5px">로그인이 필요합니다</strong>
                        <div class="sub small">로그인하면 PC에서 하던 대화와 장기기억이 모바일에서도 별도 조작 없이 자동으로 이어집니다.</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap">
                      <button type="button" class="btn primary" id="btnOpenGdLoginSheet">로그인</button>
                      <button type="button" class="btn soft" id="btnOpenGdRegisterSheet">새 계정 만들기</button>
                    </div>
                  </div>`
            }
          </div>

          <div class="hig-sec-group">
            <div class="hig-sec-label">계정 보안</div>
            <div class="sub-card" style="gap:10px">
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <div>
                  <div style="font-weight:650;font-size:13.5px">내 계정에 API 키 안전 동기화</div>
                  <div class="sub small">모바일에서 로그인했을 때도 별도 키 입력 없이 바로 대화를 이어갑니다.</div>
                </div>
                <input type="checkbox" class="switch" id="stGdSyncKeys" ${gd.syncApiKeys !== false ? 'checked' : ''}>
              </label>
            </div>
          </div>`;
      } else if (curSection === 'appearance') {
        const fontChoices = [
          ['sans', '프리텐다드 (기본)'],
          ['serif', '고운바탕'],
          ['maru', '마루부리'],
          ['kopub', 'KoPub 바탕'],
          ['bookk', '부크크명조'],
          ['ridi', '리디바탕'],
        ];
        const fSize = Number(p.fontSize) || 16;
        const lHeight = Number(p.lineHeight) || 1.65;

        paneHtml = `
          <div class="hig-sec-group">
            <div class="hig-sec-label">화면 모드</div>
            <div class="sub-card" style="flex-direction:row;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <div>
                <strong style="font-size:13.5px">라이트 / 다크 모드</strong>
                <div class="sub small">선택한 캐릭터 테마의 감성을 유지한 채 눈이 편안한 색상으로 전환합니다.</div>
              </div>
              <div class="seg" id="stSegColorMode">
                <button type="button" class="${activeColorMode === 'light' ? 'on' : ''}" data-st-cmode="light">☀ 라이트</button>
                <button type="button" class="${activeColorMode === 'dark' ? 'on' : ''}" data-st-cmode="dark">☾ 다크</button>
              </div>
            </div>
          </div>

          <div class="hig-sec-group">
            <div class="hig-sec-label">테마 선택</div>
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

          <div class="hig-sec-group">
            <div class="hig-sec-label">글꼴 및 글자 크기</div>
            <div class="sub-card" style="gap:12px">
              <div class="field-block">
                <span class="small sub" style="font-weight:600">본문 글꼴</span>
                <select class="inp" id="stFontFamily">
                  ${fontChoices
                    .map(
                      ([fk, fl]) =>
                        `<option value="${fk}" ${(p.fontFamily || 'sans') === fk ? 'selected' : ''}>${esc(fl)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="field-block">
                <span class="small sub" style="font-weight:600">본문 글자 굵기</span>
                <select class="inp" id="stFontWeight">
                  <option value="auto" ${(!p.chatFontWeight || p.chatFontWeight === 'auto') ? 'selected' : ''}>자동 (부크크명조·고운바탕 선명하게 700 / 기타 400)</option>
                  <option value="700" ${p.chatFontWeight === '700' ? 'selected' : ''}>선명하게 / 굵게 (700)</option>
                  <option value="400" ${p.chatFontWeight === '400' ? 'selected' : ''}>일반 / 가늘게 (400)</option>
                </select>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                <div class="field-block">
                  <div class="field-head"><span class="small">글자 크기</span><span class="small num" id="lblStFontSize">${fSize}px</span></div>
                  <input type="range" id="rngStFontSize" min="13" max="22" step="0.5" value="${fSize}">
                </div>
                <div class="field-block">
                  <div class="field-head"><span class="small">줄간격</span><span class="small num" id="lblStLineHeight">${lHeight.toFixed(2)}</span></div>
                  <input type="range" id="rngStLineHeight" min="1.45" max="2.15" step="0.05" value="${lHeight}">
                </div>
              </div>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <span style="font-size:13.5px;font-weight:600">서술 지문 기울임꼴 표시</span>
                <input type="checkbox" class="switch" id="stItalicNar" ${p.italicNarration ? 'checked' : ''}>
              </label>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <span style="font-size:13.5px;font-weight:600">대사 형광펜 강조</span>
                <input type="checkbox" class="switch" id="stDlgHighlight" ${p.dialogueHighlight ? 'checked' : ''}>
              </label>
              <div class="field-block" id="stDlgStrengthBlock" style="display:${p.dialogueHighlight ? 'flex' : 'none'}">
                <div class="field-head">
                  <span class="small">형광펜 진하기</span>
                  <span class="small num" id="lblStDlgStrength">${Math.max(10, Math.min(55, Number(p.dialogueStrength) || 26))}%</span>
                </div>
                <input type="range" id="rngStDlgStrength" min="12" max="50" step="2" value="${Math.max(10, Math.min(55, Number(p.dialogueStrength) || 26))}">
              </div>
            </div>
          </div>

          <div class="hig-sec-group">
            <details ${openPonkkuSub ? 'open' : ''} class="sub-card" id="detPonkkuSub">
              <summary style="cursor:pointer;font-weight:700;font-size:13.5px">모바일 바탕화면 앱 아이콘 꾸미기</summary>
              <div id="ponkkuSettingsSlot" style="display:flex;flex-direction:column;gap:12px;margin-top:12px"></div>
            </details>
          </div>`;
      } else if (curSection === 'chat') {
        const lenSteps = L.REPLY_LENGTH_STEPS || [];
        const pickedLen = normalizeLengthStepKey(p.replyLengthMode);
        const canThink = L.supportsThinkingLevel(p.activeModel);
        const strictReasoner = L.isStrictReasoningModel?.(p.activeModel);
        const rawThinkSteps = L.THINKING_LEVEL_STEPS || [];
        const thinkSteps = strictReasoner ? rawThinkSteps.filter((s) => s.key !== 'off') : rawThinkSteps;
        const pickedThink = thinkSteps.some((s) => s.key === p.thinkLevel)
          ? p.thinkLevel
          : thinkSteps[0]?.key || 'off';

        const familyLabels = {
          gemini: 'Gemini',
          claude: 'Claude',
          gpt: 'GPT',
          other: '기타 모델',
        };
        const groupedOpts = ['gemini', 'claude', 'gpt', 'other']
          .map((fg) => {
            const list = models.filter((m) => (m.familyGroup || 'other') === fg);
            if (!list.length) return '';
            return `<optgroup label="${esc(familyLabels[fg])}">${list
              .map(
                (m) =>
                  `<option value="${esc(m.value)}" ${m.value === p.activeModel ? 'selected' : ''}>${esc(
                    m.displayName || m.shortName
                  )}${m.subtitle ? ` · ${esc(m.subtitle)}` : ''} (${esc(m.costEst?.shortBadge || '0원')}/턴)</option>`
              )
              .join('')}</optgroup>`;
          })
          .join('');

        const thinkBadges = {};
        if (canThink) {
          thinkSteps.forEach((st) => {
            const est = L.estimateModelOneTurnCost?.(p.activeModel, {
              ...p,
              replyLengthMode: pickedLen,
              thinkLevel: st.key,
            });
            if (est?.shortBadge) {
              thinkBadges[st.key] = `<span class="tag ${est.isFree || st.key === 'off' ? 'green' : ''}" style="font-size:11px;padding:2px 8px">${esc(
                est.shortBadge
              )}/턴</span>`;
            }
          });
        }

        const autoMemOn = p.rpAutoEnabled !== false;
        const autoCycleDisp = Math.max(2, Number(p.rpAutoEveryTurns) || 10);
        const rawTurnsDisp = Math.max(1, Number(p.recentRawTurns) || 6);
        const crOn = window.DearestRphGuides.tuningOn(p);

        paneHtml = `
          <div class="hig-sec-group">
            <div class="hig-sec-label">기본 모델</div>
            <div class="sub-card" style="gap:8px">
              <select class="inp" id="stChatActiveModel" style="font-weight:650">
                ${groupedOpts}
              </select>
              <div class="sub small">채팅 입력창 오른쪽 모델 버튼에서도 언제든 즐겨찾기와 계열별로 바로 바꿀 수 있습니다.</div>
            </div>
          </div>

          <div class="hig-sec-group">
            <div class="hig-sec-label">답변 길이${canThink ? ' 및 생각 수준' : ''}</div>
            <div class="sub-card" style="gap:16px">
              <div class="field-block" style="gap:8px">
                <strong style="font-size:13.5px">답변 길이</strong>
                ${renderSteppedSliderHtml({
                  id: 'stChatLenSlider',
                  steps: lenSteps,
                  currentKey: pickedLen,
                })}
              </div>
              ${
                canThink
                  ? `<div class="field-block" style="gap:8px">
                      <strong style="font-size:13.5px">생각 수준</strong>
                      ${renderSteppedSliderHtml({
                        id: 'stChatThinkSlider',
                        steps: thinkSteps,
                        currentKey: pickedThink,
                        extraBadgeMap: thinkBadges,
                      })}
                    </div>`
                  : ''
              }
            </div>
          </div>

          <div class="hig-sec-group">
            <div class="hig-sec-label">공통 채팅 환경</div>
            <div class="sub-card" style="gap:12px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
                <div>
                  <div style="font-weight:650;font-size:13.5px">대화 화면 형식</div>
                  <div class="sub small">긴 서사에 적합한 소설형 또는 말풍선 중심의 채팅형</div>
                </div>
                <div class="seg" id="stSegChatUi">
                  <button type="button" class="${p.crackChatUi !== 'bubble' ? 'on' : ''}" data-st-cui="novel">소설형</button>
                  <button type="button" class="${p.crackChatUi === 'bubble' ? 'on' : ''}" data-st-cui="bubble">채팅형</button>
                </div>
              </div>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <div>
                  <div style="font-weight:650;font-size:13.5px">장기기억 자동 정리 (${autoCycleDisp}턴 주기)</div>
                  <div class="sub small">대화 ${autoCycleDisp}턴마다 사건, 관계, 복선을 요약합니다. 껐다 다시 켜도 기존 주기 설정이 유지됩니다.</div>
                </div>
                <input type="checkbox" class="switch" id="stAutoMemToggle" ${autoMemOn ? 'checked' : ''}>
              </label>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                <div>
                  <div style="font-weight:650;font-size:13.5px">최근 대화 원문 유지 턴 수</div>
                  <div class="sub small">매 턴 원문 그대로 전달할 최근 대화 턴 수 (현재 ${rawTurnsDisp}턴 · RP 도우미에서도 조정 가능)</div>
                </div>
                <select class="inp" id="stRecentRawTurns" style="width:auto;min-width:110px">
                  ${[2, 4, 6, 8, 10, 15, 20]
                    .map((n) => `<option value="${n}" ${rawTurnsDisp === n ? 'selected' : ''}>${n}턴 유지</option>`)
                    .join('')}
                </select>
              </div>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <div>
                  <div style="font-weight:650;font-size:13.5px">유저 대사 / 속마음 대필 방지 및 서사 보호</div>
                  <div class="sub small">내 캐릭터 사칭과 독심, 어색한 번역투를 자동으로 억제합니다.</div>
                </div>
                <input type="checkbox" class="switch" id="stCommonRulesToggle" ${crOn ? 'checked' : ''}>
              </label>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <span style="font-weight:650;font-size:13.5px">상황 이미지 자동 표시</span>
                <input type="checkbox" class="switch" id="stShowSitImg" ${p.showSituationImages !== false ? 'checked' : ''}>
              </label>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <span style="font-weight:650;font-size:13.5px">PC에서 Enter 키로 바로 전송</span>
                <input type="checkbox" class="switch" id="stEnterSend" ${p.enterToSend !== false ? 'checked' : ''}>
              </label>
            </div>
          </div>`;
      } else if (curSection === 'api') {
        const orMeta = L.BUILTIN_PROVIDERS.openrouter;
        const curTtl = ['5m', '1h', 'auto', 'off'].includes(p.claudeCacheTtl) ? p.claudeCacheTtl : '5m';
        const activePr = L.lookupModelPricingPerM?.(p.activeModel) || {};
        paneHtml = `
          <div class="hig-sec-group">
            <div class="hig-sec-label">OpenRouter 연결</div>
            <div class="sub-card" style="gap:12px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="dot ${hasOrKey ? 'ok' : 'warn'}"></span>
                  <strong style="font-size:14px">OpenRouter API 키</strong>
                  <span class="tag ${hasOrKey ? 'green' : ''}">${hasOrKey ? '연결됨' : '미입력'}</span>
                </div>
                <a href="${esc(orMeta?.keyHelpUrl || 'https://openrouter.ai/settings/keys')}" target="_blank" rel="noopener" class="btn sm soft">키 발급 페이지 ↗</a>
              </div>
              <div class="sub small" style="line-height:1.5">
                OpenRouter 키 하나로 Gemini / Claude / GPT 등 모든 모델을 바로 이용할 수 있으며, 3단계 프롬프트 캐싱과 세션 고정 라우팅이 자동 적용됩니다.
              </div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                <input type="password" class="inp" id="stOpenRouterApiKey" value="${esc(
                  savedOrKey
                )}" placeholder="sk-or-v1-..." autocomplete="off" spellcheck="false" style="flex:1;min-width:200px">
                <button type="button" class="btn sm" id="btnToggleOrKeyVis">표시</button>
                ${hasOrKey ? `<button type="button" class="btn sm danger" id="btnClearOrKey">지우기</button>` : ''}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn sm primary" id="btnSaveAndTestOrKey">${UI_ICONS.check}<span>키 저장 및 연결 확인</span></button>
                <button type="button" class="btn sm soft" id="btnSyncOrCatalog">↻ 최신 모델 목록 동기화</button>
              </div>
              <div id="stOrTestResultBox" hidden style="padding:10px 12px;border-radius:10px;border:1px solid var(--sep);font-size:13px;line-height:1.5"></div>
            </div>
          </div>

          <div class="hig-sec-group">
            <div class="hig-sec-label">프롬프트 캐싱 및 가격 정책</div>
            <div class="sub-card" style="gap:10px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                <div>
                  <div style="font-weight:650;font-size:13.5px">Claude 명시적 캐시 유지 시간 (TTL)</div>
                  <div class="sub small">5분(쓰기 1.25×, 읽기 0.1× · 1회 재사용 시 이득), 1시간(쓰기 2.0×, 읽기 0.1× · 5분 이상 장문 독서 시 2회 재사용부터 이득), 자동(실제 대화 간격 맞춤)을 선택합니다.</div>
                </div>
                <div class="seg" id="stSegCacheTtl">
                  <button type="button" class="${curTtl === '5m' ? 'on' : ''}" data-cache-ttl="5m">5분</button>
                  <button type="button" class="${curTtl === 'auto' ? 'on' : ''}" data-cache-ttl="auto">자동</button>
                  <button type="button" class="${curTtl === '1h' ? 'on' : ''}" data-cache-ttl="1h">1시간</button>
                  <button type="button" class="${curTtl === 'off' ? 'on' : ''}" data-cache-ttl="off">끄기</button>
                </div>
              </div>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer">
                <div>
                  <div style="font-weight:650;font-size:13.5px">엄격한 데이터 비보관(ZDR) 엔드포인트만 제한 사용</div>
                  <div class="sub small">세션 고정 라우팅(session_id)은 항상 자동 적용됩니다. 이 옵션을 켜면 ZDR 공급자만 강제하여 일부 모델에서 공급자 캐시 재사용이 제한될 수 있으므로 기본은 꺼 둡니다.</div>
                </div>
                <input type="checkbox" class="switch" id="stOrZdrToggle" ${p.openrouterZdr === true ? 'checked' : ''}>
              </label>
              <details style="padding-top:4px;border-top:1px solid var(--border-subtle)">
                <summary class="small sub" style="cursor:pointer;font-weight:650">상세 가격 정책 및 현재 선택 모델 단가 확인</summary>
                <div class="small sub" style="display:flex;flex-direction:column;gap:4px;margin-top:8px;line-height:1.55">
                  <div>• <strong>현재 선택 모델 (${esc(p.activeModel)}):</strong> ${
                    activePr.isFree
                      ? '무료 (0원)'
                      : activePr.priceKnown === false
                      ? '단가 미확인 (임의로 0원 처리하지 않음)'
                      : `입력 $${Number(activePr.inPerM || 0).toFixed(2)}/1M · 캐시 읽기 $${Number(
                          activePr.cacheReadPerM ?? (activePr.inPerM || 0) * 0.1
                        ).toFixed(3)}/1M · 출력 $${Number(activePr.outPerM || 0).toFixed(2)}/1M`
                  }</div>
                  <div>• <strong>3영역 캐시 보호 구조:</strong> 작품·세계관·고정 규칙(영역 1)과 장기기억·유저노트(영역 2)의 캐시 경계를 분리하여 장기기억이 갱신되어도 작품 프롬프트 캐시는 무효화되지 않습니다.</div>
                  <div>• <strong>최소 캐싱 토큰:</strong> Claude Opus 4.5/4.6 및 Haiku 4.5는 4,096 tok, Opus 4.7은 2,048 tok, Sonnet 및 Gemini는 1,024~2,048 tok 이상부터 캐시가 활성화됩니다.</div>
                </div>
              </details>
            </div>
          </div>

          <div class="hig-sec-group">
            <div class="hig-sec-label">사용량 및 비용</div>
            <div id="usageSettingsSlot" style="display:flex;flex-direction:column;gap:12px"></div>
          </div>`;
      } else if (curSection === 'data') {
        const pendingCnt = S.getPendingSyncCount?.() || 0;
        const syncReady = S.isAnyCloudReady();
        const lastRoom = state.rooms.find((r) => r.id === (state.activeRoomId || p.lastActiveRoomId));
        const lastRoomName = lastRoom ? getCleanRoomTitleInfo(lastRoom).title : '';

        paneHtml = `
          <div class="hig-sec-group">
            <div class="hig-sec-label">PC 및 모바일 동기화</div>
            <div class="sub-card" style="gap:10px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <div>
                  <div style="display:flex;align-items:center;gap:7px">
                    <span class="dot ${syncReady ? (pendingCnt > 0 ? 'warn' : 'ok') : 'idle'}"></span>
                    <strong style="font-size:13.5px">${
                      !syncReady
                        ? '이 기기에만 저장 중 (내 계정에서 로그인하면 기기 간 자동 동기화)'
                        : pendingCnt > 0
                        ? `동기화 대기 항목 ${pendingCnt}건 자동 전송 중`
                        : 'PC / 모바일 모든 대화와 장기기억이 최신 상태입니다'
                    }</strong>
                  </div>
                  <div class="sub small" style="margin-top:3px">
                    채팅 내역, 장기기억, 작품 설정, 대화 프로필, 유저 노트, 삽화 데이터가 별도 내보내기 없이 자동으로 동기화됩니다.${
                      lastRoomName ? ` (최근 이어한 대화: ${esc(lastRoomName)})` : ''
                    }
                  </div>
                </div>
                ${
                  syncReady
                    ? `<button type="button" class="btn sm primary" id="btnTestAndSyncGDrive">지금 동기화</button>`
                    : `<button type="button" class="btn sm primary" id="btnDataGoLogin">로그인하기</button>`
                }
              </div>
            </div>
          </div>

          <div class="hig-sec-group">
            <div class="hig-sec-label">백업 및 데이터 가져오기</div>
            <div class="sub-card" style="gap:10px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <div>
                  <strong style="font-size:13.5px">서재 전체 백업 및 복원</strong>
                  <div class="sub small">모든 작품, 대화 내역, 장기기억, 프로필을 하나의 <code>.json</code> 파일로 보관하거나 복원합니다.</div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn sm primary" id="btnExportFullBackup">백업 저장 (.json)</button>
                  <button type="button" class="btn sm" id="btnImportFullBackup">백업 복원</button>
                  <input type="file" id="inpRestoreBackup" accept=".json,application/json" hidden>
                </div>
              </div>
              <div style="border-top:1px solid var(--sep);padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <div>
                  <strong style="font-size:13.5px">기존 크랙 대화 파일 가져오기</strong>
                  <div class="sub small">저장해 둔 대화 로그(<code>.json / .txt / .html / .epub</code>)를 불러와 바로 이어서 대화합니다.</div>
                </div>
                <button type="button" class="btn sm soft" id="btnDataOpenLogImport">대화 가져오기</button>
              </div>
            </div>
          </div>

          <div class="hig-sec-group">
            <details ${openGuideSub ? 'open' : ''} class="sub-card">
              <summary style="cursor:pointer;font-weight:700;font-size:13.5px">사용법 안내</summary>
              <div id="guideSettingsSlot" style="display:flex;flex-direction:column;gap:12px;margin-top:12px"></div>
            </details>
          </div>`;
      }

      const saveOpenRouterKeyFromDom = async () => {
        const inp = $('stOpenRouterApiKey');
        if (!inp) return;
        const trimmed = inp.value.trim();
        const nextKeys = { ...(state.secrets?.keys || {}), openrouter: trimmed };
        state.secrets = S.saveSecrets({ keys: nextKeys });
        autoPickAvailableModelIfNeeded();
        await savePrefs();
        refreshModelCapsule();
        renderSidebarAndCounts();
      };

      openModal(
        `
        <div class="modal-sheet wide hig-settings-modal" style="max-width:740px;max-height:min(88dvh,740px)">
          <div class="modal-header">
            <h2>설정</h2>
            <button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button>
          </div>
          <div class="hig-settings-shell">
            <nav class="hig-settings-nav" aria-label="설정 분류">
              ${navHtml}
            </nav>
            <div class="hig-settings-pane">
              <h3 class="hig-settings-pane-title">${esc(SETTINGS_SECTIONS[curSection] || '설정')}</h3>
              ${paneHtml}
            </div>
          </div>
        </div>`,
        {
          key: 'settings',
          onReturn: () => renderSettings(),
          onBeforeClose: async () => {
            if (curSection === 'api') await saveOpenRouterKeyFromDom();
            return true;
          },
        }
      );

      document.querySelectorAll('[data-hig-sec]').forEach((btn) => {
        btn.onclick = async () => {
          if (curSection === 'api') await saveOpenRouterKeyFromDom();
          curSection = btn.dataset.higSec;
          renderSettings();
        };
      });

      $('btnOpenGdLoginSheet')?.addEventListener('click', () => openGDriveAuthModal({ canClose: true, defaultMode: 'login' }));
      $('btnOpenGdRegisterSheet')?.addEventListener('click', () => openGDriveAuthModal({ canClose: true, defaultMode: 'register' }));
      $('btnGdLogoutInSettings')?.addEventListener('click', () => performGDriveLogout());
      $('btnSaveAccountDisplayName')?.addEventListener('click', async () => {
        const nextName = ($('inpAccountDisplayName')?.value || '').trim();
        if (!nextName) {
          toast('표시할 이름을 입력해 주세요.', 'warn');
          return;
        }
        try {
          await S.updateGDriveProfile({ displayName: nextName });
          applyVisualPrefs();
          renderSidebarAndCounts();
          renderSettings();
          toast('표시 이름을 저장했어요.');
        } catch (err) {
          toast(err.message || '이름 변경 실패', 'err');
        }
      });
      $('stGdSyncKeys')?.addEventListener('change', (e) => {
        state.gdriveCfg = S.saveGDriveConfig({
          ...S.loadGDriveConfig(),
          syncApiKeys: e.target.checked,
        });
        toast(e.target.checked ? 'API 키 계정 동기화를 켰어요.' : 'API 키 계정 동기화를 껐어요.');
      });

      $('stSegColorMode')?.querySelectorAll('[data-st-cmode]').forEach((b) => {
        b.onclick = async () => {
          p.colorMode = b.dataset.stCmode === 'dark' ? 'dark' : 'light';
          await savePrefs();
          renderSidebarAndCounts();
          if (state.nav === 'stories') renderStoriesGrid();
          else if (state.nav === 'chats') renderChatRoomsView();
          else if (state.nav === 'chatroom') renderActiveChatRoom();
          renderSettings();
        };
      });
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
          renderSidebarAndCounts();
          if (state.nav === 'stories') renderStoriesGrid();
          else if (state.nav === 'chats') renderChatRoomsView();
          else if (state.nav === 'chatroom') renderActiveChatRoom();
          renderSettings();
          toast(`${THEME_META[picked].label} 테마로 변경했어요.`);
        };
      });
      $('stFontFamily')?.addEventListener('change', async (e) => {
        p.fontFamily = e.target.value;
        await savePrefs();
        if (state.nav === 'chatroom') renderActiveChatRoom();
      });
      $('stFontWeight')?.addEventListener('change', async (e) => {
        p.chatFontWeight = e.target.value;
        await savePrefs();
        if (state.nav === 'chatroom') renderActiveChatRoom();
      });
      $('rngStFontSize')?.addEventListener('input', async (e) => {
        p.fontSize = Number(e.target.value) || 16;
        if ($('lblStFontSize')) $('lblStFontSize').textContent = `${p.fontSize}px`;
        await savePrefs();
      });
      $('rngStLineHeight')?.addEventListener('input', async (e) => {
        p.lineHeight = Number(e.target.value) || 1.65;
        if ($('lblStLineHeight')) $('lblStLineHeight').textContent = p.lineHeight.toFixed(2);
        await savePrefs();
      });
      $('stItalicNar')?.addEventListener('change', async (e) => {
        p.italicNarration = e.target.checked;
        await savePrefs();
      });
      $('stDlgHighlight')?.addEventListener('change', async (e) => {
        p.dialogueHighlight = e.target.checked;
        const blk = $('stDlgStrengthBlock');
        if (blk) blk.style.display = p.dialogueHighlight ? 'flex' : 'none';
        await savePrefs();
        if (state.nav === 'chatroom') renderActiveChatRoom();
      });
      $('rngStDlgStrength')?.addEventListener('input', async (e) => {
        p.dialogueStrength = Number(e.target.value) || 26;
        const lbl = $('lblStDlgStrength');
        if (lbl) lbl.textContent = `${p.dialogueStrength}%`;
        await savePrefs();
        if (state.nav === 'chatroom') renderActiveChatRoom();
      });
      if (curSection === 'appearance' && $('ponkkuSettingsSlot')) {
        mountPonkkuConfigurator($('ponkkuSettingsSlot'));
      }

      if (curSection === 'chat') {
        const modalRoot = $('modalRoot');
        const lenSteps = L.REPLY_LENGTH_STEPS || [];
        const strictReasoner = L.isStrictReasoningModel?.(p.activeModel);
        const rawThinkSteps = L.THINKING_LEVEL_STEPS || [];
        const thinkSteps = strictReasoner ? rawThinkSteps.filter((s) => s.key !== 'off') : rawThinkSteps;

        $('stChatActiveModel')?.addEventListener('change', async (e) => {
          p.activeModel = e.target.value;
          await savePrefs();
          refreshModelCapsule();
          if (state.nav === 'chatroom') renderActiveChatRoom();
          renderSettings();
        });
        bindSteppedSlider(modalRoot, 'stChatLenSlider', lenSteps, async (nextKey, stepObj) => {
          p.replyLengthMode = nextKey;
          if (stepObj?.targetChars) p.replyTargetChars = stepObj.targetChars;
          await savePrefs();
          if (state.nav === 'chatroom') renderActiveChatRoom();
          if (L.supportsThinkingLevel(p.activeModel)) renderSettings();
        });
        if (L.supportsThinkingLevel(p.activeModel)) {
          bindSteppedSlider(modalRoot, 'stChatThinkSlider', thinkSteps, async (nextKey) => {
            p.thinkLevel = nextKey;
            await savePrefs();
            if (state.nav === 'chatroom') renderActiveChatRoom();
            renderSettings();
          });
        }
        $('stSegChatUi')?.querySelectorAll('[data-st-cui]').forEach((b) => {
          b.onclick = async () => {
            p.crackChatUi = b.dataset.stCui === 'bubble' ? 'bubble' : 'novel';
            await savePrefs();
            if (state.nav === 'chatroom') renderActiveChatRoom();
            renderSettings();
          };
        });
        $('stAutoMemToggle')?.addEventListener('change', async (e) => {
          p.rpAutoEnabled = Boolean(e.target.checked);
          if (!(Number(p.rpAutoEveryTurns) >= 2)) {
            p.rpAutoEveryTurns = Number(p._savedRpAutoEveryTurns) >= 2 ? Number(p._savedRpAutoEveryTurns) : 10;
          } else {
            p._savedRpAutoEveryTurns = p.rpAutoEveryTurns;
          }
          await savePrefs();
        });
        $('stRecentRawTurns')?.addEventListener('change', async (e) => {
          const nextRaw = Math.max(1, Math.min(30, Number(e.target.value) || 6));
          p.recentRawTurns = nextRaw;
          p.contextMessages = nextRaw * 2;
          await savePrefs();
          renderSettings();
        });
        $('stCommonRulesToggle')?.addEventListener('change', async (e) => {
          window.DearestRphGuides.switchTuning(p, e.target.checked);
          await savePrefs();
        });
        $('stShowSitImg')?.addEventListener('change', async (e) => {
          p.showSituationImages = e.target.checked;
          await savePrefs();
          if (state.nav === 'chatroom') renderActiveChatRoom();
        });
        $('stEnterSend')?.addEventListener('change', async (e) => {
          p.enterToSend = e.target.checked;
          await savePrefs();
        });
      }

      if (curSection === 'api') {
        if ($('usageSettingsSlot')) {
          mountUsageLedgerPane($('usageSettingsSlot'));
        }
        $('stSegCacheTtl')?.querySelectorAll('[data-cache-ttl]').forEach((b) => {
          b.onclick = async () => {
            p.claudeCacheTtl = ['5m', '1h', 'auto', 'off'].includes(b.dataset.cacheTtl) ? b.dataset.cacheTtl : '5m';
            await savePrefs();
            renderSettings();
          };
        });
        $('stOrZdrToggle')?.addEventListener('change', async (e) => {
          p.openrouterZdr = Boolean(e.target.checked);
          await savePrefs();
        });
        $('stOpenRouterApiKey')?.addEventListener('change', () => {
          saveOpenRouterKeyFromDom();
        });
        $('btnToggleOrKeyVis')?.addEventListener('click', () => {
          const inp = $('stOpenRouterApiKey');
          const btn = $('btnToggleOrKeyVis');
          if (!inp || !btn) return;
          const show = inp.type === 'password';
          inp.type = show ? 'text' : 'password';
          btn.textContent = show ? '숨김' : '표시';
        });
        $('btnClearOrKey')?.addEventListener('click', async () => {
          if ($('stOpenRouterApiKey')) $('stOpenRouterApiKey').value = '';
          await saveOpenRouterKeyFromDom();
          renderSettings();
          toast('OpenRouter API 키를 지웠어요.');
        });
        $('btnSyncOrCatalog')?.addEventListener('click', async () => {
          await saveOpenRouterKeyFromDom();
          const btn = $('btnSyncOrCatalog');
          if (btn) {
            btn.disabled = true;
            btn.textContent = '동기화 중…';
          }
          try {
            const keyNow = String(state.secrets?.keys?.openrouter || '').trim();
            const fetched = await L.fetchLiveProviderModels('openrouter', keyNow);
            p.extraModels = p.extraModels || {};
            const existing = Array.isArray(p.extraModels.openrouter) ? p.extraModels.openrouter : [];
            const presetSet = new Set((L.BUILTIN_PROVIDERS.openrouter?.presets || []).map((x) => x[0]));
            const seen = new Set([...presetSet, ...existing.map((x) => x[0])]);
            let addedCnt = 0;
            for (const [id, lbl] of fetched) {
              if (!seen.has(id) && !L.isDeprecatedModelId?.(id)) {
                existing.push([id, lbl]);
                seen.add(id);
                addedCnt++;
              }
            }
            p.extraModels.openrouter = existing;
            await savePrefs();
            renderSettings();
            toast(addedCnt > 0 ? `최신 OpenRouter 모델 ${addedCnt}종을 불러왔어요!` : '이미 최신 모델 목록이 반영되어 있어요.');
          } catch (err) {
            toast(err.message || '모델 목록 동기화 실패', 'err', 4000);
            if (btn) {
              btn.disabled = false;
              btn.textContent = '↻ 최신 모델 목록 동기화';
            }
          }
        });
        $('btnSaveAndTestOrKey')?.addEventListener('click', async () => {
          await saveOpenRouterKeyFromDom();
          const keyNow = String(state.secrets?.keys?.openrouter || '').trim();
          const box = $('stOrTestResultBox');
          const btn = $('btnSaveAndTestOrKey');
          if (!keyNow) {
            toast('OpenRouter API 키(sk-or-...)를 먼저 입력해 주세요.', 'warn');
            $('stOpenRouterApiKey')?.focus();
            return;
          }
          if (!box || !btn) return;
          box.hidden = false;
          box.style.background = 'var(--panel-2)';
          box.style.borderColor = 'var(--sep)';
          box.textContent = 'OpenRouter 키를 확인하고 있습니다…';
          btn.disabled = true;
          try {
            const resp = await fetch('https://openrouter.ai/api/v1/auth/key', {
              method: 'GET',
              headers: { Authorization: `Bearer ${keyNow}` },
            });
            if (!resp.ok) throw new Error(`유효하지 않은 OpenRouter 키입니다 (HTTP ${resp.status})`);
            const info = await resp.json().catch(() => ({}));
            const usageUsd = Number(info?.data?.usage);
            const limitUsd = info?.data?.limit != null ? Number(info.data.limit) : null;
            const quotaTxt = Number.isFinite(usageUsd)
              ? ` (누적 사용 $${usageUsd.toFixed(3)}${limitUsd != null ? ` / 한도 $${limitUsd.toFixed(2)}` : ''})`
              : '';
            box.style.background = 'rgba(22, 163, 74, 0.12)';
            box.style.borderColor = 'rgba(22, 163, 74, 0.45)';
            box.innerHTML = `<strong>OpenRouter 연결 완료!</strong>${esc(quotaTxt)} 이제 원하는 작품을 골라 바로 채팅을 시작할 수 있습니다.`;
            L.fetchOpenRouterCatalog?.({ force: true }).catch(() => {});
            toast('OpenRouter 연결이 확인되었어요!');
          } catch (err) {
            box.style.background = 'rgba(220, 38, 38, 0.10)';
            box.style.borderColor = 'rgba(220, 38, 38, 0.45)';
            box.innerHTML = `<strong>연결 확인 실패:</strong> ${esc(err.message || String(err))}`;
          } finally {
            btn.disabled = false;
          }
        });
      }

      if (curSection === 'data') {
        if ($('guideSettingsSlot') && TUT?.mountSettingsGuidePane) {
          TUT.mountSettingsGuidePane($('guideSettingsSlot'), getTutorialHooks());
        }
        $('btnDataGoLogin')?.addEventListener('click', () => {
          curSection = 'account';
          renderSettings();
        });
        $('btnDataOpenLogImport')?.addEventListener('click', () => {
          openCrackLogImportModal();
        });
        $('btnTestAndSyncGDrive')?.addEventListener('click', async () => {
          const btn = $('btnTestAndSyncGDrive');
          if (btn) {
            btn.disabled = true;
            btn.textContent = '동기화 중…';
          }
          try {
            await S.syncAllWithCloud();
            await reloadAllData();
            if (state.nav === 'stories') renderStoriesGrid();
            else if (state.nav === 'chats') renderChatRoomsView();
            else if (state.nav === 'chatroom') renderActiveChatRoom();
            renderSettings();
            toast('기기 간 동기화가 완료되었어요!');
          } catch (err) {
            toast(err.message || '동기화 실패', 'err', 4200);
            if (btn) {
              btn.disabled = false;
              btn.textContent = '지금 동기화';
            }
          }
        });
        $('btnExportFullBackup')?.addEventListener('click', async () => {
          const dump = {
            kind: 'dearest-chat-backup',
            version: 5,
            exportedAt: new Date().toISOString(),
            stories: await S.listStoriesForCurrentUser(),
            rooms: await S.listRoomsForCurrentUser(),
            personas: await S.listPersonasForCurrentUser(),
            prefs: state.prefs,
            usageLedger: await S.getUsageLedger().catch(() => null),
          };
          downloadBlobFile(
            JSON.stringify(dump, null, 2),
            `디어리스트챗_내서재백업_${new Date().toISOString().slice(0, 10)}.json`
          );
          toast('전체 백업 파일(.json)을 저장했어요.');
        });
        $('btnImportFullBackup')?.addEventListener('click', () => $('inpRestoreBackup')?.click());
        $('inpRestoreBackup')?.addEventListener('change', async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          showUploadProgress({ title: '전체 서재 백업 복원 중…', current: 0, total: 0, detail: f.name });
          try {
            const j = JSON.parse(await f.text());
            const stList = j.stories || [];
            const rmList = j.rooms || [];
            const psList = j.personas || [];
            const totalItems = stList.length + rmList.length + psList.length;
            if (!totalItems && !j.prefs) throw new Error('디어리스트챗 백업 파일이 아닙니다.');
            const shorter = rmList.filter((rm) => (state.rooms.find((r) => r.id === rm.id)?.turns || []).length > (rm.turns || []).length);
            if (shorter.length && !confirm(`대화방 ${shorter.length}개는 지금 저장된 대화가 백업보다 깁니다. 백업 내용으로 바꾸면 그 뒤의 대화가 사라집니다. 계속할까요?`)) {
              finishUploadProgress('복원을 취소했습니다.', '바뀐 내용이 없습니다.');
              return;
            }
            let doneItems = 0;
            for (const st of stList) {
              await S.saveStory(st);
              doneItems++;
              showUploadProgress({ title: '전체 서재 백업 복원 중…', current: doneItems, total: totalItems, detail: st.title || '스토리' });
            }
            for (const rm of rmList) {
              await S.saveRoom(rm);
              doneItems++;
              showUploadProgress({ title: '전체 서재 백업 복원 중…', current: doneItems, total: totalItems, detail: rm.title || '대화방' });
            }
            for (const ps of psList) {
              await S.savePersona(ps);
              doneItems++;
              showUploadProgress({ title: '전체 서재 백업 복원 중…', current: doneItems, total: totalItems, detail: ps.name || '프로필' });
            }
            if (j.usageLedger && typeof j.usageLedger === 'object') {
              await S.setKv(`usageLedger:${S.currentUserId()}`, j.usageLedger);
            }
            if (j.prefs) {
              // 예전 백업에 없는 설정은 지금 값을 유지한다
              state.prefs = { ...state.prefs, ...j.prefs };
              await savePrefs();
            }
            await reloadAllData();
            switchNav(state.nav);
            renderSettings();
            finishUploadProgress('서재 백업 복원 완료!', `스토리 ${stList.length}개 · 대화방 ${rmList.length}개 · 프로필 ${psList.length}개`);
            toast('백업 복원이 완료되었어요!');
          } catch (err) {
            failUploadProgress('백업 파일 복원 실패', err?.message || String(err));
            toast('백업 파일을 읽지 못했어요: ' + err.message, 'err');
          }
        });
      }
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
    }, 300);
    setTimeout(() => URL.revokeObjectURL(url), blob.size > 5e6 ? 120000 : 2000);
  }

  async function applyParsedRpHelperRoom(targetRoom, parsedItem, extraLoreCards = []) {
    if (targetRoom && parsedItem?.rpMemory) {
      if (RP.mergeRpHelperRoomDataIntoRoom) {
        RP.mergeRpHelperRoomDataIntoRoom(
          targetRoom,
          {
            ...parsedItem,
            loreCards: [...(parsedItem.loreCards || []), ...extraLoreCards],
          },
          { overwriteTextFields: true }
        );
      } else {
        targetRoom.rpMemory = {
          ...RP.createEmptyMemory(),
          ...parsedItem.rpMemory,
          updatedAt: Date.now(),
        };
      }
      targetRoom.rpMemoryEnabled = true;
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

  // 원본의 "복원할 항목 선택" 창. 고른 방의 기억을 백업 것으로 바꾼다
  async function openRphRestoreDialog(doc, parsed, targetRoom, onAfter) {
    const when = (t) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const idsOf = (r) => [r?.sourceChatId, r?.apiChatId].filter(Boolean).map(String);
    const roomFor = (id) => (idsOf(targetRoom).includes(id) ? targetRoom : state.rooms.find((r) => String(r.sourceChatId || '') === id) || state.rooms.find((r) => String(r.apiChatId || '') === id) || null);
    const rooms = parsed.rooms.map((item) => {
      const local = roomFor(String(item.chatId));
      const here = Number(local?.rpMemory?.updatedAt) || 0;
      const saved = Number(item.savedAt) || 0;
      return { item, id: String(item.chatId), local, tags: [local && local === targetRoom ? '현재 방' : '', !local ? '신규' : saved && here > saved ? '변경 있음' : ''].filter(Boolean), sum: `방 ID ${item.chatId}${saved ? ` · 백업 속 기억이 마지막으로 바뀐 때 ${when(saved)}` : ''}${here ? ` · 이 기기 기억 ${when(here)}` : ''}` };
    });
    const known = new Set(rooms.map((r) => r.id));
    const used = new Set((doc.data.rooms || []).flatMap((r) => [...(r.activeLorePackIds || []), r.autoCharacterLibraryId, r.lastExtraLibraryId]).filter(Boolean).map(String));
    // 방에 딸린 자료집은 방과 함께 오므로, 어느 방에도 딸리지 않은 것만 따로 고른다
    const libs = targetRoom ? (doc.data.characterLibraries || []).filter((l) => !used.has(String(l.scopeId)) && !known.has(String(l.ownerChatId || ''))).map((l) => ({ lib: l, id: String(l.scopeId), label: l.name || l.title || l.scopeId })) : [];
    const common = window.DearestRphSheets.hasSettings(doc.data) ? { settings: true } : null;
    const pick = new Set();
    const rowHtml = (kind, x, i, label, sum, tags = []) => `<label class="rph-pick"><input type="checkbox" data-rph-${kind}="${i}"><span><b>${esc(label)}${tags.map((t) => ` <span class="tag accent">${esc(t)}</span>`).join('')}</b><small>${esc(sum)}</small></span></label>`;
    openModal(`
      <div class="modal-sheet" id="rphRestoreSheet">
        <div class="modal-header">
          <h2>복원할 항목 선택</h2>
          <button type="button" class="tbtn icon" data-close-modal>✕</button>
        </div>
        <div class="modal-content">
          <div class="rph-pick-bar">
            ${rooms.some((r) => r.local && r.local === targetRoom) ? '<button type="button" class="btn sm" data-rph-pickset="cur">현재 방만</button>' : ''}
            <button type="button" class="btn sm" data-rph-pickset="all">전체 선택</button>
            <button type="button" class="btn sm" data-rph-pickset="none">선택 해제</button>
          </div>
          <div class="rph-pick-list">
            ${rooms.length ? `<b class="rph-pick-h">방</b>${rooms.map((r, i) => rowHtml('room', r, i, r.item.title, r.sum, r.tags)).join('')}` : ''}
            ${libs.length ? `<b class="rph-pick-h">자료집</b>${libs.map((l, i) => rowHtml('lib', l, i, l.label, '고르면 현재 방의 자료집에 넣습니다')).join('')}` : ''}
            ${common ? `<b class="rph-pick-h">공통</b>${rowHtml('common', common, 0, '공용 지침·프리셋·인지 설정 복원', '모든 방에 적용되는 설정을 백업의 것으로 바꿉니다')}` : ''}
          </div>
          <div class="sub small">선택한 방의 기억과 자료집을 백업으로 교체합니다. 대화 내용과 API 연결 설정은 유지됩니다.</div>
        </div>
        <div class="modal-footer">
          <span class="sub small" id="rphPickCount" style="margin-right:auto">0개 선택</span>
          <button type="button" class="btn" data-close-modal>취소</button>
          <button type="button" class="btn primary" id="rphBtnRestorePicked" disabled>선택 항목 복원</button>
        </div>
      </div>`);
    const sheet = $('rphRestoreSheet');
    const boxes = [...sheet.querySelectorAll('.rph-pick input')];
    const entryOf = (el) => (el.dataset.rphCommon !== undefined ? common : el.dataset.rphRoom !== undefined ? rooms[Number(el.dataset.rphRoom)] : libs[Number(el.dataset.rphLib)]);
    const count = () => {
      pick.clear();
      for (const el of boxes) if (el.checked) pick.add(entryOf(el));
      $('rphPickCount').textContent = `${pick.size}개 선택`;
      $('rphBtnRestorePicked').disabled = !pick.size;
    };
    for (const el of boxes) el.onchange = count;
    sheet.querySelectorAll('[data-rph-pickset]').forEach((b) => {
      b.onclick = () => {
        for (const el of boxes) el.checked = b.dataset.rphPickset === 'all' || (b.dataset.rphPickset === 'cur' && entryOf(el).local === targetRoom && Boolean(targetRoom));
        count();
      };
    });
    $('rphBtnRestorePicked').onclick = async () => {
      const btn = $('rphBtnRestorePicked');
      if (btn.disabled) return;
      btn.disabled = true;
      btn.textContent = '복원하는 중';
      const pickedRooms = rooms.filter((r) => pick.has(r));
      const pickedLibs = libs.filter((l) => pick.has(l));
      try {
        const res = await restoreRphRooms(doc, pickedRooms, pickedLibs, targetRoom, pick.has(common));
        await closeModal({ force: true });
        await refreshRooms();
        // 열려 있는 RP 도우미 창과 목록이 같은 방을 보게 한다
        if (targetRoom) state.rooms = state.rooms.map((r) => (r.id === targetRoom.id ? targetRoom : r));
        if (!targetRoom && res.opened) {
          state.activeRoomId = res.opened.id;
          await closeModal({ all: true });
          switchNav('chatroom');
        } else {
          renderSidebarAndCounts();
          renderActiveChatRoom();
          onAfter?.();
        }
        toast(`복원했습니다. ${[pickedRooms.length ? `방 ${pickedRooms.length}개` : '', pickedLibs.length ? `자료집 ${pickedLibs.length}개` : '', pick.has(common) ? '공용 설정' : ''].filter(Boolean).join(', ')}`);
        if (!res.kept) toast('저장 공간이 모자라 백업 원본은 이 기기에 남기지 못했습니다. 다시 내보낼 때 쓰도록 백업 파일을 지우지 말고 보관해 주세요.', 'warn', 9000);
      } catch (err) {
        toast(`복원하지 못했습니다. 기존 기억은 그대로입니다. ${err.message || err}`, 'err', 7000);
        btn.disabled = false;
        btn.textContent = '선택 항목 복원';
      }
    };
  }

  // 바꿀 내용을 모두 만들어 둔 뒤에 저장한다. 중간에 실패하면 이미 바꾼 방도 되돌린다
  async function restoreRphRooms(doc, picked, pickedLibs, targetRoom, withSettings = false) {
    const V = window.DearestRphBackup;
    const copy = (v) => JSON.parse(JSON.stringify(v));
    const tied = new Map((await V.links().catch(() => [])).map((l) => [l.roomId, l]));
    const linked = Boolean(targetRoom?.sourceChatId || targetRoom?.apiChatId);
    const jobs = picked.map(({ item, local }) => {
      const target = local || (targetRoom && !linked && picked.length === 1 ? targetRoom : null);
      const persona = state.personas.find((p) => p.isDefault) || state.personas[0];
      const next = target ? copy(target) : { storyId: findMatchingStoryId(item.title), title: item.title, userName: persona?.name || '유저', personaId: persona?.id || '', rpMemoryEnabled: true, turns: [] };
      RP.restoreRoomFromRph(next, item, { previous: target ? tied.get(target.id)?.base : null });
      return { item, target, next };
    });
    if (pickedLibs.length) {
      const cards = pickedLibs.flatMap((l) => RP.parseRpHelperFile({ _rpHelperBackup: true, rooms: [], characterLibraries: [l.lib] }).allLoreCards);
      let job = jobs.find((j) => j.target === targetRoom);
      if (!job) jobs.push((job = { target: targetRoom, next: copy(targetRoom) }));
      const ids = new Set(cards.map((c) => String(c.id)));
      job.next.lorebook = [...(job.next.lorebook || []).filter((c) => !ids.has(String(c?.id))), ...cards];
    }
    const undo = [];
    let fileId = '';
    const prefsWas = copy({ rphGuides: state.prefs.rphGuides, rphPresets: state.prefs.rphPresets, rphCognition: state.prefs.rphCognition });
    try {
      if (withSettings) {
        window.DearestRphSheets.importSettings(doc.data);
        await savePrefs();
      }
      for (const j of jobs) {
        if (j.target) {
          undo.push({ target: j.target, before: copy(j.target) });
          if (j.item) await RT.saveCheckpoint(j.target, j.target.rpMemory, j.next.rpMemory, 'restore');
          for (const k of Object.keys(j.target)) if (!(k in j.next)) delete j.target[k];
          Object.assign(j.target, j.next);
          j.saved = await S.saveRoom(j.target);
        } else {
          j.saved = await S.saveRoom(j.next);
          undo.push({ made: j.saved.id });
        }
      }
    } catch (err) {
      if (withSettings) {
        for (const k of ['rphGuides', 'rphPresets', 'rphCognition']) state.prefs[k] = prefsWas[k];
        await savePrefs().catch(() => {});
      }
      for (const u of undo.reverse()) {
        if (u.made) { await S.deleteRoom(u.made).catch(() => {}); continue; }
        for (const k of Object.keys(u.target)) delete u.target[k];
        Object.assign(u.target, u.before);
        await S.saveRoom(u.target).catch(() => {});
      }
      throw err;
    }
    let kept = true;
    try {
      if (picked.length || withSettings) fileId = await V.keep(doc);
      for (const j of jobs) if (j.item) await V.link(j.saved.id, fileId, String(j.item.chatId), j.item);
    } catch (err) {
      console.warn('[RP 도우미] 백업 원본을 보관하지 못했습니다', err);
      kept = false;
    }
    return { kept, opened: jobs.length === 1 && !withSettings && !jobs[0].target ? jobs[0].saved : null };
  }

  async function saveRphBackup() {
    try {
      const res = await window.DearestRphBackup.build({
        rooms: state.rooms,
        titleOf: (r) => getCleanRoomTitleInfo(r).title,
        userOf: (r) => state.personas.find((p) => p.id === r.personaId)?.name || r.userName || '',
        settings: window.DearestRphSheets.exportSettings(),
      });
      downloadBlobFile(res.blob, `RP도우미_백업_${new Date().toISOString().slice(0, 10)}.json`, 'application/json;charset=utf-8');
      const mb = Math.ceil(res.blob.size / 1024 / 1024);
      if (mb > 100) toast(`백업 파일이 약 ${mb}MB입니다. 크랙의 RP 도우미는 100MB까지만 복원할 수 있습니다.`, 'warn', 9000);
      else toast('RP 도우미 백업(.json)을 저장했습니다.');
      if (res.lost) toast(`이 기기에 백업 원본이 없는 방 ${res.lost}개는 지금 보이는 기억으로만 저장했습니다.`, 'warn', 9000);
    } catch (err) {
      toast(`백업을 저장하지 못했습니다. ${err.message || err}`, 'err', 7000);
    }
  }

  async function handleRpHelperFileImport(file, targetRoom = null, onAfter = null) {
    try {
      if (file.size > 20 * 1024 * 1024) toast('백업 파일 읽는 중');
      const doc = await window.DearestRphBackup.open(file);
      const parsed = doc ? RP.parseRpHelperFile(doc.data, file.name) : RP.parseRpHelperFile(await file.text(), file.name);
      if (doc && (parsed.rooms.length || (targetRoom && doc.data.characterLibraries?.length))) {
        await openRphRestoreDialog(doc, parsed, targetRoom, onAfter);
        return;
      }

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

      const use = async (item) => {
        if (targetRoom) {
          await applyParsedRpHelperRoom(targetRoom, item);
          renderActiveChatRoom();
          toast(`「${item.title}」 장기 기억을 현재 방에 반영했어요!`);
          onAfter?.();
          return;
        }
        const created = await S.saveRoom(RP.restoreRoomFromRph({ storyId: findMatchingStoryId(item.title), title: item.title, userName: state.personas[0]?.name || '유저', personaId: state.personas[0]?.id || '', rpMemoryEnabled: true, roomSheet: item.roomSheet || '', turns: [] }, item));
        await refreshRooms();
        state.activeRoomId = created.id;
        closeModal();
        switchNav('chatroom');
        toast(`「${item.title}」 장기 기억으로 새 대화방을 열었어요!`);
        onAfter?.();
      };
      if (parsed.rooms.length === 1) {
        await use(parsed.rooms[0]);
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
                    <span class="tag accent">카드 ${(rm.rpMemory.summaryCards || []).length} / 관계 ${(rm.rpMemory.relations || []).length}</span>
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
          await closeModal({ force: true });
          await use(item);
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
                mode === 'login' ? '아이디 또는 닉네임 입력' : '영문 / 숫자 / 한글 2자 이상'
              }" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off">
            </div>

            ${
              mode === 'register'
                ? `<div class="field-block">
                    <span class="small sub" style="font-weight:700">닉네임 (서재 이름 / 작품 공유 칩스에 표시)</span>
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
                    <span>로그인 전 이 기기에 만들어 둔 작품(${unclaimed.stories}개) / 대화(${unclaimed.rooms}개)를 내 서재로 가져오기</span>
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
        </div>`,
        { key: 'gdrive-auth', canClose }
      );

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
            await S.saveAppPrefs(initPrefs, { uid: newUidKey });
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
          if (sessionQuickOrKey) {
            await applyQuickOpenRouterSetup(sessionQuickOrKey, { silent: false });
          }
          closeModal({ force: true });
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
        closeModal({ force: true });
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

  // ==================== 8. 팝오버 (모바일 및 화면 가장자리 잘림 0% 뷰포트 클램핑) & 기존 크랙 로그 가져오기 ====================
  function openPopoverNear(anchorEl, html, { compact = false, extraClass = '', widthHint = 0 } = {}) {
    const pop = $('popoverRoot');
    if (!anchorEl || !pop) return;
    pop.className = `popover-panel${compact ? ' compact' : ''}${extraClass ? ` ${extraClass}` : ''}`;
    pop.style.width = '';
    pop.style.left = '';
    pop.style.right = '';
    pop.style.top = '';
    pop.style.bottom = '';
    pop.style.maxHeight = '';
    pop.style.overflowY = '';
    pop.style.overflowX = 'hidden';
    pop.innerHTML = html;
    pop.hidden = false;

    const vw = window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    const r = anchorEl.getBoundingClientRect();
    const isCustomSheetPop = extraClass.includes('cr-model-pop') || extraClass.includes('rph-quick-sheet');
    const mobileSheetCutoff = extraClass.includes('cr-model-pop') ? 860 : 768;
    const baseW = widthHint || (compact ? 188 : 320);
    const pw = Math.min(baseW, vw - 20);
    if (!isCustomSheetPop || vw > mobileSheetCutoff) {
      if (compact || widthHint > 0) {
        pop.style.width = `${Math.max(164, pw)}px`;
      }
      const actualW = Math.min(pop.offsetWidth || pw, vw - 20);
      const preferRightAlign = compact ? r.right > actualW + 12 : r.left + r.width / 2 > vw * 0.52;
      const rawLeft = preferRightAlign ? r.right - actualW : r.left;
      const left = Math.max(10, Math.min(rawLeft, vw - actualW - 10));
      pop.style.left = `${left}px`;

      const spaceBelow = vh - r.bottom - 14;
      const spaceAbove = r.top - 14;
      const actualH = pop.offsetHeight || 220;
      if (spaceBelow >= actualH || spaceBelow >= spaceAbove) {
        const topPx = Math.max(10, Math.min(r.bottom + 6, vh - Math.min(actualH, vh - 20) - 10));
        pop.style.top = `${topPx}px`;
        pop.style.bottom = 'auto';
        if (actualH > vh - topPx - 10) {
          pop.style.maxHeight = `${Math.max(160, vh - topPx - 10)}px`;
          pop.style.overflowY = isCustomSheetPop ? 'hidden' : 'auto';
        }
      } else {
        const botPx = Math.max(10, vh - r.top + 8);
        pop.style.bottom = `${botPx}px`;
        pop.style.top = 'auto';
        if (actualH > r.top - 18) {
          pop.style.maxHeight = `${Math.max(180, r.top - 18)}px`;
          pop.style.overflowY = isCustomSheetPop ? 'hidden' : 'auto';
        }
      }
    }
  }
  function closePopover() {
    const pop = $('popoverRoot');
    if (!pop) return;
    pop.hidden = true;
    pop.className = 'popover-panel';
    pop.style.width = '';
    pop.style.left = '';
    pop.style.right = '';
    pop.style.top = '';
    pop.style.bottom = '';
    pop.style.maxHeight = '';
    pop.style.overflowY = '';
    pop.style.overflowX = '';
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

  function findMatchingExistingRoom(candidate) {
    if (!candidate) return null;
    if (candidate.sourceChatId) {
      const byId = state.rooms.find(
        (r) =>
          (r.sourceChatId && r.sourceChatId === candidate.sourceChatId) ||
          (r.apiChatId && r.apiChatId === candidate.sourceChatId)
      );
      if (byId) return byId;
    }
    const candFold = P.foldName(candidate.title || '');
    if (!candFold) return null;
    const firstCandTurn = (candidate.turns || [])[0];
    const firstCandTxt = (
      firstCandTurn?.user?.content ||
      firstCandTurn?.replies?.[0]?.content ||
      ''
    )
      .replace(/\s+/g, '')
      .slice(0, 48);
    if (!firstCandTxt) return null;
    return (
      state.rooms.find((r) => {
        if (P.foldName(r.title || '') !== candFold) return false;
        const t0 = (r.turns || [])[0];
        const txt0 = (t0?.user?.content || t0?.replies?.[0]?.content || '').replace(/\s+/g, '').slice(0, 48);
        return txt0 === firstCandTxt;
      }) || null
    );
  }

  const CRACK_FULL_CONSOLE_EXTRACTOR = `(async()=>{const m=location.pathname.match(/\\/(?:stories\\/([^/]+)\\/)?(?:episodes|chats|chat|c)\\/([0-9a-f]{24})/i);if(!m){alert('크랙 채팅방 화면 안에서 실행해 주세요!');return;}const[,sidFromUrl,chatId]=m;const tok=(document.cookie.match(/(?:^|;\\s*)access_token=([^;]+)/)||[])[1]?decodeURIComponent(document.cookie.match(/(?:^|;\\s*)access_token=([^;]+)/)[1]):'';const hdr={accept:'application/json, text/plain, */*',authorization:'Bearer '+tok,platform:'web','wrtn-locale':'ko-KR'};const ask=async u=>{const r=await fetch(u,{headers:hdr,credentials:'include'});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return j&&typeof j==='object'&&'data'in j?j.data:j;};const bar=document.createElement('div');bar.style.cssText='position:fixed;top:16px;right:16px;z-index:9999999;background:#1f1f24;color:#fff;padding:12px 16px;border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.45);font:600 13px/1.45 Pretendard,sans-serif;border:1px solid rgba(255,255,255,.16)';bar.textContent='크랙 대화방 설정 읽는 중…';document.body.appendChild(bar);try{const GEN='https://crack-api.wrtn.ai/crack-gen',CNT='https://contents-api.wrtn.ai/character-chat',LIMS=[500,200,100,50];const rd=await ask(GEN+'/v3/chats/'+chatId).catch(()=>({}));const stObj=rd?.story||rd?.character||{};const storyId=sidFromUrl||stObj._id||stObj.id||rd?.storyId||'';let pub=storyId?await ask('https://crack-api.wrtn.ai/crack-api/stories/'+storyId).catch(()=>null):null;if(pub?.story)pub=pub.story;const msgs=[],seen=new Set(),curs=new Set();let cur='',si=0,useGen=false;for(;;){const base=useGen?GEN:CNT;let d;try{d=await ask(base+'/v3/chats/'+chatId+'/messages?limit='+LIMS[si]+(cur?'&cursor='+encodeURIComponent(cur):''));}catch(e){if(!useGen){useGen=true;continue;}if(si<LIMS.length-1){si++;continue;}throw e;}const arr=Array.isArray(d?.messages)?d.messages:[];let add=0;for(const x of arr){const id=String(x?._id||x?.id||'');if(id&&!seen.has(id)){seen.add(id);msgs.push(x);add++;}}const uTurns=msgs.filter(x=>String(x?.role||'').toLowerCase()==='user').length;bar.textContent='전체 대화 불러오는 중… '+msgs.length.toLocaleString()+'개 메시지 (약 '+uTurns.toLocaleString()+'턴)';const nx=d?.nextCursor!=null?String(d.nextCursor):'';if(!nx||d?.hasNext===false||!arr.length||!add||curs.has(nx))break;curs.add(nx);cur=nx;await new Promise(r=>setTimeout(r,30));}bar.textContent='요약 메모리 및 RP 도우미 기억 묶는 중…';const mems=[],mSeen=new Set(),mCurSet=new Set();let mc='';for(let p=0;p<600;p++){try{const d=await ask(GEN+'/v3/chats/'+chatId+'/summaries?limit=20&type=longTerm&orderBy=oldest&filter=all'+(mc?'&cursor='+encodeURIComponent(mc):''));const it=Array.isArray(d?.summaries)?d.summaries:[];for(const s of it)if(s?._id&&!mSeen.has(s._id)){mSeen.add(s._id);mems.push({_id:s._id,title:String(s.title||'').trim(),summary:String(s.summary||'').trim()});}const nx=d?.nextCursor?String(d.nextCursor):'';if(!nx||!it.length||mCurSet.has(nx))break;mCurSet.add(nx);mc=nx;}catch(_){break;}}let rph=null;try{const db=await new Promise(res=>{const t=setTimeout(()=>res(null),2200);const q=indexedDB.open('CrackRpHelperDB_v1');q.onsuccess=()=>{clearTimeout(t);res(q.result);};q.onerror=q.onblocked=()=>{clearTimeout(t);res(null);};});if(db){const get=(st,k)=>new Promise(res=>{if(!db.objectStoreNames.contains(st))return res(null);const rq=db.transaction(st,'readonly').objectStore(st).get(k);rq.onsuccess=()=>res(rq.result||null);rq.onerror=()=>res(null);});const getAll=st=>new Promise(res=>{if(!db.objectStoreNames.contains(st))return res([]);const rq=db.transaction(st,'readonly').objectStore(st).getAll();rq.onsuccess=()=>res(rq.result||[]);rq.onerror=()=>res([]);});const rm=await get('rooms',chatId),cg=await get('cognitionRooms',chatId);if(rm||cg){const sr=rm?{...rm}:{chatId,apiChatId:chatId};delete sr.logSemanticIndex;delete sr.aiSourceManifests;if(sr.unified){sr.unified={...sr.unified};delete sr.unified.memoryManifest;delete sr.unified.observeManifest;}const libs=await getAll('characterLibraries');const sc=new Set([storyId,sr.characterScopeId,sr.autoCharacterLibraryId,...(sr.characterScopeIds||[]),...(sr.activeLorePackIds||[])].filter(Boolean).map(String));rph={_rpHelperBackup:true,backupSchema:3,version:'3.1.12',exportedAt:new Date().toISOString(),rooms:[sr],cognitionRooms:cg?[cg]:[],characterLibraries:libs.filter(l=>sc.has(String(l?.scopeId||l?.id||'')))};}db.close();}}catch(_){}const sRef=pub||stObj||{};const title=String(sRef.name||rd?.title||'크랙 대화').trim();const pRaw=rd?.persona||{};const pkg={kind:'dearest-crack-migration',exportedAt:new Date().toISOString(),room:{chatId,storyId,title,chatTitle:rd?.title||'',coverImage:sRef.profileImage?.origin||sRef.profileImage?.w600||'',userNote:String(typeof rd?.userNote==='string'?rd.userNote:pRaw.userNote||'').trim(),persona:{name:String(pRaw.name||rd?.userName||'유저').trim(),gender:String(pRaw.gender||'').trim(),profile:String(pRaw.information||pRaw.description||pRaw.profile||'').trim()},memories:mems,rpHelperBackup:rph,storySnapshot:{title,summary:String(sRef.simpleDescription||sRef.summary||'').trim(),description:String(sRef.description||'').trim(),coverUrl:sRef.profileImage?.origin||sRef.profileImage?.w600||''},messages:msgs}};const byT=new Map();for(const x of msgs)if(x?.turnId&&!byT.has(x.turnId))byT.set(x.turnId,x);let c=msgs[0],actU=0;const sn=new Set();while(c&&c.turnId&&!sn.has(c.turnId)){sn.add(c.turnId);if(String(c.role||'').toLowerCase()==='user')actU++;c=c.parentTurnId?byT.get(c.parentTurnId):null;}const turnCnt=actU||msgs.filter(x=>String(x?.role||'').toLowerCase()==='user').length;const blob=new Blob([JSON.stringify(pkg)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=title.replace(/[\\\\/:*?"<>|]/g,'_')+'_전체'+turnCnt+'턴_디어리스트이주.json';a.click();bar.style.background='#18683b';bar.textContent='저장 완료! 전체 '+turnCnt.toLocaleString()+'턴'+(rph?' + RP 도우미 기억 포함':'')+' (.json)';setTimeout(()=>bar.remove(),7000);}catch(err){bar.style.background='#8b1e2b';bar.textContent='추출 오류: '+(err.message||err);setTimeout(()=>bar.remove(),9000);}})();`;

  function openCrackLogImportModal(preloadedCandidates = null) {
    let candidates = Array.isArray(preloadedCandidates) ? preloadedCandidates : [];
    let unmatchedRphRooms = [];
    let selectedSet = new Set(candidates.map((_, i) => i));
    let storyAssign = candidates.map((c) => findMatchingStoryId(c.title));
    let targetRoomAssign = candidates.map((c) => findMatchingExistingRoom(c)?.id || '__new__');

    const renderImportSheet = () => {
      openModal(`
        <div class="modal-sheet wide">
          <div class="modal-header">
            <h2>기존 크랙 대화 / RP 도우미 가져와서 이어하기</h2>
            <button type="button" class="tbtn icon" data-close-modal>✕</button>
          </div>
          <div class="modal-content">
            <div class="drop-banner" id="logDropZone" style="margin-bottom:4px">
              <div>
                <div style="font-weight:750;font-size:14px;margin-bottom:3px">크랙 대화 파일과 RP 도우미 백업(.json)을 함께 끌어다 놓으세요</div>
                <div class="sub small">
                  <code>.json</code> / <code>.txt</code> / <code>.md</code> / <code>.html</code> / <code>.epub</code> / <code>.zip</code> 대화 로그와 <b>RP 도우미 백업(.json)</b>을 한 번에 올리면 대화 턴, 스와이프, 상태 주석(<code>[//]: #</code>), 장기기억, 인물 관계, 복선, 자료집이 100% 자동으로 연결됩니다.
                </div>
              </div>
              <div>
                <button type="button" class="btn primary" id="btnPickLogFiles">파일 고르기</button>
                <input type="file" id="inpPickLogFiles" multiple accept=".json,.txt,.md,.html,.htm,.epub,.zip" hidden>
              </div>
            </div>

            <div class="sub-card" style="padding:10px 12px;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <div style="flex:1;min-width:220px">
                <div style="font-weight:700;font-size:12.8px">2,000턴 이상 초장편 크랙방이 ~1,980턴에서 잘릴 때 (1턴~끝턴 + RP도우미 한 번에 추출)</div>
                <div class="sub small">크랙 채팅방에서 <code>F12 → Console</code>에 복사한 코드를 붙여넣고 Enter를 누르면 2,369턴+ 전체 대화·스와이프·유저노트·RP 도우미 기억까지 파일 하나로 바로 내려받습니다.</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <a class="btn sm primary" id="lnkCrackBookmarklet" href="javascript:void(0)" title="북마크바(즐겨찾기줄)로 마우스로 끌어다 놓은 뒤 크랙 채팅방에서 클릭하세요" style="text-decoration:none">★ 크랙 전수추출 (북마크바로 드래그)</a>
                <button type="button" class="btn sm" id="btnCopyCrackFullExtractor">콘솔 코드 복사</button>
                <a class="btn sm" href="https://raw.githubusercontent.com/dear-my-mrs/dearest-chat/main/userscript/dearest-web-bridge.user.js" target="_blank" rel="noopener">Tampermonkey 브릿지 설치</a>
              </div>
            </div>

            ${
              !candidates.length && !unmatchedRphRooms.length
                ? `<div class="sub small" style="text-align:center;padding:18px 8px">대화 파일이나 RP 도우미 백업 파일을 선택하면 자동으로 분석해 보여 드립니다 (여러 파일 동시 선택 가능).</div>`
                : ''
            }

            ${
              candidates.length
                ? `<div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>인식된 대화방 (${candidates.length}개 / 선택 ${selectedSet.size}개)</strong>
                    <div style="display:flex;gap:6px">
                      <button type="button" class="btn sm" id="btnLogSelAll">전체 선택</button>
                      <button type="button" class="btn sm" id="btnLogSelNone">전체 해제</button>
                    </div>
                  </div>
                  <div style="display:flex;flex-direction:column;gap:8px;max-height:340px;overflow-y:auto">
                    ${candidates
                      .map((c, idx) => {
                        const matchedExisting = findMatchingExistingRoom(c);
                        return `
                      <div class="sub-card" style="padding:11px;gap:8px">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                          <input type="checkbox" data-log-chk="${idx}" ${selectedSet.has(idx) ? 'checked' : ''}>
                          <strong style="font-size:13.5px">${esc(c.title)}</strong>
                          <span class="tag accent">${c.stats.realTurnCount.toLocaleString()}턴</span>
                          ${c.stats.swipeCount > 0 ? `<span class="tag">대안버전 +${c.stats.swipeCount}</span>` : ''}
                          ${c.stats.hasHudComments ? `<span class="tag accent">상태주석 보존</span>` : ''}
                          ${c.stats.hasRpHelperBackup ? `<span class="tag accent">RP 도우미 병합됨</span>` : c.stats.hasInlineCarrierRecovered ? `<span class="tag accent">인라인 기억 복원됨</span>` : c.stats.hasMemories ? `<span class="tag">요약기억 포함</span>` : ''}
                          ${c.stats.hasStorySnapshot ? `<span class="tag">작품설정 포함</span>` : ''}
                        </div>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px">
                          <div style="display:flex;align-items:center;gap:6px">
                            <span class="small sub" style="white-space:nowrap">연결 작품:</span>
                            <select class="inp" data-log-story="${idx}" style="flex:1;min-width:0">
                              <option value="" ${!storyAssign[idx] ? 'selected' : ''}>${
                          c.storySnapshot ? '[포함된 원본 작품 설정 그대로 사용]' : '[대화 맥락만으로 바로 이어하기]'
                        }</option>
                              ${state.stories
                                .map(
                                  (s) =>
                                    `<option value="${esc(s.id)}" ${storyAssign[idx] === s.id ? 'selected' : ''}>${esc(s.title)}</option>`
                                )
                                .join('')}
                            </select>
                          </div>
                          ${
                            matchedExisting
                              ? `<div style="display:flex;align-items:center;gap:6px">
                                  <span class="small sub" style="white-space:nowrap">가져오기 방식:</span>
                                  <select class="inp" data-log-target="${idx}" style="flex:1;min-width:0">
                                    <option value="${esc(matchedExisting.id)}" ${targetRoomAssign[idx] === matchedExisting.id ? 'selected' : ''}>기존 방 이어서 갱신 (중복 방지)</option>
                                    <option value="__new__" ${targetRoomAssign[idx] === '__new__' ? 'selected' : ''}>새 대화방으로 별도 추가</option>
                                  </select>
                                </div>`
                              : ''
                          }
                        </div>
                      </div>`;
                      })
                      .join('')}
                  </div>`
                : ''
            }

            ${
              unmatchedRphRooms.length
                ? `<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">
                    <strong>RP 도우미 기억 백업 (${unmatchedRphRooms.length}개 방)</strong>
                    <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto">
                      ${unmatchedRphRooms
                        .map((rm, rIdx) => {
                          const existingHit = state.rooms.find(
                            (er) =>
                              (rm.chatId && (er.sourceChatId === rm.chatId || er.apiChatId === rm.chatId)) ||
                              P.foldName(er.title) === P.foldName(rm.title)
                          );
                          return `
                            <div class="sub-card" style="padding:10px 12px;gap:6px">
                              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                                <div>
                                  <strong style="font-size:13px">${esc(rm.title)}</strong>
                                  <span class="tag accent" style="margin-left:6px">카드 ${(rm.rpMemory?.summaryCards || []).length} / 관계 ${(rm.rpMemory?.relations || []).length}</span>
                                </div>
                                <div style="display:flex;gap:6px;align-items:center">
                                  <select class="inp" data-rph-only-target="${rIdx}" style="width:210px;min-height:30px;padding:3px 8px;font-size:12px">
                                    ${state.rooms
                                      .map(
                                        (er) =>
                                          `<option value="${esc(er.id)}" ${existingHit?.id === er.id ? 'selected' : ''}>기존 방에 병합: ${esc(
                                            getCleanRoomTitleInfo(er).title
                                          )}</option>`
                                      )
                                      .join('')}
                                    <option value="__new__" ${!existingHit ? 'selected' : ''}>새 빈 대화방에 기억 적용</option>
                                  </select>
                                  <button type="button" class="btn sm primary" data-apply-rph-only="${rIdx}">적용</button>
                                </div>
                              </div>
                            </div>`;
                        })
                        .join('')}
                    </div>
                  </div>`
                : ''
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
        const names = Array.from(fileList).map((f) => f.name).join(', ');
        const pickBtn = $('btnPickLogFiles');
        if (pickBtn) {
          pickBtn.disabled = true;
          pickBtn.textContent = '파일 분석 중…';
        }
        showUploadProgress({ title: '대화 로그 / RP 도우미 백업 분석 중…', current: 0, total: 0, detail: names });
        await new Promise((r) => setTimeout(r, 0));
        try {
          const bundle = window.DearestLogImporter.parseMigrationBundle
            ? await window.DearestLogImporter.parseMigrationBundle(fileList)
            : { rooms: await window.DearestLogImporter.parseLogFiles(fileList), unmatchedRphRooms: [] };
          candidates = bundle.rooms || [];
          unmatchedRphRooms = bundle.unmatchedRphRooms || [];
          if (!candidates.length && !unmatchedRphRooms.length) {
            if (bundle.extraLoreCards?.length) {
              await applyParsedRpHelperRoom(null, null, bundle.extraLoreCards);
              closeModal();
              finishUploadProgress('공통 자료집 가져오기 완료!', `카드 ${bundle.extraLoreCards.length}장`);
              toast(`공통 자료집에 카드 ${bundle.extraLoreCards.length}장을 가져왔습니다.`);
              return;
            }
            throw new Error('인식할 수 있는 대화 또는 RP 도우미 데이터를 찾지 못했습니다.');
          }
          selectedSet = new Set(candidates.map((_, i) => i));
          storyAssign = candidates.map((c) => findMatchingStoryId(c.title));
          targetRoomAssign = candidates.map((c) => findMatchingExistingRoom(c)?.id || '__new__');
          renderImportSheet();
          const doneSummary = candidates.length
            ? `대화방 ${candidates.length}개 분석 완료`
            : `RP 도우미 백업 ${unmatchedRphRooms.length}개 분석 완료`;
          finishUploadProgress(doneSummary, '하단 [대화 이어하기] 버튼을 눌러 적용하세요.', 4200);
          toast(doneSummary);
        } catch (err) {
          failUploadProgress('파일 분석 실패', err.message || String(err));
          toast('파일 읽기 실패: ' + (err.message || err), 'err', 4200);
          if (pickBtn) {
            pickBtn.disabled = false;
            pickBtn.textContent = '파일 선택하기';
          }
        }
      };

      $('btnPickLogFiles').onclick = () => $('inpPickLogFiles').click();
      if ($('lnkCrackBookmarklet')) {
        $('lnkCrackBookmarklet').setAttribute('href', 'javascript:' + encodeURIComponent(CRACK_FULL_CONSOLE_EXTRACTOR));
        $('lnkCrackBookmarklet').addEventListener('click', (e) => {
          e.preventDefault();
          toast('이 버튼을 마우스로 잡아서 브라우저 상단 북마크바(즐겨찾기 줄)에 끌어다 놓은 뒤, 크랙 채팅방 탭에서 클릭하세요!', 'ok', 4800);
        });
      }
      $('btnCopyCrackFullExtractor')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(CRACK_FULL_CONSOLE_EXTRACTOR);
          toast('추출 코드를 복사했어요! 크랙 채팅방에서 F12 → Console에 붙여넣고 Enter를 누르세요.', 'ok', 4200);
        } catch (_) {
          window.prompt('아래 코드를 복사해 크랙 채팅방 F12 → Console에 붙여넣고 Enter를 누르세요:', CRACK_FULL_CONSOLE_EXTRACTOR);
        }
      });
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
      document.querySelectorAll('[data-log-target]').forEach((sel) => {
        sel.onchange = () => {
          targetRoomAssign[Number(sel.dataset.logTarget)] = sel.value;
        };
      });

      document.querySelectorAll('[data-apply-rph-only]').forEach((btn) => {
        btn.onclick = async () => {
          const rIdx = Number(btn.dataset.applyRphOnly);
          const item = unmatchedRphRooms[rIdx];
          if (!item) return;
          const targetId = document.querySelector(`[data-rph-only-target="${rIdx}"]`)?.value || '__new__';
          if (targetId !== '__new__') {
            const targetRoom = state.rooms.find((r) => r.id === targetId);
            if (targetRoom) {
              await applyParsedRpHelperRoom(targetRoom, item);
              await refreshRooms();
              state.activeRoomId = targetRoom.id;
              closeModal();
              switchNav('chatroom');
              toast(`「${getCleanRoomTitleInfo(targetRoom).title}」 대화방에 RP 도우미 기억을 병합했습니다.`);
              return;
            }
          }
          const created = await S.saveRoom({
            storyId: findMatchingStoryId(item.title),
            sourceChatId: item.chatId || '',
            apiChatId: item.apiChatId || '',
            title: item.title,
            userName: state.personas[0]?.name || '유저',
            personaId: state.personas[0]?.id || '',
            userNote: item.userNote || '',
            roomSheet: item.roomSheet || '',
            roomMemo: item.roomMemo || '',
            characterSlots: item.characterSlots || [],
            extraRules: item.extraRules || [],
            lorebook: item.loreCards || [],
            coachCharacterMemo: item.coachCharacterMemo || '',
            rpCoachMsgs: item.rpCoachMsgs || [],
            rpMemoryEnabled: true,
            rpMemory: item.rpMemory,
            turns: [],
          });
          await refreshRooms();
          state.activeRoomId = created.id;
          closeModal();
          switchNav('chatroom');
          toast(`「${item.title}」 기억으로 대화방을 열었습니다.`);
        };
      });

      $('btnConfirmLogImport')?.addEventListener('click', async () => {
        const indices = [...selectedSet].sort((a, b) => a - b);
        if (!indices.length) {
          toast('가져올 대화를 하나 이상 선택해 주세요.', 'warn');
          return;
        }
        const confirmBtn = $('btnConfirmLogImport');
        if (confirmBtn) {
          confirmBtn.disabled = true;
          confirmBtn.textContent = '대화방 저장 중…';
        }
        showUploadProgress({
          title: '대화방 저장 및 열기 준비 중…',
          current: 0,
          total: indices.length,
          detail: candidates[indices[0]]?.title || '',
        });
        await new Promise((r) => setTimeout(r, 0));
        let lastCreatedId = '';
        let doneImportCnt = 0;
        for (const i of indices) {
          const c = candidates[i];
          showUploadProgress({
            title: '대화방 저장 및 열기 준비 중…',
            current: doneImportCnt,
            total: indices.length,
            detail: `${c.title || '대화방'} (${(c.turns || []).length.toLocaleString()}턴)`,
          });
          const linkedStoryId = storyAssign[i] || '';
          const linkedStory = state.stories.find((s) => s.id === linkedStoryId);
          const targetId = targetRoomAssign[i] || '__new__';
          const existingRoom = targetId !== '__new__' ? state.rooms.find((r) => r.id === targetId) : null;

          let persona = state.personas.find((p) => p.isDefault) || state.personas[0];
          if (c.persona?.name) {
            const existingP = state.personas.find((p) => p.name === c.persona.name);
            if (existingP) {
              if (!existingP.profile && c.persona.profile) {
                existingP.profile = c.persona.profile;
                if (!existingP.gender && c.persona.gender) existingP.gender = c.persona.gender;
                await S.savePersona(existingP);
                state.personas = await S.listPersonasForCurrentUser();
              }
              persona = existingP;
            } else {
              persona = await S.savePersona({
                name: c.persona.name,
                gender: c.persona.gender || '',
                profile: c.persona.profile || '',
                isDefault: false,
              });
              state.personas = await S.listPersonasForCurrentUser();
            }
          }

          if (existingRoom) {
            // 중복 가져오기 시 새 방을 중복 생성하지 않고 기존 대화방의 턴·스와이프·장기기억을 무손실 갱신!
            if ((c.turns || []).length >= (existingRoom.turns || []).length) {
              existingRoom.turns = c.turns;
            }
            if (linkedStoryId) existingRoom.storyId = linkedStoryId;
            if (c.storySnapshot && !existingRoom.storySnapshot) existingRoom.storySnapshot = c.storySnapshot;
            if (c.sourceChatId && !existingRoom.sourceChatId) existingRoom.sourceChatId = c.sourceChatId;
            if (c.apiChatId && !existingRoom.apiChatId) existingRoom.apiChatId = c.apiChatId;
            if (c.userNote && !existingRoom.userNote) existingRoom.userNote = c.userNote;
            if (c.storyState) existingRoom.storyState = c.storyState;
            RP.mergeRpHelperRoomDataIntoRoom(
              existingRoom,
              {
                chatId: c.sourceChatId,
                apiChatId: c.apiChatId,
                rpMemory: c.rpMemory,
                roomSheet: c.roomSheet,
                roomMemo: c.roomMemo,
                userNote: c.userNote,
                characterSlots: c.characterSlots,
                extraRules: c.extraRules,
                loreCards: c.lorebook,
                coachCharacterMemo: c.coachCharacterMemo,
                rpCoachMsgs: c.rpCoachMsgs,
              },
              { overwriteTextFields: false }
            );
            const saved = await S.saveRoom(existingRoom);
            lastCreatedId = saved.id;
          } else {
            const newRoomPayload = {
              storyId: linkedStoryId,
              sourceChatId: c.sourceChatId || '',
              apiChatId: c.apiChatId || '',
              sourceStoryId: c.sourceStoryId || '',
              title: c.title || linkedStory?.title || '대화방',
              startSetIndex: 0,
              startSetName: c.startSetName || c.chatTitle || linkedStory?.startingSets?.[0]?.name || '이어하기',
              storyState: c.storyState || '',
              personaId: persona?.id || '',
              userName: persona?.name || '유저',
              userNote: c.userNote || '',
              roomSheet: c.roomSheet || '',
              roomMemo: c.roomMemo || '',
              characterSlots: c.characterSlots || [],
              extraRules: c.extraRules || [],
              lorebook: c.lorebook || [],
              coachCharacterMemo: c.coachCharacterMemo || '',
              rpCoachMsgs: c.rpCoachMsgs || [],
              storySnapshot: c.storySnapshot || null,
              importedStorySummary: c.storySnapshot?.description || c.storySnapshot?.summary || '',
              rpMemoryEnabled: true,
              rpMemory: c.rpMemory || RP.createEmptyMemory(),
              turns: c.turns,
            };
            RP.ensureRoomRpFields?.(newRoomPayload);
            const saved = await S.saveRoom(newRoomPayload);
            lastCreatedId = saved.id;
          }
          doneImportCnt++;
        }

        await refreshRooms();
        closeModal();
        finishUploadProgress(
          `대화방 ${indices.length}개 가져오기 완료!`,
          indices.length === 1 ? '최신 대화 지점으로 바로 열었습니다.' : `총 ${indices.length}개의 대화방이 서재에 반영되었습니다.`,
          3800
        );
        if (indices.length === 1 && lastCreatedId) {
          state.activeRoomId = lastCreatedId;
          switchNav('chatroom');
          toast('기존 대화를 그대로 이어받았습니다. 아래 입력창에서 바로 다음 메시지를 보내세요.');
        } else {
          state.sideTab = 'episodes';
          renderSidebarAndCounts();
          toast(`총 ${indices.length}개의 대화를 가져왔습니다.`);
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
    $('btnHeroApiSetup')?.addEventListener('click', () => openSettingsModal('api'));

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
      state.prefs.colorMode = state.prefs.colorMode === 'dark' ? 'light' : 'dark';
      await savePrefs();
      renderSidebarAndCounts();
      if (state.nav === 'stories') renderStoriesGrid();
      if (state.nav === 'chats') renderChatRoomsView();
      if (state.nav === 'chatroom') renderActiveChatRoom();
      toast(state.prefs.colorMode === 'dark' ? '다크 모드로 전환했어요.' : '라이트 모드로 전환했어요.');
    });

    try {
      window.matchMedia('(max-width: 860px)').addEventListener('change', () => {
        closeMobileSidebar();
      });
    } catch (_) {}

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
           <button type="button" class="nav-btn" id="popGoAccount">내 계정</button>
           <button type="button" class="nav-btn" id="popGoAppearance">화면 및 테마</button>
           <button type="button" class="nav-btn" id="popGoChat">채팅 설정</button>
           <button type="button" class="nav-btn" id="popGoApi">API 및 사용량</button>
           <button type="button" class="nav-btn" id="popGoData">데이터 관리</button>
           <div style="border-top:1px solid var(--border-subtle);margin-top:4px;padding-top:4px;display:flex;flex-direction:column;gap:2px">
             <button type="button" class="nav-btn" id="popQuickToggleNight">${
               state.prefs.colorMode === 'dark' ? '☀ 라이트 모드로 전환' : '☾ 다크 모드로 전환'
             }</button>
           </div>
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
          await S.syncAllWithCloud();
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
      $('popGoAccount').onclick = () => { closePopover(); openSettingsModal('account'); };
      $('popGoAppearance').onclick = () => { closePopover(); openSettingsModal('appearance'); };
      $('popGoChat').onclick = () => { closePopover(); openSettingsModal('chat'); };
      $('popGoApi').onclick = () => { closePopover(); openSettingsModal('api'); };
      $('popGoData').onclick = () => { closePopover(); openSettingsModal('data'); };
      $('popQuickToggleNight')?.addEventListener('click', () => {
        closePopover();
        $('btnTrayNight')?.click();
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

    $('btnToggleFoldersCollapse')?.addEventListener('click', async () => {
      state.prefs.foldersCollapsed = !state.prefs.foldersCollapsed;
      await savePrefs();
      renderSidebarAndCounts();
    });
    $('btnToggleSideRoomSelect')?.addEventListener('click', (e) => {
      e.stopPropagation();
      setRoomSelectMode(!state.roomSelectMode);
    });
    $('btnToggleChatsRoomSelect')?.addEventListener('click', () => {
      setRoomSelectMode(!state.roomSelectMode);
    });
    $('btnCreateFolderFab')?.addEventListener('click', () => window.__openCreateFolderModal());
    $('btnCreateFolderInline')?.addEventListener('click', () => window.__openCreateFolderModal());
    $('btnCreateFolderMobile')?.addEventListener('click', () => window.__openCreateFolderModal());
    $('sideEpisodesSection')?.addEventListener('click', (e) => {
      const drillSelBtn = e.target.closest('[data-drill-room-select]');
      if (drillSelBtn) {
        e.stopPropagation();
        setRoomSelectMode(!state.roomSelectMode);
        return;
      }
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
    $('btnToggleStorySelectMode')?.addEventListener('click', () => setStorySelectMode(!state.storySelectMode));
    $('btnCancelStorySelectMode')?.addEventListener('click', () => setStorySelectMode(false));
    $('btnStorySelectAllToggle')?.addEventListener('click', () => {
      const cardEls = Array.from(document.querySelectorAll('#storyGrid [data-story-card-id]'));
      const visibleIds = cardEls.map((el) => el.dataset.storyCardId).filter(Boolean);
      const allPicked = visibleIds.length > 0 && visibleIds.every((id) => state.selectedStoryIds.has(id));
      if (allPicked) {
        visibleIds.forEach((id) => state.selectedStoryIds.delete(id));
      } else {
        visibleIds.forEach((id) => state.selectedStoryIds.add(id));
      }
      renderStoriesGrid();
    });
    $('btnBatchStoryVis')?.addEventListener('click', () => openBatchSelectedVisibilityModal());
    $('btnImportChatLogHome')?.addEventListener('click', () => openCrackLogImportModal());
    $('btnImportChatLog')?.addEventListener('click', () => openCrackLogImportModal());

    $('inpStorySearch')?.addEventListener('input', (e) => {
      state.storyQuery = e.target.value;
      if (state.nav !== 'stories') switchNav('stories');
      else renderStoriesGrid();
    });
    $('selStorySort')?.addEventListener('change', async (e) => {
      state.prefs.storySort = VALID_STORY_SORTS.has(e.target.value) ? e.target.value : 'latest';
      await savePrefs();
      renderStoriesGrid();
    });
    $('storyGrid')?.addEventListener('click', (e) => {
      if (state.storySelectMode) {
        const card = e.target.closest('[data-story-card-id]');
        if (!card) return;
        e.preventDefault();
        e.stopPropagation();
        const sid = card.dataset.storyCardId;
        if (!sid) return;
        if (state.selectedStoryIds.has(sid)) state.selectedStoryIds.delete(sid);
        else state.selectedStoryIds.add(sid);
        const isSel = state.selectedStoryIds.has(sid);
        card.classList.toggle('is-selected', isSel);
        const chk = card.querySelector('[data-story-select-chk]');
        if (chk) chk.checked = isSel;
        syncStorySelectToolbar();
        return;
      }
      const visChipBtn = e.target.closest('[data-story-vis-chip]');
      if (visChipBtn) {
        e.stopPropagation();
        openSingleStoryVisModal(visChipBtn.dataset.storyVisChip);
        return;
      }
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
        await refreshRooms();
        if (state.activeRoomId === r.id) {
          state.activeRoomId = null;
          if (state.nav === 'chatroom') switchNav('stories');
        }
        renderChatRoomsView();
        renderSidebarAndCounts();
      };
    };

    const onRoomClick = async (e) => {
      if (state.roomSelectMode) {
        const openEl = e.target.closest('[data-open-room]');
        if (openEl) {
          e.preventDefault();
          e.stopPropagation();
          toggleRoomSelected(openEl.dataset.openRoom);
        }
        return;
      }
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

    // 스토리 제작 / 수정 복귀 흐름 보존 (스토리 정보 또는 채팅방에서 진입 시 직전 화면으로 자연스럽게 복귀)
    const navigateBackFromBuilder = (savedStoryId = '') => {
      const ret = state.builderReturnTarget;
      state.builderReturnTarget = null;
      const targetNav = ret?.nav && ret.nav !== 'builder' ? ret.nav : 'stories';
      switchNav(targetNav);
      const reopenId = savedStoryId || ret?.storyId || '';
      if (ret?.reopenDetail && reopenId && state.stories.some((s) => s.id === reopenId)) {
        openStoryStartModal(reopenId, ret.detailState || null);
      }
    };

    $('btnBuilderCancel').onclick = () => {
      if (state.builderDraft && state._initialBuilderSnap) {
        const curSnap = JSON.stringify(state.builderDraft);
        if (curSnap !== state._initialBuilderSnap) {
          if (!confirm('저장하지 않은 스토리 수정 내용이 있습니다. 취소하고 이전 화면으로 돌아갈까요?')) {
            return;
          }
        }
      }
      navigateBackFromBuilder();
    };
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
      const origSaveBtnTxt = saveBtn ? saveBtn.textContent : '저장하기';
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = '저장 준비 중…';
      }
      try {
        if (!d.id) d.id = S.uid('story');
        let driveUploadTotal = 0;
        let driveUploadedOk = 0;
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
            driveUploadTotal = pendingUploads.length;
            showUploadProgress({
              title: '구글 드라이브에 이미지 업로드 중…',
              current: 0,
              total: pendingUploads.length,
              detail: pendingUploads[0]?.fileName || '',
            });
            if (saveBtn) saveBtn.textContent = `드라이브 업로드 (0/${pendingUploads.length.toLocaleString()})…`;
            const uploaded = await S.uploadStoryMediaBatchToGDrive(d.id, pendingUploads, {
              onProgress: ({ done, total, lastFileName }) => {
                showUploadProgress({
                  title: '구글 드라이브에 이미지 업로드 중…',
                  current: done,
                  total,
                  detail: lastFileName || '',
                });
                if (saveBtn) {
                  saveBtn.textContent = `드라이브 업로드 (${done.toLocaleString()}/${total.toLocaleString()})…`;
                }
              },
            });
            for (const item of uploaded) {
              const finalUrl = toDirectDriveMediaUrl(item, animatedKeys.has(item.key));
              if (item.key === '__cover__' && finalUrl) {
                d.coverUrl = finalUrl;
                driveUploadedOk++;
              } else if (item.key && finalUrl) {
                d.mediaMap[item.key] = finalUrl;
                driveUploadedOk++;
              }
            }
          }
        }
        if (saveBtn) saveBtn.textContent = '스토리 저장 중…';
        if (driveUploadTotal > 0) {
          showUploadProgress({
            title: '스토리 데이터 저장 마무리 중…',
            current: driveUploadTotal,
            total: driveUploadTotal,
            detail: d.title || '',
          });
        }
        await S.saveStory(d);
        state.stories = await S.listStoriesForCurrentUser();
        state._initialBuilderSnap = JSON.stringify(d);
        state._lastMediaUploadReport = null;
        navigateBackFromBuilder(d.id);
        if (driveUploadTotal > 0) {
          const missed = driveUploadTotal - driveUploadedOk;
          if (missed > 0) {
            failUploadProgress(
              `스토리 저장 완료 (${driveUploadedOk}/${driveUploadTotal}개 클라우드 업로드)`,
              `${missed}개 이미지는 로컬 데이터로 보존되었으며 다시 저장하면 재시도됩니다.`
            );
          } else {
            finishUploadProgress(
              `스토리 「${d.title}」 저장 완료!`,
              `이미지 ${driveUploadedOk.toLocaleString()}개 구글 드라이브 업로드 완료 ✓`
            );
          }
        }
        toast(`스토리 「${d.title}」을(를) 저장했어요!`);
      } catch (err) {
        failUploadProgress('스토리 저장 실패', err.message || String(err));
        toast('저장 실패: ' + (err.message || err), 'err', 4200);
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.textContent = origSaveBtnTxt;
        }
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
    $('btnChatBack').onclick = () => switchNav(state._navBeforeChat || 'stories');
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
    const preserveAnchorAndRender = (anchorEl, mutateWindowFn) => {
      if (!scArea) {
        mutateWindowFn();
        renderActiveChatRoom();
        return;
      }
      const stream = $('chatMessages');
      const targetRow = anchorEl || stream?.querySelector('.msg-row[data-turn-idx]');
      const anchorTurnIdx = targetRow ? targetRow.getAttribute('data-turn-idx') : null;
      const prevRelTop = targetRow ? targetRow.getBoundingClientRect().top - scArea.getBoundingClientRect().top : 0;
      state._histScrollLock = true;
      state.chatStick = false;
      mutateWindowFn();
      renderActiveChatRoom();
      const afterRow =
        anchorTurnIdx !== null ? stream?.querySelector(`.msg-row[data-turn-idx="${anchorTurnIdx}"]`) : null;
      if (afterRow) {
        const nextRelTop = afterRow.getBoundingClientRect().top - scArea.getBoundingClientRect().top;
        scArea.scrollTop += nextRelTop - prevRelTop;
      }
      requestAnimationFrame(() => {
        state._histScrollLock = false;
      });
    };

    scArea?.addEventListener('scroll', () => {
      const dist = scArea.scrollHeight - scArea.scrollTop - scArea.clientHeight;
      if (
        state._histScrollLock ||
        state.nav !== 'chatroom' ||
        state.roomMsgSearch?.trim() ||
        state.editingMsg ||
        state.busyAbort
      ) {
        return;
      }
      const ctxNow = getCurrentChatContext();
      const totalTurns = (ctxNow?.room?.turns || []).length;
      if (totalTurns <= 36) return;

      // 상단 근처 스크롤 시 이전 대화 40턴 자동 로드 (시선 위치 0px 오차 유지)
      if (scArea.scrollTop < 150 && state.roomWinStart > 0) {
        const firstRow = $('chatMessages')?.querySelector('.msg-row[data-turn-idx]');
        preserveAnchorAndRender(firstRow, () => {
          const curEnd = state.roomWinEnd === null ? totalTurns : state.roomWinEnd;
          const nextStart = Math.max(0, state.roomWinStart - 40);
          state.roomWinStart = nextStart;
          if (curEnd - nextStart > 160) {
            state.roomWinEnd = nextStart + 160;
          }
        });
        return;
      }
      // 과거 구간 열람 중 하단 근처 스크롤 시 다음 대화 40턴 자동 로드
      if (dist < 150 && state.roomWinEnd !== null && state.roomWinEnd < totalTurns) {
        const rows = $('chatMessages')?.querySelectorAll('.msg-row[data-turn-idx]');
        const lastRow = rows?.length ? rows[rows.length - 1] : null;
        preserveAnchorAndRender(lastRow, () => {
          const nextEnd = Math.min(totalTurns, state.roomWinEnd + 40);
          state.roomWinEnd = nextEnd >= totalTurns ? null : nextEnd;
          if (nextEnd - state.roomWinStart > 160) {
            state.roomWinStart = Math.max(0, nextEnd - 160);
          }
        });
      }
    });
    scFab?.addEventListener('click', () => {
      state.readFrom = null;
      const ctxNow = getCurrentChatContext();
      const totalTurns = (ctxNow?.room?.turns || []).length;
      if (state.roomWinEnd !== null && state.roomWinEnd < totalTurns) {
        state.roomWinEnd = null;
        state.roomWinStart = Math.max(0, totalTurns - 36);
        renderActiveChatRoom({ scrollToBottom: true });
        return;
      }
      state.chatStick = true;
      pinChatToBottom();
    });
    setupChatScroll();

    const monBtn = $('btnRpHelperMonitor');
    if (monBtn) {
      let rphLpTimer = 0;
      let rphLongFired = false;
      const clearLp = () => {
        if (rphLpTimer) {
          clearTimeout(rphLpTimer);
          rphLpTimer = 0;
        }
      };
      monBtn.addEventListener('pointerdown', (ev) => {
        if (ev.button && ev.button !== 0) return;
        rphLongFired = false;
        clearLp();
        rphLpTimer = setTimeout(() => {
          rphLongFired = true;
          closePopover();
          openRpHelperModal('check');
        }, 430);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((evName) => {
        monBtn.addEventListener(evName, clearLp);
      });
      monBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (rphLongFired) {
          rphLongFired = false;
          return;
        }
        openRpQuickPopover(monBtn);
      });
    }

    $('btnToggleDrawer').onclick = () => {
      state.drawerOpen = !state.drawerOpen;
      state.drawerSubView = '';
      renderActiveChatRoom();
    };
    $('btnCloseDrawer').onclick = () => {
      state.drawerOpen = false;
      $('chatDrawer').hidden = true;
      if ($('chatDrawerBackdrop')) $('chatDrawerBackdrop').hidden = true;
    };
    $('chatDrawerBackdrop')?.addEventListener('click', () => {
      state.drawerOpen = false;
      $('chatDrawer').hidden = true;
      $('chatDrawerBackdrop').hidden = true;
    });

    // 09. 크랙형 간결한 대화 모델 선택창 (우선 노출: 모델명·선택 상태·예상 턴당 비용·즐겨찾기 / 보조: 제공자·특징·추론 지원·연결 상태 / 상세 설정 분리)
    $('btnModelQuick').onclick = (e) => {
      e.stopPropagation();
      const allInit = L.listSelectableModels(state.prefs, state.secrets);
      const curHitInit = allInit.find((m) => m.value === state.prefs.activeModel);
      let mTab = allInit.some((m) => m.isFavorite) ? 'fav' : curHitInit?.familyGroup || 'claude';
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
        const familyTabs = [
          ['fav', '★ 즐겨찾기'],
          ['claude', 'Claude'],
          ['gemini', 'Gemini'],
          ['gpt', 'GPT'],
          ['other', '기타'],
        ];

        const qTrim = mQuery.trim().toLowerCase();
        let filteredModels = qTrim
          ? models.filter((m) =>
              `${m.displayName || ''} ${m.subtitle || ''} ${m.label || ''} ${m.model || ''}`
                .toLowerCase()
                .includes(qTrim)
            )
          : mTab === 'fav'
          ? models.filter((m) => m.isFavorite)
          : models.filter((m) => (m.familyGroup || 'other') === mTab);

        const providerLabelMap = {
          claude: 'Anthropic',
          gemini: 'Google',
          gpt: 'OpenAI',
          other: 'OpenRouter',
        };

        openPopoverNear(
          $('btnModelQuick'),
          `<label class="cr-mpop-search">
             ${CRACK_ICONS.search}
             <input type="search" id="inpModelPopSearch" value="${esc(
               mQuery
             )}" placeholder="모델 검색 (Opus, Sonnet, Gemini, GPT…)">
           </label>

           <div class="cr-mpop-tabs">
             ${familyTabs
               .map(
                 ([tk, tlbl]) =>
                   `<button type="button" class="cr-mpop-tab ${!qTrim && mTab === tk ? 'on' : ''}" data-mpop-tab="${tk}">
                      <span>${esc(tlbl)}</span>
                    </button>`
               )
               .join('')}
           </div>

           <div class="cr-mpop-list">
             ${
               !filteredModels.length
                 ? `<div class="sub small" style="padding:22px 8px;text-align:center;line-height:1.55">${
                     mTab === 'fav' && !qTrim
                       ? '즐겨찾기한 모델이 없습니다. 모델 오른쪽 ☆ 별표를 눌러 자주 쓰는 모델을 모아 보세요.'
                       : '일치하는 모델이 없습니다. 아래 [모델 · API 설정]에서 최신 목록을 동기화할 수 있습니다.'
                   }</div>`
                 : filteredModels
                     .map((m) => {
                       const isCur = m.value === state.prefs.activeModel;
                       const titleTxt = (m.displayName || m.shortName || '').trim();
                       const provTxt = providerLabelMap[m.familyGroup] || 'OpenRouter';
                       const featTxt = (m.subtitle || '').trim();
                       const thinkSupported = L.supportsThinkingLevel(m.value);
                       const connTxt = m.hasKey ? '연결됨' : 'API 키 필요';
                       const secParts = [
                         provTxt,
                         featTxt,
                         thinkSupported ? '추론 지원' : '',
                         !m.hasKey ? connTxt : '',
                       ].filter(Boolean);
                       const costBadge = !m.hasKey
                         ? '키 연결 ›'
                         : m.costEst?.priceKnown === false
                         ? '단가 미확인'
                         : m.costEst?.isFree
                         ? '0원'
                         : `${m.costEst?.shortBadge || '단가 미확인'}/턴`;
                       return `
                         <div class="cr-mrow-wrap">
                           <button type="button" class="cr-mrow ${isCur ? 'on' : ''}" data-pick-model="${esc(
                         m.value
                       )}" data-has-key="${m.hasKey ? '1' : '0'}">
                             <div class="cr-mrow-pri">
                               <span class="cr-mrow-dot"></span>
                               <span class="cr-mrow-name">${esc(titleTxt)}</span>
                               ${isCur ? `<span class="cr-mrow-cur">현재</span>` : ''}
                               <span class="cr-mrow-cost ${m.costEst?.isFree ? 'is-free' : ''}">${esc(costBadge)}</span>
                             </div>
                             <div class="cr-mrow-sec">${esc(secParts.join(' · '))}</div>
                           </button>
                           <button type="button" class="cr-mrow-star ${m.isFavorite ? 'is-fav' : ''}" data-fav-model="${esc(
                         m.value
                       )}" title="${m.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}" aria-label="즐겨찾기">${
                         m.isFavorite ? '★' : '☆'
                       }</button>
                         </div>`;
                     })
                     .join('')
             }
           </div>

           <div style="border-top:1px solid var(--border-subtle);padding-top:7px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex:none">
             <button type="button" class="btn sm" style="flex:1" id="btnPopOpenChatModelSettings">추론 · 답변 길이 설정</button>
             <button type="button" class="btn sm soft" style="flex:1" id="btnPopOpenApiSettings">API · 캐싱 · 가격 설정</button>
           </div>`,
          { extraClass: 'cr-model-pop', widthHint: 392 }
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
        $('popoverRoot').querySelectorAll('[data-fav-model]').forEach((b) => {
          b.onclick = async (ev) => {
            ev.stopPropagation();
            // 저장을 기다린 뒤 그리면, 그사이 닫은 창이 다시 열린다
            const saving = toggleFavModel(b.dataset.favModel);
            paintModelPop();
            await saving;
          };
        });
        $('popoverRoot').querySelectorAll('[data-pick-model]').forEach((b) => {
          b.onclick = async () => {
            const val = b.dataset.pickModel;
            const hasK = b.dataset.hasKey === '1';
            closePopover();
            state.prefs.activeModel = val;
            await savePrefs();
            refreshModelCapsule();
            if (state.drawerOpen) renderChatDrawer();
            if (!hasK) {
              toast('OpenRouter API 키를 입력하면 바로 선택한 모델로 대화할 수 있어요.');
              openSettingsModal('api', '', val);
              return;
            }
            const pickedObj = models.find((x) => x.value === val);
            toast(`대화 모델: ${pickedObj?.displayName || pickedObj?.shortName || val}`);
          };
        });
        $('btnPopOpenChatModelSettings').onclick = () => {
          closePopover();
          openSettingsModal('chat');
        };
        $('btnPopOpenApiSettings').onclick = () => {
          closePopover();
          openSettingsModal('api');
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

    // 크랙 입력창 좌측 '*' (상황 지문 삽입) 버튼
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
          <span>↑↓ 이동 / Enter·Tab 선택 / Esc 닫기</span>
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
      syncSendButtonState();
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
      const txt = hideOocLines(chatInp.value.trim());
      if (!txt) return;
      const onStarted = () => {
        try { localStorage.removeItem(`dearest_draft_${state.activeRoomId}`); } catch (_) {}
        chatInp.value = '';
        chatInp.style.height = 'auto';
        syncSendButtonState();
      };
      if (txt === '/이어가기') {
        executeChatTurn({ isContinue: true, onStarted });
        return;
      }
      executeChatTurn({ userText: txt, onStarted });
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
      const { room, story, persona } = ctxObj;
      const macroCtx = { userName: persona?.name || '유저', charName: story?.title || '캐릭터' };
      const totalRoomTurns = (room.turns || []).length;

      const histPrevBtn = e.target.closest('[data-hist-prev]');
      if (histPrevBtn) {
        const step = Math.max(20, Number(histPrevBtn.dataset.histPrev) || 60);
        const firstRow = $('chatMessages')?.querySelector('.msg-row[data-turn-idx]');
        preserveAnchorAndRender(firstRow, () => {
          const curEnd = state.roomWinEnd === null ? totalRoomTurns : state.roomWinEnd;
          const nextStart = Math.max(0, state.roomWinStart - step);
          state.roomWinStart = nextStart;
          if (curEnd - nextStart > 160) {
            state.roomWinEnd = nextStart + 160;
          }
        });
        return;
      }
      const histNextBtn = e.target.closest('[data-hist-next]');
      if (histNextBtn) {
        const step = Math.max(20, Number(histNextBtn.dataset.histNext) || 60);
        const rows = $('chatMessages')?.querySelectorAll('.msg-row[data-turn-idx]');
        const lastRow = rows?.length ? rows[rows.length - 1] : null;
        preserveAnchorAndRender(lastRow, () => {
          const baseEnd = state.roomWinEnd === null ? totalRoomTurns : state.roomWinEnd;
          const nextEnd = Math.min(totalRoomTurns, baseEnd + step);
          state.roomWinEnd = nextEnd >= totalRoomTurns ? null : nextEnd;
          if (nextEnd - state.roomWinStart > 160) {
            state.roomWinStart = Math.max(0, nextEnd - 160);
          }
        });
        return;
      }
      const histFirstBtn = e.target.closest('[data-hist-first]');
      if (histFirstBtn) {
        state.chatStick = false;
        state.roomWinStart = 0;
        state.roomWinEnd = totalRoomTurns > 45 ? 45 : null;
        renderActiveChatRoom();
        if (scArea) scArea.scrollTop = 0;
        return;
      }
      const histLatestBtn = e.target.closest('[data-hist-latest]');
      if (histLatestBtn) {
        state.roomWinEnd = null;
        state.roomWinStart = Math.max(0, totalRoomTurns - 36);
        renderActiveChatRoom({ scrollToBottom: true });
        return;
      }
      const histJumpBtn = e.target.closest('[data-hist-jump]');
      if (histJumpBtn) {
        openTextInputModal({
          title: `원하는 턴으로 이동 (0 ~ ${Math.max(0, totalRoomTurns - 1).toLocaleString()}턴)`,
          label: '이동할 턴 번호 (0 = 프롤로그, 1 = 첫 대화)',
          initialValue: String(Math.max(1, state.roomWinStart)),
          confirmText: '이동',
          onConfirm: (rawVal) => {
            const targetIdx = Math.max(0, Math.min(totalRoomTurns - 1, Math.round(Number(rawVal) || 0)));
            const wStart = Math.max(0, targetIdx - 12);
            const wEnd = Math.min(totalRoomTurns, wStart + 45);
            state.chatStick = false;
            state.roomWinStart = wStart;
            state.roomWinEnd = wEnd >= totalRoomTurns ? null : wEnd;
            renderActiveChatRoom();
            document.querySelector(`#chatMessages .msg-row[data-turn-idx="${targetIdx}"]`)?.scrollIntoView({
              behavior: 'auto',
              block: 'start',
            });
          },
        });
        return;
      }
      const searchMoreBtn = e.target.closest('[data-search-more]');
      if (searchMoreBtn) {
        state.searchResultLimit = (Number(state.searchResultLimit) || 60) + (Number(searchMoreBtn.dataset.searchMore) || 80);
        renderActiveChatRoom();
        return;
      }
      const jumpCtxBtn = e.target.closest('[data-jump-turn-ctx]');
      if (jumpCtxBtn) {
        const targetIdx = Math.max(0, Math.min(totalRoomTurns - 1, Number(jumpCtxBtn.dataset.jumpTurnCtx) || 0));
        state.roomMsgSearch = '';
        if ($('inpRoomMsgSearch')) $('inpRoomMsgSearch').value = '';
        if ($('chatFindBar')) $('chatFindBar').hidden = true;
        const wStart = Math.max(0, targetIdx - 14);
        const wEnd = Math.min(totalRoomTurns, wStart + 45);
        state.chatStick = false;
        state.roomWinStart = wStart;
        state.roomWinEnd = wEnd >= totalRoomTurns ? null : wEnd;
        renderActiveChatRoom();
        document.querySelector(`#chatMessages .msg-row[data-turn-idx="${targetIdx}"]`)?.scrollIntoView({
          behavior: 'auto',
          block: 'center',
        });
        return;
      }

      const startInlineMessageEdit = (ti, role) => {
        const t = room.turns[ti];
        if (!t) return;
        const sc = $('chatScrollArea');
        const prevTop = sc ? sc.scrollTop : 0;
        const curText = role === 'user' ? t.user?.content || '' : (t.replies || [])[t.activeIdx || 0]?.content || '';
        state.chatStick = false;
        state.editingMsg = { roomId: room.id, turnIdx: ti, role, draft: curText };
        renderActiveChatRoom();
        if (sc) sc.scrollTop = prevTop;
        const ta = $('inpInlineMsgEdit');
        // 폰에서는 답변 전체가 펼쳐지므로 커서를 끝에 두면 보던 곳에서 밀려난다. 고칠 곳을 직접 누르게 둔다
        if (ta && !(role === 'assistant' && window.matchMedia('(max-width: 860px)').matches)) {
          ta.focus();
          try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (_) {}
        }
      };

      const inlineCancelBtn = e.target.closest('[data-inline-edit-cancel]');
      if (inlineCancelBtn) {
        const sc = $('chatScrollArea');
        const prevTop = sc ? sc.scrollTop : 0;
        state.editingMsg = null;
        renderActiveChatRoom();
        if (sc) sc.scrollTop = prevTop;
        return;
      }

      const inlineSaveBtn = e.target.closest('[data-inline-edit-save]');
      if (inlineSaveBtn) {
        const [tiRaw, role] = inlineSaveBtn.dataset.inlineEditSave.split(':');
        const ti = Number(tiRaw);
        const t = room.turns[ti];
        const val = $('inpInlineMsgEdit')?.value ?? '';
        const sc = $('chatScrollArea');
        const prevTop = sc ? sc.scrollTop : 0;
        if (t) {
          if (role === 'user') {
            t.user = t.user || {};
            t.user.content = val;
          } else if (t.replies?.[t.activeIdx || 0]) {
            t.replies[t.activeIdx || 0].content = val;
          }
          await reconcileMemory(room, ti, role === 'user' ? 'edit_user' : 'edit_ai');
          await S.saveRoom(room);
        }
        state.editingMsg = null;
        renderActiveChatRoom();
        if (sc) sc.scrollTop = prevTop;
        toast('메시지를 수정했어요.');
        return;
      }

      const inlineResubmitBtn = e.target.closest('[data-inline-edit-resubmit]');
      if (inlineResubmitBtn) {
        const ti = Number(inlineResubmitBtn.dataset.inlineEditResubmit);
        const t = room.turns[ti];
        const val = ($('inpInlineMsgEdit')?.value ?? '').trim();
        if (!t || !val) {
          toast('수정할 메시지를 입력해 주세요.', 'warn');
          return;
        }
        t.user = t.user || {};
        t.user.content = hideOocLines(val);
        state.editingMsg = null;
        await reconcileMemory(room, ti, 'edit_user');
        await S.saveRoom(room);
        await executeChatTurn({ rerollTurnIdx: ti });
        return;
      }

      const copyUserBtn = e.target.closest('[data-copy-user]');
      if (copyUserBtn) {
        const t = room.turns[Number(copyUserBtn.dataset.copyUser)];
        const raw = R.splitVisibleAndComments(R.applyMacros(t?.user?.content || '', macroCtx)).visible.trim();
        if (raw) {
          await navigator.clipboard.writeText(raw).catch(() => {});
          toast('메시지를 복사했어요.');
        }
        return;
      }

      const copyAiBtn = e.target.closest('[data-copy-ai]');
      if (copyAiBtn) {
        const t = room.turns[Number(copyAiBtn.dataset.copyAi)];
        const rep = (t?.replies || [])[t?.activeIdx || 0];
        const raw = R.splitVisibleAndComments(R.applyMacros(rep?.content || '', macroCtx)).visible.trim();
        if (raw) {
          await navigator.clipboard.writeText(raw).catch(() => {});
          toast('답변을 복사했어요.');
        }
        return;
      }

      const continueBtn = e.target.closest('[data-continue-turn]');
      if (continueBtn) {
        executeChatTurn({ isContinue: true });
        return;
      }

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

      const retryBtn = e.target.closest('[data-retry-turn]');
      if (retryBtn) {
        executeChatTurn({ rerollTurnIdx: Number(retryBtn.dataset.retryTurn) });
        return;
      }
      const keepPartialBtn = e.target.closest('[data-keep-partial]');
      if (keepPartialBtn) {
        const t = room.turns[Number(keepPartialBtn.dataset.keepPartial)];
        if (t?.failure?.partial) {
          t.replies = t.replies || [];
          t.replies.push({
            id: S.uid('rep'),
            content: t.failure.partial,
            model: t.failure.model || '',
            createdAt: t.failure.at || Date.now(),
            illustrations: [],
            stopped: true,
          });
          t.activeIdx = t.replies.length - 1;
          delete t.failure;
          await S.saveRoom(room);
          renderActiveChatRoom();
        }
        return;
      }
      const dismissBtn = e.target.closest('[data-dismiss-failure]');
      if (dismissBtn) {
        const t = room.turns[Number(dismissBtn.dataset.dismissFailure)];
        if (t) {
          delete t.failure;
          await S.saveRoom(room);
          renderActiveChatRoom();
        }
        return;
      }

      const openMessageInfo = (anchorEl, ti) => {
        const t = room.turns[ti];
        const rep = (t?.replies || [])[t?.activeIdx || 0];
        if (!rep) return;
        const u = rep.usage;
        const chars = R.countVisibleProseChars(rep.content || '', { applyMacro: true, ctx: macroCtx });
        const metaRows = `<div>• 글자 수: ${chars.toLocaleString()}자</div>
             ${rep.createdAt ? `<div>• 받은 시각: ${esc(fmtCrackFooterTime(rep.createdAt))}</div>` : ''}
             ${rep.stopped ? '<div>• 도중에 멈춘 답변</div>' : ''}`;
        if (!u) {
          openPopoverNear(
            anchorEl,
            `<div style="display:flex;flex-direction:column;gap:6px;font-size:12px;line-height:1.5">
               <strong>${esc(rep.model || '메시지 정보')}</strong>
               ${metaRows}
               <div>• 비용: 기록 없음</div>
             </div>`,
            { widthHint: 240 }
          );
          return;
        }
        const rate = Number(state.prefs?.usdToKrw) > 500 ? Number(state.prefs.usdToKrw) : 1450;
        const inTok = Number(u.inputTokens) || 0;
        const cachedTok = Number(u.cachedTokens) || 0;
        const writeTok = Number(u.cacheWriteTokens) || 0;
        const uncachedTok = Math.max(0, inTok - cachedTok - writeTok);
        const outTok = Number(u.outputTokens) || 0;
        const thTok = Number(u.thoughtTokens) || 0;
        const hitPct = inTok > 0 ? Math.min(100, Math.round((cachedTok / inTok) * 100)) : 0;
        const costStr = u.isFree
          ? '0원 (무료 모델)'
          : u.costUnknown
          ? '단가 미확인'
          : `₩${(Number(u.costUsd || 0) * rate).toFixed(1)} ($${Number(u.costUsd || 0).toFixed(5)})`;
        const measureTag = u.exactCost ? '제공자 실측 비용' : u.estimated ? '글자수 기반 추정치' : '공식 토큰 단가 산출';
        openPopoverNear(
          anchorEl,
          `<div style="display:flex;flex-direction:column;gap:6px;font-size:12px;line-height:1.5">
             <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--border-subtle);padding-bottom:5px">
               <strong>${esc(u.modelLabel || rep.model || 'AI')}</strong>
               <span class="tag">${esc(measureTag)}</span>
             </div>
             ${metaRows}
             <div>• 이번 턴 비용: <strong>${esc(costStr)}</strong></div>
             <div>• 일반 입력: ${uncachedTok.toLocaleString()} tok${
               writeTok > 0 ? ` / 캐시 생성: ${writeTok.toLocaleString()} tok` : ''
             }</div>
             <div>• 캐시 읽기: <strong>${cachedTok.toLocaleString()} tok (${hitPct}% 적중)</strong></div>
             <div>• 출력: ${outTok.toLocaleString()} tok${
               thTok > 0 ? ` (추론 ${thTok.toLocaleString()} tok 포함)` : ''
             }</div>
             <button type="button" class="btn sm soft" id="popGoFullUsageLedger" style="margin-top:3px;width:100%">전체 사용량 내역 보기 ›</button>
           </div>`,
          { widthHint: 276 }
        );
        $('popGoFullUsageLedger')?.addEventListener('click', () => {
          closePopover();
          openSettingsModal('api');
        });
      };
      const usageBtn = e.target.closest('[data-open-usage]');
      if (usageBtn) {
        e.stopPropagation();
        openMessageInfo(usageBtn, Number(usageBtn.dataset.openUsage));
        return;
      }

      // 삭제 범위는 네 가지로 구분한다: 답변 한 버전, 내 메시지, 턴 전체, 여기부터 끝까지
      const finishDeletion = async (ti, kind) => {
        await reconcileMemory(room, ti, kind);
        state.editingMsg = null;
        upsertRoomInState(await S.saveRoom(room));
        renderSidebarAndCounts();
        renderActiveChatRoom();
      };
      const deleteReplyVersion = async (ti, ri) => {
        const t = room.turns[ti];
        if (!t?.replies?.[ri]) return;
        const wasActive = ri === (Number(t.activeIdx) || 0);
        const wasCompleted = RP.isCompletedTurn(t);
        t.replies.splice(ri, 1);
        if (ri < t.activeIdx) t.activeIdx -= 1;
        t.activeIdx = Math.max(0, Math.min(t.replies.length - 1, Number(t.activeIdx) || 0));
        if (!t.replies.length && !t.user?.content) S.markDeleted(room, { turns: room.turns.splice(ti, 1) });
        if (!wasActive) {
          upsertRoomInState(await S.saveRoom(room));
          renderActiveChatRoom();
          return;
        }
        const stillCompleted = room.turns[ti] === t && RP.isCompletedTurn(t);
        await finishDeletion(ti, wasCompleted && !stillCompleted ? 'delete' : 'edit_ai');
      };
      const deleteUserMessage = async (ti) => {
        const t = room.turns[ti];
        if (!t) return;
        if (!(t.replies || []).length) {
          S.markDeleted(room, { turns: room.turns.splice(ti, 1) });
          await finishDeletion(ti, 'edit_user');
          return;
        }
        t.user = null;
        await finishDeletion(ti, 'edit_user');
      };
      const deleteWholeTurn = async (ti) => {
        const wasCompleted = RP.isCompletedTurn(room.turns[ti]);
        S.markDeleted(room, { turns: room.turns.splice(ti, 1) });
        await finishDeletion(ti, wasCompleted ? 'delete' : 'edit_user');
      };
      const deleteFromTurn = async (ti) => {
        S.markDeleted(room, { turns: room.turns.splice(ti) });
        state.roomWinEnd = null;
        await finishDeletion(ti, 'truncate');
      };
      const scopeDeleteButtons = (ti) => `
        <button type="button" class="nav-btn" style="color:var(--down)" id="popDelTurn">질문과 답변 함께 삭제</button>
        ${ti < room.turns.length - 1 ? '<button type="button" class="nav-btn" style="color:var(--down)" id="popDelFrom">여기부터 끝까지 삭제</button>' : ''}`;
      const bindScopeDeleteButtons = (ti) => {
        $('popDelTurn')?.addEventListener('click', async () => {
          closePopover();
          if (confirm('이 메시지와 답변을 함께 삭제할까요?')) await deleteWholeTurn(ti);
        });
        $('popDelFrom')?.addEventListener('click', async () => {
          closePopover();
          const n = room.turns.length - ti;
          if (confirm(`여기부터 마지막까지 ${n}턴을 삭제할까요? 되돌릴 수 없습니다.`)) await deleteFromTurn(ti);
        });
      };

      const paintDirectBtn = e.target.closest('[data-paint-turn]');
      if (paintDirectBtn) {
        const pIdx = Number(paintDirectBtn.dataset.paintTurn);
        if (FX.Painter) FX.Painter.openStudioForTurn(pIdx);
        else runFastNaiPaint(pIdx);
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

      const branchRoomAtTurn = async (ti) => {
        const cloned = JSON.parse(JSON.stringify(room));
        delete cloned.id;
        delete cloned.sourceChatId;
        delete cloned.apiChatId;
        cloned.title = getCleanRoomTitleInfo(room, story).title;
        cloned.branchedFromRoomId = room.id;
        cloned.branchTurn = ti;
        cloned.turns = cloned.turns.slice(0, ti + 1);
        if (state.prefs.rpCopyMemoryOnBranch === false) {
          cloned.rpMemory = RP.createEmptyMemory();
          cloned.lorebook = [];
          cloned.characterSlots = [];
          cloned.extraRules = [];
        } else {
          await reconcileMemory(cloned, ti + 1, 'branch', await RT.listCheckpoints(room.id));
        }
        const created = await S.saveRoom(cloned);
        await refreshRooms();
        state.activeRoomId = created.id;
        renderActiveChatRoom();
        renderSidebarAndCounts();
        toast(`${ti}턴부터 갈라지는 새 분기 대화방을 열었습니다.`);
      };

      const branchDirectBtn = e.target.closest('[data-branch-turn]');
      if (branchDirectBtn) {
        await branchRoomAtTurn(Number(branchDirectBtn.dataset.branchTurn));
        return;
      }

      const editUserBtn = e.target.closest('[data-edit-user]');
      const editAiBtn = e.target.closest('[data-edit-ai]');
      if (editUserBtn || editAiBtn) {
        const isUser = Boolean(editUserBtn);
        const ti = Number((editUserBtn || editAiBtn).dataset[isUser ? 'editUser' : 'editAi']);
        startInlineMessageEdit(ti, isUser ? 'user' : 'assistant');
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
             ${
               state.busyAbort
                 ? ''
                 : `<button type="button" class="nav-btn" style="color:var(--down)" id="popUserMsgDel">내 메시지만 삭제</button>
                    ${scopeDeleteButtons(ti)}`
             }
           </div>`,
          { compact: true }
        );
        $('popUserMsgBranch').onclick = async () => {
          closePopover();
          await branchRoomAtTurn(ti);
        };
        $('popUserMsgEdit').onclick = () => {
          closePopover();
          startInlineMessageEdit(ti, 'user');
        };
        $('popUserMsgDel')?.addEventListener('click', async () => {
          closePopover();
          if (confirm('내 메시지만 삭제할까요? AI 답변은 남습니다.')) await deleteUserMessage(ti);
        });
        bindScopeDeleteButtons(ti);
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
             ${
               ti === room.turns.length - 1 && !state.busyAbort
                 ? '<button type="button" class="nav-btn" id="popTurnContinue">이어쓰기</button>'
                 : ''
             }
             <button type="button" class="nav-btn" id="popTurnUsage">메시지 정보</button>
             <button type="button" class="nav-btn" id="popTurnPaint">삽화 스튜디오 열기</button>
             ${
               document.querySelector(`#aiTurnCard_${ti} .kp-msg-btn.kp-quick`)
                 ? '<button type="button" class="nav-btn" id="popTurnQuickPaint">빠른 삽화</button>'
                 : ''
             }
             ${
               ti > 0 && !state.busyAbort
                 ? `<div style="border-top:1px solid var(--border-subtle);margin-top:3px;padding-top:3px">
                      <button type="button" class="nav-btn" style="color:var(--down)" id="popTurnDelete">${
                        (room.turns[ti]?.replies || []).length > 1 ? '보고 있는 답변만 삭제' : '답변만 삭제'
                      }</button>
                      ${scopeDeleteButtons(ti)}
                    </div>`
                 : ''
             }
           </div>`,
          { compact: true, widthHint: 196 }
        );

        $('popTurnUsage').onclick = (ev) => {
          ev.stopPropagation();
          closePopover();
          openMessageInfo(moreBtn, ti);
        };
        $('popTurnContinue')?.addEventListener('click', () => {
          closePopover();
          executeChatTurn({ isContinue: true });
        });

        $('popTurnEditAi').onclick = () => {
          closePopover();
          startInlineMessageEdit(ti, 'assistant');
        };

        $('popTurnBranch').onclick = async () => {
          closePopover();
          await branchRoomAtTurn(ti);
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
        $('popTurnQuickPaint')?.addEventListener('click', () => {
          closePopover();
          document.querySelector(`#aiTurnCard_${ti} .kp-msg-btn.kp-quick`)?.click();
        });
        $('popTurnPaint').onclick = () => {
          closePopover();
          if (FX.Painter) {
            if (!FX.Painter.isEnabled()) FX.Painter.setEnabled(true);
            FX.Painter.openStudioForTurn(ti);
          } else {
            runFastNaiPaint(ti);
          }
        };
        $('popTurnDelete')?.addEventListener('click', async () => {
          closePopover();
          if (confirm('이 답변만 삭제할까요? 내 메시지는 남습니다.')) await deleteReplyVersion(ti, ri);
        });
        bindScopeDeleteButtons(ti);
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

    });

    window.addEventListener('dearest:illustrations-uploaded', (ev) => {
      const room = state.rooms.find((r) => r.id === ev.detail?.roomId);
      if (room) S.replaceInlineIllustrations(room, ev.detail.urlByData);
    });
    window.addEventListener('dearest:storage-failed', () => {
      toast('기기에 저장하지 못했어요. 저장 공간을 확인해 주세요. 앱을 닫지 않으면 자동으로 다시 저장합니다.', 'err', 7000);
    });

    // 실시간 백그라운드 동기화 상태 표시
    window.addEventListener('dearest:sync-status', (ev) => {
      const st = ev.detail?.status || 'synced';
      state.syncStatus = st;
      renderSidebarAndCounts();
    });

    // 가상 키보드: 보이는 영역(visualViewport)의 높이와 위치에 화면 전체를 맞춘다.
    // iOS는 키보드를 열 때 페이지를 위로 밀어 올리므로 높이만 맞추면 입력창 아래에 빈 공간이 남는다.
    if (window.visualViewport) {
      const vv = window.visualViewport;
      const rootEl = document.documentElement;
      let frame = 0;
      const syncViewport = () => {
        frame = 0;
        if (vv.scale > 1.01) return; // 확대 중에는 레이아웃을 건드리지 않는다
        const a = document.activeElement;
        const typing = Boolean(a && (a.isContentEditable || /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)));
        const hiddenH = rootEl.clientHeight - vv.height;
        // 보내기 버튼을 눌러 포커스가 빠져도 키보드가 떠 있는 동안에는 위치를 유지한다
        const kbOpen = hiddenH > 100 && (typing || rootEl.classList.contains('kb-open'));
        rootEl.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
        rootEl.style.setProperty('--vvt', kbOpen ? `${Math.round(vv.offsetTop)}px` : '0px');
        rootEl.classList.toggle('kb-open', kbOpen);
      };
      const queueSync = () => {
        if (!frame) frame = requestAnimationFrame(syncViewport);
      };
      syncViewport();
      vv.addEventListener('resize', queueSync);
      vv.addEventListener('scroll', queueSync);
      document.addEventListener('focusin', queueSync);
      document.addEventListener('focusout', queueSync);
      window.addEventListener('orientationchange', queueSync);
    }

    // 수정 칸: 쓰는 동안 높이를 맞춘다. 한 줄 칸이던 곳에는 줄바꿈이 들어가지 않게 한다
    document.addEventListener('beforeinput', (e) => {
      if (e.target.classList?.contains('sw-fit') && /^insert(LineBreak|Paragraph)$/.test(e.inputType)) e.preventDefault();
    });
    document.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.matches?.(FIT_SEL)) return;
      if (el.classList.contains('sw-fit') && /^insertFrom/.test(e.inputType || '') && el.value.includes('\n')) {
        const at = el.value.slice(0, el.selectionStart).replace(/\s*\n\s*/g, ' ').length;
        el.value = el.value.replace(/\s*\n\s*/g, ' ');
        el.setSelectionRange(at, at);
      }
      fitEditors(document, el);
    }, true);
    // 글꼴이 늦게 뜨면 줄 수가 달라질 수 있다
    document.fonts?.addEventListener?.('loading', () => document.fonts.ready.then(() => requestAnimationFrame(() => fitEditors())));
    let fitWidth = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === fitWidth) return;
      fitWidth = window.innerWidth;
      fitEditors();
    });

    // 04. 공통 DIM 백드롭 클릭/터치 닫기 & 최상단부터 순차적으로 닫는 ESC 처리 (내부 드래그 오작동 방지)
    // 저장·생성·삭제 버튼을 빠르게 두 번 눌러도 한 번만 처리한다
    let lastMainBtn = null;
    let lastMainAt = 0;
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target.closest?.('.btn.primary, .btn.danger');
        if (!btn) return;
        const now = Date.now();
        const twice = e.isTrusted && now - lastMainAt < 400 && (btn === lastMainBtn || e.detail > 1);
        lastMainBtn = btn;
        lastMainAt = now;
        if (!twice) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      true
    );

    let modalDownOnBackdrop = false;
    $('modalRoot')?.addEventListener('pointerdown', (e) => {
      modalDownOnBackdrop = e.target === $('modalRoot');
    });
    $('modalRoot')?.addEventListener('click', (e) => {
      if (modalDownOnBackdrop && e.target === $('modalRoot')) {
        closeModal({ reason: 'backdrop' });
      }
      modalDownOnBackdrop = false;
    });

    document.addEventListener('click', (e) => {
      const pop = $('popoverRoot');
      if (pop && !pop.hidden && !pop.contains(e.target)) closePopover();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      // 1) 크랙 페인터 창/팝오버가 열려 있으면 페인터 자체 capture 핸들러가 최상단 1개만 닫음
      if (FX.Painter?.hasOpenOverlay?.()) return;

      // 2) 이미지 확대 라이트박스
      const lb = $('lightboxRoot');
      if (lb && !lb.hidden) {
        e.preventDefault();
        lb.hidden = true;
        lb.innerHTML = '';
        return;
      }
      // 3) 팝오버
      const pop = $('popoverRoot');
      if (pop && !pop.hidden) {
        e.preventDefault();
        closePopover();
        return;
      }
      if (window.DearestTranscript?.isOpen()) {
        e.preventDefault();
        window.DearestTranscript.close();
        return;
      }
      if (window.DearestAmbient?.isOpen()) {
        e.preventDefault();
        window.DearestAmbient.close();
        return;
      }
      // 4) 모달 스택 (최상단 1개만 순차 닫기)
      const mod = $('modalRoot');
      if (mod && !mod.hidden) {
        e.preventDefault();
        closeModal({ reason: 'esc' });
        return;
      }
      // 5) 인라인 메시지 수정 중이면 취소
      if (state.editingMsg) {
        e.preventDefault();
        const sc = $('chatScrollArea');
        const prevTop = sc ? sc.scrollTop : 0;
        state.editingMsg = null;
        renderActiveChatRoom();
        if (sc) sc.scrollTop = prevTop;
        return;
      }
      // 6) 우측 채팅방 드로어
      if (state.drawerOpen && state.nav === 'chatroom') {
        e.preventDefault();
        state.drawerOpen = false;
        $('chatDrawer').hidden = true;
        if ($('chatDrawerBackdrop')) $('chatDrawerBackdrop').hidden = true;
        return;
      }
      // 7) 모바일 좌측 서재 드로어 / 선택 모드
      if ($('appShell')?.classList.contains('mobile-side-open')) {
        e.preventDefault();
        closeMobileSidebar();
        return;
      }
      if (state.roomSelectMode) {
        setRoomSelectMode(false);
      } else if (state.storySelectMode) {
        setStorySelectMode(false);
      }
    });

    // 브라우저와 휴대폰의 뒤로 가기: 열린 창부터 하나씩 닫고, 그다음 이전 화면으로 간다. 앱 밖으로 바로 나가지 않는다.
    const hasLayer = () =>
      ['lightboxRoot', 'popoverRoot', 'modalRoot'].some((id) => $(id) && !$(id).hidden) ||
      Boolean(FX.Painter?.hasOpenOverlay?.()) ||
      Boolean(window.DearestAmbient?.isOpen()) ||
      Boolean(window.DearestTranscript?.isOpen()) ||
      (state.drawerOpen && state.nav === 'chatroom') ||
      Boolean(state.editingMsg) ||
      Boolean($('appShell')?.classList.contains('mobile-side-open'));
    let backGuard = Boolean(history.state?.dearestBack);
    let ignorePop = false;
    const syncBackGuard = () => {
      const open = hasLayer() || state.nav !== 'stories';
      if (open && !backGuard) {
        history.pushState({ dearestBack: true }, '');
        backGuard = true;
      } else if (!open && backGuard) {
        backGuard = false;
        ignorePop = true;
        history.back();
      }
    };
    window.addEventListener('popstate', () => {
      if (ignorePop) {
        ignorePop = false;
        return;
      }
      backGuard = false;
      if (hasLayer()) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      else if (state.nav === 'chatroom') switchNav(state._navBeforeChat || 'stories');
      else if (state.nav !== 'stories') switchNav('stories');
      setTimeout(syncBackGuard, 0);
    });
    for (const ev of ['click', 'keyup']) document.addEventListener(ev, () => setTimeout(syncBackGuard, 0), true);

    $('btnOpenPonkkuMobile')?.addEventListener('click', () => openPonkkuAppModal());
    $('btnMobileFullscreen')?.addEventListener('click', () => toggleBrowserFullscreen({ fallbackToModal: true }));
    $('btnChatFullscreen')?.addEventListener('click', () => toggleBrowserFullscreen({ fallbackToModal: true }));

    const syncFsBtns = () => {
      const inFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      [$('btnMobileFullscreen'), $('btnChatFullscreen')].forEach((b) => {
        if (!b) return;
        b.classList.toggle('primary', inFs);
        b.textContent = inFs ? '✕' : '⛶';
        b.title = inFs ? '전체화면 나가기' : '주소창 숨기기 / 전체화면 전환';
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
    toast('프로파일 다운로드 완료: 아이폰 [설정 앱 → 프로파일이 다운로드됨 → 설치]를 눌러 주세요.', 'ok', 5200);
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
            ? `<div class="sub-card" style="background:var(--selected-bg);border:1.5px solid var(--win-frame);color:var(--selected-ink)">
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
              <strong style="font-size:13.5px">STEP 1 / 바탕화면에 쓸 아이콘 이미지 고르기</strong>
              <div class="sub small">내 기기에 저장된 원하는 아이콘 이미지를 고르면 정사각형 아이콘으로 바로 적용됩니다.</div>
            </div>
            <span class="tag accent">실시간 적용됨</span>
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
            <strong style="font-size:13.5px">STEP 2 / 휴대폰 바탕화면에 아이콘 추가하기 (주소창 숨김)</strong>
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
                <div style="font-weight:800;font-size:13.5px;margin-bottom:4px">방법 1 / 사파리 [홈 화면에 추가] (권장)</div>
                <div>1. 위에서 아이콘 이미지를 고르면 현재 페이지 아이콘에 즉시 반영됩니다.</div>
                <div>2. 사파리 하단 <b>[공유] → [홈 화면에 추가] → [추가]</b>를 누르면 선택한 아이콘과 주소창 없는 전체화면으로 추가됩니다.</div>
              </div>

              <div style="background:var(--panel);border:1px dashed var(--win-border);padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div style="flex:1;min-width:170px">
                  <strong style="font-size:12.5px">방법 2 / 프로파일(.mobileconfig)로 추가하기 (선택)</strong>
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
        showUploadProgress({ title: '앱 아이콘 이미지 변환 중…', current: 0, total: 1, detail: file.name });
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
            finishUploadProgress('앱 아이콘 이미지 적용 완료!', file.name, 3200);
          } catch (err) {
            failUploadProgress('아이콘 변환 실패', err.message || String(err));
            toast(err.message || '아이콘 변환에 실패했어요.', 'err');
          }
        };
        reader.onerror = () => {
          failUploadProgress('아이콘 파일 읽기 실패', file.name);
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
    const nowInit = new Date();
    let activePeriod = 'month'; // 'today' | '7d' | 'month' | 'all'
    let pickedYear = nowInit.getFullYear();
    let pickedMonth = nowInit.getMonth(); // 0-indexed
    let visibleHistoryLimit = 30;

    const TASK_BADGES = {
      chat: '대화',
      summary: '자동요약',
      coach: 'RP상담',
      rewrite: '다시쓰기',
      enpack: '영문압축',
      select: '기억고르기',
      embed: '장면찾기',
    };

    const paintLedger = async () => {
      if (!hostEl.isConnected) return;
      const ledger = await S.getUsageLedger();
      const rate = Number(state.prefs?.usdToKrw) > 500 ? Number(state.prefs.usdToKrw) : 1450;
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const startOf7d = startOfToday - 6 * 86400000;
      const histAll = Array.isArray(ledger.history) ? ledger.history : [];

      const matchPeriod = (ts) => {
        const t = Number(ts) || 0;
        if (activePeriod === 'today') return t >= startOfToday;
        if (activePeriod === '7d') return t >= startOf7d;
        if (activePeriod === 'month') {
          if (!t) return false;
          const d = new Date(t);
          return d.getFullYear() === pickedYear && d.getMonth() === pickedMonth;
        }
        return true;
      };

      const filteredHist = activePeriod === 'all' ? histAll : histAll.filter((h) => matchPeriod(h.ts));

      let periodUsd = 0;
      let periodCacheSavedUsd = 0;
      let periodCalls = 0;
      let periodChatCalls = 0;
      let periodAuxCalls = 0;
      let periodInTok = 0;
      let periodCachedTok = 0;
      let periodOutTok = 0;
      let periodThoughtTok = 0;
      const byModelMap = new Map();

      if (activePeriod === 'all' && (!histAll.length || (ledger.totalCalls || 0) > histAll.length)) {
        periodUsd = Number(ledger.totalUsd) || 0;
        periodCacheSavedUsd = Number(ledger.totalCacheSavedUsd) || 0;
        periodCalls = Number(ledger.totalCalls) || 0;
        periodInTok = Number(ledger.totalInputTokens) || 0;
        periodCachedTok = Number(ledger.totalCachedTokens) || 0;
        periodOutTok = Number(ledger.totalOutputTokens) || 0;
        periodThoughtTok = Number(ledger.totalThoughtTokens) || 0;
        for (const [mk, mv] of Object.entries(ledger.byModel || {})) {
          byModelMap.set(mk, {
            key: mk,
            label: mv.label || mk,
            calls: Number(mv.calls) || 0,
            inputTokens: Number(mv.inputTokens) || 0,
            cachedTokens: Number(mv.cachedTokens) || 0,
            outputTokens: Number(mv.outputTokens) || 0,
            thoughtTokens: Number(mv.thoughtTokens) || 0,
            costUsd: Number(mv.costUsd) || 0,
          });
        }
        for (const h of histAll) {
          if ((h.taskKind || 'chat') === 'chat') periodChatCalls++;
          else periodAuxCalls++;
        }
      } else {
        for (const h of filteredHist) {
          const usd = Number(h.costUsd) || 0;
          const savedU = Number(h.cacheSavedUsd) || 0;
          const inT = Number(h.inputTokens) || 0;
          const caT = Number(h.cachedTokens) || 0;
          const outT = Number(h.outputTokens) || 0;
          const thT = Number(h.thoughtTokens) || 0;
          periodUsd += usd;
          periodCacheSavedUsd += savedU;
          periodCalls += 1;
          if ((h.taskKind || 'chat') === 'chat') periodChatCalls += 1;
          else periodAuxCalls += 1;
          periodInTok += inT;
          periodCachedTok += caT;
          periodOutTok += outT;
          periodThoughtTok += thT;

          const mk = String(h.modelKey || h.modelLabel || 'unknown');
          const prev = byModelMap.get(mk) || {
            key: mk,
            label: h.modelLabel || h.modelKey || mk,
            calls: 0,
            inputTokens: 0,
            cachedTokens: 0,
            outputTokens: 0,
            thoughtTokens: 0,
            costUsd: 0,
          };
          prev.calls += 1;
          prev.inputTokens += inT;
          prev.cachedTokens += caT;
          prev.outputTokens += outT;
          prev.thoughtTokens += thT;
          prev.costUsd += usd;
          byModelMap.set(mk, prev);
        }
      }

      const fmtWon = (usd) => {
        const w = (Number(usd) || 0) * rate;
        if (w <= 0) return '0원';
        if (w < 10) return `₩${w.toFixed(1)}`;
        return `₩${Math.round(w).toLocaleString()}`;
      };

      const modelRows = [...byModelMap.values()].sort(
        (a, b) => (b.costUsd - a.costUsd) || (b.calls - a.calls)
      );
      const maxModelUsd = Math.max(0.00001, ...modelRows.map((m) => m.costUsd || 0));
      const cacheHitPct = periodInTok > 0 ? Math.min(100, Math.round((periodCachedTok / periodInTok) * 100)) : 0;
      const periodLabelMap = {
        today: '오늘 사용 금액',
        '7d': '최근 7일 누적 금액',
        month: `${pickedYear}년 ${pickedMonth + 1}월 누적 금액`,
        all: '전체 기간 누적 금액',
      };
      const shownHist = filteredHist.slice(0, visibleHistoryLimit);

      hostEl.innerHTML = `
        <div class="hig-usage-toolbar">
          <div class="seg hig-period-seg">
            <button type="button" class="${activePeriod === 'today' ? 'on' : ''}" data-uper="today">오늘</button>
            <button type="button" class="${activePeriod === '7d' ? 'on' : ''}" data-uper="7d">최근 7일</button>
            <button type="button" class="${activePeriod === 'month' ? 'on' : ''}" data-uper="month">월별</button>
            <button type="button" class="${activePeriod === 'all' ? 'on' : ''}" data-uper="all">전체</button>
          </div>
          ${
            activePeriod === 'month'
              ? `<div class="hig-month-stepper">
                  <button type="button" class="tbtn icon" id="btnUsagePrevMonth" title="이전 달">‹</button>
                  <strong>${pickedYear}년 ${pickedMonth + 1}월</strong>
                  <button type="button" class="tbtn icon" id="btnUsageNextMonth" title="다음 달">›</button>
                </div>`
              : ''
          }
          <div class="hig-rate-inline">
            <span class="small sub">환율 1$ =</span>
            <input type="number" class="inp" id="inpUsageKrwRate" value="${rate}" min="900" max="2500">
            <span class="small sub">원</span>
            ${
              (ledger.totalCalls || 0) > 0
                ? `<button type="button" class="btn sm danger" id="btnResetUsageLedger">초기화</button>`
                : ''
            }
          </div>
        </div>

        <div class="hig-usage-hero">
          <div class="hig-usage-hero-main">
            <span class="sub small">${esc(periodLabelMap[activePeriod])}</span>
            <div class="hig-usage-hero-amount">${fmtWon(periodUsd)}</div>
            <span class="sub small">$${periodUsd.toFixed(4)} / 총 ${periodCalls.toLocaleString()}회 호출${
              periodAuxCalls > 0 ? ` (대화 ${periodChatCalls}회 / 보조 ${periodAuxCalls}회)` : ''
            }</span>
          </div>
          <div class="hig-usage-metrics">
            <div class="hig-metric-box">
              <span class="sub small">프롬프트 캐시 적중 / 절감액</span>
              <strong>캐시 적중 ${cacheHitPct}%</strong>
              <span class="small ${cacheHitPct >= 50 || periodCacheSavedUsd > 0 ? 'hig-good' : 'sub'}">${
                periodCacheSavedUsd > 0
                  ? `${fmtWon(periodCacheSavedUsd)} 절감 (${periodCachedTok.toLocaleString()} tok)`
                  : `입력 ${periodInTok.toLocaleString()} tok (캐시 ${periodCachedTok.toLocaleString()} tok)`
              }</span>
            </div>
            <div class="hig-metric-box">
              <span class="sub small">출력 / 추론 토큰</span>
              <strong>${periodOutTok.toLocaleString()} tok</strong>
              <span class="small sub">${
                periodThoughtTok > 0 ? `내부 추론 ${periodThoughtTok.toLocaleString()} tok 포함` : '추론 과금 0 tok'
              }</span>
            </div>
          </div>
        </div>

        <div class="sub-card hig-usage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <strong style="font-size:13.5px">기간 내 모델별 누적 사용량 (${modelRows.length}종)</strong>
            <span class="sub small">${esc(periodLabelMap[activePeriod].replace(' 금액', ''))}</span>
          </div>
          ${
            !modelRows.length
              ? `<div class="sub small" style="padding:14px 4px;text-align:center">선택한 기간에 기록된 AI 호출 내역이 없습니다.</div>`
              : `<div class="hig-model-list">
                  ${modelRows
                    .map((m) => {
                      const mHitPct = m.inputTokens > 0 ? Math.min(100, Math.round((m.cachedTokens / m.inputTokens) * 100)) : 0;
                      const barPct = m.costUsd > 0 ? Math.max(4, Math.round((m.costUsd / maxModelUsd) * 100)) : 0;
                      return `
                      <div class="hig-model-row">
                        <div class="hig-model-row-top">
                          <div style="min-width:0;flex:1">
                            <strong style="font-size:13px">${esc(String(m.label || '').replace(/\s*·\s*/g, ' / '))}</strong>
                            <span class="sub small" style="margin-left:6px">${m.calls.toLocaleString()}회</span>
                          </div>
                          <strong class="hig-model-cost">${fmtWon(m.costUsd)}</strong>
                        </div>
                        <div class="hig-model-bar"><span style="width:${barPct}%"></span></div>
                        <div class="sub small">입력 ${m.inputTokens.toLocaleString()} tok${
                          m.cachedTokens > 0 ? ` (캐시 ${mHitPct}%)` : ''
                        } / 출력 ${m.outputTokens.toLocaleString()} tok${
                          m.thoughtTokens > 0 ? ` (추론 ${m.thoughtTokens.toLocaleString()})` : ''
                        }</div>
                      </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <div class="sub-card hig-usage-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:13.5px">턴별 상세 내역 (${filteredHist.length.toLocaleString()}건)</strong>
            <span class="sub small">${
              filteredHist.length > shownHist.length
                ? `최신 ${shownHist.length}건 표시 중`
                : '선택 기간 전체 내역'
            }</span>
          </div>
          ${
            !shownHist.length
              ? `<div class="sub small" style="padding:14px 4px;text-align:center">표시할 상세 호출 내역이 없습니다.</div>`
              : `<div class="hig-hist-list">
                  ${shownHist
                    .map((h) => {
                      const tKind = h.taskKind || 'chat';
                      const badgeLbl = TASK_BADGES[tKind] || '호출';
                      const inT = Number(h.inputTokens) || 0;
                      const caT = Number(h.cachedTokens) || 0;
                      const outT = Number(h.outputTokens) || 0;
                      const thT = Number(h.thoughtTokens) || 0;
                      const hitPct = inT > 0 && caT > 0 ? Math.min(100, Math.round((caT / inT) * 100)) : 0;
                      const visChars = Number(h.visibleChars) || 0;
                      return `
                      <div class="hig-hist-row">
                        <div class="hig-hist-main">
                          <div class="hig-hist-title-line">
                            <span class="hig-task-pill ${tKind !== 'chat' ? 'is-aux' : ''}">${esc(badgeLbl)}</span>
                            <strong>${esc(h.storyTitle || h.roomTitle || '대화')}</strong>
                            <span class="sub small">/ ${esc(String(h.modelLabel || h.model || '').replace(/\s*·\s*/g, ' / '))}</span>
                          </div>
                          <div class="sub small">
                            ${esc(fmtCrackFooterTime(h.ts))}${visChars > 0 ? ` / ${visChars.toLocaleString()}자` : ''} / 입력 ${inT.toLocaleString()}${
                              hitPct > 0 ? ` (캐시 ${hitPct}%)` : ''
                            } / 출력 ${outT.toLocaleString()}${thT > 0 ? ` (추론 ${thT.toLocaleString()})` : ''} tok${
                              h.estimated ? ' (추정)' : ''
                            }
                          </div>
                        </div>
                        <strong class="hig-hist-cost">${fmtWon(h.costUsd || 0)}</strong>
                      </div>`;
                    })
                    .join('')}
                </div>
                ${
                  filteredHist.length > shownHist.length
                    ? `<button type="button" class="btn soft" id="btnUsageLoadMore" style="width:100%">더 보기 (${Math.min(
                        30,
                        filteredHist.length - shownHist.length
                      )}건 추가 / 남은 ${(filteredHist.length - shownHist.length).toLocaleString()}건)</button>`
                    : ''
                }`
          }
        </div>`;

      hostEl.querySelectorAll('[data-uper]').forEach((b) => {
        b.onclick = () => {
          activePeriod = b.dataset.uper;
          visibleHistoryLimit = 30;
          paintLedger();
        };
      });

      hostEl.querySelector('#btnUsagePrevMonth')?.addEventListener('click', () => {
        pickedMonth -= 1;
        if (pickedMonth < 0) {
          pickedMonth = 11;
          pickedYear -= 1;
        }
        visibleHistoryLimit = 30;
        paintLedger();
      });
      hostEl.querySelector('#btnUsageNextMonth')?.addEventListener('click', () => {
        pickedMonth += 1;
        if (pickedMonth > 11) {
          pickedMonth = 0;
          pickedYear += 1;
        }
        visibleHistoryLimit = 30;
        paintLedger();
      });

      hostEl.querySelector('#btnUsageLoadMore')?.addEventListener('click', () => {
        visibleHistoryLimit += 30;
        paintLedger();
      });

      hostEl.querySelector('#inpUsageKrwRate')?.addEventListener('change', async (e) => {
        const nextRate = Math.max(900, Math.min(2500, Number(e.target.value) || 1450));
        state.prefs.usdToKrw = nextRate;
        await savePrefs();
        paintLedger();
        if (state.nav === 'chatroom') renderActiveChatRoom();
      });

      hostEl.querySelector('#btnResetUsageLedger')?.addEventListener('click', async () => {
        if (!confirm('누적 사용량 / 금액 내역을 초기화할까요? (대화 내용은 그대로 유지됩니다)')) return;
        await S.clearUsageLedger();
        paintLedger();
        toast('사용량 내역을 초기화했어요.');
      });
    };

    paintLedger();
  }

  let sessionQuickOrKey = '';

  function consumeUrlQuickSetupHash() {
    try {
      const rawHash = String(location.hash || '').replace(/^#/, '');
      if (!rawHash) return '';
      const params = new URLSearchParams(rawHash);
      const orKey = String(params.get('or_setup') || params.get('or_key') || '').trim();
      if (!/^sk-or-/i.test(orKey)) return '';
      const curSec = S.loadSecrets();
      S.saveSecrets({ keys: { ...(curSec?.keys || {}), openrouter: orKey } });
      history.replaceState(null, '', location.pathname + location.search);
      return orKey;
    } catch (_) {
      return '';
    }
  }

  async function applyQuickOpenRouterSetup(orKey, { silent = false } = {}) {
    const cleanKey = String(orKey || '').trim();
    if (!/^sk-or-/i.test(cleanKey)) return;
    const nextKeys = { ...(state.secrets?.keys || {}), openrouter: cleanKey };
    state.secrets = S.saveSecrets({ keys: nextKeys });
    state.prefs.activeModel = 'openrouter:anthropic/claude-opus-5.6';
    state.prefs.thinkLevel = 'off';
    state.prefs.openrouterZdr = false;
    state.prefs.claudeCacheTtl = '5m';
    state.prefs.rpSummarizerModel = 'auto_cheap';
    state.prefs.rpAutoEveryTurns = Number(state.prefs.rpAutoEveryTurns) || 10;
    state.prefs.rpMainBudgetChars = Number(state.prefs.rpMainBudgetChars) || 50000;
    state.prefs.commonRules = {
      ...L.DEFAULT_COMMON_RULES_CFG,
      ...(state.prefs.commonRules || {}),
    };
    await savePrefs();
    L.fetchOpenRouterCatalog?.({ force: true }).catch(() => {});
    refreshModelCapsule();
    renderSidebarAndCounts();
    if (!silent) {
      toast('OpenRouter 키 등록과 최저가 3단 캐싱 세팅이 한 번에 완료되었어요! (Claude Opus 5.6)', 'ok', 4800);
    }
  }

  async function init() {
    sessionQuickOrKey = consumeUrlQuickSetupHash();
    if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
      let swReloading = false;
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading || state.busyAbort) return;
        swReloading = true;
        location.reload();
      });
      navigator.serviceWorker
        .register('./sw.js?v=5.5.13')
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
    restoreSavedPonkkuOnBoot().catch(() => {});
    bindGlobalEvents();
    await reloadAllData();
    if (sessionQuickOrKey) {
      await applyQuickOpenRouterSetup(sessionQuickOrKey, { silent: false });
    }

    if (!checkAndShowLoginGate()) {
      if (S.isAnyCloudReady()) {
        S.syncAllWithCloud()
          .then(async () => {
            if (state.busyAbort) return;
            await reloadAllData();
            if (sessionQuickOrKey) {
              await applyQuickOpenRouterSetup(sessionQuickOrKey, { silent: true });
            }
            if (state.busyAbort) return;
            if (state.nav === 'stories') renderStoriesGrid();
            else if (state.nav === 'chats') renderChatRoomsView();
            else if (state.nav === 'chatroom') renderActiveChatRoom();
          })
          .catch((e) => console.warn('[Auto Cloud Sync]', e));
      }
    }

    let lastVisSyncAt = Date.now();
    const runFastFocusDeltaSync = () => {
      if (document.visibilityState === 'hidden' || state.busyAbort || !S.isAnyCloudReady()) return;
      if (Date.now() - lastVisSyncAt < 4000) return;
      lastVisSyncAt = Date.now();
      pullFromOtherDevice(state.nav === 'chatroom' ? state.activeRoomId || '' : '');
    };
    // 켜 둔 화면으로 돌아와 손을 대면 확인한다
    let lastTouchAt = Date.now();
    const onBackToScreen = () => {
      const away = Date.now() - lastTouchAt;
      lastTouchAt = Date.now();
      if (away > 60000) runFastFocusDeltaSync();
    };
    for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(type, onBackToScreen, { passive: true });
    document.addEventListener('visibilitychange', runFastFocusDeltaSync);
    window.addEventListener('focus', runFastFocusDeltaSync);

    switchNav('stories');
  }

  init();
})();
