import { SHOP_ITEMS_ALL } from './data.ts';
import type { MissionDef } from './data.ts';
import type { EquippedMap, Profile } from './types.ts';

export const LEVEL_MAX = 30;
export const STAGE_LEVELS = [1, 3, 5, 8, 12];
export const STAGE_NAMES = ['알', '아기', '어린이', '청소년', '어른'];
export const STAGE_SHORT = ['알', '아기', '어린이', '청소년', '어른'];
export const IDLE_CAP_SEC = 8 * 3600;
const SATIETY_DECAY = 100 / (10 * 3600);

export const REWARD = {
  xpCorrect: 10,
  coinCorrect: 6,
  xpFinish: 6,
  coinPerfect: 24,
  xpPerfect: 20,
  coinDailyGoal: 60,
  xpDailyGoal: 30,
  dailyGoalQuestions: 20,
};

export function xpNeed(level: number): number {
  return 25 + level * 12;
}

export function levelInfo(xp: number) {
  let level = 1;
  let rest = Math.max(0, xp);
  let need = xpNeed(level);
  while (rest >= need && level < LEVEL_MAX) {
    rest -= need;
    level += 1;
    need = xpNeed(level);
  }
  if (level >= LEVEL_MAX) rest = Math.min(rest, need);
  return { level, into: rest, need, progress: Math.min(1, rest / need) };
}

export function stageOf(level: number): number {
  let stage = 0;
  for (let i = 0; i < STAGE_LEVELS.length; i++) if (level >= STAGE_LEVELS[i]) stage = i;
  return stage;
}

export function nextStageLevel(level: number): number | null {
  for (const l of STAGE_LEVELS) if (level < l) return l;
  return null;
}

export type PerkTotals = { idle: number; coin: number; xp: number };

export function perkOf(equipped: EquippedMap): PerkTotals {
  const total: PerkTotals = { idle: 0, coin: 0, xp: 0 };
  for (const slot of Object.keys(equipped) as (keyof EquippedMap)[]) {
    const id = equipped[slot];
    if (!id) continue;
    const item = SHOP_ITEMS_ALL.find((i) => i.id === id);
    if (!item) continue;
    total.idle += item.perk.idle ?? 0;
    total.coin += item.perk.coin ?? 0;
    total.xp += item.perk.xp ?? 0;
  }
  return total;
}

export function satietyFactor(satiety: number): number {
  if (satiety <= 0.5) return 0.1;
  if (satiety < 20) return 0.4;
  if (satiety < 50) return 0.75;
  return 1;
}

/** 초당 자리비움 보상 */
export function idleRates(state: Profile) {
  const { level } = levelInfo(state.pet.xp);
  const stage = stageOf(level);
  const perk = perkOf(state.equipped);
  const stageMult = 1 + stage * 0.55;
  const sat = satietyFactor(state.pet.satiety);
  return {
    coins: 0.0035 * stageMult * (1 + perk.idle + perk.coin) * sat,
    xp: 0.0018 * stageMult * (1 + perk.idle + perk.xp) * sat,
  };
}

export interface IdleResult {
  coins: number;
  xp: number;
  seconds: number;
  capped: boolean;
}

/** 지난 시간만큼 모찌를 돌봅니다. state를 직접 변경합니다. */
export function advanceIdle(state: Profile, now: number, capSeconds = IDLE_CAP_SEC): IdleResult {
  const raw = Math.max(0, (now - state.lastTick) / 1000);
  const seconds = Math.min(raw, capSeconds);
  state.lastTick = now;
  if (seconds < 1) {
    state.pet.satiety = Math.max(0, state.pet.satiety - raw * SATIETY_DECAY);
    return { coins: 0, xp: 0, seconds: 0, capped: false };
  }
  const rates = idleRates(state);
  const coins = rates.coins * seconds;
  const xp = rates.xp * seconds;
  state.coins += coins;
  state.pet.xp += xp;
  state.pet.satiety = Math.max(0, state.pet.satiety - raw * SATIETY_DECAY);
  return { coins, xp, seconds, capped: raw > capSeconds };
}

export function todayStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysBetween(a: string, b: string): number {
  const da = new Date(`${a}T00:00:00`);
  const db = new Date(`${b}T00:00:00`);
  return Math.round((db.getTime() - da.getTime()) / 86400000);
}

/** 이번 주 월요일 날짜(Y-M-D)를 주간 키로 사용합니다. */
export function weekStartKey(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=일요일
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return todayStr(d);
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}시간 ${m}분`;
  if (m > 0) return `${m}분`;
  return `${s}초`;
}

export function formatNumber(n: number): string {
  return Math.floor(n).toLocaleString('ko-KR');
}

/** 일일 미션 보상을 적용합니다. */
export function missionClaim(profile: Profile, mission: MissionDef): { coin: number; xp: number } {
  const perk = perkOf(profile.equipped);
  const coin = Math.round(mission.coin * (1 + perk.coin));
  const xp = Math.round(mission.xp * (1 + perk.xp));
  profile.coins += coin;
  profile.pet.xp += xp;
  return { coin, xp };
}
