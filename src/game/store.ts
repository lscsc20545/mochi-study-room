import { useSyncExternalStore } from 'react';
import { FOODS, SHOP_ITEMS, STARTER_DECK, missionsForDate } from './data';
import { PET_SPECIES, isPetUnlocked } from './pets';
import { ENEMIES, battleReward } from './battle';
import { presetById } from './presets';
import {
  ORNAMENT_STEP,
  TREE_SLOTS,
  availableCountOf,
  emptyTree,
  ornamentById,
  ornamentForEarnIndex,
  slotById,
} from './tree';
import {
  REWARD,
  advanceIdle,
  daysBetween,
  levelInfo,
  missionClaim,
  perkOf,
  stageOf,
  todayStr,
  weekStartKey,
  type IdleResult,
} from './engine';
import type {
  Card,
  DailyState,
  Deck,
  FoodId,
  GameState,
  OfflineGain,
  OrnamentUnlock,
  PetUnlock,
  Profile,
  RoomTheme,
  SaveFile,
  Settings,
  Slot,
  TreeState,
  TreeTheme,
} from './types';

const KEY = 'mochi-study-room:v2';
const BACKUP_KEY = 'mochi-study-room:v2:backup';
const LEGACY_KEY = 'mochi-study-room:v1';
const SAVE_DELAY = 600;

function uid(prefix = 'c'): string {
  const rnd =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rnd}`;
}

export function newCard(type: Card['type'], prompt = '', answer = ''): Card {
  return { id: uid(), type, prompt, answer, seen: 0, correct: 0, wrong: 0, createdAt: Date.now() };
}

export function newDeck(partial: Partial<Deck> = {}): Deck {
  return {
    id: uid('d'),
    name: '새 단어장',
    emoji: '📗',
    color: 'mint',
    cards: [],
    createdAt: Date.now(),
    ...partial,
  };
}

function freshDaily(): DailyState {
  return {
    date: todayStr(),
    answered: 0,
    correct: 0,
    goalDone: false,
    perfectSessions: 0,
    cardsAdded: 0,
    treatsGiven: 0,
    reviewedCorrect: 0,
    missionsClaimed: [],
  };
}

export function emptyProfile(name = '모찌', emoji = '🐣', color: Profile['color'] = 'mint'): Profile {
  const now = Date.now();
  return {
    id: uid('p'),
    name,
    emoji,
    color,
    createdAt: now,
    pet: { name, xp: 0, satiety: 70, bornAt: now },
    coins: 60,
    treats: { apple: 2, candy: 1, cake: 0 },
    decks: [{ ...STARTER_DECK, id: uid('d'), cards: STARTER_DECK.cards.map((c) => ({ ...c, id: uid('k'), wrong: 0 })) }],
    owned: {},
    equipped: {},
    stats: {
      answered: 0,
      correct: 0,
      bestCombo: 0,
      daily: freshDaily(),
      dayStreak: 0,
      perfectRuns: 0,
      battleWins: 0,
      defeated: [],
      weekKey: weekStartKey(),
      weekWins: 0,
      history: {},
    },
    lastTick: now,
    totalCorrect: 0,
    theme: 'night',
    activeSpecies: 'mochi',
    unlockedPets: ['mochi'],
    bonds: {},
    dexRewarded: false,
    tree: emptyTree(`${name}의 트리`),
  };
}

const defaultSettings: Settings = { sound: true, music: true, petSound: true };

function normalizeCard(card: Partial<Card>): Card {
  return {
    id: card.id ?? uid(),
    type: card.type ?? 'word',
    prompt: card.prompt ?? '',
    answer: card.answer ?? '',
    seen: card.seen ?? 0,
    correct: card.correct ?? 0,
    wrong: card.wrong ?? 0,
    createdAt: card.createdAt ?? Date.now(),
  };
}

function normalizeDaily(daily: Partial<DailyState> | undefined): DailyState {
  const base = freshDaily();
  if (!daily || typeof daily.date !== 'string') return base;
  return {
    date: daily.date,
    answered: daily.answered ?? 0,
    correct: daily.correct ?? 0,
    goalDone: !!daily.goalDone,
    perfectSessions: daily.perfectSessions ?? 0,
    cardsAdded: daily.cardsAdded ?? 0,
    treatsGiven: daily.treatsGiven ?? 0,
    reviewedCorrect: daily.reviewedCorrect ?? 0,
    missionsClaimed: Array.isArray(daily.missionsClaimed) ? daily.missionsClaimed : [],
  };
}

function normalizeTree(raw: Partial<TreeState> | undefined, totalCorrect: number, name: string): TreeState {
  const base = emptyTree(`${name}의 트리`);
  const inventory: Record<string, number> = { ...(raw?.inventory ?? {}) };
  const placed: Record<string, string> = { ...(raw?.placed ?? {}) };
  let earnedTotal = typeof raw?.earnedTotal === 'number' ? raw.earnedTotal : 0;
  const expectedEarned = Math.floor(Math.max(0, totalCorrect) / ORNAMENT_STEP);
  // 기존에 이미 문제를 풀었던 기록이 있다면 10개당 1개씩 소급 지급합니다.
  while (earnedTotal < expectedEarned) {
    const def = ornamentForEarnIndex(earnedTotal);
    inventory[def.id] = (inventory[def.id] ?? 0) + 1;
    earnedTotal += 1;
  }
  const theme: TreeTheme =
    raw?.theme === 'snowy' || raw?.theme === 'cozy' || raw?.theme === 'aurora' ? raw.theme : 'midnight';
  return {
    inventory,
    placed,
    earnedTotal,
    theme,
    name: raw?.name ?? base.name,
  };
}

function normalizeProfile(raw: Partial<Profile>): Profile {
  const base = emptyProfile();
  return {
    id: raw.id ?? base.id,
    name: (raw.name ?? base.name).slice(0, 12) || '모찌',
    emoji: raw.emoji ?? base.emoji,
    color: raw.color ?? base.color,
    createdAt: raw.createdAt ?? base.createdAt,
    pet: {
      name: (raw.pet?.name ?? raw.name ?? base.pet.name).slice(0, 12) || '모찌',
      xp: raw.pet?.xp ?? 0,
      satiety: raw.pet?.satiety ?? 70,
      bornAt: raw.pet?.bornAt ?? base.pet.bornAt,
    },
    coins: raw.coins ?? base.coins,
    treats: { apple: 0, candy: 0, cake: 0, ...(raw.treats ?? {}) },
    decks:
      Array.isArray(raw.decks) && raw.decks.length > 0
        ? raw.decks.map((deck) => ({
            ...newDeck(),
            ...deck,
            cards: (deck.cards ?? []).map(normalizeCard),
          }))
        : base.decks,
    owned: raw.owned ?? {},
    equipped: raw.equipped ?? {},
    stats: {
      answered: raw.stats?.answered ?? 0,
      correct: raw.stats?.correct ?? 0,
      bestCombo: raw.stats?.bestCombo ?? 0,
      dayStreak: raw.stats?.dayStreak ?? 0,
      perfectRuns: raw.stats?.perfectRuns ?? 0,
      battleWins: raw.stats?.battleWins ?? 0,
      defeated: Array.isArray(raw.stats?.defeated) ? raw.stats!.defeated : [],
      weekKey: raw.stats?.weekKey ?? weekStartKey(),
      weekWins: raw.stats?.weekWins ?? 0,
      history: raw.stats?.history ?? {},
      daily: normalizeDaily(raw.stats?.daily),
    },
    lastTick: typeof raw.lastTick === 'number' ? raw.lastTick : Date.now(),
    totalCorrect: raw.totalCorrect ?? 0,
    theme: raw.theme ?? 'night',
    activeSpecies: raw.activeSpecies ?? 'mochi',
    unlockedPets: Array.from(new Set(['mochi', ...(raw.unlockedPets ?? [])])),
    bonds: raw.bonds ?? {},
    dexRewarded: raw.dexRewarded ?? false,
    tree: normalizeTree(raw.tree, raw.totalCorrect ?? raw.stats?.correct ?? 0, (raw.name ?? base.name).slice(0, 12) || '모찌'),
  };
}

/** v1(단일 사용자) 저장을 프로필 구조로 옮깁니다. */
function migrateLegacy(raw: string, base: SaveFile): SaveFile {
  try {
    const old = JSON.parse(raw) as Partial<Profile> & { settings?: Settings };
    const profile = normalizeProfile({ ...old, name: old.pet?.name ?? '모찌', emoji: '🐣' });
    return {
      version: 2,
      settings: { ...defaultSettings, ...(old.settings ?? {}) },
      activeProfileId: profile.id,
      profiles: [profile],
    };
  } catch {
    return base;
  }
}

function emptySave(): SaveFile {
  return { version: 2, settings: { ...defaultSettings }, activeProfileId: null, profiles: [] };
}

function load(): SaveFile {
  const base = emptySave();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<SaveFile>;
      const profiles = Array.isArray(saved.profiles) ? saved.profiles.map(normalizeProfile) : [];
      if (profiles.length > 0) {
        const active = profiles.find((p) => p.id === saved.activeProfileId)?.id ?? profiles[0]?.id ?? null;
        return {
          version: 2,
          settings: { ...defaultSettings, ...(saved.settings ?? {}) },
          activeProfileId: active,
          profiles,
        };
      }
    }
  } catch (err) {
    console.warn('[모찌] 저장된 기록을 읽지 못했어요', err);
  }
  // 저장 파일이 비었거나 깨졌으면 직전 백업으로 되살린다.
  try {
    const backup = localStorage.getItem(BACKUP_KEY);
    if (backup) {
      const saved = JSON.parse(backup) as Partial<SaveFile>;
      const profiles = Array.isArray(saved.profiles) ? saved.profiles.map(normalizeProfile) : [];
      if (profiles.length > 0) {
        console.warn('[모찌] 백업에서 기록을 되살렸어요');
        const active = profiles.find((p) => p.id === saved.activeProfileId)?.id ?? profiles[0]?.id ?? null;
        return {
          version: 2,
          settings: { ...defaultSettings, ...(saved.settings ?? {}) },
          activeProfileId: active,
          profiles,
        };
      }
    }
  } catch (err) {
    console.warn('[모찌] 백업도 읽지 못했어요', err);
  }
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) return migrateLegacy(legacy, base);
  } catch (err) {
    console.warn('[모찌] 예전 기록을 읽지 못했어요', err);
  }
  return base;
}

let save: SaveFile = load();
let pendingOffline: OfflineGain | undefined;
let pendingPetUnlocks: PetUnlock[] = [];
let pendingDexReward = false;
let pendingOrnamentUnlocks: OrnamentUnlock[] = [];
let version = 0;

// 이전 저장/마이그레이션 데이터가 이미 조건을 채웠다면 바로 반영합니다.
{
  const current = save.profiles.find((p) => p.id === save.activeProfileId);
  if (current) evaluateUnlocks(current);
}
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastTickEmit = 0;

function activeProfile(): Profile | null {
  return save.profiles.find((p) => p.id === save.activeProfileId) ?? null;
}

function buildView(): GameState {
  const profile = activeProfile() ?? emptyProfile();
  return {
    ...profile,
    version: 2,
    settings: save.settings,
    pendingOffline,
    pendingPetUnlocks,
    pendingDexReward,
    pendingOrnamentUnlocks,
    profileCount: save.profiles.length,
  };
}

let view: GameState = buildView();

function saveNow() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    const next = JSON.stringify(save);
    // 직전 정상 저장본을 백업해 둔다(저장 파일이 깨졌을 때 되살리기용)
    const prev = localStorage.getItem(KEY);
    if (prev && prev !== next) localStorage.setItem(BACKUP_KEY, prev);
    localStorage.setItem(KEY, next);
  } catch (err) {
    console.warn('[모찌] 저장에 실패했어요', err);
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveNow();
  }, SAVE_DELAY);
}

function commit() {
  save.savedAt = Date.now();
  view = buildView();
  version += 1;
  for (const l of listeners) l();
  scheduleSave();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** 클라우드 동기화용: 현재 저장 파일과 변경 알림 */
export function getSaveFile(): SaveFile {
  return save;
}

export function subscribeSave(cb: () => void): () => void {
  return subscribe(cb);
}

export function getGame(): GameState {
  return view;
}

export function useGame(): GameState {
  useSyncExternalStore(subscribe, () => version, () => version);
  return view;
}

export function profileList(): Profile[] {
  return save.profiles;
}

export function activeProfileId(): string | null {
  return save.activeProfileId;
}

/** 날짜가 바뀌었으면 일일 목표/미션을 새로 시작합니다. */
function rollDaily(profile: Profile) {
  const today = todayStr();
  const week = weekStartKey();
  if (profile.stats.weekKey !== week) {
    profile.stats.weekKey = week;
    profile.stats.weekWins = 0;
  }
  const daily = profile.stats.daily;
  if (daily.date === today) return;
  const gap = daysBetween(daily.date, today);
  if (gap === 1 && daily.goalDone) profile.stats.dayStreak += 1;
  else if (gap > 1) profile.stats.dayStreak = 0;
  profile.stats.daily = freshDaily();
  evaluateUnlocks(profile);
}

/** 해금 조건을 확인하고 새로 만난 친구를 알림 목록에 넣습니다. */
function evaluateUnlocks(profile: Profile): string[] {
  const fresh: string[] = [];
  for (const pet of PET_SPECIES) {
    if (profile.unlockedPets.includes(pet.id)) continue;
    if (!isPetUnlocked(pet, profile)) continue;
    profile.unlockedPets.push(pet.id);
    fresh.push(pet.id);
    pendingPetUnlocks.push({ speciesId: pet.id });
  }
  // 도감 완성 보상 (모든 친구를 만났을 때 한 번만)
  if (!profile.dexRewarded && profile.unlockedPets.length >= PET_SPECIES.length) {
    profile.dexRewarded = true;
    profile.coins += 300;
    profile.owned['rainbowCrown'] = true;
    profile.equipped.hat = 'rainbowCrown';
    pendingDexReward = true;
  }
  return fresh;
}

export interface AnswerResult {
  levels: number;
  stages: number;
  coins: number;
  xp: number;
  levelBefore: number;
  levelAfter: number;
  stageBefore: number;
  stageAfter: number;
  reviewed: boolean;
  /** 이번 정답으로 10개 누적 달성 시 획득한 장식 id */
  unlockedOrnamentId?: string;
}

export interface SessionSummary {
  correct: number;
  total: number;
  coins: number;
  xp: number;
  perfect: boolean;
  dailyGoal: boolean;
  levelBefore: number;
  levelAfter: number;
  stageBefore: number;
  stageAfter: number;
  bestCombo: number;
}

function addXp(profile: Profile, amount: number) {
  profile.pet.xp += amount;
}

export const actions = {
  tick(): IdleResult {
    const profile = activeProfile();
    if (!profile) return { coins: 0, xp: 0, seconds: 0, capped: false };
    const before = Math.floor(profile.coins);
    const res = advanceIdle(profile, Date.now());
    const changed = Math.floor(profile.coins) !== before;
    const now = Date.now();
    if (res.seconds > 0 && (changed || now - lastTickEmit > 5000)) {
      lastTickEmit = now;
      commit();
    }
    return res;
  },

  /** 앱을 다시 켰을 때 자리비움 보상을 계산해 pendingOffline에 담습니다. */
  catchUpOffline(): void {
    const profile = activeProfile();
    if (!profile) return;
    const res = advanceIdle(profile, Date.now());
    if (res.seconds >= 60 && (res.coins >= 1 || res.xp >= 1)) {
      pendingOffline = { seconds: res.seconds, coins: res.coins, xp: res.xp };
    }
    commit();
  },

  dismissOffline(): void {
    pendingOffline = undefined;
    commit();
  },

  /** 새 아이 프로필 만들기 */
  createProfile(input: { name: string; emoji: string; color: Profile['color'] }): string {
    const profile = emptyProfile(input.name, input.emoji, input.color);
    save.profiles.push(profile);
    save.activeProfileId = profile.id;
    pendingOffline = undefined;
    commit();
    return profile.id;
  },

  switchProfile(id: string): void {
    const target = save.profiles.find((p) => p.id === id);
    if (!target) return;
    // 다른 아이로 돌아올 때 그 아이의 자리비움 보상을 정산합니다.
    save.activeProfileId = id;
    const res = advanceIdle(target, Date.now());
    pendingOffline =
      res.seconds >= 60 && (res.coins >= 1 || res.xp >= 1)
        ? { seconds: res.seconds, coins: res.coins, xp: res.xp }
        : undefined;
    pendingPetUnlocks = [];
    pendingOrnamentUnlocks = [];
    evaluateUnlocks(target);
    commit();
  },

  updateProfile(id: string, patch: Partial<Pick<Profile, 'name' | 'emoji' | 'color'>>): void {
    const profile = save.profiles.find((p) => p.id === id);
    if (!profile) return;
    if (patch.name !== undefined) {
      profile.name = patch.name.trim().slice(0, 12) || profile.name;
    }
    if (patch.emoji) profile.emoji = patch.emoji;
    if (patch.color) profile.color = patch.color;
    commit();
  },

  deleteProfile(id: string): boolean {
    if (save.profiles.length <= 1) return false;
    save.profiles = save.profiles.filter((p) => p.id !== id);
    if (save.activeProfileId === id) save.activeProfileId = save.profiles[0]?.id ?? null;
    commit();
    return true;
  },

  recordAnswer(cardId: string, correct: boolean): AnswerResult {
    const profile = activeProfile();
    const empty: AnswerResult = {
      levels: 0,
      stages: 0,
      coins: 0,
      xp: 0,
      levelBefore: 1,
      levelAfter: 1,
      stageBefore: 0,
      stageAfter: 0,
      reviewed: false,
    };
    if (!profile) return empty;
    rollDaily(profile);
    const levelBefore = levelInfo(profile.pet.xp).level;
    const stageBefore = stageOf(levelBefore);
    let coins = 0;
    let xp = 0;
    let reviewed = false;
    let unlockedOrnamentId: string | undefined;
    const perk = perkOf(profile.equipped);

    for (const deck of profile.decks) {
      const card = deck.cards.find((c) => c.id === cardId);
      if (!card) continue;
      card.seen += 1;
      if (correct) {
        card.correct += 1;
        if (card.wrong > 0) {
          card.wrong -= 1;
          profile.stats.daily.reviewedCorrect += 1;
          reviewed = true;
        }
      } else {
        card.wrong += 1;
      }
      break;
    }
    profile.stats.answered += 1;
    if (correct) {
      profile.stats.correct += 1;
      profile.totalCorrect += 1;
      coins = REWARD.coinCorrect;
      xp = REWARD.xpCorrect * (1 + perk.xp);
      profile.coins += coins;
      addXp(profile, xp);
      profile.bonds[profile.activeSpecies] = (profile.bonds[profile.activeSpecies] ?? 0) + 1;
      // 정답 누적 10개마다 트리 장식 1개 지급
      const targetEarned = Math.floor(profile.totalCorrect / ORNAMENT_STEP);
      while (profile.tree.earnedTotal < targetEarned) {
        const def = ornamentForEarnIndex(profile.tree.earnedTotal);
        profile.tree.inventory[def.id] = (profile.tree.inventory[def.id] ?? 0) + 1;
        profile.tree.earnedTotal += 1;
        unlockedOrnamentId = def.id;
        pendingOrnamentUnlocks.push({
          ornamentId: def.id,
          totalEarned: profile.tree.earnedTotal,
        });
      }
    }
    profile.stats.daily.answered += 1;
    if (correct) profile.stats.daily.correct += 1;
    // 날짜별 기록(부모님 리포트용, 최근 30일만 보관)
    const dayKey = profile.stats.daily.date;
    const history = (profile.stats.history ??= {});
    const entry = history[dayKey] ?? { a: 0, c: 0 };
    entry.a += 1;
    if (correct) entry.c += 1;
    history[dayKey] = entry;
    const keys = Object.keys(history).sort();
    if (keys.length > 30) {
      for (const stale of keys.slice(0, keys.length - 30)) delete history[stale];
    }
    evaluateUnlocks(profile);
    const levelAfter = levelInfo(profile.pet.xp).level;
    const stageAfter = stageOf(levelAfter);
    commit();
    return {
      levels: levelAfter - levelBefore,
      stages: stageAfter - stageBefore,
      coins,
      xp,
      levelBefore,
      levelAfter,
      stageBefore,
      stageAfter,
      reviewed,
      unlockedOrnamentId,
    };
  },

  finishSession(input: {
    correct: number;
    total: number;
    bestCombo: number;
    combo: number;
    deckIds: string[];
  }): SessionSummary | null {
    const profile = activeProfile();
    if (!profile) return null;
    rollDaily(profile);
    const levelBefore = levelInfo(profile.pet.xp).level;
    const stageBefore = stageOf(levelBefore);
    const perk = perkOf(profile.equipped);
    const perfect = input.total >= 4 && input.correct === input.total;
    let coins = 0;
    let xp = 0;
    if (input.correct > 0) {
      xp += REWARD.xpFinish;
      coins += Math.floor(input.combo / 3);
    }
    if (perfect) {
      coins += REWARD.coinPerfect;
      xp += REWARD.xpPerfect;
      profile.stats.daily.perfectSessions += 1;
      profile.stats.perfectRuns += 1;
    }
    const daily = profile.stats.daily;
    let dailyGoal = false;
    if (!daily.goalDone && daily.answered >= REWARD.dailyGoalQuestions) {
      daily.goalDone = true;
      dailyGoal = true;
      coins += REWARD.coinDailyGoal;
      xp += REWARD.xpDailyGoal;
    }
    coins = Math.round(coins * (1 + perk.coin));
    xp = xp * (1 + perk.xp);
    profile.coins += coins;
    addXp(profile, xp);
    profile.pet.satiety = Math.max(0, profile.pet.satiety - Math.max(0, input.correct) * 0.6);
    profile.stats.bestCombo = Math.max(profile.stats.bestCombo, input.bestCombo);
    evaluateUnlocks(profile);
    const levelAfter = levelInfo(profile.pet.xp).level;
    const stageAfter = stageOf(levelAfter);
    commit();
    return {
      correct: input.correct,
      total: input.total,
      coins,
      xp: Math.round(xp),
      perfect,
      dailyGoal,
      levelBefore,
      levelAfter,
      stageBefore,
      stageAfter,
      bestCombo: input.bestCombo,
    };
  },

  /** 오늘의 미션 보상 받기 */
  claimMission(missionId: string): { coin: number; xp: number } | null {
    const profile = activeProfile();
    if (!profile) return null;
    rollDaily(profile);
    const daily = profile.stats.daily;
    const mission = missionsForDate(daily.date).find((m) => m.id === missionId);
    if (!mission) return null;
    if (daily.missionsClaimed.includes(missionId)) return null;
    if (mission.progress(daily) < mission.target) return null;
    const reward = missionClaim(profile, mission);
    daily.missionsClaimed.push(missionId);
    evaluateUnlocks(profile);
    commit();
    return reward;
  },

  buyTreat(id: FoodId): boolean {
    const profile = activeProfile();
    if (!profile) return false;
    const food = FOODS.find((f) => f.id === id);
    if (!food || profile.coins < food.price) return false;
    profile.coins -= food.price;
    profile.treats[id] = (profile.treats[id] ?? 0) + 1;
    commit();
    return true;
  },

  feed(id: FoodId): boolean {
    const profile = activeProfile();
    if (!profile) return false;
    if ((profile.treats[id] ?? 0) <= 0) return false;
    const food = FOODS.find((f) => f.id === id);
    if (!food) return false;
    rollDaily(profile);
    profile.treats[id] -= 1;
    profile.pet.satiety = Math.min(100, profile.pet.satiety + food.satiety);
    addXp(profile, food.xp * (1 + perkOf(profile.equipped).xp));
    profile.stats.daily.treatsGiven += 1;
    profile.bonds[profile.activeSpecies] = (profile.bonds[profile.activeSpecies] ?? 0) + 1;
    evaluateUnlocks(profile);
    commit();
    return true;
  },

  buyItem(itemId: string): boolean {
    const profile = activeProfile();
    if (!profile) return false;
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item || profile.owned[itemId] || profile.coins < item.price) return false;
    profile.coins -= item.price;
    profile.owned[itemId] = true;
    // 구매하면 바로 착용합니다.
    profile.equipped[item.slot] = itemId;
    commit();
    return true;
  },

  equip(slot: Slot, itemId: string | null): void {
    const profile = activeProfile();
    if (!profile) return;
    if (itemId === null) {
      delete profile.equipped[slot];
      commit();
      return;
    }
    if (!profile.owned[itemId]) return;
    profile.equipped[slot] = itemId;
    commit();
  },

  setTheme(theme: RoomTheme): void {
    const profile = activeProfile();
    if (!profile) return;
    profile.theme = theme;
    commit();
  },

  /** 도감에서 친구 모습으로 바꾸기 */
  setSpecies(speciesId: string): boolean {
    const profile = activeProfile();
    if (!profile) return false;
    if (!profile.unlockedPets.includes(speciesId)) return false;
    profile.activeSpecies = speciesId;
    commit();
    return true;
  },

  /** 추천 단어장 하나를 추가하고 새 단어장 id를 돌려줍니다. */
  addPresetDeck(presetId: string): string | null {
    const profile = activeProfile();
    const preset = presetById(presetId);
    if (!profile || !preset) return null;
    if (profile.decks.some((deck) => deck.presetId === presetId)) {
      return profile.decks.find((deck) => deck.presetId === presetId)?.id ?? null;
    }
    const deck = newDeck({
      name: preset.name,
      emoji: preset.emoji,
      color: preset.color,
      presetId: preset.id,
      cards: preset.cards.map((card) => newCard(card.type, card.prompt, card.answer)),
    });
    profile.decks.unshift(deck);
    evaluateUnlocks(profile);
    commit();
    return deck.id;
  },

  /** 새 친구 알림 하나 닫기 */
  dismissPetUnlock(): void {
    pendingPetUnlocks = pendingPetUnlocks.slice(1);
    commit();
  },

  /** 도감 완성 보상 알림 닫기 */
  dismissDexReward(): void {
    pendingDexReward = false;
    commit();
  },

  /** 다른 기기에서 받은 저장 파일로 교체 (사진은 기기에 있던 것 유지) */
  replaceSave(file: SaveFile): void {
    const localPhotos = new Map<string, string>();
    for (const profile of save.profiles) {
      for (const deck of profile.decks) {
        if (deck.photo) localPhotos.set(`${profile.id}:${deck.id}`, deck.photo);
      }
    }
    const profiles = (file.profiles ?? []).map(normalizeProfile).map((profile) => ({
      ...profile,
      decks: profile.decks.map((deck) => ({
        ...deck,
        photo: deck.photo ?? localPhotos.get(`${profile.id}:${deck.id}`),
      })),
    }));
    const active =
      profiles.find((p) => p.id === file.activeProfileId)?.id ?? profiles[0]?.id ?? null;
    save = {
      version: 2,
      settings: { ...save.settings, ...(file.settings ?? {}) },
      activeProfileId: active,
      profiles,
      savedAt: file.savedAt ?? Date.now(),
    };
    pendingOffline = undefined;
    pendingPetUnlocks = [];
    commit();
    saveNow();
  },

  /** 배틀 결과 반영 */
  finishBattle(input: { enemyId: string; won: boolean }): { coin: number; xp: number; firstClear: boolean } | null {
    const profile = activeProfile();
    if (!profile) return null;
    const enemy = ENEMIES.find((e) => e.id === input.enemyId) ?? ENEMIES[0];
    const firstClear = input.won && !profile.stats.defeated.includes(enemy.id);
    const reward = battleReward(enemy, input.won, firstClear);
    profile.coins += reward.coin;
    addXp(profile, reward.xp);
    if (input.won) {
      profile.stats.battleWins += 1;
      profile.stats.weekWins += 1;
      if (firstClear) profile.stats.defeated.push(enemy.id);
      profile.bonds[profile.activeSpecies] = (profile.bonds[profile.activeSpecies] ?? 0) + 4;
    } else {
      profile.bonds[profile.activeSpecies] = (profile.bonds[profile.activeSpecies] ?? 0) + 1;
    }
    evaluateUnlocks(profile);
    commit();
    return { ...reward, firstClear };
  },

  addDeck(deck: Deck): void {
    const profile = activeProfile();
    if (!profile) return;
    profile.decks.unshift(deck);
    commit();
  },

  updateDeck(id: string, patch: Partial<Omit<Deck, 'id'>>): void {
    const deck = activeProfile()?.decks.find((d) => d.id === id);
    if (!deck) return;
    Object.assign(deck, patch);
    commit();
  },

  deleteDeck(id: string): void {
    const profile = activeProfile();
    if (!profile) return;
    profile.decks = profile.decks.filter((d) => d.id !== id);
    commit();
  },

  addCards(deckId: string, cards: Card[]): void {
    const profile = activeProfile();
    if (!profile) return;
    const deck = profile.decks.find((d) => d.id === deckId);
    if (!deck) return;
    rollDaily(profile);
    deck.cards.push(...cards);
    profile.stats.daily.cardsAdded += cards.length;
    evaluateUnlocks(profile);
    commit();
  },

  updateCard(deckId: string, cardId: string, patch: Partial<Card>): void {
    const deck = activeProfile()?.decks.find((d) => d.id === deckId);
    const card = deck?.cards.find((c) => c.id === cardId);
    if (!card) return;
    Object.assign(card, patch);
    commit();
  },

  deleteCard(deckId: string, cardId: string): void {
    const profile = activeProfile();
    if (!profile) return;
    const deck = profile.decks.find((d) => d.id === deckId);
    if (!deck) return;
    deck.cards = deck.cards.filter((c) => c.id !== cardId);
    commit();
  },

  renamePet(name: string): void {
    const profile = activeProfile();
    if (!profile) return;
    const safe = name.trim().slice(0, 12) || '모찌';
    profile.pet.name = safe;
    commit();
  },

  setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
    save.settings[key] = value;
    commit();
  },

  /** 진행을 직접 조정합니다(테스트/디버그용). */
  grant(coins: number, xp = 0): void {
    const profile = activeProfile();
    if (!profile) return;
    profile.coins += coins;
    profile.pet.xp += xp;
    commit();
  },

  /** 현재 아이의 기록만 초기화 */
  resetProfile(): void {
    const index = save.profiles.findIndex((p) => p.id === save.activeProfileId);
    if (index < 0) return;
    const fresh = emptyProfile(save.profiles[index].name, save.profiles[index].emoji, save.profiles[index].color);
    fresh.id = save.profiles[index].id;
    save.profiles[index] = fresh;
    pendingOffline = undefined;
    pendingPetUnlocks = [];
    commit();
  },

  /** 기기 전체(모든 아이) 초기화 */
  resetAll(): void {
    save = emptySave();
    pendingOffline = undefined;
    pendingPetUnlocks = [];
    pendingDexReward = false;
    pendingOrnamentUnlocks = [];
    commit();
    saveNow();
  },

  placeOrnament(slotId: string, ornamentId: string): boolean {
    const profile = activeProfile();
    if (!profile) return false;
    const slot = slotById(slotId);
    const def = ornamentById(ornamentId);
    if (!slot || !def || slot.kind !== def.kind) return false;
    // 이미 같은 슬롯에 같은 장식이 있으면 그대로 둠
    if (profile.tree.placed[slotId] === ornamentId) return true;
    // 다른 슬롯에서 사용 중인 수량을 제외한 남은 수량 확인
    const prevInSlot = profile.tree.placed[slotId];
    if (prevInSlot) delete profile.tree.placed[slotId];
    const avail = availableCountOf(profile.tree, ornamentId);
    if (avail <= 0) {
      if (prevInSlot) profile.tree.placed[slotId] = prevInSlot;
      return false;
    }
    profile.tree.placed[slotId] = ornamentId;
    commit();
    return true;
  },

  removeOrnament(slotId: string): void {
    const profile = activeProfile();
    if (!profile || !profile.tree.placed[slotId]) return;
    delete profile.tree.placed[slotId];
    commit();
  },

  moveOrnament(fromSlotId: string, toSlotId: string): boolean {
    const profile = activeProfile();
    if (!profile || fromSlotId === toSlotId) return false;
    const fromSlot = slotById(fromSlotId);
    const toSlot = slotById(toSlotId);
    const movingId = profile.tree.placed[fromSlotId];
    if (!fromSlot || !toSlot || !movingId) return false;
    if (fromSlot.kind !== toSlot.kind) return false;
    const targetId = profile.tree.placed[toSlotId];
    profile.tree.placed[toSlotId] = movingId;
    if (targetId) {
      profile.tree.placed[fromSlotId] = targetId;
    } else {
      delete profile.tree.placed[fromSlotId];
    }
    commit();
    return true;
  },

  autoDecorateTree(): number {
    const profile = activeProfile();
    if (!profile) return 0;
    let added = 0;
    for (const slot of TREE_SLOTS) {
      if (profile.tree.placed[slot.id]) continue;
      // 해당 슬롯 종류에 맞는 보유 장식 중 남은 것을 찾음
      const candidate = Object.keys(profile.tree.inventory).find((id) => {
        const def = ornamentById(id);
        return def && def.kind === slot.kind && availableCountOf(profile.tree, id) > 0;
      });
      if (candidate) {
        profile.tree.placed[slot.id] = candidate;
        added += 1;
      }
    }
    if (added > 0) commit();
    return added;
  },

  clearTree(): void {
    const profile = activeProfile();
    if (!profile) return;
    profile.tree.placed = {};
    commit();
  },

  setTreeTheme(theme: TreeTheme): void {
    const profile = activeProfile();
    if (!profile) return;
    profile.tree.theme = theme;
    commit();
  },

  dismissOrnamentUnlock(): void {
    pendingOrnamentUnlocks = pendingOrnamentUnlocks.slice(1);
    commit();
  },

  exportJson(): string {
    return JSON.stringify(save, null, 2);
  },

  importJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as SaveFile & Partial<Profile>;
      if (parsed && Array.isArray((parsed as SaveFile).profiles)) {
        const incoming = parsed.profiles.map(normalizeProfile);
        // 다른 기기 기록을 합칩니다. 같은 아이는 가져온 기록으로 바꾸고, 이 기기에만 있는 아이는 그대로 둔어요.
        const merged = [...save.profiles];
        for (const profile of incoming) {
          const index = merged.findIndex((p) => p.id === profile.id);
          if (index >= 0) merged[index] = profile;
          else merged.push(profile);
        }
        const keepActive = merged.some((p) => p.id === save.activeProfileId);
        save = {
          version: 2,
          settings: save.settings,
          activeProfileId: keepActive ? save.activeProfileId : merged[0]?.id ?? null,
          profiles: merged,
        };
        pendingOffline = undefined;
        commit();
        saveNow();
        return true;
      }
      // v1(단일 프로필) 백업 파일도 받아줍니다.
      if (parsed && parsed.pet && Array.isArray(parsed.decks)) {
        save = migrateLegacy(raw, emptySave());
        commit();
        saveNow();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },
};

export { uid };
export { missionsForDate };

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveNow();
    else actions.catchUpOffline();
  });
}
