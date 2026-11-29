// 배포 산출물(dist/)을 하위 경로(GitHub Pages의 /repo/ 처럼)에서 서빙해 보고
// 상대 경로가 제대로 동작하는지 확인합니다. 확인 후 스스로 종료합니다.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PREFIX = '/mochi-study-room/';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.gz': 'application/gzip',
  '.wasm': 'application/wasm',
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (!url.pathname.startsWith(PREFIX)) {
    res.writeHead(404).end('outside prefix');
    return;
  }
  let file = join(ROOT, url.pathname.slice(PREFIX.length));
  try {
    const info = await stat(file);
    if (info.isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}${PREFIX}`;

const checks = [];
async function check(label, path, expectType) {
  const response = await fetch(new URL(path, base));
  const text = expectType === 'html' || expectType === 'json' ? await response.text() : '';
  checks.push({ label, path, status: response.status, ok: response.ok, text });
}

const html = await (await fetch(base)).text();
const asset = html.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1];
const css = html.match(/href="\.\/(assets\/[^"]+\.css)"/)?.[1];
const manifest = html.match(/href="\.\/(manifest\.webmanifest)"/)?.[1];

await check('index.html', '', 'html');
if (asset) await check('main js', asset);
if (css) await check('main css', css);
if (manifest) await check('pwa manifest', manifest, 'json');
await check('service worker', 'sw.js');
await check('pwa icon', 'icons/icon-192.png');
await check('ocr worker', 'tesseract/worker.min.js');
await check('ocr core', 'tesseract/tesseract-core-lstm.wasm.js');
await check('ocr lang', 'ocr-lang/best/kor.traineddata.gz');
await check('sdk manifest', 'manifest.json', 'json');

server.close();
let failed = 0;
for (const c of checks) {
  if (!c.ok) failed += 1;
  console.log(`${c.ok ? 'OK ' : 'FAIL'} ${c.status}  ${c.path || '(index)'}  ${c.label}`);
}
console.log(`\n${checks.length - failed}/${checks.length} ok — 하위 경로 ${PREFIX} 에서 배포 가능${failed ? ' (실패 있음)' : ''}`);
process.exit(failed ? 1 : 0);
