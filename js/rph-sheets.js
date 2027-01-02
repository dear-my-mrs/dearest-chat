/* 원본 RP 도우미의 지침 고치기 창과 기본 프리셋 창.
   app.js가 use()로 화면 도구를 넘겨 준다. */
(function (global) {
  'use strict';

  const GD = global.DearestRphGuides;
  let app = null; // { state, savePrefs, openModal, closeModal, toast, esc, uid }
  const $ = (id) => document.getElementById(id);
  const trim = (v) => String(v ?? '').trim();
  const clone = (v) => JSON.parse(JSON.stringify(v));

  const sheet = (id, title, body, foot, key) =>
    app.openModal(
      `<div class="modal-sheet wide" id="${id}">
        <div class="modal-header"><h2>${title}</h2><button type="button" class="tbtn icon" data-close-modal aria-label="닫기">✕</button></div>
        <div class="modal-content">${body}</div>
        <div class="modal-footer">${foot}</div>
      </div>`,
      { key }
    );

  // ==================== 지침 고치기 ====================
  // 실제로 요청에 쓰이는 지침만 보여 준다
  const USED = new Set([
    'apiCommon', 'apiMemory', 'apiThreads', 'apiTimeline', 'apiObserve', 'apiSpeech', 'apiRelationships', 'apiDate', 'apiDelta',
    'apiRecall', 'apiBundleMemory', 'apiBundlePeople', 'apiLoreConversion',
    'externalAll', 'externalMemory', 'externalPeople', 'externalRelationships', 'manualRelay',
  ]);
  const slotsOf = (group) => GD.CATALOG.filter(([id, , g]) => g === group && USED.has(id));

  function openGuides(group = 'api') {
    const { esc } = app;
    const ext = group === 'external';
    const rows = slotsOf(group);
    const edits = {};
    let cur = rows[0][0];
    const now = () => edits[cur] ?? GD.text(cur);
    sheet(
      'rphGuideSheet',
      ext ? '수동 전체 정리 지침' : 'API 추출 지침',
      `<select class="inp" id="rphGuidePick" aria-label="지침 선택">${rows.map(([id, name]) => `<option value="${id}">${esc(name)}</option>`).join('')}</select>
       <div class="sub small">모든 방 공통입니다. 저장한 뒤 시작하는 요청${ext ? '과 내보내기' : ''}부터 적용합니다.</div>
       <div class="sub small" id="rphGuideStale" hidden>이전 버전에서 직접 저장한 글이라 새 기본 지침의 바뀐 문장이 들어 있지 않습니다. 새 문장을 쓰려면 [기본값]을 누른 뒤 저장하세요.</div>
       <textarea class="inp rph-guide-text" id="rphGuideText" aria-label="지침 내용" spellcheck="false"></textarea>`,
      `<button type="button" class="btn" id="rphGuideDefault" style="margin-right:auto">기본값</button>
       <button type="button" class="btn" data-close-modal>취소</button>
       <button type="button" class="btn primary" id="rphGuideSave">지침 저장</button>`,
      'rph-guides'
    );
    const box = $('rphGuideText');
    const show = () => {
      box.value = now();
      box.scrollTop = 0;
      $('rphGuideStale').hidden = !GD.stale(cur) || edits[cur] !== undefined;
    };
    show();
    $('rphGuidePick').onchange = (e) => {
      cur = e.target.value;
      show();
    };
    box.oninput = () => { edits[cur] = box.value; };
    $('rphGuideDefault').onclick = () => {
      edits[cur] = GD.DEFAULTS[cur];
      show();
    };
    $('rphGuideSave').onclick = async () => {
      try {
        GD.save(app.state.prefs, edits);
      } catch (err) {
        app.toast(err.message, 'err', 4000);
        return;
      }
      await app.savePrefs();
      await app.closeModal({ force: true });
      app.toast('지침을 저장했습니다.');
    };
  }

  // ==================== 기본 프리셋 ====================
  const KIND = {
    extra: { title: '기타 · OOC 기본 프리셋', load: '이 방 기타 불러오기', name: '기타', list: 'extraRules' },
    character: { title: '캐릭터 기본 프리셋', load: '이 방 캐릭터 불러오기', name: '캐릭터', list: 'characterSlots' },
  };
  const newId = () => `preset-${crypto.randomUUID()}`;
  const PRESET_ID = /^preset-[A-Za-z0-9_-]{8,100}$/;

  function cleanPreset(doc, kind) {
    const base = Array.isArray(doc) ? { items: doc } : doc && typeof doc === 'object' ? doc : {};
    const seen = new Set();
    const items = [];
    (Array.isArray(base.items) ? base.items : []).slice(0, 50).forEach((src, i) => {
      const content = String(src?.content || '').slice(0, 50000);
      if (!content.trim()) return;
      let id = String(src.id || '');
      if (!PRESET_ID.test(id) || seen.has(id)) id = newId();
      seen.add(id);
      const row = { id, title: trim(src.title).slice(0, 100) || `${KIND[kind].name} ${i + 1}`, content, enabled: src.enabled !== false, retentionTurns: 0 };
      if (kind === 'character') row.aliases = (Array.isArray(src.aliases) ? src.aliases : String(src.aliases || '').split(',')).map(trim).filter(Boolean);
      items.push(row);
    });
    return { version: 1, updatedAt: String(base.updatedAt || ''), items };
  }
  const readPreset = (kind) => cleanPreset(app.state.prefs.rphPresets?.[kind], kind);
  const writePreset = (doc, kind, keepTime = false) => {
    const next = cleanPreset(doc, kind);
    if (!keepTime) next.updatedAt = new Date().toISOString();
    app.state.prefs.rphPresets = { ...(app.state.prefs.rphPresets || {}), [kind]: next };
    return next;
  };
  const toSlot = (p, kind) =>
    kind === 'character'
      ? { id: app.uid('cs'), title: p.title, keywords: [...(p.aliases || [])], content: p.content, alwaysOn: true, enabled: p.enabled, defaultPresetId: p.id }
      : { id: app.uid('ex'), title: p.title, content: p.content, retentionTurns: 0, enabled: p.enabled, defaultPresetId: p.id };
  // 새 방에 처음 넣을 항목
  const initialSlots = () => ({
    extraRules: readPreset('extra').items.map((p) => toSlot(p, 'extra')),
    characterSlots: readPreset('character').items.map((p) => toSlot(p, 'character')),
  });
  function applyToRoom(room, kind) {
    const list = (room[KIND[kind].list] = room[KIND[kind].list] || []);
    for (const p of readPreset(kind).items) {
      const made = toSlot(p, kind);
      const hit = list.find((s) => s.defaultPresetId === p.id) || list.find((s) => !s.defaultPresetId && trim(s.title) === p.title && String(s.content || '') === p.content);
      if (hit) Object.assign(hit, made, { id: hit.id });
      else list.push(made);
    }
  }

  function openPresets(kind, room, onSaved) {
    const { esc } = app;
    const K = KIND[kind];
    let list = clone(readPreset(kind).items);
    const read = () => document.querySelectorAll('[data-preset]').forEach((el, i) => {
      list[i].title = el.querySelector('[data-p="title"]').value;
      list[i].content = el.querySelector('[data-p="content"]').value;
      list[i].enabled = el.querySelector('[data-p="on"]').checked;
      if (kind === 'character') list[i].aliases = el.querySelector('[data-p="aliases"]').value;
    });
    const rows = () =>
      list
        .map(
          (p, i) => `<div class="rph-preset" data-preset="${i}">
            <div class="rph-preset-top">
              <input class="inp" data-p="title" value="${esc(p.title)}" placeholder="이름" aria-label="프리셋 이름">
              <label class="rph-preset-on"><input type="checkbox" data-p="on" ${p.enabled ? 'checked' : ''}> 자동 켜기</label>
              <button type="button" class="btn sm" data-preset-del="${i}">삭제</button>
            </div>
            ${kind === 'character' ? `<input class="inp" data-p="aliases" value="${esc([].concat(p.aliases || []).join(', '))}" placeholder="별칭, 쉼표로 구분" aria-label="별칭">` : ''}
            <textarea class="inp" data-p="content" rows="5" aria-label="내용">${esc(p.content)}</textarea>
          </div>`
        )
        .join('') || '<div class="sub small">프리셋이 없습니다.</div>';
    sheet(
      'rphPresetSheet',
      K.title,
      `<div class="sub small">새 방을 열 때 ${K.name} 항목에 자동으로 넣습니다.</div>
       <div class="rph-pick-bar"><button type="button" class="btn sm" id="rphPresetAdd">프리셋 추가</button>${room ? `<button type="button" class="btn sm" id="rphPresetLoad">${K.load}</button>` : ''}</div>
       <div id="rphPresetList"></div>`,
      `<button type="button" class="btn" data-close-modal>취소</button>
       ${room ? '<button type="button" class="btn" id="rphPresetApply">저장하고 이 방에도 적용</button>' : ''}
       <button type="button" class="btn primary" id="rphPresetSave">저장</button>`,
      `rph-presets-${kind}`
    );
    const paint = () => {
      $('rphPresetList').innerHTML = rows();
      document.querySelectorAll('[data-preset-del]').forEach((b) => {
        b.onclick = () => {
          read();
          list.splice(Number(b.dataset.presetDel), 1);
          paint();
        };
      });
    };
    paint();
    $('rphPresetAdd').onclick = () => {
      read();
      list.push({ id: newId(), title: '', content: '', enabled: true, aliases: [] });
      paint();
      document.querySelector('[data-preset]:last-child [data-p="title"]')?.focus();
    };
    if (room)
      $('rphPresetLoad').onclick = () => {
        if (list.length && !global.confirm(`현재 방 ${K.name} 항목으로 편집 중인 프리셋을 바꿀까요?`)) return;
        const used = new Set();
        list = (room[K.list] || []).map((s) => {
          const old = String(s.defaultPresetId || '');
          const id = PRESET_ID.test(old) && !used.has(old) ? old : newId();
          used.add(id);
          return { id, title: s.title || '', content: s.content || '', enabled: s.enabled !== false, aliases: s.keywords || [] };
        });
        paint();
      };
    const save = async (apply) => {
      read();
      writePreset({ items: list }, kind);
      await app.savePrefs();
      if (apply) applyToRoom(room, kind);
      await app.closeModal({ force: true });
      await onSaved?.(apply);
      app.toast(apply ? '프리셋을 저장하고 이 방에도 적용했습니다.' : '프리셋을 저장했습니다.');
    };
    $('rphPresetSave').onclick = () => save(false);
    if (room) $('rphPresetApply').onclick = () => save(true);
  }

  // ==================== 백업의 공용 설정 ====================
  const hasSettings = (d) => Boolean(d?.guides || d?.defaultExtraPreset || d?.defaultCharacterPreset || d?.cognitionSettings);
  function importSettings(d) {
    const p = app.state.prefs;
    if (d.guides) GD.importAll(p, d.guides);
    if (d.defaultExtraPreset != null) writePreset(d.defaultExtraPreset, 'extra', true);
    if (d.defaultCharacterPreset != null) writePreset(d.defaultCharacterPreset, 'character', true);
    if (d.cognitionSettings) p.rphCognition = clone(d.cognitionSettings);
  }
  // 백업 원본에 같은 내용이 있으면 원본의 글자를 그대로 둔다. was는 백업 원본의 값
  function exportSettings() {
    const p = app.state.prefs;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const preset = (kind) => p.rphPresets?.[kind] && ((was) => (was && same(cleanPreset(was, kind).items.map((x, i) => ({ ...x, id: p.rphPresets[kind].items[i]?.id })), p.rphPresets[kind].items) ? was : p.rphPresets[kind]));
    const out = {
      guides: p.rphGuides && ((was) => {
        const now = GD.exportAll(Object.keys(GD.DEFAULTS));
        const keep = (id) => was?.[id] && !now[id].isCustom && was[id].isCustom === false ? was[id] : was?.[id] && now[id].isCustom && (was[id].text ?? was[id]) === now[id].text ? was[id] : now[id];
        if (!was && !Object.keys(p.rphGuides).length) return undefined;
        return { ...(was || {}), ...Object.fromEntries(Object.keys(now).filter((id) => !was || was[id] || now[id].isCustom).map((id) => [id, keep(id)])) };
      }),
      defaultExtraPreset: preset('extra'),
      defaultCharacterPreset: preset('character'),
      cognitionSettings: p.rphCognition && ((was) => was ?? p.rphCognition),
    };
    return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
  }

  global.DearestRphSheets = {
    use: (tools) => { app = tools; },
    openGuides,
    openPresets,
    initialSlots,
    hasSettings,
    importSettings,
    exportSettings,
  };
})(window);
