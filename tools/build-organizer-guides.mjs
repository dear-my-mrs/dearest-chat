// 크랙 RP 도우미 원본에서 기억 정리 지침을 글자 그대로 뽑아 js/organizer-guides.js를 만든다.
// 사용: node tools/build-organizer-guides.mjs <crack-rp-helper.user.js 경로>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = process.argv[2];
if (!file) throw new Error('원본 crack-rp-helper.user.js 경로를 적어 주세요.');
const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const version = (src.match(/@version\s+(\S+)/) || [])[1] || '';

const at = (needle, from = 0) => {
  const i = src.indexOf(needle, from);
  if (i < 0) throw new Error(`원본에서 찾지 못했습니다: ${needle}`);
  return i;
};
// i에서 시작하는 식이나 함수의 끝. 문자열, 템플릿, 주석, 정규식 안의 괄호는 세지 않는다
function endOf(i, stop) {
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') i = src.indexOf('\n', i);
    else if (c === "'" || c === '"') for (i++; src[i] !== c; i++) { if (src[i] === '\\') i++; }
    else if (c === '`') for (i++; src[i] !== '`'; i++) { if (src[i] === '\\') i++; else if (src[i] === '$' && src[i + 1] === '{') throw new Error('지침 안에 계산식이 있습니다.'); }
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { depth--; if (stop === '}' && !depth) return i + 1; }
    else if (c === stop && !depth) return i;
  }
  throw new Error('끝을 찾지 못했습니다.');
}
const value = (name, from, scope = {}) => {
  const head = `${name}=`;
  const spaced = `${name} = `;
  const a = src.indexOf(head, from);
  const b = src.indexOf(spaced, from);
  const i = Math.min(a < 0 ? Infinity : a + head.length, b < 0 ? Infinity : b + spaced.length);
  if (i === Infinity) throw new Error(`원본에서 찾지 못했습니다: ${name}`);
  let end = i;
  // 글 하나, 또는 글을 +로 이은 것만 읽는다
  for (let depth = 0; ; end++) {
    const c = src[end];
    if (c === "'" || c === '"') { for (end++; src[end] !== c; end++) if (src[end] === '\\') end++; }
    else if (c === '`') { for (end++; src[end] !== '`'; end++) if (src[end] === '\\') end++; }
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if ((c === ';' || c === ',') && !depth) break;
  }
  return new Function(...Object.keys(scope), `return (${src.slice(i, end)});`)(...Object.values(scope));
};
const fn = (head, from, scope = {}) => {
  const i = at(head, from);
  const body = src.slice(i, endOf(src.indexOf('{', i), '}'));
  return new Function(...Object.keys(scope), `return (${body.replace(/^async /, '')});`)(...Object.values(scope));
};
const join = (...parts) => parts.filter(Boolean).reduce((acc, next) => (acc && !acc.endsWith('\n') && !next.startsWith('\n') ? `${acc}\n${next}` : acc + next), '');

const auto = at('const CRS_COMMON_GUIDE=');
const common = value('const CRS_COMMON_GUIDE', auto - 5);
const memory = value('const CRS_MEMORY_GUIDE', auto, { CRS_COMMON_GUIDE: '' });
const observe = value('const CRS_INDEX_GUIDE', auto, { CRS_COMMON_GUIDE: '' });
const stateDelta = value('const CRS_STATE_DELTA_GUIDE', auto);
const speech = value('const SPEECH_GUIDE', auto);

const relAt = at('const CrStudioRelationships =');
const commonGuide = value('const commonGuide', relAt);
const relationships = value('const guide', relAt, { commonGuide });
const relationshipsFull = value('const fullGuide', relAt, { externalCommonGuide: commonGuide });

const thAt = at('const CrStudioThreads=');
const thHead = value('const HEAD', thAt);
const thSnap = value('const SNAPSHOT', thAt);
const thGuide = (job) => fn('function guide(job)', thAt, {
  HEAD: thHead, SNAPSHOT: thSnap, EVIDENCE: value('const EVIDENCE', thAt),
  CrGuideStore: { concatParts: join, resolveText: () => value('const RULES', thAt) },
})(job);
const tlAt = at('const CrStudioTimeline=');
const tlGuide = (job) => fn('function guide(job)', tlAt, {
  HEAD: value('const HEAD', tlAt), OUT: value('const OUT', tlAt), SNAPSHOT_RULES: value('const SNAPSHOT_RULES', tlAt),
  CrGuideStore: { concatParts: join, resolveText: () => value('const RULES', tlAt) },
})(job);

const rosterAt = at('const CrStudioRoster =');
const roster = { contract: fn('function contract()', rosterAt), contractRebuild: fn('function contractRebuild()', rosterAt) };
const people = fn('function crsApiPersonContract()', 0, { CrStudioRoster: roster })();
const date = value('const CRS_DATE_GUIDE_242', 0);

const extAt = at('const CRS_EXTERNAL_REBUILD_GUIDE=');
const rebuildPeople = fn('function personContract(', extAt, { CrStudioRoster: roster, COG_CONTRACT: value('const COG_CONTRACT', extAt) })('all');
const dateFull = value('const CRS_EXTERNAL_DATE_GUIDE', 0);
const rebuildBase = (() => {
  const i = at('function externalGuideDefault()', extAt);
  const body = src.slice(i, endOf(src.indexOf('{', i), '}'));
  return new Function('CRS_EXTERNAL_REBUILD_GUIDE', 'crExternalDateGuide', 'CrStudioRelationships', `return (${body})();`)(
    value('const CRS_EXTERNAL_REBUILD_GUIDE', extAt - 5), () => dateFull, { fullGuide: relationshipsFull });
})();

const out = {
  version,
  common,
  memory: memory.replace(/^\n+/, '\n'),
  threads: thGuide('delta'),
  timeline: tlGuide('delta'),
  observe: observe.replace(/^\n+/, '\n'),
  speech,
  relationships,
  people,
  date,
  stateDelta,
  rebuild: `${rebuildBase}${thGuide('snapshot')}${tlGuide('snapshot')}${rebuildPeople}`,
};
for (const [k, v] of Object.entries(out)) if (!v || /\u0000|undefined/.test(v)) throw new Error(`지침이 비었습니다: ${k}`);

const target = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'organizer-guides.js');
fs.writeFileSync(target, `// tools/build-organizer-guides.mjs가 크랙 RP 도우미 ${version} 원본에서 만든 파일이다. 직접 고치지 않는다.\nwindow.DearestOrganizerGuides = ${JSON.stringify(out, null, 2)};\n`);
console.log(version, Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
