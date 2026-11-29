import type { SpeciesLook } from '../art/pixel.ts';
import { levelInfo } from './engine.ts';
import type { Profile } from './types.ts';

export type PetUnlockKind = 'level' | 'streak' | 'cards' | 'perfect' | 'answered';
export type PetType = '불' | '물' | '풀' | '별' | '달' | '바람';

export interface PetSpecies {
  id: string;
  name: string;
  /** 종족 이름 */
  kind: string;
  type: PetType;
  personality: string;
  likes: string[];
  quote: string;
  story: string;
  unlock: { kind: PetUnlockKind; value: number };
  unlockText: string;
  look: SpeciesLook;
  /** 배틀 능력치 */
  battle: { hp: number; atk: number; def: number; moves: [string, string] };
}

/** 도감: 만날 수 있는 친구들 (해금 순서대로) */
export const PET_SPECIES: PetSpecies[] = [
  {
    id: 'mochi',
    name: '모찌',
    kind: '솜뭉치 고양이',
    type: '별',
    personality: '느긋하고 다정해요',
    likes: ['낮잠', '간식', '창가 햇살'],
    quote: '같이 공부하면 더 재밌어!',
    story:
      '모찌의 공부방 주인. 알에서 태어나 주인이 공부한 만큼 조금씩 자라요. 책 냄새를 좋아해서 단어장 옆에 꼭 붙어 앉아 있어요.',
    unlock: { kind: 'level', value: 1 },
    unlockText: '처음부터 함께해요',
    look: {
      body: 'body',
      shade: 'bodyShade',
      highlight: 'cream',
      ear: 'cat',
      tail: 'puff',
      arm: 'nub',
      feet: 'nub',
      shape: 'round',
    },
    battle: { hp: 46, atk: 11, def: 5, moves: ['별빛 콕', '몸통 굴리기'] },
  },
  {
    id: 'byeol',
    name: '별이',
    kind: '별무늬 햄스터',
    type: '별',
    personality: '호기심 많고 부지런해요',
    likes: ['별사탕', '반짝이는 것'],
    quote: '오늘 몇 문제 풀었어?',
    story:
      '볼주머니에 별사탕을 숨겨 다녀요. 머리에 작은 별이 박혀 있어서 밤에도 잘 보이고, 문제를 맞힐 때마다 그 별이 반짝인다고 해요.',
    unlock: { kind: 'level', value: 4 },
    unlockText: '레벨 4가 되면 만나요',
    look: {
      body: 'bodyButter',
      shade: 'shadeButter',
      highlight: 'cream',
      ear: 'tiny',
      tail: 'stub',
      arm: 'nub',
      feet: 'nub',
      shape: 'round',
      earScale: 0.9,
      cheeks: true,
      marks: ['spots'],
    },
    battle: { hp: 42, atk: 10, def: 6, moves: ['볼주머니 콩', '별가루'] },
  },
  {
    id: 'moraes',
    name: '모래',
    kind: '사막 여우',
    type: '불',
    personality: '영리하고 장난기 많아요',
    likes: ['따뜻한 모래', '숨바꼭질'],
    quote: '내 꼬리만큼 크게 외워 봐!',
    story:
      '커다란 귀는 멀리서도 엄마 발소리를 알아듣고, 복슬복슬한 꼬리는 이불 대신 안고 자요. 사막의 밤에는 꼬리가 작은 난로가 된대요.',
    unlock: { kind: 'level', value: 5 },
    unlockText: '레벨 5가 되면 만나요',
    look: {
      body: 'bodyCoral',
      shade: 'shadeCoral',
      highlight: 'cream',
      ear: 'cat',
      earIn: 'petal',
      tail: 'bushy',
      arm: 'nub',
      feet: 'nub',
      shape: 'tall',
      earScale: 1.3,
      marks: ['heart'],
    },
    battle: { hp: 40, atk: 13, def: 4, moves: ['모래 뿌리기', '꼬리 붓질'] },
  },
  {
    id: 'monggeul',
    name: '몽글',
    kind: '보랏빛 뿔토끼',
    type: '달',
    personality: '수줍음 많고 상냥해요',
    likes: ['구름', '조용한 음악'],
    quote: '…같이 있어도 돼?',
    story:
      '이마의 뿔은 생각이 많아지면 몽글몽글 빛나요. 처음엔 책장 뒤에 숨어 있다가, 사이가 좋아지면 옆자리를 지켜 줘요.',
    unlock: { kind: 'level', value: 6 },
    unlockText: '레벨 6이 되면 만나요',
    look: {
      body: 'bodyLav',
      shade: 'shadeLav',
      highlight: 'bodySnow',
      ear: 'bunny',
      earIn: 'petal',
      horn: true,
      tail: 'long',
      arm: 'nub',
      feet: 'nub',
      shape: 'tall',
    },
    battle: { hp: 44, atk: 10, def: 8, moves: ['달빛 뿔', '몽글 구름'] },
  },
  {
    id: 'saessak',
    name: '새싹',
    kind: '잎새 두꺼비',
    type: '풀',
    personality: '밝고 부지런해요',
    likes: ['아침 햇살', '물방울'],
    quote: '오늘도 새싹처럼 쑥!',
    story:
      '머리의 새싹은 공부한 날이 이어질수록 잎이 늘어나요. 폴짝 뛸 때마다 잎이 살랑살랑 흔들려서 친구들이 자꾸 쳐다봐요.',
    unlock: { kind: 'streak', value: 3 },
    unlockText: '3일 연속 목표를 달성하면 만나요',
    look: {
      body: 'bodyMint',
      shade: 'shadeMint',
      highlight: 'bodySnow',
      ear: 'round',
      tail: 'none',
      arm: 'nub',
      feet: 'nub',
      shape: 'squat',
      wideMouth: true,
      eyeScale: 1.15,
      marks: ['leaf'],
    },
    battle: { hp: 52, atk: 9, def: 8, moves: ['잎사귀 참', '물방울 튕기기'] },
  },
  {
    id: 'toktok',
    name: '톡톡',
    kind: '딱따구리',
    type: '바람',
    personality: '빠르고 꼼꼼해요',
    likes: ['나무 냄새', '리듬 소리'],
    quote: '톡! 한 번에 맞혀 볼까?',
    story:
      '부리로 톡톡 두드려서 리듬을 만들어요. 그 리듬에 맞춰 단어를 외우면 더 잘 외워진다고 해요.',
    unlock: { kind: 'perfect', value: 6 },
    unlockText: '전부 맞힌 세션 6번이면 만나요',
    look: {
      body: 'bodyButter',
      shade: 'shadeButter',
      highlight: 'cream',
      ear: 'feather',
      tail: 'none',
      arm: 'wing',
      feet: 'nub',
      shape: 'tall',
      beak: true,
      belly: true,
      marks: ['spots'],
    },
    battle: { hp: 38, atk: 14, def: 4, moves: ['톡톡 두드리기', '회오리 날개'] },
  },
  {
    id: 'mungchi',
    name: '뭉치',
    kind: '점박이 곰',
    type: '불',
    personality: '털털하고 듬직해요',
    likes: ['꿀', '포근한 담요'],
    quote: '어려운 건 같이 하자',
    story:
      '단어장이 늘어나는 걸 보면 어느새 문 앞에 나타나요. 어려운 단어를 만나면 대신 읽어 주는 척을 하고, 잘하면 꿀 한 숟가락을 나눠 줘요.',
    unlock: { kind: 'cards', value: 20 },
    unlockText: '카드를 20개 모으면 만나요',
    look: {
      body: 'bodyPeach',
      shade: 'shadePeach',
      highlight: 'cream',
      ear: 'round',
      tail: 'stub',
      arm: 'nub',
      feet: 'nub',
      shape: 'fluffy',
      cheeks: true,
      wideMouth: true,
      marks: ['spots'],
    },
    battle: { hp: 60, atk: 11, def: 9, moves: ['꿀단지 휘두르기', '포옹 공격'] },
  },
  {
    id: 'luna',
    name: '루나',
    kind: '달빛 긴귀',
    type: '달',
    personality: '차분하고 신비로워요',
    likes: ['달', '별자리'],
    quote: '달이 뜨면 더 잘 외워지는걸',
    story:
      '긴 귀는 아주 작은 소리도 듣는다고 해요. 밤에 공부하는 아이 곁에서 조용히 달빛을 비춰 주고, 새벽에는 이슬을 모아 와요.',
    unlock: { kind: 'level', value: 9 },
    unlockText: '레벨 9가 되면 만나요',
    look: {
      body: 'bodySky',
      shade: 'shadeSky',
      highlight: 'bodySnow',
      ear: 'bunny',
      earIn: 'petal',
      tail: 'none',
      arm: 'nub',
      feet: 'nub',
      shape: 'tall',
      marks: ['crescent'],
    },
    battle: { hp: 44, atk: 12, def: 6, moves: ['달빛 파도', '긴귀 소리'] },
  },
  {
    id: 'ryong',
    name: '룡룡',
    kind: '아기 용',
    type: '불',
    personality: '용감하고 자존심 강해요',
    likes: ['구름 높이', '반짝이는 구슬'],
    quote: '한 번 더! 난 아직 안 지쳤어',
    story:
      '아직 날지는 못하지만 날개를 파닥이며 연습해요. 등 가시가 반짝일 때는 꼭 어려운 문제를 맞혔을 때랍니다.',
    unlock: { kind: 'level', value: 10 },
    unlockText: '레벨 10이 되면 만나요',
    look: {
      body: 'bodyOlive',
      shade: 'shadeOlive',
      highlight: 'cream',
      ear: 'tiny',
      horn: true,
      tail: 'spike',
      arm: 'wing',
      feet: 'nub',
      shape: 'wide',
      spikes: true,
      wings: true,
      marks: ['star'],
    },
    battle: { hp: 50, atk: 15, def: 7, moves: ['불꽃 숨결', '가시 돌진'] },
  },
  {
    id: 'wangbyeol',
    name: '왕별',
    kind: '별의 수호자',
    type: '별',
    personality: '의젓하지만 다정해요',
    likes: ['모든 친구', '작은 왕관'],
    quote: '네 노력이 별이 되었구나',
    story:
      '도감의 마지막 친구. 오랜 시간 꾸준히 공부한 아이에게만 모습을 보여 줘요. 모찌방의 모든 친구를 지켜보는 다정한 친구예요.',
    unlock: { kind: 'level', value: 12 },
    unlockText: '레벨 12가 되면 만나요',
    look: {
      body: 'bodyPlum',
      shade: 'shadePlum',
      highlight: 'cream',
      ear: 'cat',
      earIn: 'petal',
      horn: true,
      tail: 'long',
      arm: 'nub',
      feet: 'nub',
      shape: 'fluffy',
      mane: true,
      marks: ['star', 'crescent'],
    },
    battle: { hp: 56, atk: 14, def: 9, moves: ['별의 심판', '수호의 빛'] },
  },
  {
    id: 'bodeul',
    name: '보들',
    kind: '보들 유령',
    type: '달',
    personality: '조용하고 다정해요',
    likes: ['촛불', '비 오는 소리'],
    quote: '무서워하지 마, 나는 그냥… 외로웠어',
    story:
      '낡은 책 사이에서 태어난 유령이에요. 밤에 혼자 공부하는 아이를 보면 조용히 옆에 앉아 불을 밝혀 줘요. 둥둥 떠다니며 책장을 넘겨 주기도 해요.',
    unlock: { kind: 'level', value: 13 },
    unlockText: '레벨 13이 되면 만나요',
    look: {
      body: 'bodySnow',
      shade: 'shadeSnow',
      highlight: 'bodyLav',
      ear: 'none',
      tail: 'none',
      arm: 'nub',
      feet: 'none',
      shape: 'float',
      marks: ['heart'],
    },
    battle: { hp: 40, atk: 13, def: 10, moves: ['사알랑 손길', '촛불 흔들기'] },
  },
  {
    id: 'pado',
    name: '파도',
    kind: '아기 고래',
    type: '물',
    personality: '느긋하고 포근해요',
    likes: ['물방울', '노래'],
    quote: '물방울처럼 동글동글 외워 보자',
    story:
      '등에서 물을 뿜으며 노래해요. 그 노래를 들으면 어려운 단어도 동글동글 굴러가듯 외워진다고 해요.',
    unlock: { kind: 'answered', value: 60 },
    unlockText: '문제를 60개 풀면 만나요',
    look: {
      body: 'bodySky',
      shade: 'shadeSky',
      highlight: 'bodySnow',
      ear: 'none',
      tail: 'fin',
      arm: 'flipper',
      feet: 'fin',
      shape: 'wide',
      belly: true,
      eyeScale: 1.1,
      marks: ['frost'],
    },
    battle: { hp: 55, atk: 10, def: 8, moves: ['물대포', '고래 노래'] },
  },
  {
    id: 'dochi',
    name: '도치',
    kind: '가시 고슴도치',
    type: '풀',
    personality: '부끄럼 많지만 씩씩해요',
    likes: ['도토리', '낙엽'],
    quote: '가시 세워! …아니, 같이 하자',
    story:
      '놀라면 동그랗게 말려 가시를 세워요. 하지만 아는 문제가 나오면 가시가 살포시 내려가고, 같이 맞히자고 손을 내밀어요.',
    unlock: { kind: 'cards', value: 40 },
    unlockText: '카드를 40개 모으면 만나요',
    look: {
      body: 'bodyBrown',
      shade: 'shadeBrown',
      highlight: 'cream',
      ear: 'tiny',
      tail: 'stub',
      arm: 'nub',
      feet: 'nub',
      shape: 'squat',
      spikes: true,
      marks: ['spots'],
    },
    battle: { hp: 48, atk: 12, def: 11, moves: ['가시 방패', '도토리 굴리기'] },
  },
  {
    id: 'somgureum',
    name: '솜구름',
    kind: '구름양',
    type: '바람',
    personality: '몽실몽실 게을러요',
    likes: ['낮잠', '솜사탕'],
    quote: '조금만 더… 자고 싶어…',
    story:
      '걸을 때마다 솜이 뭉실뭉실 떨어져요. 아주 가끔, 마음에 드는 문제를 만나면 하늘로 살짝 떠올라 응원해 줘요.',
    unlock: { kind: 'streak', value: 7 },
    unlockText: '7일 연속 목표를 달성하면 만나요',
    look: {
      body: 'bodySnow',
      shade: 'shadeSnow',
      highlight: 'bodySky',
      ear: 'round',
      tail: 'stub',
      arm: 'nub',
      feet: 'nub',
      shape: 'fluffy',
      mane: true,
      wideMouth: true,
      marks: ['spots'],
    },
    battle: { hp: 58, atk: 9, def: 10, moves: ['솜뭉치 포옹', '구름 산책'] },
  },
  {
    id: 'banjjak',
    name: '반짝',
    kind: '분홍 나비고양이',
    type: '바람',
    personality: '명랑하고 장난기 많아요',
    likes: ['반짝이 스티커', '노래'],
    quote: '완벽했어! 한 번 더 하자!',
    story:
      '모든 문제를 맞혔던 날, 어디선가 날아와요. 꼬리 끝의 별은 칭찬을 들을수록 커지고, 날개는 기분이 좋으면 사뿐사뿐 흔들려요.',
    unlock: { kind: 'perfect', value: 3 },
    unlockText: '한 세션을 전부 맞히면 만나요 (3번)',
    look: {
      body: 'bodyPink',
      shade: 'shadePink',
      highlight: 'cream',
      ear: 'cat',
      earIn: 'petal',
      tail: 'star',
      arm: 'nub',
      feet: 'nub',
      shape: 'round',
      wings: true,
      marks: ['heart'],
    },
    battle: { hp: 44, atk: 13, def: 6, moves: ['반짝 날개', '별꼬리 휘두르기'] },
  },
  {
    id: 'kkongkkong',
    name: '꽁꽁',
    kind: '아기 펭귄',
    type: '물',
    personality: '성실하고 의리 있어요',
    likes: ['눈사탕', '미끄럼'],
    quote: '엉금엉금… 그래도 끝까지!',
    story:
      '뒤뚱뒤뚱 걷지만 한 번 마음먹으면 끝까지 해내요. 배의 하얀 무늬는 스스로에게 약속한 것을 하나씩 적은 거래요.',
    unlock: { kind: 'answered', value: 150 },
    unlockText: '문제를 150개 풀면 만나요',
    look: {
      body: 'bodyLav',
      shade: 'shadeLav',
      highlight: 'cream',
      ear: 'none',
      tail: 'none',
      arm: 'flipper',
      feet: 'fin',
      shape: 'tall',
      belly: true,
      beak: true,
      marks: ['frost'],
    },
    battle: { hp: 52, atk: 11, def: 9, moves: ['얼음 미끄럼', '뒤뚱 돌진'] },
  },
  {
    id: 'jelly',
    name: '젤리',
    kind: '물방울 문어',
    type: '물',
    personality: '느긋하고 애정 많아요',
    likes: ['물놀이', '손 잡기'],
    quote: '다리 여덟 개로 안아 줄게!',
    story:
      '다리 끝으로 글자를 하나씩 짚어 가며 읽어요. 여답 개 다리로 여러 글자를 한꺼번에 가리킬 수 있어서 받아쓰기 검사에 진짜 도움이 된대요.',
    unlock: { kind: 'answered', value: 200 },
    unlockText: '문제를 200개 풀면 만나요',
    look: {
      body: 'bodyPlum',
      shade: 'shadePlum',
      highlight: 'bodySnow',
      ear: 'none',
      tail: 'none',
      arm: 'none',
      feet: 'none',
      shape: 'wide',
      tentacles: true,
      eyeScale: 1.3,
      marks: ['frost'],
    },
    battle: { hp: 50, atk: 12, def: 7, moves: ['먹물 풍선', '여덟 다리 붓질'] },
  },
  {
    id: 'kkamkkam',
    name: '깜깜',
    kind: '밤하늘 박쥐',
    type: '바람',
    personality: '새침하지만 챙겨 줘요',
    likes: ['까만 밤', '그림자 놀이'],
    quote: '어둠 속에서도 글자는 보여',
    story:
      '큰 날개로 방 안을 뱅뱅 돌아요. 밤에 외우는 단어를 가장 잘 기억해서, 잠들기 전 복습을 도와줘요.',
    unlock: { kind: 'level', value: 15 },
    unlockText: '레벨 15가 되면 만나요',
    look: {
      body: 'bodyLav',
      shade: 'shadeLav',
      highlight: 'bodySnow',
      ear: 'cat',
      earIn: 'purple',
      tail: 'none',
      arm: 'wing',
      feet: 'nub',
      shape: 'round',
      wingsWide: true,
      fangs: true,
      earScale: 1.35,
    },
    battle: { hp: 42, atk: 15, def: 5, moves: ['박쥐 날개', '밤의 메아리'] },
  },
  {
    id: 'noru',
    name: '노루',
    kind: '뿔 사슴',
    type: '풀',
    personality: '온순하고 꾸준해요',
    likes: ['숲길', '도토리'],
    quote: '한 걸음씩, 천천히 가도 돼',
    story:
      '긴 다리로 숲길을 천천히 걸어요. 새 뿔이 자랄 때마다 외운 단어가 하나씩 늘어난다고 믿고 있답니다.',
    unlock: { kind: 'cards', value: 60 },
    unlockText: '카드를 60개 모으면 만나요',
    look: {
      body: 'bodyBrown',
      shade: 'shadeBrown',
      highlight: 'cream',
      ear: 'tiny',
      tail: 'stub',
      arm: 'nub',
      feet: 'nub',
      shape: 'tall',
      antlers: true,
      longLegs: true,
      marks: ['spots'],
    },
    battle: { hp: 48, atk: 13, def: 8, moves: ['뿔 돌진', '숲의 숨결'] },
  },
  {
    id: 'ginmok',
    name: '긴목',
    kind: '긴목 기린',
    type: '별',
    personality: '호탕하고 명랑해요',
    likes: ['높은 나뭇잎', '구름'],
    quote: '높이 올라가면 멀리 보여!',
    story:
      '목이 길어서 제일 높은 책장 위 단어까지 읽어 내요. 가끔 천장에 머리를 부딪히지만, 웃으면서 다시 읽어 줘요.',
    unlock: { kind: 'level', value: 18 },
    unlockText: '레벨 18이 되면 만나요',
    look: {
      body: 'bodyButter',
      shade: 'shadeButter',
      highlight: 'cream',
      ear: 'tiny',
      horn: true,
      tail: 'stub',
      arm: 'nub',
      feet: 'nub',
      shape: 'giraffe',
      longLegs: true,
      marks: ['spots'],
    },
    battle: { hp: 56, atk: 12, def: 9, moves: ['목 늘이기', '별 바라보기'] },
  },
];

export function speciesById(id: string | undefined): PetSpecies {
  return PET_SPECIES.find((pet) => pet.id === id) ?? PET_SPECIES[0];
}

export function totalCards(profile: Profile): number {
  return profile.decks.reduce((sum, deck) => sum + deck.cards.length, 0);
}

/** 해금 조건의 현재 값 */
export function petProgress(pet: PetSpecies, profile: Profile): number {
  switch (pet.unlock.kind) {
    case 'level':
      return levelInfo(profile.pet.xp).level;
    case 'streak':
      return profile.stats.dayStreak;
    case 'cards':
      return totalCards(profile);
    case 'perfect':
      return profile.stats.perfectRuns;
    case 'answered':
      return profile.stats.answered;
    default:
      return 0;
  }
}

export function isPetUnlocked(pet: PetSpecies, profile: Profile): boolean {
  return petProgress(pet, profile) >= pet.unlock.value;
}

export function unlockedPetCount(profile: Profile): number {
  return PET_SPECIES.filter((pet) => isPetUnlocked(pet, profile)).length;
}

/** 지금 해금된 친구 id 목록 */
export function unlockedPetIds(profile: Profile): string[] {
  return PET_SPECIES.filter((pet) => isPetUnlocked(pet, profile)).map((pet) => pet.id);
}

export const PET_TYPES: PetType[] = ['불', '물', '풀', '별', '달', '바람'];

export const TYPE_EMOJI: Record<PetType, string> = {
  불: '🔥',
  물: '💧',
  풀: '🌿',
  별: '⭐',
  달: '🌙',
  바람: '🍃',
};

/** 공격 타입 → 방어 타입 상성 (1.5 유리 / 0.7 불리 / 1 보통) */
export function typeMultiplier(attack: PetType, defend: PetType): number {
  const strong: Record<PetType, PetType> = {
    불: '풀',
    풀: '물',
    물: '불',
    별: '달',
    달: '바람',
    바람: '별',
  };
  if (strong[attack] === defend) return 1.5;
  if (strong[defend] === attack) return 0.7;
  return 1;
}

/* ------------------------------ 친밀도(본드) ------------------------------ */

/** 별 0~3개 기준 친밀도 */
export const BOND_THRESHOLDS = [0, 8, 20, 40];

export function bondStars(bond: number): number {
  let stars = 0;
  for (let i = 0; i < BOND_THRESHOLDS.length; i++) if (bond >= BOND_THRESHOLDS[i]) stars = i;
  return stars;
}

/** 다음 별까지의 진행도 */
export function bondProgress(bond: number): { stars: number; into: number; need: number; ratio: number } {
  const stars = bondStars(bond);
  if (stars >= BOND_THRESHOLDS.length - 1) return { stars, into: bond, need: BOND_THRESHOLDS[stars], ratio: 1 };
  const base = BOND_THRESHOLDS[stars];
  const next = BOND_THRESHOLDS[stars + 1];
  const into = bond - base;
  const need = next - base;
  return { stars, into, need, ratio: Math.max(0, Math.min(1, into / need)) };
}

/** 별 하나당 전투 능력치 +5% */
export function bondBonus(stars: number): number {
  return stars * 0.05;
}
