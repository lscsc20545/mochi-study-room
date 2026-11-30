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
  /** 기록이 처음 남은 날짜(YYYY-MM-DD). 기록이 없으면 프로필을 만든 날 */
  startDate: string;
}

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

/** 날짜별 기록의 가장 이른 날 (없으면 프로필 생성일) */
export function historyStart(profile: Profile): string {
  const keys = Object.keys(profile.stats.history ?? {}).sort();
  if (keys.length > 0) return keys[0];
  return todayStr(new Date(profile.createdAt));
}

/** 2026-11-30 → 11/30 */
export function shortDate(date: string): string {
  return `${date.slice(5, 7)}/${date.slice(8, 10)}`;
}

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
    startDate: historyStart(profile),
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

/* ------------------------- 부모님 통합 대시보드 ------------------------- */

export interface ChildTrend {
  profile: Profile;
  days: DayStat[];
  answered: number;
  correct: number;
  accuracy: number;
  activeDays: number;
  prevAnswered: number;
  prevAccuracy: number;
  /** 지난주 대비 푼 문제 증감률(%), 비교 불가면 null */
  delta: number | null;
  level: number;
  stage: string;
  coins: number;
  cards: number;
  streak: number;
  weekWins: number;
  /** 기록이 처음 남은 날짜 */
  startDate: string;
  /** 이번 주 기록이 있는 날 수 (0이면 아직 기록 없음) */
  recordDays: number;
}

function sumRange(profile: Profile, dates: string[]) {
  let answered = 0;
  let correct = 0;
  for (const date of dates) {
    const entry = profile.stats.history[date];
    if (!entry) continue;
    answered += entry.a;
    correct += entry.c;
  }
  return { answered, correct, accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0 };
}

/** 모든 아이의 이번 주/지난주를 한 번에 계산합니다. */
export function childTrends(profiles: Profile[]): ChildTrend[] {
  const all = lastNDates(14);
  const prevDates = all.slice(0, 7);
  const weekDates = all.slice(7);
  return profiles.map((profile) => {
    const week = sumRange(profile, weekDates);
    const prev = sumRange(profile, prevDates);
    const info = levelInfo(profile.pet.xp);
    const days = lastNDates(7).map((date) => {
      const entry = profile.stats.history[date];
      return {
        date,
        label: WEEKDAY[new Date(`${date}T00:00:00`).getDay()],
        answered: entry?.a ?? 0,
        correct: entry?.c ?? 0,
      };
    });
    return {
      profile,
      days,
      answered: week.answered,
      correct: week.correct,
      accuracy: week.accuracy,
      activeDays: days.filter((d) => d.answered > 0).length,
      prevAnswered: prev.answered,
      prevAccuracy: prev.accuracy,
      delta: prev.answered > 0 ? Math.round(((week.answered - prev.answered) / prev.answered) * 100) : null,
      level: info.level,
      stage: STAGE_NAMES[stageOf(info.level)],
      coins: profile.coins,
      cards: profile.decks.reduce((sum, deck) => sum + deck.cards.length, 0),
      streak: profile.stats.dayStreak,
      weekWins: profile.stats.weekWins,
      startDate: historyStart(profile),
      recordDays: days.filter((d) => d.answered > 0).length,
    };
  });
}

/** 온 가족 요약 이미지 (720 x 200 + 아이 수 x 170) */
export function renderFamilyImage(trends: ChildTrend[]): HTMLCanvasElement {
  const W = 720;
  const H = 250 + trends.length * 175;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#221b33');
  bg.addColorStop(1, '#17121f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const totalAnswered = trends.reduce((sum, t) => sum + t.answered, 0);
  const totalCorrect = trends.reduce((sum, t) => sum + t.correct, 0);
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  ctx.fillStyle = '#fdf7ec';
  ctx.font = 'bold 34px "Malgun Gothic", sans-serif';
  ctx.fillText('우리 아이들 주간 학습 리포트', 48, 74);
  ctx.fillStyle = '#a99fc4';
  ctx.font = '20px "Malgun Gothic", sans-serif';
  ctx.fillText(`${lastNDates(7)[0]} ~ ${lastNDates(7)[6]}`, 48, 106);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px "Malgun Gothic", sans-serif';
  ctx.fillText(
    `${trends.length}명 · 이번 주 ${totalAnswered}문제 · 정답률 ${accuracy}%`,
    48,
    146,
  );

  trends.forEach((trend, index) => {
    const y = 176 + index * 175;
    ctx.fillStyle = '#2c2440';
    ctx.strokeStyle = '#554675';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(40, y, W - 80, 155, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fdf7ec';
    ctx.font = 'bold 26px "Malgun Gothic", sans-serif';
    ctx.fillText(`${trend.profile.name}  Lv.${trend.level} ${trend.stage}`, 66, y + 44);
    ctx.fillStyle = '#a99fc4';
    ctx.font = '19px "Malgun Gothic", sans-serif';
    ctx.fillText(
      `이번 주 ${trend.answered}문제 · 정답률 ${trend.accuracy}% · 공부한 날 ${trend.activeDays}일`,
      66,
      y + 76,
    );
    ctx.fillText(`연속 ${trend.streak}일 · 카드 ${trend.cards}개 · 대결 ${trend.weekWins}승`, 66, y + 104);

    // 미니 막대
    const max = Math.max(1, ...trend.days.map((d) => d.answered));
    trend.days.forEach((day, i) => {
      const barH = Math.round((day.answered / max) * 54);
      const x = 470 + i * 26;
      ctx.fillStyle = day.answered > 0 ? '#7fe0b0' : '#3d3357';
      ctx.fillRect(x, y + 110 - barH, 16, Math.max(3, barH));
      ctx.fillStyle = '#a99fc4';
      ctx.font = '14px "Malgun Gothic", sans-serif';
      ctx.fillText(day.label, x + 4, y + 128);
    });
  });

  ctx.fillStyle = '#554675';
  ctx.font = '16px "Malgun Gothic", sans-serif';
  ctx.fillText('모찌의 공부방 · 이 기기에 저장된 아이들 기록', 48, H - 26);
  return canvas;
}
