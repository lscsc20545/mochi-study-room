import { useEffect, useRef, useState } from 'react';
import { actions, useGame } from '../game/store';
import { buildSession, isCorrect, type Question, type QuizMode } from '../game/quiz';
import { levelInfo, stageOf } from '../game/engine';
import { ornamentById, ornamentProgressOf } from '../game/tree';
import type { AnswerResult, SessionSummary } from '../game/store';
import { haptic, playSfx } from '../audio';
import { OrnamentIcon } from '../components/TreeCanvas';
import { PetPortrait } from '../components/PetCanvas';
import { Modal } from '../components/Modal';
import type { Route } from '../routes';

interface RunnerProps {
  deckIds: string[];
  count: number;
  mode?: QuizMode;
  go: (r: Route) => void;
  onRestart: () => void;
}

function QuizRunner({ deckIds, count, mode = 'normal', go, onRestart }: RunnerProps) {
  const game = useGame();
  const [questions] = useState<Question[]>(() => buildSession(game.decks, count, deckIds, mode));
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const [typed, setTyped] = useState('');
  const [slotTiles, setSlotTiles] = useState<number[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [levelUp, setLevelUp] = useState<AnswerResult | null>(null);
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const [earnedInSession, setEarnedInSession] = useState<string[]>([]);
  const [confirmExit, setConfirmExit] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (questions.length === 0) {
    return (
      <div className="screen">
        <div className="empty">
          {mode === 'review' ? (
            <>
              복습할 카드가 없어요.
              <br />
              틀린 문제를 모두 맞혔다는 뜻이에요! 🎉
            </>
          ) : (
            <>
              이 단어장에는 아직 공부할 카드가 없어요.
              <br />
              사진을 찍거나 카드를 추가해 주세요.
            </>
          )}
        </div>
        <button className="btn primary big" onClick={() => go({ name: 'study' })}>
          공부 화면으로
        </button>
      </div>
    );
  }

  const q = questions[index];
  const total = questions.length;

  const advance = (finalCorrect: number, finalBest: number, finalCombo: number) => {
    setReveal(false);
    setPicked(null);
    setTyped('');
    setSlotTiles([]);
    setLevelUp(null);
    setCelebrate(null);
    if (index + 1 >= total) {
      const result = actions.finishSession({
        correct: finalCorrect,
        total,
        bestCombo: finalBest,
        combo: finalCombo,
        deckIds,
      });
      if (result) {
        setSummary(result);
        if (result.perfect) playSfx('levelup');
      }
      return;
    }
    setIndex((i) => i + 1);
  };

  const submit = (answer: string) => {
    if (reveal) return;
    const ok = isCorrect(q, answer);
    const res = actions.recordAnswer(q.cardId, ok);
    const nextCorrect = ok ? correctCount + 1 : correctCount;
    const nextCombo = ok ? combo + 1 : 0;
    const nextBest = Math.max(bestCombo, nextCombo);
    setPicked(answer);
    setReveal(true);
    setCorrectCount(nextCorrect);
    setCombo(nextCombo);
    setBestCombo(nextBest);
    if (ok) {
      haptic(12);
      if (res.unlockedOrnamentId) {
        playSfx('levelup');
        setEarnedInSession((prev) => [...prev, res.unlockedOrnamentId!]);
      } else {
        playSfx('correct');
      }
    } else {
      haptic(35);
      playSfx('wrong');
    }
    const wait = res.unlockedOrnamentId ? 1300 : ok ? 950 : 1600;
    timerRef.current = window.setTimeout(() => advance(nextCorrect, nextBest, nextCombo), wait);
  };

  if (summary) {
    const progress = ornamentProgressOf(game.totalCorrect);
    return (
      <div className="screen">
        <div className="panel center">
          {earnedInSession.length > 0 ? (
            <div className="row" style={{ justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              {earnedInSession.map((id, i) => (
                <OrnamentIcon key={`${id}-${i}`} ornamentId={id} size={76} />
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 44 }}>🎄</div>
          )}
          <h2 style={{ marginTop: 6 }}>
            {summary.correct} / {summary.total} 문제 정답!
          </h2>
          <p className="small dim">
            정답률 {Math.round((summary.correct / Math.max(1, summary.total)) * 100)}% · 최고 콤보{' '}
            {summary.bestCombo}
          </p>
        </div>

        {earnedInSession.length > 0 ? (
          <div className="panel flat center gold small">
            새 트리 장식 {earnedInSession.length}개를 얻었어요! (
            {earnedInSession.map((id) => ornamentById(id)?.name ?? '장식').join(', ')})
          </div>
        ) : (
          <div className="panel flat">
            <div className="row between tiny">
              <span className="bold">다음 트리 장식까지 정답 {progress.remaining}개</span>
              <span className="dim">
                {progress.current} / {progress.target}
              </span>
            </div>
            <div className="bar" style={{ marginTop: 6 }}>
              <div className="bar-fill" style={{ width: `${progress.ratio * 100}%` }} />
            </div>
          </div>
        )}

        {summary.perfect && <div className="panel flat center gold small">전부 맞혔어요! 대단해요</div>}
        {summary.dailyGoal && (
          <div className="panel flat center mint small">오늘의 목표 달성! 연속 {game.stats.dayStreak}일</div>
        )}

        <button className="btn primary big" onClick={onRestart}>
          한 번 더 공부하기
        </button>
        <button className="btn big" onClick={() => go({ name: 'home' })}>
          트리 꾸미러 가기
        </button>
      </div>
    );
  }

  const renderPrompt = () => {
    if (q.kind === 'spell') {
      return (
        <>
          <div className="question-main">{q.prompt}</div>
          <div className="question-sub">{q.sub}</div>
        </>
      );
    }
    if (q.kind === 'blank' && q.parts) {
      return (
        <div className="question-main sentence">
          {q.parts.before}
          <span className="blank">{q.parts.blank}</span>
          {q.parts.after}
        </div>
      );
    }
    return <div className="question-main">{q.prompt}</div>;
  };

  return (
    <div className="screen" style={{ position: 'relative' }}>
      <div className="row between">
        <button className="btn sm ghost" onClick={() => setConfirmExit(true)}>
          ✕ 그만하기
        </button>
        <div className="row" style={{ gap: 6 }}>
          {mode === 'review' && <span className="chip gold">🔁 복습</span>}
          <span className="chip">{index + 1} / {total}</span>
          {combo >= 2 && <span className="chip gold">🔥 {combo}연속</span>}
        </div>
      </div>

      <div className="quiz-progress">
        {questions.map((_, i) => (
          <span key={i} className={`dot ${i < index ? 'done' : i === index ? 'now' : ''}`} />
        ))}
      </div>

      <div className="panel question-panel">
        <span className="question-instruction">{q.instruction}</span>
        {renderPrompt()}
      </div>

      {q.kind === 'choice' || q.kind === 'blank' ? (
        <div className="options">
          {q.options.map((option, i) => {
            const state = reveal
              ? option === q.answer
                ? 'correct'
                : option === picked
                  ? 'wrong'
                  : 'quiet'
              : '';
            return (
              <button key={`${option}-${i}`} className={`option ${state}`} disabled={reveal} onClick={() => submit(option)}>
                <span className="num">{i + 1}</span>
                <span className="grow">{option}</span>
                {reveal && option === q.answer && <span>✓</span>}
              </button>
            );
          })}
        </div>
      ) : q.kind === 'spell' ? (
        <>
          <div className="slots">
            {Array.from({ length: q.answer.length }).map((_, i) => {
              const tileIndex = slotTiles[i];
              return (
                <div key={i} className={`slot ${tileIndex !== undefined ? 'filled' : ''}`}>
                  {tileIndex !== undefined ? q.tiles?.[tileIndex] : ''}
                </div>
              );
            })}
          </div>
          <div className="tiles">
            {q.tiles?.map((letter, i) => {
              const used = slotTiles.includes(i);
              return (
                <button
                  key={`${letter}-${i}`}
                  className={`tile ${used ? 'used' : ''}`}
                  disabled={used || reveal}
                  onClick={() => {
                    playSfx('tap');
                    const next = [...slotTiles, i];
                    setSlotTiles(next);
                    if (next.length === q.answer.length) {
                      const answer = next.map((tileIdx) => q.tiles?.[tileIdx] ?? '').join('');
                      window.setTimeout(() => submit(answer), 120);
                    }
                  }}
                >
                  {letter}
                </button>
              );
            })}
          </div>
          <div className="row">
            <button
              className="btn sm grow"
              disabled={reveal || slotTiles.length === 0}
              onClick={() => {
                setSlotTiles((prev) => prev.slice(0, -1));
                playSfx('tap');
              }}
            >
              ⌫ 하나 지우기
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="answer-display">{typed || '?'}</div>
          <div className="keypad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((key) => (
              <button
                key={key}
                className="key"
                disabled={reveal}
                onClick={() => {
                  playSfx('tap');
                  setTyped((prev) => (prev.length < 8 ? prev + key : prev));
                }}
              >
                {key}
              </button>
            ))}
            <button
              className="key"
              disabled={reveal}
              onClick={() => {
                playSfx('tap');
                setTyped((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
              }}
            >
              ±
            </button>
            <button
              className="key"
              disabled={reveal}
              onClick={() => {
                playSfx('tap');
                setTyped((prev) => (prev.length < 8 ? `${prev}0` : prev));
              }}
            >
              0
            </button>
            <button
              className="key"
              disabled={reveal}
              onClick={() => {
                playSfx('tap');
                setTyped((prev) => prev.slice(0, -1));
              }}
            >
              ⌫
            </button>
          </div>
          <button className="btn primary big" disabled={reveal || typed === ''} onClick={() => submit(typed)}>
            확인
          </button>
        </>
      )}

      <div className="quiz-pet">
        <PetPortrait
          stage={stageOf(levelInfo(game.pet.xp).level)}
          equipped={game.equipped}
          size={78}
          happy={reveal}
        />
        <div className="tiny dim">
          맞힌 문제 {correctCount}개 · 콤보 {combo}
        </div>
      </div>

      {reveal && (
        <div className="feedback">
          <div className={`bubble ${picked && isCorrect(q, picked) ? '' : 'bad'}`}>
            <PetPortrait
              stage={stageOf(levelInfo(game.pet.xp).level)}
              equipped={game.equipped}
              size={76}
              happy={!!picked && isCorrect(q, picked)}
              mood={game.pet.satiety < 20 ? 'hungry' : 'normal'}
            />
            <span className="big-text">{picked && isCorrect(q, picked) ? '정답! 🎉' : '아쉬워요 💧'}</span>
            {levelUp ? (
              <span className="small gold">
                레벨 업! Lv.{levelUp.levelAfter}
                {levelUp.stages > 0 ? ' · 진화!' : ''}
              </span>
            ) : picked && isCorrect(q, picked) ? (
              <span className="small mint">+코인 · +경험치</span>
            ) : (
              <span className="small dim">정답: {q.answer}</span>
            )}
          </div>
        </div>
      )}

      {celebrate !== null && (
        <div className="celebrate" onClick={() => setCelebrate(null)}>
          <div className="celebrate-card">
            <span className="tiny gold">✨ 진화! ✨</span>
            <PetPortrait stage={celebrate} equipped={game.equipped} size={150} happy />
            <span className="small mint bold">{game.pet.name}가 더 자랐어요!</span>
            <span className="tiny dim">모찌방에서 새 모습을 볼 수 있어요</span>
          </div>
        </div>
      )}

      {confirmExit && (
        <Modal title="그만할까요?" onClose={() => setConfirmExit(false)}>
          <p className="small dim center">지금까지 푼 문제의 보상은 이미 받았어요. 남은 문제는 다음에 이어서 풀 수 있어요.</p>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn grow" onClick={() => setConfirmExit(false)}>
              계속 풀기
            </button>
            <button
              className="btn pink grow"
              onClick={() => {
                if (timerRef.current) window.clearTimeout(timerRef.current);
                go({ name: 'study' });
              }}
            >
              그만하기
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function QuizScreen({
  deckIds,
  count,
  mode = 'normal',
  go,
}: {
  deckIds: string[];
  count: number;
  mode?: QuizMode;
  go: (r: Route) => void;
}) {
  const [round, setRound] = useState(0);
  return (
    <QuizRunner
      key={round}
      deckIds={deckIds}
      count={count}
      mode={mode}
      go={go}
      onRestart={() => setRound((r) => r + 1)}
    />
  );
}
