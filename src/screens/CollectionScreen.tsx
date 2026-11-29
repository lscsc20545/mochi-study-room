import { useState } from 'react';
import { actions, useGame } from '../game/store';
import { PET_SPECIES, bondProgress, bondStars, petProgress, speciesById, type PetSpecies } from '../game/pets';
import { levelInfo, stageOf } from '../game/engine';
import { PetPortrait } from '../components/PetCanvas';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { playSfx } from '../audio';
import type { Route } from '../routes';

function progressLabel(pet: PetSpecies, value: number): string {
  const target = pet.unlock.value;
  switch (pet.unlock.kind) {
    case 'level':
      return `레벨 ${Math.min(value, target)} / ${target}`;
    case 'streak':
      return `${Math.min(value, target)} / ${target}일 연속`;
    case 'cards':
      return `카드 ${Math.min(value, target)} / ${target}개`;
    case 'perfect':
      return `완벽한 세션 ${Math.min(value, target)} / ${target}번`;
    default:
      return `${value} / ${target}`;
  }
}

export function CollectionScreen({ go }: { go: (r: Route) => void }) {
  const game = useGame();
  const notify = useToast();
  const [selected, setSelected] = useState<string | null>(null);
  const unlockedCount = PET_SPECIES.filter((pet) => game.unlockedPets.includes(pet.id)).length;
  const complete = unlockedCount >= PET_SPECIES.length;
  const current = speciesById(game.activeSpecies);
  const stage = stageOf(levelInfo(game.pet.xp).level);
  const detail = selected ? speciesById(selected) : null;
  const detailUnlocked = detail ? game.unlockedPets.includes(detail.id) : false;
  const detailValue = detail ? petProgress(detail, game) : 0;

  return (
    <div className="screen">
      <div className="panel">
        <div className="row between">
          <h2>모찌의 친구들</h2>
          <span className="chip gold">
            {unlockedCount} / {PET_SPECIES.length}
          </span>
        </div>
        <p className="tiny dim" style={{ marginTop: 4 }}>
          공부하다 보면 새로운 친구가 찾아와요. 만난 친구는 모찌의 모습으로 함께 다닐 수 있어요.
        </p>
        <div className="bar" style={{ marginTop: 8 }}>
          <div
            className="bar-fill gold"
            style={{ width: `${(unlockedCount / PET_SPECIES.length) * 100}%` }}
          />
        </div>
        <div className="row between" style={{ marginTop: 8 }}>
          <span className="tiny dim">지금 함께하는 친구</span>
          <span className="chip mint">
            {current.name} · {current.kind}
          </span>
        </div>
        {complete && (
          <div className="panel flat center gold small" style={{ marginTop: 8 }}>
            🎉 도감 완성! <b>무지개 왕관</b>을 받았어요 (경험치 +20%)
          </div>
        )}
        <button
          className="btn pink big"
          style={{ marginTop: 8 }}
          onClick={() => {
            playSfx('open');
            go({ name: 'battle' });
          }}
        >
          ⚔️ 숙제 몬스터와 대결하기
        </button>
      </div>

      <div className="collection-grid">
        {PET_SPECIES.map((pet) => {
          const owned = game.unlockedPets.includes(pet.id);
          const active = game.activeSpecies === pet.id;
          const value = petProgress(pet, game);
          const bond = game.bonds[pet.id] ?? 0;
          const stars = bondStars(bond);
          return (
            <button
              key={pet.id}
              className={`collection-card ${owned ? '' : 'locked'} ${active ? 'active' : ''}`}
              onClick={() => {
                playSfx('tap');
                setSelected(pet.id);
              }}
            >
              <span className="collection-portrait">
                <PetPortrait
                  stage={owned ? stage : 3}
                  equipped={owned && active ? game.equipped : {}}
                  species={pet.id}
                  size={96}
                  happy={owned && active}
                />
              </span>
              <span className="collection-name">{owned ? pet.name : '???'}</span>
              <span className="tiny dim">{owned ? pet.kind : pet.unlockText}</span>
              {owned && (
                <span className="tiny" style={{ color: stars > 0 ? 'var(--gold)' : 'var(--dim)' }}>
                  {'★'.repeat(stars)}
                  {'☆'.repeat(3 - stars)}
                </span>
              )}
              {active && <span className="chip tiny gold">함께하는 중</span>}
              {!owned && (
                <span className="tiny" style={{ color: 'var(--sky)' }}>
                  {progressLabel(pet, value)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="tiny dim center">
        조건을 채우면 자동으로 도감에 추가되고, 새 친구가 찾아왔다고 알려 줘요.
      </p>

      {detail && (
        <Modal
          title={detailUnlocked ? '친구 정보' : '아직 만나지 못한 친구'}
          onClose={() => setSelected(null)}
        >
          <div className="col" style={{ alignItems: 'center', gap: 6 }}>
            <div className={detailUnlocked ? '' : 'silhouette'}>
              <PetPortrait
                stage={detailUnlocked ? stage : 3}
                equipped={detailUnlocked && game.activeSpecies === detail.id ? game.equipped : {}}
                species={detail.id}
                size={128}
                happy={detailUnlocked}
              />
            </div>
            <span className="small bold">
              {detailUnlocked ? `${detail.name} · ${detail.kind}` : `??? · ${detail.kind}`}
            </span>
            {detailUnlocked ? (
              <span className="tiny dim">{detail.personality}</span>
            ) : (
              <span className="tiny sky">{detail.unlockText}</span>
            )}
          </div>

          {detailUnlocked ? (
            <>
              <div className="panel flat" style={{ padding: 10 }}>
                <div className="row wrap" style={{ gap: 4 }}>
                  {detail.likes.map((like) => (
                    <span key={like} className="chip tiny">
                      💛 {like}
                    </span>
                  ))}
                </div>
                <p className="small" style={{ marginTop: 8, color: 'var(--mint)' }}>
                  “{detail.quote}”
                </p>
              </div>
              <p className="small dim" style={{ lineHeight: 1.6 }}>
                {detail.story}
              </p>
              <div className="panel flat" style={{ padding: 10 }}>
                <div className="row between tiny">
                  <span className="dim">친밀도</span>
                  <span className="gold">
                    {'★'.repeat(bondProgress(game.bonds[detail.id] ?? 0).stars)}
                    {'☆'.repeat(3 - bondProgress(game.bonds[detail.id] ?? 0).stars)}
                  </span>
                </div>
                <div className="bar" style={{ height: 10, marginTop: 4 }}>
                  <div
                    className="bar-fill gold"
                    style={{ width: `${bondProgress(game.bonds[detail.id] ?? 0).ratio * 100}%` }}
                  />
                </div>
                <p className="tiny dim" style={{ marginTop: 4 }}>
                  함께 퀴즈를 맞히거나 대결에서 이기면 친밀도가 올라가고, 별 하나당 전투 능력치 +5%가 돼요.
                </p>
              </div>
              {game.activeSpecies === detail.id ? (
                <button className="btn big" disabled>
                  지금 함께하는 중
                </button>
              ) : (
                <button
                  className="btn primary big"
                  onClick={() => {
                    if (actions.setSpecies(detail.id)) {
                      playSfx('pop');
                      notify(`${detail.name}의 모습으로 변신!`);
                      setSelected(null);
                    }
                  }}
                >
                  {detail.name}의 모습으로 함께하기
                </button>
              )}
              <button
                className="btn big"
                onClick={() => {
                  actions.setSpecies(detail.id);
                  setSelected(null);
                  go({ name: 'battle' });
                }}
              >
                ⚔️ 이 친구로 대결하기
              </button>
            </>
          ) : (
            <>
              <div className="bar" style={{ marginTop: 4 }}>
                <div
                  className="bar-fill"
                  style={{ width: `${Math.min(100, (detailValue / detail.unlock.value) * 100)}%` }}
                />
              </div>
              <p className="tiny dim center">{progressLabel(detail, detailValue)}</p>
              <p className="small dim center">조금만 더 공부하면 만날 수 있어요!</p>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
