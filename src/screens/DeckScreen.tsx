import { useState } from 'react';
import { actions, newCard, useGame } from '../game/store';
import { DECK_COLORS, DECK_EMOJI, DECK_COLOR_HEX } from '../game/data';
import { playSfx } from '../audio';
import { Modal } from '../components/Modal';
import type { Card, CardType } from '../game/types';
import type { Route } from '../routes';

const TYPE_LABEL: Record<CardType, string> = { word: '단어', sentence: '문장', math: '연산' };
const PROMPT_LABEL: Record<CardType, string> = { word: '영어 단어', sentence: '문장', math: '수식' };
const ANSWER_LABEL: Record<CardType, string> = { word: '한국어 뜻', sentence: '빈칸에 들어갈 말', math: '정답' };

export function DeckScreen({ deckId, go }: { deckId: string; go: (r: Route) => void }) {
  const game = useGame();
  const deck = game.decks.find((d) => d.id === deckId);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');

  if (!deck) {
    return (
      <div className="screen">
        <div className="empty">단어장을 찾을 수 없어요.</div>
        <button className="btn big" onClick={() => go({ name: 'study' })}>
          돌아가기
        </button>
      </div>
    );
  }

  const update = (card: Card, patch: Partial<Card>) => actions.updateCard(deck.id, card.id, patch);
  const wrongCards = deck.cards.filter((card) => card.wrong > 0);
  const shownCards = filter === 'wrong' ? wrongCards : deck.cards;

  return (
    <div className="screen">
      <div className="row between">
        <button className="btn sm ghost" onClick={() => go({ name: 'study' })}>
          ‹ 목록
        </button>
        <span className="chip">{deck.cards.length}개 카드</span>
      </div>

      <div className="panel">
        <div className="row" style={{ gap: 10 }}>
          {deck.photo ? (
            <img className="deck-thumb" src={deck.photo} alt="단어장 사진" style={{ width: 56, height: 56 }} />
          ) : (
            <span className="deck-emoji" style={{ width: 56, height: 56, fontSize: 26 }}>
              {deck.emoji}
            </span>
          )}
          <div className="grow">
            <input
              className="input"
              value={deck.name}
              maxLength={20}
              onChange={(e) => actions.updateDeck(deck.id, { name: e.target.value })}
            />
            <div className="tiny dim" style={{ marginTop: 4 }}>
              이름을 눌러 바꿀 수 있어요
            </div>
          </div>
        </div>

        <div className="row wrap" style={{ gap: 4, marginTop: 8 }}>
          {DECK_EMOJI.map((emoji) => (
            <button
              key={emoji}
              className={`btn sm ${deck.emoji === emoji ? 'gold' : 'ghost'}`}
              style={{ padding: '4px 6px' }}
              onClick={() => {
                actions.updateDeck(deck.id, { emoji });
                playSfx('tap');
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
        <div className="row wrap" style={{ gap: 4, marginTop: 4 }}>
          {DECK_COLORS.map((color) => (
            <button
              key={color}
              aria-label={`색상 ${color}`}
              className={`swatch ${deck.color === color ? 'on' : ''}`}
              style={{ background: DECK_COLOR_HEX[color] }}
              onClick={() => actions.updateDeck(deck.id, { color })}
            />
          ))}
        </div>
      </div>

      <button
        className="btn primary big"
        disabled={deck.cards.length === 0}
        onClick={() => go({ name: 'quiz', deckIds: [deck.id], count: Math.min(10, deck.cards.length) })}
      >
        ▶ 이 단어장으로 공부하기
      </button>

      {wrongCards.length > 0 && (
        <button
          className="btn big"
          style={{ borderColor: 'var(--gold-dark)', color: 'var(--gold)' }}
          onClick={() =>
            go({
              name: 'quiz',
              deckIds: [deck.id],
              count: Math.min(10, wrongCards.length),
              mode: 'review',
            })
          }
        >
          🔁 틀린 카드 {wrongCards.length}개 복습하기
        </button>
      )}

      <div className="row" style={{ gap: 6 }}>
        <button className="btn grow sm" onClick={() => go({ name: 'import', deckId: deck.id })}>
          📷 사진으로 추가
        </button>
        <button
          className="btn grow sm"
          onClick={() => {
            actions.addCards(deck.id, [newCard('word')]);
            playSfx('tap');
          }}
        >
          ＋ 카드 추가
        </button>
        <button className="btn sm" onClick={() => setConfirmDelete(true)}>
          🗑
        </button>
      </div>

      <div className="row wrap" style={{ gap: 4, marginTop: 2 }}>
        <button
          className={`btn sm ${filter === 'all' ? 'mint' : 'ghost'}`}
          onClick={() => setFilter('all')}
        >
          전체 {deck.cards.length}
        </button>
        <button
          className={`btn sm ${filter === 'wrong' ? 'gold' : 'ghost'}`}
          disabled={wrongCards.length === 0}
          onClick={() => setFilter('wrong')}
        >
          🔁 틀린 카드 {wrongCards.length}
        </button>
      </div>

      <div className="list-tight">
        {deck.cards.length === 0 && <div className="empty">카드가 없어요. 사진이나 직접 입력으로 추가해 보세요.</div>}
        {deck.cards.length > 0 && shownCards.length === 0 && (
          <div className="empty">틀린 카드가 없어요. 아주 잘하고 있어요! 🎉</div>
        )}
        {shownCards.map((card) => {
          const open = editing === card.id;
          return (
            <div key={card.id} className="card-row">
              <div className="row between">
                <div className="row" style={{ gap: 6 }}>
                  <span className={`chip ${card.type === 'word' ? 'mint' : card.type === 'sentence' ? 'sky' : 'gold'}`}>
                    {TYPE_LABEL[card.type]}
                  </span>
                  <span className="tiny dim">
                    정답 {card.correct}/{card.seen}
                  </span>
                  {card.wrong > 0 && <span className="chip tiny red">틀림 {card.wrong}</span>}
                </div>
                <div className="row" style={{ gap: 4 }}>
                  <button className="btn sm ghost" onClick={() => setEditing(open ? null : card.id)}>
                    {open ? '접기' : '수정'}
                  </button>
                  <button className="btn sm ghost" onClick={() => actions.deleteCard(deck.id, card.id)}>
                    ✕
                  </button>
                </div>
              </div>

              {open ? (
                <div className="col" style={{ gap: 6 }}>
                  <select
                    className="input"
                    value={card.type}
                    onChange={(e) => update(card, { type: e.target.value as CardType })}
                  >
                    <option value="word">단어</option>
                    <option value="sentence">문장</option>
                    <option value="math">연산</option>
                  </select>
                  <input
                    className="input"
                    value={card.prompt}
                    placeholder={PROMPT_LABEL[card.type]}
                    onChange={(e) => update(card, { prompt: e.target.value })}
                  />
                  <input
                    className="input answer"
                    value={card.answer}
                    placeholder={ANSWER_LABEL[card.type]}
                    onChange={(e) => update(card, { answer: e.target.value })}
                  />
                  {card.type === 'sentence' && (
                    <p className="tiny dim">빈칸에 들어갈 말이 문장 안에 그대로 있어야 문제가 만들어져요.</p>
                  )}
                </div>
              ) : (
                <div className="row wrap" style={{ gap: 6 }}>
                  <span className="small grow" style={{ wordBreak: 'break-all' }}>
                    {card.prompt || '(비어 있음)'}
                  </span>
                  <span className="small gold">→ {card.answer || '(정답 없음)'}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {confirmDelete && (
        <Modal title="단어장을 지울까요?" onClose={() => setConfirmDelete(false)}>
          <p className="small dim center">
            {deck.name}의 카드 {deck.cards.length}개가 함께 사라져요. 되돌릴 수 없어요.
          </p>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn grow" onClick={() => setConfirmDelete(false)}>
              취소
            </button>
            <button
              className="btn pink grow"
              onClick={() => {
                actions.deleteDeck(deck.id);
                go({ name: 'study' });
              }}
            >
              지우기
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
