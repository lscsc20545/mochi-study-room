// OCR 품질 비교: fast(4.0.0_fast) vs best(4.0.0) traineddata, 언어 조합별 결과를 출력합니다.
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const LINES = [
  'apple    사과',
  'banana    바나나',
  'pencil    연필',
  'rabbit    토끼',
  'window    창문',
  'flower    꽃',
  'happy    행복한',
  '오늘은 날씨가 아주 맑았다.',
  '동생과 함께 공원에 갔어요.',
  '7 + 8 = ?',
  '45 - 12 = ?',
];

const W = 760;
const HEAD = 120;
const RH = 58;

function buildSvg() {
  const H = HEAD + LINES.length * RH;
  const rows = LINES.map((line, i) => {
    const y = HEAD - 18 + i * RH;
    return `<text x="52" y="${y}" font-family="Malgun Gothic" font-size="30" fill="#241f2b">${line}</text>
      <line x1="48" y1="${HEAD - 4 + i * RH}" x2="${W - 48}" y2="${HEAD - 4 + i * RH}" stroke="#d6ceb6" stroke-width="1"/>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#f7f4ea"/>
    <text x="48" y="70" font-family="Malgun Gothic" font-size="34" font-weight="bold" fill="#22202b">4월 둘째 주 단어장</text>
    <line x1="48" y1="88" x2="${W - 48}" y2="88" stroke="#8b8471" stroke-width="3"/>
    ${rows}
  </svg>`;
}

const targets = [
  { name: 'best', langPath: 'public/ocr-lang/best' },
  { name: 'fast', langPath: 'public/ocr-lang/fast' },
].filter((t) => existsSync(t.langPath));

const langSets = [['kor', 'eng'], ['eng', 'kor']];

await mkdir('tmp/ocr', { recursive: true });
await sharp(Buffer.from(buildSvg())).resize({ width: W }).jpeg({ quality: 88 }).toFile('tmp/ocr/wordlist.jpg');
if (targets.length === 0) {
  console.error('비교할 사전 폴더가 없습니다. public/ocr-lang/best 또는 /fast 를 준비하세요.');
  process.exit(1);
}

const image = await readFile('tmp/ocr/wordlist.jpg');

for (const target of targets) {
  for (const langs of langSets) {
    const label = `${target.name} ${langs.join('+')}`;
    const worker = await createWorker(langs, 1, {
      langPath: target.langPath,
      gzip: true,
      cacheMethod: 'none',
      logger: () => undefined,
    });
    await worker.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6' });
    const started = Date.now();
    const { data } = await worker.recognize(image);
    const elapsed = Date.now() - started;
    await worker.terminate();
    console.log(`\n===== ${label} (${elapsed}ms, conf ${data.confidence?.toFixed(1)}) =====`);
    console.log(data.text.trim());
    await writeFile(`tmp/ocr/${target.name}-${langs.join('_')}.txt`, data.text);
  }
}
