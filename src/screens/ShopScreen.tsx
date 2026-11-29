import { useState } from 'react';
import { actions, useGame } from '../game/store';
import { PET_SPECIES } from '../game/pets';
import { FOODS, ROOM_THEMES, SHOP_ITEMS, SLOT_LABEL, SPECIAL_ITEMS, themeUnlocked } from '../game/data';
import { formatNumber, levelInfo, stageOf } from '../game/engine';
import { playSfx } from '../audio';
import { FoodIcon, ItemIcon } from '../components/Icons';
import { PetPortrait } from '../components/PetCanvas';
import { RoomThumb } from '../components/RoomThumb';
import { useToast } from '../components/Toast';
import type { Slot } from '../game/types';

const FILTERS: { key: Slot | 'all'; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'hat', label: '머리' },
  { key: 'face', label: '얼굴' },
  { key: 'neck', label: '목' },
  { key: 'back', label: '등' },
];

type Section = 'items' | 'room' | 'food';

export function ShopScreen() {
  const game = useGame();
  const notify = useToast();
  const [section, setSection] = useState<Section>('items');
  const [filter, setFilter] = useState<Slot | 'all'>('all');
  const info = levelInfo(game.pet.xp);
  const stage = stageOf(info.level);
  const complete = game.unlockedPets.length >= PET_SPECIES.length;
  const items = SHOP_ITEMS.filter((item) => filter === 'all' || item.slot === filter);

  return (
    <div className="screen">
      <div className="panel">
        <div className="row">
          <PetPortrait
            stage={stage}
            equipped={game.equipped}
            size={92}
            mood={game.pet.satiety < 20 ? 'hungry' : 'normal'}
          />
          <div className="grow">
            <h3>모찌 꾸미기 상점</h3>
            <p className="tiny dim">같은 자리에 하나만 착용할 수 있어요</p>
            <div className="row" style={{ gap: 6, marginTop: 6 }}>
              <span className="chip gold">🪙 {formatNumber(game.coins)}</span>
              <span className="chip">Lv.{info.level}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="row" style={{ gap: 4 }}>
        <button
          className={`btn sm grow ${section === 'items' ? 'mint' : 'ghost'}`}
          onClick={() => {
            setSection('items');
            playSfx('tap');
          }}
        >
          🎀 장비
        </button>
        <button
          className={`btn sm grow ${section === 'room' ? 'mint' : 'ghost'}`}
          onClick={() => {
            setSection('room');
            playSfx('tap');
          }}
        >
          🏠 방 테마
        </button>
        <button
          className={`btn sm grow ${section === 'food' ? 'mint' : 'ghost'}`}
          onClick={() => {
            setSection('food');
            playSfx('tap');
          }}
        >
          🍬 간식
        </button>
      </div>

      {section === 'items' && (
        <>
          <div className="row wrap" style={{ gap: 4 }}>
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={`btn sm ${filter === f.key ? 'gold' : 'ghost'}`}
                onClick={() => {
                  setFilter(f.key);
                  playSfx('tap');
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="shop-grid">
            {items.map((item) => {
              const owned = !!game.owned[item.id];
              const equipped = game.equipped[item.slot] === item.id;
              const affordable = game.coins >= item.price;
              return (
                <div key={item.id} className={`shop-item ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`}>
                  <ItemIcon id={item.id} size={52} />
                  <span className="name">{item.name}</span>
                  <span className="tiny dim">{SLOT_LABEL[item.slot]}</span>
                  <span className="desc">{item.desc}</span>
                  {owned ? (
                    <button
                      className={`btn sm ${equipped ? 'gold' : ''}`}
                      onClick={() => {
                        if (equipped) {
                          actions.equip(item.slot, null);
                          playSfx('tap');
                          notify(`${item.name} 벗었어요`);
                        } else {
                          actions.equip(item.slot, item.id);
                          playSfx('pop');
                          notify(`${item.name} 착용!`);
                        }
                      }}
                    >
                      {equipped ? '착용 해제' : '착용하기'}
                    </button>
                  ) : (
                    <button
                      className="btn sm primary"
                      disabled={!affordable}
                      onClick={() => {
                        if (actions.buyItem(item.id)) {
                          playSfx('coin');
                          notify(`${item.name} 구매 완료!`);
                        }
                      }}
                    >
                      🪙 {item.price}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <p className="tiny dim center">
            코인은 퀴즈를 맞히거나 자리비움 보상으로 모여요. 장비를 착용하면 자리비움 보상이 커져요!
          </p>
          {SPECIAL_ITEMS.filter((item) => game.owned[item.id]).length > 0 && (
            <div className="panel flat">
              <span className="tiny dim">특별한 장비</span>
              {SPECIAL_ITEMS.filter((item) => game.owned[item.id]).map((item) => {
                const equipped = game.equipped[item.slot] === item.id;
                return (
                  <div key={item.id} className="row" style={{ gap: 8, marginTop: 8 }}>
                    <ItemIcon id={item.id} size={44} />
                    <div className="grow">
                      <div className="small bold">{item.name}</div>
                      <div className="tiny dim">{item.desc}</div>
                    </div>
                    <button
                      className={`btn sm ${equipped ? 'gold' : 'primary'}`}
                      onClick={() => {
                        if (equipped) {
                          actions.equip(item.slot, null);
                        } else {
                          actions.equip(item.slot, item.id);
                          playSfx('pop');
                          notify(`${item.name} 착용!`);
                        }
                      }}
                    >
                      {equipped ? '착용 해제' : '착용하기'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {section === 'room' && (
        <>
          <div className="col" style={{ gap: 8 }}>
            {ROOM_THEMES.map((theme) => {
              const unlocked = themeUnlocked(theme.id, info.level, complete);
              const selected = game.theme === theme.id;
              return (
                <div
                  key={theme.id}
                  className="row"
                  style={{
                    gap: 10,
                    padding: 8,
                    background: 'var(--panel)',
                    border: `3px solid ${selected ? 'var(--gold)' : 'var(--line)'}`,
                    borderRadius: 6,
                    boxShadow: '0 3px 0 var(--shadow)',
                    opacity: unlocked ? 1 : 0.62,
                  }}
                >
                  <RoomThumb theme={theme.id} width={112} />
                  <div className="grow">
                    <div className="row between">
                      <span className="small bold">
                        {theme.emoji} {theme.name}
                      </span>
                      {selected && <span className="chip tiny gold">사용 중</span>}
                    </div>
                    <div className="tiny dim" style={{ marginTop: 2 }}>
                      {unlocked
                        ? theme.desc
                        : theme.unlockDex
                          ? `🔒 도감 ${PET_SPECIES.length}/${PET_SPECIES.length} 완성 시 열려요`
                          : `🔒 Lv.${theme.unlockLevel}에 열려요`}
                    </div>
                    <button
                      className="btn sm"
                      style={{ marginTop: 6 }}
                      disabled={!unlocked || selected}
                      onClick={() => {
                        actions.setTheme(theme.id);
                        playSfx('pop');
                        notify(`${theme.name}으로 바꿨어요`);
                      }}
                    >
                      {selected ? '사용 중' : unlocked ? '이 방으로 바꾸기' : '잠김'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="tiny dim center">모찌가 자랄수록(레벨) 새 방이 열려요.</p>
        </>
      )}

      {section === 'food' && (
        <>
          <div className="list-tight">
            {FOODS.map((food) => (
              <div key={food.id} className="panel flat" style={{ padding: 8 }}>
                <div className="row">
                  <FoodIcon id={food.id} size={36} />
                  <div className="grow">
                    <div className="row between">
                      <span className="bold small">{food.name}</span>
                      <span className="tiny dim">{game.treats[food.id] ?? 0}개 보유</span>
                    </div>
                    <div className="tiny dim">{food.desc}</div>
                  </div>
                  <button
                    className="btn sm"
                    disabled={game.coins < food.price}
                    onClick={() => {
                      if (actions.buyTreat(food.id)) {
                        playSfx('coin');
                        notify(`${food.name} 1개 구매!`);
                      }
                    }}
                  >
                    🪙 {food.price}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="tiny dim center">간식은 모찌방의 🍬 먹이주기에서 줄 수 있어요.</p>
        </>
      )}
    </div>
  );
}
