export type CardType = 'word' | 'sentence' | 'math';
export type Slot = 'hat' | 'face' | 'neck' | 'back';
export type RoomTheme = 'night' | 'day' | 'sakura' | 'star';
export type TreeTheme = 'midnight' | 'snowy' | 'cozy' | 'aurora';

export interface TreeState {
  /** 보유 장식 수량 (ornamentId -> count) */
  inventory: Record<string, number>;
  /** 슬롯별 배치된 장식 (slotId -> ornamentId) */
  placed: Record<string, string>;
  /** 정답 누적으로 획득한 총 장식 수 */
  earnedTotal: number;
  /** 트리 배경 테마 */
  theme: TreeTheme;
  /** 트리 이름 */
  name?: string;
}

export interface OrnamentUnlock {
  ornamentId: string;
  totalEarned: number;
}

export interface Card {
  id: string;
  type: CardType;
  /** word: 영어 단어 / sentence: 전체 문장 / math: 수식 */
  prompt: string;
  /** word: 한국어 뜻 / sentence: 빈칸에 들어갈 말 / math: 정답 */
  answer: string;
  seen: number;
  correct: number;
  /** 틀린 횟수(복습 대상 판단용) */
  wrong: number;
  createdAt: number;
}

export interface Deck {
  id: string;
  name: string;
  emoji: string;
  color: 'mint' | 'pink' | 'gold' | 'sky' | 'purple';
  cards: Card[];
  createdAt: number;
  /** 사진 미리보기 (작은 dataURL) */
  photo?: string;
  /** 추천 단어장에서 추가된 경우 그 id */
  presetId?: string;
}

export interface Perk {
  idle?: number;
  coin?: number;
  xp?: number;
}

export interface ShopItem {
  id: string;
  name: string;
  slot: Slot;
  price: number;
  desc: string;
  perk: Perk;
}

export type FoodId = 'apple' | 'candy' | 'cake';

export interface Food {
  id: FoodId;
  name: string;
  price: number;
  satiety: number;
  xp: number;
  desc: string;
}

export type EquippedMap = Partial<Record<Slot, string>>;

export interface PetState {
  name: string;
  xp: number;
  satiety: number;
  bornAt: number;
}

export interface DailyState {
  date: string;
  answered: number;
  correct: number;
  goalDone: boolean;
  /** 오늘 전부 맞힌 세션 수 */
  perfectSessions: number;
  /** 오늘 추가한 카드 수 */
  cardsAdded: number;
  /** 오늘 간식 준 횟수 */
  treatsGiven: number;
  /** 오늘 틀린 문제를 다시 맞힌 수 */
  reviewedCorrect: number;
  /** 오늘 보상을 받은 미션 id */
  missionsClaimed: string[];
}

export interface Stats {
  answered: number;
  correct: number;
  bestCombo: number;
  daily: DailyState;
  dayStreak: number;
  /** 지금까지 전부 맞힌 세션 수(도감 해금용) */
  perfectRuns: number;
  /** 배틀 승리 수 */
  battleWins: number;
  /** 첫 클리어한 상대 id */
  defeated: string[];
  /** 이번 주 키(YYYY-Www) */
  weekKey: string;
  /** 이번 주 배틀 승리 수 */
  weekWins: number;
  /** 날짜별 기록 (최근 30일) */
  history: Record<string, { a: number; c: number }>;
}

export interface Settings {
  sound: boolean;
  music: boolean;
  petSound: boolean;
}

export interface OfflineGain {
  seconds: number;
  coins: number;
  xp: number;
}

/** 아이 한 명의 모든 진행 상황 */
export interface Profile {
  id: string;
  name: string;
  emoji: string;
  color: Deck['color'];
  createdAt: number;
  pet: PetState;
  coins: number;
  treats: Record<FoodId, number>;
  decks: Deck[];
  owned: Record<string, boolean>;
  equipped: EquippedMap;
  stats: Stats;
  lastTick: number;
  totalCorrect: number;
  theme: RoomTheme;
  /** 지금 함께하고 있는 친구(도감) id */
  activeSpecies: string;
  /** 만난 친구들 id */
  unlockedPets: string[];
  /** 친구별 친밀도 */
  bonds: Record<string, number>;
  /** 도감 완성 보상을 받았는지 */
  dexRewarded?: boolean;
  /** 크리스마스 트리 꾸미기 상태 */
  tree: TreeState;
}

/** 기기에 저장되는 전체 파일 (여러 아이 + 기기 공통 설정) */
export interface SaveFile {
  version: number;
  settings: Settings;
  activeProfileId: string | null;
  profiles: Profile[];
  /** 마지막 저장 시각 (클라우드 동기화 비교용) */
  savedAt?: number;
}

/** 화면에서 쓰는 현재 아이의 상태 (프로필 + 설정 + 일시 값) */
export interface GameState extends Profile {
  version: number;
  settings: Settings;
  pendingOffline?: OfflineGain;
  /** 새로 만난 친구들(아직 알리지 않은) */
  pendingPetUnlocks: PetUnlock[];
  /** 도감 완성 보상 알림 */
  pendingDexReward: boolean;
  /** 새로 획득한 트리 장식 알림 */
  pendingOrnamentUnlocks: OrnamentUnlock[];
  profileCount: number;
}

export interface PetUnlock {
  speciesId: string;
}
