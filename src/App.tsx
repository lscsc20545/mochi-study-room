import { useEffect, useState } from 'react';
import { actions, useGame } from './game/store';
import { configureAudio, playSfx, startMusic, stopMusic } from './audio';
import { TABS, currentTab, type Route } from './routes';
import { HomeScreen } from './screens/HomeScreen';
import { StudyScreen } from './screens/StudyScreen';
import { DeckScreen } from './screens/DeckScreen';
import { ImportScreen } from './screens/ImportScreen';
import { QuizScreen } from './screens/QuizScreen';
import { OrnamentsScreen } from './screens/OrnamentsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ReportScreen } from './screens/ReportScreen';
import { ParentScreen } from './screens/ParentScreen';
import { ProfilesScreen } from './screens/ProfilesScreen';
import { ToastProvider } from './components/Toast';
import { Modal } from './components/Modal';
import { OrnamentIcon } from './components/TreeCanvas';
import { ProfileAvatar } from './components/ProfileAvatar';
import { ornamentById, ornamentProgressOf } from './game/tree';
import { initCloud } from './game/cloud';

function titleFor(route: Route, deckName?: string): { title: string; sub: string } {
  switch (route.name) {
    case 'home':
      return { title: '크리스마스 공부 트리', sub: '10개 맞히면 트리 장식을 얻어요' };
    case 'study':
      return { title: '공부하기', sub: '단어장을 고르고 퀴즈를 풀어요' };
    case 'deck':
      return { title: deckName ?? '단어장', sub: '카드를 확인하고 고쳐요' };
    case 'import':
      return { title: '사진으로 만들기', sub: '찍은 사진을 카드로 바꿔요' };
    case 'quiz':
      return { title: '공부 중', sub: '정답 10개마다 장식 1개!' };
    case 'ornaments':
      return { title: '장식함', sub: '모은 장식과 트리 테마를 확인해요' };
    case 'settings':
      return { title: '설정', sub: '기록과 소리를 관리해요' };
    case 'report':
      return { title: '부모님 리포트', sub: '아이의 이번 주 학습 기록' };
    case 'parent':
      return { title: '부모님 리포트', sub: '전체 아이의 학습 현황' };
    case 'profiles':
      return { title: '아이 프로필', sub: '아이마다 따로 관리해요' };
  }
}

export default function App() {
  const game = useGame();
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const go = (next: Route) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    void initCloud();
  }, []);

  useEffect(() => {
    configureAudio({ sound: game.settings.sound, music: game.settings.music });
  }, [game.settings.sound, game.settings.music]);

  useEffect(() => {
    const unlock = () => {
      if (game.settings.music) startMusic();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    const onVisibility = () => {
      if (document.hidden) stopMusic();
      else if (game.settings.music) startMusic();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [game.settings.music]);

  const deck = route.name === 'deck' ? game.decks.find((d) => d.id === route.deckId) : undefined;
  const { title, sub } = titleFor(route, deck?.name);
  const tab = currentTab(route);
  const forceProfiles = game.profileCount === 0;
  const showTabs = route.name !== 'quiz' && !forceProfiles;
  const progress = ornamentProgressOf(game.totalCorrect);

  return (
    <ToastProvider>
      <div className="app">
        <header className="topbar">
          <div className="grow">
            <div className="title">{forceProfiles || route.name === 'profiles' ? '아이 프로필' : title}</div>
            <div className="tiny dim">
              {forceProfiles ? '먼저 이름을 정해 주세요' : route.name === 'profiles' ? '아이마다 따로 관리해요' : sub}
            </div>
          </div>
          {!forceProfiles && (
            <div className="row" style={{ gap: 6 }}>
              <span className="chip gold" title="다음 장식까지 정답 진행도">
                🎄 {progress.current}/{progress.target}
              </span>
              <button
                className={`profile-chip ${route.name === 'profiles' ? 'on' : ''}`}
                onClick={() => {
                  playSfx('tap');
                  go({ name: 'profiles' });
                }}
                aria-label="프로필 전환"
              >
                <ProfileAvatar emoji={game.emoji} color={game.color} size={22} />
                <span className="tiny">장식 {game.tree.earnedTotal}</span>
              </button>
            </div>
          )}
        </header>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          {(forceProfiles || route.name === 'profiles') && <ProfilesScreen go={go} />}
          {!forceProfiles && route.name === 'home' && <HomeScreen go={go} />}
          {!forceProfiles && route.name === 'study' && <StudyScreen go={go} />}
          {!forceProfiles && route.name === 'deck' && <DeckScreen deckId={route.deckId} go={go} />}
          {!forceProfiles && route.name === 'import' && <ImportScreen deckId={route.deckId} go={go} />}
          {!forceProfiles && route.name === 'quiz' && (
            <QuizScreen deckIds={route.deckIds} count={route.count} mode={route.mode} go={go} />
          )}
          {!forceProfiles && route.name === 'ornaments' && <OrnamentsScreen />}
          {!forceProfiles && route.name === 'settings' && <SettingsScreen go={go} />}
          {!forceProfiles && route.name === 'report' && (
            <ReportScreen go={go} childId={route.childId} />
          )}
          {!forceProfiles && route.name === 'parent' && <ParentScreen go={go} />}
        </div>

        {showTabs && (
          <nav className="tabbar">
            {TABS.map((item) => (
              <button
                key={item.name}
                className={`tab ${tab === item.name ? 'active' : ''}`}
                onClick={() => {
                  playSfx('tap');
                  go({ name: item.name } as Route);
                }}
              >
                <span className="tab-emoji">{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        )}

        {game.pendingOrnamentUnlocks.length > 0 && !forceProfiles && route.name !== 'quiz' && (() => {
          const item = game.pendingOrnamentUnlocks[0];
          const def = ornamentById(item.ornamentId);
          if (!def) return null;
          return (
            <Modal title="새 트리 장식을 얻었어요!" dismissable={false}>
              <div className="col" style={{ alignItems: 'center', gap: 10 }}>
                <OrnamentIcon ornamentId={def.id} size={96} />
                <div className="bold">{def.name}</div>
                <p className="small dim center">{def.desc}</p>
                <p className="tiny center" style={{ color: 'var(--mint)' }}>
                  정답 10개를 모아 {item.totalEarned}번째 장식을 얻었어요!
                </p>
                <div className="row" style={{ gap: 6, width: '100%' }}>
                  <button
                    className="btn grow"
                    onClick={() => {
                      playSfx('tap');
                      actions.dismissOrnamentUnlock();
                    }}
                  >
                    닫기
                  </button>
                  <button
                    className="btn primary grow"
                    onClick={() => {
                      playSfx('pop');
                      actions.dismissOrnamentUnlock();
                      go({ name: 'home' });
                    }}
                  >
                    트리 꾸미러 가기
                  </button>
                </div>
              </div>
            </Modal>
          );
        })()}
      </div>
    </ToastProvider>
  );
}
