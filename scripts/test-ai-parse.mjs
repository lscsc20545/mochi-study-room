// AI 판독 응답 파싱/검증과 오류 처리만 따로 점검합니다(네트워크 없이 fetch를 흉내냄).
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
store.set('mochi-ai-settings', JSON.stringify({ apiKey: 'sk-test', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' }));

const { readWorksheetWithAi } = await import('../src/game/ai.ts');

const okBody = {
  choices: [
    {
      message: {
        content: [
          '```json',
          JSON.stringify(
            [
              { type: 'word', prompt: 'neighbor', answer: '이웃 사람' },
              { type: 'word', prompt: 'barbershop', answer: '이발소' },
              { type: 'word', prompt: 'haircut', answer: '이발, 머리 깎기' },
              { type: 'word', prompt: 'get a haircut', answer: '이발하다' },
              { type: 'sentence', prompt: 'She is a good neighbor.', answer: 'neighbor' },
              { type: 'sentence', prompt: '빈칸이 없는 문장', answer: '없음' },
              { type: 'math', prompt: '7 + 8 = ?', answer: '15' },
              { type: 'word', prompt: 'neighbor', answer: '이웃 사람' },
              { type: 'word', prompt: '', answer: '빈 값' },
            ],
            null,
            2,
          ),
          '```',
        ].join('\n'),
      },
    },
  ],
  usage: { prompt_tokens: 1200, completion_tokens: 210 },
};

let mode = 'ok';
globalThis.fetch = async () => {
  if (mode === 'ok') return new Response(JSON.stringify(okBody), { status: 200 });
  if (mode === 'unauthorized') return new Response('{"error":"bad key"}', { status: 401 });
  if (mode === 'garbage') {
    return new Response(JSON.stringify({ choices: [{ message: { content: '죄송해요, 못 읽었어요.' } }] }), { status: 200 });
  }
  if (mode === 'offline') throw new TypeError('failed to fetch');
  return new Response('{}', { status: 500 });
};

const result = await readWorksheetWithAi('data:image/jpeg;base64,AAAA', (s) => console.log('status:', s));
console.log('\n=== 파싱 결과 ===');
console.log(result.cards);
console.log('usage:', result.usage);

const expect = 5; // 중복 1, 빈 값 1, 빈칸 없는 문장 1 제거 → 5개 (단어 4 + 문장 1... math 포함 6)
console.log(`cards=${result.cards.length}`);

for (const [m, label] of [
  ['unauthorized', 'API 키 오류'],
  ['garbage', '카드 없음/비JSON'],
  ['offline', '네트워크 오류'],
  ['server', '서버 오류'],
]) {
  mode = m;
  try {
    await readWorksheetWithAi('data:image/jpeg;base64,AAAA');
    console.log(`FAIL ${label}: 오류가 나지 않았어요`);
  } catch (err) {
    console.log(`OK   ${label}: ${err.message}`);
  }
}
void expect;
