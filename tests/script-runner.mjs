// 실제 cloud/google-drive-bridge.gs를 그대로 실행한다. 구글 서비스만 가짜이고, 요청은 모의 서버로 보낸다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const { t, chatUrl, contents } = JSON.parse(fs.readFileSync(0, 'utf8'));
const dir = path.join(os.tmpdir(), 'dearest-script-cache', t.replace(/[^\w-]/g, ''));
fs.mkdirSync(dir, { recursive: true });
const file = (k) => path.join(dir, createHash('sha1').update(k).digest('hex'));
const sha = (s) => [...createHash('sha256').update(s, 'utf8').digest()].map((b) => (b > 127 ? b - 256 : b));
let users = '{}';

const ctx = {
  CacheService: {
    getScriptCache: () => ({
      get: (k) => (fs.existsSync(file(k)) ? fs.readFileSync(file(k), 'utf8') : null),
      put: (k, v) => {
        if (Buffer.byteLength(v) > 100 * 1024) throw new Error('Argument too large: value');
        fs.writeFileSync(`${file(k)}.tmp`, v);
        fs.renameSync(`${file(k)}.tmp`, file(k));
      },
    }),
  },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: { DigestAlgorithm: {}, Charset: {}, computeDigest: (_a, s) => sha(s) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => ({ USERS_V2: users, CHAT_RELAY_OK: '1' })[k] ?? null, setProperty() {} }) },
  ContentService: { MimeType: {}, createTextOutput: (s) => ({ setMimeType: () => s }) },
  UrlFetchApp: {
    fetch: (_url, o) => {
      const args = ['-s', '-X', 'POST', '-H', 'content-type: application/json', '--data-binary', '@-', '-w', '\n%{http_code}', chatUrl];
      const out = execFileSync('curl', args, { input: o.payload, encoding: 'utf8', maxBuffer: 5e7 });
      const cut = out.lastIndexOf('\n');
      return { getResponseCode: () => Number(out.slice(cut + 1)), getContentText: () => out.slice(0, cut) };
    },
  },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.resolve('cloud/google-drive-bridge.gs'), 'utf8'), ctx);
users = JSON.stringify({ tester: { displayName: 'tester', theme: 'kuromi', passHash: ctx.hashCredential_('tester', 'test-pass') } });
process.stdout.write(ctx.doPost({ postData: { contents } }));
