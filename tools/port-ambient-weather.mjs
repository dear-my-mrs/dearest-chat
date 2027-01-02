// 크랙 날씨·시간대·음악 확장(AmbientWeatherFX.user.js)을 디어리스트 챗용으로 옮긴다.
// 화면, 효과, 설정 창은 원본 그대로 두고 크랙 화면에 묶인 부분만 바꾼다. 원본이 새로 나오면 다시 실행한다.
// 실행: node tools/port-ambient-weather.mjs <원본 경로>
import fs from 'node:fs';
let s = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
const count = (a) => s.split(a).length - 1;
const rep = (a, b) => { if (count(a) !== 1) throw new Error(`${count(a)}곳: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const fn = (name, body) => {
  const i = s.indexOf(`\n  function ${name}(`), e = s.indexOf('\n  }\n', i);
  if (i < 0 || e < 0) throw new Error(`함수 없음: ${name}`);
  s = `${s.slice(0, i)}\n  ${body}\n${s.slice(e + 5)}`;
};
s = s.slice(s.indexOf('// UI 디자인 참고 출처')).replace(/^\s*\/\/ v\d+\.\d+.*\n/gm, '');
s = `// 크랙 확장 "Crack Ambient Weather FX" 2.9.2를 옮긴 파일. 직접 고치지 말고 tools/port-ambient-weather.mjs를 고쳐 다시 만든다.\n${s}`;

rep(`  'use strict';\n`, `  'use strict';\n  const HOST = window.DearestAmbientHost;\n  if (!HOST) return;\n`);
fn('isEpisodePath', 'function isEpisodePath() { return !!HOST.roomId(); }');
fn('getEpisodeId', `function getEpisodeId() { return String(HOST.roomId() || ''); }`);
fn('getStoryIdFromPath', `function getStoryIdFromPath() { return String(HOST.storyId() || ''); }`);
fn('findEffectViewport', `function findEffectViewport() { const el = isEpisodePath() ? HOST.stage() : null; return getElementRect(el) ? el : null; }`);
fn('getWeatherLayout', `function getWeatherLayout(main) {
    const r = main.getBoundingClientRect();
    return { main, sidebar: null, common: null, includeRail: false, left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) };
  }`);
fn('ensureCawfMountBox', `function ensureCawfMountBox(mainEl) {
    if (!(mainEl instanceof HTMLElement)) return null;
    let box = document.getElementById('cawf-mount-box');
    if (!box) { box = document.createElement('div'); box.id = 'cawf-mount-box'; box.setAttribute('aria-hidden', 'true'); }
    if (box.parentElement !== mainEl || mainEl.firstElementChild !== box) mainEl.insertBefore(box, mainEl.firstChild);
    for (const [k, v] of [['position', 'absolute'], ['pointer-events', 'none'], ['z-index', '0'], ['overflow', 'hidden']]) box.style.setProperty(k, v, 'important');
    return box;
  }`);
rep("host.style.setProperty('left', `${mainLeft}px`, 'important');", "host.style.setProperty('left', '0px', 'important');");
rep("host.style.setProperty('top', `${mainTop}px`, 'important');", "host.style.setProperty('top', '0px', 'important');");
// 마지막 답변은 화면이 아니라 저장된 대화에서 읽는다. 위로 스크롤해 둔 상태에서도 맞게 찾는다.
fn('getExpectedWeatherEntry', 'function getExpectedWeatherEntry() { return null; }');
fn('getLatestMessageEntry', `function getLatestMessageEntry() {
    const text = HOST.latest(), group = HOST.stage();
    if (!text || !group) return null;
    const markdown = document.createElement('div');
    String(text).split(/\`\`\`[^\\n]*\\n?/).forEach((part, i) => {
      const el = document.createElement(i % 2 ? 'pre' : 'div');
      el.textContent = part + '\\n';
      markdown.appendChild(el);
    });
    return { group, markdown, isAssistant: true };
  }`);
fn('startRouteEntryReadyWatch', `function startRouteEntryReadyWatch(reason = 'route') {
    if (!isEpisodePath()) return;
    if (document.hidden) { state.pendingRouteEntryScan = true; state.pendingRouteEntryReason = String(reason); return; }
    state.pendingRouteEntryScan = false;
    state.lastTextHash = '';
    scanLatestLog('route:' + reason);
  }`);
fn('startGenerateDoneReadyWatch', `function startGenerateDoneReadyWatch() {
    if (!isEpisodePath()) return;
    if (document.hidden) { state.pendingGenerateDoneScan = true; return; }
    state.pendingGenerateDoneScan = false;
    scanLatestLog('generate-done-ready');
  }`);
fn('watchGenerateDoneScan', 'function watchGenerateDoneScan() {}');
fn('installHistoryRouteHook', 'function installHistoryRouteHook() {}');
fn('installNavigationRouteHook', 'function installNavigationRouteHook() {}');
fn('findCrackHeaderSlot', `function findCrackHeaderSlot() {
    const before = document.getElementById('btnToggleRoomSearch');
    return before?.parentElement ? { parent: before.parentElement, before } : null;
  }`);
rep(`document.querySelector('main .__chat_input_textarea');`, `document.getElementById('composerCardBox');`);
rep(`input.closest('div[class*="rounded-lg"][class*="border"]')`, 'input');
// 확장 프로그램 권한 없이는 픽사베이 페이지를 읽을 수 없어, 원본이 그 페이지에서 찾아내는 음원 주소를 바로 쓴다.
rep(`  function getCachedResolvedAudioUrl(sourceUrl) {\n`, `  const PIXABAY_DIRECT = {
    [PIXABAY_RAIN_SOURCE_PAGE]: '2025/11/15/audio_2ee134fc33.mp3',
    [PIXABAY_CRICKET_SOURCE_PAGE]: '2022/03/09/audio_5ffca7b9d1.mp3',
    [PIXABAY_WAVE_SOURCE_PAGE]: '2026/03/10/audio_3b82b8ec69.mp3',
    [PIXABAY_FIREWORKS_SOURCE_PAGE]: '2022/03/13/audio_f68363c0a3.mp3',
    [PIXABAY_UNDERWATER_SOURCE_PAGE]: '2022/02/10/audio_a7dd6bb80f.mp3'
  };
  function getCachedResolvedAudioUrl(sourceUrl) {
    if (PIXABAY_DIRECT[sourceUrl]) return 'https://cdn.pixabay.com/download/audio/' + PIXABAY_DIRECT[sourceUrl];
`);
// 소리를 꺼 둔 동안에는 음원 서버에 접속하지 않는다.
rep('    loadFireworksAudioFromUrl().then(() => syncAudioWithEffect()).catch(() => {});\n    loadUnderwaterAudioFromUrl().then(() => syncAudioWithEffect()).catch(() => {});\n',
  '    if (state.settings.soundEnabled) {\n      loadFireworksAudioFromUrl().then(() => syncAudioWithEffect()).catch(() => {});\n      loadUnderwaterAudioFromUrl().then(() => syncAudioWithEffect()).catch(() => {});\n    }\n');
// 음악은 직접 켤 때만 나온다.
rep('    bgmEnabled: true,\n', '    bgmEnabled: false,\n');
// 디어리스트에 있던 빗소리는 방 배경 소리로 남긴다.
rep('  const AMBIENCE_LIBRARY = Object.freeze({\n', `  const AMBIENCE_LIBRARY = Object.freeze({\n    rain:   { label: '빗소리', icon: '🌧️', ids: [], page: PIXABAY_RAIN_SOURCE_PAGE },\n`);
rep(`        const id = AMBIENCE_LIBRARY[mode].ids.find(x => !r.badIds.has(x));\n`, `        const page = AMBIENCE_LIBRARY[mode].page;\n        if (page) amb.load({ type: 'audio', url: getCachedResolvedAudioUrl(page) }, sfxVol);\n        const id = AMBIENCE_LIBRARY[mode].ids.find(x => !r.badIds.has(x));\n`);
rep(`sfxMode: 'follow', sfxUrl: '', sfxVolume: 0.35, mood: '' });`, `sfxMode: HOST.initialSfx || 'follow', sfxUrl: '', sfxVolume: 0.35, mood: '' });`);
s = s.replace(/const explicit = nodes\.map\([^\n]+\n(\s*)const theme = [^\n]+/, (_, sp) => `const theme = HOST.isDark() ? 'dark' : 'light';`);
if (!s.includes('HOST.isDark()')) throw new Error('테마');
rep(`  let initScheduleStarted = false;\n`, `  window.DearestAmbient = {
    open: openPanel,
    close: closePanel,
    isOpen: () => state.panel?.getAttribute('data-open') === 'true',
    sync() {
      if (!initStarted) return;
      if (getEpisodeId() !== state.lastEpisodeId) handleRouteChange('room');
      else if (isEpisodePath()) startGenerateDoneReadyWatch();
    },
    label() {
      if (!state.settings?.enabled) return '꺼짐';
      const on = [state.settings.timeBackgroundEnabled && state.activeTimeEffect, getPaintedScreenEffect()].filter((x) => x && x !== 'none');
      return on.map((x) => EFFECT_LABELS[x] || x).join(' · ') || '자동';
    }
  };

  let initScheduleStarted = false;
`);
fs.writeFileSync('js/ambient-weather.js', s);
console.log('ok', s.length);
