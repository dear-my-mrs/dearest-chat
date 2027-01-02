/* 원본 RP 도우미의 자료집 탭: 자료 팩과 카드, 팩 가져오기·내보내기, 카드 분리, 글에서 자료 만들기, 자료집 지금 정리.
   app.js가 use()로 화면 도구를, html()로 지금 방을 넘겨 준다. */
(function (global) {
  'use strict';

  const LP = global.DearestLorePacks;
  const RP = global.DearestRpHelper;
  const RT = global.DearestRpTools;
  const TD = global.DearestLoreTidy;
  const O = global.DearestOrganizer;
  const { $, esc, trim, arr, fmt, CHEV, btn, tag, empty, match, sendSwitch, field, inp, ta, check, FOOT, DEL } = global.DearestRphMemory.kit;
  let app = null; // { state, S, openModal, closeModal, toast, download, backup, openGuides }
  let ctx = null; // { room, story, persona, flags, masterOn, manual, save, wire }
  let ui = null; // 펼친 팩과 카드, 찾던 말
  const SPLIT_PAGE = 40;
  const ORDER = ['item', 'lore', 'outfit', 'place', 'organization', 'faction', 'ability', 'rule', 'key_quote', 'speech', 'character', 'event', 'other'];
  const FOREIGN = '다른 방 소유 자료집은 직접 공유하지 않습니다. 자료 관리 → 다른 방 자료 복사하기에서 독립 사본으로 가져와 주세요.';
  const SHARED_PACK = { id: LP.SHARED, name: '공용 자료', desc: '', auto: false, origin: null, shared: true, global: true };
  const LEVEL_MAX = { full: 45000, compact: 12000, micro: 4000 };

  const pane = () => $('rphLorePane');
  const roomName = () => ctx.title || '이 방';
  // prefs.globalLorebook은 모든 방이 같이 쓰는 팩 하나로 보여 준다
  const packsNow = () => [...LP.packs(ctx.room), ...(arr(app.state.prefs.globalLorebook).length ? [{ ...SHARED_PACK, on: LP.sharedOn(ctx.room) }] : [])];
  const cardsIn = (p) => (p.global ? arr(app.state.prefs.globalLorebook).filter(Boolean) : LP.cardsOf(ctx.room, p.id));
  const isOn = (p) => p.on !== false && !(p.owner && p.auto);
  const nameOf = (p) => (LP.isAutoPack(p) && !p.owner ? `${roomName()} · 진행형 자료` : p.name || '자료집');
  const originOf = (p) => (p.origin?.mode === 'split' ? '직접 분리 · 독립 참고' : p.origin ? '가져온 사본 · 독립 참고' : p.owner ? '다른 방 자료' : p.global ? '모든 방 공용' : p.shared ? (isOn(p) ? '기존 자료 · 이 방 사용' : '공용·기존 자료') : p.auto ? '이 방 자동' : '이 방 자료');
  const findPack = (id) => packsNow().find((p) => p.id === id);
  const findCard = (arg) => { const [pid, cid] = String(arg).split('|'); const p = findPack(pid); return { p, c: p && cardsIn(p).find((x) => String(x.id) === cid) }; };
  const speechLine = (c) => LP.speechText(c.speech);

  // ==================== 목록 ====================
  function details(key, head, body, right = '', cls = '') {
    const open = ui.open.has(key);
    return `<details class="rm-card ${cls}" data-key="${esc(key)}"${open ? ' open' : ''}><summary class="rm-card-head" data-mem="fold" data-arg="${esc(key)}">${head}${right}${CHEV}</summary>${open ? `<div class="rm-body">${body()}</div>` : ''}</details>`;
  }
  function entryHtml(p, c) {
    const key = `le-${p.id}|${c.id}`;
    const arg = `${p.id}|${c.id}`;
    const ro = Boolean(p.owner);
    const free = LP.isAutoPack(p) && !p.owner && !O.loreEditable(c) && !LP.isSpeech(c) && !c.origin;
    const how = c.enabled === false ? tag('사용 안 함') : c.anchor ? tag('항상 참고', 'acc') : ctx.semantic ? tag('의미 검색') : tag('키워드');
    return details(
      key,
      `<span class="rm-t"><b>${esc(c.title || '제목 없음')}</b><small>${LP.typeLabel(c.type)} · ${O.loreEditable(c) ? '자동' : '수동 보호'}</small></span>`,
      () => `<p>${esc(LP.isSpeech(c) && c.speech ? speechLine(c) : c.body)}</p>${arr(c.keywords).length ? `<div class="rm-names">${arr(c.keywords).map((k) => tag(esc(k))).join('')}</div>` : ''}${c.quote ? `<details class="rm-fold" data-key="q-${esc(key)}"${ui.open.has(`q-${key}`) ? ' open' : ''}><summary data-mem="fold" data-arg="q-${esc(key)}">근거${CHEV}</summary><div><p>${esc(c.quote)}</p></div></details>` : ''}${ro ? '' : `<div class="rm-actions">${btn('편집', 'enEdit', arg)}${free ? btn('보호 해제', 'enFree', arg) : ''}</div>`}`,
      how
    );
  }
  const entryHit = (q, p, c) => match(q, p.name, c.title, LP.typeLabel(c.type), c.body, c.compact, c.micro, ...arr(c.keywords), c.speech ? speechLine(c) : '');
  function packHtml(p) {
    const q = trim(ui.q);
    const all = cardsIn(p);
    const rows = q ? all.filter((c) => entryHit(q, p, c)) : all;
    const key = `lp-${p.id}`;
    const on = isOn(p);
    const sending = on && ctx.masterOn && ctx.flags.useLorebook;
    const body = () => {
      const by = new Map();
      for (const c of rows) { const k = ORDER.includes(c.type) ? c.type : 'other'; by.set(k, [...(by.get(k) || []), c]); }
      const groups = ORDER.filter((k) => by.has(k)).map((k) => `<section class="rm-group"><div class="rm-date"><b>${LP.typeLabel(k)}</b><small>${fmt(by.get(k).length)}개</small></div>${by.get(k).map((c) => entryHtml(p, c)).join('')}</section>`).join('');
      const menu = p.owner ? '' : `<details class="rm-more" data-key="pm-${esc(p.id)}"${ui.open.has(`pm-${p.id}`) ? ' open' : ''}><summary class="sw-btn" data-mem="fold" data-arg="pm-${esc(p.id)}">팩 관리</summary><div class="rm-menu is-left" role="menu">${p.global ? '' : btn('팩 편집', 'packEdit', p.id)}${p.global || p.shared || !all.length ? '' : btn('선택 카드 분리', 'split', p.id)}${btn('팩 내보내기', 'packExport', p.id)}</div></details>`;
      return `${p.desc ? `<p class="rm-muted">${esc(p.desc)}</p>` : ''}${p.owner ? `<div class="rm-why is-limit"><span>다른 방 소유 팩입니다. 공유 연결 대신 자료 관리 → 다른 방 자료 복사하기에서 독립 사본으로 가져오세요.</span>${btn('팩 내보내기', 'packExport', p.id)}</div>` : ''}${p.owner ? '' : `<div class="rm-acts">${btn('자료 추가', 'enNew', p.id)}${menu}</div>`}${groups || empty(q ? '이 팩에는 일치하는 카드가 없어요.' : '이 팩에는 카드가 없어요.')}`;
    };
    const right = `<span class="rm-badges">${p.owner ? tag('복사 필요', 'warn') : !ctx.flags.useLorebook && on ? tag('자료집 꺼짐', 'warn') : ''}<span class="rm-state ${sending ? 'ok' : ''}"><i></i>${sending ? '전달' : '전달 안 함'}</span></span>${p.owner && p.auto ? '' : `<input type="checkbox" class="sw-sw" data-pack-on="${esc(p.id)}" ${on ? 'checked' : ''} aria-label="${esc(nameOf(p))} 이 방에서 사용">`}`;
    return details(key, `<span class="rm-t"><b>${esc(nameOf(p))}</b><small>${q ? `${fmt(rows.length)} / ` : ''}${fmt(all.length)}개 · ${originOf(p)}</small></span>`, body, right, 'rm-pack');
  }
  function inner() {
    const packs = packsNow();
    const q = trim(ui.q);
    const live = packs.filter(isOn);
    const total = packs.reduce((n, p) => n + cardsIn(p).length, 0);
    const used = live.reduce((n, p) => n + cardsIn(p).filter((c) => c.enabled !== false).length, 0);
    const shown = q ? packs.filter((p) => match(q, p.name, nameOf(p)) || cardsIn(p).some((c) => entryHit(q, p, c))) : packs;
    const order = [...shown].sort((a, b) => Number(Boolean(a.owner)) - Number(Boolean(b.owner)) || Number(isOn(b)) - Number(isOn(a)) || nameOf(a).localeCompare(nameOf(b), 'ko'));
    const parts = [
      ['이 방의 진행형 자료', order.filter((p) => LP.isAutoPack(p) && !p.owner)],
      ['가져온·분리한 자료 묶음', order.filter((p) => p.origin && !p.owner)],
      ['직접 관리·공용 자료', order.filter((p) => !p.origin && !p.auto && !p.owner)],
      ['다른 방 자료 · 복사 후 사용', order.filter((p) => p.owner)],
    ];
    const tip = ctx.manual ? '요약 맡길 AI가 API 연결일 때 바로 실행할 수 있어요 · 웹/복붙 모드에서는 홈의 [지금 정리]나 자료 관리의 수동 정리를 이용해 주세요' : '대화 전체에서 자료집 카드를 추출해 정리해요';
    return `<div class="rm-bar"><span class="rm-grow">자료집 · 사용 자료 ${fmt(used)} / 총 ${fmt(total)}개 · 팩 ${fmt(packs.length)}개</span>${sendSwitch('rphLoreMasterToggle', ctx.flags.useLorebook)}</div>
      <div class="rm-bar"><div class="rm-acts">${btn('자료 팩 가져오기', 'packImport')}${btn('새 자료 팩', 'packNew')}${btn('글에서 자료 만들기', 'convert', '', '', ' id="rphBtnLoreConvert"')}${btn('자료집 지금 정리', 'tidy', '', '', `${ctx.manual ? ' disabled' : ''} title="${tip}"`)}</div></div>
      <div class="rm-filter"><div class="rm-filter-box"><input type="text" id="rphLoreFilter" value="${esc(ui.q)}" placeholder="자료 카드 이름 · 키워드 · 본문 찾기" aria-label="자료 카드 이름 · 키워드 · 본문 찾기" autocomplete="off">${ui.q ? '<button type="button" data-mem="clear" aria-label="검색어 지우기" title="지우기">×</button>' : ''}</div></div>
      ${parts.filter(([, l]) => l.length).map(([t, l]) => `<section class="rm-group"><div class="rm-date"><b>${t}</b><small>${l.length}팩 · 펼치기와 사용 설정은 별개</small></div>${l.map(packHtml).join('')}</section>`).join('') || empty(q ? '검색어와 일치하는 자료 카드가 없어요.' : '자료집 팩이 없어요.')}`;
  }

  function repaint() {
    const p = pane();
    if (!p) return;
    const a = document.activeElement?.id === 'rphLoreFilter' ? document.activeElement : null;
    const at = a ? [a.selectionStart, a.selectionEnd] : null;
    p.innerHTML = inner();
    wireStatic();
    if (at) { const f = $('rphLoreFilter'); f.focus(); f.setSelectionRange(...at); }
  }
  async function commit(msg, cls) {
    await ctx.save();
    repaint();
    if (msg) app.toast(msg, cls);
  }
  // 여러 방이 같이 쓰는 팩을 고치면 그 팩을 쓰는 다른 방도 같이 바뀐다
  async function spread(id, gone = false) {
    const p = arr(ctx.room.lorePacks).find((x) => x.id === id);
    if (!gone && !p?.shared) return;
    for (const r of app.state.rooms) {
      const mine = r.id !== ctx.room.id && arr(r.lorePacks).find((x) => x.id === id && x.shared);
      if (!mine) continue;
      r.lorebook = [...arr(r.lorebook).filter((c) => c?.packId !== id), ...(gone ? [] : JSON.parse(JSON.stringify(LP.cardsOf(ctx.room, id))))];
      if (gone) r.lorePacks = r.lorePacks.filter((x) => x !== mine); else Object.assign(mine, { name: p.name, desc: p.desc });
      await app.S.saveRoom(r);
    }
  }
  async function saveShared(next) {
    app.state.prefs.globalLorebook = next;
    await app.savePrefs();
  }

  // ==================== 창 ====================
  function sheet(title, desc, body, foot, save) {
    app.openModal(
      `<div class="modal-sheet wide rm-sheet"><div class="modal-header"><h2>${title}</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div>
        <div class="modal-content">${desc ? `<div class="sub small">${desc}</div>` : ''}${body}</div>${foot ? `<div class="modal-footer">${foot}</div>` : ''}</div>`,
      { key: 'rph-lore' }
    );
    const b = $('rmSave');
    if (b && save) b.onclick = async () => {
      if (b.disabled) return;
      b.disabled = true;
      try {
        if ((await save()) === null) return void (b.disabled = false);
        await app.closeModal({ force: true });
      } catch (e) {
        b.disabled = false;
        app.toast(e.message, 'warn');
      }
    };
  }
  const mark = () => JSON.stringify([ctx.room.lorebook, ctx.room.lorePacks, app.state.prefs.globalLorebook]);
  const guard = (was) => { if (mark() !== was) throw Error('편집 중 내용이 바뀌었습니다. 다시 열어 주세요.'); };

  function openPack(id) {
    LP.ensure(ctx.room);
    const old = id ? ctx.room.lorePacks.find((p) => p.id === id) : null;
    if (id && !old) return repaint();
    if (old?.owner) return app.toast(FOREIGN, 'warn');
    const was = mark();
    sheet(old ? '자료집 팩 편집' : '새 자료집 팩', '', field('이름', inp('rmTitle', old?.name || '')) + field('설명 · 선택', ta('rmText', old?.desc || '', 3)), FOOT('저장', old && !LP.isAutoPack(old) ? DEL : ''), async () => {
      guard(was);
      const name = trim($('rmTitle').value);
      if (!name) throw Error('자료집 이름을 입력해 주세요.');
      const p = old || { id: LP.newPackId(), on: true, auto: false, origin: null };
      Object.assign(p, { name: name.slice(0, 160), desc: trim($('rmText').value).slice(0, 2000) });
      if (!old) { ctx.room.lorePacks.push(p); ui.open.add(`lp-${p.id}`); }
      await spread(p.id);
      await commit(`자료집 ‘${p.name}’을 저장했습니다.`);
    });
    if ($('rmDel')) $('rmDel').onclick = async () => {
      const n = LP.cardsOf(ctx.room, id).length;
      if (!confirm(`자료집 ‘${old.name}’과 안의 자료 ${n}개를 삭제할까요?`)) return;
      if (old.shared) await spread(id, true);
      ctx.room.lorebook = ctx.room.lorebook.filter((c) => c?.packId !== id);
      ctx.room.lorePacks = ctx.room.lorePacks.filter((p) => p.id !== id);
      await commit(`자료집 ‘${old.name}’을 삭제했습니다.`);
      await app.closeModal({ force: true });
    };
  }

  const wordsOf = (v) => String(v || '').split(',').map(trim).filter(Boolean);
  function openEntry(packId, cardId = '') {
    LP.ensure(ctx.room);
    const pack = findPack(packId);
    if (!pack) return repaint();
    if (pack.owner) return app.toast(FOREIGN, 'warn');
    const old = cardId ? cardsIn(pack).find((c) => String(c.id) === cardId) : null;
    if (cardId && !old) return repaint();
    const was = mark();
    const auto = Boolean(old && O.loreEditable(old) && !old.speech);
    const s = old?.speech || {};
    const one = old && old.compact === undefined && old.micro === undefined;
    const types = [...new Set([...Object.keys(LP.TYPE_LABEL), ...(old?.type ? [old.type] : [])])];
    sheet(
      old ? `${esc(old.title || '자료')} 편집` : '자료 추가',
      auto ? '자동 카드 · 직접 고치면 수동 보호로 바뀌어요' : '',
      `<div class="rm-grid2">${field('이름', inp('rmTitle', old?.title || ''))}${field('종류', `<select class="inp" id="rmType">${types.map((t) => `<option value="${esc(t)}" ${(old?.type || 'lore') === t ? 'selected' : ''}>${LP.typeLabel(t)}</option>`).join('')}</select>`)}</div>
       <div id="rmSpeech" class="rm-grid2">${field('화자', inp('rmFrom', s.speaker || ''))}${field('상대', inp('rmTo', s.target || ''))}${field('부르는 말', inp('rmAddress', s.address || ''))}${field('말투', `<select class="inp" id="rmReg">${Object.entries(LP.REG).map(([k, l]) => `<option value="${k}" ${(s.register || 'other') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}${field('메모', inp('rmNote', s.note || ''))}</div>
       ${field('호출 키워드 · 쉼표로 구분', inp('rmKeys', arr(old?.keywords).join(', ')))}
       ${field('전체', ta('rmFull', old?.body || '', 8), '앵커이거나 깊게 찾을 때')}
       ${one ? '<small class="rm-hint">따로 쓴 요약 없음(전체와 같음)</small>' : ''}
       ${field('요약', ta('rmCompact', old?.compact ?? '', 3), '보통 관련 호출')}${field('한 줄', ta('rmMicro', old?.micro ?? '', 2), '넓게 찾을 때')}
       ${check('rmOn', '사용', old?.enabled !== false, '끄면 이 자료를 보내지 않아요')}${check('rmAnchor', '앵커 · 항상 참고', Boolean(old?.anchor), '관련도와 상관없이 매턴 넣음 · 기억이 길이 한도를 넘는 턴에는 요약·한 줄로 줄여 넣을 수 있음')}`,
      FOOT('저장', old ? DEL : ''),
      async () => {
        guard(was);
        const v = (k) => trim($(k).value);
        const type = $('rmType').value;
        const title = v('rmTitle');
        if (!title) throw Error('자료 이름을 입력해 주세요.');
        let body = v('rmFull').slice(0, LEVEL_MAX.full);
        let speech = null;
        if (type === 'speech') {
          speech = LP.speechOf({ speaker: v('rmFrom'), target: v('rmTo'), address: v('rmAddress'), register: $('rmReg').value, note: v('rmNote'), effectiveTurnSeq: (Number(s.effectiveTurnSeq) || 0) + 1, revision: (Number(s.revision) || 0) + 1 });
          if (!speech || LP.fold(speech.speaker) === LP.fold(speech.target)) throw Error('호칭·말투 자료에는 말하는 인물, 상대 인물, 현재 호칭을 모두 입력해 주세요.');
          body ||= LP.speechText(speech);
        }
        if (!body) throw Error('상세 내용을 입력해 주세요.');
        const keywords = [...new Set(wordsOf($('rmKeys').value))].slice(0, 80);
        const level = (id, k) => { const t = v(id).slice(0, LEVEL_MAX[k]); return !t && old && old[k] === undefined ? undefined : t; };
        const [compact, micro] = [level('rmCompact', 'compact'), level('rmMicro', 'micro')];
        const anchor = type !== 'speech' && $('rmAnchor').checked;
        const enabled = $('rmOn').checked;
        const sig = (c) => JSON.stringify([trim(c.title), c.type, wordsOf(arr(c.keywords).join(', ')), trim(c.body), c.compact, c.micro]);
        const flagsOnly = auto && type !== 'speech' && sig(old) === sig({ title, type, keywords, body, compact, micro });
        const card = { ...(old || { id: LP.newCardId() }), anchor, enabled, updatedAt: Date.now() };
        if (!pack.global) card.packId = pack.id;
        if (!flagsOnly) {
          Object.assign(card, { title: title.slice(0, 160), type, keywords, body, auto: false, prot: Boolean(pack.auto || auto || old?.prot || old?.auto) });
          for (const [k, t] of [['compact', compact], ['micro', micro]]) if (t === undefined || t === body) delete card[k]; else card[k] = t;
          delete card.autoSig;
          if (speech) card.speech = speech; else delete card.speech;
        }
        let list = cardsIn(pack);
        const pair = (c) => c.speech && `${LP.fold(c.speech.speaker)}>${LP.fold(c.speech.target)}`;
        const dup = speech && list.find((c) => c !== old && pair(c) === pair(card));
        if (pack.global) await saveShared(old ? list.map((c) => (c === old ? card : c)).filter((c) => c !== dup) : [...list.filter((c) => c !== dup), card]);
        else {
          const all = ctx.room.lorebook.filter((c) => c !== dup);
          const i = all.indexOf(old);
          if (i >= 0) all[i] = card; else all.push(card);
          ctx.room.lorebook = all;
          await spread(pack.id);
        }
        ui.open.add(`lp-${pack.id}`);
        await commit(`자료 ‘${card.title}’을 저장했습니다.${auto && !flagsOnly ? ' 자동 갱신에서 분리해 수동 보호했습니다.' : ''}${dup ? ' 같은 화자→상대의 이전 호칭 규칙을 교체했습니다.' : ''}`);
      }
    );
    const byType = () => { const sp = $('rmType').value === 'speech'; $('rmSpeech').hidden = !sp; $('rmAnchor').closest('.rph-pick').hidden = sp; };
    $('rmType').onchange = byType;
    byType();
    if (old) $('rmDel').onclick = async () => {
      if (!confirm(`자료 ‘${old.title}’을 삭제할까요?`)) return;
      if (pack.global) await saveShared(cardsIn(pack).filter((c) => c !== old));
      else { ctx.room.lorebook = ctx.room.lorebook.filter((c) => c !== old); await spread(pack.id); }
      await commit(`자료 ‘${old.title}’을 삭제했습니다.`);
      await app.closeModal({ force: true });
    };
  }

  function openSplit(packId) {
    LP.ensure(ctx.room);
    const pack = findPack(packId);
    if (!pack) return repaint();
    const was = mark();
    const picked = new Set();
    let limit = SPLIT_PAGE;
    sheet(
      '선택 카드 분리',
      '선택한 카드만 새 팩으로 이동합니다. 원래 어느 방에서 복사했는지 자동으로 추정하지 않아요. 새 팩은 자동 진행형 갱신에서 제외돼요.',
      `${field('새 묶음 이름', inp('rmTitle', '분리한 자료', '예: 언더커버에서 가져온 자료'))}${field('카드 검색', inp('rmFind', '', '제목·내용'))}
       <div class="rm-bar"><span class="rm-grow" id="rmCount"></span><div class="rm-acts"><button type="button" class="btn sm" id="rmAll">검색 결과 선택</button><button type="button" class="btn sm" id="rmNone">선택 해제</button></div></div><div id="rmList"></div>`,
      FOOT('0개 별도 팩으로 이동', '<button type="button" class="btn" id="rmBackup">분리 전 전체 백업</button>'),
      async () => {
        guard(was);
        const name = trim($('rmTitle').value);
        if (!picked.size || !name || name.length > 160) throw Error('카드를 하나 이상 선택하고 새 묶음 이름(1~160자)을 입력해 주세요.');
        if (!confirm(`선택한 ${picked.size}개 카드를 ‘${name}’ 팩으로 이동할까요?\n\n나머지 카드는 원래 팩에 남습니다. 이동한 카드는 독립 참고 자료가 되어 자동 진행형 갱신에서 제외됩니다. 원래 어느 방에서 가져왔는지는 추정하지 않습니다.`)) return null;
        const from = { room: ctx.room, name: roomName(), pack, mode: 'split' };
        const p = { id: LP.newPackId(), name, desc: '사용자가 선택해 분리한 독립 자료 · 과거 원본방은 추정하지 않음', on: pack.on !== false, auto: false, origin: LP.origin(from) };
        const moved = cardsIn(pack).filter((c) => picked.has(String(c.id)));
        ctx.room.lorebook = [...ctx.room.lorebook.filter((c) => !moved.includes(c)), ...moved.map((c) => LP.copyCard(c, LP.origin({ ...from, card: c }), p.id))];
        ctx.room.lorePacks.push(p);
        await commit('선택 카드만 별도 팩으로 이동했습니다.');
      }
    );
    const hits = () => cardsIn(pack).filter((c) => match($('rmFind').value, c.title, c.body));
    const draw = () => {
      const rows = hits();
      $('rmCount').textContent = `선택 ${fmt(picked.size)}개 · 검색 결과 ${fmt(rows.length)}개`;
      $('rmSave').textContent = `${fmt(picked.size)}개 별도 팩으로 이동`;
      $('rmList').innerHTML = rows.slice(0, limit).map((c) => `<label class="rph-pick"><input type="checkbox" value="${esc(c.id)}" ${picked.has(String(c.id)) ? 'checked' : ''}><span><b>${esc(c.title)}</b><small>${LP.typeLabel(c.type)} · ${esc(String(c.body).slice(0, 120))}</small></span></label>`).join('') + (rows.length > limit ? '<button type="button" class="btn sm" id="rmMore">더 보기</button>' : '');
      if ($('rmMore')) $('rmMore').onclick = () => { limit += SPLIT_PAGE; draw(); };
    };
    $('rmFind').oninput = () => { limit = SPLIT_PAGE; draw(); };
    $('rmList').onchange = (e) => { if (e.target.checked) picked.add(e.target.value); else picked.delete(e.target.value); draw(); };
    $('rmAll').onclick = () => { for (const c of hits()) picked.add(String(c.id)); draw(); };
    $('rmNone').onclick = () => { picked.clear(); draw(); };
    $('rmBackup').onclick = () => app.backup();
    draw();
  }

  // ==================== 팩 파일 ====================
  const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  function packsInFile(data) {
    const base = '가져온 자료집';
    if (Array.isArray(data)) return [{ src: {}, list: data, name: base }];
    if (!isObj(data)) return null;
    const format = String(data.format || '');
    const so = data.source;
    if (data._rpHelperBackup === true || (format && format !== 'rph-lore-pack') || data.mode === 'replace_auto_only' || (so && (so.auto_pack_id || so.rp_source_sha256 || so.auto_pack_sha256 || so.tail_token))) return null;
    if (['entries', 'lore', 'packs', 'characterLibraries', 'libraries', 'loreEntries'].some((k) => Object.hasOwn(data, k) && !Array.isArray(data[k]))) return null;
    const out = [];
    const direct = data.entries || data.lore;
    if (direct && format !== 'rph-lore-pack' && data.packs && direct.some((e) => trim(e?.packName))) {
      const by = new Map();
      for (const e of direct) { const n = trim(e?.packName) || base; by.set(n, [...(by.get(n) || []), e]); }
      for (const [name, list] of by) out.push({ src: { name }, list, name });
    } else if (direct) out.push({ src: data, list: direct, name: base });
    const more = [...arr(data.packs).map((p) => [p, true]), ...[...arr(data.characterLibraries), ...arr(data.libraries)].map((p) => [p, p?.kind === 'lore' || p?.format === 'rph-lore-pack'])];
    for (const [i, [p, ok]] of more.entries()) {
      const list = Array.isArray(p?.entries) ? p.entries : p?.lore;
      if (!isObj(p) || !ok || !Array.isArray(list)) return null;
      out.push({ src: p, list, name: `${base} ${i + 1}` });
    }
    if (data.loreEntries) out.push({ src: {}, list: data.loreEntries, name: base });
    return out.length ? out : null;
  }
  async function importFile(file) {
    if (file.size > 25 * 1024 * 1024) throw Error('자료집 파일은 25MB까지 가져올 수 있습니다.');
    let data;
    try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch (_) { throw Error('올바른 JSON 파일이 아닙니다.'); }
    const found = packsInFile(data);
    if (!found) throw Error('자료집을 찾지 못했습니다.');
    if (found.some((x) => !x.list.length)) throw Error('이 팩에는 카드가 없습니다.');
    const made = [];
    let total = 0, added = 0;
    LP.ensure(ctx.room);
    for (const x of found) {
      const scopeId = trim(x.src.scopeId) || LP.newPackId();
      const cards = RP.extractLoreCardsFromLibrary({ entries: x.list, scopeId });
      if (cards.length !== x.list.length) throw Error('원본 카드 개수가 변환 중 바뀝니다. 팩을 먼저 확인해 주세요.');
      const name = trim(x.src.name || x.src.packName || x.src.title) || x.name;
      const owner = trim(x.src.ownerChatId);
      const at = { sourceRoomId: owner, sourceApiChatId: trim(x.src.ownerApiChatId) || owner.split('::')[0], sourceRoomName: owner ? app.state.rooms.find((r) => [r.sourceChatId, r.id].includes(owner))?.title || owner : '공용·기존 자료', sourcePackId: scopeId, sourcePackName: name, copiedAt: new Date().toISOString(), mode: 'copy' };
      const have = new Set(arr(ctx.room.lorebook).filter((c) => c?.origin?.sourceRoomId === owner && c.origin.sourcePackId === scopeId).map((c) => `${c.origin.sourceEntryId}|${LP.meaning(c)}`));
      const p = { id: LP.newPackId(), name: /^(?:이 방(?:의)?\s*(?:진행형\s*)?자료|이 방 자료)$/u.test(name) ? '자료 사본' : `${name} 사본`.slice(0, 160), desc: trim(x.src.description).slice(0, 2000), on: true, auto: false, origin: at };
      const fresh = cards.filter((c) => !have.has(`${c.id}|${LP.meaning(c)}`)).map((c) => ({ ...LP.copyCard(c, { ...at, sourceEntryId: String(c.id) }, p.id), prot: Boolean(c.prot) }));
      total += cards.length;
      added += fresh.length;
      if (fresh.length) made.push({ p, fresh });
    }
    for (const { p, fresh } of made) { ctx.room.lorePacks.push(p); ctx.room.lorebook.push(...fresh); }
    if (made.length) await commit(`자료집 ‘${made.map((m) => m.p.name).join('’, ‘')}’을 저장했습니다.`);
    if (added < total) app.toast(`동일 출처·동일 내용의 기존 사본 ${total - added}개는 추가하지 않습니다. 기존 사본의 사용 설정은 바꾸지 않습니다.`, 'info', 6000);
  }

  // ==================== 글에서 자료 만들기 ====================
  function openConvert() {
    LP.ensure(ctx.room);
    const room = ctx.room;
    const api = !ctx.manual;
    let via = api ? 'api' : 'manual', src = '', answer = '', target = '', name = '', busy = false;
    const keep = () => { src = $('rpLoreSrc')?.value ?? src; answer = $('rpLoreAnswer')?.value ?? answer; target = $('rpLoreTarget')?.value ?? target; name = $('rpLoreName')?.value ?? name; };
    const paint = () => {
      sheet(
        '글에서 자료 만들기',
        '설정 문서·위키 글을 붙여 넣으면 AI가 자료 카드로 나눠요 (API 없이 웹 AI로도 가능)',
        `<div class="rm-grid2">${field('변환할 AI', `<select class="inp" id="rpLoreVia">${api ? `<option value="api" ${via === 'api' ? 'selected' : ''}>요약 맡길 AI</option>` : ''}<option value="manual" ${via === 'manual' ? 'selected' : ''}>직접 복사 · 붙여넣기</option></select>`)}
         ${field('넣을 곳', `<select class="inp" id="rpLoreTarget"><option value="">새 팩 만들기</option>${LP.packs(room).filter((p) => !p.owner).map((p) => `<option value="${esc(p.id)}" ${target === p.id ? 'selected' : ''}>${esc(nameOf(p))}</option>`).join('')}</select>`)}</div>
         ${target ? '' : field('새 팩 이름', inp('rpLoreName', name, '예: 세력도'))}
         ${field('변환할 원문', `<textarea class="inp" id="rpLoreSrc" rows="9" placeholder="세계관·인물·장소·규칙 원문을 여기에 붙여 넣기 (20자 이상)">${esc(src)}</textarea>`, '한 번에 120,000자까지 · 초과하면 나눠서 변환하세요.')}
         ${via === 'manual' ? `<div class="rm-acts"><button type="button" class="btn sm" id="rpLoreCopy">변환 요청문 복사</button><button type="button" class="btn sm" id="rpLoreTxt">TXT로 받기</button><a href="https://chatgpt.com/" target="_blank" rel="noopener" class="btn sm soft">ChatGPT ↗</a><a href="https://gemini.google.com/app" target="_blank" rel="noopener" class="btn sm soft">Gemini ↗</a><a href="https://claude.ai/new" target="_blank" rel="noopener" class="btn sm soft">Claude ↗</a></div><small class="rm-hint" id="rpLoreLong" hidden>요청문이 25,000자를 넘어 Gemini 입력창에서 잘릴 수 있어요. TXT로 받아 첨부해 주세요.</small>${field('답 JSON', `<textarea class="inp" id="rpLoreAnswer" rows="6">${esc(answer)}</textarea>`)}` : ''}`,
        `<span style="flex:1"></span><button type="button" class="btn" data-close-modal>취소</button><button type="button" class="btn primary" id="rpLoreRun" ${busy ? 'disabled' : ''}>${busy ? '변환 중…' : via === 'manual' ? '답 확인 · 자료 만들기' : 'AI로 변환'}</button>`
      );
      $('rpLoreVia').onchange = $('rpLoreTarget').onchange = () => { keep(); via = $('rpLoreVia').value; paint(); };
      const request = () => { keep(); return RT.loreRequest(src).manualText; };
      const sized = () => { if ($('rpLoreLong')) $('rpLoreLong').hidden = $('rpLoreSrc').value.length <= 25000; };
      $('rpLoreSrc').oninput = sized;
      sized();
      if ($('rpLoreCopy')) $('rpLoreCopy').onclick = async () => {
        try { await navigator.clipboard.writeText(request()); app.toast('변환 요청문을 복사했어요.'); } catch (e) { app.toast(e.message || '복사하지 못했어요. [TXT로 받기]를 눌러 주세요.', 'warn'); }
      };
      if ($('rpLoreTxt')) $('rpLoreTxt').onclick = () => { try { app.download(request(), '자료변환요청.txt', 'text/plain;charset=utf-8'); } catch (e) { app.toast(e.message, 'warn'); } };
      $('rpLoreRun').onclick = async () => {
        keep();
        try {
          let cards;
          if (via === 'manual') cards = RT.parseLoreAnswer(answer);
          else {
            RT.loreRequest(src);
            busy = true;
            paint();
            cards = await RT.convertLore({ source: src, room, story: ctx.story, prefs: app.state.prefs, secrets: app.state.secrets });
          }
          const pack = RT.applyLore(room, cards, { packId: target, name: trim(name) });
          if (room === ctx.room) { await spread(pack.id); ui.open.add(`lp-${pack.id}`); await commit(`자료집 변환 완료 · ${cards.length}개 자료`); } else await app.S.saveRoom(room);
          busy = false;
          if ($('rpLoreRun')) await app.closeModal({ force: true });
        } catch (e) {
          busy = false;
          if ($('rpLoreRun')) paint();
          app.toast(e.message || '자료로 바꾸지 못했어요.', 'err', 5000);
        }
      };
    };
    paint();
  }

  // ==================== 자료집 지금 정리 ====================
  async function openTidy() {
    const { room, story, persona } = ctx;
    let job = await TD.load(room);
    let busy = TD.busy(room.id) ? 'run' : '', error = '', notice = '', count = '';
    const left = () => job.segments.filter((s) => s.status !== 'complete').length;
    const resetCount = () => { count = job && !['complete', 'applied'].includes(job.status) ? String(Math.max(1, left())) : ''; };
    resetCount();
    sheet(TD.LABEL, '전체 대화를 읽고, 이 묶음만 새롭게 정리해요.', '<div id="rmTidy"></div>', '<span class="sub small" id="rmTidySub" style="flex:1"></span><span id="rmTidyFoot" class="rm-acts"></span>');
    const box = $('rmTidy');
    const act = async (kind, fn) => {
      if (busy) return;
      busy = kind;
      error = notice = '';
      draw();
      try { job = (await fn()) || job; } catch (e) { error = e.message || String(e); job = (await TD.load(room)) || job; }
      busy = '';
      resetCount();
      draw();
    };
    const DO = {
      read: () => { if (job && job.status !== 'applied' && !confirm('저장된 미적용 작업을 새 대화로 교체할까요?')) return; act('read', () => TD.read(room, persona)); },
      split: () => act('split', () => TD.split(room, persona, job, Number(count))),
      run: () => {
        if (left() && Number(count) !== left()) { error = '구간 수가 바뀌었습니다. 배분하기를 먼저 눌러 주세요.'; return draw(); }
        act('run', () => TD.run({ room, story, persona, prefs: app.state.prefs, secrets: app.state.secrets, onChange: (j) => { job = j; draw(); } }));
      },
      stop: () => { TD.stop(); notice = '현재 요청이 끝나면 멈춥니다.'; draw(); },
      apply: () => act('apply', async () => { const j = await TD.apply(room, persona); notice = `적용 완료${j.held.length ? ` · 보호 카드 변경 제안 ${j.held.length}건 보류` : ''}`; if (ctx.room === room) await commit(''); return j; }),
      file: () => app.download(JSON.stringify({ schema_version: '1', cards: job.cards.map((c) => ({ type: c.type, title: c.title, aliases: c.aliases, keywords: c.keywords, full: LP.textAt(c), compact: LP.textAt(c, 'compact'), micro: LP.textAt(c, 'micro'), anchor: Boolean(c.anchor) })) }, null, 2), '자료집_정리결과.json'),
      guide: () => app.openGuides(TD.GUIDE),
    };
    function draw() {
      if (!box.isConnected) return;
      const open = new Set([...box.querySelectorAll('details[open]')].map((d) => d.dataset.key));
      const complete = job?.status === 'complete', applied = job?.status === 'applied', ready = job && !complete && !applied;
      const done = job ? job.segments.length - left() : 0, total = job?.segments.length || 0;
      const step = !job ? 0 : complete || applied || done || busy === 'run' ? 2 : 1;
      const plan = RP.resolveSummarizerPlan(app.state.prefs, app.state.secrets, room.id);
      const st = complete ? TD.stats(room, job) : null;
      const STATE = { pending: '대기', running: busy ? '분석 중' : '대기', failed: '실패', complete: '완료' };
      const b = (label, k, cls = '') => `<button type="button" class="btn ${cls}" data-do="${k}"${busy && k !== 'stop' ? ' disabled' : ''}>${label}</button>`;
      const fold = (key, title, body) => `<details class="rm-fold" data-key="${key}"${open.has(key) ? ' open' : ''}><summary>${title}${CHEV}</summary><div>${body}</div></details>`;
      const shown = error || (!busy && ['failed', 'paused'].includes(job?.status) ? job.message : '');
      const say = notice || (!shown && busy === 'run' ? job?.message : '') || (applied ? '정리한 결과가 저장됐어요.' : '');
      box.innerHTML = `<ol class="rm-steps">${['대화 읽기', '구간 나누기', '정리 · 적용'].map((l, i) => `<li class="${i === step ? 'is-now' : i < step ? 'is-done' : ''}"><i>0${i + 1}</i>${l}</li>`).join('')}</ol>
        <div class="rm-status"><b>전체 확정 대화에서 정리할 내용</b><div class="rm-names">${['세계관', '물건·복장', '장소·조직', '핵심 대사'].map((t) => tag(t)).join('')}</div>선택한 묶음을 처음부터 다시 정리해요. 수동·보호 인물과 자료는 유지하고, 결과 확인 후 적용해요.<div class="rm-bar"><span class="rm-grow">${esc(plan.callable ? plan.modelLabel : '모델 연결 설정 필요')}</span>${b('지침 보기', 'guide', 'sm')}</div></div>
        ${job && !applied ? `<div class="rm-metrics"><div><small>확정 대화</small><b>${fmt(job.turns)}개</b></div><div><small>원문 분량</small><b>${fmt(job.chars)}자</b></div><div><small>분할 구간</small><b>${fmt(total)}개</b></div></div>` : ''}
        ${job ? '' : empty('<b>먼저 전체 대화를 불러오세요</b><br>분량을 확인하고 구간 수를 정할 수 있어요. 대화 읽기는 AI 생성 API를 사용하지 않아요.')}
        ${ready && left() ? `<div class="rm-bar"><span class="rm-grow"><b>${done ? '남은 대화 나누기' : '몇 구간으로 나눌까요?'}</b><br>${done ? `완료한 ${done}구간은 그대로 보존해요.` : '원문 길이를 맞춰 AI 답변 끝에서 나눠요.'}</span><span class="rm-acts"><input type="number" class="inp rm-count" id="rmTidyCount" min="1" step="1" value="${esc(count)}" aria-label="구간 수"${busy ? ' disabled' : ''}>${b('배분하기', 'split')}</span></div>` : ''}
        ${job ? `<div class="rm-date"><b>${applied ? '적용 완료' : complete ? '정리 결과 준비됨' : busy === 'run' ? '대화를 정리하고 있어요' : '구간별 진행'}</b><small>${done} / ${total} 완료</small></div><progress class="rm-progress" max="${total}" value="${done}"></progress>${job.segments.map((s) => `<div class="rm-pickrow"><span class="rm-t"><b>${s.index}구간</b><small>${fmt(s.start + 1)}–${fmt(s.end)}번째 대화 · ${fmt(s.chars)}자</small></span>${tag(STATE[s.status] || s.status, s.status === 'complete' ? 'acc' : s.status === 'failed' ? 'warn' : '')}</div>`).join('')}` : ''}
        ${complete ? `<div class="rm-bar"><span class="rm-grow"><b>적용 전 결과 확인</b><br>추가 ${st.added} · 변경 ${st.changed} · 제거 ${st.removed}${job.held.length ? ` · 보호 카드 변경 제안 ${job.held.length}건` : ''}</span>${b('결과 파일', 'file')}</div>${fold('result', '정리 결과 펼치기', `<pre class="rm-pre">${esc(job.cards.map((c) => `[${LP.typeLabel(c.type)}] ${c.title}\n${c.body}`).join('\n\n'))}</pre>`)}${job.notices.length ? fold('notes', `적용하지 못한 카드 ${job.notices.length}건`, `<p>${esc(job.notices.join('\n'))}</p>`) : ''}<small class="rm-hint">결과 적용을 눌러야 현재 데이터에 저장돼요.</small>` : ''}
        ${shown ? `<div class="rm-why is-limit" role="alert">${esc(shown)}</div>` : ''}${say ? `<div class="rm-status" role="status">${esc(say)}</div>` : ''}
        ${fold('help', '구간 나누기와 이어하기 안내', '<p>처음에는 원문 약 30만 자당 한 구간을 제안합니다. 원하는 구간 수로 바꿀 수 있으며, AI 답변 중간을 자르지 않아요.</p><p>실제 요청에는 지침과 앞 구간의 정리 결과가 추가돼요. 모델 한도 오류가 나면 남은 구간 수를 늘려 주세요. 성공한 구간은 다시 호출하지 않아요.</p>')}`;
      $('rmTidySub').textContent = busy === 'run' ? '완료 구간은 자동 저장돼요.' : complete ? '확인한 결과를 적용하세요.' : applied ? '저장 완료' : '결과 확인 후 최종 적용';
      $('rmTidyFoot').innerHTML = (job ? b('대화 다시 읽기', 'read') : '') + (busy === 'run' ? b('현재 요청 뒤 중단', 'stop') : !job ? b('대화 읽기', 'read', 'primary') : ready ? b(left() ? (done ? '이어서 AI 정리' : 'AI 정리 시작') : '결과 확인', 'run', 'primary') : complete ? b('결과 적용', 'apply', 'primary') : '');
      if ($('rmTidyCount')) $('rmTidyCount').oninput = (e) => { count = e.target.value; };
    }
    box.closest('.modal-sheet').onclick = (e) => { const t = e.target.closest('[data-do]'); if (t && !t.disabled) DO[t.dataset.do](); };
    draw();
    // 창을 닫았다 다시 열었을 때도 돌고 있는 작업을 따라간다
    if (busy) { const t = setInterval(async () => { if (!box.isConnected) return clearInterval(t); job = await TD.load(room); if (!TD.busy(room.id)) { busy = ''; resetCount(); clearInterval(t); } draw(); }, 1500); }
  }

  // ==================== 누르기 ====================
  const ACT = {
    fold(key) { if (ui.open.has(key)) ui.open.delete(key); else ui.open.add(key); repaint(); },
    clear() { ui.q = ''; repaint(); $('rphLoreFilter')?.focus(); },
    packNew: () => openPack(''),
    packEdit: (id) => { ui.open.delete(`pm-${id}`); openPack(id); },
    split: (id) => { ui.open.delete(`pm-${id}`); openSplit(id); },
    async packExport(id) {
      const p = findPack(id);
      LP.ensure(ctx.room);
      const file = p.global ? await global.DearestRphBackup.packJson({ id: 'shared', lorebook: cardsIn(p).map((c) => ({ ...c, packId: id })), lorePacks: [{ ...SHARED_PACK, on: true }] }, id) : await global.DearestRphBackup.packJson(ctx.room, id);
      if (!file) throw Error('이 팩에는 카드가 없습니다.');
      app.download(JSON.stringify(file, null, 2), `RP도우미_자료집_${String(file.name || '자료집').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80)}.json`);
      app.toast(`‘${file.name}’ 자료집을 내보냈습니다.`);
    },
    packImport() {
      const f = document.createElement('input');
      f.type = 'file';
      f.accept = '.json,application/json';
      f.id = 'rphInpLorePackFile';
      f.hidden = true;
      pane().append(f);
      f.onchange = () => { const file = f.files?.[0]; f.remove(); if (file) importFile(file).catch((e) => app.toast(`불러오기 실패: ${e.message}`, 'err', 6000)); };
      f.click();
    },
    convert: openConvert,
    tidy: openTidy,
    enNew: (id) => openEntry(id),
    enEdit(arg) { const { p, c } = findCard(arg); if (c) openEntry(p.id, String(c.id)); },
    async enFree(arg) {
      const { c } = findCard(arg);
      if (!c || !confirm('지금은 AI가 내용을 바꾸지 않아요. 풀면 AI가 다시 고치거나 지울 수 있어요.')) return;
      Object.assign(c, { auto: true, prot: false, updatedAt: Date.now() });
      c.autoSig = O.loreSig(c);
      await commit('보호를 풀었어요. 다음 정리부터 AI가 이 항목을 다시 다뤄요.');
    },
  };
  async function setPackOn(id, on) {
    if (id === LP.SHARED) ctx.room.lorePacksOff = on ? [] : [LP.SHARED];
    else { LP.ensure(ctx.room); ctx.room.lorePacks.find((p) => p.id === id).on = on; }
    await commit(on ? '이 방에서 자료집을 사용합니다.' : '이 방에서 자료집을 껐습니다.');
  }
  function wireStatic() {
    const f = $('rphLoreFilter');
    f.oninput = () => {
      ui.q = f.value;
      // 찾은 카드가 든 팩은 펼쳐 둔다
      if (trim(ui.q)) for (const p of packsNow()) if (cardsIn(p).some((c) => entryHit(ui.q, p, c))) ui.open.add(`lp-${p.id}`);
      repaint();
    };
    ctx.wire();
  }

  function html(next) {
    ctx = next;
    if (ui?.roomId !== ctx.room.id) ui = { roomId: ctx.room.id, q: '', open: new Set([`lp-${LP.autoId(ctx.room)}`]) };
    return `<div class="rph-mem" id="rphLorePane">${inner()}</div>`;
  }
  function bind() {
    const p = pane();
    if (!p) return;
    p.onclick = (e) => {
      if (e.target.matches('input')) return;
      const b = e.target.closest('[data-mem]');
      if (!b || b.disabled) return;
      e.preventDefault();
      Promise.resolve().then(() => ACT[b.dataset.mem](b.dataset.arg)).catch((err) => app.toast(err.message, 'warn'));
    };
    p.onchange = (e) => { const id = e.target.dataset?.packOn; if (id) setPackOn(id, e.target.checked).catch((err) => app.toast(err.message, 'warn')); };
    wireStatic();
  }
  global.DearestRphLore = { use: (tools) => { app = tools; }, html, bind };
})(window);
