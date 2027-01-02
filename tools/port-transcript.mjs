// 크랙 채팅 플러스(crack-chat-plus.user.js)의 「로그 저장」 창을 디어리스트 챗용으로 옮긴다.
// 창과 파일 만드는 방식은 원본 그대로 두고, 크랙 서버에서 대화를 받는 부분만 앱에 저장된 대화로 바꾼다.
// 실행: node tools/port-transcript.mjs <원본 경로>
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n');
const from = src.indexOf('\n(() => {', src.indexOf('function startTranscript()')) + 1;
const to = src.indexOf('\n})();\n', from) + 6;
if (from < 1 || to < 6) throw new Error('로그 저장 부분을 찾지 못했다');
let s = src.slice(from, to);
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n}곳: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const cut = (a, z, b = '') => { const i = s.indexOf(a), e = s.indexOf(z, i); if (i < 0 || e < 0) throw new Error(`구간 없음: ${a}`); s = s.slice(0, i) + b + s.slice(e); };

rep(`    'use strict';\n`, `    'use strict';
    const HOST = window.DearestTranscriptHost;
    if (!HOST) return;
    const KEY = 'dearest_transcript:';
    const GM_getValue = (k, d) => { const v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); };
    const GM_setValue = (k, v) => localStorage.setItem(KEY + k, JSON.stringify(v));
    const GM_deleteValue = k => localStorage.removeItem(KEY + k);
    const GM_listValues = () => Object.keys(localStorage).filter(k => k.startsWith(KEY)).map(k => k.slice(KEY.length));
`);
rep(`name: 'Crack Transcript'`, `name: '디어리스트 챗'`);
rep('<div class="k">크랙 대화 로그 · ', '<div class="k">대화 로그 · ');
cut('    function readToken() {', '    // ---------- thread ----------', '    const routeChat = () => HOST.route();\n\n');
cut(`        const chatJob = fetchChat(`, '        let fetched, partial', `        const chatJob = Promise.resolve({ chat: HOST.chat(route.chatId) });
        const memoryJob = opts.memory ? Promise.resolve({ got: HOST.memories(route.chatId) }) : null;\n`);
cut('                fetched = await fetchMessages(', '            } catch (error) {', `                fetched = { messages: await HOST.messages(route.chatId, opts.format === 'html'), complete: true };\n`);
cut('        let enough = null, first;', '        // The room info');
rep(`createdAt: idTime(m._id), status`, `createdAt: m.createdAt ? new Date(m.createdAt) : idTime(m._id), status`);
rep(`const pageTitle = () => hasDom ? document.title.replace(/\\s*\\|\\s*크랙\\s*$/, '').trim() : '';`, `const pageTitle = () => HOST.title();`);
// 삽화는 이 기기에 저장된 그림이라 HTML에는 그림 자체를 넣는다
rep('const HTML_URL = String.raw`(https?:\\/\\/', 'const HTML_URL = String.raw`((?:https?:\\/\\/|data:image\\/)');
rep(`.filter(u => /^https?:\\/\\//i.test(u)); return list.length`, `.filter(u => /^(?:https?:\\/\\/|data:image\\/)/i.test(u)); return list.length`);
rep(`    const io = { download };`, `    const io = { download: HOST.download || download };`);
rep(`document.body?.dataset.theme === 'dark' ? 'dark' : 'light'`, `HOST.isDark() ? 'dark' : 'light'`);
rep(`        document.body.appendChild(host);\n        openDialog = host;`, `        document.body.appendChild(host);\n        openDialog = host;\n        closeOpen = () => { if (controller) controller.abort(); else close(); };`);
rep(`    let openDialog = null;`, `    let openDialog = null, closeOpen = null;`);
rep(`if (e.key === 'Escape' && !controller) close();`, `if (e.key === 'Escape') { e.stopPropagation(); if (!controller) close(); }`);
cut('    // ---------- 「로그 저장」 row in', '\n})();', `    window.DearestTranscript = { open: openSaver, isOpen: () => Boolean(openDialog?.isConnected), close: () => closeOpen?.() };`);
// 색만 지금 테마를 따른다
for (const [c, soft] of [['#007AFF', 'rgba(0,122,255,.1)'], ['#0A84FF', 'rgba(10,132,255,.16)']]) rep(`--accent:${c};--accent-soft:${soft}`, `--accent:var(--dt-accent,${c});--accent-soft:color-mix(in srgb,var(--dt-accent,${c}) 14%,transparent)`);
rep("const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });", "const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });\n        host.style.setProperty('--dt-accent', 'var(--accent)');");
if (/\b(fetchMessages|fetchChat|fetchMemories|readToken|api)\(/.test(s.replace(/\/\/.*$/gm, ''))) throw new Error('크랙 서버 호출이 남았다');
fs.writeFileSync('js/transcript.js', `// 크랙 채팅 플러스의 「로그 저장」(Crack Transcript 1.3.1)을 옮긴 파일. 직접 고치지 말고 tools/port-transcript.mjs를 고쳐 다시 만든다.\n${s}\n`);
console.log('js/transcript.js', s.length);
