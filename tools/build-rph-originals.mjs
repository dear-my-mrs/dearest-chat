// 크랙 RP 도우미 원본을 인터넷이 끊긴 브라우저에서 띄워 지침과 문체 보정 글을 그대로 뽑고 js/rph-originals.js를 만든다.
// 사용: node tools/build-rph-originals.mjs <crack-rp-helper.user.js 경로>
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const file = process.argv[2];
if (!file) throw new Error('원본 crack-rp-helper.user.js 경로를 적어 주세요.');
let code = fs.readFileSync(file, 'utf8');
const version = (code.match(/@version\s+(\S+)/) || [])[1] || '';
const put = (mark, text) => {
  if (code.split(mark).length !== 2) throw new Error(`원본에서 한 번만 나와야 하는 자리를 찾지 못했습니다: ${mark}`);
  code = code.replace(mark, () => text + mark);
};
put(' MacUI=crCreateMacUI(STUDIO_ADAPTER);', 'window.__guides={all:Object.fromEntries(CrStudioPromptGuides.catalog.map(r=>[r[0],GUIDE_DEFAULTS[r[0]]])),catalog:CrStudioPromptGuides.catalog,base:API_GUIDE_BASE_VERSION};');
put('function defaultNotes() {', 'window.__bridge={blocks:COMMON_TUNING_BLOCKS,profiles:MODEL_TUNING_PROFILES,levels:REWRITE_LEVELS,hints:REWRITE_HINT_CHIPS,defaults:defaultConfig(),lead:DEFAULT_LEAD_TEXT,fns:()=>[`const normalizeRewriteLevel = ${normalizeRewriteLevel};`,...[collectImageTags,isHudCommentNearTop,extractCreatorHudLines,extractFormatSkeleton,buildRewriteInstruction,buildRewriteBottom,restoreFirstPassAssets].map(String)]};');

put("const uiState = { snipCat: 'all' };", 'window.__ooc={defaults:DEFAULT_SNIPPETS,fns:()=>[`const safeCommentPayload = ${safeCommentPayload};`,...[unwrapOocCore,toHiddenOocComment,toVisibleOocText,isOocLikeSnippet,appendWithCommentGap,normalizeHiddenOocInText].map(String)]};');

// 연표의 회차와 시기, 사건 일지 머리줄을 읽는 원본 함수
const decl = (names) => `[${names.map((n) => `'const ${n} = '+(typeof ${n}==='string'?JSON.stringify(${n}):String(${n}))+';'`).join(',')}]`;
put('return {TITLE_CHARS,LINE_CHARS,NAME_MAX,', `window.__tl=()=>[...${decl(['TITLE_CHARS', 'LINE_CHARS', 'NAME_MAX', 'ROUND_BASE', 'ROUND_RE', 'UNKNOWN', 'Y_RE', 'flat', 'cut', 'roundNo', 'isBoundary', 'currentRound', 'relabel', 'periodOf', 'orderOf', 'earlier'])},'const SEASONS = '+JSON.stringify(SEASONS)+';',...[fillRounds,roundLabels,compact,dateKey,roundsLayout].map(String)].map(x=>x.replace(/^const (orderOf|earlier) = (function[\\s\\S]*);$/,'$2'));`);
put('const pickLatestBlocks = (blocks, limitCount)', `window.__log=()=>${decl(['TEMPORAL_CUE_RE', 'ERA_HEADER_RE', 'hasTemporalCue', 'validCalendarDay', 'parseBracketedInner', 'buildHeaderLine', 'formatStandardHeader', 'dateBadgeOf'])};`);

// 인물 기록의 보류, 검토, 골라 보내기, 관계도, 캐릭터 이름 찾기는 원본의 선언을 이름으로 찾아 그대로 옮긴다
const lines = code.split(/\r?\n/);
const take = (name, after = '') => {
  const from = after ? lines.findIndex((l) => l.includes(after)) : 0;
  const head = new RegExp(`^\\s*(?:async )?(?:const ${name} ?=|function ${name}\\()`);
  const at = lines.findIndex((l, i) => i >= from && head.test(l));
  if (from < 0 || at < 0) throw new Error(`원본에서 ${name}을 찾지 못했습니다.`);
  for (let n = at, src = ''; n < lines.length && n < at + 400; n++) {
    src += (src ? '\n' : '') + lines[n];
    try { new vm.Script(src); return src; } catch (_) {}
  }
  throw new Error(`원본의 ${name}을 끝까지 읽지 못했습니다.`);
};
const people = `o.people = (() => {
const clone = (v) => JSON.parse(JSON.stringify(v));
const copy = clone;
const RLOG = { fail() {}, tag: (e) => e };
const CrSpeechNorm = {};
${take('foldActorName')}
CrSpeechNorm.foldActorName = foldActorName;
const CrTextUtil = {};
${take('toLf')}
CrTextUtil.toLf = toLf;
const SecondaryRebuild = { cognitionProjector: () => (f) => String(f.content ?? '') };
const CrStudioRelationships = (() => {
const key = (a, b) => foldActorName(a) + '→' + foldActorName(b);
${['heldRow', 'heldResolved', 'settleHeld', 'mergeHeld'].map((n) => take(n, 'function continuityText(value)')).join('\n')}
return { heldRow, heldResolved, settleHeld, mergeHeld };
})();
${['CrStudioHeld', 'HELD_QUEUE_WHY', 'CrStudioKnow', 'crCutAtSentenceEnd', 'crsHoldManualFactRows', 'crCsReviewLabel', 'crCsKnowledgeStateText', 'crCsKnowledgeChangeText', 'crCsReviewDescription', 'crCsReviewAcceptText', 'crCsEvidenceQuote', 'crCsReviewAction', 'CrPersonaScanner'].map((n) => take(n)).join('\n')}
${['emptyState', 'COGNITION_CONTEXT_MODES', 'normalizeCognitionContextMode', 'COGNITION_FACT_INJECTION_MODES', 'normalizeCognitionFactInjectionMode', 'normalizeCognitionContextOverrides', 'know', 'setKnow', 'roomAt', 'COGNITION_QUERY_STOPWORDS', 'cognitionQueryTerms', 'cognitionFactQuerySignal', 'cognitionRecentFactIds', 'cognitionReviewFacts', 'cognitionFocusActorIds', 'buildContext', 'applyFactMaintenance'].map((n) => take(n, 'const emptyState =')).join('\n')}
${take('graph', 'const CrStudioLocalViews')}
const map = (esc, localViewIcon, L) => {
const localViewIcons = () => {};
${take('localMapView')}
return localMapView;
};
return { held: CrStudioHeld, queueWhy: HELD_QUEUE_WHY, know: CrStudioKnow, rel: CrStudioRelationships, hold: crsHoldManualFactRows, review: { label: crCsReviewLabel, text: crCsReviewDescription, accept: crCsReviewAcceptText, quote: crCsEvidenceQuote, action: crCsReviewAction }, maintain: applyFactMaintenance, context: buildContext, graph, map, mention: CrPersonaScanner.locateMention, fold: foldActorName };
})();`;

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const page = await browser.newPage();
await page.route('**/*', (r) => (r.request().url() === 'https://crack.wrtn.ai/' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head></head><body></body></html>' }) : r.abort()));
await page.addInitScript(() => {
  const m = new Map();
  Object.assign(window, { unsafeWindow: window, GM_getValue: (k, d) => (m.has(k) ? m.get(k) : d), GM_setValue: (k, v) => m.set(k, v), GM_deleteValue: (k) => m.delete(k), GM_listValues: () => [...m.keys()], GM_addValueChangeListener: () => 1, GM_removeValueChangeListener: () => {}, GM_openInTab: () => ({ close() {} }), GM_xmlhttpRequest: () => ({ abort() {} }) });
});
await page.goto('https://crack.wrtn.ai/');
await page.addScriptTag({ content: code });
const out = await page.evaluate(() => ({ ...window.__guides, ooc: { snippets: window.__ooc.defaults, fns: window.__ooc.fns() }, tuning: { ...window.__bridge, fns: window.__bridge.fns() }, tl: window.__tl(), log: window.__log() }));
await browser.close();
const { all, catalog, base, tuning, ooc, tl, log } = out;
const data = { version, guideBase: base, catalog: catalog.map(([id, name, group]) => [id, name, group]), guides: all, tuning: { blocks: tuning.blocks, profiles: tuning.profiles, defaults: tuning.defaults.tuning }, rewrite: { levels: tuning.levels, hints: tuning.hints, params: tuning.defaults.params }, lead: tuning.lead, ooc: { snippets: ooc.snippets } };
for (const [id, t] of Object.entries(all)) if (typeof t !== 'string' || t.length < 50) throw new Error(`지침이 비었습니다: ${id}`);
fs.writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'rph-originals.js'), `// tools/build-rph-originals.mjs가 크랙 RP 도우미 ${version} 원본에서 만든 파일이다. 직접 고치지 않는다.\nwindow.DearestRphOriginals = ${JSON.stringify(data, null, 2)};\n// 다시 쓰기 요청문을 만드는 원본 함수\n(function (o) {\n${tuning.fns.join('\n\n')}\no.instruction = buildRewriteInstruction;\no.bottom = buildRewriteBottom;\no.restore = restoreFirstPassAssets;\n})(window.DearestRphOriginals.rewrite);\n// 상용구와 숨김 (OOC: …) 줄을 다루는 원본 함수\n(function (o) {\n${ooc.fns.join('\n\n')}\no.hide = toHiddenOocComment;\no.show = toVisibleOocText;\no.isOoc = isOocLikeSnippet;\no.append = appendWithCommentGap;\no.normalize = normalizeHiddenOocInText;\n})(window.DearestRphOriginals.ooc);\n// 연표의 회차와 시기를 읽는 원본 함수\n(function (o) {\n${tl.join('\n')}\no.timeline = { TITLE_CHARS, LINE_CHARS, NAME_MAX, ROUND_RE, UNKNOWN, flat, cut, fillRounds, isBoundary, currentRound, roundLabels, relabel, compact, periodOf, earlier, roundsLayout };\n})(window.DearestRphOriginals);\n// 사건 일지 머리줄을 읽는 원본 함수\n(function (o) {\n${log.join('\n')}\no.chronicle = { parse: parseBracketedInner, header: buildHeaderLine, standard: formatStandardHeader, badge: dateBadgeOf };\n})(window.DearestRphOriginals);\n// 인물 기록의 보류, 검토, 골라 보내기, 관계도를 다루는 원본 함수\n(function (o) {\n${people}\n})(window.DearestRphOriginals);\n`);
console.log(version, base, Object.entries(all).map(([k, v]) => `${k} ${v.length}`).join(', '));