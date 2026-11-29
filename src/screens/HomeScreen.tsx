import { useState } from 'react';
import { actions, useGame } from '../game/store';
import { FOODS, ROOM_THEMES, missionsForDate } from '../game/data';
import { speciesById } from '../game/pets';
import {
  REWARD,
  STAGE_LEVELS,
  STAGE_NAMES,
  formatDuration,
  formatNumber,
  idleRates,
  levelInfo,
  nextStageLevel,
  stageOf,
} from '../game/engine';
import { playSfx, haptic } from '../audio';
import { PetCanvas, PetPortrait } from '../components/PetCanvas';
import { FoodIcon } from '../components/Icons';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import type { Route } from '../routes';

export function HomeScreen({ go }: { go: (r: Route) => void }) {
  const game = useGame();
  const notify = useToast();
  const [feedOpen, setFeedOpen] = useState(false);
  const [jump, setJump] = useState(0);
  const [stageUp, setStageUp] = useState<{ from: number; to: number } | null>(null);

  const info = levelInfo(game.pet.xp);
  const stage = stageOf(info.level);
  const nextLevel = nextStageLevel(info.level);
  const rates = idleRates(game);
  const daily = game.stats.daily;
  const goalRatio = Math.min(1, daily.answered / REWARD.dailyGoalQuestions);
  const missions = missionsForDate(daily.date);
  const theme = ROOM_THEMES.find((t) => t.id === game.theme) ?? ROOM_THEMES[0];
  const friend = speciesById(game.activeSpecies);
  const hasSeojinDeck = game.decks.some((deck) => deck.presetId === 'seojin-c3-my-neighbors');
  const hungry = game.pet.satiety < 20;

  const handleFeed = (foodId: (typeof FOODS)[number]['id']) => {
    const levelBefore = levelInfo(game.pet.xp).level;
    const stageBefore = stageOf(levelBefore);
    const ok = actions.feed(foodId);
    if (!ok) {
      notify('간식이 없어요. 상점에서 사 볼까요?');
      return;
    }
    playSfx('feed');
    haptic(12);
    setJump((v) => v + 1);
    const levelAfter = levelInfo(game.pet.xp).level;
    const stageAfter = stageOf(levelAfter);
    const food = FOODS.find((f) => f.id === foodId)!;
    notify(`${food.name} 냠냠! 포만감 +${food.satiety}`);
    if (stageAfter > stageBefore) {
      playSfx('levelup');
      setStageUp({ from: stageBefore, to: stageAfter });
    } else if (levelAfter > levelBefore) {
      playSfx('levelup');
      notify(`레벨 ${levelAfter} 달성!`);
    }
  };

  return (
    <div className="screen">
      <PetCanvas
        stage={stage}
        equipped={game.equipped}
        jumpToken={jump}
        theme={game.theme}
        species={game.activeSpecies}
        mood={hungry ? 'hungry' : 'normal'}
        onPet={() => playSfx('pop')}
        showBadge={{
          stage: `Lv.${info.level} ${STAGE_NAMES[stage]} ${game.pet.name}`,
          idle: `자리비움 +${(rates.coins * 60).toFixed(1)}코인/분`,
        }}
      />

      <div className="panel flat">
        <div className="pet-name-row">
          <div>
            <h2>{game.pet.name}</h2>
            <div className="tiny dim">
              {friend.kind} · {STAGE_NAMES[stage]} · 다음 진화{' '}
              {nextLevel ? `Lv.${nextLevel}` : '완료!'}
            </div>
          </div>
          <div className="col" style={{ alignItems: 'flex-end', gap: 4 }}>
            <span className="chip gold">🪙 {formatNumber(game.coins)}</span>
            <span className="chip mint">🔥 연속 {game.stats.dayStreak}일</span>
          </div>
        </div>

        <div className="col" style={{ gap: 4, marginTop: 10 }}>
          <div className="row between tiny dim">
            <span>경험치</span>
            <span>
              {Math.floor(info.into)} / {info.need}
            </span>
          </div>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${info.progress * 100}%` }} />
          </div>

          <div className="row between tiny dim" style={{ marginTop: 6 }}>
            <span>포만감</span>
            <span>{Math.round(game.pet.satiety)}%</span>
          </div>
          <div className="bar">
            <div
              className={`bar-fill ${game.pet.satiety < 25 ? 'red' : 'pink'}`}
              style={{ width: `${game.pet.satiety}%` }}
            />
          </div>
          {game.pet.satiety < 25 && (
            <p className="tiny red">배고파요! 간식을 주면 자리비움 보상이 늘어나요.</p>
          )}
          <div className="row between tiny" style={{ marginTop: 6 }}>
            <span className="dim">방 테마</span>
            <button
              className="btn sm ghost"
              style={{ padding: '2px 8px', fontSize: 11 }}
              onClick={() => go({ name: 'shop' })}
            >
              {theme.emoji} {theme.name} · 바꾸기
            </button>
          </div>
          <div className="row between tiny" style={{ marginTop: 4 }}>
            <span className="dim">함께하는 친구</span>
            <button
              className="btn sm ghost"
              style={{ padding: '2px 8px', fontSize: 11 }}
              onClick={() => go({ name: 'collection' })}
            >
              🐾 {friend.name} · 도감 보기
            </button>
          </div>
        </div>
      </div>

      <button className="btn primary big" onClick={() => go({ name: 'study' })}>
        📚 공부하러 가기
      </button>

      {!hasSeojinDeck && (
        <div className="panel tight" style={{ borderColor: 'var(--gold-dark)' }}>
          <div className="row" style={{ gap: 8 }}>
            <span style={{ fontSize: 22 }}>🦊</span>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="small bold">서진이 영어 단어장이 아직 없어요</div>
              <div className="tiny dim">동네·직업·생활 표현 27장을 한 번에 추가</div>
            </div>
            <button
              className="btn sm gold"
              onClick={() => {
                const deckId = actions.addPresetDeck('seojin-c3-my-neighbors');
                if (!deckId) return;
                playSfx('coin');
                notify('서진이 영어 단어장을 추가했어요');
                go({ name: 'deck', deckId });
              }}
            >
              추가
            </button>
          </div>
        </div>
      )}

      <div className="row" style={{ gap: 6 }}>
        <button className="btn grow" style={{ fontSize: 13 }} onClick={() => setFeedOpen(true)}>
          🍬 먹이
        </button>
        <button
          className="btn grow"
          style={{ fontSize: 13 }}
          onClick={() => go({ name: 'battle' })}
        >
          ⚔️ 대결
        </button>
        <button
          className="btn grow"
          style={{ fontSize: 13 }}
          onClick={() => go({ name: 'shop' })}
        >
          🎀 꾸미기
        </button>
      </div>

      <div className="panel tight">
        <div className="row between">
          <span className="tiny dim">오늘의 미션</span>
          <span className="tiny dim">매일 새로워요</span>
        </div>
        <div className="col" style={{ gap: 8, marginTop: 8 }}>
          {missions.map((mission) => {
            const value = mission.progress(daily);
            const done = value >= mission.target;
            const claimed = daily.missionsClaimed.includes(mission.id);
            return (
              <div className="mission-row" key={mission.id}>
                <span className="mission-emoji">{mission.emoji}</span>
                <div className="grow">
                  <div className="row between" style={{ gap: 6 }}>
                    <span className="tiny">{mission.title}</span>
                    <span className="tiny dim">
                      {Math.min(value, mission.target)}/{mission.target}
                    </span>
                  </div>
                  <div className="bar" style={{ height: 8, marginTop: 3 }}>
                    <div
                      className={`bar-fill ${done ? 'gold' : ''}`}
                      style={{ width: `${Math.min(100, (value / mission.target) * 100)}%` }}
                    />
                  </div>
                </div>
                {claimed ? (
                  <span className="chip tiny mint">완료</span>
                ) : (
                  <button
                    className="btn sm"
                    disabled={!done}
                    onClick={() => {
                      const reward = actions.claimMission(mission.id);
                      if (reward) {
                        playSfx('coin');
                        notify(`미션 완료! +${reward.coin}코인 · +${reward.xp}XP`);
                      }
                    }}
                  >
                    받기
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel tight">
        <div className="row between tiny">
          <span className="dim">오늘의 공부</span>
          <span>
            {daily.answered} / {REWARD.dailyGoalQuestions}문제
          </span>
        </div>
        <div className="bar" style={{ marginTop: 6 }}>
          <div
            className={`bar-fill ${daily.goalDone ? 'gold' : ''}`}
            style={{ width: `${goalRatio * 100}%` }}
          />
        </div>
        <p className="tiny dim" style={{ marginTop: 6 }}>
          {daily.goalDone
            ? `오늘 목표 완료! 🎉 (+${REWARD.coinDailyGoal}코인 받았어요)`
            : `목표를 채우면 ${REWARD.coinDailyGoal}코인과 ${REWARD.xpDailyGoal}경험치를 받아요`}
        </p>
      </div>

      <div className="panel tight">
        <div className="row between">
          <span className="tiny dim">자리비움 보상</span>
          <span className="tiny mint">
            1시간 +{formatNumber(rates.coins * 3600)}코인 · +{formatNumber(rates.xp * 3600)}XP
          </span>
        </div>
        <p className="tiny dim" style={{ marginTop: 4 }}>
          앱을 꺼도 모찌가 최대 8시간까지 모아둬요. 포만감이 낮으면 보상이 줄어요.
        </p>
      </div>

      {stageUp && (
        <Modal title="진화했어요!" dismissable={false}>
          <div className="col center" style={{ alignItems: 'center', gap: 8 }}>
            <PetPortrait stage={stageUp.to} equipped={game.equipped} species={game.activeSpecies} size={140} happy />
            <p className="center">
              {game.pet.name}가 <span className="mint bold">{STAGE_NAMES[stageUp.to]}</span> 단계가
              되었어요!
            </p>
            {nextLevel && (
              <p className="tiny dim center">다음 진화: 레벨 {nextLevel}</p>
            )}
            <button
              className="btn primary big"
              onClick={() => {
                setStageUp(null);
                notify('모찌가 더 튼튼해졌어요!');
              }}
            >
              좋아!
            </button>
          </div>
        </Modal>
      )}

      {feedOpen && (
        <Modal title="간식 주기" onClose={() => setFeedOpen(false)}>
          <p className="tiny dim center">간식을 주면 포만감과 경험치를 얻어요</p>
          <div className="list-tight">
            {FOODS.map((food) => {
              const owned = game.treats[food.id] ?? 0;
              return (
                <div key={food.id} className="panel flat" style={{ padding: 8 }}>
                  <div className="row">
                    <FoodIcon id={food.id} size={36} />
                    <div className="grow">
                      <div className="row between">
                        <span className="bold small">{food.name}</span>
                        <span className="tiny dim">{owned}개 보유</span>
                      </div>
                      <div className="tiny dim">{food.desc}</div>
                    </div>
                  </div>
                  <div className="row" style={{ marginTop: 6, gap: 6 }}>
                    <button
                      className="btn sm primary grow"
                      disabled={owned <= 0}
                      onClick={() => handleFeed(food.id)}
                    >
                      먹이기
                    </button>
                    <button
                      className="btn sm grow"
                      disabled={game.coins < food.price}
                      onClick={() => {
                        if (actions.buyTreat(food.id)) {
                          playSfx('coin');
                          notify(`${food.name} 구매!`);
                        }
                      }}
                    >
                      사기 🪙{food.price}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="tiny dim center">
            진행 {Math.round(game.pet.satiety)}% · 포만감이 50%를 넘으면 자리비움 보상이 가득 들어와요
          </p>
        </Modal>
      )}

      <p className="tiny dim center" style={{ marginTop: 2 }}>
        모찌를 콕 눌러보세요! 진화 단계 {stage + 1}/{STAGE_LEVELS.length}
        {game.pendingOffline ? ` · 자리비움 ${formatDuration(game.pendingOffline.seconds)}` : ''}
      </p>
    </div>
  );
}
