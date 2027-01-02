/**
 * 디어리스트 챗 (Dearest Chat) — 내 구글 드라이브 1개로 다인 계정 완전 분리 & 별명(아이디)별 작품 공개 & 이미지 호스팅 서버 (v2.3.0)
 *
 * [특징]
 * - 다인 확장 지원: 인원수 제한(4명 고정) 해제(최대 60계정) 및 같은 캐릭터 테마(예: 마이멜로디 여러 명) 중복 선택 완전 허용!
 * - 별명(아이디)별 엄격한 작품 공개 분리:
 *   · 작품 공개 범위는 테마가 아닌 [개별 아이디(별명) 허용 목록(allowedUsers)]으로만 동작합니다.
 *   · 나중에 새로 가입한 계정에는 기존 공유 작품이 기본으로 절대 노출되지 않으며, 제작자가 그 사람의 별명 칩을 켜 주어야만 보입니다.
 * - 대화방 · 페르소나 · 유저노트 · 내 API 키는 오직 본인 전용 폴더(개인서재_<아이디>)에만 격리 저장됩니다.
 * - 작품 표지 · 상황 이미지는 내 구글 드라이브(공유_작품이미지/<작품ID>/)에 별도 파일로 저장되어 JSON 용량 폭발 없이 빠르게 로딩됩니다.
 */

var ROOT_SERVER_FOLDER_NAME = '디어리스트챗_데이터서버';
var SHARED_STORIES_FOLDER_NAME = '공유_작품함';
var SHARED_MEDIA_FOLDER_NAME = '공유_작품이미지';
var MAX_ACCOUNTS = 60;
var ALLOWED_THEMES = ['kuromi', 'mymelody', 'cinnamoroll', 'keroppi'];
var COLAB_BRIDGE_PROP = 'COLAB_BRIDGE_V1';
var COLAB_REGISTER_TOKEN = 'dearest-colab-ultra-v21';

/**
 * 비밀번호를 잊어버렸을 때 구글 스크립트 편집기에서 실행할 초기화 도우미
 */
function 비밀번호재설정_도우미() {
  var targetUserId = '여기에_아이디_입력';
  var newPassword = '새_비밀번호_입력';
  var props = PropertiesService.getScriptProperties();
  var users = loadUsers_(props);
  var uid = normalizeUserId_(targetUserId);
  if (!users[uid]) throw new Error('등록되지 않은 아이디예요: ' + uid);
  users[uid].passHash = hashCredential_(uid, newPassword);
  props.setProperty('USERS_V2', JSON.stringify(users));
  Logger.log(uid + ' 계정의 비밀번호가 재설정되었습니다!');
}

/**
 * 백그라운드 답변을 켤 때 편집기에서 한 번 실행한다. 구글이 외부 연결 권한을 물으면 허용한다.
 * 실행하기 전에는 앱이 이 기능을 쓰지 않고 지금처럼 답변을 직접 받는다.
 */
function 백그라운드답변_켜기() {
  var code = UrlFetchApp.fetch('https://openrouter.ai/api/v1/models', { muteHttpExceptions: true }).getResponseCode();
  if (code !== 200) throw new Error('OpenRouter에 연결하지 못했어요 (HTTP ' + code + ')');
  PropertiesService.getScriptProperties().setProperty('CHAT_RELAY_OK', '1');
  Logger.log('백그라운드 답변을 켰습니다.');
}

/**
 * 로컬 PC에서 제작자 작품을 일괄 업로드할 때만 잠시 켜고 업로드 직후 자동 삭제되는 일회성 시드 토큰 생성기
 */
function 임시업로드토큰_켜기() {
  var props = PropertiesService.getScriptProperties();
  var tok = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  props.setProperty('CREATOR_SEED_TOKEN', tok);
  Logger.log('SEED_TOKEN=' + tok);
  return tok;
}

function 임시업로드토큰_끄기() {
  PropertiesService.getScriptProperties().deleteProperty('CREATOR_SEED_TOKEN');
  Logger.log('임시 업로드 토큰이 영구 삭제되었습니다.');
}

function doGet(e) {
  if (e && e.parameter && e.parameter.p) {
    return doPost({ postData: { contents: String(e.parameter.p) } });
  }
  return jsonOut({
    ok: true,
    service: 'dearest-chat-gdrive-multiuser',
    version: '2.3.0',
    maxAccounts: MAX_ACCOUNTS,
    message: '디어리스트 챗 구글 드라이브 프라이빗 서재 서버(v2.3.0, 아이디·별명별 공개 분리 & 드라이브 이미지 호스팅)가 정상 작동 중이에요!'
  });
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var req = JSON.parse(raw);
    var action = String(req.action || '');
    var props = PropertiesService.getScriptProperties();

    // 1) 구글 코랩(울트라) 0원 브릿지 자동 주소 등록
    if (action === 'registerColabBridge') {
      if (String(req.registerToken || '') !== COLAB_REGISTER_TOKEN) {
        return jsonOut({ ok: false, error: '유효하지 않은 코랩 브릿지 등록 토큰이에요.' });
      }
      var cleanUrl = String(req.url || '').trim().replace(/\/+$/, '');
      var modelsArr = Array.isArray(req.models) ? req.models.slice(0, 20) : [];
      var cbObj = {
        url: cleanUrl,
        models: modelsArr,
        updatedAt: Date.now()
      };
      props.setProperty(COLAB_BRIDGE_PROP, JSON.stringify(cbObj));
      return jsonOut({ ok: true, colabBridge: cbObj });
    }

    // 2) 서버 상태 확인 (여러 명이 같은 캐릭터 테마를 자유롭게 고를 수 있도록 takenThemes 잠금 해제)
    if (action === 'serverInfo') {
      var uMap = loadUsers_(props);
      var uids = Object.keys(uMap);
      var cbInfo = loadColabBridge_(props);
      return jsonOut({
        ok: true,
        version: '2.3.0',
        maxAccounts: MAX_ACCOUNTS,
        accountCount: uids.length,
        canRegister: uids.length < MAX_ACCOUNTS,
        takenThemes: [],
        features: props.getProperty('CHAT_RELAY_OK') === '1' ? ['chatRelay'] : [],
        colabActive: Boolean(cbInfo && cbInfo.url)
      });
    }

    // 3) 제작자 로컬 PC 일괄 시드 업로드 전용 (ScriptProperties에 임시 토큰이 켜져 있을 때만 작동, 완료 즉시 자동 폐기)
    if (action === 'creatorSeedAction') {
      var activeSeedTok = props.getProperty('CREATOR_SEED_TOKEN');
      var givenTok = String(req.seedToken || '');
      if (!activeSeedTok || activeSeedTok.length < 20 || givenTok !== activeSeedTok) {
        return jsonOut({ ok: false, authError: true, error: '유효하지 않거나 만료된 시드 토큰이에요.' });
      }
      return handleCreatorSeedAction_(props, req);
    }

    var userId = normalizeUserId_(req.userId);
    var password = String(req.password || '');
    if (!userId || userId.length < 2) {
      return jsonOut({ ok: false, authError: true, error: '아이디를 2글자 이상 입력해 주세요.' });
    }
    if (password.length < 4) {
      return jsonOut({ ok: false, authError: true, error: '비밀번호를 4자리 이상 입력해 주세요.' });
    }

    // 4) 새 계정 만들기 (테마 중복 허용 · 나중에 추가된 아이디에는 기존 공유 작품 자동 미노출)
    if (action === 'register') {
      var regLock = LockService.getScriptLock();
      regLock.waitLock(15000);
      try {
        var usersNow = loadUsers_(props);
        if (usersNow[userId]) {
          return jsonOut({ ok: false, error: '이미 등록된 아이디예요. [로그인] 탭에서 로그인해 주세요!' });
        }
        var existingIds = Object.keys(usersNow);
        if (existingIds.length >= MAX_ACCOUNTS) {
          return jsonOut({ ok: false, error: '최대 ' + MAX_ACCOUNTS + '개 계정까지만 만들 수 있어요!' });
        }
        var displayName = String(req.displayName || userId).trim() || userId;
        var chosenTheme = normalizeTheme_(req.theme, 'mymelody');
        usersNow[userId] = {
          userId: userId,
          displayName: displayName,
          theme: chosenTheme,
          passHash: hashCredential_(userId, password),
          createdAt: Date.now()
        };
        props.setProperty('USERS_V2', JSON.stringify(usersNow));

        var foldersReg = ensureUserFolders_(props, userId);
        return jsonOut({
          ok: true,
          version: '2.3.0',
          userId: userId,
          displayName: displayName,
          theme: chosenTheme,
          accountCount: Object.keys(usersNow).length,
          members: listPublicMembers_(usersNow),
          colabBridge: loadColabBridge_(props),
          privateFolderUrl: 'https://drive.google.com/drive/folders/' + foldersReg.userFolder.getId(),
          sharedFolderUrl: 'https://drive.google.com/drive/folders/' + foldersReg.sharedFolder.getId()
        });
      } finally {
        regLock.releaseLock();
      }
    }

    // 5) 아이디(또는 별명) + 비밀번호 검증
    var users = loadUsers_(props);
    var userRec = users[userId];
    if (!userRec) {
      var rawInputNorm = normalizeDisplayLookup_(req.userId);
      var allUids = Object.keys(users);
      for (var ui = 0; ui < allUids.length; ui++) {
        var candUid = allUids[ui];
        var candRec = users[candUid];
        if (!candRec) continue;
        if (normalizeDisplayLookup_(candRec.displayName) === rawInputNorm && candRec.passHash === hashCredential_(candUid, password)) {
          userId = candUid;
          userRec = candRec;
          break;
        }
      }
    }
    if (!userRec || userRec.passHash !== hashCredential_(userId, password)) {
      return jsonOut({ ok: false, authError: true, error: '아이디 또는 비밀번호가 일치하지 않아요.' });
    }

    // 폰이 잠들어도 답변을 끝까지 받아 둔다
    if (action === 'chatRelayStart') return jsonOut(startChatRelay_(userId, req));
    if (action === 'chatRelayResult') return jsonOut(readChatRelay_(userId, req.jobId));

    var myTheme = normalizeTheme_(userRec.theme, 'kuromi');
    if (userRec.theme !== myTheme) {
      userRec.theme = myTheme;
      users[userId] = userRec;
      props.setProperty('USERS_V2', JSON.stringify(users));
    }

    var folders = ensureUserFolders_(props, userId);
    var userFolder = folders.userFolder;
    var sharedFolder = folders.sharedFolder;

    if (action === 'login' || action === 'ping') {
      return jsonOut({
        ok: true,
        version: '2.3.0',
        userId: userId,
        displayName: userRec.displayName || userId,
        theme: myTheme,
        accountCount: Object.keys(users).length,
        members: listPublicMembers_(users),
        colabBridge: loadColabBridge_(props),
        privateFolderUrl: 'https://drive.google.com/drive/folders/' + userFolder.getId(),
        sharedFolderUrl: 'https://drive.google.com/drive/folders/' + sharedFolder.getId()
      });
    }

    if (action === 'updateProfile') {
      var profLock = LockService.getScriptLock();
      profLock.waitLock(15000);
      try {
        var freshUsers = loadUsers_(props);
        var me = freshUsers[userId];
        if (!me) return jsonOut({ ok: false, authError: true, error: '계정을 찾을 수 없어요.' });
        if (req.displayName !== undefined) {
          var nextName = String(req.displayName || '').trim();
          if (nextName) me.displayName = nextName.slice(0, 24);
        }
        if (req.theme !== undefined) {
          var nextTheme = normalizeTheme_(req.theme, '');
          if (nextTheme) me.theme = nextTheme;
        }
        freshUsers[userId] = me;
        props.setProperty('USERS_V2', JSON.stringify(freshUsers));
        return jsonOut({
          ok: true,
          userId: userId,
          displayName: me.displayName || userId,
          theme: normalizeTheme_(me.theme, 'kuromi'),
          members: listPublicMembers_(freshUsers)
        });
      } finally {
        profLock.releaseLock();
      }
    }

    // 작품 상황 이미지 · 표지 드라이브 업로드 (JSON 용량 비대화 없이 구글 드라이브 파일로 호스팅!)
    if (action === 'uploadStoryMediaBatch') {
      var mStoryId = String(req.storyId || 'common').trim();
      var mFiles = Array.isArray(req.files) ? req.files : [];
      var uploaded = saveMediaBatchToDrive_(props, folders.rootFolder, mStoryId, mFiles, req.skipExistingCheck === true);
      return jsonOut({ ok: true, items: uploaded });
    }

    if (action === 'index') {
      var privItems = scanFolderIndex_(userFolder, false, userId, userRec);
      var sharedItems = scanFolderIndex_(sharedFolder, true, userId, userRec);
      return jsonOut({
        ok: true,
        version: '2.3.0',
        userId: userId,
        displayName: userRec.displayName || userId,
        theme: myTheme,
        members: listPublicMembers_(users),
        colabBridge: loadColabBridge_(props),
        privateFolderUrl: 'https://drive.google.com/drive/folders/' + userFolder.getId(),
        sharedFolderUrl: 'https://drive.google.com/drive/folders/' + sharedFolder.getId(),
        stories: mergeStoryMeta_(privItems.stories, sharedItems.stories),
        rooms: privItems.rooms,
        personas: privItems.personas,
        prefs: privItems.prefs,
        sharedSecrets: null,
        tombstones: loadTombstones_(props, userId)
      });
    }

    if (action === 'getBatch') {
      var ids = Array.isArray(req.fileIds) ? req.fileIds : [];
      var outItems = [];
      var totalChars = 0;
      var hasMore = false;
      var myFolderId = userFolder.getId();
      var shFolderId = sharedFolder.getId();

      for (var i = 0; i < ids.length; i++) {
        var fid = String(ids[i] || '').trim();
        if (!fid) continue;
        try {
          var f = DriveApp.getFileById(fid);
          if (f.isTrashed()) continue;
          var meta = parseFileMeta_(f);
          if (!isFileReadableByUser_(f, meta, userId, userRec, myFolderId, shFolderId)) continue;

          var txt = f.getBlob().getDataAsString('UTF-8');
          if (outItems.length > 0 && (totalChars + txt.length) > 7500000) {
            hasMore = true;
            break;
          }
          totalChars += txt.length;
          outItems.push({
            fileId: fid,
            kind: meta ? meta.k : '',
            id: meta ? meta.id : '',
            updatedAt: meta ? meta.u : f.getLastUpdated().getTime(),
            payload: JSON.parse(txt)
          });
        } catch (_) {}
      }
      return jsonOut({ ok: true, items: outItems, hasMore: hasMore });
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (action === 'putSharedSecrets') {
        return jsonOut({ ok: true, ignored: true });
      }

      if (action === 'put') {
        var kind = String(req.kind || '');
        if (['story', 'room', 'persona', 'prefs'].indexOf(kind) === -1) {
          return jsonOut({ ok: false, error: '허용되지 않은 데이터 종류예요: ' + kind });
        }
        var itemId = kind === 'prefs' ? 'main' : String(req.id || '').trim();
        if (!itemId) return jsonOut({ ok: false, error: '항목 ID가 비어 있어요.' });

        var updatedAt = Number(req.updatedAt) || Date.now();
        var payloadObj = req.payload || {};
        var visInfo = resolveStoryVisibility_(kind, req, payloadObj, users, userId);
        var isShared = (kind === 'story') && (visInfo.visibility !== 'private');
        var fileName = makeFileName_(kind, itemId);

        if (kind === 'story') {
          var existingSharedOwner = findSharedFileOwner_(sharedFolder, fileName);
          if (existingSharedOwner && existingSharedOwner !== userId) {
            return jsonOut({ ok: false, error: '다른 멤버가 제작해 공유한 원본 작품은 제작자 본인만 수정할 수 있어요.' });
          }
          payloadObj.ownerId = 'gd:' + userId;
          payloadObj.visibility = visInfo.visibility;
          payloadObj.allowedUsers = visInfo.allowedUsers;
          payloadObj.isShared = isShared;
        }

        var contentStr = JSON.stringify(payloadObj);
        var descObj = {
          k: kind,
          id: itemId,
          u: updatedAt,
          s: isShared,
          vis: visInfo.visibility,
          allow: visInfo.allowedUsers,
          by: userId
        };
        var descStr = JSON.stringify(descObj);

        var targetFolder = (kind === 'story' && isShared) ? sharedFolder : userFolder;
        var savedFileId = upsertFileInFolder_(targetFolder, fileName, contentStr, descStr);

        if (kind === 'story') {
          if (isShared) {
            try { trashFilesByName_(userFolder, fileName); } catch (_) {}
          } else {
            try { trashSharedStoryIfOwnedBy_(sharedFolder, fileName, userId); } catch (_) {}
          }
        }

        clearTombstone_(props, userId, kind, itemId);
        return jsonOut({ ok: true, fileId: savedFileId, updatedAt: updatedAt, visibility: visInfo.visibility, allowedUsers: visInfo.allowedUsers });
      }

      if (action === 'delete') {
        var dKind = String(req.kind || '');
        var dId = String(req.id || '').trim();
        if (!dKind || !dId) return jsonOut({ ok: false, error: '삭제할 ID가 없어요.' });
        var dName = makeFileName_(dKind, dId);
        trashFilesByName_(userFolder, dName);
        if (dKind === 'story') {
          try { trashSharedStoryIfOwnedBy_(sharedFolder, dName, userId); } catch (_) {}
        }
        recordTombstone_(props, userId, dKind, dId);
        return jsonOut({ ok: true });
      }
    } finally {
      lock.releaseLock();
    }

    return jsonOut({ ok: false, error: '알 수 없는 요청이에요: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function handleCreatorSeedAction_(props, req) {
  var sub = String(req.subAction || '');
  var users = loadUsers_(props);
  var ownerUid = normalizeUserId_(req.ownerUserId || 'dearest_darling') || 'dearest_darling';
  if (!users[ownerUid]) {
    var allK = Object.keys(users);
    if (allK.length > 0) ownerUid = allK[0];
  }

  if (sub === 'disableToken') {
    props.deleteProperty('CREATOR_SEED_TOKEN');
    return jsonOut({ ok: true, disabled: true });
  }

  var folders = ensureUserFolders_(props, ownerUid);

  if (sub === 'info') {
    return jsonOut({
      ok: true,
      ownerUserId: ownerUid,
      members: listPublicMembers_(users),
      rootFolderId: folders.rootFolder.getId(),
      sharedFolderId: folders.sharedFolder.getId()
    });
  }

  if (sub === 'listStoryMedia') {
    var sFolder = ensureStoryMediaFolder_(props, folders.rootFolder, String(req.storyId || 'common'));
    var map = {};
    var it = sFolder.getFiles();
    while (it.hasNext()) {
      var f = it.next();
      if (!f.isTrashed()) map[f.getName()] = f.getId();
    }
    return jsonOut({ ok: true, storyFolderId: sFolder.getId(), files: map });
  }

  if (sub === 'uploadMediaBatch') {
    var items = saveMediaBatchToDrive_(
      props,
      folders.rootFolder,
      String(req.storyId || 'common'),
      Array.isArray(req.files) ? req.files : [],
      req.skipExistingCheck === true
    );
    return jsonOut({ ok: true, items: items });
  }

  if (sub === 'upsertStory') {
    var seedLock = LockService.getScriptLock();
    seedLock.waitLock(20000);
    try {
      var storyId = String(req.id || '').trim();
      if (!storyId) return jsonOut({ ok: false, error: 'story id missing' });
      var updatedAt = Number(req.updatedAt) || Date.now();
      var payloadObj = req.payload || {};
      var visInfo = resolveStoryVisibility_('story', req, payloadObj, users, ownerUid);
      var isShared = visInfo.visibility !== 'private';
      var fileName = makeFileName_('story', storyId);

      payloadObj.id = storyId;
      payloadObj.ownerId = 'gd:' + ownerUid;
      payloadObj.authorName = (users[ownerUid] && users[ownerUid].displayName) ? users[ownerUid].displayName : '우지';
      payloadObj.visibility = visInfo.visibility;
      payloadObj.allowedUsers = visInfo.allowedUsers;
      payloadObj.isShared = isShared;
      payloadObj.updatedAt = updatedAt;

      var descStr = JSON.stringify({
        k: 'story',
        id: storyId,
        u: updatedAt,
        s: isShared,
        vis: visInfo.visibility,
        allow: visInfo.allowedUsers,
        by: ownerUid
      });
      var targetFolder = isShared ? folders.sharedFolder : folders.userFolder;
      var savedId = upsertFileInFolder_(targetFolder, fileName, JSON.stringify(payloadObj), descStr);
      if (isShared) {
        try { trashFilesByName_(folders.userFolder, fileName); } catch (_) {}
      } else {
        try { trashSharedStoryIfOwnedBy_(folders.sharedFolder, fileName, ownerUid); } catch (_) {}
      }
      clearTombstone_(props, ownerUid, 'story', storyId);
      return jsonOut({ ok: true, fileId: savedId, visibility: visInfo.visibility, allowedUsers: visInfo.allowedUsers });
    } finally {
      seedLock.releaseLock();
    }
  }

  return jsonOut({ ok: false, error: '알 수 없는 subAction: ' + sub });
}

function ensureMediaRootFolder_(props, rootFolder) {
  var mediaRoot = getOrCreateChildFolder_(rootFolder, props, 'SHARED_MEDIA_ROOT_ID', SHARED_MEDIA_FOLDER_NAME);
  if (props.getProperty('SHARED_MEDIA_ACL_SET') !== '1') {
    try {
      mediaRoot.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      props.setProperty('SHARED_MEDIA_ACL_SET', '1');
    } catch (_) {}
  }
  return mediaRoot;
}

function ensureStoryMediaFolder_(props, rootFolder, storyId) {
  var safeSid = String(storyId || 'common').replace(/[^a-zA-Z0-9_\-가-힣]/g, '_').slice(0, 48) || 'common';
  var mediaRoot = ensureMediaRootFolder_(props, rootFolder);
  return getOrCreateChildFolder_(mediaRoot, props, 'MEDIA_DIR_' + safeSid, 'media_' + safeSid);
}

function saveMediaBatchToDrive_(props, rootFolder, storyId, filesArr, skipExistingCheck) {
  var storyFolder = ensureStoryMediaFolder_(props, rootFolder, storyId);
  var out = [];
  for (var i = 0; i < filesArr.length; i++) {
    var item = filesArr[i];
    if (!item || !item.base64) continue;
    if (i > 0 && i % 6 === 0) {
      Utilities.sleep(60);
    }
    var fname = String(item.fileName || ('img_' + i + '.webp')).replace(/[\\/:*?"<>|]/g, '_');
    var mime = String(item.mimeType || 'image/webp');
    var bytes = Utilities.base64Decode(String(item.base64));
    var blob = Utilities.newBlob(bytes, mime, fname);

    if (!skipExistingCheck) {
      try { trashFilesByName_(storyFolder, fname); } catch (_) {}
    }
    var created = storyFolder.createFile(blob);
    var fid = created.getId();
    out.push({
      key: String(item.key || ''),
      fileName: fname,
      fileId: fid,
      url: 'https://lh3.googleusercontent.com/d/' + fid
    });
  }
  return out;
}

// ==================== 답변 대신 받아 두기 ====================
// API 키와 보낸 내용은 저장하지 않는다. 받은 답변만 캐시에 6시간 둔다.
var RELAY_TTL_SEC = 21600;
var RELAY_WAIT_SEC = 330; // 스크립트 한 번의 한도가 6분이라 그 전에 끝낸다
var RELAY_PART_CHARS = 30000; // 캐시 한 칸은 100KB까지

function relayKey_(userId, jobId) {
  var id = String(jobId || '');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(id)) throw new Error('잘못된 답변 번호예요.');
  return 'relay:' + userId + ':' + id;
}

function startChatRelay_(userId, req) {
  var cache = CacheService.getScriptCache();
  var key = relayKey_(userId, req.jobId);
  // 같은 번호가 두 번 와도 요청은 한 번만 보낸다
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (cache.get(key)) return readChatRelay_(userId, req.jobId);
    cache.put(key, JSON.stringify({ state: 'running', at: Date.now() }), RELAY_TTL_SEC);
  } finally {
    lock.releaseLock();
  }

  var status = 504;
  var text = '';
  try {
    var res = UrlFetchApp.fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'post',
      contentType: 'application/json',
      headers: {
        Authorization: 'Bearer ' + String(req.apiKey || ''),
        'HTTP-Referer': 'https://dear-my-mrs.github.io/dearest-chat/',
        'X-Title': 'Dearest Chat'
      },
      payload: String(req.body || ''),
      muteHttpExceptions: true,
      timeoutSeconds: RELAY_WAIT_SEC
    });
    status = res.getResponseCode();
    text = res.getContentText('UTF-8');
  } catch (err) {
    text = JSON.stringify({ error: { code: 504, message: '구글 스크립트가 답변을 받지 못했어요: ' + String(err && err.message ? err.message : err) } });
  }

  var parts = 0;
  for (var i = 0; i < text.length; parts++) {
    var end = Math.min(text.length, i + RELAY_PART_CHARS);
    var code = text.charCodeAt(end - 1);
    if (end < text.length && code >= 0xd800 && code <= 0xdbff) end--; // 이모지를 반으로 자르지 않는다
    cache.put(key + ':' + parts, text.slice(i, end), RELAY_TTL_SEC);
    i = end;
  }
  cache.put(key, JSON.stringify({ state: 'done', status: status, parts: parts }), RELAY_TTL_SEC);
  return { ok: true, state: 'done', status: status, text: text };
}

function readChatRelay_(userId, jobId) {
  var cache = CacheService.getScriptCache();
  var key = relayKey_(userId, jobId);
  var raw = cache.get(key);
  if (!raw) return { ok: true, state: 'none' };
  var job = JSON.parse(raw);
  if (job.state === 'running') {
    return { ok: true, state: Date.now() - job.at > 400000 ? 'none' : 'running' };
  }
  var text = '';
  for (var i = 0; i < job.parts; i++) {
    var part = cache.get(key + ':' + i);
    if (part === null) return { ok: true, state: 'none' };
    text += part;
  }
  return { ok: true, state: 'done', status: job.status, text: text };
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizeUserId_(raw) {
  var s = String(raw || '');
  if (typeof s.normalize === 'function') s = s.normalize('NFC');
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-가-힣ㄱ-ㅎㅏ-ㅣ]/g, '')
    .slice(0, 24);
}

function normalizeDisplayLookup_(raw) {
  var s = String(raw || '');
  if (typeof s.normalize === 'function') s = s.normalize('NFC');
  return s.trim().toLowerCase();
}

function normalizeTheme_(raw, fallback) {
  var t = String(raw || '').trim().toLowerCase();
  return ALLOWED_THEMES.indexOf(t) !== -1 ? t : (fallback || 'kuromi');
}

function listPublicMembers_(usersMap) {
  var ids = Object.keys(usersMap || {});
  var out = [];
  for (var i = 0; i < ids.length; i++) {
    var u = usersMap[ids[i]];
    if (!u) continue;
    out.push({
      userId: u.userId || ids[i],
      displayName: u.displayName || u.userId || ids[i],
      theme: normalizeTheme_(u.theme, 'kuromi'),
      createdAt: Number(u.createdAt || 0)
    });
  }
  out.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  return out;
}

// 오직 등록된 계정 아이디(userId)만 공개 허용 토큰으로 인정 (테마 기반 토큰 theme:* 영구 폐기!)
function normalizeAllowedTarget_(raw) {
  var s = String(raw || '').trim().toLowerCase();
  if (!s || s.indexOf('theme:') === 0) return '';
  return normalizeUserId_(s.replace(/^gd:/i, ''));
}

function resolveStoryVisibility_(kind, req, payloadObj, usersMap, ownerUid) {
  if (kind !== 'story') return { visibility: 'private', allowedUsers: [] };
  var rawVis = String(req.visibility || payloadObj.visibility || '').trim().toLowerCase();
  var rawAllow = Array.isArray(req.allowedUsers)
    ? req.allowedUsers
    : (Array.isArray(payloadObj.allowedUsers) ? payloadObj.allowedUsers : []);
  var cleanAllow = [];
  for (var i = 0; i < rawAllow.length; i++) {
    var token = normalizeAllowedTarget_(rawAllow[i]);
    if (token && token !== ownerUid && cleanAllow.indexOf(token) === -1) {
      cleanAllow.push(token);
    }
  }
  if (rawVis === 'private') {
    return { visibility: 'private', allowedUsers: [] };
  }
  if (rawVis === 'custom') {
    return cleanAllow.length > 0
      ? { visibility: 'custom', allowedUsers: cleanAllow }
      : { visibility: 'private', allowedUsers: [] };
  }
  // 레거시 'all' 요청이 오더라도 미래 신규 가입자에게 자동 노출되지 않도록 '현재 시점에 이미 가입된 계정'만 명시적 allowlist로 고정!
  var snapshotAllow = cleanAllow.slice();
  if (snapshotAllow.length === 0 && usersMap) {
    var uids = Object.keys(usersMap);
    for (var ui = 0; ui < uids.length; ui++) {
      var u = normalizeUserId_(uids[ui]);
      if (u && u !== ownerUid && snapshotAllow.indexOf(u) === -1) snapshotAllow.push(u);
    }
  }
  if (rawVis === 'all' || req.isShared === true || payloadObj.isShared === true) {
    return snapshotAllow.length > 0
      ? { visibility: 'custom', allowedUsers: snapshotAllow }
      : { visibility: 'private', allowedUsers: [] };
  }
  return { visibility: 'private', allowedUsers: [] };
}

function canUserAccessSharedStory_(meta, userId, userRec) {
  if (!meta || meta.k !== 'story') return false;
  var author = normalizeUserId_(String(meta.by || '').replace(/^gd:/i, ''));
  if (author && author === userId) return true;
  var vis = String(meta.vis || '').toLowerCase();
  if (vis === 'private') return false;
  if (vis === 'custom') {
    var allow = Array.isArray(meta.allow) ? meta.allow : [];
    for (var i = 0; i < allow.length; i++) {
      var target = normalizeAllowedTarget_(allow[i]);
      if (target && target === userId) return true;
    }
    return false;
  }
  // 과거 v2.0 레거시 파일('all')이라도 해당 파일 업로드 시각 이후에 새로 가입한 계정에는 기본 미노출!
  if (vis === 'all' || (!vis && meta.s !== false)) {
    var userCreated = Number(userRec && userRec.createdAt ? userRec.createdAt : 0);
    var fileUpdated = Number(meta.u || 0);
    if (userCreated && fileUpdated && userCreated > fileUpdated) return false;
    return true;
  }
  return false;
}

function hashCredential_(userId, password) {
  var str = 'dearest-v14:' + userId + ':' + String(password || '');
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, str, Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < digest.length; i++) {
    var b = (digest[i] + 256) % 256;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex;
}

function loadUsers_(props) {
  try {
    var raw = props.getProperty('USERS_V2');
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function loadColabBridge_(props) {
  try {
    var raw = props.getProperty(COLAB_BRIDGE_PROP);
    if (!raw) return null;
    var j = JSON.parse(raw);
    return (j && j.url) ? j : null;
  } catch (_) {
    return null;
  }
}

function getOrCreateChildFolder_(parentFolder, props, propKey, folderName) {
  var cached = props.getProperty(propKey);
  if (cached) {
    try {
      var f = DriveApp.getFolderById(cached);
      if (!f.isTrashed()) return f;
    } catch (_) {}
  }
  var it = parentFolder.getFoldersByName(folderName);
  while (it.hasNext()) {
    var cand = it.next();
    if (!cand.isTrashed()) {
      props.setProperty(propKey, cand.getId());
      return cand;
    }
  }
  var created = parentFolder.createFolder(folderName);
  props.setProperty(propKey, created.getId());
  return created;
}

function ensureUserFolders_(props, userId) {
  var rootFolder = getOrCreateChildFolder_(DriveApp.getRootFolder(), props, 'SERVER_ROOT_ID', ROOT_SERVER_FOLDER_NAME);
  var sharedFolder = getOrCreateChildFolder_(rootFolder, props, 'SHARED_STORIES_ID', SHARED_STORIES_FOLDER_NAME);
  var userFolder = getOrCreateChildFolder_(rootFolder, props, 'VAULT_ID_' + userId, '개인서재_' + userId);
  return { rootFolder: rootFolder, sharedFolder: sharedFolder, userFolder: userFolder };
}

function isFileReadableByUser_(file, meta, userId, userRec, userFolderId, sharedFolderId) {
  var parents = file.getParents();
  while (parents.hasNext()) {
    var p = parents.next();
    var pid = p.getId();
    if (pid === userFolderId) return true;
    if (pid === sharedFolderId) {
      if (!/^story__/.test(file.getName())) return false;
      return canUserAccessSharedStory_(meta, userId, userRec);
    }
  }
  return false;
}

function makeFileName_(kind, id) {
  var safe = String(id).replace(/[^a-zA-Z0-9_\-\.가-힣]/g, '_');
  return kind + '__' + safe + '.json';
}

function parseFileMeta_(file) {
  try {
    var desc = file.getDescription();
    if (desc && desc.charAt(0) === '{') {
      var j = JSON.parse(desc);
      if (j && j.k && j.id) return j;
    }
  } catch (_) {}
  var name = file.getName();
  var m = name.match(/^(story|room|persona|prefs)__(.+)\.json$/);
  if (!m) return null;
  return {
    k: m[1],
    id: m[2],
    u: file.getLastUpdated().getTime(),
    s: false,
    vis: 'private',
    allow: []
  };
}

function scanFolderIndex_(folder, isSharedFolder, userId, userRec) {
  var res = { stories: [], rooms: [], personas: [], prefs: null };
  var files = folder.getFiles();
  while (files.hasNext()) {
    var f = files.next();
    if (f.isTrashed()) continue;
    var meta = parseFileMeta_(f);
    if (!meta) continue;
    if (isSharedFolder) {
      if (meta.k !== 'story') continue;
      if (!canUserAccessSharedStory_(meta, userId, userRec)) continue;
    }

    var entry = {
      id: meta.id,
      updatedAt: Number(meta.u) || f.getLastUpdated().getTime(),
      fileId: f.getId(),
      isShared: isSharedFolder ? true : Boolean(meta.s),
      visibility: meta.vis || (isSharedFolder ? 'custom' : 'private'),
      allowedUsers: Array.isArray(meta.allow) ? meta.allow : [],
      authorId: meta.by || ''
    };

    if (meta.k === 'story') res.stories.push(entry);
    else if (meta.k === 'room') res.rooms.push(entry);
    else if (meta.k === 'persona') res.personas.push(entry);
    else if (meta.k === 'prefs') {
      if (!res.prefs || entry.updatedAt > res.prefs.updatedAt) res.prefs = entry;
    }
  }
  return res;
}

function mergeStoryMeta_(privStories, sharedStories) {
  var map = {};
  for (var i = 0; i < privStories.length; i++) map[privStories[i].id] = privStories[i];
  for (var j = 0; j < sharedStories.length; j++) {
    var s = sharedStories[j];
    if (!map[s.id] || s.updatedAt >= map[s.id].updatedAt) map[s.id] = s;
  }
  var out = [];
  for (var k in map) out.push(map[k]);
  return out;
}

function upsertFileInFolder_(folder, fileName, contentStr, descStr) {
  var it = folder.getFilesByName(fileName);
  var primary = null;
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed()) continue;
    if (!primary) primary = f;
    else { try { f.setTrashed(true); } catch (_) {} }
  }
  if (primary) {
    primary.setContent(contentStr);
    primary.setDescription(descStr);
    return primary.getId();
  }
  var created = folder.createFile(fileName, contentStr, MimeType.PLAIN_TEXT);
  created.setDescription(descStr);
  return created.getId();
}

function findSharedFileOwner_(sharedFolder, fileName) {
  var it = sharedFolder.getFilesByName(fileName);
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed()) continue;
    var meta = parseFileMeta_(f);
    if (meta && meta.by) return normalizeUserId_(meta.by);
  }
  return '';
}

function trashSharedStoryIfOwnedBy_(sharedFolder, fileName, userId) {
  var it = sharedFolder.getFilesByName(fileName);
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed()) continue;
    var meta = parseFileMeta_(f);
    var owner = meta && meta.by ? normalizeUserId_(meta.by) : '';
    if (!owner || owner === userId) {
      f.setTrashed(true);
    }
  }
}

function trashFilesByName_(folder, fileName) {
  var it = folder.getFilesByName(fileName);
  while (it.hasNext()) {
    var f = it.next();
    if (!f.isTrashed()) f.setTrashed(true);
  }
}

function loadTombstones_(props, userId) {
  try {
    var raw = props.getProperty('TOMB_' + userId);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function saveTombstones_(props, userId, map) {
  var keys = Object.keys(map || {});
  if (keys.length > 100) {
    keys.sort(function (a, b) { return (map[b] || 0) - (map[a] || 0); });
    var trimmed = {};
    for (var i = 0; i < 100; i++) trimmed[keys[i]] = map[keys[i]];
    map = trimmed;
  }
  props.setProperty('TOMB_' + userId, JSON.stringify(map));
}

function recordTombstone_(props, userId, kind, id) {
  var map = loadTombstones_(props, userId);
  map[kind + ':' + id] = Date.now();
  saveTombstones_(props, userId, map);
}

function clearTombstone_(props, userId, kind, id) {
  var map = loadTombstones_(props, userId);
  var key = kind + ':' + id;
  if (map[key]) {
    delete map[key];
    saveTombstones_(props, userId, map);
  }
}
