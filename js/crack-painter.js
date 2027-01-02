/* 디어리스트 챗 — 크랙 페인터 (dear-my-mrs/crack-painter 1:1 통합 엔진 · NAI V4.5/V5 · Precise Reference · V5 배터리 보호) */
(function () {
  'use strict';
// Tags — 쉼표 태그 문자열 다루기. DOM·네트워크를 쓰지 않아서 Node에서 바로 테스트한다.
const Tags = (() => {
    'use strict';

    const OPENERS = '{[(';
    const CLOSERS = '}])';
    // `1.2::` 처럼 숫자 바로 뒤에 오는 :: 는 가중치 묶음의 시작이다.
    const WEIGHT_START = /(?:^|[\s,])-?\d+(?:\.\d+)?$/;

    /** 맨 바깥 쉼표·줄바꿈에서만 나눈다. 괄호와 `N::…::` 묶음 안은 한 덩어리로 둔다. */
    function split(input) {
        const text = input == null ? '' : String(input);
        const out = [];
        let piece = '';
        let nesting = 0;
        let inWeight = false;
        const push = () => {
            const t = piece.trim();
            if (t) out.push(t);
            piece = '';
        };
        for (let i = 0; i < text.length; i += 1) {
            const c = text[i];
            if (c === ':' && text[i + 1] === ':') {
                inWeight = inWeight ? false : WEIGHT_START.test(piece);
                piece += '::';
                i += 1;
                continue;
            }
            if (OPENERS.includes(c)) nesting += 1;
            else if (CLOSERS.includes(c) && nesting > 0) nesting -= 1;
            if ((c === ',' || c === '\n') && nesting === 0 && !inWeight) {
                push();
                continue;
            }
            piece += c;
        }
        push();
        return out;
    }

    function join(list) {
        const flat = [];
        for (const item of list) {
            if (Array.isArray(item)) flat.push(...item);
            else flat.push(item);
        }
        return flat.map(x => (x == null ? '' : String(x)).trim()).filter(x => x !== '').join(', ');
    }

    const PAIR = { '{': '}', '[': ']', '(': ')' };
    function peel(s) {
        let t = s.trim();
        while (t.length > 1 && PAIR[t[0]] && t.endsWith(PAIR[t[0]])) t = t.slice(1, -1).trim();
        return t;
    }

    /** 비교용 이름: 가중치·감싼 괄호·밑줄을 걷어내고 소문자로. */
    function key(tag) {
        const bare = String(tag || '').trim().replace(/^-?\d+(?:\.\d+)?::\s*/, '').replace(/\s*::$/, '');
        return peel(bare).split('_').join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
    }

    function unique(list) {
        const seen = new Set();
        return list.filter(t => {
            const k = key(t);
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
        });
    }

    // ── 종류 판별 ─────────────────────────────────────────
    const QUALITY_WORDS = new Set(('masterpiece|best quality|high quality|good quality|great quality|amazing quality|normal quality|'
        + 'very aesthetic|aesthetic|absurdres|highres|incredibly absurdres|no text|very awa|newest|recent|ultra detailed|'
        + 'extremely detailed|8k|4k|hdr').split('|'));
    const STYLE_WORDS = new Set(('traditional media|digital media|official art|game cg|anime coloring|anime screencap|realistic|'
        + 'photorealistic|semi-realistic|lineart|flat color|cel shading|oekaki|watercolor|oil painting|impasto|pixel art|chibi').split('|'));
    const COUNT_FORM = /^(?:(?:\d+|6\+)(?:girls?|boys?|others?)|solo|solo focus|multiple (?:girls|boys|others)|no humans|\d+people)$/;

    const COLOR = '(?:light |dark |pale |bright )?(?:black|brown|blonde|blond|red|white|silver|grey|gray|pink|blue|green|purple|orange|aqua|yellow|multicolored|two-tone|gradient|streaked)';
    const LOOK_FORMS = [
        new RegExp(`^${COLOR} (?:hair|eyes)$`),
        /^(?:very short|short|medium|long|very long|absurdly long) hair$/,
        /^(?:straight|wavy|curly) hair$/,
        /^(?:(?:high|low|side|short) )?ponytail$/,
        /^(?:(?:low|short) )?twintails$/,
        /^(?:single |twin |side |french )?braids?$/,
        /^(?:single |double )?hair bun$/,
        /^(?:bob|hime|pixie) cut$/,
        /^(?:twin drills|drill hair|ahoge|sidelocks|hair between eyes|hair intakes|heterochromia)$/,
        /^(?:(?:blunt|swept|parted|asymmetrical) )?bangs$/,
        /^(?:dark|pale|tan|tanned) skin$/,
        /^dark-skinned (?:male|female)$/
    ];

    const isStyle = k => k.startsWith('artist:') || k.endsWith('(artist)') || /^by [a-z0-9]/.test(k)
        || /^(?:year )?\d{4}s?$/.test(k)
        || /\((?:style|medium)\)$/.test(k) || /(?:^| )style$/.test(k) || STYLE_WORDS.has(k);

    /** 'style' | 'quality' | 'count' | 'appearance' | 'other' | 'empty' */
    function kind(tag) {
        const k = key(tag);
        if (!k) return 'empty';
        if (isStyle(k)) return 'style';
        if (QUALITY_WORDS.has(k)) return 'quality';
        if (COUNT_FORM.test(k)) return 'count';
        if (LOOK_FORMS.some(re => re.test(k))) return 'appearance';
        return 'other';
    }

    const isFrame = t => { const k = kind(t); return k === 'style' || k === 'quality'; };

    /** 캐릭터 칸에서는 2girls 같은 인원수 대신 girl/boy/other 를 쓴다. */
    function countAsSubject(tag) {
        const m = key(tag).match(/^(?:\d+|6\+)(girl|boy|other)s?$/);
        return m ? m[1] : '';
    }

    function subjectOf(text) {
        const ks = split(text).map(key);
        if (ks.some(k => ['1boy', 'boy', 'male', 'man', 'bishounen', 'old man'].includes(k))) return 'boy';
        if (ks.some(k => ['1girl', 'girl', 'female', 'woman', 'old woman'].includes(k))) return 'girl';
        return 'other';
    }

    /** ['girl','boy','boy'] → '1girl, 2boys' */
    function countLabel(subjects) {
        const tally = { girl: 0, boy: 0, other: 0 };
        for (const s of subjects) tally[s] = (tally[s] || 0) + 1;
        const word = (n, noun) => (n === 0 ? '' : n === 1 ? `1${noun}` : `${n > 5 ? '6+' : n}${noun}s`);
        return [word(tally.girl, 'girl'), word(tally.boy, 'boy'), word(tally.other, 'other')].filter(Boolean).join(', ');
    }

    const reEscape = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    /** NAI는 이름을 엉뚱한 인물로 읽어서, AI가 쓴 글에서 인물 이름을 지운다. */
    function dropNames(text, names) {
        let out = String(text || '');
        for (const n of names) {
            const name = String(n || '').trim();
            if (name.length < 2) continue;
            const pattern = /^[A-Za-z0-9 _-]+$/.test(name)
                ? new RegExp(`(^|[^A-Za-z0-9_])${reEscape(name)}(?=$|[^A-Za-z0-9_])`, 'gi')
                : new RegExp(reEscape(name), 'g');
            out = out.replace(pattern, pattern.flags.includes('i') ? '$1' : '');
        }
        return out.replace(/\s*,\s*(,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '').replace(/ {2,}/g, ' ');
    }

    // T5 Unigram 단어 길이별 평균 서브워드 수 (nai_build.py EstimateCounter 기준)
    const WORD_MEAN = [0.6, 1, 1, 1.2, 1.25, 1.4, 1.67, 1.75, 1.85, 2.2, 2.35, 2.75, 3.0, 3.6, 4.0];

    /** NAI T5 토큰 수 어림값. 서버가 파싱 후 걷어내는 가중치(N::…::)와 괄호({}[])는 토큰에서 제외한다. */
    function tokens(text) {
        const raw = String(text ?? '').trim();
        if (!raw) return 0;
        const stripped = raw
            .replace(/[\[\]{}]/g, '')
            .replace(/-?\d+(?:\.\d+)?::/g, ' ')
            .replace(/::/g, ' ')
            .trim();
        if (!stripped) return 0;
        let total = 1.0;
        for (const w of stripped.split(/\s+/)) {
            if (!w) continue;
            const core = w.replace(/[^A-Za-z]/g, '');
            const len = core.length;
            const base = len < WORD_MEAN.length ? WORD_MEAN[len] : 4.0 + 0.3 * (len - 14);
            total += base + (w.length - len);
        }
        return Math.ceil(total * 1.08);
    }

    /** NAI 가중치(N::…::) 문법 검사: .::, -::, :::, 중첩, 여는/닫는 짝 불일치, 숫자 붙은 닫기 감지. */
    function lintWeights(input) {
        const text = String(input ?? '');
        if (!text.includes('::')) return [];
        const issues = [];
        const snippet = (at, len = 2) => text.slice(Math.max(0, at - 16), Math.min(text.length, at + len + 10)).replace(/\s+/g, ' ').trim();
        if (text.includes(':::')) issues.push(`':::' 연속 콜론이 있어요`);
        let open = false;
        let openedNum = '';
        const re = /::/g;
        let m;
        while ((m = re.exec(text)) !== null) {
            const j = m.index;
            let k = j;
            while (k > 0 && /[0-9.\-]/.test(text[k - 1])) k -= 1;
            const num = text.slice(k, j);
            if (num) {
                if (num.endsWith('.')) {
                    issues.push(`마침표 바로 뒤에 '::'가 붙어 닫히지 않아요 (${snippet(j)})`);
                    if (open) open = false;
                    continue;
                }
                if (num.endsWith('-')) {
                    issues.push(`하이픈 바로 뒤에 '::'가 붙어 있어요 (${snippet(j)})`);
                    if (open) open = false;
                    continue;
                }
                if (!/^-?\d+(?:\.\d+)?$/.test(num)) {
                    issues.push(`깨진 가중치 표기예요 (${snippet(k)})`);
                    continue;
                }
                const prev = k > 0 ? text[k - 1] : '';
                if (prev && !/[\s,({[\]]/.test(prev)) {
                    issues.push(open
                        ? `숫자로 끝나는 말 뒤에 닫는 '::'가 붙어 있어요 · 앞에 공백을 띄워 주세요 (${snippet(k)})`
                        : `가중치 '${num}::' 앞에 쉼표나 공백이 없어요 (${snippet(k)})`);
                    if (open) open = false;
                    continue;
                }
                if (open) issues.push(`가중치 '${openedNum}::' 안에서 '${num}::'가 겹쳐 열렸어요 (${snippet(k)})`);
                open = true;
                openedNum = num;
            } else if (!open) {
                issues.push(`여는 'N::' 없이 닫는 '::'만 있어요 (${snippet(j)})`);
            } else {
                open = false;
                openedNum = '';
            }
        }
        if (open) issues.push(`열린 가중치 '${openedNum}::'가 끝까지 닫히지 않았어요`);
        return issues;
    }

    /** 값이 무엇이든 태그 문자열 하나로 (배열·객체는 펼쳐서). */
    function text(v) {
        if (v == null) return '';
        if (Array.isArray(v)) return join(v.map(text));
        if (typeof v === 'object') return join(Object.values(v).map(text));
        return String(v).trim();
    }

    return { split, join, key, unique, kind, isFrame, countAsSubject, subjectOf, countLabel, dropNames, tokens, lintWeights, text };
})();

// Models · Compose — 스튜디오 상태를 NAI가 받는 두 갈래로 나눈다.
//   베이스(base_caption)   : 그림 전체 — 작가·화풍·퀄리티, 인원수, 구도·배경·조명
//   캐릭터(char_captions)  : 인물 한 명 — 외형·의상·자세·표정
// 칸에 맞지 않는 태그는 보내기 직전에 옮기거나 빼고, 한 일을 notes 로 알려 준다.
const Models = (() => {
    'use strict';
    const make = (id, family, label, maxChars, budget) => Object.freeze({ id, family, label, maxChars, budget, shared: family === 'v4.5', grid: family === 'v4.5' });
    const ALL = Object.freeze({
        'nai-diffusion-5-full': make('nai-diffusion-5-full', 'v5', 'V5 Full', 22, 1471),
        'nai-diffusion-5-curated': make('nai-diffusion-5-curated', 'v5', 'V5 Curated', 22, 703),
        'nai-diffusion-4-5-full': make('nai-diffusion-4-5-full', 'v4.5', 'V4.5 Full', 6, 512),
        'nai-diffusion-4-5-curated': make('nai-diffusion-4-5-curated', 'v4.5', 'V4.5 Curated', 6, 512)
    });
    const DEFAULT = 'nai-diffusion-5-full';
    const get = id => ALL[id] || ALL[DEFAULT];
    const list = () => Object.values(ALL);
    const isV5 = id => get(id).family === 'v5';
    return { ALL, DEFAULT, get, list, isV5 };
})();

const Compose = (() => {
    'use strict';
    const T = Tags;

    /** left/center/right 또는 {x,y} → NAI 좌표. V4.5는 5×5 칸 가운데(0.1, 0.3 …)에 맞춘다. */
    function center(position, index, total, snapToGrid) {
        let x;
        let y = 0.5;
        if (position && typeof position === 'object' && Number.isFinite(+position.x)) {
            x = +position.x;
            if (Number.isFinite(+position.y)) y = +position.y;
        } else {
            const spots = { left: 0.3, center: 0.5, right: 0.7 };
            const named = spots[String(position || '').toLowerCase()];
            x = named != null ? named : total <= 1 ? 0.5 : 0.2 + (0.6 * index) / (total - 1);
        }
        const clamp = v => Math.min(0.9, Math.max(0.1, v));
        x = clamp(x);
        y = clamp(y);
        if (snapToGrid) {
            const snap = v => Math.round((Math.round((v - 0.1) / 0.2) * 0.2 + 0.1) * 10) / 10;
            x = snap(x);
            y = snap(y);
        }
        const r3 = v => Math.round(v * 1000) / 1000;
        return { x: r3(x), y: r3(y) };
    }

    const allNames = chars => (chars || []).flatMap(c => [c.name, ...(c.aliases || [])]).filter(Boolean);

    // 사용자 외형 칸 정리: 작가·퀄리티는 베이스로 보내고, 인원수는 girl/boy 로 바꾼다.
    function sortLook(look) {
        const keep = [];
        const lifted = [];
        for (const t of T.split(look)) {
            const k = T.kind(t);
            if (k === 'style' || k === 'quality') lifted.push(t);
            else if (k === 'count') { const s = T.countAsSubject(t); if (s) keep.push(s); }
            else keep.push(t);
        }
        return { keep, lifted };
    }

    const notFrameOrCount = t => !['style', 'quality', 'count'].includes(T.kind(t));

    const V45_QUALITY_TEXT = 'very aesthetic, masterpiece, no text';

    function qualitySuffixOf(m, gen) {
        if (!gen) return '';
        if (m.family === 'v5') {
            const tbl = typeof Nai !== 'undefined' ? Nai.V5_QUALITY : { none: '', light: 'very aesthetic, amazing quality, no text', standard: V45_QUALITY_TEXT };
            return tbl[gen.qualityV5] ?? tbl.standard;
        }
        return gen.qualityV45 !== false ? V45_QUALITY_TEXT : '';
    }

    /**
     * state = { style:{pos,neg}, scene:{tags,caption,count}, chars:[{id,name,aliases,look,action,caption,uc,position,enabled,source}], neg }
     * gen (선택): 현재 생성 옵션(퀄리티 태그·UC 프리셋까지 합산한 실제 전송 토큰 계산용)
     * → { model, family, base, baseNeg, count, chars:[{id,name,prompt,uc,center,tokens,ucTokens}], budget, notes }
     */
    function build(state, modelId, gen = null) {
        const m = Models.get(modelId);
        const v5 = m.family === 'v5';
        const st = state || {};
        const style = st.style || {};
        const scene = st.scene || {};
        const notes = [];
        const syntaxErrors = [];
        const checkSyntax = (where, raw) => {
            for (const msg of T.lintWeights(raw)) {
                syntaxErrors.push({ where, message: msg });
                notes.push({ level: 'error', critical: true, text: `가중치(::) 문법 · [${where}] ${msg}` });
            }
        };

        checkSyntax('스타일', style.pos);
        checkSyntax('장면 태그', scene.tags);
        if (v5) checkSyntax('장면 문장', scene.caption);
        checkSyntax('기본 네거티브', style.neg);
        checkSyntax('장면 네거티브', st.neg);

        const names = allNames(st.chars);
        const active = (st.chars || []).filter(c => c && c.enabled !== false);
        if (active.length > m.maxChars) {
            notes.push({ level: 'warn', critical: true, text: `${m.label}는 캐릭터 칸이 최대 ${m.maxChars}개라서 ${active.length - m.maxChars}명은 빠졌어요.` });
        }
        const slots = active.slice(0, m.maxChars);

        const liftedStyle = [];
        const subjects = [];
        const chars = [];
        slots.forEach((c, i) => {
            const label = c.name || `인물 ${i + 1}`;
            checkSyntax(`${label} 외형`, c.look);
            checkSyntax(`${label} 행동`, c.action);
            if (v5) checkSyntax(`${label} 문장`, c.caption);
            checkSyntax(`${label} UC`, c.uc);

            const { keep, lifted } = sortLook(c.look);
            if (lifted.length) {
                liftedStyle.push(...lifted);
                notes.push({ level: 'info', text: `'${label}' 외형 칸의 작가·화풍 태그 ${lifted.length}개를 베이스로 옮겼어요.` });
            }
            const action = T.split(T.dropNames(c.action, names)).filter(notFrameOrCount);
            const sentence = v5 ? T.dropNames(c.caption, names).trim() : '';
            const prompt = T.join(T.unique([...keep, ...action, ...(sentence ? [sentence] : [])]));
            if (!prompt) return;
            const uc = T.join(T.unique(T.split(c.uc)));
            subjects.push(T.subjectOf(T.join(keep)));
            chars.push({
                id: c.id || `c${i}`,
                name: label,
                prompt,
                uc,
                center: center(c.position, i, slots.length, m.grid),
                tokens: T.tokens(prompt),
                ucTokens: T.tokens(uc)
            });
        });

        // 장면 칸: 작가·퀄리티·인원수는 빼고, 캐릭터 칸이 있으면 머리색 같은 외형도 뺀다(다른 인물에게 번진다).
        let droppedLooks = 0;
        const sceneTags = T.split(T.dropNames(scene.tags, names)).filter(t => {
            if (!notFrameOrCount(t)) return false;
            if (chars.length && T.kind(t) === 'appearance') { droppedLooks += 1; return false; }
            return true;
        });
        if (droppedLooks) notes.push({ level: 'info', text: `장면 칸의 머리색·눈색 같은 외형 태그 ${droppedLooks}개는 캐릭터 칸이 맡으니까 뺐어요.` });
        const sceneSentence = v5 ? T.dropNames(scene.caption, names).trim() : '';

        let count = String(scene.count || '').trim();
        if (!count && chars.length) count = chars.length === 1 ? `${T.countLabel(subjects)}, solo` : T.countLabel(subjects);

        // 사용자가 직접 작성한 기본 스타일(style.pos) 내 의도적 중복 강조는 보존하고, 끌어올린 태그·장면 태그만 중복 제거
        const userStyleTags = T.split(style.pos);
        const seenStyle = new Set(userStyleTags.map(T.key).filter(Boolean));
        const extraLifted = [];
        for (const t of liftedStyle) {
            const k = T.key(t);
            if (k && !seenStyle.has(k)) { seenStyle.add(k); extraLifted.push(t); }
        }
        const styleTags = [...userStyleTags, ...extraLifted];

        const countTags = T.unique(T.split(count));
        const seenBase = new Set([...seenStyle, ...countTags.map(T.key).filter(Boolean)]);
        const dedupSceneTags = [];
        for (const t of sceneTags) {
            const k = T.key(t);
            if (k && !seenBase.has(k)) { seenBase.add(k); dedupSceneTags.push(t); }
        }
        const baseTags = [...styleTags, ...countTags, ...dedupSceneTags];
        const base = T.join([...baseTags, ...(sceneSentence ? [sceneSentence] : [])]);

        const userNegTags = T.split(style.neg);
        const seenNeg = new Set(userNegTags.map(T.key).filter(Boolean));
        const extraNeg = [];
        for (const t of T.split(st.neg)) {
            const k = T.key(t);
            if (k && !seenNeg.has(k)) { seenNeg.add(k); extraNeg.push(t); }
        }
        const baseNeg = T.join([...userNegTags, ...extraNeg]);

        const qualityText = qualitySuffixOf(m, gen);
        const qualityTokens = T.tokens(qualityText);
        const baseTokens = T.tokens(base);
        const charTokens = chars.reduce((sum, c) => sum + c.tokens, 0);
        // V4.5와 V5 모두 T5 컨텍스트 한도 안에서 베이스(+퀄리티)와 캐릭터 칸을 함께 쓴다
        const used = baseTokens + qualityTokens + charTokens;
        const warnAt = Math.floor(m.budget * 0.9);
        const over = used > m.budget;
        const near = !over && used >= warnAt;

        const fullBaseNeg = (gen && typeof Nai !== 'undefined') ? Nai.negative(baseNeg, m.id, gen.ucPreset) : baseNeg;
        const negUserTokens = T.tokens(baseNeg);
        const negFullBaseTokens = T.tokens(fullBaseNeg);
        const negPresetTokens = Math.max(0, negFullBaseTokens - negUserTokens);
        const negCharTokens = chars.reduce((sum, c) => sum + c.ucTokens, 0);
        const negUsed = negFullBaseTokens + negCharTokens;
        const negOver = negUsed > m.budget;
        const negNear = !negOver && negUsed >= warnAt;

        const budget = {
            shared: m.shared,
            limit: m.budget,
            warnAt,
            used,
            base: baseTokens,
            quality: qualityTokens,
            chars: charTokens,
            over,
            near,
            neg: {
                used: negUsed,
                limit: m.budget,
                base: negUserTokens,
                preset: negPresetTokens,
                fullBase: negFullBaseTokens,
                chars: negCharTokens,
                over: negOver,
                near: negNear
            },
            syntaxErrors,
            parts: {
                style: T.tokens(T.join(styleTags)),
                scene: T.tokens(T.join([count, ...dedupSceneTags, sceneSentence])),
                quality: qualityTokens,
                chars: chars.map(c => ({ name: c.name, tokens: c.tokens, ucTokens: c.ucTokens }))
            }
        };
        if (budget.over) {
            notes.push({
                level: 'warn',
                critical: true,
                text: `${m.label} 긍정 프롬프트가 약 ${used}/${m.budget}토큰(베이스 ${baseTokens + qualityTokens} + 캐릭터 ${charTokens})이라 한도를 넘었어요. 뒤쪽 태그가 잘릴 수 있어요.`
            });
        }
        if (budget.neg.over) {
            notes.push({
                level: 'warn',
                critical: true,
                text: `${m.label} 네거티브(UC)가 약 ${negUsed}/${m.budget}토큰(프리셋 포함 베이스 ${negFullBaseTokens} + 캐릭터 UC ${negCharTokens})이라 한도를 넘었어요.`
            });
        }
        const refInfo = typeof Refs !== 'undefined'
            ? Refs.effective(st, m.id)
            : { all: [], active: [], sent: [], max: v5 ? 8 : 6, dropped: 0 };
        if (refInfo.dropped > 0) {
            notes.push({
                level: 'warn',
                critical: true,
                text: `${m.label}는 레퍼런스가 최대 ${refInfo.max}장이라 뒤쪽 ${refInfo.dropped}장은 빠졌어요.`
            });
        }
        budget.refs = refInfo.sent.length;
        return { model: m.id, family: m.family, base, baseNeg, count, chars, refs: refInfo.sent, refInfo, budget, notes };
    }

    /** 인원수 칸을 비워 두면 들어갈 자동 값 (입력칸 안내 문구용). */
    function autoCount(state, modelId) {
        return build({ ...state, scene: { ...(state?.scene || {}), count: '' } }, modelId).count;
    }

    return { build, center, autoCount, allNames };
})();

// Refs — NovelAI Precise Reference (director_reference_*) 정규화·캔버스 전처리·활성 목록 계산.
// V5는 multipart FormData 파트로 최대 8장, V4.5는 base64 JSON으로 최대 6장을 보낸다.
// NAI 서버가 요구하는 3가지 표준 레퍼런스 해상도(1024×1536, 1536×1024, 1472×1472)로 레터박스 변환한다.
const Refs = (() => {
    'use strict';

    const ALL_MODES = Object.freeze([
        ['style', '화풍만'],
        ['character', '캐릭터만'],
        ['character&style', '캐릭터+화풍'],
        ['outfit', '의상 (V5)']
    ]);
    const VALID_MODES = new Set(ALL_MODES.map(([k]) => k));
    const MODE_LABELS = Object.freeze(Object.fromEntries(ALL_MODES));

    const maxFor = modelId => (Models.isV5(modelId) ? 8 : 6);
    const modesFor = modelId => (Models.isV5(modelId) ? ALL_MODES : ALL_MODES.filter(([k]) => k !== 'outfit'));
    const modeLabel = mode => MODE_LABELS[mode] || '캐릭터+화풍';

    const clamp2 = (v, min, max, fallback) => {
        const n = Number(v);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
    };

    function newRefId() {
        const tail = globalThis.crypto?.randomUUID ? crypto.randomUUID().slice(0, 7) : Math.random().toString(36).slice(2, 9);
        return `ref_${Date.now().toString(36)}${tail}`;
    }

    function entry(raw, defaults = {}) {
        if (!raw || typeof raw !== 'object') return null;
        const imageId = String(raw.imageId || defaults.imageId || '').trim();
        const thumb = String(raw.thumb || defaults.thumb || '').trim();
        if (!imageId && !thumb && !raw.imageBase64 && !raw.png) return null;
        const rawMode = String(raw.mode || defaults.mode || 'character&style').trim().toLowerCase();
        const mode = VALID_MODES.has(rawMode) ? rawMode : (defaults.mode || 'character&style');
        const source = ['style', 'char', 'scene'].includes(raw.source) ? raw.source : (defaults.source || 'scene');
        return {
            id: String(raw.id || newRefId()),
            imageId,
            cacheKey: String(raw.cacheKey || defaults.cacheKey || ''),
            name: String(raw.name ?? defaults.name ?? '레퍼런스').trim().slice(0, 60) || '레퍼런스',
            mode,
            strength: clamp2(raw.strength, 0.05, 1, 1),
            fidelity: clamp2(raw.fidelity, 0, 1, 1),
            enabled: raw.enabled !== false,
            source,
            charId: source === 'char' ? String(raw.charId || defaults.charId || '') : '',
            thumb
        };
    }

    function list(arr, defaults = {}, limit = 16) {
        if (!Array.isArray(arr)) return [];
        const out = [];
        for (const item of arr) {
            const e = entry(item, defaults);
            if (e) out.push(e);
            if (out.length >= limit) break;
        }
        return out;
    }

    /** 장면 초기 분석·생성 시: 스타일 기본 레퍼런스 + 등장한 등록 캐릭터별 레퍼런스를 모은다. */
    function collect(styleRefs, savedChars) {
        const out = [];
        const seen = new Set();
        const usedIds = new Set();
        const keepOrNewId = id => {
            const s = String(id || '');
            if (s && !usedIds.has(s)) { usedIds.add(s); return s; }
            const fresh = newRefId();
            usedIds.add(fresh);
            return fresh;
        };
        const push = (r, defs) => {
            const e = entry(r, defs);
            if (!e) return;
            const key = `${e.imageId || e.thumb}|${e.mode}|${e.charId}`;
            if (seen.has(key)) return;
            seen.add(key);
            out.push({ ...e, id: keepOrNewId(e.id) });
        };
        for (const r of Array.isArray(styleRefs) ? styleRefs : []) {
            push(r, { mode: 'style', source: 'style' });
        }
        for (const c of Array.isArray(savedChars) ? savedChars : []) {
            if (!c?.refs?.length) continue;
            for (const r of c.refs) {
                push(r, { mode: 'character', source: 'char', charId: c.id, name: c.name || '캐릭터' });
            }
        }
        return out;
    }

    /** 스튜디오에서 스타일이 바뀌었을 때: source==='style' 항목만 새 스타일의 레퍼런스로 교체 */
    function syncStyle(currentRefs, nextStyleRefs) {
        const kept = list(currentRefs).filter(r => r.source !== 'style');
        const usedIds = new Set(kept.map(r => r.id));
        const fresh = list(nextStyleRefs, { mode: 'style', source: 'style' }).map(r => {
            const id = r.id && !usedIds.has(r.id) ? r.id : newRefId();
            usedIds.add(id);
            return { ...r, id, source: 'style', charId: '' };
        });
        return [...fresh, ...kept];
    }

    /** 스튜디오에서 캐릭터 슬롯을 추가·교체·삭제했을 때 해당 캐릭터의 기본 레퍼런스를 동기화 */
    function syncChar(currentRefs, dropCharId, addSavedChar = null) {
        const out = list(currentRefs).filter(r => !(dropCharId && r.source === 'char' && r.charId === dropCharId));
        if (addSavedChar?.refs?.length) {
            const existingKeys = new Set(out.map(r => `${r.imageId || r.thumb}|${r.charId}`));
            const usedIds = new Set(out.map(r => r.id));
            for (const raw of addSavedChar.refs) {
                const e = entry(raw, { mode: 'character', source: 'char', charId: addSavedChar.id, name: addSavedChar.name || '캐릭터' });
                if (!e) continue;
                const k = `${e.imageId || e.thumb}|${e.charId}`;
                if (existingKeys.has(k)) continue;
                existingKeys.add(k);
                const id = e.id && !usedIds.has(e.id) ? e.id : newRefId();
                usedIds.add(id);
                out.push({ ...e, id, source: 'char', charId: addSavedChar.id });
            }
        }
        return out;
    }

    /**
     * 현재 상태에서 실제로 NAI에 전송될 유효 레퍼런스 목록.
     * 캐릭터에 연결된 레퍼런스는 해당 캐릭터 슬롯이 스튜디오에 있고 꺼져(enabled===false) 있으면 자동 제외된다.
     */
    function effective(state, modelId) {
        const all = list(state?.refs);
        const chars = Array.isArray(state?.chars) ? state.chars : [];
        const offCharIds = new Set();
        const onCharIds = new Set();
        for (const c of chars) {
            if (!c?.id) continue;
            if (c.enabled === false) offCharIds.add(c.id);
            else onCharIds.add(c.id);
        }
        const active = all.filter(r => {
            if (r.enabled === false) return false;
            if (r.source === 'char' && r.charId && offCharIds.has(r.charId) && !onCharIds.has(r.charId)) return false;
            return true;
        });
        const max = maxFor(modelId);
        const sent = active.slice(0, max);
        return { all, active, sent, max, dropped: Math.max(0, active.length - sent.length) };
    }

    /** 슬롯에 연결된 캐릭터가 현재 스튜디오에서 꺼져 있는지 확인 (UI 흐림 표시용) */
    function isMutedByChar(ref, state) {
        if (!ref || ref.source !== 'char' || !ref.charId) return false;
        const chars = Array.isArray(state?.chars) ? state.chars : [];
        const hasOn = chars.some(c => c?.id === ref.charId && c.enabled !== false);
        const hasOff = chars.some(c => c?.id === ref.charId && c.enabled === false);
        return hasOff && !hasOn;
    }

    // ── 바이너리 · 이미지 전처리 (브라우저 전용) ──────────────
    function bytesToBase64(buffer) {
        const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
        let out = '';
        const step = 0x8000;
        for (let i = 0; i < bytes.length; i += step) {
            out += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
        }
        return btoa(out);
    }

    function dataUrlToBlob(dataUrl) {
        const m = String(dataUrl || '').match(/^data:([^;,]+)?(;base64)?,(.*)$/);
        if (!m) return null;
        const mime = m[1] || 'image/png';
        const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
        return new Blob([arr], { type: mime });
    }

    async function sha256Hex(buffer) {
        if (!globalThis.crypto?.subtle) return '';
        const digest = await crypto.subtle.digest('SHA-256', buffer);
        return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    }

    function makeCanvas(w, h) {
        if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    async function canvasToBlob(canvas, type, quality) {
        if (canvas.convertToBlob) return canvas.convertToBlob({ type, quality });
        return new Promise(resolve => canvas.toBlob(resolve, type, quality));
    }

    function blobToDataUrl(blob) {
        return new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = () => reject(r.error || new Error('썸네일 변환 실패'));
            r.readAsDataURL(blob);
        });
    }

    async function decodeImage(blob) {
        if (typeof createImageBitmap === 'function') {
            try {
                const bmp = await createImageBitmap(blob);
                return { source: bmp, width: bmp.width, height: bmp.height, cleanup: () => bmp.close?.() };
            } catch (_) { /* Image 엘리먼트 폴백 */ }
        }
        const url = URL.createObjectURL(blob);
        try {
            const img = await new Promise((resolve, reject) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = () => reject(new Error('이미지를 읽지 못했어요.'));
                el.src = url;
            });
            return {
                source: img,
                width: img.naturalWidth || img.width,
                height: img.naturalHeight || img.height,
                cleanup: () => URL.revokeObjectURL(url)
            };
        } catch (err) {
            URL.revokeObjectURL(url);
            throw err;
        }
    }

    /** 원본 이미지를 NAI 표준 레퍼런스 캔버스(1024×1536 / 1536×1024 / 1472×1472) 검은 배경 PNG로 변환 */
    async function fitCanvas(blob) {
        const decoded = await decodeImage(blob);
        try {
            const w = Math.max(1, decoded.width);
            const h = Math.max(1, decoded.height);
            const ratio = w / h;
            let cw = 1472;
            let ch = 1472;
            if (ratio < 0.85) { cw = 1024; ch = 1536; }
            else if (ratio > 1.18) { cw = 1536; ch = 1024; }

            const scale = Math.min(cw / w, ch / h);
            const nw = Math.max(1, Math.min(cw, Math.round(w * scale)));
            const nh = Math.max(1, Math.min(ch, Math.round(h * scale)));
            const canvas = makeCanvas(cw, ch);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, cw, ch);
            ctx.drawImage(decoded.source, Math.floor((cw - nw) / 2), Math.floor((ch - nh) / 2), nw, nh);
            const pngBlob = await canvasToBlob(canvas, 'image/png');
            const buf = await pngBlob.arrayBuffer();
            const cacheKey = await sha256Hex(buf);

            const tScale = Math.min(1, 96 / Math.max(w, h));
            const tw = Math.max(1, Math.round(w * tScale));
            const th = Math.max(1, Math.round(h * tScale));
            const tCanvas = makeCanvas(tw, th);
            tCanvas.getContext('2d').drawImage(decoded.source, 0, 0, tw, th);
            let thumbBlob = null;
            try { thumbBlob = await canvasToBlob(tCanvas, 'image/webp', 0.82); } catch (_) { /* webp 미지원 */ }
            if (!thumbBlob) thumbBlob = await canvasToBlob(tCanvas, 'image/png');
            const thumb = await blobToDataUrl(thumbBlob);

            return { pngBlob, buf, cacheKey, thumb, width: cw, height: ch };
        } finally {
            decoded.cleanup?.();
        }
    }

    function isImageFile(file) {
        if (!file) return false;
        if (typeof file.type === 'string' && file.type.startsWith('image/')) return true;
        return /\.(png|webp|jpe?g|jfif|bmp|gif)$/i.test(String(file.name || ''));
    }

    /** 파일/Blob 하나를 전처리해 Vault에 저장하고 레퍼런스 항목 메타데이터를 반환 */
    async function ingest(blob, opts = {}) {
        const rawName = opts.name || blob?.name || '레퍼런스';
        const cleanName = String(rawName).replace(/\.(png|webp|jpe?g|jfif|bmp|gif)$/i, '').trim().slice(0, 60) || '레퍼런스';
        const fit = await fitCanvas(blob);
        const imageId = await Vault.saveImage(fit.pngBlob);
        return entry({
            id: newRefId(),
            imageId,
            cacheKey: fit.cacheKey,
            name: cleanName,
            mode: opts.mode || 'character&style',
            strength: opts.strength ?? 1,
            fidelity: opts.fidelity ?? 1,
            enabled: true,
            source: opts.source || 'scene',
            charId: opts.charId || '',
            thumb: fit.thumb
        });
    }

    /** 여러 파일을 한꺼번에 전처리해 배열로 반환 */
    async function ingestFiles(fileList, opts = {}, maxAdd = 8) {
        const files = Array.from(fileList || []).filter(isImageFile).slice(0, maxAdd);
        const out = [];
        for (const f of files) {
            out.push(await ingest(f, { ...opts, name: opts.name || f.name }));
        }
        return out;
    }

    /** 클립보드에서 이미지 Blob 꺼내기 */
    async function readClipboardImages() {
        if (!navigator.clipboard?.read) throw new Error('이 브라우저는 클립보드 이미지 읽기를 지원하지 않아요. 파일 선택이나 드래그 앤 드롭을 써 주세요.');
        const items = await navigator.clipboard.read();
        const blobs = [];
        for (const it of items) {
            const type = it.types.find(t => t.startsWith('image/'));
            if (type) blobs.push(await it.getType(type));
        }
        return blobs;
    }

    /** NAI 요청 직전: Vault에서 전처리 PNG를 꺼내 V5(Blob+cacheKey) / V4.5(base64) 전송 데이터로 준비 */
    async function hydrateForNai(refs, multipart) {
        if (!Array.isArray(refs) || !refs.length) return [];
        const out = [];
        for (const r of refs) {
            if (!r) continue;
            if (r.png || r.imageBase64) {
                // 이미 바이너리가 준비된 객체 (단위 테스트 또는 직접 전달)
                if (multipart) {
                    const buf = r.png instanceof ArrayBuffer ? r.png : (r.png?.buffer || new Uint8Array());
                    out.push({ ...r, pngBlob: r.pngBlob || new Blob([buf], { type: 'image/png' }), cacheKey: r.cacheKey || await sha256Hex(buf) });
                } else {
                    const b64 = r.imageBase64 || (r.png ? bytesToBase64(r.png) : '');
                    if (b64) out.push({ ...r, imageBase64: b64 });
                }
                continue;
            }
            let blob = r.imageId ? await Vault.image(r.imageId).catch(() => null) : null;
            let cacheKey = r.cacheKey || '';
            if (!blob && r.thumb) {
                // 백업 복원 등으로 Vault 원본이 없을 때 썸네일로 폴백 변환
                const fallback = dataUrlToBlob(r.thumb);
                if (fallback) {
                    const fit = await fitCanvas(fallback);
                    blob = fit.pngBlob;
                    cacheKey = fit.cacheKey;
                }
            }
            if (!blob) continue;
            const buf = await blob.arrayBuffer();
            if (multipart) {
                out.push({
                    ...r,
                    pngBlob: new Blob([buf], { type: 'image/png' }),
                    cacheKey: cacheKey || await sha256Hex(buf)
                });
            } else {
                out.push({
                    ...r,
                    imageBase64: bytesToBase64(buf)
                });
            }
        }
        return out;
    }

    return {
        ALL_MODES, MODE_LABELS, maxFor, modesFor, modeLabel,
        entry, list, collect, syncStyle, syncChar, effective, isMutedByChar,
        bytesToBase64, sha256Hex, fitCanvas, isImageFile, ingest, ingestFiles, readClipboardImages, hydrateForNai
    };
})();

// Plan — 분석 AI가 돌려준 장면 JSON을 스튜디오 상태로 바꾼다.
const Plan = (() => {
    'use strict';
    const T = Tags;

    const norm = s => String(s || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
    const stripMeta = s => String(s || '').normalize('NFKC')
        .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
        .replace(/(?:씨|님|군|양|선배|후배|형|오빠|누나|언니|대표|팀장|사장|교수|선생|박사|경감|형사|의|이|가|은|는|을|를)$/g, '')
        .trim();
    const tokensOf = s => String(s || '').normalize('NFKC')
        .replace(/[()[\]·•,/|_-]+/g, ' ')
        .split(/\s+/)
        .map(x => norm(stripMeta(x)))
        .filter(x => x.length >= 2);
    const GENERIC_NAMES = new Set(['남자', '남성', '남', '그', '상대', '상대남', '상대남성', '여자', '여성', '여', '그녀', '상대여', '상대여성', '인물', '주인공', '엑스트라', 'man', 'male', 'boy', 'guy', 'he', 'him', 'woman', 'female', 'girl', 'she', 'her', 'person', 'character']);

    function candidateKeys(c) {
        const raw = [c?.name, ...(c?.aliases || [])].filter(Boolean);
        const exact = new Set();
        const parts = new Set();
        for (const r of raw) {
            const k = norm(r);
            if (k) exact.add(k);
            const stripped = norm(stripMeta(r));
            if (stripped) exact.add(stripped);
            for (const tok of tokensOf(r)) parts.add(tok);
        }
        return { exact, parts };
    }

    function matchIn(item, library) {
        if (!library?.length) return null;
        const id = String(item?.id || '').trim();
        if (id) {
            const byId = library.find(c => c.id === id);
            if (byId) return byId;
        }
        const rawName = String(item?.name || '').trim();
        const want = norm(rawName);
        if (!want) return null;
        const wantStripped = norm(stripMeta(rawName));
        const wantTokens = tokensOf(rawName);
        const indexed = library.map(c => ({ c, ...candidateKeys(c) }));

        // 1) 이름·별칭 정확 일치 (공백·괄호·호칭 정리 포함)
        for (const e of indexed) {
            if (e.exact.has(want) || (wantStripped && e.exact.has(wantStripped))) return e.c;
        }
        // 2) 풀네임의 일부(성/이름) 또는 토큰이 유일하게 일치 ("그레이슨 하트" ↔ "그레이슨")
        const tokHits = indexed.filter(e =>
            (wantStripped.length >= 2 && e.parts.has(wantStripped))
            || wantTokens.some(t => e.exact.has(t) || e.parts.has(t))
        );
        if (tokHits.length === 1) return tokHits[0].c;
        // 3) 2글자 이상 부분 문자열이 유일하게 일치 ("그레이슨씨" ↔ "그레이슨")
        if (wantStripped.length >= 2) {
            const subHits = indexed.filter(e => [...e.exact].some(k => k.length >= 2 && (k.includes(wantStripped) || wantStripped.includes(k))));
            if (subHits.length === 1) return subHits[0].c;
        }
        return null;
    }

    function lookup(item, library, allLibrary = []) {
        const hit = matchIn(item, library);
        if (hit) return hit;
        // 이 방에 켠 인물이 딱 1명뿐이고 AI가 '남자/그' 같은 일반 호칭으로 돌려준 경우 (성별 충돌 없을 때만)
        const want = norm(stripMeta(item?.name || ''));
        if (library?.length === 1 && (!want || GENERIC_NAMES.has(want))) {
            const only = library[0];
            const lookSubj = item?.look ? T.subjectOf(item.look) : 'other';
            const onlySubj = T.subjectOf(T.join([only.look, only.outfit]));
            if (lookSubj === 'other' || onlySubj === 'other' || lookSubj === onlySubj) return only;
        }
        // 이 방에 안 켜져 있어도 전체 등록 인물 중 이름·별칭이 일치하면 매칭
        if (allLibrary?.length) return matchIn(item, allLibrary);
        return null;
    }

    const NUDE_TAGS = new Set(['nude', 'naked', 'completely nude', 'uncensored nude']);
    const UPPER_GARMENT_RE = /\b(shirt|t-shirt|tee|polo|sweater|jacket|coat|hoodie|blazer|vest|cardigan|blouse|top|turtleneck|suit|uniform|collar|tie|necktie|scarf|pullover|knit)\b/i;

    /** 장면에서 옷을 바꿨을 때: keep(그대로) · replace(새 옷/탈의) · modify(일부 빼고 더하기) */
    function dress(saved, outfit, actionTags = '') {
        const look = saved.look || '';
        const usual = saved.outfit || '';
        const add = T.text(outfit?.add);
        const mode = String(outfit?.mode || 'keep').toLowerCase();
        if (mode === 'replace' || mode === 'remove' || mode === 'none') {
            return T.join([look, add]);
        }
        if (mode === 'modify') {
            const removes = T.split(outfit?.remove).map(T.key).filter(Boolean);
            const drop = tag => {
                const k = T.key(tag);
                return removes.some(r => k === r || (r.length >= 3 && (k.includes(r) || r.includes(k))));
            };
            return T.join([look, ...T.split(usual).filter(t => !drop(t)), add]);
        }
        // mode === 'keep' 이어도 행동 태그에 알몸/상의탈의가 명시됐으면 기본 의상 충돌을 제거
        const actKeys = T.split(actionTags).map(T.key);
        if (actKeys.some(k => NUDE_TAGS.has(k))) return look;
        if (actKeys.some(k => k === 'shirtless' || k === 'topless')) {
            return T.join([look, ...T.split(usual).filter(t => !UPPER_GARMENT_RE.test(T.key(t)))]);
        }
        return T.join([look, usual]);
    }

    function slot(fields) {
        return { aliases: [], uc: '', position: null, enabled: true, caption: '', action: '', ...fields };
    }

    /** characters: 이 방 등록 인물, allCharacters: 전체 등록 인물(이 방에 없을 때 이름으로 폴백) */
    function toState(plan, characters, style, allCharacters = []) {
        const p = plan && typeof plan === 'object' ? plan : {};
        const library = Array.isArray(characters) ? characters : [];
        const all = Array.isArray(allCharacters) ? allCharacters : [];
        const chars = [];
        const matchedSaved = [];
        const taken = new Set();
        for (const item of Array.isArray(p.characters) ? p.characters : []) {
            const saved = lookup(item, library, all);
            const common = { action: T.text(item?.tags), caption: T.text(item?.caption), position: item?.position || null };
            if (saved) {
                if (taken.has(saved.id)) continue;
                taken.add(saved.id);
                matchedSaved.push(saved);
                chars.push(slot({ ...common, id: saved.id, source: 'saved', name: saved.name, aliases: saved.aliases || [], look: dress(saved, item?.outfit, common.action), uc: saved.uc || '' }));
                continue;
            }
            const look = T.text(item?.look || item?.appearance);
            if (!look) continue;
            chars.push(slot({ ...common, id: `extra${chars.length}`, source: 'extra', name: String(item?.name || '').trim() || `엑스트라 ${chars.length + 1}`, look }));
        }
        const para = Number.parseInt(p.insertAfterParagraph, 10);
        const refs = typeof Refs !== 'undefined' ? Refs.collect(style?.refs, matchedSaved) : [];
        return {
            title: String(p.title || p.sceneTitle || '').trim().slice(0, 80),
            moment: String(p.moment || '').trim(),
            paragraph: Number.isFinite(para) && para >= 0 ? para : 0,
            style: { pos: style?.pos || '', neg: style?.neg || '' },
            scene: { tags: T.join([T.text(p.scene?.composition), T.text(p.scene?.tags)]), caption: T.text(p.scene?.caption), count: '' },
            chars,
            refs,
            neg: ''
        };
    }

    /** AI가 채운 칸에서 그 칸에 올 수 없는 태그를 미리 뺀다. 그래야 스튜디오에 보이는 것 = 보내는 것. */
    function clean(state) {
        const names = Compose.allNames(state.chars);
        const tidy = (text, noLooks) => T.join(T.unique(T.split(T.dropNames(text, names)).filter(t => {
            const k = T.kind(t);
            if (k === 'style' || k === 'quality' || k === 'count') return false;
            return !(noLooks && k === 'appearance');
        })));
        const hasPeople = (state.chars || []).length > 0;
        state.scene.tags = tidy(state.scene.tags, hasPeople);
        state.scene.caption = T.dropNames(state.scene.caption, names);
        for (const c of state.chars || []) {
            c.action = tidy(c.action, false);
            c.caption = T.dropNames(c.caption, names);
            if (c.source === 'extra') c.look = T.join(T.split(c.look).filter(t => !T.isFrame(t)));
        }
        return state;
    }

    const CAMERA_POV = '2::pov, portrait, candid shot::';
    const CAMERA_OBSERVER = '4::bust shot, close-up, candid shot::';
    const POV_DROP = new Set(['portrait', 'candid shot', 'pov', 'snapshot', 'portrait, candid shot', 'portrait, candid shot,', 'pov, portrait, candid shot', 'pov, portrait, candid shot,']);
    const OBSERVER_DROP = new Set(['portrait', 'bust shot', 'close-up', 'candid shot', 'snapshot', 'pov', 'pov hands', 'first-person', 'first-person view', 'bust shot, close-up, candid shot', 'portrait, bust shot, candid shot, snapshot', 'portrait, candid shot', 'pov, portrait, candid shot']);
    const POV_ACTION_DROP = new Set(['pov', 'pov hands', 'first-person', 'first-person view']);

    /** 카메라 모드에 맞춰 구도 태그를 보장한다 (pov / observer / free). */
    function applyCamera(state, camera) {
        if (camera === 'free' || !state?.scene) return state;
        if (camera === 'observer') {
            const rest = T.split(state.scene.tags).filter(t => !OBSERVER_DROP.has(T.key(t)));
            state.scene.tags = T.join([CAMERA_OBSERVER, ...rest]);
            for (const c of state.chars || []) {
                c.action = T.join(T.split(c.action).filter(t => !POV_ACTION_DROP.has(T.key(t))));
            }
            return state;
        }
        const rest = T.split(state.scene.tags).filter(t => !POV_DROP.has(T.key(t)));
        state.scene.tags = T.join([CAMERA_POV, ...rest]);
        return state;
    }

    /** 카메라 고정 구도 태그(POV/3인칭)를 제거한다 (자유 모드로 전환 시). */
    function stripCamera(state) {
        if (!state?.scene) return state;
        const drop = new Set([T.key(CAMERA_POV), T.key(CAMERA_OBSERVER)]);
        state.scene.tags = T.join(T.split(state.scene.tags).filter(t => !drop.has(T.key(t))));
        return state;
    }

    /** 코드펜스나 앞뒤 설명이 붙은 응답에서도 JSON을 꺼낸다. */
    function parse(reply) {
        const raw = String(reply || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
        try {
            return JSON.parse(raw);
        } catch (_) {
            const from = raw.indexOf('{');
            const to = raw.lastIndexOf('}');
            if (from < 0 || to <= from) throw new Error('분석 응답에서 JSON을 찾지 못했어요.');
            return JSON.parse(raw.slice(from, to + 1));
        }
    }

    return { toState, clean, applyCamera, stripCamera, dress, parse, CAMERA_TAG: CAMERA_POV, CAMERA_OBSERVER };
})();

// Chars — 캐릭터 복사·붙여넣기·일괄 가져오기 (텍스트 · JSON · NAI 오토세이버 대기열).
const Chars = (() => {
    'use strict';
    const T = Tags;

    const clean = c => ({
        name: String(c?.name || '').trim(),
        aliases: (Array.isArray(c?.aliases) ? c.aliases : String(c?.aliases || '').split(','))
            .map(a => String(a || '').trim()).filter(Boolean),
        look: String(c?.look || '').trim(),
        outfit: String(c?.outfit || '').trim(),
        uc: String(c?.uc || '').trim(),
        role: c?.role === 'user' ? 'user' : 'npc'
    });

    /** 캐릭터 1명 또는 여러 명을 사람이 읽고 고치기도 쉬운 텍스트로 포맷 (그대로 다시 붙여넣기 가능). */
    function format(list) {
        const arr = (Array.isArray(list) ? list : [list]).map(clean).filter(c => c.name || c.look || c.outfit);
        return arr.map(c => {
            const lines = [];
            if (c.name) lines.push(`이름: ${c.name}`);
            if (c.aliases.length) lines.push(`별칭: ${c.aliases.join(', ')}`);
            if (c.look) lines.push(`외형: ${c.look}`);
            if (c.outfit) lines.push(`의상: ${c.outfit}`);
            if (c.uc) lines.push(`UC: ${c.uc}`);
            return lines.join('\n');
        }).join('\n\n');
    }

    /** NAI 오토세이버 대기열 JSON → 캐릭터별 공통 외형·UC 추출 */
    function fromNaiQueue(obj) {
        const items = Array.isArray(obj?.queue?.items) ? obj.queue.items : Array.isArray(obj?.items) ? obj.items : [];
        if (!items.length) return { chars: [], style: null };
        const groups = new Map();
        for (const it of items) {
            const rawName = String(it?.axes?.char || it?.folderName || String(it?.title || '').split('_')[0] || '').trim();
            const prompt = String(it?.characterPrompt || it?.prompt || '').trim();
            if (!rawName || !prompt) continue;
            if (!groups.has(rawName)) groups.set(rawName, []);
            groups.get(rawName).push({ prompt, uc: String(it?.negativePrompt || '').trim() });
        }
        const chars = [];
        for (const [name, list] of groups) {
            const tagLists = list.map(x => T.split(x.prompt).filter(t => !T.isFrame(t) && T.key(t) !== 'solo'));
            let picked;
            if (tagLists.length >= 2) {
                // 같은 캐릭터의 여러 장면에서 공통(과반 이상)으로 나오는 태그만 외형으로 추출
                const counts = new Map();
                const firstForm = new Map();
                for (const tags of tagLists) {
                    const seen = new Set();
                    for (const t of tags) {
                        const k = T.key(t);
                        if (!k || seen.has(k)) continue;
                        seen.add(k);
                        counts.set(k, (counts.get(k) || 0) + 1);
                        if (!firstForm.has(k)) firstForm.set(k, t);
                    }
                }
                const need = Math.ceil(tagLists.length * 0.6);
                picked = [];
                for (const [k, n] of counts) if (n >= need) picked.push(firstForm.get(k));
                if (!picked.length) picked = tagLists[0];
            } else {
                picked = tagLists[0];
            }
            const uc = list.find(x => x.uc)?.uc || '';
            chars.push(clean({ name, look: T.join(picked), uc }));
        }
        const first = items.find(x => x?.basePrompt || x?.baseNegativePrompt);
        const style = first ? { pos: String(first.basePrompt || '').trim(), neg: String(first.baseNegativePrompt || '').trim() } : null;
        return { chars, style };
    }

    /** JSON 객체에서 캐릭터 목록 추출 (크랙 페인터 백업·배열·단일 객체·NAI 오토세이버 지원). */
    function fromJson(data) {
        if (!data || typeof data !== 'object') return { chars: [], style: null };
        if (data.app === 'NAI-Auto-Saver' || Array.isArray(data.queue?.items)) return fromNaiQueue(data);
        if (Array.isArray(data)) {
            return { chars: data.map(x => clean(x)).filter(c => c.name || c.look || c.outfit), style: null };
        }
        if (Array.isArray(data.characters)) {
            return { chars: data.characters.map(clean).filter(c => c.name || c.look || c.outfit), style: null };
        }
        if (Array.isArray(data.settings?.characters)) {
            return {
                chars: data.settings.characters.map(clean).filter(c => c.name || c.look || c.outfit),
                style: data.settings.style || null
            };
        }
        if (Array.isArray(data.works)) {
            const chars = [];
            for (const w of data.works) for (const c of (w?.chars || [])) chars.push(clean(c));
            return { chars: chars.filter(c => c.name || c.look || c.outfit), style: null };
        }
        if ('name' in data || 'look' in data || 'outfit' in data || 'characterPrompt' in data) {
            const c = clean({ ...data, look: data.look ?? data.characterPrompt ?? '', uc: data.uc ?? data.negativePrompt ?? '' });
            return { chars: c.name || c.look || c.outfit ? [c] : [], style: null };
        }
        return { chars: [], style: null };
    }

    const FIELD_RE = /^(이름|name|별칭|aliases?|외형|look|prompt|의상|복장|outfit|uc|네거티브|negative)\s*[:：]\s*(.*)$/i;
    const FIELD_MAP = {
        이름: 'name', name: 'name',
        별칭: 'aliases', alias: 'aliases', aliases: 'aliases',
        외형: 'look', look: 'look', prompt: 'look',
        의상: 'outfit', 복장: 'outfit', outfit: 'outfit',
        uc: 'uc', 네거티브: 'uc', negative: 'uc'
    };

    /**
     * 텍스트 또는 JSON 문자열을 캐릭터 배열로 파싱.
     * 지원 형식:
     * 1) JSON (단일/배열/크랙 페인터 백업/NAI 오토세이버 대기열)
     * 2) 블록 형식 (이름:/별칭:/외형:/의상:/UC:, 빈 줄로 여러 명 구분)
     * 3) 한 줄 형식 (`민지: 1girl, black hair, ...` 또는 `민지 | 1girl, black hair`)
     * 4) 태그 덩어리만 붙여넣기 (`1boy, white hair, green eyes, ...`)
     */
    function parse(raw) {
        const text = String(raw || '').trim();
        if (!text) return { chars: [], style: null };

        // 1) JSON 시도
        if (text.startsWith('{') || text.startsWith('[')) {
            try {
                const res = fromJson(JSON.parse(text));
                if (res.chars.length) return res;
            } catch (_) { /* 일반 텍스트로 계속 */ }
        }

        const lines = text.split(/\r?\n/);
        // 2) 라벨 블록 형식 (`이름: ...`, `외형: ...`)
        if (lines.some(l => FIELD_RE.test(l.trim()))) {
            const chars = [];
            let cur = null;
            let lastKey = '';
            const flush = () => {
                if (cur && (cur.name || cur.look || cur.outfit || cur.uc)) chars.push(clean(cur));
                cur = null;
                lastKey = '';
            };
            for (const line of lines) {
                const t = line.trim();
                if (!t) { flush(); continue; }
                const m = t.match(FIELD_RE);
                if (m) {
                    const key = FIELD_MAP[m[1].toLowerCase()];
                    if (key === 'name' && cur && (cur.name || cur.look || cur.outfit)) flush();
                    if (!cur) cur = { name: '', aliases: '', look: '', outfit: '', uc: '' };
                    cur[key] = cur[key] ? `${cur[key]}, ${m[2].trim()}` : m[2].trim();
                    lastKey = key;
                } else if (cur && lastKey) {
                    cur[lastKey] = cur[lastKey] ? `${cur[lastKey]}\n${t}` : t;
                }
            }
            flush();
            if (chars.length) return { chars, style: null };
        }

        // 3) 한 줄씩 `이름: 태그` 또는 `이름 | 태그` (단, `2::...::` 나 `artist:` 같은 NAI 문법과 구분)
        const lineChars = [];
        for (const line of lines) {
            const t = line.trim();
            if (!t) continue;
            const pipe = t.match(/^([^|]{1,30})\s*\|\s*(.+)$/);
            if (pipe) {
                const parts = t.split('|').map(s => s.trim());
                lineChars.push(clean({ name: parts[0], look: parts[1] || '', outfit: parts[2] || '', uc: parts[3] || '' }));
                continue;
            }
            const colon = t.match(/^([가-힣A-Za-z0-9 _()-]{1,24})\s*[:：]\s*(.+)$/);
            if (colon && !/^artist$/i.test(colon[1].trim()) && !/^-?\d+(?:\.\d+)?$/.test(colon[1].trim()) && !t.startsWith(`${colon[1]}::`)) {
                lineChars.push(clean({ name: colon[1], look: colon[2] }));
            }
        }
        if (lineChars.length && lineChars.length === lines.filter(l => l.trim()).length) {
            return { chars: lineChars, style: null };
        }

        // 4) 순수 태그 덩어리 → 외형으로 1명 생성
        return { chars: [clean({ name: '', look: text })], style: null };
    }

    return { clean, format, parse, fromJson, fromNaiQueue };
})();

// Nai — NovelAI 이미지 요청 만들기·보내기·응답에서 그림 꺼내기.
// 요청 필드는 NovelAI 웹판이 보내는 것과 같다 (V5 = params_version 4, V4.5 = 3).
const Nai = (() => {
    'use strict';
    const T = Tags;

    // NovelAI 웹판의 UC 프리셋 문구
    const HEAVY = 'lowres, artistic error, film grain, scan artifacts, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, dithering, halftone, screentone, multiple views, logo, too many watermarks, negative space, blank page';
    const HUMAN = `${HEAVY}, @_@, mismatched pupils, glowing eyes, bad anatomy`;
    const FURRY = '{worst quality}, distracting watermark, unfinished, bad quality, {widescreen}, upscale, {sequence}, {{grandfathered content}}, blurred foreground, chromatic aberration, sketch, everyone, [sketch background], simple, [flat colors], ych (character), outline, multiple scenes, [[horror (theme)]], comic';
    const UC = Object.freeze({
        v5: { 0: HEAVY, 1: 'lowres, bad hands, bad anatomy, artistic error, sepia, white haze, worst quality, very displeasing, jpeg artifacts, 0::ai-generated::', 3: HUMAN, 4: FURRY },
        full: { 0: HEAVY, 1: 'lowres, artistic error, scan artifacts, worst quality, bad quality, jpeg artifacts, multiple views, very displeasing, too many watermarks, negative space, blank page', 3: HUMAN, 4: FURRY },
        curated: {
            0: 'blurry, lowres, upscaled, artistic error, film grain, scan artifacts, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, halftone, multiple views, logo, too many watermarks, negative space, blank page',
            1: 'blurry, lowres, upscaled, artistic error, scan artifacts, jpeg artifacts, logo, too many watermarks, negative space, blank page',
            3: 'blurry, lowres, upscaled, artistic error, film grain, scan artifacts, bad anatomy, bad hands, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, halftone, multiple views, logo, too many watermarks, @_@, mismatched pupils, glowing eyes, negative space, blank page'
        }
    });
    const UC_NAMES = Object.freeze({ 0: 'Heavy', 1: 'Light', 3: 'Human Focus', 4: 'Furry Focus', 2: 'None' });
    const NONE = 2;
    const V5_UC_ID = { 0: 'heavy', 1: 'light', 2: 'none', 3: 'human', 4: 'furry' };
    const V5_UC_HINT = { 0: 2, 1: 1, 2: 0, 3: 3, 4: 4 };
    const V5_QUALITY = Object.freeze({ none: '', light: 'very aesthetic, amazing quality, no text', standard: 'very aesthetic, masterpiece, no text' });

    const SIZES = Object.freeze({
        portrait: { w: 832, h: 1216, label: '세로' },
        landscape: { w: 1216, h: 832, label: '가로' },
        square: { w: 1024, h: 1024, label: '정사각' }
    });

    const GEN_DEFAULTS = Object.freeze({
        size: 'portrait', steps: 28, scaleV5: 5, scaleV45: 6, rescaleV5: 0, rescaleV45: 0,
        sampler: 'k_euler_ancestral', noise: 'karras', seed: '', ucPreset: 0,
        qualityV45: true, qualityV5: 'standard', useCoords: false, batchCount: 1, allowPaidSteps: false, autoOnReply: 'off'
    });

    function ucTable(modelId) {
        const m = Models.get(modelId);
        if (m.family === 'v5') return UC.v5;
        return m.id.includes('curated') ? UC.curated : UC.full;
    }

    /** 모델에 없는 프리셋 번호면 Heavy(0)로. */
    function ucPick(modelId, preset) {
        const n = Number(preset);
        if (n === NONE) return NONE;
        return ucTable(modelId)[n] ? n : 0;
    }

    function negative(neg, modelId, preset) {
        const p = ucPick(modelId, preset);
        const fromPreset = p === NONE ? '' : ucTable(modelId)[p] || '';
        return T.join(T.unique([...T.split(fromPreset), ...T.split(neg)]));
    }

    const randomSeed = () => Math.floor(Math.random() * 4294967295);

    const VALID_REF_MODES = new Set(['character&style', 'character', 'style', 'outfit']);

    /** parameters 객체에 Precise Reference(director_reference_*) 배열을 채운다. */
    function applyReferences(params, family, refs, { multipart = false } = {}) {
        if (!Array.isArray(refs) || !refs.length) return 0;
        if (family !== 'v5' && family !== 'v4.5') return 0;
        const maxRefs = family === 'v5' ? 8 : 6;
        const slice = refs.slice(0, maxRefs);
        if (!slice.length) return 0;

        const imgs = [];
        const descs = [];
        const extracted = [];
        const strengths = [];
        const secStrengths = [];
        const cacheKeys = [];

        for (let i = 0; i < slice.length; i += 1) {
            const r = slice[i] || {};
            let mode = String(r.mode || 'character&style').trim().toLowerCase();
            if (!VALID_REF_MODES.has(mode)) mode = 'character&style';
            if (mode === 'outfit' && family !== 'v5') mode = 'character&style';
            const stNum = Number(r.strength);
            const fdNum = Number(r.fidelity);
            const st = Number.isFinite(stNum) ? Math.min(1, Math.max(0.05, Math.round(stNum * 100) / 100)) : 1;
            const fd = Number.isFinite(fdNum) ? Math.min(1, Math.max(0, Math.round(fdNum * 100) / 100)) : 1;
            const sec = Math.round((1 - fd) * 100) / 100;

            imgs.push(multipart ? `director_reference_image_${i}` : String(r.imageBase64 || ''));
            if (multipart) cacheKeys.push(String(r.cacheKey || ''));
            descs.push({
                caption: { base_caption: mode, char_captions: [] },
                legacy_uc: false
            });
            extracted.push(1);
            strengths.push(st);
            secStrengths.push(sec);
        }

        params.director_reference_images = imgs;
        params.director_reference_descriptions = descs;
        params.director_reference_information_extracted = extracted;
        params.director_reference_strength_values = strengths;
        params.director_reference_secondary_strength_values = secStrengths;
        if (multipart) params.director_reference_image_cache_secret_keys = cacheKeys;
        return imgs.length;
    }

    /** assembled = Compose.build() 결과, refs = hydrate된 레퍼런스 목록(선택) */
    function payload(assembled, gen, seed, refs = null) {
        const g = { ...GEN_DEFAULTS, ...(gen || {}) };
        const m = Models.get(assembled.model);
        const { w, h } = SIZES[g.size] || SIZES.portrait;
        const chars = assembled.chars || [];
        const coords = Boolean(g.useCoords) && chars.length > 1;
        const neg = negative(assembled.baseNeg, m.id, g.ucPreset);
        const uc = ucPick(m.id, g.ucPreset);
        const captions = pick => chars.map(c => ({ char_caption: pick(c), centers: [c.center] }));
        const refList = Array.isArray(refs) ? refs : (assembled.refs || []);
        const common = {
            width: w, height: h, sampler: g.sampler, steps: Number(g.steps), seed, n_samples: 1, noise_schedule: g.noise,
            dynamic_thresholding: false, controlnet_strength: 1, legacy: false, legacy_v3_extend: false,
            deliberate_euler_ancestral_bug: false, prefer_brownian: true, negative_prompt: neg
        };

        if (m.family === 'v5') {
            const quality = V5_QUALITY[g.qualityV5] ?? V5_QUALITY.standard;
            const base = T.join([assembled.base, quality]);
            const body = {
                input: base, model: m.id, action: 'generate', use_new_shared_trial: true,
                parameters: {
                    ...common,
                    params_version: 4,
                    scale: Number(g.scaleV5),
                    cfg_rescale: Number(g.rescaleV5),
                    ucPresetId: V5_UC_ID[uc] || 'heavy',
                    qualityPresetId: 'none',
                    autoSmea: false,
                    add_original_image: true,
                    use_coords: coords,
                    legacy_uc: false,
                    normalize_reference_strength_multiple: true,
                    inpaintImg2ImgStrength: 1,
                    characterPrompts: [],
                    straight_alpha: true,
                    tag_hint_qt: quality ? 1 : 0,
                    tag_hint_uc_preset: V5_UC_HINT[uc] ?? 2,
                    v4_prompt: { caption: { base_caption: base, char_captions: captions(c => c.prompt) }, use_coords: coords, use_order: true },
                    v4_negative_prompt: { caption: { base_caption: neg, char_captions: captions(c => c.uc || '') }, legacy_uc: false },
                    image_format: 'png',
                    stream: 'msgpack'
                }
            };
            applyReferences(body.parameters, 'v5', refList, { multipart: true });
            return body;
        }

        const flags = { use_coords: coords, use_order: true, legacy_uc: false };
        const body = {
            input: assembled.base, model: m.id, action: 'generate',
            parameters: {
                ...common,
                params_version: 3,
                scale: Number(g.scaleV45),
                cfg_rescale: Number(g.rescaleV45),
                uc: neg,
                ucPreset: uc,
                qualityToggle: g.qualityV45 !== false,
                sm: false,
                sm_dyn: false,
                add_original_image: false,
                uncond_scale: 1,
                reference_information_extracted_multiple: [],
                reference_strength_multiple: [],
                v4_prompt: { caption: { base_caption: assembled.base, char_captions: captions(c => c.prompt) }, ...flags },
                v4_negative_prompt: { caption: { base_caption: neg, char_captions: captions(c => c.uc || '') }, ...flags }
            }
        };
        applyReferences(body.parameters, 'v4.5', refList, { multipart: false });
        return body;
    }

    // ── 응답에서 그림 꺼내기 ───────────────────────────────
    const starts = (b, sig, at = 0) => sig.every((v, i) => v == null || b[at + i] === v);
    const SIG = { png: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], jpeg: [0xFF, 0xD8, 0xFF], zip: [0x50, 0x4B, 0x03, 0x04] };

    function sniff(b) {
        if (!b || !b.length) return 'empty';
        if (starts(b, SIG.zip)) return 'zip';
        if (starts(b, SIG.png.slice(0, 4))) return 'png';
        if (starts(b, SIG.jpeg)) return 'jpeg';
        if (starts(b, [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45])) return 'webp';
        const head = new TextDecoder().decode(b.subarray(0, 200)).trim();
        return /^[{[<]/.test(head) ? 'text' : 'unknown';
    }

    function indexOf(b, sig, from) {
        for (let i = from; i <= b.length - sig.length; i += 1) if (starts(b, sig, i)) return i;
        return -1;
    }

    // V5 스트림에는 중간 미리보기(JPEG)들 뒤에 최종 PNG가 있다. 끝까지 온전한 마지막 PNG를 고른다.
    function lastPng(b) {
        let found = null;
        for (let at = indexOf(b, SIG.png, 0); at >= 0; at = indexOf(b, SIG.png, at + 1)) {
            let o = at + 8;
            while (o + 12 <= b.length) {
                const len = ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
                if (len > b.length - o - 12) break;
                const isEnd = starts(b, [0x49, 0x45, 0x4E, 0x44], o + 4);
                o += 12 + len;
                if (isEnd) { found = b.slice(at, o); break; }
            }
        }
        return found;
    }

    function firstJpeg(b) {
        const at = indexOf(b, SIG.jpeg, 0);
        if (at < 0) return null;
        for (let end = b.length - 2; end > at; end -= 1) if (b[end] === 0xFF && b[end + 1] === 0xD9) return b.slice(at, end + 2);
        return null;
    }

    function serverText(b) {
        try {
            const t = new TextDecoder().decode(b.subarray(0, 4000)).trim();
            try {
                const j = JSON.parse(t);
                return j.message || j.error?.message || j.error || t;
            } catch (_) {
                return t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            }
        } catch (_) {
            return '';
        }
    }

    const MIME = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };
    const mimeOfName = n => (/\.webp$/i.test(n) ? MIME.webp : /\.jpe?g$/i.test(n) ? MIME.jpeg : MIME.png);

    async function inflateRawBytes(u8) {
        const ds = new DecompressionStream('deflate-raw');
        const w = ds.writable.getWriter();
        w.write(u8);
        w.close();
        const chunks = [];
        const r = ds.readable.getReader();
        let total = 0;
        for (;;) {
            const { value, done } = await r.read();
            if (done) break;
            chunks.push(value);
            total += value.byteLength;
        }
        const out = new Uint8Array(total);
        let off = 0;
        for (const c of chunks) { out.set(c, off); off += c.byteLength; }
        return out;
    }

    async function extractZipImage(arrayBuffer) {
        const u8 = new Uint8Array(arrayBuffer);
        const dv = new DataView(arrayBuffer);
        let eocd = -1;
        for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
            if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd < 0) throw new Error('NAI ZIP 끝 헤더를 찾지 못했어요.');
        const cdCount = dv.getUint16(eocd + 10, true);
        let cdPos = dv.getUint32(eocd + 16, true);
        for (let idx = 0; idx < cdCount; idx++) {
            if (dv.getUint32(cdPos, true) !== 0x02014b50) break;
            const method = dv.getUint16(cdPos + 10, true);
            const compSize = dv.getUint32(cdPos + 20, true);
            const nameLen = dv.getUint16(cdPos + 28, true);
            const extraLen = dv.getUint16(cdPos + 30, true);
            const cmtLen = dv.getUint16(cdPos + 32, true);
            const localOff = dv.getUint32(cdPos + 42, true);
            const fname = new TextDecoder().decode(u8.subarray(cdPos + 46, cdPos + 46 + nameLen));
            cdPos += 46 + nameLen + extraLen + cmtLen;
            if (!/\.(png|jpe?g|webp)$/i.test(fname) && cdCount > 1) continue;
            const lNameLen = dv.getUint16(localOff + 26, true);
            const lExtraLen = dv.getUint16(localOff + 28, true);
            const start = localOff + 30 + lNameLen + lExtraLen;
            const slice = u8.subarray(start, start + compSize);
            const raw = method === 0 ? slice : await inflateRawBytes(slice);
            return new Blob([raw], { type: mimeOfName(fname) });
        }
        throw new Error('NAI 응답 압축 안에 이미지가 없어요.');
    }

    async function image(arrayBuffer) {
        const b = new Uint8Array(arrayBuffer);
        const type = sniff(b);
        if (MIME[type]) return new Blob([b], { type: MIME[type] });
        if (type === 'zip') {
            if (typeof fflate !== 'undefined' || window.fflate) {
                const unzip = (typeof fflate !== 'undefined' ? fflate : window.fflate).unzipSync;
                const files = unzip(b);
                const hit = Object.keys(files).find(n => /\.(png|jpe?g|webp)$/i.test(n));
                if (!hit) throw new Error(serverText(Object.values(files)[0] || new Uint8Array()) || 'NAI 응답 압축 안에 이미지가 없어요.');
                return new Blob([files[hit]], { type: mimeOfName(hit) });
            }
            return await extractZipImage(arrayBuffer);
        }
        if (type === 'unknown') {
            const png = lastPng(b);
            if (png) return new Blob([png], { type: MIME.png });
            const jpg = firstJpeg(b);
            if (jpg) return new Blob([jpg], { type: MIME.jpeg });
        }
        throw new Error(serverText(b) || 'NAI 응답에서 이미지를 찾지 못했어요.');
    }

    // 서버가 400으로 거절할 값은 보내기 전에 잡는다
    function check(body) {
        const p = body.parameters;
        const bad = [];
        if (!Number.isInteger(p.steps) || p.steps < 1 || p.steps > 50) bad.push(`스텝 ${p.steps} (1~50)`);
        if (!Number.isFinite(p.scale) || p.scale < 0 || p.scale > 10) bad.push(`Guidance ${p.scale} (0~10)`);
        if (!Number.isFinite(p.cfg_rescale) || p.cfg_rescale < 0 || p.cfg_rescale > 1) bad.push(`Rescale ${p.cfg_rescale} (0~1)`);
        if (p.width % 64 || p.height % 64) bad.push(`크기 ${p.width}×${p.height}`);
        if (!String(body.input || '').trim()) bad.push('베이스 프롬프트가 비어 있음');
        if (bad.length) throw Object.assign(new Error(`생성 옵션 값이 잘못됐어요: ${bad.join(', ')}. 설정 → 생성 옵션에서 고쳐 주세요.`), { pane: 'gen' });
    }

    const SAMPLER_LABELS = Object.freeze({
        k_euler_ancestral: 'Euler Ancestral',
        k_euler: 'Euler',
        k_dpmpp_2s_ancestral: 'DPM++ 2S Ancestral',
        k_dpmpp_2m_sde: 'DPM++ 2M SDE',
        k_dpmpp_2m: 'DPM++ 2M',
        k_dpmpp_sde: 'DPM++ SDE'
    });

    const NOISE_LABELS = Object.freeze({
        karras: 'Karras',
        exponential: 'Exponential',
        polyexponential: 'Polyexponential'
    });

    function samplerLabel(id, short = false) {
        const full = SAMPLER_LABELS[id] || String(id || '');
        return short ? full.replace('Ancestral', 'A') : full;
    }

    /** 그림 한 장 또는 현재 설정의 NAI 파라미터 한 줄 요약 */
    function formatGen(gen, modelId, { includeModel = true, includeSize = true, short = false } = {}) {
        const g = { ...GEN_DEFAULTS, ...(gen || {}) };
        const m = Models.get(modelId);
        const v5 = m.family === 'v5';
        const size = SIZES[g.size] || SIZES.portrait;
        const cfg = v5 ? g.scaleV5 : g.scaleV45;
        const rescale = v5 ? g.rescaleV5 : g.rescaleV45;
        const uc = ucPick(m.id, g.ucPreset);
        const parts = [];
        if (includeModel) parts.push(`NAI ${m.label}`);
        if (includeSize) parts.push(`${size.w}×${size.h}`);
        parts.push(`${g.steps}스텝`);
        parts.push(`CFG ${cfg}`);
        if (Number(rescale)) parts.push(`Rescale ${rescale}`);
        parts.push(short ? samplerLabel(g.sampler, true) : `${samplerLabel(g.sampler, false)} (${NOISE_LABELS[g.noise] || g.noise})`);
        if (!short) {
            const q = v5 ? ({ none: 'Q:없음', light: 'Q:Light', standard: 'Q:Standard' }[g.qualityV5] || 'Q:Standard') : (g.qualityV45 !== false ? 'Q:ON' : 'Q:OFF');
            parts.push(`${q} · ${UC_NAMES[uc]} UC`);
        }
        return parts.join(' · ');
    }

    function summary(body, assembled) {
        const p = body.parameters;
        const cap = p.v4_prompt.caption;
        const b = assembled.budget;
        const refCnt = p.director_reference_images?.length || 0;
        const refLines = refCnt
            ? p.director_reference_descriptions.map((d, i) => `[ref ${i}] mode=${d?.caption?.base_caption} · strength=${p.director_reference_strength_values?.[i]} · secondary=${p.director_reference_secondary_strength_values?.[i]}`)
            : [];
        return [
            `model: ${body.model} (params_version ${p.params_version})`,
            `size: ${p.width}x${p.height} · steps ${p.steps} · scale ${p.scale} · rescale ${p.cfg_rescale} · ${p.sampler}/${p.noise_schedule}`,
            `uc preset: ${p.ucPresetId ?? p.ucPreset} · coords: ${p.v4_prompt.use_coords} · characters: ${cap.char_captions.length} · references: ${refCnt}`,
            `tokens(추정): 긍정 ${b.used}/${b.limit} (base ${b.base}${b.quality ? ` + quality ${b.quality}` : ''} + chars ${b.chars}) · 네거티브 ${b.neg?.used ?? 0}/${b.limit}`,
            '',
            `[base_caption] ${cap.base_caption}`,
            ...cap.char_captions.map((c, i) => `[char ${i}] (${c.centers[0].x},${c.centers[0].y}) ${c.char_caption}`),
            ...refLines,
            `[negative] ${p.negative_prompt}`
        ].join('\n');
    }

    async function subscription(apiKey) {
        if (!apiKey) return null;
        let data = null;
        let sub = null;
        try {
            data = await Http.send({
                url: 'https://api.novelai.net/user/data',
                headers: { Authorization: `Bearer ${apiKey}` },
                timeout: 20000
            });
            sub = data?.subscription || data;
        } catch (_) {
            sub = await Http.send({
                url: 'https://image.novelai.net/user/subscription',
                headers: { Authorization: `Bearer ${apiKey}` },
                timeout: 20000
            });
        }
        const tierNum = sub?.tier;
        const tierName = ['Paper', 'Tablet', 'Scroll', 'Opus'][tierNum] || `Tier ${tierNum ?? '?'}`;
        const left = sub?.trainingStepsLeft || {};
        const fixed = Number(left.fixedTrainingStepsLeft || 0);
        const purchased = Number(left.purchasedTrainingSteps || 0);
        const v5Info = data?.v5 || sub?.v5 || data?.imageGenerationLimits?.v5 || sub?.imageGenerationLimits?.v5 || null;
        const freeHigh = v5Info && v5Info.freeHigh != null ? Number(v5Info.freeHigh) : null;
        return {
            tier: tierNum,
            tierName,
            active: sub?.active !== false,
            anlas: fixed + purchased,
            fixedAnlas: fixed,
            purchasedAnlas: purchased,
            v5Info,
            freeHigh
        };
    }

    async function draw({ assembled, gen, apiKey, seed, signal, refs }) {
        if (!apiKey) throw Object.assign(new Error('NovelAI 키가 없어요. 설정 → 연결에서 넣어 주세요.'), { code: 'NO_KEY', pane: 'api' });
        const pNow = Prefs.get();
        if (Number(gen?.steps) > 28 && !pNow.gen?.allowPaidSteps) {
            throw Object.assign(
                new Error('재화 보호: 현재 Steps가 28을 초과해 유료 Anlas가 차감될 수 있어 중단했어요. 28 이하로 낮추거나 설정 → 생성 옵션에서 [28스텝 초과 유료 생성 허용]을 켜 주세요.'),
                { pane: 'gen' }
            );
        }
        const v5 = assembled.family === 'v5';
        // [절대 규칙] NAI V5 호출 전 실시간 v5.freeHigh 배터리 확인 — freeHigh <= 3이면 유료 안라스(29+5=34) 차감 방지를 위해 즉시 차단!
        if (v5) {
            const subNow = await subscription(apiKey);
            if (subNow) {
                if (subNow.freeHigh !== null && subNow.freeHigh <= 3) {
                    throw new Error(`[V5 배터리 보호 중단] 현재 V5 무료 배터리가 ${subNow.freeHigh} (기준: 3 이하 차단)입니다. 본 생성에 유료 안라스(장당 29+5 Anlas)가 소모되지 않도록 호출을 즉시 중단했습니다. 배터리 충전 후 다시 시도하거나 V4.5 모델을 사용해 주세요.`);
                }
                if (subNow.freeHigh === null && (subNow.tier ?? 0) < 3) {
                    throw new Error('[V5 안라스 보호 중단] V5 무료 배터리(v5.freeHigh)를 확인할 수 없고 Opus 등급이 아니어서 유료 안라스 보호를 위해 V5 호출을 중단했습니다. V4.5 모델을 사용해 주세요.');
                }
            }
        }
        const useSeed = seed === '' || seed == null || !Number.isFinite(Number(seed)) ? randomSeed() : Number(seed);
        const rawRefs = refs ?? assembled.refs ?? [];
        const hydrated = (rawRefs.length && typeof Refs !== 'undefined') ? await Refs.hydrateForNai(rawRefs, v5) : [];
        const body = payload(assembled, gen, useSeed, hydrated);
        check(body);
        let data = body;
        if (v5) {
            data = new FormData();
            // NovelAI 웹판과 동일하게 레퍼런스 이미지 파트를 먼저 넣고 request JSON을 마지막에 넣는다
            hydrated.forEach((r, i) => {
                if (r.pngBlob) data.append(`director_reference_image_${i}`, r.pngBlob, 'blob');
            });
            data.append('request', new Blob([JSON.stringify(body)], { type: 'application/json' }), 'blob');
        }
        const headers = { Authorization: `Bearer ${apiKey}` };
        if (!v5) headers['Content-Type'] = 'application/json';
        const buffer = await Http.send({
            method: 'POST',
            url: 'https://image.novelai.net/ai/generate-image',
            headers, data, raw: v5, responseType: 'arraybuffer', timeout: 180000, signal,
            onFail: err => { err.diag = summary(body, assembled); }
        });
        return { blob: await image(buffer), seed: useSeed, payload: body, refCount: hydrated.length };
    }

    return { SIZES, GEN_DEFAULTS, UC_NAMES, V5_QUALITY, SAMPLER_LABELS, NOISE_LABELS, samplerLabel, formatGen, ucTable, ucPick, negative, applyReferences, payload, image, subscription, draw, randomSeed };
})();


const VERSION = '3.5.0-dearest';
const APP_ICON = './icons/theme/kuromi_01.png';
const SHELL_CSS = "/* 크랙 페인터 · 창과 컨트롤 (Shadow DOM 안). macOS 느낌 · 색과 아이콘은 크랙 RP 도우미와 같은 기준. */\n:host { all: initial; }\n\n/* ── 색과 글꼴 ───────────────────────────────────────── */\n.shell {\n  --font: -apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Apple SD Gothic Neo\", \"Pretendard Variable\", Pretendard, \"Noto Sans KR\", system-ui, sans-serif;\n  --mono: ui-monospace, \"SF Mono\", Menlo, Consolas, monospace;\n  --accent: #007aff; --accent-text: #0066cc; --accent-soft: rgba(0, 122, 255, .1); --ring: rgba(0, 122, 255, .38);\n  --fill: #0064d2;\n  --text: #1d1d1f; --text2: #6e6e73; --text3: #a1a1a6;\n  --win: #fff; --pop: rgba(255, 255, 255, .98);\n  --bar: #f0f0f2; --side: #f0f0f2; --stage: #f0f0f2;\n  --card: #f5f5f7; --field: #fff; --btn: #fff; --btn-hover: #f4f4f6;\n  --line: rgba(0, 0, 0, .1); --line-strong: rgba(0, 0, 0, .14);\n  --track: rgba(0, 0, 0, .065); --hover: rgba(0, 0, 0, .04); --sel: rgba(0, 0, 0, .08);\n  --shadow: 0 0 0 .5px rgba(0, 0, 0, .18), 0 18px 50px rgba(0, 0, 0, .2);\n  --ctl: 0 .5px 1.5px rgba(0, 0, 0, .18), 0 0 0 .5px rgba(0, 0, 0, .08);\n  /* 상태 색은 뜻이 있을 때만: 글자용(ok·warn·danger)과 채움용(…-fill) */\n  --ok: #1a7f37; --warn: #a44a00; --danger: #d70015;\n  --ok-fill: #34c759; --warn-fill: #ff9500; --danger-fill: #ff3b30;\n  /* 칸 구분(토큰 게이지·점)은 파랑 농담과 회색만 쓴다 */\n  --b1: #0064d2; --b2: #2f84e6; --b3: #64a6f0; --b4: #9cc7f7; --g1: #8e8e93; --g2: #aeaeb2; --g3: #d1d1d6;\n  font: 13px/1.38 var(--font);\n  letter-spacing: -.003em;\n  color: var(--text);\n  word-break: keep-all; overflow-wrap: break-word;\n  -webkit-font-smoothing: antialiased;\n}\n.shell.dark {\n  --accent: #0a84ff; --accent-text: #4da3ff; --accent-soft: rgba(10, 132, 255, .16); --ring: rgba(10, 132, 255, .5);\n  --fill: #0071e3;\n  --text: #f2f2f2; --text2: #a1a1a6; --text3: #6e6e73;\n  --win: #1e1e1e; --pop: rgba(44, 44, 46, .98);\n  --bar: #262628; --side: #262628; --stage: #171718;\n  --card: #2a2a2c; --field: rgba(255, 255, 255, .07); --btn: rgba(255, 255, 255, .12); --btn-hover: rgba(255, 255, 255, .17);\n  --line: rgba(255, 255, 255, .09); --line-strong: rgba(255, 255, 255, .14);\n  --track: rgba(255, 255, 255, .08); --hover: rgba(255, 255, 255, .06); --sel: rgba(255, 255, 255, .12);\n  --shadow: 0 0 0 .5px rgba(255, 255, 255, .1), 0 0 0 1px rgba(0, 0, 0, .7), 0 18px 50px rgba(0, 0, 0, .55);\n  --ctl: 0 0 0 .5px rgba(255, 255, 255, .06), 0 1px 1px rgba(0, 0, 0, .3);\n  --ok: #30d158; --warn: #ff9f0a; --danger: #ff6961;\n  --ok-fill: #30d158; --warn-fill: #ff9f0a; --danger-fill: #ff453a;\n  --b1: #0a84ff; --b2: #4da3ff; --b3: #86c1ff; --b4: #bbdcff; --g1: #8e8e93; --g2: #636366; --g3: #48484a;\n}\n*, *::before, *::after { box-sizing: border-box; }\nbutton, input, textarea, select { font: inherit; color: inherit; letter-spacing: inherit; }\nsvg { display: block; flex-shrink: 0; overflow: visible; }\n.hide { display: none !important; }\n.dim { color: var(--text2); }\n.small { font-size: 11px; }\n.fill { flex: 1; }\n.line { display: flex; align-items: center; gap: 8px; }\n.scroll { overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent; }\n.scroll::-webkit-scrollbar { width: 10px; height: 10px; }\n.scroll::-webkit-scrollbar-thumb { border: 3px solid transparent; border-radius: 10px; background: var(--line-strong); background-clip: content-box; }\n@keyframes appear { from { opacity: 0; transform: scale(.97); } to { opacity: 1; transform: none; } }\n@keyframes fade-in { from { opacity: 0; } }\n\n/* ── 창 ─────────────────────────────────────────────── */\n.stage-layer { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; }\n.scrim { position: fixed; inset: 0; pointer-events: auto; background: rgba(0, 0, 0, .18); animation: fade-in .18s ease; }\n.shell.dark .scrim { background: rgba(0, 0, 0, .35); }\n.window {\n  position: fixed; display: flex; flex-direction: column; min-width: 320px; min-height: 240px;\n  max-width: calc(100vw - 16px); max-height: calc(100vh - 16px);\n  pointer-events: auto; overflow: hidden; border-radius: 12px;\n  background: var(--win); box-shadow: var(--shadow);\n  animation: appear .22s cubic-bezier(.2, .9, .3, 1.1);\n}\n.window.is-resizing { user-select: none; animation: none; }\n.window.is-zoomed { inset: 12px !important; width: auto !important; height: auto !important; max-width: none; max-height: none; }\n.window.is-zoomed .win-edge { display: none; }\n.window-body { flex: 1; min-height: 0; }\n\n/* 8방향 창 크기 조절 핸들 */\n.win-edge { position: absolute; z-index: 20; touch-action: none; }\n.win-edge.is-n { top: 0; left: 12px; right: 12px; height: 6px; cursor: ns-resize; }\n.win-edge.is-s { bottom: 0; left: 12px; right: 12px; height: 6px; cursor: ns-resize; }\n.win-edge.is-e { right: 0; top: 12px; bottom: 12px; width: 6px; cursor: ew-resize; }\n.win-edge.is-w { left: 0; top: 12px; bottom: 12px; width: 6px; cursor: ew-resize; }\n.win-edge.is-ne { top: 0; right: 0; width: 14px; height: 14px; cursor: nesw-resize; z-index: 21; }\n.win-edge.is-nw { top: 0; left: 0; width: 14px; height: 14px; cursor: nwse-resize; z-index: 21; }\n.win-edge.is-sw { bottom: 0; left: 0; width: 14px; height: 14px; cursor: nesw-resize; z-index: 21; }\n.win-edge.is-se { bottom: 0; right: 0; width: 16px; height: 16px; cursor: nwse-resize; z-index: 21; }\n.win-edge.is-se::after {\n  content: ''; position: absolute; right: 3px; bottom: 3px; width: 7px; height: 7px;\n  border-right: 1.5px solid var(--text3); border-bottom: 1.5px solid var(--text3);\n  border-bottom-right-radius: 3px; opacity: .45; pointer-events: none; transition: opacity .15s;\n}\n.window:hover .win-edge.is-se::after { opacity: .8; }\n\n.chrome {\n  flex: none; height: 52px; display: flex; align-items: center; gap: 10px;\n  padding: 0 14px 0 16px; background: var(--bar); border-bottom: .5px solid var(--line);\n  user-select: none; cursor: default; touch-action: none;\n}\n.chrome-l, .chrome-r { flex: none; display: flex; align-items: center; gap: 6px; min-width: 0; }\n.chrome-r { justify-content: flex-end; }\n.chrome-r .dropdown { max-width: 150px; }\n.chrome-c { flex: 1 1 80px; min-width: 60px; text-align: center; }\n.chrome-c b, .chrome-c small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.chrome-c b { font-size: 13px; font-weight: 700; }\n.chrome-c small { margin-top: 1px; font-size: 11px; color: var(--text2); }\n.traffic { display: flex; gap: 8px; margin-right: 6px; }\n.traffic i { width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 .5px rgba(0, 0, 0, .2); cursor: pointer; }\n.traffic .t-close { background: #ff5f57; }\n.traffic .t-min { background: #febc2e; cursor: default; }\n.traffic .t-zoom { background: #28c840; }\n.traffic .t-close:hover, .traffic .t-zoom:hover { filter: brightness(.88); }\n\n/* ── 버튼 ─────────────────────────────────────────── */\n.button {\n  flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; gap: 5px;\n  height: 26px; padding: 0 10px; border: 0; border-radius: 6px;\n  background: var(--btn); box-shadow: var(--ctl);\n  font-size: 12.5px; font-weight: 500; white-space: nowrap; cursor: pointer;\n}\na.button { color: inherit; text-decoration: none; }\n.button:hover { background: var(--btn-hover); }\n.button:active { filter: brightness(.94); }\n.button:disabled { opacity: .45; pointer-events: none; }\n.button svg { width: 14px; height: 14px; }\n.button.is-primary {\n  color: #fff; background: var(--fill); font-weight: 600;\n  box-shadow: 0 .5px 1px rgba(0, 0, 0, .2);\n}\n.button.is-primary:hover { background: var(--fill); filter: brightness(1.08); }\n.button.is-danger { color: var(--danger); }\n.button.is-ghost { background: transparent; box-shadow: none; }\n.button.is-ghost:hover { background: var(--hover); }\n.button.is-mini { height: 22px; padding: 0 7px; font-size: 11.5px; gap: 4px; }\n.button.is-mini svg { width: 12px; height: 12px; }\n.button.is-large { height: 28px; padding: 0 14px; border-radius: 7px; }\n.button.is-armed, .iconbutton.is-armed { width: auto; gap: 4px; padding: 0 8px; background: var(--danger-fill) !important; color: #fff !important; font-size: 12px; font-weight: 600; }\n.iconbutton.is-armed svg { width: 13px; height: 13px; }\n.iconbutton {\n  flex-shrink: 0; display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 6px;\n  background: transparent; color: var(--text2); cursor: pointer;\n}\n.iconbutton:hover { background: var(--hover); color: var(--text); }\n.iconbutton svg { width: 16px; height: 16px; }\n.iconbutton.is-small { width: 22px; height: 22px; }\n.iconbutton.is-small svg { width: 13px; height: 13px; }\n.keys { margin-left: 2px; font-size: 11px; opacity: .75; }\n\n/* ── 입력 ─────────────────────────────────────────── */\n.input, .textarea, .dropdown {\n  width: 100%; min-height: 24px; padding: 4px 8px; border: 0; outline: 0; border-radius: 6px;\n  background: var(--field); box-shadow: var(--ctl); transition: box-shadow .12s;\n}\n.input:focus, .textarea:focus, .dropdown:focus { box-shadow: 0 0 0 .5px var(--accent), 0 0 0 3.5px var(--ring); }\n.input::placeholder, .textarea::placeholder { color: var(--text3); }\n.textarea { display: block; min-height: 54px; padding: 7px 10px; resize: vertical; font: 12.5px/1.5 var(--font); }\n.textarea.is-short { min-height: 38px; }\n.is-mono.textarea, .is-mono.input { font-family: var(--mono); font-size: 12px; }\n.input.is-num { width: 72px; text-align: right; font-variant-numeric: tabular-nums; }\n.dropdown {\n  height: 26px; min-height: 0; padding-right: 26px; appearance: none; -webkit-appearance: none; cursor: pointer;\n  background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='12' viewBox='0 0 8 12'%3E%3Cpath d='M1 4.5 4 1.5l3 3M1 7.5l3 3 3-3' fill='none' stroke='%23888' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\");\n  background-repeat: no-repeat; background-position: right 8px center;\n}\n.shell.dark .dropdown option { background: #2c2c30; }\n\n.segmented { flex: none; display: inline-flex; gap: 2px; padding: 2px; border-radius: 7px; background: var(--track); }\n.segmented button {\n  height: 20px; padding: 0 10px; border: 0; border-radius: 5px; background: transparent;\n  font-size: 12px; font-weight: 500; white-space: nowrap; color: var(--text); cursor: pointer;\n}\n.segmented button { color: var(--text2); }\n.segmented button.is-on { background: var(--btn); box-shadow: var(--ctl); color: var(--text); font-weight: 600; }\n.shell.dark .segmented button.is-on { background: #636366; color: #fff; }\n.segmented.is-small button { height: 18px; padding: 0 7px; font-size: 11px; }\n\n.toggle { position: relative; flex: none; width: 32px; height: 19px; }\n.toggle input { position: absolute; inset: 0; z-index: 1; margin: 0; opacity: 0; cursor: pointer; }\n.toggle span { position: absolute; inset: 0; border-radius: 99px; background: var(--track); box-shadow: inset 0 0 0 .5px var(--line); transition: background .2s; }\n.toggle span::after {\n  content: ''; position: absolute; top: 2px; left: 2px; width: 15px; height: 15px; border-radius: 50%;\n  background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .3); transition: transform .2s cubic-bezier(.3, .7, .4, 1.2);\n}\n.toggle input:checked + span { background: var(--accent); }\n.toggle input:checked + span::after { transform: translateX(13px); }\n\n.tag { display: inline-flex; align-items: center; height: 17px; padding: 0 6px; border-radius: 5px; font-size: 10.5px; font-weight: 600; white-space: nowrap; background: var(--track); color: var(--text2); font-variant-numeric: tabular-nums; }\n.tag.is-blue { background: var(--accent-soft); color: var(--accent-text); }\n.tag.is-warn { background: color-mix(in srgb, var(--warn-fill) 16%, transparent); color: var(--warn); }\n.tag.is-danger { background: color-mix(in srgb, var(--danger-fill) 16%, transparent); color: var(--danger); }\n\n.anlas-pill {\n  display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border: 0; border-radius: 6px;\n  background: var(--btn); box-shadow: var(--ctl); font-size: 11.5px; font-weight: 600;\n  font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--text); cursor: pointer;\n}\n.anlas-pill:hover { background: var(--btn-hover); }\n.anlas-pill .anlas-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ok-fill); }\n.anlas-pill.is-warn .anlas-dot { background: var(--warn-fill); }\n.anlas-pill.is-warn { color: var(--warn); }\n.anlas-pill .anlas-delta { font-size: 10.5px; font-weight: 600; color: var(--text2); }\n\n/* ── 목록 카드 (시스템 설정처럼) ─────────────────────── */\n.caption { display: flex; align-items: center; gap: 6px; min-height: 22px; margin: 22px 2px 8px; font-size: 13px; font-weight: 700; color: var(--text); }\n.caption .dim { font-size: 11.5px; font-weight: 400; }\n.caption:first-child { margin-top: 0; }\n.caption .fill + * { font-weight: 500; }\n.card { border-radius: 10px; background: var(--card); }\n.card > .cell { position: relative; display: flex; align-items: center; gap: 8px; min-height: 38px; padding: 9px 12px; }\n.card > .cell + .cell::before { content: ''; position: absolute; top: 0; left: 12px; right: 0; border-top: .5px solid var(--line); }\n.card > .block + .cell, .card > .cell + .block { border-top: .5px solid var(--line); }\n.card > .cell.is-foot { min-height: 34px; padding: 6px 12px; }\n.card > .cell.is-col { flex-direction: column; align-items: stretch; gap: 7px; padding: 10px 12px; }\n.card > .cell > .button, .card > .cell > .iconbutton { flex: none; }\n.cell-label { flex: 1; min-width: 0; }\n.cell-label b { display: block; font-weight: 500; }\n.cell-label small { display: block; margin-top: 1px; font-size: 11.5px; color: var(--text2); }\n.aside { margin: 6px 4px 0; font-size: 11.5px; line-height: 1.45; color: var(--text2); }\n.aside code { padding: 0 4px; border-radius: 4px; background: var(--track); font: 11px var(--mono); }\n\n/* ── 스튜디오 ─────────────────────────────────────── */\n.studio { width: min(1220px, calc(100vw - 32px)); height: min(840px, calc(100vh - 32px)); --panel-w: 484px; }\n.studio .window-body { display: grid; grid-template-columns: minmax(240px, 1fr) 5px minmax(360px, var(--panel-w, 484px)); }\n.stage { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--stage); }\n.splitter {\n  position: relative; z-index: 6; cursor: col-resize; touch-action: none; user-select: none;\n  background: linear-gradient(90deg, var(--stage) 0 2px, var(--line) 2px 3px, var(--win) 3px 5px);\n}\n.splitter::after {\n  content: ''; position: absolute; top: 50%; left: 1px; transform: translateY(-50%);\n  width: 3px; height: 32px; border-radius: 99px; background: var(--text3); opacity: 0; transition: opacity .15s, background .15s;\n}\n.splitter:hover, .splitter.is-dragging {\n  background: linear-gradient(90deg, transparent 0 1px, var(--accent) 1px 4px, transparent 4px 5px);\n}\n.splitter:hover::after, .splitter.is-dragging::after { opacity: .9; background: var(--accent); }\n.canvas { position: relative; flex: 1 1 0; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 20px; overflow: hidden; }\n.canvas img { display: block; max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 6px; box-shadow: 0 8px 24px rgba(0, 0, 0, .16), 0 0 0 .5px var(--line); cursor: zoom-in; }\n.empty-state { display: flex; flex-direction: column; align-items: center; gap: 10px; max-width: 320px; text-align: center; color: var(--text3); }\n.empty-state svg { width: 44px; height: 44px; opacity: .6; }\n.empty-state b { font-size: 14px; font-weight: 600; color: var(--text2); }\n.busy {\n  position: absolute; inset: 0; display: grid; place-items: center;\n  background: color-mix(in srgb, var(--stage) 55%, transparent);\n  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);\n}\n.busy-card { display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 220px; padding: 18px 22px; border-radius: 12px; background: var(--win); box-shadow: var(--shadow); }\n.spinner { position: relative; width: 22px; height: 22px; }\n.spinner i { position: absolute; left: 10px; top: 1px; width: 2.2px; height: 6px; border-radius: 2px; background: var(--text2); transform-origin: 1.1px 10px; animation: tick 1s linear infinite; }\n@keyframes tick { from { opacity: 1; } to { opacity: .15; } }\n.strip { flex: none; display: flex; align-items: center; gap: 8px; padding: 10px 14px; overflow-x: auto; background: var(--win); border-top: .5px solid var(--line); }\n.stage-meta {\n  flex: none; display: flex; align-items: center; gap: 8px; padding: 6px 14px;\n  font-size: 11.5px; color: var(--text2); font-variant-numeric: tabular-nums;\n  background: color-mix(in srgb, var(--win) 78%, var(--stage)); border-top: .5px solid var(--line);\n}\n.stage-meta .meta-spec { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.stage-meta .meta-seed { font-family: var(--mono); font-size: 11px; color: var(--text); }\n.thumb { position: relative; flex: none; width: 46px; height: 46px; padding: 0; border: 0; border-radius: 7px; overflow: hidden; background: var(--track); box-shadow: 0 0 0 .5px var(--line); cursor: default; }\n.thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }\n.thumb.is-on { box-shadow: 0 0 0 2px var(--accent); }\n.pin { position: absolute; display: grid; place-items: center; border-radius: 50%; background: var(--accent); color: #fff; }\n.thumb .pin { right: 2px; bottom: 2px; width: 12px; height: 12px; }\n.thumb .pin svg { width: 8px; height: 8px; }\n.strip-tools { display: flex; gap: 2px; margin-left: auto; }\n\n.panel { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--win); }\n.nai-bar {\n  flex: none; display: flex; flex-direction: column; gap: 6px; padding: 8px 14px 9px;\n  background: var(--bar); border-bottom: .5px solid var(--line);\n}\n.nai-row { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 6px; }\n.nai-row.is-sub { align-items: center; }\n.nai-field { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n.nai-field.is-grow { flex: 1 1 110px; }\n.nai-field > span { font-size: 10px; font-weight: 650; color: var(--text2); letter-spacing: .01em; white-space: nowrap; }\n.nai-field .input.is-num { width: 58px; height: 24px; min-height: 0; padding: 2px 6px; font-size: 12px; }\n.nai-field .input.is-warn { box-shadow: 0 0 0 1px var(--warn-fill); color: var(--warn); font-weight: 600; }\n.dropdown.is-compact { height: 24px; padding: 2px 22px 2px 7px; font-size: 11.5px; background-position: right 6px center; }\n.chip-toggle {\n  flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px;\n  height: 24px; padding: 0 8px; border: 0; border-radius: 6px;\n  background: var(--field); box-shadow: var(--ctl); font-size: 11px; font-weight: 600;\n  color: var(--text2); white-space: nowrap; cursor: pointer;\n}\n.chip-toggle.is-on { background: var(--accent-soft); color: var(--accent-text); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 35%, transparent); }\n.nai-dirty { display: flex; align-items: center; gap: 6px; padding-top: 2px; font-size: 11px; }\n\n.panel-scroll { flex: 1; min-width: 0; padding: 12px 16px 22px; }\n.panel-foot { flex: none; display: flex; flex-direction: column; gap: 7px; padding: 9px 14px 10px; background: var(--win); border-top: .5px solid var(--line); }\n.panel-foot > .line { flex-wrap: wrap; gap: 6px; }\n.panel-foot .segmented button { padding: 0 8px; }\n\n.style-preview {\n  padding: 5px 8px; border-radius: 6px; background: var(--field); box-shadow: var(--ctl);\n  overflow: hidden; white-space: nowrap; text-overflow: ellipsis;\n  font-size: 11.5px; color: var(--text2); cursor: pointer;\n}\n.style-preview:hover { color: var(--text); }\n\n.seed-box { flex: 1 1 88px; min-width: 82px; max-width: 136px; display: inline-flex; align-items: center; gap: 3px; }\n.seed-box .input.is-num { flex: 1; width: 100%; min-width: 0; padding: 4px 6px; text-align: left; }\n.seed-lock.is-on { background: var(--accent-soft); color: var(--accent-text); }\n.size-dim { font-size: 11px; color: var(--text2); font-variant-numeric: tabular-nums; white-space: nowrap; }\n.foot-go { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; }\n\n/* ── 레퍼런스 (Precise Reference) ─────────────────── */\n.ref-drop {\n  display: flex; flex-direction: column; gap: 8px; padding: 10px 12px;\n  border-radius: 10px; transition: box-shadow .15s, background .15s;\n}\n.ref-drop.is-dragover {\n  background: var(--accent-soft);\n  box-shadow: inset 0 0 0 1.5px var(--accent);\n}\n.ref-empty {\n  display: flex; align-items: center; gap: 10px; padding: 8px 10px;\n  border: 1px dashed var(--line-strong); border-radius: 8px;\n  font-size: 11.5px; color: var(--text2); cursor: pointer;\n}\n.ref-empty:hover { border-color: var(--accent); color: var(--text); background: var(--hover); }\n.ref-empty svg { width: 18px; height: 18px; color: var(--accent); }\n.ref-list { display: flex; flex-direction: column; gap: 7px; }\n.ref-item {\n  display: flex; align-items: flex-start; gap: 9px; padding: 8px 9px;\n  border-radius: 8px; background: var(--field); box-shadow: var(--ctl);\n}\n.ref-item.is-off { opacity: .52; }\n.ref-thumb {\n  position: relative; flex: none; width: 52px; height: 52px; border-radius: 6px;\n  overflow: hidden; background: #111; box-shadow: 0 0 0 .5px var(--line); cursor: zoom-in;\n}\n.ref-thumb img { display: block; width: 100%; height: 100%; object-fit: contain; }\n.ref-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }\n.ref-top { display: flex; align-items: center; gap: 5px; min-width: 0; }\n.ref-name { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; font-weight: 600; }\n.ref-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; }\n.ref-controls .dropdown.is-compact { width: auto; max-width: 132px; }\n.ref-slider { flex: 1 1 104px; display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--text2); font-variant-numeric: tabular-nums; }\n.ref-slider span { flex: none; font-weight: 600; }\n.ref-slider input[type=\"range\"] { flex: 1; min-width: 48px; height: 16px; margin: 0; accent-color: var(--accent); cursor: pointer; }\n.ref-slider b { flex: none; width: 28px; text-align: right; font-family: var(--mono); font-size: 11px; font-weight: 600; color: var(--text); }\n\n.block { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px 12px; }\n.block + .block { border-top: .5px solid var(--line); }\n.block-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-height: 24px; }\n.block-name { font-size: 13px; font-weight: 600; }\n.swatch { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }\n.block-head .tokens { margin-left: auto; font-variant-numeric: tabular-nums; }\n.sublabel { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; color: var(--text2); }\n.sublabel .dim { font-weight: 400; }\n.subrow { display: flex; align-items: center; gap: 6px; min-height: 22px; margin-top: 2px; }\n.gen-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }\n.gen-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 11px; font-weight: 600; color: var(--text2); }\n.gen-grid .input { width: 100%; }\n.block.is-off > :not(.block-head) { display: none; }\n.block.is-off .block-name { color: var(--text3); }\n.layer-hint { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; letter-spacing: .02em; color: var(--text2); }\n.layer-hint svg { width: 11px; height: 11px; }\n\n.hints { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }\n.hints.is-pinned { margin-top: 0; max-height: 86px; overflow-y: auto; }\n.hints.is-pinned .hint { padding: 6px 9px; font-size: 11.5px; }\n.hints:empty { display: none; }\n.hint { display: flex; align-items: flex-start; gap: 8px; padding: 8px 10px; border-radius: 8px; font-size: 12px; background: var(--card); }\n.hint svg { flex: none; width: 14px; height: 14px; margin-top: 1px; color: var(--accent); }\n.hint.is-warn { background: color-mix(in srgb, var(--warn-fill) 12%, var(--card)); }\n.hint.is-warn svg { color: var(--warn); }\n.hint.is-error { background: color-mix(in srgb, var(--danger-fill) 12%, var(--card)); }\n.hint.is-error svg { color: var(--danger); }\n.hint code { font: 11px var(--mono); }\n\ndetails > summary { list-style: none; cursor: pointer; }\ndetails > summary::-webkit-details-marker { display: none; }\ndetails > summary svg { width: 10px; height: 10px; transition: transform .15s; }\ndetails[open] > summary svg { transform: rotate(90deg); }\ndetails.more { margin-top: 18px; }\ndetails.more > summary { margin: 0 4px 6px; }\ndetails.payload { margin-top: 14px; }\ndetails.payload > summary { display: flex; align-items: center; gap: 4px; padding: 5px 4px; font-size: 11px; font-weight: 600; color: var(--text2); }\ndetails.payload pre {\n  max-height: 320px; overflow: auto; margin: 4px 0 0; padding: 10px 12px; border-radius: 8px;\n  white-space: pre-wrap; word-break: break-word; font: 11px/1.5 var(--mono);\n  background: var(--card);\n}\ndetails.payload pre .key { color: var(--accent-text); font-weight: 600; }\n\n.gauge { display: flex; flex-direction: column; gap: 4px; }\n.gauge-bar { display: flex; height: 6px; overflow: hidden; border-radius: 99px; background: var(--track); }\n.gauge-bar.is-neg { height: 4px; }\n.gauge-bar i { display: block; height: 100%; background: var(--c); }\n.gauge-bar i + i { box-shadow: -1px 0 0 var(--win); }\n.gauge-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 9px; font-size: 11px; color: var(--text2); font-variant-numeric: tabular-nums; }\n.gauge-legend span.part { display: inline-flex; align-items: center; gap: 4px; }\n.gauge-legend span.part::before { content: ''; width: 7px; height: 7px; border-radius: 2px; background: var(--c); }\n.gauge-legend .gauge-total { margin-left: auto; font-weight: 650; color: var(--text); }\n.gauge-total.is-near { color: var(--warn); }\n.gauge-total.is-over { color: var(--danger); }\n.gauge-neg-row { display: flex; align-items: center; gap: 8px; padding-top: 2px; }\n.gauge-neg-row .gauge-bar { flex: 1; min-width: 60px; }\n.gauge-neg-row .gauge-bar i { background: var(--g1); }\n.gauge-neg-row.is-near .gauge-bar i { background: var(--warn-fill); }\n.gauge-neg-row.is-over .gauge-bar i { background: var(--danger-fill); }\n.k-style { --c: var(--b1); } .k-scene { --c: var(--b2); } .k-quality { --c: var(--g2); }\n.k-0 { --c: var(--b3); } .k-1 { --c: var(--b4); } .k-2 { --c: var(--g1); } .k-3 { --c: var(--g2); } .k-4 { --c: var(--g3); } .k-5 { --c: var(--g1); }\n\n/* ── 팝오버 ──────────────────────────────────────── */\n.popover {\n  position: fixed; z-index: 5; min-width: 200px; max-width: 320px; max-height: 60vh; overflow: auto; padding: 5px;\n  pointer-events: auto; border-radius: 8px; background: var(--pop); box-shadow: var(--shadow);\n  -webkit-backdrop-filter: blur(30px) saturate(180%); backdrop-filter: blur(30px) saturate(180%);\n  animation: fade-in .1s;\n}\n.popover > button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 24px; padding: 4px 10px; border: 0; border-radius: 5px; background: transparent; font-size: 13px; text-align: left; cursor: default; }\n.popover > button small { display: block; font-size: 11px; color: var(--text2); }\n.popover > button:hover { background: var(--fill); color: #fff; }\n.popover > button:hover small { color: rgba(255, 255, 255, .8); }\n.popover hr { margin: 4px 8px; border: 0; border-top: .5px solid var(--line-strong); }\n.popover-head { padding: 4px 10px 2px; font-size: 11px; font-weight: 600; color: var(--text2); }\n.popover-ask { min-width: 300px; }\n.popover-ask .line { padding: 4px 6px 6px; }\n.popover-ask .input { flex: 1; min-width: 0; }\n.popover-ask .button { flex: none; padding: 0 12px; }\n\n/* ── 설정 ─────────────────────────────────────────── */\n.settings { width: min(920px, calc(100vw - 32px)); height: min(680px, calc(100vh - 32px)); }\n.settings .window-body { display: grid; grid-template-columns: 200px 1fr; }\n.settings-side { display: flex; flex-direction: column; min-height: 0; padding: 14px 8px 10px; background: var(--side); border-right: .5px solid var(--line); user-select: none; touch-action: none; }\n.settings-side .traffic { margin: 0; padding: 0 9px 16px; }\n.side-brand { display: flex; align-items: center; gap: 8px; padding: 0 9px 14px; }\n.side-brand img { display: block; width: 22px; height: 22px; }\n.side-brand b { font-size: 15px; font-weight: 750; letter-spacing: -.01em; }\n.settings-nav { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 1px; }\n.settings-nav button { flex: none; display: flex; align-items: center; gap: 8px; width: 100%; height: 28px; padding: 0 9px; border: 0; border-radius: 6px; background: transparent; font-size: 13px; text-align: left; white-space: nowrap; cursor: pointer; }\n.settings-nav button:hover { background: var(--hover); }\n.settings-nav button.is-on { background: var(--sel); font-weight: 600; }\n.settings-nav button svg { flex: none; width: 17px; height: 17px; color: var(--accent); }\n.side-ver { flex: none; padding: 8px 9px 0; font-size: 11px; line-height: 1.5; color: var(--text2); }\n.settings-main { display: flex; flex-direction: column; min-height: 0; }\n.settings-main .chrome { grid-template-columns: 1fr auto; padding: 0 22px; background: var(--win); }\n.settings-main .chrome-c { text-align: left; }\n.settings-main .chrome-c b { font-size: 15px; font-weight: 750; letter-spacing: -.01em; }\n.saved-pill { font-size: 11.5px; font-weight: 600; color: var(--ok); opacity: 0; transition: opacity .2s; }\n.saved-pill.is-on { opacity: 1; }\n.settings-pane { flex: 1; padding: 18px 22px 30px; }\n.ok-text { color: var(--ok); }\n.warn-text { color: var(--warn); }\n.bad-text { color: var(--danger); }\n.toolbar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 4px 0 12px; }\n.toolbar .input { flex: 1; min-width: 140px; height: 28px; }\n.paste-box { margin-bottom: 12px; }\n.paste-box .textarea { min-height: 110px; }\n.people { display: flex; flex-direction: column; }\n.person-row { position: relative; display: flex; align-items: center; gap: 8px; padding: 5px 12px 5px 6px; }\n.person-row + .person-row::before { content: ''; position: absolute; top: 0; left: 46px; right: 0; border-top: .5px solid var(--line); }\n.person-row:hover { background: var(--hover); }\n.person-row:first-child { border-radius: 10px 10px 0 0; }\n.person-row:last-child { border-radius: 0 0 10px 10px; }\n.person-open { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; padding: 5px 6px; border: 0; background: transparent; text-align: left; cursor: pointer; }\n.person-acts { display: flex; align-items: center; gap: 4px; flex: none; }\n.person-acts .toggle { margin-left: 8px; }\n.person-row .who { flex: 1; min-width: 0; }\n.person-row .who b { display: flex; align-items: center; gap: 6px; font-weight: 500; }\n.person-row .who small { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 11.5px; color: var(--text2); }\n.avatar { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--accent-soft); color: var(--accent-text); font-size: 12px; font-weight: 600; }\n.chev { flex: none; width: 8px; height: 13px; color: var(--text3); }\n\n/* ── 알림 ─────────────────────────────────────────── */\n/* 알림은 창보다 위에 뜬다 (창에 가려 안 보이던 문제) */\n.notices { position: fixed; top: 14px; right: 14px; z-index: 2147483001; display: flex; flex-direction: column; gap: 8px; width: min(356px, calc(100vw - 28px)); pointer-events: none; }\n.notice {\n  display: flex; align-items: flex-start; gap: 10px; padding: 11px 12px; border-radius: 12px; pointer-events: auto;\n  background: var(--pop); box-shadow: var(--shadow);\n  -webkit-backdrop-filter: blur(30px) saturate(180%); backdrop-filter: blur(30px) saturate(180%);\n  animation: slide-in .32s cubic-bezier(.2, .9, .3, 1.1);\n}\n.notice.is-leaving { animation: slide-out .2s ease forwards; }\n@keyframes slide-in { from { opacity: 0; transform: translateX(30px); } }\n@keyframes slide-out { to { opacity: 0; transform: translateX(30px); } }\n.notice-icon { flex: none; display: grid; place-items: center; width: 22px; height: 22px; margin-top: -1px; color: var(--accent); }\n.notice-icon svg { width: 19px; height: 19px; }\n.notice-icon.is-err { color: var(--danger); }\n.notice-icon.is-ok { color: var(--ok); }\n.notice-text { flex: 1; min-width: 0; }\n.notice-text b { display: block; font-size: 13px; font-weight: 600; }\n.notice-text p { margin: 1px 0 0; font-size: 12.5px; color: var(--text2); word-break: break-word; }\n.notice-acts { display: flex; gap: 6px; margin-top: 8px; }\n.notice-progress { height: 3px; margin-top: 8px; overflow: hidden; border-radius: 99px; background: var(--track); }\n.notice-progress i { display: block; width: 40%; height: 100%; border-radius: 99px; background: var(--accent); animation: sweep 1.2s ease-in-out infinite; }\n@keyframes sweep { from { transform: translateX(-100%); } to { transform: translateX(250%); } }\n.notice-x { margin: -4px -4px 0 0; opacity: 0; transition: opacity .15s; }\n.notice:hover .notice-x { opacity: 1; }\n\n.fullview { position: fixed; inset: 0; display: grid; place-items: center; pointer-events: auto; background: rgba(0, 0, 0, .82); cursor: zoom-out; animation: fade-in .15s; }\n.fullview img { max-width: 94vw; max-height: 94vh; border-radius: 6px; }\n\n/* ── 갤러리 ─────────────────────────────────────── */\n.gallery { width: min(1100px, calc(100vw - 32px)); height: min(780px, calc(100vh - 32px)); }\n.gallery .window-body { display: flex; flex-direction: column; }\n.wall { flex: 1; min-height: 0; padding: 6px 18px 24px; }\n.wall-day { position: sticky; top: 0; z-index: 1; padding: 14px 2px 8px; font-size: 13px; font-weight: 700; background: var(--win); }\n.wall-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 4px; }\n.tile { position: relative; aspect-ratio: 2 / 3; padding: 0; border: 0; border-radius: 4px; overflow: hidden; background: var(--track); cursor: default; }\n.tile img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .2s; }\n.tile:hover img { transform: scale(1.025); }\n.tile:focus-visible { outline: 3px solid var(--ring); }\n.tile .pin { right: 5px; bottom: 5px; width: 16px; height: 16px; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); }\n.tile .pin svg { width: 9px; height: 9px; }\n.wall-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 24px; text-align: center; color: var(--text3); }\n.wall-empty svg { width: 46px; height: 46px; opacity: .55; }\n.wall-empty b { font-size: 14px; color: var(--text2); }\n.look { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 340px; }\n.look-stage { position: relative; display: flex; align-items: center; justify-content: center; min-height: 0; padding: 16px 52px; overflow: hidden; background: var(--stage); border-right: .5px solid var(--line); }\n.look-stage img { display: block; max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 6px; box-shadow: 0 8px 30px rgba(0, 0, 0, .18); cursor: zoom-in; }\n.look-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 32px; height: 32px; border-radius: 50%; background: var(--win); box-shadow: var(--ctl); }\n.look-nav.is-prev { left: 12px; }\n.look-nav.is-next { right: 12px; }\n.look-nav:disabled { opacity: .3; }\n.look-side { min-height: 0; padding: 12px 16px 20px; }\n.look-prompt { margin: 0; padding: 10px 12px; border-radius: 10px; white-space: pre-wrap; word-break: break-word; font: 11.5px/1.55 var(--mono); background: var(--card); }\n\n/* ── 오류 자세히 ─────────────────────────────────── */\n.errors { width: min(720px, calc(100vw - 32px)); height: min(560px, calc(100vh - 32px)); }\n.errors .window-body { display: flex; flex-direction: column; }\n.errors pre { margin: 0; white-space: pre-wrap; word-break: break-word; font: 11.5px/1.55 var(--mono); }\n.errors .errors-text { flex: 1; min-height: 0; padding: 14px 16px; }\n.errors .errors-foot { padding: 10px 14px; background: var(--win); border-top: .5px solid var(--line); }\n\n/* ── 좁은 화면: 꽉 채운 시트 ──────────────────────── */\n@media (max-width: 760px) {\n  .window { inset: 0 !important; width: auto !important; height: auto !important; max-width: none; max-height: none; border-radius: 0; }\n  .win-edge, .splitter { display: none; }\n  .chrome { gap: 8px; padding: 0 10px; }\n  .chrome-c { text-align: left; }\n  .chrome-c small { display: none; }\n  .chrome-r .dropdown { max-width: 116px; }\n  .anlas-pill .anlas-tier, .size-dim { display: none; }\n  .nai-row { flex-wrap: wrap; }\n  .traffic { margin-right: 0; }\n  .studio .window-body { grid-template-columns: 1fr; grid-template-rows: minmax(220px, 42%) 1fr; }\n  .stage { border-right: 0; border-bottom: .5px solid var(--line-strong); }\n  .panel-scroll { padding: 12px 12px 20px; }\n  .block-head .dim.small, .keys { display: none; }\n  .settings .window-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }\n  .settings-side { flex-direction: row; align-items: center; gap: 10px; padding: 8px 10px; border-right: 0; border-bottom: .5px solid var(--line); }\n  .settings-side .traffic { padding: 0; }\n  .side-brand, .side-ver { display: none; }\n  .settings-nav { flex-direction: row; gap: 2px; overflow-x: auto; }\n  .settings-nav button { width: auto; }\n  .settings-main .chrome { padding: 0 14px; }\n  .settings-pane { padding: 12px 14px 24px; }\n  .look { grid-template-columns: 1fr; grid-template-rows: 55% 1fr; }\n  .look-stage { padding: 10px 44px; border-right: 0; border-bottom: .5px solid var(--line-strong); }\n  .wall { padding: 4px 8px 16px; }\n  .wall-grid { grid-template-columns: repeat(3, 1fr); gap: 2px; }\n}\n\n\n/* Dearest Chat Theme Harmony (Kuromi / MyMelody / Cinnamoroll / Keroppi + Light/Dark) */\n.shell[data-dc-theme=\"kuromi\"]:not(.dark) {\n  --accent: #7f5cc9; --accent-text: #6845b5; --accent-soft: rgba(127, 92, 201, .13); --ring: rgba(127, 92, 201, .32);\n  --fill: #7f5cc9; --win: #fcfaff; --pop: rgba(252, 250, 255, .98);\n  --bar: #f3ecff; --side: #f3ecff; --stage: #f0e8fd; --card: #f6f1fe;\n  --b1: #7f5cc9; --b2: #a57ee8; --b3: #d97cb8; --b4: #b9a4eb;\n}\n.shell[data-dc-theme=\"mymelody\"]:not(.dark) {\n  --accent: #cc5c8c; --accent-text: #b04473; --accent-soft: rgba(204, 92, 140, .13); --ring: rgba(204, 92, 140, .32);\n  --fill: #cc5c8c; --win: #fffafd; --pop: rgba(255, 250, 253, .98);\n  --bar: #ffeef5; --side: #ffeef5; --stage: #fde7f0; --card: #fff2f7;\n  --b1: #cc5c8c; --b2: #e37ba7; --b3: #f0a1c2; --b4: #d99ab5;\n}\n.shell[data-dc-theme=\"cinnamoroll\"]:not(.dark) {\n  --accent: #4c8fd6; --accent-text: #3474ba; --accent-soft: rgba(76, 143, 214, .13); --ring: rgba(76, 143, 214, .32);\n  --fill: #4c8fd6; --win: #fafdff; --pop: rgba(250, 253, 255, .98);\n  --bar: #eaf4ff; --side: #eaf4ff; --stage: #e3f0fe; --card: #f0f7ff;\n  --b1: #4c8fd6; --b2: #6da9e8; --b3: #96c3f2; --b4: #8db5de;\n}\n.shell[data-dc-theme=\"keroppi\"]:not(.dark) {\n  --accent: #489c68; --accent-text: #348051; --accent-soft: rgba(72, 156, 104, .13); --ring: rgba(72, 156, 104, .32);\n  --fill: #489c68; --win: #fafefb; --pop: rgba(250, 254, 251, .98);\n  --bar: #eaf8ef; --side: #eaf8ef; --stage: #e2f4e9; --card: #f0faf3;\n  --b1: #489c68; --b2: #6ab887; --b3: #91cfa8; --b4: #8ab89b;\n}\n.shell.dark[data-dc-theme=\"kuromi\"] {\n  --accent: #b7a0e8; --accent-text: #cbb8f5; --accent-soft: rgba(181, 158, 230, .16); --ring: rgba(181, 158, 230, .38);\n  --fill: #7d67b0; --win: #1c1b23; --pop: rgba(34, 32, 43, .98);\n  --bar: #22202b; --side: #18171f; --stage: #16151c; --card: #262432;\n  --b1: #9d84db; --b2: #de94be; --b3: #7d67b0; --b4: #b7a0e8;\n}\n.shell.dark[data-dc-theme=\"mymelody\"] {\n  --accent: #e39ab7; --accent-text: #f0b5cd; --accent-soft: rgba(227, 154, 183, .16); --ring: rgba(227, 154, 183, .38);\n  --fill: #a36681; --win: #1f1b1e; --pop: rgba(38, 33, 37, .98);\n  --bar: #262125; --side: #1b171a; --stage: #181518; --card: #2b2429;\n  --b1: #d482a3; --b2: #edaec7; --b3: #a36681; --b4: #e39ab7;\n}\n.shell.dark[data-dc-theme=\"cinnamoroll\"] {\n  --accent: #92bde8; --accent-text: #b0d2f5; --accent-soft: rgba(146, 189, 232, .16); --ring: rgba(146, 189, 232, .38);\n  --fill: #547da6; --win: #191d24; --pop: rgba(32, 37, 46, .98);\n  --bar: #20252e; --side: #161a20; --stage: #14181e; --card: #242a35;\n  --b1: #6fa3d9; --b2: #92bde8; --b3: #547da6; --b4: #b4d3f2;\n}\n.shell.dark[data-dc-theme=\"keroppi\"] {\n  --accent: #8ec9a3; --accent-text: #addbb8; --accent-soft: rgba(142, 201, 163, .16); --ring: rgba(142, 201, 163, .38);\n  --fill: #518765; --win: #191e1b; --pop: rgba(32, 38, 35, .98);\n  --bar: #202623; --side: #161a18; --stage: #141916; --card: #242c28;\n  --b1: #6eb387; --b2: #8ec9a3; --b3: #518765; --b4: #b2dec1;\n}\n.win-close-x {\n  flex: none; display: inline-grid; place-items: center; width: 28px; height: 28px;\n  border: 0; border-radius: 7px; background: transparent; color: var(--text2); cursor: pointer;\n}\n.win-close-x:hover { background: var(--hover); color: var(--text); }\n.win-close-x svg { width: 14px; height: 14px; }\n";
const PAGE_CSS = "\n.kp-msg-btn {\n  appearance: none; box-sizing: border-box;\n  display: inline-flex; align-items: center; justify-content: center;\n  height: 28px; min-width: 28px; padding: 0 6px; gap: 5px; border-radius: 7px;\n  border: 1px solid transparent; background: transparent;\n  color: var(--chat-sub, currentColor); font-family: var(--ds-font-ui, sans-serif);\n  font-size: 12px; font-weight: 550; line-height: 1; cursor: pointer;\n  transition: background-color .15s ease, color .15s ease, transform .08s ease;\n}\n.kp-msg-btn:hover { background-color: var(--panel-2, rgba(127, 127, 127, .12)); color: var(--label, currentColor); }\n.kp-msg-btn:active { transform: scale(0.96); }\n.kp-msg-btn svg { display: block; width: 15.5px !important; height: 15.5px !important; flex: 0 0 15.5px; stroke-width: 1.75; }\n.kp-msg-btn.kp-run { color: var(--accent, #7f5cc9); background: var(--selected-bg, rgba(127, 92, 201, .12)); animation: kp-blink 1.2s ease-in-out infinite; }\n@media (max-width: 860px) {\n  .kp-msg-btn { height: 34px; min-width: 34px; padding: 0 7px; }\n}\n@keyframes kp-blink { 50% { opacity: .45; } }\n\n.kp-figure { position: relative; display: flex; flex-direction: column; align-items: center; max-width: 100%; margin: 14px 0; }\n.kp-frame {\n  position: relative; display: inline-block; max-width: 100%; line-height: 0;\n  border-radius: 10px; overflow: hidden;\n  box-shadow: 0 0 0 .5px rgba(0, 0, 0, .12), 0 6px 22px rgba(0, 0, 0, .14);\n}\n.kp-frame img { display: block; max-width: 100%; max-height: 78vh; height: auto; cursor: zoom-in; }\n.kp-tools {\n  position: absolute; left: 50%; bottom: 10px; transform: translate(-50%, 6px);\n  display: flex; align-items: center; gap: 2px; padding: 3px; border-radius: 10px;\n  line-height: 1; white-space: nowrap; color: #fff;\n  font: 500 12px -apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Apple SD Gothic Neo\", Pretendard, system-ui, sans-serif;\n  background: rgba(30, 30, 32, .62);\n  -webkit-backdrop-filter: blur(20px) saturate(180%); backdrop-filter: blur(20px) saturate(180%);\n  box-shadow: 0 0 0 .5px rgba(255, 255, 255, .14), 0 4px 16px rgba(0, 0, 0, .25);\n  opacity: 0; transition: opacity .16s, transform .16s;\n}\n.kp-figure:hover .kp-tools, .kp-figure:focus-within .kp-tools, .kp-figure.kp-tapped .kp-tools { opacity: 1; transform: translate(-50%, 0); }\n.kp-tools button {\n  all: unset; display: inline-flex; align-items: center; justify-content: center;\n  min-width: 28px; height: 26px; padding: 0 4px; border-radius: 7px; color: #fff; cursor: pointer;\n}\n.kp-tools button:hover { background: rgba(255, 255, 255, .16); }\n.kp-tools button:disabled { opacity: .35; pointer-events: none; }\n.kp-tools button.is-armed { gap: 4px; padding: 0 8px; background: #ff3b30; font-size: 12px; font-weight: 600; }\n.kp-tools svg { display: block; width: 15px; height: 15px; }\n.kp-tools button.is-armed svg { width: 13px; height: 13px; }\n.kp-count { padding: 0 4px; font-size: 11.5px; font-variant-numeric: tabular-nums; opacity: .9; }\n.kp-divider { width: .5px; height: 16px; margin: 0 3px; background: rgba(255, 255, 255, .25); }\n.kp-busy {\n  position: absolute; inset: 0; display: grid; place-items: center;\n  background: rgba(0, 0, 0, .28); color: #fff; line-height: 1.4;\n  font: 600 12px -apple-system, system-ui, sans-serif;\n}\nbody.kp-off .kp-figure, body.kp-off .kp-msg-btn { display: none !important; }\n";

// Prefs — Dearest Chat 계정별 격리 설정 & API 키 양방향 연동
const Prefs = (() => {
    'use strict';
    const uid = () => window.DearestStorage?.currentUserId?.() || 'local';
    const storageKey = () => `dearest_cp_settings_v3:${uid()}`;
    const listeners = new Set();

    const DEFAULTS = () => ({
        version: 3,
        model: 'nai-diffusion-4-5-full',
        analyzer: {
            provider: 'openrouter',
            openrouterModel: 'google/gemini-3.5-flash-lite',
            geminiModel: 'gemini-3.5-flash-lite',
            claudeModel: 'claude-haiku-5-5',
            deepseekModel: 'deepseek-v4-flash',
            thinking: 'fast',
            autoOnStudio: 'on'
        },
        style: { pos: 'masterpiece, very aesthetic, cinematic lighting', neg: '', refs: [] },
        presets: [],
        storyStyle: {},
        storyChars: {},
        characters: [],
        scene: { people: 'auto', camera: 'observer' },
        gen: { ...Nai.GEN_DEFAULTS },
        ui: { contextTurns: 4 },
        folder: { enabled: false, perRoom: true, download: false },
        rooms: {}
    });

    let cache = null;
    let cacheUid = '';

    function load() {
        const curUid = uid();
        if (cache && cacheUid === curUid) return cache;
        cacheUid = curUid;
        let parsed = null;
        try {
            const raw = localStorage.getItem(storageKey()) || (curUid === 'local' ? localStorage.getItem('cp_settings_v3') : '');
            if (raw) parsed = JSON.parse(raw);
        } catch (_) {}
        const base = DEFAULTS();
        if (parsed && typeof parsed === 'object') {
            cache = {
                ...base,
                ...parsed,
                analyzer: { ...base.analyzer, ...(parsed.analyzer || {}) },
                style: { ...base.style, ...(parsed.style || {}), refs: Array.isArray(parsed.style?.refs) ? parsed.style.refs : [] },
                presets: Array.isArray(parsed.presets) ? parsed.presets : [],
                storyStyle: parsed.storyStyle && typeof parsed.storyStyle === 'object' ? parsed.storyStyle : {},
                storyChars: parsed.storyChars && typeof parsed.storyChars === 'object' ? parsed.storyChars : {},
                characters: Array.isArray(parsed.characters) ? parsed.characters : [],
                scene: { ...base.scene, ...(parsed.scene || {}) },
                gen: { ...base.gen, ...(parsed.gen || {}) },
                ui: { ...base.ui, ...(parsed.ui || {}) },
                folder: { ...base.folder, ...(parsed.folder || {}) },
                rooms: parsed.rooms && typeof parsed.rooms === 'object' ? parsed.rooms : {}
            };
        } else {
            cache = base;
            // Auto-adopt analyzer provider based on available Dearest Chat keys
            const k = keys();
            if (!k.openrouterKey) {
                if (k.geminiKey) cache.analyzer.provider = 'gemini';
                else if (k.claudeKey) cache.analyzer.provider = 'claude';
                else if (k.deepseekKey) cache.analyzer.provider = 'deepseek';
            }
        }
        return cache;
    }

    function save() {
        if (!cache) return;
        try { localStorage.setItem(storageKey(), JSON.stringify(cache)); } catch (_) {}
        notify('settings');
    }

    const get = () => load();

    function edit(mutator) {
        const d = load();
        mutator(d);
        save();
        return d;
    }

    function keys() {
        const sec = window.DearestStorage?.loadSecrets?.() || { keys: {}, naiKey: '', naiProxyUrl: '' };
        const ks = sec.keys || {};
        const fallbackProxy = window.__dearestPainterBridge?.prefs?.naiProxyUrl || '';
        return {
            naiKey: String(sec.naiKey || ks.novelai || '').trim(),
            naiProxyUrl: String(sec.naiProxyUrl || fallbackProxy || '').trim(),
            openrouterKey: String(ks.openrouter || '').trim(),
            geminiKey: String(ks.gemini || '').trim(),
            claudeKey: String(ks.anthropic || ks.claude || '').trim(),
            deepseekKey: String(ks.deepseek || '').trim()
        };
    }

    function setKey(field, val) {
        const S = window.DearestStorage;
        if (!S?.loadSecrets || !S?.saveSecrets) return;
        const cur = S.loadSecrets();
        const nextKeys = { ...(cur.keys || {}) };
        if (field === 'naiKey') cur.naiKey = val;
        else if (field === 'naiProxyUrl') cur.naiProxyUrl = val;
        else if (field === 'openrouterKey') nextKeys.openrouter = val;
        else if (field === 'geminiKey') nextKeys.gemini = val;
        else if (field === 'claudeKey') { nextKeys.anthropic = val; nextKeys.claude = val; }
        else if (field === 'deepseekKey') nextKeys.deepseek = val;
        const merged = S.saveSecrets({ ...cur, keys: nextKeys });
        window.__dearestPainterBridge?.onSecretsUpdated?.(merged);
        notify('secrets');
    }

    function newId(prefix = 'id') {
        const tail = globalThis.crypto?.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
        return `${prefix}_${Date.now().toString(36)}${tail}`;
    }

    function room(d, roomId) {
        if (!d.rooms[roomId]) d.rooms[roomId] = {};
        return d.rooms[roomId];
    }

    function activeCharIds(roomId, d = get(), storyIdOverride = '') {
        if (!roomId) return new Set();
        const r = d.rooms?.[roomId];
        if (Array.isArray(r?.chars)) return new Set(r.chars.filter(id => d.characters.some(c => c.id === id)));
        const sid = storyIdOverride || Site.storyPeek().id;
        const inherited = sid && Array.isArray(d.storyChars?.[sid]) ? d.storyChars[sid] : null;
        if (inherited) return new Set(inherited.filter(id => d.characters.some(c => c.id === id)));
        return new Set();
    }

    function setRoomChar(roomId, charId, on) {
        const sid = Site.storyPeek().id;
        edit(d => {
            const set = activeCharIds(roomId, d, sid);
            if (on) set.add(charId); else set.delete(charId);
            const arr = [...set];
            room(d, roomId).chars = arr;
            if (sid) d.storyChars[sid] = arr;
        });
    }

    function cast(roomId, d = get()) {
        const ids = activeCharIds(roomId, d);
        return d.characters.filter(c => ids.has(c.id));
    }

    function styleFor(storyIdOverride = '', d = get()) {
        const sid = storyIdOverride || Site.storyPeek().id;
        const pid = sid ? d.storyStyle?.[sid] : '';
        if (pid) {
            const hit = d.presets.find(p => p.id === pid);
            if (hit) return { pos: hit.pos || '', neg: hit.neg ?? d.style.neg ?? '', refs: hit.refs || [] };
        }
        return d.style || { pos: '', neg: '', refs: [] };
    }

    function backup(withKeys = false) {
        const d = JSON.parse(JSON.stringify(get()));
        const out = { app: 'crack-painter', version: 3, exportedAt: new Date().toISOString(), settings: d };
        if (withKeys) out.keys = keys();
        return out;
    }

    function restore(data) {
        if (!data || typeof data !== 'object') throw new Error('올바른 백업 파일이 아니에요.');
        const src = data.settings && typeof data.settings === 'object' ? data.settings : data;
        const base = DEFAULTS();
        cache = {
            ...base,
            ...src,
            analyzer: { ...base.analyzer, ...(src.analyzer || {}) },
            style: { ...base.style, ...(src.style || {}), refs: Array.isArray(src.style?.refs) ? src.style.refs : [] },
            presets: Array.isArray(src.presets) ? src.presets : [],
            storyStyle: src.storyStyle && typeof src.storyStyle === 'object' ? src.storyStyle : {},
            storyChars: src.storyChars && typeof src.storyChars === 'object' ? src.storyChars : {},
            characters: Array.isArray(src.characters) ? src.characters.map(c => ({ ...Chars.clean(c), id: c.id || newId('ch'), refs: Array.isArray(c.refs) ? c.refs : [] })) : [],
            scene: { ...base.scene, ...(src.scene || {}) },
            gen: { ...base.gen, ...(src.gen || {}) },
            ui: { ...base.ui, ...(src.ui || {}) },
            folder: { ...base.folder, ...(src.folder || {}) },
            rooms: src.rooms && typeof src.rooms === 'object' ? src.rooms : {}
        };
        save();
        let keyCnt = 0;
        if (data.keys && typeof data.keys === 'object') {
            for (const k of ['naiKey', 'naiProxyUrl', 'openrouterKey', 'geminiKey', 'claudeKey', 'deepseekKey']) {
                if (data.keys[k]) { setKey(k, String(data.keys[k])); keyCnt++; }
            }
        }
        return {
            characters: cache.characters.length,
            presets: cache.presets.length,
            rooms: Object.keys(cache.rooms).length,
            keys: keyCnt
        };
    }

    function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
    function notify(what, remote = false) { for (const fn of listeners) { try { fn(what, remote); } catch (_) {} } }
    function resetAccountCache() { cache = null; cacheUid = ''; }

    return { get, edit, keys, setKey, newId, room, activeCharIds, setRoomChar, cast, styleFor, backup, restore, subscribe, notify, resetAccountCache };
})();

// Http — 브라우저 fetch + 웹 브릿지(gmFetchBuffer) + NovelAI CORS 프록시 지원
const Http = (() => {
    'use strict';
    const SERVICES = [
        [/novelai\.net/, 'NovelAI'],
        [/openrouter\.ai/, 'OpenRouter'],
        [/googleapis\.com/, 'Gemini'],
        [/anthropic\.com/, 'Claude'],
        [/deepseek\.com/, 'DeepSeek']
    ];
    const serviceOf = url => (SERVICES.find(([re]) => re.test(String(url || ''))) || [null, '서버'])[1];
    const STATUS_WORDS = {
        400: '요청 형식 오류', 401: '키가 틀렸거나 만료됐어요', 402: 'Anlas(결제 잔액)가 부족해요', 403: '권한이 없어요',
        404: '주소나 모델을 찾지 못했어요', 409: '이미 다른 생성이 진행 중이에요', 429: '요청이 너무 잦아요 · 잠깐 뒤에 다시 해 주세요',
        500: '서버 오류', 503: '서버가 바빠요'
    };

    function detailOf(text) {
        try {
            const j = JSON.parse(text);
            return j?.error?.message || j?.message || (typeof j?.error === 'string' ? j.error : '') || '';
        } catch (_) {
            return String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
        }
    }

    function known(service, status, detail) {
        if (service === 'OpenRouter' && status === 401) return { text: 'OpenRouter 키(sk-or-…)가 올바르지 않아요.', pane: 'api' };
        if (service === 'Gemini' && (status === 403 || /API key not valid|API_KEY_INVALID|api key/i.test(detail))) {
            return { text: 'Gemini 키가 올바르지 않아요. Google AI Studio에서 받은 AIza… 키를 넣어야 해요.', pane: 'api' };
        }
        if (service === 'Claude' && status === 401) return { text: 'Claude 키(sk-ant-…)가 올바르지 않아요.', pane: 'api' };
        if (service === 'DeepSeek' && status === 401) return { text: 'DeepSeek 키가 올바르지 않아요.', pane: 'api' };
        if (service === 'NovelAI') {
            if (status === 401) return { text: 'NovelAI 토큰(pst-…)이 틀렸거나 만료됐어요. 설정 → 연결에서 확인해 주세요.', pane: 'api' };
            if (status === 402) return { text: 'NovelAI 구독이 없거나 Anlas가 부족해요.' };
            if (status === 400) return { text: `NovelAI가 요청 내용을 거부했어요.${detail ? ` 서버 메시지: ${detail}` : ''}` };
        }
        return null;
    }

    const cancelled = () => Object.assign(new Error('취소했어요.'), { name: 'AbortError' });

    function makeFailure(url, status, rawText) {
        const service = serviceOf(url);
        const detail = detailOf(rawText);
        const hit = known(service, status, detail);
        const message = hit ? hit.text : `${service}: ${STATUS_WORDS[status] || '요청 실패'} (HTTP ${status})${detail ? ` · ${detail}` : ''}`;
        const err = Object.assign(new Error(message), { status, service, body: rawText });
        if (hit?.pane) err.pane = hit.pane;
        return err;
    }

    async function send({ method = 'GET', url, headers = {}, data, raw = false, responseType = 'text', timeout = 120000, signal, onFail }) {
        if (signal?.aborted) throw cancelled();
        const isNai = /novelai\.net/i.test(url);
        const proxyUrl = isNai ? Prefs.keys().naiProxyUrl : '';
        const finalUrl = proxyUrl ? `${proxyUrl}?url=${encodeURIComponent(url)}` : url;
        const bodyPayload = data == null ? undefined : raw ? data : JSON.stringify(data);

        if (isNai && window.__DEAREST_WEB_BRIDGE__?.gmFetchBuffer && !(bodyPayload instanceof FormData)) {
            const buf = await window.__DEAREST_WEB_BRIDGE__.gmFetchBuffer(url, { method, headers, body: bodyPayload });
            if (responseType === 'arraybuffer') return buf;
            return JSON.parse(new TextDecoder().decode(new Uint8Array(buf)));
        }

        const ctrl = new AbortController();
        const onOuterAbort = () => ctrl.abort();
        signal?.addEventListener?.('abort', onOuterAbort, { once: true });
        const timer = timeout > 0 ? setTimeout(() => ctrl.abort(), timeout) : 0;

        try {
            const res = await fetch(finalUrl, { method, headers, body: bodyPayload, signal: ctrl.signal });
            if (!res.ok) {
                const errBuf = await res.arrayBuffer().catch(() => new ArrayBuffer(0));
                const errTxt = new TextDecoder().decode(new Uint8Array(errBuf).subarray(0, 4000));
                const err = makeFailure(url, res.status, errTxt);
                try { onFail?.(err); } catch (_) {}
                throw err;
            }
            if (responseType === 'arraybuffer') return await res.arrayBuffer();
            const txt = await res.text();
            try { return JSON.parse(txt); } catch (_) { throw new Error('응답을 JSON으로 읽지 못했어요.'); }
        } catch (err) {
            if (signal?.aborted || err?.name === 'AbortError') {
                if (signal?.aborted) throw cancelled();
                throw new Error('응답 시간이 초과됐어요.');
            }
            if (isNai && /Failed to fetch|NetworkError|CORS/i.test(String(err?.message || ''))) {
                const corsErr = Object.assign(
                    new Error('NovelAI 서버 직접 연결이 브라우저 CORS 정책으로 차단됐어요. 설정 → 연결에서 [CORS 프록시 URL]을 입력하거나 PC 브릿지 스크립트를 켜 주세요.'),
                    { pane: 'api', service: 'NovelAI' }
                );
                try { onFail?.(corsErr); } catch (_) {}
                throw corsErr;
            }
            throw err;
        } finally {
            if (timer) clearTimeout(timer);
            signal?.removeEventListener?.('abort', onOuterAbort);
        }
    }

    return { send, cancelled };
})();

// Site — Dearest Chat 채팅방 DOM(.msg-row.assistant / .ai-md-slot) 어댑터
const Site = (() => {
    'use strict';
    const MINE = '.kp-figure, .kp-msg-btn, .kp-menu-row, #kp-host';
    const SKIP = `${MINE}, pre, .hidden-comment-box, .ai-live-status, .pixel-typing-badge`;
    const BLOCK_TAGS = new Set(['P', 'BLOCKQUOTE', 'UL', 'OL', 'TABLE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'DIV', 'FIGURE']);

    const bridge = () => window.__dearestPainterBridge || {};
    const room = () => String(bridge().getRoom?.()?.id || '');
    const safeName = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'untitled';

    function fingerprint(s) {
        const str = String(s || '');
        let h = 5381;
        for (let i = 0; i < str.length; i += 1) h = (Math.imul(h, 33) + str.charCodeAt(i)) >>> 0;
        return h.toString(36);
    }

    function text(el) {
        if (!el) return '';
        const copy = el.cloneNode(true);
        for (const n of copy.querySelectorAll(SKIP)) n.remove();
        return copy.textContent.replace(/\s+/g, ' ').trim();
    }

    function rowOf(markdown) {
        return markdown?.closest?.('.msg-row.assistant') || null;
    }

    function keyOf(markdown) {
        const row = rowOf(markdown);
        if (row) {
            const explicit = row.getAttribute('data-painter-key');
            if (explicit) return explicit;
            const ti = Number(row.getAttribute('data-turn-idx'));
            const rm = bridge().getRoom?.();
            const turn = Number.isInteger(ti) ? rm?.turns?.[ti] : null;
            if (turn) {
                const ri = Math.min((turn.replies || []).length - 1, Math.max(0, Number(turn.activeIdx) || 0));
                const rep = (turn.replies || [])[ri];
                const stableId = `${turn.id || `t${ti}`}_${rep?.id || `r${ri}`}`;
                return `dc_${stableId}`;
            }
        }
        return `text_${fingerprint(text(markdown).slice(0, 4000))}`;
    }

    function replies(scope = document) {
        const container = scope === document ? document.getElementById('chatMessages') : scope;
        if (!container) return [];
        const rows = container.matches?.('.msg-row.assistant')
            ? [container]
            : [...container.querySelectorAll('.msg-row.assistant')];
        const out = [];
        for (const group of rows) {
            const markdown = group.querySelector('.ai-md-slot .crack-md') || group.querySelector('.ai-md-slot');
            const footer = group.querySelector('.msg-footer');
            if (!markdown || !footer) continue;
            out.push({ group, markdown, footer });
        }
        return out;
    }

    function sections(markdown) {
        const root = markdown?.querySelector?.(':scope > .crack-md') || markdown;
        return [...(root?.children || [])].filter(el => BLOCK_TAGS.has(el.tagName) && !el.matches(SKIP) && text(el) !== '');
    }

    function paragraphs(markdown) {
        const list = sections(markdown).map((el, index) => ({ index, text: text(el) }));
        if (list.length) return list;
        const all = text(markdown);
        return all ? [{ index: 0, text: all }] : [];
    }

    function history(markdown, turns = 4, limit = 3500) {
        if (!turns || turns <= 0) return '';
        const row = rowOf(markdown);
        const ti = row ? Number(row.getAttribute('data-turn-idx')) : -1;
        const rm = bridge().getRoom?.();
        if (rm && Number.isInteger(ti) && ti > 0) {
            const slice = (rm.turns || []).slice(Math.max(0, ti - turns), ti);
            const lines = [];
            for (const t of slice) {
                if (t.user?.content) lines.push(`사용자: ${t.user.content.replace(/\s+/g, ' ').trim()}`);
                const rep = (t.replies || [])[t.activeIdx || 0];
                if (rep?.content) {
                    const vis = window.DearestRenderer?.splitVisibleAndComments?.(rep.content)?.visible || rep.content;
                    lines.push(`AI: ${vis.replace(/\s+/g, ' ').trim()}`);
                }
            }
            const all = lines.join('\n');
            return all.length > limit ? `…${all.slice(-limit)}` : all;
        }
        return '';
    }

    function place(markdown, figure, index) {
        const root = markdown?.querySelector?.(':scope > .crack-md') || markdown;
        if (!root) return;
        for (const f of markdown.querySelectorAll('.kp-figure')) if (f !== figure) f.remove();
        const list = sections(root);
        const at = list[Math.max(0, Math.min(Number(index) || 0, list.length - 1))];
        if (at && at.parentElement === root) at.after(figure);
        else root.append(figure);
    }

    const byKey = key => replies().find(r => keyOf(r.markdown) === key)?.markdown || null;
    const byTurnIndex = turnIdx => {
        const card = document.querySelector(`#chatMessages .msg-row.assistant[data-turn-idx="${Number(turnIdx)}"]`);
        return card?.querySelector('.ai-md-slot .crack-md') || card?.querySelector('.ai-md-slot') || null;
    };

    const menuModelRow = () => null;
    const theme = () => document.documentElement.getAttribute('data-color-mode') === 'dark' ? 'dark' : 'light';

    function roomTitle() {
        const st = bridge().getStory?.();
        const rm = bridge().getRoom?.();
        return safeName(st?.title || rm?.title || '대화방');
    }

    function storyPeek() {
        const rm = bridge().getRoom?.();
        const st = bridge().getStory?.();
        const roomId = String(rm?.id || '');
        if (!roomId && !st?.id) return { id: '', name: '', roomId: '' };
        return { id: String(st?.id || rm?.storyId || roomId), name: safeName(st?.title || rm?.title || '스토리'), roomId };
    }

    async function story() {
        return storyPeek();
    }

    return { MINE, room, fingerprint, keyOf, replies, paragraphs, history, place, byKey, byTurnIndex, menuModelRow, theme, text, roomTitle, story, storyPeek, safeName };
})();

// Analyst — 채팅 답변을 읽고 그릴 장면을 JSON으로 받아 온다 (Gemini / Claude / DeepSeek).
// AI 몫은 장면과 인물별 행동뿐이다. 작가·화풍·퀄리티는 사용자가 정하고, 섞여 와도 Compose가 걸러 낸다.
const Analyst = (() => {
    'use strict';

    const GEMINI_MODELS = Object.freeze([
        ['gemini-3.8-flash', 'Gemini 3.8 Flash'],
        ['gemini-3.7-flash', 'Gemini 3.7 Flash'],
        ['gemini-3.6-flash', 'Gemini 3.6 Flash'],
        ['gemini-3.5-flash', 'Gemini 3.5 Flash'],
        ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite'],
        ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash-Lite'],
        ['gemini-3.1-pro-preview', 'Gemini 3.1 Pro (Preview)'],
        ['gemini-3-flash-preview', 'Gemini 3 Flash (Preview)']
    ]);
    const CLAUDE_MODELS = Object.freeze([
        ['claude-sonnet-5-5', 'Claude Sonnet 5.5'],
        ['claude-haiku-5-5', 'Claude Haiku 5.5'],
        ['claude-opus-5-5', 'Claude Opus 5.5'],
        ['claude-sonnet-4-6', 'Claude Sonnet 4.6'],
        ['claude-haiku-4-5', 'Claude Haiku 4.5'],
        ['claude-opus-4-6', 'Claude Opus 4.6']
    ]);
    const DEEPSEEK_MODELS = Object.freeze([
        ['deepseek-v4-flash', 'DeepSeek V4 Flash'],
        ['deepseek-v4-pro', 'DeepSeek V4 Pro']
    ]);
    const OPENROUTER_MODELS = Object.freeze([
        ['google/gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite (저비용 권장)'],
        ['google/gemini-3.8-flash', 'Gemini 3.8 Flash'],
        ['deepseek/deepseek-v4.1-flash', 'DeepSeek V4.1 Flash'],
        ['anthropic/claude-haiku-5.5', 'Claude Haiku 5.5'],
        ['anthropic/claude-sonnet-5.5', 'Claude Sonnet 5.5']
    ]);

    // ── 지시문 ──────────────────────────────────────────
    function system(family) {
        const v5 = family === 'v5';
        const sceneCaption = v5 ? '영어 현재형 짧은 문장 1~3개. 인물·사물의 공간 배치, 빛이 오는 방향, 앞뒤 거리감, 시선이 흐르는 방향' : '빈 문자열';
        const charCaption = v5 ? '이 인물에게만 해당하는 영어 문장 0~2개 (향한 방향, 거리, 태그로 못 쓰는 복합 동작)' : '빈 문자열';
        return `역할: 롤플레이 채팅 답변 하나를 NovelAI 삽화 한 장으로 바꾸는 연출 담당.
할 일: 대상 답변에서 멈춘 그림 한 장으로 담을 수 있는 딱 한 순간을 골라, 아래 모양의 JSON 하나만 돌려준다. JSON 밖에 아무것도 쓰지 않는다(설명, 코드펜스 없음).

{
  "insertAfterParagraph": 0,
  "title": "장면 제목, 한국어 15자 이내",
  "moment": "고른 순간을 한국어 한 문장으로",
  "scene": {
    "composition": "카메라 거리와 각도 Danbooru 태그 (예: cowboy shot, from side)",
    "tags": "장소, 배경, 시간대, 날씨, 조명, 꼭 필요한 소품 Danbooru 태그",
    "caption": "${sceneCaption}"
  },
  "characters": [
    {
      "id": "등록 인물이면 그 id, 아니면 빈 문자열",
      "name": "등록 인물은 등록 이름 그대로, 아니면 짧은 한국어 호칭",
      "look": "등록 안 된 인물만 채운다: 1girl/1boy 같은 성별 하나 + 외형 + 옷 태그. 등록 인물은 빈 문자열",
      "tags": "이 인물의 자세, 표정, 시선, 동작 Danbooru 태그",
      "caption": "${charCaption}",
      "position": "left | center | right",
      "outfit": { "mode": "keep | replace | modify", "add": "", "remove": "" }
    }
  ]
}

규칙 1 · 칸마다 맡은 것이 따로 있다
- 작가, 화풍, 퀄리티, 연도 태그(artist:…, masterpiece, very aesthetic, year 2024, …style 같은 것)는 어디에도 쓰지 않는다. 사용자가 따로 정해 둔다.
- 인원수 태그(1girl, 2boys, solo …)는 scene 과 tags 에 쓰지 않는다. 프로그램이 직접 센다. 예외는 미등록 인물 look 의 성별 태그 하나.
- 등록 인물의 머리색, 눈색, 체형은 다시 쓰지 않는다. 이미 저장돼 있다.
- 대명사('그', '그녀')나 호칭·직함('팀장', '대표' 등)으로만 나와도 앞 대화와 문맥상 [등록 인물] 중 한 명이면 절대 미등록 엑스트라로 만들지 말고, 반드시 해당 등록 인물의 id와 등록 이름을 그대로 쓴다. 성/이름 일부만 나오거나 영어/한국어 표기가 달라도 같은 인물이면 그 id를 쓴다.
- 기본 의상 변경 (중요): 대화·상황·배경상 지금 입고 있는 옷이 [등록 인물]의 '기본 의상'과 다르면(잠옷, 운동복, 사복, 정장, 셔츠, 가운, 수영복, 젖은 옷, 상의 탈의, 알몸, 겉옷 벗음 등) 반드시 outfit 으로 반영한다.
  · 다른 옷으로 갈아입었거나 알몸/탈의면 mode: "replace", add: "현재 입은 옷 태그 (예: white dress shirt, loosened necktie 또는 nude, shirtless)".
  · 기본 의상에서 일부만 벗거나(재킷·스웨터 등) 바꾸면 mode: "modify", remove: "벗은 기본 의상 태그", add: "추가/변형 태그".
  · 옷 언급이 없고 평소 기본 의상 그대로일 때만 mode: "keep". 바뀐 옷 태그는 tags가 아니라 outfit.add에 넣는다.
- 이름과 고유명사는 tags 에도 caption 에도 넣지 않는다. caption 에서 인물을 가리킬 때는 "the man on the right" 처럼 화면 속 위치로 부른다.

규칙 2 · 원문에 있는 것만 (단, 사용자 수정 요청이 최우선)
- 대상 답변과 앞 대화에 나온 것만 그린다. 원문에 없는 스킨십, 표정, 소품, 노출을 지어내지 않는다.
- 단, [사용자 수정 요청]이 있으면 원문보다 사용자 요청이 최우선이다. 원문에 없는 표정·눈물·포즈·배경·조명·의상이라도 사용자가 요청했으면 반드시 확실한 태그로 반영한다.
- 다른 시점에 일어난 동작들을 한 화면에 합치지 않는다. 대사 속의 상상이나 계획은 그리지 않는다.
- characters 에는 그 순간 화면에 실제로 보이는 인물만 넣는다. 1인칭 화자 본인은 넣지 않는다.
- insertAfterParagraph 는 고른 순간이 끝나는 문단의 번호다.

규칙 3 · 태그 쓰는 법
- 쉼표로 구분한 영어 Danbooru 태그. 널리 쓰이고 결과가 안정적인 태그로 짧게.
- 뜻이 같은 분위기 형용사를 여러 개 겹쳐 쓰지 않는다.
${v5
        ? '- V5 는 문장을 잘 알아듣는다. 태그로는 빠지기 쉬운 관계, 배치, 빛의 방향은 caption 에 영어 문장으로 쓴다. 감정을 선언하거나 줄거리를 요약하는 문장은 쓰지 않는다.'
        : '- V4.5 는 문장보다 태그가 안정적이다. caption 은 전부 빈 문자열로 둔다.'}`;
    }

    function castRule(people, focus) {
        const n = Number(people);
        if (!n) return '';
        const who = focus ? ` 한 명만 그릴 때는 '${focus.name}'(id=${focus.id})를 그린다.` : '';
        if (n === 1) return `[인원 · 가장 먼저 지킬 것] characters 에는 딱 1명만 넣는다. 장면의 중심 인물 한 명을 혼자(solo) 있는 구도로 그리고, 다른 인물은 화면 밖에 둔다. 손이나 뒷모습 같은 일부도 넣지 않는다.${who}`;
        return `[인원 · 가장 먼저 지킬 것] characters 는 ${n}명까지. 중요한 인물부터 순서대로 넣는다.${who}`;
    }

    // 카메라 모드: observer(3인칭·유저 미참여) / pov(1인칭 스냅) / free(자유)
    function cameraRule(camera) {
        if (camera === 'free') return '';
        if (camera === 'observer') {
            return `[카메라 · 3인칭 (유저 미참여)]
- 유저(1인칭 화자)는 화면에 전혀 참여하지 않는다. 제3자 관찰자 카메라가 캐릭터의 자연스러운 순간만 포착한 일러스트다.
- scene.composition 맨 앞에 반드시 4::bust shot, close-up, candid shot:: 를 그대로 넣는다.
- pov, pov hands, first-person, 유저의 손·팔·몸, 1인칭 시점 개입은 절대 넣지 않는다. 유저와 스킨십·대화하는 장면이라도 유저 몸을 그리지 말고 캐릭터의 표정·자세·분위기 중심으로 잡는다.
- three quarter view, eye level, spontaneous moment, cinematic atmosphere 같은 자연스러운 인물 컷 구도를 활용한다.
- looking at viewer 는 인물이 정면을 바라보는 표정이 핵심일 때만 쓰고, 아니면 시선을 자연스럽게 둔다.`;
        }
        return `[카메라 · POV 스냅]
- 이 그림은 유저(1인칭 화자)의 눈높이에서 찍힌 스냅사진 한 장이다. scene.composition 맨 앞에 반드시 2::pov, portrait, candid shot:: 를 그대로 넣는다 (snapshot 은 넣지 않는다).
- 인물은 카메라를 의식하지 않는 자연스러운 순간으로 잡는다. 포즈를 잡거나 정면으로 서 있는 증명사진, 전신 컷은 피한다.
- looking at viewer 는 원문에서 인물이 유저를 보고 있을 때만 쓴다. 아니면 하던 동작과 시선을 그대로 둔다.
- 거리와 각도는 유저가 실제로 있는 자리를 기준으로 정한다 (마주 앉음 → 정면 가까이, 옆에 누움 → from side 가까이, 올려다봄 → from below).
- 그 순간 원문에서 유저의 손이나 팔이 화면에 들어온다면 composition 에 pov hands 를 넣는다. 유저의 얼굴과 몸은 그리지 않는다.`;
    }

    function user({ characters, allCharacters = [], note, context, paragraphs, fixedParagraph, request, people, focus, camera }) {
        const fmt = list => list.map(c => {
            const roleTag = c.role === 'user' ? ' [유저/1인칭 화자]' : ' [상대 캐릭터]';
            const alias = c.aliases?.length ? ` | 별칭=${c.aliases.join(', ')}` : '';
            const look = String(c.look || '').trim().slice(0, 220);
            const outfit = String(c.outfit || '').trim().slice(0, 180);
            return `- id=${c.id} | 이름=${c.name}${roleTag}${alias} | 외형(참고만)=${look}${outfit ? ` | 기본 의상=${outfit}` : ' | 기본 의상=(없음)'}`;
        }).join('\n');
        const cast = characters.length
            ? fmt(characters)
            : allCharacters.length
                ? `(이 방에 켜진 인물 없음 · 아래 전체 등록 인물 중 이름·맥락이 일치하면 그 id를 쓴다)\n${fmt(allCharacters.slice(0, 20))}`
                : '(등록 인물 없음 · 화면에 나오는 인물은 모두 미등록으로 보고 look 을 채운다)';
        const blocks = [
            `[등록 인물]\n${cast}`,
            note && `[세계관·장소 메모]\n${note}`,
            context && `[앞 대화]\n${context}`,
            `[대상 답변 · 앞의 숫자가 문단 번호]\n${paragraphs.map(p => `[${p.index}] ${p.text}`).join('\n')}`,
            Number.isInteger(fixedParagraph) && `[고정] insertAfterParagraph=${fixedParagraph} 문단의 순간을 그린다. 다른 장면으로 바꾸지 않는다.`,
            castRule(people, focus),
            cameraRule(camera),
            request && `[사용자 수정 요청 · 가장 우선]\n${request}`
        ];
        return blocks.filter(Boolean).join('\n\n');
    }

    // ── Gemini ──────────────────────────────────────────
    function geminiConfig(model, thinking) {
        const cfg = {};
        const m = String(model);
        const newFlash = /^gemini-3\.(?:6|7|8)-flash$/.test(m);
        if (!newFlash) Object.assign(cfg, { temperature: 0.3, topP: 0.9 });
        if (m === 'gemini-3.8-flash') cfg.responseFormat = { text: { mimeType: 'application/json' } };
        else cfg.responseMimeType = 'application/json';
        if (m.startsWith('gemini-3')) {
            const level = { fast: 'low', normal: 'medium', deep: 'high' }[thinking] || (m === 'gemini-3.8-flash' ? 'medium' : '');
            if (level) cfg.thinkingConfig = { thinkingLevel: level };
        }
        return cfg;
    }

    const OPEN_SAFETY = ['SEXUALLY_EXPLICIT', 'HATE_SPEECH', 'HARASSMENT', 'DANGEROUS_CONTENT'].map(c => ({ category: `HARM_CATEGORY_${c}`, threshold: 'BLOCK_NONE' }));
    const wait = ms => new Promise(r => setTimeout(r, ms));

    async function gemini({ key, model, thinking, sys, prompt, signal }) {
        if (!key) throw Object.assign(new Error('Gemini 키가 없어요. 설정 → 연결에서 넣어 주세요.'), { code: 'NO_KEY', pane: 'api' });
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
        const body = {
            systemInstruction: { parts: [{ text: sys }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: geminiConfig(model, thinking),
            safetySettings: OPEN_SAFETY
        };
        const post = () => Http.send({ method: 'POST', url, headers: { 'Content-Type': 'application/json' }, data: body, signal, timeout: 120000 });
        let res;
        try {
            res = await post();
        } catch (e) {
            if (e.status === 400 && /mime|responseFormat|response_format|json/i.test(e.message)) {
                // 이 모델이 JSON 출력 옵션을 모르면 그 옵션만 빼고 다시
                delete body.generationConfig.responseFormat;
                delete body.generationConfig.responseMimeType;
                res = await post();
            } else if (e.status === 503 || e.status === 429) {
                await wait(2500);
                res = await post();
            } else {
                throw e;
            }
        }
        if (res?.promptFeedback?.blockReason) throw new Error(`Gemini가 요청을 막았어요 (${res.promptFeedback.blockReason}).`);
        const first = res?.candidates?.[0];
        const reply = (first?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
        if (!reply) throw new Error(`Gemini 응답이 비었어요${first?.finishReason ? ` (${first.finishReason})` : ''}.`);
        return reply;
    }

    // ── Claude ──────────────────────────────────────────
    async function claude({ key, model, thinking, sys, prompt, signal }) {
        if (!key) throw Object.assign(new Error('Claude 키가 없어요. 설정 → 연결에서 넣어 주세요.'), { code: 'NO_KEY', pane: 'api' });
        const body = {
            model,
            max_tokens: 2500,
            system: sys,
            messages: [{ role: 'user', content: prompt }]
        };
        if (thinking === 'normal' || thinking === 'deep') {
            const budget = thinking === 'deep' ? 4096 : 1536;
            body.thinking = { type: 'enabled', budget_tokens: budget };
            body.max_tokens = budget + 2500;
        }
        const post = () => Http.send({
            method: 'POST',
            url: 'https://api.anthropic.com/v1/messages',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': key,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            data: body,
            signal,
            timeout: 180000
        });
        let res;
        try {
            res = await post();
        } catch (first) {
            if (first.status === 400 && body.thinking) {
                delete body.thinking;
                body.max_tokens = 2500;
                try { res = await post(); } catch (_) { throw first; }
            } else if (first.status === 429 || first.status === 503 || first.status === 529) {
                await wait(2500);
                res = await post();
            } else {
                throw first;
            }
        }
        const reply = (res?.content || []).filter(b => b.type === 'text').map(b => b.text || '').join('').trim();
        if (!reply) {
            const why = res?.stop_reason === 'refusal' ? ' (안전 정책으로 거절됨)' : res?.stop_reason ? ` (${res.stop_reason})` : '';
            throw new Error(`Claude 응답이 비었어요${why}.`);
        }
        return reply;
    }

    // ── DeepSeek ────────────────────────────────────────
    async function deepseek({ key, model, thinking, sys, prompt, signal }) {
        if (!key) throw Object.assign(new Error('DeepSeek 키가 없어요. 설정 → 연결에서 넣어 주세요.'), { code: 'NO_KEY', pane: 'api' });
        const body = {
            model,
            messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }],
            stream: false,
            response_format: { type: 'json_object' }
        };
        if (thinking === 'fast') body.thinking = { type: 'disabled' };
        else Object.assign(body, { thinking: { type: 'enabled' }, reasoning_effort: thinking === 'deep' ? 'max' : 'high' });
        const post = () => Http.send({
            method: 'POST', url: 'https://api.deepseek.com/chat/completions',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
            data: body, signal, timeout: 180000
        });
        let res;
        try {
            res = await post();
        } catch (first) {
            // 400이면 선택 옵션(생각 모드, JSON 강제)을 빼고 한 번만 더. 또 실패하면 처음 오류를 보여 준다.
            if (first.status !== 400) throw first;
            ['thinking', 'reasoning_effort', 'response_format'].forEach(k => delete body[k]);
            try { res = await post(); } catch (_) { throw first; }
        }
        const reply = String(res?.choices?.[0]?.message?.content || '').trim();
        if (!reply) throw new Error('DeepSeek 응답이 비었어요.');
        return reply;
    }

    async function openrouter({ key, model, thinking, sys, prompt, signal }) {
        if (!key) throw Object.assign(new Error('OpenRouter 키가 없어요. 설정 → 연결에서 넣어 주세요.'), { code: 'NO_KEY', pane: 'api' });
        const useModel = model || 'google/gemini-3.5-flash-lite';
        const body = {
            model: useModel,
            messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }],
            stream: false,
            max_tokens: 2400,
            temperature: 0.25
        };
        if (thinking === 'fast') body.reasoning = { enabled: false };
        const orBase = window.DearestLlm?.BUILTIN_PROVIDERS?.openrouter?.baseUrl || 'https://openrouter.ai/api/v1';
        const res = await Http.send({
            method: 'POST',
            url: `${String(orBase).replace(/\/+$/, '')}/chat/completions`,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${key}`,
                'HTTP-Referer': 'https://dear-my-mrs.github.io/dearest-chat/',
                'X-Title': 'Dearest Chat Painter'
            },
            data: body,
            signal,
            timeout: 120000
        });
        const reply = String(res?.choices?.[0]?.message?.content || '').trim();
        if (!reply) throw new Error('OpenRouter 장면 분석 응답이 비었어요.');
        recordAnalyzerUsage('openrouter', useModel, sys + '\n' + prompt, reply, res?.usage);
        return reply;
    }

    function recordAnalyzerUsage(prov, model, promptText, replyText, rawUsage = null) {
        try {
            const S = window.DearestStorage;
            const L = window.DearestLlm;
            if (!S?.recordUsageEntry || !L?.computeCallUsageSummary) return;
            const spec = { provKey: prov, kind: prov, model, providerName: `${prov}:${model}`, apiKey: '1' };
            const inTok = Number(rawUsage?.prompt_tokens) || 0;
            const cachedTok = Number(rawUsage?.prompt_tokens_details?.cached_tokens) || 0;
            const outTok = Number(rawUsage?.completion_tokens) || 0;
            const directUsd = rawUsage?.cost !== undefined && Number.isFinite(Number(rawUsage.cost)) ? Number(rawUsage.cost) : null;
            const summary = L.computeCallUsageSummary({
                spec,
                payload: { systemTop: promptText, bottomForce: '', messages: [] },
                outputText: replyText,
                rawInTok: Math.max(0, inTok - cachedTok),
                cachedReadTok: cachedTok,
                rawOutTok: outTok,
                rawCostUsd: directUsd,
                taskKind: 'painter_analyze'
            });
            const peek = Site.storyPeek();
            S.recordUsageEntry({
                ...summary,
                taskKind: 'painter_analyze',
                ts: Date.now(),
                storyTitle: peek.name || '',
                roomTitle: Site.roomTitle() || ''
            }).catch(() => {});
        } catch (_) {}
    }

    async function ask(provider, opts) {
        if (provider === 'openrouter') return openrouter(opts);
        if (provider === 'claude') {
            const r = await claude(opts);
            recordAnalyzerUsage('claude', opts.model, opts.sys + '\n' + opts.prompt, r);
            return r;
        }
        if (provider === 'deepseek') {
            const r = await deepseek(opts);
            recordAnalyzerUsage('deepseek', opts.model, opts.sys + '\n' + opts.prompt, r);
            return r;
        }
        const r = await gemini(opts);
        recordAnalyzerUsage('gemini', opts.model, opts.sys + '\n' + opts.prompt, r);
        return r;
    }

    async function run(input, { prefs, keys, signal }) {
        const a = prefs.analyzer;
        const pick = {
            openrouter: [keys.openrouterKey, a.openrouterModel || 'google/gemini-3.5-flash-lite'],
            claude: [keys.claudeKey, a.claudeModel],
            deepseek: [keys.deepseekKey, a.deepseekModel],
            gemini: [keys.geminiKey, a.geminiModel]
        }[a.provider] || [keys.openrouterKey || keys.geminiKey, keys.openrouterKey ? (a.openrouterModel || 'google/gemini-3.5-flash-lite') : a.geminiModel];
        const reply = await ask(a.provider, {
            key: pick[0],
            model: pick[1],
            thinking: a.thinking,
            sys: system(Models.get(prefs.model).family),
            prompt: user(input),
            signal
        });
        return Plan.parse(reply);
    }

    function refineSystem(family) {
        const v5 = family === 'v5';
        const sceneCaption = v5 ? '영어 현재형 짧은 문장 1~3개 (수정 요청 반영)' : '빈 문자열';
        const charCaption = v5 ? '이 인물에게만 해당하는 영어 문장 0~2개 (수정 요청 반영)' : '빈 문자열';
        return `역할: 현재 NovelAI 삽화 프롬프트를 사용자의 수정 요청에 맞게 고치는 연출 담당.
할 일: 아래 [현재 프롬프트]를 바탕으로 [사용자 수정 요청]을 확실하게 반영해, 아래 모양의 JSON 하나만 돌려준다. JSON 밖에 아무것도 쓰지 않는다(설명, 코드펜스 없음).

{
  "title": "장면 제목, 한국어 15자 이내",
  "moment": "수정된 장면을 한국어 한 문장으로",
  "scene": {
    "composition": "카메라 거리와 각도 Danbooru 태그",
    "tags": "장소, 배경, 시간대, 날씨, 조명, 소품 Danbooru 태그",
    "caption": "${sceneCaption}"
  },
  "characters": [
    {
      "id": "기존 인물의 id 그대로 유지 (새 등록 인물이면 그 id, 미등록이면 빈 문자열)",
      "name": "인물 이름 그대로 유지",
      "look": "기존 인물은 빈 문자열 (옷을 바꿀 때만 outfit 사용). 새로 추가하는 미등록 인물만 외형 채움",
      "tags": "이 인물의 수정된 자세, 표정, 시선, 동작 Danbooru 태그",
      "caption": "${charCaption}",
      "position": "left | center | right",
      "outfit": { "mode": "keep | replace | modify", "add": "", "remove": "" }
    }
  ]
}

규칙:
1. [사용자 수정 요청]이 절대 최우선이다. 원문에 없는 표정·눈물·감정·자세·구도·배경·조명·소품·의상이라도 사용자가 요청했으면 반드시 강하고 명확한 Danbooru 태그(필요하면 1.3::...:: 같은 가중치 포함)로 반영한다.
2. 요청과 충돌하는 기존 태그는 반드시 제거한다 (예: '슬픈 눈물' 요청 시 기존 smile, happy, cheerful 등은 삭제하고 sad, crying, tears, tear-filled eyes, glistening eyes 등 추가).
3. 사용자가 바꾸라고 하지 않은 인물(id·name·배치)과 나머지 배경·구도는 최대한 그대로 유지한다.
4. 작가, 화풍, 퀄리티, 연도 태그(artist:…, masterpiece 등)와 인원수 태그(1girl, solo 등)는 쓰지 않는다.
5. ${v5 ? 'V5는 문장을 잘 알아듣는다. 수정된 표정·빛·분위기를 caption 영어 문장에도 자연스럽게 반영한다.' : 'V4.5는 caption을 빈 문자열로 둔다.'}`;
    }

    function refineUser({ state, request, characters, note, camera }) {
        const currentChars = (state?.chars || []).map((c, i) =>
            `- slot=${i} | id=${c.id || ''} | 이름=${c.name || `인물 ${i + 1}`} | 위치=${c.position || 'auto'} | 외형=${String(c.look || '').slice(0, 160)} | 현재 행동·표정=${c.action || ''}${c.caption ? ` | 현재 문장=${c.caption}` : ''}`
        ).join('\n') || '(현재 인물 없음)';
        const reg = (characters || []).length
            ? characters.map(c => `- id=${c.id} | 이름=${c.name}${c.aliases?.length ? ` (${c.aliases.join(', ')})` : ''}`).join('\n')
            : '';
        return [
            `[현재 프롬프트]\n제목: ${state?.title || ''}\n장면 태그: ${state?.scene?.tags || ''}${state?.scene?.caption ? `\n장면 문장: ${state.scene.caption}` : ''}\n인물:\n${currentChars}`,
            reg && `[참고 · 등록 인물 목록]\n${reg}`,
            note && `[세계관·장소 메모]\n${note}`,
            cameraRule(camera),
            `[사용자 수정 요청 · 절대 최우선]\n${request}`
        ].filter(Boolean).join('\n\n');
    }

    async function refine(input, { prefs, keys, signal }) {
        const a = prefs.analyzer;
        const pick = {
            openrouter: [keys.openrouterKey, a.openrouterModel || 'google/gemini-3.5-flash-lite'],
            claude: [keys.claudeKey, a.claudeModel],
            deepseek: [keys.deepseekKey, a.deepseekModel],
            gemini: [keys.geminiKey, a.geminiModel]
        }[a.provider] || [keys.openrouterKey || keys.geminiKey, keys.openrouterKey ? (a.openrouterModel || 'google/gemini-3.5-flash-lite') : a.geminiModel];
        const reply = await ask(a.provider, {
            key: pick[0],
            model: pick[1],
            thinking: a.thinking,
            sys: refineSystem(Models.get(prefs.model).family),
            prompt: refineUser(input),
            signal
        });
        return Plan.parse(reply);
    }

    async function ping(provider, key, model) {
        return Plan.parse(await ask(provider, { key, model, thinking: 'fast', sys: 'Reply with JSON only.', prompt: 'Return {"ok":true}' }));
    }

    return { OPENROUTER_MODELS, GEMINI_MODELS, CLAUDE_MODELS, DEEPSEEK_MODELS, system, user, run, refine, refineUser, ping };
})();

// Vault — 그림과 기록 (IndexedDB 'crack-painter').
// 표 이름과 기록 모양은 예전 버전과 같아서 그동안 만든 삽화가 그대로 보인다.
//   images  : imageId → Blob
//   meta    : 'folder' → 폴더 핸들 …
//   records : { key:'방|메시지', roomId, messageKey, roomName, title, paragraph, index,
//               history:[{ imageId, seed, model, gen, state, sent, createdAt }], updatedAt }
const Vault = (() => {
    'use strict';
    let opening = null;

    function open() {
        if (opening) return opening;
        opening = new Promise((resolve, reject) => {
            const req = indexedDB.open('crack-painter', 2);
            req.onupgradeneeded = () => {
                const db = req.result;
                const has = n => db.objectStoreNames.contains(n);
                if (!has('images')) db.createObjectStore('images');
                if (!has('meta')) db.createObjectStore('meta');
                if (!has('records')) db.createObjectStore('records', { keyPath: 'key' }).createIndex('room', 'roomId');
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => { opening = null; reject(req.error); };
        });
        return opening;
    }

    const done = request => new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    async function read(table, use) {
        const db = await open();
        return done(use(db.transaction(table).objectStore(table)));
    }

    async function write(table, use) {
        const db = await open();
        return new Promise((resolve, reject) => {
            const t = db.transaction(table, 'readwrite');
            use(t.objectStore(table));
            t.oncomplete = () => resolve();
            t.onerror = () => reject(t.error);
            t.onabort = () => reject(t.error || new Error('저장소 작업이 중단됐어요.'));
        });
    }

    // 다른 탭에 "이 방 기록이 바뀌었다"고 알린다
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('crack-painter') : null;
    if (channel) channel.onmessage = ev => Prefs.notify(`records:${ev.data?.roomId || ''}`);
    const changed = roomId => { channel?.postMessage({ roomId }); Prefs.notify(`records:${roomId}`); };

    const recordKey = (roomId, messageKey) => `${roomId}|${messageKey}`;

    async function saveImage(blob) {
        const id = Prefs.newId('img');
        await write('images', s => s.put(blob, id));
        return id;
    }
    const image = id => read('images', s => s.get(id));
    const dropImage = id => write('images', s => s.delete(id));

    const record = async (roomId, messageKey) => (await read('records', s => s.get(recordKey(roomId, messageKey)))) || null;
    const curOwner = () => window.DearestStorage?.currentUserId?.() || 'local';
    const visibleToOwner = r => !r?.ownerId || r.ownerId === 'local' || r.ownerId === curOwner();
    const roomList = async roomId => ((await read('records', s => s.index('room').getAll(roomId))) || []).filter(visibleToOwner);
    const everything = async () => ((await read('records', s => s.getAll())) || []).filter(visibleToOwner);

    async function saveRecord(rec) {
        rec.key = recordKey(rec.roomId, rec.messageKey);
        rec.ownerId = rec.ownerId || curOwner();
        rec.updatedAt = Date.now();
        await write('records', s => s.put(rec));
        changed(rec.roomId);
        return rec;
    }

    async function dropRecord(roomId, messageKey) {
        const rec = await record(roomId, messageKey);
        if (!rec) return;
        for (const h of rec.history || []) await dropImage(h.imageId).catch(() => {});
        await write('records', s => s.delete(recordKey(roomId, messageKey)));
        changed(roomId);
    }

    const meta = key => read('meta', s => s.get(key));
    const setMeta = (key, value) => write('meta', s => (value == null ? s.delete(key) : s.put(value, key)));

    async function usage() {
        try {
            const e = await navigator.storage?.estimate?.();
            return e ? { used: e.usage || 0, quota: e.quota || 0 } : null;
        } catch (_) {
            return null;
        }
    }

    return { saveImage, image, dropImage, record, roomList, everything, saveRecord, dropRecord, meta, setMeta, usage };
})();

// Disk — 만든 삽화를 내 컴퓨터 폴더에도 PNG로 저장.
// 스토리 전용 폴더가 지정돼 있으면 그 스토리 삽화만 전용 폴더에 바로 저장하고,
// 전용 폴더가 없으면 기본 폴더 안의 스토리별 하위 폴더(기본폴더/스토리이름/)에 저장한다.
// 폴더 권한은 브라우저를 다시 열면 다시 물어볼 수 있고, 클릭 직후에만 물을 수 있다.
// 그래서 생성 버튼을 누른 순간 warm()으로 미리 물어 둔다.
const Disk = (() => {
    'use strict';
    const supported = typeof window.showDirectoryPicker === 'function';
    let dir = null;
    let loading = null;
    const storyDirs = new Map();        // storyId → FileSystemDirectoryHandle | null
    const storyLoading = new Map();
    let warnedOnce = false;

    const storyKey = storyId => `folder:story:${storyId}`;

    async function load(storyId = '') {
        if (!loading) loading = Vault.meta('folder').then(h => (dir = h || null)).catch(() => null);
        await loading;
        if (storyId && !storyDirs.has(storyId)) {
            if (!storyLoading.has(storyId)) {
                const p = Vault.meta(storyKey(storyId))
                    .then(h => { storyDirs.set(storyId, h || null); return h || null; })
                    .catch(() => null)
                    .finally(() => { storyLoading.delete(storyId); });
                storyLoading.set(storyId, p);
            }
            await storyLoading.get(storyId);
        }
        return storyId ? storyDirs.get(storyId) || null : dir;
    }

    async function choose(storyId = '') {
        if (!supported) throw new Error('이 브라우저는 폴더 지정을 지원하지 않아요. Chrome·Edge·Whale에서 쓸 수 있어요.');
        const picked = await window.showDirectoryPicker({ id: 'crack-painter', mode: 'readwrite', startIn: 'pictures' });
        if (storyId) {
            storyDirs.set(storyId, picked);
            await Vault.setMeta(storyKey(storyId), picked);
        } else {
            dir = picked;
            loading = Promise.resolve(dir);
            await Vault.setMeta('folder', dir);
        }
        return picked;
    }

    async function clear(storyId = '') {
        if (storyId) {
            storyDirs.set(storyId, null);
            await Vault.setMeta(storyKey(storyId), null);
        } else {
            dir = null;
            loading = Promise.resolve(null);
            await Vault.setMeta('folder', null);
        }
    }

    async function status(storyId = '') {
        const handle = await load(storyId);
        if (!handle) return { set: false };
        let permission = 'prompt';
        try { permission = await handle.queryPermission({ mode: 'readwrite' }); } catch (_) { /* 모름 */ }
        return { set: true, name: handle.name, permission };
    }

    function request(handle) {
        try {
            return handle.queryPermission({ mode: 'readwrite' })
                .then(p => (p === 'granted' ? true : handle.requestPermission({ mode: 'readwrite' }).then(r => r === 'granted')))
                .catch(() => false);
        } catch (_) {
            return Promise.resolve(false);
        }
    }

    /** 클릭 핸들러 안에서 바로 부른다. 권한을 아직 안 줬으면 이때 허용 창이 뜬다. storyId === null 이면 기본 폴더만. */
    function warm(force = false, storyId) {
        if (storyId !== null) {
            const sid = storyId || Site.storyPeek().id;
            if (sid && !storyDirs.has(sid)) load(sid).catch(() => {});
            const dedicated = sid ? storyDirs.get(sid) : null;
            if (dedicated) return request(dedicated);
            if (storyId) return Promise.resolve(false);
        }
        if (!dir || (!force && !Prefs.get().folder?.enabled)) return Promise.resolve(false);
        return request(dir);
    }

    function fileName(title, seed) {
        const d = new Date();
        const two = n => String(n).padStart(2, '0');
        const stamp = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
        return `${stamp}_${Site.safeName(title || 'scene')}_${seed}.png`;
    }

    function download(blob, name) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }

    async function save(blob, { title, seed, story } = {}) {
        const opt = Prefs.get().folder || {};
        const name = fileName(title, seed);
        const st = story || await Site.story();
        const sid = st?.id || '';
        const sname = st?.name || Site.roomTitle();
        await load(sid);

        const dedicated = sid ? storyDirs.get(sid) : null;
        if (dedicated) {
            try {
                if ((await dedicated.queryPermission({ mode: 'readwrite' })) !== 'granted') throw new Error(`'${sname}' 전용 폴더 권한이 없어요. 설정 → 저장 공간에서 「다시 허용」을 눌러 주세요.`);
                const w = await (await dedicated.getFileHandle(name, { create: true })).createWritable();
                await w.write(blob);
                await w.close();
                return { ok: true, where: `${dedicated.name}/${name}` };
            } catch (e) {
                if (!warnedOnce) {
                    warnedOnce = true;
                    Kit.toast({ title: '스토리 폴더에 저장하지 못했어요', body: `${e.message} (브라우저 안에는 저장됐어요)`, kind: 'err', actions: [{ label: '설정 열기', onClick: () => Settings.open('storage') }] });
                }
                return { ok: false };
            }
        }

        if (opt.enabled && dir) {
            try {
                if ((await dir.queryPermission({ mode: 'readwrite' })) !== 'granted') throw new Error('폴더 권한이 없어요. 설정 → 저장 공간에서 「다시 허용」을 눌러 주세요.');
                const perStory = opt.perRoom !== false;
                const target = perStory ? await dir.getDirectoryHandle(sname, { create: true }) : dir;
                const w = await (await target.getFileHandle(name, { create: true })).createWritable();
                await w.write(blob);
                await w.close();
                return { ok: true, where: [dir.name, perStory && sname, name].filter(Boolean).join('/') };
            } catch (e) {
                if (!warnedOnce) {
                    warnedOnce = true;
                    Kit.toast({ title: '폴더에 저장하지 못했어요', body: `${e.message} (브라우저 안에는 저장됐어요)`, kind: 'err', actions: [{ label: '설정 열기', onClick: () => Settings.open('storage') }] });
                }
                return { ok: false };
            }
        }
        if (opt.download) {
            download(blob, sname ? `${sname}_${name}` : name);
            return { ok: true, where: `다운로드/${sname ? `${sname}_${name}` : name}` };
        }
        return { ok: false };
    }

    return { supported, load, choose, clear, status, warm, save, download };
})();

// Kit — 화면 부품: Shadow DOM 무대, 테마, 아이콘, 창, 팝오버, 알림, 크게 보기, 작은 컨트롤.
const Kit = (() => {
    'use strict';

    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const attr = (name, on) => (on ? ` ${name}` : '');

    // 아이콘은 한 벌: 24칸 선 아이콘(굵기 1.8), 색은 글자색을 따른다. 뜻 하나에 그림 하나만 쓴다.
    const svg = (paths, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${paths}</svg>`;
    const icon = {
        art: svg('<path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M4.5 17.5 9 13l3.5 3.5 2-2 5 4.5"/><circle cx="9" cy="8.8" r="1.4"/><path d="M18 2.6l.85 2.05 2.05.85-2.05.85L18 8.4l-.85-2.05-2.05-.85 2.05-.85z" fill="currentColor" stroke-width="1"/>'),
        bolt: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
        again: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
        back: svg('<path d="m15 18-6-6 6-6"/>'),
        next: svg('<path d="m9 18 6-6-6-6"/>'),
        save: svg('<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>'),
        bin: svg('<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>'),
        pen: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
        cog: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2.5a1.6 1.6 0 0 1 1.6 1.3l.2 1.1a7.2 7.2 0 0 1 1.8.8l1-.6a1.6 1.6 0 0 1 2.2.6 1.6 1.6 0 0 1-.2 2.1l-.7.8c.3.6.6 1.2.7 1.8l1.1.2a1.6 1.6 0 0 1 0 3.2l-1.1.2a7.2 7.2 0 0 1-.7 1.8l.7.8a1.6 1.6 0 0 1-2 2.7l-1-.6a7.2 7.2 0 0 1-1.8.8l-.2 1.1a1.6 1.6 0 0 1-3.2 0l-.2-1.1a7.2 7.2 0 0 1-1.8-.8l-1 .6a1.6 1.6 0 0 1-2-2.7l.7-.8a7.2 7.2 0 0 1-.7-1.8l-1.1-.2a1.6 1.6 0 0 1 0-3.2l1.1-.2c.1-.6.4-1.2.7-1.8l-.7-.8a1.6 1.6 0 0 1 2-2.7l1 .6c.6-.3 1.2-.6 1.8-.8l.2-1.1A1.6 1.6 0 0 1 12 2.5z"/>'),
        close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 'stroke-width="3"'),
        add: svg('<path d="M12 5v14M5 12h14"/>'),
        magic: svg('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
        info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.5"/>'),
        warn: svg('<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17v.5"/>'),
        photo: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/>'),
        ref: svg('<rect x="3" y="6" width="14" height="14" rx="2"/><circle cx="7.8" cy="10.8" r="1.4"/><path d="m17 16-3.8-3.8L7 18.5"/><path d="M10 3h9a2 2 0 0 1 2 2v9"/>'),
        key: svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9"/><path d="m17 6 3 3"/><path d="m15 8 2 2"/>'),
        person: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
        palette: svg('<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>'),
        sliders: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
        chat: svg('<path d="M5.2 5h13.6A2.2 2.2 0 0 1 21 7.2v7.4a2.2 2.2 0 0 1-2.2 2.2h-8.4L5.6 20v-3.2h-.4A2.2 2.2 0 0 1 3 14.6V7.2A2.2 2.2 0 0 1 5.2 5Z"/><path d="M8.2 10.9h7.6M8.2 13.5h4.6"/>'),
        disk: svg('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'),
        check: svg('<path d="m5 12 5 5 9-10"/>', 'stroke-width="2.4"'),
        chevron: svg('<path d="m9 6 6 6-6 6"/>', 'stroke-width="2.6"'),
        pin: svg('<path d="m5 12 5 5 9-10"/>', 'stroke-width="3.4"'),
        stack: svg('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
        copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
        dup: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/><path d="M14.5 12v5M12 14.5h5"/>'),
        undo: svg('<path d="M8.5 13.5 4 9l4.5-4.5"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>'),
        dice: svg('<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.8" cy="8.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.2" cy="15.2" r="1.1" fill="currentColor" stroke="none"/>'),
        lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
        unlock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.8"/>'),
        text: svg('<path d="M4 6h16M4 11h9M4 16h6"/><path d="M17.5 11v9"/><path d="m14 16.5 3.5 3.5 3.5-3.5"/>'),
        paste: svg('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>'),
        upload: svg('<path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>')
    };

    // ── 무대 (Shadow DOM) ─────────────────────────────────
    let host = null;
    let stage = null;
    let shell = null;
    let notices = null;

    function mount() {
        if (shell?.isConnected) return shell;
        host = document.createElement('div');
        host.id = 'kp-host';
        const shadow = host.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = SHELL_CSS;
        shell = document.createElement('div');
        shell.className = 'shell';
        stage = document.createElement('div');
        stage.className = 'stage-layer';
        notices = document.createElement('div');
        notices.className = 'notices';
        shell.append(stage, notices);
        shadow.append(style, shell);
        document.body.append(host);
        followTheme();
        const watch = new MutationObserver(followTheme);
        for (const el of [document.body, document.documentElement]) watch.observe(el, { attributes: true, attributeFilter: ['data-theme', 'data-color-mode', 'class'] });
        matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', followTheme);
        return shell;
    }

    function followTheme() {
        if (!shell) return;
        shell.classList.toggle('dark', Site.theme() === 'dark');
        const dcTheme = document.documentElement.getAttribute('data-theme') || 'kuromi';
        shell.setAttribute('data-dc-theme', dcTheme);
    }

    function pageStyle() {
        if (document.getElementById('kp-page-style')) return;
        const st = document.createElement('style');
        st.id = 'kp-page-style';
        st.textContent = PAGE_CSS;
        document.head.append(st);
    }

    // ── 창 ──────────────────────────────────────────────
    const windows = new Map();
    const topWindow = () => [...windows.values()].pop();
    const isTyping = el => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

    // 빨강 = 닫기, 노랑 = 모양만(접어 둘 곳이 없다), 초록 = 화면 가득 채우기
    const trafficLights = () => '<div class="traffic"><i class="t-close" data-light="close" role="button" aria-label="닫기" title="닫기"></i><i class="t-min" aria-hidden="true"></i><i class="t-zoom" data-light="zoom" role="button" aria-label="크게 보기" title="크게 보기"></i></div>';

    const WIN_SIZE_KEY = 'cp_win_sizes_v1';
    const WIN_MINS = { studio: [680, 460], settings: [560, 420], gallery: [560, 420] };
    const RESIZE_DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

    function loadWinSizes() {
        try { return JSON.parse(localStorage.getItem(WIN_SIZE_KEY) || '{}') || {}; } catch (_) { return {}; }
    }
    function saveWinSize(id, w, h) {
        try {
            const all = loadWinSizes();
            all[id] = { w: Math.round(w), h: Math.round(h) };
            localStorage.setItem(WIN_SIZE_KEY, JSON.stringify(all));
        } catch (_) { /* 저장소 차단 무시 */ }
    }

    /** sidebar: 창 위 제목 줄 없이 몸통이 스스로 제목 줄을 그린다(설정 창). */
    function window_({ id, cls = '', title = '', sub = '', sidebar = false, onClose }) {
        mount();
        if (windows.has(id)) {
            const w = windows.get(id);
            w.raise();
            return w;
        }
        const scrim = document.createElement('div');
        scrim.className = 'scrim';
        const el = document.createElement('div');
        el.className = `window ${cls}`;
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', title);
        const edges = RESIZE_DIRS.map(d => `<i class="win-edge is-${d}" data-resize="${d}"></i>`).join('');
        el.innerHTML = `${sidebar ? '' : `
            <header class="chrome" data-drag>
              <div class="chrome-l">${trafficLights()}</div>
              <div class="chrome-c"><b></b><small></small></div>
              <div class="chrome-r"></div><button type="button" class="win-close-x" data-light="close" title="닫기" aria-label="닫기">${icon.close}</button>
            </header>`}<div class="window-body"></div>${edges}`;
        stage.append(scrim, el);

        const [minW, minH] = WIN_MINS[id] || [360, 260];
        if (innerWidth > 760) {
            const saved = loadWinSizes()[id];
            if (saved?.w && saved?.h) {
                el.style.width = `${Math.max(minW, Math.min(innerWidth - 16, saved.w))}px`;
                el.style.height = `${Math.max(minH, Math.min(innerHeight - 16, saved.h))}px`;
            }
        }

        const onKey = ev => {
            if (topWindow() !== win || ev.key !== 'Escape' || ev.target.closest?.('.popover')) return;
            ev.stopPropagation();
            if (closeMenu()) return;
            // 입력하던 중이면 창은 그대로 두고 입력칸에서만 빠져나온다
            const target = ev.composedPath?.()[0];
            if (isTyping(target)) { target.blur(); return; }
            win.close();
        };

        const win = {
            id, el,
            body: el.querySelector('.window-body'),
            title(text, subtitle = '') {
                const b = el.querySelector('.chrome-c b');
                const s = el.querySelector('.chrome-c small');
                if (b) b.textContent = text;
                if (s) { s.textContent = subtitle; s.classList.toggle('hide', !subtitle); }
            },
            right(html) { const r = el.querySelector('.chrome-r'); if (r) r.innerHTML = html; },
            raise() { stage.append(scrim, el); windows.delete(id); windows.set(id, win); },
            close() {
                if (windows.get(id) !== win) return;
                windows.delete(id);
                el.remove();
                scrim.remove();
                document.removeEventListener('keydown', onKey, true);
                onClose?.();
            }
        };
        win.title(title, sub);

        el.addEventListener('click', ev => {
            const light = ev.target.closest('[data-light]')?.dataset.light;
            if (light === 'close') win.close();
            else if (light === 'zoom') el.classList.toggle('is-zoomed');
        });
        scrim.addEventListener('click', () => win.close());
        document.addEventListener('keydown', onKey, true);
        dragByTitle(el);
        resizeByEdges(el, id, minW, minH);
        requestAnimationFrame(() => {
            const r = el.getBoundingClientRect();
            el.style.left = `${Math.max(8, (innerWidth - r.width) / 2)}px`;
            el.style.top = `${Math.max(8, (innerHeight - r.height) / 2 - 10)}px`;
        });
        windows.set(id, win);
        return win;
    }

    function resizeByEdges(el, id, minW, minH) {
        el.addEventListener('pointerdown', ev => {
            const handle = ev.target.closest('[data-resize]');
            if (!handle || ev.button !== 0 || el.classList.contains('is-zoomed') || innerWidth <= 760) return;
            ev.preventDefault();
            ev.stopPropagation();
            const dir = handle.dataset.resize;
            const start = el.getBoundingClientRect();
            const sx = ev.clientX;
            const sy = ev.clientY;
            let moved = false;
            try { handle.setPointerCapture(ev.pointerId); } catch (_) { /* 무시 */ }
            el.classList.add('is-resizing');

            const move = e => {
                const dx = e.clientX - sx;
                const dy = e.clientY - sy;
                moved = true;
                let left = start.left;
                let top = start.top;
                let width = start.width;
                let height = start.height;

                if (dir.includes('e')) {
                    width = Math.min(innerWidth - start.left - 6, Math.max(minW, start.width + dx));
                }
                if (dir.includes('w')) {
                    const maxLeft = start.right - minW;
                    left = Math.max(6, Math.min(maxLeft, start.left + dx));
                    width = start.right - left;
                }
                if (dir.includes('s')) {
                    height = Math.min(innerHeight - start.top - 6, Math.max(minH, start.height + dy));
                }
                if (dir.includes('n')) {
                    const maxTop = start.bottom - minH;
                    top = Math.max(6, Math.min(maxTop, start.top + dy));
                    height = start.bottom - top;
                }

                el.style.left = `${left}px`;
                el.style.top = `${top}px`;
                el.style.width = `${width}px`;
                el.style.height = `${height}px`;
            };

            const up = () => {
                el.classList.remove('is-resizing');
                removeEventListener('pointermove', move);
                removeEventListener('pointerup', up);
                removeEventListener('pointercancel', up);
                if (moved) {
                    const r = el.getBoundingClientRect();
                    saveWinSize(id, r.width, r.height);
                }
            };
            addEventListener('pointermove', move);
            addEventListener('pointerup', up);
            addEventListener('pointercancel', up);
        });
    }

    function dragByTitle(el) {
        const interactive = 'button, input, select, textarea, a, .traffic, .segmented';
        el.addEventListener('pointerdown', ev => {
            if (!ev.target.closest('[data-drag]') || ev.target.closest(interactive) || el.classList.contains('is-zoomed') || innerWidth <= 760) return;
            const r = el.getBoundingClientRect();
            const ox = ev.clientX - r.left;
            const oy = ev.clientY - r.top;
            const move = e => {
                el.style.left = `${Math.min(innerWidth - 80, Math.max(120 - r.width, e.clientX - ox))}px`;
                el.style.top = `${Math.min(innerHeight - 40, Math.max(0, e.clientY - oy))}px`;
            };
            const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
            addEventListener('pointermove', move);
            addEventListener('pointerup', up);
        });
        el.addEventListener('dblclick', ev => {
            if (ev.target.closest('[data-drag]') && !ev.target.closest(interactive)) el.classList.toggle('is-zoomed');
        });
    }

    // ── 누른 자리에서 한 번 더 눌러 확인 (3초 안) ─────────────
    function confirmTap(btn, label = '한 번 더') {
        if (btn.dataset.armed) {
            clearTimeout(btn.kpTimer);
            delete btn.dataset.armed;
            btn.classList.remove('is-armed');
            btn.innerHTML = btn.kpHtml;
            return true;
        }
        btn.dataset.armed = '1';
        btn.kpHtml = btn.innerHTML;
        btn.classList.add('is-armed');
        btn.innerHTML = `${icon.bin}<span>${esc(label)}</span>`;
        btn.kpTimer = setTimeout(() => {
            delete btn.dataset.armed;
            btn.classList.remove('is-armed');
            btn.innerHTML = btn.kpHtml;
        }, 3000);
        return false;
    }

    // ── 팝오버 ──────────────────────────────────────────
    let popover = null;
    function closeMenu() {
        const el = popover;
        if (!el) return false;
        popover = null;
        el.remove();
        el.kpCancel?.();
        return true;
    }

    function showPopover(anchor, cls, html) {
        closeMenu();
        mount();
        const el = document.createElement('div');
        el.className = `popover ${cls}`;
        el.innerHTML = html;
        stage.append(el);
        const a = anchor.getBoundingClientRect();
        const p = el.getBoundingClientRect();
        el.style.left = `${Math.max(8, Math.min(innerWidth - p.width - 8, a.left))}px`;
        el.style.top = `${a.bottom + 4 + p.height > innerHeight ? Math.max(8, a.top - p.height - 4) : a.bottom + 4}px`;
        popover = el;
        return el;
    }

    // 팝오버 바깥을 누르면 닫는다 (여는 클릭은 건너뛰도록 다음 틱부터)
    function closeOnOutside(el, onOutside) {
        setTimeout(() => {
            const off = ev => {
                if (popover === el && ev.composedPath().includes(el)) return;
                document.removeEventListener('pointerdown', off, true);
                if (popover === el) onOutside();
            };
            document.addEventListener('pointerdown', off, true);
        });
    }

    /** items: [{label, sub, value} | {header} | {sep:true}] */
    function menu(anchor, items, onPick) {
        const el = showPopover(anchor, '', items.map((it, i) => {
            if (it.sep) return '<hr>';
            if (it.header) return `<div class="popover-head">${esc(it.header)}</div>`;
            return `<button data-i="${i}"><span class="fill">${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span></button>`;
        }).join(''));
        el.addEventListener('click', ev => {
            const i = ev.target.closest('button')?.dataset.i;
            if (i == null) return;
            closeMenu();
            onPick(items[Number(i)]);
        });
        closeOnOutside(el, closeMenu);
    }

    /** 작은 이름 입력 팝오버 → 입력값 또는 null */
    function ask(anchor, { title = '', placeholder = '', value = '', ok = '저장' } = {}) {
        return new Promise(resolve => {
            const el = showPopover(anchor, 'popover-ask', `${title ? `<div class="popover-head">${esc(title)}</div>` : ''}
                <div class="line"><input class="input" placeholder="${esc(placeholder)}" value="${esc(value)}"><button class="button is-primary" data-ok>${esc(ok)}</button></div>`);
            const input = el.querySelector('input');
            let answered = false;
            const answer = v => {
                if (answered) return;
                answered = true;
                if (popover === el) closeMenu();
                resolve(v);
            };
            el.kpCancel = () => answer(null);
            input.focus();
            input.addEventListener('keydown', ev => {
                if (ev.key === 'Enter') { ev.preventDefault(); answer(input.value.trim() || null); }
                if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); answer(null); }
            });
            el.querySelector('[data-ok]').addEventListener('click', () => answer(input.value.trim() || null));
            closeOnOutside(el, () => answer(null));
        });
    }

    // ── 알림 ─────────────────────────────────────────────
    /** toast({ title, body, kind:'info'|'ok'|'err', progress, actions:[{label, primary, onClick}], timeout, onDismiss }) */
    function toast(opts) {
        mount();
        const el = document.createElement('div');
        el.className = 'notice';
        let timer = 0;
        const handle = { el, update, close };

        function update(more = {}) {
            Object.assign(opts, more);
            const kind = opts.kind || 'info';
            const badge = kind === 'err' ? ['is-err', icon.warn] : kind === 'ok' ? ['is-ok', icon.check] : ['', icon.info];
            const acts = opts.actions || [];
            el.innerHTML = `
              <div class="notice-icon ${badge[0]}">${badge[1]}</div>
              <div class="notice-text"><b>${esc(opts.title || '크랙 페인터')}</b>${opts.body ? `<p>${esc(opts.body)}</p>` : ''}
                ${opts.progress ? '<div class="notice-progress"><i></i></div>' : ''}
                ${acts.length ? `<div class="notice-acts">${acts.map((a, i) => `<button class="button${a.primary ? ' is-primary' : ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}
              </div>
              <button class="iconbutton is-small notice-x" data-x title="닫기">${icon.close}</button>`;
            clearTimeout(timer);
            const stay = opts.progress || acts.length;
            const ms = opts.timeout ?? (stay ? 0 : kind === 'err' ? 7000 : 3200);
            if (ms) timer = setTimeout(close, ms);
        }

        function close() {
            clearTimeout(timer);
            el.classList.add('is-leaving');
            setTimeout(() => el.remove(), 200);
        }

        el.addEventListener('click', ev => {
            if (ev.target.closest('[data-x]')) { opts.onDismiss?.(); close(); return; }
            const i = ev.target.closest('[data-i]')?.dataset.i;
            if (i == null) return;
            const a = opts.actions[Number(i)];
            if (a.keepOpen !== true) close();
            a.onClick?.();
        });
        update();
        notices.prepend(el);
        return handle;
    }

    let activeLightboxClose = null;
    function lightbox(src) {
        mount();
        activeLightboxClose?.();
        const el = document.createElement('div');
        el.className = 'fullview';
        const img = document.createElement('img');
        img.alt = '';
        img.src = src;
        el.append(img);
        const leave = () => { if (activeLightboxClose === leave) activeLightboxClose = null; el.remove(); document.removeEventListener('keydown', onKey, true); };
        activeLightboxClose = leave;
        const onKey = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); leave(); } };
        el.addEventListener('click', leave);
        document.addEventListener('keydown', onKey, true);
        stage.append(el);
    }

    // ── 작은 컨트롤 (HTML 문자열) ──────────────────────────
    const spinner = () => `<div class="spinner">${Array.from({ length: 8 }, (_, i) => `<i style="transform:rotate(${i * 45}deg);animation-delay:${(i - 8) / 8}s"></i>`).join('')}</div>`;

    const seg = (name, choices, value, cls = '') => `<div class="segmented ${cls}" data-seg="${esc(name)}">${choices.map(([v, label]) => `<button type="button" data-v="${esc(v)}"${String(v) === String(value) ? ' class="is-on"' : ''}>${esc(label)}</button>`).join('')}</div>`;

    const options = (choices, value) => choices.map(([v, label]) => `<option value="${esc(v)}"${attr('selected', String(v) === String(value))}>${esc(label)}</option>`).join('');

    const toggle = (name, on) => `<label class="toggle"><input type="checkbox" data-sw="${esc(name)}"${attr('checked', on)}><span></span></label>`;

    function hasOpenOverlay() {
        return Boolean(popover || activeLightboxClose || windows.size > 0);
    }
    function closeTopOverlay() {
        if (closeMenu()) return true;
        if (activeLightboxClose) { activeLightboxClose(); return true; }
        const top = topWindow();
        if (top) { top.close(); return true; }
        return false;
    }
    return { esc, icon, trafficLights, mount, followTheme, pageStyle, window: window_, windows, menu, closeMenu, confirmTap, ask, toast, lightbox, spinner, seg, options, toggle, hasOpenOverlay, closeTopOverlay };
})();

// Engine — 분석 → 생성 → 기록 저장 흐름과 오류 안내.
const Engine = (() => {
    'use strict';
    const HISTORY_LIMIT = 20;              // 답변 하나에 남기는 그림 수
    const running = new Map();             // messageKey → { controller }
    const copy = v => JSON.parse(JSON.stringify(v ?? null));

    // ── 그림 주소 (Blob URL) ───────────────────────────
    const urls = new Map();
    async function imageUrl(id) {
        if (!id) return '';
        if (!urls.has(id)) {
            const blob = await Vault.image(id);
            if (!blob) return '';
            urls.set(id, URL.createObjectURL(blob));
        }
        return urls.get(id);
    }
    function forget(id) {
        if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
        urls.delete(id);
    }
    function forgetAll() {
        for (const u of urls.values()) URL.revokeObjectURL(u);
        urls.clear();
    }

    // ── 지금 방의 기록 (다른 탭이 바꾸면 BroadcastChannel로 알림이 온다) ──
    let book = { roomId: null, map: new Map(), loading: null };
    function records(roomId = Site.room()) {
        if (book.roomId !== roomId || !book.loading) {
            const b = { roomId, map: new Map(), loading: null };
            b.loading = Vault.roomList(roomId)
                .then(list => { for (const r of list) b.map.set(r.messageKey, r); return b.map; })
                .catch(() => b.map);
            book = b;
        }
        return book.loading;
    }
    Prefs.subscribe(what => {
        if (what === `records:${book.roomId}`) {
            book.loading = null;
            records().then(() => Inline.scan());
        }
        if (what === 'settings') Studio.prefsChanged();
    });

    // ── 오류 ───────────────────────────────────────────
    function report(err, title = '실패했어요') {
        if (err?.name === 'AbortError') { Kit.toast({ title: '취소했어요' }); return; }
        console.error('[크랙 페인터]', err, err?.diag || '');
        const actions = [];
        if (err?.pane) actions.push({ label: '설정 열기', primary: true, onClick: () => Settings.open(err.pane) });
        if (err?.diag || err?.body) actions.push({ label: '자세히', onClick: () => details(title, err) });
        Kit.toast({ title, body: err?.message || String(err), kind: 'err', actions, timeout: actions.length ? 0 : 8000 });
    }

    // 서버 원문과 보낸 요청 요약 (키는 넣지 않는다)
    function details(title, err) {
        const text = [
            `[${err.service || '오류'}] HTTP ${err.status || '-'}`,
            err.message,
            '',
            '── 서버 응답 원문 ──',
            String(err.body || '(없음)').slice(0, 3000),
            ...(err.diag ? ['', '── 보낸 요청 요약 ──', err.diag] : [])
        ].join('\n');
        const w = Kit.window({ id: 'error-detail', cls: 'errors', title: '오류 자세히', sub: title });
        w.body.innerHTML = `<div class="errors-text scroll"><pre>${Kit.esc(text)}</pre></div>
          <div class="errors-foot line"><span class="dim small fill">API 키는 들어 있지 않아요.</span><button class="button is-primary" data-copy>복사</button></div>`;
        w.body.querySelector('[data-copy]').addEventListener('click', async ev => {
            try { await navigator.clipboard.writeText(text); ev.target.textContent = '복사했어요'; } catch (_) { ev.target.textContent = '복사하지 못했어요'; }
        });
    }

    // ── 분석 ───────────────────────────────────────────
    /** 그릴 인원: 이 방 설정이 있으면 그것, 없으면 전체 설정. 1명일 때 그릴 인물(focus)은 방 설정. */
    function castFor(roomId, s = Prefs.get()) {
        const r = s.rooms?.[roomId] || {};
        const setting = r.people && r.people !== 'default' ? r.people : s.scene.people;
        const chars = Prefs.cast(roomId, s);
        return { people: setting === 'auto' ? 0 : Number(setting) || 0, focus: chars.find(c => c.id === r.focus) || null, chars };
    }

    function limit(state, people, focus) {
        if (!people) return state;
        if (focus) {
            const at = state.chars.findIndex(c => c.id === focus.id);
            if (at > 0) state.chars.unshift(...state.chars.splice(at, 1));
        }
        state.chars.forEach((c, i) => { if (i >= people) c.enabled = false; });
        return state;
    }

    function cameraFor(roomId, s = Prefs.get()) {
        const r = s.rooms?.[roomId] || {};
        return r.camera && r.camera !== 'default' ? r.camera : (s.scene.camera || 'pov');
    }

    function inputFor(markdown, { fixedParagraph, request } = {}) {
        const s = Prefs.get();
        const roomId = Site.room();
        const { people, focus, chars } = castFor(roomId, s);
        return {
            people, focus, characters: chars, allCharacters: s.characters,
            note: s.rooms?.[roomId]?.note || '',
            context: Site.history(markdown, Number(s.ui.contextTurns) || 4),
            paragraphs: Site.paragraphs(markdown),
            fixedParagraph, request,
            camera: cameraFor(roomId, s)
        };
    }

    async function analyze(markdown, opts = {}, signal) {
        const s = Prefs.get();
        const input = inputFor(markdown, opts);
        if (!input.paragraphs.length) throw new Error('이 답변에서 문단을 찾지 못했어요.');
        const style = Prefs.styleFor('', s);
        if (s.analyzer.provider === 'none') {
            // 분석 AI 없이: 등록 인물만 넣은 빈 장면. 장면 태그는 스튜디오에서 직접 쓴다.
            const who = input.focus ? [input.focus] : input.characters;
            const plan = { insertAfterParagraph: input.paragraphs.length - 1, characters: who.map(c => ({ id: c.id, name: c.name })) };
            return Plan.applyCamera(limit(Plan.toState(plan, input.characters, style), input.people || 1, input.focus), input.camera);
        }
        const plan = await Analyst.run(input, { prefs: s, keys: Prefs.keys(), signal });
        const state = Plan.applyCamera(limit(Plan.clean(Plan.toState(plan, input.characters, style, s.characters)), input.people, input.focus), input.camera);
        state.paragraph = Number.isInteger(opts.fixedParagraph) ? opts.fixedParagraph : Math.min(state.paragraph, input.paragraphs.length - 1);
        return state;
    }

    /** 현재 스튜디오 프롬프트를 AI 수정 요청으로 다듬는다 (기존 인물·외형·스타일·문단 위치 유지). */
    async function refine(currentState, request, signal) {
        const s = Prefs.get();
        if (s.analyzer.provider === 'none') throw Object.assign(new Error('장면 분석 AI가 꺼져 있어요. 설정 → 연결에서 AI를 켜 주세요.'), { pane: 'api' });
        const roomId = Site.room();
        const { people, focus, chars } = castFor(roomId, s);
        const camera = cameraFor(roomId, s);
        const plan = await Analyst.refine({
            state: currentState,
            request,
            characters: chars.length ? chars : s.characters.slice(0, 20),
            note: s.rooms?.[roomId]?.note || '',
            camera
        }, { prefs: s, keys: Prefs.keys(), signal });

        // 기존 스튜디오 캐릭터의 id·외형·UC를 우선 보존하고 행동·표정·문장·의상 변경만 반영
        const prevChars = currentState?.chars || [];
        const lib = [...prevChars.map(c => ({ id: c.id, name: c.name, aliases: c.aliases || [], look: c.look, outfit: '', uc: c.uc || '' })), ...chars];
        const next = Plan.toState(plan, lib, currentState?.style || s.style, s.characters);
        next.chars = next.chars.map(c => {
            const matchedPrev = prevChars.find(p => p.id === c.id || (p.name && p.name === c.name));
            if (matchedPrev) {
                const rawItem = (plan.characters || []).find(it => it.id === matchedPrev.id || it.name === matchedPrev.name);
                const outfitMode = String(rawItem?.outfit?.mode || 'keep').toLowerCase();
                const saved = s.characters.find(x => x.id === matchedPrev.id);
                const nextLook = outfitMode === 'keep'
                    ? matchedPrev.look
                    : saved ? Plan.dress(saved, rawItem?.outfit, c.action) : c.look;
                return {
                    ...matchedPrev,
                    look: nextLook,
                    action: c.action,
                    caption: c.caption,
                    position: c.position || matchedPrev.position,
                    enabled: matchedPrev.enabled !== false
                };
            }
            return c;
        });
        next.paragraph = currentState?.paragraph ?? 0;
        next.scene.count = currentState?.scene?.count || '';
        next.neg = currentState?.neg || '';
        let keptRefs = typeof Refs !== 'undefined' ? Refs.list(currentState?.refs) : [];
        if (typeof Refs !== 'undefined') {
            for (const c of next.chars) {
                if (c.source === 'saved' && !prevChars.some(p => p.id === c.id)) {
                    const saved = s.characters.find(x => x.id === c.id);
                    if (saved?.refs?.length) keptRefs = Refs.syncChar(keptRefs, '', saved);
                }
            }
        }
        next.refs = keptRefs;
        return Plan.applyCamera(limit(Plan.clean(next), people, focus), camera);
    }

    // ── 생성 → 저장 → 채팅에 표시 ───────────────────────
    async function generate({ roomId, messageKey, markdown, state, model, gen, signal }) {
        const assembled = Compose.build(state, model, gen);
        if (!assembled.base && !assembled.chars.length) throw new Error('프롬프트가 비어 있어요.');
        const story = await Site.story();
        const { blob, seed } = await Nai.draw({ assembled, gen, apiKey: Prefs.keys().naiKey, seed: gen.seed, signal });
        const imageId = await Vault.saveImage(blob);
        Disk.save(blob, { title: state.title, seed, story }).catch(() => {});

        const rec = (await Vault.record(roomId, messageKey)) || { roomId, messageKey, history: [], index: 0 };
        rec.paragraph = state.paragraph ?? rec.paragraph ?? 0;
        rec.title = state.title || rec.title || '';
        const here = roomId === Site.room();
        if (here) rec.roomName = story.name || Site.roomTitle();
        rec.history.push({
            imageId, seed, model, gen: copy(gen), state: copy(state),
            sent: {
                base: assembled.base,
                negative: Nai.negative(assembled.baseNeg, model, gen.ucPreset),
                chars: assembled.chars.map(({ name, prompt, uc }) => ({ name, prompt, uc })),
                refs: (assembled.refs || []).map(({ name, mode, strength, fidelity }) => ({ name, mode, strength, fidelity }))
            },
            createdAt: Date.now()
        });
        while (rec.history.length > HISTORY_LIMIT) {
            const oldest = rec.history.shift();
            await Vault.dropImage(oldest.imageId).catch(() => {});
            forget(oldest.imageId);
        }
        rec.index = rec.history.length - 1;
        await Vault.saveRecord(rec);
        (await records(roomId)).set(messageKey, rec);
        if (here) {
            const md = markdown?.isConnected ? markdown : Site.byKey(messageKey);
            if (md) await Inline.render(md, rec);
        }
        return { rec, blob, seed, assembled };
    }

    const genPrefs = () => { const s = Prefs.get(); return { model: s.model, gen: { ...s.gen } }; };

    /** 시작 전에 필요한 키가 다 있는지. 없으면 설정의 그 칸을 바로 연다. */
    function ready() {
        const s = Prefs.get();
        const k = Prefs.keys();
        const need = [];
        if (!k.naiKey) need.push('NovelAI 토큰');
        if (s.analyzer.provider === 'openrouter' && !k.openrouterKey) need.push('OpenRouter 키');
        if (s.analyzer.provider === 'gemini' && !k.geminiKey) need.push('Gemini 키');
        if (s.analyzer.provider === 'claude' && !k.claudeKey) need.push('Claude 키');
        if (s.analyzer.provider === 'deepseek' && !k.deepseekKey) need.push('DeepSeek 키');
        if (!need.length) return true;
        Settings.open('api');
        Kit.toast({ title: '시작하려면 키가 필요해요', body: `빠진 것: ${need.join(', ')}. 분석 AI 없이 쓰려면 '사용할 AI'를 '안 씀'으로 바꾸세요.`, timeout: 7000 });
        return false;
    }

    /** 스튜디오의 엑스트라 칸을 등록 인물로 저장하고 이 방에서 켠다 → 새 id */
    function adopt(slot) {
        const id = Prefs.newId('ch');
        const roomId = Site.room();
        Prefs.edit(d => {
            d.characters.push({ id, name: slot.name, aliases: [], look: slot.look || '', outfit: '', uc: slot.uc || '' });
            if (roomId) { const r = Prefs.room(d, roomId); r.chars = [...new Set([...(r.chars || []), id])]; }
        });
        return id;
    }

    function begin(messageKey) {
        const controller = new AbortController();
        running.set(messageKey, { controller });
        return controller;
    }

    /** ⚡ 바로 생성: 분석과 생성을 알림 하나로 */
    async function quick(markdown) {
        if (!ready()) return;
        const roomId = Site.room();
        const messageKey = Site.keyOf(markdown);
        if (running.has(messageKey)) { Kit.toast({ title: '이미 만들고 있어요', body: '이 답변의 삽화를 생성하는 중이에요.' }); return; }
        Disk.warm();
        const controller = begin(messageKey);
        Inline.markRunning(messageKey, true);
        const t = Kit.toast({ title: '장면 분석 중', body: '어떤 순간을 그릴지 고르고 있어요.', progress: true, actions: [{ label: '취소', onClick: () => controller.abort() }] });
        try {
            const state = await analyze(markdown, {}, controller.signal);
            const gp = genPrefs();
            const spec = Nai.formatGen(gp.gen, gp.model, { short: true });
            t.update({ title: '그리는 중', body: `${state.title ? `${state.title} · ` : ''}${spec}` });
            const count = Math.max(1, Math.min(4, Number(gp.gen?.batchCount) || 1));
            let lastRes = null;
            for (let bi = 0; bi < count; bi++) {
                if (count > 1) t.update({ title: `그리는 중 (${bi + 1}/${count})`, body: `${state.title ? `${state.title} · ` : ''}${spec}` });
                const stepGen = bi === 0 ? gp.gen : { ...gp.gen, seed: '' };
                lastRes = await generate({ roomId, messageKey, markdown, state, model: gp.model, gen: stepGen, signal: controller.signal });
            }
            const { assembled } = lastRes;
            t.close();
            const b = assembled.budget;
            const warns = [];
            if (b.over) warns.push(`긍정 토큰 초과(${b.used}/${b.limit})`);
            if (b.neg?.over) warns.push(`네거티브 토큰 초과(${b.neg.used}/${b.neg.limit})`);
            if (b.syntaxErrors?.length) warns.push(`가중치(::) 문법 오류 ${b.syntaxErrors.length}건`);
            Kit.toast({
                title: warns.length ? '삽화 완성 (프롬프트 확인 필요)' : '삽화 완성',
                body: [state.title, warns.length ? `⚠ ${warns.join(' · ')}` : ''].filter(Boolean).join(' · '),
                kind: warns.length ? 'info' : 'ok',
                timeout: warns.length ? 6500 : 3200
            });
        } catch (err) {
            t.close();
            report(err, '삽화를 만들지 못했어요');
        } finally {
            running.delete(messageKey);
            Inline.markRunning(messageKey, false);
        }
    }

    /** ↻ 지금 보이는 그림의 프롬프트 그대로, 시드만 새로 */
    async function reroll(messageKey) {
        if (running.has(messageKey)) return;
        const roomId = Site.room();
        const rec = (await records(roomId)).get(messageKey);
        const shown = rec?.history?.[rec.index];
        if (!shown) return;
        Disk.warm();
        const controller = begin(messageKey);
        Inline.busy(messageKey, true);
        try {
            const curStyle = Prefs.styleFor();
            const freshState = { ...copy(shown.state), style: { pos: curStyle.pos, neg: curStyle.neg } };
            if (typeof Refs !== 'undefined') {
                freshState.refs = Array.isArray(shown.state?.refs)
                    ? Refs.syncStyle(shown.state.refs, curStyle.refs)
                    : Refs.collect(curStyle.refs, Prefs.get().characters.filter(c => (freshState.chars || []).some(sc => sc.id === c.id)));
            }
            const gp = genPrefs();
            const useModel = shown.model && Models.ALL[shown.model] ? shown.model : gp.model;
            await generate({ roomId, messageKey, markdown: Site.byKey(messageKey), state: freshState, model: useModel, gen: { ...gp.gen, ...(shown.gen || {}), seed: '' }, signal: controller.signal });
        } catch (err) {
            report(err, '리롤 실패');
        } finally {
            running.delete(messageKey);
            Inline.busy(messageKey, false);
        }
    }

    /** 기록에서 그림 한 장 지우기. 마지막 장이면 기록째 지운다. */
    async function removeShot(roomId, messageKey, index) {
        // 다른 방 기록(갤러리 '전체')을 지울 때는 지금 방 캐시를 건드리지 않는다
        const map = roomId === Site.room() ? await records(roomId) : null;
        const rec = map?.get(messageKey) || (await Vault.record(roomId, messageKey));
        if (!rec) return;
        const [gone] = rec.history.splice(index, 1);
        if (gone) { await Vault.dropImage(gone.imageId).catch(() => {}); forget(gone.imageId); }
        if (!rec.history.length) {
            await Vault.dropRecord(roomId, messageKey);
            map?.delete(messageKey);
            Inline.figureOf(messageKey)?.remove();
        } else {
            rec.index = Math.min(rec.index, rec.history.length - 1);
            await Vault.saveRecord(rec);
            const md = Site.byKey(messageKey);
            if (md) Inline.render(md, rec);
        }
        Studio.recordChanged(messageKey);
    }

    function downloadShot(blob, title, seed) {
        Disk.download(blob, `crack-painter_${(title || 'scene').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40)}_${seed}.png`);
    }

    return { running, copy, imageUrl, forgetAll, records, report, analyze, refine, generate, genPrefs, ready, adopt, begin, quick, reroll, removeShot, downloadShot };
})();

// Studio — 답변 하나를 분석해서 칸별로 확인·수정하고 그린다.
// 오른쪽 칸 구성이 NAI 요청 모양 그대로다:
//   상단 고정 바     = Steps · Guidance · Rescale · 샘플러 · 노이즈 · 퀄리티 · UC · 좌표 (항상 노출)
//   베이스 프롬프트   = 스타일(평소 1줄 접힘) + 장면(AI)    → base_caption
//   캐릭터 프롬프트   = 인물마다 한 칸                      → char_captions[]
//   하단 고정 푸터   = 중요 경고 + 긍정/네거티브 2줄 토큰 게이지 + 해상도·시드 고정·생성
const Studio = (() => {
    'use strict';
    const { esc, icon } = Kit;

    let s = null;                 // 열린 스튜디오 하나
    const drafts = new Map();     // 실수로 닫아도 고치던 내용을 메시지별로 기억
    let subCache = null;          // { tierName, active, anlas, delta }
    let subFetching = false;

    const busy = () => Boolean(s && s.phase !== 'idle');
    const v5 = () => Models.isV5(s.model);
    const swatch = i => `k-${i % 6}`;

    const GEN_COMPARE_KEYS = ['size', 'steps', 'scaleV5', 'scaleV45', 'rescaleV5', 'rescaleV45', 'sampler', 'noise', 'ucPreset', 'qualityV45', 'qualityV5', 'useCoords'];
    const PANEL_W_KEY = 'cp_studio_panel_w';
    const DEFAULT_PANEL_W = 484;

    function loadPanelW() {
        try { const n = Number(localStorage.getItem(PANEL_W_KEY)); return Number.isFinite(n) && n >= 360 ? n : 0; } catch (_) { return 0; }
    }
    function savePanelW(w) {
        try { if (w) localStorage.setItem(PANEL_W_KEY, String(Math.round(w))); else localStorage.removeItem(PANEL_W_KEY); } catch (_) { /* 무시 */ }
    }

    function isGenDirty() {
        if (!s) return false;
        const p = Prefs.get();
        if (s.model !== p.model) return true;
        return GEN_COMPARE_KEYS.some(k => String(s.gen[k] ?? '') !== String(p.gen[k] ?? ''));
    }

    function anlasHtml() {
        if (subFetching && !subCache) return `<span class="anlas-dot"></span><span>Anlas…</span>`;
        if (!subCache) return `<span>Anlas 확인</span>`;
        const v5Low = subCache.freeHigh !== null && subCache.freeHigh <= 3;
        const warn = !subCache.active || subCache.anlas < 100 || v5Low;
        const delta = subCache.delta ? `<span class="anlas-delta">(${subCache.delta > 0 ? `+${subCache.delta}` : subCache.delta})</span>` : '';
        const v5Txt = subCache.freeHigh !== null ? ` · V5배터리 ${subCache.freeHigh}` : '';
        return `<span class="anlas-dot"></span><span class="anlas-tier">${esc(subCache.tierName)} ·</span><span>${subCache.anlas.toLocaleString()} Anlas${esc(v5Txt)}</span>${delta}${warn && !subCache.active ? '<span>(비활성)</span>' : ''}`;
    }

    function paintHeaderRight() {
        if (!s?.win) return;
        const warn = subCache && (!subCache.active || subCache.anlas < 100);
        s.win.right(`
            <button type="button" class="anlas-pill${warn ? ' is-warn' : ''}" data-do="refresh-anlas" data-anlas title="NovelAI 구독 등급 · 남은 Anlas (클릭하면 새로고침)">${anlasHtml()}</button>
            <select class="dropdown" data-model style="width:auto">${Kit.options(Models.list().map(m => [m.id, `NAI ${m.label}`]), s.model)}</select>
            <button class="iconbutton" data-do="gallery" title="삽화 갤러리">${icon.photo}</button>
            <button class="iconbutton" data-do="settings" title="설정">${icon.cog}</button>`);
    }

    async function refreshAnlas(toastOnDone = false) {
        const key = Prefs.keys().naiKey;
        if (!key || subFetching) return;
        subFetching = true;
        const pill = s?.win?.el.querySelector('[data-anlas]');
        if (pill && !subCache) pill.innerHTML = anlasHtml();
        try {
            const prev = subCache?.anlas;
            const next = await Nai.subscription(key);
            if (next) {
                const delta = prev != null && prev !== next.anlas ? next.anlas - prev : (toastOnDone ? 0 : subCache?.delta || 0);
                subCache = { ...next, delta };
                if (toastOnDone) Kit.toast({ title: `${next.tierName} · ${next.anlas.toLocaleString()} Anlas`, kind: 'ok', body: next.active ? 'NovelAI 구독 잔액을 새로고침했어요.' : '구독이 비활성 상태예요.' });
            }
        } catch (err) {
            if (toastOnDone) Engine.report(err, 'Anlas 조회 실패');
        } finally {
            subFetching = false;
            paintHeaderRight();
        }
    }

    function open(markdown) {
        const messageKey = Site.keyOf(markdown);
        const existing = Kit.windows.get('studio');
        if (s && existing && s.messageKey === messageKey) { existing.raise(); return; }
        if (s) existing?.close();
        const p = Prefs.get();
        s = {
            roomId: Site.room(), messageKey, markdown,
            paragraphs: Site.paragraphs(markdown),
            state: null, model: p.model, gen: { ...p.gen, seed: '' },
            seedLocked: false, showStyle: false,
            styleEdited: false, dirty: false, restored: false, showMore: false,
            phase: 'idle', phaseText: '', error: '', controller: null,
            rec: null, view: -1, request: ''
        };
        const me = s;
        s.win = Kit.window({
            id: 'studio', cls: 'studio', title: '삽화 스튜디오',
            onClose: () => {
                if (me.phase === 'analyzing') me.controller?.abort();
                if (me.state && me.dirty) {
                    drafts.set(me.messageKey, {
                        state: Engine.copy(me.state),
                        model: me.model,
                        gen: { ...me.gen },
                        seedLocked: me.seedLocked,
                        styleEdited: me.styleEdited
                    });
                }
                if (s === me) s = null;
            }
        });
        const savedPanelW = loadPanelW();
        if (savedPanelW) s.win.el.style.setProperty('--panel-w', `${savedPanelW}px`);
        paintHeaderRight();
        wire(s.win.el);
        refreshAnlas(false);
        start(s);
    }

    async function start(me) {
        me.rec = (await Engine.records(me.roomId)).get(me.messageKey) || null;
        if (s !== me) return;
        const shots = me.rec?.history || [];
        if (shots.length) me.view = me.rec.index;
        const draft = drafts.get(me.messageKey);
        if (draft) {
            Object.assign(me, {
                state: draft.state,
                model: draft.model || me.model,
                seedLocked: Boolean(draft.seedLocked),
                styleEdited: draft.styleEdited,
                dirty: true,
                restored: true
            });
            me.gen = { ...me.gen, ...draft.gen };
            paintHeaderRight();
            draw();
        } else if (shots.length) {
            const shown = shots[me.rec.index];
            const curStyle = Prefs.styleFor();
            me.state = Engine.copy(shown.state);
            me.state.style = { pos: curStyle.pos, neg: curStyle.neg };
            me.state.refs = Array.isArray(shown.state?.refs)
                ? Refs.syncStyle(shown.state.refs, curStyle.refs)
                : Refs.collect(curStyle.refs, Prefs.get().characters.filter(c => (me.state.chars || []).some(sc => sc.id === c.id)));
            if (shown.model && Models.ALL[shown.model]) me.model = shown.model;
            if (shown.gen) me.gen = { ...me.gen, ...shown.gen, seed: '' };
            paintHeaderRight();
            draw();
        } else {
            const az = Prefs.get().analyzer;
            if (!az || az.provider === 'none' || az.autoOnStudio === 'off') {
                me.state = Plan.toState({ insertAfterParagraph: 0 }, Prefs.cast(me.roomId), Prefs.styleFor());
                draw();
            } else {
                draw();
                analyze();
            }
        }
    }

    // ── 동작 ───────────────────────────────────────────
    async function analyze(opts = {}) {
        const me = s;
        if (!me || busy()) return;
        me.controller = new AbortController();
        Object.assign(me, { phase: 'analyzing', phaseText: opts.request ? '요청을 반영해 다시 고르는 중' : '어떤 순간을 그릴지 고르는 중', error: '' });
        draw();
        try {
            const before = me.state;
            const next = await Engine.analyze(me.markdown, opts, me.controller.signal);
            if (s !== me) return;
            if (before && me.styleEdited) {
                next.style = before.style;   // 손본 스타일은 재분석해도 남긴다
                next.refs = Refs.syncStyle(next.refs, (before.refs || []).filter(r => r.source === 'style'));
            }
            if (before?.refs?.length) {
                const sceneOnly = before.refs.filter(r => r.source === 'scene');
                if (sceneOnly.length) next.refs = [...(next.refs || []), ...sceneOnly];
            }
            Object.assign(me, { state: next, request: '', dirty: true, restored: false });
        } catch (err) {
            if (s !== me) return;
            if (err?.name !== 'AbortError') { me.error = err.message; Engine.report(err, '장면을 분석하지 못했어요'); }
            if (!me.state) me.state = Plan.toState({ insertAfterParagraph: 0 }, Prefs.cast(me.roomId), Prefs.styleFor());
        } finally {
            if (s === me) { Object.assign(me, { phase: 'idle', controller: null }); draw(); }
        }
    }

    async function refine(andGenerate = false) {
        const me = s;
        if (!me || busy()) return;
        const request = me.request.trim();
        if (!request) {
            Kit.toast({ title: '원하는 수정 내용을 적어 줘', body: '예: 슬픈 눈물이 흐르게, 더 가까이 클로즈업, 조명 어둡게' });
            me.win.el.querySelector('[data-request]')?.focus();
            return;
        }
        if (!me.state) { analyze({ request }); return; }
        if (andGenerate) Disk.warm();
        me.controller = new AbortController();
        Object.assign(me, { phase: 'analyzing', phaseText: '요청대로 프롬프트 조정하는 중', error: '' });
        draw();
        let ok = false;
        try {
            const next = await Engine.refine(me.state, request, me.controller.signal);
            if (s !== me) return;
            Object.assign(me, { state: next, request: '', dirty: true, restored: false });
            ok = true;
        } catch (err) {
            if (s !== me) return;
            if (err?.name !== 'AbortError') { me.error = err.message; Engine.report(err, '프롬프트 수정 실패'); }
        } finally {
            if (s === me) { Object.assign(me, { phase: 'idle', controller: null }); draw(); }
        }
        if (ok && s === me) {
            if (andGenerate) generate();
            else Kit.toast({ title: '요청대로 프롬프트를 고쳤어요', kind: 'ok', body: '확인하고 「생성」을 눌러 주세요.' });
        }
    }

    function reanalyze() {
        const request = s.request.trim();
        if (request && s.state) { refine(false); return; }
        analyze();
    }

    async function generate() {
        const me = s;
        if (!me || busy() || !me.state) return;
        const assembled = Compose.build(me.state, me.model, me.gen);
        if (!assembled.base && !assembled.chars.length) { Engine.report(new Error('프롬프트가 비어 있어요.')); return; }
        if (Engine.running.has(me.messageKey)) { Kit.toast({ title: '이 답변은 이미 생성 중이에요' }); return; }
        Disk.warm();
        me.controller = Engine.begin(me.messageKey);
        Object.assign(me, { phase: 'generating', phaseText: 'NovelAI가 그리는 중', error: '' });
        draw();
        try {
            const batchCnt = Math.max(1, Math.min(4, Number(me.gen.batchCount) || 1));
            let lastOut = null;
            for (let bi = 0; bi < batchCnt; bi++) {
                if (batchCnt > 1) { me.phaseText = `NovelAI가 그리는 중 (${bi + 1}/${batchCnt}장)`; draw(); }
                const runGen = bi === 0 ? { ...me.gen } : { ...me.gen, seed: '' };
                lastOut = await Engine.generate({
                    roomId: me.roomId, messageKey: me.messageKey, markdown: me.markdown,
                    state: me.state, model: me.model, gen: runGen, signal: me.controller.signal
                });
            }
            const { rec, seed } = lastOut;
            drafts.delete(me.messageKey);
            refreshAnlas(false);
            if (s !== me) { Kit.toast({ title: '삽화 완성', kind: 'ok', body: me.state.title || '채팅에 넣었어요.' }); return; }
            if (me.seedLocked && !me.gen.seed) me.gen.seed = String(seed);
            Object.assign(me, { rec, view: rec.index, dirty: false, restored: false });
        } catch (err) {
            if (s === me && err?.name !== 'AbortError') me.error = err.message;
            Engine.report(err, '생성 실패');
        } finally {
            Engine.running.delete(me.messageKey);
            if (s === me) { Object.assign(me, { phase: 'idle', controller: null }); draw(); }
        }
    }

    // ── 그리기 ─────────────────────────────────────────
    function subtitleText() {
        if (!s) return '';
        const st = s.state;
        const parts = [];
        if (s.paragraphs.length) parts.push(`문단 ${(st?.paragraph ?? 0) + 1} 뒤`);
        parts.push(Nai.formatGen(s.gen, s.model, { includeModel: true, includeSize: true, short: true }));
        return parts.join(' · ');
    }

    function draw() {
        if (!s) return;
        const st = s.state;
        s.win.title(st?.title || '삽화 스튜디오', subtitleText());
        const keepScroll = s.win.body.querySelector('.panel-scroll')?.scrollTop || 0;
        s.win.body.innerHTML = `${stageHtml()}<div class="splitter" data-splitter title="드래그해 좌우 폭 조절 (더블클릭: 기본 폭)"></div><div class="panel">${st ? `${naiBarHtml()}<div class="panel-scroll scroll">${panelHtml()}</div>${footHtml()}` : '<div class="panel-scroll"></div>'}</div>`;
        const scroller = s.win.body.querySelector('.panel-scroll');
        if (scroller) scroller.scrollTop = keepScroll;
        loadImages();
        s.win.body.querySelectorAll('textarea').forEach(grow);
        update();
    }

    function grow(ta) {
        ta.style.height = 'auto';
        ta.style.height = `${Math.min(260, ta.scrollHeight + 2)}px`;
    }

    async function loadImages() {
        for (const img of s.win.body.querySelectorAll('img[data-img]')) {
            const url = await Engine.imageUrl(img.dataset.img);
            if (url) img.src = url;
        }
    }

    function stageHtml() {
        const shots = s.rec?.history || [];
        const shot = shots[s.view];
        const overlay = busy() ? `<div class="busy"><div class="busy-card">${Kit.spinner()}<b>${esc(s.phaseText)}</b><button class="button" data-do="cancel">취소</button></div></div>` : '';
        const picture = shot
            ? `<img data-img="${esc(shot.imageId)}" alt="">`
            : `<div class="empty-state">${icon.photo}<b>${s.state ? '아직 그림이 없어요' : '장면을 읽는 중'}</b><span>${s.state ? '상단 NAI 옵션과 칸별 프롬프트를 확인하고 「생성」을 눌러 주세요.' : ''}</span></div>`;
        const shotLocked = shot && s.seedLocked && String(s.gen.seed) === String(shot.seed);
        const meta = shot ? `
          <div class="stage-meta">
            <span class="meta-spec" title="${esc(Nai.formatGen(shot.gen, shot.model))}">${esc(Nai.formatGen(shot.gen, shot.model, { short: false }))}</span>
            <span class="meta-seed">seed ${esc(shot.seed)}</span>
            <button type="button" class="button is-ghost is-mini" data-do="lock-shot-seed" title="이 그림의 시드를 고정해 태그만 바꿔 다시 그리기">${shotLocked ? icon.lock : icon.dice}${shotLocked ? '고정됨' : '시드 고정'}</button>
          </div>` : '';
        const strip = shots.length ? `
          <div class="strip scroll">
            ${shots.map((x, i) => `<button class="thumb${i === s.view ? ' is-on' : ''}" data-thumb="${i}" title="${esc(`${i + 1}번째 · ${Nai.formatGen(x.gen, x.model, { short: true })} · seed ${x.seed}`)}"><img data-img="${esc(x.imageId)}" alt="">${i === s.rec.index ? `<span class="pin" title="채팅에 보이는 그림">${icon.pin}</span>` : ''}</button>`).join('')}
            <div class="strip-tools">
              <button class="iconbutton" data-do="show-in-chat" title="이 그림을 채팅에 표시"${s.view === s.rec.index ? ' disabled' : ''}>${icon.check}</button>
              <button class="iconbutton" data-do="shot-to-ref" title="이 그림을 레퍼런스로 추가">${icon.ref}</button>
              <button class="iconbutton" data-do="load-prompt" title="이 그림의 프롬프트와 NAI 생성 옵션 불러오기">${icon.text}</button>
              <button class="iconbutton" data-do="reuse-seed" title="이 그림의 시드 고정해서 쓰기">${icon.dice}</button>
              <button class="iconbutton" data-do="delete-view" title="이 그림 삭제">${icon.bin}</button>
            </div>
          </div>` : '';
        return `<div class="stage"><div class="canvas">${picture}${overlay}</div>${meta}${strip}</div>`;
    }

    const sub = (label, note = '') => `<span class="sublabel">${label}${note ? ` <span class="dim">${note}</span>` : ''}</span>`;
    const area = (bind, value, { mono = true, short = false, placeholder = '' } = {}) =>
        `<textarea class="textarea${mono ? ' is-mono' : ''}${short ? ' is-short' : ''}" data-bind="${bind}" spellcheck="false" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;

    const SAMPLERS = [
        ['k_euler_ancestral', 'Euler Ancestral'], ['k_euler', 'Euler'],
        ['k_dpmpp_2s_ancestral', 'DPM++ 2S A'], ['k_dpmpp_2m_sde', 'DPM++ 2M SDE'],
        ['k_dpmpp_2m', 'DPM++ 2M'], ['k_dpmpp_sde', 'DPM++ SDE']
    ];
    const NOISES = [['karras', 'Karras'], ['exponential', 'Exponential'], ['polyexponential', 'Polyexp']];

    // 상단 고정 NAI 파라미터 바 — 스크롤 없이 언제나 보임
    function naiBarHtml() {
        const g = s.gen;
        const isV5 = v5();
        const cfg = isV5 ? g.scaleV5 : g.scaleV45;
        const rescale = isV5 ? g.rescaleV5 : g.rescaleV45;
        const ucChoices = [[2, 'UC 없음'], ...Object.keys(Nai.ucTable(s.model)).map(k => [k, `${Nai.UC_NAMES[k]} UC`])];
        const qControl = isV5
            ? `<select class="dropdown is-compact" data-gen="qualityV5" title="V5 퀄리티 태그 프리셋">${Kit.options([['standard', 'Q: Standard'], ['light', 'Q: Light'], ['none', 'Q: 없음']], g.qualityV5)}</select>`
            : `<button type="button" class="chip-toggle${g.qualityV45 !== false ? ' is-on' : ''}" data-do="toggle-qv45" title="V4.5 서버 퀄리티 태그 자동 추가">Q: ${g.qualityV45 !== false ? 'ON' : 'OFF'}</button>`;
        const stepOver = Number(g.steps) > 28;
        return `
          <div class="nai-bar">
            <div class="nai-row">
              <label class="nai-field" title="샘플링 스텝 (1~50 · 28 초과 시 Opus도 Anlas 차감)"><span>Steps${stepOver ? ' ⚠' : ''}</span>
                <input class="input is-num is-mono${stepOver ? ' is-warn' : ''}" type="number" min="1" max="50" step="1" data-gen="steps" data-num value="${esc(g.steps)}"></label>
              <label class="nai-field" title="Prompt Guidance / CFG Scale (0~10)"><span>Guidance</span>
                <input class="input is-num is-mono" type="number" min="0" max="10" step="0.1" data-gen="${isV5 ? 'scaleV5' : 'scaleV45'}" data-num value="${esc(cfg)}"></label>
              <label class="nai-field" title="Prompt Guidance Rescale (0~1)"><span>Rescale</span>
                <input class="input is-num is-mono" type="number" min="0" max="1" step="0.01" data-gen="${isV5 ? 'rescaleV5' : 'rescaleV45'}" data-num value="${esc(rescale)}"></label>
              <label class="nai-field is-grow" title="샘플러"><span>샘플러</span>
                <select class="dropdown is-compact" data-gen="sampler">${Kit.options(SAMPLERS, g.sampler)}</select></label>
            </div>
            <div class="nai-row is-sub">
              <select class="dropdown is-compact" data-gen="noise" style="flex:1" title="노이즈 스케줄">${Kit.options(NOISES, g.noise)}</select>
              <div style="flex:1;display:flex">${qControl}</div>
              <select class="dropdown is-compact" data-uc style="flex:1.15" title="네거티브 UC 프리셋">${Kit.options(ucChoices, Nai.ucPick(s.model, g.ucPreset))}</select>
              <button type="button" class="chip-toggle${g.useCoords ? ' is-on' : ''}" data-do="toggle-coords" title="2명 이상일 때 좌·중·우 위치 좌표 전송">좌표 ${g.useCoords ? 'ON' : 'OFF'}</button>
            </div>
            <div class="nai-dirty hide" data-gen-dirty></div>
          </div>`;
    }

    function activeStyleName(st) {
        if (s.styleEdited) return '직접 수정됨';
        const p = Prefs.get();
        const sid = Site.storyPeek().id;
        const pid = sid ? p.storyStyle?.[sid] : '';
        if (pid) {
            const found = p.presets.find(x => x.id === pid);
            if (found && (found.pos || '') === (st.style.pos || '')) return found.name;
        }
        const matched = p.presets.find(x => x.pos && x.pos === st.style.pos);
        if (matched) return matched.name;
        return st.style.pos?.trim() ? '기본 스타일' : '비어 있음';
    }

    function panelHtml() {
        const st = s.state;
        const m = Models.get(s.model);
        const p = Prefs.get();
        const r = s.roomId ? (p.rooms?.[s.roomId] || {}) : {};
        const curCam = r.camera && r.camera !== 'default' ? r.camera : (p.scene.camera || 'pov');
        const curPeople = r.people && r.people !== 'default' ? String(r.people) : String(p.scene.people || 'auto');
        const isV5 = v5();
        const paraChoices = s.paragraphs.map(x => [x.index, `문단 ${x.index + 1} · ${x.text.slice(0, 34)}${x.text.length > 34 ? '…' : ''}`]);
        const styleOpen = s.showStyle || !st.style.pos.trim();
        return `
        <div class="caption"><span>장면 · AI 수정</span><span class="fill"></span><button class="button is-ghost is-mini" data-do="reanalyze-fresh" title="채팅 답변을 처음부터 새로 분석">${icon.again}처음부터 다시</button></div>
        <div class="card">
          <div class="cell"><span class="cell-label"><b>넣을 위치</b></span><select class="dropdown" data-para style="max-width:240px">${Kit.options(paraChoices, st.paragraph)}</select></div>
          <div class="cell"><span class="cell-label"><b>카메라</b></span>${Kit.seg('camera', [['observer', '3인칭'], ['pov', 'POV'], ['free', '자유']], curCam, 'is-small')}</div>
          <div class="cell"><span class="cell-label"><b>그릴 인원</b></span>${Kit.seg('people', [['auto', '자동'], ['1', '1명'], ['2', '2명'], ['3', '3명']], curPeople, 'is-small')}</div>
          ${st.moment ? `<div class="cell"><span class="cell-label dim">${esc(st.moment)}</span></div>` : ''}
          <div class="cell is-col">
            <input class="input" data-request placeholder="AI에게 수정 부탁 · 예: 슬픈 눈물이 흐르게, 더 가까이, 어두운 조명…" value="${esc(s.request)}">
            <div class="line" style="flex-wrap:wrap">
              <span class="dim small fill">현재 인물·구도 유지하고 원하는 부분만 조정 (Enter)</span>
              <button class="button" data-do="refine">${icon.magic}AI 수정</button>
              <button class="button is-primary" data-do="refine-go">${icon.bolt}수정 후 생성</button>
            </div>
          </div>
        </div>

        <div class="caption"><span>베이스 프롬프트</span><span class="layer-hint">${icon.stack}base_caption</span><span class="fill"></span><span class="tag" data-tok="base"></span></div>
        <div class="card">
          <div class="block">
            <div class="block-head">
              <span class="swatch k-style"></span>
              <span class="block-name">스타일</span>
              <span class="tag is-blue" data-style-name>${esc(activeStyleName(st))}</span>
              <span class="tag" data-tok="style"></span>
              <span class="fill"></span>
              <button class="button is-ghost is-mini" data-do="preset">프리셋</button>
              ${styleOpen ? '<button class="button is-ghost is-mini" data-do="save-style" title="모든 장면에 쓰는 기본 스타일로 저장">기본값 저장</button>' : ''}
              ${st.style.pos.trim() ? `<button class="button is-ghost is-mini" data-do="toggle-style">${styleOpen ? '접기' : '편집'}</button>` : ''}
            </div>
            ${styleOpen
                ? area('style.pos', st.style.pos, { placeholder: 'artist:이름, 화풍 태그…  (캐릭터 칸에 넣은 작가 태그도 여기로 올라와요)' })
                : `<div class="style-preview is-mono" data-do="toggle-style" title="클릭해 스타일 태그 펼치기">${esc(st.style.pos)}</div>`}
          </div>
          <div class="block">
            <div class="block-head"><span class="swatch k-scene"></span><span class="block-name">장면</span><span class="dim small">인원수 · 구도 · 배경 · 조명 · AI</span><span class="fill"></span><span class="tag" data-tok="scene"></span></div>
            <div class="line"><span class="sublabel" style="width:44px">인원수</span><input class="input is-mono" data-bind="scene.count" placeholder="자동: ${esc(Compose.autoCount(st, s.model) || '없음')}" value="${esc(st.scene.count)}"></div>
            ${area('scene.tags', st.scene.tags, { placeholder: 'cowboy shot, indoors, bedroom, night, lamplight…' })}
            ${isV5 ? `${sub('장면 문장', 'V5 자연어')}${area('scene.caption', st.scene.caption, { mono: false, short: true, placeholder: 'Soft light falls from the window on the left…' })}` : ''}
          </div>
        </div>

        ${refsHtml(st)}

        <div class="caption"><span>캐릭터 프롬프트</span><span class="layer-hint">${icon.person}char_captions · 인물마다</span><span class="fill"></span><span class="tag" data-tok="chars"></span></div>
        <div class="card">
          ${st.chars.length ? st.chars.map(charHtml).join('') : '<div class="cell"><span class="cell-label dim">이 장면에는 인물 칸이 없어요. 배경만 그리거나 아래에서 추가하세요.</span></div>'}
          <div class="cell is-foot"><button class="button is-ghost is-mini" data-do="add-char" style="margin-left:-6px">${icon.add}인물 추가</button><span class="fill"></span><span class="dim small">${m.label} 최대 ${m.maxChars}명</span></div>
        </div>

        <details class="more" data-more="neg"${s.showMore ? ' open' : ''}><summary class="caption">${icon.chevron}<span>네거티브 · UC</span><span class="fill"></span><span class="tag" data-tok="neg"></span></summary>
          <div class="card"><div class="block">
            <div class="line"><span class="sublabel fill">기본 네거티브 <span class="dim">스타일과 같이 저장 · UC 프리셋은 상단 바에서 변경</span></span></div>
            ${area('style.neg', st.style.neg, { short: true, placeholder: 'lowres, bad anatomy…' })}
            ${sub('이 장면만 추가 네거티브')}
            ${area('neg', st.neg, { short: true })}
          </div></div>
        </details>

        <div class="hints" data-hints></div>
        <details class="payload"><summary>${icon.chevron}실제로 보내는 내용 (NAI 요청 전문)</summary><pre data-payload></pre></details>`;
    }

    function refsHtml(st) {
        const list = Refs.list(st.refs);
        const modes = Refs.modesFor(s.model);
        const shot = shotInView();
        const items = list.length
            ? `<div class="ref-list">${list.map((r, i) => {
                const muted = Refs.isMutedByChar(r, st);
                const off = r.enabled === false || muted;
                const badge = r.source === 'style'
                    ? '<span class="tag is-blue">화풍</span>'
                    : r.source === 'char'
                        ? '<span class="tag is-blue">인물</span>'
                        : '<span class="tag">이 장면</span>';
                return `
                <div class="ref-item${off ? ' is-off' : ''}">
                  <div class="ref-thumb" data-do="ref-zoom" data-i="${i}" title="클릭해 크게 보기">
                    ${r.thumb ? `<img src="${esc(r.thumb)}" alt="">` : ''}
                  </div>
                  <div class="ref-body">
                    <div class="ref-top">
                      ${badge}
                      <span class="ref-name" title="${esc(r.name)}">${esc(r.name || '레퍼런스')}</span>
                      ${muted ? '<span class="tag">인물 꺼짐</span>' : ''}
                      ${r.source === 'scene' ? `<button type="button" class="button is-ghost is-mini" data-do="ref-promote" data-i="${i}" title="기본 화풍이나 캐릭터 고정 레퍼런스로 저장">저장…</button>` : ''}
                      ${Kit.toggle(`sref${i}`, r.enabled !== false)}
                      <button type="button" class="iconbutton is-small" data-do="ref-del" data-i="${i}" title="이 장면에서 빼기">${icon.close}</button>
                    </div>
                    <div class="ref-controls">
                      <select class="dropdown is-compact" data-sref-mode="${i}" title="레퍼런스 적용 범위">${Kit.options(modes, r.mode)}</select>
                      <label class="ref-slider" title="강도 (Strength 0.05 ~ 1.00)"><span>강도</span>
                        <input type="range" min="0.05" max="1" step="0.05" data-sref-num="${i}:strength" value="${esc(r.strength)}"><b>${Number(r.strength ?? 1).toFixed(2)}</b></label>
                      <label class="ref-slider" title="충실도 (Fidelity 0.00 ~ 1.00)"><span>충실도</span>
                        <input type="range" min="0" max="1" step="0.05" data-sref-num="${i}:fidelity" value="${esc(r.fidelity)}"><b>${Number(r.fidelity ?? 1).toFixed(2)}</b></label>
                    </div>
                  </div>
                </div>`;
            }).join('')}</div>`
            : `<div class="ref-empty" data-do="ref-pick">${icon.ref}<span>이미지를 끌어다 놓거나 추가해 화풍·캐릭터 레퍼런스를 넣으세요 (사용 시 5 Anlas)</span></div>`;
        return `
        <div class="caption">
          <span>레퍼런스 이미지</span>
          <span class="layer-hint">${icon.ref}Precise Reference</span>
          <span class="fill"></span>
          <span class="tag" data-tok="refs"></span>
        </div>
        <div class="card ref-drop" data-ref-drop>
          <div class="line" style="flex-wrap:wrap">
            <button type="button" class="button is-mini" data-do="ref-pick">${icon.add}이미지 추가</button>
            <button type="button" class="button is-ghost is-mini" data-do="ref-paste">${icon.paste}클립보드</button>
            ${shot ? `<button type="button" class="button is-ghost is-mini" data-do="shot-to-ref" title="왼쪽에 보이는 지금 그림을 레퍼런스로 넣기">${icon.photo}지금 그림 넣기</button>` : ''}
            <span class="fill"></span>
            <button type="button" class="button is-ghost is-mini" data-do="ref-settings" title="설정에서 캐릭터·스타일별 기본 레퍼런스 관리">기본 관리</button>
            <input type="file" accept="image/*" multiple data-ref-file class="hide">
          </div>
          ${items}
        </div>`;
    }

    function charHtml(c, i) {
        const off = c.enabled === false;
        const saved = c.source === 'saved';
        const activeCount = (s.state?.chars || []).filter(x => x && x.enabled !== false).length;
        const showPos = s.gen.useCoords || activeCount > 1;
        return `
          <div class="block${off ? ' is-off' : ''}" data-slot="${i}">
            <div class="block-head">
              <span class="swatch ${swatch(i)}"></span>
              <span class="block-name">${esc(c.name || `인물 ${i + 1}`)}</span>
              <span class="tag${saved ? ' is-blue' : ''}">${saved ? '등록' : '엑스트라'}</span>
              <span class="tag tokens" data-tok="char${i}"></span>
              <span class="fill"></span>
              ${showPos ? Kit.seg(`pos${i}`, [['left', '좌'], ['center', '중'], ['right', '우']], s.gen.useCoords ? (c.position || '') : '', 'is-small') : ''}
              ${saved
                ? `<button class="iconbutton is-small" data-do="reload-look" data-i="${i}" title="저장된 외형으로 되돌리기">${icon.undo}</button>`
                : `<button class="button is-ghost is-mini" data-do="adopt" data-i="${i}" title="다음 장면부터 같은 외형으로 그리게 캐릭터로 저장">${icon.add}등록</button>`}
              <button class="iconbutton is-small" data-do="copy-char" data-i="${i}" title="이 인물 복사">${icon.copy}</button>
              <button class="iconbutton is-small" data-do="remove-char" data-i="${i}" title="이 칸 빼기">${icon.close}</button>
              ${Kit.toggle(`char${i}`, !off)}
            </div>
            <div class="subrow">
              <span class="sublabel fill">외형 · 의상</span>
              <button class="button is-ghost is-mini" data-do="swap-char" data-i="${i}" title="등록된 캐릭터 외형·의상으로 교체 (행동·표정은 유지)">${icon.person}등록 캐릭터 불러오기</button>
            </div>
            ${area(`chars.${i}.look`, c.look, { short: true, placeholder: 'girl, black hair, school uniform…' })}
            ${sub('행동 · 표정 · 자세', 'AI')}
            ${area(`chars.${i}.action`, c.action, { short: true, placeholder: 'sitting, looking at viewer…' })}
            ${v5() ? `${sub('인물 문장', 'V5')}${area(`chars.${i}.caption`, c.caption, { mono: false, short: true })}` : ''}
            ${s.showMore || c.uc ? `${sub('캐릭터 전용 UC')}<input class="input is-mono" data-bind="chars.${i}.uc" spellcheck="false" value="${esc(c.uc)}">` : ''}
          </div>`;
    }

    function footHtml() {
        const mac = /Mac/.test(navigator.platform);
        const curSize = Nai.SIZES[s.gen.size] || Nai.SIZES.portrait;
        const shot = shotInView();
        const seedPlaceholder = shot?.seed ? `랜덤 (${shot.seed})` : '시드 (랜덤)';
        return `
          <div class="panel-foot">
            <div class="hints is-pinned" data-critical-hints></div>
            <div class="gauge" data-gauge></div>
            <div class="line">
              ${Kit.seg('size', Object.entries(Nai.SIZES).map(([k, v]) => [k, v.label]), s.gen.size)}
              <span class="size-dim is-mono" data-size-dim>${curSize.w}×${curSize.h}</span>
              <div class="seed-box">
                <input class="input is-num is-mono" data-seed placeholder="${esc(seedPlaceholder)}" title="시드 (비우면 랜덤)" value="${esc(s.gen.seed)}">
                <button type="button" class="iconbutton is-small seed-lock${s.seedLocked ? ' is-on' : ''}" data-do="toggle-seed-lock" title="${s.seedLocked ? '시드 고정 해제 (랜덤으로 돌리기)' : '시드 고정 (같은 시드로 태그만 바꿔 생성)'}">${s.seedLocked ? icon.lock : icon.unlock}</button>
              </div>
              <div class="foot-go">
                <span class="tag is-blue hide" data-foot-ref title="Precise Reference가 켜져 있어 NovelAI에서 생성당 5 Anlas가 쓰여요"></span>
                ${busy()
                ? '<button class="button is-large" data-do="cancel">취소</button>'
                : `<button class="button is-primary is-large" data-do="generate">${icon.art}생성<span class="keys">${mac ? '⌘↵' : 'Ctrl+↵'}</span></button>`}
              </div>
            </div>
          </div>`;
    }

    function setBadgeState(el, over, near) {
        if (!el) return;
        el.classList.toggle('is-danger', Boolean(over));
        el.classList.toggle('is-warn', Boolean(!over && near));
    }

    // 글자를 칠 때마다 전체를 다시 그리지 않고, 계산해서 나오는 부분만 바꾼다
    function update() {
        if (!s?.state) return;
        s.win.title(s.state.title || '삽화 스튜디오', subtitleText());
        const out = Compose.build(s.state, s.model, s.gen);
        const box = s.win.body;
        const b = out.budget;
        const put = (sel, text) => { const el = box.querySelector(sel); if (el) el.textContent = text; return el; };

        const styleNameEl = box.querySelector('[data-style-name]');
        if (styleNameEl) styleNameEl.textContent = activeStyleName(s.state);

        put('[data-tok="style"]', `${b.parts.style} 토큰`);
        put('[data-tok="scene"]', `${b.parts.scene} 토큰`);
        const baseEl = put('[data-tok="base"]', `베이스 ${b.base}${b.quality ? `+Q${b.quality}` : ''} 토큰`);
        setBadgeState(baseEl, b.base + b.quality > b.limit, false);
        const charsEl = put('[data-tok="chars"]', `합계 ${b.chars} 토큰`);
        setBadgeState(charsEl, b.over, b.near);

        const ri = out.refInfo || Refs.effective(s.state, s.model);
        const refsEl = put('[data-tok="refs"]', ri.sent.length
            ? `활성 ${ri.sent.length}/${ri.max}장 · 5 Anlas`
            : ri.all.length ? `꺼짐 (0/${ri.all.length})` : `최대 ${ri.max}장`);
        if (refsEl) {
            refsEl.classList.toggle('is-blue', ri.sent.length > 0 && !ri.dropped);
            setBadgeState(refsEl, false, ri.dropped > 0);
        }
        const footRef = box.querySelector('[data-foot-ref]');
        if (footRef) {
            footRef.classList.toggle('hide', ri.sent.length === 0);
            footRef.textContent = ri.sent.length ? `레퍼런스 ${ri.sent.length} · 5 Anlas` : '';
        }

        const ucId = Nai.ucPick(s.model, s.gen.ucPreset);
        const negEl = put('[data-tok="neg"]', `${Nai.UC_NAMES[ucId]} · ${b.neg.used} / ${b.neg.limit} 토큰`);
        setBadgeState(negEl, b.neg.over, b.neg.near);

        s.state.chars.forEach((c, i) => {
            const sent = out.chars.find(x => x.id === (c.id || `c${i}`));
            const tokText = sent ? `${sent.tokens}${sent.ucTokens ? ` · UC ${sent.ucTokens}` : ''} 토큰` : '꺼짐';
            put(`[data-tok="char${i}"]`, tokText);
        });
        const count = box.querySelector('[data-bind="scene.count"]');
        if (count && !s.state.scene.count) count.placeholder = `자동: ${Compose.autoCount(s.state, s.model) || '없음'}`;

        const curSize = Nai.SIZES[s.gen.size] || Nai.SIZES.portrait;
        put('[data-size-dim]', `${curSize.w}×${curSize.h}`);

        // 상단 NAI 바: 28스텝 초과 경고 & 세션 임시 변경 안내
        const stepInput = box.querySelector('[data-gen="steps"]');
        const stepOver = Number(s.gen.steps) > 28;
        if (stepInput) {
            stepInput.classList.toggle('is-warn', stepOver);
            const lbl = stepInput.parentElement?.querySelector('span');
            if (lbl) lbl.textContent = `Steps${stepOver ? ' ⚠' : ''}`;
        }
        const dirtyBox = box.querySelector('[data-gen-dirty]');
        if (dirtyBox) {
            const dirty = isGenDirty();
            if (!dirty && !stepOver) {
                dirtyBox.classList.add('hide');
                dirtyBox.innerHTML = '';
            } else {
                dirtyBox.classList.remove('hide');
                const msg = [
                    stepOver ? '<b class="warn-text">28스텝 초과(Opus도 Anlas 차감)</b>' : '',
                    dirty ? '<span class="dim">옵션이 이 창에서만 변경됨</span>' : ''
                ].filter(Boolean).join(' · ');
                dirtyBox.innerHTML = `<span class="fill">${msg}</span>${dirty ? '<button type="button" class="button is-ghost is-mini" data-do="reset-gen">원래대로</button><button type="button" class="button is-mini" data-do="save-gen">기본값 저장</button>' : ''}`;
            }
        }

        // 하단 긍정 + 네거티브 2줄 토큰 게이지
        const gauge = box.querySelector('[data-gauge]');
        if (gauge) {
            const parts = [['k-style', '스타일', b.parts.style], ['k-scene', '장면', b.parts.scene]];
            if (b.quality) parts.push(['k-quality', '퀄리티', b.quality]);
            for (const c of out.chars) {
                const at = s.state.chars.findIndex((x, j) => (x.id || `c${j}`) === c.id);
                parts.push([swatch(at >= 0 ? at : 0), c.name, c.tokens]);
            }
            const posState = b.over ? ' is-over' : b.near ? ' is-near' : '';
            const negState = b.neg.over ? ' is-over' : b.neg.near ? ' is-near' : '';
            const negDetail = `UC 프리셋+기본 ${b.neg.fullBase}${b.neg.chars ? ` · 캐릭 ${b.neg.chars}` : ''}`;
            gauge.innerHTML = `
              <div class="gauge-bar">${parts.filter(([, , n]) => n > 0).map(([k, , n]) => `<i class="${k}" style="width:${Math.min(100, (n / b.limit) * 100)}%"></i>`).join('')}</div>
              <div class="gauge-legend">${parts.filter(([, , n]) => n > 0).map(([k, name, n]) => `<span class="part ${k}">${esc(name)} ${n}</span>`).join('')}
                <span class="gauge-total${posState}">긍정 ${b.used} / ${b.limit}${b.over ? ' (초과!)' : ''}</span></div>
              <div class="gauge-neg-row${negState}" title="${esc(negDetail)}">
                <span class="dim small">네거티브(${esc(Nai.UC_NAMES[ucId])})</span>
                <div class="gauge-bar is-neg"><i style="width:${Math.min(100, (b.neg.used / b.neg.limit) * 100)}%"></i></div>
                <span class="small gauge-total${negState}">UC ${b.neg.used} / ${b.neg.limit}${b.neg.over ? ' (초과!)' : ''}</span>
              </div>`;
        }

        // 경고는 하단 고정(criticalHints), 단순 참고 안내는 스크롤 안(infoHints)으로 분리
        const allNotes = [...out.notes];
        if (s.error) allNotes.unshift({ level: 'error', critical: true, text: s.error });
        if (s.restored) allNotes.unshift({ level: 'info', critical: true, text: '창을 닫기 전에 고치던 내용을 불러왔어요.', act: ['discard-draft', '버리고 처음부터'] });
        const criticalList = allNotes.filter(n => n.critical || n.level === 'error' || n.level === 'warn');
        const infoList = allNotes.filter(n => !criticalList.includes(n));
        const renderHints = list => list.map(n => `<div class="hint is-${n.level}">${n.level === 'info' ? icon.info : icon.warn}<span class="fill">${esc(n.text)}</span>${n.act ? `<button class="button is-mini" data-do="${n.act[0]}">${esc(n.act[1])}</button>` : ''}</div>`).join('');
        const critBox = box.querySelector('[data-critical-hints]');
        if (critBox) critBox.innerHTML = renderHints(criticalList);
        const infoBox = box.querySelector('[data-hints]');
        if (infoBox) infoBox.innerHTML = renderHints(infoList);

        const pre = box.querySelector('[data-payload]');
        if (pre) {
            const quality = v5() ? Nai.V5_QUALITY[s.gen.qualityV5] : s.gen.qualityV45 !== false ? '(서버가 very aesthetic, masterpiece, no text 추가)' : '';
            const specLine = Nai.formatGen(s.gen, s.model, { short: false });
            const refSummary = out.refs?.length
                ? [`<span class="key">director_reference</span> <span class="dim">(${out.refs.length}장 · 5 Anlas)</span>\n${out.refs.map((r, i) => `[${i}] ${esc(r.name)} · mode=${esc(r.mode)} · strength=${r.strength} · fidelity=${r.fidelity} (secondary=${Math.round((1 - r.fidelity) * 100) / 100})`).join('\n')}`]
                : [];
            pre.innerHTML = [
                `<span class="key">NAI 요청 옵션</span>\n${esc(specLine)} · 좌표 전송 ${Boolean(s.gen.useCoords) && out.chars.length > 1 ? 'ON' : 'OFF'} · 레퍼런스 ${out.refs?.length || 0}장 · 시드 ${esc(s.gen.seed || '랜덤')}`,
                `<span class="key">base_caption</span> <span class="dim">(${b.base}${b.quality ? ` + 퀄리티 ${b.quality}` : ''} 토큰)</span>\n${esc(out.base)}${quality ? `\n<span class="dim">+ ${esc(quality)}</span>` : ''}`,
                ...out.chars.map((c, i) => `<span class="key">char_captions[${i}] · ${esc(c.name)}</span> <span class="dim">(${c.center.x}, ${c.center.y}) · ${c.tokens} 토큰</span>\n${esc(c.prompt)}${c.uc ? `\n<span class="dim">UC (${c.ucTokens} 토큰): ${esc(c.uc)}</span>` : ''}`),
                ...refSummary,
                `<span class="key">negative_prompt</span> <span class="dim">(${b.neg.fullBase} 토큰 · ${esc(Nai.UC_NAMES[ucId])} UC 포함)</span>\n${esc(Nai.negative(out.baseNeg, s.model, s.gen.ucPreset))}`
            ].join('\n\n');
        }
    }

    // ── 입력 ───────────────────────────────────────────
    function assign(target, path, value) {
        const keys = path.split('.');
        const last = keys.pop();
        keys.reduce((o, k) => o[k], target)[last] = value;
    }

    function wire(el) {
        el.addEventListener('input', ev => {
            if (!s) return;
            const t = ev.target;
            if (t.dataset.bind) {
                assign(s.state, t.dataset.bind, t.value);
                s.dirty = true;
                if (t.dataset.bind.startsWith('style.')) s.styleEdited = true;
                if (t.tagName === 'TEXTAREA') grow(t);
                update();
            } else if (t.dataset.gen && 'num' in t.dataset) {
                const num = Number(t.value);
                if (Number.isFinite(num) && t.value.trim() !== '') {
                    s.gen[t.dataset.gen] = num;
                    s.dirty = true;
                    update();
                }
            } else if (t.dataset.srefNum) {
                const [idxStr, field] = t.dataset.srefNum.split(':');
                const val = Number(t.value);
                const item = s.state?.refs?.[Number(idxStr)];
                if (item && Number.isFinite(val)) {
                    item[field] = val;
                    s.dirty = true;
                    const bEl = t.parentElement?.querySelector('b');
                    if (bEl) bEl.textContent = val.toFixed(2);
                    update();
                }
            } else if ('request' in t.dataset) {
                s.request = t.value;
            } else if ('seed' in t.dataset) {
                s.gen.seed = t.value.replace(/\D/g, '');
                if (s.gen.seed && !s.seedLocked) {
                    s.seedLocked = true;
                    const lockBtn = s.win.body.querySelector('.seed-lock');
                    if (lockBtn) { lockBtn.classList.add('is-on'); lockBtn.innerHTML = icon.lock; }
                }
                update();
            }
        });
        el.addEventListener('change', ev => {
            if (!s) return;
            const t = ev.target;
            if ('model' in t.dataset) {
                s.model = t.value;
                s.dirty = true;
                draw();
            } else if ('para' in t.dataset) {
                s.state.paragraph = Number(t.value);
                draw();
            } else if ('uc' in t.dataset) {
                s.gen.ucPreset = Number(t.value);
                s.dirty = true;
                update();
            } else if (t.dataset.gen) {
                const key = t.dataset.gen;
                const val = 'num' in t.dataset ? Number(t.value) : t.value;
                s.gen[key] = val;
                s.dirty = true;
                update();
            } else if (t.dataset.sw?.startsWith('char')) {
                s.state.chars[Number(t.dataset.sw.slice(4))].enabled = t.checked;
                s.dirty = true;
                draw();
            } else if (t.dataset.sw?.startsWith('sref')) {
                const item = s.state?.refs?.[Number(t.dataset.sw.slice(4))];
                if (item) { item.enabled = t.checked; s.dirty = true; draw(); }
            } else if ('srefMode' in t.dataset) {
                const item = s.state?.refs?.[Number(t.dataset.srefMode)];
                if (item) { item.mode = t.value; s.dirty = true; update(); }
            } else if ('refFile' in t.dataset) {
                const files = Array.from(t.files || []).filter(Refs.isImageFile);
                t.value = '';
                if (files.length) addStudioRefs(files);
            }
        });
        el.addEventListener('pointerdown', ev => {
            const split = ev.target.closest?.('[data-splitter]');
            if (!split || !s || ev.button !== 0 || innerWidth <= 760) return;
            ev.preventDefault();
            try { split.setPointerCapture(ev.pointerId); } catch (_) { /* 무시 */ }
            split.classList.add('is-dragging');
            let lastW = 0;
            const move = e => {
                if (!s?.win) return;
                const r = s.win.el.getBoundingClientRect();
                const maxW = Math.max(380, r.width - 250);
                lastW = Math.round(Math.min(maxW, Math.max(360, r.right - e.clientX)));
                s.win.el.style.setProperty('--panel-w', `${lastW}px`);
            };
            const up = () => {
                split.classList.remove('is-dragging');
                removeEventListener('pointermove', move);
                removeEventListener('pointerup', up);
                removeEventListener('pointercancel', up);
                if (lastW) savePanelW(lastW);
            };
            addEventListener('pointermove', move);
            addEventListener('pointerup', up);
            addEventListener('pointercancel', up);
        });
        el.addEventListener('dblclick', ev => {
            if (!ev.target.closest?.('[data-splitter]') || !s?.win) return;
            s.win.el.style.setProperty('--panel-w', `${DEFAULT_PANEL_W}px`);
            savePanelW(0);
        });
        el.addEventListener('dragover', ev => {
            const drop = ev.target.closest?.('[data-ref-drop]');
            if (!drop) return;
            ev.preventDefault();
            drop.classList.add('is-dragover');
        });
        el.addEventListener('dragleave', ev => {
            const drop = ev.target.closest?.('[data-ref-drop]');
            if (drop && !drop.contains(ev.relatedTarget)) drop.classList.remove('is-dragover');
        });
        el.addEventListener('drop', ev => {
            const drop = ev.target.closest?.('[data-ref-drop]');
            if (!drop) return;
            ev.preventDefault();
            drop.classList.remove('is-dragover');
            const files = Array.from(ev.dataTransfer?.files || []).filter(Refs.isImageFile);
            if (files.length) addStudioRefs(files);
        });
        el.addEventListener('paste', ev => {
            if (!s?.state) return;
            const files = Array.from(ev.clipboardData?.files || []).filter(Refs.isImageFile);
            if (!files.length) return;
            ev.preventDefault();
            addStudioRefs(files);
        });
        el.addEventListener('toggle', ev => {
            if (!s || !ev.target.matches?.('details.more')) return;
            if (s.showMore !== ev.target.open) { s.showMore = ev.target.open; draw(); }
        }, true);
        el.addEventListener('keydown', ev => {
            if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') { ev.preventDefault(); generate(); }
            else if (ev.key === 'Enter' && ev.target.dataset && 'request' in ev.target.dataset) { ev.preventDefault(); reanalyze(); }
        });
        el.addEventListener('click', ev => {
            if (!s) return;
            const seg = ev.target.closest('.segmented button');
            if (seg) { pickSegment(seg.parentElement.dataset.seg, seg.dataset.v); return; }
            const thumb = ev.target.closest('[data-thumb]');
            if (thumb) { s.view = Number(thumb.dataset.thumb); draw(); return; }
            const big = ev.target.closest('.canvas img');
            if (big) { Kit.lightbox(big.src); return; }
            const btn = ev.target.closest('[data-do]');
            if (btn && !btn.closest('.traffic')) actions[btn.dataset.do]?.(btn);
        });
    }

    function pickSegment(name, v) {
        if (name === 'size') {
            s.gen.size = v;
            s.dirty = true;
        } else if (name === 'camera') {
            Prefs.edit(d => {
                if (s.roomId) Prefs.room(d, s.roomId).camera = v;
                else d.scene.camera = v;
            });
            if (s.state) {
                if (v === 'free') Plan.stripCamera(s.state);
                else Plan.applyCamera(s.state, v);
                s.dirty = true;
            }
        } else if (name === 'people') {
            Prefs.edit(d => {
                if (s.roomId) Prefs.room(d, s.roomId).people = v;
                else d.scene.people = v;
            });
        } else if (name.startsWith('pos')) {
            const c = s.state.chars[Number(name.slice(3))];
            if (!s.gen.useCoords) {
                s.gen.useCoords = true;
                c.position = v;
            } else {
                c.position = c.position === v ? null : v;
            }
            s.dirty = true;
        }
        draw();
    }

    async function addStudioRefs(blobs, opts = {}) {
        if (!s?.state) return;
        const arr = Array.from(blobs || []).filter(Boolean);
        if (!arr.length) return;
        const max = Refs.maxFor(s.model);
        const cur = Refs.list(s.state.refs);
        if (cur.length >= max) {
            Kit.toast({ title: `${Models.get(s.model).label}에서는 레퍼런스를 최대 ${max}장까지 넣을 수 있어요`, kind: 'err' });
            return;
        }
        try {
            const added = [];
            const sliceToIngest = arr.slice(0, max - cur.length);
            const hud = window.__dearestUploadHud;
            if (hud?.show) {
                hud.show({ title: '삽화 레퍼런스 이미지 불러오는 중…', current: 0, total: sliceToIngest.length, detail: sliceToIngest[0]?.name || '' });
            }
            for (let ri = 0; ri < sliceToIngest.length; ri++) {
                const b = sliceToIngest[ri];
                if (hud?.show) {
                    hud.show({ title: '삽화 레퍼런스 이미지 불러오는 중…', current: ri, total: sliceToIngest.length, detail: b.name || `이미지 ${ri + 1}` });
                }
                added.push(await Refs.ingest(b, {
                    name: opts.name || b.name || '장면 레퍼런스',
                    mode: opts.mode || 'character&style',
                    source: 'scene'
                }));
            }
            if (hud?.finish) hud.finish(`레퍼런스 이미지 ${added.length}장 등록 완료!`);
            if (!s?.state || !added.length) return;
            s.state.refs = [...cur, ...added];
            s.dirty = true;
            draw();
            Kit.toast({ title: `레퍼런스 ${added.length}장 추가했어요`, kind: 'ok', body: '강도·충실도를 조절하거나 「저장…」으로 캐릭터·화풍 기본값으로 등록할 수 있어요.' });
        } catch (err) {
            Engine.report(err, '레퍼런스 추가 실패');
        }
    }

    const shotInView = () => s.rec?.history?.[s.view];

    const actions = {
        settings: () => Settings.open(),
        gallery: () => Gallery.open(),
        'refresh-anlas': () => refreshAnlas(true),
        cancel: () => s.controller?.abort(),
        generate: () => generate(),
        refine: () => refine(false),
        'refine-go': () => refine(true),
        reanalyze: () => reanalyze(),
        'reanalyze-fresh': () => analyze(),
        'toggle-style': () => { s.showStyle = !s.showStyle; draw(); },
        'toggle-qv45': () => { s.gen.qualityV45 = s.gen.qualityV45 === false; s.dirty = true; draw(); },
        'toggle-coords': () => { s.gen.useCoords = !s.gen.useCoords; s.dirty = true; draw(); },
        'save-gen': () => {
            Prefs.edit(d => {
                d.model = s.model;
                for (const k of GEN_COMPARE_KEYS) d.gen[k] = s.gen[k];
            });
            update();
            Kit.toast({ title: 'NAI 생성 옵션을 기본값으로 저장했어요', kind: 'ok', body: Nai.formatGen(s.gen, s.model, { short: true }) });
        },
        'reset-gen': () => {
            const p = Prefs.get();
            s.model = p.model;
            for (const k of GEN_COMPARE_KEYS) s.gen[k] = p.gen[k];
            paintHeaderRight();
            draw();
            Kit.toast({ title: '기본 생성 옵션으로 되돌렸어요' });
        },
        'toggle-seed-lock': () => {
            if (s.seedLocked) {
                s.seedLocked = false;
                s.gen.seed = '';
            } else {
                s.seedLocked = true;
                if (!s.gen.seed) {
                    const shot = shotInView();
                    if (shot?.seed) s.gen.seed = String(shot.seed);
                }
            }
            draw();
        },
        'lock-shot-seed': () => {
            const shot = shotInView();
            if (!shot) return;
            if (s.seedLocked && String(s.gen.seed) === String(shot.seed)) {
                s.seedLocked = false;
                s.gen.seed = '';
            } else {
                s.seedLocked = true;
                s.gen.seed = String(shot.seed);
                Kit.toast({ title: `시드 ${shot.seed} 고정됨`, kind: 'ok', body: '이제 태그만 바꿔 생성해도 구도가 유지돼요.' });
            }
            draw();
        },
        'save-style': () => {
            const { pos, neg } = s.state.style;
            const styleRefs = Refs.list(s.state.refs).filter(r => r.source === 'style');
            const sid = Site.storyPeek().id;
            Prefs.edit(d => {
                d.style = { pos, neg, refs: styleRefs.length ? styleRefs : (d.style.refs || []) };
                if (sid && d.storyStyle?.[sid]) delete d.storyStyle[sid];
            });
            s.styleEdited = false;
            update();
            Kit.toast({ title: '기본 스타일로 저장했어요', kind: 'ok', body: '앞으로 모든 장면의 베이스 맨 앞에 들어가요.' });
        },
        preset: btn => {
            const p = Prefs.get();
            const saved = p.presets.length
                ? p.presets.map(x => ({ label: `${x.name} (${Tags.tokens(x.pos)}토큰${x.refs?.length ? ` · 레퍼런스 ${x.refs.length}` : ''})`, sub: x.pos.slice(0, 60), value: x }))
                : [{ label: '저장된 프리셋 없음', sub: '설정 → 스타일에서 만들 수 있어요', value: null }];
            Kit.menu(btn, [{ header: '스타일 프리셋' }, ...saved, { sep: true }, { label: '설정의 기본 스타일 불러오기', value: 'default' }, { label: '지금 스타일을 새 프리셋으로 저장…', value: 'new' }], async ({ value }) => {
                if (!value) return;
                if (value === 'new') {
                    const name = await Kit.ask(btn, { title: '새 스타일 프리셋', placeholder: '이름 · 예: 수채화 kawacy' });
                    if (!name) return;
                    const { pos, neg } = s.state.style;
                    const styleRefs = Refs.list(s.state.refs).filter(r => r.source === 'style');
                    Prefs.edit(d => { d.presets.push({ id: Prefs.newId('ps'), name: name.trim().slice(0, 40), pos, neg, refs: styleRefs }); });
                    update();
                    Kit.toast({ title: '프리셋 저장', kind: 'ok', body: name });
                    return;
                }
                if (value === 'default') {
                    const cur = Prefs.styleFor();
                    s.state.style = { pos: cur.pos, neg: cur.neg };
                    s.state.refs = Refs.syncStyle(s.state.refs, cur.refs);
                    s.styleEdited = false;
                } else {
                    s.state.style = { pos: value.pos, neg: value.neg ?? s.state.style.neg };
                    s.state.refs = Refs.syncStyle(s.state.refs, value.refs);
                    s.styleEdited = true;
                }
                s.dirty = true;
                draw();
            });
        },
        'add-char': btn => {
            const p = Prefs.get();
            const here = new Set(s.state.chars.map(c => c.id));
            const inRoom = Prefs.activeCharIds(s.roomId, p);
            const left = p.characters.filter(c => !here.has(c.id));
            const items = left.length ? [{ header: '등록 인물' }, ...left.map(c => ({ label: `${c.name} (${Tags.tokens(Tags.join([c.look, c.outfit]))}토큰${c.refs?.length ? ` · 레퍼런스 ${c.refs.length}` : ''})`, sub: inRoom.has(c.id) ? '이 방에서 사용 중' : '다른 방 인물', value: c }))] : [];
            Kit.menu(btn, [...items, { sep: true }, { label: '빈 엑스트라 칸', value: 'extra' }], ({ value }) => {
                const base = { aliases: [], action: '', caption: '', position: null, enabled: true };
                if (value === 'extra') {
                    s.state.chars.push({ ...base, id: `extra${Date.now()}`, source: 'extra', name: `엑스트라 ${s.state.chars.length + 1}`, look: '', uc: '' });
                } else if (value?.id) {
                    s.state.chars.push({ ...base, id: value.id, source: 'saved', name: value.name, aliases: value.aliases, look: Tags.join([value.look, value.outfit]), uc: value.uc });
                    s.state.refs = Refs.syncChar(s.state.refs, '', value);
                }
                s.dirty = true;
                draw();
            });
        },
        'discard-draft': () => {
            drafts.delete(s.messageKey);
            const p = Prefs.get();
            Object.assign(s, { restored: false, dirty: false, model: p.model, gen: { ...p.gen, seed: '' }, seedLocked: false });
            paintHeaderRight();
            const shown = s.rec?.history?.[s.rec.index];
            if (shown) {
                s.state = Engine.copy(shown.state);
                if (shown.model && Models.ALL[shown.model]) s.model = shown.model;
                if (shown.gen) s.gen = { ...s.gen, ...shown.gen, seed: '' };
                paintHeaderRight();
                draw();
            } else {
                s.state = null;
                draw();
                analyze();
            }
        },
        adopt: btn => {
            const c = s.state.chars[Number(btn.dataset.i)];
            if (!c.look.trim()) { Kit.toast({ title: '외형을 먼저 채워 주세요', body: '외형·의상 칸이 비어 있으면 등록해도 쓸 내용이 없어요.' }); return; }
            c.id = Engine.adopt(c);
            c.source = 'saved';
            draw();
            Kit.toast({ title: `'${c.name}'을(를) 등록했어요`, kind: 'ok', body: '이 채팅방에서 켜 뒀어요. 이름과 외형은 설정 → 캐릭터에서 다듬을 수 있어요.' });
        },
        'swap-char': btn => {
            const idx = Number(btn.dataset.i);
            const slot = s.state.chars[idx];
            if (!slot) return;
            const p = Prefs.get();
            if (!p.characters.length) {
                Kit.toast({ title: '등록된 캐릭터가 없어요', body: '설정 → 캐릭터에서 먼저 등록해 주세요.', actions: [{ label: '캐릭터 설정', primary: true, onClick: () => Settings.open('chars') }] });
                return;
            }
            const inRoom = Prefs.activeCharIds(s.roomId, p);
            const sorted = [...p.characters].sort((a, b) => Number(inRoom.has(b.id)) - Number(inRoom.has(a.id)));
            const items = [
                { header: '기존 캐릭터로 교체 (행동·표정 유지)' },
                ...sorted.map(c => {
                    const joined = Tags.join([c.look, c.outfit]);
                    return {
                        label: `${c.name || '(이름 없음)'} (${Tags.tokens(joined)}토큰)`,
                        sub: `${inRoom.has(c.id) ? '이 방 · ' : ''}${joined.slice(0, 56)}`,
                        value: c
                    };
                })
            ];
            Kit.menu(btn, items, ({ value }) => {
                if (!value) return;
                const oldId = slot.source === 'saved' ? slot.id : '';
                Object.assign(slot, {
                    id: value.id,
                    source: 'saved',
                    name: value.name,
                    aliases: [...(value.aliases || [])],
                    look: Tags.join([value.look, value.outfit]),
                    uc: value.uc || ''
                });
                s.state.refs = Refs.syncChar(s.state.refs, oldId, value);
                s.dirty = true;
                draw();
                Kit.toast({ title: `'${value.name}' 외형을 불러왔어요`, kind: 'ok' });
            });
        },
        'copy-char': async btn => {
            const c = s.state.chars[Number(btn.dataset.i)];
            if (!c) return;
            const text = Chars.format({ name: c.name, aliases: c.aliases, look: c.look, outfit: '', uc: c.uc });
            try { await navigator.clipboard.writeText(text); } catch (_) { /* 무시 */ }
            Kit.toast({ title: `'${c.name || '인물'}' 복사했어요`, kind: 'ok', body: '설정 → 캐릭터 → 붙여넣기로 바로 등록할 수 있어요.' });
        },
        'remove-char': btn => {
            const [removed] = s.state.chars.splice(Number(btn.dataset.i), 1);
            if (removed?.source === 'saved' && removed.id) s.state.refs = Refs.syncChar(s.state.refs, removed.id, null);
            s.dirty = true;
            draw();
        },
        'ref-pick': () => s.win?.body.querySelector('[data-ref-file]')?.click(),
        'ref-paste': async () => {
            try {
                const blobs = await Refs.readClipboardImages();
                if (!blobs.length) { Kit.toast({ title: '클립보드에 이미지가 없어요', body: '이미지를 복사한 뒤 다시 누르거나 파일을 끌어다 놓아 주세요.' }); return; }
                await addStudioRefs(blobs);
            } catch (e) {
                Kit.toast({ title: '클립보드 이미지를 읽지 못했어요', kind: 'err', body: String(e?.message || e) });
            }
        },
        'shot-to-ref': async () => {
            const shot = shotInView();
            if (!shot) return;
            const blob = await Vault.image(shot.imageId);
            if (!blob) { Kit.toast({ title: '그림 원본을 찾지 못했어요', kind: 'err' }); return; }
            await addStudioRefs([blob], { name: s.state?.title || `시드 ${shot.seed}`, mode: 'character&style' });
        },
        'ref-del': btn => {
            const idx = Number(btn.dataset.i);
            s.state.refs = Refs.list(s.state.refs).filter((_, j) => j !== idx);
            s.dirty = true;
            draw();
        },
        'ref-zoom': async btn => {
            const r = s.state?.refs?.[Number(btn.dataset.i)];
            if (!r) return;
            const url = (r.imageId && await Engine.imageUrl(r.imageId)) || r.thumb;
            if (url) Kit.lightbox(url);
        },
        'ref-settings': () => Settings.open('style'),
        'ref-promote': btn => {
            const idx = Number(btn.dataset.i);
            const r = s.state?.refs?.[idx];
            if (!r) return;
            const p = Prefs.get();
            const savedSlots = (s.state.chars || []).filter(c => c.source === 'saved' && p.characters.some(x => x.id === c.id));
            const others = p.characters.filter(x => !savedSlots.some(c => c.id === x.id));
            const charChoices = [
                ...savedSlots.map(c => ({ label: `'${c.name}' 캐릭터 기본 레퍼런스로 저장`, sub: '이 장면 등장 인물', value: { kind: 'char', id: c.id, name: c.name } })),
                ...others.map(c => ({ label: `'${c.name}' 캐릭터 기본 레퍼런스로 저장`, sub: '등록 인물', value: { kind: 'char', id: c.id, name: c.name } }))
            ];
            Kit.menu(btn, [
                { header: '어디에 기본값으로 저장할까요?' },
                { label: '기본 스타일의 화풍 레퍼런스로 저장', sub: '모든 장면에 화풍(style)으로 적용', value: { kind: 'style' } },
                ...(charChoices.length ? [{ sep: true }, ...charChoices] : [])
            ], ({ value }) => {
                if (!value) return;
                if (value.kind === 'style') {
                    const entry = Refs.entry({ ...r, mode: r.mode || 'style', source: 'style', charId: '' });
                    Prefs.edit(d => { d.style.refs = [...(d.style.refs || []), entry]; });
                    s.state.refs[idx] = { ...entry };
                    draw();
                    Kit.toast({ title: '기본 화풍 레퍼런스로 저장했어요', kind: 'ok' });
                } else {
                    const entry = Refs.entry({ ...r, name: value.name || r.name, mode: r.mode === 'style' ? 'character' : r.mode, source: 'char', charId: value.id });
                    Prefs.edit(d => {
                        const target = d.characters.find(x => x.id === value.id);
                        if (target) target.refs = [...(target.refs || []), entry];
                    });
                    s.state.refs[idx] = { ...entry };
                    draw();
                    Kit.toast({ title: `'${value.name}' 캐릭터 레퍼런스로 저장했어요`, kind: 'ok' });
                }
            });
        },
        'reload-look': btn => {
            const c = s.state.chars[Number(btn.dataset.i)];
            const saved = Prefs.get().characters.find(x => x.id === c.id);
            if (!saved) { Kit.toast({ title: '저장된 인물을 찾지 못했어요', kind: 'err' }); return; }
            Object.assign(c, { look: Tags.join([saved.look, saved.outfit]), uc: saved.uc, name: saved.name });
            draw();
        },
        'show-in-chat': async () => {
            s.rec.index = s.view;
            await Vault.saveRecord(s.rec);
            const md = s.markdown?.isConnected ? s.markdown : Site.byKey(s.messageKey);
            if (md) Inline.render(md, s.rec);
            draw();
        },
        'load-prompt': () => {
            const shot = shotInView();
            if (!shot) return;
            s.state = Engine.copy(shot.state);
            if (shot.model && Models.ALL[shot.model]) s.model = shot.model;
            if (shot.gen) s.gen = { ...s.gen, ...shot.gen, seed: s.seedLocked ? s.gen.seed : '' };
            s.styleEdited = true;
            paintHeaderRight();
            draw();
            Kit.toast({ title: '프롬프트와 NAI 생성 옵션을 불러왔어요', kind: 'ok', body: Nai.formatGen(s.gen, s.model, { short: true }) });
        },
        'reuse-seed': () => {
            const shot = shotInView();
            if (!shot) return;
            s.gen.seed = String(shot.seed);
            s.seedLocked = true;
            draw();
            Kit.toast({ title: `시드 ${shot.seed} 고정됨`, kind: 'ok' });
        },
        'delete-view': async btn => {
            if (Kit.confirmTap(btn, '삭제')) await Engine.removeShot(s.roomId, s.messageKey, s.view);
        }
    };

    // ── 바깥에서 바뀐 것 반영 ──────────────────────────
    async function recordChanged(key) {
        if (!s || s.messageKey !== key) return;
        const me = s;
        const rec = (await Engine.records(me.roomId)).get(key) || null;
        if (s !== me) return;
        me.rec = rec;
        me.view = rec ? Math.min(me.view, rec.history.length - 1) : -1;
        draw();
    }

    function prefsChanged() {
        if (!s || busy()) return;
        const p = Prefs.get();
        const curStyle = Prefs.styleFor('', p);
        let changed = false;
        // 이 창에서 아직 옵션을 따로 안 건드렸을 때만 전역 설정 변경을 따라간다
        if (!s.dirty) {
            if (p.model !== s.model) { s.model = p.model; changed = true; }
            for (const k of GEN_COMPARE_KEYS) {
                if (s.gen[k] !== p.gen[k]) { s.gen[k] = p.gen[k]; changed = true; }
            }
        }
        const focused = s.win.el.getRootNode().activeElement;
        const editingStyle = focused && s.win.el.contains(focused) && focused.dataset?.bind?.startsWith('style.');
        if (s.state && !editingStyle) {
            if (curStyle.pos !== s.state.style.pos || curStyle.neg !== s.state.style.neg) {
                s.state.style = { pos: curStyle.pos, neg: curStyle.neg };
                s.styleEdited = false;
                changed = true;
            }
            if (!s.styleEdited) {
                const refSig = arr => (arr || []).map(r => `${r.imageId}|${r.source}|${r.charId}|${r.mode}|${r.strength}|${r.fidelity}|${r.enabled !== false}`).join(';');
                let synced = Refs.syncStyle(s.state.refs, curStyle.refs);
                for (const slot of s.state.chars || []) {
                    if (slot.source === 'saved' && slot.id) {
                        const saved = p.characters.find(x => x.id === slot.id);
                        if (saved) synced = Refs.syncChar(synced, slot.id, saved);
                    }
                }
                if (refSig(synced) !== refSig(s.state.refs)) {
                    s.state.refs = synced;
                    changed = true;
                }
            }
        }
        if (!changed) { update(); return; }
        paintHeaderRight();
        if (focused && s.win.el.contains(focused)) update(); else draw();   // 입력 중이면 통째로 다시 그리지 않는다
    }

    return { open, recordChanged, prefsChanged, refreshAnlas };
})();

// Settings — 시스템 설정처럼 생긴 창. 입력한 칸 하나만 그때그때 저장한다(Prefs.edit / Prefs.setKey).
const Settings = (() => {
    'use strict';
    const { esc, icon } = Kit;

    // 사이드바 아이콘은 색 타일 없이 파란 선 아이콘 한 가지 (크랙 RP 도우미와 같은 모양)
    const PANES = [
        { id: 'api', label: '연결', icon: icon.key },
        { id: 'style', label: '스타일', icon: icon.palette },
        { id: 'chars', label: '캐릭터', icon: icon.person },
        { id: 'room', label: '이 채팅방', icon: icon.chat },
        { id: 'gen', label: '생성 옵션', icon: icon.sliders },
        { id: 'storage', label: '저장 공간', icon: icon.disk }
    ];

    let win = null;
    let pane = 'api';
    let person = null;      // 캐릭터 화면에서 열어 둔 인물 id
    let stopListening = null;
    let backupWithKeys = false;
    let charQuery = '';
    let charFilter = 'all'; // 'all' | 'room'
    let pasteOpen = false;
    let pasteDraft = '';
    let savedTimer = 0;
    const pendingSaves = new Map();

    function flashSaved() {
        const pill = win?.el.querySelector('[data-saved]');
        if (!pill) return;
        pill.classList.add('is-on');
        clearTimeout(savedTimer);
        savedTimer = setTimeout(() => pill.classList.remove('is-on'), 1600);
    }

    function flushPending() {
        for (const [k, job] of pendingSaves) {
            clearTimeout(job.timer);
            pendingSaves.delete(k);
            job.run();
        }
    }

    function cancelPending(key) {
        const job = pendingSaves.get(key);
        if (job) { clearTimeout(job.timer); pendingSaves.delete(key); }
    }

    function scheduleSave(key, run, delay = 220) {
        cancelPending(key);
        const timer = setTimeout(() => {
            pendingSaves.delete(key);
            run();
            flashSaved();
        }, delay);
        pendingSaves.set(key, { timer, run });
    }

    function grow(ta) {
        if (!ta) return;
        ta.style.height = 'auto';
        ta.style.height = `${Math.min(300, Math.max(54, ta.scrollHeight + 2))}px`;
    }

    async function copyText(text, title = '복사했어요', body = '') {
        try {
            await navigator.clipboard.writeText(text);
            Kit.toast({ title, kind: 'ok', body });
        } catch (_) {
            const ta = Object.assign(document.createElement('textarea'), { value: text });
            ta.style.cssText = 'position:fixed;opacity:0';
            document.body.append(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            Kit.toast({ title, kind: 'ok', body });
        }
    }

    function open(which) {
        if (which) pane = which;
        if (win && Kit.windows.has('settings')) { win.raise(); draw(); return; }
        win = Kit.window({
            id: 'settings', cls: 'settings', title: '크랙 페인터 설정', sidebar: true,
            onClose: () => { flushPending(); win = null; stopListening?.(); stopListening = null; }
        });
        win.body.innerHTML = `
          <div class="settings-side" data-drag>
            ${Kit.trafficLights()}
            <div class="side-brand"><img src="${APP_ICON}" alt=""><b>크랙 페인터</b></div>
            <nav class="settings-nav scroll" aria-label="설정 메뉴">${PANES.map(p => `<button type="button" data-pane="${p.id}">${p.icon}<span>${p.label}</span></button>`).join('')}</nav>
            <div class="side-ver">크랙 페인터 ${esc(VERSION)}</div>
          </div>
          <div class="settings-main">
            <div class="chrome" data-drag><div class="chrome-c"><b></b></div><div class="chrome-r"><span class="saved-pill" data-saved>저장됨</span><button type="button" class="win-close-x" data-light="close" title="닫기" aria-label="닫기">${icon.close}</button></div></div>
            <div class="settings-pane scroll"></div>
          </div>`;
        wire(win.el);
        // 다른 탭에서 바꾸면 새로 그린다 (입력 중이면 기다린다)
        stopListening = Prefs.subscribe((what, remote) => {
            if (!remote || (what !== 'settings' && what !== 'secrets') || !win) return;
            const focused = win.el.getRootNode().activeElement;
            if (!(focused && win.el.contains(focused) && /INPUT|TEXTAREA|SELECT/.test(focused.tagName))) draw();
        });
        draw();
    }

    function styleLintHtml(posText, negText) {
        const items = [
            ...Tags.lintWeights(posText).map(m => `[포지티브] ${m}`),
            ...Tags.lintWeights(negText).map(m => `[네거티브] ${m}`)
        ];
        if (!items.length) return '';
        return `<div class="hints">${items.map(t => `<div class="hint is-error">${icon.warn}<span class="fill">가중치(::) 문법 · ${esc(t)}</span></div>`).join('')}</div>`;
    }

    function refreshStyleTokens() {
        if (!win || pane !== 'style') return;
        const p = Prefs.get();
        const m = Models.get(p.model);
        const posVal = win.el.querySelector('[data-k="style.pos"]')?.value ?? p.style.pos;
        const negVal = win.el.querySelector('[data-k="style.neg"]')?.value ?? p.style.neg;
        const posTok = Tags.tokens(posVal);
        const negTok = Tags.tokens(negVal);
        const ucId = Nai.ucPick(m.id, p.gen.ucPreset);
        const fullNegTok = Tags.tokens(Nai.negative(negVal, m.id, p.gen.ucPreset));
        const warnAt = Math.floor(m.budget * 0.9);
        const posBadge = win.el.querySelector('[data-style-pos-tok]');
        if (posBadge) {
            posBadge.textContent = `${posTok} / ${m.budget} 토큰 (${m.label})`;
            posBadge.classList.toggle('is-danger', posTok > m.budget);
            posBadge.classList.toggle('is-warn', posTok <= m.budget && posTok >= warnAt);
        }
        const negBadge = win.el.querySelector('[data-style-neg-tok]');
        if (negBadge) {
            negBadge.textContent = `기본 ${negTok} · ${Nai.UC_NAMES[ucId]} 합산 ${fullNegTok} / ${m.budget} 토큰`;
            negBadge.classList.toggle('is-danger', fullNegTok > m.budget);
            negBadge.classList.toggle('is-warn', fullNegTok <= m.budget && fullNegTok >= warnAt);
        }
        const lintBox = win.el.querySelector('[data-style-lint]');
        if (lintBox) lintBox.innerHTML = styleLintHtml(posVal, negVal);
    }

    function refreshPersonTokens() {
        if (!win || pane !== 'chars' || !person) return;
        const p = Prefs.get();
        const cur = p.characters.find(x => x.id === person);
        if (!cur) return;
        const m = Models.get(p.model);
        const lookVal = win.el.querySelector('[data-c="look"]')?.value ?? cur.look;
        const outfitVal = win.el.querySelector('[data-c="outfit"]')?.value ?? cur.outfit;
        const ucVal = win.el.querySelector('[data-c="uc"]')?.value ?? cur.uc;
        const lookTok = Tags.tokens(lookVal);
        const outfitTok = Tags.tokens(outfitVal);
        const totalTok = Tags.tokens(Tags.join([lookVal, outfitVal]));
        const ucTok = Tags.tokens(ucVal);
        const warnAt = Math.floor(m.budget * 0.9);
        const set = (sel, txt, over = false, near = false) => {
            const el = win.el.querySelector(sel);
            if (!el) return;
            el.textContent = txt;
            el.classList.toggle('is-danger', over);
            el.classList.toggle('is-warn', !over && near);
        };
        set('[data-person-total-tok]', `외형+의상 ${totalTok} / ${m.budget} 토큰`, totalTok > m.budget, totalTok >= warnAt);
        set('[data-person-look-tok]', `${lookTok} 토큰`);
        set('[data-person-outfit-tok]', `${outfitTok} 토큰`);
        set('[data-person-uc-tok]', `${ucTok} 토큰`, ucTok > m.budget, ucTok >= warnAt);
        const box = win.el.querySelector('[data-stray]');
        if (box) box.innerHTML = strayHtml({ look: lookVal, outfit: outfitVal, uc: ucVal });
    }

    function draw() {
        if (!win) return;
        for (const b of win.el.querySelectorAll('.settings-nav button')) { const on = b.dataset.pane === pane; b.classList.toggle('is-on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); }
        win.el.querySelector('.settings-main .chrome-c b').textContent = PANES.find(p => p.id === pane).label;
        const box = win.el.querySelector('.settings-pane');
        const y = box.scrollTop;
        box.innerHTML = { api: apiPane, style: stylePane, chars: charsPane, room: roomPane, gen: genPane, storage: storagePane }[pane]();
        box.scrollTop = y;
        box.querySelectorAll('textarea').forEach(grow);
        if (pane === 'style') refreshStyleTokens();
        if (pane === 'chars' && person) refreshPersonTokens();
        if (pane === 'storage') fillStorage();
    }

    const v = x => esc(x ?? '');
    const row = (label, small, control) => `<div class="cell"><span class="cell-label"><b>${label}</b>${small ? `<small>${small}</small>` : ''}</span>${control}</div>`;
    const select = (k, choices, value, extra = '') => `<select class="dropdown" data-k="${k}"${extra} style="width:auto">${Kit.options(choices, value)}</select>`;

    // ── 연결 ───────────────────────────────────────────
    const SHAPES = { naiKey: /^pst-/, openrouterKey: /^sk-or-/, geminiKey: /^AIza/, claudeKey: /^sk-ant-/, deepseekKey: /^sk-(?!ant-|or-)/ };
    const KEY_NAMES = { naiKey: 'NovelAI 토큰(pst-…)', openrouterKey: 'OpenRouter 키(sk-or-…)', geminiKey: 'Gemini 키(AIza…)', claudeKey: 'Claude 키(sk-ant-…)', deepseekKey: 'DeepSeek 키(sk-…)' };
    const PREFIX = { naiKey: 'pst-', openrouterKey: 'sk-or-', geminiKey: 'AIza', claudeKey: 'sk-ant-', deepseekKey: 'sk-' };
    const whoseKey = value => Object.keys(SHAPES).find(f => SHAPES[f].test(value)) || null;

    function keyHint(field, value) {
        if (!value) return '아직 없음';
        const owner = whoseKey(value);
        if (owner && owner !== field) return `<span class="bad-text">이건 ${KEY_NAMES[owner]}예요. 여기에는 ${KEY_NAMES[field]}를 넣어야 해요.</span>`;
        if (!owner) return `<span class="warn-text">저장됨 · 보통 ${PREFIX[field]} 로 시작하는데 형식이 달라요</span>`;
        return '저장됨 · 이 브라우저의 확장 프로그램 저장소에만 있어요';
    }

    function keyRow(field, label, placeholder, keys) {
        return `<div class="cell"><span class="cell-label"><b>${label}</b><small data-hint="${field}">${keyHint(field, keys[field])}</small></span>
            <input class="input is-mono" type="password" autocomplete="off" data-secret="${field}" placeholder="${placeholder}" value="${v(keys[field])}" style="max-width:260px"></div>`;
    }

    function apiPane() {
        const p = Prefs.get();
        const k = Prefs.keys();
        const a = p.analyzer;
        let analyzer;
        if (a.provider === 'none') {
            analyzer = '<div class="cell"><span class="cell-label dim">분석 AI 없이 NovelAI 토큰만으로 써요. 스튜디오를 열면 등록 인물만 채워진 빈 장면이 나오고, 장면 태그와 자세는 직접 쓰면 돼요. 번개 버튼(바로 생성)은 외형·스타일만으로 그려요.</span></div>';
        } else {
            analyzer = a.provider === 'claude'
                ? keyRow('claudeKey', 'Claude 키', 'sk-ant-…', k) + row('모델', '<a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener" style="color:var(--accent)">Anthropic Console</a>에서 발급', select('analyzer.claudeModel', Analyst.CLAUDE_MODELS, a.claudeModel))
                : a.provider === 'deepseek'
                    ? keyRow('deepseekKey', 'DeepSeek 키', 'sk-…', k) + row('모델', '', select('analyzer.deepseekModel', Analyst.DEEPSEEK_MODELS, a.deepseekModel))
                    : keyRow('geminiKey', 'Gemini 키', 'AIza…', k) + row('모델', '<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--accent)">Google AI Studio</a>에서 무료로 키를 받을 수 있어요', select('analyzer.geminiModel', Analyst.GEMINI_MODELS, a.geminiModel));
            analyzer += row('생각 깊이', '깊을수록 장면 선택이 정확하지만 느려요', select('analyzer.thinking', [['auto', '자동'], ['fast', '빠르게'], ['normal', '보통'], ['deep', '깊게']], a.thinking))
                + '<div class="cell"><span class="cell-label" data-llm-status><small>키와 모델이 맞는지 짧은 요청으로 확인해요</small></span><button class="button" data-do="test-llm">확인</button></div>';
        }
        return `
          <div class="caption">NovelAI (그림)</div>
          <div class="card">
            ${keyRow('naiKey', 'API 토큰', 'pst-…', k)}
            <div class="cell"><span class="cell-label" data-nai-status><small>NovelAI 계정 설정 → Get Persistent API Token</small></span><button class="button" data-do="test-nai">확인</button></div>
          </div>
          <div class="caption">장면 분석 AI</div>
          <div class="card">
            ${row('사용할 AI', '채팅을 읽고 어떤 장면을 그릴지 고르는 역할 · NovelAI 토큰과는 별개예요', Kit.seg('provider', [['gemini', 'Gemini'], ['claude', 'Claude'], ['deepseek', 'DeepSeek'], ['none', '안 씀']], a.provider))}
            ${analyzer}
          </div>
          <p class="aside">키는 Tampermonkey/Violentmonkey 저장소에 저장돼요. 탭을 여러 개 열어도 다른 탭이 지우지 않아요. 스크립트를 지우고 새로 설치하면 저장소도 같이 지워지니까, 업데이트는 설치된 스크립트를 덮어쓰는 방식으로 해 주세요.</p>`;
    }

    // 붙여넣은 키 저장. 다른 서비스 키 모양이면 맞는 칸으로 옮긴다.
    const lastSaved = {};
    function saveKey(field, raw) {
        const value = String(raw || '').replace(/^Bearer\s+/i, '').trim();
        if (lastSaved[field] === value) return;
        lastSaved[field] = value;
        if (field === 'naiProxyUrl') {
            Prefs.setKey('naiProxyUrl', value.replace(/\/+$/, ''));
            return;
        }
        const owner = whoseKey(value);
        if (owner && owner !== field) {
            Prefs.setKey(owner, value);
            const current = Prefs.keys()[field];
            if (current && whoseKey(current) && whoseKey(current) !== field) Prefs.setKey(field, '');
            Kit.toast({ title: `${KEY_NAMES[owner]}이라 그 칸에 넣었어요`, body: `${KEY_NAMES[field]} 칸에는 그 서비스의 키를 따로 넣어 주세요.`, kind: 'ok' });
            draw();
            return;
        }
        Prefs.setKey(field, value);
        const hint = win?.el.querySelector(`[data-hint="${field}"]`);
        if (hint) hint.innerHTML = keyHint(field, value);
    }

    // ── 레퍼런스 공통 부품 (스타일 · 캐릭터) ───────────────
    function refSectionHtml(refs, scope, modelId, emptyLabel) {
        const list = Array.isArray(refs) ? refs : [];
        const modes = Refs.modesFor(modelId);
        const max = Refs.maxFor(modelId);
        const activeCnt = list.filter(r => r && r.enabled !== false).length;
        const items = list.length
            ? `<div class="ref-list">${list.map((r, i) => `
                <div class="ref-item${r.enabled === false ? ' is-off' : ''}">
                  <div class="ref-thumb" data-do="ref-zoom" data-img-id="${esc(r.imageId)}" data-thumb="${esc(r.thumb)}" title="클릭해 크게 보기">
                    ${r.thumb ? `<img src="${esc(r.thumb)}" alt="">` : ''}
                  </div>
                  <div class="ref-body">
                    <div class="ref-top">
                      <span class="ref-name" title="${esc(r.name)}">${esc(r.name || '레퍼런스')}</span>
                      ${Kit.toggle(`ref-${scope}-${i}`, r.enabled !== false)}
                      <button type="button" class="iconbutton is-small" data-do="ref-del" data-scope="${scope}" data-i="${i}" title="삭제">${icon.bin}</button>
                    </div>
                    <div class="ref-controls">
                      <select class="dropdown is-compact" data-ref-mode="${scope}:${i}" title="레퍼런스 적용 범위">${Kit.options(modes, r.mode)}</select>
                      <label class="ref-slider" title="강도 (Strength 0.05 ~ 1.00)"><span>강도</span>
                        <input type="range" min="0.05" max="1" step="0.05" data-ref-num="${scope}:${i}:strength" value="${esc(r.strength)}"><b>${Number(r.strength ?? 1).toFixed(2)}</b></label>
                      <label class="ref-slider" title="충실도 (Fidelity 0.00 ~ 1.00)"><span>충실도</span>
                        <input type="range" min="0" max="1" step="0.05" data-ref-num="${scope}:${i}:fidelity" value="${esc(r.fidelity)}"><b>${Number(r.fidelity ?? 1).toFixed(2)}</b></label>
                    </div>
                  </div>
                </div>`).join('')}</div>`
            : `<div class="ref-empty" data-do="ref-pick" data-scope="${scope}">${icon.ref}<span>${esc(emptyLabel)}</span></div>`;
        return `
          <div class="caption">
            <span>${scope === 'style' ? '화풍 레퍼런스' : '캐릭터 레퍼런스'}</span>
            <span class="layer-hint">${icon.ref}Precise Reference</span>
            ${list.length ? `<span class="tag${activeCnt ? ' is-blue' : ''}">${activeCnt ? `활성 ${activeCnt}장 · 5 Anlas` : `꺼짐 (${list.length})`}</span>` : `<span class="dim small">최대 ${max}장</span>`}
            <span class="fill"></span>
            <button type="button" class="button is-ghost is-mini" data-do="ref-paste" data-scope="${scope}">${icon.paste}클립보드</button>
            <button type="button" class="button is-mini" data-do="ref-pick" data-scope="${scope}">${icon.add}이미지 추가</button>
            <input type="file" accept="image/*" multiple data-ref-file="${scope}" class="hide">
          </div>
          <div class="card ref-drop" data-ref-drop="${scope}">${items}</div>`;
    }

    function updateScopedRefs(scope, fn) {
        if (scope === 'style') {
            Prefs.edit(d => { d.style.refs = fn(Refs.list(d.style.refs, { mode: 'style', source: 'style' })); });
        } else if (scope === 'char' && person) {
            editPerson(c => { c.refs = fn(Refs.list(c.refs, { mode: 'character', source: 'char', charId: c.id, name: c.name || '캐릭터' })); });
        }
        flashSaved();
    }

    async function addRefBlobs(scope, blobs) {
        const arr = Array.from(blobs || []).filter(Boolean);
        if (!arr.length) return;
        const p = Prefs.get();
        const max = Refs.maxFor(p.model);
        const curChar = scope === 'char' ? p.characters.find(x => x.id === person) : null;
        const curLen = scope === 'style' ? (p.style.refs?.length || 0) : (curChar?.refs?.length || 0);
        if (curLen >= max) {
            Kit.toast({ title: `레퍼런스는 최대 ${max}장까지 넣을 수 있어요`, kind: 'err' });
            return;
        }
        const entries = [];
        const sliceToIngest = arr.slice(0, max - curLen);
        const hud = window.__dearestUploadHud;
        if (hud?.show) {
            hud.show({ title: '레퍼런스 이미지 불러오는 중…', current: 0, total: sliceToIngest.length, detail: sliceToIngest[0]?.name || '' });
        }
        for (let ri = 0; ri < sliceToIngest.length; ri++) {
            const blob = sliceToIngest[ri];
            if (hud?.show) {
                hud.show({ title: '레퍼런스 이미지 불러오는 중…', current: ri, total: sliceToIngest.length, detail: blob.name || `이미지 ${ri + 1}` });
            }
            const opts = scope === 'style'
                ? { name: blob.name || '화풍 레퍼런스', mode: 'style', source: 'style' }
                : { name: blob.name || curChar?.name || '캐릭터', mode: 'character', source: 'char', charId: person };
            entries.push(await Refs.ingest(blob, opts));
        }
        if (hud?.finish) hud.finish(`레퍼런스 이미지 ${entries.length}장 등록 완료!`);
        if (!entries.length) return;
        updateScopedRefs(scope, list => [...list, ...entries]);
        draw();
        Kit.toast({ title: `레퍼런스 ${entries.length}장 추가했어요`, kind: 'ok', body: scope === 'style' ? '모든 장면에 화풍 레퍼런스로 함께 보내요.' : '이 인물이 등장할 때 자동으로 함께 보내요.' });
    }

    // ── 스타일 ─────────────────────────────────────────
    function stylePane() {
        const p = Prefs.get();
        const peek = Site.storyPeek();
        const storyPresetId = peek.id ? (p.storyStyle?.[peek.id] || '') : '';
        const storyChoices = [['', '기본 스타일 사용'], ...p.presets.map(x => [x.id, x.name])];
        const storyRow = peek.id && p.presets.length
            ? `<div class="caption">이 스토리 스타일 · ${esc(peek.name || '현재 스토리')}</div>
               <div class="card">${row('사용할 스타일', '이 스토리에서만 이 프리셋을 써요. 다른 스토리에는 영향이 없어요.', `<select class="dropdown" data-story-style style="width:auto">${Kit.options(storyChoices, storyPresetId)}</select>`)}</div>`
            : '';
        const presets = p.presets.length
            ? p.presets.map(x => `<div class="cell"><span class="cell-label"><b>${esc(x.name)} <span class="tag">${Tags.tokens(x.pos)} 토큰</span>${x.refs?.length ? ` <span class="tag is-blue">레퍼런스 ${x.refs.length}</span>` : ''}${storyPresetId === x.id ? ' <span class="tag is-blue">이 스토리</span>' : ''}</b><small class="is-mono">${esc(x.pos.slice(0, 90) || '(포지티브 없음)')}</small></span>
                <button class="button" data-do="preset-apply" data-id="${esc(x.id)}">적용</button>
                <button class="button is-ghost is-mini" data-do="preset-overwrite" data-id="${esc(x.id)}" title="지금 기본 스타일 내용과 화풍 레퍼런스로 이 프리셋 덮어쓰기">덮어쓰기</button>
                <button class="iconbutton is-small" data-do="preset-del" data-id="${esc(x.id)}" title="삭제">${icon.bin}</button></div>`).join('')
            : '<div class="cell"><span class="cell-label dim">저장된 프리셋이 없어요. 작가 조합이나 화풍 레퍼런스를 바꿔 가며 쓸 때 편해요.</span></div>';
        return `
          ${storyRow}
          <div class="caption"><span>기본 스타일</span><span class="fill"></span>
            <button class="button is-ghost is-mini" data-do="style-copy">${icon.copy}복사</button>
            <button class="button is-ghost is-mini is-danger" data-do="style-clear">비우기</button>
          </div>
          <div class="card">
            <div class="cell is-col"><div class="line"><span class="fill">포지티브 · 작가 · 화풍 · 퀄리티</span><span class="tag" data-style-pos-tok></span></div><textarea class="textarea is-mono" data-k="style.pos" spellcheck="false" placeholder="artist:이름, 0.8::artist:다른작가::, painterly, …">${v(p.style.pos)}</textarea></div>
            <div class="cell is-col"><div class="line"><span class="fill">네거티브</span><span class="tag" data-style-neg-tok></span></div><textarea class="textarea is-mono is-short" data-k="style.neg" spellcheck="false" placeholder="lowres, bad anatomy, …">${v(p.style.neg)}</textarea></div>
          </div>
          <div data-style-lint></div>
          ${refSectionHtml(p.style.refs, 'style', p.model, '이미지를 끌어다 놓거나 「+ 이미지 추가」를 눌러 기본 화풍 레퍼런스를 등록하세요')}
          <p class="aside">여기서 바꾼 스타일 태그와 화풍 레퍼런스는 열려 있는 스튜디오와 다음 바로 생성·리롤에 바로 적용돼요. 레퍼런스가 켜져 있으면 NovelAI가 생성당 5 Anlas를 써요.</p>
          <div class="caption"><span>프리셋</span><span class="fill"></span><button class="button" data-do="preset-new">${icon.add}지금 스타일로 추가</button></div>
          <div class="card">${presets}</div>`;
    }

    // ── 캐릭터 ─────────────────────────────────────────
    function strayHtml(c) {
        const stray = Tags.split(Tags.join([c.look, c.outfit])).filter(Tags.isFrame);
        const syntax = [
            ...Tags.lintWeights(c.look).map(m => `[외형] ${m}`),
            ...Tags.lintWeights(c.outfit).map(m => `[기본 의상] ${m}`),
            ...Tags.lintWeights(c.uc).map(m => `[UC] ${m}`)
        ];
        const blocks = [];
        for (const msg of syntax) {
            blocks.push(`<div class="hint is-error">${icon.warn}<span class="fill">가중치(::) 문법 · ${esc(msg)}</span></div>`);
        }
        if (stray.length) {
            blocks.push(`<div class="hint is-warn">${icon.warn}<span class="fill">작가·화풍 태그가 섞여 있어요: <code>${esc(stray.join(', '))}</code><br>그림 전체에 걸리는 태그라 캐릭터 칸이 아니라 베이스에 있어야 해요.</span><button class="button" data-do="person-lift">스타일로 옮기기</button></div>`);
        }
        return blocks.length ? `<div class="hints">${blocks.join('')}</div>` : '';
    }

    function visibleChars(p, roomId, inRoom) {
        const q = charQuery.trim().toLowerCase();
        return p.characters
            .map((c, idx) => ({ c, idx, on: Boolean(roomId && inRoom.has(c.id)) }))
            .filter(({ c, on }) => {
                if (charFilter === 'room' && roomId && !on) return false;
                if (!q) return true;
                return [c.name, ...(c.aliases || []), c.look, c.outfit].join(' ').toLowerCase().includes(q);
            })
            .sort((a, b) => Number(b.on) - Number(a.on) || a.idx - b.idx);
    }

    function charsPane() {
        const p = Prefs.get();
        const roomId = Site.room();
        const inRoom = Prefs.activeCharIds(roomId, p);
        const open_ = p.characters.find(x => x.id === person);
        if (open_) return personPane(open_, roomId, inRoom.has(open_.id));

        const shown = visibleChars(p, roomId, inRoom);
        const pasteCard = pasteOpen ? `
          <div class="card paste-box">
            <div class="cell is-col">
              <div class="line">
                <b>텍스트 · JSON으로 한 번에 붙여넣기</b>
                <span class="fill"></span>
                <button class="button" data-do="paste-clipboard">${icon.paste}클립보드 읽기</button>
                <button class="iconbutton is-small" data-do="paste-close" title="닫기">${icon.close}</button>
              </div>
              <textarea class="textarea is-mono" data-paste-text spellcheck="false" placeholder="지원 형식:&#10;1) 이름: 1boy, white hair, green eyes… (한 줄에 한 명씩)&#10;2) 복사 버튼으로 복사한 캐릭터 블록 / 여러 명&#10;3) 크랙 페인터 JSON · NAI 오토세이버 대기열 JSON&#10;4) 외형 태그 덩어리만 붙여넣기">${esc(pasteDraft)}</textarea>
              <div class="line">
                <span class="dim small fill">같은 이름이 있으면 내용을 업데이트하고, 새 인물은 이 방에 바로 켜 둬요.</span>
                <button class="button is-primary" data-do="paste-apply">등록하기</button>
              </div>
            </div>
          </div>` : '';

        const list = shown.length
            ? `<div class="card people">${shown.map(({ c, on }) => {
                const joined = Tags.join([c.look, c.outfit]);
                const tok = Tags.tokens(joined);
                const badWeight = Tags.lintWeights(c.look).length || Tags.lintWeights(c.outfit).length || Tags.lintWeights(c.uc).length;
                return `
                <div class="person-row">
                  <button class="person-open" data-person="${esc(c.id)}">
                    <span class="avatar">${esc((c.name || '?').slice(0, 1))}</span>
                    <span class="who">
                      <b>${esc(c.name || '(이름 없음)')}${c.aliases?.length ? `<span class="dim small">${esc(c.aliases.join(', '))}</span>` : ''}<span class="tag">${tok} 토큰</span>${c.refs?.length ? `<span class="tag is-blue">레퍼런스 ${c.refs.length}</span>` : ''}${badWeight ? '<span class="tag is-danger">:: 문법 오류</span>' : ''}</b>
                      <small class="is-mono">${esc(joined.slice(0, 90) || '외형 없음')}</small>
                    </span>
                  </button>
                  <div class="person-acts">
                    <button class="iconbutton is-small" data-do="row-copy" data-id="${esc(c.id)}" title="클립보드에 복사">${icon.copy}</button>
                    <button class="iconbutton is-small" data-do="row-dup" data-id="${esc(c.id)}" title="복제">${icon.dup}</button>
                    <button class="iconbutton is-small" data-do="row-del" data-id="${esc(c.id)}" title="삭제">${icon.bin}</button>
                    ${roomId ? Kit.toggle(`room-${c.id}`, on) : ''}
                  </div>
                </div>`;
            }).join('')}</div>`
            : `<div class="card"><div class="cell"><span class="cell-label dim">${p.characters.length ? '검색 조건에 맞는 인물이 없어요.' : '아직 없어요. 「새 인물」이나 「붙여넣기」, 「JSON 불러오기」로 바로 추가해 보세요.'}</span></div></div>`;

        return `
          <div class="toolbar">
            <button class="button is-primary" data-do="person-new">${icon.add}새 인물</button>
            <button class="button" data-do="paste-toggle">${icon.paste}붙여넣기</button>
            <button class="button" data-do="chars-file">${icon.upload}JSON 불러오기</button>
            <input type="file" accept=".json,application/json" data-chars-file class="hide">
            ${p.characters.length ? `<button class="button" data-do="chars-copy" title="보이는 인물 전부 복사">${icon.copy}복사</button>` : ''}
            <span class="fill"></span>
            ${roomId && p.characters.length ? Kit.seg('char-filter', [['all', `전체 ${p.characters.length}`], ['room', `이 방 ${inRoom.size}`]], charFilter, 'is-small') : ''}
          </div>
          ${pasteCard}
          ${p.characters.length >= 4 ? `<div class="toolbar"><input class="input" data-char-search value="${esc(charQuery)}" placeholder="이름 · 별칭 · 태그 검색…"></div>` : ''}
          ${list}
          <p class="aside">목록에서 바로 복사 · 복제 · 삭제 · 이 방 켜기/끄기를 할 수 있어요. 같은 스토리에서 새 채팅방을 열면 마지막으로 쓰던 인물을 자동으로 이어받아요.</p>`;
    }

    function personPane(c, roomId, inRoom) {
        const p = Prefs.get();
        return `
          <div class="line" style="margin-bottom:12px">
            <button class="button is-ghost" data-do="person-back">${icon.back}모든 인물</button>
            <span class="fill"></span>
            <button class="button" data-do="person-copy">${icon.copy}복사</button>
            <button class="button" data-do="person-dup">${icon.dup}복제</button>
            <button class="button is-danger" data-do="person-del">삭제</button>
          </div>
          <div class="card">
            ${row('이름', '채팅에 나오는 이름 그대로', `<input class="input" data-c="name" value="${v(c.name)}" style="max-width:260px">`)}
            ${row('별칭', '쉼표로 구분 · 성만, 애칭 등', `<input class="input" data-c="aliases" value="${v(c.aliases.join(', '))}" style="max-width:260px">`)}
            ${row('인물 구분', '유저(1인칭 화자)로 지정하면 3인칭·POV 스냅에서 상대 캐릭터와 명확히 구분해요', `<select class="dropdown" data-c="role" style="width:auto">${Kit.options([['npc', '상대 캐릭터'], ['user', '유저 (내 프로필)']], c.role === 'user' ? 'user' : 'npc')}</select>`)}
            ${roomId ? row('이 채팅방에서 사용', '같은 스토리의 다음 채팅방에서도 유지돼요', Kit.toggle('person-room', inRoom)) : ''}
          </div>
          <div class="caption"><span>캐릭터 프롬프트</span><span class="layer-hint">${icon.person}char_captions</span><span class="fill"></span><span class="tag" data-person-total-tok></span></div>
          <div class="card">
            <div class="cell is-col"><div class="line"><span class="fill">외형 · 성별, 머리, 눈, 체형</span><span class="tag" data-person-look-tok></span></div><textarea class="textarea is-mono" data-c="look" spellcheck="false" placeholder="girl, long black hair, red eyes, slender">${v(c.look)}</textarea></div>
            <div class="cell is-col"><div class="line"><span class="fill">기본 의상 · 장면에서 갈아입으면 AI가 바꿔요</span><span class="tag" data-person-outfit-tok></span></div><textarea class="textarea is-mono is-short" data-c="outfit" spellcheck="false" placeholder="white shirt, black skirt">${v(c.outfit)}</textarea></div>
            <div class="cell is-col"><div class="line"><span class="fill">이 인물만의 UC</span><span class="tag" data-person-uc-tok></span></div><input class="input is-mono" data-c="uc" spellcheck="false" value="${v(c.uc)}"></div>
          </div>
          ${refSectionHtml(c.refs, 'char', p.model, '이미지를 끌어다 놓거나 「+ 이미지 추가」로 이 인물의 고정 레퍼런스를 넣으세요')}
          <p class="aside">이 인물이 장면에 등장하면 레퍼런스도 자동으로 따라가고, 스튜디오에서 인물을 끄면 같이 꺼져요. 입력하는 대로 자동 저장돼요.</p>
          <div data-stray>${strayHtml(c)}</div>`;
    }

    // ── 이 채팅방 ──────────────────────────────────────
    function roomPane() {
        const roomId = Site.room();
        if (!roomId) return '<div class="card"><div class="cell"><span class="cell-label dim">채팅방을 열면 방별 설정이 보여요.</span></div></div>';
        const p = Prefs.get();
        const r = p.rooms[roomId] || {};
        const inRoom = Prefs.activeCharIds(roomId, p);
        const peopleName = { auto: '자동', 1: '1명', 2: '최대 2명', 3: '최대 3명' }[p.scene.people] || '자동';
        const camName = { observer: '3인칭 (유저 미참여)', pov: 'POV 스냅', free: '자유' }[p.scene.camera || 'pov'] || 'POV 스냅';
        const cast = p.characters.length
            ? p.characters.map(c => row(esc(c.name || '(이름 없음)'), `<span class="is-mono">${esc(Tags.join([c.look, c.outfit]).slice(0, 70))}</span>`, Kit.toggle(`room-${c.id}`, inRoom.has(c.id)))).join('')
            : '<div class="cell"><span class="cell-label dim">등록한 인물이 없어요.</span><button class="button" data-do="goto-chars">캐릭터 등록</button></div>';
        const focusChoices = [['', '자동'], ...p.characters.filter(c => inRoom.has(c.id)).map(c => [c.id, c.name])];
        return `
          <div class="caption">
            <span>이 방에 나오는 인물 (${inRoom.size}/${p.characters.length})</span>
            <span class="fill"></span>
            ${p.characters.length ? '<button class="button is-ghost" data-do="room-all-on">모두 켜기</button><button class="button is-ghost" data-do="room-all-off">모두 끄기</button>' : ''}
            <button class="button" data-do="goto-chars">${icon.person}캐릭터 관리</button>
          </div>
          <div class="card">${cast}</div>
          <div class="caption">인원</div>
          <div class="card">
            ${row('그릴 인원', `기본값: ${esc(peopleName)}`, Kit.seg('room-people', [['default', '기본값'], ['auto', '자동'], ['1', '1명'], ['2', '최대 2명'], ['3', '최대 3명']], String(r.people || 'default')))}
            ${row('꼭 그릴 인물', '인원을 1명으로 하면 이 인물을 그려요 · 자동이면 AI가 장면의 중심 인물을 골라요', `<select class="dropdown" data-room="focus" style="width:auto">${Kit.options(focusChoices, r.focus || '')}</select>`)}
            ${row('카메라', `기본값: ${esc(camName)}`, Kit.seg('room-camera', [['default', '기본값'], ['observer', '3인칭'], ['pov', 'POV'], ['free', '자유']], String(r.camera || 'default')))}
          </div>
          <div class="caption">세계관 · 장소 메모</div>
          <div class="card"><div class="cell is-col"><textarea class="textarea" data-room="note" placeholder="예: 1920년대 경성. 주인공 집은 한옥, 카페는 서양식 인테리어.">${v(r.note)}</textarea></div></div>
          <p class="aside">장면 분석 AI가 참고해요. 프롬프트에 그대로 들어가지는 않아요.</p>
          <div class="caption">맥락</div>
          <div class="card">${row('앞 대화 몇 턴까지 읽을지', '화면에 그려진 메시지 기준', select('ui.contextTurns', [[0, '안 읽음'], [2, '2턴'], [4, '4턴'], [6, '6턴'], [10, '10턴']], p.ui.contextTurns, ' data-num'))}</div>`;
    }

    // ── 생성 옵션 ──────────────────────────────────────
    function genPane() {
        const p = Prefs.get();
        const g = p.gen;
        const isV5 = Models.isV5(p.model);
        const num = (k, label, step, small = '') => row(label, small, `<input class="input is-num is-mono" type="number" step="${step}" data-k="gen.${k}" data-num value="${v(g[k])}">`);
        const samplers = [['k_euler_ancestral', 'Euler Ancestral'], ['k_euler', 'Euler'], ['k_dpmpp_2s_ancestral', 'DPM++ 2S Ancestral'], ['k_dpmpp_2m_sde', 'DPM++ 2M SDE'], ['k_dpmpp_2m', 'DPM++ 2M'], ['k_dpmpp_sde', 'DPM++ SDE']];
        const noises = [['karras', 'Karras'], ['exponential', 'Exponential'], ['polyexponential', 'Polyexponential']];
        const ucChoices = [[2, '없음'], ...Object.keys(Nai.ucTable(p.model)).map(k => [k, Nai.UC_NAMES[k]])];
        return `
          <div class="caption">인원</div>
          <div class="card">
            ${row('그릴 인원', '1명이면 장면의 중심 인물 한 명만 solo로 그려요. 채팅방마다 따로 정할 수도 있어요.', Kit.seg('people', [['auto', '자동'], ['1', '1명'], ['2', '최대 2명'], ['3', '최대 3명']], String(p.scene.people)))}
            ${row('카메라', '3인칭은 유저 없이 인물만(bust shot · close-up), POV는 유저 시점(pov · portrait)으로 잡아요. 자유는 AI가 골라요.', Kit.seg('camera', [['observer', '3인칭 (유저 미참여)'], ['pov', 'POV 스냅'], ['free', '자유']], String(p.scene.camera || 'pov')))}
          </div>
          <div class="caption">모델</div>
          <div class="card">
            ${row('NovelAI 모델', isV5 ? `V5: 긍정·네거티브 각 ${Models.get(p.model).budget}토큰 · 최대 22명` : 'V4.5: 긍정·네거티브 각 512토큰 · 최대 6명', select('model', Models.list().map(m => [m.id, m.label]), p.model))}
            ${row('크기', '', Kit.seg('size', Object.entries(Nai.SIZES).map(([k, x]) => [k, `${x.label} ${x.w}×${x.h}`]), g.size))}
          </div>
          <div class="caption">품질</div>
          <div class="card">
            ${isV5
                ? row('퀄리티 태그', `베이스 끝에 붙어요 · ${esc(Nai.V5_QUALITY[g.qualityV5] || '없음')}`, Kit.seg('qualityV5', [['none', '없음'], ['light', 'Light'], ['standard', 'Standard']], g.qualityV5))
                : row('퀄리티 태그 추가', 'NovelAI 서버가 붙여요', Kit.toggle('qualityV45', g.qualityV45 !== false))}
            ${row('UC 프리셋', '', select('gen.ucPreset', ucChoices, Nai.ucPick(p.model, g.ucPreset), ' data-num'))}
          </div>
          <div class="caption">샘플링</div>
          <div class="card">
            ${num('steps', '스텝', 1, '28 이하는 Opus 무료')}
            ${isV5 ? num('scaleV5', 'Guidance', 0.1, 'V5 기본 5') : num('scaleV45', 'Guidance', 0.1, 'V4.5 기본 6')}
            ${isV5 ? num('rescaleV5', 'Rescale', 0.01) : num('rescaleV45', 'Rescale', 0.01)}
            ${row('샘플러', '', select('gen.sampler', samplers, g.sampler))}
            ${row('노이즈 스케줄', '', select('gen.noise', noises, g.noise))}
          </div>
          <div class="caption">생성 매수 · 생성 조건 · 재화 보호</div>
          <div class="card">
            ${row('1회 생성 매수', '바로 생성 및 스튜디오 생성 시 연속으로 그릴 매수예요', select('gen.batchCount', [[1, '1장 (기본)'], [2, '2장 연속'], [3, '3장 연속'], [4, '4장 연속']], Number(g.batchCount) || 1, ' data-num'))}
            ${row('자동 삽화 생성 조건', '새 AI 답변이 완료되었을 때 자동으로 삽화를 그릴지 정해요', select('gen.autoOnReply', [['off', '수동으로만 생성 (권장)'], ['every', '매 답변 완료 시 자동 생성'], ['scene_change', '장소·상황 전환 시에만 자동 생성']], g.autoOnReply || 'off'))}
            ${row('28스텝 초과 유료 생성 허용', '끄면 실수로 29스텝 이상을 입력했을 때 유료 Anlas 차감을 막아 줘요 (V5 무료 배터리 3 이하 차단은 상시 적용)', Kit.toggle('allowPaidSteps', Boolean(g.allowPaidSteps)))}
          </div>
          <div class="caption">인물 배치</div>
          <div class="card">${row('좌우 위치 지정', '켜면 AI가 고른 좌·중·우 위치를 NAI에 보내요. 2명 이상일 때만 쓰여요.', Kit.toggle('useCoords', Boolean(g.useCoords)))}</div>`;
    }

    // ── 저장 공간 ──────────────────────────────────────
    function storagePane() {
        const f = Prefs.get().folder;
        const peek = Site.storyPeek();
        const storyBox = Disk.supported && peek.id
            ? `<div class="caption">이 스토리 전용 폴더 · <span data-story-name>${esc(peek.name || '현재 스토리')}</span></div>
               <div class="card">
                 <div class="cell">
                   <span class="cell-label"><b>전용 저장 폴더</b><small data-story-folder>확인 중…</small></span>
                   <button class="button" data-do="story-folder-pick">폴더 선택…</button>
                   <button class="button hide" data-do="story-folder-grant">다시 허용</button>
                   <button class="button is-danger hide" data-do="story-folder-clear">해제</button>
                 </div>
               </div>
               <p class="aside">이 스토리에서 만든 삽화만 이 폴더에 바로 저장돼요. 다른 스토리 삽화는 여기 들어오지 않아요.</p>`
            : '';
        const folder = Disk.supported
            ? row('기본 폴더에도 저장', '전용 폴더가 없는 스토리의 삽화를 이 폴더에 저장해요. NovelAI 메타데이터(프롬프트·시드)도 그대로 들어 있어요.', Kit.toggle('folder-enabled', Boolean(f.enabled)))
              + '<div class="cell"><span class="cell-label"><b>기본 저장 폴더</b><small data-folder>확인 중…</small></span><button class="button" data-do="folder-pick">폴더 선택…</button><button class="button hide" data-do="folder-grant">다시 허용</button></div>'
              + row('스토리별 하위 폴더', '폴더/스토리 이름/날짜_제목_시드.png (같은 스토리의 다른 채팅방도 한 폴더에 모여요)', Kit.toggle('folder-perRoom', f.perRoom !== false))
            : row('이 브라우저는 폴더 지정을 지원하지 않아요', 'Chrome · Edge · Whale에서 쓸 수 있어요. 대신 생성할 때마다 다운로드 폴더로 받을 수 있어요.', '');
        return `
          ${storyBox}
          <div class="caption">내 컴퓨터 폴더 (기본)</div>
          <div class="card">
            ${folder}
            ${row('생성할 때마다 다운로드', `${Disk.supported ? '폴더 저장을 끈 경우에만 · ' : ''}브라우저 다운로드 폴더로 받아요`, Kit.toggle('folder-download', Boolean(f.download)))}
          </div>
          <p class="aside">채팅 안에 보이는 삽화는 폴더 저장과 상관없이 이 브라우저(IndexedDB)에 따로 보관돼요. 브라우저를 다시 열면 폴더 권한을 한 번 더 물어볼 수 있어요.</p>
          <div class="caption">이 브라우저</div>
          <div class="card">
            <div class="cell"><span class="cell-label"><b>사용량</b></span><span class="dim" data-usage>계산 중…</span></div>
            <div class="cell"><span class="cell-label"><b>이 채팅방 삽화</b></span><span class="dim" data-room-count>…</span><button class="button" data-do="open-gallery">갤러리</button><button class="button is-danger" data-do="clear-room">모두 지우기</button></div>
          </div>
          <p class="aside">다른 기기와는 공유되지 않아요.</p>
          <div class="caption">설정 백업</div>
          <div class="card">
            <div class="cell">
              <span class="cell-label"><b>설정 · 캐릭터 · 스타일</b><small>파일 하나로 받아 두면 다시 설치하거나 다른 브라우저에서도 그대로 복원할 수 있어요. 삽화 이미지는 들어가지 않아요.</small></span>
              <button class="button" data-do="backup-export">백업 받기</button>
              <button class="button" data-do="backup-import">불러오기…</button>
              <input type="file" accept=".json,application/json" data-backup-file class="hide">
            </div>
            ${row('API 키도 함께 넣기', '켜면 백업 파일에 API 키가 들어가요. 남에게 공유하지 마세요.', Kit.toggle('backup-keys', backupWithKeys))}
          </div>
          <div class="caption">정보</div>
          <div class="card">${row('크랙 페인터', `버전 ${esc(VERSION)}`, '<a class="button" href="https://github.com/dear-my-mrs/crack-painter" target="_blank" rel="noopener">GitHub</a>')}</div>`;
    }

    async function fillFolder() {
        const label = win?.el.querySelector('[data-folder]');
        if (label) {
            const st = await Disk.status();
            const grant = win?.el.querySelector('[data-do="folder-grant"]');
            if (!st.set) {
                label.textContent = '아직 고르지 않았어요';
                grant?.classList.add('hide');
            } else {
                const ok = st.permission === 'granted';
                label.innerHTML = `<b style="font-weight:500;color:var(--text)">${esc(st.name)}</b> · ${ok ? '<span class="ok-text">쓰기 허용됨</span>' : '<span class="warn-text">권한 다시 필요</span>'}`;
                grant?.classList.toggle('hide', ok);
                const pick = win?.el.querySelector('[data-do="folder-pick"]');
                if (pick) pick.textContent = '변경…';
            }
        }
        const sLabel = win?.el.querySelector('[data-story-folder]');
        if (sLabel) {
            const info = await Site.story();
            const nameEl = win?.el.querySelector('[data-story-name]');
            if (nameEl && info.name) nameEl.textContent = info.name;
            const st = info.id ? await Disk.status(info.id) : { set: false };
            const grant = win?.el.querySelector('[data-do="story-folder-grant"]');
            const clear = win?.el.querySelector('[data-do="story-folder-clear"]');
            const pick = win?.el.querySelector('[data-do="story-folder-pick"]');
            if (!st.set) {
                sLabel.textContent = '지정 안 함 (기본 폴더의 스토리별 하위 폴더 사용)';
                grant?.classList.add('hide');
                clear?.classList.add('hide');
                if (pick) pick.textContent = '폴더 선택…';
            } else {
                const ok = st.permission === 'granted';
                sLabel.innerHTML = `<b style="font-weight:500;color:var(--text)">${esc(st.name)}</b> · ${ok ? '<span class="ok-text">쓰기 허용됨</span>' : '<span class="warn-text">권한 다시 필요</span>'}`;
                grant?.classList.toggle('hide', ok);
                clear?.classList.remove('hide');
                if (pick) pick.textContent = '변경…';
            }
        }
    }

    async function fillStorage() {
        fillFolder();
        const size = b => (b > 1e9 ? `${(b / 1e9).toFixed(1)}GB` : `${Math.round(b / 1e6)}MB`);
        const u = await Vault.usage();
        const usage = win?.el.querySelector('[data-usage]');
        if (usage) usage.textContent = u ? `${size(u.used)} / ${size(u.quota)}` : '알 수 없음';
        const count = win?.el.querySelector('[data-room-count]');
        if (!count) return;
        const roomId = Site.room();
        if (!roomId) { count.textContent = '채팅방 밖'; return; }
        const recs = await Vault.roomList(roomId);
        count.textContent = `${recs.length}개 답변 · ${recs.reduce((n, r) => n + (r.history?.length || 0), 0)}장`;
    }

    // ── 입력 ───────────────────────────────────────────
    function assign(target, path, value) {
        const keys = path.split('.');
        const last = keys.pop();
        const parent = keys.reduce((o, k) => (o[k] = o[k] || {}), target);
        parent[last] = value;
    }

    const editPerson = change => Prefs.edit(d => { const c = d.characters.find(x => x.id === person); if (c) change(c, d); });

    const SEGMENTS = {
        provider: (d, x) => { d.analyzer.provider = x; },
        size: (d, x) => { d.gen.size = x; },
        qualityV5: (d, x) => { d.gen.qualityV5 = x; },
        people: (d, x) => { d.scene.people = x; },
        camera: (d, x) => { d.scene.camera = x; },
        'room-people': (d, x) => { if (Site.room()) Prefs.room(d, Site.room()).people = x; },
        'room-camera': (d, x) => { if (Site.room()) Prefs.room(d, Site.room()).camera = x; }
    };

    function duplicateChar(id, roomId, openAfter = false) {
        const src = Prefs.get().characters.find(x => x.id === id);
        if (!src) return;
        const copyId = Prefs.newId('ch');
        const sid = Site.storyPeek().id;
        Prefs.edit(d => {
            d.characters.push({
                ...src,
                id: copyId,
                name: src.name ? `${src.name} (복사)` : '복사본',
                aliases: [...(src.aliases || [])]
            });
            if (roomId) {
                const on = Prefs.activeCharIds(roomId, d, sid);
                on.add(copyId);
                const next = [...on];
                Prefs.room(d, roomId).chars = next;
                if (sid) d.storyChars[sid] = next;
            }
        });
        if (openAfter) person = copyId;
        draw();
        flashSaved();
        Kit.toast({ title: `'${src.name || '인물'}' 복제했어요`, kind: 'ok' });
    }

    function deleteChar(id) {
        Prefs.edit(d => {
            d.characters = d.characters.filter(x => x.id !== id);
            for (const r of Object.values(d.rooms)) if (r.chars) r.chars = r.chars.filter(x => x !== id);
            for (const sid of Object.keys(d.storyChars || {})) d.storyChars[sid] = d.storyChars[sid].filter(x => x !== id);
        });
        if (person === id) person = null;
        draw();
        flashSaved();
    }

    function applyParsedImport(res, roomId) {
        if (!res.chars.length) {
            Kit.toast({ title: '가져올 캐릭터를 찾지 못했어요', kind: 'err', body: '「이름: 외형 태그」, 복사한 캐릭터, 또는 JSON을 넣어 주세요.' });
            return;
        }
        const r = Prefs.importChars(res.chars, { roomId, activate: true });
        pasteOpen = false;
        pasteDraft = '';
        if (res.chars.length === 1 && !res.chars[0].name && r.ids[0]) person = r.ids[0];
        draw();
        flashSaved();
        const msg = [r.added && `새로 ${r.added}명`, r.updated && `업데이트 ${r.updated}명`].filter(Boolean).join(' · ');
        const actions = res.style?.pos ? [{
            label: '기본 스타일도 적용',
            onClick: () => {
                Prefs.edit(d => { d.style = { pos: res.style.pos, neg: res.style.neg || d.style.neg }; });
                draw();
                Kit.toast({ title: '기본 스타일도 적용했어요', kind: 'ok' });
            }
        }] : undefined;
        Kit.toast({ title: `캐릭터 ${msg || '가져왔어요'}`, kind: 'ok', body: roomId ? '이 방에서도 바로 켜 뒀어요.' : '', actions, timeout: actions ? 9000 : 4500 });
    }

    async function act(name, btn) {
        const roomId = Site.room();
        switch (name) {
            case 'story-folder-pick': {
                const peek = Site.storyPeek();
                if (!peek.id) return;
                try {
                    await Disk.choose(peek.id);
                    const info = await Site.story();
                    if (info.id && info.id !== peek.id) {
                        const handle = await Disk.load(peek.id);
                        if (handle) {
                            await Vault.setMeta(`folder:story:${info.id}`, handle);
                            await Disk.load(info.id);
                            await Disk.clear(peek.id);
                        }
                    }
                    fillFolder();
                    Kit.toast({ title: `'${info.name || peek.name}' 전용 폴더를 정했어요`, kind: 'ok', body: '이 스토리 삽화만 이 폴더에 저장돼요.' });
                } catch (e) {
                    if (e?.name !== 'AbortError') Engine.report(e, '폴더를 열지 못했어요');
                }
                break;
            }
            case 'story-folder-grant': {
                const sid = Site.storyPeek().id;
                if (sid) await Disk.warm(true, sid);
                fillFolder();
                break;
            }
            case 'story-folder-clear': {
                const info = await Site.story();
                if (info.id) await Disk.clear(info.id);
                fillFolder();
                Kit.toast({ title: '전용 폴더를 해제했어요', kind: 'ok' });
                break;
            }
            case 'folder-pick':
                try {
                    await Disk.choose();
                    Prefs.edit(d => { d.folder.enabled = true; });
                    draw();
                    Kit.toast({ title: '기본 저장 폴더를 정했어요', kind: 'ok', body: '전용 폴더가 없는 스토리는 이 폴더의 스토리별 하위 폴더에 저장돼요.' });
                } catch (e) {
                    if (e?.name !== 'AbortError') Engine.report(e, '폴더를 열지 못했어요');
                }
                break;
            case 'folder-grant': await Disk.warm(true, null); fillFolder(); break;
            case 'open-gallery': Gallery.open(); break;
            case 'test-nai': testNai(); break;
            case 'test-llm': testLlm(); break;
            case 'style-copy': {
                flushPending();
                const st = Prefs.get().style;
                await copyText(st.pos || '', '기본 스타일을 복사했어요');
                break;
            }
            case 'style-clear':
                if (!Kit.confirmTap(btn, '정말 비우기')) return;
                flushPending();
                Prefs.edit(d => { d.style = { pos: '', neg: '', refs: d.style.refs || [] }; });
                draw();
                flashSaved();
                break;
            case 'preset-new': {
                flushPending();
                const name_ = await Kit.ask(btn, { title: '새 스타일 프리셋', placeholder: '이름 · 예: 수채화 kawacy' });
                if (!name_) return;
                Prefs.edit(d => { d.presets.push({ id: Prefs.newId('ps'), name: name_.trim().slice(0, 40), pos: d.style.pos, neg: d.style.neg, refs: [...(d.style.refs || [])] }); });
                draw();
                flashSaved();
                break;
            }
            case 'preset-apply': {
                flushPending();
                const sid = Site.storyPeek().id;
                Prefs.edit(d => {
                    const x = d.presets.find(p => p.id === btn.dataset.id);
                    if (x) {
                        d.style = { pos: x.pos, neg: x.neg ?? d.style.neg, refs: [...(x.refs || [])] };
                        if (sid && d.storyStyle?.[sid]) delete d.storyStyle[sid];
                    }
                });
                draw();
                flashSaved();
                Kit.toast({ title: '스타일을 바꿨어요', kind: 'ok', body: '열린 스튜디오와 다음 리롤·생성에 바로 적용돼요.' });
                break;
            }
            case 'preset-overwrite':
                flushPending();
                Prefs.edit(d => { const x = d.presets.find(p => p.id === btn.dataset.id); if (x) { x.pos = d.style.pos; x.neg = d.style.neg; x.refs = [...(d.style.refs || [])]; } });
                draw();
                flashSaved();
                Kit.toast({ title: '프리셋을 지금 스타일로 덮어썼어요', kind: 'ok' });
                break;
            case 'ref-pick':
                win?.el.querySelector(`[data-ref-file="${btn.dataset.scope}"]`)?.click();
                break;
            case 'ref-paste':
                try {
                    const blobs = await Refs.readClipboardImages();
                    if (!blobs.length) { Kit.toast({ title: '클립보드에 이미지가 없어요', body: '이미지를 복사한 뒤 다시 누르거나 파일을 끌어다 놓아 주세요.' }); break; }
                    await addRefBlobs(btn.dataset.scope, blobs);
                } catch (e) {
                    Kit.toast({ title: '클립보드 이미지를 읽지 못했어요', kind: 'err', body: String(e?.message || e) });
                }
                break;
            case 'ref-del': {
                const scope = btn.dataset.scope;
                const idx = Number(btn.dataset.i);
                updateScopedRefs(scope, list => list.filter((_, j) => j !== idx));
                draw();
                break;
            }
            case 'ref-zoom': {
                const url = (btn.dataset.imgId && await Engine.imageUrl(btn.dataset.imgId)) || btn.dataset.thumb;
                if (url) Kit.lightbox(url);
                break;
            }
            case 'preset-del':
                Prefs.edit(d => {
                    d.presets = d.presets.filter(x => x.id !== btn.dataset.id);
                    for (const sid of Object.keys(d.storyStyle || {})) if (d.storyStyle[sid] === btn.dataset.id) delete d.storyStyle[sid];
                });
                draw();
                flashSaved();
                break;
            case 'person-new': {
                const id = Prefs.newId('ch');
                const sid = Site.storyPeek().id;
                Prefs.edit(d => {
                    d.characters.push({ id, name: '', aliases: [], look: '', outfit: '', uc: '' });
                    if (roomId) {
                        const on = Prefs.activeCharIds(roomId, d, sid);
                        on.add(id);
                        const next = [...on];
                        Prefs.room(d, roomId).chars = next;
                        if (sid) d.storyChars[sid] = next;
                    }
                });
                person = id;
                draw();
                win.el.querySelector('[data-c="name"]')?.focus();
                break;
            }
            case 'paste-toggle':
                pasteOpen = !pasteOpen;
                draw();
                if (pasteOpen) win.el.querySelector('[data-paste-text]')?.focus();
                break;
            case 'paste-close':
                pasteOpen = false;
                draw();
                break;
            case 'paste-clipboard':
                try {
                    const clip = await navigator.clipboard.readText();
                    if (!clip.trim()) { Kit.toast({ title: '클립보드가 비어 있어요' }); break; }
                    pasteDraft = clip;
                    const ta = win.el.querySelector('[data-paste-text]');
                    if (ta) { ta.value = clip; grow(ta); ta.focus(); }
                    Kit.toast({ title: '클립보드 내용을 넣었어요', kind: 'ok', body: '확인하고 「등록하기」를 눌러 주세요.' });
                } catch (_) {
                    Kit.toast({ title: '클립보드를 읽을 권한이 없어요', body: '아래 입력칸에 직접 Ctrl+V로 붙여 넣어 주세요.' });
                    win.el.querySelector('[data-paste-text]')?.focus();
                }
                break;
            case 'paste-apply':
                applyParsedImport(Chars.parse(pasteDraft), roomId);
                break;
            case 'chars-file':
                win?.el.querySelector('[data-chars-file]')?.click();
                break;
            case 'chars-copy': {
                const p = Prefs.get();
                const inRoom = Prefs.activeCharIds(roomId, p);
                const list = visibleChars(p, roomId, inRoom).map(x => x.c);
                if (!list.length) break;
                await copyText(Chars.format(list), `캐릭터 ${list.length}명을 복사했어요`, '다른 곳에서 「붙여넣기」로 바로 넣을 수 있어요.');
                break;
            }
            case 'row-copy': {
                const c = Prefs.get().characters.find(x => x.id === btn.dataset.id);
                if (c) await copyText(Chars.format(c), `'${c.name || '인물'}' 복사했어요`, '「붙여넣기」에 넣으면 그대로 복원돼요.');
                break;
            }
            case 'row-dup':
                duplicateChar(btn.dataset.id, roomId, false);
                break;
            case 'row-del':
                if (!Kit.confirmTap(btn, '삭제')) return;
                deleteChar(btn.dataset.id);
                break;
            case 'person-back': flushPending(); person = null; draw(); break;
            case 'person-copy': {
                flushPending();
                const c = Prefs.get().characters.find(x => x.id === person);
                if (c) await copyText(Chars.format(c), `'${c.name || '인물'}' 복사했어요`, '「붙여넣기」에 넣으면 그대로 복원돼요.');
                break;
            }
            case 'person-dup':
                flushPending();
                if (person) duplicateChar(person, roomId, true);
                break;
            case 'person-del': {
                if (!Kit.confirmTap(btn, '모든 방에서 삭제')) return;
                if (person) deleteChar(person);
                break;
            }
            case 'room-all-on':
            case 'room-all-off': {
                if (!roomId) break;
                const sid = Site.storyPeek().id;
                Prefs.edit(d => {
                    const next = name === 'room-all-on' ? d.characters.map(c => c.id) : [];
                    Prefs.room(d, roomId).chars = next;
                    if (sid) d.storyChars[sid] = next;
                });
                draw();
                flashSaved();
                break;
            }
            case 'person-lift':
                editPerson((c, d) => {
                    const lifted = [];
                    const keep = text => Tags.join(Tags.split(text).filter(t => (Tags.isFrame(t) ? (lifted.push(t), false) : true)));
                    c.look = keep(c.look);
                    c.outfit = keep(c.outfit);
                    d.style.pos = Tags.join(Tags.unique([...Tags.split(d.style.pos), ...lifted]));
                });
                draw();
                Kit.toast({ title: '스타일로 옮겼어요', kind: 'ok', body: '설정 → 스타일에서 확인할 수 있어요.' });
                break;
            case 'goto-chars': pane = 'chars'; draw(); break;
            case 'backup-export': {
                const data = Prefs.backup(backupWithKeys);
                const now = new Date();
                const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
                const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
                const a = Object.assign(document.createElement('a'), { href: url, download: `크랙페인터_설정백업_${stamp}.json` });
                document.body.append(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 5000);
                Kit.toast({ title: '설정 백업 파일을 받았어요', kind: 'ok', body: backupWithKeys ? 'API 키가 들어 있으니 남에게 공유하지 마세요.' : '설정·캐릭터·스타일이 들어 있어요.' });
                break;
            }
            case 'backup-import':
                win?.el.querySelector('[data-backup-file]')?.click();
                break;
            case 'clear-room': {
                if (!roomId || !Kit.confirmTap(btn, '정말 모두 삭제')) return;
                for (const r of await Vault.roomList(roomId)) await Vault.dropRecord(roomId, r.messageKey);
                document.querySelectorAll('.kp-figure').forEach(f => f.remove());
                fillStorage();
                break;
            }
            default:
        }
    }

    function savePersonField(field, value) {
        editPerson(c => { c[field] = field === 'aliases' ? value.split(',').map(a => a.trim()).filter(Boolean) : value; });
        if (field === 'look' || field === 'outfit' || field === 'uc') refreshPersonTokens();
    }

    function wire(el) {
        // 모든 입력칸은 치는 대로 자동 저장 (포커스 안 날림, 창 닫아도 유지)
        el.addEventListener('input', ev => {
            const t = ev.target;
            const d = t.dataset;
            const roomId = Site.room();
            if (t.tagName === 'TEXTAREA') grow(t);
            if ('pasteText' in d) {
                pasteDraft = t.value;
            } else if ('charSearch' in d) {
                charQuery = t.value;
                const pos = t.selectionStart;
                draw();
                const again = win?.el.querySelector('[data-char-search]');
                if (again) { again.focus(); again.setSelectionRange(pos, pos); }
            } else if ('storyStyle' in d) {
                const sid = Site.storyPeek().id;
                if (sid) {
                    Prefs.edit(p => { if (t.value) p.storyStyle[sid] = t.value; else delete p.storyStyle[sid]; });
                    draw();
                    flashSaved();
                    Kit.toast({ title: t.value ? '이 스토리 스타일을 바꿨어요' : '기본 스타일을 쓰도록 바꿨어요', kind: 'ok' });
                }
            } else if (d.secret) {
                scheduleSave(`secret:${d.secret}`, () => saveKey(d.secret, t.value), 350);
            } else if (d.c) {
                const val = t.value;
                if (d.c === 'look' || d.c === 'outfit' || d.c === 'uc') refreshPersonTokens();
                scheduleSave(`c:${person}:${d.c}`, () => savePersonField(d.c, val));
            } else if (d.k && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) {
                const val = 'num' in d ? Number(t.value) : t.value;
                if (d.k.startsWith('style.')) refreshStyleTokens();
                scheduleSave(`k:${d.k}`, () => Prefs.edit(p => assign(p, d.k, val)));
            } else if (d.refNum) {
                const [scope, idxStr, field] = d.refNum.split(':');
                const val = Number(t.value);
                const bEl = t.parentElement?.querySelector('b');
                if (bEl && Number.isFinite(val)) bEl.textContent = val.toFixed(2);
                scheduleSave(`ref:${scope}:${idxStr}:${field}`, () => {
                    updateScopedRefs(scope, list => list.map((r, j) => (j === Number(idxStr) ? { ...r, [field]: val } : r)));
                }, 160);
            } else if (d.room && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) {
                const val = t.value;
                if (roomId) scheduleSave(`room:${roomId}:${d.room}`, () => Prefs.edit(p => { p.rooms[roomId] = { ...(p.rooms[roomId] || {}), [d.room]: val }; }));
            }
        });
        el.addEventListener('click', ev => {
            const nav = ev.target.closest('[data-pane]');
            if (nav) { flushPending(); pane = nav.dataset.pane; person = null; draw(); return; }
            const who = ev.target.closest('[data-person]');
            if (who) { flushPending(); person = who.dataset.person; draw(); return; }
            const seg = ev.target.closest('.segmented button');
            if (seg) {
                const key = seg.parentElement.dataset.seg;
                if (key === 'char-filter') { charFilter = seg.dataset.v; draw(); return; }
                const set = SEGMENTS[key];
                if (set) { Prefs.edit(d => set(d, seg.dataset.v)); flashSaved(); }
                draw();
                return;
            }
            const btn = ev.target.closest('[data-do]');
            if (btn && !btn.closest('.traffic')) act(btn.dataset.do, btn);
        });
        el.addEventListener('change', async ev => {
            const t = ev.target;
            const d = t.dataset;
            const roomId = Site.room();
            if ('charsFile' in d) {
                const file = t.files?.[0];
                t.value = '';
                if (!file) return;
                try {
                    const data = JSON.parse(await file.text());
                    applyParsedImport(Chars.fromJson(data), roomId);
                } catch (e) {
                    Kit.toast({ title: 'JSON을 읽지 못했어요', kind: 'err', body: String(e?.message || e) });
                }
            } else if (d.refFile) {
                const files = Array.from(t.files || []).filter(Refs.isImageFile);
                t.value = '';
                if (!files.length) return;
                try {
                    await addRefBlobs(d.refFile, files);
                } catch (e) {
                    Kit.toast({ title: '레퍼런스 이미지를 읽지 못했어요', kind: 'err', body: String(e?.message || e) });
                }
            } else if (d.refMode) {
                const [scope, idxStr] = d.refMode.split(':');
                updateScopedRefs(scope, list => list.map((r, j) => (j === Number(idxStr) ? { ...r, mode: t.value } : r)));
            } else if (d.refNum) {
                const [scope, idxStr, field] = d.refNum.split(':');
                cancelPending(`ref:${scope}:${idxStr}:${field}`);
                const val = Number(t.value);
                updateScopedRefs(scope, list => list.map((r, j) => (j === Number(idxStr) ? { ...r, [field]: val } : r)));
            } else if ('backupFile' in d) {
                const file = t.files?.[0];
                t.value = '';
                if (!file) return;
                try {
                    const data = JSON.parse(await file.text());
                    const c = Prefs.restore(data);
                    draw();
                    const parts = [
                        c.characters && `캐릭터 ${c.characters}`,
                        c.presets && `프리셋 ${c.presets}`,
                        c.rooms && `채팅방 ${c.rooms}`,
                        c.keys && `API 키 ${c.keys}`
                    ].filter(Boolean);
                    Kit.toast({ title: '설정을 불러왔어요', kind: 'ok', body: parts.length ? parts.join(' · ') : '기본 설정을 적용했어요.' });
                } catch (e) {
                    Kit.toast({ title: '백업을 불러오지 못했어요', kind: 'err', body: String(e?.message || e) });
                }
            } else if ('storyStyle' in d) {
                const sid = Site.storyPeek().id;
                if (sid) {
                    Prefs.edit(p => { if (t.value) p.storyStyle[sid] = t.value; else delete p.storyStyle[sid]; });
                    draw();
                    flashSaved();
                    Kit.toast({ title: t.value ? '이 스토리 스타일을 바꿨어요' : '기본 스타일을 쓰도록 바꿨어요', kind: 'ok' });
                }
            } else if (d.secret) {
                cancelPending(`secret:${d.secret}`);
                saveKey(d.secret, t.value);
                flashSaved();
            } else if (d.k) {
                cancelPending(`k:${d.k}`);
                const value = 'num' in d ? Number(t.value) : t.value;
                Prefs.edit(p => assign(p, d.k, value));
                flashSaved();
                if (d.k === 'model') draw();
            } else if (d.c) {
                cancelPending(`c:${person}:${d.c}`);
                savePersonField(d.c, t.value);
                flashSaved();
            } else if (d.room) {
                cancelPending(`room:${roomId}:${d.room}`);
                if (roomId) { Prefs.edit(p => { p.rooms[roomId] = { ...(p.rooms[roomId] || {}), [d.room]: t.value }; }); flashSaved(); }
            } else if (d.sw) {
                toggled(d.sw, t.checked, roomId);
            }
        });
        el.addEventListener('dragover', ev => {
            const drop = ev.target.closest?.('[data-ref-drop]');
            if (!drop) return;
            ev.preventDefault();
            drop.classList.add('is-dragover');
        });
        el.addEventListener('dragleave', ev => {
            const drop = ev.target.closest?.('[data-ref-drop]');
            if (drop && !drop.contains(ev.relatedTarget)) drop.classList.remove('is-dragover');
        });
        el.addEventListener('drop', async ev => {
            const drop = ev.target.closest?.('[data-ref-drop]');
            if (!drop) return;
            ev.preventDefault();
            drop.classList.remove('is-dragover');
            const files = Array.from(ev.dataTransfer?.files || []).filter(Refs.isImageFile);
            if (!files.length) return;
            try {
                await addRefBlobs(drop.dataset.refDrop, files);
            } catch (e) {
                Kit.toast({ title: '레퍼런스 이미지를 넣지 못했어요', kind: 'err', body: String(e?.message || e) });
            }
        });
        el.addEventListener('paste', async ev => {
            const scope = pane === 'style' ? 'style' : (pane === 'chars' && person ? 'char' : '');
            if (!scope) return;
            const files = Array.from(ev.clipboardData?.files || []).filter(Refs.isImageFile);
            if (!files.length) return;
            ev.preventDefault();
            try {
                await addRefBlobs(scope, files);
            } catch (e) {
                Kit.toast({ title: '붙여넣은 이미지를 읽지 못했어요', kind: 'err', body: String(e?.message || e) });
            }
        });
    }

    function toggled(name, on, roomId) {
        if (name === 'backup-keys') {
            backupWithKeys = on;
        } else if (name.startsWith('ref-')) {
            const [, scope, idxStr] = name.split('-');
            updateScopedRefs(scope, list => list.map((r, j) => (j === Number(idxStr) ? { ...r, enabled: on } : r)));
            draw();
        } else if (name.startsWith('folder-')) {
            const key = name.slice(7);
            Prefs.edit(p => { p.folder[key] = on; });
            flashSaved();
            if (key === 'enabled' && on) Disk.status().then(st => { if (!st.set) win?.el.querySelector('[data-do="folder-pick"]')?.click(); });
        } else if (name === 'qualityV45' || name === 'useCoords' || name === 'allowPaidSteps') {
            Prefs.edit(p => { p.gen[name] = on; });
            flashSaved();
        } else if (name === 'person-room' || name.startsWith('room-')) {
            if (!roomId) return;
            const id = name === 'person-room' ? person : name.slice(5);
            Prefs.setRoomChar(roomId, id, on);
            flashSaved();
            if (pane === 'chars' && !person) draw();
            if (pane === 'room') draw();
        }
    }

    async function testNai() {
        const box = win?.el.querySelector('[data-nai-status]');
        if (!box) return;
        const key = Prefs.keys().naiKey;
        if (!key) { box.innerHTML = '<b class="bad-text">토큰이 없어요</b>'; return; }
        box.innerHTML = '<small>확인 중…</small>';
        try {
            const sub = await Nai.subscription(key);
            box.innerHTML = `<b class="ok-text">연결됨</b><small>${esc(sub.tierName)} · Anlas ${sub.anlas.toLocaleString()}${sub.freeHigh !== null ? ` · V5 배터리 ${sub.freeHigh}` : ''}${!sub.active ? ' · 구독 비활성' : ''}</small>`;
            Studio.refreshAnlas?.(false);
        } catch (e) {
            box.innerHTML = `<b class="bad-text">실패</b><small>${esc(e.message)}</small>`;
        }
    }

    async function testLlm() {
        const box = win?.el.querySelector('[data-llm-status]');
        if (!box) return;
        const p = Prefs.get();
        const k = Prefs.keys();
        const prov = p.analyzer.provider;
        const pick = {
            openrouter: [k.openrouterKey, p.analyzer.openrouterModel || 'google/gemini-3.5-flash-lite'],
            claude: [k.claudeKey, p.analyzer.claudeModel],
            deepseek: [k.deepseekKey, p.analyzer.deepseekModel],
            gemini: [k.geminiKey, p.analyzer.geminiModel]
        }[prov] || [k.openrouterKey || k.geminiKey, k.openrouterKey ? (p.analyzer.openrouterModel || 'google/gemini-3.5-flash-lite') : p.analyzer.geminiModel];
        box.innerHTML = '<small>확인 중…</small>';
        try {
            await Analyst.ping(prov, pick[0], pick[1]);
            box.innerHTML = '<b class="ok-text">연결됨</b><small>JSON 응답 확인</small>';
        } catch (e) {
            box.innerHTML = `<b class="bad-text">실패</b><small>${esc(e.message)}</small>`;
        }
    }

    return { open };
})();

// Gallery — 지금까지 만든 삽화 모아 보기 (이 채팅방 / 전체, 날짜별, 크게 보기).
const Gallery = (() => {
    'use strict';
    const { esc, icon } = Kit;
    let g = null;

    async function open() {
        const existing = Kit.windows.get('gallery');
        if (g && existing) { existing.raise(); return; }
        const win = Kit.window({ id: 'gallery', cls: 'gallery', title: '삽화 갤러리', onClose: () => { g?.watcher?.disconnect(); document.removeEventListener('keydown', onKey, true); g = null; } });
        g = { win, scope: Site.room() ? 'room' : 'all', all: [], items: [], view: -1, watcher: null };
        win.el.addEventListener('click', onClick);
        document.addEventListener('keydown', onKey, true);
        await reload();
    }

    async function reload() {
        const recs = await Vault.everything().catch(() => []);
        if (!g) return;
        const here = Site.room();
        const items = [];
        for (const rec of recs) {
            const roomName = rec.roomName || (rec.roomId === here ? Site.roomTitle() : `채팅방 ${String(rec.roomId).slice(0, 6)}`);
            (rec.history || []).forEach((shot, index) => items.push({
                roomId: rec.roomId, roomName, messageKey: rec.messageKey,
                title: shot.state?.title || rec.title || '',
                index, shot, shown: index === rec.index
            }));
        }
        g.all = items.sort((a, b) => (b.shot.createdAt || 0) - (a.shot.createdAt || 0));
        narrow();
    }

    function narrow() {
        const here = Site.room();
        g.items = g.scope === 'room' ? g.all.filter(x => x.roomId === here) : g.all;
        g.view = -1;
        draw();
    }

    function day(ts) {
        if (!ts) return '';
        const d = new Date(ts);
        const now = new Date();
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        if (d.toDateString() === now.toDateString()) return '오늘';
        if (d.toDateString() === yesterday.toDateString()) return '어제';
        return `${d.getFullYear() !== now.getFullYear() ? `${d.getFullYear()}년 ` : ''}${d.getMonth() + 1}월 ${d.getDate()}일`;
    }

    const clock = ts => { const d = new Date(ts || 0); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

    function draw() {
        g.win.title('삽화 갤러리', `${g.items.length}장`);
        g.win.right(Kit.seg('scope', [['room', '이 채팅방'], ['all', '전체']], g.scope));
        if (g.view >= 0) { drawOne(); return; }
        if (!g.items.length) {
            g.win.body.innerHTML = `<div class="wall-empty">${icon.photo}<b>${g.scope === 'room' ? '이 채팅방에서 만든 삽화가 없어요' : '아직 만든 삽화가 없어요'}</b><span>답변 아래의 그림 버튼이나 번개 버튼으로 만들어 보세요.</span></div>`;
            return;
        }
        // 같은 날(전체 보기면 같은 날·같은 방)끼리 묶는다
        const sections = [];
        g.items.forEach((it, i) => {
            const label = `${day(it.shot.createdAt)}${g.scope === 'all' ? ` · ${it.roomName}` : ''}`;
            if (sections.at(-1)?.label !== label) sections.push({ label, cells: [] });
            sections.at(-1).cells.push(`<button class="tile" data-i="${i}" title="${esc(it.title || '장면')} · ${clock(it.shot.createdAt)}"><img data-lazy="${esc(it.shot.imageId)}" alt="">${it.shown ? `<span class="pin" title="채팅에 보이는 그림">${icon.pin}</span>` : ''}</button>`);
        });
        g.win.body.innerHTML = `<div class="wall scroll">${sections.map(sec => `<div class="wall-day">${esc(sec.label)}</div><div class="wall-grid">${sec.cells.join('')}</div>`).join('')}</div>`;
        lazyLoad();
    }

    // 화면에 들어온 썸네일만 불러온다
    function lazyLoad() {
        g.watcher?.disconnect();
        const wall = g.win.body.querySelector('.wall');
        if (!wall) return;
        const watcher = new IntersectionObserver(seen => {
            for (const e of seen) {
                if (!e.isIntersecting) continue;
                watcher.unobserve(e.target);
                Engine.imageUrl(e.target.dataset.lazy).then(u => { if (u) e.target.src = u; });
            }
        }, { root: wall, rootMargin: '300px' });
        wall.querySelectorAll('img[data-lazy]').forEach(img => watcher.observe(img));
        g.watcher = watcher;
    }

    function promptText(sent = {}) {
        const refText = sent.refs?.length
            ? `[레퍼런스 · ${sent.refs.length}장]\n${sent.refs.map(r => `${r.name || '레퍼런스'} (${Refs.modeLabel(r.mode)} · 강도 ${r.strength} · 충실도 ${r.fidelity})`).join('\n')}`
            : '';
        return [
            `[베이스]\n${sent.base || ''}`,
            ...(sent.chars || []).map(c => `[${c.name}]\n${c.prompt}${c.uc ? `\nUC: ${c.uc}` : ''}`),
            refText,
            sent.negative ? `[네거티브]\n${sent.negative}` : ''
        ].filter(Boolean).join('\n\n');
    }

    function drawOne() {
        const it = g.items[g.view];
        if (!it) { g.view = -1; draw(); return; }
        const { shot } = it;
        const here = it.roomId === Site.room();
        const away = here ? '' : ' disabled title="그 채팅방에서 열어야 해요"';
        const fullSpec = Nai.formatGen(shot.gen, shot.model, { short: false });
        g.win.title(it.title || '장면', `${g.view + 1} / ${g.items.length}`);
        g.win.body.innerHTML = `
          <div class="look">
            <div class="look-stage">
              <button class="iconbutton look-nav is-prev" data-do="prev"${g.view <= 0 ? ' disabled' : ''} title="이전 (←)">${icon.back}</button>
              <img alt="">
              <button class="iconbutton look-nav is-next" data-do="next"${g.view >= g.items.length - 1 ? ' disabled' : ''} title="다음 (→)">${icon.next}</button>
            </div>
            <div class="look-side scroll">
              <div class="line"><button class="button is-ghost" data-do="back" style="margin-left:-6px">${icon.back}모든 삽화</button><span class="fill"></span><button class="button is-danger" data-do="delete" title="이 삽화 삭제">${icon.bin}</button></div>
              <div class="caption">정보</div>
              <div class="card">
                <div class="cell"><span class="cell-label"><b>${esc(it.title || '제목 없음')}</b><small>${esc(it.roomName)} · ${day(shot.createdAt)} ${clock(shot.createdAt)}</small></span></div>
                <div class="cell"><span class="cell-label"><small>${esc(fullSpec)}${shot.sent?.refs?.length ? ` · 레퍼런스 ${shot.sent.refs.length}장` : ''}</small></span></div>
                <div class="cell"><span class="cell-label"><small class="is-mono">시드 ${esc(shot.seed)}</small></span><button class="button is-ghost is-mini" data-do="copy-seed">${icon.copy}시드 복사</button></div>
              </div>
              <div class="line" style="margin:12px 0 0;flex-wrap:wrap">
                <button class="button" data-do="save">${icon.save}저장</button>
                <button class="button" data-do="as-ref" title="이 삽화를 화풍 또는 캐릭터 기본 레퍼런스로 등록">${icon.ref}레퍼런스로 등록</button>
                <button class="button" data-do="goto"${away}>${icon.chat}채팅에서 보기</button>
                <button class="button" data-do="studio"${away}>${icon.pen}스튜디오</button>
              </div>
              <div class="caption"><span>보낸 프롬프트</span><span class="fill"></span><button class="button is-ghost" data-do="copy">복사</button></div>
              <pre class="look-prompt">${esc(promptText(shot.sent))}</pre>
            </div>
          </div>`;
        Engine.imageUrl(shot.imageId).then(u => { const img = g?.win.body.querySelector('.look-stage img'); if (img && u) img.src = u; });
    }

    function answerOnScreen(it) {
        const md = Site.byKey(it.messageKey);
        if (!md) Kit.toast({ title: '그 답변이 화면에 없어요', body: '위로 스크롤해서 그 답변을 불러온 다음 다시 눌러 주세요.' });
        return md;
    }

    async function onClick(ev) {
        if (!g) return;
        const seg = ev.target.closest('.segmented button');
        if (seg) { g.scope = seg.dataset.v; narrow(); return; }
        const tile = ev.target.closest('.tile');
        if (tile) { g.view = Number(tile.dataset.i); draw(); return; }
        const big = ev.target.closest('.look-stage img');
        if (big) { Kit.lightbox(big.src); return; }
        const btn = ev.target.closest('[data-do]');
        const it = g.items[g.view];
        switch (btn?.dataset.do) {
            case 'back': g.view = -1; draw(); break;
            case 'prev': g.view = Math.max(0, g.view - 1); draw(); break;
            case 'next': g.view = Math.min(g.items.length - 1, g.view + 1); draw(); break;
            case 'save': {
                const blob = it && await Vault.image(it.shot.imageId);
                if (blob) Engine.downloadShot(blob, it.title, it.shot.seed);
                break;
            }
            case 'as-ref': {
                if (!it) break;
                const p = Prefs.get();
                const charItems = p.characters.map(c => ({ label: `${c.name || '(이름 없음)'} 캐릭터 레퍼런스로 추가`, sub: '캐릭터만 (character)', value: { kind: 'char', char: c } }));
                Kit.menu(btn, [
                    { header: '이 삽화를 레퍼런스로 등록' },
                    { label: '기본 스타일 화풍 레퍼런스로 추가', sub: '화풍만 (style)', value: { kind: 'style' } },
                    ...(charItems.length ? [{ sep: true }, ...charItems] : [])
                ], async ({ value }) => {
                    if (!value) return;
                    const blob = await Vault.image(it.shot.imageId);
                    if (!blob) { Kit.toast({ title: '원본 이미지를 찾지 못했어요', kind: 'err' }); return; }
                    if (value.kind === 'style') {
                        const entry = await Refs.ingest(blob, { name: it.title || '화풍 레퍼런스', mode: 'style', source: 'style' });
                        Prefs.edit(d => { d.style.refs = [...(d.style.refs || []), entry]; });
                        Kit.toast({ title: '기본 스타일 화풍 레퍼런스로 등록했어요', kind: 'ok', body: '설정 → 스타일과 스튜디오에서 조절할 수 있어요.' });
                    } else if (value.char) {
                        const entry = await Refs.ingest(blob, { name: value.char.name || '캐릭터', mode: 'character', source: 'char', charId: value.char.id });
                        Prefs.edit(d => {
                            const target = d.characters.find(x => x.id === value.char.id);
                            if (target) target.refs = [...(target.refs || []), entry];
                        });
                        Kit.toast({ title: `'${value.char.name}' 레퍼런스로 등록했어요`, kind: 'ok', body: '이 인물이 등장할 때 자동으로 적용돼요.' });
                    }
                });
                break;
            }
            case 'copy':
                try { await navigator.clipboard.writeText(promptText(it.shot.sent)); Kit.toast({ title: '프롬프트를 복사했어요', kind: 'ok' }); } catch (_) { Kit.toast({ title: '복사하지 못했어요', kind: 'err' }); }
                break;
            case 'copy-seed':
                try { await navigator.clipboard.writeText(String(it?.shot?.seed ?? '')); Kit.toast({ title: `시드 ${it.shot.seed} 복사했어요`, kind: 'ok' }); } catch (_) { Kit.toast({ title: '복사하지 못했어요', kind: 'err' }); }
                break;
            case 'goto': {
                const md = it && answerOnScreen(it);
                if (md) { g.win.close(); md.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
                break;
            }
            case 'studio': {
                const md = it && answerOnScreen(it);
                if (md) { g.win.close(); Studio.open(md); }
                break;
            }
            case 'delete': {
                if (!it || !Kit.confirmTap(btn, '삭제')) return;
                const at = g.view;
                await Engine.removeShot(it.roomId, it.messageKey, it.index);
                await reload();
                if (g) { g.view = Math.min(at, g.items.length - 1); draw(); }
                break;
            }
            default:
        }
    }

    function onKey(ev) {
        if (!g || g.view < 0 || Kit.windows.get('gallery') !== g.win) return;
        if (ev.target?.closest?.('input, textarea')) return;
        if (ev.key === 'ArrowLeft' && g.view > 0) { g.view -= 1; draw(); ev.preventDefault(); }
        else if (ev.key === 'ArrowRight' && g.view < g.items.length - 1) { g.view += 1; draw(); ev.preventDefault(); }
    }

    // 새 삽화가 생기거나 지워지면 열린 목록을 새로 고친다
    Prefs.subscribe(what => { if (g && what.startsWith('records:') && g.view < 0) reload(); });

    return { open };
})();

// Inline — 채팅 화면 안: 답변 아래 버튼 두 개, 답변 사이 삽화, 오른쪽 메뉴 두 줄, 화면 감시.
const Inline = (() => {
    'use strict';
    const { esc, icon } = Kit;

    // ── 켜기/끄기 (이 브라우저에만) ────────────────────
    function enabled() {
        try { return localStorage.getItem('cp_enabled') !== 'off'; } catch (_) { return true; }
    }
    function setEnabled(on) {
        try { localStorage.setItem('cp_enabled', on ? 'on' : 'off'); } catch (_) { /* 저장 못 해도 이번엔 적용 */ }
        document.body.classList.toggle('kp-off', !on);
        scan();
    }

    // ── 채팅 속 삽화 ────────────────────────────────────
    function toolbar(rec) {
        const n = rec.history.length;
        const i = rec.index;
        const b = (act, title, svg, off = false) => `<button data-kp="${act}" title="${title}"${off ? ' disabled' : ''}>${svg}</button>`;
        return [
            b('prev', '이전', icon.back, i <= 0),
            `<span class="kp-count">${i + 1} / ${n}</span>`,
            b('next', '다음', icon.next, i >= n - 1),
            '<span class="kp-divider"></span>',
            b('reroll', '같은 프롬프트로 다시', icon.again),
            b('studio', '스튜디오에서 편집', icon.pen),
            b('save', '저장', icon.save),
            b('delete', '이 장 삭제', icon.bin)
        ].join('');
    }

    async function render(markdown, rec) {
        const shot = rec.history[rec.index];
        if (!shot) { markdown.querySelectorAll(':scope > .kp-figure').forEach(f => f.remove()); return; }
        let fig = markdown.querySelector(':scope > .kp-figure');
        if (!fig) {
            fig = document.createElement('div');
            fig.className = 'kp-figure';
            fig.contentEditable = 'false';
            fig.innerHTML = '<div class="kp-frame"><img alt="" loading="lazy" decoding="async"><div class="kp-tools"></div></div>';
        }
        fig.dataset.key = rec.messageKey;
        fig.dataset.shot = String(shot.imageId);
        const img = fig.querySelector('img');
        const url = await Engine.imageUrl(shot.imageId);
        if (img.getAttribute('src') !== url) img.src = url;
        img.alt = rec.title || '장면 삽화';
        fig.querySelector('.kp-tools').innerHTML = toolbar(rec);
        Site.place(markdown, fig, rec.paragraph);
    }

    const figureOf = key => [...document.querySelectorAll('.kp-figure')].find(f => f.dataset.key === key) || null;

    function busy(key, on) {
        const fig = figureOf(key);
        if (!fig) return;
        fig.querySelector('.kp-busy')?.remove();
        if (!on) return;
        const veil = document.createElement('div');
        veil.className = 'kp-busy';
        veil.textContent = '다시 그리는 중…';
        fig.querySelector('.kp-frame').append(veil);
    }

    async function onFigure(fig, act, btn) {
        const key = fig.dataset.key;
        const roomId = Site.room();
        const rec = (await Engine.records(roomId)).get(key);
        if (!rec) return;
        const md = fig.closest('.crack-md, .ai-md-slot, .wrtn-markdown');
        const shot = rec.history[rec.index];
        switch (act) {
            case 'prev':
            case 'next':
                rec.index = Math.max(0, Math.min(rec.history.length - 1, rec.index + (act === 'next' ? 1 : -1)));
                await Vault.saveRecord(rec);
                if (md) render(md, rec);
                break;
            case 'reroll': Engine.reroll(key); break;
            case 'studio': if (md) Studio.open(md); break;
            case 'save': {
                const blob = await Vault.image(shot.imageId);
                if (blob) Engine.downloadShot(blob, rec.title, shot.seed);
                break;
            }
            case 'delete':
                if (Kit.confirmTap(btn, '삭제')) await Engine.removeShot(roomId, key, rec.index);
                break;
            default:
        }
    }

    document.addEventListener('click', ev => {
        const fig = ev.target.closest?.('.kp-figure');
        if (!fig) return;
        const btn = ev.target.closest('[data-kp]');
        if (btn) {
            ev.preventDefault();
            ev.stopPropagation();
            onFigure(fig, btn.dataset.kp, btn).catch(err => Engine.report(err));
            return;
        }
        if (ev.target.tagName !== 'IMG') return;
        ev.preventDefault();
        ev.stopPropagation();
        // 터치 화면: 첫 탭은 도구 줄만 보이기
        if (matchMedia('(hover: none)').matches && !fig.classList.contains('kp-tapped')) { fig.classList.add('kp-tapped'); return; }
        Kit.lightbox(ev.target.src);
    }, true);

    // ── 답변 아래 버튼 ──────────────────────────────────
    function messageButton(kind, title, svg) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `kp-msg-btn kp-${kind}`;
        b.title = title;
        b.setAttribute('aria-label', title);
        b.innerHTML = svg;
        return b;
    }

    function markRunning(key, on) {
        for (const b of document.querySelectorAll('.kp-msg-btn.kp-quick')) if (b.dataset.key === key) b.classList.toggle('kp-run', on);
    }

    document.addEventListener('click', ev => {
        const btn = ev.target.closest?.('.kp-msg-btn');
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        const reply = Site.replies(btn.closest('.msg-row.assistant, [data-message-group-id]') || document).find(r => r.footer.contains(btn));
        if (!reply) return;
        if (btn.classList.contains('kp-quick')) Engine.quick(reply.markdown);
        else if (Engine.ready()) Studio.open(reply.markdown);
    }, true);

    function quickTooltip() {
        const p = Prefs.get();
        const roomId = Site.room();
        const r = roomId ? (p.rooms?.[roomId] || {}) : {};
        const cam = r.camera && r.camera !== 'default' ? r.camera : (p.scene.camera || 'pov');
        const camLabel = { observer: '3인칭', pov: 'POV', free: '자유' }[cam] || 'POV';
        return `바로 삽화 생성 (${Nai.formatGen(p.gen, p.model, { short: true })} · ${camLabel})`;
    }

    function addButtons(footer, key) {
        let slot = footer.querySelector('.msg-actions');
        if (!slot) return;
        const qTitle = quickTooltip();
        if (!slot.querySelector('.kp-studio')) slot.append(messageButton('studio', '삽화 스튜디오', icon.art), messageButton('quick', qTitle, icon.bolt));
        for (const b of slot.querySelectorAll('.kp-msg-btn')) b.dataset.key = key;
        const qBtn = slot.querySelector('.kp-quick');
        if (qBtn) {
            qBtn.title = qTitle;
            qBtn.setAttribute('aria-label', qTitle);
            qBtn.classList.toggle('kp-run', Engine.running.has(key));
        }
    }

    // ── 오른쪽 메뉴: "상황 이미지 보기" 줄을 본떠 두 줄을 붙인다 ─────────
    //   AI 삽화 (스위치 = 켜고 끄기, 글자 = 설정)   ·   삽화 갤러리
    const MENU_GLYPHS = {
        sparkle: '<path d="M10 2.8l1.95 5.25L17.2 10l-5.25 1.95L10 17.2l-1.95-5.25L2.8 10l5.25-1.95z"/><path d="M18.2 13.2l.95 2.45 2.45.95-2.45.95-.95 2.45-.95-2.45-2.45-.95 2.45-.95z"/><path d="M17.6 2.4l.65 1.55 1.55.65-1.55.65-.65 1.55-.65-1.55-1.55-.65 1.55-.65z"/>',
        frame: '<path fill-rule="evenodd" clip-rule="evenodd" d="M20.2 2.2a1.3 1.3 0 0 1 1.3 1.3v16.7a1.3 1.3 0 0 1-1.3 1.3H3.5a1.3 1.3 0 0 1-1.3-1.3V3.5a1.3 1.3 0 0 1 1.3-1.3zM3.8 19.9h16.1V3.8H3.8z"/><path d="m5.6 17.6 4-5.2 2.9 3.5 1.9-2.3 3.9 4z"/><circle cx="15.6" cy="7.9" r="1.7"/>'
    };
    const SVG_NS = 'http://www.w3.org/2000/svg';

    // 크랙 원래 줄을 복제해서 글자와 아이콘만 바꾼다 (그래야 글자 크기·간격이 크랙과 같다)
    function menuRow(model, cls, label, glyph, withSwitch) {
        const row = model.cloneNode(true);
        row.classList.add('kp-menu-row', cls);
        const textSpan = [...row.querySelectorAll('span')].find(s => !s.querySelector('span') && s.textContent.trim() === '상황 이미지 보기');
        if (textSpan) textSpan.textContent = label;
        const old = row.querySelector('svg');
        if (old) {
            const fresh = document.createElementNS(SVG_NS, 'svg');
            for (const a of ['xmlns', 'fill', 'viewBox', 'width', 'height', 'color', 'class']) if (old.hasAttribute(a)) fresh.setAttribute(a, old.getAttribute(a));
            fresh.innerHTML = MENU_GLYPHS[glyph];
            old.replaceWith(fresh);
        }
        if (!withSwitch) row.querySelector('button[role="switch"]')?.closest('span')?.remove();
        return row;
    }

    function paintSwitch(sw) {
        if (!sw) return;
        const on = enabled();
        const state = on ? 'checked' : 'unchecked';
        sw.setAttribute('aria-checked', String(on));
        sw.setAttribute('data-state', state);
        sw.querySelector('span')?.setAttribute('data-state', state);
    }

    function addMenuRows() {
        const model = Site.menuModelRow();
        if (!model) return;
        const a = model.nextElementSibling;
        if (a?.classList?.contains('kp-row-main') && a.nextElementSibling?.classList?.contains('kp-row-gallery')) return;
        document.querySelectorAll('.kp-menu-row').forEach(r => r.remove());

        const main = menuRow(model, 'kp-row-main', 'AI 삽화', 'sparkle', true);
        const sw = main.querySelector('button[role="switch"]');
        paintSwitch(sw);
        main.addEventListener('click', ev => {
            ev.preventDefault();
            ev.stopPropagation();
            if (ev.target.closest('button[role="switch"]')) { setEnabled(!enabled()); paintSwitch(sw); } else Settings.open();
        }, true);

        const gallery = menuRow(model, 'kp-row-gallery', '삽화 갤러리', 'frame', false);
        gallery.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); Gallery.open(); }, true);

        model.after(main, gallery);
    }

    // ── 화면 훑기 ───────────────────────────────────────
    let scanning = false;
    let rescanQueued = false;
    async function scan() {
        if (scanning) { rescanQueued = true; return; }
        scanning = true;
        try {
            Kit.pageStyle();
            const on = enabled();
            document.body.classList.toggle('kp-off', !on);
            addMenuRows();
            const roomId = Site.room();
            if (!roomId) return;
            const map = await Engine.records(roomId);
            for (const { group, markdown, footer } of Site.replies()) {
                const key = Site.keyOf(markdown);
                const rec = map.get(key);
                const hasHist = Boolean(rec?.history?.length);
                const fig = markdown.querySelector(':scope > .kp-figure');
                if (
                    group?.dataset?.kpScannedKey === key &&
                    group?.dataset?.kpScannedOn === (on ? '1' : '0') &&
                    !hasHist &&
                    !fig &&
                    (!on || footer.querySelector('.kp-msg-btn'))
                ) {
                    continue;
                }
                if (on) addButtons(footer, key);
                if (hasHist) { if (!fig || fig.dataset.key !== key || fig.dataset.shot !== String(rec.history[rec.index]?.imageId)) await render(markdown, rec); }
                else if (fig) fig.remove();
                if (group?.dataset) {
                    group.dataset.kpScannedKey = key;
                    group.dataset.kpScannedOn = on ? '1' : '0';
                }
            }
        } catch (e) {
            console.warn('[크랙 페인터] 화면 훑기', e);
        } finally {
            scanning = false;
            if (rescanQueued) {
                rescanQueued = false;
                await scan();
            }
        }
    }

    let timer = 0;
    const soon = () => { clearTimeout(timer); timer = setTimeout(scan, 180); };

    function start() {
        Kit.pageStyle();
        const warmStory = () => Site.story().then(st => Disk.load(st.id)).catch(() => Disk.load());
        warmStory();
        let path = location.pathname;
        const isDearestHost = Boolean(document.getElementById('viewChatRoom'));
        new MutationObserver(changes => {
            const relevant = changes.some(c => {
                const t = c.target;
                if (!t || t.id === 'kp-host' || t.closest?.(Site.MINE)) return false;
                if (isDearestHost) {
                    return Boolean(t.id === 'chatMessages' || t.id === 'drawerBody' || t.closest?.('#chatMessages, #drawerBody'));
                }
                return true;
            });
            if (relevant) soon();
            if (location.pathname !== path) {
                path = location.pathname;
                Engine.forgetAll();
                warmStory();
                soon();
            }
        }).observe(document.body, { childList: true, subtree: true });
        soon();
        if (!isDearestHost) setInterval(scan, 4000);
        Prefs.subscribe(what => { if (what === 'settings') soon(); });
        Import2.run().then(n => { if (n) soon(); });
        try {
            GM_registerMenuCommand?.('설정 열기', () => Settings.open());
            GM_registerMenuCommand?.('삽화 갤러리', () => Gallery.open());
            GM_registerMenuCommand?.('삽화 보이기/숨기기', () => setEnabled(!enabled()));
        } catch (_) { /* 메뉴 없는 관리자 */ }
    }

    return { start, scan, soon, render, figureOf, busy, markRunning, enabled, setEnabled };
})();


  // ── Dearest Chat 기존 데이터(rep.illustrations & story.painterCharTags) 무손실 자동 이관 & 외부 API ──
  const migratedRooms = new Set();

  async function migrateLegacyRoomIllustrations(room, story) {
    if (!room?.id || migratedRooms.has(room.id)) return;
    migratedRooms.add(room.id);

    // 1) 작품에 painterCharTags가 있고 이 스토리 캐릭터가 아직 등록되지 않았다면 자동 시드
    if (story?.painterCharTags?.trim() && story?.title) {
      const p = Prefs.get();
      const exists = p.characters.some(c => c.name === story.title);
      if (!exists) {
        const cid = Prefs.newId('ch');
        Prefs.edit(d => {
          d.characters.push({ id: cid, name: story.title, aliases: [], look: story.painterCharTags.trim(), outfit: '', uc: '', role: 'npc', refs: [] });
          const r = Prefs.room(d, room.id);
          r.chars = [...new Set([...(r.chars || []), cid])];
          if (story.id) d.storyChars[story.id] = r.chars;
        });
      }
    }

    // 2) 기존 rep.illustrations(dataUrl)가 Vault에 없으면 자동 이관하여 기존 생성 이미지·메타데이터 100% 보존!
    const turns = Array.isArray(room.turns) ? room.turns : [];
    let touched = false;
    for (let ti = 0; ti < turns.length; ti++) {
      const t = turns[ti];
      const replies = Array.isArray(t?.replies) ? t.replies : [];
      for (let ri = 0; ri < replies.length; ri++) {
        const rep = replies[ri];
        if (!Array.isArray(rep?.illustrations) || !rep.illustrations.length) continue;
        const msgKey = `dc_${t.id || `t${ti}`}_${rep.id || `r${ri}`}`;
        const existingRec = await Vault.record(room.id, msgKey).catch(() => null);
        if (existingRec?.history?.length) continue;
        const history = [];
        for (const il of rep.illustrations) {
          const src = il?.dataUrl || il?.url || '';
          if (!src.startsWith('data:')) continue;
          const m = src.match(/^data:([^;,]+)?(;base64)?,(.*)$/);
          if (!m) continue;
          const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
          const u8 = new Uint8Array(bin.length);
          for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
          const blob = new Blob([u8], { type: m[1] || 'image/png' });
          const imageId = await Vault.saveImage(blob);
          const seed = Number(il.seed) || Nai.randomSeed();
          const model = il.model || 'nai-diffusion-4-5-full';
          const state = {
            title: story?.title || '기존 삽화',
            moment: '',
            paragraph: 99,
            style: { pos: Prefs.get().style.pos, neg: '' },
            scene: { tags: il.prompt || '', caption: '', count: '' },
            chars: (il.charPrompts || []).map((cp, ci) => ({ id: `legacy_${ci}`, source: 'extra', name: `인물 ${ci + 1}`, look: cp, action: '', caption: '', uc: '', enabled: true })),
            refs: [],
            neg: ''
          };
          history.push({
            imageId,
            seed,
            model,
            gen: { ...Nai.GEN_DEFAULTS },
            state,
            sent: { base: il.prompt || '', negative: '', chars: state.chars.map(c => ({ name: c.name, prompt: c.look, uc: '' })), refs: [] },
            createdAt: il.createdAt || rep.createdAt || Date.now()
          });
        }
        if (history.length) {
          await Vault.saveRecord({
            roomId: room.id,
            messageKey: msgKey,
            roomName: story?.title || room.title || '대화방',
            title: story?.title || '삽화',
            paragraph: 99,
            index: history.length - 1,
            history
          });
          touched = true;
        }
      }
    }
    if (touched) Prefs.notify(`records:${room.id}`);
  }

  async function scanDearestChat({ room = null, story = null } = {}) {
    Kit.pageStyle();
    Kit.followTheme();
    if (room) await migrateLegacyRoomIllustrations(room, story).catch(() => {});
    await Inline.scan();
  }

  function openStudioForTurn(turnIdx = null) {
    if (!Engine.ready()) return;
    let md = turnIdx !== null ? Site.byTurnIndex(turnIdx) : null;
    if (!md) {
      const all = Site.replies();
      md = all.length ? all[all.length - 1].markdown : null;
    }
    if (!md) {
      Kit.toast({ title: '장면을 그릴 AI 답변이 아직 없어요', kind: 'info' });
      return;
    }
    Studio.open(md);
  }

  function quickDrawTurn(turnIdx = null) {
    let md = turnIdx !== null ? Site.byTurnIndex(turnIdx) : null;
    if (!md) {
      const all = Site.replies();
      md = all.length ? all[all.length - 1].markdown : null;
    }
    if (!md) {
      Kit.toast({ title: '장면을 그릴 AI 답변이 아직 없어요', kind: 'info' });
      return;
    }
    return Engine.quick(md);
  }

  async function maybeAutoGenerateAfterReply(turnIdx, prevSceneText = '', newSceneText = '') {
    if (!Inline.enabled()) return;
    const p = Prefs.get();
    const mode = p.gen?.autoOnReply || 'off';
    if (mode === 'off') return;
    if (!Prefs.keys().naiKey) return;
    if (mode === 'scene_change' && prevSceneText) {
      const headA = String(prevSceneText).split('\n').slice(0, 2).join(' ').slice(0, 80);
      const headB = String(newSceneText).split('\n').slice(0, 2).join(' ').slice(0, 80);
      if (headA && headB && headA === headB) return;
    }
    await Inline.scan();
    const md = Site.byTurnIndex(turnIdx);
    if (md) Engine.quick(md);
  }

  async function countRoomShots(roomId) {
    if (!roomId) return 0;
    const recs = await Vault.roomList(roomId).catch(() => []);
    return recs.reduce((acc, r) => acc + ((r.history || []).length || 0), 0);
  }

  window.DearestCrackPainter = {
    VERSION,
    Tags,
    Models,
    Compose,
    Refs,
    Plan,
    Chars,
    Nai,
    Analyst,
    Prefs,
    Vault,
    Disk,
    Kit,
    Engine,
    Studio,
    Settings,
    Gallery,
    Inline,
    scan: scanDearestChat,
    openStudioForTurn,
    quickDrawTurn,
    openSettings: (pane) => Settings.open(pane),
    openGallery: () => Gallery.open(),
    isEnabled: () => Inline.enabled(),
    setEnabled: (on) => Inline.setEnabled(Boolean(on)),
    hasOpenOverlay: () => Kit.hasOpenOverlay(),
    closeTopOverlay: () => Kit.closeTopOverlay(),
    resetAccountCache: () => { Prefs.resetAccountCache(); Engine.forgetAll(); migratedRooms.clear(); },
    maybeAutoGenerateAfterReply,
    countRoomShots,
  };

})();
