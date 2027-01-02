/* 디어리스트 챗 — 로컬 IndexedDB + 내 구글 드라이브 1개로 나 · 아내 · 친구(최대 4인) 아이디/비밀번호 완전 분리 저장소 (v2.0)
 * - 내 구글 드라이브 하나만 웹 앱으로 연결하면, 나 · 아내 · 친구 각자 [본인 아이디 + 비밀번호]로 로그인!
 * - 서버(Google Apps Script)의 개인서재_<아이디> 폴더 격리 + 계정별 API 키 단독 격리 + 작품별 공개 범위(나만 보기 / 전원 공유 / 지정 멤버만) +
 *   로그아웃 시 로컬 캐시 자동 소거로 서로의 채팅방·페르소나·유저노트·API 키가 섞일 확률 0%!
 */
(function (global) {
  'use strict';

  const DB_NAME = 'dearest-chat-db';
  const DB_VERSION = 1;
  const GDRIVE_CFG_KEY = 'dearest_gdrive_cfg_v2';
  const GDRIVE_SESS_KEY = 'dearest_gdrive_sess_v2';
  const DEFAULT_GDRIVE_SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbyIVgXEXoiz29gbVXo97j0ZhOy_jHblwYPiTibxuqR8Mi68UCmaPIh85y0LiyzdkHarEw/exec';
  const CLOUD_CFG_KEY = 'dearest_cloud_cfg_v1';
  const CLOUD_SESSION_KEY = 'dearest_cloud_session_v1';
  const LEGACY_SECRETS_KEY = 'dearest_api_secrets_v1';
  const SCOPED_SECRETS_PREFIX = 'dearest_api_secrets_v2:';
  const ALLOWED_THEMES = ['kuromi', 'mymelody', 'cinnamoroll', 'keroppi'];

  const uid = (prefix = 'id') =>
    `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // ==================== 1. IndexedDB 래퍼 (iOS Safari 연결 끊김 자동 복구 + 메모리 폴백 내장) ====================
  let dbPromise = null;
  const memFallbackStores = { stories: new Map(), rooms: new Map(), personas: new Map(), illustrations: new Map(), kv: new Map() };

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('stories')) db.createObjectStore('stories', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('rooms')) db.createObjectStore('rooms', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('personas')) db.createObjectStore('personas', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('illustrations')) db.createObjectStore('illustrations', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onclose = () => { dbPromise = null; };
          db.onversionchange = () => { try { db.close(); } catch (_) {} dbPromise = null; };
          resolve(db);
        };
        req.onerror = () => {
          dbPromise = null;
          reject(req.error);
        };
      } catch (err) {
        dbPromise = null;
        reject(err);
      }
    }).catch(() => null);
    return dbPromise;
  }

  // 기기 저장에 실패한 기록은 메모리에 보관했다가 저장소가 돌아오면 다시 쓴다.
  // 한 번 실패했다고 이후 저장까지 메모리로 돌리지 않으며, 실패 사실을 화면에 알린다.
  let lastStorageAlertAt = 0;
  function reportStorageFailure(err) {
    console.error('[storage] 기기 저장 실패', err);
    if (Date.now() - lastStorageAlertAt < 15000) return;
    lastStorageAlertAt = Date.now();
    try { global.dispatchEvent(new CustomEvent('dearest:storage-failed')); } catch (_) {}
  }

  async function withIdbRetry(storeName, runner, fallbackFn, { isWrite = false } = {}) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const db = await openDb();
      if (!db) {
        dbPromise = null;
        lastErr = new Error('IndexedDB를 열 수 없습니다.');
        continue;
      }
      try {
        return await runner(db);
      } catch (e) {
        lastErr = e;
        dbPromise = null;
        if (e?.name === 'QuotaExceededError') break;
      }
    }
    if (isWrite) reportStorageFailure(lastErr);
    return fallbackFn();
  }

  let flushingMem = false;
  async function flushMemFallback() {
    if (flushingMem || !Object.values(memFallbackStores).some((m) => m.size)) return;
    flushingMem = true;
    try {
      for (const [name, map] of Object.entries(memFallbackStores)) {
        for (const [key, value] of [...map]) {
          const db = await openDb();
          if (!db) return;
          await putInto(db, name, value);
          if (map.get(key) === value) map.delete(key);
        }
      }
    } catch (_) {
    } finally {
      flushingMem = false;
    }
  }

  function putInto(db, storeName, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('저장이 중단되었습니다.'));
    });
  }

  async function idbGetAll(storeName) {
    const mem = memFallbackStores[storeName];
    const kField = storeName === 'kv' ? 'key' : 'id';
    const rows = await withIdbRetry(
      storeName,
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        }),
      () => []
    );
    if (!mem?.size) return rows;
    return [...rows.filter((r) => !mem.has(r[kField])), ...mem.values()];
  }

  async function idbGet(storeName, key) {
    const mem = memFallbackStores[storeName];
    if (mem?.has(key)) return mem.get(key);
    return withIdbRetry(
      storeName,
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        }),
      () => null
    );
  }

  async function idbPut(storeName, value) {
    const kField = storeName === 'kv' ? 'key' : 'id';
    return withIdbRetry(
      storeName,
      async (db) => {
        await putInto(db, storeName, value);
        memFallbackStores[storeName]?.delete(value[kField]);
        flushMemFallback();
        return value;
      },
      () => {
        memFallbackStores[storeName]?.set(value[kField], value);
        return value;
      },
      { isWrite: true }
    );
  }

  async function idbDelete(storeName, key) {
    memFallbackStores[storeName]?.delete(key);
    return withIdbRetry(
      storeName,
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        }),
      () => {},
      { isWrite: true }
    );
  }

  async function getKv(key, fallback = null) {
    const row = await idbGet('kv', key);
    return row ? row.value : fallback;
  }

  async function setKv(key, value) {
    await idbPut('kv', { key, value, updatedAt: Date.now() });
    return value;
  }

  // ---------- 사용자 설정: 항목별 변경 시각 ----------
  // 문서 전체의 저장 시각만 비교하면, 앱 시작 때 도는 마이그레이션이나 오래 안 쓴 기기가
  // 사용자가 다른 기기에서 고른 설정을 통째로 덮는다. 그래서 사용자가 실제로 바꾼 항목에만 시각을 남긴다.
  //   value._fieldTimes[k] : 사용자가 k를 마지막으로 바꾼 시각
  //   value._baseAt        : 항목별 시각이 없던 예전 문서의 저장 시각
  const prefsSnapshots = new Map();
  // 읽고 고쳐 쓰는 일이 겹치면 나중 저장이 먼저 바꾼 항목을 되돌리므로 한 번에 하나씩 처리한다
  let prefsQueue = Promise.resolve();
  function queuePrefsWrite(fn) {
    const run = prefsQueue.then(fn, fn);
    prefsQueue = run.catch(() => {});
    return run;
  }
  const PREFS_META_KEYS = new Set(['_fieldTimes', '_baseAt']);

  function snapshotPrefs(value) {
    const snap = {};
    for (const [k, v] of Object.entries(value || {})) {
      if (!PREFS_META_KEYS.has(k)) snap[k] = JSON.stringify(v);
    }
    return snap;
  }

  async function loadAppPrefs(uid = currentUserId()) {
    const row =
      (await idbGet('kv', `appPrefs:${uid}`)) || (uid === 'local' ? await idbGet('kv', 'appPrefs') : null);
    prefsSnapshots.set(uid, snapshotPrefs(row?.value));
    return row?.value || null;
  }

  // system: 마이그레이션이나 기본값 채우기처럼 사용자가 바꾼 것이 아닌 저장
  async function saveAppPrefs(prefs, { uid = currentUserId(), system = false } = {}) {
    const key = `appPrefs:${uid}`;
    const now = Date.now();
    const next = snapshotPrefs(prefs);
    const snap = prefsSnapshots.get(uid) || {};
    const changedKeys = [...new Set([...Object.keys(snap), ...Object.keys(next)])].filter((k) => snap[k] !== next[k]);
    const applied = Object.fromEntries(changedKeys.map((k) => [k, next[k] === undefined ? undefined : JSON.parse(next[k])]));
    prefsSnapshots.set(uid, next);

    return queuePrefsWrite(async () => {
      const row = await idbGet('kv', key);
      const value = { ...(row?.value || {}) };
      if (value._baseAt === undefined) value._baseAt = Number(row?.updatedAt) || 0;
      value._fieldTimes = { ...(value._fieldTimes || {}) };
      for (const k of changedKeys) {
        if (applied[k] === undefined) delete value[k];
        else value[k] = applied[k];
        if (!system) value._fieldTimes[k] = now;
      }
      await idbPut('kv', { key, value, updatedAt: system ? Number(row?.updatedAt) || 0 : now });
      return changedKeys;
    });
  }

  function prefFieldTime(value, docAt, k) {
    return Number(value?._fieldTimes?.[k] ?? value?._baseAt ?? docAt) || 0;
  }

  function mergeAppPrefs(localValue, localAt, remoteValue, remoteAt) {
    if (!localValue) return remoteValue;
    if (!remoteValue) return localValue;
    const out = { _fieldTimes: {}, _baseAt: 0 };
    const keys = new Set([...Object.keys(localValue), ...Object.keys(remoteValue)]);
    for (const k of keys) {
      if (PREFS_META_KEYS.has(k)) continue;
      const lt = prefFieldTime(localValue, localAt, k);
      const rt = prefFieldTime(remoteValue, remoteAt, k);
      const hasL = k in localValue || localValue._fieldTimes?.[k];
      const hasR = k in remoteValue || remoteValue._fieldTimes?.[k];
      const useRemote = !hasL || (hasR && rt >= lt);
      const src = useRemote ? remoteValue : localValue;
      if (k in src) out[k] = src[k];
      const t = useRemote ? rt : lt;
      if (t) out._fieldTimes[k] = t;
    }
    return out;
  }

  const applyRemotePrefs = (uid, remoteValue, remoteAt) => queuePrefsWrite(() => applyRemotePrefsNow(uid, remoteValue, remoteAt));
  async function applyRemotePrefsNow(uid, remoteValue, remoteAt) {
    const key = `appPrefs:${uid}`;
    const row = await idbGet('kv', key);
    const localAt = Number(row?.updatedAt) || 0;
    const value = mergeAppPrefs(row?.value, localAt, remoteValue, Number(remoteAt) || 0);
    await idbPut('kv', { key, value, updatedAt: Math.max(localAt, Number(remoteAt) || 0) });
    return value;
  }

  // 올리기 전에 서버본을 합쳐서, 이 기기가 아직 못 받은 다른 기기의 설정을 지우지 않게 한다.
  async function pushMergedPrefs(uid, idxPrefs) {
    const key = `appPrefs:${uid}`;
    if (idxPrefs?.fileId) {
      const [item] = await gdriveFetchFilesInBatches([idxPrefs.fileId]);
      if (!item?.payload) throw new Error('서버 설정을 읽지 못해 설정 업로드를 미룹니다.');
      if (item.payload.appPrefs) await applyRemotePrefs(uid, item.payload.appPrefs, item.updatedAt);
    }
    const row = await idbGet('kv', key);
    if (!row?.value) return 0;
    const payload = { appPrefs: row.value };
    if (loadGDriveConfig().syncApiKeys) payload.secrets = loadSecrets();
    const stamp = Math.max(Number(row.updatedAt) || 0, Number(idxPrefs?.updatedAt) || 0) || Date.now();
    await gdriveCall('put', { kind: 'prefs', id: 'main', updatedAt: stamp, payload });
    return Number(row.updatedAt) || 0;
  }

  // ==================== 2. 내 구글 드라이브 프라이빗 4인 분리 클라이언트 ====================
  function normalizeUserId(raw) {
    let s = String(raw || '');
    if (typeof s.normalize === 'function') s = s.normalize('NFC');
    return s
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_\-가-힣ㄱ-ㅎㅏ-ㅣ]/g, '')
      .slice(0, 24);
  }

  function normalizeTheme(raw, fallback = 'kuromi') {
    const t = String(raw || '').trim().toLowerCase();
    return ALLOWED_THEMES.includes(t) ? t : fallback;
  }

  function loadGDriveConfig() {
    try {
      const raw = localStorage.getItem(GDRIVE_CFG_KEY) || localStorage.getItem('dearest_gdrive_cfg_v1');
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        enabled: parsed.enabled !== false,
        scriptUrl: String(parsed.scriptUrl || DEFAULT_GDRIVE_SCRIPT_URL).trim(),
        requireLoginGate: parsed.requireLoginGate !== false,
        syncApiKeys: parsed.syncApiKeys !== false,
        knownMembers: Array.isArray(parsed.knownMembers) ? parsed.knownMembers : [],
        colabBridgeUrl: String(parsed.colabBridgeUrl || '').trim(),
        colabModels: Array.isArray(parsed.colabModels) ? parsed.colabModels : [],
        colabUpdatedAt: Number(parsed.colabUpdatedAt || 0),
        privateFolderUrl: String(parsed.privateFolderUrl || '').trim(),
        sharedFolderUrl: String(parsed.sharedFolderUrl || '').trim(),
        lastSyncedAt: Number(parsed.lastSyncedAt || 0),
      };
    } catch (_) {
      return {
        enabled: true,
        scriptUrl: DEFAULT_GDRIVE_SCRIPT_URL,
        requireLoginGate: true,
        syncApiKeys: true,
        knownMembers: [],
        colabBridgeUrl: '',
        colabModels: [],
        colabUpdatedAt: 0,
        privateFolderUrl: '',
        sharedFolderUrl: '',
        lastSyncedAt: 0,
      };
    }
  }

  function saveGDriveConfig(patch) {
    const cur = loadGDriveConfig();
    const next = { ...cur, ...(patch || {}) };
    next.scriptUrl = String(next.scriptUrl || DEFAULT_GDRIVE_SCRIPT_URL).trim();
    localStorage.setItem(GDRIVE_CFG_KEY, JSON.stringify(next));
    return next;
  }

  function loadGDriveSession() {
    try {
      const raw = sessionStorage.getItem(GDRIVE_SESS_KEY) || localStorage.getItem(GDRIVE_SESS_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return s && s.userId && s.password ? s : null;
    } catch (_) {
      return null;
    }
  }

  function saveGDriveSession(sess) {
    try { sessionStorage.removeItem(GDRIVE_SESS_KEY); } catch (_) {}
    try { localStorage.removeItem(GDRIVE_SESS_KEY); } catch (_) {}
    if (!sess) return null;
    const clean = {
      userId: normalizeUserId(sess.userId),
      displayName: String(sess.displayName || sess.userId).trim(),
      theme: sess.theme ? normalizeTheme(sess.theme) : '',
      password: String(sess.password || ''),
      remember: sess.remember !== false,
    };
    try {
      const targetStorage = clean.remember ? localStorage : sessionStorage;
      targetStorage.setItem(GDRIVE_SESS_KEY, JSON.stringify(clean));
    } catch (_) {
      try { sessionStorage.setItem(GDRIVE_SESS_KEY, JSON.stringify(clean)); } catch (__) {}
    }
    return clean;
  }

  function isGDriveServerSet() {
    const gd = loadGDriveConfig();
    return Boolean(gd.enabled !== false && /^https:\/\/script\.google\.com\/macros\/s\//i.test(gd.scriptUrl));
  }

  function isGDriveConfigured() {
    return Boolean(isGDriveServerSet() && loadGDriveSession()?.userId);
  }

  async function gdriveRawRequest(scriptUrl, payload) {
    if (!scriptUrl || !/^https:\/\/script\.google\.com\/macros\/s\//i.test(scriptUrl)) {
      throw new Error('올바른 구글 드라이브 웹 앱 URL(https://script.google.com/macros/s/.../exec)을 먼저 입력해 주세요.');
    }
    const bodyStr = JSON.stringify(payload);
    let text = '';
    try {
      const res = await fetch(scriptUrl, {
        method: 'POST',
        redirect: 'follow',
        credentials: 'omit',
        cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: bodyStr,
      });
      text = await res.text();
    } catch (postErr) {
      // iOS Safari / 모바일 인앱 웹뷰에서 POST 302 리다이렉트가 막힐 때 GET 폴백 자동 시도
      if (bodyStr.length < 1800) {
        const sep = scriptUrl.includes('?') ? '&' : '?';
        const getRes = await fetch(`${scriptUrl}${sep}p=${encodeURIComponent(bodyStr)}&_t=${Date.now()}`, {
          method: 'GET',
          redirect: 'follow',
          credentials: 'omit',
          cache: 'no-store',
        });
        text = await getRes.text();
      } else {
        throw new Error('구글 드라이브 서버 연결이 잠시 끊겼어요. 사파리(또는 크롬)에서 새로고침 후 다시 시도해 주세요!');
      }
    }
    let data = null;
    try {
      data = JSON.parse(text);
    } catch (_) {
      throw new Error('구글 드라이브 서버 응답을 읽지 못했어요. 카카오톡 내부 창이라면 사파리나 크롬 앱으로 열어서 로그인해 주세요!');
    }
    if (!data || !data.ok) {
      throw new Error(data?.error || '구글 드라이브 요청 처리 중 오류가 발생했어요.');
    }
    return data;
  }

  async function gdriveCall(action, extra = {}) {
    const gd = loadGDriveConfig();
    const sess = loadGDriveSession();
    if (!sess?.userId || !sess?.password) {
      throw new Error('먼저 아이디와 비밀번호로 로그인해 주세요.');
    }
    return gdriveRawRequest(gd.scriptUrl, {
      action,
      userId: sess.userId,
      password: sess.password,
      ...extra,
    });
  }

  async function checkGDriveServerInfo(customUrl = '') {
    const url = String(customUrl || loadGDriveConfig().scriptUrl).trim();
    return gdriveRawRequest(url, { action: 'serverInfo' });
  }

  // 내 구글 스크립트가 답변을 대신 받아 둘 수 있는 버전인지 본다
  let chatRelayReady = null;
  async function canRelayChat() {
    if (!isGDriveConfigured()) return false;
    const url = loadGDriveConfig().scriptUrl;
    if (chatRelayReady?.url === url) return chatRelayReady.ok;
    try {
      const info = await checkGDriveServerInfo();
      chatRelayReady = { url, ok: Array.isArray(info.features) && info.features.includes('chatRelay') };
      return chatRelayReady.ok;
    } catch (_) {
      return false;
    }
  }

  // 답변을 기다리는 동안 폰이 잠들어 연결이 끊겨도, 같은 번호로 결과만 다시 물어본다. 새로 결제되는 요청은 만들지 않는다.
  async function relayChatRequest({ jobId, apiKey = '', body = '', resumeOnly = false, signal = null }) {
    const abortErr = () => Object.assign(new Error('aborted'), { name: 'AbortError' });
    if (signal?.aborted) throw abortErr();
    let direct = null;
    let directFailed = resumeOnly;
    let polling = resumeOnly;
    let wake = () => {};
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      polling = true;
      wake();
    };
    document.addEventListener('visibilitychange', onVisible);
    signal?.addEventListener('abort', onAbort);
    function onAbort() { wake(); }
    if (!resumeOnly) {
      gdriveCall('chatRelayStart', { jobId, apiKey, body }).then(
        (r) => { direct = r; wake(); },
        () => { directFailed = true; polling = true; wake(); }
      );
    }
    let missing = 0;
    let failed = 0;
    try {
      for (;;) {
        if (signal?.aborted) throw abortErr();
        if (direct?.state === 'done') return direct;
        if (direct) { direct = null; directFailed = true; polling = true; }
        if (polling) {
          let r = null;
          try {
            r = await gdriveCall('chatRelayResult', { jobId });
            failed = 0;
          } catch (e) {
            if (++failed >= 5) throw Object.assign(new Error('연결이 끊겨 답변을 받지 못했어요.'), { kind: 'network', detail: String(e?.message || e) });
          }
          if (signal?.aborted) throw abortErr();
          if (r?.state === 'done') return r;
          if (r?.state === 'none' && ++missing >= (resumeOnly ? 1 : directFailed ? 2 : 10)) {
            throw Object.assign(new Error('받아 둔 답변을 찾지 못했어요.'), { kind: resumeOnly ? 'relay-gone' : 'network' });
          }
          if (r?.state === 'running') missing = 0;
        }
        if (direct) continue;
        await new Promise((resolve) => {
          wake = resolve;
          if (polling) setTimeout(resolve, 3000);
        });
      }
    } finally {
      document.removeEventListener('visibilitychange', onVisible);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  async function registerGDriveAccount({ userId, password, displayName = '', theme = 'kuromi', remember = true }) {
    const gd = loadGDriveConfig();
    const cleanUid = normalizeUserId(userId);
    const info = await gdriveRawRequest(gd.scriptUrl, {
      action: 'register',
      userId: cleanUid,
      password: String(password || ''),
      displayName: String(displayName || cleanUid).trim(),
      theme: normalizeTheme(theme),
    });
    saveGDriveSession({
      userId: info.userId || cleanUid,
      displayName: info.displayName || displayName || cleanUid,
      theme: info.theme || theme,
      password,
      remember,
    });
    saveGDriveConfig({
      knownMembers: Array.isArray(info.members) ? info.members : gd.knownMembers,
      ...(info.colabBridge ? {
        colabBridgeUrl: String(info.colabBridge.url || '').trim(),
        colabModels: Array.isArray(info.colabBridge.models) ? info.colabBridge.models : [],
        colabUpdatedAt: Number(info.colabBridge.updatedAt || 0),
      } : {}),
      privateFolderUrl: info.privateFolderUrl || '',
      sharedFolderUrl: info.sharedFolderUrl || '',
    });
    return info;
  }

  async function signInGDriveAccount({ userId, password, remember = true }) {
    const gd = loadGDriveConfig();
    const cleanUid = normalizeUserId(userId);
    const info = await gdriveRawRequest(gd.scriptUrl, {
      action: 'login',
      userId: cleanUid,
      password: String(password || ''),
    });
    saveGDriveSession({
      userId: info.userId || cleanUid,
      displayName: info.displayName || cleanUid,
      theme: info.theme || '',
      password,
      remember,
    });
    saveGDriveConfig({
      knownMembers: Array.isArray(info.members) ? info.members : gd.knownMembers,
      ...(info.colabBridge ? {
        colabBridgeUrl: String(info.colabBridge.url || '').trim(),
        colabModels: Array.isArray(info.colabBridge.models) ? info.colabBridge.models : [],
        colabUpdatedAt: Number(info.colabBridge.updatedAt || 0),
      } : {}),
      privateFolderUrl: info.privateFolderUrl || '',
      sharedFolderUrl: info.sharedFolderUrl || '',
    });
    return info;
  }

  async function updateGDriveProfile({ displayName, theme } = {}) {
    if (!isGDriveConfigured()) return null;
    const sess = loadGDriveSession();
    const info = await gdriveCall('updateProfile', { displayName, theme });
    if (sess) {
      saveGDriveSession({
        ...sess,
        displayName: info.displayName || sess.displayName,
        theme: info.theme || sess.theme,
      });
    }
    if (Array.isArray(info.members)) {
      saveGDriveConfig({ knownMembers: info.members });
    }
    return info;
  }

  function signOutGDrive() {
    saveGDriveSession(null);
  }

  async function pingGDrive() {
    const info = await gdriveCall('ping');
    saveGDriveConfig({
      knownMembers: Array.isArray(info.members) ? info.members : loadGDriveConfig().knownMembers,
      ...(info.colabBridge ? {
        colabBridgeUrl: String(info.colabBridge.url || '').trim(),
        colabModels: Array.isArray(info.colabBridge.models) ? info.colabBridge.models : [],
        colabUpdatedAt: Number(info.colabBridge.updatedAt || 0),
      } : {}),
      privateFolderUrl: info.privateFolderUrl || '',
      sharedFolderUrl: info.sharedFolderUrl || '',
    });
    return info;
  }

  const deadColabBases = new Set();
  const COLAB_SYNC_MAX_AGE_MS = 8 * 3600 * 1000;

  function markColabBridgeUnreachable(url) {
    const raw = String(url || '').trim().replace(/\/pipeline\/[\s\S]*$/i, '').replace(/\/v1\/?$/i, '').replace(/\/+$/, '');
    if (raw) deadColabBases.add(raw);
  }

  function getEffectiveColabPipelineUrl(manualUrl = '', roomId = '', { allowSyncedAuto = true } = {}) {
    const gd = loadGDriveConfig();
    const trimmedManual = String(manualUrl || '').trim().replace(/\/+$/, '');
    let rawBase = trimmedManual;
    if (!rawBase && allowSyncedAuto && gd.colabBridgeUrl) {
      const syncedAt = Number(gd.colabUpdatedAt) || 0;
      const isFresh = syncedAt > 0 && Date.now() - syncedAt <= COLAB_SYNC_MAX_AGE_MS;
      if (isFresh) rawBase = String(gd.colabBridgeUrl).trim().replace(/\/+$/, '');
    }
    if (!rawBase || !/^https?:\/\//i.test(rawBase)) return '';
    const normRoot = rawBase.replace(/\/pipeline\/[\s\S]*$/i, '').replace(/\/v1$/i, '').replace(/\/+$/, '');
    if (!trimmedManual && deadColabBases.has(normRoot)) return '';
    if (/\/pipeline\/[^/]+(?:\/[^/]+)?\/v1$/i.test(rawBase)) return rawBase;
    const cleanRoot = rawBase.replace(/\/v1$/i, '');
    const sess = loadGDriveSession();
    const pipeUid = normalizeUserId(sess?.userId || 'guest') || 'guest';
    const cleanRoom = String(roomId || 'main').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 32) || 'main';
    return `${cleanRoot}/pipeline/${encodeURIComponent(pipeUid)}/${encodeURIComponent(cleanRoom)}/v1`;
  }

  async function gdriveFetchFilesInBatches(fileIds) {
    const queue = [...fileIds];
    const results = [];
    while (queue.length > 0) {
      const slice = queue.slice(0, 8);
      const res = await gdriveCall('getBatch', { fileIds: slice });
      const got = res.items || [];
      results.push(...got);
      const gotSet = new Set(got.map((x) => x.fileId));
      if (got.length === 0) {
        queue.splice(0, slice.length);
      } else {
        for (let i = queue.length - 1; i >= 0; i--) {
          if (gotSet.has(queue[i]) || (!res.hasMore && slice.includes(queue[i]))) {
            queue.splice(i, 1);
          }
        }
      }
    }
    return results;
  }

  function normalizeAllowedTargetToken(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s || s.startsWith('theme:')) return '';
    return normalizeUserId(s.replace(/^gd:/i, ''));
  }

  function normalizeStoryVisibilityRecord(story) {
    const rawVis = String(story?.visibility || '').trim().toLowerCase();
    const rawScope = String(story?.visibilityScope || '').trim().toLowerCase();
    const myBare = normalizeUserId(loadGDriveSession()?.userId || '');
    const rawOwner = String(story?.ownerId || '').trim();
    const ownerBare =
      rawOwner && rawOwner !== 'local'
        ? normalizeUserId(rawOwner.replace(/^gd:/i, ''))
        : myBare;
    const allKnownOthers = (loadGDriveConfig().knownMembers || [])
      .map((m) => normalizeUserId(m?.userId || ''))
      .filter((u) => u && u !== ownerBare);
    const cleanAllow = Array.from(
      new Set(
        (Array.isArray(story?.allowedUsers) ? story.allowedUsers : [])
          .map((u) => normalizeAllowedTargetToken(u))
          .filter((u) => u && u !== ownerBare)
      )
    );

    if (rawScope === 'private') {
      return { visibility: 'private', visibilityScope: 'private', allowedUsers: [], isShared: false };
    }

    if (rawScope === 'partial') {
      return {
        visibility: cleanAllow.length ? 'custom' : 'private',
        visibilityScope: 'partial',
        allowedUsers: cleanAllow,
        isShared: cleanAllow.length > 0,
      };
    }

    if (rawScope === 'public') {
      return {
        visibility: 'all',
        visibilityScope: 'public',
        allowedUsers: allKnownOthers.length ? allKnownOthers : cleanAllow,
        isShared: true,
      };
    }

    if (rawVis === 'private') {
      return { visibility: 'private', visibilityScope: 'private', allowedUsers: [], isShared: false };
    }

    if (rawVis === 'public' || rawVis === 'all') {
      return {
        visibility: 'all',
        visibilityScope: 'public',
        allowedUsers: allKnownOthers.length ? allKnownOthers : cleanAllow,
        isShared: true,
      };
    }

    if (rawVis === 'custom') {
      if (!cleanAllow.length) {
        return { visibility: 'private', visibilityScope: 'private', allowedUsers: [], isShared: false };
      }
      return {
        visibility: 'custom',
        visibilityScope: 'partial',
        allowedUsers: cleanAllow,
        isShared: true,
      };
    }

    if (rawVis === '' && story?.isShared === true) {
      if (cleanAllow.length > 0) {
        return {
          visibility: 'custom',
          visibilityScope: 'partial',
          allowedUsers: cleanAllow,
          isShared: true,
        };
      }
      return {
        visibility: 'all',
        visibilityScope: 'public',
        allowedUsers: allKnownOthers,
        isShared: true,
      };
    }

    return { visibility: 'private', visibilityScope: 'private', allowedUsers: [], isShared: false };
  }

  function canCurrentUserSeeStory(story, uidNow) {
    if (!story) return false;
    const owner = story.ownerId || 'local';
    if (uidNow === 'local') return owner === 'local';
    if (owner === uidNow) return true;
    const bareMe = normalizeUserId(uidNow.replace(/^gd:/i, ''));
    const v = normalizeStoryVisibilityRecord(story);
    if (!v.isShared || v.visibility === 'private') return false;
    if (v.visibilityScope === 'public') {
      return true;
    }
    if (v.visibilityScope === 'partial' || v.visibility === 'custom' || v.allowedUsers.length) {
      return v.allowedUsers.includes(bareMe);
    }
    return false;
  }

  async function uploadStoryMediaBatchToGDrive(storyId, files, opts = {}) {
    if (!isGDriveConfigured() || !Array.isArray(files) || !files.length) return [];
    const onProgress = typeof opts?.onProgress === 'function' ? opts.onProgress : null;
    const total = files.length;
    const BATCH_SIZE = 8;
    const batches = [];
    for (let i = 0; i < total; i += BATCH_SIZE) {
      batches.push(files.slice(i, i + BATCH_SIZE));
    }

    const out = [];
    let completedFiles = 0;
    let failedFiles = 0;
    let cursor = 0;

    const uploadSliceWithRetry = async (slice) => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await gdriveCall('uploadStoryMediaBatch', {
            storyId: String(storyId || 'common'),
            files: slice,
          });
          if (Array.isArray(res?.items)) return res.items;
          return [];
        } catch (err) {
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
            continue;
          }
          // 큰 움짤 등으로 묶음 전송이 실패한 경우 2개씩 쪼개 재시도하여 전체 업로드 중단을 방지
          if (slice.length > 2) {
            const subItems = [];
            for (let k = 0; k < slice.length; k += 2) {
              const sub = slice.slice(k, k + 2);
              try {
                const subRes = await gdriveCall('uploadStoryMediaBatch', {
                  storyId: String(storyId || 'common'),
                  files: sub,
                });
                if (Array.isArray(subRes?.items)) subItems.push(...subRes.items);
              } catch (_) {
                failedFiles += sub.length;
              }
            }
            return subItems;
          }
          failedFiles += slice.length;
          return [];
        }
      }
      return [];
    };

    const worker = async () => {
      while (cursor < batches.length) {
        const bIdx = cursor++;
        const slice = batches[bIdx];
        const lastFn = slice[slice.length - 1]?.fileName || '';
        const items = await uploadSliceWithRetry(slice);
        if (items.length) out.push(...items);
        completedFiles += slice.length;
        onProgress?.({
          done: Math.min(total, completedFiles),
          uploadedCount: out.length,
          failedCount: failedFiles,
          total,
          lastFileName: lastFn,
        });
      }
    };

    const concurrency = batches.length > 1 ? 2 : 1;
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    return out;
  }

  async function getUsageLedger() {
    const key = `usageLedger:${currentUserId()}`;
    const saved = await getKv(key, null);
    return saved && typeof saved === 'object'
      ? saved
      : {
          totalInputTokens: 0,
          totalUncachedInputTokens: 0,
          totalCachedTokens: 0,
          totalCacheWriteTokens: 0,
          totalOutputTokens: 0,
          totalThoughtTokens: 0,
          totalUsd: 0,
          totalCacheSavedUsd: 0,
          totalCalls: 0,
          unknownCostCalls: 0,
          byModel: {},
          byTask: {},
          history: [],
        };
  }

  async function recordUsageEntry(entry) {
    const key = `usageLedger:${currentUserId()}`;
    const cur = await getUsageLedger();
    const inTok = Math.max(0, Number(entry?.inputTokens) || 0);
    const cachedTok = Math.max(0, Number(entry?.cachedTokens) || 0);
    const cacheWriteTok = Math.max(0, Number(entry?.cacheWriteTokens) || 0);
    const uncachedInTok =
      entry?.uncachedInputTokens !== undefined
        ? Math.max(0, Number(entry.uncachedInputTokens) || 0)
        : Math.max(0, inTok - cachedTok - cacheWriteTok);
    const outTok = Math.max(0, Number(entry?.outputTokens) || 0);
    const thoughtTok = Math.max(0, Number(entry?.thoughtTokens) || 0);
    const visChars = Math.max(0, Number(entry?.visibleChars) || 0);
    const costUnknown = Boolean(entry?.costUnknown);
    const usd = costUnknown ? 0 : Math.max(0, Number(entry?.costUsd) || 0);
    const savedUsd = costUnknown ? 0 : Math.max(0, Number(entry?.cacheSavedUsd) || 0);
    const modelKey = String(entry?.modelKey || entry?.modelLabel || 'unknown');
    const modelLabel = String(entry?.modelLabel || modelKey);
    const taskKind = String(entry?.taskKind || 'chat');

    cur.totalInputTokens = (Number(cur.totalInputTokens) || 0) + inTok;
    cur.totalUncachedInputTokens = (Number(cur.totalUncachedInputTokens) || 0) + uncachedInTok;
    cur.totalCachedTokens = (Number(cur.totalCachedTokens) || 0) + cachedTok;
    cur.totalCacheWriteTokens = (Number(cur.totalCacheWriteTokens) || 0) + cacheWriteTok;
    cur.totalOutputTokens = (Number(cur.totalOutputTokens) || 0) + outTok;
    cur.totalThoughtTokens = (Number(cur.totalThoughtTokens) || 0) + thoughtTok;
    cur.totalUsd = (Number(cur.totalUsd) || 0) + usd;
    cur.totalCacheSavedUsd = (Number(cur.totalCacheSavedUsd) || 0) + savedUsd;
    cur.totalCalls = (Number(cur.totalCalls) || 0) + 1;
    if (costUnknown) cur.unknownCostCalls = (Number(cur.unknownCostCalls) || 0) + 1;

    cur.byModel = cur.byModel || {};
    const mRow = cur.byModel[modelKey] || {
      label: modelLabel,
      calls: 0,
      unknownCostCalls: 0,
      inputTokens: 0,
      uncachedInputTokens: 0,
      cachedTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
      thoughtTokens: 0,
      costUsd: 0,
      cacheSavedUsd: 0,
    };
    mRow.label = modelLabel;
    mRow.calls += 1;
    if (costUnknown) mRow.unknownCostCalls = (Number(mRow.unknownCostCalls) || 0) + 1;
    mRow.inputTokens += inTok;
    mRow.uncachedInputTokens = (Number(mRow.uncachedInputTokens) || 0) + uncachedInTok;
    mRow.cachedTokens = (Number(mRow.cachedTokens) || 0) + cachedTok;
    mRow.cacheWriteTokens = (Number(mRow.cacheWriteTokens) || 0) + cacheWriteTok;
    mRow.outputTokens += outTok;
    mRow.thoughtTokens = (Number(mRow.thoughtTokens) || 0) + thoughtTok;
    mRow.costUsd += usd;
    mRow.cacheSavedUsd = (Number(mRow.cacheSavedUsd) || 0) + savedUsd;
    cur.byModel[modelKey] = mRow;

    cur.byTask = cur.byTask || {};
    const tRow = cur.byTask[taskKind] || {
      calls: 0,
      unknownCostCalls: 0,
      inputTokens: 0,
      cachedTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
      thoughtTokens: 0,
      costUsd: 0,
    };
    tRow.calls += 1;
    if (costUnknown) tRow.unknownCostCalls = (Number(tRow.unknownCostCalls) || 0) + 1;
    tRow.inputTokens += inTok;
    tRow.cachedTokens += cachedTok;
    tRow.cacheWriteTokens += cacheWriteTok;
    tRow.outputTokens += outTok;
    tRow.thoughtTokens += thoughtTok;
    tRow.costUsd += usd;
    cur.byTask[taskKind] = tRow;

    cur.history = Array.isArray(cur.history) ? cur.history : [];
    cur.history.unshift({
      ts: Number(entry?.ts) || Date.now(),
      storyTitle: String(entry?.storyTitle || ''),
      roomTitle: String(entry?.roomTitle || ''),
      taskKind,
      modelKey,
      modelLabel,
      inputTokens: inTok,
      uncachedInputTokens: uncachedInTok,
      cachedTokens: cachedTok,
      cacheWriteTokens: cacheWriteTok,
      outputTokens: outTok,
      thoughtTokens: thoughtTok,
      visibleChars: visChars,
      costUsd: costUnknown ? null : usd,
      cacheSavedUsd: savedUsd,
      costUnknown,
      exactCost: Boolean(entry?.exactCost),
      isFree: Boolean(entry?.isFree) && !costUnknown,
      estimated: Boolean(entry?.estimated),
    });
    if (cur.history.length > 400) cur.history.length = 400;
    await setKv(key, cur);
    return cur;
  }

  async function clearUsageLedger() {
    const key = `usageLedger:${currentUserId()}`;
    const empty = {
      totalInputTokens: 0,
      totalUncachedInputTokens: 0,
      totalCachedTokens: 0,
      totalCacheWriteTokens: 0,
      totalOutputTokens: 0,
      totalThoughtTokens: 0,
      totalUsd: 0,
      totalCacheSavedUsd: 0,
      totalCalls: 0,
      unknownCostCalls: 0,
      byModel: {},
      byTask: {},
      history: [],
    };
    await setKv(key, empty);
    return empty;
  }

  async function syncAllWithGDrive() {
    if (!isGDriveConfigured()) return { ok: false, reason: 'gdrive-not-signed-in' };

    const uidNow = currentUserId(); // 'gd:<userId>'
    const sess = loadGDriveSession();
    const idx = await fetchCloudIndex();
    const tombstones = idx.tombstones || {};

    if (idx.theme && sess && sess.theme !== idx.theme) {
      saveGDriveSession({ ...sess, displayName: idx.displayName || sess.displayName, theme: idx.theme });
    }
    saveGDriveConfig({
      knownMembers: Array.isArray(idx.members) ? idx.members : loadGDriveConfig().knownMembers,
      ...(idx.colabBridge ? {
        colabBridgeUrl: String(idx.colabBridge.url || '').trim(),
        colabModels: Array.isArray(idx.colabBridge.models) ? idx.colabBridge.models : [],
        colabUpdatedAt: Number(idx.colabBridge.updatedAt || 0),
      } : {}),
      privateFolderUrl: idx.privateFolderUrl || loadGDriveConfig().privateFolderUrl,
      sharedFolderUrl: idx.sharedFolderUrl || loadGDriveConfig().sharedFolderUrl,
    });

    const allStories = await idbGetAll('stories');
    const localStories = allStories.filter((s) => canCurrentUserSeeStory(s, uidNow));
    const localRooms = (await idbGetAll('rooms')).filter((r) => r.ownerId === uidNow);
    const localPersonas = (await idbGetAll('personas')).filter((p) => p.ownerId === uidNow);

    // 1) 본인 계정에서 삭제했거나 더 이상 서버 공개 범위에 없는 타인 공유 작품 정리
    const remStoryMap = new Map((idx.stories || []).map((x) => [x.id, x]));
    for (const loc of [...localStories]) {
      const delAt = Number(tombstones[`story:${loc.id}`] || 0);
      if (delAt && delAt >= Number(loc.updatedAt || 0)) {
        await idbDelete('stories', loc.id);
        continue;
      }
      if (loc.ownerId && loc.ownerId !== uidNow && !remStoryMap.has(loc.id)) {
        await idbDelete('stories', loc.id);
      }
    }
    for (const loc of [...localRooms]) {
      const delAt = Number(tombstones[`room:${loc.id}`] || 0);
      if (delAt && delAt >= Number(loc.updatedAt || 0)) await idbDelete('rooms', loc.id);
    }
    for (const loc of [...localPersonas]) {
      const delAt = Number(tombstones[`persona:${loc.id}`] || 0);
      if (delAt && delAt >= Number(loc.updatedAt || 0)) await idbDelete('personas', loc.id);
    }

    const freshStories = (await idbGetAll('stories')).filter((s) => canCurrentUserSeeStory(s, uidNow));
    const freshRooms = (await idbGetAll('rooms')).filter((r) => r.ownerId === uidNow);
    const freshPersonas = (await idbGetAll('personas')).filter((p) => p.ownerId === uidNow);

    const toDownloadFileIds = [];
    const roomsToGet = [];
    noteSeenRooms(idx, freshRooms);

    for (const rem of idx.stories || []) {
      const loc = freshStories.find((x) => x.id === rem.id);
      if (!loc || Number(rem.updatedAt || 0) > Number(loc.updatedAt || 0)) {
        toDownloadFileIds.push(rem.fileId);
      }
    }

    const remRoomMap = new Map((idx.rooms || []).map((x) => [x.id, x]));
    for (const rem of idx.rooms || []) {
      const loc = freshRooms.find((x) => x.id === rem.id);
      if (!loc || Number(rem.updatedAt || 0) > Number(loc.updatedAt || 0)) roomsToGet.push(rem);
    }

    const remPersonaMap = new Map((idx.personas || []).map((x) => [x.id, x]));
    for (const rem of idx.personas || []) {
      const loc = freshPersonas.find((x) => x.id === rem.id);
      if (!loc || Number(rem.updatedAt || 0) > Number(loc.updatedAt || 0)) {
        toDownloadFileIds.push(rem.fileId);
      }
    }

    const prefKey = `appPrefs:${uidNow}`;
    const localPrefsRow = await idbGet('kv', prefKey);
    const localPrefsAt = Number(localPrefsRow?.updatedAt || 0);
    if (idx.prefs && Number(idx.prefs.updatedAt || 0) > localPrefsAt) {
      toDownloadFileIds.push(idx.prefs.fileId);
    }

    // 마지막으로 하던 대화를 먼저 따로 받아 바로 보여 준다. 나머지는 기다리지 않고 동시에 받는다.
    roomsToGet.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    const pulled = toDownloadFileIds.length + roomsToGet.length;
    const roomJobs = [roomsToGet.slice(0, 1), roomsToGet.slice(1)].filter((l) => l.length).map(async (list) => {
      for (const item of await gdriveFetchFilesInBatches(list.map((r) => r.fileId))) await storeIncomingRoom(item);
    });

    if (toDownloadFileIds.length > 0) {
      const [downloaded] = await Promise.all([gdriveFetchFilesInBatches(toDownloadFileIds), ...roomJobs]);
      const gd = loadGDriveConfig();
      for (const item of downloaded) {
        if (!item || !item.payload) continue;
        if (item.kind === 'story') {
          const vis = normalizeStoryVisibilityRecord(item.payload);
          await idbPut('stories', {
            ...item.payload,
            id: item.id || item.payload.id,
            ownerId: vis.isShared ? (item.payload.ownerId || uidNow) : uidNow,
            visibility: vis.visibility,
            visibilityScope: vis.visibilityScope,
            allowedUsers: vis.allowedUsers,
            isShared: vis.isShared,
            updatedAt: Number(item.updatedAt || Date.now()),
          });
        } else if (item.kind === 'persona') {
          await idbPut('personas', { ...item.payload, id: item.id || item.payload.id, ownerId: uidNow, updatedAt: Number(item.updatedAt || Date.now()) });
        } else if (item.kind === 'prefs') {
          if (item.payload.appPrefs) {
            const nextPrefs = { ...item.payload.appPrefs };
            if (idx.theme && nextPrefs.theme !== 'dark') nextPrefs.theme = idx.theme;
            await applyRemotePrefs(uidNow, nextPrefs, item.updatedAt);
          }
          if (gd.syncApiKeys && item.payload.secrets) {
            saveSecrets(item.payload.secrets);
          }
        }
      }
    } else if (idx.theme) {
      // 서버 계정에 귀속된 캐릭터 테마 유지
      const curPrefVal = localPrefsRow?.value;
      if (curPrefVal && curPrefVal.theme !== 'dark' && curPrefVal.theme !== idx.theme) {
        await idbPut('kv', { key: prefKey, value: { ...curPrefVal, theme: idx.theme }, updatedAt: localPrefsAt });
      }
    }
    await Promise.all(roomJobs);

    // 내 계정 소유 항목 중 더 최신인 것만 업로드
    for (const loc of freshStories) {
      if (loc.ownerId !== uidNow) continue;
      const rem = remStoryMap.get(loc.id);
      if (!rem || Number(loc.updatedAt || 0) > Number(rem.updatedAt || 0)) {
        const vis = normalizeStoryVisibilityRecord(loc);
        await gdriveCall('put', {
          kind: 'story',
          id: loc.id,
          updatedAt: Number(loc.updatedAt || Date.now()),
          isShared: vis.isShared,
          visibility: vis.visibility,
          allowedUsers: vis.allowedUsers,
          payload: { ...loc, ...vis },
        });
      }
    }

    for (const loc of freshRooms) {
      const rem = remRoomMap.get(loc.id);
      if (!rem || Number(loc.updatedAt || 0) > Number(rem.updatedAt || 0)) {
        const now = await idbGet('rooms', loc.id);
        if (now) await pushRoomToCloud(now);
      }
    }

    for (const loc of freshPersonas) {
      const rem = remPersonaMap.get(loc.id);
      if (!rem || Number(loc.updatedAt || 0) > Number(rem.updatedAt || 0)) {
        await gdriveCall('put', {
          kind: 'persona',
          id: loc.id,
          updatedAt: Number(loc.updatedAt || Date.now()),
          payload: loc,
        });
      }
    }

    if (localPrefsRow?.value && (!idx.prefs || localPrefsAt > Number(idx.prefs.updatedAt || 0))) {
      await pushMergedPrefs(uidNow, idx.prefs);
    }

    const syncedAt = Date.now();
    saveGDriveConfig({ lastSyncedAt: syncedAt });
    return { ok: true, mode: 'gdrive', syncedAt, pulled };
  }

  // ==================== 3. 계정별 완전 분리 API 키 저장소 & 선택형 Supabase ====================
  function currentUserId() {
    const gdSess = loadGDriveSession();
    if (isGDriveServerSet() && gdSess?.userId) return `gd:${gdSess.userId}`;
    return loadSession()?.user?.id || 'local';
  }

  function secretsStorageKeyFor(uidKey = currentUserId()) {
    return uidKey === 'local' ? LEGACY_SECRETS_KEY : `${SCOPED_SECRETS_PREFIX}${uidKey}`;
  }

  function loadSecrets() {
    try {
      const key = secretsStorageKeyFor();
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : { keys: {}, naiKey: '', naiProxyUrl: '' };
    } catch (_) {
      return { keys: {}, naiKey: '', naiProxyUrl: '' };
    }
  }

  function saveSecrets(next) {
    const cur = loadSecrets();
    const merged = {
      ...cur,
      ...next,
      keys: { ...(cur.keys || {}), ...(next?.keys || {}) },
    };
    localStorage.setItem(secretsStorageKeyFor(), JSON.stringify(merged));
    return merged;
  }

  function loadCloudConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_CFG_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        supabaseUrl: String(parsed.supabaseUrl || '').replace(/\/+$/, ''),
        supabaseAnonKey: String(parsed.supabaseAnonKey || '').trim(),
        requireLoginGate: Boolean(parsed.requireLoginGate),
        syncApiKeysToAccount: Boolean(parsed.syncApiKeysToAccount),
        displayLabel: String(parsed.displayLabel || '').trim(),
      };
    } catch (_) {
      return {
        supabaseUrl: '',
        supabaseAnonKey: '',
        requireLoginGate: false,
        syncApiKeysToAccount: false,
        displayLabel: '',
      };
    }
  }

  function saveCloudConfig(cfg) {
    const next = {
      ...loadCloudConfig(),
      ...cfg,
      supabaseUrl: String(cfg.supabaseUrl ?? loadCloudConfig().supabaseUrl).replace(/\/+$/, ''),
      supabaseAnonKey: String(cfg.supabaseAnonKey ?? loadCloudConfig().supabaseAnonKey).trim(),
    };
    localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(next));
    return next;
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(CLOUD_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveSession(sess) {
    if (!sess) localStorage.removeItem(CLOUD_SESSION_KEY);
    else localStorage.setItem(CLOUD_SESSION_KEY, JSON.stringify(sess));
    return sess;
  }

  function isCloudConfigured() {
    const cfg = loadCloudConfig();
    return Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  }

  function isAnyCloudReady() {
    if (isGDriveConfigured()) return true;
    if (isCloudConfigured() && loadSession()?.user?.id) return true;
    return false;
  }

  async function ensureValidToken() {
    const cfg = loadCloudConfig();
    const sess = loadSession();
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !sess?.access_token) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (sess.expires_at && sess.expires_at - nowSec > 90) return sess.access_token;
    if (!sess.refresh_token) return sess.access_token;

    try {
      const res = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: sess.refresh_token }),
      });
      if (!res.ok) {
        if (res.status === 400 || res.status === 401) saveSession(null);
        return null;
      }
      const data = await res.json();
      const updated = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || sess.refresh_token,
        expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600),
        user: data.user || sess.user,
      };
      saveSession(updated);
      return updated.access_token;
    } catch (_) {
      return sess.access_token;
    }
  }

  async function signInWithEmail(email, password) {
    const cfg = loadCloudConfig();
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      throw new Error('먼저 Supabase Project URL과 Anon Key를 입력해 주세요.');
    }
    const res = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: String(email).trim(), password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error_description || data.msg || data.message || `로그인 실패 (HTTP ${res.status})`);
    }
    const sess = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600),
      user: data.user,
    };
    saveSession(sess);
    return sess;
  }

  function signOut() {
    saveSession(null);
    signOutGDrive();
  }

  async function sbRest(table, { method = 'GET', query = '', body = null, prefer = '' } = {}) {
    const cfg = loadCloudConfig();
    const token = await ensureValidToken();
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !token) return null;

    const headers = {
      apikey: cfg.supabaseAnonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    if (prefer) headers.Prefer = prefer;

    const url = `${cfg.supabaseUrl}/rest/v1/${table}${query ? `?${query}` : ''}`;
    const res = await fetch(url, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`클라우드 동기화 오류 (${table} HTTP ${res.status}): ${txt.slice(0, 140)}`);
    }
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  // ==================== 4. 계정별 엄격 분리 CRUD + PC/모바일 무손실 실시간 클라우드 동기화 큐 (§10-3) ====================
  const DIRTY_SYNC_LS_PREFIX = 'dearest_dirty_sync_v1:';
  let activeCloudPushCount = 0;
  let syncQueueRunning = false;
  let lastSyncState = 'synced'; // 'synced' | 'syncing' | 'pending' | 'offline'

  function emitSyncStatus(status, detail = '') {
    lastSyncState = status;
    try {
      global.dispatchEvent(new CustomEvent('dearest:sync-status', { detail: { status, detail, ts: Date.now() } }));
    } catch (_) {}
  }

  function loadDirtySyncMap(uidKey = currentUserId()) {
    try {
      const raw = localStorage.getItem(`${DIRTY_SYNC_LS_PREFIX}${uidKey}`);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveDirtySyncMap(mapObj, uidKey = currentUserId()) {
    try {
      const keys = Object.keys(mapObj || {});
      if (!keys.length) localStorage.removeItem(`${DIRTY_SYNC_LS_PREFIX}${uidKey}`);
      else localStorage.setItem(`${DIRTY_SYNC_LS_PREFIX}${uidKey}`, JSON.stringify(mapObj));
    } catch (_) {}
  }

  function markEntityDirtyForCloud(kind, id, updatedAt) {
    if (!isGDriveConfigured()) return;
    const uidKey = currentUserId();
    const map = loadDirtySyncMap(uidKey);
    map[`${kind}:${id}`] = { kind, id, updatedAt: Number(updatedAt) || Date.now() };
    saveDirtySyncMap(map, uidKey);
  }

  function clearEntityDirtyForCloud(kind, id, pushedUpdatedAt) {
    const uidKey = currentUserId();
    const map = loadDirtySyncMap(uidKey);
    const cur = map[`${kind}:${id}`];
    if (cur && Number(cur.updatedAt || 0) <= Number(pushedUpdatedAt || 0)) {
      delete map[`${kind}:${id}`];
      saveDirtySyncMap(map, uidKey);
    }
  }

  // 이 기기의 사본에 들어 있는 서버본의 시각. 서버본이 이보다 새로우면 다른 기기가 그 뒤에 올린 것이다.
  const CLOUD_SEEN_LS_PREFIX = 'dearest_cloud_seen_v1:';

  function loadSeenRooms() {
    try {
      return JSON.parse(localStorage.getItem(`${CLOUD_SEEN_LS_PREFIX}${currentUserId()}`)) || {};
    } catch (_) {
      return {};
    }
  }

  function setSeenRooms(patch) {
    try {
      localStorage.setItem(`${CLOUD_SEEN_LS_PREFIX}${currentUserId()}`, JSON.stringify({ ...loadSeenRooms(), ...patch }));
    } catch (_) {}
  }

  function noteSeenRooms(idx, localRooms) {
    const seen = loadSeenRooms();
    const patch = {};
    for (const rem of idx.rooms || []) {
      const at = Number(localRooms.find((r) => r.id === rem.id)?.updatedAt || 0);
      const remAt = Number(rem.updatedAt || 0);
      if (!at) continue;
      if (at === remAt && seen[rem.id] !== remAt) patch[rem.id] = remAt;
      else if (!seen[rem.id] && remAt > at) patch[rem.id] = at;
    }
    if (Object.keys(patch).length) setSeenRooms(patch);
  }

  // 목록을 묻는 요청이 이미 가 있으면 그 답을 같이 쓴다
  const indexInFlight = new Map();
  function fetchCloudIndex() {
    const who = currentUserId();
    if (!indexInFlight.has(who)) indexInFlight.set(who, gdriveCall('index').finally(() => indexInFlight.delete(who)));
    return indexInFlight.get(who);
  }

  // 받은 대화를 화면이 쓰는 기록에도 넣는다. 그 방에서 답변을 받는 중이면 넣지 않고 false를 돌려준다.
  function deliverRoom(room) {
    const detail = { room, applied: true };
    global.dispatchEvent(new CustomEvent('dearest:room-arrived', { detail }));
    return detail.applied;
  }

  async function storeIncomingRoom(item) {
    if (!item?.payload) return false;
    const rid = item.id || item.payload.id;
    const remAt = Number(item.updatedAt || Date.now());
    const existing = await idbGet('rooms', rid);
    const incoming = { ...item.payload, id: rid, ownerId: currentUserId(), updatedAt: remAt };
    const unsent = Boolean(existing && loadDirtySyncMap()[`room:${rid}`]);
    const record = existing ? mergeRoomRecords(existing, incoming, { bothChanged: unsent }) : incoming;
    if (unsent) record.updatedAt = Math.max(Date.now(), remAt + 1);
    if (!deliverRoom(record)) {
      // 답변이 끝나고 저장할 때 서버본과 합치게 한다
      if (!loadSeenRooms()[rid]) setSeenRooms({ [rid]: Number(existing?.updatedAt) || 1 });
      return false;
    }
    await idbPut('rooms', record);
    setSeenRooms({ [rid]: remAt });
    return true;
  }

  // 다른 기기가 그사이 올린 대화가 있으면 덮어쓰지 않고 합쳐서 올린다
  async function pushRoomToCloud(room) {
    let record = room;
    let applied = true;
    const idx = await fetchCloudIndex();
    const rem = (idx.rooms || []).find((r) => r.id === room.id);
    const seenAt = Number(loadSeenRooms()[room.id] || 0);
    if (rem && seenAt && Number(rem.updatedAt || 0) > seenAt) {
      const [item] = await gdriveFetchFilesInBatches([rem.fileId]);
      if (!item?.payload) throw new Error('서버의 대화를 읽지 못해 올리기를 미룹니다.');
      const remAt = Number(item.updatedAt || rem.updatedAt);
      const latest = (await idbGet('rooms', room.id)) || room;
      record = mergeRoomRecords(latest, { ...item.payload, id: room.id, ownerId: currentUserId(), updatedAt: remAt }, { bothChanged: true });
      record.updatedAt = Math.max(Date.now(), remAt + 1);
      applied = deliverRoom(record);
      if (applied) await idbPut('rooms', record);
    }
    await gdriveCall('put', { kind: 'room', id: record.id, updatedAt: Number(record.updatedAt || Date.now()), payload: record });
    // 화면에 넣지 못했으면 본 것으로 치지 않는다. 답변이 끝나고 저장할 때 다시 합친다
    if (applied) setSeenRooms({ [record.id]: Number(record.updatedAt) });
    return record;
  }

  // PC <-> 모바일 간 대화방 충돌 시 데이터 손실 방지 병합 (더 많은 턴/최신 상태 유지 + 고정 기억 보존)
  // 지운 대화와 기억의 표시. 다른 기기의 예전 사본과 합칠 때 되살아나지 않게 한다.
  const turnKeyOf = (t) => String(t?.id || t?.messageId || '');
  function markDeleted(room, { turns = [], cards = [] } = {}) {
    const add = (list, keys) => [...new Set([...(Array.isArray(list) ? list : []), ...keys.filter(Boolean)])].slice(-400);
    if (turns.length) room.deletedTurnIds = add(room.deletedTurnIds, turns.map(turnKeyOf));
    if (cards.length) room.deletedCardIds = add(room.deletedCardIds, cards.map((c) => c?.id));
  }

  const replyTimeOf = (t) => Math.max(0, ...(t?.replies || []).map((r) => Number(r?.createdAt) || 0));
  const turnTimeOf = (t) => Number(t?.user?.createdAt) || Number(t?.replies?.[0]?.createdAt) || 0;

  // 두 기기에서 따로 이어 간 대화를 시간 순서대로 모두 남긴다. 같은 대화는 나중에 받은 답변이 있는 쪽을 쓴다.
  function joinTurns(mine, other) {
    const byKey = new Map(other.map((t) => [turnKeyOf(t), t]));
    const own = mine.map((t) => {
      const o = turnKeyOf(t) && byKey.get(turnKeyOf(t));
      return o && replyTimeOf(o) > replyTimeOf(t) ? o : t;
    });
    const have = new Set(mine.map(turnKeyOf));
    const extra = other.filter((t) => turnKeyOf(t) && !have.has(turnKeyOf(t)));
    if (!extra.length) return own;
    let same = 0;
    while (same < own.length && turnKeyOf(own[same]) === turnKeyOf(other[same])) same++;
    const tail = [...own.slice(same), ...extra];
    if (tail.every(turnTimeOf)) tail.sort((a, b) => turnTimeOf(a) - turnTimeOf(b));
    return [...own.slice(0, same), ...tail];
  }

  function mergeRoomRecords(localRoom, remoteRoom, { bothChanged = false } = {}) {
    if (!localRoom) return remoteRoom;
    if (!remoteRoom) return localRoom;
    const locAt = Number(localRoom.updatedAt || 0);
    const remAt = Number(remoteRoom.updatedAt || 0);
    const locTurns = (localRoom.turns || []).length;
    const remTurns = (remoteRoom.turns || []).length;

    const primary = remAt >= locAt ? remoteRoom : localRoom;
    const secondary = primary === remoteRoom ? localRoom : remoteRoom;
    const merged = { ...secondary, ...primary };

    for (const f of ['deletedTurnIds', 'deletedCardIds']) {
      const all = [...new Set([...(localRoom[f] || []), ...(remoteRoom[f] || [])])].slice(-400);
      if (all.length) merged[f] = all;
    }
    const goneTurns = new Set(merged.deletedTurnIds || []);
    const goneCards = new Set(merged.deletedCardIds || []);
    const alive = (list) => (list || []).filter((t) => !goneTurns.has(turnKeyOf(t)));
    const pTurns = alive(primary.turns);
    const sTurns = alive(secondary.turns);
    merged.turns = pTurns;
    // 한쪽에 턴이 더 많이 진행된 내역이 있으면 긴 쪽 대화 내역 보존
    if (bothChanged) merged.turns = joinTurns(pTurns, sTurns);
    else if (sTurns.length > pTurns.length) {
      const sameStart = pTurns.every((t, i) => turnKeyOf(t) && turnKeyOf(t) === turnKeyOf(sTurns[i]));
      if (sameStart) merged.turns = [...pTurns, ...sTurns.slice(pTurns.length)];
      else if (Math.abs(remAt - locAt) < 120000) merged.turns = sTurns;
    }

    // 장기기억 병합: 최신 요약본을 기준으로 하되 다른 기기에서 고정(pinned)/직접 수정(userEdited)한 기억 카드는 누락 없이 합침
    const pMem = primary.rpMemory;
    const sMem = secondary.rpMemory;
    if (pMem || sMem) {
      const baseMem =
        Number(pMem?.updatedAt || 0) >= Number(sMem?.updatedAt || 0) ? (pMem || sMem) : (sMem || pMem);
      const otherMem = baseMem === pMem ? sMem : pMem;
      const cards = Array.isArray(baseMem?.summaryCards) ? baseMem.summaryCards.filter((c) => !goneCards.has(c?.id)) : [];
      if (Array.isArray(otherMem?.summaryCards)) {
        const seenIds = new Set(cards.map((c) => c?.id).filter(Boolean));
        for (const oc of otherMem.summaryCards) {
          if (oc && (oc.pinned || oc.userEdited) && !seenIds.has(oc.id) && !goneCards.has(oc.id)) {
            cards.unshift(oc);
          }
        }
      }
      merged.rpMemory = { ...otherMem, ...baseMem, summaryCards: cards };
    }
    return merged;
  }

  function replaceInlineIllustrations(room, urlByData) {
    for (const t of room?.turns || []) {
      for (const rep of t?.replies || []) {
        for (const il of rep?.illustrations || []) {
          const url = il?.dataUrl && urlByData.get(il.dataUrl);
          if (!url) continue;
          il.url = url;
          delete il.dataUrl;
        }
      }
    }
  }

  // NAI 생성 삽화(data:image/...)가 대화방 JSON을 비대화시켜 모바일 동기화를 느리게 하지 않도록 구글 드라이브 미디어 파일로 자동 업로드
  async function uploadInlineRoomIllustrationsIfNeeded(room) {
    if (!isGDriveConfigured() || !room?.turns?.length) return room;
    const pending = [];
    const locators = [];
    room.turns.forEach((t, ti) => {
      (t?.replies || []).forEach((rep, ri) => {
        (rep?.illustrations || []).forEach((il, ii) => {
          const dUrl = String(il?.dataUrl || '');
          if (/^data:image\//i.test(dUrl) && !/^https?:\/\//i.test(il?.url || '')) {
            const [hdr, b64] = dUrl.split(',');
            const mime = (hdr.match(/:(.*?);/) || [])[1] || 'image/png';
            const ext = mime.includes('webp') ? 'webp' : mime.includes('jpeg') ? 'jpg' : 'png';
            const key = `ill_${ti}_${ri}_${ii}_${Date.now().toString(36)}`;
            pending.push({ key, fileName: `${key}.${ext}`, mimeType: mime, base64: b64 });
            locators.push({ key, dataUrl: dUrl });
          }
        });
      });
    });
    if (!pending.length) return room;
    try {
      const hud = global.__dearestUploadHud;
      if (pending.length >= 2 && hud?.show) {
        hud.show({ title: '삽화 클라우드 저장 중…', current: 0, total: pending.length, detail: pending[0]?.fileName || '' });
      }
      const uploaded = await uploadStoryMediaBatchToGDrive(`room_${room.id}`, pending, {
        onProgress: ({ done, total, lastFileName }) => {
          if (pending.length >= 2 && hud?.show) {
            hud.show({ title: '삽화 클라우드 저장 중…', current: done, total, detail: lastFileName });
          }
        },
      });
      if (pending.length >= 2 && hud?.finish) {
        hud.finish(`삽화 ${uploaded.length}장 클라우드 저장 완료`);
      }
      const urlByKey = new Map((uploaded || []).map((u) => [u.key, u.url]));
      const urlByData = new Map();
      for (const loc of locators) {
        const remoteUrl = urlByKey.get(loc.key);
        if (remoteUrl) urlByData.set(loc.dataUrl, remoteUrl);
      }
      if (urlByData.size) {
        // 업로드하는 동안 대화가 더 진행됐을 수 있으므로 최신 기록을 다시 읽어 이미지 주소만 바꾼다
        const latest = (await idbGet('rooms', room.id)) || room;
        replaceInlineIllustrations(latest, urlByData);
        await idbPut('rooms', latest);
        global.dispatchEvent(new CustomEvent('dearest:illustrations-uploaded', { detail: { roomId: room.id, urlByData } }));
        return latest;
      }
    } catch (_) {}
    return room;
  }

  async function pushSingleDirtyEntity(item) {
    const uidNow = currentUserId();
    if (item.kind === 'story') {
      const loc = await idbGet('stories', item.id);
      if (!loc || loc.ownerId !== uidNow) {
        clearEntityDirtyForCloud('story', item.id, item.updatedAt);
        return;
      }
      const vis = normalizeStoryVisibilityRecord(loc);
      await gdriveCall('put', {
        kind: 'story',
        id: loc.id,
        updatedAt: loc.updatedAt,
        isShared: vis.isShared,
        visibility: vis.visibility,
        allowedUsers: vis.allowedUsers,
        payload: { ...loc, ...vis },
      });
      clearEntityDirtyForCloud('story', item.id, loc.updatedAt);
      return;
    }
    if (item.kind === 'room') {
      let loc = await idbGet('rooms', item.id);
      if (!loc || loc.ownerId !== uidNow) {
        clearEntityDirtyForCloud('room', item.id, item.updatedAt);
        return;
      }
      loc = await uploadInlineRoomIllustrationsIfNeeded(loc);
      await pushRoomToCloud(loc);
      clearEntityDirtyForCloud('room', item.id, loc.updatedAt);
      return;
    }
    if (item.kind === 'persona') {
      const loc = await idbGet('personas', item.id);
      if (!loc || loc.ownerId !== uidNow) {
        clearEntityDirtyForCloud('persona', item.id, item.updatedAt);
        return;
      }
      await gdriveCall('put', {
        kind: 'persona',
        id: loc.id,
        updatedAt: loc.updatedAt,
        payload: loc,
      });
      clearEntityDirtyForCloud('persona', item.id, loc.updatedAt);
      return;
    }
    if (item.kind === 'prefs') {
      const prefRow = await idbGet('kv', `appPrefs:${uidNow}`);
      if (!prefRow?.value) {
        clearEntityDirtyForCloud('prefs', 'main', item.updatedAt);
        return;
      }
      const idx = await fetchCloudIndex();
      const stamp = await pushMergedPrefs(uidNow, idx.prefs);
      clearEntityDirtyForCloud('prefs', 'main', Math.max(stamp, Number(item.updatedAt) || 0));
    }
  }

  async function flushPendingCloudQueue() {
    if (!isGDriveConfigured() || syncQueueRunning) return;
    const uidNow = currentUserId();
    const initialMap = loadDirtySyncMap(uidNow);
    if (!Object.keys(initialMap).length) {
      emitSyncStatus('synced');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      emitSyncStatus('offline');
      return;
    }
    syncQueueRunning = true;
    emitSyncStatus('syncing');
    try {
      // 올리는 동안 새로 바뀐 것도 이어서 올린다. 대화를 가장 먼저 올린다.
      for (let fails = 0; fails < 3; ) {
        const entries = Object.values(loadDirtySyncMap(uidNow)).sort((a, b) => (b.kind === 'room') - (a.kind === 'room'));
        if (!entries.length || currentUserId() !== uidNow) break;
        let hadErr = false;
        for (const item of entries) {
          try {
            activeCloudPushCount++;
            await pushSingleDirtyEntity(item);
          } catch (e) {
            hadErr = true;
            console.warn('[GDrive Queue Retry]', item.kind, item.id, e);
          } finally {
            activeCloudPushCount = Math.max(0, activeCloudPushCount - 1);
          }
        }
        if (hadErr) await new Promise((r) => setTimeout(r, 1400 * ++fails));
      }
      const left = Object.keys(loadDirtySyncMap(uidNow)).length;
      emitSyncStatus(left === 0 ? 'synced' : 'pending');
    } finally {
      syncQueueRunning = false;
    }
  }

  // 다른 기기(PC <-> 모바일)에서 진행된 최신 대화·장기기억·설정을 빠르게 증분 수신
  async function pullLatestFromCloudDelta({ targetRoomId = '' } = {}) {
    if (!isGDriveConfigured()) return { ok: false, changed: false };
    // 올릴 것이 남아 있어도 기다리지 않는다. 아직 못 올린 방은 올리는 쪽에서 서버본과 합친다.
    flushPendingCloudQueue().catch(() => {});
    const uidNow = currentUserId();
    const idx = await fetchCloudIndex();
    const dirtyMap = loadDirtySyncMap(uidNow);
    const toFetch = [];

    if (targetRoomId) {
      const remTarget = (idx.rooms || []).find((r) => r.id === targetRoomId);
      const locTarget = await idbGet('rooms', targetRoomId);
      if (locTarget) noteSeenRooms(idx, [locTarget]);
      if (
        remTarget &&
        !dirtyMap[`room:${targetRoomId}`] &&
        (!locTarget || Number(remTarget.updatedAt || 0) > Number(locTarget.updatedAt || 0))
      ) {
        toFetch.push(remTarget.fileId);
      }
    } else {
      const [locStories, locRooms, locPersonas, locPrefsRow] = await Promise.all([
        idbGetAll('stories'),
        idbGetAll('rooms'),
        idbGetAll('personas'),
        idbGet('kv', `appPrefs:${uidNow}`),
      ]);
      noteSeenRooms(idx, locRooms);
      for (const rem of idx.stories || []) {
        if (dirtyMap[`story:${rem.id}`]) continue;
        const loc = locStories.find((x) => x.id === rem.id);
        if (!loc || Number(rem.updatedAt || 0) > Number(loc.updatedAt || 0)) toFetch.push(rem.fileId);
      }
      for (const rem of idx.rooms || []) {
        if (dirtyMap[`room:${rem.id}`]) continue;
        const loc = locRooms.find((x) => x.id === rem.id);
        if (!loc || Number(rem.updatedAt || 0) > Number(loc.updatedAt || 0)) toFetch.push(rem.fileId);
      }
      for (const rem of idx.personas || []) {
        if (dirtyMap[`persona:${rem.id}`]) continue;
        const loc = locPersonas.find((x) => x.id === rem.id);
        if (!loc || Number(rem.updatedAt || 0) > Number(loc.updatedAt || 0)) toFetch.push(rem.fileId);
      }
      const locPrefsAt = Number(locPrefsRow?.updatedAt || 0);
      if (idx.prefs && !dirtyMap['prefs:main'] && Number(idx.prefs.updatedAt || 0) > locPrefsAt) {
        toFetch.push(idx.prefs.fileId);
      }
    }

    if (!toFetch.length) {
      saveGDriveConfig({ lastSyncedAt: Date.now() });
      emitSyncStatus('synced');
      return { ok: true, changed: false, pulled: 0 };
    }

    emitSyncStatus('syncing');
    const downloaded = await gdriveFetchFilesInBatches(toFetch);
    const gd = loadGDriveConfig();
    let others = 0;
    for (const item of downloaded) {
      if (!item || !item.payload) continue;
      if (item.kind !== 'room') others++;
      if (item.kind === 'story') {
        const vis = normalizeStoryVisibilityRecord(item.payload);
        await idbPut('stories', {
          ...item.payload,
          id: item.id || item.payload.id,
          ownerId: vis.isShared ? (item.payload.ownerId || uidNow) : uidNow,
          ...vis,
          updatedAt: Number(item.updatedAt || Date.now()),
        });
      } else if (item.kind === 'room') {
        await storeIncomingRoom(item);
      } else if (item.kind === 'persona') {
        await idbPut('personas', {
          ...item.payload,
          id: item.id || item.payload.id,
          ownerId: uidNow,
          updatedAt: Number(item.updatedAt || Date.now()),
        });
      } else if (item.kind === 'prefs') {
        if (item.payload.appPrefs) {
          await applyRemotePrefs(uidNow, item.payload.appPrefs, item.updatedAt);
        }
        if (gd.syncApiKeys && item.payload.secrets) saveSecrets(item.payload.secrets);
      }
    }
    saveGDriveConfig({ lastSyncedAt: Date.now() });
    emitSyncStatus('synced');
    return { ok: true, changed: true, pulled: downloaded.length, others };
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      flushPendingCloudQueue().catch(() => {});
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushPendingCloudQueue().catch(() => {});
      }
    });
  }

  async function saveStory(story, { skipCloud = false } = {}) {
    const now = Date.now();
    const vis = normalizeStoryVisibilityRecord(story);
    const record = {
      ...story,
      id: story.id || uid('story'),
      ownerId: story.ownerId || currentUserId(),
      visibility: vis.visibility,
      visibilityScope: vis.visibilityScope,
      allowedUsers: vis.allowedUsers,
      isShared: vis.isShared,
      updatedAt: skipCloud ? (story.updatedAt || now) : now,
      createdAt: story.createdAt || now,
    };
    await idbPut('stories', record);

    if (!skipCloud) {
      if (isGDriveConfigured()) {
        markEntityDirtyForCloud('story', record.id, record.updatedAt);
        flushPendingCloudQueue().catch(() => {});
      }
      if (isCloudConfigured() && loadSession()?.user?.id) {
        sbRest('dearest_stories', {
          method: 'POST',
          query: 'on_conflict=id',
          prefer: 'resolution=merge-duplicates',
          body: {
            id: record.id,
            owner_id: loadSession().user.id,
            is_shared: Boolean(record.isShared),
            updated_at: record.updatedAt,
            payload: record,
          },
        }).catch(() => {});
      }
    }
    return record;
  }

  async function deleteStory(storyId) {
    await idbDelete('stories', storyId);
    clearEntityDirtyForCloud('story', storyId, Number.MAX_SAFE_INTEGER);
    if (isGDriveConfigured()) {
      gdriveCall('delete', { kind: 'story', id: storyId }).catch(() => {});
    }
    if (isCloudConfigured() && loadSession()?.user?.id) {
      sbRest('dearest_stories', { method: 'DELETE', query: `id=eq.${encodeURIComponent(storyId)}` }).catch(() => {});
    }
  }

  // 끝나지 않은 생성과 예전 버전이 답변으로 저장한 오류 문구를 답변 목록에서 분리한다.
  // 사용자 메시지와 정상 답변은 건드리지 않고, 받다 만 글은 failure.partial에 남긴다.
  function normalizeRoomGenerationState(room) {
    for (const t of room?.turns || []) {
      const reps = t?.replies;
      if (!Array.isArray(reps) || !reps.length) continue;
      const activeRep = reps[Math.min(reps.length - 1, Math.max(0, Number(t.activeIdx) || 0))];
      let failure = null;
      const kept = reps.filter((r) => {
        const txt = String(r?.content || '').trim();
        const legacyErr = txt.match(/^\*\((?:생성|다시 쓰기) 오류:\s*([\s\S]*)\)\*$/);
        const legacyStop = txt === '*(생성을 멈췄어요.)*' || txt === '(빈 응답이 반환되었습니다.)';
        if (!r?.pending && !legacyErr && !legacyStop) return true;
        const detail = legacyErr ? legacyErr[1].trim() : '';
        failure = {
          kind: r.pending
            ? 'interrupted'
            : legacyStop
            ? txt.startsWith('*') ? 'aborted' : 'empty'
            : /load failed|failed to fetch|network/i.test(detail) ? 'network' : 'api',
          detail,
          partial: r.pending ? txt : '',
          model: r.model || '',
          at: r.createdAt || Date.now(),
          ...(r.pending && r.relayJob ? { relayJob: r.relayJob } : {}),
        };
        return false;
      });
      if (!failure) continue;
      t.replies = kept;
      const activePos = kept.indexOf(activeRep);
      t.activeIdx = activePos >= 0 ? activePos : Math.max(0, kept.length - 1);
      t.failure = failure;
    }
    return room;
  }

  async function saveRoom(room, { skipCloud = false } = {}) {
    const now = Date.now();
    const record = {
      ...room,
      id: room.id || uid('room'),
      ownerId: currentUserId(),
      updatedAt: skipCloud ? (room.updatedAt || now) : now,
      createdAt: room.createdAt || now,
    };
    await idbPut('rooms', record);

    if (!skipCloud) {
      if (isGDriveConfigured()) {
        markEntityDirtyForCloud('room', record.id, record.updatedAt);
        flushPendingCloudQueue().catch(() => {});
      }
      if (isCloudConfigured() && loadSession()?.user?.id) {
        sbRest('dearest_rooms', {
          method: 'POST',
          query: 'on_conflict=id',
          prefer: 'resolution=merge-duplicates',
          body: {
            id: record.id,
            owner_id: loadSession().user.id,
            story_id: record.storyId || '',
            updated_at: record.updatedAt,
            payload: record,
          },
        }).catch(() => {});
      }
    }
    return record;
  }

  async function deleteRoom(roomId) {
    await idbDelete('rooms', roomId);
    global.DearestRecallAi?.forget(roomId);
    global.DearestRphBackup?.forget(roomId);
    await idbDelete('kv', `rpHistory:${roomId}`).catch(() => {});
    clearEntityDirtyForCloud('room', roomId, Number.MAX_SAFE_INTEGER);
    if (isGDriveConfigured()) {
      gdriveCall('delete', { kind: 'room', id: roomId }).catch(() => {});
    }
    if (isCloudConfigured() && loadSession()?.user?.id) {
      sbRest('dearest_rooms', { method: 'DELETE', query: `id=eq.${encodeURIComponent(roomId)}` }).catch(() => {});
    }
  }

  async function savePersona(persona, { skipCloud = false } = {}) {
    const now = Date.now();
    const record = {
      ...persona,
      id: persona.id || uid('persona'),
      ownerId: currentUserId(),
      updatedAt: skipCloud ? (persona.updatedAt || now) : now,
    };
    await idbPut('personas', record);

    if (!skipCloud) {
      if (isGDriveConfigured()) {
        markEntityDirtyForCloud('persona', record.id, record.updatedAt);
        flushPendingCloudQueue().catch(() => {});
      }
      if (isCloudConfigured() && loadSession()?.user?.id) {
        sbRest('dearest_personas', {
          method: 'POST',
          query: 'on_conflict=id',
          prefer: 'resolution=merge-duplicates',
          body: {
            id: record.id,
            owner_id: loadSession().user.id,
            updated_at: record.updatedAt,
            payload: record,
          },
        }).catch(() => {});
      }
    }
    return record;
  }

  async function deletePersona(personaId) {
    await idbDelete('personas', personaId);
    clearEntityDirtyForCloud('persona', personaId, Number.MAX_SAFE_INTEGER);
    if (isGDriveConfigured()) {
      gdriveCall('delete', { kind: 'persona', id: personaId }).catch(() => {});
    }
    if (isCloudConfigured() && loadSession()?.user?.id) {
      sbRest('dearest_personas', { method: 'DELETE', query: `id=eq.${encodeURIComponent(personaId)}` }).catch(() => {});
    }
  }

  let prefsPushTimer = 0;
  async function pushPrefsToGDrive(appPrefs) {
    if (!isGDriveConfigured()) return;
    markEntityDirtyForCloud('prefs', 'main', Date.now());
    clearTimeout(prefsPushTimer);
    prefsPushTimer = setTimeout(() => {
      flushPendingCloudQueue().catch(() => {});
    }, 350);
  }

  async function syncAllWithCloud() {
    if (isGDriveConfigured()) return syncAllWithGDrive();
    if (isCloudConfigured() && loadSession()?.user?.id) return syncAllWithSupabase_();
    return { ok: false, reason: 'not-configured' };
  }

  async function syncAllWithSupabase_() {
    const sess = loadSession();
    const uidNow = sess?.user?.id;
    if (!uidNow) return { ok: false, reason: 'not-signed-in' };

    const [remoteStories, remoteRooms, remotePersonas, remotePrefs] = await Promise.all([
      sbRest('dearest_stories', { query: 'select=id,owner_id,is_shared,updated_at,payload&order=updated_at.desc' }),
      sbRest('dearest_rooms', { query: `select=id,owner_id,updated_at,payload&owner_id=eq.${encodeURIComponent(uidNow)}&order=updated_at.desc` }),
      sbRest('dearest_personas', { query: `select=id,owner_id,updated_at,payload&owner_id=eq.${encodeURIComponent(uidNow)}` }),
      sbRest('dearest_user_prefs', { query: `select=owner_id,updated_at,payload&owner_id=eq.${encodeURIComponent(uidNow)}` }),
    ]);

    for (const r of remoteStories || []) {
      await idbPut('stories', { ...r.payload, id: r.id, ownerId: r.owner_id, isShared: r.is_shared, updatedAt: Number(r.updated_at || Date.now()) });
    }
    for (const r of remoteRooms || []) {
      await idbPut('rooms', { ...r.payload, id: r.id, ownerId: uidNow, updatedAt: Number(r.updated_at || Date.now()) });
    }
    for (const p of remotePersonas || []) {
      await idbPut('personas', { ...p.payload, id: p.id, ownerId: uidNow, updatedAt: Number(p.updated_at || Date.now()) });
    }
    const remPrefRow = Array.isArray(remotePrefs) && remotePrefs[0] ? remotePrefs[0] : null;
    if (remPrefRow?.payload?.appPrefs) {
      await applyRemotePrefs(uidNow, remPrefRow.payload.appPrefs, remPrefRow.updated_at);
    }
    return { ok: true, mode: 'supabase', syncedAt: Date.now() };
  }

  // 로그인한 계정의 데이터 및 본인에게 공개 허용된 작품만 반환!
  async function listStoriesForCurrentUser() {
    const all = await idbGetAll('stories');
    const uidNow = currentUserId();
    return all
      .filter((s) => canCurrentUserSeeStory(s, uidNow))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  async function listRoomsForCurrentUser() {
    const all = await idbGetAll('rooms');
    const uidNow = currentUserId();
    return all
      .filter((r) => (r.ownerId || 'local') === uidNow)
      .map(normalizeRoomGenerationState)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  async function listPersonasForCurrentUser() {
    const all = await idbGetAll('personas');
    const uidNow = currentUserId();
    return all
      .filter((p) => (p.ownerId || 'local') === uidNow)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  async function countUnclaimedLocalItems() {
    const rooms = (await idbGetAll('rooms')).filter((r) => !r.ownerId || r.ownerId === 'local');
    const stories = (await idbGetAll('stories')).filter((s) => !s.ownerId || s.ownerId === 'local');
    return { rooms: rooms.length, stories: stories.length, total: rooms.length + stories.length };
  }

  async function adoptLocalDataToCurrentAccount() {
    const uidNow = currentUserId();
    if (!uidNow || uidNow === 'local') return 0;
    // 로컬에 입력해 둔 API 키가 있고 현재 계정에 아직 API 키가 없으면 이 계정으로 이관 후 로컬 공용 키 소거
    try {
      const legacyRaw = localStorage.getItem(LEGACY_SECRETS_KEY);
      if (legacyRaw && !localStorage.getItem(secretsStorageKeyFor(uidNow))) {
        localStorage.setItem(secretsStorageKeyFor(uidNow), legacyRaw);
        localStorage.removeItem(LEGACY_SECRETS_KEY);
      }
    } catch (_) {}

    let adopted = 0;
    for (const r of await idbGetAll('rooms')) {
      if (!r.ownerId || r.ownerId === 'local') {
        await saveRoom({ ...r, ownerId: uidNow });
        adopted++;
      }
    }
    for (const p of await idbGetAll('personas')) {
      if (!p.ownerId || p.ownerId === 'local') await savePersona({ ...p, ownerId: uidNow });
    }
    for (const s of await idbGetAll('stories')) {
      if (!s.ownerId || s.ownerId === 'local') {
        await saveStory({ ...s, ownerId: uidNow });
        adopted++;
      }
    }
    return adopted;
  }

  async function purgeAccountLocalCache(targetUid) {
    if (!targetUid || targetUid === 'local') return;
    try {
      localStorage.removeItem(secretsStorageKeyFor(targetUid));
    } catch (_) {}
    for (const r of await idbGetAll('rooms')) {
      if (r.ownerId === targetUid) await idbDelete('rooms', r.id);
    }
    for (const p of await idbGetAll('personas')) {
      if (p.ownerId === targetUid) await idbDelete('personas', p.id);
    }
    for (const s of await idbGetAll('stories')) {
      // 같은 기기에서 다른 계정이 로그인할 때 특정 멤버 전용 공유작이 남지 않도록 로컬 캐시 전체 정리 (로그인 시 드라이브에서 허용된 작품만 다시 동기화됨)
      if (s.ownerId && s.ownerId !== 'local') await idbDelete('stories', s.id);
    }
  }

  global.DearestStorage = {
    ALLOWED_THEMES,
    uid,
    normalizeUserId,
    normalizeTheme,
    normalizeStoryVisibilityRecord,
    idbGetAll,
    idbGet,
    idbPut,
    idbDelete,
    getKv,
    setKv,
    loadGDriveConfig,
    saveGDriveConfig,
    loadGDriveSession,
    saveGDriveSession,
    isGDriveServerSet,
    isGDriveConfigured,
    checkGDriveServerInfo,
    canRelayChat,
    relayChatRequest,
    registerGDriveAccount,
    signInGDriveAccount,
    updateGDriveProfile,
    signOutGDrive,
    pingGDrive,
    getEffectiveColabPipelineUrl,
    markColabBridgeUnreachable,
    uploadStoryMediaBatchToGDrive,
    getUsageLedger,
    recordUsageEntry,
    clearUsageLedger,
    syncAllWithGDrive,
    pullLatestFromCloudDelta,
    flushPendingCloudQueue,
    getSyncState: () => ({ status: lastSyncState, activePushes: activeCloudPushCount }),
    pushPrefsToGDrive,
    loadCloudConfig,
    saveCloudConfig,
    loadSession,
    saveSession,
    loadSecrets,
    saveSecrets,
    isCloudConfigured,
    isAnyCloudReady,
    signInWithEmail,
    signOut,
    currentUserId,
    canCurrentUserSeeStory,
    saveStory,
    deleteStory,
    saveRoom,
    markDeleted,
    mergeRoomRecords,
    deleteRoom,
    savePersona,
    deletePersona,
    listStoriesForCurrentUser,
    listRoomsForCurrentUser,
    normalizeRoomGenerationState,
    replaceInlineIllustrations,
    loadAppPrefs,
    saveAppPrefs,
    mergeAppPrefs,
    listPersonasForCurrentUser,
    countUnclaimedLocalItems,
    adoptLocalDataToCurrentAccount,
    purgeAccountLocalCache,
    syncAllWithCloud,
  };
})(window);
