import type { CardType } from './types.ts';

/** AI 사진 판독 설정 (기기별 localStorage에만 저장, 저장 파일 내보내기/동기화에는 포함하지 않음) */
export interface AiSettings {
  apiKey: string;
  baseUrl: string;
  model: string;
}

const KEY = 'mochi-ai-settings';

export const DEFAULT_AI: AiSettings = {
  apiKey: '',
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-flash',
};

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_AI };
    const saved = JSON.parse(raw) as Partial<AiSettings>;
    return {
      apiKey: saved.apiKey ?? '',
      baseUrl: saved.baseUrl?.trim() || DEFAULT_AI.baseUrl,
      model: saved.model?.trim() || DEFAULT_AI.model,
    };
  } catch {
    return { ...DEFAULT_AI };
  }
}

export function saveAiSettings(settings: AiSettings): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        apiKey: settings.apiKey.trim(),
        baseUrl: settings.baseUrl.trim() || DEFAULT_AI.baseUrl,
        model: settings.model.trim() || DEFAULT_AI.model,
      }),
    );
  } catch (err) {
    console.warn('[모찌] AI 설정 저장 실패', err);
  }
}

export function clearAiSettings(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
}

export function hasAiKey(): boolean {
  return loadAiSettings().apiKey.length > 0;
}

export interface AiCard {
  type: CardType;
  prompt: string;
  answer: string;
}

const SYSTEM_PROMPT = `너는 초등학생 영어·국어·수학 학습지를 정리하는 도우미다.
사진 한 장에서 "외워야 할 학습 항목"만 골라 JSON 배열로만 답한다.

규칙:
- 사진이 돌아가 있거나 비스듬해도 내용을 스스로 판단해 바로 세워 읽는다.
- 영어 단어/표현과 그 한국어 뜻은 {"type":"word","prompt":"영어","answer":"한국어 뜻"} 로 만든다.
- 예문에서 빈칸 학습이 자연스러우면 {"type":"sentence","prompt":"전체 문장","answer":"빈칸에 들어갈 말"} 로 만든다. answer는 prompt 안에 그대로 포함되어야 한다.
- 계산 문제는 {"type":"math","prompt":"3 + 5 = ?","answer":"8"} 형식으로, 정답은 계산한 숫자로 쓴다.
- 제목, 번호, 페이지 번호, 설명문, 손글씨 낙서, 이미 알고 있는 예시 문장의 잉여 부분은 넣지 않는다.
- 같은 단어가 여러 번 나오면 한 번만 넣는다.
- 철자는 사진에 보이는 그대로 쓰되, 명백한 인쇄 오류는 바로잡는다.
- 최대 60개. 설명, 인사말, 코드블록 표시 없이 JSON 배열만 출력한다.

출력 예:
[{"type":"word","prompt":"neighbor","answer":"이웃 사람"},{"type":"sentence","prompt":"She is a good neighbor.","answer":"neighbor"},{"type":"math","prompt":"7 + 8 = ?","answer":"15"}]`;

export interface AiReadResult {
  cards: AiCard[];
  raw: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

function describeError(status: number, body: string): string {
  const detail = body.slice(0, 300);
  if (status === 401 || status === 403) return 'API 키가 올바르지 않거나 권한이 없어요. 설정에서 키를 확인해 주세요.';
  if (status === 402) return 'DeepSeek 잔액/결제 문제로 요청이 거절됐어요. 콘솔에서 잔액을 확인해 주세요.';
  if (status === 429) return '요청이 너무 잦아요. 1분 정도 뒤에 다시 시도해 주세요.';
  if (status === 400) return `요청 형식이 거절됐어요. 모델이 이미지를 지원하는지 확인해 주세요. (${detail})`;
  if (status >= 500) return 'AI 서버가 잠시 불안정해요. 잠시 뒤 다시 시도해 주세요.';
  return `AI 요청이 실패했어요 (${status}). ${detail}`;
}

function extractCards(content: string): AiCard[] {
  let text = content.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start >= 0 && end > start) text = text.slice(start, end + 1);
  const parsed = JSON.parse(text) as unknown;
  if (!Array.isArray(parsed)) throw new Error('배열이 아니에요');
  const cards: AiCard[] = [];
  const seen = new Set<string>();
  for (const item of parsed.slice(0, 80)) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const type = row.type === 'sentence' || row.type === 'math' ? (row.type as CardType) : 'word';
    const prompt = typeof row.prompt === 'string' ? row.prompt.trim() : '';
    const answer = typeof row.answer === 'string' ? row.answer.trim() : String(row.answer ?? '').trim();
    if (!prompt || !answer) continue;
    if (type === 'sentence' && !prompt.includes(answer)) continue;
    const key = `${type}:${prompt.toLowerCase()}:${answer.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cards.push({ type, prompt, answer });
    if (cards.length >= 60) break;
  }
  return cards;
}

/** 사진(dataURL)을 AI에 보내 학습 카드로 정리합니다. */
export async function readWorksheetWithAi(
  imageDataUrl: string,
  onStatus?: (message: string) => void,
): Promise<AiReadResult> {
  const settings = loadAiSettings();
  if (!settings.apiKey) throw new Error('설정에서 DeepSeek API 키를 먼저 입력해 주세요.');
  onStatus?.('AI에게 사진을 보내는 중');
  let response: Response;
  try {
    response = await fetch(`${settings.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model,
        temperature: 0.2,
        max_tokens: 3000,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: [
              { type: 'text', text: '이 사진에서 학습 카드를 뽑아줘. JSON 배열만.' },
              { type: 'image_url', image_url: { url: imageDataUrl } },
            ],
          },
        ],
      }),
    });
  } catch (err) {
    console.warn('[모찌 AI] 네트워크 오류', err);
    throw new Error('AI 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(describeError(response.status, body));
  }

  onStatus?.('AI가 정리한 카드를 확인하는 중');
  const payload = (await response.json()) as {
    choices?: { message?: { content?: unknown } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const content = payload.choices?.[0]?.message?.content;
  const raw = typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.map((part) => (typeof part === 'object' && part && 'text' in part ? String((part as { text?: string }).text ?? '') : '')).join('\n')
      : '';
  if (!raw.trim()) throw new Error('AI가 빈 답을 보냈어요. 사진을 다시 찍어 주세요.');
  let cards: AiCard[];
  try {
    cards = extractCards(raw);
  } catch (err) {
    console.warn('[모찌 AI] JSON 해석 실패', err, raw.slice(0, 400));
    throw new Error('AI 답을 카드로 바꾸지 못했어요. 한 번 더 시도하거나 기기 OCR을 사용해 주세요.');
  }
  if (cards.length === 0) throw new Error('사진에서 학습할 단어를 찾지 못했어요. 단어장 부분만 크게 찍어 주세요.');
  return { cards, raw, usage: payload.usage };
}

/** API 키/모델 연결 확인 (아주 짧은 텍스트 요청) */
export async function testAiConnection(settings: AiSettings): Promise<{ ok: boolean; message: string }> {
  if (!settings.apiKey.trim()) return { ok: false, message: 'API 키를 입력해 주세요.' };
  try {
    const response = await fetch(`${settings.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim() || DEFAULT_AI.model,
        max_tokens: 8,
        temperature: 0,
        messages: [{ role: 'user', content: 'ok' }],
      }),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      return { ok: false, message: describeError(response.status, body) };
    }
    return { ok: true, message: '연결 성공! 이제 사진을 판독할 수 있어요.' };
  } catch (err) {
    console.warn('[모찌 AI] 연결 확인 실패', err);
    return { ok: false, message: 'AI 서버에 연결하지 못했어요. 주소와 인터넷 연결을 확인해 주세요.' };
  }
}
