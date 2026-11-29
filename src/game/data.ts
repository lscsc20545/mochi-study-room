import type { DailyState, Deck, Food, FoodId, RoomTheme, ShopItem } from './types.ts';

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'beanie',
    name: '포근 비니',
    slot: 'hat',
    price: 120,
    desc: '모찌가 따뜻해져요. 자리비움 코인 +5%',
    perk: { coin: 0.05 },
  },
  {
    id: 'glasses',
    name: '공부 안경',
    slot: 'face',
    price: 160,
    desc: '똑똑해 보여요. 얻는 경험치 +6%',
    perk: { xp: 0.06 },
  },
  {
    id: 'scarf',
    name: '빨간 목도리',
    slot: 'neck',
    price: 200,
    desc: '자리비움 보상 +10%',
    perk: { idle: 0.1 },
  },
  {
    id: 'star',
    name: '반짝 별',
    slot: 'face',
    price: 240,
    desc: '눈가에 별이 반짝. 경험치 +8%',
    perk: { xp: 0.08 },
  },
  {
    id: 'bell',
    name: '딸랑 방울',
    slot: 'neck',
    price: 280,
    desc: '달랑달랑. 자리비움 코인 +8%',
    perk: { coin: 0.08 },
  },
  {
    id: 'sunglasses',
    name: '멋쟁이 선글라스',
    slot: 'face',
    price: 320,
    desc: '쿨한 모찌. 자리비움 코인 +10%',
    perk: { coin: 0.1 },
  },
  {
    id: 'bowtie',
    name: '분홍 나비넥타이',
    slot: 'neck',
    price: 360,
    desc: '단정한 모찌. 얻는 경험치 +10%',
    perk: { xp: 0.1 },
  },
  {
    id: 'crown',
    name: '황금 왕관',
    slot: 'hat',
    price: 420,
    desc: '공부왕 모찌! 자리비움 보상 +18%',
    perk: { idle: 0.18 },
  },
  {
    id: 'wizard',
    name: '마법사 모자',
    slot: 'hat',
    price: 480,
    desc: '마법 같은 집중력. 경험치 +15%',
    perk: { xp: 0.15 },
  },
  {
    id: 'cape',
    name: '보랏빛 망토',
    slot: 'back',
    price: 520,
    desc: '용감한 모찌. 자리비움 +15%, 경험치 +5%',
    perk: { idle: 0.15, xp: 0.05 },
  },
  {
    id: 'wings',
    name: '솜사탕 날개',
    slot: 'back',
    price: 600,
    desc: '둥실둥실. 자리비움 보상 +22%',
    perk: { idle: 0.22 },
  },
];

export const SLOT_LABEL: Record<string, string> = {
  hat: '머리',
  face: '얼굴',
  neck: '목',
  back: '등',
};

/** 도감 완성 등 특별한 조건으로만 얻는 장비 (상점 진열 제외) */
export const SPECIAL_ITEMS: ShopItem[] = [
  {
    id: 'rainbowCrown',
    name: '무지개 왕관',
    slot: 'hat',
    price: 0,
    desc: '도감 16/16 완성 기념. 경험치 +20%',
    perk: { xp: 0.2 },
  },
];

/** 상점에 보이는 장비 */
export const SHOP_ITEMS_ALL: ShopItem[] = [...SHOP_ITEMS, ...SPECIAL_ITEMS];

export const FOODS: Food[] = [
  { id: 'apple', name: '사과', price: 10, satiety: 20, xp: 4, desc: '포만감 +20, 경험치 +4' },
  { id: 'candy', name: '별사탕', price: 22, satiety: 45, xp: 12, desc: '포만감 +45, 경험치 +12' },
  { id: 'cake', name: '케이크', price: 50, satiety: 100, xp: 35, desc: '포만감 +100, 경험치 +35' },
];

export const FOOD_EMOJI: Record<FoodId, string> = { apple: '🍎', candy: '🍬', cake: '🎂' };

export const DECK_COLORS: Deck['color'][] = ['mint', 'pink', 'gold', 'sky', 'purple'];

export const DECK_COLOR_HEX: Record<Deck['color'], string> = {
  mint: '#7fe0b0',
  pink: '#ff9ec7',
  gold: '#ffd166',
  sky: '#8fd0ff',
  purple: '#b79cff',
};

export const DECK_EMOJI = ['📕', '📗', '📘', '📙', '🧸', '🌈', '⭐', '🐣', '🍀', '🚀'];

const now = Date.now();

export const STARTER_DECK: Deck = {
  id: 'starter',
  name: '시작 단어장',
  emoji: '🌱',
  color: 'mint',
  createdAt: now,
  cards: [
    { id: 's1', type: 'word', prompt: 'apple', answer: '사과', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's2', type: 'word', prompt: 'banana', answer: '바나나', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's3', type: 'word', prompt: 'pencil', answer: '연필', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's4', type: 'word', prompt: 'rabbit', answer: '토끼', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's5', type: 'word', prompt: 'window', answer: '창문', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's6', type: 'word', prompt: 'flower', answer: '꽃', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's7', type: 'word', prompt: 'friend', answer: '친구', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's8', type: 'word', prompt: 'happy', answer: '행복한', seen: 0, correct: 0, wrong: 0, createdAt: now },
    {
      id: 's9',
      type: 'sentence',
      prompt: '오늘은 날씨가 아주 맑았다.',
      answer: '맑았다',
      seen: 0,
      correct: 0,
      wrong: 0,
      createdAt: now,
    },
    {
      id: 's10',
      type: 'sentence',
      prompt: '동생과 함께 공원에 갔어요.',
      answer: '공원',
      seen: 0,
      correct: 0,
      wrong: 0,
      createdAt: now,
    },
    {
      id: 's11',
      type: 'sentence',
      prompt: '고양이가 소파 위에서 잠을 자요.',
      answer: '소파',
      seen: 0,
      correct: 0,
      wrong: 0,
      createdAt: now,
    },
    { id: 's12', type: 'math', prompt: '3 + 5 = ?', answer: '8', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's13', type: 'math', prompt: '12 - 7 = ?', answer: '5', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's14', type: 'math', prompt: '6 × 4 = ?', answer: '24', seen: 0, correct: 0, wrong: 0, createdAt: now },
    { id: 's15', type: 'math', prompt: '36 ÷ 6 = ?', answer: '6', seen: 0, correct: 0, wrong: 0, createdAt: now },
  ],
};

/** 보기가 부족할 때 쓰는 기본 단어/뜻 짝 */
export const FALLBACK_PAIRS: [string, string][] = [
  ['apple', '사과'],
  ['banana', '바나나'],
  ['pencil', '연필'],
  ['rabbit', '토끼'],
  ['window', '창문'],
  ['flower', '꽃'],
  ['friend', '친구'],
  ['happy', '행복한'],
  ['tiger', '호랑이'],
  ['school', '학교'],
  ['water', '물'],
  ['music', '음악'],
  ['orange', '오렌지'],
  ['puppy', '강아지'],
  ['star', '별'],
  ['bread', '빵'],
];

export const FALLBACK_WORDS = [
  '학교',
  '공원',
  '책상',
  '하늘',
  '구름',
  '바다',
  '시계',
  '가방',
  '노래',
  '그림',
  '동생',
  '아침',
];

/* ------------------------------ 아이 프로필 ------------------------------ */

export const PROFILE_EMOJI = ['🐣', '🐰', '🦊', '🐻', '🐼', '🐯', '🐸', '🐧', '🦄', '🐳', '🌷', '⭐'];

/* ------------------------------ 일일 미션 ------------------------------ */

export interface MissionDef {
  id: string;
  emoji: string;
  title: string;
  target: number;
  coin: number;
  xp: number;
  progress: (daily: DailyState) => number;
}

export const DAILY_MISSIONS: MissionDef[] = [
  {
    id: 'study10',
    emoji: '📚',
    title: '오늘 10문제 풀기',
    target: 10,
    coin: 20,
    xp: 15,
    progress: (d) => d.answered,
  },
  {
    id: 'study20',
    emoji: '🔥',
    title: '오늘 20문제 풀기',
    target: 20,
    coin: 35,
    xp: 25,
    progress: (d) => d.answered,
  },
  {
    id: 'perfect',
    emoji: '🏆',
    title: '한 세션 전부 맞히기',
    target: 1,
    coin: 30,
    xp: 20,
    progress: (d) => d.perfectSessions,
  },
  {
    id: 'review',
    emoji: '🔁',
    title: '틀린 문제 3개 다시 맞히기',
    target: 3,
    coin: 25,
    xp: 20,
    progress: (d) => d.reviewedCorrect,
  },
  {
    id: 'feed',
    emoji: '🍬',
    title: '모찌에게 간식 주기',
    target: 1,
    coin: 15,
    xp: 10,
    progress: (d) => d.treatsGiven,
  },
  {
    id: 'cards',
    emoji: '📷',
    title: '새 카드 5개 만들기',
    target: 5,
    coin: 25,
    xp: 15,
    progress: (d) => d.cardsAdded,
  },
];

/** 날짜별로 오늘의 미션 3개를 고정 선택합니다. */
export function missionsForDate(date: string): MissionDef[] {
  let seed = 0;
  for (const ch of date) seed = (seed * 31 + ch.charCodeAt(0)) % 100000;
  const pool = DAILY_MISSIONS.slice();
  const picked: MissionDef[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const index = seed % pool.length;
    picked.push(pool.splice(index, 1)[0]);
  }
  return picked;
}

/* ------------------------------ 방 테마 ------------------------------ */

export interface RoomThemeDef {
  id: RoomTheme;
  name: string;
  emoji: string;
  desc: string;
  unlockLevel: number;
  /** 도감 완성으로 해금되는 테마 */
  unlockDex?: boolean;
}

export const ROOM_THEMES: RoomThemeDef[] = [
  { id: 'night', name: '밤의 방', emoji: '🌙', desc: '별이 반짝이는 포근한 밤', unlockLevel: 1 },
  { id: 'day', name: '햇살 방', emoji: '☀️', desc: '레벨 3에 열려요', unlockLevel: 3 },
  { id: 'sakura', name: '벚꽃 방', emoji: '🌸', desc: '레벨 7에 열려요', unlockLevel: 7 },
  {
    id: 'star',
    name: '별빛 방',
    emoji: '✨',
    desc: '도감을 모두 모으면 열려요',
    unlockLevel: 99,
    unlockDex: true,
  },
];

export function themeUnlocked(theme: RoomTheme, level: number, dexComplete = false): boolean {
  const def = ROOM_THEMES.find((t) => t.id === theme);
  if (!def) return false;
  if (def.unlockDex) return dexComplete;
  return level >= def.unlockLevel;
}
