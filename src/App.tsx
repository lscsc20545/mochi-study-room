import { useEffect, useState } from 'react';
import { actions, useGame } from './game/store';
import { configureAudio, playSfx, startMusic, stopMusic } from './audio';
import { formatDuration, formatNumber, levelInfo, stageOf } from './game/engine';
import { TABS, currentTab, type Route } from './routes';
import { HomeScreen } from './screens/HomeScreen';
import { StudyScreen } from './screens/StudyScreen';
import { DeckScreen } from './screens/DeckScreen';
import { ImportScreen } from './screens/ImportScreen';
import { QuizScreen } from './screens/QuizScreen';
import { ShopScreen } from './screens/ShopScreen';
import { CollectionScreen } from './screens/CollectionScreen';
import { BattleScreen } from './screens/BattleScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ReportScreen } from './screens/ReportScreen';
import { ParentScreen } from './screens/ParentScreen';
import { ProfilesScreen } from './screens/ProfilesScreen';
import { ToastProvider } from './components/Toast';
import { Modal } from './components/Modal';
import { PetPortrait } from './components/PetCanvas';
import { ProfileAvatar } from './components/ProfileAvatar';
import { speciesById, PET_SPECIES } from './game/pets';
import { initCloud } from './game/cloud';

function titleFor(route: Route, deckName?: string): { title: string; sub: string } {
  switch (route.name) {
    case 'home':
      return { title: '모찌의 공부방', sub: '공부로 모찌를 키워요' };
    case 'study':
      return { title: '공부하기', sub: '단어장을 고르고 퀴즈를 풀어요' };
    case 'deck':
      return { title: deckName ?? '단어장', sub: '카드를 확인하고 고쳐요' };
    case 'import':
      return { title: '사진으로 만들기', sub: '찍은 사진을 카드로 바꿔요' };
    case 'quiz':
      return { title: '공부 중', sub: '맞히면 모찌가 자라요' };
    case 'shop':
      return { title: '상점', sub: '코인으로 모찌와 방을 꾸며요' };
    case 'collection':
      return { title: '친구 도감', sub: '만난 친구를 모아 보세요' };
    case 'battle':
      return { title: '숙제 몬스터 대결', sub: '문제를 풀어서 이겨요' };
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
    if (game.profileCount > 0) actions.catchUpOffline();
    const id = window.setInterval(() => actions.tick(), 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.profileCount > 0]);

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

  const info = levelInfo(game.pet.xp);
  const deck = route.name === 'deck' ? game.decks.find((d) => d.id === route.deckId) : undefined;
  const { title, sub } = titleFor(route, deck?.name);
  const tab = currentTab(route);
  const forceProfiles = game.profileCount === 0;
  const showTabs = route.name !== 'quiz' && !forceProfiles;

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
              <span className="chip gold">🪙 {formatNumber(game.coins)}</span>
              <button
                className={`profile-chip ${route.name === 'profiles' ? 'on' : ''}`}
                onClick={() => {
                  playSfx('tap');
                  go({ name: 'profiles' });
                }}
                aria-label="프로필 전환"
              >
                <ProfileAvatar emoji={game.emoji} color={game.color} size={22} />
                <span className="tiny">Lv.{info.level}</span>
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
          {!forceProfiles && route.name === 'shop' && <ShopScreen />}
          {!forceProfiles && route.name === 'collection' && <CollectionScreen go={go} />}
          {!forceProfiles && route.name === 'battle' && <BattleScreen go={go} />}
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

        {game.pendingDexReward && !forceProfiles && game.pendingPetUnlocks.length === 0 && (
          <Modal title="도감 완성!" dismissable={false}>
            <div className="col" style={{ alignItems: 'center', gap: 8 }}>
              <PetPortrait
                stage={stageOf(info.level)}
                equipped={{ hat: 'rainbowCrown' }}
                species={game.activeSpecies}
                size={132}
                happy
              />
              <p className="small center">
                {PET_SPECIES.length}명의 친구를 모두 만났어요! <b>무지개 왕관</b>과 <b>300코인</b>을 받았어요.
              </p>
              <p className="tiny dim center">
                무지개 왕관은 경험치 +20%를 줘요. 상점의 ‘특별한 장비’에서 바꿀 수 있어요.
              </p>
              <div className="row" style={{ gap: 6, width: '100%' }}>
                <button
                  className="btn grow"
                  onClick={() => {
                    playSfx('tap');
                    actions.dismissDexReward();
                  }}
                >
                  닫기
                </button>
                <button
                  className="btn primary grow"
                  onClick={() => {
                    playSfx('pop');
                    actions.dismissDexReward();
                    go({ name: 'collection' });
                  }}
                >
                  도감 보기
                </button>
              </div>
            </div>
          </Modal>
        )}

        {game.pendingPetUnlocks.length > 0 && !forceProfiles && route.name !== 'quiz' && (() => {
          const pet = speciesById(game.pendingPetUnlocks[0].speciesId);
          return (
            <Modal title="새 친구를 만났어요!" dismissable={false}>
              <div className="col" style={{ alignItems: 'center', gap: 8 }}>
                <PetPortrait stage={stageOf(info.level)} equipped={{}} species={pet.id} size={132} happy />
                <span className="small bold">
                  {pet.name} · {pet.kind}
                </span>
                <p className="small dim center">{pet.personality}</p>
                <p className="small center" style={{ color: 'var(--mint)' }}>
                  “{pet.quote}”
                </p>
                <div className="row" style={{ gap: 6, width: '100%' }}>
                  <button
                    className="btn grow"
                    onClick={() => {
                      playSfx('tap');
                      actions.dismissPetUnlock();
                    }}
                  >
                    나중에
                  </button>
                  <button
                    className="btn primary grow"
                    onClick={() => {
                      playSfx('pop');
                      actions.dismissPetUnlock();
                      go({ name: 'collection' });
                    }}
                  >
                    도감에서 보기
                  </button>
                </div>
              </div>
            </Modal>
          );
        })()}

        {game.pendingOffline && !forceProfiles && (
          <Modal title="모찌가 기다렸어요!" dismissable={false}>
            <div className="col" style={{ alignItems: 'center', gap: 8 }}>
              <PetPortrait
                stage={stageOf(info.level)}
                equipped={game.equipped}
                size={112}
                happy
                mood={game.pet.satiety < 20 ? 'hungry' : 'normal'}
              />
              <p className="small center">
                {formatDuration(game.pendingOffline.seconds)} 동안 혼자서 놀았어요
              </p>
              <div className="reward-grid" style={{ width: '100%' }}>
                <div className="reward-box">
                  <span className="tiny dim">코인</span>
                  <span className="value">+{formatNumber(game.pendingOffline.coins)}</span>
                </div>
                <div className="reward-box">
                  <span className="tiny dim">경험치</span>
                  <span className="value">+{formatNumber(game.pendingOffline.xp)}</span>
                </div>
              </div>
              <button
                className="btn primary big"
                onClick={() => {
                  playSfx('coin');
                  actions.dismissOffline();
                }}
              >
                받기
              </button>
            </div>
          </Modal>
        )}
      </div>
    </ToastProvider>
  );
}
