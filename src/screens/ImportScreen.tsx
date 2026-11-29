import { useRef, useState } from 'react';
import { actions, newCard, newDeck } from '../game/store';
import { DECK_EMOJI } from '../game/data';
import { hasAiKey, readWorksheetWithAi } from '../game/ai';
import { parseText, type ParsedEntry } from '../ocr/parse';
import { imageFileToDataUrl, recognizeImage, type OcrProgress } from '../ocr/ocr';
import { createSampleWordlist } from '../ocr/sample';
import { playSfx } from '../audio';
import { useToast } from '../components/Toast';
import type { CardType } from '../game/types';
import type { Route } from '../routes';

const TYPE_LABEL: Record<CardType, string> = { word: '단어', sentence: '문장', math: '연산' };

type Phase = 'pick' | 'ready' | 'working' | 'review' | 'manual';

export function ImportScreen({ deckId, go }: { deckId?: string; go: (r: Route) => void }) {
  const notify = useToast();
  const cameraRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);

  const [phase, setPhase] = useState<Phase>('pick');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [aiImage, setAiImage] = useState<string | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [rotate, setRotate] = useState(0);
  const [progress, setProgress] = useState<OcrProgress>({ status: '준비 중', progress: 0, phase: 'engine' });
  const [status, setStatus] = useState('사진을 읽는 중…');
  const [entries, setEntries] = useState<ParsedEntry[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [rawText, setRawText] = useState('');
  const [showRaw, setShowRaw] = useState(false);
  const [manualText, setManualText] = useState('');
  const [deckName, setDeckName] = useState('사진 단어장');
  const [emoji, setEmoji] = useState('📷');
  const [error, setError] = useState<string | null>(null);
  const [aiDone, setAiDone] = useState(false);

  const aiReady = hasAiKey();

  const applyText = (text: string, fromAi = false) => {
    const parsed = parseText(text);
    setRawText(text);
    setEntries(parsed.entries);
    setSkipped(parsed.skipped);
    setAiDone(fromAi);
    setPhase('review');
    if (parsed.entries.length === 0) {
      setError('글자는 읽었지만 카드로 바꾸지 못했어요. 직접 입력으로 보완해 주세요.');
    } else {
      setError(null);
    }
  };

  const runOcr = async (url: string) => {
    setPhase('working');
    setStatus('기기에서 글자를 읽는 중…');
    setError(null);
    setProgress({ status: '인식 엔진을 준비하는 중', progress: 0.02, phase: 'engine' });
    try {
      const { text } = await recognizeImage(url, setProgress, rotate);
      playSfx('pop');
      applyText(text, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '사진을 읽지 못했어요.');
      setPhase('ready');
    }
  };

  const runAi = async () => {
    if (!aiImage) return;
    setPhase('working');
    setStatus('AI가 사진을 읽고 있어요…');
    setError(null);
    try {
      const result = await readWorksheetWithAi(aiImage, setStatus);
      const entriesFromAi: ParsedEntry[] = result.cards.map((card) => ({
        type: card.type,
        prompt: card.prompt,
        answer: card.answer,
        raw: '',
      }));
      setEntries(entriesFromAi);
      setSkipped([]);
      setRawText('');
      setAiDone(true);
      setPhase('review');
      setError(null);
      playSfx('levelup');
      notify(`AI가 카드 ${entriesFromAi.length}개를 찾았어요`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 판독에 실패했어요.');
      setPhase('ready');
    }
  };

  const preparePhoto = async (url: string, ai: string, small: string | null) => {
    setPhotoUrl(url);
    setAiImage(ai);
    setThumb(small);
    setRotate(0);
    setError(null);
    setPhase('ready');
  };

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const aiData = await imageFileToDataUrl(file, 1600, 0.86);
      const small = await imageFileToDataUrl(file, 520, 0.62);
      await preparePhoto(url, aiData, small);
    } catch {
      await preparePhoto(url, url, null);
    }
  };

  const useSample = async () => {
    const dataUrl = createSampleWordlist();
    await preparePhoto(dataUrl, dataUrl, dataUrl);
  };

  const patchEntry = (index: number, patch: Partial<ParsedEntry>) => {
    setEntries((prev) => prev.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));
  };

  const counts = entries.reduce(
    (acc, entry) => {
      acc[entry.type] += 1;
      return acc;
    },
    { word: 0, sentence: 0, math: 0 } as Record<CardType, number>,
  );

  const save = () => {
    const cards = entries
      .filter((entry) => entry.prompt.trim() && entry.answer.trim())
      .map((entry) => newCard(entry.type, entry.prompt.trim(), entry.answer.trim()));
    if (cards.length === 0) {
      notify('저장할 카드가 없어요');
      return;
    }
    if (deckId) {
      actions.addCards(deckId, cards);
      playSfx('coin');
      notify(`${cards.length}개 카드를 추가했어요!`);
      go({ name: 'deck', deckId });
      return;
    }
    const deck = newDeck({
      name: deckName.trim() || '사진 단어장',
      emoji,
      cards,
      photo: thumb ?? undefined,
    });
    actions.addDeck(deck);
    playSfx('levelup');
    notify(`${cards.length}개 카드로 단어장을 만들었어요!`);
    go({ name: 'deck', deckId: deck.id });
  };

  const rotated = rotate === 90 || rotate === 270;

  return (
    <div className="screen">
      <div className="row between">
        <button className="btn sm ghost" onClick={() => go(deckId ? { name: 'deck', deckId } : { name: 'study' })}>
          ‹ 뒤로
        </button>
        {phase === 'review' ? (
          <button className="btn sm primary" onClick={save}>
            💾 {deckId ? '카드 추가' : '단어장 저장'} ({entries.filter((e) => e.prompt.trim() && e.answer.trim()).length})
          </button>
        ) : (
          <span className="chip pink">사진 → 카드</span>
        )}
      </div>

      {phase === 'pick' && (
        <>
          <div className="panel">
            <h2>사진으로 단어장 만들기</h2>
            <p className="tiny dim" style={{ marginTop: 4 }}>
              단어장·문제집을 찍으면 글자를 읽어서 공부 카드로 바꿔요. 만든 뒤에 꼭 한 번 확인해 주세요.
            </p>
            {!aiReady && (
              <p className="tiny" style={{ marginTop: 6, color: 'var(--sky)' }}>
                💡 설정 → AI 사진 판독에 키를 넣으면 비뚤어진 사진·손글씨도 훨씬 정확하게 읽어요.
              </p>
            )}
          </div>

          <div className="photo-drop">
            <div style={{ fontSize: 34 }}>📄✨</div>
            <p className="small">글자가 크고 또렷하게 보이게 찍어주세요</p>
            <button className="btn primary big" onClick={() => cameraRef.current?.click()}>
              📷 사진 찍기
            </button>
            <button className="btn big" onClick={() => albumRef.current?.click()}>
              🖼 앨범에서 고르기
            </button>
            <button
              className="btn big ghost"
              onClick={() => {
                setPhase('manual');
                playSfx('tap');
              }}
            >
              ✏️ 직접 입력하기
            </button>
          </div>

          <button className="btn big" onClick={useSample}>
            🎁 체험용 단어장 사진으로 해보기
          </button>

          {error && <div className="panel flat red small">{error}</div>}
        </>
      )}

      {phase === 'ready' && photoUrl && (
        <>
          <div className="panel">
            <h3>어떻게 읽을까요?</h3>
            <p className="tiny dim" style={{ marginTop: 4 }}>
              {aiReady
                ? 'AI 판독은 사진을 이해해서 단어·문장·연산을 알아서 나눠 줘요. (DeepSeek API 사용)'
                : 'AI 판독을 쓰려면 설정 → AI 사진 판독에서 API 키를 넣어 주세요. 지금은 기기 OCR만 쓸 수 있어요.'}
            </p>
          </div>

          <div className="photo-frame">
            <img
              className="photo-preview"
              src={photoUrl}
              alt="고른 사진"
              style={{
                transform: `rotate(${rotate}deg)`,
                maxWidth: rotated ? 230 : '100%',
                maxHeight: rotated ? '100%' : 240,
              }}
            />
          </div>

          <div className="row" style={{ gap: 6 }}>
            <button
              className="btn sm grow"
              onClick={() => {
                setRotate((r) => (r + 270) % 360);
                playSfx('tap');
              }}
            >
              ⟲ 왼쪽으로
            </button>
            <button
              className="btn sm grow"
              onClick={() => {
                setRotate((r) => (r + 90) % 360);
                playSfx('tap');
              }}
            >
              ⟳ 오른쪽으로
            </button>
            <span className="chip tiny">{rotate}°</span>
          </div>
          <p className="tiny dim center" style={{ marginTop: -4 }}>
            기기 OCR은 사진이 기울면 잘 못 읽어요. 미리보기를 바로 세워 주세요.
          </p>

          {error && <div className="panel flat red small">{error}</div>}

          <button className="btn primary big" disabled={!aiReady} onClick={runAi}>
            ✨ AI로 판독 {aiReady ? '' : '(키 필요)'}
          </button>
          <button className="btn big" onClick={() => void runOcr(photoUrl)}>
            🔍 기기 OCR로 판독
          </button>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn sm grow ghost" onClick={() => setPhase('pick')}>
              다시 고르기
            </button>
            <button className="btn sm grow ghost" onClick={() => setPhase('manual')}>
              직접 입력
            </button>
          </div>
        </>
      )}

      {phase === 'working' && (
        <>
          <div className="panel">
            <div className="row between">
              <span className="small bold">{status}</span>
              <span className="chip mint">{Math.round(progress.progress * 100)}%</span>
            </div>
            <div className="bar ocr-bar" style={{ marginTop: 8 }}>
              <div className="bar-fill" style={{ width: `${Math.max(3, progress.progress * 100)}%` }} />
            </div>
            <p className="tiny dim" style={{ marginTop: 8 }}>
              처음 한 번만 인식 엔진과 한글·영어 사전(약 18MB)을 기기에 저장해요. AI 판독은 사진을
              DeepSeek로 보내 카드로 정리해요.
            </p>
          </div>
          {photoUrl && (
            <div className="photo-frame">
              <img className="photo-preview" src={photoUrl} alt="읽는 중인 사진" />
            </div>
          )}
          <div className="empty">
            <span className="spin" style={{ display: 'inline-block' }}>
              ⚙️
            </span>
            <br />
            {aiDone ? '카드를 정리하는 중…' : '글자를 찾는 중...'}
          </div>
        </>
      )}

      {phase === 'review' && (
        <>
          <div className="panel">
            <div className="row between">
              <h3>{aiDone ? 'AI가 읽은 카드' : '인식 결과 확인'}</h3>
              <span className="chip">{entries.length}개</span>
            </div>
            <div className="row wrap" style={{ gap: 4, marginTop: 6 }}>
              <span className="chip mint">단어 {counts.word}</span>
              <span className="chip sky">문장 {counts.sentence}</span>
              <span className="chip gold">연산 {counts.math}</span>
            </div>
            <p className="tiny dim" style={{ marginTop: 6 }}>
              틀린 부분은 눌러서 고치면 돼요. 필요 없는 줄은 ✕로 지워 주세요.
            </p>
          </div>

          {error && <div className="panel flat red small">{error}</div>}

          <div className="list-tight">
            {entries.map((entry, index) => (
              <div className="card-row" key={`${entry.raw}-${index}`}>
                <div className="row between">
                  <select
                    className="input"
                    style={{ width: 96 }}
                    value={entry.type}
                    onChange={(e) => patchEntry(index, { type: e.target.value as CardType })}
                  >
                    <option value="word">단어</option>
                    <option value="sentence">문장</option>
                    <option value="math">연산</option>
                  </select>
                  <div className="row" style={{ gap: 4 }}>
                    <span className="tiny dim">{TYPE_LABEL[entry.type]}</span>
                    <button
                      className="btn sm ghost"
                      onClick={() => setEntries((prev) => prev.filter((_, i) => i !== index))}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <input
                  className="input"
                  value={entry.prompt}
                  placeholder="문제"
                  onChange={(e) => patchEntry(index, { prompt: e.target.value })}
                />
                <input
                  className="input answer"
                  value={entry.answer}
                  placeholder="정답"
                  onChange={(e) => patchEntry(index, { answer: e.target.value })}
                />
              </div>
            ))}
          </div>

          <button
            className="btn sm"
            onClick={() => setEntries((prev) => [...prev, { type: 'word', prompt: '', answer: '', raw: '' }])}
          >
            ＋ 카드 직접 추가
          </button>

          {skipped.length > 0 && (
            <div className="panel flat">
              <div className="row between">
                <span className="small">건너뛴 줄 {skipped.length}개</span>
                <button className="btn sm ghost" onClick={() => setShowRaw((v) => !v)}>
                  {showRaw ? '숨기기' : '보기'}
                </button>
              </div>
              {showRaw && (
                <div className="list-tight" style={{ marginTop: 8 }}>
                  {skipped.map((line, index) => (
                    <div className="row" key={`${line}-${index}`} style={{ gap: 6 }}>
                      <span className="tiny dim grow" style={{ wordBreak: 'break-all' }}>
                        {line}
                      </span>
                      <button
                        className="btn sm"
                        onClick={() => {
                          setEntries((prev) => [...prev, { type: 'word', prompt: line, answer: '', raw: line }]);
                          setSkipped((prev) => prev.filter((_, i) => i !== index));
                        }}
                      >
                        추가
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {rawText && (
            <div className="panel flat">
              <div className="row between">
                <span className="small">읽어낸 글자 보기</span>
                <button className="btn sm ghost" onClick={() => setShowRaw((v) => !v)}>
                  {showRaw ? '숨기기' : '보기'}
                </button>
              </div>
              {showRaw && (
                <pre
                  className="tiny dim"
                  style={{ whiteSpace: 'pre-wrap', marginTop: 8, maxHeight: 160, overflowY: 'auto' }}
                >
                  {rawText}
                </pre>
              )}
            </div>
          )}

          {!deckId && (
            <div className="panel">
              <div className="row between">
                <span className="small bold">단어장 이름</span>
              </div>
              <input
                className="input"
                value={deckName}
                maxLength={20}
                onChange={(e) => setDeckName(e.target.value)}
                style={{ marginTop: 6 }}
              />
              <div className="row wrap" style={{ gap: 4, marginTop: 8 }}>
                {DECK_EMOJI.map((item) => (
                  <button
                    key={item}
                    className={`btn sm ${emoji === item ? 'gold' : 'ghost'}`}
                    style={{ padding: '4px 6px' }}
                    onClick={() => setEmoji(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="row" style={{ gap: 6 }}>
            <button className="btn grow" onClick={() => setPhase(photoUrl ? 'ready' : 'manual')}>
              🔄 다시 읽기
            </button>
            <button className="btn primary grow" onClick={save}>
              💾 {deckId ? '카드 추가' : '단어장 저장'}
            </button>
          </div>
          {photoUrl && (
            <div className="photo-frame">
              <img className="photo-preview" src={photoUrl} alt="원본 사진" />
            </div>
          )}
        </>
      )}

      {phase === 'manual' && (
        <>
          <div className="panel">
            <h2>직접 입력하기</h2>
            <p className="tiny dim" style={{ marginTop: 4 }}>
              한 줄에 하나씩 적어주세요. 앱이 단어/문장/연산을 알아서 골라줘요.
            </p>
            <pre className="tiny mint" style={{ marginTop: 8, lineHeight: 1.7 }}>
              {`apple 사과\nbanana - 바나나\n오늘은 날씨가 아주 맑았다.\n7 + 8 = ?`}
            </pre>
            <textarea
              className="input"
              style={{ marginTop: 8 }}
              value={manualText}
              placeholder="apple 사과&#10;banana 바나나&#10;오늘은 날씨가 아주 맑았다.&#10;7 + 8 = ?"
              onChange={(e) => setManualText(e.target.value)}
            />
            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              <button className="btn grow" onClick={() => setPhase(photoUrl ? 'ready' : 'pick')}>
                취소
              </button>
              <button
                className="btn primary grow"
                disabled={manualText.trim().length === 0}
                onClick={() => {
                  playSfx('pop');
                  applyText(manualText);
                }}
              >
                카드로 바꾸기
              </button>
            </div>
          </div>
          <button
            className="btn big ghost"
            onClick={() => {
              setPhase('pick');
              setError(null);
            }}
          >
            📷 사진으로 만들기
          </button>
        </>
      )}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={albumRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
