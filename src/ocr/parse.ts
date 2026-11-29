import type { Card } from '../game/types';

export interface ParsedEntry {
  type: Card['type'];
  prompt: string;
  answer: string;
  raw: string;
}

export interface ParseResult {
  entries: ParsedEntry[];
  skipped: string[];
  kinds: Record<Card['type'], number>;
}

const LATIN_WORD = /^[A-Za-z][A-Za-z'’\-.]*$/;
const HANGUL = /[가-힣]/;

/** 문장 빈칸 후보에서 제외할 기능어 */
const STOPWORDS = new Set([
  '아주',
  '정말',
  '너무',
  '매우',
  '함께',
  '같이',
  '그리고',
  '하지만',
  '그러나',
  '그래서',
  '오늘',
  '내일',
  '어제',
  '우리',
  '저는',
  '나는',
  '이것',
  '그것',
  '저것',
  '모두',
  '다시',
  '조금',
  '많이',
  '아직',
  '벌써',
  '이제',
  '먼저',
  '이런',
  '그런',
  '어떤',
]);

const PARTICLES = /(에서|에게|으로|부터|까지|보다|처럼|마다|은|는|이|가|을|를|에|와|과|도|만|의|로|께)$/;

function stripParticles(word: string): string {
  const stripped = word.replace(PARTICLES, '');
  return stripped.length >= 2 ? stripped : word;
}

/** 안전한 사칙연산 계산기 (+, -, *, /, 괄호) */
export function evalMathExpr(src: string): number | null {
  const s = src
    .replace(/[×✕xX*]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/,/g, '')
    .replace(/\s+/g, '');
  let i = 0;
  const parseExpr = (): number => {
    let v = parseTerm();
    while (s[i] === '+' || s[i] === '-') {
      const op = s[i++];
      const r = parseTerm();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  };
  const parseTerm = (): number => {
    let v = parseFactor();
    while (s[i] === '*' || s[i] === '/') {
      const op = s[i++];
      const r = parseFactor();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  };
  const parseFactor = (): number => {
    if (s[i] === '(') {
      i++;
      const v = parseExpr();
      if (s[i] === ')') i++;
      return v;
    }
    if (s[i] === '-' || s[i] === '+') {
      const op = s[i++];
      const v = parseFactor();
      return op === '-' ? -v : v;
    }
    const start = i;
    while (i < s.length && /[0-9.]/.test(s[i])) i++;
    if (start === i) throw new Error('숫자가 없어요');
    return Number.parseFloat(s.slice(start, i));
  };
  try {
    const value = parseExpr();
    if (i !== s.length || !Number.isFinite(value)) return null;
    return Math.round(value * 1000) / 1000;
  } catch {
    return null;
  }
}

function cleanKorean(text: string): string {
  return text
    .replace(/[(\[（［][^)\]）］]*[)\]）］]/g, ' ')
    .replace(/[·•]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.\-–—]+|[\s,;:]+$/g, '')
    .trim();
}

function cleanEnglish(text: string): string {
  return text
    .replace(/[(\[][^)\]]*[)\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.\-–—]+|[\s,;:.\-–—]+$/g, '')
    .trim();
}

function looksLikeMath(line: string): boolean {
  if (!/[0-9]/.test(line)) return false;
  if (!/[+\-×✕xX*÷/=]/.test(line)) return false;
  const hangulCount = (line.match(/[가-힣]/g) ?? []).length;
  return hangulCount <= 1;
}

function parseMath(line: string): ParsedEntry | null {
  const cleaned = line.replace(/[?]/g, '').trim();
  const eq = cleaned.indexOf('=');
  const left = eq >= 0 ? cleaned.slice(0, eq) : cleaned;
  const right = eq >= 0 ? cleaned.slice(eq + 1).trim() : '';
  const value = evalMathExpr(left);
  if (value === null) return null;
  const given = right.replace(/[^0-9.\-/]/g, '');
  let answer = String(value);
  if (given && /[0-9]/.test(given)) {
    const givenValue = evalMathExpr(given);
    // 사진에 답이 이미 적혀 있으면 그 답을 정답으로 씁니다.
    if (givenValue !== null) answer = String(givenValue);
  }
  const pretty = left
    .replace(/[×✕xX]/g, '×')
    .replace(/([+\-×÷*/])/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
  return { type: 'math', prompt: `${pretty} = ?`, answer, raw: line };
}

function splitAlternatingPairs(line: string): [string, string][] | null {
  const tokens = line.split(/[\s,;|]+/).filter(Boolean);
  if (tokens.length < 4 || tokens.length % 2 !== 0) return null;
  const pairs: [string, string][] = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const a = tokens[i];
    const b = tokens[i + 1];
    if (LATIN_WORD.test(a) && HANGUL.test(b)) pairs.push([a, b]);
    else if (HANGUL.test(a) && LATIN_WORD.test(b)) pairs.push([b, a]);
    else return null;
  }
  return pairs;
}

function pairFromBoundary(line: string): [string, string] | null {
  const hangulIdx = line.search(/[가-힣]/);
  if (hangulIdx > 0) {
    const left = cleanEnglish(line.slice(0, hangulIdx).replace(/[\s:=\-–—|,]+$/, ''));
    const right = cleanKorean(line.slice(hangulIdx));
    if (/[A-Za-z]/.test(left) && HANGUL.test(right)) return [left, right];
  }
  if (hangulIdx === 0) {
    const match = line.match(/^([가-힣][^A-Za-z]*?)\s*[:=,\-–—]*\s*([A-Za-z][A-Za-z'’\-.\s]*)$/);
    if (match) {
      const ko = cleanKorean(match[1]);
      const en = cleanEnglish(match[2]);
      if (HANGUL.test(ko) && /[A-Za-z]/.test(en)) return [en, ko];
    }
  }
  const paren = line.match(/^([A-Za-z][A-Za-z'’\-.\s]*?)\s*[(\[（]\s*([^)\]）]+)\s*[)\]）]\s*$/);
  if (paren && HANGUL.test(paren[2])) return [cleanEnglish(paren[1]), cleanKorean(paren[2])];
  return null;
}

function pickSentenceKey(sentence: string): string {
  const tokens = sentence
    .split(/\s+/)
    .map((t) => t.replace(/^[^\w가-힣]+|[^\w가-힣]+$/g, ''))
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return sentence.trim();

  const scored = tokens.map((token, index) => {
    const base = stripParticles(token);
    const keep = HANGUL.test(base) && !STOPWORDS.has(base) && !/[다요까죠네자]$/.test(base);
    const score = keep ? base.length + 0.6 : base.length;
    return { token, base, index, score, keep };
  });
  const kept = scored.filter((s) => s.keep && s.base.length >= 2);
  const pool = kept.length > 0 ? kept : scored;
  pool.sort((a, b) => b.score - a.score || b.index - a.index);
  return pool[0].base;
}

function skipLine(line: string): boolean {
  if (line.length < 2) return true;
  if (/^[-=_*~·•#\s]+$/.test(line)) return true;
  if (/^[0-9]{1,3}$/.test(line)) return true;
  if (/^(page|쪽|p\.?|no\.?)\s*\d*$/i.test(line)) return true;
  if (/^(단어|뜻|의미|번호|word|meaning)\b/i.test(line) && line.length < 10) return true;
  if (/(단어장|단어 ?목록|받아쓰기|학습지|문제집|단어 ?시험|이름|날짜|점수)\s*$/.test(line) && line.length <= 20) return true;
  return false;
}

export function parseLine(rawLine: string): ParsedEntry[] {
  const line = rawLine
    .normalize('NFKC')
    .replace(/^\s*(?:[-•*·]|\d{1,3}[).])\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (skipLine(line)) return [];

  if (looksLikeMath(line)) {
    const math = parseMath(line);
    if (math) return [math];
  }

  const alternating = splitAlternatingPairs(line);
  if (alternating) {
    return alternating.map(([en, ko]) => ({
      type: 'word' as const,
      prompt: en.toLowerCase(),
      answer: ko,
      raw: rawLine,
    }));
  }

  const pair = pairFromBoundary(line);
  if (pair) {
    const [rawEn, rawKo] = pair;
    const en = rawEn.replace(/[0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
    const ko = rawKo.replace(/[0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
    const enOk = (en.match(/[A-Za-z]/g) ?? []).length >= 2;
    const koOk = (ko.match(/[가-힣]/g) ?? []).length >= 1;
    if (enOk && koOk && en.length <= 40 && ko.length <= 40) {
      return [{ type: 'word', prompt: en.toLowerCase(), answer: ko, raw: rawLine }];
    }
  }

  if (HANGUL.test(line)) {
    const words = line.split(/\s+/).length;
    const hangulCount = (line.match(/[가-힣]/g) ?? []).length;
    if ((words >= 2 || line.length >= 12) && hangulCount >= 4) {
      const key = pickSentenceKey(line);
      if (key && key.length >= 2 && line.includes(key)) {
        return [{ type: 'sentence', prompt: line, answer: key, raw: rawLine }];
      }
    }
  }

  const latinWords = line.split(/\s+/).filter((t) => /[A-Za-z]{2,}/.test(t));
  if (latinWords.length >= 4) {
    const key = pickSentenceKey(line);
    return [{ type: 'sentence', prompt: line, answer: key, raw: rawLine }];
  }

  return [];
}

export function parseText(text: string): ParseResult {
  const lines = text.split(/\r?\n/);
  const entries: ParsedEntry[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();
  const kinds: Record<Card['type'], number> = { word: 0, sentence: 0, math: 0 };

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const parsed = parseLine(trimmed);
    if (parsed.length === 0) {
      if (!skipLine(trimmed) && trimmed.length > 1) skipped.push(trimmed);
      continue;
    }
    for (const entry of parsed) {
      const key = `${entry.type}:${entry.prompt.toLowerCase()}:${entry.answer}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push(entry);
      kinds[entry.type] += 1;
      if (entries.length >= 250) break;
    }
    if (entries.length >= 250) break;
  }

  return { entries, skipped, kinds };
}
