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
  const [selectedOrnamentId, setSelectedOrnamentId] = useState<string | null>(null);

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
  const selectedOrnamentDef = selectedOrnamentId ? ornamentById(selectedOrnamentId) : undefined;

  const ownedOrnaments = ORNAMENTS.filter((o) => (tree.inventory[o.id] ?? 0) > 0);
  const visibleOrnaments = selectedSlot
    ? ownedOrnaments.filter((o) => o.kind === selectedSlot.kind)
    : ownedOrnaments;

  const totalUnplaced = ORNAMENTS.reduce((sum, o) => sum + availableCountOf(tree, o.id), 0);

  const handleMoveOrnament = (fromSlotId: string, toSlotId: string) => {
    const ok = actions.moveOrnament(fromSlotId, toSlotId);
    if (!ok) return;
    playSfx('pop');
    haptic(14);
    setSelectedSlotId(toSlotId);
    setSelectedOrnamentId(null);
    notify('장식 위치를 옮겼어요!');
  };

  const handleSelectSlot = (slotId: string) => {
    const targetSlot = slotById(slotId);
    if (!targetSlot) return;
    setEditing(true);

    // 1) 트레이에서 장식을 먼저 선택한 상태라면 바로 이 자리에 부착
    if (selectedOrnamentId && selectedOrnamentDef) {
      if (selectedOrnamentDef.kind !== targetSlot.kind) {
        playSfx('tap');
        const kindName =
          selectedOrnamentDef.kind === 'top'
            ? '꼭대기 자리'
            : selectedOrnamentDef.kind === 'base'
              ? '트리 아래 선물 자리'
              : '가지 자리';
        notify(`${selectedOrnamentDef.name}은(는) ${kindName}에 달 수 있어요.`);
        return;
      }
      const ok = actions.placeOrnament(slotId, selectedOrnamentId);
      if (ok) {
        playSfx('pop');
        haptic(12);
        notify(`${selectedOrnamentDef.name}을(를) 달았어요!`);
        if (availableCountOf(actions ? game.tree : tree, selectedOrnamentId) <= 1) {
          setSelectedOrnamentId(null);
        }
        setSelectedSlotId(slotId);
        return;
      }
    }

    // 2) 이미 장식이 달린 자리를 선택한 상태에서 같은 종류의 다른 자리를 탭하면 이동/교체
    if (selectedSlotId && selectedSlotId !== slotId && tree.placed[selectedSlotId]) {
      const fromSlot = slotById(selectedSlotId);
      if (fromSlot && fromSlot.kind === targetSlot.kind) {
        handleMoveOrnament(selectedSlotId, slotId);
        return;
      }
    }

    // 3) 일반 슬롯 선택/해제
    playSfx('tap');
    setSelectedOrnamentId(null);
    setSelectedSlotId((prev) => (prev === slotId ? null : slotId));
  };

  const handlePickOrnament = (ornamentId: string) => {
    const def = ornamentById(ornamentId);
    if (!def) return;

    // 이미 자리가 선택되어 있고 종류가 맞으면 바로 부착
    if (selectedSlotId && selectedSlot && selectedSlot.kind === def.kind) {
      const ok = actions.placeOrnament(selectedSlotId, ornamentId);
      if (!ok) {
        notify('남은 장식이 없어요. 다른 자리에서 빼거나 문제를 더 풀어 보세요.');
        return;
      }
      playSfx('pop');
      haptic(12);
      notify(`${def.name}을(를) 트리에 달았어요!`);
      setSelectedOrnamentId(null);
      return;
    }

    // 자리가 선택되지 않았으면 장식을 먼저 선택 (이제 반짝이는 자리를 탭하면 부착됨)
    if (availableCountOf(tree, ornamentId) <= 0) {
      notify('이미 모두 사용 중인 장식이에요. 트리의 장식을 끌어 위치를 옮길 수 있어요.');
      return;
    }
    playSfx('tap');
    setSelectedSlotId(null);
    setSelectedOrnamentId((prev) => (prev === ornamentId ? null : ornamentId));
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
        selectedOrnamentId={selectedOrnamentId}
        onSelectSlot={handleSelectSlot}
        onMoveOrnament={handleMoveOrnament}
        onSurpriseEvent={(message) => {
          playSfx('coin');
          haptic(15);
          notify(message);
        }}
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
              if (v) {
                setSelectedSlotId(null);
                setSelectedOrnamentId(null);
              }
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
          <div className="col" style={{ gap: 8 }}>
            <div className="row between" style={{ alignItems: 'center', gap: 6 }}>
              <span className="small bold">
                {selectedOrnamentDef
                  ? `${selectedOrnamentDef.name} 선택됨 · 반짝이는 자리를 탭하세요`
                  : selectedSlot
                    ? `${selectedSlot.label} 자리${placedInSelected ? ' (다른 자리를 탭하면 이동)' : ''}`
                    : '장식을 고르거나, 달린 장식을 끌어 옮겨 보세요'}
              </span>
              {placedInSelected ? (
                <button className="btn sm ghost" onClick={handleRemove}>
                  빼기
                </button>
              ) : selectedSlotId || selectedOrnamentId ? (
                <button
                  className="btn sm ghost"
                  onClick={() => {
                    setSelectedSlotId(null);
                    setSelectedOrnamentId(null);
                  }}
                >
                  선택 해제
                </button>
              ) : placedCount > 0 ? (
                <button
                  className="btn sm ghost"
                  onClick={() => {
                    actions.clearTree();
                    setSelectedSlotId(null);
                    setSelectedOrnamentId(null);
                    playSfx('tap');
                    notify('모든 장식을 장식함으로 되돌렸어요.');
                  }}
                >
                  모두 빼기
                </button>
              ) : null}
            </div>

            {visibleOrnaments.length === 0 ? (
              <div className="tiny dim">
                {selectedSlot
                  ? '이 자리에 달 수 있는 장식이 아직 없어요. 문제를 10개 맞혀 새 장식을 얻어 보세요!'
                  : '보유한 장식이 아직 없어요. 문제를 10개 맞히면 첫 장식을 얻어요!'}
              </div>
            ) : (
              <div className="ornament-tray">
                {visibleOrnaments.map((o) => {
                  const avail = availableCountOf(tree, o.id);
                  const isHere = placedInSelected === o.id;
                  const isPicked = selectedOrnamentId === o.id;
                  return (
                    <button
                      key={o.id}
                      className={`ornament-chip ${isHere || isPicked ? 'active' : ''}`}
                      onClick={() => handlePickOrnament(o.id)}
                    >
                      <OrnamentIcon ornamentId={o.id} size={36} />
                      <span className="tiny">{o.name}</span>
                      <span className="tiny dim">
                        {isHere ? '장착 중' : isPicked ? '선택됨' : `남음 ${avail}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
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
