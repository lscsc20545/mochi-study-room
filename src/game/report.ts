import { levelInfo, stageOf, todayStr, STAGE_NAMES } from './engine.ts';
import type { Profile } from './types.ts';

export interface DayStat {
  date: string;
  label: string;
  answered: number;
  correct: number;
}

export interface WeeklyReport {
  days: DayStat[];
  answered: number;
  correct: number;
  accuracy: number;
  maxAnswered: number;
  activeDays: number;
  cards: number;
  battles: number;
  weekWins: number;
  bestCombo: number;
  level: number;
  stage: string;
  dayStreak: number;
  missions: number;
}

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

/** 오늘을 포함한 최근 7일 (오래된 순) */
export function lastNDates(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    out.push(todayStr(d));
  }
  return out;
}

export function weeklyReport(profile: Profile): WeeklyReport {
  const days: DayStat[] = lastNDates(7).map((date) => {
    const entry = profile.stats.history[date];
    const weekday = WEEKDAY[new Date(`${date}T00:00:00`).getDay()];
    return { date, label: weekday, answered: entry?.a ?? 0, correct: entry?.c ?? 0 };
  });
  const answered = days.reduce((sum, d) => sum + d.answered, 0);
  const correct = days.reduce((sum, d) => sum + d.correct, 0);
  const info = levelInfo(profile.pet.xp);
  return {
    days,
    answered,
    correct,
    accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    maxAnswered: Math.max(1, ...days.map((d) => d.answered)),
    activeDays: days.filter((d) => d.answered > 0).length,
    cards: profile.decks.reduce((sum, deck) => sum + deck.cards.length, 0),
    battles: profile.stats.battleWins,
    weekWins: profile.stats.weekWins,
    bestCombo: profile.stats.bestCombo,
    level: info.level,
    stage: STAGE_NAMES[stageOf(info.level)],
    dayStreak: profile.stats.dayStreak,
    missions: profile.stats.daily.missionsClaimed.length,
  };
}

/** 리포트를 PNG로 내보내기 위한 캔버스 그리기 */
export function renderReportImage(profile: Profile, report: WeeklyReport): HTMLCanvasElement {
  const W = 720;
  const H = 980;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#221b33');
  bg.addColorStop(1, '#17121f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const panel = (y: number, h: number) => {
    ctx.fillStyle = '#2c2440';
    ctx.strokeStyle = '#554675';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(40, y, W - 80, h, 12);
    ctx.fill();
    ctx.stroke();
  };

  ctx.fillStyle = '#fdf7ec';
  ctx.font = 'bold 34px "Malgun Gothic", sans-serif';
  ctx.fillText(`${profile.name}의 주간 학습 리포트`, 56, 80);
  ctx.fillStyle = '#a99fc4';
  ctx.font = '20px "Malgun Gothic", sans-serif';
  ctx.fillText(`${report.days[0].date} ~ ${report.days[report.days.length - 1].date}`, 56, 112);

  // 요약 카드
  panel(140, 132);
  const summary = [
    ['푼 문제', `${report.answered}개`],
    ['정답률', `${report.accuracy}%`],
    ['공부한 날', `${report.activeDays}일`],
  ];
  summary.forEach(([label, value], i) => {
    const x = 70 + i * 210;
    ctx.fillStyle = '#a99fc4';
    ctx.font = '20px "Malgun Gothic", sans-serif';
    ctx.fillText(label, x, 190);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 40px "Malgun Gothic", sans-serif';
    ctx.fillText(value, x, 240);
  });

  // 요일별 막대
  panel(296, 300);
  ctx.fillStyle = '#a99fc4';
  ctx.font = '20px "Malgun Gothic", sans-serif';
  ctx.fillText('요일별 푼 문제', 70, 338);
  const chartBottom = 556;
  const chartTop = 370;
  const barW = 56;
  report.days.forEach((day, i) => {
    const x = 92 + i * 80;
    const ratio = day.answered / report.maxAnswered;
    const h = Math.round(ratio * (chartBottom - chartTop));
    ctx.fillStyle = day.answered > 0 ? '#7fe0b0' : '#3d3357';
    if (h > 0) {
      ctx.fillRect(x, chartBottom - h, barW, h);
    }
    ctx.fillStyle = '#fdf7ec';
    ctx.font = '18px "Malgun Gothic", sans-serif';
    ctx.fillText(String(day.answered), x + 10, chartBottom - h - 10);
    ctx.fillStyle = '#a99fc4';
    ctx.fillText(day.label, x + 16, chartBottom + 30);
  });

  // 상세 지표
  panel(620, 300);
  const rows: [string, string][] = [
    ['카드 수', `${report.cards}개`],
    ['최고 콤보', `${report.bestCombo}연속`],
    ['대결 승리', `${report.battles}승 (이번 주 ${report.weekWins}승)`],
    ['오늘 미션 보상', `${report.missions}개`],
    ['연속 목표', `${report.dayStreak}일`],
    ['모찌', `Lv.${report.level} ${report.stage}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 668 + i * 42;
    ctx.fillStyle = '#a99fc4';
    ctx.font = '20px "Malgun Gothic", sans-serif';
    ctx.fillText(label, 70, y);
    ctx.fillStyle = '#fdf7ec';
    ctx.textAlign = 'right';
    ctx.fillText(value, W - 70, y);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = '#554675';
  ctx.font = '16px "Malgun Gothic", sans-serif';
  ctx.fillText('모찌의 공부방 · 아이가 공부한 기록을 정리했어요', 56, H - 32);

  return canvas;
}
