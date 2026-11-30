import type { QuizMode } from './game/quiz';

export type TabName = 'home' | 'study' | 'collection' | 'shop' | 'settings';

export type Route =
  | { name: 'home' }
  | { name: 'study' }
  | { name: 'deck'; deckId: string }
  | { name: 'import'; deckId?: string }
  | { name: 'quiz'; deckIds: string[]; count: number; mode?: QuizMode }
  | { name: 'collection' }
  | { name: 'battle' }
  | { name: 'shop' }
  | { name: 'settings' }
  | { name: 'report'; childId?: string }
  | { name: 'parent' }
  | { name: 'profiles' };

export const TABS: { name: TabName; label: string; emoji: string }[] = [
  { name: 'home', label: '모찌방', emoji: '🏠' },
  { name: 'study', label: '공부', emoji: '📚' },
  { name: 'collection', label: '도감', emoji: '🐾' },
  { name: 'shop', label: '상점', emoji: '🛍️' },
  { name: 'settings', label: '설정', emoji: '⚙️' },
];

export function currentTab(route: Route): TabName {
  switch (route.name) {
    case 'home':
      return 'home';
    case 'study':
    case 'deck':
    case 'import':
    case 'quiz':
      return 'study';
    case 'collection':
      return 'collection';
    case 'battle':
      return 'collection';
    case 'shop':
      return 'shop';
    case 'settings':
    case 'report':
    case 'parent':
    case 'profiles':
      return 'settings';
  }
}
