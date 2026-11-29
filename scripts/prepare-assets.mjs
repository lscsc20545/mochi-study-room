// OCR/폰트 같은 정적 자산을 node_modules에서 public/으로 복사합니다.
// (저장소에 이미 포함되어 있으므로, tesseract.js 버전을 올렸을 때만 다시 실행하면 됩니다.)
import { copyFile, mkdir } from 'node:fs/promises';

const copies = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'public/tesseract/worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'public/tesseract/tesseract-core-simd-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'public/tesseract/tesseract-core-lstm.wasm.js'],
];

await mkdir('public/tesseract', { recursive: true });
for (const [from, to] of copies) {
  await copyFile(from, to);
  console.log(`복사: ${from} → ${to}`);
}

console.log(`
사전 파일은 용량이 커서 저장소에 직접 포함되어 있습니다.
  public/ocr-lang/best/kor.traineddata.gz
  public/ocr-lang/best/eng.traineddata.gz
다시 받으려면:
  https://tessdata.projectnaptha.com/4.0.0/kor.traineddata.gz
  https://tessdata.projectnaptha.com/4.0.0/eng.traineddata.gz
`);
