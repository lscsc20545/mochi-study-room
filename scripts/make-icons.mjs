// PWA 아이콘 생성: 코드로 그린 도트 캐릭터 SVG → PNG (192 / 512 / maskable / apple-touch)
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const OUT = 'public/icons';

const sparkle = (x, y, s, color) => `
  <rect x="${x}" y="${y - s}" width="${s}" height="${3 * s}" fill="${color}"/>
  <rect x="${x - s}" y="${y}" width="${3 * s}" height="${s}" fill="${color}"/>
`;

function petSvg({ maskable = false } = {}) {
  const pad = maskable ? 4 : 0;
  const scale = maskable ? 0.78 : 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="glow" cx="50%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#3b3560"/>
      <stop offset="100%" stop-color="#181322"/>
    </radialGradient>
    <linearGradient id="mintGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7fe0b0" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#7fe0b0" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="#1b1726"/>
  <rect width="512" height="512" fill="url(#glow)"/>
  <circle cx="120" cy="90" r="150" fill="url(#mintGlow)"/>
  <g transform="translate(${pad * 4} ${pad * 4}) translate(256 268) scale(${scale}) translate(-256 -268)">
    <!-- 그림자 -->
    <ellipse cx="256" cy="400" rx="132" ry="26" fill="#0e0b16" opacity="0.7"/>
    <!-- 귀 -->
    <path d="M150 150 L186 96 L206 168 Z" fill="#fff4e0" stroke="#3b2b40" stroke-width="10" stroke-linejoin="round"/>
    <path d="M362 150 L326 96 L306 168 Z" fill="#fff4e0" stroke="#3b2b40" stroke-width="10" stroke-linejoin="round"/>
    <path d="M168 152 L188 122 L196 160 Z" fill="#ffc2d1"/>
    <path d="M344 152 L324 122 L316 160 Z" fill="#ffc2d1"/>
    <!-- 몸통 -->
    <rect x="104" y="132" width="304" height="248" rx="124" fill="#fff4e0" stroke="#3b2b40" stroke-width="12"/>
    <ellipse cx="196" cy="214" rx="42" ry="24" fill="#ffffff" opacity="0.9"/>
    <!-- 눈 -->
    <rect x="176" y="228" width="40" height="56" rx="12" fill="#2b2333"/>
    <rect x="296" y="228" width="40" height="56" rx="12" fill="#2b2333"/>
    <rect x="188" y="242" width="14" height="16" rx="5" fill="#ffffff"/>
    <rect x="308" y="242" width="14" height="16" rx="5" fill="#ffffff"/>
    <!-- 볼 -->
    <rect x="138" y="288" width="34" height="16" rx="8" fill="#ff9fb8"/>
    <rect x="340" y="288" width="34" height="16" rx="8" fill="#ff9fb8"/>
    <!-- 입 -->
    <path d="M236 302 q20 22 40 0" stroke="#d4738c" stroke-width="10" fill="none" stroke-linecap="round"/>
    <!-- 별 장식 -->
    ${sparkle(404, 132, 12, '#ffd166')}
    ${sparkle(100, 210, 9, '#ffd166')}
    <!-- 발 -->
    <rect x="176" y="356" width="64" height="28" rx="14" fill="#fff4e0" stroke="#3b2b40" stroke-width="10"/>
    <rect x="272" y="356" width="64" height="28" rx="14" fill="#fff4e0" stroke="#3b2b40" stroke-width="10"/>
  </g>
</svg>`;
}

await mkdir(OUT, { recursive: true });

const normal = Buffer.from(petSvg());
const maskableSvg = Buffer.from(petSvg({ maskable: true }));

await sharp(normal).resize(192, 192).png().toFile(`${OUT}/icon-192.png`);
await sharp(normal).resize(512, 512).png().toFile(`${OUT}/icon-512.png`);
await sharp(maskableSvg).resize(512, 512).png().toFile(`${OUT}/icon-maskable-512.png`);
await sharp(normal).resize(180, 180).png().toFile(`${OUT}/apple-touch-icon.png`);
await sharp(normal).resize(32, 32).png().toFile('public/favicon-32.png');
await writeFile(`${OUT}/icon.svg`, petSvg());

console.log('아이콘을 만들었습니다:', OUT);
