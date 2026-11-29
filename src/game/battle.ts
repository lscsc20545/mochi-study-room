import { levelInfo } from './engine.ts';
import { bondBonus, bondStars, speciesById, typeMultiplier, type PetSpecies, type PetType } from './pets.ts';
import type { Profile } from './types.ts';

export interface Enemy {
  id: string;
  name: string;
  kind: string;
  type: PetType;
  /** 도감 종족의 모습을 빌려 그립니다 */
  lookId: string;
  stage: number;
  hp: number;
  atk: number;
  def: number;
  intro: string;
  coin: number;
  xp: number;
}

/** 숙제에서 태어난 장난꾸러기들 (문제를 풀어 물리칩니다) */
export const ENEMIES: Enemy[] = [
  {
    id: 'dictation',
    name: '받아쓰기 슬라임',
    kind: '낱말을 삼켜 버리는 슬라임',
    type: '풀',
    lookId: 'saessak',
    stage: 2,
    hp: 56,
    atk: 8,
    def: 2,
    intro: '내가 낱말을 다 먹어 버릴 거야!',
    coin: 22,
    xp: 18,
  },
  {
    id: 'mathgoblin',
    name: '수학 고블린',
    kind: '숫자를 섞어 버리는 고블린',
    type: '불',
    lookId: 'ryong',
    stage: 3,
    hp: 84,
    atk: 11,
    def: 4,
    intro: '3 더하기 5는… 35지! 하하!',
    coin: 36,
    xp: 28,
  },
  {
    id: 'wrongghost',
    name: '오답 유령',
    kind: '틀린 답을 먹고 자라는 유령',
    type: '달',
    lookId: 'bodeul',
    stage: 4,
    hp: 104,
    atk: 13,
    def: 5,
    intro: '또 틀렸네~ 그 답은 내 거야.',
    coin: 50,
    xp: 38,
  },
  {
    id: 'homeworkking',
    name: '숙제왕',
    kind: '숙제 더미에서 태어난 보스',
    type: '별',
    lookId: 'wangbyeol',
    stage: 4,
    hp: 146,
    atk: 16,
    def: 7,
    intro: '이 방의 숙제는 모두 내 것이다!',
    coin: 75,
    xp: 55,
  },
];

export function enemyById(id: string): Enemy {
  return ENEMIES.find((enemy) => enemy.id === id) ?? ENEMIES[0];
}

export interface Fighter {
  name: string;
  type: PetType;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  level: number;
  moves: [string, string];
}

export function playerFighter(profile: Profile): Fighter {
  const species: PetSpecies = speciesById(profile.activeSpecies);
  const level = Math.max(1, levelInfo(profile.pet.xp).level);
  const stars = bondStars(profile.bonds[species.id] ?? 0);
  const boost = 1 + bondBonus(stars);
  const maxHp = Math.round((species.battle.hp + level * 4.5) * boost);
  return {
    name: species.name,
    type: species.type,
    hp: maxHp,
    maxHp,
    atk: Math.round((species.battle.atk + level * 0.9) * boost * 10) / 10,
    def: Math.round((species.battle.def + level * 0.4) * boost * 10) / 10,
    level,
    moves: species.battle.moves,
  };
}

export function enemyFighter(enemy: Enemy, playerLevel: number): Fighter {
  const hp = Math.round(enemy.hp + playerLevel * 3.2);
  return {
    name: enemy.name,
    type: enemy.type,
    hp,
    maxHp: hp,
    atk: enemy.atk + playerLevel * 0.7,
    def: enemy.def + playerLevel * 0.3,
    level: Math.max(1, Math.round(playerLevel * 0.9)),
    moves: ['장난치기', '숙제 마법'],
  };
}

export interface DamageInfo {
  amount: number;
  typeMult: number;
  move: string;
}

export function rollDamage(
  attacker: Fighter,
  defender: Fighter,
  moveIndex: number,
  combo: number,
): DamageInfo {
  const move = attacker.moves[Math.min(moveIndex, attacker.moves.length - 1)];
  const typeMult = typeMultiplier(attacker.type, defender.type);
  const comboBonus = 1 + Math.min(0.5, combo * 0.1);
  const base = attacker.atk * (moveIndex === 1 ? 1.3 : 1) * comboBonus;
  const variance = 0.88 + Math.random() * 0.24;
  const raw = base * typeMult * variance - defender.def * 0.5;
  return { amount: Math.max(1, Math.round(raw)), typeMult, move };
}

/** 배틀 결과 보상 */
export function battleReward(enemy: Enemy, won: boolean, firstClear: boolean) {
  if (!won) return { coin: 0, xp: Math.round(enemy.xp * 0.25) };
  return { coin: Math.round(enemy.coin * (firstClear ? 1.5 : 1)), xp: enemy.xp };
}

export function typeLabel(type: PetType): string {
  return type;
}
