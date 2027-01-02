/* 원본 RP 도우미의 기억 탭: 현재 상황 섹션, 사건 일지(달력, 전달 로그 고르기, 날짜 정리, 중복 정리), 연표와 회차.
   app.js가 use()로 화면 도구를, html()로 지금 방을 넘겨 준다. */
(function (global) {
  'use strict';

  const O = global.DearestOrganizer;
  const TL = global.DearestRphOriginals.timeline;
  const CH = global.DearestRphOriginals.chronicle;
  const RP = global.DearestRpHelper;
  let app = null; // { state, openModal, closeModal, toast, esc, uid, S }
  let ctx = null; // { room, sub, flags, masterOn, cap, measure, save, jump, history }
  const $ = (id) => document.getElementById(id);
  const esc = (v) => app.esc(String(v ?? ''));
  const trim = (v) => String(v ?? '').trim();
  const arr = (v) => (Array.isArray(v) ? v : []);
  const fmt = (n) => Number(n || 0).toLocaleString('ko-KR');
  const UNKNOWN = '날짜 미상';
  const CHEV = '<svg class="rm-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  // 방을 바꾸기 전까지 펼친 카드, 찾던 말, 연표에서 고른 칸을 기억한다
  let ui = null;
  const freshUi = (roomId) => ({ roomId, open: new Set(), filter: {}, tlSel: null, tlOpen: null, tlLanes: new Set(), tlFx: null, tlScroll: false, help: false });
  let cardOf = new Map(); // 카드 key → 다시 그리는 함수
  let shownKeys = {};
  let sentNow = null;

  const mem = () => ctx.room.rpMemory;
  const pane = () => $('rphMemPane');
  const btn = (label, act, arg = '', cls = '', more = '') => `<button type="button" class="sw-btn ${cls}" data-mem="${act}" data-arg="${esc(arg)}"${more}>${label}</button>`;
  const empty = (t) => `<div class="rm-empty">${t}</div>`;
  const tag = (t, cls = '') => `<span class="rm-tag ${cls}">${t}</span>`;
  const head = (title, small, right = '') => `<div class="rm-date"><b>${esc(title)}</b><small>${esc(small)}</small>${right}</div>`;
  const sendSwitch = (id, on) => `<label class="rm-send">보내기<input type="checkbox" class="sw-sw" id="${id}" ${on ? 'checked' : ''}></label>`;
  const lockBtn = (id, on, free, tip) => `<button type="button" class="ltm-pin-btn ${on ? 'is-pinned' : ''}" id="${id}" title="${tip}">${on ? '🔒 잠금 보호 중' : `🔓 ${free}`}</button>`;

  function card(key, title, meta, body, actions = '', right = '') {
    const draw = () => {
      const open = ui.open.has(key);
      return `<details class="rm-card" data-key="${esc(key)}"${open ? ' open' : ''}><summary class="rm-card-head" data-mem="card" data-arg="${esc(key)}"><span class="rm-t"><b>${title}</b>${meta ? `<small>${meta}</small>` : ''}</span>${right}${CHEV}</summary>${open ? `<div class="rm-body">${body()}${actions ? `<div class="rm-actions">${actions}</div>` : ''}</div>` : ''}</details>`;
    };
    cardOf.set(key, draw);
    return draw();
  }

  const match = (q, ...parts) => {
    const terms = trim(q).toLowerCase().split(/\s+/).filter(Boolean);
    const hay = parts.filter(Boolean).join(' ').toLowerCase();
    return terms.every((t) => hay.includes(t));
  };
  function filterBar(scope, total, keys, ph) {
    const raw = ui.filter[scope] || '';
    shownKeys[scope] = keys;
    if (total < 4 && !trim(raw)) return '';
    const all = keys.length >= 2 && keys.every((k) => ui.open.has(k));
    return `<div class="rm-filter"><div class="rm-filter-box"><input type="text" id="rphMemFilter" value="${esc(raw)}" placeholder="${ph}" aria-label="${ph}" autocomplete="off">${raw ? '<button type="button" data-mem="clearFilter" aria-label="검색어 지우기" title="지우기">×</button>' : ''}</div>${trim(raw) ? `<span class="rm-cnt">${fmt(keys.length)} / ${fmt(total)}</span>` : ''}${keys.length >= 2 ? btn(all ? '모두 접기' : '모두 펼치기', 'toggleCards', '', 'quiet', ` aria-pressed="${all}"`) : ''}</div>`;
  }

  // ==================== 현재 상황 ====================
  const sections = () => O.readSections(mem().currentSituation);
  function stateHtml() {
    const raw = String(mem().currentSituation || '');
    const secs = sections();
    const q = ui.filter.state;
    const rows = secs.map((s, i) => ({ ...s, i })).filter((s) => match(q, s.title, s.body));
    const size = (s) => `## ${s.i + 1}. ${s.title}\n${s.body}`.length;
    return `<div class="rm-bar"><span class="rm-grow">${secs.length}섹션 · ${fmt(raw.length)}자</span><div class="rm-acts">${btn('원문 편집', 'rawState')}${lockBtn('rphToggleLockSit', mem().userLockedFields?.currentSituation, '자동 갱신 허용', '잠금 보호를 켜면 자동 요약이 현재 상황을 덮어쓰지 않습니다')}${sendSwitch('rphMemSitToggle', ctx.flags.useSituation)}</div></div>
      ${filterBar('state', secs.length, rows.map((s) => `st-${s.title}`), '현재 상황 섹션 제목 · 본문 찾기')}
      ${
        rows.map((s) => card(`st-${s.title}`, `${s.i + 1}. ${esc(s.title)}`, `${fmt(size(s))}자`, () => `<p>${esc(s.body)}</p>`, btn('편집', 'stEdit', s.title) + btn('삭제', 'stDel', s.title, 'danger'))).join('') ||
        (secs.length
          ? empty('검색어와 일치하는 섹션이 없어요.')
          : trim(raw)
          ? card('st-raw', '현재 상황 원문', '섹션 구분 없이 저장된 내용 · 첫 줄부터 "## 1. 제목" 꼴로 쓰면 섹션으로 나뉘어요 · 원문 편집으로 수정', () => `<p>${esc(raw)}</p>`)
          : empty('현재 상황이 비어 있어요. [기억 지금 정리]나 [원문 편집]으로 채울 수 있어요.'))
      }`;
  }

  // ==================== 사건 일지 ====================
  const pad = (n) => String(n).padStart(2, '0');
  // 카드 하나를 원본의 사건 블록처럼 읽는다
  function blockOf(c, index) {
    const d = O.cardDate(c);
    const date = d.date || UNKNOWN;
    const m = CH.parse(`${date}｜${d.title}`) || CH.parse(`${UNKNOWN}｜${d.title}`) || { isUnknown: true };
    const title = m.events || d.title;
    const heading = CH.header(m.isUnknown ? UNKNOWN : m.fullDate, title);
    const body = String(c.summary || '');
    const dateKey = m.isUnknown ? 'unknown' : m.month && m.day && !m.isSpecialDate ? `${m.year || 'x'}-${pad(m.month)}-${pad(m.day)}` : m.fullDate;
    return { ...m, c, id: String(c.id || `idx_${index}`), index, title, heading, body, dateKey, date: m.isUnknown ? UNKNOWN : CH.badge(m), raw: `${heading}\n${body}`, size: heading.length + 1 + body.length };
  }
  const blocks = () => arr(mem().summaryCards).map((c, i) => c && (c.title || c.summary) && blockOf(c, i)).filter(Boolean);
  const isEx = (c) => c.excluded === true || c.enabled === false;
  const identity = (b) => `${b.dateKey}|${b.title.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()}`;
  function duplicates(list) {
    const by = new Map();
    for (const b of list) {
      if (b.isUnknown || b.isYearOnly || b.isCustomDate) continue;
      const k = identity(b);
      by.set(k, [...(by.get(k) || []), b]);
    }
    return [...by.values()].filter((g) => g.length > 1);
  }

  const WHY = {
    in: ['전달 중', 'ok'],
    limit: ['한도 초과로 빠짐', 'warn'],
    none: ['현재 후보에 없음', ''],
    logoff: ['사건 일지 전달 꺼짐', ''],
    idle: ['전달 대기', ''],
  };
  const sent = () => {
    if (sentNow) return sentNow;
    const metrics = ctx.measure()?.metrics || {};
    return (sentNow = { ids: new Set(arr(metrics.sentCardIds).map(String)), stored: Number(metrics.storedChars) || 0 });
  };
  function why(b) {
    if (!ctx.flags.useSummaryCards) return 'logoff';
    if (!ctx.masterOn) return 'idle';
    if (sent().ids.has(b.id)) return 'in';
    return isEx(b.c) && !b.c.manual ? 'none' : 'limit';
  }
  function whyBox(b) {
    const k = why(b);
    if (k === 'in') return '';
    const text = {
      limit: '이번 전달 후보 전체가 한도를 넘어서, 로컬 우선순위와 남은 공간에 따라 이번 전달에서 빠졌어요.',
      none: '자동 호출에서 제외한 일지예요. 전달할 일지 고르기에서 직접 선택하면 들어가요.',
      logoff: '사건 일지 기억 전달이 꺼져 있어요. 위의 보내기를 켜면 다시 들어가요.',
      idle: '기억 전달이 꺼져 있어요.',
    }[k];
    const pre = k === 'limit' ? sent().stored : 0;
    const meter = pre > ctx.cap ? `<div class="rm-meter"><em style="left:${Math.min(100, (ctx.cap / pre) * 100).toFixed(1)}%"></em></div><div class="rm-meter-t"><span>후보 ${fmt(pre)}자</span><span>한도 ${fmt(ctx.cap)}자</span></div>` : '';
    return `<div class="rm-why is-${k}"><b>${WHY[k][0]}</b><span>${text}</span>${meter}${k === 'limit' || k === 'none' ? btn('전달할 일지 고르기', 'logPick') : ''}</div>`;
  }
  const modeOf = (c) => (isEx(c) ? '자동 제외' : c.pinned ? '항상 호출' : c.manual ? '직접 선택' : '');

  function logHtml() {
    const all = blocks();
    const rows = all.filter((b) => match(ui.filter.log, b.date, b.title, b.body));
    const by = new Map();
    for (const b of rows) by.set(b.date, [...(by.get(b.date) || []), b]);
    const groups = [...by].filter(([d]) => d !== UNKNOWN).reverse().concat([...by].filter(([d]) => d === UNKNOWN));
    const dup = duplicates(all).length;
    const lead = trim(mem().eventLog);
    return `<div class="rm-bar"><div class="rm-acts rm-grow">${btn('달력', 'logCalendar')}${btn('전달 로그 고르기', 'logPick')}${dup ? btn(`중복 <b>${dup}</b>`, 'logDedupe', '', 'rm-dup', ' title="중복 날짜 정리"') : ''}</div>${lockBtn('rphToggleLockLog', mem().userLockedFields?.eventLog, '자동 누적 허용', '잠금 보호를 켜면 자동 요약이 사건 일지를 바꾸지 않습니다')}${sendSwitch('rphMemLogToggle', ctx.flags.useSummaryCards)}<details class="rm-more" data-key="log-more"${ui.open.has('log-more') ? ' open' : ''}><summary class="sw-btn" data-mem="more" aria-label="정리 도구">⋯</summary><div class="rm-menu" role="menu"><div>정리 도구</div>${btn('원문 편집', 'rawLog')}${btn('날짜 표기 정리', 'logNorm')}${btn(`중복 날짜 정리${dup ? ` · ${dup}개` : ''}`, 'logDedupe')}</div></details></div>
      ${filterBar('log', all.length, rows.map((b) => `lg-${b.id}`), '날짜 · 사건 제목 · 본문 찾기')}
      ${
        groups
          .map(
            ([d, bs]) =>
              `<section class="rm-group">${head(d, `${bs.length}블록`)}${bs
                .map((b) => {
                  const k = why(b);
                  const mode = modeOf(b.c);
                  return card(
                    `lg-${b.id}`,
                    esc(b.title),
                    `${fmt(b.size)}자`,
                    () => `${whyBox(b)}<p>${esc(b.body)}</p>`,
                    btn('편집', 'lgEdit', b.id) + btn('삭제', 'lgDel', b.id, 'danger'),
                    `<span class="rm-badges">${mode ? tag(mode, mode === '항상 호출' ? 'warn' : '') : ''}<span class="rm-state ${WHY[k][1]}"><i></i>${WHY[k][0]}</span></span>`
                  );
                })
                .join('')}</section>`
          )
          .join('') || (lead && !all.length ? card('lg-raw', '사건 일지 원문', '날짜 블록 구분 없이 저장된 내용 · 원문 편집으로 수정', () => `<p>${esc(lead)}</p>`) : empty(all.length ? '검색어와 일치하는 사건 일지가 없어요.' : '사건 일지가 비어 있어요.'))
      }`;
  }

  // ==================== 연표 (원본의 차트 계산을 그대로 옮김) ====================
  const LANE_SHOW = 6, LANE_MAX = 24, GAP = 2;
  const rowsOf = () => arr(mem().timelineList);
  const whenOf = (c) => trim(c.when || (typeof c.date === 'object' ? c.date?.display : c.date));
  const lineOf = (c) => trim(c.line || c.summary || c.event);
  const isMine = (c) => Boolean(c.userEdited || c.pinned);
  const shownNames = (v) => arr(v).map(trim).filter((n) => n && !/^cg_[0-9a-f-]{12,}$/i.test(n));
  const nameKey = (s) => String(s ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  const range = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };
  let chart = null;

  function makeChart() {
    const rows = rowsOf().map((c, i) => ({ ...c, id: String(c.id || `i${i}`), when: whenOf(c) || UNKNOWN, round: trim(c.round), names: arr(c.names) }));
    const bands = [], colBand = [], idx = new Map(rows.map((c, i) => [c.id, i]));
    rows.forEach((c, i) => {
      const p = TL.periodOf(c.when), r = c.round, last = bands[bands.length - 1];
      if (last && last.label === p && last.round === r) { last.b = i; last.ids.push(c.id); } else bands.push({ label: p, round: r, a: i, b: i, ids: [c.id] });
      colBand[i] = bands.length - 1;
    });
    const owner = new Map(), dup = new Set();
    for (const a of arr(mem().actors)) {
      const seen = new Set();
      for (const nm of [a?.name, ...arr(a?.aliases)]) {
        const k = nameKey(nm);
        if (k.length < 2 || seen.has(k)) continue;
        seen.add(k);
        if (owner.has(k) && owner.get(k) !== a) dup.add(k); else owner.set(k, a);
      }
    }
    const amap = new Map();
    for (const [k, a] of owner) if (!dup.has(k) && !a.archived) amap.set(k, a);
    return { n: rows.length, rows, idx, bands, colBand, amap, lanes: new Map(), rv: TL.roundsLayout(rows) };
  }
  function lanesOf(ch, a, b) {
    const key = `${a}-${b}`;
    if (ch.lanes.has(key)) return ch.lanes.get(key);
    const byId = new Map(), order = [];
    for (let i = a; i <= b; i++) {
      const seen = new Set();
      for (const nm of ch.rows[i].names) {
        const k = nameKey(nm);
        if (k.length < 2) continue;
        const p = ch.amap.get(k), id = p ? `a:${p.id || p.name}` : `n:${k}`;
        if (seen.has(id)) continue;
        seen.add(id);
        let L = byId.get(id);
        if (!L) { L = { id, label: p ? p.name : trim(nm), person: !!p, first: i, cols: [] }; byId.set(id, L); order.push(L); }
        L.cols.push(i);
      }
    }
    const lanes = order.filter((L) => L.cols.length >= 2).sort((x, y) => y.person - x.person || x.first - y.first || x.label.localeCompare(y.label, 'ko')).slice(0, LANE_MAX);
    for (const L of lanes) {
      const runs = [];
      let cur = null;
      for (const c of L.cols) { if (cur && c - cur.b - 1 <= GAP) { cur.b = c; cur.cols.push(c); } else { cur = { a: c, b: c, cols: [c] }; runs.push(cur); } }
      L.runs = runs;
    }
    ch.lanes.set(key, lanes);
    return lanes;
  }
  const stacked = (ch) => ch.rv.rounds.length > 1;
  const roundAt = (ch, i) => ch.rv.rounds.find((x) => i >= x.a && i <= x.b) || ch.rv.rounds[ch.rv.rounds.length - 1];
  function resolve(ch, sel) {
    const bandR = (j) => { const b = ch.bands[j]; return { kind: 'band', id: b.ids[0], key: b.ids[0], a: b.a, b: b.b, cols: range(b.a, b.b), head: b.label }; };
    const ci = sel ? ch.idx.get(sel.id) : undefined;
    if (ci !== undefined) {
      if (sel.kind === 'band') return bandR(ch.colBand[ci]);
      const R = roundAt(ch, ci), L = lanesOf(ch, R.a, R.b).find((x) => x.id === sel.lane), run = L && L.runs.find((u) => u.cols.includes(ci));
      if (run) { const fid = ch.rows[run.a].id; return { kind: 'bar', lane: L.id, id: fid, key: `${L.id}|${fid}`, a: run.a, b: run.b, cols: run.cols, head: L.label }; }
    }
    return bandR(ch.bands.length - 1);
  }
  function openRounds(ch) {
    if (!ui.tlOpen) {
      ui.tlOpen = new Set();
      const R = ch.rv.rounds[ch.rv.rounds.length - 1];
      if (R) for (let i = R.a; i <= R.b; i++) ui.tlOpen.add(ch.rows[i].id);
    }
    return ui.tlOpen;
  }
  const inRound = (set, ch, R) => range(R.a, R.b).some((i) => set.has(ch.rows[i].id));

  function detailHtml(ch, R, r, top) {
    const a = R.a, lanes = lanesOf(ch, R.a, R.b), shown = lanes.slice(0, inRound(ui.tlLanes, ch, R) ? LANE_MAX : LANE_SHOW), inR = r.a >= R.a && r.a <= R.b, j0 = ch.colBand[R.a];
    let h = `<span class="sp-tl-wash" style="--a:${inR ? r.a - a : 0};--s:${inR ? r.b - r.a + 1 : 1}" aria-hidden="true"${inR ? '' : ' hidden'}></span><div class="sp-tl-lab sp-tl-corner"></div>`;
    for (let j = j0; j <= ch.colBand[R.b]; j++) {
      const b = ch.bands[j], on = r.kind === 'band' && r.id === b.ids[0], cnt = b.b - b.a + 1;
      h += `<button type="button" class="sp-tl-band${cnt <= 2 ? ' is-short' : ''}${on ? ' sel' : ''}" style="grid-column:${b.a - a + 2}/${b.b - a + 3};--i:${Math.min(j - j0, 12)}" data-mem="tlBand" data-arg="${esc(b.ids[0])}" aria-pressed="${on}" aria-label="${esc(`${b.round ? `${b.round} · ` : ''}${b.label} · 카드 ${cnt}장`)}" title="${esc(b.label)}"><b>${esc(b.label)}</b><small>${cnt}장</small></button>`;
    }
    shown.forEach((L, li) => {
      const row = li + 2;
      h += `<span class="sp-tl-rule" style="grid-row:${row}"></span><div class="sp-tl-lab" style="grid-row:${row}" title="${esc(L.label)}"><b>${esc(L.label)}</b></div>`;
      for (const run of L.runs) {
        const key = `${L.id}|${ch.rows[run.a].id}`, on = r.kind === 'bar' && r.key === key, ba = ch.bands[ch.colBand[run.a]], bb = ch.bands[ch.colBand[run.b]];
        h += `<button type="button" class="sp-tl-bar${L.person ? '' : ' is-name'}${run.b - run.a < 2 ? ' is-short' : ''}${on ? ' sel' : ''}" style="grid-row:${row};grid-column:${run.a - a + 2}/${run.b - a + 3};--i:${Math.min(li, 12)}" data-mem="tlBar" data-arg="${esc(key)}" aria-pressed="${on}" aria-label="${esc(`${L.label} · ${ba.label}${ba !== bb ? ` → ${bb.label}` : ''} · 카드 ${run.cols.length}장`)}"><span>${esc(L.label)}</span></button>`;
      }
    });
    const more = lanes.length > shown.length ? `<div class="sp-tl-more">${btn('더 보기', 'tlLanes', ch.rows[R.a].id, 'quiet')}</div>` : '';
    return `<div class="sp-tl-chart sp-tl-rchart${shown.length ? '' : ' is-flat'}"${top ? ' data-key="tl-chart" role="group" aria-label="연도 차트"' : ''} data-ra="${R.a}" data-rb="${R.b}" style="--n:${R.b - R.a + 1};--l:${shown.length}"><div class="sp-tl-scroll"><div class="sp-tl-grid">${h}</div></div>${more}</div>`;
  }

  function stackHtml(ch, r) {
    const rv = ch.rv, ns = Math.max(1, rv.ns), selR = roundAt(ch, r.a), tpl = ['var(--bandh)'], open = openRounds(ch);
    let row = 2, body = '';
    rv.rounds.forEach((R, ri) => {
      const fid = esc(ch.rows[R.a].id), on = inRound(open, ch, R), l0 = row++, i = Math.min(ri, 12);
      tpl.push('var(--sumh)');
      const span = R.bar ? rv.slots[R.bar.a].label + (R.bar.b !== R.bar.a ? ` → ${rv.slots[R.bar.b].label}` : '') : '';
      if (ri) body += `<span class="sp-tl-rule" data-rule="${fid}" style="grid-row:${l0}"></span>`;
      body += `<button type="button" class="sp-tl-lab sp-tl-rhead" style="grid-row:${l0}" data-mem="tlROpen" data-arg="${fid}" aria-expanded="${on}" aria-label="${esc(`${R.label}${span ? ` · ${span}` : ''} · 카드 ${R.n}장`)}"><b>${esc(R.label)}</b>${CHEV}</button>`;
      body += `<span class="sp-tl-rrow" style="grid-row:${l0}" data-mem="tlROpen" data-arg="${fid}" aria-hidden="true"></span>`;
      if (R.bar) body += `<span class="sp-tl-rbar${selR === R ? ' has-sel' : ''}" style="grid-row:${l0};grid-column:${R.bar.a + 2}/${R.bar.b + 3};--i:${i}" aria-hidden="true"></span>`;
      body += `<span class="sp-tl-rcnt${R.bar ? '' : ' is-only'}" style="grid-row:${l0};grid-column:${R.bar ? R.bar.b + 3 : 2}/-1;--i:${i}">${R.n}장</span>`;
      if (on) { const d = row++; tpl.push('auto'); body += `<div class="sp-tl-rdet" style="grid-row:${d}" data-rk="${fid}">${detailHtml(ch, R, r, false)}</div>`; }
    });
    let hd = '<div class="sp-tl-lab sp-tl-corner"></div>';
    rv.slots.forEach((s, k) => { hd += `<div class="sp-tl-slot" style="grid-column:${k + 2};--i:${Math.min(k, 12)}" title="${esc(s.label)}"><b>${esc(s.label)}</b></div>`; });
    hd += `<div class="sp-tl-slot is-end" style="grid-column:${ns + 2}/-1;--i:${Math.min(ns, 12)}" aria-hidden="true"></div>`;
    return `<div class="sp-tl-chart is-stack" data-key="tl-chart" role="group" aria-label="연도 차트"><div class="sp-tl-scroll sp-tl-sumscroll"><div class="sp-tl-grid sp-tl-sumgrid" style="--ns:${ns};grid-template-rows:${tpl.join(' ')}">${hd}${body}</div></div></div>`;
  }

  function roundBtn(i, where) {
    const rows = chart.rows, c = rows[i];
    if (i <= 0 || !c) return '';
    const bound = !!c.round && c.round !== rows[i - 1].round;
    return btn(bound ? '회차 경계 해제' : where === 'head' ? '이 시기부터 다음 회차' : '이 카드부터 다음 회차', 'tlRound', c.id, 'quiet');
  }

  // 연표 카드와 이름이나 제목이 겹치는 다른 기록
  function records() {
    const m = mem();
    const out = [];
    const add = (k, title, copy, tab, sub, key, aliases = [], id = '', who = []) => out.push({ k, title: trim(title), copy: String(copy || ''), tab, sub, key, aliases: aliases.map(String), id: String(id || ''), who });
    sections().forEach((s) => add('현재 상황', s.title, s.body, 'memory', 'state', `st-${s.title}`, [], s.title));
    blocks().forEach((b) => add('사건 일지', `${b.isUnknown ? '' : b.date} ${b.title}`, b.body, 'memory', 'log', `lg-${b.id}`, [], b.id));
    arr(m.threadsList).forEach((t) => t && add('복선 · 약속', `${t.status === 'closed' ? '[닫힘] ' : ''}${t.title || ''}`, [shownNames(t.who).join(' → '), t.detail, t.due].filter(Boolean).join('\n'), 'threads', '', '', arr(t.who), t.id));
    chart.rows.forEach((c) => add('연표', `${c.when} · ${c.title}`, [c.round, lineOf(c), ...shownNames(c.names)].filter(Boolean).join('\n'), 'memory', 'timeline', `tl-${c.id}`, c.names, c.id));
    arr(m.relations).forEach((r) => r && add('관계·감정선', `${r.from} → ${r.to}`, [r.relation, r.trajectory, r.unresolved].filter(Boolean).join('\n'), 'cognition', 'relationships', '', [], r.id, [r.from, r.to]));
    arr(m.speechRows).forEach((r) => r && add('호칭·말투', `${r.from} → ${r.to}`, [r.address, r.reg, r.note].filter(Boolean).join('\n'), 'cognition', 'speech', '', [], r.id, [r.from, r.to]));
    arr(m.actors).forEach((a) => a && add('인물', a.name, [a.role, a.profile].filter(Boolean).join('\n'), 'cognition', 'people', '', arr(a.aliases), a.id));
    arr(ctx.room.characterSlots).forEach((c) => c && add('캐릭터', c.title, c.content, 'cognition', 'chars', '', arr(c.keywords), c.id));
    arr(ctx.room.extraRules).forEach((x) => x && add('기타·OOC', x.title, x.content, 'memory', 'extra', '', [], x.id));
    global.DearestLorePacks.activeCards(ctx.room, app.state.prefs).forEach((e) => add('자료집', e.title, e.body, 'lore', '', '', arr(e.keywords), `${e.packId || global.DearestLorePacks.SHARED}|${e.id}`));
    arr(m.facts).forEach((f) => f && add('인지', f.title || f.statement, f.statement, 'cognition', 'people', '', [], f.id));
    return out;
  }
  function related(c) {
    const names = c.names.map(nameKey).filter((k) => k.length >= 2), title = nameKey(c.title), date = nameKey(c.when);
    if (!names.length && title.length < 2) return [];
    const hit = (text) => { const t = nameKey(text); return names.some((k) => t.includes(k)) || (title.length >= 2 && t.includes(title)); };
    const all = records().filter((r) => r.key !== `tl-${c.id}` && hit([r.title, r.copy, ...r.aliases].join(' ')));
    const first = date ? all.filter((r) => r.k === '사건 일지' && nameKey(r.title).startsWith(date)) : [];
    return [...first, ...all.filter((r) => !first.includes(r))].slice(0, 8);
  }
  let hitsNow = new Map();
  function tlBody(c) {
    const hits = related(c);
    const names = shownNames(c.names);
    const key = `tl-rel-${c.id}`;
    hits.forEach((r, i) => hitsNow.set(`${c.id}:${i}`, r));
    return `<p class="sp-tl-line">${esc(lineOf(c))}</p>${names.length ? `<div class="rm-names">관련 이름 ${names.map((n) => tag(esc(n))).join('')}</div>` : ''}${
      hits.length
        ? `<details class="rm-fold" data-key="${esc(key)}"${ui.open.has(key) ? ' open' : ''}><summary data-mem="fold" data-arg="${esc(key)}">관련 기록 ${hits.length}건${CHEV}</summary><div>${hits.map((r, i) => `<button type="button" class="rm-hit" data-mem="tlHit" data-arg="${esc(`${c.id}:${i}`)}">${tag(r.k)}<span class="rm-t"><b>${esc(r.title)}</b><small>${esc(r.copy.slice(0, 160))}</small></span></button>`).join('')}</div></details>`
        : '<p class="rm-muted">관련 기록 없음</p>'
    }`;
  }
  function tlCard(c) {
    const rows = chart.rows, i = rows.indexOf(c), start = TL.isBoundary(rows, i), back = start ? '' : TL.earlier(rows, i), mine = isMine(c), off = c.enabled === false;
    const meta = [c.when, ...shownNames(c.names).slice(0, 2), ...(mine ? ['직접 관리'] : []), ...(off ? ['전달 꺼짐'] : [])].map(esc).join(' · ');
    const actions = btn('편집', 'tlEdit', c.id) + (mine ? btn('보호 해제', 'tlRelease', c.id) : '') + (back ? '' : roundBtn(i, 'card')) + btn(off ? '전달 켜기' : '전달 끄기', 'tlInject', c.id, 'quiet') + btn('삭제', 'tlDel', c.id, 'danger');
    const quick = back ? `<div class="sp-tl-quick"><span><b aria-hidden="true">↩</b>${esc(`앞 카드(${back})보다 이른 시기`)}</span>${roundBtn(i, 'card')}</div>` : '';
    return card(`tl-${c.id}`, esc(c.title), meta, () => tlBody(c), actions, (start ? tag(esc(`${c.round} 시작`), 'acc') : '') + (mine ? tag('직접 관리') : '') + (off ? tag('전달 꺼짐') : '')) + quick;
  }
  const HELP = [
    ['연표', '이야기 처음부터 지금까지의 전환점을 카드 한 장씩으로 줄인 목차예요. 재료는 사건 일지이고, 기억을 정리할 때 바뀐 카드만 더해져요.'],
    ['넣기', '보낼 기억이 한도 안이면 연표도 그대로 들어가고, 한도를 넘으면 사건 일지를 다 넣지 못하는 대신 전체 흐름을 잊지 않도록 목차로 줄여 먼저 넣어요. 오래된 카드는 제목만, 최근 카드는 한 줄 설명까지 들어갑니다.'],
    ['직접 관리', '편집하거나 직접 추가한 카드는 AI가 고치지 않아요. 카드를 눌러 펼치면 관련 기록을 이름으로 찾아 보여 줍니다.'],
    ['연도 차트', '위 칸은 시기, 줄은 같은 이름이 이어서 나온 구간입니다. 칸·줄을 누르면 그 카드가 아래에 열립니다. 줄은 두 장 이상 나온 이름만 그리고, 처음에는 여섯 줄까지 보입니다.'],
    ['회차', '[이 카드부터 다음 회차]나 [이 시기부터 다음 회차]를 누르면 그 카드부터가 다음 회차가 되고, 같은 자리의 [회차 경계 해제]로 되돌려요. 회차는 사용자가 정하고 AI는 짐작해 나누지 않아요.'],
  ];
  function timelineHtml() {
    chart = makeChart();
    hitsNow = new Map();
    const ch = chart;
    const now = TL.currentRound(ch.rows);
    const on = ctx.flags.useTimeline;
    const bar = `<div class="rm-bar"><span class="rm-grow">카드 ${fmt(ch.n)}장 · 직접 ${fmt(ch.rows.filter(isMine).length)}장 · ${now ? `지금은 ${esc(now)} · ` : ''}${on ? '한도 안이면 그대로, 넘으면 목차로 넣기' : '넣기 꺼짐'} <button type="button" class="rm-help" data-mem="help" aria-label="도움말" aria-expanded="${ui.help}">?</button></span><div class="rm-acts">${btn('직접 추가', 'tlNew')}${ch.n ? btn('원문 편집', 'rawTimeline') : ''}${sendSwitch('rphMemTlToggle', on)}</div></div>${ui.help ? `<div class="rm-helpbox">${HELP.map(([t, b]) => `<p><b>${t}</b>${b}</p>`).join('')}</div>` : ''}`;
    if (!ch.n) return bar + empty('연표가 비어 있어요. 기억을 정리할 때 사건 일지에서 전환점을 찾으면 여기에 쌓여요. [직접 추가]로 적을 수도 있어요. 회귀·다회차 이야기면 카드가 쌓인 뒤 그 카드의 [이 카드부터 다음 회차]로 회차를 나눠요.');
    const r = resolve(ch, ui.tlSel);
    const cards = r.cols.map((i) => ch.rows[i]), n = cards.length;
    return `${bar}${stacked(ch) ? stackHtml(ch, r) : detailHtml(ch, ch.rv.rounds[0], r, true)}<div class="sp-tl-sel">${head(r.head, `${n}장 · ${n > 1 ? `${cards[0].title} → ${cards[n - 1].title}` : cards[0].title}`, r.kind === 'band' ? roundBtn(r.a, 'head') : '')}<div class="sp-tl-cards">${cards.map(tlCard).join('')}</div></div>`;
  }

  // 펼친 회차는 부드럽게 열고, 고른 칸이 보이도록 차트를 민다
  function afterTimeline() {
    const root = pane();
    if (ui.tlFx) {
      const det = root.querySelector(`.sp-tl-rdet[data-rk="${CSS.escape(ui.tlFx)}"]`);
      ui.tlFx = null;
      if (det?.animate) {
        const h = det.offsetHeight;
        det.style.overflow = 'hidden';
        const a = det.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' });
        a.onfinish = a.oncancel = () => { det.style.overflow = ''; };
      }
    }
    if (!ui.tlScroll) return;
    ui.tlScroll = false;
    for (const scr of root.querySelectorAll('.sp-tl-scroll:not(.sp-tl-sumscroll)')) {
      if (scr.scrollWidth <= scr.clientWidth + 1) continue;
      let els = [...scr.querySelectorAll('.sel')];
      if (!els.length) els = [...scr.querySelectorAll('.sp-tl-wash')].filter((x) => !x.hidden).slice(0, 1);
      if (!els.length) continue;
      const lab = scr.querySelector('.sp-tl-corner')?.offsetWidth || 0;
      const x0 = Math.min(...els.map((e) => e.offsetLeft)), x1 = Math.max(...els.map((e) => e.offsetLeft + e.offsetWidth));
      const vw = scr.clientWidth - lab, v0 = scr.scrollLeft + lab, v1 = scr.scrollLeft + scr.clientWidth;
      let left = null;
      if (x1 - x0 <= vw) { if (x0 < v0 - 1 || x1 > v1 + 1) left = x0 - lab - (vw - (x1 - x0)) / 2; } else if (x0 < v0 - 1 || x0 > v1 - 24) left = x0 - lab;
      if (left != null) scr.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }
  }

  // 회차 단추 위에 올리거나 누르고 있으면 어떻게 나뉠지 차트에 미리 보인다. 차트는 끌어서 옮긴다
  let ghostNow = null, justPressed = null, press = null, pan = null;
  function ghostOff() {
    if (!ghostNow) return;
    const u = ghostNow.undo;
    ghostNow = null;
    u.forEach((f) => f());
  }
  function ghostOn(b) {
    if (ghostNow?.btn === b) return;
    ghostOff();
    const ch = chart, rows = ch.rows, i = ch.idx.get(b.dataset.arg), box = pane()?.querySelector('[data-key="tl-chart"]');
    if (!(i > 0) || !box) return;
    const set = !TL.isBoundary(rows, i), L = TL.roundLabels(rows, set, i), undo = [];
    ghostNow = { btn: b, undo };
    const fade = (el) => { if (!el) return; el.classList.add('is-fade'); undo.push(() => el.classList.remove('is-fade')); };
    const ghost = (grid, col, row) => {
      const g = document.createElement('span'), em = document.createElement('em');
      g.className = 'sp-tl-round is-ghost';
      g.setAttribute('aria-hidden', 'true');
      g.style.gridColumn = String(col);
      if (row) g.style.gridRow = row;
      em.textContent = L[i];
      g.append(em);
      grid.append(g);
      undo.push(() => g.remove());
    };
    for (const det of box.classList.contains('sp-tl-rchart') ? [box] : box.querySelectorAll('.sp-tl-rchart')) {
      const ra = Number(det.dataset.ra), rb = Number(det.dataset.rb), grid = det.querySelector('.sp-tl-grid');
      if (i < ra || i > rb || !grid || !set) continue;
      ghost(grid, i - ra + 2, '');
      const w = grid.querySelector('.sp-tl-wash');
      if (!w) continue;
      const a = w.style.getPropertyValue('--a'), s = w.style.getPropertyValue('--s'), hd = w.hidden;
      w.style.setProperty('--a', i - ra);
      w.style.setProperty('--s', rb - i + 1);
      w.hidden = false;
      undo.push(() => { w.style.setProperty('--a', a); w.style.setProperty('--s', s); w.hidden = hd; });
    }
    const rg = box.classList.contains('is-stack') ? box.querySelector('.sp-tl-sumgrid') : null;
    if (!rg) return;
    const R = roundAt(ch, i), rv = ch.rv, headOf = (X) => rg.querySelector(`.sp-tl-rhead[data-arg="${CSS.escape(ch.rows[X.a].id)}"]`);
    if (set) {
      let s = -1;
      for (let j = i; j <= R.b && s < 0; j++) s = rv.slotOf[j];
      for (let j = i - 1; j >= R.a && s < 0; j--) s = rv.slotOf[j];
      ghost(rg, s >= 0 ? s + 2 : 2, headOf(R)?.style.gridRow || '');
    } else {
      fade(headOf(R));
      fade(rg.querySelector(`[data-rule="${CSS.escape(ch.rows[R.a].id)}"]`));
    }
    for (const X of rv.rounds) {
      const l = X.a > i && headOf(X);
      if (!l) continue;
      const t = l.querySelector('b'), o = t.textContent;
      t.textContent = L[X.a];
      l.classList.add('is-renum');
      undo.push(() => { t.textContent = o; l.classList.remove('is-renum'); });
    }
  }
  const fits = (el) => el.scrollWidth > el.clientWidth + 1;
  const upper = (el) => el.parentElement?.closest('.sp-tl-scroll') || null;
  const panEl = (t) => { let el = t?.closest?.('.sp-tl-scroll') || null; while (el && !fits(el)) el = upper(el); return el; };
  const roundOf = (e) => e.target.closest?.('[data-mem="tlRound"]');
  function wireTimeline(host) {
    host.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      for (let el = e.target.closest('.sp-tl-scroll'); el; el = upper(el)) if (!el.classList.contains('is-dragging')) el.classList.toggle('is-pan', fits(el));
      const b = roundOf(e);
      if (b && justPressed !== b.dataset.arg) ghostOn(b);
    });
    host.addEventListener('pointerout', (e) => {
      const b = e.pointerType === 'mouse' && roundOf(e);
      if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return;
      if (justPressed === b.dataset.arg) justPressed = null;
      if (ghostNow?.btn === b && !(document.activeElement === b && b.matches(':focus-visible'))) ghostOff();
    });
    host.addEventListener('focusin', (e) => { const b = roundOf(e); if (b && b.matches(':focus-visible')) ghostOn(b); });
    host.addEventListener('focusout', (e) => { const b = roundOf(e); if (b && ghostNow?.btn === b) ghostOff(); });
    host.addEventListener('click', (e) => { const b = roundOf(e); if (b) { justPressed = b.dataset.arg; ghostOff(); } }, true);
    host.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        const el = e.button === 0 && panEl(e.target);
        if (el) pan = { el, id: e.pointerId, x0: e.clientX, s0: el.scrollLeft, moved: false };
        return;
      }
      const b = roundOf(e);
      if (b) { press = { x: e.clientX, y: e.clientY, id: e.pointerId }; ghostOn(b); }
    });
    host.addEventListener('pointermove', (e) => {
      if (pan && e.pointerId === pan.id) {
        const dx = e.clientX - pan.x0;
        if (!pan.moved) {
          if (Math.abs(dx) < 6) return;
          pan.moved = true;
          try { pan.el.setPointerCapture(pan.id); } catch (_) { /* 이미 손을 뗀 경우 */ }
          pan.el.classList.add('is-dragging');
        }
        pan.el.scrollLeft = pan.s0 - dx;
      }
      if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) { press = null; ghostOff(); }
    });
    const end = (e) => {
      if (press && e.pointerId === press.id) { press = null; ghostOff(); }
      if (!pan || e.pointerId !== pan.id) return;
      const { el, moved } = pan;
      pan = null;
      el.classList.remove('is-dragging');
      if (!moved) return;
      const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      el.addEventListener('click', swallow, true);
      setTimeout(() => el.removeEventListener('click', swallow, true), 0);
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
    host.addEventListener('dragstart', (e) => { if (panEl(e.target)) e.preventDefault(); });
  }

  // ==================== 그리기와 누르기 ====================
  const inner = () => {
    cardOf = new Map();
    return { state: stateHtml, log: logHtml, timeline: timelineHtml }[ctx.sub]();
  };
  const repaint = () => {
    const p = pane();
    if (!p) return;
    const f = document.activeElement?.id === 'rphMemFilter' ? $('rphMemFilter').selectionStart : null;
    ghostOff();
    p.innerHTML = inner();
    wireStatic();
    if (f !== null && $('rphMemFilter')) { $('rphMemFilter').focus({ preventScroll: true }); $('rphMemFilter').setSelectionRange(f, f); }
    if (ctx.sub === 'timeline') afterTimeline();
  };
  async function commit(msg) {
    await ctx.save();
    sentNow = null;
    if (msg) app.toast(msg);
  }
  const findBlock = (id) => blocks().find((b) => b.id === id);
  const tlIndex = (id) => rowsOf().findIndex((c, i) => String(c.id || `i${i}`) === id);
  // 회차가 비어 있는 카드에도 빈 글을 넣어 둔다 (원본 함수가 글로 비교한다)
  function setTimeline(rows) {
    mem().timelineList = rows;
    mem().timeline = RP.formatTimelineToText(rows);
  }

  const ACT = {
    card(key) {
      ui.open.has(key) ? ui.open.delete(key) : ui.open.add(key);
      const el = pane().querySelector(`.rm-card[data-key="${CSS.escape(key)}"]`);
      el.outerHTML = cardOf.get(key)();
      pane().querySelector(`.rm-card[data-key="${CSS.escape(key)}"] > summary`).focus({ preventScroll: true });
      const keys = shownKeys[ctx.sub] || [];
      const b = pane().querySelector('[data-mem="toggleCards"]');
      if (b) b.textContent = keys.every((k) => ui.open.has(k)) ? '모두 접기' : '모두 펼치기';
    },
    fold(key) { ui.open.has(key) ? ui.open.delete(key) : ui.open.add(key); const d = pane().querySelector(`[data-key="${CSS.escape(key)}"]`); d.open = ui.open.has(key); },
    more() { ACT.fold('log-more'); },
    toggleCards() {
      const keys = shownKeys[ctx.sub] || [];
      const all = keys.every((k) => ui.open.has(k));
      keys.forEach((k) => (all ? ui.open.delete(k) : ui.open.add(k)));
      repaint();
    },
    clearFilter() { ui.filter[ctx.sub] = ''; repaint(); $('rphMemFilter')?.focus(); },
    help() { ui.help = !ui.help; repaint(); },

    rawState: openRawState,
    stEdit: openState,
    stDel: (title) => dropState(title),
    rawLog: openRawLog,
    lgEdit: openLog,
    lgDel: (id) => dropLog(id),
    logPick: openPick,
    logNorm: openNorm,
    logDedupe: openDedupe,
    logCalendar: openCalendar,

    rawTimeline: openRawTimeline,
    tlNew: () => openTimeline(''),
    tlEdit: openTimeline,
    async tlInject(id) { const c = rowsOf()[tlIndex(id)]; if (!c) return repaint(); c.enabled = c.enabled === false; setTimeline(rowsOf()); await commit(); repaint(); },
    async tlRelease(id) {
      const c = rowsOf()[tlIndex(id)];
      if (!c || !confirm('지금은 AI가 내용을 바꾸지 않아요. 풀면 AI가 다시 고치거나 지울 수 있어요.\n보호를 풀까요?')) return;
      c.userEdited = false;
      c.pinned = false;
      await commit('보호를 풀었어요. 다음 정리부터 AI가 이 항목을 다시 다뤄요.');
      repaint();
    },
    async tlDel(id) { if (await dropTimeline(id)) repaint(); },
    async tlRound(id) {
      const i = tlIndex(id);
      if (i <= 0) return repaint();
      const rows = rowsOf().map((c) => ({ ...c, round: trim(c.round) }));
      setTimeline(TL.relabel(rows, TL.roundLabels(rows, !TL.isBoundary(rows, i), i)));
      await commit();
      repaint();
    },
    tlBand(id) { ui.tlSel = { kind: 'band', id }; ui.tlScroll = true; repaint(); },
    tlBar(arg) { const at = arg.lastIndexOf('|'); ui.tlSel = { kind: 'bar', lane: arg.slice(0, at), id: arg.slice(at + 1) }; ui.tlScroll = true; repaint(); },
    tlLanes(id) { const R = roundAt(chart, chart.idx.get(id)); range(R.a, R.b).forEach((j) => ui.tlLanes.add(chart.rows[j].id)); repaint(); },
    async tlROpen(id) {
      const ch = chart, i = ch.idx.get(id);
      if (i === undefined) return;
      const R = roundAt(ch, i), o = openRounds(ch), ids = range(R.a, R.b).map((j) => ch.rows[j].id);
      if (!inRound(o, ch, R)) { ids.forEach((x) => o.add(x)); ui.tlFx = ch.rows[R.a].id; ui.tlScroll = true; return repaint(); }
      const det = pane().querySelector(`.sp-tl-rdet[data-rk="${CSS.escape(ch.rows[R.a].id)}"]`);
      if (det?.animate) {
        det.style.overflow = 'hidden';
        await det.animate([{ height: `${det.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }).finished.catch(() => {});
      }
      ids.forEach((x) => o.delete(x));
      repaint();
    },
    tlHit(arg) {
      const r = hitsNow.get(arg);
      if (!r) return;
      if (r.key) ui.open.add(r.key);
      if (r.key.startsWith('tl-')) { ui.tlSel = { kind: 'band', id: r.key.slice(3) }; ui.tlScroll = true; repaint(); return void focusCard(r.key); }
      if (r.key) ui.filter[r.sub] = '';
      ctx.jump(r.tab, r.sub).then(() => r.key && focusCard(r.key));
    },
    memDiff: () => ctx.history(),
    memDiffSeen() { const d = $('rphMemDiff').querySelector('.rm-diff'); ctx.room._rphDiffSeen = d?.dataset.id || ''; d?.remove(); return app.S.saveRoom(ctx.room); },
  };
  const focusCard = (key) => pane()?.querySelector(`.rm-card[data-key="${CSS.escape(key)}"]`)?.scrollIntoView({ block: 'center' });

  // 입력 칸과 스위치는 그릴 때마다 다시 잇는다
  function wireStatic() {
    const f = $('rphMemFilter');
    if (f) f.oninput = () => { ui.filter[ctx.sub] = f.value; repaint(); };
    ctx.wire();
  }

  // 지난 정리 직전 기록과 달라진 것이 있으면 한 줄로 알린다
  async function diffStrip() {
    const c = ctx;
    const e = await c.latestDiff();
    if (!e || ctx !== c || !pane() || c.room._rphDiffSeen === e.id) return;
    const part = (label, n) => (n.add + n.chg + n.del ? `${label} ${[['add', '+'], ['chg', '~'], ['del', '−']].map(([k, s]) => (n[k] ? `<i class="${k}">${s}${n[k]}</i>` : '')).join('')}` : '');
    const parts = [part('현재 상황', e.state), part('사건 일지', e.log)].filter(Boolean);
    if (!parts.length) return;
    const s = Math.max(0, (Date.now() - e.at) / 1000), d = new Date(e.at);
    const ago = s < 60 ? '방금' : s < 3600 ? `${Math.floor(s / 60)}분 전` : s < 86400 ? `${Math.floor(s / 3600)}시간 전` : `${d.getMonth() + 1}월 ${d.getDate()}일`;
    $('rphMemDiff').innerHTML = `<div class="rm-diff" data-id="${esc(e.id)}"><span><b>${ago} ${esc(e.reason)} 직전 기록</b> 이후 변경<br>${parts.join(' · ')}</span>${btn('비교 보기', 'memDiff')}<button type="button" class="rm-x" data-mem="memDiffSeen" aria-label="닫기">×</button></div>`;
  }

  // ==================== 창 ====================
  const field = (label, control, hint = '') => `<label class="field-block"><span class="field-head">${label}</span>${control}${hint ? `<small class="rm-hint">${hint}</small>` : ''}</label>`;
  const inp = (id, v, ph = '') => `<input class="inp" id="${id}" value="${esc(v)}" placeholder="${esc(ph)}">`;
  const ta = (id, v, rows = 8, cls = '') => `<textarea class="inp ${cls}" id="${id}" rows="${rows}">${esc(v)}</textarea>`;
  const check = (id, label, on, sub) => `<label class="rph-pick"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span><b>${label}</b><small>${sub}</small></span></label>`;
  const FOOT = (save, left = '') => `${left}<span style="flex:1"></span><button type="button" class="btn" data-close-modal>취소</button><button type="button" class="btn primary" id="rmSave">${save}</button>`;
  const DEL = '<button type="button" class="btn danger" id="rmDel">삭제</button>';
  // 저장은 한 번만 하고, 안 되면 까닭을 알리고 창을 그대로 둔다
  function openSheet(tools, key, title, desc, body, foot, save) {
    tools.openModal(
      `<div class="modal-sheet wide rm-sheet"><div class="modal-header"><h2>${title}</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div>
        <div class="modal-content">${desc ? `<div class="sub small">${desc}</div>` : ''}${body}</div>${foot ? `<div class="modal-footer">${foot}</div>` : ''}</div>`,
      { key }
    );
    const b = $('rmSave');
    if (b && save) b.onclick = async () => {
      if (b.disabled) return;
      b.disabled = true;
      try {
        if ((await save()) === null) return void (b.disabled = false);
        await tools.closeModal({ force: true });
      } catch (e) {
        b.disabled = false;
        tools.toast(e.message, 'warn');
      }
    };
  }
  const sheet = (title, desc, body, foot, save) => openSheet(app, 'rph-memory', title, desc, body, foot, async () => {
    const msg = save();
    if (msg === null) return null;
    await commit(msg || '저장했어요.');
  });
  const drop = (fn) => { $('rmDel').onclick = async () => { if (await fn()) await app.closeModal({ force: true }); }; };
  const changed = () => Error('편집 중 내용이 바뀌었습니다. 다시 열어 주세요.');
  const DROP_ASK = '이 기억 카드를 삭제할까요? 실제 RP 대화는 삭제하지 않습니다.';

  function openRawState() {
    const was = String(mem().currentSituation || '');
    const hint = (t) => {
      if (!trim(t)) return '비운 채 저장하면 현재 상황이 지워져요.';
      const n = O.readSections(t).length;
      return n ? `저장하면 ${n}섹션으로 나뉘어요.` : '첫 줄이 "## 1. 제목" 꼴의 섹션 제목이 아니어서 섹션으로 나뉘지 않아요. 이대로 저장하면 섹션 없이 한 덩어리로 들어갑니다.';
    };
    sheet('현재 상황 원문 편집', '원문을 통째로 고쳐요', `<small class="rm-hint" id="rmHint">${esc(hint(was))}</small>${ta('rmText', was, 14, 'rph-guide-text')}`, FOOT('저장'), () => {
      if (String(mem().currentSituation || '') !== was) throw changed();
      mem().currentSituation = $('rmText').value;
    });
    $('rmText').oninput = () => { $('rmHint').textContent = hint($('rmText').value); };
  }
  function openState(title) {
    const was = String(mem().currentSituation || '');
    const s = sections().find((x) => x.title === title);
    if (!s) return repaint();
    sheet('현재 상황 섹션 편집', '이 섹션만 고쳐요', field('제목', inp('rmTitle', s.title)) + field('본문', ta('rmText', s.body, 9)), FOOT('저장', DEL), () => {
      if (String(mem().currentSituation || '') !== was) throw changed();
      const next = { title: trim($('rmTitle').value), body: trim($('rmText').value) };
      if (!next.title || !next.body) throw Error('제목과 본문을 모두 적어 주세요.');
      if (next.title !== title && sections().some((x) => x.title === next.title)) throw Error('같은 제목의 섹션이 이미 있어요. 제목을 다르게 써 주세요.');
      mem().currentSituation = O.writeSections(sections().map((x) => (x.title === title ? next : x)));
      if (ui.open.delete(`st-${title}`)) ui.open.add(`st-${next.title}`);
    });
    drop(() => dropState(title, false));
  }
  async function dropState(title, paint = true) {
    if (!confirm(DROP_ASK)) return false;
    mem().currentSituation = O.writeSections(sections().filter((s) => s.title !== title));
    await commit('삭제했어요.');
    if (paint) repaint();
    return true;
  }

  const setFlags = (c, f) => {
    c.pinned = Boolean(f.pin);
    c.manual = Boolean(f.man);
    if (Boolean(f.ex) !== isEx(c)) { c.excluded = Boolean(f.ex); c.enabled = !f.ex; }
  };
  // 제목이나 본문이 정말 달라졌을 때만 직접 고친 것으로 표시한다
  function setCard(c, title, summary) {
    if (title === c.title && summary === trim(c.summary)) return;
    Object.assign(c, { title, summary, userEdited: true, updatedAt: Date.now() });
  }
  function guardSame(before, after) {
    const count = (list) => list.reduce((m, b) => m.set(b.heading, (m.get(b.heading) || 0) + 1), new Map());
    const was = count(before);
    const bad = [...count(after)].filter(([h, n]) => n > 1 && n > (was.get(h) || 0)).map(([h]) => h);
    if (bad.length) throw Error(`날짜·사건 제목이 같은 사건 일지 블록이 하나 더 생겨 저장하지 않았습니다: ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? ` 외 ${bad.length - 5}개` : ''}. 날짜·사건 제목을 똑같이 쓴 블록은 같은 블록으로 봅니다. 다른 사건이면 한쪽의 날짜나 사건 제목을 다르게 쓰고, 같은 사건이면 이미 있는 블록에 내용을 보태 주세요.`);
  }
  function openRawLog() {
    const was = RP.logTextOf(mem());
    sheet('사건 일지 원문 편집', '원문을 통째로 고쳐요 · 저장하면 섹션·블록을 다시 나눠요', ta('rmText', was, 16, 'rph-guide-text'), FOOT('저장'), () => {
      if (RP.logTextOf(mem()) !== was) throw changed();
      const text = $('rmText').value;
      const plain = (list) => list.map((b) => ({ heading: b.heading }));
      guardSame(plain(O.readLog(was)), plain(O.readLog(text)));
      if (text !== $('rmText').defaultValue) app.S.markDeleted(ctx.room, { cards: RP.writeLogText(mem(), text) });
    });
  }
  function openLog(id) {
    const b = findBlock(id);
    if (!b) return repaint();
    const was = b.raw;
    const date = b.isUnknown ? UNKNOWN : b.fullDate;
    sheet(
      '사건 일지 블록 편집',
      '날짜와 사건 제목이 같으면 같은 블록으로 봐요',
      `<div class="rm-grid2">${field('날짜', inp('rmDate', date))}${field('사건 제목', inp('rmTitle', b.title))}</div>${field('본문', ta('rmText', b.body, 8))}${check('rmPin', '항상 호출', b.c.pinned, '관련도와 상관없이 매번 넣음')}${check('rmEx', '자동 호출에서 제외', isEx(b.c), '직접 고를 때만 들어감')}`,
      FOOT('저장', DEL),
      () => {
        const now = findBlock(id);
        if (!now || now.raw !== was) throw changed();
        const body = trim($('rmText').value);
        if (!body) throw Error('본문을 적어 주세요.');
        const same = trim($('rmDate').value) === date && trim($('rmTitle').value) === b.title;
        const heading = same ? b.heading : CH.header(trim($('rmDate').value) || UNKNOWN, trim($('rmTitle').value) || '사건');
        const read = O.readLog(`${heading}\n${body}`);
        if (read.length !== 1) throw Error('날짜 형식을 확인해 주세요. 예: 2026년 9월 18일');
        guardSame(blocks(), blocks().map((x) => (x.id === id ? { heading } : x)));
        setCard(now.c, same ? now.c.title : O.heading(read[0].date, read[0].title), body);
        setFlags(now.c, { pin: $('rmPin').checked, ex: $('rmEx').checked, man: now.c.manual });
      }
    );
    $('rmPin').onchange = () => { if ($('rmPin').checked) $('rmEx').checked = false; };
    $('rmEx').onchange = () => { if ($('rmEx').checked) $('rmPin').checked = false; };
    drop(() => dropLog(id, false));
  }
  async function dropLog(id, paint = true) {
    const b = findBlock(id);
    if (!b || !confirm(DROP_ASK)) return false;
    mem().summaryCards = mem().summaryCards.filter((c) => c !== b.c);
    app.S.markDeleted(ctx.room, { cards: [b.c] });
    await commit('삭제했어요.');
    if (paint) repaint();
    return true;
  }

  function openPick() {
    const list = blocks();
    if (!list.length) return app.toast('날짜 블록이 없습니다.', 'warn');
    const flags = new Map(list.map((b) => [b.id, { man: Boolean(b.c.manual), pin: Boolean(b.c.pinned), ex: isEx(b.c) }]));
    const was = JSON.stringify(list.map((b) => b.raw));
    const opened = new Set();
    const groups = new Map();
    for (const b of list) {
      const k = b.isUnknown ? UNKNOWN : (String(b.date).match(/^(.*?\d+월)/) || [0, b.date])[1];
      groups.set(k, [...(groups.get(k) || []), b]);
    }
    const choice = (b, k, label) => `<button type="button" class="rm-choice ${flags.get(b.id)[k] ? 'is-on' : ''}" data-pick="${esc(b.id)}" data-k="${k}" aria-pressed="${flags.get(b.id)[k]}"><i></i>${label}</button>`;
    const body = () => {
      const sel = list.filter((b) => flags.get(b.id).man);
      return `<div class="rm-status">직접 선택 <b>${sel.length}개</b> · ${fmt(sel.reduce((n, b) => n + b.size, 0))}자 · ${fmt(ctx.cap)}자 안에서는 제외하지 않은 후보를 모두 넣고, 넘으면 골라 넣어요.</div>${[...groups]
        .map(([m, bs]) => `<details class="rm-fold"${opened.has(m) ? ' open' : ''}><summary data-month="${esc(m)}"><b>${esc(m)}</b>&nbsp;<span class="rm-muted">${bs.length}블록</span>${CHEV}</summary>${opened.has(m) ? `<div>${bs.map((b) => `<div class="rm-pickrow"><span class="rm-t" title="${esc(b.title)}"><b>${esc(b.title)}</b><small>${b.isUnknown ? '날짜 미상 · ' : ''}${fmt(b.size)}자 · ${esc(b.body.slice(0, 60))}</small></span><div>${choice(b, 'man', '직접 선택')}${choice(b, 'pin', '항상 호출')}${choice(b, 'ex', '자동 제외')}</div></div>`).join('')}</div>` : ''}</details>`)
        .join('')}`;
    };
    sheet('전달할 일지 고르기', '직접 선택은 이번 전달만 · 항상 호출·자동 제외는 계속 유지', '<div id="rmPick"></div>', FOOT('적용', '<button type="button" class="btn" id="rmClear">직접 선택 전체 해제</button>'), () => {
      const now = blocks();
      if (JSON.stringify(now.map((b) => b.raw)) !== was) throw changed();
      now.forEach((b) => setFlags(b.c, flags.get(b.id)));
      return '전달할 일지를 저장했어요.';
    });
    const box = $('rmPick');
    const paint = () => { box.innerHTML = body(); };
    paint();
    box.onclick = (e) => {
      const m = e.target.closest('[data-month]');
      if (m) { e.preventDefault(); const k = m.dataset.month; opened.has(k) ? opened.delete(k) : opened.add(k); return paint(); }
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      const r = flags.get(b.dataset.pick), k = b.dataset.k;
      r[k] = !r[k];
      if (r[k] && k === 'pin') r.ex = false;
      if (r[k] && k === 'ex') r.pin = false;
      paint();
    };
    $('rmClear').onclick = () => { flags.forEach((r) => { r.man = false; }); paint(); };
  }

  function openNorm() {
    const list = blocks();
    const was = JSON.stringify(list.map((b) => b.raw));
    const rows = list.filter((b) => !b.isSpecialDate && !b.isYearOnly);
    if (!rows.length) return app.toast('날짜 블록이 없습니다.', 'warn');
    const num = (k, v, ph) => `<input class="inp" type="text" inputmode="numeric" data-dn="${k}" value="${esc(v || '')}" placeholder="${ph}" aria-label="${ph}">`;
    sheet(
      '날짜 표기 정리',
      '월·일만 있는 블록에 연도를 붙이거나 날짜를 고쳐요',
      `<div class="rm-status rm-dnall"><span>선택한 블록에 연도 한 번에</span><input class="inp" id="rmYear" type="text" inputmode="numeric" placeholder="연도" aria-label="연도">년 <button type="button" class="btn" id="rmYearGo">선택 항목에 적용</button><button type="button" class="btn" id="rmAll">전체 선택</button><button type="button" class="btn" id="rmNone">선택 해제</button></div>
       ${rows.map((b) => `<div class="rm-dn" data-row="${esc(b.id)}"><label><input type="checkbox" data-dn="sel" aria-label="${esc(b.title)} 선택"><span class="rm-t"><b>${esc(b.title)}</b><small>현재 · ${esc(b.date)}</small></span></label><span class="rm-dn-in">${num('y', b.year, '연')}${num('m', b.month, '월')}${num('d', b.day, '일')}</span></div>`).join('')}`,
      FOOT('날짜 수정 적용'),
      () => applyNorm(was)
    );
    const els = [...document.querySelectorAll('.rm-dn')];
    const at = (el, k) => el.querySelector(`[data-dn="${k}"]`);
    $('rmAll').onclick = () => els.forEach((el) => { at(el, 'sel').checked = true; });
    $('rmNone').onclick = () => els.forEach((el) => { at(el, 'sel').checked = false; });
    $('rmYearGo').onclick = () => {
      const y = trim($('rmYear').value);
      if (!y) return app.toast('연도를 입력해 주세요.', 'warn');
      const on = els.filter((el) => at(el, 'sel').checked && trim(at(el, 'm').value));
      on.forEach((el) => { at(el, 'y').value = y; });
      app.toast(on.length ? `${on.length}개에 ${y}년을 넣었어요 · 적용을 눌러야 저장` : '선택한 날짜 블록이 없어요.', on.length ? undefined : 'warn');
    };
  }
  function applyNorm(was) {
    const list = blocks();
    if (JSON.stringify(list.map((b) => b.raw)) !== was) throw changed();
    const next = new Map();
    for (const el of document.querySelectorAll('.rm-dn')) {
      const b = list.find((x) => x.id === el.dataset.row);
      const v = (k) => trim(el.querySelector(`[data-dn="${k}"]`).value);
      const y = v('y') ? Number(v('y')) : null, m = Number(v('m')), d = Number(v('d'));
      if (b.isUnknown && !y && !m && !d) continue;
      if (b.isUnknown && y === null) throw Error('날짜 미상 블록은 연도까지 입력해야 합니다.');
      if (y !== null && (!Number.isInteger(y) || y < 1 || y > 999999)) throw Error('연도는 1~999999로 입력해 주세요.');
      if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > new Date(y || 2000, m, 0).getDate()) throw Error('올바른 월과 일을 입력해 주세요.');
      if (y === (b.year || null) && m === b.month && d === b.day) continue;
      const date = `${y ? `${y}년 ` : ''}${m}월 ${d}일`;
      next.set(b, { date, heading: CH.header(date, b.title) });
    }
    if (!next.size) { app.toast('변경된 날짜가 없습니다.'); return null; }
    // 날짜와 제목이 다른 블록과 똑같아지는 것은 그대로 둔다
    const left = new Set();
    for (let again = true; again; ) {
      again = false;
      const at = new Map();
      const put = (h, b) => at.set(h, [...(at.get(h) || []), b]);
      list.forEach((b) => put(next.has(b) && !left.has(b) ? next.get(b).heading : b.heading, b));
      for (const g of at.values()) {
        const stay = g.find((b) => !next.has(b) || left.has(b)) || g[0];
        for (const b of g) if (b !== stay && next.has(b) && !left.has(b)) { left.add(b); again = true; }
      }
    }
    const done = [...next].filter(([b]) => !left.has(b));
    done.forEach(([b, n]) => setCard(b.c, O.heading(n.date, b.title), trim(b.c.summary)));
    if (left.size) {
      const names = [...left].map((b) => `${b.heading} → ${next.get(b).heading}`);
      app.toast(`날짜 표기 정리: 다른 블록과 날짜·사건 제목이 똑같아지는 ${left.size}개 블록은 그대로 두었습니다. ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` 외 ${names.length - 5}개` : ''}. 같은 사건이면 ${left.size > 1 ? '겹치는 블록끼리' : '두 블록을'} 직접 합쳐 주세요.`, 'warn');
      if (!done.length) return null;
    }
    return '날짜 표기를 정리했습니다.';
  }

  function openDedupe() {
    const groups = duplicates(blocks());
    if (!groups.length) return app.toast('중복 날짜가 없습니다.');
    const was = JSON.stringify(blocks().map((b) => b.raw));
    sheet(
      '중복 날짜 정리',
      '같은 날짜에 블록이 여러 개입니다 · 남길 블록을 고르고 필요하면 합친 내용으로 고치세요',
      `${groups
        .map((g, gi) => `${head(g[0].date, `${g.length}블록`)}${g.map((b, i) => `<div class="rm-dd"><label><input type="radio" name="rmDd${gi}" value="${esc(b.id)}" ${i === g.length - 1 ? 'checked' : ''}><span class="rm-t"><b>${esc(b.title)}</b><small>${fmt(b.size)}자</small></span></label>${ta(`rmDd_${gi}_${i}`, b.raw, 5)}</div>`).join('')}`)
        .join('')}<div class="rm-status">고르지 않은 블록은 지워져요. 두 사건이 모두 중요하면 남길 블록 본문에 합쳐 적어 주세요.</div>`,
      FOOT('선택한 블록으로 정리'),
      () => {
        if (JSON.stringify(blocks().map((b) => b.raw)) !== was) throw changed();
        const plan = groups.map((g, gi) => {
          const i = g.findIndex((b) => b.id === document.querySelector(`[name="rmDd${gi}"]:checked`)?.value);
          const text = i < 0 ? '' : trim($(`rmDd_${gi}_${i}`).value);
          if (!text) throw Error('남길 로그 내용을 입력해 주세요.');
          const read = O.readLog(text);
          if (read.length !== 1 || !read[0].body) throw Error('날짜 형식을 확인해 주세요. 예: [2026년 9월 18일｜사건 제목] 아래에 본문');
          return { g, keep: g[i], read: read[0], same: text === trim(g[i].raw) };
        });
        const gone = [];
        for (const { g, keep, read, same } of plan) {
          if (!same) setCard(keep.c, O.heading(read.date, read.title), read.body);
          gone.push(...g.filter((b) => b !== keep).map((b) => b.c));
        }
        mem().summaryCards = mem().summaryCards.filter((c) => !gone.includes(c));
        app.S.markDeleted(ctx.room, { cards: gone });
        return '중복 사건 일지를 정리했습니다.';
      }
    );
  }

  // ---------- 달력 ----------
  function openCalendar() {
    const rows = blocks();
    const valid = (r) => !r.isSpecialDate && !r.isCustomDate && Number.isInteger(r.year) && r.year > 0;
    const dated = (r) => valid(r) && r.month && r.day;
    const years = [...new Set(rows.filter(valid).map((r) => r.year))].sort((a, b) => a - b);
    const byDate = (a, b) => a.year - b.year || a.month - b.month || a.day - b.day;
    const st = (r) => (why(r) === 'in' ? 'inj' : 'off');
    const item = (r, i, chip) => `<details class="lc" style="--i:${i}"><summary><span class="lc-t">${chip ? `<span class="lc-d">${esc(r.isUnknown ? UNKNOWN : r.fullDate)}</span>` : ''}${esc(r.title)}</span><span class="rm-state ${WHY[why(r)][1]}"><i></i>${WHY[why(r)][0]}</span>${CHEV}${r.body ? `<span class="lc-x">${esc(r.body)}</span>` : ''}</summary><div class="lc-b">${r.body ? esc(r.body) : '본문 없음'}</div></details>`;
    const other = rows.filter((r) => !dated(r));
    const kind = (r) => (r.isUnknown ? UNKNOWN : r.isCustomDate ? '작품 고유 표기' : r.isSpecialDate ? '연호·기원전' : r.isYearOnly ? '연도만' : r.month && r.day ? '월·일만 (연도 없음)' : '기타');
    const kinds = new Map();
    other.forEach((r) => kinds.set(kind(r), [...(kinds.get(kind(r)) || []), r]));
    sheet(
      '사건 일지 달력',
      `카드 ${rows.length}개`,
      `<div class="rm-cal"><div><div class="cal"><div class="yr"><button type="button" class="btn" data-go="prev" aria-label="이전 연도">‹</button><button type="button" class="yr-b" data-go="years" aria-haspopup="true"></button><button type="button" class="btn" data-go="next" aria-label="다음 연도">›</button><span style="flex:1"></span><button type="button" class="btn" data-go="first">처음</button><button type="button" class="btn" data-go="last">최신</button></div><div class="ypop" hidden></div><div class="months"></div><div class="wk"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div><div class="grid"></div><div class="legend"><span><i style="background:var(--c-log)"></i>기록 양</span><span><i style="background:var(--cs-ok)"></i>전달 중</span></div></div><div class="ystat"></div></div>
        <div><div class="dayh"><b></b><span></span></div><div class="day-cards"></div>${other.length ? `<details class="nodate"><summary>날짜가 정확하지 않은 기록 ${other.length}개${CHEV}</summary><div class="nd-in">${[...kinds].map(([k, rs]) => `<div class="ndg-h">${k}<span>${rs.length}</span></div>${rs.map((r, i) => item(r, Math.min(i, 10), true)).join('')}`).join('')}</div></details>` : ''}</div></div>`,
      '<button type="button" class="btn" data-close-modal>닫기</button>'
    );
    const box = document.querySelector('.rm-cal');
    const q = (s) => box.querySelector(s);
    if (!years.length) {
      q('.cal').innerHTML = '<p class="rm-empty">연·월·일이 모두 적힌 사건 일지가 아직 없어요.</p>';
      if (q('.nodate')) q('.nodate').open = true;
      return;
    }
    let y = 0, m = 1, day = 0;
    const go = (year, which) => {
      const rs = rows.filter((r) => dated(r) && r.year === year).sort(byDate), r = which === 'first' ? rs[0] : rs[rs.length - 1];
      y = year; m = r?.month || 1; day = r?.day || 0;
      paint(true);
    };
    const pop = q('.ypop');
    function paint(regrid) {
      const yr = rows.filter((r) => dated(r) && r.year === y), mon = yr.filter((r) => r.month === m);
      q('.yr-b').innerHTML = `${y}년${CHEV}`;
      q('[data-go="prev"]').disabled = years.indexOf(y) <= 0;
      q('[data-go="next"]').disabled = years.indexOf(y) >= years.length - 1;
      pop.innerHTML = years.map((v) => `<button type="button" data-y="${v}" class="${v === y ? 'sel' : ''}">${v}년<small>${rows.filter((r) => dated(r) && r.year === v).length}개</small></button>`).join('');
      q('.months').innerHTML = range(1, 12).map((i) => { const has = yr.some((r) => r.month === i); return `<button type="button" data-m="${i}" class="${has ? 'has' : ''} ${m === i ? 'sel' : ''}" ${has ? '' : 'disabled'}>${i}</button>`; }).join('');
      const dt = new Date(0);
      dt.setUTCFullYear(y, m - 1, 1);
      const first = dt.getUTCDay();
      dt.setUTCFullYear(y, m, 0);
      const last = dt.getUTCDate();
      q('.grid').innerHTML = '<button type="button" class="e" disabled tabindex="-1"></button>'.repeat(first) + range(1, last).map((i) => {
        const rs = mon.filter((r) => r.day === i), n = rs.length;
        return `<button type="button" data-d="${i}" style="--i:${regrid ? i : 0};--lv:${Math.min(n, 4)}" class="${n ? 'has' : ''} ${rs.some((r) => st(r) === 'inj') ? 'inj' : ''} ${n && i === day ? 'sel' : ''}" ${n ? '' : 'disabled'} aria-label="${y}년 ${m}월 ${i}일 · 카드 ${n}개"><span>${i}</span><span class="dots">${'<i></i>'.repeat(Math.min(n, 3))}</span></button>`;
      }).join('');
      q('.ystat').innerHTML = `<span>${y}년 기록 ${new Set(yr.map((r) => r.month * 100 + r.day)).size}일</span><span>카드 ${yr.length}개</span><span>전달 중 ${yr.filter((r) => st(r) === 'inj').length}개</span>`;
      const sel = mon.filter((r) => r.day === day);
      q('.dayh b').textContent = day ? `${y}년 ${m}월 ${day}일` : `${y}년 ${m}월`;
      q('.dayh span').textContent = day ? `카드 ${sel.length}개` : '';
      q('.day-cards').innerHTML = sel.map((r, i) => item(r, i, false)).join('') || '<p class="rm-empty">이 날짜의 카드가 없어요.</p>';
    }
    box.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const a = b.dataset;
      if (a.go === 'years') pop.hidden = !pop.hidden;
      else if (a.go) go({ prev: years[years.indexOf(y) - 1], next: years[years.indexOf(y) + 1], first: years[0], last: years[years.length - 1] }[a.go], a.go === 'first' ? 'first' : 'last');
      else if (a.y) { pop.hidden = true; go(Number(a.y), 'last'); }
      else if (a.m) { m = Number(a.m); day = rows.filter((r) => dated(r) && r.year === y && r.month === m).sort(byDate)[0]?.day || 0; paint(true); }
      else if (a.d) { day = Number(a.d); paint(false); }
    };
    go(years[years.length - 1], 'last');
  }

  // ---------- 연표 창 ----------
  function openTimeline(id) {
    const at = id ? tlIndex(id) : -1;
    const old = rowsOf()[at];
    if (id && !old) return repaint();
    const was = JSON.stringify(rowsOf());
    const others = rowsOf().filter((c) => c !== old);
    const pos = old ? at : others.length;
    sheet(
      old ? '연표 카드 편집' : '연표 카드 직접 추가',
      old ? (isMine(old) ? '직접 관리하는 카드예요. AI가 내용을 바꾸지 않아요.' : '고치면 직접 관리하는 카드가 되어 AI가 내용을 바꾸지 않아요.') : '직접 추가한 카드는 AI가 고치지 않아요.',
      `<div class="rm-grid2">${field('때', inp('rmWhen', old ? whenOf(old) : '', '예: 3월 2일 · 제국력 312년 봄 · 날짜 미상'))}${field('위치', `<select class="inp" id="rmPos"><option value="0" ${pos === 0 ? 'selected' : ''}>맨 앞</option>${others.map((c, k) => `<option value="${k + 1}" ${pos === k + 1 ? 'selected' : ''}>「${esc(c.title)}」 뒤</option>`).join('')}</select>`)}</div>
       ${field('제목', inp('rmTitle', old?.title || '', '12자 안팎'))}${field('계기; 바뀐 것', ta('rmLine', old ? lineOf(old) : '', 2))}${field('관련 이름', inp('rmNames', shownNames(old?.names).join(', '), '쉼표로 구분'))}`,
      FOOT('저장', old ? `${DEL}${isMine(old) ? '<button type="button" class="btn" id="rmFree">보호 해제</button>' : ''}` : ''),
      () => {
        if (JSON.stringify(rowsOf()) !== was) throw changed();
        const flat = TL.flat;
        // 원본보다 긴 글이 이미 들어 있으면 고치지 않은 칸은 자르지 않는다
        const keep = (v, max, now) => (flat(v) === flat(now) ? now : TL.cut(flat(v), max));
        const title = keep($('rmTitle').value, TL.TITLE_CHARS, String(old?.title || ''));
        if (!trim(title)) throw Error('제목을 입력해 주세요.');
        const value = {
          when: flat($('rmWhen').value) === (old ? whenOf(old) : null) ? old.when : flat($('rmWhen').value),
          title,
          line: keep($('rmLine').value, TL.LINE_CHARS, old ? lineOf(old) : ''),
          names: $('rmNames').value === $('rmNames').defaultValue && old ? arr(old.names) : [...new Set($('rmNames').value.split(/[,;|、\n]/).map(flat).filter(Boolean))].slice(0, TL.NAME_MAX),
        };
        const key = (c) => JSON.stringify([trim(c.when), c.title, lineOf(c), arr(c.names)]);
        const same = old && key(old) === key(value);
        const turn = RP.countConfirmedRoomTurns(ctx.room);
        const c = old ? { ...old, ...(same ? {} : { ...value, userEdited: true, updatedTurn: turn }) } : { id: app.uid('tl'), round: '', ...value, enabled: true, pinned: false, userEdited: true, updatedTurn: turn };
        const p = Number($('rmPos').value);
        if (!old || p !== at) c.round = trim(others[p > 0 ? p - 1 : 0]?.round);
        const next = [...others.slice(0, p), c, ...others.slice(p)];
        setTimeline(old && p === at ? next : TL.compact(next.map((x) => ({ ...x, round: trim(x.round) }))));
        ui.tlSel = { kind: 'band', id: String(c.id) };
        ui.tlScroll = true;
      }
    );
    if (!old) return;
    drop(() => dropTimeline(id));
    if ($('rmFree')) $('rmFree').onclick = async () => { await app.closeModal({ force: true }); ACT.tlRelease(id); };
  }
  async function dropTimeline(id) {
    const i = tlIndex(id);
    if (i < 0 || !confirm('이 연표 카드를 삭제할까요?\n연표 목록에서만 지워지며 실제 RP 대화는 삭제하지 않아요.')) return false;
    setTimeline(TL.compact(rowsOf().filter((_, j) => j !== i).map((c) => ({ ...c, round: trim(c.round) }))));
    await commit('삭제했어요.');
    return true;
  }
  // 여러 줄을 한 번에 고친다. 그대로 둔 줄은 이름과 전달 상태까지 그대로 남는다
  function openRawTimeline() {
    const was = JSON.stringify(rowsOf());
    const textOf = (c) => RP.formatTimelineToText([{ ...c, enabled: true }]);
    sheet('연표 원문 편집', '한 줄에 카드 한 장 · [회차 / 때] 제목 : 계기; 바뀐 것', ta('rmText', rowsOf().map(textOf).filter(Boolean).join('\n'), 14, 'rph-guide-text'), FOOT('저장'), () => {
      if (JSON.stringify(rowsOf()) !== was) throw changed();
      const free = [...rowsOf()];
      const take = (test) => { const i = free.findIndex(test); return i < 0 ? null : free.splice(i, 1)[0]; };
      const read = $('rmText').value.split('\n').map(trim).filter(Boolean).map((l) => RP.parseTimelineTextToList(l)[0]);
      const kept = read.map((r) => take((c) => textOf(c) === textOf(r)));
      const turn = RP.countConfirmedRoomTurns(ctx.room);
      setTimeline(read.map((r, i) => {
        if (kept[i]) return kept[i];
        const c = take((x) => x.title === r.title) || take((x) => whenOf(x) === r.when && lineOf(x) === r.line);
        return { enabled: true, pinned: false, names: [], ...c, id: c?.id || app.uid('tl'), round: r.round, when: r.when, title: r.title, line: r.line, userEdited: true, updatedTurn: turn };
      }));
    });
  }

  // ==================== 바깥에서 쓰는 것 ====================
  function html(next) {
    ctx = next;
    if (ui?.roomId !== ctx.room.id) ui = freshUi(ctx.room.id);
    sentNow = null;
    return `<div id="rphMemDiff"></div><div class="rph-mem" id="rphMemPane">${inner()}</div>`;
  }
  function bind() {
    const p = pane();
    if (!p) return;
    const onClick = (e) => {
      const b = e.target.closest('[data-mem]');
      if (!b) return;
      e.preventDefault(); // summary가 스스로 열고 닫지 않게 한다
      Promise.resolve(ACT[b.dataset.mem](b.dataset.arg)).catch((err) => app.toast(err.message, 'warn'));
    };
    p.onclick = onClick;
    $('rphMemDiff').onclick = onClick;
    wireStatic();
    if (ctx.sub === 'timeline') { wireTimeline(p); afterTimeline(); }
    diffStrip().catch((e) => console.warn('[RP 도우미] 정리 전후 비교', e));
  }
  const kit = { $, esc, trim, arr, fmt, CHEV, btn, tag, empty, match, sendSwitch, field, inp, ta, check, FOOT, DEL, sheet: openSheet };
  // 인물 모아보기가 쓴다. 이 탭이 열려 있지 않아도 방만 넘기면 읽는다
  function recordsOf(room) {
    const was = [ctx, chart];
    ctx = { ...ctx, room };
    try { chart = makeChart(); return records(); } finally { [ctx, chart] = was; }
  }
  async function openRecord(r, jump) {
    const pack = r.k === '자료집';
    if (pack) return global.DearestRphLore.act('enEdit', r.id, jump);
    await jump(r.tab, r.sub);
    const open = { '현재 상황': openState, '사건 일지': openLog, 연표: openTimeline }[r.k];
    if (open) open(r.id);
  }
  global.DearestRphMemory = { kit, records: recordsOf, openRecord, use: (tools) => { app = tools; }, html, bind };
})(window);
