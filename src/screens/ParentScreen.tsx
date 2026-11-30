import { useMemo } from 'react';
import { actions, profileList, useGame } from '../game/store';
import { formatNumber } from '../game/engine';
import { childTrends, renderFamilyImage, shortDate } from '../game/report';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { useToast } from '../components/Toast';
import { playSfx } from '../audio';
import type { Route } from '../routes';

export function ParentScreen({ go }: { go: (r: Route) => void }) {
  const game = useGame();
  const notify = useToast();
  const profiles = profileList();
  const trends = useMemo(() => childTrends(profiles), [profiles, game.version]);
  const totalAnswered = trends.reduce((sum, t) => sum + t.answered, 0);
  const totalCorrect = trends.reduce((sum, t) => sum + t.correct, 0);
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  const exportImage = () => {
    try {
      const canvas = renderFamilyImage(trends);
      canvas.toBlob((blob) => {
        if (!blob) {
          notify('이미지를 만들지 못했어요');
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = '모찌의-공부방-전체리포트.png';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        notify('전체 리포트 이미지를 저장했어요');
        playSfx('coin');
      }, 'image/png');
    } catch (err) {
      console.warn(err);
      notify('이미지를 만들지 못했어요');
    }
  };

  return (
    <div className="screen">
      <div className="panel">
        <div className="row between">
          <h2>부모님 리포트</h2>
          <span className="chip mint">{profiles.length}명</span>
        </div>
        <p className="tiny dim" style={{ marginTop: 4 }}>
          아이 계정에 들어가지 않고 이 기기의 모든 아이 기록을 한 번에 볼 수 있어요.
          <br />
          ‘이번 주’는 오늘을 포함한 <b>최근 7일</b> 합계이고, 요일 막대는 그날 푼 문제 수예요.
          공부하지 않은 날은 비어 있어요.
        </p>
        <div className="report-summary">
          <div className="reward-box">
            <span className="tiny dim">이번 주 문제</span>
            <span className="value">{totalAnswered}</span>
          </div>
          <div className="reward-box">
            <span className="tiny dim">정답률</span>
            <span className="value">{accuracy}%</span>
          </div>
          <div className="reward-box">
            <span className="tiny dim">공부한 아이</span>
            <span className="value">{trends.filter((t) => t.activeDays > 0).length}</span>
          </div>
        </div>
        <button className="btn primary big" style={{ marginTop: 10 }} onClick={exportImage}>
          🖼 전체 리포트 이미지로 저장
        </button>
      </div>

      {trends.length === 0 && <div className="empty">아직 만든 아이 계정이 없어요.</div>}

      {trends.map((trend) => {
        const maxAnswered = Math.max(1, ...trend.days.map((d) => d.answered));
        return (
          <div key={trend.profile.id} className="panel">
            <div className="row" style={{ gap: 10 }}>
              <ProfileAvatar emoji={trend.profile.emoji} color={trend.profile.color} size={46} />
              <div className="grow">
                <div className="row between">
                  <span className="bold">{trend.profile.name}</span>
                  <span className="chip tiny">
                    Lv.{trend.level} {trend.stage}
                  </span>
                </div>
                <div className="row wrap" style={{ gap: 4, marginTop: 4 }}>
                  <span className="chip tiny gold">🪙 {formatNumber(trend.coins)}</span>
                  <span className="chip tiny">🔥 연속 {trend.streak}일</span>
                  <span className="chip tiny">🃏 {trend.cards}장</span>
                  <span className="chip tiny mint">⚔️ 이번 주 {trend.weekWins}승</span>
                </div>
              </div>
            </div>

            <div className="row between" style={{ marginTop: 10 }}>
              <span className="tiny dim">
                {shortDate(trend.days[0].date)} ~ {shortDate(trend.days[trend.days.length - 1].date)}
              </span>
              <span className="tiny dim">기록 시작 {shortDate(trend.startDate)}</span>
            </div>
            <div className="row between" style={{ marginTop: 4 }}>
              <span className="tiny dim">이번 주</span>
              <span className="tiny">
                {trend.answered}문제 · 정답률 {trend.accuracy}% · {trend.activeDays}일
                {trend.delta !== null && (
                  <span className={trend.delta >= 0 ? 'mint' : 'red'}>
                    {' '}
                    ({trend.delta >= 0 ? '▲' : '▼'} {Math.abs(trend.delta)}% 지난주 대비)
                  </span>
                )}
              </span>
            </div>
            {trend.recordDays === 0 && (
              <p className="tiny dim" style={{ marginTop: 6 }}>
                최근 7일 동안 공부한 기록이 없어요.
              </p>
            )}
            <div className="report-chart mini">
              {trend.days.map((day) => (
                <div key={day.date} className="report-col">
                  <span className={day.answered > 0 ? 'tiny gold' : 'tiny dim'}>
                    {day.answered > 0 ? day.answered : '·'}
                  </span>
                  <div className="report-bar-track">
                    <div
                      className="report-bar"
                      style={{ height: `${Math.max(3, (day.answered / maxAnswered) * 100)}%` }}
                    />
                  </div>
                  <span className="tiny dim">
                    {day.label}
                    <br />
                    {day.date.slice(8, 10)}
                  </span>
                </div>
              ))}
            </div>

            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              <button
                className="btn sm grow"
                onClick={() => go({ name: 'report', childId: trend.profile.id })}
              >
                📊 자세히 보기
              </button>
              <button
                className="btn sm grow primary"
                onClick={() => {
                  actions.switchProfile(trend.profile.id);
                  go({ name: 'home' });
                }}
              >
                ▶ 이 아이로 들어가기
              </button>
            </div>
          </div>
        );
      })}

      <p className="tiny dim center">
        기록은 이 기기 브라우저에 아이별로 저장돼요. 기기를 바꾸려면 각 아이 계정에서 설정 → 전체 내보내기로
        백업하거나, OhMyGame 로그인으로 동기화해 주세요.
      </p>
    </div>
  );
}
