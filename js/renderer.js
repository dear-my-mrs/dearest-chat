/* 디어리스트 챗 — 범용 크랙 마크다운 + 다중 창작자 양식(이름 | 대사, — **이름**, **이름**:, 표, 상태창, 상황 이미지) 렌더러 */
(function (global) {
  'use strict';

  // 구글 드라이브 이미지(lh3.googleusercontent.com/d/<ID>) 로딩 일시 실패 시 drive.google.com 썸네일/뷰어로 자동 우회!
  if (typeof global.addEventListener === 'function' && !global.__dearestDriveImgFallbackBound) {
    global.__dearestDriveImgFallbackBound = true;
    global.addEventListener(
      'error',
      (ev) => {
        const img = ev?.target;
        if (!img || img.tagName !== 'IMG') return;
        const src = String(img.getAttribute('src') || '');
        const mUc = src.match(/drive\.google\.com\/uc\?export=view&id=([a-zA-Z0-9_-]{15,})/);
        if (mUc && !img.dataset.gdRetry) {
          img.dataset.gdRetry = 'uc1';
          img.src = `https://lh3.googleusercontent.com/d/${mUc[1]}`;
          return;
        }
        const mLh3 = src.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,})/);
        if (mLh3 && !img.dataset.gdRetry) {
          img.dataset.gdRetry = '1';
          img.src = `https://drive.google.com/thumbnail?id=${mLh3[1]}&sz=w1600`;
          return;
        }
        const mThumb = src.match(/drive\.google\.com\/thumbnail\?id=([a-zA-Z0-9_-]{15,})/);
        if (mThumb && img.dataset.gdRetry === '1') {
          img.dataset.gdRetry = '2';
          img.src = `https://drive.google.com/uc?export=view&id=${mThumb[1]}`;
          return;
        }
        if (img.classList?.contains('cover-media-el')) {
          if (img.dataset.fallbackCover && img.dataset.gdRetry !== 'fb') {
            img.dataset.gdRetry = 'fb';
            img.src = img.dataset.fallbackCover;
            return;
          }
          img.style.display = 'none';
        }
      },
      true
    );
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  // ==================== 1. 숨김 상태 주석 · 확장 주입 블록 분리 ====================
  const OPEN = '(?:<|&lt;)';
  const CLOSE = '(?:>|&gt;)';
  const FAMILIES = 'RP_CONTEXT_MANAGER|WISH_SESSION_SETUP|RP_CTX';
  const RE_HIDDEN_FAMILY = new RegExp(
    `(?:(^|\\n)[\\\\?])?${OPEN}!--\\s*(${FAMILIES})(?:_START)?\\b(?:(?!${OPEN}!--\\s*\\2(?:_START)?\\b)[\\s\\S])*?\\2_END\\s*--${CLOSE}`,
    'gi'
  );
  const RE_TAG_BLOCK = (name) =>
    new RegExp(`${OPEN}${name}\\b(?:(?!${OPEN}${name}\\b)[\\s\\S])*?${OPEN}\\/${name}\\s*${CLOSE}`, 'gi');
  const RE_CB_NOTE = /\[CB-NOTE\][\s\S]*?\[\/CB-NOTE\]/gi;
  const RE_MD_REF_COMMENT = /^[ \t]*\[(?:\/\/|comment)\]:[ \t]*#[ \t]*(?:\(([^\n]*)\)|"([^\n]*)"|'([^\n']*)')[ \t]*(?:\n|$)/gim;
  const RE_HTML_COMMENT = /<!--([\s\S]*?)-->/g;

  function splitVisibleAndComments(rawText) {
    let text = String(rawText ?? '').replace(/\r\n?/g, '\n').replace(/\uFEFF/g, '');
    const comments = [];

    text = text
      .replace(RE_HIDDEN_FAMILY, (_, nl) => nl || '')
      .replace(RE_TAG_BLOCK('rp_context_manager'), '')
      .replace(RE_TAG_BLOCK('ooc_lore_context'), '')
      .replace(RE_CB_NOTE, '');

    text = text.replace(RE_MD_REF_COMMENT, (full, p1, p2, p3) => {
      const val = (p1 ?? p2 ?? p3 ?? '').trim();
      if (val) comments.push(val);
      return '';
    });

    text = text.replace(RE_HTML_COMMENT, (full, inner) => {
      const val = String(inner || '').trim();
      if (val) comments.push(val);
      return '';
    });

    return {
      visible: text
        .replace(/^\s*\[Roleplay Response\]\s*/i, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim(),
      comments,
    };
  }

  // ==================== 2. 매크로({user}, {{user}}) 및 상황 이미지({{img::...}}) 해석 ====================
  function applyMacros(text, ctx = {}) {
    const userName = ctx.userName || '유저';
    const charName = ctx.charName || '캐릭터';
    return String(text ?? '')
      .replace(/\{\{\s*user\s*\}\}|\{\s*user\s*\}/gi, userName)
      .replace(/\{\{\s*char\s*\}\}|\{\s*char\s*\}/gi, charName);
  }

  function normImgKey(k) {
    return String(k ?? '')
      .normalize('NFKC')
      .replace(/^(?:img|image|이미지|상황)[\s:：]+/i, '')
      .replace(/[:：_]+/g, '::')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function resolveStoryMediaUrl(rawTagKey, story = null) {
    const cleanKey = String(rawTagKey ?? '')
      .replace(/^(?:img|image|이미지)\s*(?:::|:)\s*/i, '')
      .trim();
    if (!cleanKey) return null;

    const mediaMap = story?.mediaMap || {};
    const aliasMap = story?.mediaAliases || {};
    if (mediaMap[cleanKey]) return { url: mediaMap[cleanKey], label: cleanKey.replace(/::/g, ' / ') };
    if (aliasMap[cleanKey]) return { url: aliasMap[cleanKey], label: cleanKey.replace(/::/g, ' / ') };

    const targetNorm = normImgKey(cleanKey);
    const targetTight = targetNorm.replace(/\s+/g, '');

    for (const srcMap of [mediaMap, aliasMap]) {
      for (const [k, url] of Object.entries(srcMap)) {
        if (!url) continue;
        const kn = normImgKey(k);
        if (kn === targetNorm || kn.replace(/\s+/g, '') === targetTight) {
          return { url: mediaMap[k] || aliasMap[k], label: cleanKey.replace(/::/g, ' / ') };
        }
      }
    }

    // 베이스 이미지 폴더 URL이 지정되어 있으면 "인물_상황.png" 주소 자동 생성
    const baseUrl = String(story?.imageBaseUrl || '').trim();
    if (baseUrl) {
      const slashBase = baseUrl.replace(/\/+$/, '');
      const fileStem = cleanKey.replace(/::/g, '_');
      const ext = story?.imageDefaultExt || 'png';
      const encoded = fileStem.split('/').map(encodeURIComponent).join('/');
      return {
        url: `${slashBase}/${encoded}.${ext}`,
        label: cleanKey.replace(/::/g, ' / '),
      };
    }

    return { url: '', label: cleanKey.replace(/::/g, ' / ') };
  }

  // 대사 범위 찾기. 따옴표 모양이 섞이거나 대사가 줄을 넘겨도 짝을 맞추고, 서술문은 건드리지 않는다.
  function findDialogueRanges(text) {
    const ranges = [];
    const isQuote = (c) => c === '"' || c === '“' || c === '”' || c === '＂';
    for (let i = 0; i < text.length; i++) {
      if (!isQuote(text[i])) continue;
      // 6" 같은 단위 기호는 대사의 시작이 아니다
      if (text[i] === '"' && /\d/.test(text[i - 1] || '')) continue;
      const lineEnd = text.indexOf('\n', i) < 0 ? text.length : text.indexOf('\n', i);
      let end = -1;
      for (let j = i + 1; j < text.length; j++) {
        if (!isQuote(text[j])) continue;
        if (j < lineEnd) {
          end = j;
          break;
        }
        // 다음 줄에서는 앞 글자에 붙은 따옴표만 닫는 것으로 본다. 아니면 새 대사의 시작이다.
        if (/\S/.test(text[j - 1]) && text[j] !== '“') end = j;
        break;
      }
      if (end < 0) {
        // 닫는 따옴표가 아직 오지 않은 줄 (생성 중이거나 빠뜨린 경우)
        if (!text.slice(text.lastIndexOf('\n', i - 1) + 1, i).trim() && lineEnd > i + 1) ranges.push([i, lineEnd]);
        i = lineEnd;
        continue;
      }
      if (text.slice(i + 1, end).trim()) ranges.push([i, end + 1]);
      i = end;
    }
    return ranges;
  }

  function markDialogue(html) {
    const parts = html.replace(/&quot;/g, '"').split(/(<[^>]*>|\u0000TK\d+\u0000)/);
    const isTag = (k) => k % 2 === 1;
    const ranges = findDialogueRanges(parts.filter((_, k) => !isTag(k)).join(''));
    if (!ranges.length) return html;
    const open = '<span class="dlg-quote">';
    let out = '';
    let pos = 0;
    let r = 0;
    let buf = null; // 대사 안쪽 조각들
    const flush = () => {
      // 굵게 같은 태그가 대사 안에서 열고 닫히면 통째로, 경계에 걸치면 글자 조각별로 감싼다
      let depth = 0;
      const balanced = buf.every((b) => {
        if (b.tag && b.s[0] === '<') depth += b.s[1] === '/' ? -1 : 1;
        return depth >= 0;
      }) && depth === 0;
      out += balanced
        ? `${open}${buf.map((b) => b.s).join('')}</span>`
        : buf.map((b) => (b.tag || !b.s ? b.s : `${open}${b.s}</span>`)).join('');
      buf = null;
    };
    parts.forEach((part, k) => {
      if (isTag(k)) {
        if (buf) buf.push({ tag: true, s: part });
        else out += part;
        return;
      }
      let at = 0;
      while (at < part.length || (buf && pos === ranges[r]?.[1])) {
        const cur = ranges[r];
        if (!cur) {
          out += part.slice(at);
          pos += part.length - at;
          at = part.length;
          break;
        }
        const stop = buf ? cur[1] : cur[0];
        const n = Math.min(part.length - at, stop - pos);
        const s = part.slice(at, at + n);
        if (buf) buf.push({ s });
        else out += s;
        at += n;
        pos += n;
        if (pos === stop) {
          if (buf) {
            flush();
            r++;
          } else buf = [];
        }
      }
    });
    if (buf) flush();
    return out;
  }

  // ==================== 3. 인라인 마크다운 포매터 ====================
  function renderInline(raw, opts = {}) {
    const {
      highlightDialogue = true,
      mode = 'auto',
      story = null,
    } = opts;

    // 1) 인라인 코드(`...`) 및 마크다운 이미지/링크 보호 토큰화
    const tokens = [];
    const stash = (html) => {
      const id = `\u0000TK${tokens.length}\u0000`;
      tokens.push(html);
      return id;
    };

    let work = String(raw ?? '');

    // 인라인 코드 `code`
    work = work.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code>${escHtml(code)}</code>`));

    // 크랙 상황 이미지 태그 {{img::인물::상황}} 또는 {{img:이름}} — 캡션 없이 원본 비율 100% 폭 렌더링
    work = work.replace(/\{\{\s*(?:img|image|이미지)\s*(?:::|:)\s*([^}\n]+?)\s*\}\}/gi, (_, key) => {
      const hit = resolveStoryMediaUrl(key, story);
      if (hit && hit.url) {
        return stash(
          `<figure class="cm-illust"><img src="${escHtml(hit.url)}" alt="" loading="lazy" data-zoom="1"></figure>`
        );
      }
      return stash(`<span class="cm-img-missing">[이미지: ${escHtml(hit?.label || key)}]</span>`);
    });

    // 마크다운 이미지 ![alt](url) — 캡션 없이 원본 비율 100% 폭 렌더링
    work = work.replace(/!\[([^\]]*)\]\(\s*((?:https?:\/\/|data:image\/|\.?\/?)[^\s)]+)(?:\s+"[^"]*")?\s*\)/gi, (_, alt, url) =>
      stash(`<figure class="cm-illust"><img src="${escHtml(url)}" alt="${escHtml(alt)}" loading="lazy" data-zoom="1"></figure>`)
    );

    // 크랙 ![분류::상황] 단독 표기(괄호 URL 없이 출력된 경우)도 mediaMap에서 즉시 해석!
    work = work.replace(/!\[([^\][\n]+::[^\][\n]+)\](?!\s*\()/g, (_, key) => {
      const hit = resolveStoryMediaUrl(key, story);
      if (hit && hit.url) {
        return stash(
          `<figure class="cm-illust"><img src="${escHtml(hit.url)}" alt="" loading="lazy" data-zoom="1"></figure>`
        );
      }
      return stash(`<span class="cm-img-missing">[이미지: ${escHtml(hit?.label || key)}]</span>`);
    });

    // 마크다운 링크 [label](url)
    work = work.replace(/\[([^\]]+)\]\(\s*(https?:\/\/[^\s)]+)\s*\)/gi, (_, label, url) =>
      stash(`<a href="${escHtml(url)}" target="_blank" rel="noopener noreferrer" class="link">${escHtml(label)}</a>`)
    );

    // 2) 나머지 일반 텍스트 HTML 이스케이프
    let safe = escHtml(work);

    // 굵은 기울임 ***text***
    safe = safe.replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em class="nar">$1</em></strong>');
    // 굵게 **text**
    safe = safe.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
    // 취소선 ~~text~~
    safe = safe.replace(/~~([^~\n]+?)~~/g, '<del>$1</del>');
    // 형광펜 ==text==
    safe = safe.replace(/==([^=\n]+?)==/g, '<mark class="hl-mark">$1</mark>');
    // 기울임(지문) *text* — 문단 내 줄바꿈 포함 허용 + 스트리밍 중 닫히는 * 도착 전에도 생 * 노출 방지
    safe = safe.replace(/(^|[^*])\*([^*]+?)\*(?!\*)/g, '$1<em class="nar">$2</em>');
    if (/^\*[^*]+$/.test(safe.trim())) {
      safe = safe.replace(/^\s*\*/, '<em class="nar">') + '</em>';
    }

    // 대사 형광펜 강조 ("...", “...”, 혼합 따옴표 포함)
    if (highlightDialogue && mode !== 'pure') {
      safe = markDialogue(safe);
    }

    safe = safe.replace(/\n/g, '<br>');

    // 토큰 복원
    return safe.replace(/\u0000TK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] || '');
  }

  // ==================== 4. 블록 단위 범용 크랙 마크다운 파서 ====================
  const RE_FENCE_OPEN = /^[ \t]*(`{3,}|~{3,})([^\n]*)$/;
  const RE_HR = /^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/;
  const RE_HEADING = /^[ \t]*(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/;
  const RE_TABLE_SEP = /^[ \t]*\|?(?:[ \t]*:?-+:?[ \t]*\|)+[ \t]*:?-+:?[ \t]*\|?[ \t]*$/;
  const RE_UL_ITEM = /^[ \t]*[-*+•][ \t]+(.+)$/;
  const RE_OL_ITEM = /^[ \t]*(\d{1,3})[.)][ \t]+(.+)$/;

  const RE_RAW_IMG_URL = /^[ \t]*(https?:\/\/\S+\.(?:png|jpe?g|webp|gif|avif)(?:\?\S*)?)[ \t]*$/i;

  function splitTableRow(line) {
    let t = line.trim();
    if (t.startsWith('|')) t = t.slice(1);
    if (t.endsWith('|')) t = t.slice(0, -1);
    return t.split('|').map((c) => c.trim());
  }

  // 실제 화면에 표시되는 순수 본문 글자 수 (숨김 주석 · 이미지 태그 · 긴 이미지 URL 제외)
  function countVisibleProseChars(rawContent, opts = {}) {
    const withMacros = opts.applyMacro ? applyMacros(rawContent, opts.ctx || {}) : String(rawContent ?? '');
    const { visible } = splitVisibleAndComments(withMacros);
    if (!visible) return 0;
    const proseOnly = visible
      .replace(/\{\{\s*(?:img|image|이미지)\s*(?:::|:)[^}\n]+?\}\}/gi, '')
      .replace(/!\[[^\]]*\]\(\s*(?:https?:\/\/|data:image\/|\.?\/?)[^\s)]+(?:\s+"[^"]*")?\s*\)/gi, '')
      .replace(/!\[[^\][\n]+::[^\][\n]+\](?!\s*\()/g, '')
      .replace(/^[ \t]*https?:\/\/\S+\.(?:png|jpe?g|webp|gif|avif)(?:\?\S*)?[ \t]*$/gim, '')
      .replace(/\r/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return proseOnly.length;
  }

  function renderMarkdown(rawContent, opts = {}) {
    const withMacros = opts.applyMacro ? applyMacros(rawContent, opts.ctx || {}) : String(rawContent ?? '');
    const { visible, comments } = splitVisibleAndComments(withMacros);
    if (!visible) return { html: '', comments, charCount: 0 };

    const lines = visible.split('\n');
    const htmlParts = [];
    let i = 0;

    // 크랙 순정 마크다운(.wrtn-markdown)과 1:1 동일하게 3줄 HUD(p. N / 날짜 / 장소)나 대사 줄을
    // 임의의 박스(.cm-hud-bar)나 1줄로 합치지 않고 원본 줄바꿈·문단 그대로 출력한다.
    let paraBuf = [];
    const flushPara = () => {
      if (!paraBuf.length) return;
      const joined = paraBuf.join('\n').trim();
      paraBuf = [];
      if (joined) {
        htmlParts.push(`<p>${renderInline(joined, opts)}</p>`);
      }
    };

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      // 1) 빈 줄
      if (!trimmed) {
        flushPara();
        i++;
        continue;
      }

      // 2) 펜스 코드 블록 (``` ... ```) — 관보/상태창/상자 테두리 완벽 보존
      const fenceM = line.match(RE_FENCE_OPEN);
      if (fenceM) {
        flushPara();
        const fenceMark = fenceM[1][0];
        const fenceLen = fenceM[1].length;
        const codeLines = [];
        i++;
        while (i < lines.length) {
          const closeRe = new RegExp(`^[ \\t]*${fenceMark}{${fenceLen},}[ \\t]*$`);
          if (closeRe.test(lines[i])) {
            i++;
            break;
          }
          codeLines.push(lines[i]);
          i++;
        }
        htmlParts.push(`<pre><code>${escHtml(codeLines.join('\n'))}</code></pre>`);
        continue;
      }

      // 3) 마크다운 표 (| 헤더 | 헤더 | + | --- | --- |)
      if (
        trimmed.includes('|') &&
        i + 1 < lines.length &&
        RE_TABLE_SEP.test(lines[i + 1].trim())
      ) {
        flushPara();
        const headers = splitTableRow(lines[i]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim()) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h, opts)}</th>`).join('')}</tr></thead>`;
        const tbody = rows.length
          ? `<tbody>${rows
              .map((r) => `<tr>${headers.map((_, ci) => `<td>${renderInline(r[ci] || '', opts)}</td>`).join('')}</tr>`)
              .join('')}</tbody>`
          : '';
        htmlParts.push(`<table>${thead}${tbody}</table>`);
        continue;
      }

      // 4) 구분선 (---, ***)
      if (RE_HR.test(trimmed)) {
        flushPara();
        htmlParts.push('<hr>');
        i++;
        continue;
      }

      // 5) 마크다운 제목 (# ~ ######)
      const headM = line.match(RE_HEADING);
      if (headM) {
        flushPara();
        const lv = Math.min(4, headM[1].length);
        htmlParts.push(`<h${lv}>${renderInline(headM[2], opts)}</h${lv}>`);
        i++;
        continue;
      }

      // 6) 인용문 (> ...)
      if (/^[ \t]*>/.test(line)) {
        flushPara();
        const qLines = [];
        while (i < lines.length && /^[ \t]*>/.test(lines[i])) {
          qLines.push(lines[i].replace(/^[ \t]*>[ \t]?/, ''));
          i++;
        }
        htmlParts.push(`<blockquote>${renderInline(qLines.join('\n'), opts)}</blockquote>`);
        continue;
      }

      // 7) 단독 이미지 URL 한 줄
      const rawImgM = trimmed.match(RE_RAW_IMG_URL);
      if (rawImgM) {
        flushPara();
        htmlParts.push(
          `<figure class="cm-illust"><img src="${escHtml(rawImgM[1])}" alt="" loading="lazy" data-zoom="1"></figure>`
        );
        i++;
        continue;
      }

      // 8) 단독 크랙 이미지 태그 한 줄 ({{img::...}} 또는 ![...](...))
      if (
        /^\{\{\s*(?:img|image|이미지)\s*(?:::|:)[^}\n]+\}\}$/i.test(trimmed) ||
        /^!\[[^\]]*\]\([^)\n]+\)$/.test(trimmed)
      ) {
        flushPara();
        htmlParts.push(renderInline(trimmed, opts));
        i++;
        continue;
      }

      // 9) 목록 (- / 1.)
      if (RE_UL_ITEM.test(line)) {
        flushPara();
        const items = [];
        while (i < lines.length && RE_UL_ITEM.test(lines[i])) {
          items.push(lines[i].match(RE_UL_ITEM)[1]);
          i++;
        }
        htmlParts.push(`<ul>${items.map((it) => `<li>${renderInline(it, opts)}</li>`).join('')}</ul>`);
        continue;
      }
      if (RE_OL_ITEM.test(line)) {
        flushPara();
        const items = [];
        while (i < lines.length && RE_OL_ITEM.test(lines[i])) {
          items.push(lines[i].match(RE_OL_ITEM)[2]);
          i++;
        }
        htmlParts.push(`<ol>${items.map((it) => `<li>${renderInline(it, opts)}</li>`).join('')}</ol>`);
        continue;
      }

      paraBuf.push(line);
      i++;
    }
    flushPara();

    return {
      html: `<div class="crack-md">${htmlParts.join('\n')}</div>`,
      comments,
      charCount: countVisibleProseChars(withMacros, { applyMacro: false }),
    };
  }

  global.DearestRenderer = {
    escHtml,
    splitVisibleAndComments,
    applyMacros,
    resolveStoryMediaUrl,
    countVisibleProseChars,
    renderMarkdown,
  };
})(window);
