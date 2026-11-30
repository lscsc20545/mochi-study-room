import { useState } from 'react';
import { actions, profileList, useGame } from '../game/store';
import { DECK_COLORS, DECK_COLOR_HEX, PROFILE_EMOJI, ROOM_THEMES } from '../game/data';
import { formatNumber, levelInfo, stageOf, STAGE_SHORT } from '../game/engine';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { playSfx } from '../audio';
import type { Profile } from '../game/types';
import type { Route } from '../routes';

interface EditorState {
  id: string | null;
}

export function ProfilesScreen({ go }: { go: (r: Route) => void }) {
  useGame();
  const notify = useToast();
  const profiles = profileList();
  const needsOnboarding = profiles.length === 0;
  const [editor, setEditor] = useState<EditorState | null>(needsOnboarding ? { id: null } : null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(PROFILE_EMOJI[0]);
  const [color, setColor] = useState<Profile['color']>('mint');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const openEditor = (profile?: Profile) => {
    setEditor({ id: profile?.id ?? null });
    setName(profile?.name ?? '');
    setEmoji(profile?.emoji ?? PROFILE_EMOJI[Math.floor(Math.random() * PROFILE_EMOJI.length)]);
    setColor(profile?.color ?? DECK_COLORS[Math.floor(Math.random() * DECK_COLORS.length)]);
    playSfx('open');
  };

  const submit = () => {
    const safeName = name.trim();
    if (!safeName) {
      notify('이름을 적어주세요');
      return;
    }
    if (editor?.id) {
      actions.updateProfile(editor.id, { name: safeName, emoji, color });
      notify(`${safeName}(으)로 이름을 바꿨어요`);
      setEditor(null);
      return;
    }
    actions.createProfile({ name: safeName, emoji, color });
    playSfx('levelup');
    setEditor(null);
    go({ name: 'home' });
  };

  return (
    <div className="screen">
      <div className="panel">
        <h2>{needsOnboarding ? '모찌의 공부방에 온 걸 환영해요!' : '누가 공부할까요?'}</h2>
        <p className="tiny dim" style={{ marginTop: 4 }}>
          {needsOnboarding
            ? '이름을 정하면 나만의 모찌와 단어장이 만들어져요. 기록은 이 기기에만 저장돼요.'
            : '아이마다 모찌·코인·단어장이 따로 관리돼요. 자기 카드를 골라 주세요.'}
        </p>
      </div>

      {profiles.length > 0 && (
        <button className="btn big" onClick={() => go({ name: 'parent' })}>
          👨‍👩‍👧 부모님 리포트 (전체 아이 현황)
        </button>
      )}

      {profiles.length > 0 && (
        <div className="profile-grid">
          {profiles.map((profile) => {
            const info = levelInfo(profile.pet.xp);
            const stage = stageOf(info.level);
            const theme = ROOM_THEMES.find((t) => t.id === profile.theme);
            return (
              <div key={profile.id} className="profile-card">
                <button
                  className="profile-main"
                  onClick={() => {
                    playSfx('pop');
                    actions.switchProfile(profile.id);
                    go({ name: 'home' });
                  }}
                >
                  <ProfileAvatar emoji={profile.emoji} color={profile.color} size={52} />
                  <span className="profile-name">{profile.name}</span>
                  <span className="tiny dim">
                    Lv.{info.level} · {STAGE_SHORT[stage]}
                  </span>
                  <span className="tiny gold">🪙 {formatNumber(profile.coins)}</span>
                  <span className="tiny dim">{theme?.emoji} {theme?.name}</span>
                </button>
                <button className="profile-edit" onClick={() => openEditor(profile)} aria-label="프로필 수정">
                  ✎
                </button>
              </div>
            );
          })}

          <button className="profile-card add" onClick={() => openEditor()}>
            <span className="profile-add">＋</span>
            <span className="small">아이 추가</span>
            <span className="tiny dim">새 모찌와 단어장</span>
          </button>
        </div>
      )}

      {!needsOnboarding && (
        <button className="btn big" onClick={() => go({ name: 'home' })}>
          닫기
        </button>
      )}

      <p className="tiny dim center" style={{ marginTop: 4 }}>
        기록은 기기 브라우저에 저장돼요. 설정에서 파일로 백업할 수 있어요.
      </p>

      {editor && (
        <Modal
          title={editor.id ? '프로필 수정' : '누구의 공부방인가요?'}
          dismissable={!needsOnboarding}
          onClose={() => setEditor(null)}
        >
          <label className="tiny dim" htmlFor="profile-name">
            이름
          </label>
          <input
            id="profile-name"
            className="input"
            value={name}
            maxLength={12}
            placeholder="예: 지우"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit();
            }}
          />

          <span className="tiny dim">얼굴</span>
          <div className="row wrap" style={{ gap: 4 }}>
            {PROFILE_EMOJI.map((item) => (
              <button
                key={item}
                className={`btn sm ${emoji === item ? 'gold' : 'ghost'}`}
                style={{ padding: '4px 6px' }}
                onClick={() => {
                  setEmoji(item);
                  playSfx('tap');
                }}
              >
                {item}
              </button>
            ))}
          </div>

          <span className="tiny dim">색</span>
          <div className="row wrap" style={{ gap: 6 }}>
            {DECK_COLORS.map((item) => (
              <button
                key={item}
                aria-label={`색 ${item}`}
                className={`swatch ${color === item ? 'on' : ''}`}
                style={{ background: DECK_COLOR_HEX[item] }}
                onClick={() => setColor(item)}
              />
            ))}
          </div>

          <div className="row" style={{ gap: 6, marginTop: 4 }}>
            {editor.id && profiles.length > 1 && (
              <button className="btn sm pink" onClick={() => setConfirmDelete(editor.id)}>
                삭제
              </button>
            )}
            <button className="btn grow" onClick={() => setEditor(null)} disabled={needsOnboarding}>
              취소
            </button>
            <button className="btn primary grow" onClick={submit}>
              {editor.id ? '저장' : '시작하기'}
            </button>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="이 프로필을 지울까요?" onClose={() => setConfirmDelete(null)}>
          <p className="small dim center">
            이 아이의 모찌, 코인, 단어장, 학습 기록이 모두 사라져요. 되돌릴 수 없어요.
          </p>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn grow" onClick={() => setConfirmDelete(null)}>
              취소
            </button>
            <button
              className="btn pink grow"
              onClick={() => {
                if (actions.deleteProfile(confirmDelete)) {
                  notify('프로필을 지웠어요');
                  setConfirmDelete(null);
                  setEditor(null);
                } else {
                  notify('프로필이 하나뿐일 때는 지울 수 없어요');
                }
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
