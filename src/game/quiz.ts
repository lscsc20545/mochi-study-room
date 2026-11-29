import { FALLBACK_PAIRS, FALLBACK_WORDS } from './data';
import type { Card, Deck } from './types';

export type QuestionKind = 'choice' | 'spell' | 'blank' | 'number';

export interface Question {
  cardId: string;
  type: Card['type'];
  kind: QuestionKind;
  instruction: string;
  /** 화면에 크게 보여줄 문제 */
  prompt: string;
  sub?: string;
  options: string[];
  answer: string;
  tiles?: string[];
  /** 문장 빈칸 표시용 조각 */
  parts?: { before: string; blank: string; after: string };
  word?: string;
}

export function shuffle<T>(list: T[]): T[] {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function unique(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of list) {
    const key = v.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(v.trim());
  }
  return out;
}

function pickDistractors(pool: string[], correct: string, n: number): string[] {
  const others = unique(pool).filter((v) => v.toLowerCase() !== correct.toLowerCase());
  return shuffle(others).slice(0, n);
}

const HANGUL = /[가-힣]/;

export function allCards(decks: Deck[]): { deck: Deck; card: Card }[] {
  return decks.flatMap((deck) => deck.cards.map((card) => ({ deck, card })));
}

function validCard(card: Card): boolean {
  if (!card.prompt.trim() || !card.answer.trim()) return false;
  if (card.type === 'math') return true;
  return card.type === 'word' || card.type === 'sentence';
}

/** 아직 약한 카드를 먼저 뽑습니다. */
export function pickCards(decks: Deck[], count: number, deckIds?: string[], mode: QuizMode = 'normal'): Card[] {
  const pool = decks
    .filter((d) => !deckIds || deckIds.length === 0 || deckIds.includes(d.id))
    .flatMap((d) => d.cards.filter(validCard));

  if (mode === 'review') {
    const wrong = pool.filter((card) => card.wrong > 0);
    const shaky = pool.filter(
      (card) => card.wrong === 0 && card.seen > 0 && card.correct / card.seen < 0.75,
    );
    const ordered = [...wrong, ...shuffle(shaky)];
    return ordered.slice(0, Math.min(count, ordered.length));
  }

  const scored = pool.map((card) => {
    const accuracy = card.seen > 0 ? card.correct / card.seen : -1;
    const jitter = Math.random() * 0.4;
    return { card, score: accuracy + jitter };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, Math.min(count, scored.length)).map((s) => s.card);
}

export type QuizMode = 'normal' | 'review';

/** 복습이 필요한 카드(틀린 적 있음) */
export function reviewCards(decks: Deck[], deckId?: string): Card[] {
  return decks
    .filter((d) => !deckId || d.id === deckId)
    .flatMap((d) => d.cards)
    .filter((card) => validCard(card) && card.wrong > 0);
}

function meaningPool(decks: Deck[]): string[] {
  const fromCards = allCards(decks)
    .filter(({ card }) => card.type === 'word' && HANGUL.test(card.answer))
    .map(({ card }) => card.answer);
  return unique([...fromCards, ...FALLBACK_PAIRS.map(([, ko]) => ko)]);
}

function englishPool(decks: Deck[]): string[] {
  const fromCards = allCards(decks)
    .filter(({ card }) => card.type === 'word' && !HANGUL.test(card.prompt))
    .map(({ card }) => card.prompt);
  return unique([...fromCards, ...FALLBACK_PAIRS.map(([en]) => en)]);
}

function sentenceWordPool(decks: Deck[]): string[] {
  const fromCards = allCards(decks)
    .filter(({ card }) => card.type === 'sentence')
    .map(({ card }) => card.answer);
  return unique([...fromCards, ...FALLBACK_WORDS]);
}

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');

function buildSpell(card: Card): Question | null {
  const word = card.prompt.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length < 3 || word.length > 12) return null;
  const letters = word.split('');
  const extra = shuffle(ALPHABET.filter((l) => !letters.includes(l))).slice(0, word.length > 7 ? 3 : 2);
  return {
    cardId: card.id,
    type: 'word',
    kind: 'spell',
    instruction: '철자를 순서대로 눌러보세요',
    prompt: card.answer,
    sub: '영어 단어를 완성해요',
    options: [],
    answer: word,
    tiles: shuffle([...letters, ...extra]),
    word,
  };
}

function buildChoiceWord(card: Card, decks: Deck[]): Question {
  const english = !HANGUL.test(card.prompt);
  if (english) {
    const correct = card.answer;
    const options = shuffle([correct, ...pickDistractors(meaningPool(decks), correct, 3)]);
    return {
      cardId: card.id,
      type: 'word',
      kind: 'choice',
      instruction: '뜻을 골라보세요',
      prompt: card.prompt,
      options,
      answer: correct,
      word: card.prompt,
    };
  }
  const correct = card.prompt;
  const options = shuffle([correct, ...pickDistractors(englishPool(decks), correct, 3)]);
  return {
    cardId: card.id,
    type: 'word',
    kind: 'choice',
    instruction: '영어 단어를 골라보세요',
    prompt: card.answer,
    options,
    answer: correct,
    word: correct,
  };
}

function buildSentence(card: Card, decks: Deck[]): Question {
  const key = card.answer.trim();
  const idx = card.prompt.indexOf(key);
  let before = card.prompt;
  let after = '';
  if (idx >= 0) {
    before = card.prompt.slice(0, idx).replace(/\s+$/, '');
    after = card.prompt.slice(idx + key.length).replace(/^\s+/, '');
  }
  const correct = key;
  const options = shuffle([correct, ...pickDistractors(sentenceWordPool(decks), correct, 3)]);
  return {
    cardId: card.id,
    type: 'sentence',
    kind: 'blank',
    instruction: '빈칸에 알맞은 말을 골라보세요',
    prompt: card.prompt,
    options,
    answer: correct,
    parts: idx >= 0 ? { before, blank: '____', after } : undefined,
  };
}

function mathPrompt(source: string): string {
  const cleaned = source.replace(/[?？]+/g, ' ').replace(/[=＝]\s*$/g, ' ');
  return `${cleaned.replace(/\s+/g, ' ').trim()} = ?`;
}

function buildMath(card: Card, simple = false): Question {
  const prompt = mathPrompt(card.prompt);
  if (!simple) {
    return {
      cardId: card.id,
      type: 'math',
      kind: 'number',
      instruction: '답을 눌러보세요',
      prompt,
      options: [],
      answer: card.answer,
    };
  }
  const value = Number.parseFloat(card.answer.replace(/[^\d.-]/g, ''));
  const answer = Number.isNaN(value) ? card.answer : String(value);
  const pool = Number.isNaN(value)
    ? [answer, '?', '0', '10']
    : [answer, String(value + 1), String(value - 1), String(value + 2), String(value - 2), String(value * 2)];
  const options = shuffle(Array.from(new Set(pool))).slice(0, 4);
  if (!options.includes(answer)) options[0] = answer;
  return {
    cardId: card.id,
    type: 'math',
    kind: 'choice',
    instruction: '답을 골라보세요',
    prompt,
    options: shuffle(options),
    answer,
  };
}

export function questionFor(card: Card, decks: Deck[], simple = false): Question {
  if (card.type === 'math') return buildMath(card, simple);
  if (card.type === 'sentence') return buildSentence(card, decks);
  if (simple) return buildChoiceWord(card, decks);
  const spellChance = card.prompt.length <= 10 ? 0.35 : 0.2;
  if (Math.random() < spellChance) {
    const spell = buildSpell(card);
    if (spell) return spell;
  }
  return buildChoiceWord(card, decks);
}

export function buildSession(
  decks: Deck[],
  count = 10,
  deckIds?: string[],
  mode: QuizMode = 'normal',
  simple = false,
): Question[] {
  const cards = pickCards(decks, count, deckIds, mode);
  return cards.map((card) => questionFor(card, decks, simple));
}

export function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\s.,!?'"“”‘’~`]/g, '')
    .replace(/[×xX]/g, 'x')
    .trim();
}

export function isCorrect(question: Question, input: string): boolean {
  if (question.kind === 'number') {
    const a = Number.parseFloat(normalizeAnswer(input));
    const b = Number.parseFloat(question.answer.replace(/[^\d.-]/g, ''));
    if (Number.isNaN(a) || Number.isNaN(b)) return normalizeAnswer(input) === normalizeAnswer(question.answer);
    return Math.abs(a - b) < 0.0001;
  }
  return normalizeAnswer(input) === normalizeAnswer(question.answer);
}
