import { createWorker, type Worker } from 'tesseract.js';

export interface OcrProgress {
  status: string;
  progress: number;
  phase: 'engine' | 'language' | 'recognize' | 'done';
}

let workerPromise: Promise<Worker> | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let progressSink: ((p: OcrProgress) => void) | null = null;

function assetUrl(path: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const rel = base.startsWith('.') ? base.slice(1) : base;
  return new URL(`${rel}/${path}`.replace(/^\/+/, '/'), document.baseURI).href;
}

function labelFor(status: string): { text: string; phase: OcrProgress['phase'] } {
  if (status.includes('loading tesseract core')) return { text: '인식 엔진을 준비하는 중', phase: 'engine' };
  if (status.includes('initializing tesseract')) return { text: '인식 엔진을 켜는 중', phase: 'engine' };
  if (status.includes('initialized tesseract')) return { text: '인식 엔진 준비 완료', phase: 'engine' };
  if (status.includes('loading language')) return { text: '한글·영어 사전을 불러오는 중', phase: 'language' };
  if (status.includes('recognizing')) return { text: '사진에서 글자를 읽는 중', phase: 'recognize' };
  return { text: '준비 중', phase: 'engine' };
}

function mapProgress(status: string, raw: number): OcrProgress {
  const { text, phase } = labelFor(status);
  let progress = raw;
  if (phase === 'engine') progress = raw * 0.15;
  else if (phase === 'language') progress = 0.15 + raw * 0.4;
  else if (phase === 'recognize') progress = 0.55 + raw * 0.45;
  return { status: text, progress: Math.max(0, Math.min(1, progress)), phase };
}

async function getWorker(): Promise<Worker> {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (!workerPromise) {
    workerPromise = createWorker(['kor', 'eng'], 1, {
      workerPath: assetUrl('tesseract/worker.min.js'),
      corePath: assetUrl('tesseract'),
      langPath: assetUrl('ocr-lang/best'),
      gzip: true,
      cacheMethod: 'write',
      logger: (m: { status: string; progress: number }) => {
        if (progressSink) progressSink(mapProgress(m.status, m.progress ?? 0));
      },
      errorHandler: (e: unknown) => console.warn('[모찌 OCR]', e),
    }).then(async (w) => {
      await w.setParameters({
        preserve_interword_spaces: '1',
        tessedit_pageseg_mode: '6',
      } as never);
      return w;
    });
  }
  return workerPromise;
}

function scheduleShutdown() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    idleTimer = null;
    const p = workerPromise;
    workerPromise = null;
    if (!p) return;
    try {
      const w = await p;
      await w.terminate();
    } catch {
      /* 무시 */
    }
  }, 90_000);
}

export async function shutdownOcr(): Promise<void> {
  const p = workerPromise;
  workerPromise = null;
  if (!p) return;
  try {
    const w = await p;
    await w.terminate();
  } catch {
    /* 무시 */
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('사진을 열지 못했어요'));
    img.src = src;
  });
}

/** OCR 전처리: 축소 + 흑백 + 대비 강조 */
export async function preprocessImage(src: string, maxSide = 1500, rotate = 0): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const dw = Math.max(1, Math.round(img.naturalWidth * scale));
  const dh = Math.max(1, Math.round(img.naturalHeight * scale));
  const turned = rotate === 90 || rotate === 270;
  const canvas = document.createElement('canvas');
  canvas.width = turned ? dh : dw;
  canvas.height = turned ? dw : dh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(((rotate % 360) * Math.PI) / 180);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
  const w = canvas.width;
  const h = canvas.height;

  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const histogram = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) {
    const luma = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) | 0;
    histogram[luma] += 1;
  }
  const total = w * h;
  let low = 0;
  let high = 255;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += histogram[v];
    if (acc > total * 0.04) {
      low = v;
      break;
    }
  }
  acc = 0;
  for (let v = 255; v >= 0; v--) {
    acc += histogram[v];
    if (acc > total * 0.04) {
      high = v;
      break;
    }
  }
  const span = Math.max(1, high - low);
  for (let i = 0; i < px.length; i += 4) {
    const luma = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
    const stretched = ((luma - low) / span) * 255;
    const v = Math.max(0, Math.min(255, stretched));
    px[i] = v;
    px[i + 1] = v;
    px[i + 2] = v;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

export interface OcrResult {
  text: string;
  confidence: number;
}

export async function recognizeImage(
  src: string,
  onProgress?: (p: OcrProgress) => void,
  rotate = 0,
): Promise<OcrResult> {
  progressSink = onProgress ?? null;
  try {
    const canvas = await preprocessImage(src, 1500, rotate);
    onProgress?.(mapProgress('initializing tesseract', 0.6));
    const worker = await getWorker();
    const { data } = await worker.recognize(canvas);
    onProgress?.({ status: '글자를 다 읽었어요', progress: 1, phase: 'done' });
    scheduleShutdown();
    return { text: data.text ?? '', confidence: data.confidence ?? 0 };
  } catch (err) {
    console.warn('[모찌 OCR] 실패', err);
    // 실패한 워커는 버리고 다음에 새로 만듭니다.
    const p = workerPromise;
    workerPromise = null;
    if (p) p.then((w) => w.terminate()).catch(() => undefined);
    throw new Error(
      '글자를 읽지 못했어요. 밝은 곳에서 글자가 크게 보이도록 다시 찍어보거나, 직접 입력해 주세요.',
    );
  } finally {
    progressSink = null;
  }
}

export async function imageFileToDataUrl(file: Blob, maxSide = 480, quality = 0.6): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
