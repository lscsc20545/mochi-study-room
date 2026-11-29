import { useState } from 'react';
import { useGame } from '../game/store';
import { formatNumber } from '../game/engine';
import { DECK_COLOR_HEX } from '../game/data';
import { reviewCards } from '../game/quiz';
import { playSfx } from '../audio';
import type { Route } from '../routes';

const LENGTHS = [5, 10, 15];

function accuracy(cards: { seen: number; correct: number }[]): number | null {
  const seen = cards.reduce((sum, c) => sum + c.seen, 0);
  const correct = cards.reduce((sum, c) => sum + c.correct, 0);
  if (seen === 0) return null;
  return Math.round((correct / seen) * 100);
}

export function StudyScreen({ go }: { go: (r: Route) => void }) {
  const game = useGame();
  const [count, setCount] = useState(10);
  const totalCards = game.decks.reduce((sum, d) => sum + d.cards.length, 0);
  const availableDecks = game.decks.filter((d) => d.cards.some((c) => c.prompt && c.answer));
  const wrongTotal = reviewCards(game.decks).length;

  return (
    <div className="screen">
      <div className="panel">
        <h2>오늘은 어떤 걸 공부할까?</h2>
        <p className="tiny dim" style={{ marginTop: 4 }}>
          학교 단어장이나 문제집을 사진으로 찍으면 모찌가 외울 카드로 바꿔줘요.
        </p>
        <button
          className="btn pink big"
          style={{ marginTop: 10 }}
          onClick={() => {
            playSfx('open');
            go({ name: 'import' });
          }}
        >
          📷 사진으로 단어장 만들기
        </button>
      </div>

      <div className="row between">
        <span className="small bold">문제 수</span>
        <div className="row" style={{ gap: 6 }}>
          {LENGTHS.map((len) => (
            <button
              key={len}
              className={`btn sm ${count === len ? 'gold' : 'ghost'}`}
              onClick={() => {
                setCount(len);
                playSfx('tap');
              }}
            >
              {len}문제
            </button>
          ))}
        </div>
      </div>

      {availableDecks.length > 1 && (
        <button
          className="btn primary big"
          onClick={() => {
            playSfx('open');
            go({ name: 'quiz', deckIds: availableDecks.map((d) => d.id), count });
          }}
        >
          🎲 전체 단어장 섞어서 공부하기
        </button>
      )}

      {wrongTotal > 0 && (
        <button
          className="btn big"
          style={{ borderColor: 'var(--gold-dark)', color: 'var(--gold)' }}
          onClick={() => {
            playSfx('open');
            go({ name: 'quiz', deckIds: [], count: Math.min(count, wrongTotal), mode: 'review' });
          }}
        >
          🔁 틀린 문제 {wrongTotal}개 복습하기
        </button>
      )}

      {totalCards === 0 && (
        <div className="empty">
          아직 카드가 없어요.
          <br />
          사진을 찍거나 직접 입력해서 첫 단어장을 만들어 보세요!
        </div>
      )}

      <div className="deck-list">
        {game.decks.map((deck) => {
          const acc = accuracy(deck.cards);
          const wrong = reviewCards(game.decks, deck.id).length;
          return (
            <div key={deck.id} className="col" style={{ gap: 6 }}>
              <button className="deck-card" onClick={() => go({ name: 'deck', deckId: deck.id })}>
                {deck.photo ? (
                  <img className="deck-thumb" src={deck.photo} alt="" />
                ) : (
                  <span
                    className="deck-emoji"
                    style={{
                      background: `${DECK_COLOR_HEX[deck.color]}22`,
                      borderColor: `${DECK_COLOR_HEX[deck.color]}77`,
                    }}
                  >
                    {deck.emoji}
                  </span>
                )}
                <div className="grow">
                  <div className="bold small">{deck.name}</div>
                  <div className="tiny dim">
                    카드 {deck.cards.length}개
                    {acc === null ? ' · 아직 기록 없음' : ` · 정답률 ${acc}%`}
                  </div>
                </div>
                <span className="tiny dim">›</span>
              </button>
              <div className="row" style={{ gap: 6 }}>
                <button
                  className="btn sm primary grow"
                  disabled={deck.cards.length === 0}
                  onClick={() => {
                    playSfx('open');
                    go({ name: 'quiz', deckIds: [deck.id], count });
                  }}
                >
                  ▶ 공부하기
                </button>
                {wrong > 0 && (
                  <button
                    className="btn sm gold"
                    onClick={() => {
                      playSfx('open');
                      go({
                        name: 'quiz',
                        deckIds: [deck.id],
                        count: Math.min(count, wrong),
                        mode: 'review',
                      });
                    }}
                  >
                    🔁 {wrong}
                  </button>
                )}
                <button className="btn sm grow" onClick={() => go({ name: 'import', deckId: deck.id })}>
                  📷 사진 추가
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel tight">
        <div className="row between tiny">
          <span className="dim">보유 코인</span>
          <span className="gold">🪙 {formatNumber(game.coins)}</span>
        </div>
        <div className="row between tiny">
          <span className="dim">총 푼 문제</span>
          <span>{game.stats.answered}문제</span>
        </div>
        <div className="row between tiny">
          <span className="dim">최고 콤보</span>
          <span>{game.stats.bestCombo}연속</span>
        </div>
      </div>
    </div>
  );
}
