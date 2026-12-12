import type { QuizMode } from './game/quiz';

export type TabName = 'home' | 'study' | 'ornaments' | 'settings';

export type Route =
  | { name: 'home' }
  | { name: 'study' }
  | { name: 'deck'; deckId: string }
  | { name: 'import'; deckId?: string }
  | { name: 'quiz'; deckIds: string[]; count: number; mode?: QuizMode }
  | { name: 'ornaments' }
  | { name: 'settings' }
  | { name: 'report'; childId?: string }
  | { name: 'parent' }
  | { name: 'profiles' };

export const TABS: { name: TabName; label: string; emoji: string }[] = [
  { name: 'home', label: '트리', emoji: '🎄' },
  { name: 'study', label: '공부', emoji: '📚' },
  { name: 'ornaments', label: '장식함', emoji: '🎁' },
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
    case 'ornaments':
      return 'ornaments';
    case 'settings':
    case 'report':
    case 'parent':
    case 'profiles':
      return 'settings';
  }
}
