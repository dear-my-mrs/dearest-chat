/* 원본 RP 도우미의 인물 탭: 인물 · 아는 사실, 호칭·말투, 관계·감정선, 캐릭터, 검토, 모아보기, 관계도.
   app.js가 use()로 화면 도구를, html()로 지금 방을 넘겨 준다. 자료집 탭도 여기의 보류 제안 목록(held)을 같이 쓴다. */
(function (global) {
  'use strict';

  const C = global.DearestRphCog;
  const P = C.originals;
  const H = P.held;
  const RP = global.DearestRpHelper;
  const LP = global.DearestLorePacks;
  const O = global.DearestOrganizer;
  const { $, esc, trim, arr, fmt, CHEV, btn, tag, empty, match, sendSwitch, field, inp, ta, check, FOOT, DEL, sheet: openSheet } = global.DearestRphMemory.kit;
  const FACT = { identity: '정체', plan: '계획', event: '사건', relationship: '관계', location: '장소', object: '물건', secret: '비밀', other: '기타' };
  const KNOW = { aware: '알고 있음', knowsPart: '일부만 앎', suspects: '의심', heardOnly: '전해 들음', denies: '부정', misbelieves: '오해', forgot: '잊음', unaware: '모름', unverified: '확인 안 됨' };
  const NOTE_PH = { misbelieves: '믿는 내용', knowsPart: '접한 부분' };
  const REG = { honorific: '존댓말', banmal: '반말', mixed: '상황별 혼용', other: '기타' };
  const REG_IN = { formal: 'honorific', casual: 'banmal', ...Object.fromEntries(Object.keys(REG).map((k) => [k, k])) };
  const MODE = [['auto', '자동'], ['always', '항상'], ['exclude', '제외']];
  const UNLOCK = '지금은 AI가 내용을 바꾸지 않아요. 풀면 AI가 다시 고치거나 지울 수 있어요.';
  const CHANGED = '편집 중 내용이 바뀌었습니다. 다시 열어 주세요.';
  const HELD_PAGE = 30;
  const fold = C.originals.fold;
  const regCode = (v) => Object.keys(REG).find((k) => REG[k] === O.registerLabel(v)) || 'other';
  const words = (v) => [...new Set(String(v || '').split(/[,，]/).map(trim).filter(Boolean))];
  const options = (rows, on) => rows.map(([k, l]) => `<option value="${esc(k)}" ${String(on) === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const select = (id, rows, on) => `<select class="inp" id="${id}">${options(rows, on)}</select>`;
  const clone = (v) => JSON.parse(JSON.stringify(v ?? null));

  let app = null; // { state, S, openModal, closeModal, toast, download }
  let ctx = null; // { room, story, persona, title, flags, masterOn, sub, save, setSub, jump, scene, setRoster, run, fill }
  let ui = null; // 펼친 것, 찾던 말
  let cog = null; // 지금 기억을 원본 모양으로 바꾼 것. 그릴 때마다 새로 만든다

  const pane = () => $('rphPeoplePane');
  const mem = () => ctx.room.rpMemory;
  const sending = (flag) => ctx.masterOn && ctx.flags.useRelations && ctx.flags[flag];

  // ==================== 보류 제안 (인물 탭과 자료집 탭이 같이 쓴다) ====================
  // env(): { room, ui, app, cog, loreIds, commit, repaint }
  function heldKit(env) {
    const m = () => env().room.rpMemory;
    const orphan = (d, r) => C.orphan(m(), d, r, { loreIds: env().loreIds });
    function header(d, title = '보류 제안') {
      const n = (d === 'C' ? C.live(m(), d).filter((r) => H.isHeld('C', r)) : C.live(m(), d)).length, q = C.queue(m(), d).length;
      if (!n && !q) return '';
      const why = q ? C.queueWhy(m(), d) : '';
      return `<section class="rm-why"><div class="rm-bar"><b class="rm-grow">${title} ${fmt(n)}건</b>${C.usage(m(), d) >= 0.5 ? tag('정리 권장', 'warn') : ''}${d === 'F' && n ? btn('목록 비우기', 'heldDrop', JSON.stringify([d, '*'])) : ''}</div>${n ? '<span>아직 전달·AI 기억에 반영되지 않은 제안이에요.</span>' : ''}${q ? `<div class="rm-bar"><span class="rm-grow">대기 ${fmt(q)}건 · 장부 용량 초과로 보관 중(전달·AI 0자)</span>${btn('대기열 보기', 'heldQueue', d)}</div>${why ? `<span>${esc(why)}</span>` : ''}` : ''}</section>`;
    }
    function body(d, r) {
      const v = H.heldView(d, r), p = v.proposal, cg = env().cog, rows = [];
      const add = (label, value) => { const t = trim(value); if (t) rows.push(`<div><span>${esc(label)}</span><p>${esc(t)}</p></div>`); };
      const auto = /^auto-fact-/.test(String(r.reason || ''));
      if (d === 'F') {
        add('종류 · 제목', `${LP.typeLabel(p.type)} · ${p.title || ''}`);
        add('고정 제안', p.anchor ? '켜기' : '끄기');
        add('별칭', arr(p.aliases).join(' · '));
        add('검색어', arr(p.keywords).join(' · '));
        add('제안 전문', p.full);
        add('짧은 요약', p.compact);
        add('한 줄 요약', p.micro);
      } else if (d === 'A') {
        const c = v.checked || {};
        add('현재 관계 제안', c.current);
        add('새 전환', c.milestone);
        add('남은 쟁점', [{ keep: '기존 유지', clear: '해제', replace: '교체' }[c.unresolvedAction], c.unresolved].filter(Boolean).join(' · '));
        add('근거', arr(c.evidence).map((e) => [e.role === 'user' ? 'USER' : e.role === 'assistant' ? 'CHAR/서술' : '', e.quote].filter(Boolean).join(' · ')).join('\n\n'));
      } else {
        const q = r.payload || {};
        const text = (id) => cg.facts.find((f) => f.id === id)?.content;
        const who = (id) => cg.actors.filter((a) => !a.archived && P.know.of(cg.state, a.id, id) === 'aware').map((a) => a.name).join(' · ');
        add(auto ? '설명' : '변경 제안', P.review.text(r, cg));
        if (r.reason === 'auto-fact-rewrite') { add('옛 인지 본문', p.content); add('옛 인지를 아는 인물', who(q.fact_id)); add('새 인지 본문', text(q.new_fact_id)); add('새 인지를 아는 인물', who(q.new_fact_id)); }
        else if (r.reason === 'auto-fact-same-title') { add('새 인지 본문', p.content); add('새 인지를 아는 인물', who(q.fact_id)); add('기존 인지 본문', text(q.target_fact_id)); add('기존 인지를 아는 인물', who(q.target_fact_id)); }
        else if (r.kind === 'speech') add('호칭·말투 제안', [p.address, REG[REG_IN[p.register]] || p.register, p.note].filter(Boolean).join('\n'));
        else add('인지 본문 제안', p.content);
        add('제안 묶음', r.group);
      }
      const key = `held-raw-${r.id}`, open = env().ui.open.has(key);
      return `<div class="rm-held">${rows.join('')}</div>${foldBox(env().ui, key, '원본 제안 전체', () => `<pre class="rm-pre">${esc(JSON.stringify(auto ? r.payload || {} : p, null, 2))}</pre>`, open)}`;
    }
    function row(d, r, key) {
      const v = H.heldView(d, r), open = env().ui.open.has(key), id = trim(r.sourceMessageId);
      let acts = '';
      if (d === 'A') acts = btn('반영', 'heldRel', r.id);
      if (d === 'C') {
        const a = P.review.action(r, env().cog);
        acts = r.kind === 'speech' ? btn('호칭·말투 편집으로', 'rvSpeech', r.id) : a.mode === 'accept' ? btn(a.label, 'rvAccept', r.id, '', id ? '' : ' disabled') : btn('확인하기', 'rvOpen', r.id);
      }
      acts += d === 'C' ? btn('이 후보 제외', 'rvDismiss', r.id) : btn(d === 'A' ? '폐기' : '확인 완료', 'heldDrop', JSON.stringify([d, r.id]));
      const date = Number.isFinite(Number(v.at)) ? new Date(v.at).toLocaleString('ko-KR') : '날짜 없음';
      return `<div class="rm-card"><details data-key="${esc(key)}"${open ? ' open' : ''}><summary class="rm-card-head" data-mem="fold" data-arg="${esc(key)}"><span class="rm-t"><b>${esc(v.targetText || v.proposal.title || '보류 제안')}</b><small>${esc(v.reasonLabel)}</small></span>${CHEV}</summary>${open ? `<div class="rm-body"><p class="rm-muted">${esc([date, v.sourceLabel || '출처 없음', orphan(d, r) ? '대상 없음' : ''].filter(Boolean).join(' · '))}\n${id ? `기준 메시지 · ${esc(id)}` : `기준 메시지 없음${d === 'C' ? ' · 제외 후 직접 편집' : ''}`}</p>${body(d, r)}</div>` : ''}</details><div class="rm-actions rm-foot">${acts}</div></div>`;
    }
    function list(d, rows, key) {
      const limit = env().ui.limits[key] || HELD_PAGE;
      const sorted = [...rows].sort((a, b) => Number(b.at || 0) - Number(a.at || 0));
      return sorted.slice(0, limit).map((r) => row(d, r, `${key}-${r.id}`)).join('') + (rows.length > limit ? btn(`더 보기 · ${fmt(rows.length - limit)}건 남음`, 'heldMore', key) : '');
    }
    const section = (title, sub, html) => `<div class="rm-date"><b>${esc(title)}</b><small>${esc(sub)}</small></div>${html}`;
    function lore() {
      const rows = C.live(m(), 'F'), groups = new Map(), lost = [];
      for (const r of [...rows].sort((a, b) => Number(b.at || 0) - Number(a.at || 0))) {
        if (orphan('F', r)) { lost.push(r); continue; }
        const t = trim(r.target?.protectedTitle) || '보호 자료';
        groups.set(t, [...(groups.get(t) || []), r]);
      }
      return header('F', '보호 카드 변경 제안') + [...groups].map(([t, l], i) => section(t, `${l.length}건`, list('F', l, `held-f-${i}`))).join('') + (lost.length ? section('대상 없음', '보호 카드가 없는 보류 제안', list('F', lost, 'held-f-orphan')) : '');
    }
    const ACT = {
      heldMore(key) { env().ui.limits[key] = (env().ui.limits[key] || HELD_PAGE) + HELD_PAGE; env().repaint(); },
      async heldDrop(arg) {
        const [d, id] = JSON.parse(arg);
        const recs = C.live(m(), d).filter((r) => id === '*' || String(r.id) === id);
        if (!recs.length) return env().repaint();
        if (!confirm(id === '*' ? `보류 제안 ${recs.length}건을 모두 확인 완료할까요?` : `이 보류 제안을 ${d === 'A' ? '폐기' : '확인 완료'}할까요?`)) return;
        C.settle(m(), d, recs, 'dismissed');
        await env().commit('보류 제안을 정리했습니다.');
      },
      heldQueue: openQueue,
    };
    function openQueue(d) {
      const { app: tools, ui: u } = env();
      const label = { A: '관계', C: '인지·호칭', F: '자료집' }[d];
      const picked = new Set();
      openSheet(tools, 'rph-held', `${label} 보류 대기열`, '장부 용량을 넘어 별도로 보관한 제안이에요. 기억 전달과 AI 입력에는 들어가지 않아요.', '<div class="rm-bar"><span class="rm-grow" id="rmCount"></span><div class="rm-acts"><button type="button" class="btn sm" data-q="all">전체 선택</button><button type="button" class="btn sm" data-q="none">선택 해제</button></div></div><div id="rmList"></div>', '<button type="button" class="btn" data-q="save">선택 JSON 내보내기</button><button type="button" class="btn danger" data-q="drop">선택 제외</button><span style="flex:1"></span><button type="button" class="btn" data-close-modal>닫기</button><button type="button" class="btn primary" data-q="move">장부로 옮기기</button>');
      const box = $('rmList');
      const rows = () => C.queue(m(), d);
      let limit = HELD_PAGE;
      const draw = () => {
        const all = rows();
        $('rmCount').textContent = `${fmt(all.length)}건 중 ${fmt(picked.size)}건 선택`;
        box.innerHTML = all.slice(0, limit).map((r) => { const v = H.heldView(d, r), k = `q-${r.id}`; return `<div class="rm-card"><label class="rph-pick"><input type="checkbox" value="${esc(r.id)}" ${picked.has(String(r.id)) ? 'checked' : ''} aria-label="이 제안 선택"><span><b>${esc(v.targetText || v.proposal.title || '보류 제안')}</b><small>${esc(v.reasonLabel)}</small></span></label><details class="rm-fold" data-key="${esc(k)}"${u.open.has(k) ? ' open' : ''}><summary data-mem="fold" data-arg="${esc(k)}">자세히${CHEV}</summary>${u.open.has(k) ? `<div>${body(d, r)}</div>` : ''}</details></div>`; }).join('') + (all.length > limit ? `<button type="button" class="btn sm" data-q="more">더 보기 · ${fmt(all.length - limit)}건 남음</button>` : '') || empty('대기 중인 제안이 없어요.');
        box.closest('.modal-sheet').querySelectorAll('.modal-footer [data-q]').forEach((b) => { b.disabled = !picked.size; });
      };
      const chosen = () => rows().filter((r) => picked.has(String(r.id)));
      const DO = {
        all: () => rows().forEach((r) => picked.add(String(r.id))),
        none: () => picked.clear(),
        more: () => { limit += HELD_PAGE; },
        save: () => tools.download(JSON.stringify(chosen(), null, 2), `RP도우미-보류대기열-${d}-${new Date().toISOString().slice(0, 10)}.json`),
        async drop() {
          const recs = chosen();
          if (!confirm(`선택한 대기 제안 ${recs.length}건을 제외할까요?`)) return;
          C.settle(m(), d, recs, 'dismissed');
          picked.clear();
          await env().commit('선택한 대기 제안을 제외했습니다.');
        },
        async move() {
          const res = C.fromQueue(m(), d, chosen());
          picked.clear();
          await env().commit(`${res.moved}건 옮김 · ${res.remaining}건 남음(장부 용량)${res.suppressed ? ` · ${res.suppressed}건은 이미 확인한 제안이라 정리` : ''}`);
        },
      };
      box.closest('.modal-sheet').onclick = async (e) => {
        const f = e.target.closest('[data-mem="fold"]');
        if (f) { e.preventDefault(); const k = f.dataset.arg; if (u.open.has(k)) u.open.delete(k); else u.open.add(k); return draw(); }
        const b = e.target.closest('[data-q]');
        if (!b || b.disabled) return;
        try { await DO[b.dataset.q](); } catch (err) { tools.toast(err.message, 'warn'); }
        if (box.isConnected) draw();
      };
      box.onchange = (e) => { if (e.target.type !== 'checkbox') return; if (e.target.checked) picked.add(e.target.value); else picked.delete(e.target.value); draw(); };
      draw();
    }
    return { header, list, lore, orphan, section, ACT };
  }
  const foldBox = (u, key, title, body, open = u.open.has(key)) => `<details class="rm-fold" data-key="${esc(key)}"${open ? ' open' : ''}><summary data-mem="fold" data-arg="${esc(key)}">${title}${CHEV}</summary>${open ? `<div>${body()}</div>` : ''}</details>`;
  const held = heldKit(() => ({ room: ctx.room, ui, app, cog, loreIds: null, commit, repaint }));

  // ==================== 목록 ====================
  const nameOf = (id) => cog.actors.find((a) => a.id === id)?.name || '?';
  const filterBar = (k, shown, total, ph) => `<div class="rm-filter"><div class="rm-filter-box"><input type="text" data-people-q="${k}" value="${esc(ui.q[k] || '')}" placeholder="${ph}" aria-label="${ph}" autocomplete="off">${ui.q[k] ? `<button type="button" data-mem="clear" data-arg="${k}" aria-label="검색어 지우기" title="지우기">×</button>` : ''}</div>${trim(ui.q[k]) ? `<span class="rm-cnt">${fmt(shown)} / ${fmt(total)}</span>` : ''}</div>`;
  const details = (key, head, body, right = '') => { const open = ui.open.has(key); return `<details class="rm-card" data-key="${esc(key)}"${open ? ' open' : ''}><summary class="rm-card-head" data-mem="fold" data-arg="${esc(key)}">${head}${right}${CHEV}</summary>${open ? `<div class="rm-body">${body()}</div>` : ''}</details>`; };

  const HELP = {
    main: [
      ['인물 · 아는 사실', '누가 무엇을 알고 모르는지, 누구에게 숨기는지를 관리해요. 인지 전달 버튼과 각 정보의 포함·제외 설정을 따릅니다.'],
      ['호칭·말투', '화자→상대별 현재 호칭과 말투를 관리해요. 호칭·말투 기억 전달을 켜면 매턴 포함하며 과거 호칭보다 현재값을 우선합니다.'],
      ['인물 지금 정리', '쌓인 대화를 지금 바로 읽어 인물 · 아는 사실·호칭·말투·관계·감정선·은폐를 정리해요.'],
    ],
    pick: [
      ['전부', '모든 인지를 자세히 넣어요(기본값).'],
      ['골라서', '지금 장면(내 입력과 최신 AI 답)에 관련된 인지는 자세히, 나머지는 누가 알고 누가 모르는지만 한 줄로 넣어요. 전달 안 함으로 정한 인지만 빠집니다.'],
    ],
    roster: [
      ['무엇', '이름 있는 인물을 "이름 (다른 이름) — 누구인지 한 줄"로 매 턴 메인에 고정으로 넣어요. 오래전에 이름만 나온 가족도 AI가 이름·관계·외모를 지어내지 않게 해요.'],
      ['신상 한 줄', '자동 정리가 원문에서 확인된 것만 채워요. 인물을 눌러 직접 고치면 그 줄은 잠겨서 자동 정리가 바꾸지 않아요.'],
      ['신상 채우기', '신상이 빈 인물을 사건 일지에서 찾아 한 번에 채워요. 결과를 보고 고른 것만 적용해요.'],
    ],
  };
  const helpBtn = (k) => `<button type="button" class="rm-help" data-mem="help" data-arg="${k}" aria-label="도움말" aria-expanded="${ui.help === k}">?</button>`;
  const helpBox = (k) => (ui.help === k ? `<div class="rm-helpbox">${HELP[k].map(([t, b]) => `<p><b>${t}</b>${b}</p>`).join('')}</div>` : '');
  const listed = () => cog.actors.filter((a) => !a.archived && !a.unlisted);
  // 인지에만 이름이 적힌 사람은 그 인지에서만 보여 준다
  const peopleOf = (fid) => cog.actors.filter((a) => !a.archived && (!a.unlisted || P.know.of(cog.state, a.id, fid) !== 'unverified' || cog.state.concealments.some((c) => c.factId === fid && [c.holderId, c.targetId].includes(a.id))));
  const consOf = (fid) => cog.state.concealments.filter((c) => c.factId === fid && c.active);

  function factHtml(f, now) {
    const on = sending('useFacts') && f.injectionMode !== 'exclude';
    const full = now.full.has(f.id);
    const badge = !sending('useFacts') ? '' : f.injectionMode === 'exclude' ? tag('전달 안 함') : f.injectionMode === 'always' ? tag('항상 선택', 'acc') : !now.pick ? tag('자동 선택', 'acc') : full ? tag('자세히', 'acc') : tag('한 줄');
    const chips = peopleOf(f.id).map((a) => { const k = P.know.of(cog.state, a.id, f.id), n = P.know.note(cog.state, a.id, f.id); return `<span class="rm-know is-${k}">${esc(a.name)} · ${KNOW[k] || esc(k)}${n ? ` · <em>“${esc(n)}”</em>` : ''}</span>`; }).join('');
    const cons = consOf(f.id).map((c) => `<div class="rm-secret"><b>${esc(nameOf(c.holderId))}</b>는 <b>${esc(nameOf(c.targetId))}</b>에게 숨김${c.scope ? ` · ${esc(c.scope)}` : ''}${c.publicName ? ` · 공개용 “${esc(c.publicName)}”` : ''}</div>`).join('');
    const why = on && (now.reasons[f.id] || [])[0];
    return `<section class="rm-card rm-panel" data-fact="${esc(f.id)}"><div class="rm-bar">${tag(esc(FACT[f.type] || f.type || '정보'))}<b class="rm-grow">${esc(f.label)}</b>${badge}<select class="sw-inp" data-fact-mode="${esc(f.id)}" aria-label="전달 방식">${options(MODE, f.injectionMode)}</select></div><p>${esc(f.content)}</p>${chips ? `<div class="rm-names">${chips}</div>` : ''}${cons}${why ? `<p class="rm-muted">${now.pick ? '자세히 넣는 이유' : '이번 턴 선택 이유'} · ${esc(why)}</p>` : ''}<div class="rm-actions">${btn('편집', 'ftEdit', f.id)}${f.automatic ? '' : btn('보호 해제', 'ftFree', f.id)}${btn('삭제', 'ftDel', f.id, 'danger')}</div></section>`;
  }
  function peopleHtml() {
    const actors = listed(), facts = cog.facts.filter((f) => !f.archived), q = trim(ui.q.facts);
    const pick = mem().factPick === 'pick';
    const now = facts.length ? { ...C.context(mem(), { ...ctx.scene(), sticky: C.stickyAt(ctx.room, RP.countConfirmedRoomTurns(ctx.room) + 1) }), pick } : { full: new Set(), reasons: {}, pick };
    const sent = sending('useFacts') ? facts.filter((f) => f.injectionMode !== 'exclude') : [];
    const brief = pick ? sent.filter((f) => f.injectionMode !== 'always' && !now.full.has(f.id)).length : 0;
    const shown = q ? facts.filter((f) => match(q, f.label, FACT[f.type] || f.type, f.content, ...peopleOf(f.id).filter((a) => P.know.of(cog.state, a.id, f.id) !== 'unverified').map((a) => `${a.name} ${P.know.note(cog.state, a.id, f.id)}`), ...consOf(f.id).map((c) => `${nameOf(c.holderId)} ${nameOf(c.targetId)} ${c.scope}`))) : facts;
    const limit = ui.limits.facts || 60;
    const mode = (k, l) => `<button type="button" class="${(k === 'pick') === pick ? 'on' : ''}" data-mem="factPick" data-arg="${k}" aria-pressed="${(k === 'pick') === pick}">${l}</button>`;
    const withId = actors.filter((a) => trim(a.identity)).length;
    return `<div class="rm-bar"><b class="rm-grow">아는 것 보내는 방식 ${helpBtn('pick')}</b><div class="sw-seg">${mode('all', '전부')}${mode('pick', '골라서')}</div></div>${helpBox('pick')}
      <div class="rm-bar"><b class="rm-grow">인물 ${fmt(actors.length)}</b><div class="rm-acts">${btn('인물 추가', 'acNew')}${sendSwitch('rphPeopleFacts', ctx.flags.useRelations && ctx.flags.useFacts)}</div></div>
      <div class="rm-bar"><span class="rm-grow"><b>등장인물 프로필</b> ${helpBtn('roster')}<br><small class="rm-muted">등록 ${fmt(actors.length)}명 · 프로필 있음 ${fmt(withId)}명</small></span><div class="rm-acts">${btn('프로필 채우기', 'fill', '', '', ' id="rphBtnProfileFill"')}${sendSwitch('rphPeopleRoster', ctx.roster)}</div></div>${helpBox('roster')}
      <div class="rm-people">${actors.map((a) => `<button type="button" class="rm-who" data-mem="acEdit" data-arg="${esc(a.id)}"><i>${esc(a.name[0] || '?')}</i><span class="rm-t"><b>${esc(a.name)}${a.isPlayer ? tag('PC', 'acc') : ''}${cog.state.present.includes(a.id) ? tag('현장') : ''}</b><small>${esc(a.identity || a.aliases.join(' · ') || '별칭 없음')}</small></span></button>`).join('') || '<p class="rm-muted">등록된 인물이 없어요.</p>'}</div>
      <div class="rm-bar"><span class="rm-grow"><b>아는 것 · 모르는 것</b><br><small class="rm-muted">정보 ${fmt(facts.length)}개 · 이번 턴 선택 ${fmt(sent.length)}개${pick && sent.length ? ` | 자세히 ${fmt(sent.length - brief)}개 · 한 줄 ${fmt(brief)}개` : ''}</small></span><div class="rm-acts">${btn('정보 추가', 'ftNew')}</div></div>
      ${facts.length ? filterBar('facts', shown.length, facts.length, '정보 제목 · 내용 · 아는 인물 찾기') : ''}
      ${shown.slice(0, limit).map((f) => factHtml(f, now)).join('') || empty(facts.length ? '검색어와 일치하는 인지 정보가 없어요.' : '아직 적힌 정보가 없어요.')}${shown.length > limit ? btn(`더 보기 · ${fmt(shown.length - limit)}개 남음`, 'more', 'facts') : ''}`;
  }

  // 오래된 방에는 관계 줄 안에 호칭만 적힌 것이 있다. 같은 방향의 호칭·말투가 따로 없으면 여기에 같이 보여 준다
  const pairOf = (r) => `${fold(r?.from)}>${fold(r?.to)}`;
  function speechList() {
    const own = arr(mem().speechRows).filter((r) => r && (r.from || r.to));
    const have = new Set(own.map(pairOf));
    const alone = arr(mem().relations).filter((r) => r?.speech && !have.has(pairOf(r))).map((r) => ({ id: `rel:${r.id}`, from: r.from, to: r.to || ctx.persona.name, address: '', reg: '', note: r.speech, userEdited: r.userEdited, inRel: r }));
    const lore = ctx.flags.useLorebook ? LP.speechRows(ctx.room, [...own, ...alone]) : [];
    return [...own, ...alone, ...lore];
  }
  const calls = (a) => { const c = a.charCodeAt(a.length - 1); return `“${esc(a)}”${c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '이라고' : '라고'} 부름`; };
  const packNameOf = (r) => { const card = arr(ctx.room.lorebook).find((c) => `lore:${c?.id}` === r.id); return LP.packs(ctx.room).find((p) => p.id === card?.packId)?.name || '자료집'; };
  function speechHtml() {
    const rows = speechList(), q = trim(ui.q.speech);
    const label = (r) => O.registerLabel(r.reg);
    const shown = q ? rows.filter((r) => match(q, r.from, r.to, r.address, label(r), r.note, r.fromLore ? packNameOf(r) : '')) : rows;
    return `<div class="rm-bar"><span class="rm-grow">현재 호칭·말투 ${fmt(rows.length)}쌍</span><div class="rm-acts">${btn('추가', 'spNew')}${sendSwitch('rphPeopleSpeech', ctx.flags.useRelations && ctx.flags.useSpeech)}</div></div>${filterBar('speech', shown.length, rows.length, '화자 · 상대 · 부르는 말 · 메모 찾기')}${
      shown.map((r) => `<section class="rm-card rm-panel" data-speech="${esc(r.id)}"><div class="rm-bar"><b class="rm-grow">${esc(r.from)} → ${esc(r.to)}</b>${label(r) ? tag(esc(label(r))) : ''}${r.fromLore ? tag('자료집 기본') : ''}</div><p>${trim(r.address) ? calls(trim(r.address)) : '호칭 미확정 · 말투만 기록'}</p>${r.note ? `<p class="rm-muted">${esc(r.note)}</p>` : ''}${r.fromLore ? `<p class="rm-muted">${esc(packNameOf(r))}에서 옴 · 같은 방향을 이 방에서 추가하면 이 방 값이 우선</p>` : ''}<div class="rm-actions">${btn(r.fromLore ? '원본 편집' : '편집', r.fromLore ? 'spSource' : 'spEdit', r.id)}${!r.fromLore && r.userEdited ? btn('보호 해제', 'spFree', r.id) : ''}${btn(r.fromLore ? '원본 삭제' : '삭제', r.fromLore ? 'spSourceDel' : 'spDel', r.id, 'danger')}</div></section>`).join('') || empty(rows.length ? '검색어와 일치하는 호칭·말투가 없어요.' : '아직 호칭·말투 기록이 없어요.')
    }`;
  }

  const relList = () => arr(mem().relations).filter((r) => r && (r.relation || r.trajectory || r.unresolved || r.knows || r.secrets));
  function relHtml() {
    const rows = relList(), q = trim(ui.q.rel), target = (r) => r.to || ctx.persona.name;
    const pairs = new Map();
    for (const r of rows) { const k = [fold(r.from), fold(target(r))].sort().join('>'); pairs.set(k, [...(pairs.get(k) || []), r]); }
    const all = [...pairs.values()];
    const shown = q ? all.filter((l) => l.some((r) => match(q, r.from, target(r), r.relation, r.unresolved, r.trajectory, r.knows, r.secrets))) : all;
    const status = (r) => (r.enabled === false || !sending('useFeelings') ? '전달 꺼짐' : '전달 중');
    const first = (s) => { const t = trim(s).split(/(?<=[.。!?])\s+/)[0]; return t.length > 64 ? `${t.slice(0, 63)}…` : t; };
    const heldOf = (r) => C.live(mem(), 'A').filter((h) => P.rel.heldRow(h, C.relRows(mem()))?.id === String(r.id));
    const dir = (r) => {
      const h = heldOf(r);
      return `<div class="rm-dir" data-rel="${esc(r.id)}"><div class="rm-bar"><b class="rm-grow">${esc(r.from)} → ${esc(target(r))}</b>${tag(status(r), status(r) === '전달 중' ? 'acc' : '')}${r.userEdited ? tag('수동 보호') : ''}${r.pinned ? tag('고정 후보') : ''}</div><p>${esc(r.relation)}</p>${r.unresolved ? `<div class="rm-issue"><b>남은 쟁점</b> ${esc(r.unresolved)}</div>` : ''}${r.knows ? `<div class="rm-issue"><b>아는 것</b> ${esc(r.knows)}</div>` : ''}${r.secrets ? `<div class="rm-issue"><b>모르는 것 · 숨기는 것</b> ${esc(r.secrets)}</div>` : ''}${r.trajectory ? foldBox(ui, `rel-history-${r.id}`, `핵심 전환 · ${fmt(r.trajectory.length)}자`, () => `<p>${esc(r.trajectory)}</p>`) : ''}${h.length ? foldBox(ui, `rel-held-${r.id}`, `보류 제안 ${h.length}건`, () => held.list('A', h, `rel-held-${r.id}-rows`)) : ''}<div class="rm-actions">${btn('편집', 'relEdit', r.id)}${r.userEdited ? btn('보호 해제', 'relFree', r.id) : ''}</div></div>`;
    };
    const card = (l) => {
      const a = l[0], issues = l.filter((r) => trim(r.unresolved)).length, on = l.filter((r) => status(r) === '전달 중').length;
      const meta = [`${l.length}방향`, issues ? `남은 쟁점 ${issues}` : '', l.some((r) => r.userEdited) ? '수동 보호' : ''].filter(Boolean).join(' · ');
      return details(`relpair-${l.map((r) => r.id).join('-')}`, `<span class="rm-t"><b>${esc(a.from)} ${l.length > 1 ? '↔' : '→'} ${esc(target(a))}</b><small>${meta}</small>${l.map((r) => `<small class="rm-peek"><em>${esc(r.from)} →</em> ${esc(first(r.relation))}</small>`).join('')}</span>`, () => l.map(dir).join(''), `<span class="rm-badges">${tag(!on ? '전달 꺼짐' : on === l.length ? '전달 중' : '일부 전달', on ? 'acc' : '')}</span>`);
    };
    const lost = C.live(mem(), 'A').filter((r) => held.orphan('A', r));
    return `<div class="rm-bar"><span class="rm-grow">관계·감정선 ${fmt(rows.length)}방향</span><div class="rm-acts">${btn('추가', 'relNew')}${sendSwitch('rphPeopleRel', ctx.flags.useRelations && ctx.flags.useFeelings)}</div></div>${filterBar('rel', shown.length, all.length, '인물 이름 · 관계 · 남은 쟁점 찾기')}${held.header('A')}${shown.map(card).join('') || empty(all.length ? '검색어와 일치하는 관계 기록이 없어요.' : '아직 관계 기록이 없어요.')}${lost.length ? held.section('대상 없음', '관계 행이 없는 보류 제안', held.list('A', lost, 'held-a-orphan')) : ''}`;
  }

  function charsHtml() {
    const rows = arr(ctx.room.characterSlots).filter(Boolean), q = trim(ui.q.chars), auto = ctx.flags.autoCharacters;
    const scene = auto ? Object.values(ctx.scene()).join('\n\n') : '';
    const shown = q ? rows.filter((c) => match(q, c.title, ...arr(c.keywords), c.content)) : rows;
    const meta = (c) => {
      if (c.autoPinned) return '사용자 고정';
      const size = `${fmt(String(c.content || '').length)}자`;
      if (!auto) return `${size} · ${c.alwaysOn !== false || !arr(c.keywords).length ? '켜져 있으면 계속 포함' : '별칭이 나올 때 포함'}`;
      const hit = C.mention(scene, c);
      return hit.accepted ? `“${esc(hit.matched)}” 감지 · 문맥에 따라 자동 포함` : `${size} · 문맥에 따라 자동 포함`;
    };
    return `<div class="rm-bar"><span class="rm-grow">캐릭터 ${fmt(rows.length)}명 · ${auto ? '문맥에 따라 자동 포함' : '켜져 있으면 계속 포함'}</span><div class="rm-acts"><label class="rm-send">자동 감지<input type="checkbox" class="sw-sw" id="rphPeopleAuto" ${auto ? 'checked' : ''}></label>${btn('기본 프리셋', 'presets')}${btn('추가', 'chNew')}${sendSwitch('rphPeopleChars', ctx.flags.useCharacterSlots)}</div></div>${filterBar('chars', shown.length, rows.length, '캐릭터 이름 · 별칭 · 설정 찾기')}${
      shown.map((c) => details(`ch-${c.id}`, `<span class="rm-t"><b>${esc(c.title || '이름 없음')}</b><small>${meta(c)}</small></span>`, () => `${arr(c.keywords).length ? `<div class="rm-names">별칭 ${arr(c.keywords).map((k) => tag(esc(k))).join('')}</div>` : ''}<p>${esc(c.content)}</p><div class="rm-actions">${btn('편집', 'chEdit', c.id)}${btn('삭제', 'chDel', c.id, 'danger')}</div>`, `<input type="checkbox" class="sw-sw" data-char-on="${esc(c.id)}" ${c.enabled !== false ? 'checked' : ''} aria-label="${esc(c.title)} 보내기">`)).join('') || empty(rows.length ? '검색어와 일치하는 캐릭터 설정이 없어요.' : '캐릭터 설정이 없어요.')
    }`;
  }

  function reviewHtml() {
    const all = arr(mem().reviews).filter(Boolean), rows = all.filter((r) => H.isHeld('C', r)), lost = rows.filter((r) => held.orphan('C', r));
    const other = all.filter((r) => !rows.includes(r)).map((r) => {
      const a = P.review.action(r, cog), quote = P.review.quote(r);
      return `<section class="rm-card rm-panel"><div class="rm-bar">${tag(esc(P.review.label(r)))}<b class="rm-grow">${esc(P.review.text(r, cog))}</b></div>${quote ? `<blockquote>${esc(quote)}</blockquote>` : ''}${a.mode === 'accept' ? '' : '<p class="rm-muted">바로 확정하기 어려운 항목이라 먼저 내용을 확인해요.</p>'}<div class="rm-actions">${a.mode === 'accept' ? btn(esc(a.label), 'rvAccept', r.id) : r.kind === 'speech' ? btn('호칭·말투 편집으로', 'rvSpeech', r.id) : btn('확인하기', 'rvOpen', r.id)}${btn('이 후보 제외', 'rvDismiss', r.id)}</div></section>`;
    }).join('');
    return `<div class="rm-bar"><span class="rm-grow">자동 정리가 보류한 후보와 이전 버전 후보입니다. 반영하거나 제외해 주세요</span>${all.length ? btn('모두 제외', 'rvClear') : ''}</div>${held.header('C')}${held.list('C', rows.filter((r) => !lost.includes(r)), 'held-c')}${lost.length ? held.section('대상 없음', '관련 인지·호칭이 없는 보류 제안', held.list('C', lost, 'held-c-orphan')) : ''}${other}${all.length ? '' : empty('검토할 항목이 없어요.')}`;
  }

  const TABS = [['people', '인물 · 아는 사실', peopleHtml], ['speech', '호칭·말투', speechHtml], ['relationships', '관계·감정선', relHtml], ['chars', '캐릭터', charsHtml], ['review', '검토', reviewHtml]];
  function inner() {
    cog = C.from(mem());
    const sub = TABS.find(([k]) => k === ctx.sub) || TABS[0];
    return `<div class="rm-bar rm-top"><b class="rm-grow">인물 ${helpBtn('main')}</b><div class="rm-acts">${btn('자동 정리 설정', 'autoSet')}${btn('모아보기', 'dossier')}${btn('관계도', 'map')}${btn('인물 지금 정리', 'run', '', 'pri', ' id="rphBtnRunCogNow"')}</div></div>${helpBox('main')}
      <div class="rph-subtabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" class="${k === sub[0] ? 'on' : ''}" data-mem="tab" data-arg="${k}" role="tab" aria-selected="${k === sub[0]}">${l}${k === 'review' ? ` ${fmt(arr(mem().reviews).length)}` : ''}</button>`).join('')}</div>
      ${sub[2]()}`;
  }
  function repaint() {
    const p = pane();
    if (!p) return;
    const a = document.activeElement?.dataset?.peopleQ ? document.activeElement : null;
    const at = a ? [a.dataset.peopleQ, a.selectionStart, a.selectionEnd] : null;
    p.innerHTML = inner();
    if (at) { const f = p.querySelector(`[data-people-q="${at[0]}"]`); if (f) { f.focus(); f.setSelectionRange(at[1], at[2]); } }
  }
  async function commit(msg, cls) {
    await ctx.save();
    repaint();
    if (msg) app.toast(msg, cls);
  }

  // ==================== 편집 창 ====================
  const sheet = (...a) => openSheet(app, 'rph-people', ...a);
  const val = (id) => trim($(id).value);
  // 연 뒤에 자동 정리가 같은 항목을 바꿨으면 저장하지 않는다
  const guard = (read) => { const was = JSON.stringify(read() ?? null); return () => { if (JSON.stringify(read() ?? null) !== was) throw Error(CHANGED); }; };
  const wireDel = (ask, run) => { if ($('rmDel')) $('rmDel').onclick = async () => { if (!confirm(ask)) return; try { await run(); await app.closeModal({ force: true }); } catch (e) { app.toast(e.message, 'warn'); } }; };
  const FREE = '<button type="button" class="btn" id="rmFree">보호 해제</button>';
  const wireFree = (run) => { if ($('rmFree')) $('rmFree').onclick = async () => { if (await run()) await app.closeModal({ force: true }); }; };
  async function free(run) {
    if (!confirm(UNLOCK)) return false;
    run();
    await commit('보호를 풀었어요. 다음 정리부터 AI가 이 항목을 다시 다뤄요.');
    return true;
  }

  function openActor(id = '', reviewId = '') {
    const old = id ? C.from(mem()).actors.find((a) => a.id === id) : null;
    if (id && !old) return repaint();
    const same = guard(() => mem().actors);
    const present = old && C.from(mem()).state.present.includes(id);
    sheet(
      old ? `${esc(old.name)} 편집` : '인물 추가',
      old && !old.automatic && !old.isPlayer ? UNLOCK : '',
      `${old && !old.unlisted ? '<div class="rm-acts"><button type="button" class="btn sm" id="rmCards">인물별 카드 보기</button></div>' : ''}${field('이름', inp('rmName', old?.name || ''))}${field('별칭 · 쉼표로 구분', inp('rmAlias', arr(old?.aliases).join(', ')))}${field('누구인지 한 줄', `<textarea class="inp" id="rmWho" rows="2" placeholder="예: 로건의 아버지, 준의 남편, 회녹색 눈">${esc(old?.identity || '')}</textarea>`, old?.identityLocked ? '등장인물 프로필에 매 턴 들어가요 · 직접 고친 줄이라 자동 정리가 바꾸지 않아요 · 비우고 저장하면 다시 자동으로 채워요' : '등장인물 프로필에 매 턴 들어가요 · 비워 두면 자동 정리가 원문에서 확인된 것으로 채워요 · 직접 쓰면 잠겨요')}${check('rmPc', '사용자 캐릭터 (PC)', Boolean(old?.isPlayer), '')}${check('rmHere', '지금 현장에 있음', Boolean(present), '현장에 있는 인물 기준으로 인지를 골라요')}`,
      FOOT('저장', old ? DEL + (!old.automatic && !old.isPlayer ? FREE : '') : ''),
      async () => {
        same();
        const name = val('rmName').slice(0, 120);
        if (!name) throw Error('인물 이름을 입력해 주세요.');
        const aliases = words($('rmAlias').value).slice(0, 10), identity = val('rmWho'), pc = $('rmPc').checked, here = $('rmHere').checked;
        let made = '';
        C.change(mem(), (c) => {
          if (c.actors.some((a) => a.id !== id && !a.unlisted && !a.archived && fold(a.name) === fold(name))) throw Error('같은 이름의 인물이 있습니다.');
          let a = c.actors.find((x) => x.id === id) || c.actors.find((x) => x.unlisted && fold(x.name) === fold(name));
          if (!a) c.actors.push((a = { id: app.uid('act'), identity: '' }));
          if (a.unlisted) made = a.id;
          if (pc) for (const x of c.actors) x.isPlayer = false;
          if (identity !== trim(a.identity)) Object.assign(a, { identity, identityLocked: Boolean(identity) });
          Object.assign(a, { name, aliases, isPlayer: pc, automatic: false, archived: false, unlisted: false });
          c.state.present = [...c.state.present.filter((x) => x !== a.id), ...(here ? [a.id] : [])];
        });
        if (made) mem().actors.find((a) => a.id === made).id = app.uid('act');
        if (reviewId) dismiss(reviewId);
        await commit(reviewId ? '인지 인물을 저장하고 검토 후보를 정리했습니다.' : '인지 인물을 저장했습니다.');
      }
    );
    if ($('rmCards')) $('rmCards').onclick = () => openDossier(`actor:${id}`);
    wireFree(() => ACT.acFree(id));
    wireDel('이 인물을 인지 기록에서 삭제할까요? 관련 은폐 관계도 지금 정리됩니다.', async () => {
      C.change(mem(), (c) => {
        c.actors = c.actors.filter((a) => a.id !== id);
        delete c.state.knowledge[id];
        c.state.concealments = c.state.concealments.filter((x) => x.holderId !== id && x.targetId !== id);
      });
      await commit('삭제했어요.');
    });
  }

  function openFact(id = '', reviewId = '') {
    const c0 = C.from(mem());
    cog = c0;
    const old = id ? c0.facts.find((f) => f.id === id && !f.archived) : null;
    if (id && !old) return repaint();
    const same = guard(() => mem().facts.find((f) => String(f?.id) === id));
    if (trim(ctx.persona?.name)) c0.idOf(ctx.persona.name);
    const shown = new Set(old ? peopleOf(id).map((a) => a.id) : []);
    const people = c0.actors.filter((a) => !a.archived && (!a.unlisted || shown.has(a.id) || fold(a.name) === fold(ctx.persona?.name)));
    const cons = old ? clone(consOf(id)) : [];
    const was = JSON.stringify(cons);
    const stateOf = (a) => (old ? P.know.of(c0.state, a.id, id) : 'unverified');
    sheet(
      old ? '인지 정보 편집' : '인지 정보 추가',
      old && !old.automatic ? UNLOCK : '',
      `${field('이름', inp('rmTitle', old?.label || ''))}<div class="rm-grid2">${field('종류', select('rmType', Object.entries({ ...FACT, ...(old && !FACT[old.type] ? { [old.type]: old.type } : {}) }), old?.type || 'other'))}${field('기억 전달', select('rmMode', [['auto', '자동 · 필요할 때만'], ['always', '항상 넣기'], ['exclude', '넣지 않기']], old?.injectionMode || 'auto'))}</div>${field('내용', ta('rmText', old?.content || '', 4))}
       <div class="rm-date"><b>누가 알고 있나요</b></div>${people.map((a) => { const k = stateOf(a); return `<div class="rm-knowrow" data-who="${esc(a.id)}"><b>${esc(a.name)}</b><select class="inp" aria-label="${esc(a.name)}">${options(Object.entries(KNOW), k)}</select><input class="inp" value="${esc(old ? P.know.note(c0.state, a.id, id) : '')}" placeholder="${NOTE_PH[k] || ''}" ${NOTE_PH[k] ? '' : 'hidden'}></div>`; }).join('') || '<p class="rm-muted">인물이 없어요.</p>'}
       <div class="rm-date"><b>숨김 관계</b></div><div id="rmCons"></div><div class="rm-acts"><button type="button" class="btn sm" id="rmConAdd" ${people.length < 2 ? 'disabled' : ''}>숨김 관계 추가</button></div>`,
      FOOT('저장', old ? DEL + (old.automatic ? '' : FREE) : ''),
      async () => {
        same();
        const label = val('rmTitle').slice(0, 160), content = val('rmText').slice(0, 45000), mode = $('rmMode').value, type = $('rmType').value;
        if (!label || !content) throw Error('정보 제목과 실제 내용을 입력해 주세요.');
        const rows = [...document.querySelectorAll('[data-who]')].map((el) => ({ id: el.dataset.who, k: el.querySelector('select').value, note: NOTE_PH[el.querySelector('select').value] ? trim(el.querySelector('input').value).slice(0, 300) : '' }));
        C.change(mem(), (c) => {
          const idOf = (x) => c.idOf(people.find((a) => a.id === x).name);
          let f = c.facts.find((x) => x.id === id);
          const before = f && { label: f.label, content: f.content };
          if (!f) c.facts.push((f = { id: app.uid('fact'), automatic: false, archived: false }));
          let moved = false;
          for (const r of rows) {
            const a = idOf(r.id);
            if (P.know.of(c.state, a, f.id) === r.k && (!NOTE_PH[r.k] || P.know.note(c.state, a, f.id) === r.note)) continue;
            P.know.set(c.state, a, f.id, r.k, r.note);
            if (c.actors.find((x) => x.id === a)?.automatic === false) moved = true;
          }
          if (JSON.stringify(cons) !== was) {
            c.state.concealments = [...c.state.concealments.filter((x) => x.factId !== f.id), ...cons.map((x) => ({ ...x, holderId: idOf(x.holderId), targetId: idOf(x.targetId), factId: f.id, active: true }))];
            for (const x of cons) P.know.set(c.state, idOf(x.holderId), f.id, 'aware');
          }
          Object.assign(f, { label, content, type, injectionMode: mode, pinned: mode === 'always' });
          if (!before || before.label !== label || before.content !== content || moved) f.automatic = false;
        });
        if (reviewId) dismiss(reviewId);
        await commit(reviewId ? '인지 정보를 저장하고 검토 후보를 정리했습니다.' : '인지 정보를 저장했습니다.');
      }
    );
    const draw = () => {
      $('rmCons').innerHTML = cons.map((x, i) => `<div class="rm-pickrow"><span class="rm-t">${esc(nm(x.holderId))} → ${esc(nm(x.targetId))}${x.scope ? ` · ${esc(x.scope)}` : ''}</span><div><button type="button" class="btn sm" data-con="${i}">편집</button><button type="button" class="btn sm danger" data-con-del="${i}">삭제</button></div></div>`).join('') || '<p class="rm-muted">없음</p>';
    };
    const nm = (x) => people.find((a) => a.id === x)?.name || '?';
    draw();
    $('rmCons').onclick = (e) => {
      const d = e.target.closest('[data-con-del]'), b = e.target.closest('[data-con]');
      if (d) { cons.splice(Number(d.dataset.conDel), 1); draw(); } else if (b) openCon(people, cons[Number(b.dataset.con)], (x) => { cons[Number(b.dataset.con)] = x; draw(); });
    };
    $('rmConAdd').onclick = () => openCon(people, null, (x) => { const i = cons.findIndex((y) => y.holderId === x.holderId && y.targetId === x.targetId); if (i < 0) cons.push(x); else cons[i] = x; draw(); });
    for (const el of document.querySelectorAll('[data-who] select')) el.onchange = () => { const n = el.nextElementSibling; n.placeholder = NOTE_PH[el.value] || ''; n.hidden = !NOTE_PH[el.value]; };
    wireFree(() => ACT.ftFree(id));
    if ($('rmDel')) $('rmDel').onclick = async () => { if (await ACT.ftDel(id)) await app.closeModal({ force: true }); };
  }
  function openCon(people, x, done) {
    const rows = people.map((a) => [a.id, a.name]);
    openSheet(
      app, 'rph-people-con', '숨김 관계', '누가 누구에게 무엇을 숨기는지',
      `<div class="rm-grid2">${field('숨기는 사람', select('rmHolder', rows, x?.holderId || rows[0][0]))}${field('모르게 할 사람', select('rmTarget', rows, x?.targetId || rows[1][0]))}</div>${field('숨기는 범위', inp('rmScope', x?.scope || '', '예: 묻기 전에는 말하지 않음'))}${field('대신 보여주는 모습 · 선택', inp('rmPublic', x?.publicName || ''))}`,
      FOOT('확인').replace('rmSave', 'rmConSave'), null
    );
    $('rmConSave').onclick = async () => {
      const next = { holderId: $('rmHolder').value, targetId: $('rmTarget').value, scope: val('rmScope') || '지정 상대에게 비공개', publicName: val('rmPublic').slice(0, 80) };
      if (next.holderId === next.targetId) return app.toast('숨기는 사람과 대상은 달라야 합니다.', 'warn');
      await app.closeModal({ force: true });
      done(next);
    };
  }

  const syncRel = (from, to, text) => { for (const r of arr(mem().relations)) if (r?.speech && pairOf(r) === `${fold(from)}>${fold(to)}`) r.speech = text; };
  function openSpeech(id = '', review = null) {
    const rows = () => arr(mem().speechRows);
    const old = id ? speechList().find((r) => r.id === id) : null;
    if (id && !old) return repaint();
    const same = guard(() => [mem().speechRows, old?.inRel]);
    const p = review?.proposal || review?.payload || {};
    const x = review ? { from: p.speaker || old?.from, to: p.target || old?.to, address: p.address ?? old?.address, reg: p.register ? REG_IN[p.register] || p.register : regCode(old?.reg), note: p.note || old?.note } : { ...(old || { to: '' }), reg: regCode(old?.reg) };
    const mine = old?.userEdited && !review;
    sheet(
      old ? '호칭·말투 편집' : '호칭·말투 추가',
      mine ? UNLOCK : '같은 화자→상대 방향은 하나만 유지돼요',
      `<div class="rm-grid2">${field('화자', inp('rmFrom', x.from || ''))}${field('상대', inp('rmTo', x.to || ''))}</div><div class="rm-grid2">${field('부르는 말', inp('rmAddress', x.address || ''), '호칭을 모르면 비워 두고 확인된 말투만 기록할 수 있어요.')}${field('말투', select('rmReg', Object.entries(REG), x.reg || 'other'))}</div>${field('메모 · 선택', ta('rmNote', x.note || '', 2))}`,
      FOOT('저장', old ? DEL + (mine ? FREE : '') : ''),
      async () => {
        same();
        const from = val('rmFrom'), to = val('rmTo'), address = val('rmAddress'), code = $('rmReg').value, note = val('rmNote');
        if (!from || !to) throw Error('말하는 인물과 상대 인물을 입력해 주세요.');
        if (!address && code === 'other' && !note) throw Error('호칭 또는 확인된 말투를 입력해 주세요.');
        if (fold(from) === fold(to)) throw Error('말하는 인물과 상대 인물은 달라야 합니다.');
        const live = rows().find((r) => r.id === id);
        const dup = rows().find((r) => r !== live && pairOf(r) === pairOf({ from, to }));
        const base = live || dup;
        const reg = code === regCode(base?.reg) ? base?.reg ?? '' : code === 'other' ? '' : REG[code];
        const next = { pinned: false, ...(base || { id: app.uid('speech') }), from, to, address, reg, note, userEdited: true, updatedAt: Date.now() };
        mem().speechRows = base ? rows().filter((r) => r === base || (r !== live && r !== dup)).map((r) => (r === base ? next : r)) : [...rows(), next];
        if (old) syncRel(old.from, old.to, '');
        syncRel(from, to, [address, reg, note].filter(Boolean).join(' / '));
        if (review) dismiss(review.id);
        await commit('호칭·말투를 저장했습니다.');
      }
    );
    wireFree(() => ACT.spFree(id));
    if ($('rmDel')) $('rmDel').onclick = async () => { if (await ACT.spDel(id)) await app.closeModal({ force: true }); };
  }

  function openRel(id = '', rec = null) {
    const rows = () => arr(mem().relations);
    const old = id ? rows().find((r) => String(r?.id) === id) : null;
    if (id && !old) return repaint();
    const same = guard(() => [mem().relations, rec && C.live(mem(), 'A').find((x) => x.id === rec.id)]);
    const c = rec?.checked || {};
    const x = old ? { ...old, to: old.to || ctx.persona.name } : { from: rec?.target?.speaker || '', to: rec?.target?.target || '', userEdited: true, enabled: true };
    if (rec) {
      x.relation = c.current || x.relation;
      x.unresolved = c.unresolvedAction === 'clear' ? '' : c.unresolvedAction === 'replace' ? c.unresolved : x.unresolved;
      if (c.milestone && !String(x.trajectory || '').split(/\n| → /).map(trim).includes(c.milestone)) x.trajectory = [x.trajectory, c.milestone].filter(Boolean).join('\n');
    }
    const extra = Boolean(old?.knows || old?.secrets);
    sheet(
      old ? '관계·감정선 편집' : '관계·감정선 추가',
      '주체 → 대상 방향의 감정·태도예요. 역방향은 별도 기록해요.',
      `<div class="rm-grid2">${field('주체', inp('rmFrom', x.from || ''))}${field('대상', inp('rmTo', x.to || ''))}</div>${field('현재 관계·감정의 깊이 · 700자', ta('rmNow', x.relation || '', 5))}${field('핵심 변화 · 6,000자', ta('rmPath', x.trajectory || '', 6), '결정적 계기와 관계적 결과만 남기고 초기·이후·현재를 구분해요. 사건 전문은 반복하지 않아요.')}${field('남은 쟁점 · 400자', ta('rmIssue', x.unresolved || '', 3))}${extra ? field('아는 것', ta('rmKnows', old.knows || '', 2)) + field('모르는 것 · 숨기는 것', ta('rmHides', old.secrets || '', 2)) : ''}${check('rmOn', '이 관계 전달 사용', x.enabled !== false, '끄면 이 관계만 전달 후보에서 제외해요. 저장값은 유지돼요.')}${check('rmMine', '수동 보호', Boolean(x.userEdited), '켜면 AI가 이 방향을 수정하지 않아요.')}${check('rmPin', '항상 전달 후보에 포함', Boolean(x.pinned), '꺼져 있으면 현재 맥락의 CHAR 이름·별칭으로 선택해요.')}`,
      FOOT('저장', old ? DEL : ''),
      async () => {
        same();
        const read = (k) => { const t = val(k); if (t.length > 45000) throw Error('45,000자를 넘습니다. 뒤를 자르지 않고 멈췄습니다.'); return t; };
        let [from, to] = [val('rmFrom'), val('rmTo')];
        const own = (n) => {
          const hit = C.from(mem()).actors.filter((a) => !a.archived && !a.unlisted && [a.name, ...a.aliases].some((v) => fold(v) === fold(n)));
          if (hit.length > 1) throw Error('이름이 중복된 인물입니다. 고유 이름을 사용해 주세요.');
          return hit[0]?.name || n;
        };
        if (!from || !to) throw Error('주체나 대상 이름이 비었습니다.');
        [from, to] = [own(from), own(to)];
        if (fold(from) === fold(to)) throw Error('주체와 대상이 같습니다.');
        const relation = read('rmNow'), knows = extra ? read('rmKnows') : old?.knows || '', secrets = extra ? read('rmHides') : old?.secrets || '';
        if (!relation && !knows && !secrets) throw Error('현재 관계(current)가 비었습니다.');
        const key = pairOf({ from, to });
        if (relList().some((r) => r !== old && pairOf({ from: r.from, to: r.to || ctx.persona.name }) === key)) throw Error('같은 방향이 두 번 있습니다.');
        const next = { speech: '', knows, secrets, ...(old || { id: app.uid('rel') }), from, to, relation, trajectory: read('rmPath'), unresolved: read('rmIssue'), enabled: $('rmOn').checked, userEdited: $('rmMine').checked, pinned: $('rmPin').checked };
        if (extra) Object.assign(next, { knows, secrets });
        mem().relations = old ? rows().map((r) => (r === old ? next : r)) : [...rows(), next];
        if (rec) C.settle(mem(), 'A', C.live(mem(), 'A').filter((r) => r.id === rec.id), 'applied');
        await commit(rec ? '보류 제안을 반영했습니다.' : '관계를 저장했습니다.');
      }
    );
    wireDel(`${x.from} → ${x.to}의 관계 기록을 삭제할까요?`, async () => {
      // 호칭이 이 줄에만 적혀 있으면 호칭은 남긴다
      mem().relations = old.speech && !arr(mem().speechRows).some((r) => pairOf(r) === pairOf(old)) ? rows().map((r) => (r === old ? { ...old, relation: '', trajectory: '', unresolved: '', knows: '', secrets: '' } : r)) : rows().filter((r) => r !== old);
      await commit('삭제했어요.');
    });
  }

  function openChar(id = '') {
    ctx.room.characterSlots = arr(ctx.room.characterSlots);
    const old = id ? ctx.room.characterSlots.find((c) => c?.id === id) : null;
    if (id && !old) return repaint();
    const same = guard(() => ctx.room.characterSlots);
    const auto = ctx.flags.autoCharacters;
    sheet(
      old ? `${esc(old.title)} 편집` : '캐릭터 추가', '',
      `${field('이름', inp('rmTitle', old?.title || ''))}${field('별칭 · 쉼표로 구분', inp('rmAlias', arr(old?.keywords).join(', ')), auto ? '대화에 이 이름이 나오면 자동으로 켭니다.' : '')}${field('내용', ta('rmText', old?.content || '', 10))}${auto ? '' : check('rmOn', '항상 포함', old?.alwaysOn !== false, '끄면 별칭이 대화에 나올 때만 넣어요')}`,
      FOOT('저장', old ? DEL : ''),
      async () => {
        same();
        const title = val('rmTitle'), content = $('rmText').value;
        if (!title || !trim(content)) throw Error('이름과 내용을 입력해 주세요.');
        const next = { alwaysOn: true, enabled: true, ...(old || { id: app.uid('cs') }), title, keywords: words($('rmAlias').value), content, ...(auto ? {} : { alwaysOn: $('rmOn').checked }) };
        ctx.room.characterSlots = old ? ctx.room.characterSlots.map((c) => (c === old ? next : c)) : [...ctx.room.characterSlots, next];
        await commit('저장했어요.');
      }
    );
    if ($('rmDel')) $('rmDel').onclick = async () => { if (await ACT.chDel(id)) await app.closeModal({ force: true }); };
  }

  // ==================== 모아보기 ====================
  const KINDS = ['현재 상황', '사건 일지', '복선 · 약속', '연표', '관계·감정선', '호칭·말투', '인물', '캐릭터', '기타·OOC', '자료집', '인지'];
  function openDossier(person = '') {
    const c = C.from(mem());
    cog = c;
    const actors = listed();
    const chars = arr(ctx.room.characterSlots).filter((s) => s?.title && !actors.some((a) => [a.name, ...a.aliases].includes(s.title)));
    const people = [...actors.map((a) => [`actor:${a.id}`, a.name]), ...chars.map((s) => [`char:${s.id}`, `${s.title} · 캐릭터 설정`])];
    let who = person || people[0]?.[0] || '', kind = 'all', limit = 40;
    const open = new Set();
    const index = global.DearestRphMemory.records(ctx.room);
    sheet('인물별 기록 모아보기', '저장된 자료를 함께 봐요 · 이름·별칭 검색 결과는 실제 관련 여부를 확인해 주세요.', `<div class="rm-grid2">${field('인물', select('rmPerson', people, who))}${field('분류', select('rmKind', [['all', '전체'], ...KINDS.map((k) => [k, k])], kind))}</div><div id="rmList"></div>`, '<span class="sub small" id="rmCount" style="flex:1"></span><button type="button" class="btn" data-close-modal>닫기</button>');
    const find = () => {
      const a = actors.find((x) => `actor:${x.id}` === who), s = chars.find((x) => `char:${x.id}` === who), p = a || s;
      if (!p) return { rows: [] };
      const names = [p.name || p.title, ...arr(p.aliases || p.keywords)].map((n) => trim(n).toLowerCase()).filter(Boolean);
      const exact = (n) => names.includes(trim(n).toLowerCase());
      const rows = [];
      for (const r of index) {
        if (r.k === '인물' && a && r.id === a.id) continue;
        if (r.k === '인지') {
          if (!a) continue;
          const k = P.know.of(c.state, a.id, r.id), cons = consOf(r.id).filter((x) => [x.holderId, x.targetId].includes(a.id));
          if (k === 'unverified' && !cons.length) continue;
          rows.push({ ...r, copy: [KNOW[k] || k, P.know.note(c.state, a.id, r.id), r.copy, ...cons.map((x) => `${nameOf(x.holderId)} → ${nameOf(x.targetId)}에게 숨김 · ${x.scope}${x.publicName ? ` · 공개용 ${x.publicName}` : ''}`)].filter(Boolean).join('\n'), match: '저장된 인지·은폐' });
          continue;
        }
        const direct = ['관계·감정선', '호칭·말투', '복선 · 약속', '연표', '캐릭터'].includes(r.k) && [...arr(r.who), ...(r.k === '캐릭터' ? [r.title, ...r.aliases] : ['복선 · 약속', '연표'].includes(r.k) ? r.aliases : [])].some(exact);
        const text = [r.title, r.copy, ...r.aliases].join(' ').toLowerCase();
        if (direct || names.some((n) => text.includes(n))) rows.push({ ...r, match: direct ? '이름·별칭 연결' : '관련 검색 결과' });
      }
      return { a, s, p, rows };
    };
    let now = null;
    const draw = () => {
      const d = find();
      now = d.rows.filter((r) => kind === 'all' || r.k === kind);
      $('rmCount').textContent = `${fmt(Math.min(limit, now.length))} / ${fmt(now.length)}건`;
      $('rmList').innerHTML = `${d.p ? `<div class="rm-bar"><span class="rm-grow">${esc(d.p.name || d.p.title)} · ${fmt(now.length)}건${d.a ? ' · 인지 미확인 항목은 숨김' : ''}</span><button type="button" class="btn sm" data-do="person">인물 편집</button></div>` : ''}${now.slice(0, limit).map((r, i) => `<details class="rm-card" data-i="${i}"${open.has(`${r.k}:${r.id}`) ? ' open' : ''}><summary class="rm-card-head"><span class="rm-t"><b>${esc(r.title)}</b><small>${r.match}</small></span>${tag(r.k)}${CHEV}</summary><div class="rm-body"><p>${esc(r.copy)}</p><div class="rm-actions"><button type="button" class="btn sm" data-do="open" data-i="${i}">원래 항목 열기</button></div></div></details>`).join('') || empty('이 분류에서 확인되는 기록이 없어요.')}${now.length > limit ? '<button type="button" class="btn sm" data-do="more">더 보기</button>' : ''}`;
    };
    $('rmPerson').onchange = (e) => { who = e.target.value; limit = 40; draw(); };
    $('rmKind').onchange = (e) => { kind = e.target.value; limit = 40; draw(); };
    $('rmList').onclick = (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'more') { limit += 40; return draw(); }
      if (b.dataset.do === 'person') return who.startsWith('actor:') ? openActor(who.slice(6)) : openChar(who.slice(5));
      openRecord(now[Number(b.dataset.i)]).catch((err) => app.toast(err.message, 'warn'));
    };
    draw();
  }
  async function openRecord(r) {
    const EDIT = { '관계·감정선': openRel, '호칭·말투': openSpeech, 인물: openActor, 캐릭터: openChar, 인지: openFact };
    if (EDIT[r.k]) return EDIT[r.k](r.id);
    await app.closeModal({ force: true });
    await global.DearestRphMemory.openRecord(r, ctx.jump);
  }

  // ==================== 관계도 (그리는 코드는 원본 그대로) ====================
  const SVG = { lock: '<rect x="5.2" y="10.8" width="13.6" height="9.4" rx="2.2"/><path d="M8.2 10.8V7.8a3.8 3.8 0 0 1 7.6 0v3"/>', chev: '<path d="m6 9 6 6 6-6"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>' };
  const icon = (n) => (SVG[n] ? `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[n]}</svg>` : '');
  function openMap() {
    const c = C.from(mem());
    cog = c;
    const graph = P.graph({
      cog: { actors: c.actors.filter((a) => !a.archived && !a.unlisted).map((a) => ({ id: a.id, name: a.name, aliases: a.aliases, pc: a.isPlayer })), facts: c.facts.filter((f) => !f.archived).map((f) => ({ id: f.id, label: f.label, know: Object.fromEntries(c.actors.map((a) => [a.id, P.know.of(c.state, a.id, f.id)])), con: consOf(f.id).map((x) => ({ h: x.holderId, t: x.targetId, scope: x.scope })) })) },
      speech: { rows: speechList().map((r) => ({ speaker: r.from, target: r.to, address: r.address, reg: regCode(r.reg), note: r.note })) },
      relationships: { rows: arr(mem().relations).filter((r) => trim(r?.relation)).map((r) => ({ speaker: r.from, target: r.to || ctx.persona.name, current: r.relation, unresolved: r.unresolved, trajectory: r.trajectory })) },
    });
    openSheet(
      app, 'rph-people', '인물 관계도', '<span data-count></span>',
      `<div class="two"><div class="pane-l"><div class="tools"><input class="inp" data-q placeholder="인물 찾기" aria-label="인물 찾기"><div class="filters" data-f><button type="button" class="chipb" data-v="all" aria-pressed="true">전체</button><button type="button" class="chipb" data-v="rel" aria-pressed="false">관계 기록</button><button type="button" class="chipb" data-v="sec" aria-pressed="false">비밀</button></div></div><div class="box map"><svg data-svg></svg><div class="key" data-key></div></div><p class="note map-more"></p><p class="note map-n">저장된 호칭·말투 · 관계·감정선 · 인지 자료만 사용 · 추가 API 호출 없음</p></div><div class="pane-r" data-det></div></div><span class="hd-ic" hidden></span>`,
      '<span style="flex:1"></span><button type="button" class="btn" data-close-modal>닫기</button>'
    );
    const box = document.querySelector('.rm-sheet .two').closest('.modal-sheet');
    box.classList.add('rph-map');
    P.map(esc, icon, { reg: REG, know: KNOW })(box, { graph, draft: {} });
  }

  // ==================== 누르기 ====================
  const reviewOf = (id) => arr(mem().reviews).find((r) => String(r?.id) === String(id));
  const dismiss = (id) => C.settle(mem(), 'C', [reviewOf(id)].filter(Boolean), 'dismissed');
  const factRaw = (id) => mem().facts.find((f) => String(f?.id) === id);
  const ACT = {
    ...held.ACT,
    tab: (k) => ctx.setSub(k),
    fold(key) { if (ui.open.has(key)) ui.open.delete(key); else ui.open.add(key); repaint(); },
    clear(k) { ui.q[k] = ''; repaint(); pane().querySelector(`[data-people-q="${k}"]`)?.focus(); },
    more(k) { ui.limits[k] = (ui.limits[k] || 60) + 60; repaint(); },
    dossier: () => openDossier(),
    map: openMap,
    autoSet: () => ctx.jump('settings', 'auto'),
    presets: () => ctx.presets(),
    help(k) { ui.help = ui.help === k ? '' : k; repaint(); },
    run: () => ctx.run(),
    fill: () => ctx.fill(),
    async factPick(k) { mem().factPick = k; await commit(); },
    acNew: () => openActor(),
    acEdit: (id) => openActor(id),
    acFree: (id) => free(() => C.change(mem(), (c) => Object.assign(c.actors.find((a) => a.id === id), { automatic: true, identityLocked: false }))),
    ftNew: () => openFact(),
    ftEdit: (id) => openFact(id),
    ftFree: (id) => free(() => { factRaw(id).userEdited = false; }),
    async ftDel(id) {
      if (!confirm('이 정보를 완전히 삭제할까요? 인물별 앎 상태와 관련 은폐도 함께 삭제됩니다. 이후 RP에서 다시 중요한 정보로 등장하면 자동 분석이 새 정보로 등록할 수 있습니다.')) return false;
      mem().facts = mem().facts.filter((f) => String(f?.id) !== id);
      C.settle(mem(), 'C', arr(mem().reviews).filter((r) => ['fact_id', 'target_fact_id', 'new_fact_id'].some((k) => String(r?.payload?.[k] || '') === id)), 'dismissed');
      await commit('삭제했어요.');
      return true;
    },
    spNew: () => openSpeech(),
    spEdit: (id) => openSpeech(id),
    spFree: (id) => free(() => { const r = speechList().find((x) => x.id === id); (r.inRel || r).userEdited = false; }),
    async spDel(id) {
      const r = speechList().find((x) => x.id === id);
      if (!r || !confirm(`${r.from} → ${r.to}의 현재 호칭·말투를 삭제할까요?\n\n활성 자료집에 같은 방향의 기본 규칙이 있으면 그 최신 기본값이 다시 사용됩니다.`)) return false;
      if (!r.inRel) mem().speechRows = mem().speechRows.filter((x) => x !== r);
      if (r.inRel) r.inRel.speech = ''; else syncRel(r.from, r.to, '');
      mem().relations = mem().relations.filter((x) => x && (x.relation || x.trajectory || x.unresolved || x.speech || x.knows || x.secrets));
      await commit('삭제했어요.');
      return true;
    },
    spSource: (id) => openLore(id, 'enEdit'),
    spSourceDel: (id) => openLore(id, 'enDel'),
    relNew: () => openRel(),
    relEdit: (id) => openRel(id),
    relFree: (id) => free(() => { mem().relations.find((r) => String(r?.id) === id).userEdited = false; }),
    heldRel(id) {
      const rec = C.live(mem(), 'A').find((r) => String(r.id) === id);
      if (!rec) throw Error('이미 처리된 보류 제안입니다.');
      openRel(String(P.rel.heldRow(rec, C.relRows(mem()))?.id || ''), rec);
    },
    chNew: () => openChar(),
    chEdit: (id) => openChar(id),
    async chDel(id) {
      if (!confirm('이 캐릭터 설정을 삭제할까요?')) return false;
      ctx.room.characterSlots = ctx.room.characterSlots.filter((c) => c?.id !== id);
      await commit('삭제했어요.');
      return true;
    },
    async rvClear() {
      if (!confirm('검토 후보만 비울까요? 확정된 인지 기록은 유지됩니다.')) return;
      C.settle(mem(), 'C', arr(mem().reviews), 'dismissed');
      await commit();
    },
    async rvDismiss(id) { dismiss(id); await commit('검토 후보를 제외했습니다.'); },
    async rvAccept(id) {
      const say = P.review.accept(reviewOf(id), cog);
      if (!confirm(say.ask)) return;
      C.acceptReview(mem(), id);
      await commit(say.done);
    },
    rvSpeech(id) {
      const r = reviewOf(id), p = { ...(r.payload || {}), ...(r.proposal || {}) };
      const row = arr(mem().speechRows).find((x) => pairOf(x) === pairOf({ from: p.speaker, to: p.target }));
      openSpeech(row?.id || '', { id: r.id, proposal: p });
    },
    rvOpen(id) {
      const p = reviewOf(id)?.payload || {};
      const f = [p.fact_id, p.target_fact_id, p.new_fact_id].find((x) => x && factRaw(String(x)));
      const a = [p.actor_id, p.holder_id, p.target_id].find((x) => x && mem().actors.some((y) => String(y?.id) === String(x)));
      if (f) openFact(String(f), id);
      else if (a) openActor(String(a), id);
      else app.toast('자동으로 연결할 정보가 없어 검토 목록을 열었습니다. 후보 내용을 보고 필요한 항목만 추가해 주세요.', 'warn', 5200);
    },
  };
  async function openLore(id, act) {
    const card = arr(ctx.room.lorebook).find((c) => `lore:${c?.id}` === id);
    if (card) await global.DearestRphLore.act(act, `${card.packId || LP.autoId(ctx.room)}|${card.id}`, ctx.jump);
  }

  const SWITCH = { rphPeopleFacts: 'useFacts', rphPeopleSpeech: 'useSpeech', rphPeopleRel: 'useFeelings', rphPeopleChars: 'useCharacterSlots', rphPeopleAuto: 'autoCharacters' };
  async function onChange(e) {
    const t = e.target, d = t.dataset;
    if (t.id === 'rphPeopleRoster') return ctx.setRoster(t.checked);
    if (SWITCH[t.id]) { RP.setRpFlag(ctx.room, SWITCH[t.id], t.checked); ctx.flags = RP.normalizeRpFlags(ctx.room); return commit(); }
    if (d.factMode) { Object.assign(factRaw(d.factMode), { enabled: t.value !== 'exclude', pinned: t.value === 'always' }); return commit(`인지 전달 · ${{ always: '항상 넣기', exclude: '넣지 않기' }[t.value] || '자동 선택'}`); }
    if (d.charOn) { ctx.room.characterSlots.find((c) => c?.id === d.charOn).enabled = t.checked; return commit(); }
  }

  function html(next) {
    ctx = next;
    if (ui?.roomId !== ctx.room.id) ui = { roomId: ctx.room.id, q: {}, open: new Set(), limits: {} };
    return `<div class="rph-mem" id="rphPeoplePane">${inner()}</div>`;
  }
  function bind() {
    const p = pane();
    if (!p) return;
    const fail = (e) => app.toast(e.message, 'warn');
    p.onclick = (e) => {
      if (e.target.matches('input, select')) return;
      const b = e.target.closest('[data-mem]');
      if (!b || b.disabled) return;
      e.preventDefault();
      Promise.resolve().then(() => ACT[b.dataset.mem](b.dataset.arg)).catch(fail);
    };
    p.oninput = (e) => { const k = e.target.dataset?.peopleQ; if (k) { ui.q[k] = e.target.value; repaint(); } };
    p.onchange = (e) => { onChange(e).catch?.(fail); };
  }
  global.DearestRphPeople = { use: (tools) => { app = tools; }, html, bind, heldKit };
})(window);
