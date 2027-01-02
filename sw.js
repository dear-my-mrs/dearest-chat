const CACHE_NAME = 'dearest-chat-v5.5.17';
const PONKKU_CACHE = 'dearest-ponkku-pwa-v1';
const PX_ICON_NAMES = [
  'px_stream.png',
  'px_cassette.png',
  'px_book.png',
  'px_chat.png',
  'px_quill.png',
  'px_folder.png',
  'px_persona.png',
  'px_key.png',
  'px_gift.png',
  'px_palette.png',
  'px_letter.png'
];
const THEMED_PX_ASSETS = ['kuromi', 'mymelody', 'cinnamoroll', 'keroppi'].flatMap((th) =>
  PX_ICON_NAMES.map((fn) => `./icons/px/${th}/${fn}`)
);
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './cloud/google-drive-bridge.gs',
  './cloud/dearest-colab-bridge.ipynb',
  './css/mac.css',
  './css/app.css',
  './css/crack-mirror.css',
  './css/design-system.css',
  './js/pixel-icons.js',
  './js/qr-sync.js',
  './js/crack-txt-parser.js',
  './js/crack-log-importer.js',
  './js/renderer.js',
  './js/storage.js',
  './js/llm.js',
  './js/recall.js',
  './js/recall-ai.js',
  './js/rp-tools.js',
  './js/rph-sheets.js',
  './js/rph-memory.js',
  './js/lore-tidy.js',
  './js/rph-cog.js',
  './js/rph-people.js',
  './js/rph-lore.js',
  './js/rph-backup.js',
  './js/organizer-guides.js',
  './js/rph-originals.js',
  './js/rph-guides.js',
  './js/organizer.js',
  './js/lore-packs.js',
  './js/rp-helper.js',
  './js/crack-painter.js',
  './js/fx-painter.js',
  './js/ambient-weather.js',
  './js/transcript.js',
  './js/tutorial.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/app_kuromi.png',
  './icons/app_mymelody.png',
  './icons/app_cinnamoroll.png',
  './icons/app_keroppi.png',
  ...THEMED_PX_ASSETS,
  './icons/theme/wallpaper_kuromi.jpg',
  './icons/theme/wallpaper_mymelody.jpg',
  './icons/theme/wallpaper_cinnamoroll.jpg',
  './icons/theme/wallpaper_keroppi.jpg',
  './icons/theme/kuromi_01.png',
  './icons/theme/kuromi_02.png',
  './icons/theme/kuromi_08.png',
  './icons/theme/kuromi_10.png',
  './icons/theme/kuromi_15.png',
  './icons/theme/kuromi_22.png',
  './icons/theme/mymelody_01.png',
  './icons/theme/mymelody_02.png',
  './icons/theme/mymelody_08.png',
  './icons/theme/mymelody_10.png',
  './icons/theme/mymelody_15.png',
  './icons/theme/mymelody_22.png',
  './icons/theme/cinnamoroll_01.png',
  './icons/theme/cinnamoroll_02.png',
  './icons/theme/cinnamoroll_08.png',
  './icons/theme/cinnamoroll_10.png',
  './icons/theme/cinnamoroll_15.png',
  './icons/theme/cinnamoroll_22.png',
  './icons/theme/keroppi_01.png',
  './icons/theme/keroppi_02.png',
  './icons/theme/keroppi_08.png',
  './icons/theme/keroppi_10.png',
  './icons/theme/keroppi_15.png',
  './icons/theme/keroppi_22.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== PONKKU_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1) 유저가 직접 고른 '내 폰꾸 아이콘' PNG 서빙 (안드로이드/크롬 PWA 설치 시 실제 HTTPS PNG로 인식!)
  if (/\/icons\/ponkku-(?:192|512)\.png$/i.test(url.pathname)) {
    const is192 = /192\.png$/i.test(url.pathname);
    const scopeBase = self.registration ? self.registration.scope : new URL('./', self.location.href).href;
    const cacheKey = new URL(is192 ? 'icons/ponkku-192.png' : 'icons/ponkku-512.png', scopeBase).href;
    const fallbackUrl = new URL(is192 ? 'icons/icon-192.png' : 'icons/icon-512.png', scopeBase).href;
    event.respondWith(
      caches
        .open(PONKKU_CACHE)
        .then((c) => c.match(cacheKey, { ignoreSearch: true }))
        .then((hit) => hit || fetch(fallbackUrl))
    );
    return;
  }

  // 2) 동적 웹앱 매니페스트 (유저가 커스텀 폰꾸 아이콘·이름을 저장해 두었으면 그 아이콘과 전체화면 설정으로 매니페스트 즉시 응답!)
  if (/\/manifest\.webmanifest$/i.test(url.pathname)) {
    event.respondWith(
      (async () => {
        try {
          const scopeBase = self.registration ? self.registration.scope : new URL('./', self.location.href).href;
          const metaKey = new URL('__ponkku_meta.json', scopeBase).href;
          const pCache = await caches.open(PONKKU_CACHE);
          const metaRes = await pCache.match(metaKey, { ignoreSearch: true });
          if (metaRes) {
            const meta = await metaRes.json();
            if (meta && meta.hasCustomIcon) {
              const ts = meta.ts || Date.now();
              const label = meta.appName !== undefined ? String(meta.appName) : '디어리스트 챗';
              const themeCol = meta.themeColor || '#f3ecff';
              const dynManifest = {
                id: './',
                name: label || 'ㅤ',
                short_name: label || 'ㅤ',
                description: '디어리스트 챗 · 프라이빗 파스텔 픽셀 스토리 서재',
                start_url: './',
                scope: './',
                display: 'standalone',
                display_override: ['standalone', 'fullscreen'],
                prefer_related_applications: false,
                orientation: 'any',
                background_color: themeCol,
                theme_color: themeCol,
                lang: 'ko',
                icons: [
                  {
                    src: `./icons/ponkku-192.png?t=${ts}`,
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any'
                  },
                  {
                    src: `./icons/ponkku-512.png?t=${ts}`,
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any'
                  }
                ]
              };
              return new Response(JSON.stringify(dynManifest), {
                status: 200,
                headers: {
                  'Content-Type': 'application/manifest+json; charset=utf-8',
                  'Cache-Control': 'no-store'
                }
              });
            }
          }
        } catch (_) {}
        return fetch(req, { cache: 'no-cache' }).catch(() => caches.match('./manifest.webmanifest'));
      })()
    );
    return;
  }

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req, { ignoreSearch: true })
          .then((cached) => {
            if (cached) return cached;
            // 화면 이동 요청에만 index.html을 돌려준다. JS나 CSS 자리에 HTML을 주면 앱 전체가 깨진다.
            if (req.mode === 'navigate') return caches.match('./index.html', { ignoreSearch: true });
            return Response.error();
          })
      )
  );
});
