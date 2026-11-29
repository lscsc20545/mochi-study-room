import { useMemo, useState } from 'react';
import { actions, profileList, useGame } from '../game/store';
import {
  ENEMIES,
  enemyById,
  enemyFighter,
  playerFighter,
  rollDamage,
  type Fighter,
} from '../game/battle';
import { speciesById, TYPE_EMOJI, typeMultiplier, bondStars } from '../game/pets';
import { buildSession, isCorrect, type Question } from '../game/quiz';
import { formatNumber, levelInfo, stageOf } from '../game/engine';
import { PetPortrait } from '../components/PetCanvas';
import { useToast } from '../components/Toast';
import { BattleFx } from '../components/BattleFx';
import { haptic, playSfx } from '../audio';
import type { Route } from '../routes';

type Phase = 'select' | 'battle' | 'result';

interface Summary {
  won: boolean;
  coin: number;
  xp: number;
  firstClear: boolean;
  turns: number;
}

function HpBar({ hp, maxHp, color }: { hp: number; maxHp: number; color: 'mint' | 'red' }) {
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  return (
    <div className="bar battle-hp">
      <div
        className={`bar-fill ${color === 'red' ? 'red' : ''}`}
        style={{ width: `${ratio * 100}%`, transition: 'width 0.35s ease-out' }}
      />
    </div>
  );
}

export function BattleScreen({ go }: { go: (r: Route) => void }) {
  const game = useGame();
  const notify = useToast();
  const level = levelInfo(game.pet.xp).level;
  const stage = stageOf(level);
  const species = speciesById(game.activeSpecies);
  const me = useMemo(() => playerFighter(game), [game.pet.xp, game.activeSpecies]);
  const [phase, setPhase] = useState<Phase>('select');
  const [enemyId, setEnemyId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [playerHp, setPlayerHp] = useState(me.maxHp);
  const [enemyFighterState, setEnemyFighterState] = useState<Fighter | null>(null);
  const [enemyHp, setEnemyHp] = useState(0);
  const [combo, setCombo] = useState(0);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [log, setLog] = useState<string>('');
  const [hit, setHit] = useState<{ side: 'me' | 'enemy'; amount: number; strong: boolean } | null>(null);
  const [fx, setFx] = useState<{
    trigger: number;
    type: typeof me.type;
    from: 'me' | 'enemy';
    target: 'enemy' | 'me';
    moveIndex: number;
  }>({
    trigger: 0,
    type: me.type,
    from: 'me',
    target: 'enemy',
    moveIndex: 0,
  });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [turns, setTurns] = useState(0);

  const hasCards = game.decks.some((deck) => deck.cards.some((card) => card.prompt && card.answer));
  const question = questions[qIndex] ?? null;

  const start = (id: string) => {
    const enemy = enemyById(id);
    const fighter = enemyFighter(enemy, level);
    const session = buildSession(game.decks, 40, undefined, 'normal', true);
    if (session.length === 0) {
      notify('먼저 단어장을 만들어 주세요');
      return;
    }
    setEnemyId(id);
    setEnemyFighterState(fighter);
    setEnemyHp(fighter.maxHp);
    setPlayerHp(me.maxHp);
    setQuestions(session);
    setQIndex(0);
    setCombo(0);
    setPicked(null);
    setHit(null);
    setTurns(0);
    setSummary(null);
    setLog(`${enemy.name}이(가) 나타났다!`);
    setPhase('battle');
    playSfx('open');
  };

  const endBattle = (won: boolean) => {
    const enemy = enemyId ? enemyById(enemyId) : ENEMIES[0];
    const reward = actions.finishBattle({ enemyId: enemy.id, won });
    setSummary({
      won,
      coin: reward?.coin ?? 0,
      xp: reward?.xp ?? 0,
      firstClear: reward?.firstClear ?? false,
      turns,
    });
    setPhase('result');
    playSfx(won ? 'levelup' : 'wrong');
    haptic(won ? 20 : 30);
  };

  const answer = (value: string) => {
    if (!question || busy || !enemyFighterState) return;
    const ok = isCorrect(question, value);
    setPicked(value);
    setBusy(true);
    setTurns((t) => t + 1);

    const enemy = enemyFighterState;
    if (ok) {
      const dmg = rollDamage(me, enemy, combo % 2, combo);
      const nextHp = Math.max(0, enemyHp - dmg.amount);
      const nextCombo = Math.min(5, combo + 1);
      setCombo(nextCombo);
      setEnemyHp(nextHp);
      setHit({ side: 'enemy', amount: dmg.amount, strong: dmg.typeMult > 1 });
      setFx((f) => ({
        trigger: f.trigger + 1,
        type: me.type,
        from: 'me',
        target: 'enemy',
        moveIndex: combo % 2,
      }));
      setLog(
        dmg.typeMult > 1
          ? `${me.name}의 ${dmg.move}! 효과가 굉장했다! (-${dmg.amount})`
          : `${me.name}의 ${dmg.move}! (-${dmg.amount})`,
      );
      playSfx(dmg.typeMult > 1 ? 'levelup' : 'correct');
      haptic(12);
      window.setTimeout(() => {
        setHit(null);
        if (nextHp <= 0) {
          endBattle(true);
          return;
        }
        nextQuestion();
      }, 900);
      return;
    }

    const dmg = rollDamage(enemy, me, Math.floor(Math.random() * 2), 0);
    const nextHp = Math.max(0, playerHp - dmg.amount);
    setCombo(0);
    setPlayerHp(nextHp);
    setHit({ side: 'me', amount: dmg.amount, strong: dmg.typeMult > 1 });
    setFx((f) => ({
      trigger: f.trigger + 1,
      type: enemy.type,
      from: 'enemy',
      target: 'me',
      moveIndex: Math.floor(Math.random() * 2),
    }));
    setLog(`${enemy.name}의 ${dmg.move}! (-${dmg.amount}) 정답은 "${question.answer}"`);
    playSfx('wrong');
    haptic(30);
    window.setTimeout(() => {
      setHit(null);
      if (nextHp <= 0) {
        endBattle(false);
        return;
      }
      nextQuestion();
    }, 1200);
  };

  const nextQuestion = () => {
    setPicked(null);
    setBusy(false);
    if (qIndex + 1 >= questions.length) {
      // 문제가 떨어지면 새로 뽑습니다.
      setQuestions(buildSession(game.decks, 40, undefined, 'normal', true));
      setQIndex(0);
      return;
    }
    setQIndex((i) => i + 1);
  };

  if (phase === 'select') {
    return (
      <div className="screen">
        <div className="panel">
          <div className="row">
            <PetPortrait
              stage={stage}
              equipped={game.equipped}
              species={game.activeSpecies}
              size={84}
              happy
              mood={game.pet.satiety < 20 ? 'hungry' : 'normal'}
            />
            <div className="grow">
              <h2>숙제 몬스터 대결</h2>
              <p className="tiny dim">문제를 맞히면 내 친구가 공격해요. 틀리면 몬스터가 반격!</p>
              <div className="row" style={{ gap: 6, marginTop: 6 }}>
                <span className="chip mint">
                  {TYPE_EMOJI[species.type]} {species.type}
                </span>
                <span className="chip">Lv.{level}</span>
                <span className="chip gold">❤ {me.maxHp}</span>
                <span className="chip">
                  {'★'.repeat(bondStars(game.bonds[species.id] ?? 0)) || '☆'} 친밀도
                </span>
              </div>
            </div>
          </div>
          <p className="tiny dim" style={{ marginTop: 8 }}>
            지금 함께하는 친구는 <b>{species.name}</b>이에요. 도감에서 다른 친구로 바꾸면 능력치와 타입이
            달라져요.
          </p>
        </div>

        {!hasCards && (
          <div className="panel flat red small">
            대결에는 단어장 카드가 필요해요. 공부 화면에서 사진으로 단어장을 먼저 만들어 주세요.
          </div>
        )}

        <div className="battle-list">
          {ENEMIES.map((enemy) => {
            const mult = typeMultiplier(species.type, enemy.type);
            const cleared = game.stats.defeated.includes(enemy.id);
            return (
              <div key={enemy.id} className={`battle-card ${cleared ? 'cleared' : ''}`}>
                <PetPortrait
                  stage={enemy.stage}
                  equipped={{}}
                  species={enemy.lookId}
                  size={84}
                  angry
                />
                <div className="grow">
                  <div className="row between">
                    <span className="small bold">{enemy.name}</span>
                    <span className="chip tiny">
                      {TYPE_EMOJI[enemy.type]} {enemy.type}
                    </span>
                  </div>
                  <div className="tiny dim">{enemy.kind}</div>
                  <div className="row" style={{ gap: 4, marginTop: 4 }}>
                    <span className="chip tiny gold">🪙 {enemy.coin}</span>
                    <span className="chip tiny mint">+{enemy.xp} XP</span>
                    {cleared && <span className="chip tiny">클리어</span>}
                  </div>
                  <div className="tiny" style={{ marginTop: 4, color: mult > 1 ? 'var(--mint)' : mult < 1 ? 'var(--red)' : 'var(--dim)' }}>
                    상성: {mult > 1 ? '유리해요!' : mult < 1 ? '불리해요…' : '보통'}
                  </div>
                </div>
                <button className="btn sm primary" disabled={!hasCards} onClick={() => start(enemy.id)}>
                  도전
                </button>
              </div>
            );
          })}
        </div>
        <p className="tiny dim center">
          이기는 방법: 문제를 맞혀 공격! 연속으로 맞히면 공격이 점점 세져요. 틀리면 반격당해요.
        </p>

        <div className="panel tight">
          <div className="row between">
            <span className="tiny dim">이번 주 대결 랭킹</span>
            <span className="tiny dim">월요일에 새로 시작해요</span>
          </div>
          <div className="col" style={{ gap: 6, marginTop: 8 }}>
            {profileList()
              .slice()
              .sort(
                (a, b) =>
                  b.stats.weekWins - a.stats.weekWins ||
                  b.stats.battleWins - a.stats.battleWins ||
                  b.pet.xp - a.pet.xp,
              )
              .map((profile, index) => (
                <div
                  key={profile.id}
                  className={`rank-row ${profile.id === game.id ? 'me' : ''}`}
                >
                  <span className="rank-medal">
                    {['🥇', '🥈', '🥉'][index] ?? `${index + 1}.`}
                  </span>
                  <span className="small grow">
                    {profile.emoji} {profile.name}
                  </span>
                  <span className="tiny dim">누적 {profile.stats.battleWins}승</span>
                  <span className="chip tiny gold">이번 주 {profile.stats.weekWins}승</span>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'battle' && enemyFighterState) {
    const enemy = enemyById(enemyId ?? ENEMIES[0].id);
    return (
      <div className="screen battle-screen" style={{ position: 'relative' }}>
        <div className="battle-row">
          <div className={`battle-side enemy ${hit?.side === 'enemy' ? 'hit' : ''}`}>
            <PetPortrait stage={enemy.stage} equipped={{}} species={enemy.lookId} size={88} angry />
            <div className="grow">
              <div className="row between">
                <span className="small bold">{enemy.name}</span>
                <span className="tiny dim">
                  {enemyHp} / {enemyFighterState.maxHp}
                </span>
              </div>
              <HpBar hp={enemyHp} maxHp={enemyFighterState.maxHp} color="red" />
              <div className="tiny dim" style={{ marginTop: 2 }}>
                {TYPE_EMOJI[enemy.type]} {enemy.type}
              </div>
            </div>
            {hit?.side === 'enemy' && (
              <span key={`e-${turns}`} className={`dmg-pop ${hit.strong ? 'strong' : ''}`}>
                -{hit.amount}
              </span>
            )}
          </div>

          <div className={`battle-side me ${hit?.side === 'me' ? 'hit' : ''}`}>
            <PetPortrait
              stage={stage}
              equipped={game.equipped}
              species={game.activeSpecies}
              size={88}
              mood={game.pet.satiety < 20 ? 'hungry' : 'normal'}
            />
            <div className="grow">
              <div className="row between">
                <span className="small bold">{me.name}</span>
                <span className="tiny dim">
                  {playerHp} / {me.maxHp}
                </span>
              </div>
              <HpBar hp={playerHp} maxHp={me.maxHp} color="mint" />
              <div className="tiny dim" style={{ marginTop: 2 }}>
                {TYPE_EMOJI[me.type]} {me.type}
                {combo > 0 && <span className="mint"> · 콤보 {combo}</span>}
              </div>
            </div>
            {hit?.side === 'me' && (
              <span key={`m-${turns}`} className={`dmg-pop ${hit.strong ? 'strong' : ''}`}>
                -{hit.amount}
              </span>
            )}
          </div>
        </div>

        <BattleFx
          trigger={fx.trigger}
          type={fx.type}
          from={fx.from}
          target={fx.target}
          moveIndex={fx.moveIndex}
        />

        <div className="battle-log">{log}</div>

        {question && (
          <>
            <div className="panel question-panel battle-question">              <span className="question-instruction">{question.instruction}</span>
              {question.kind === 'blank' && question.parts ? (
                <div className="question-main sentence">
                  {question.parts.before}
                  <span className="blank">{question.parts.blank}</span>
                  {question.parts.after}
                </div>
              ) : (
                <div className="question-main">{question.prompt}</div>
              )}
            </div>
            <div className="options">
              {question.options.map((option, index) => {
                const state = picked
                  ? option === question.answer
                    ? 'correct'
                    : option === picked
                      ? 'wrong'
                      : 'quiet'
                  : '';
                return (
                  <button
                    key={`${option}-${index}`}
                    className={`option ${state}`}
                    disabled={busy}
                    onClick={() => answer(option)}
                  >
                    <span className="num">{index + 1}</span>
                    <span className="grow">{option}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <button
          className="btn sm ghost"
          onClick={() => {
            setPhase('select');
            setEnemyFighterState(null);
          }}
        >
          도망가기
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      {summary && (
        <>
          <div className="panel center">
            <PetPortrait
              stage={stage}
              equipped={game.equipped}
              species={game.activeSpecies}
              size={132}
              happy={summary.won}
            />
            <h2 style={{ marginTop: 6 }}>{summary.won ? '승리!' : '아쉬워요…'}</h2>
            <p className="small dim">
              {summary.won
                ? `${summary.turns}번 만에 물리쳤어요!`
                : '조금만 더 공부하고 다시 도전해 봐요.'}
            </p>
          </div>

          <div className="reward-grid">
            <div className="reward-box">
              <span className="tiny dim">코인</span>
              <span className="value">{summary.coin > 0 ? `+${formatNumber(summary.coin)}` : '—'}</span>
            </div>
            <div className="reward-box">
              <span className="tiny dim">경험치</span>
              <span className="value">+{formatNumber(summary.xp)}</span>
            </div>
          </div>

          {summary.firstClear && (
            <div className="panel flat center gold small">🏅 첫 클리어! 보너스 코인을 받았어요</div>
          )}

          <div className="row" style={{ gap: 6 }}>
            <button className="btn grow" onClick={() => setPhase('select')}>
              다시 도전
            </button>
            <button className="btn grow primary" onClick={() => go({ name: 'collection' })}>
              도감 보기
            </button>
          </div>
          <button className="btn big" onClick={() => go({ name: 'home' })}>
            모찌방으로
          </button>
        </>
      )}
    </div>
  );
}
