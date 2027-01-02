// 정적 파일 서버 + 모의 OpenRouter. 실제 API와 통신하지 않으므로 과금이 없다.
// 연결 끊김은 소켓을 실제로 닫아 만들기 때문에 브라우저가 진짜 네트워크 오류를 낸다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const logs = new Map(); // 시험별 요청 기록

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}

async function mockChat(req, res, url) {
  const body = JSON.parse((await readBody(req)) || '{}');
  const id = url.searchParams.get('t') || 'default';
  const mode = url.searchParams.get('mode') || 'ok';
  const list = logs.get(id) || [];
  list.push({ mode, body });
  logs.set(id, list);

  const json = (status, data) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  if (mode === 'refuse') return req.socket.destroy();
  if (mode === 'http500') return json(500, { error: { message: 'mock upstream failure' } });
  if (mode === 'http503') return json(503, { error: { message: 'no flex capacity' } });
  if (mode === 'http402') return json(402, { error: { message: 'Insufficient credits' } });

  const reply = url.searchParams.get('reply') || '그가 창가에 섰다.\n\n"비가 오네."\n\n빗소리가 방 안을 채웠다.';
  const usage = { prompt_tokens: 1000, completion_tokens: 50, cost: 0.001, prompt_tokens_details: { cached_tokens: 400 } };
  if (body.stream === false) return json(200, { choices: [{ message: { content: reply }, finish_reason: 'stop' }], usage });

  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
  const delay = Number(url.searchParams.get('delay')) || 5;
  const send = (o) => res.write(`data: ${JSON.stringify(o)}\n\n`);
  res.write(': OPENROUTER PROCESSING\n\n');
  const pieces = mode === 'fast' ? [reply] : reply.match(/[\s\S]{1,6}/g) || [];
  for (let i = 0; i < pieces.length; i++) {
    if (mode === 'cut' && i >= Math.ceil(pieces.length / 2)) return req.socket.destroy();
    if (mode === 'sse-error' && i >= Math.ceil(pieces.length / 2)) {
      send({ error: { code: 502, message: 'Provider disconnected' }, choices: [{ delta: { content: '' }, finish_reason: 'error' }] });
      return res.end();
    }
    send({ choices: [{ delta: { content: pieces[i] } }] });
    await sleep(delay);
  }
  send({ provider: 'Google AI Studio', choices: [{ delta: {}, finish_reason: 'stop' }], usage });
  res.end('data: [DONE]\n\n');
}

// 구글 스크립트처럼, 앱과 연결이 끊겨도 맡은 일을 끝까지 한다
async function mockScript(req, res, url) {
  const contents = await readBody(req);
  const run = spawn(process.execPath, [path.join(ROOT, 'tests', 'script-runner.mjs')], { cwd: ROOT });
  const out = [];
  run.stdout.on('data', (c) => out.push(c));
  run.stderr.on('data', (c) => console.error(String(c)));
  run.stdin.end(JSON.stringify({ t: url.searchParams.get('t') || 'default', chatUrl: `http://127.0.0.1:${PORT}/__mock/chat?${url.searchParams}`, contents }));
  await new Promise((r) => run.on('close', r));
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(Buffer.concat(out));
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
    if (url.pathname === '/__mock/chat') return await mockChat(req, res, url);
    if (url.pathname === '/__mock/script') return await mockScript(req, res, url);
    if (url.pathname === '/__mock/log') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(logs.get(url.searchParams.get('t') || 'default') || []));
    }
    let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    if (!res.headersSent) res.writeHead(500);
    res.end(String(e));
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://127.0.0.1:${PORT}/`));

