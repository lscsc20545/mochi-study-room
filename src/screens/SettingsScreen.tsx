import { useEffect, useRef, useState } from 'react';
import { actions, useGame } from '../game/store';
import { formatNumber, levelInfo, stageOf, STAGE_SHORT } from '../game/engine';
import { initCloud, signIn, signOut, syncNow, useCloud } from '../game/cloud';
import {
  DEFAULT_AI,
  clearAiSettings,
  loadAiSettings,
  saveAiSettings,
  testAiConnection,
} from '../game/ai';
import { playSfx } from '../audio';
import { Modal } from '../components/Modal';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { useToast } from '../components/Toast';
import type { Route } from '../routes';

export function SettingsScreen({ go }: { go: (r: Route) => void }) {
  const game = useGame();
  const cloud = useCloud();
  const notify = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState<'profile' | 'all' | null>(null);
  const [nameDraft, setNameDraft] = useState(game.pet.name);
  const [kidDraft, setKidDraft] = useState(game.name);
  const initialAi = loadAiSettings();
  const [aiKey, setAiKey] = useState(initialAi.apiKey);
  const [aiModel, setAiModel] = useState(initialAi.model);
  const [aiBase, setAiBase] = useState(initialAi.baseUrl);
  const [aiStatus, setAiStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [aiTesting, setAiTesting] = useState(false);

  useEffect(() => {
    void initCloud();
  }, []);
  const info = levelInfo(game.pet.xp);
  const cards = game.decks.reduce((sum, deck) => sum + deck.cards.length, 0);
  const wrong = game.decks.reduce(
    (sum, deck) => sum + deck.cards.filter((card) => card.wrong > 0).length,
    0,
  );
  const accuracy = game.stats.answered > 0 ? Math.round((game.stats.correct / game.stats.answered) * 100) : 0;

  const exportData = () => {
    const blob = new Blob([actions.exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mochi-study-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    notify('기록 파일을 저장했어요 (모든 아이 포함)');
  };

  return (
    <div className="screen">
      <div className="panel">
        <div className="row between">
          <div className="row" style={{ gap: 8 }}>
            <ProfileAvatar emoji={game.emoji} color={game.color} size={44} />
            <div>
              <h3>{game.name}의 공부방</h3>
              <p className="tiny dim">아이마다 모찌·코인·단어장이 따로 저장돼요</p>
            </div>
          </div>
          <button className="btn sm" onClick={() => go({ name: 'profiles' })}>
            전환
          </button>
        </div>
        <div className="col" style={{ marginTop: 10, gap: 4 }}>
          <span className="tiny dim">아이 이름 (프로필)</span>
          <div className="row" style={{ gap: 6 }}>
            <input
              className="input grow"
              value={kidDraft}
              maxLength={12}
              placeholder="아이 이름"
              onChange={(event) => setKidDraft(event.target.value)}
            />
            <button
              className="btn sm"
              onClick={() => {
                actions.updateProfile(game.id, { name: kidDraft });
                playSfx('pop');
                notify('아이 이름을 저장했어요');
              }}
            >
              저장
            </button>
          </div>
          <span className="tiny dim" style={{ marginTop: 6 }}>
            모찌 이름
          </span>
          <div className="row" style={{ gap: 6 }}>
            <input
              className="input grow"
              value={nameDraft}
              maxLength={12}
              placeholder="모찌 이름"
              onChange={(event) => setNameDraft(event.target.value)}
            />
            <button
              className="btn sm"
              onClick={() => {
                actions.renamePet(nameDraft);
                playSfx('pop');
                notify('모찌 이름을 저장했어요');
              }}
            >
              저장
            </button>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>소리</h3>
        <div className="row between" style={{ marginTop: 8 }}>
          <span className="small">효과음</span>
          <button
            className={`btn sm ${game.settings.sound ? 'mint' : 'ghost'}`}
            onClick={() => {
              const next = !game.settings.sound;
              actions.setSetting('sound', next);
              if (next) playSfx('pop');
            }}
          >
            {game.settings.sound ? '켜짐' : '꺼짐'}
          </button>
        </div>
        <div className="row between" style={{ marginTop: 6 }}>
          <span className="small">배경 음악</span>
          <button
            className={`btn sm ${game.settings.music ? 'mint' : 'ghost'}`}
            onClick={() => actions.setSetting('music', !game.settings.music)}
          >
            {game.settings.music ? '켜짐' : '꺼짐'}
          </button>
        </div>
        <p className="tiny dim" style={{ marginTop: 6 }}>
          소리 설정은 이 기기의 모든 아이에게 함께 적용돼요.
        </p>
      </div>

      <div className="panel">
        <h3>{game.name}의 기록</h3>
        <div className="list-tight" style={{ marginTop: 8 }}>
          <div className="row between tiny">
            <span className="dim">레벨 / 진화</span>
            <span>
              Lv.{info.level} · {STAGE_SHORT[stageOf(info.level)]}
            </span>
          </div>
          <div className="row between tiny">
            <span className="dim">푼 문제</span>
            <span>{game.stats.answered}문제</span>
          </div>
          <div className="row between tiny">
            <span className="dim">정답률</span>
            <span>{accuracy}%</span>
          </div>
          <div className="row between tiny">
            <span className="dim">최고 콤보</span>
            <span>{game.stats.bestCombo}연속</span>
          </div>
          <div className="row between tiny">
            <span className="dim">연속 목표 달성</span>
            <span>{game.stats.dayStreak}일</span>
          </div>
          <div className="row between tiny">
            <span className="dim">카드 / 단어장</span>
            <span>
              {cards}개 / {game.decks.length}권
            </span>
          </div>
          <div className="row between tiny">
            <span className="dim">복습할 카드</span>
            <span className={wrong > 0 ? 'gold' : 'dim'}>{wrong}개</span>
          </div>
          <div className="row between tiny">
            <span className="dim">보유 코인</span>
            <span className="gold">{formatNumber(game.coins)}</span>
          </div>
        </div>
      </div>

      <button className="btn pink big" onClick={() => go({ name: 'report' })}>
        📊 부모님 주간 리포트 보기
      </button>

      <div className="panel">
        <h3>계정 동기화</h3>
        {cloud.status === 'error' || cloud.status === 'unavailable' ? (
          <p className="tiny dim" style={{ marginTop: 6 }}>
            {cloud.message ?? '지금은 동기화를 쓸 수 없어요. 기록은 이 기기에 안전하게 저장됩니다.'}
          </p>
        ) : cloud.playerName ? (
          <>
            <p className="tiny dim" style={{ marginTop: 6 }}>
              <b style={{ color: 'var(--mint)' }}>{cloud.playerName}</b> 계정으로 로그인했어요.{' '}
              {cloud.cloud ? '기록이 계정에 저장되어 다른 기기에서도 이어집니다.' : '이 브라우저에만 저장돼요.'}
            </p>
            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              <button
                className="btn sm grow primary"
                disabled={cloud.busy}
                onClick={() => {
                  void syncNow();
                  notify('동기화했어요');
                }}
              >
                🔄 지금 동기화
              </button>
              <button className="btn sm grow" disabled={cloud.busy} onClick={() => void signOut()}>
                로그아웃
              </button>
            </div>
            <p className="tiny dim" style={{ marginTop: 6 }}>
              {cloud.lastSync
                ? `마지막 동기화: ${new Date(cloud.lastSync).toLocaleTimeString('ko-KR')}`
                : '아직 동기화 기록이 없어요'}
            </p>
          </>
        ) : (
          <>
            <p className="tiny dim" style={{ marginTop: 6 }}>
              로그인하면 두 아이의 기록을 계정에 저장해서 다른 기기(태블릿·폰)에서도 이어서 할 수 있어요.
              사진은 용량 때문에 동기화하지 않아요.
            </p>
            <button
              className="btn sm primary"
              style={{ marginTop: 8 }}
              disabled={cloud.busy || cloud.status === 'loading'}
              onClick={() => void signIn()}
            >
              {cloud.busy ? '로그인 중…' : '👤 로그인'}
            </button>
            {cloud.message && (
              <p className="tiny red" style={{ marginTop: 6 }}>
                {cloud.message}
              </p>
            )}
          </>
        )}
      </div>

      <div className="panel">
        <h3>AI 사진 판독 (DeepSeek)</h3>
        <p className="tiny dim" style={{ marginTop: 4 }}>
          비뚤어진 사진·손글씨·색 글씨가 섞인 학습지는 기기 OCR로 잘 읽히지 않아요. API 키를 넣으면 AI가
          사진을 보고 단어·문장·연산 카드를 만들어 줍니다.
        </p>
        <input
          className="input"
          style={{ marginTop: 8 }}
          type="password"
          placeholder="DeepSeek API 키 (sk-...)"
          value={aiKey}
          autoComplete="off"
          onChange={(event) => setAiKey(event.target.value)}
        />
        <div className="row" style={{ gap: 6, marginTop: 6 }}>
          <input
            className="input grow"
            value={aiModel}
            placeholder={DEFAULT_AI.model}
            onChange={(event) => setAiModel(event.target.value)}
          />
          <input
            className="input grow"
            value={aiBase}
            placeholder={DEFAULT_AI.baseUrl}
            onChange={(event) => setAiBase(event.target.value)}
          />
        </div>
        <div className="row" style={{ gap: 6, marginTop: 6 }}>
          <button
            className="btn sm grow primary"
            onClick={() => {
              saveAiSettings({ apiKey: aiKey, model: aiModel, baseUrl: aiBase });
              setAiStatus({ ok: true, message: '저장했어요. 이제 사진 화면에서 AI 판독을 쓸 수 있어요.' });
              playSfx('pop');
            }}
          >
            저장
          </button>
          <button
            className="btn sm grow"
            disabled={aiTesting}
            onClick={async () => {
              setAiTesting(true);
              setAiStatus(null);
              const result = await testAiConnection({ apiKey: aiKey, model: aiModel, baseUrl: aiBase });
              setAiStatus(result);
              setAiTesting(false);
            }}
          >
            {aiTesting ? '확인 중…' : '연결 확인'}
          </button>
          <button
            className="btn sm"
            onClick={() => {
              clearAiSettings();
              setAiKey('');
              setAiModel(DEFAULT_AI.model);
              setAiBase(DEFAULT_AI.baseUrl);
              setAiStatus({ ok: true, message: '키를 지웠어요.' });
            }}
          >
            삭제
          </button>
        </div>
        {aiStatus && (
          <p className={`tiny ${aiStatus.ok ? 'mint' : 'red'}`} style={{ marginTop: 6 }}>
            {aiStatus.message}
          </p>
        )}
        <p className="tiny dim" style={{ marginTop: 6, lineHeight: 1.6 }}>
          키는 <b>이 기기 브라우저에만</b> 저장되고, 사진을 읽을 때 api.deepseek.com 으로만 전송돼요.
          내보내기/클라우드 동기화에는 포함되지 않습니다. 사진 한 장당 보통 수십 원 이하예요.
        </p>
      </div>

      <div className="panel">
        <h3>기록 보관</h3>
        <p className="tiny dim" style={{ marginTop: 4 }}>
          기록은 <b>이 기기 브라우저</b>에만 남기 때문에, 아이가 다른 기기(휴대폰)에서 공부한 기록은 이 화면에 바로 보이지 않았어요. 그래서 기기를 오가는 경우 이 화면의 <b>⬇️ 전체 내보내기</b>로 파일을 만들어 <b>⬆️ 가져오기</b>하면 아이별 기록이 그대로 합쳐집니다(다른 아이 기록은 유지).
        </p>
        <div className="row" style={{ gap: 6, marginTop: 8 }}>
          <button className="btn sm grow" onClick={exportData}>
            ⬇️ 전체 내보내기
          </button>
          <button className="btn sm grow" onClick={() => fileRef.current?.click()}>
            ⬆️ 가져오기
          </button>
        </div>
        <div className="row" style={{ gap: 6, marginTop: 6 }}>
          <button className="btn sm grow" onClick={() => setResetOpen('profile')}>
            🧹 {game.name} 기록만 지우기
          </button>
          <button className="btn sm pink" onClick={() => setResetOpen('all')}>
            전체 초기화
          </button>
        </div>
      </div>

      <div className="panel">
        <h3>안드로이드에 설치하기</h3>
        <ol className="small dim" style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.7 }}>
          <li>Chrome에서 이 주소를 엽니다.</li>
          <li>오른쪽 위 ⋮ 메뉴를 누릅니다.</li>
          <li>“앱 설치” 또는 “홈 화면에 추가”를 선택합니다.</li>
          <li>홈 화면 아이콘으로 전체 화면 앱처럼 실행됩니다.</li>
        </ol>
        <p className="tiny dim" style={{ marginTop: 6 }}>
          카메라로 사진을 찍거나 앨범에서 고를 수 있고, 한 번 저장한 인식 엔진은 오프라인에서도 동작해요.
        </p>
      </div>

      <p className="tiny dim center" style={{ lineHeight: 1.7 }}>
        모찌의 공부방 v1.1 · 프로필 {game.profileCount}명
        <br />
        글꼴: Galmuri (quiple, SIL Open Font License) · 글자 인식: Tesseract.js (Apache-2.0)
      </p>

      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          const text = await file.text();
          if (actions.importJson(text)) notify('기록을 가져왔어요! (같은 아이는 가져온 기록으로 바꿔요)');
          else notify('파일을 읽지 못했어요');
        }}
      />

      {resetOpen && (
        <Modal
          title={resetOpen === 'all' ? '기기 전체를 초기화할까요?' : `${game.name} 기록을 지울까요?`}
          onClose={() => setResetOpen(null)}
        >
          <p className="small dim center">
            {resetOpen === 'all'
              ? '모든 아이의 모찌·코인·단어장·기록이 사라져요. 되돌릴 수 없어요.'
              : `${game.name}의 모찌·코인·단어장·기록만 사라져요. 다른 아이 기록은 그대로예요.`}
          </p>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn grow" onClick={() => setResetOpen(null)}>
              취소
            </button>
            <button
              className="btn pink grow"
              onClick={() => {
                if (resetOpen === 'all') {
                  actions.resetAll();
                } else {
                  actions.resetProfile();
                  setNameDraft('모찌');
                }
                setResetOpen(null);
                notify('정리했어요');
                go({ name: 'home' });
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
