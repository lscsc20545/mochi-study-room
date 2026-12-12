import type { TreeState, TreeTheme } from './types';

/** 정답 몇 개마다 장식 1개를 지급할지 */
export const ORNAMENT_STEP = 10;

export type OrnamentSlotKind = 'top' | 'branch' | 'base';

export interface OrnamentDef {
  id: string;
  name: string;
  kind: OrnamentSlotKind;
  color: string;
  accent: string;
  desc: string;
}

export interface TreeSlot {
  id: string;
  kind: OrnamentSlotKind;
  /** 캔버스 정규화 좌표 (0..1) */
  x: number;
  y: number;
  label: string;
}

export interface TreeStageInfo {
  stage: number;
  name: string;
  minPlaced: number;
  desc: string;
}

export interface TreeThemeInfo {
  id: TreeTheme;
  name: string;
  desc: string;
  minEarned: number;
}

/**
 * 20종 크리스마스 트리 장식.
 * 정답 10개마다 이 순서대로 새 장식을 하나씩 획득합니다.
 * 20종을 모두 모은 뒤에는 순환하며 추가 수량을 얻습니다.
 */
export const ORNAMENTS: OrnamentDef[] = [
  { id: 'red-ball', name: '빨간 방울', kind: 'branch', color: '#ef4444', accent: '#fecaca', desc: '반짝이는 클래식 빨간 오너먼트' },
  { id: 'gold-ball', name: '황금 방울', kind: 'branch', color: '#f59e0b', accent: '#fef08a', desc: '따뜻하게 빛나는 황금빛 방울' },
  { id: 'candy-cane', name: '사탕 지팡이', kind: 'branch', color: '#f8fafc', accent: '#ef4444', desc: '달콤한 빨간 줄무늬 지팡이' },
  { id: 'gold-star', name: '황금 별', kind: 'top', color: '#fbbf24', accent: '#fef9c3', desc: '트리 꼭대기를 밝히는 큰 별' },
  { id: 'red-ribbon', name: '빨간 리본', kind: 'branch', color: '#e11d48', accent: '#fda4af', desc: '예쁘게 묶은 벨벳 리본' },
  { id: 'gold-bell', name: '황금 종', kind: 'branch', color: '#eab308', accent: '#fef08a', desc: '딸랑딸랑 맑은 소리가 날 것 같은 종' },
  { id: 'gift-red', name: '빨간 선물', kind: 'base', color: '#dc2626', accent: '#fde047', desc: '트리 아래 놓는 첫 번째 선물상자' },
  { id: 'mint-ball', name: '민트 방울', kind: 'branch', color: '#2dd4bf', accent: '#ccfbf1', desc: '상쾌한 겨울 민트색 방울' },
  { id: 'snowflake', name: '눈꽃 결정', kind: 'branch', color: '#bae6fd', accent: '#ffffff', desc: '하얀 얼음 결정 장식' },
  { id: 'gingerbread', name: '진저브레드', kind: 'branch', color: '#b45309', accent: '#fde68a', desc: '웃고 있는 귀여운 쿠키 친구' },
  { id: 'snowman', name: '꼬마 눈사람', kind: 'branch', color: '#f8fafc', accent: '#fb923c', desc: '당근 코를 단 작은 눈사람' },
  { id: 'gift-green', name: '초록 선물', kind: 'base', color: '#16a34a', accent: '#fef08a', desc: '노란 리본이 묶인 초록 선물상자' },
  { id: 'pink-ball', name: '분홍 방울', kind: 'branch', color: '#f472b6', accent: '#fce7f3', desc: '사랑스러운 파스텔 핑크 방울' },
  { id: 'stocking', name: '산타 양말', kind: 'branch', color: '#dc2626', accent: '#f8fafc', desc: '선물을 기다리는 빨간 양말' },
  { id: 'rudolph', name: '루돌프', kind: 'branch', color: '#92400e', accent: '#ef4444', desc: '빨간 코가 반짝이는 순록 장식' },
  { id: 'snow-crown', name: '눈꽃 왕관', kind: 'top', color: '#7dd3fc', accent: '#ffffff', desc: '얼음 보석이 빛나는 꼭대기 왕관' },
  { id: 'heart', name: '하트 장식', kind: 'branch', color: '#fb7185', accent: '#ffe4e6', desc: '따뜻한 마음을 담은 하트' },
  { id: 'teddy', name: '곰인형', kind: 'branch', color: '#a16207', accent: '#fef3c7', desc: '포근한 갈색 곰인형 오너먼트' },
  { id: 'gift-purple', name: '보라 선물', kind: 'base', color: '#9333ea', accent: '#f5d0fe', desc: '반짝이 리본의 보라색 선물상자' },
  { id: 'angel-ribbon', name: '천사 리본', kind: 'top', color: '#f43f5e', accent: '#fef08a', desc: '화려하게 빛나는 꼭대기 리본' },
];

export const TREE_SLOTS: TreeSlot[] = [
  // 꼭대기 (1)
  { id: 'top-1', kind: 'top', x: 0.5, y: 0.14, label: '꼭대기' },
  // 상단 가지 (2)
  { id: 'b-1', kind: 'branch', x: 0.44, y: 0.30, label: '위 왼쪽' },
  { id: 'b-2', kind: 'branch', x: 0.56, y: 0.32, label: '위 오른쪽' },
  // 중단 가지 (4)
  { id: 'b-3', kind: 'branch', x: 0.36, y: 0.44, label: '가운데 왼쪽' },
  { id: 'b-4', kind: 'branch', x: 0.49, y: 0.43, label: '가운데 중앙' },
  { id: 'b-5', kind: 'branch', x: 0.63, y: 0.45, label: '가운데 오른쪽' },
  { id: 'b-6', kind: 'branch', x: 0.41, y: 0.55, label: '중하단 왼쪽' },
  // 하단 가지 (6)
  { id: 'b-7', kind: 'branch', x: 0.56, y: 0.56, label: '중하단 오른쪽' },
  { id: 'b-8', kind: 'branch', x: 0.29, y: 0.65, label: '아래 왼쪽' },
  { id: 'b-9', kind: 'branch', x: 0.44, y: 0.67, label: '아래 중앙좌' },
  { id: 'b-10', kind: 'branch', x: 0.58, y: 0.68, label: '아래 중앙우' },
  { id: 'b-11', kind: 'branch', x: 0.71, y: 0.65, label: '아래 오른쪽' },
  { id: 'b-12', kind: 'branch', x: 0.50, y: 0.74, label: '아래 정중앙' },
  // 트리 아래 선물 (3)
  { id: 'base-1', kind: 'base', x: 0.27, y: 0.86, label: '왼쪽 선물' },
  { id: 'base-2', kind: 'base', x: 0.50, y: 0.88, label: '가운데 선물' },
  { id: 'base-3', kind: 'base', x: 0.73, y: 0.86, label: '오른쪽 선물' },
];

export const TREE_STAGES: TreeStageInfo[] = [
  { stage: 0, name: '아기 전나무', minPlaced: 0, desc: '첫 장식을 달아 트리를 꾸며 보세요' },
  { stage: 1, name: '반짝이는 트리', minPlaced: 3, desc: '따뜻한 노란 전구가 켜졌어요' },
  { stage: 2, name: '눈꽃 트리', minPlaced: 6, desc: '하얀 눈이 내리고 가지에 눈이 쌓여요' },
  { stage: 3, name: '축제의 트리', minPlaced: 10, desc: '알록달록 오색 불빛이 반짝여요' },
  { stage: 4, name: '마법의 트리', minPlaced: 14, desc: '황금 오로라와 별빛이 트리를 감싸요' },
];

export const TREE_THEMES: TreeThemeInfo[] = [
  { id: 'midnight', name: '겨울 밤하늘', desc: '별이 총총한 고요한 겨울 밤', minEarned: 0 },
  { id: 'snowy', name: '눈 오는 숲', desc: '하얀 눈이 소복이 쌓인 숲속', minEarned: 3 },
  { id: 'cozy', name: '따뜻한 거실', desc: '포근한 벽난로 빛이 감도는 방', minEarned: 6 },
  { id: 'aurora', name: '오로라 밤', desc: '초록과 보라빛 오로라가 춤추는 밤', minEarned: 10 },
];

export function ornamentById(id: string): OrnamentDef | undefined {
  return ORNAMENTS.find((o) => o.id === id);
}

export function slotById(id: string): TreeSlot | undefined {
  return TREE_SLOTS.find((s) => s.id === id);
}

export function placedCountOf(tree: TreeState): number {
  return Object.keys(tree.placed).filter((slotId) => Boolean(tree.placed[slotId])).length;
}

export function treeStageOf(placedCount: number): TreeStageInfo {
  let current = TREE_STAGES[0];
  for (const s of TREE_STAGES) {
    if (placedCount >= s.minPlaced) current = s;
  }
  return current;
}

export function nextTreeStageOf(placedCount: number): TreeStageInfo | null {
  for (const s of TREE_STAGES) {
    if (placedCount < s.minPlaced) return s;
  }
  return null;
}

/** 현재 슬롯에 이미 배치된 수량을 제외한 남은(배치 가능한) 수량 */
export function availableCountOf(tree: TreeState, ornamentId: string): number {
  const owned = tree.inventory[ornamentId] ?? 0;
  let used = 0;
  for (const placedId of Object.values(tree.placed)) {
    if (placedId === ornamentId) used += 1;
  }
  return Math.max(0, owned - used);
}

/** 정답 누적 수에 따른 다음 장식 진행도 */
export function ornamentProgressOf(totalCorrect: number): {
  current: number;
  target: number;
  remaining: number;
  ratio: number;
} {
  const current = totalCorrect % ORNAMENT_STEP;
  return {
    current,
    target: ORNAMENT_STEP,
    remaining: ORNAMENT_STEP - current,
    ratio: current / ORNAMENT_STEP,
  };
}

/** earnedIndex(0-based)번째로 지급할 장식 결정 */
export function ornamentForEarnIndex(earnedIndex: number): OrnamentDef {
  return ORNAMENTS[earnedIndex % ORNAMENTS.length];
}

export function emptyTree(name?: string): TreeState {
  return {
    inventory: {},
    placed: {},
    earnedTotal: 0,
    theme: 'midnight',
    name,
  };
}
