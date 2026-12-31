/* 디어리스트 챗 — 크랙 작품 포맷(main·start·keyword·shortcut·event·media·가이드·추천답변) & 캐릭터 카드 통합 파서 */
(function (global) {
  'use strict';

  const clean = (value) =>
    String(value ?? '')
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n')
      .trim();

  const foldName = (value) =>
    String(value ?? '')
      .normalize('NFKC')
      .replace(/[（(\[【{][^)）\]】}]*[)）\]】}]?/g, ' ')
      .replace(/[\s_.,\-–—~〜·・:：]+/g, '')
      .toLowerCase();

  const tightName = (value) =>
    String(value ?? '')
      .normalize('NFKC')
      .replace(/\s+/g, ' ')
      .trim();

  const stripBold = (line) =>
    String(line ?? '')
      .replace(/\*\*([^*\n]+?)\*\*/g, '$1')
      .replace(/__([^_\n]+?)__/g, '$1');

  const splitRecommendations = (body) =>
    String(body ?? '')
      .split(/\n\s*\n+/)
      .map((v) => v.trim())
      .filter(Boolean)
      .slice(0, 3);

  // ==================== 1. 시작 설정 (start / 플레이가이드 / 추천답변) ====================
  const START_KINDS = [
    ['prologue', /^(.*?)[\s\-–—:：|/]*프\s*롤\s*로\s*그$/],
    ['situation', /^(.*?)[\s\-–—:：|/]*시\s*작\s*상\s*황$/],
    ['playGuide', /^(.*?)[\s\-–—:：|/]*플\s*레\s*이\s*가\s*이\s*드$/],
    ['recommendations', /^(.*?)[\s\-–—:：|/]*추\s*천\s*답\s*변$/],
  ];

  function classifyStartHeader(header) {
    const text = String(header ?? '').trim();
    for (const [key, pattern] of START_KINDS) {
      const parsed = text.match(pattern);
      if (parsed) return { key, name: tightName(parsed[1]) };
    }
    return null;
  }

  function collectStartSections(source) {
    const found = [];
    const bracketed = /^[ \t]*[*#>\-–—•]*[ \t]*[\[【]([^\]】\n]+)[\]】][ \t]*[*#]*[ \t]*$/gm;
    for (const match of source.matchAll(bracketed)) {
      const kind = classifyStartHeader(match[1]);
      if (kind) found.push({ index: match.index, fullLength: match[0].length, ...kind });
    }
    const bare = /^[ \t]*[*#>\-–—•]*[ \t]*([^\[\]【】\n]{1,36}?(?:프롤로그|시작\s*상황|플레이\s*가이드|추천\s*답변))[ \t]*[*#]*[ \t]*$/gm;
    for (const match of source.matchAll(bare)) {
      const kind = classifyStartHeader(match[1]);
      if (kind) found.push({ index: match.index, fullLength: match[0].length, ...kind });
    }
    found.sort((a, b) => a.index - b.index);
    const unique = found.filter((item, i) => i === 0 || item.index !== found[i - 1].index);
    return unique.map((item, i) => {
      const from = item.index + item.fullLength;
      const to = i + 1 < unique.length ? unique[i + 1].index : source.length;
      return { ...item, order: i, body: source.slice(from, to).replace(/^\n/, '').trim() };
    });
  }

  function emptyStartGroup(order) {
    return { names: [], prologue: '', situation: '', playGuide: '', recommendations: [], order };
  }

  function assignSection(group, section) {
    if (section.name) group.names.push(section.name);
    if (section.key === 'recommendations') {
      if (!group.recommendations.length) group.recommendations = splitRecommendations(section.body);
    } else if (!group[section.key]) {
      group[section.key] = section.body;
    }
  }

  function groupStartByOrder(sections) {
    const groups = [];
    let current = null;
    for (const section of sections) {
      const filled =
        section.key === 'recommendations'
          ? current?.recommendations.length > 0
          : !!current?.[section.key];
      if (!current || filled) {
        current = emptyStartGroup(groups.length);
        groups.push(current);
      }
      assignSection(current, section);
    }
    return groups;
  }

  function groupStartByName(sections) {
    const byKey = new Map();
    for (const section of sections) {
      if (!section.name) continue;
      const key = tightName(section.name);
      if (!byKey.has(key)) byKey.set(key, emptyStartGroup(section.order));
      assignSection(byKey.get(key), section);
    }
    const groups = [...byKey.values()];
    const merged = [];
    for (const group of groups) {
      const complete = group.prologue && group.situation;
      const fold = foldName(group.names[0] || '');
      const partner = complete
        ? null
        : merged.find(
            (item) =>
              !(item.prologue && item.situation) &&
              foldName(item.names[0] || '') === fold &&
              ((item.prologue && group.situation) || (item.situation && group.prologue))
          );
      if (!partner) {
        merged.push(group);
        continue;
      }
      partner.names.push(...group.names);
      for (const key of ['prologue', 'situation', 'playGuide']) {
        if (!partner[key] && group[key]) partner[key] = group[key];
      }
      if (!partner.recommendations.length) partner.recommendations = group.recommendations;
      partner.order = Math.min(partner.order, group.order);
    }
    return merged;
  }

  // 디어리스트 챗에서는 3개 제한을 강제로 자르지 않고 모든 시작설정을 살립니다!
  function finishStartGroups(groups) {
    return groups
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((group, index) => {
        const name =
          group.names
            .map(tightName)
            .filter(Boolean)
            .sort((a, b) => a.length - b.length)[0] || `설정 ${index + 1}`;
        return {
          name,
          prologue: group.prologue || '',
          situation: group.situation || '',
          playGuide: group.playGuide || '',
          recommendations: group.recommendations || [],
        };
      })
      .filter((item) => item.prologue || item.situation);
  }

  function parseStartDetailed(text) {
    const source = clean(text);
    const sections = collectStartSections(source);
    const notes = [];
    const byName = finishStartGroups(groupStartByName(sections));
    const byOrder = finishStartGroups(groupStartByOrder(sections));
    let items = byOrder.length > byName.length ? byOrder : byName;

    if (!items.length && source) {
      // 헤더가 없는 단일 프롤로그 텍스트인 경우 기본 시작설정 1개로 수용
      items = [{ name: '기본 시작', prologue: source, situation: '', playGuide: '', recommendations: [] }];
      notes.push('시작설정 헤더가 없어 전체 텍스트를 기본 프롤로그로 불러왔습니다.');
    }
    return { items, notes };
  }

  function splitByStartName(text) {
    const source = clean(text);
    const out = [];
    const header = /^[ \t]*##(?!#)[ \t]*(.+?)[ \t]*#*[ \t]*$/gm;
    const marks = [...source.matchAll(header)];
    marks.forEach((mark, i) => {
      const from = mark.index + mark[0].length;
      const to = i + 1 < marks.length ? marks[i + 1].index : source.length;
      out.push({
        name: tightName(mark[1].replace(/^[\[【]|[\]】]$/g, '')),
        body: source.slice(from, to).trim(),
      });
    });
    return out;
  }

  function parseGuideDetailed(text) {
    let items = splitByStartName(text)
      .map((item) => ({
        name: item.name.replace(/[\s\-–—:：|/]*플\s*레\s*이\s*가\s*이\s*드$/, '').trim() || item.name,
        body: item.body,
      }))
      .filter((item) => item.body);
    if (!items.length) {
      items = collectStartSections(clean(text))
        .filter((s) => s.key === 'playGuide' && s.body)
        .map((s) => ({ name: s.name, body: s.body }));
    }
    return { items };
  }

  function parseRecsDetailed(text) {
    let items = splitByStartName(text)
      .map((item) => {
        const parts = item.body
          .split(/^[ \t]*###[ \t]*(?:추천\s*답변\s*)?\d+[ \t.)]*$/m)
          .map((v) => v.trim());
        const list = parts.length > 1 ? parts.slice(1).filter(Boolean) : splitRecommendations(item.body);
        return {
          name: item.name.replace(/[\s\-–—:：|/]*추\s*천\s*답\s*변$/, '').trim() || item.name,
          items: list,
        };
      })
      .filter((item) => item.items.length);
    if (!items.length) {
      items = collectStartSections(clean(text))
        .filter((s) => s.key === 'recommendations' && s.body)
        .map((s) => ({ name: s.name, items: splitRecommendations(s.body) }));
    }
    return { items };
  }

  function alignExtras(names, list) {
    const aligned = names.map(() => null);
    const used = new Set();
    const unmatched = [];
    for (const item of list || []) {
      const key = foldName(item.name);
      const index = names.findIndex((name, i) => !used.has(i) && foldName(name) === key);
      if (index >= 0) {
        aligned[index] = item;
        used.add(index);
      } else {
        unmatched.push(item.name);
      }
    }
    if (!unmatched.length) return aligned;
    if ((list || []).length <= names.length) {
      return names.map((_, i) => list[i] || null);
    }
    return aligned;
  }

  // ==================== 2. 키워드북 · 미디어 번호 목록 파서 ====================
  const NUMBERED_HEADER = /^[ \t]*(?:[#>*\-–—•]+[ \t]*)?(?:[\[(【<][ \t]*)?(\d{1,3})[ \t]*(?:[\])】>][ \t]*)?(?:[.)．。:：、,][ \t]*|[ \t]+)(\S[^\n]*?)[ \t]*$/;
  const KEYWORD_LINE = /^[ \t]*[-*·•]?[ \t]*(?:키\s*워\s*드|keywords?|태그|tags?)[ \t]*[:：][ \t]*(.*)$/i;

  function splitNumbered(lines, mode) {
    const items = [];
    let current = null;
    let next = null;
    let last = null;
    for (const line of lines) {
      const match = line.match(NUMBERED_HEADER);
      const candidate = match ? { num: parseInt(match[1], 10), title: match[2].trim() } : null;
      let accept = !!candidate;
      if (candidate && mode === 'sequence' && next !== null) accept = candidate.num === next;
      if (candidate && mode === 'ascending' && last !== null) accept = candidate.num > last;
      if (accept) {
        last = candidate.num;
        if (current) items.push(current);
        current = { title: candidate.title, number: candidate.num, lines: [] };
        next = candidate.num + 1;
      } else if (current) {
        current.lines.push(line);
      }
    }
    if (current) items.push(current);
    return items;
  }

  function splitUnnumbered(lines, withKeywords) {
    const items = [];
    let buffer = [];
    const flush = () => {
      const body = buffer.filter((l) => l.trim().length);
      if (body.length) {
        const titleIndex = buffer.findIndex((l) => l.trim().length);
        items.push({
          title: buffer[titleIndex].trim(),
          number: null,
          lines: buffer.slice(titleIndex + 1),
        });
      }
      buffer = [];
    };
    if (withKeywords && lines.some((l) => KEYWORD_LINE.test(l))) {
      for (const line of lines) {
        buffer.push(line);
        if (KEYWORD_LINE.test(line)) flush();
      }
      flush();
      return items;
    }
    for (const line of lines) {
      if (!line.trim()) flush();
      else buffer.push(line);
    }
    flush();
    return items;
  }

  function parseNumbered(text, withKeywords = false) {
    const lines = clean(text).split('\n').map(stripBold);
    let raw = splitNumbered(lines, 'sequence');
    const asc = splitNumbered(lines, 'ascending');
    const loose = splitNumbered(lines, 'any');
    if (asc.length > raw.length) raw = asc;
    if (raw.length < 2 && loose.length > raw.length) raw = loose;
    if (!raw.length) raw = splitUnnumbered(lines, withKeywords);

    return raw.map((item) => {
      const bodyLines = [...item.lines];
      let keywords = [];
      if (withKeywords) {
        const index = bodyLines.findIndex((l) => KEYWORD_LINE.test(l));
        if (index >= 0) {
          const matched = bodyLines[index].match(KEYWORD_LINE);
          keywords = String(matched?.[1] ?? '')
            .split(/[\s,、·]+/)
            .map((v) => v.trim().replace(/^[#＃]+/, ''))
            .filter(Boolean);
          bodyLines.splice(index, 1);
        }
      }
      return {
        title: item.title,
        body: bodyLines.join('\n').trim(),
        keywords,
        enabled: true,
      };
    });
  }

  // ==================== 3. 단축어 (shortcut) & 이벤트 (event) ====================
  const SHORTCUT_SEPARATOR = /^[ \t]*[*＊]{4,}[ \t]*$/m;
  const SHORTCUT_SEPARATOR_SPLIT = /^[ \t]*[*＊]{4,}[ \t]*$/gm;

  function parseShortcuts(text) {
    const source = clean(text);
    if (!source) return [];
    const blocks = SHORTCUT_SEPARATOR.test(source)
      ? source.split(SHORTCUT_SEPARATOR_SPLIT)
      : source.split(/\n\s*\n+/);

    return blocks
      .map((b) => b.trim())
      .filter(Boolean)
      .map((block) => {
        const lines = block.split('\n');
        while (lines.length && !lines[0].trim()) lines.shift();
        const name = stripBold((lines.shift() || '').trim())
          .replace(/^(?:이름|단축어\s*명?|name)[ \t]*[:：][ \t]*/i, '')
          .replace(/^\d{1,2}[.)][ \t]*/, '')
          .replace(/^[\s*#>\-–—•/／]+/, '')
          .replace(/[\s*#]+$/, '')
          .trim();
        const description = stripBold((lines.shift() || '').trim())
          .replace(/^[-*•]?[ \t]*(?:설명|description)[ \t]*[:：][ \t]*/i, '')
          .trim();
        if (lines.length) {
          lines[0] = lines[0].replace(
            /^[ \t]*[-*•]?[ \t]*(?:\*\*)?(?:프롬프트|본문|prompt)(?:\*\*)?[ \t]*[:：][ \t]*/i,
            ''
          );
        }
        const body = lines.join('\n').trim();
        return { name, description, body };
      })
      .filter((it) => it.name && it.body);
  }

  const EVENT_FIELD_LINE = /^[ \t]*[-*·•]?[ \t]*(?:\*\*)?(이벤트\s*이름|이름|가려진\s*이벤트|이벤트\s*재진입(?:\s*가능)?|재진입(?:\s*가능)?|이벤트\s*연결|선행\s*이벤트|발생\s*조건|힌트|연출|미디어\s*설명(?:\s*프롬프트)?|이벤트\s*프롬프트)(?:\*\*)?[ \t]*[:：][ \t]*(.*)$/i;

  function classifyEventFieldKey(rawKey) {
    const k = String(rawKey ?? '').replace(/\s+/g, '');
    if (/^(?:이벤트)?이름$/i.test(k)) return 'name';
    if (/^가려진이벤트$/i.test(k)) return 'hidden';
    if (/^(?:이벤트)?재진입(?:가능)?$/i.test(k)) return 'reenter';
    if (/^(?:이벤트연결|선행이벤트)$/i.test(k)) return 'parent';
    if (/^발생조건$/i.test(k)) return 'condition';
    if (/^힌트$/i.test(k)) return 'hint';
    if (/^연출$/i.test(k)) return 'scene';
    if (/^미디어설명(?:프롬프트)?$/i.test(k)) return 'mediaPrompt';
    if (/^이벤트프롬프트$/i.test(k)) return 'prompt';
    return null;
  }

  function parseEvents(text) {
    const source = clean(text);
    if (!source) return [];
    let blocks = [];
    if (SHORTCUT_SEPARATOR.test(source)) {
      blocks = source.split(SHORTCUT_SEPARATOR_SPLIT).map((b) => b.trim()).filter(Boolean);
    } else {
      const lines = source.split('\n');
      const starts = [];
      for (let i = 0; i < lines.length; i++) {
        const line = stripBold(lines[i]).trim();
        if (!line || EVENT_FIELD_LINE.test(line)) continue;
        if (/^(?:[#>*\-–—•]+\s*)?(?:\[?\d{1,3}\]?[.):：]\s+|\d{1,3}\s+)\S/.test(line)) {
          if (lines.slice(i + 1, i + 8).some((ln) => EVENT_FIELD_LINE.test(stripBold(ln)))) starts.push(i);
        }
      }
      blocks = starts.length
        ? starts.map((from, idx) => lines.slice(from, idx + 1 < starts.length ? starts[idx + 1] : lines.length).join('\n').trim())
        : [source];
    }

    const items = [];
    for (const block of blocks) {
      const lines = block.split('\n');
      while (lines.length && !lines[0].trim()) lines.shift();
      if (!lines.length) continue;
      const fields = {
        name: '',
        hidden: false,
        reenter: false,
        parents: [],
        condition: '',
        hint: '',
        scene: '',
        mediaPrompt: '',
        prompt: '',
      };
      let startIdx = 0;
      if (!stripBold(lines[0]).match(EVENT_FIELD_LINE)) {
        fields.name = tightName(
          stripBold(lines[0])
            .replace(/^[ \t#*>\-–—•]+/, '')
            .replace(/^(?:\[?\d{1,3}\]?[.):：][ \t]*|\d{1,3}[ \t]+)/, '')
            .replace(/[ \t#*]+$/, '')
        );
        startIdx = 1;
      }
      let activeKey = null;
      let buf = [];
      const flush = () => {
        if (!activeKey) return;
        const val = buf.join('\n').trim();
        if (activeKey === 'name') fields.name = tightName(val.replace(/^\d{1,3}[.)]\s*/, ''));
        else if (activeKey === 'hidden') fields.hidden = /^(?:on|true|yes|y|1|예|켜짐|켬|사용|활성|o)$/i.test(val);
        else if (activeKey === 'reenter') fields.reenter = /^(?:on|true|yes|y|1|예|켜짐|켬|사용|활성|o)$/i.test(val);
        else if (activeKey === 'parent') {
          const ps = val
            .split(/[\n,、|]+/)
            .map((p) => tightName(p.replace(/^\d{1,3}[.)]\s*/, '')))
            .filter((p) => p && !/^(?:없음|연결\s*안\s*함|미연결|루트|none|null|-|x)$/i.test(p));
          fields.parents.push(...ps);
        } else {
          fields[activeKey] = val;
        }
        activeKey = null;
        buf = [];
      };
      for (let i = startIdx; i < lines.length; i++) {
        const m = stripBold(lines[i]).match(EVENT_FIELD_LINE);
        const key = m ? classifyEventFieldKey(m[1]) : null;
        if (key) {
          flush();
          activeKey = key;
          if (m[2]?.trim()) buf.push(m[2]);
        } else if (activeKey) {
          buf.push(lines[i]);
        }
      }
      flush();
      if (fields.name || fields.prompt) items.push(fields);
    }
    return items;
  }

  // ==================== 4. 통합 붙여넣기 분리기 & 파일명 분류 ====================
  const FENCE = /^[ \t]*(?:```|~~~)/;
  const KIND_ALIASES = [
    ['main', /^(?:메인|스토리\s*설정|세계관)$/],
    ['start', /^(?:시작\s*설정|시작\s*상황|프롤로그)$/],
    ['event', /^(?:이벤트(?:\s*설정)?)$/],
    ['media', /^(?:미디어)$/],
    ['keyword', /^(?:키워드\s*북|키워드)$/],
    ['shortcut', /^(?:단축어)$/],
  ];

  function markerKind(line) {
    const raw = String(line ?? '').normalize('NFKC').trim();
    if (!raw || raw.length > 84 || FENCE.test(raw) || /^[*＊\s]+$/.test(raw)) return null;
    const decorated = /={3,}|-{3,}|^#{1,6}\s|\.txt\b|파일\s*명?\s*[:：]|\*\*|`|[\[【]|📄|📁|→/i.test(raw);
    const inParen = raw.match(/[（(]\s*(?:[^()（）\s]*[_\-])?(main|start|event|media|keyword|shortcut)(?:\.txt)?\s*[)）]/i);
    if (inParen && raw.replace(inParen[0], '').replace(/[=#*`\[\]【】\-\s:：]/g, '').length <= 14) {
      return inParen[1].toLowerCase();
    }
    const core = raw
      .replace(/[（(][^)）]*[)）]/g, ' ')
      .replace(/\.txt\b/gi, ' ')
      .replace(/(?:파일\s*명?|file\s*name|file)\s*[:：]?/gi, ' ')
      .replace(/[=#*`\[\]【】<>:：|~\-–—→•·📄📁\s]+/gu, ' ')
      .trim()
      .toLowerCase();
    const m = core.match(/^(?:(\S{1,30})[_ ])?(main|start|event|media|keyword|shortcut)(?:\s+[가-힣 ]{1,12})?$/);
    if (m && !/^\d+$/.test(m[1] || '') && ((!m[1] && core === m[2]) || decorated)) {
      return m[2];
    }
    if (/={3,}/.test(raw)) {
      for (const [kind, pattern] of KIND_ALIASES) if (pattern.test(core)) return kind;
    }
    return null;
  }

  function splitCombined(text) {
    const lines = clean(text).split('\n');
    const marks = [];
    lines.forEach((line, idx) => {
      const kind = markerKind(line);
      if (kind) marks.push({ kind, index: idx });
    });
    const sections = {};
    marks.forEach((mark, i) => {
      const end = i + 1 < marks.length ? marks[i + 1].index : lines.length;
      const body = lines.slice(mark.index + 1, end).join('\n').trim();
      if (!body) return;
      sections[mark.kind] = sections[mark.kind] ? `${sections[mark.kind]}\n\n${body}` : body;
    });
    return { sections, marked: marks.length > 0 };
  }

  // 파일 이름으로 크랙 파일 종류 및 작품명·등급 자동 추론
  function classifyFilename(filename) {
    const base = String(filename || '').split(/[\\/]/).pop();
    const stem = base.replace(/\.[^.]+$/, '').normalize('NFKC');
    if (/(?:한글대역|읽기용|설계기록|변경이력|대조표|패치노트)/i.test(stem)) return { kind: 'ignore' };

    let rating = null;
    if (/^US[\s_\-]|[\s_\-(]US$/i.test(stem) || /언세이프티/.test(stem)) rating = 'US';
    else if (/^S[\s_\-]|[\s_\-(]S$/i.test(stem) || /세이프티/.test(stem)) rating = 'S';

    let kind = null;
    if (/(?:^|[_\-\s])main$/i.test(stem) || /스토리\s*설정/.test(stem)) kind = 'main';
    else if (/(?:^|[_\-\s])start$/i.test(stem) || /시작\s*설정/.test(stem)) kind = 'start';
    else if (/(?:^|[_\-\s])keyword(?:s|book)?$/i.test(stem) || /키워드북?/.test(stem)) kind = 'keyword';
    else if (/(?:^|[_\-\s])shortcut(?:s)?$/i.test(stem) || /단축어/.test(stem)) kind = 'shortcut';
    else if (/(?:^|[_\-\s])event(?:s)?$/i.test(stem) || /이벤트/.test(stem)) kind = 'event';
    else if (/(?:^|[_\-\s])media$/i.test(stem) || /미디어/.test(stem)) kind = 'media';
    else if (/플레이\s*가이드|playguide/i.test(stem)) kind = 'guide';
    else if (/추천\s*답변|recs/i.test(stem)) kind = 'recs';
    else if (/댓글\s*세트/.test(stem)) kind = 'comments';

    let storyTitle = stem
      .replace(/^(?:US|S)[\s_\-]+/i, '')
      .replace(/[\s_\-]+(?:main|start|keyword(?:s|book)?|shortcut(?:s)?|event(?:s)?|media|플레이\s*가이드|추천\s*답변|댓글\s*세트)$/i, '')
      .trim();

    return { kind, rating, storyTitle };
  }

  // 이미지 파일명을 크랙 상황 미디어 키로 변환 (예: "미하일_실내 고뇌.png" -> "미하일::실내 고뇌")
  function imageFilenameToMediaKey(filename) {
    const base = String(filename || '').split(/[\\/]/).pop();
    const stem = base.replace(/\.(?:png|jpe?g|webp|gif|avif)$/i, '').normalize('NFKC').trim();
    if (!stem) return '';
    if (stem.includes('::')) return stem;
    const idx = stem.indexOf('_');
    if (idx > 0) {
      return `${stem.slice(0, idx).trim()}::${stem.slice(idx + 1).trim()}`;
    }
    return stem;
  }

  // ==================== 5. PNG / JSON 캐릭터 카드 (SillyTavern / Risu / V2 / V3) 파서 ====================
  function decodeBase64Utf8(b64) {
    const bin = atob(b64.replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  async function extractPngCardJson(file) {
    const buf = await file.arrayBuffer();
    const u8 = new Uint8Array(buf);
    const dv = new DataView(buf);
    if (u8.length < 8 || dv.getUint32(0) !== 0x89504e47) return null;
    const decLatin = new TextDecoder('latin1');
    let pos = 8;
    let charaJson = null;
    while (pos + 8 <= u8.length) {
      const len = dv.getUint32(pos);
      const type = decLatin.decode(u8.subarray(pos + 4, pos + 8));
      const data = u8.subarray(pos + 8, pos + 8 + len);
      if (type === 'tEXt') {
        const zero = data.indexOf(0);
        if (zero > 0) {
          const kw = decLatin.decode(data.subarray(0, zero)).toLowerCase();
          if (kw === 'chara' || kw === 'ccv3') {
            const b64 = decLatin.decode(data.subarray(zero + 1));
            try {
              const parsed = JSON.parse(decodeBase64Utf8(b64));
              if (kw === 'ccv3' || !charaJson) charaJson = parsed;
            } catch (_) {}
          }
        }
      }
      if (type === 'IEND') break;
      pos += 12 + len;
    }
    return charaJson;
  }

  function convertCharacterCardToStory(cardJson, coverDataUrl = '') {
    const d = cardJson?.data && typeof cardJson.data === 'object' ? cardJson.data : cardJson;
    if (!d || (!d.name && !d.description && !d.first_mes)) return null;

    const name = String(d.name || '새 캐릭터').trim();
    const mainParts = [];
    if (d.system_prompt) mainParts.push(String(d.system_prompt).trim());
    if (d.description) mainParts.push(`[캐릭터 · 세계관 설정]\n${String(d.description).trim()}`);
    if (d.personality) mainParts.push(`[성격]\n${String(d.personality).trim()}`);
    if (d.mes_example) mainParts.push(`[대사 예시]\n${String(d.mes_example).trim()}`);

    const greetings = [d.first_mes, ...(Array.isArray(d.alternate_greetings) ? d.alternate_greetings : [])]
      .map((g) => String(g || '').trim())
      .filter(Boolean);

    const startingSets = (greetings.length ? greetings : [`*${name}와(과) 마주했다.*`]).map((g, idx) => ({
      name: idx === 0 ? '기본 시작' : `시작 ${idx + 1}`,
      prologue: g,
      situation: idx === 0 && d.scenario ? String(d.scenario).trim() : '',
      playGuide: d.creator_notes ? String(d.creator_notes).trim().slice(0, 1000) : '',
      recommendations: [],
    }));

    const bookEntries = d.character_book?.entries;
    const keywordBook = [];
    if (Array.isArray(bookEntries)) {
      for (const ent of bookEntries) {
        if (ent.enabled === false) continue;
        const kws = Array.isArray(ent.keys) ? ent.keys.filter(Boolean) : [];
        if (ent.content) {
          keywordBook.push({
            title: ent.comment || ent.name || kws[0] || `로어 ${keywordBook.length + 1}`,
            keywords: kws,
            body: String(ent.content).trim(),
            enabled: true,
          });
        }
      }
    }

    return {
      title: name,
      summary: String(d.creator_notes || d.personality || '').split('\n')[0].slice(0, 120),
      description: String(d.creator_notes || '').trim(),
      rating: 'US',
      tags: Array.isArray(d.tags) ? d.tags.slice(0, 10) : [],
      coverUrl: coverDataUrl || '',
      mainPrompt: mainParts.join('\n\n'),
      postHistoryPrompt: String(d.post_history_instructions || '').trim(),
      startingSets,
      keywordBook,
      shortcuts: [],
      events: [],
      mediaMap: {},
      imageBaseUrl: '',
    };
  }

  global.DearestTxtParser = {
    clean,
    foldName,
    tightName,
    parseStartDetailed,
    parseGuideDetailed,
    parseRecsDetailed,
    alignExtras,
    parseNumbered,
    parseShortcuts,
    parseEvents,
    splitCombined,
    classifyFilename,
    imageFilenameToMediaKey,
    extractPngCardJson,
    convertCharacterCardToStory,
  };
})(window);
