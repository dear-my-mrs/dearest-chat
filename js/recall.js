/* 연상 기억 검색: 지금 장면의 단서(날씨, 시간, 장소, 감정, 물건, 사건, 이름)로 지난 대화와 기억을 찾는다.
   외부 API를 쓰지 않는다. 단어가 그대로 겹치지 않아도 같은 단서로 묶인 표현이면 찾는다.
   예) "빗소리가 커졌다"로 "우산 없이 다투던 날"을 찾는다.
   단서 목록에 없는 비유나 완전히 다른 표현은 찾지 못할 수 있다. */
(function (global) {
  'use strict';

  const JOSA = '(?:이|가|은|는|을|를|도|만|에|의|와|과|로|까지|마저|처럼)?';
  // 한 글자 명사는 앞뒤 글자와 붙으면 다른 낱말이 되므로 경계를 확인한다
  const one = (n) => `(?:^|[^가-힣])${n}${JOSA}(?![가-힣])`;
  const cue = (key, w, src) => ({ key, w, re: new RegExp(src) });

  const CUES = [
    cue('비', 1.3, `${one('비')}|비 ?(?:오는|오던|온다|내리|내렸|내린|그치|그쳤)|비에 젖|빗(?:소리|방울|물|줄기|속|길)|장마|소나기|폭우|장대비|가랑비|이슬비|보슬비|비바람|우산|우비`),
    cue('눈', 1.3, '눈(?:이|은)? ?(?:내리|내렸|내린|쌓|오는|오던|온다|그치)|함박눈|첫눈|눈보라|눈송이|눈밭|눈사람|설원|폭설'),
    cue('안개', 1.1, '안개'),
    cue('천둥', 1.2, '천둥|번개|벼락'),
    cue('바람', 0.7, '바람(?:이|에|을|소리)'),
    cue('더위', 0.9, '더위|무더|땡볕|매미|열대야'),
    cue('추위', 0.9, '추위|추웠|추운|한기|입김|꽁꽁'),
    cue('새벽', 0.7, '새벽|동이 트|첫차'),
    cue('아침', 0.6, '아침'),
    cue('저녁', 0.6, '저녁|노을|해 ?질|석양'),
    cue('밤', 0.5, `${one('밤')}|한밤|자정|달빛|보름달|별빛`),
    cue('봄', 0.9, `${one('봄')}|벚꽃|봄날`),
    cue('여름', 0.9, '여름'),
    cue('가을', 0.9, '가을|낙엽|단풍'),
    cue('겨울', 0.9, '겨울'),
    cue('기념일', 1.4, '생일|기념일|크리스마스|성탄|축제|불꽃놀이|명절'),
    cue('바다', 1.1, '바다|바닷|파도|해변|항구|선착장|방파제|모래사장'),
    cue('옥상', 1.1, '옥상'),
    cue('병원', 1.1, '병원|병실|응급실|수술|링거|간호'),
    cue('학교', 0.8, '학교|교실|운동장|방과 ?후'),
    cue('카페', 0.9, '카페|찻집|커피'),
    cue('역', 1.0, '기차|플랫폼|지하철|정류장|공항|막차'),
    cue('차안', 0.9, '차 ?안|조수석|운전대|운전석'),
    cue('부엌', 0.9, '부엌|주방|식탁|요리|도시락'),
    cue('공원', 0.9, '공원|벤치|그네|놀이터|산책'),
    cue('성당', 1.0, '성당|예배당|교회|제단|기도'),
    cue('서재', 0.9, '도서관|서재|서점|책장'),
    cue('골목', 0.9, '골목'),
    cue('극장', 1.0, '영화관|극장|공연|무대'),
    cue('편지', 1.3, '편지|쪽지|엽서|일기장'),
    cue('사진', 1.0, '사진|앨범'),
    cue('음악', 1.0, '피아노|바이올린|노래|음악|자장가|콧노래'),
    cue('술', 0.9, `${one('술')}|술잔|와인|위스키|맥주|취했|취해|취기|숙취`),
    cue('꽃', 0.9, `${one('꽃')}|꽃다발|꽃잎|장미`),
    cue('반지', 1.5, '반지|목걸이|귀걸이|팔찌|브로치'),
    cue('담배', 1.0, '담배'),
    cue('칼', 1.0, `${one('칼')}|단검|권총|총구|방아쇠`),
    cue('슬픔', 0.8, '울었|울음|눈물|흐느|슬프|슬픔|슬펐|울먹|오열'),
    cue('두려움', 0.8, '두려|무서|겁에|겁이|악몽|공포'),
    cue('외로움', 0.9, '외로|쓸쓸|혼자 남|버려'),
    cue('질투', 1.1, '질투'),
    // 사건. 단서로도 쓰고, 그 장면이 얼마나 중요한지도 이것으로 본다
    { ...cue('다툼', 1.2, '다투|다퉜|다툰|다툼|싸웠|싸우|싸움|언쟁|소리쳤|소리를 질렀|고함|뺨을'), event: true },
    { ...cue('화해', 1.3, '화해|사과했|사과하|사과를|미안하|미안해|용서'), event: true },
    { ...cue('약속', 1.3, '약속|맹세|다짐|새끼손가락'), event: true },
    { ...cue('고백', 1.3, '고백|사랑한다|사랑해|좋아한다고|청혼'), event: true },
    { ...cue('비밀', 1.1, '비밀|거짓말|정체를|털어놓|숨겨 ?왔|숨기고'), event: true },
    { ...cue('이별', 1.2, '헤어지|헤어졌|이별|작별|떠났|떠나겠|떠나 버'), event: true },
    { ...cue('재회', 1.3, '재회|다시 만났|다시 만난'), event: true },
    { ...cue('부상', 1.0, '다쳤|다친|피를 흘|쓰러졌|쓰러진|붕대|고열|열이 나'), event: true },
    { ...cue('탄생', 1.3, '태어(?:나(?!서? ?처음)|[났난날남])|출산|분만|진통이|산부인과|산후조리|신생아|갓난|탯줄|낳았|낳은|낳던|출생'), event: true },
    { ...cue('죽음', 1.1, '죽었|죽은|죽음|장례|유언|무덤'), event: true },
    { ...cue('선물', 1.1, '선물'), event: true },
    { ...cue('처음', 0.9, '처음 만|첫 ?만남|첫 ?키스|처음으로'), event: true },
    { ...cue('배신', 1.3, '배신|속였|들켰|들통'), event: true },
    { ...cue('구조', 1.1, '구해 ?[주줬준냈]|살려|목숨을'), event: true },
  ];
  const EVENTS = CUES.filter((c) => c.event);
  const RE_WHO = /이름|나이|동갑|개월|학년|[가-힣\d] ?살(?:이|인|은|짜리|배기|[ .,!?]|$)/;

  const STOP = new Set(
    ('있었다 없었다 했다 였다 그리고 하지만 그러나 그래서 그런데 그때 이제 아직 다시 그저 마치 조금 정말 너무 아주 모든 어떤 무슨 그런 이런 저런 ' +
      '있는 없는 하는 우리 당신 그녀 그들 자신 사람 생각 기억 말했 말을 때문 그것 이것 저것 여기 거기 어느새 천천히 가만히 갑자기 잠시 잠깐 오늘 내일 어제 ' +
      '작년 지금 아까 나중 무엇 누구 언제 어디 어떻게 왜냐 그냥 진짜 혹시 아무 것도 것이 것을 얼굴 손을 눈을 고개 시선 목소리 바라보 쳐다보 대답 이야기 ' +
      '않았다 않는 않고 싶다 싶어 같다 같은 같이 보였다 되었다 됐다 나는 너는 내가 네가 나를 너를 그를 그의 그가 그는 이렇게 그렇게 저렇게')
      .split(' ')
  );
  const RE_JOSA_END = /(?:으로부터|에게서|한테서|에서는|에게는|이라도|이라고|에서|에게|한테|으로|이나|이란|에는|에도|까지|부터|처럼|보다|은|는|이|가|을|를|의|에|로|와|과|도|만|야|아)$/;
  const RE_VERB_END = /(?:었었다|았었다|었다|았다|였다|했다|한다|는다|었던|았던|었어|았어|했어|하는|하고|하며|하던|하면|해서|했던|겠다|고|며|던|지|게|면|서|자|네|다)$/;

  const SAME = { 애들: ['애들', '아이들'], 아이들: ['애들', '아이들'] };

  function termsOf(text) {
    const out = new Set();
    for (const raw of String(text || '').toLowerCase().split(/[^가-힣a-z0-9]+/)) {
      if (raw.length < 2 || STOP.has(raw)) continue;
      const noun = raw.replace(RE_JOSA_END, '');
      let t = noun.length >= 2 ? noun : raw;
      if (t === raw) {
        const verb = raw.replace(RE_VERB_END, '');
        if (verb.length >= 2) t = verb;
      }
      if (t.length >= 2 && !STOP.has(t)) out.add(t);
    }
    return [...out];
  }

  const cuesOf = (text) => CUES.filter((c) => c.re.test(text));
  const replyOf = (t) => (t?.replies || [])[t?.activeIdx || 0];
  const visible = (s) => String(s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\[\/\/\]:\s*#.*$/gm, '').replace(/\{\{img::?[^}]*\}\}/gi, '');

  function sentencesOf(text) {
    return visible(text)
      .replace(/[*_`#>]/g, '')
      .split(/\n+|(?:[.!?。…]["”'’」]?)\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 6 && !/^p\.\s*\d/i.test(s));
  }

  // 질의에서 단서를 뽑는다. 지금 입력이 기준이고, 직전 답변은 보조로만 쓴다.
  function buildQuery(input, recent, ignoreNames) {
    const skip = new Set(ignoreNames.flatMap((n) => termsOf(n)));
    const main = visible(input);
    const hasCue = cuesOf(main).length || termsOf(main).filter((t) => !skip.has(t)).length;
    const primary = hasCue ? main : visible(recent);
    const side = hasCue ? visible(recent) : '';
    const cues = new Map(cuesOf(primary).map((c) => [c.key, { re: c.re, w: c.w, main: true }]));
    for (const c of cuesOf(side)) if (!cues.has(c.key)) cues.set(c.key, { re: c.re, w: c.w * 0.3, main: false });
    const terms = new Map();
    for (const t of termsOf(primary)) if (!skip.has(t)) for (const same of SAME[t] || [t]) terms.set(same, { w: 0.75, main: true });
    return { cues, terms };
  }

  function scoreCorpus(query, docs) {
    const n = docs.length;
    const score = new Float64Array(n);
    const mainHits = new Uint8Array(n); // 지금 입력의 단서와 맞은 수
    const cueHits = new Uint8Array(n);
    const rareHits = new Uint8Array(n); // 드물게 나오는 낱말(앞집, 사람 이름 등)과 맞은 수
    const use = (test, w, main, isCue) => {
      const hit = [];
      for (let i = 0; i < n; i++) if (test(docs[i])) hit.push(i);
      if (!hit.length) return;
      const ratio = hit.length / n;
      // 거의 모든 대화에 나오는 말은 단서가 되지 못한다
      if (n >= 20 && ratio > (isCue ? 0.7 : 0.15)) return;
      const rare = hit.length <= Math.max(2, n * 0.08);
      const idf = Math.max(0.35, Math.log((n + 1) / (hit.length + 0.5)));
      for (const i of hit) {
        score[i] += w * idf;
        if (main) { mainHits[i]++; if (isCue) cueHits[i]++; else if (rare) rareHits[i]++; }
      }
    };
    for (const c of query.cues.values()) use((d) => c.re.test(d), c.w, c.main, true);
    for (const [t, m] of query.terms) use((d) => d.includes(t), m.w, m.main, false);
    return { score, mainHits, cueHits, rareHits };
  }

  /**
   * @param room 대화방
   * @param input 지금 사용자가 보낸 글
   * @param recent 바로 앞 답변
   * @param names 인물 이름들 (항상 나오는 이름은 단서로 쓰지 않는다)
   * @param beforeTurn 이 턴 번호부터는 이미 대화 원문으로 전달되므로 찾지 않는다
   * @param dense 질문에 답할 때 쓴다. 지나가듯 한 번 말한 대화보다 그 일을 길게 다룬 장면을 먼저 고른다
   * @param docs 저장된 기억 [{id, text, start, end}]
   */
  function search({ room, input = '', recent = '', names = [], beforeTurn = Infinity, docs = [], isCompletedTurn, maxEpisodes = 3, dense = false }) {
    const query = buildQuery(input, recent, names);
    const result = { episodes: [], docScores: new Map(), cues: [...query.cues].filter(([, c]) => c.main).map(([k]) => k), terms: [...query.terms.keys()] };
    if (!query.cues.size && !query.terms.size) return result;

    const turns = (room?.turns || []).filter(isCompletedTurn).slice(0, Math.max(0, beforeTurn - 1));
    const moments = new Map();
    for (const m of room?.rpMoments || []) moments.set(m.turnId, `${moments.get(m.turnId) || ''}\n${m.title} ${(m.words || []).join(' ')}`);
    const texts = turns.map((t) => `${t.user?.content || ''}\n${replyOf(t)?.content || ''}${moments.get(t.id) || ''}`);

    if (texts.length) {
      const { score, mainHits, cueHits, rareHits } = scoreCorpus(query, texts);
      if (dense) {
        const counters = [...query.cues.values()].filter((c) => c.main).map((c) => new RegExp(c.re.source, 'g'));
        const own = texts.map((t, i) => (mainHits[i] ? counters.reduce((n, re) => n + (t.match(re) || []).length, 0) : 0));
        for (const i of score.keys()) if (mainHits[i]) score[i] *= 1 + Math.min(3, ((own[i - 1] || 0) + own[i] * 2 + (own[i + 1] || 0)) * 0.12);
      }
      const order = [...score.keys()].filter((i) => mainHits[i] > 0).sort((a, b) => score[b] - score[a] || b - a).slice(0, 60);
      const all = order
        .map((i) => {
          // 단서가 나온 장면과 그 직후를 한 사건으로 본다. 다툼 뒤의 화해나 약속이 여기서 함께 잡힌다.
          const from = Math.max(0, i - 1);
          const to = Math.min(turns.length - 1, i + 4);
          const block = texts.slice(from, to + 1).join('\n');
          const events = EVENTS.filter((e) => e.re.test(block)).map((e) => e.key);
          return { i, from, to, events, rare: rareHits[i], who: RE_WHO.test(texts[i]), strong: cueHits[i] > 0 || mainHits[i] >= 2, total: score[i] * (1 + Math.min(1.5, events.length * 0.4)) };
        });
      const cand = all.filter((c) => c.strong || c.events.length >= 2).sort((a, b) => b.total - a.total || b.i - a.i);
      const top = cand[0]?.total || 0;
      for (const c of cand) {
        if (result.episodes.length >= maxEpisodes || c.total < top * (dense ? 0.3 : 0.5)) break;
        if (result.episodes.some((e) => c.from <= e.to && e.from <= c.to)) continue;
        result.episodes.push(c);
      }
      // 드문 낱말 하나만 맞은 장면은 하나까지만 더한다. 이름이나 나이를 말한 장면을 먼저 고른다
      const byWord = all.filter((c) => c.rare && !cand.includes(c)).sort((a, b) => Number(b.who) - Number(a.who) || b.rare - a.rare || b.i - a.i).find((c) => !result.episodes.some((e) => c.from <= e.to && e.from <= c.to));
      if (byWord && result.episodes.length < maxEpisodes) result.episodes.push({ ...byWord, from: byWord.i, to: byWord.i, word: true });
      for (const e of result.episodes) {
        e.startTurn = e.from + 1;
        e.endTurn = e.to + 1;
        e.score = e.total;
        const block = texts.slice(e.from, e.to + 1).join('\n');
        e.present = names.filter((nm) => nm && block.includes(nm));
        if (e.word) {
          // 이름이나 나이는 "클로이래."처럼 짧은 대답에 나오므로 문장으로 쪼개지 않고, 낱말이 나온 줄과 그 뒤의 대사를 함께 가져온다
          const rows = visible(texts[e.i]).replace(/[*_`#>]/g, '').split(/\n+/).map((s) => s.trim()).filter((s) => s && !/^p\.\s*\d/i.test(s));
          const at = rows.findIndex((s) => [...query.terms.keys()].some((t) => s.toLowerCase().includes(t)));
          const after = rows.slice(at + 1).filter((s) => /["“”「」]/.test(s) || RE_WHO.test(s));
          e.sentences = at < 0 ? [] : [rows[at], ...after.slice(0, 2)].map((s) => (s.length > 160 ? `${s.slice(0, 158)}…` : s));
          continue;
        }
        const picked = [];
        texts.slice(e.from, e.to + 1).forEach((t, k) => {
          const line = sentencesOf(t).map((s) => {
            let v = 0;
            for (const c of query.cues.values()) if (c.main && c.re.test(s)) v += 2.2;
            for (const t2 of query.terms.keys()) if (s.includes(t2)) v += 1;
            for (const ev of EVENTS) if (ev.re.test(s)) v += dense ? 0.5 : 2;
            return { s, v };
          });
          const base = line.map((x) => x.v);
          line.forEach(({ s, v }, j) => {
            // 사건 바로 옆의 대사는 단서가 없어도 그 사건의 내용이다
            const near = Math.max(...(dense ? [-3, -2, -1, 1, 2, 3] : [-1, 1]).map((g) => base[j + g] || 0));
            const quote = /["“”'‘’「」]/.test(s);
            if (!v && near >= 2 && quote) v = near * 0.7;
            // 짧은 감탄보다 무슨 일이었는지 드러나는 문장을 고른다
            if (v) picked.push({ s: s.length > 110 ? `${s.slice(0, 108)}…` : s, v: v + Math.min(1.5, s.length / 20) - Math.max(0, s.length - 90) / 90, at: k * 1000 + j });
          });
        });
        // 사건마다 한 문장은 남겨서 "다툼, 화해, 약속" 가운데 하나만 뽑히지 않게 한다
        const keep = new Set();
        for (const key of ['', ...e.events]) {
          const ev = EVENTS.find((x) => x.key === key);
          const best = picked.filter((p) => !keep.has(p) && (!ev || ev.re.test(p.s))).sort((a, b) => b.v - a.v)[0];
          if (best && keep.size < 5) keep.add(best);
        }
        for (const p of picked.sort((a, b) => b.v - a.v)) if (keep.size < (dense ? 8 : 5)) keep.add(p);
        const kept = [...keep].sort((a, b) => a.at - b.at);
        e.sentences = kept.map((p) => p.s);
        e.sentenceTurns = kept.map((p) => e.from + Math.floor(p.at / 1000) + 1); // 문장마다 몇 턴의 글인지
      }
      result.episodes = result.episodes.filter((e) => e.sentences.length);
    }

    if (docs.length) {
      const { score, mainHits } = scoreCorpus(query, docs.map((d) => d.text));
      docs.forEach((d, i) => {
        const events = EVENTS.filter((e) => e.re.test(d.text)).length;
        let v = mainHits[i] > 0 ? score[i] * (1 + Math.min(1.2, events * 0.35)) : 0;
        // 기억 글에 단서가 안 적혀 있어도, 그 기억이 정리한 대화에서 단서가 나왔으면 관련 기억으로 본다
        for (const e of result.episodes) {
          const width = (Number(d.end) || 0) - (Number(d.start) || 0);
          if (d.end && d.start && width <= 40 && d.start <= e.endTurn && d.end >= e.startTurn) v = Math.max(v, e.score * 0.6 + events * 0.3);
        }
        if (v > 0) result.docScores.set(d.id, Math.round(v * 100) / 100);
      });
      const max = Math.max(0, ...result.docScores.values());
      for (const [id, v] of result.docScores) if (v < max * 0.4) result.docScores.delete(id);
    }
    return result;
  }

  function formatEpisode(e) {
    const range = e.startTurn === e.endTurn ? `${e.startTurn}턴` : `${e.startTurn}~${e.endTurn}턴`;
    return `• [${range}] ${e.sentences.join(' / ')}${e.present.length ? ` (그 자리에 나온 인물: ${e.present.join(', ')})` : ''}`;
  }

  global.DearestRecall = { search, formatEpisode, cuesOf: (t) => cuesOf(t).map((c) => c.key), termsOf };
})(typeof window !== 'undefined' ? window : globalThis);
