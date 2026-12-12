import { useState } from 'react';
import { actions, useGame } from '../game/store';
import {
  ORNAMENTS,
  availableCountOf,
  nextTreeStageOf,
  ornamentById,
  ornamentProgressOf,
  placedCountOf,
  slotById,
  treeStageOf,
} from '../game/tree';
import { REWARD } from '../game/engine';
import { haptic, playSfx } from '../audio';
import { OrnamentIcon, TreeCanvas } from '../components/TreeCanvas';
import { useToast } from '../components/Toast';
import type { Route } from '../routes';

export function HomeScreen({ go }: { go: (r: Route) => void }) {
  const game = useGame();
  const notify = useToast();
  const [editing, setEditing] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const tree = game.tree;
  const placedCount = placedCountOf(tree);
  const stageInfo = treeStageOf(placedCount);
  const nextStage = nextTreeStageOf(placedCount);
  const progress = ornamentProgressOf(game.totalCorrect);
  const daily = game.stats.daily;
  const goalRatio = Math.min(1, daily.answered / REWARD.dailyGoalQuestions);
  const hasSeojinDeck = game.decks.some((deck) => deck.presetId === 'seojin-c3-my-neighbors');

  const selectedSlot = selectedSlotId ? slotById(selectedSlotId) : undefined;
  const placedInSelected = selectedSlotId ? tree.placed[selectedSlotId] : undefined;

  const matchingOrnaments = selectedSlot
    ? ORNAMENTS.filter(
        (o) =>
          o.kind === selectedSlot.kind &&
          ((tree.inventory[o.id] ?? 0) > 0),
      )
    : [];

  const totalUnplaced = ORNAMENTS.reduce((sum, o) => sum + availableCountOf(tree, o.id), 0);

  const handleSelectSlot = (slotId: string) => {
    playSfx('tap');
    setEditing(true);
    setSelectedSlotId((prev) => (prev === slotId ? null : slotId));
  };

  const handlePlace = (ornamentId: string) => {
    if (!selectedSlotId) return;
    const ok = actions.placeOrnament(selectedSlotId, ornamentId);
    if (!ok) {
      notify('남은 장식이 없어요. 문제를 더 풀어서 얻어 볼까요?');
      return;
    }
    const def = ornamentById(ornamentId);
    playSfx('pop');
    haptic(12);
    notify(`${def?.name ?? '장식'}을(를) 트리에 달았어요!`);
  };

  const handleRemove = () => {
    if (!selectedSlotId || !placedInSelected) return;
    actions.removeOrnament(selectedSlotId);
    playSfx('tap');
    notify('장식을 장식함으로 뺐어요.');
  };

  const handleAutoDecorate = () => {
    const added = actions.autoDecorateTree();
    if (added <= 0) {
      notify('빈 자리에 달 수 있는 남은 장식이 없어요.');
      return;
    }
    playSfx('levelup');
    haptic(16);
    notify(`장식 ${added}개를 트리에 달았어요!`);
  };

  return (
    <div className="screen">
      <TreeCanvas
        tree={tree}
        editing={editing}
        selectedSlotId={selectedSlotId}
        onSelectSlot={handleSelectSlot}
        stageLabel={`Lv.${stageInfo.stage + 1} ${stageInfo.name}`}
        placedCount={placedCount}
      />

      <div className="panel flat">
        <div className="row between" style={{ alignItems: 'center' }}>
          <div>
            <h2>{game.name}의 크리스마스 트리</h2>
            <div className="tiny dim">
              {stageInfo.desc}
              {nextStage ? ` · 다음 단계까지 장식 ${nextStage.minPlaced - placedCount}개` : ' · 최고 단계 완성!'}
            </div>
          </div>
          <span className="chip mint">연속 {game.stats.dayStreak}일</span>
        </div>

        <div className="col" style={{ gap: 4, marginTop: 10 }}>
          <div className="row between tiny">
            <span className="bold">다음 장식까지 정답 {progress.remaining}개</span>
            <span className="dim">
              {progress.current} / {progress.target}
            </span>
          </div>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${progress.ratio * 100}%` }} />
          </div>
          <div className="row between tiny dim" style={{ marginTop: 4 }}>
            <span>누적 정답 {game.totalCorrect}개</span>
            <span>보유 장식 {tree.earnedTotal}개 (미배치 {totalUnplaced}개)</span>
          </div>
        </div>
      </div>

      <div className="row" style={{ gap: 6 }}>
        <button
          className={`btn grow ${editing ? 'gold' : ''}`}
          onClick={() => {
            playSfx('tap');
            setEditing((v) => {
              if (v) setSelectedSlotId(null);
              return !v;
            });
          }}
        >
          {editing ? '꾸미기 완료' : '직접 꾸미기'}
        </button>
        <button className="btn grow" onClick={handleAutoDecorate}>
          자동 꾸미기
        </button>
        <button className="btn grow" onClick={() => go({ name: 'ornaments' })}>
          장식함
        </button>
      </div>

      {editing && (
        <div className="panel tight">
          {!selectedSlot ? (
            <div className="tiny dim center" style={{ padding: '6px 0' }}>
              트리 위의 <b>+</b> 자리나 장식을 터치해 꾸며 보세요.
              {placedCount > 0 && (
                <div style={{ marginTop: 8 }}>
                  <button
                    className="btn sm ghost"
                    onClick={() => {
                      actions.clearTree();
                      playSfx('tap');
                      notify('모든 장식을 장식함으로 되돌렸어요.');
                    }}
                  >
                    장식 모두 빼기
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="col" style={{ gap: 8 }}>
              <div className="row between">
                <span className="small bold">
                  {selectedSlot.label} 자리 ({selectedSlot.kind === 'top' ? '꼭대기 전용' : selectedSlot.kind === 'base' ? '선물 자리' : '가지 장식'})
                </span>
                {placedInSelected && (
                  <button className="btn sm ghost" onClick={handleRemove}>
                    빼기
                  </button>
                )}
              </div>

              {matchingOrnaments.length === 0 ? (
                <div className="tiny dim">
                  이 자리에 달 수 있는 장식이 아직 없어요. 문제를 10개 맞혀 새 장식을 얻어 보세요!
                </div>
              ) : (
                <div className="ornament-tray">
                  {matchingOrnaments.map((o) => {
                    const avail = availableCountOf(tree, o.id);
                    const isHere = placedInSelected === o.id;
                    return (
                      <button
                        key={o.id}
                        className={`ornament-chip ${isHere ? 'active' : ''}`}
                        disabled={!isHere && avail <= 0}
                        onClick={() => handlePlace(o.id)}
                      >
                        <OrnamentIcon ornamentId={o.id} size={36} />
                        <span className="tiny">{o.name}</span>
                        <span className="tiny dim">{isHere ? '장착 중' : `남음 ${avail}`}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <button className="btn primary big" onClick={() => go({ name: 'study' })}>
        공부하러 가기
      </button>

      {!hasSeojinDeck && (
        <div className="panel tight" style={{ borderColor: 'var(--gold-dark)' }}>
          <div className="row" style={{ gap: 8 }}>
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

      <div className="panel tight">
        <div className="row between tiny">
          <span>오늘의 공부 목표 ({daily.answered} / {REWARD.dailyGoalQuestions}문제)</span>
          <span className="dim">{daily.goalDone ? '달성 완료' : `${Math.round(goalRatio * 100)}%`}</span>
        </div>
        <div className="bar" style={{ marginTop: 6 }}>
          <div className="bar-fill pink" style={{ width: `${goalRatio * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
