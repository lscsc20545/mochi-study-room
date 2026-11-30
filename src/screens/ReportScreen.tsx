import { useMemo, useState } from 'react';
import { profileList, useGame } from '../game/store';
import { formatNumber } from '../game/engine';
import { renderReportImage, shortDate, weeklyReport } from '../game/report';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { useToast } from '../components/Toast';
import { playSfx } from '../audio';
import type { Route } from '../routes';

export function ReportScreen({ go, childId }: { go: (r: Route) => void; childId?: string }) {
  const game = useGame();
  const notify = useToast();
  const [viewId, setViewId] = useState(childId ?? game.id);
  const profiles = profileList();
  const target = profiles.find((p) => p.id === viewId) ?? game;
  const report = useMemo(() => weeklyReport(target), [target, target.stats.history]);

  const exportImage = () => {
    try {
      const canvas = renderReportImage(target, report);
      canvas.toBlob((blob) => {
        if (!blob) {
          notify('이미지를 만들지 못했어요');
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${target.name}-주간리포트.png`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        notify('리포트 이미지를 저장했어요');
        playSfx('coin');
      }, 'image/png');
    } catch (err) {
      console.warn(err);
      notify('이미지를 만들지 못했어요');
    }
  };

  return (
    <div className="screen">
      <div className="row between">
        <button
          className="btn sm ghost"
          onClick={() => go(childId ? { name: 'parent' } : { name: 'settings' })}
        >
          ‹ {childId ? '전체 현황' : '설정'}
        </button>
        <span className="chip mint">최근 7일</span>
      </div>

      {profiles.length > 1 && (
        <div className="row wrap" style={{ gap: 4 }}>
          {profiles.map((profile) => (
            <button
              key={profile.id}
              className={`btn sm ${profile.id === viewId ? 'mint' : 'ghost'}`}
              onClick={() => setViewId(profile.id)}
            >
              {profile.emoji} {profile.name}
            </button>
          ))}
        </div>
      )}

      <div className="panel">
        <div className="row" style={{ gap: 10 }}>
          <ProfileAvatar emoji={target.emoji} color={target.color} size={48} />
          <div className="grow">
            <h2>{target.name}의 주간 리포트</h2>
            <p className="tiny dim">
              {report.days[0].date} ~ {report.days[report.days.length - 1].date} · 기록 시작{' '}
              {shortDate(report.startDate)}
            </p>
          </div>
        </div>
        <div className="report-summary">
          <div className="reward-box">
            <span className="tiny dim">푼 문제</span>
            <span className="value">{report.answered}</span>
          </div>
          <div className="reward-box">
            <span className="tiny dim">정답률</span>
            <span className="value">{report.accuracy}%</span>
          </div>
          <div className="reward-box">
            <span className="tiny dim">공부한 날</span>
            <span className="value">{report.activeDays}일</span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="row between">
          <span className="small bold">요일별 푼 문제</span>
          <span className="tiny dim">하루 최고 {report.maxAnswered}문제</span>
        </div>
        <div className="report-chart">
          {report.days.map((day) => (
            <div key={day.date} className="report-col">
              <span className={day.answered > 0 ? 'tiny gold' : 'tiny dim'}>
                {day.answered > 0 ? day.answered : '·'}
              </span>
              <div className="report-bar-track">
                <div
                  className="report-bar"
                  style={{ height: `${Math.max(2, (day.answered / report.maxAnswered) * 100)}%` }}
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
      </div>

      <div className="panel">
        <div className="row between">
          <span className="small bold">날짜별 기록</span>
          <span className="tiny dim">최근 7일</span>
        </div>
        <div className="list-tight" style={{ marginTop: 8 }}>
          {report.days
            .slice()
            .reverse()
            .map((day) => (
              <div key={day.date} className="row between tiny">
                <span className="dim">
                  {shortDate(day.date)} ({day.label})
                </span>
                <span className={day.answered > 0 ? '' : 'dim'}>
                  {day.answered > 0
                    ? `${day.answered}문제 · ${Math.round((day.correct / day.answered) * 100)}%`
                    : '기록 없음'}
                </span>
              </div>
            ))}
        </div>
      </div>

      <div className="panel">
        <h3>이번 주 자세히</h3>
        <div className="list-tight" style={{ marginTop: 8 }}>
          <div className="row between tiny">
            <span className="dim">정답 / 푼 문제</span>
            <span>
              {report.correct} / {report.answered}
            </span>
          </div>
          <div className="row between tiny">
            <span className="dim">최고 콤보</span>
            <span>{report.bestCombo} 연속</span>
          </div>
          <div className="row between tiny">
            <span className="dim">대결 승리</span>
            <span>
              {report.battles}승 · 이번 주 {report.weekWins}승
            </span>
          </div>
          <div className="row between tiny">
            <span className="dim">오늘 미션 보상</span>
            <span>{report.missions}개</span>
          </div>
          <div className="row between tiny">
            <span className="dim">연속 목표 달성</span>
            <span>{report.dayStreak}일</span>
          </div>
          <div className="row between tiny">
            <span className="dim">카드 / 모찌</span>
            <span>
              {report.cards}개 · Lv.{report.level} {report.stage}
            </span>
          </div>
          <div className="row between tiny">
            <span className="dim">보유 코인</span>
            <span className="gold">{formatNumber(target.coins)}</span>
          </div>
        </div>
      </div>

      {profiles.length > 1 && (
        <div className="panel">
          <h3>아이들 비교</h3>
          <div className="col" style={{ gap: 6, marginTop: 8 }}>
            {profiles.map((profile) => {
              const r = weeklyReport(profile);
              return (
                <div key={profile.id} className={`rank-row ${profile.id === game.id ? 'me' : ''}`}>
                  <span className="rank-medal">
                    {profile.emoji}
                  </span>
                  <span className="small grow">{profile.name}</span>
                  <span className="tiny dim">{r.answered}문제</span>
                  <span className="chip tiny gold">{r.accuracy}%</span>
                  <span className="chip tiny mint">{r.activeDays}일</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <button className="btn primary big" onClick={exportImage}>
        🖼 이미지로 저장
      </button>
      <p className="tiny dim center">
        이미지에는 이름·기간·요일별 문제 수·정답률만 담겨요. 기기 밖으로 자동 전송되지 않습니다.
      </p>
    </div>
  );
}
