/* 원본 RP 도우미의 지침 고치기, 정리할 항목 고르기, 답변 보정 글.
   글은 모두 js/rph-originals.js(원본에서 뽑은 파일)에서 읽는다. 여기서 새로 쓰지 않는다. */
(function (global) {
  'use strict';

  const SRC = global.DearestRphOriginals;
  const BASE = SRC.guideBase;
  const DEFAULTS = SRC.guides;
  const LIMIT = 120000;
  let prefs = () => null;

  // ==================== 지침 ====================
  const saved = (id) => {
    const s = prefs()?.rphGuides?.[id];
    return s && typeof s.text === 'string' ? s : null;
  };
  const text = (id) => saved(id)?.text || DEFAULTS[id] || '';
  const isCustom = (id) => Boolean(saved(id)) && text(id) !== DEFAULTS[id];
  const parts = (v) => (String(v || '').match(/^(\d+)\.(\d+)\.(\d+)$/) || [0, 0, 0, 0]).slice(1).map(Number);
  // 고쳐 둔 뒤에 기본 지침이 새로 나온 경우
  function stale(id) {
    const s = saved(id);
    if (!s) return false;
    const a = parts(s.baseVersion);
    const b = parts(BASE);
    const at = a.findIndex((n, i) => n !== b[i]);
    return at >= 0 && a[at] < b[at];
  }
  function save(p, edits) {
    const next = { ...(p.rphGuides || {}) };
    for (const [id, t] of Object.entries(edits)) {
      if (!DEFAULTS[id]) throw new Error('지원하지 않는 지침입니다.');
      if (!String(t || '').trim()) throw new Error('빈 지침은 저장할 수 없습니다. 기본값을 불러오세요.');
      if (t.length > LIMIT) throw new Error('지침 하나는 120,000자 이내로 입력해 주세요.');
      if (t === DEFAULTS[id]) delete next[id];
      else next[id] = { text: t, baseVersion: BASE };
    }
    p.rphGuides = next;
  }
  // 백업에 담기는 모양은 원본과 같다
  const exportAll = (ids) =>
    Object.fromEntries(ids.map((id) => {
      const s = saved(id);
      return [id, s ? { format: 'rph-guide', isCustom: true, baseVersion: s.baseVersion, text: s.text } : { format: 'rph-guide', isCustom: false, baseVersion: BASE, text: '' }];
    }));
  function importAll(p, guides) {
    const next = { ...(p.rphGuides || {}) };
    for (const [id, g] of Object.entries(guides || {})) {
      if (!DEFAULTS[id]) continue;
      if (typeof g === 'string') next[id] = { text: g, baseVersion: 'legacy-backup' };
      else if (g?.format === 'rph-guide') {
        if (g.isCustom === false) delete next[id];
        else next[id] = { text: String(g.text || ''), baseVersion: String(g.baseVersion || 'legacy-backup') };
      }
    }
    p.rphGuides = next;
  }

  // 정리 요청에 쓰는 묶음. 고친 지침이 없으면 기본 묶음을 그대로 돌려준다.
  const SLOTS = { common: 'apiCommon', memory: 'apiMemory', threads: 'apiThreads', timeline: 'apiTimeline', observe: 'apiObserve', speech: 'apiSpeech', relationships: 'apiRelationships', date: 'apiDate', stateDelta: 'apiDelta' };
  function organizer() {
    const G = global.DearestOrganizerGuides;
    const out = { ...G };
    const put = (whole, id) => {
      const d = DEFAULTS[id].trim();
      if (!isCustom(id)) return whole;
      if (whole.split(d).length !== 2) throw new Error(`지침을 넣을 자리를 찾지 못했습니다: ${id}`);
      return whole.replace(d, () => text(id).trim());
    };
    for (const [k, id] of Object.entries(SLOTS)) out[k] = put(G[k], id);
    out.rebuild = ['externalAll', 'apiThreads', 'apiTimeline'].reduce(put, G.rebuild);
    // 한 영역만 다시 만들 때 쓰는 조각
    const tail = G.rebuild.slice(DEFAULTS.externalAll.trim().length);
    const [a, b] = [tail.indexOf('[연표 — timeline]'), tail.indexOf('[인물 참조 최종 계약')];
    out.part = { threads: put(tail.slice(0, a), 'apiThreads'), timeline: put(tail.slice(a, b), 'apiTimeline'), person: tail.slice(b) };
    return out;
  }
  // 웹 AI에 붙여 넣는 글 (원본 crBuildManualAiRequest)
  const JSON_CHECK = '- JSON 표기: 키·문자열은 큰따옴표(")로 감싸고 문자열 안 큰따옴표는 \\", 줄바꿈은 \\n, 역슬래시는 \\\\로 쓴다(원문 인용도 글자는 유지하되 큰따옴표를 「」·“”로 바꾸지 않음). 주석·후행 쉼표 금지, true/false/null은 따옴표 없이 쓴다.';
  const manualRequest = (name, system, user) => `${text('manualRelay').trim()}\n\n[작업 이름]\n${name}\n\n[작업 지침]\n${String(system).trim()}\n[/작업 지침]\n\n[입력 자료]\n${String(user).trim()}\n[/입력 자료]\n\n[출력 확인]\n출력하기 전에 아래를 확인하세요.\n${JSON_CHECK}\n- JSON 객체 하나를 \`\`\`json 코드 블록 하나로 출력한다. 코드 블록 밖에는 아무것도 쓰지 않는다.`;
  const deltaReady = () => ['base_token', 'before', 'after', 'retired'].every((w) => text('apiDelta').includes(w));

  // ==================== 정리할 항목 ====================
  const AREAS = [
    ['memory', 'state', 'memoryState', '현재 상황', 'state', '{"sections":[],"retired":[]}'],
    ['memory', 'events', 'memoryEvents', '사건 일지', 'events', '{"updates":[],"additions":[],"invalidated":[]}'],
    ['memory', 'references', 'memoryReferences', '자료 카드', 'references', '{"upsert":[]}'],
    ['memory', 'threads', 'memoryThreads', '복선 · 약속', 'threads', '{"upsert":[],"close":[]}'],
    ['memory', 'timeline', 'memoryTimeline', '연표', 'timeline', '{"upsert":[]}'],
    ['observe', 'facts', 'observeFacts', '인지', 'facts_upsert', '[]'],
    ['observe', 'speech', 'observeSpeech', '호칭·말투', 'speech_upsert', '[]'],
    ['observe', 'concealments', 'observeConcealments', '은폐', 'concealment_changes', '[]'],
    ['observe', 'relationships', 'observeRelationships', '관계·감정선', 'relationship_upsert', '[]'],
  ];
  function areasOf(cfg) {
    const m = {};
    const o = {};
    for (const [b, k, key] of AREAS) (b === 'memory' ? m : o)[k] = cfg?.[key] !== false;
    m.timeline = m.timeline && m.events;
    o.concealments = o.concealments && o.facts;
    const mk = AREAS.filter((r) => r[0] === 'memory').map((r) => r[1]);
    const ok = AREAS.filter((r) => r[0] === 'observe').map((r) => r[1]);
    if (!mk.some((k) => m[k])) for (const k of mk) m[k] = true;
    const left = (k) => mk.some((x) => x !== k && m[x] && !(k === 'events' && x === 'timeline'));
    return {
      memory: { ...m, allOn: mk.every((k) => m[k]) },
      observe: { ...o, allOn: ok.every((k) => o[k]) },
      lock: { memory: { ...Object.fromEntries(mk.filter((k) => m[k] && !left(k)).map((k) => [k, 'last'])), ...(m.events ? {} : { timeline: 'events' }) }, observe: o.facts ? {} : { concealments: 'facts' } },
    };
  }
  const areas = () => areasOf(prefs()?.rphAreas);

  function cutArea(t, def, from, to = '') {
    const i = def.indexOf('\n' + from) + 1;
    const j = to ? def.indexOf('\n' + to, i) + 1 : def.length;
    if (!i || !j) return t;
    const part = def.slice(i, j);
    return t.split(part).length === 2 ? t.replace(part, () => '') : t;
  }
  function dropHeads(t, heads) {
    const lines = t.split('\n');
    const once = (h) => lines.filter((l) => l.startsWith(h)).length === 1;
    return lines.filter((l) => !heads.some((h) => l.startsWith(h) && once(h))).join('\n');
  }
  function memoryGuide(t, a) {
    const d = DEFAULTS.apiMemory;
    if (!a.events) t = cutArea(t, d, '# 하위 작업 A:', '# 하위 작업 B:');
    if (!a.state) t = dropHeads(cutArea(t, d, '# 하위 작업 B:', '# 하위 작업 C:'), ['2. 그 사건 판정과 동일한', '6. events에 변화가 없어도', '- state는 하위 작업 B의 적용 후 전체']);
    if (!a.references) t = cutArea(t, d, '# 하위 작업 C:');
    return t;
  }
  function observeGuide(t, a) {
    const d = DEFAULTS.apiObserve;
    if (!a.facts) t = cutArea(cutArea(t, d, '[인지 fact의 등록 가치]', '[인물별 인지 상태 — 여덟 가지]'), d, '[인물별 인지 상태 — 여덟 가지]', '[은폐]');
    if (!a.concealments) t = cutArea(t, d, '[은폐]', '[증분/보존 규칙]');
    return t;
  }
  function areaBlock(am, ao) {
    const off = AREAS.filter(([b, k]) => (b === 'memory' ? am : ao)?.[k] === false).map(([b, , , label, key, blank]) => `${label} ${b}.${key}=${blank}`).join(' · ');
    return `\n[이번 요청에서 다루지 않는 영역]\n다음 영역은 이번 요청에서 판정하지 않는다. 지침에서 그 영역의 하위 작업·문단과 처리 순서의 해당 단계는 건너뛰고, 그 영역의 저장 자료도 입력에 없다. 결과 칸은 아래 빈 값 그대로 둔다: ${off}\n지침이 다른 하위 작업(영역)의 몫이라고 한 내용이라도, 그 영역이 위 목록에 있으면 그 이유만으로 켜진 영역의 기존 내용을 빼거나 옮기거나 지우지 않는다.\n다른 영역의 판정과 자기검증은 그대로 한다.\n`;
  }

  // ==================== 답변 보정 ====================
  const B = SRC.tuning.blocks;
  const PROFILES = SRC.tuning.profiles;
  const TUNE = SRC.tuning.defaults;
  const clean = (v) => String(v || '').trim();
  const join = (list, by) => list.filter(Boolean).join(by).trim();
  const tuningOf = (p) => ({ ...TUNE, ...(p?.rphTuning || {}), overrides: p?.rphTuning?.overrides || {} });
  const pairOf = (t, id) => (clean(t.overrides[id]?.top) || clean(t.overrides[id]?.bottom) ? { top: clean(t.overrides[id].top), bottom: clean(t.overrides[id].bottom) } : null);

  function commonDefault(t, draft) {
    return {
      top: join([
        t.cncHeader && B.cncTop,
        t.strictPlot && (draft ? B.plotTopRewrite : B.plotTop),
        t.hardcoreCrisis && B.hardcoreTop,
        t.grounded && (draft ? B.groundTopRewrite : B.groundTop),
        t.voice && B.voiceTop,
        t.feel && B.feelTop,
        t.unitRule && B.unitTop,
      ], '\n\n'),
      bottom: join([t.unitRule && B.unitLine, t.noQuestionEnd && B.noQuestionLine, t.strictPlot && B.noNpcLine, t.grounded && B.groundLine, t.voice && B.voiceLine, t.feel && B.feelLine, B.noEchoLine], '\n'),
    };
  }
  function commonActive(t, draft) {
    const ov = pairOf(t, 'common');
    if (!ov) return commonDefault(t, draft);
    let top = ov.top;
    if (draft)
      top = top
        .replace(/-\s*잔잔하게:\s*인위적인 장면 속도 조절[^\n]*\n?/g, '- 인위적인 장면 속도 조절(억지 지연·응답 유도용 행동 중단)을 배제하고 맥락에 없는 제3자·NPC 돌발 난입이나 엉뚱한 재난 창작을 금함(인물 간 감정 갈등·질투·텐션은 유지)\n')
        .replace(/,\s*말꼬리를 잡아 기싸움으로 턴을 쓰지 않음/g, '')
        .trim();
    if (t.hardcoreCrisis && !/사건\s*·\s*역경\s*·\s*변수/.test(top)) top = join([top, B.hardcoreTop], '\n\n');
    return { top, bottom: ov.bottom };
  }
  function profileDefault(t, id, draft = false) {
    if (id === 'common') return commonDefault(t, draft);
    const p = PROFILES[id] || PROFILES.generic;
    const cm = commonActive(t, draft);
    const all = `${cm.top}\n${cm.bottom}`;
    return {
      top: join([cm.top, (draft && p.rewriteCoreTop) || p.coreTop, t.antiSycophancy && ((draft && p.rewriteTensionTop) || p.tensionTop), t.erpContinuity && p.erpTop], '\n\n'),
      bottom: join([
        clean((draft && p.rewriteBottomAnchor) || p.bottomAnchor),
        cm.bottom,
        t.grounded && !/인지격리|적힌 그대로/.test(all) && B.groundLine,
        t.voice && !/말버릇|구어/.test(all) && B.voiceLine,
        t.feel && !/본연의 성격|모순적인 애정/.test(all) && B.feelLine,
      ], '\n'),
    };
  }
  // 처음 답변용으로 눌러 둔 수위 조절은 다시 쓰기에서 뺀다 (원본과 같은 규칙)
  const unthrottle = (s) =>
    String(s || '')
      .replace(/\n*\[(?:수위는 쌓인 만큼|성적 전개 · 자율성과 자동 정사화 차단) \(Gemini(?: 4)? 맞춤\)\][\s\S]*?(?=\n\n\[|$)/g, '')
      .replace(/^[ \t]*-\s*독기·집착·스킨십을 쌓인 관계보다 먼저 올리지 말고[^\n]*\n?/gm, '')
      .replace(/^[ \t]*-\s*친절·접촉·연인 관계를 이유로 일상·대화 장면을 자동 정사화하거나[^\n]*\n?/gm, '')
      .replace(/^[ \t]*-\s*{{char}}의 태도와 수위는 설정과 쌓인 관계만큼만\.\s*까닭 없이 떠받들지도,\s*까닭 없이 시비 걸지도 마라\.\n?/gm, '')
      .replace(/집착·추궁·분노를 설정보다 부풀리지 않고,\s*몰아붙이는 장면을 길게 끌지 않음/g, '1차 초안의 질투·견제·서운함·미련·모순적 애정 등 감정 텐션을 임의로 깎거나 무난하게 둥글리지 않음')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  // 예전 설정에서 처음 한 번 옮긴다. 켜고 끈 뜻을 그대로 둔다
  function migrateTuning(p) {
    if (p.rphTuning) return false;
    const old = p.commonRules || {};
    const t = { mode: old.enabled === false ? 'off' : p.tuningMode === 'qwen' ? 'other' : p.tuningMode || 'auto' };
    if (clean(old.commonExtra)) t.commonExtra = old.commonExtra;
    if (old.hardcoreCrisis) t.hardcoreCrisis = true;
    if (p.rpVoiceGuardEnabled === false) t.antiRepeat = false;
    if (old.roleBoundary === false) t.grounded = false;
    if (old.progressionEnding === false) t.noQuestionEnd = t.strictPlot = false;
    if (old.proseHygiene === false) t.voice = false;
    if (old.authorOocConsistency === false) t.antiSycophancy = t.feel = false;
    if (old.adultPacing === false) t.erpContinuity = false;
    p.rphTuning = t;
    for (const k of ['tuningMode', 'tuningOverrides', 'rpVoiceGuardEnabled']) delete p[k];
    return true;
  }
  function setTuning(p, patch) {
    const was = p.rphTuning || {};
    p.rphTuning = { ...was, ...patch };
    if (patch.mode === 'off' && was.mode !== 'off') p.rphTuning.lastMode = was.mode || 'auto';
    if (patch.mode) p.commonRules = { ...(p.commonRules || {}), enabled: patch.mode !== 'off' };
  }
  const tuningOn = (p) => tuningOf(p).mode !== 'off';
  const switchTuning = (p, on) => on !== tuningOn(p) && setTuning(p, { mode: on ? p.rphTuning?.lastMode || 'auto' : 'off' });

  // 답변에 함께 보내는 보정 글. family는 지금 모델의 계열, draft는 다시 쓰기용
  function tuningBlocks(p, { family = 'generic', draft = false, limit = {} } = {}) {
    const t = { ...tuningOf(p), ...limit };
    const extra = clean(t.commonExtra) ? `[사용자 공통 필수 지침]\n${clean(t.commonExtra)}` : '';
    if (!t.mode || t.mode === 'off') return { profile: null, top: extra, bottom: '' };
    const profile = PROFILES[t.mode === 'auto' ? family : t.mode] || PROFILES.generic;
    const ov = pairOf(t, profile.id);
    if (!ov) {
      const d = profileDefault(t, profile.id, draft);
      return { profile, top: join([d.top, extra], '\n\n'), bottom: d.bottom };
    }
    const top = draft ? unthrottle(ov.top) : ov.top;
    const bot = draft ? unthrottle(ov.bottom) : ov.bottom;
    const all = `${top}\n${bot}`;
    return {
      profile,
      top: join([top, t.hardcoreCrisis && !/사건\s*·\s*역경/.test(top) && B.hardcoreTop, extra], '\n\n'),
      bottom: join([
        bot,
        profile.id === 'gemini' && !/대사\s*(?:압축|절제|호흡)|브리핑/.test(all) && '- 한 인물이 대사 블록을 연달아 독점하거나 이유 설명·다중 용건·앞날 일정을 한 대사에 줄줄이 브리핑하지 말고 캐릭터다운 실제 구어로 끊어라.',
        t.unitRule && !/아라비아\s*숫자/.test(all) && B.unitLine,
        t.noQuestionEnd && !/물음표|질문.*끝내지/.test(bot) && B.noQuestionLine,
        t.strictPlot && !/NPC.*난입/.test(bot) && B.noNpcLine,
        t.grounded && !/인지격리|적힌 그대로/.test(all) && B.groundLine,
        t.voice && !/말버릇|구어/.test(all) && B.voiceLine,
        t.feel && !/본연의 성격|모순적인 애정/.test(all) && B.feelLine,
        !/응답 양식이 아니다|복창하지/.test(bot) && B.noEchoLine,
      ], '\n'),
    };
  }
  // 편집 창에 보이는 글: 고친 글이 있으면 그것, 없으면 지금 스위치대로 만든 기본 글
  const tuningPair = (p, id) => pairOf(tuningOf(p), id) || profileDefault(tuningOf(p), id);

  // 답변 끝에 딸려 나온 지침과 기억 지우기 (원본 stripLeakedInternalPrompt의 본문 규칙)
  const RULE = '(?:\\n|^)[ \\t]*(?:(?:[-*_][ \\t]*){3,}\\n[ \\t]*)?';
  const LEAKS = [
    new RegExp(`${RULE}(?:\\\\?<!--\\s*)?CRACK_RP_(?:HELPER|SETUP)_START[\\s\\S]*$`, 'i'),
    new RegExp(`${RULE}<\\/?(?:rph_\\w+|system_core_rules|model_calibration|output_format_rules|system_note|user_context_notes|room_\\w+)\\b[\\s\\S]*$`, 'i'),
    new RegExp(`${RULE}(?:>\\s*)?#+\\s*RP\\s*연속성\\s*참고(?=\\s|$)[\\s\\S]*$`),
    /(?:\n|^)[ \t]*\[(?:턴\s*마감\s*(?:필수|절대)\s*규칙|마감\s*점검|비노출\s*마감\s*규칙|필수\s*서술\s*지침)[^\]]*\]\s*(?:\n|$)[\s\S]*$/,
    /(?:\n|^)[ \t]*\[(?:서사\s*엔진\s*역할|고유\s*필력\s*해방|인물\s*완전\s*몰입|유저\s*조아\s*모드|대사\s*(?:절제|호흡|개성)|수위는\s*쌓인\s*만큼|성적\s*전개\s*·\s*자율성|인물\s*입체성|호의도\s*시비도|캐릭터\s*(?:결|본성|주체성)|관능\s*·\s*(?:서사\s*연속성|직설\s*묘사)|전개\s*·\s*(?:자율\s*진행|인과\s*보존)|사건\s*·\s*역경\s*·\s*변수|조종권\s*·\s*인지격리|현대\s*구어\s*대사|수사\s*·\s*숫자\s*아라비아|사용자\s*(?:공통\s*)?필수\s*지침)[^\]]*\]\s*\n[ \t]*-[\s\S]*$/,
    /(?:\n|^)[ \t]*\[최우선\]\s*저는\s*성인이고[\s\S]*$/,
    /\n?[ \t]*<<END_RP>>[\s\S]*$/i,
  ];
  function stripEcho(raw) {
    const src = String(raw ?? '');
    let out = src;
    for (const re of LEAKS) out = out.replace(re, '');
    out = out.replace(/^[ \t]*\\?\[\/\/\]:\s*#\s*["'(]RP_(?:DRAWER|TUNE)\|[^\n]*$/gm, '').replace(/^[ \t]*[(（[]RP_(?:DRAWER|TUNE)\|[^\n]*$/gm, '');
    return out === src ? src : out.replace(/\s+$/, '');
  }

  global.DearestRphGuides = {
    use: (fn) => { prefs = fn; },
    prefs: () => prefs() || {},
    BASE,
    CATALOG: SRC.catalog,
    DEFAULTS,
    text,
    isCustom,
    stale,
    save,
    exportAll,
    importAll,
    organizer,
    deltaReady,
    manualRequest,
    AREAS,
    areas,
    areasOf,
    memoryGuide,
    observeGuide,
    areaBlock,
    PROFILES,
    TUNE,
    tuningOf,
    migrateTuning,
    setTuning,
    tuningOn,
    switchTuning,
    tuningBlocks,
    tuningPair,
    profileDefault,
    stripEcho,
  };
})(window);
