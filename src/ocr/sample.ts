/** '체험용 단어장 사진'을 브라우저에서 직접 그려 OCR 흐름을 바로 시험할 수 있게 합니다. */

const LINES = [
  'apple    사과',
  'banana    바나나',
  'pencil    연필',
  'rabbit    토끼',
  'window    창문',
  'flower    꽃',
  'friend    친구',
  'happy    행복한',
  '오늘은 날씨가 아주 맑았다.',
  '동생과 함께 공원에 갔어요.',
  '7 + 8 = ?',
  '45 - 12 = ?',
];

export function createSampleWordlist(): string {
  const width = 760;
  const head = 160;
  const rowHeight = 62;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = head + LINES.length * rowHeight + 40;
  const ctx = canvas.getContext('2d')!;

  // 종이 느낌
  ctx.fillStyle = '#f9f6ee';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 0.05;
  for (let y = 0; y < canvas.height; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#c9bfa4' : '#f9f6ee';
    ctx.fillRect(0, y, canvas.width, 1);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#22202b';
  ctx.font = 'bold 34px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText('4월 둘째 주 단어장', 48, 70);
  ctx.strokeStyle = '#8b8471';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 88);
  ctx.lineTo(width - 48, 88);
  ctx.stroke();

  ctx.font = '32px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  LINES.forEach((line, index) => {
    const baseline = head + index * rowHeight;
    ctx.fillStyle = '#241f2b';
    ctx.fillText(line, 52, baseline);
    ctx.strokeStyle = '#ded6bf';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(48, baseline + 10);
    ctx.lineTo(width - 48, baseline + 10);
    ctx.stroke();
  });

  return canvas.toDataURL('image/jpeg', 0.88);
}
