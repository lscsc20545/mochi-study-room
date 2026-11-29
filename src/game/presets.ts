import type { CardType, Deck } from './types.ts';

/**
 * 추천 단어장(프리셋).
 *
 * ⚠️ 주의: 책의 인쇄된 페이지를 그대로 복제한 것이 아닙니다.
 * Little Fox Vocabulary C3 같은 초급 챕터북 수준에서 자주 나오는 "기초 어휘"를
 * 주제별로 정리한 것이며, 뜻은 표준 국어 사전식으로 적었습니다.
 * 책에 있는 정확한 목록·예문은 사진으로 찍어 AI 판독(또는 기기 OCR)로 추가하고
 * 검토 화면에서 다듬는 흐름을 권장합니다.
 */

export interface PresetCard {
  type: CardType;
  prompt: string;
  answer: string;
}

export interface PresetDeck {
  id: string;
  name: string;
  emoji: string;
  color: Deck['color'];
  description: string;
  cards: PresetCard[];
}

const w = (prompt: string, answer: string): PresetCard => ({ type: 'word', prompt, answer });
const s = (prompt: string, answer: string): PresetCard => ({ type: 'sentence', prompt, answer });

export const PRESET_DECKS: PresetDeck[] = [
  {
    id: 'seojin-c3-my-neighbors',
    name: '서진이 영어 단어장',
    emoji: '🦊',
    color: 'gold',
    description: '동네·직업·생활 표현 중심 27장 (C3 수준)',
    cards: [
      // Unit 1 — My Neighbors (동네와 직업)
      w('neighbor', '이웃 사람'),
      w('barbershop', '이발소'),
      w('haircut', '이발, 머리 깎기'),
      w('get a haircut', '이발하다, 머리를 깎다'),
      w('bakery', '빵집'),
      w('butcher', '정육점'),
      w('dentist', '치과 의사'),
      w('firefighter', '소방관'),
      s('She is a good neighbor.', 'neighbor'),
      s('I go to the barbershop.', 'barbershop'),
      s('I get a haircut.', 'haircut'),
      // Unit 2 — Daily Life (하루 일과)
      w('wake up', '잠에서 깨다'),
      w('brush my teeth', '이를 닦다'),
      w('breakfast', '아침 식사'),
      w('go to school', '학교에 가다'),
      w('homework', '숙제'),
      w('library', '도서관'),
      w('borrow', '빌리다'),
      w('return', '돌려주다'),
      // Unit 3 — Feelings & Actions (기분과 행동)
      w('excited', '신이 난'),
      w('nervous', '긴장한'),
      w('proud', '자랑스러운'),
      w('careful', '조심스러운'),
      w('practice', '연습하다'),
      w('invite', '초대하다'),
      w('promise', '약속하다'),
      w('together', '함께'),
    ],
  },
  {
    id: 'math-easy',
    name: '기초 연산 연습',
    emoji: '🔢',
    color: 'sky',
    description: '한 자리 덧셈·뺄셈·곱셈 20문제',
    cards: Array.from({ length: 20 }, (_, i): PresetCard => {
      const a = (i % 9) + 2;
      const b = (i % 7) + 1;
      const kinds = ['+', '-', '×'];
      const op = kinds[i % 3];
      if (op === '×') {
        const x = (i % 8) + 2;
        const y = (i % 4) + 2;
        return { type: 'math', prompt: `${x} × ${y} = ?`, answer: String(x * y) };
      }
      if (op === '-') {
        const top = Math.max(a, b);
        const bottom = Math.min(a, b);
        return { type: 'math', prompt: `${top} - ${bottom} = ?`, answer: String(top - bottom) };
      }
      return { type: 'math', prompt: `${a} + ${b} = ?`, answer: String(a + b) };
    }),
  },
  {
    id: 'korean-dictation',
    name: '받아쓰기 문장',
    emoji: '✏️',
    color: 'pink',
    description: '뜻을 살펴 빈칸을 채우는 짧은 문장 12개',
    cards: [
      s('오늘은 날씨가 아주 맑았다.', '날씨'),
      s('동생과 함께 공원에 갔어요.', '공원'),
      s('고양이가 소파 위에서 잠을 자요.', '소파'),
      s('아침에 일찍 일어나서 밥을 먹었어요.', '아침'),
      s('할머니께서 예쁜 꽃을 주셨어요.', '꽃'),
      s('친구와 함께 그림을 그렸어요.', '그림'),
      s('비가 와서 우산을 챙겼어요.', '우산'),
      s('도서관에서 책을 빌렸어요.', '책'),
      s('숙제를 끝내고 놀이터로 갔어요.', '숙제'),
      s('별이 반짝이는 밤하늘을 보았어요.', '밤하늘'),
      s('엄마가 맛있는 저녁을 만들어 주셨어요.', '저녁'),
      s('약속한 시간에 늦지 않게 도착했어요.', '약속'),
    ],
  },
];

export function presetById(id: string): PresetDeck | undefined {
  return PRESET_DECKS.find((preset) => preset.id === id);
}
