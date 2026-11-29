/**
 * 도트 아트 엔진
 * - 40x40 논리 픽셀 격자에 도형을 찍고, 외곽선을 계산한 뒤 정수배로 확대해 그립니다.
 * - 펫 5단계 성장, 장비 레이어(뒤/몸/앞), 음식 아이콘을 모두 코드로 그려 일관된 도트 스타일을 유지합니다.
 */

export const PAL = {
  ink: '#3b2b40',
  ink2: '#241d2c',
  body: '#fff4e0',
  bodyShade: '#f2ddbe',
  bodyDark: '#e2c69f',
  blush: '#ff9fb8',
  earIn: '#ffc2d1',
  eye: '#2b2333',
  highlight: '#ffffff',
  mouth: '#d4738c',
  gold: '#ffd166',
  goldDark: '#e0a83f',
  red: '#ef7d94',
  redDark: '#c9566d',
  mint: '#8fe3c0',
  mintDark: '#4fae8a',
  sky: '#a9dcff',
  skyDark: '#6cb2e8',
  purple: '#b79cff',
  purpleDark: '#8a6fd6',
  gray: '#c6c0d4',
  grayDark: '#8b849e',
  brown: '#c98f5e',
  brownLight: '#e8b98a',
  brownDark: '#9c6a42',
  green: '#7ecb6a',
  greenDark: '#4f9c47',
  orange: '#ffab5e',
  pink: '#ff9ec7',
  pinkDark: '#e0709d',
  black: '#1b1726',
  blue: '#5b8def',
  blueDark: '#3d66bd',
  cream: '#fff6e3',
  yellow: '#ffe08a',
  wall: '#2b2340',
  wallDark: '#221c33',
  wallLight: '#362c4d',
  floor: '#4a3654',
  floorDark: '#3a2a44',
  star: '#ffe9a8',
  moon: '#fff3c9',
  wallDay: '#e7dbef',
  wallDayDark: '#d5c4e2',
  wallDayLight: '#f4edfa',
  floorDay: '#c9a07a',
  floorDayDark: '#a8805f',
  skyDay: '#cdefff',
  skyDayDark: '#9edaf3',
  sun: '#ffe9a0',
  roseWall: '#452638',
  roseWallDark: '#361b2b',
  roseWallLight: '#5a3349',
  roseFloor: '#6d3e57',
  roseFloorDark: '#542c42',
  roseSky: '#ffdcea',
  roseSkyDark: '#ffb7d0',
  petal: '#ffc2d8',
  petalDark: '#ff9ec7',
  bodyButter: '#ffeba8',
  shadeButter: '#f0d789',
  bodyLav: '#e8ddff',
  shadeLav: '#c9b8ee',
  bodyMint: '#d8f7e6',
  shadeMint: '#aee4cb',
  bodyPeach: '#ffdcbe',
  shadePeach: '#eebd99',
  bodySky: '#d9ecff',
  shadeSky: '#b0d4f2',
  bodyPink: '#ffdfea',
  shadePink: '#f2bccd',
  bodySnow: '#f2f0ff',
  shadeSnow: '#d6d2ee',
  bodyBrown: '#e8c9a8',
  shadeBrown: '#cda77f',
  bodyCoral: '#ffc9b4',
  shadeCoral: '#eda78d',
  bodyOlive: '#d9e8b2',
  shadeOlive: '#b9d18f',
  bodyPlum: '#d9c6ff',
  shadePlum: '#bda6ea',
  starWall: '#241d3f',
  starWallDark: '#191430',
  starWallLight: '#3a2f5e',
  starFloor: '#3b2f5c',
  starFloorDark: '#2b2244',
  starSky: '#2b2160',
  starSkyDark: '#1d1745',
} as const;

export type PaletteKey = keyof typeof PAL;

const KEYS = Object.keys(PAL);
const KEY_INDEX = new Map<string, number>(KEYS.map((k, i) => [k, i + 1]));
const INDEX_HEX: string[] = ['#000000', ...KEYS.map((k) => (PAL as Record<string, string>)[k])];
const RGB: [number, number, number][] = INDEX_HEX.map((hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]);

export interface Grid {
  w: number;
  h: number;
  px: Uint8Array;
}

export function grid(w = 40, h = 40): Grid {
  return { w, h, px: new Uint8Array(w * h) };
}

function put(g: Grid, x: number, y: number, k: PaletteKey) {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
  g.px[y * g.w + x] = KEY_INDEX.get(k) ?? 0;
}

function at(g: Grid, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return 0;
  return g.px[y * g.w + x];
}

export function rect(g: Grid, x: number, y: number, w: number, h: number, k: PaletteKey) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, Math.round(x) + i, Math.round(y) + j, k);
}

export function ellipse(
  g: Grid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  k: PaletteKey,
  onlyEmpty = false,
) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        if (onlyEmpty && at(g, x, y) !== 0) continue;
        put(g, x, y, k);
      }
    }
  }
}

export function dot(g: Grid, x: number, y: number, k: PaletteKey) {
  put(g, x, y, k);
}

/** 비어 있는 픽셀 중 주변 8칸에 무언가 있는 곳을 외곽선으로 채웁니다. */
export function outline(g: Grid, k: PaletteKey = 'ink') {
  const marks: number[] = [];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (at(g, x, y) !== 0) continue;
      let touch = false;
      for (let j = -1; j <= 1 && !touch; j++) {
        for (let i = -1; i <= 1; i++) {
          if (i === 0 && j === 0) continue;
          if (at(g, x + i, y + j) !== 0) {
            touch = true;
            break;
          }
        }
      }
      if (touch) marks.push(y * g.w + x);
    }
  }
  const idx = KEY_INDEX.get(k) ?? 1;
  for (const m of marks) g.px[m] = idx;
}

export function toCanvas(g: Grid, scale: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = g.w;
  c.height = g.h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(g.w, g.h);
  for (let i = 0; i < g.px.length; i++) {
    const v = g.px[i];
    const o = i * 4;
    if (v === 0) {
      img.data[o + 3] = 0;
      continue;
    }
    const [r, gg, b] = RGB[v];
    img.data[o] = r;
    img.data[o + 1] = gg;
    img.data[o + 2] = b;
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (scale === 1) return c;
  const out = document.createElement('canvas');
  out.width = g.w * scale;
  out.height = g.h * scale;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(c, 0, 0, out.width, out.height);
  return out;
}

export interface StageSpec {
  label: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  earW: number;
  earH: number;
  earGap: number;
  earInner: boolean;
  eyeDX: number;
  eyeY: number;
  eyeW: number;
  eyeH: number;
  mouth: 'none' | 'tiny' | 'smile' | 'open';
  feet: boolean;
  arm: boolean;
  tail: number;
  tuft: number;
  blush: boolean;
  sparkle: boolean;
  egg: boolean;
}

export const STAGES: StageSpec[] = [
  {
    label: '알',
    cx: 20,
    cy: 24,
    rx: 10,
    ry: 12,
    earW: 0,
    earH: 0,
    earGap: 0,
    earInner: false,
    eyeDX: 0,
    eyeY: 0,
    eyeW: 0,
    eyeH: 0,
    mouth: 'none',
    feet: false,
    arm: false,
    tail: 0,
    tuft: 0,
    blush: false,
    sparkle: true,
    egg: true,
  },
  {
    label: '아기',
    cx: 20,
    cy: 27,
    rx: 10,
    ry: 9,
    earW: 5,
    earH: 6,
    earGap: 6,
    earInner: false,
    eyeDX: 4,
    eyeY: 26,
    eyeW: 2,
    eyeH: 3,
    mouth: 'tiny',
    feet: false,
    arm: false,
    tail: 0,
    tuft: 0,
    blush: true,
    sparkle: false,
    egg: false,
  },
  {
    label: '어린이',
    cx: 20,
    cy: 26,
    rx: 11,
    ry: 10,
    earW: 5,
    earH: 7,
    earGap: 7,
    earInner: false,
    eyeDX: 4,
    eyeY: 25,
    eyeW: 2,
    eyeH: 3,
    mouth: 'smile',
    feet: true,
    arm: false,
    tail: 1,
    tuft: 0,
    blush: true,
    sparkle: false,
    egg: false,
  },
  {
    label: '청소년',
    cx: 20,
    cy: 25,
    rx: 11,
    ry: 12,
    earW: 6,
    earH: 8,
    earGap: 7,
    earInner: true,
    eyeDX: 5,
    eyeY: 23,
    eyeW: 2,
    eyeH: 3,
    mouth: 'smile',
    feet: true,
    arm: true,
    tail: 2,
    tuft: 1,
    blush: true,
    sparkle: false,
    egg: false,
  },
  {
    label: '어른',
    cx: 20,
    cy: 24,
    rx: 12,
    ry: 13,
    earW: 7,
    earH: 10,
    earGap: 7,
    earInner: true,
    eyeDX: 5,
    eyeY: 22,
    eyeW: 3,
    eyeH: 3,
    mouth: 'smile',
    feet: true,
    arm: true,
    tail: 3,
    tuft: 2,
    blush: true,
    sparkle: true,
    egg: false,
  },
];

export type Equipped = { hat?: string; face?: string; neck?: string; back?: string };

export type EarKind = 'cat' | 'bunny' | 'round' | 'tiny' | 'feather' | 'none';
export type TailKind = 'puff' | 'long' | 'bushy' | 'fin' | 'spike' | 'stub' | 'star' | 'none';
export type ArmKind = 'nub' | 'wing' | 'flipper' | 'none';
export type FeetKind = 'nub' | 'fin' | 'none';
export type BodyShape = 'round' | 'tall' | 'wide' | 'fluffy' | 'squat' | 'float' | 'giraffe';
export type MarkKind = 'star' | 'spots' | 'crescent' | 'leaf' | 'swirl' | 'frost' | 'heart';

/** 펫 종족(도감)별 생김새 */
export interface SpeciesLook {
  body: PaletteKey;
  shade: PaletteKey;
  highlight: PaletteKey;
  ear: EarKind;
  earIn?: PaletteKey;
  horn?: boolean;
  tail: TailKind;
  arm: ArmKind;
  feet: FeetKind;
  shape: BodyShape;
  beak?: boolean;
  spikes?: boolean;
  belly?: boolean;
  mane?: boolean;
  cheeks?: boolean;
  leaf?: boolean;
  wings?: boolean;
  wideMouth?: boolean;
  eyeScale?: number;
  eyeDrop?: number;
  earScale?: number;
  /** 발 대신 문어 다리 */
  tentacles?: boolean;
  /** 사슴 뿔 */
  antlers?: boolean;
  /** 작은 송꼬치 */
  fangs?: boolean;
  /** 긴 다리 (몸을 띄움) */
  longLegs?: boolean;
  /** 큰 날개 */
  wingsWide?: boolean;
  marks?: MarkKind[];
}

export const DEFAULT_LOOK: SpeciesLook = {
  body: 'body',
  shade: 'bodyShade',
  highlight: 'cream',
  ear: 'cat',
  tail: 'puff',
  arm: 'nub',
  feet: 'nub',
  shape: 'round',
};

/** 종족 모양에 따라 몸 크기·눈 위치를 바꿉니다. */
function shapedSpec(base: StageSpec, look: SpeciesLook): StageSpec {
  const s = { ...base };
  switch (look.shape) {
    case 'tall':
      s.ry += 1.4;
      s.rx = Math.max(7.5, s.rx - 0.4);
      break;
    case 'wide':
      s.rx += 1.2;
      s.ry = Math.max(7, s.ry - 0.4);
      break;
    case 'squat':
      s.rx += 1.7;
      s.ry = Math.max(6.5, s.ry - 1.7);
      s.cy += 1.4;
      break;
    case 'fluffy':
      s.rx += 0.8;
      s.ry += 0.3;
      break;
    case 'float':
      s.cy -= 1;
      break;
    case 'giraffe':
      s.ry += 3;
      s.rx = Math.max(6.5, s.rx - 1.4);
      s.cy -= 1.4;
      break;
    default:
      break;
  }
  const scale = look.eyeScale ?? 1;
  s.eyeW = Math.max(1, Math.round(s.eyeW * scale));
  s.eyeH = Math.max(1, Math.round(s.eyeH * scale));
  s.eyeY += look.eyeDrop ?? 0;
  if (look.longLegs) s.cy -= 2.2;
  if (look.earScale) {
    s.earW = Math.max(3, s.earW * look.earScale);
    s.earH = Math.max(3, s.earH * look.earScale);
    s.earGap += 0.6;
  }
  return s;
}

/** 종족별 꼬리 */
function drawTail(g: Grid, s: StageSpec, level: number, look: SpeciesLook) {
  if (look.tail === 'none') return;
  const bx = s.cx + s.rx - 3;
  const by = s.cy + s.ry - 6;
  if (look.tail === 'bushy') {
    ellipse(g, bx + 2, by + 2, 5.2, 4.4, look.body);
    ellipse(g, bx + 5.5, by - 1.5, 4.4, 3.8, look.body);
    ellipse(g, bx + 7, by - 5, 3, 3, look.highlight);
    return;
  }
  if (look.tail === 'fin') {
    const cx = s.cx + s.rx - 1;
    const cy = s.cy + s.ry - 8;
    for (let i = 0; i < 6; i++) {
      rect(g, Math.round(cx + i * 0.7), Math.round(cy - i), 3, 2 + i, look.body);
    }
    ellipse(g, cx + 1, cy + 6, 3.4, 2.2, look.body);
    return;
  }
  if (look.tail === 'spike') {
    for (let i = 0; i < 4; i++) {
      const x = Math.min(38, bx + i * 2.4);
      const y = by - i * 2;
      rect(g, Math.round(x), Math.round(y), 2, 2, look.body);
      dot(g, Math.round(x) + 1, Math.round(y) - 1, look.highlight);
    }
    return;
  }
  if (look.tail === 'stub') {
    ellipse(g, bx + 1, by + 3, 2.2, 2, look.body);
    return;
  }
  const segs = level + 1;
  const long = look.tail === 'long';
  for (let i = 0; i < segs + (long ? 2 : 0); i++) {
    const r = Math.max(1.6, (long ? 3 : 3.5) - i * 0.4);
    const x = Math.min(38, bx + i * (long ? 1.8 : 2.6));
    const y = by - i * (long ? 3.2 : 2.4) - (i > 1 ? 0.8 : 0);
    ellipse(g, x, y, r, r, i === segs - 1 + (long ? 2 : 0) ? look.highlight : look.body);
  }
  if (look.tail === 'star') {
    const x = Math.min(38, bx + (segs - 1) * 2.6 + 2);
    const y = by - (segs - 1) * 2.4 - 1;
    drawSparkle(g, Math.round(x), Math.round(y), 'gold');
  }
}

function drawFeet(g: Grid, s: StageSpec, wide: boolean, look: SpeciesLook) {
  if (look.tentacles) {
    const cx = s.cx;
    const base = s.cy + s.ry - 1;
    for (let i = 0; i < 5; i++) {
      const tx = cx + (i - 2) * 3.2;
      for (let j = 0; j < 4; j++) {
        const wob = Math.round(Math.sin(j * 1.2 + i) * 1.4);
        rect(g, Math.round(tx + wob), Math.round(base + j), Math.max(1, 2 - Math.floor(j / 3)), 1, i % 2 === 0 ? look.body : look.shade);
      }
    }
    return;
  }
  if (look.feet === 'none') return;
  const y = s.cy + s.ry - 0.5 + (look.longLegs ? 4 : 0);
  if (look.longLegs) {
    rect(g, Math.round(s.cx - s.rx * 0.4), Math.round(y - 5), 2, 6, look.shade);
    rect(g, Math.round(s.cx + s.rx * 0.4), Math.round(y - 5), 2, 6, look.shade);
  }
  if (look.feet === 'fin') {
    ellipse(g, s.cx - s.rx * 0.5, y + 1, 3.8, 1.6, look.highlight);
    ellipse(g, s.cx + s.rx * 0.5, y + 1, 3.8, 1.6, look.highlight);
    return;
  }
  const rx = wide ? 3.6 : 3;
  const ry = wide ? 2.5 : 2.1;
  ellipse(g, s.cx - s.rx * 0.44, y, rx, ry, look.body);
  ellipse(g, s.cx + s.rx * 0.44, y, rx, ry, look.body);
}

function drawArms(g: Grid, s: StageSpec, look: SpeciesLook) {
  if (look.arm === 'none') return;
  const y = s.cy + 1.2;
  if (look.arm === 'wing') {
    for (const sign of [-1, 1]) {
      const w = look.wingsWide ? 5.2 : 3.6;
      const h = look.wingsWide ? 5.6 : 4.6;
      ellipse(g, s.cx + sign * (s.rx + (look.wingsWide ? 2.4 : 1.6)), y - 1, w, h, look.body);
      ellipse(g, s.cx + sign * (s.rx + (look.wingsWide ? 3.6 : 2.6)), y + 1.5, 2.2, 2.8, look.highlight);
    }
    return;
  }
  if (look.arm === 'flipper') {
    for (const sign of [-1, 1]) {
      ellipse(g, s.cx + sign * (s.rx - 0.4), y + 2, 1.9, 3.4, look.highlight);
    }
    return;
  }
  ellipse(g, s.cx - s.rx + 0.2, y, 2.5, 3.4, look.body);
  ellipse(g, s.cx + s.rx - 0.2, y, 2.5, 3.4, look.body);
}

/** 종족별 귀 */
function drawEars(g: Grid, s: StageSpec, look: SpeciesLook) {
  if (look.ear === 'none') return;
  const baseY = Math.round(s.cy - s.ry + 4);
  const h = Math.round(s.earH);
  const w = Math.round(s.earW);
  const tall = look.ear === 'bunny' ? h + 4 : h;
  for (const sign of [-1, 1]) {
    const centerX = s.cx + sign * s.earGap;
    if (look.ear === 'round') {
      ellipse(g, centerX, baseY - 2, 3.1, 3.1, look.body);
      if (look.earIn) ellipse(g, centerX, baseY - 1.6, 1.5, 1.5, look.earIn);
      continue;
    }
    if (look.ear === 'tiny') {
      ellipse(g, centerX, baseY - 1.5, 2.1, 2.1, look.body);
      if (look.earIn) dot(g, Math.round(centerX), Math.round(baseY - 1.5), look.earIn);
      continue;
    }
    if (look.ear === 'feather') {
      for (let i = 0; i < 4; i++) {
        const fx = Math.round(centerX + sign * i * 0.9);
        const fy = Math.round(baseY - 2 - i * 1.6);
        ellipse(g, fx, fy, 2.2 - i * 0.3, 1.4, i === 3 ? look.highlight : look.body);
      }
      continue;
    }
    const width = look.ear === 'bunny' ? Math.max(3, w - 2) : w;
    for (let i = 0; i < tall; i++) {
      const t = i / Math.max(1, tall - 1);
      const rowW = look.ear === 'bunny'
        ? Math.max(2, Math.round(width * (1 - Math.max(0, t - 0.65) * 2.2)))
        : Math.max(1, Math.round(width * (1 - t * 0.78)));
      const left = Math.round(centerX - rowW / 2);
      rect(g, left, baseY - i, rowW, 1, look.body);
      if (s.earInner && rowW >= 3 && i > 0 && i < tall - 2) {
        rect(g, left + 1, baseY - i, Math.max(1, rowW - 2), 1, look.earIn ?? 'earIn');
      }
    }
  }
  if (look.horn) {
    // 이마 가운데 뿔
    const topY = baseY - tall + 1;
    rect(g, Math.round(s.cx) - 1, topY, 3, 1, 'gold');
    rect(g, Math.round(s.cx), topY - 1, 2, 1, 'gold');
    dot(g, Math.round(s.cx) + 1, topY - 2, 'gold');
    dot(g, Math.round(s.cx), topY + 1, 'goldDark');
  }
}

/** 사슴 뿔 */
function drawAntlers(g: Grid, s: StageSpec) {
  const baseY = Math.round(s.cy - s.ry + 2);
  for (const sign of [-1, 1]) {
    const x = Math.round(s.cx + sign * (s.earGap - 1));
    for (let i = 0; i < 4; i++) rect(g, x + Math.round(sign * i * 0.5), baseY - i, 1, 1, 'brown');
    rect(g, x + Math.round(sign * 1), baseY - 4, 2, 1, 'brown');
    rect(g, x + Math.round(sign * 2), baseY - 5, 1, 2, 'brownLight');
    rect(g, x + Math.round(sign * 3), baseY - 3, 1, 2, 'brownLight');
  }
}

/** 종족별 몸 장식(가시·배·갈기·볼주머니·날개) */
function drawExtras(g: Grid, s: StageSpec, look: SpeciesLook, layer: 'back' | 'front') {
  if (layer === 'back') {
    if (look.wings) {
      for (const sign of [-1, 1]) {
        ellipse(g, s.cx + sign * (s.rx + 1.2), s.cy - s.ry * 0.4, 3.2, 4.6, look.highlight);
        dot(g, Math.round(s.cx + sign * (s.rx + 3)), Math.round(s.cy - s.ry * 0.4), 'purple');
      }
    }
    if (look.spikes) {
      for (let i = 0; i < 3; i++) {
        const x = Math.round(s.cx - s.rx * 0.45 + i * 4);
        const y = Math.round(s.cy - s.ry + 2 + i * 0.6);
        rect(g, x, y, 3, 1, look.highlight);
        dot(g, x + 1, y - 1, look.highlight);
        dot(g, x + 1, y - 2, 'goldDark');
      }
    }
    if (look.mane) {
      for (let a = 0; a < 10; a++) {
        const angle = (a / 10) * Math.PI * 2;
        const mx = s.cx + Math.cos(angle) * (s.rx - 0.5);
        const my = s.cy + Math.sin(angle) * (s.ry - 3.5);
        ellipse(g, mx, my, 1.9, 1.9, look.highlight);
      }
    }
    return;
  }
  if (look.belly) {
    ellipse(g, s.cx, s.cy + s.ry * 0.3, s.rx * 0.55, s.ry * 0.5, look.highlight);
  }
  if (look.cheeks) {
    for (const sign of [-1, 1]) {
      ellipse(g, s.cx + sign * (s.rx - 1.5), s.cy + s.ry * 0.15, 2.6, 2.4, look.highlight);
      dot(g, Math.round(s.cx + sign * (s.rx - 1.5)), Math.round(s.cy + s.ry * 0.15), 'blush');
    }
  }
}

/** 몸통 아래를 물결 모양으로 지워 둥둥 떠 있는 느낌을 줍니다. */
function floatBottom(g: Grid, s: StageSpec, look: SpeciesLook) {
  const edge = s.cy + s.ry * 0.35;
  for (let x = Math.round(s.cx - s.rx - 2); x <= Math.round(s.cx + s.rx + 2); x++) {
    const wave = Math.sin((x - s.cx) * 0.5) * 2.2;
    for (let y = Math.round(edge + wave); y < 40; y++) {
      if (x >= 0 && x < 40) g.px[y * g.w + x] = 0;
    }
  }
  for (let x = Math.round(s.cx - s.rx + 1); x <= Math.round(s.cx + s.rx - 1); x += 4) {
    const wave = Math.sin((x - s.cx) * 0.5) * 2.2;
    ellipse(g, x, edge + wave + 1, 1.6, 1.4, look.body);
  }
}

function tuft(g: Grid, s: StageSpec, level: number, look: SpeciesLook) {
  const bx = s.cx;
  const by = s.cy - s.ry + 1;
  if (level >= 1) {
    ellipse(g, bx - 1.5, by - 1.5, 2.2, 2.6, look.body);
    ellipse(g, bx + 1.5, by - 1.8, 2.2, 2.6, look.body);
  }
  if (level >= 2) {
    drawSparkle(g, Math.round(bx), Math.round(by - 4), 'gold');
  }
}

function bodyShape(g: Grid, s: StageSpec, look: SpeciesLook) {
  ellipse(g, s.cx, s.cy + 1, s.rx - 0.6, s.ry - 1, look.shade);
  ellipse(g, s.cx, s.cy, s.rx, s.ry, look.body);
  if (look.shape === 'fluffy') {
    // 복슬복슬한 가장자리
    for (const angle of [-0.8, 0.1, 0.9, 1.7, 2.5, 3.4, 4.2]) {
      ellipse(
        g,
        s.cx + Math.cos(angle) * s.rx * 0.92,
        s.cy + Math.sin(angle) * s.ry * 0.9,
        2.4,
        2.4,
        look.body,
        false,
      );
    }
  }
  // 위쪽 하이라이트
  ellipse(g, s.cx - s.rx * 0.35, s.cy - s.ry * 0.62, s.rx * 0.3, s.ry * 0.2, look.highlight);
}

/** 종족 표식 */
function drawMarks(g: Grid, s: StageSpec, look: SpeciesLook) {
  for (const mark of look.marks ?? []) {
    if (mark === 'star') {
      drawSparkle(g, Math.round(s.cx + s.rx * 0.5), Math.round(s.cy + s.ry * 0.25), 'gold');
    } else if (mark === 'spots') {
      dot(g, Math.round(s.cx - s.rx * 0.55), Math.round(s.cy + 1), 'gold');
      dot(g, Math.round(s.cx - s.rx * 0.55) + 1, Math.round(s.cy + 2), 'gold');
      dot(g, Math.round(s.cx - s.rx * 0.2), Math.round(s.cy + s.ry * 0.5), 'goldDark');
      dot(g, Math.round(s.cx + s.rx * 0.35), Math.round(s.cy + s.ry * 0.62), 'mint');
    } else if (mark === 'crescent') {
      const cx = Math.round(s.cx + s.rx * 0.45);
      const cy = Math.round(s.cy - s.ry * 0.45);
      rect(g, cx - 2, cy, 3, 1, 'cream');
      dot(g, cx - 2, cy + 1, 'cream');
      dot(g, cx - 1, cy + 2, 'cream');
      dot(g, cx + 1, cy + 2, 'cream');
    } else if (mark === 'leaf') {
      const lx = Math.round(s.cx + 1);
      const ly = Math.round(s.cy - s.ry - 2);
      ellipse(g, lx + 2, ly, 2.6, 1.6, 'green');
      ellipse(g, lx - 1, ly + 1, 2.2, 1.4, 'greenDark');
      rect(g, lx, ly + 1, 1, 2, 'greenDark');
    } else if (mark === 'swirl') {
      const sx = Math.round(s.cx + s.rx * 0.42);
      const sy = Math.round(s.cy + s.ry * 0.3);
      rect(g, sx - 2, sy, 4, 1, 'purple');
      dot(g, sx + 1, sy - 1, 'purple');
      dot(g, sx - 2, sy + 1, 'purple');
      dot(g, sx, sy + 2, 'purple');
    } else if (mark === 'frost') {
      const fx = Math.round(s.cx - s.rx * 0.45);
      const fy = Math.round(s.cy - s.ry * 0.2);
      dot(g, fx, fy, 'sky');
      rect(g, fx - 1, fy + 1, 3, 1, 'sky');
      dot(g, fx, fy + 2, 'skyDark');
    } else if (mark === 'heart') {
      const hx = Math.round(s.cx + s.rx * 0.45);
      const hy = Math.round(s.cy - s.ry * 0.3);
      dot(g, hx - 1, hy, 'pink');
      dot(g, hx + 1, hy, 'pink');
      rect(g, hx - 2, hy + 1, 5, 1, 'pink');
      dot(g, hx, hy + 2, 'pinkDark');
    }
  }
}

function drawEgg(g: Grid, s: StageSpec, look: SpeciesLook) {
  ellipse(g, s.cx, s.cy + 1, s.rx - 0.5, s.ry - 1, look.shade);
  ellipse(g, s.cx, s.cy, s.rx, s.ry, look.highlight);
  ellipse(g, s.cx - 4, s.cy - 5, 2.4, 1.6, 'highlight');
  // 반점
  dot(g, s.cx + 3, s.cy - 2, 'gold');
  dot(g, s.cx + 4, s.cy - 1, 'gold');
  dot(g, s.cx + 3, s.cy, 'goldDark');
  dot(g, s.cx - 4, s.cy + 4, 'gold');
  dot(g, s.cx - 3, s.cy + 5, 'goldDark');
  dot(g, s.cx + 5, s.cy + 5, 'mint');
  dot(g, s.cx + 6, s.cy + 4, 'mintDark');
  // 금 간 자국
  rect(g, s.cx - 1, s.cy - 7, 1, 2, 'bodyDark');
  rect(g, s.cx, s.cy - 5, 2, 1, 'bodyDark');
  rect(g, s.cx - 3, s.cy + 6, 3, 1, 'bodyDark');
}

function drawEyes(
  g: Grid,
  s: StageSpec,
  eyes: 'open' | 'closed' | 'happy' | 'angry',
) {
  const ey = s.eyeY;
  if (s.egg || s.eyeW === 0) return;
  for (const sign of [-1, 1]) {
    const ex = Math.round(s.cx + sign * s.eyeDX - s.eyeW / 2);
    if (eyes === 'open') {
      rect(g, ex, ey, s.eyeW, s.eyeH, 'eye');
      if (s.eyeW >= 3) {
        dot(g, ex + 1, ey + 1, 'highlight');
        dot(g, ex + 1, ey + 2, 'highlight');
      } else {
        dot(g, ex, ey, 'highlight');
      }
    } else if (eyes === 'closed') {
      rect(g, ex - 1, ey + 1, s.eyeW + 2, 1, 'eye');
    } else if (eyes === 'angry') {
      rect(g, ex, ey + 1, s.eyeW, Math.max(1, s.eyeH - 1), 'eye');
      const browX = sign < 0 ? ex + s.eyeW - 1 : ex;
      dot(g, browX, ey, 'eye');
    } else {
      const hx = Math.round(s.cx + sign * s.eyeDX);
      dot(g, hx - 1, ey, 'eye');
      dot(g, hx, ey + 1, 'eye');
      dot(g, hx + 1, ey, 'eye');
    }
  }
}

function drawFace(
  g: Grid,
  s: StageSpec,
  eyes: 'open' | 'closed' | 'happy' | 'angry',
  look: SpeciesLook,
  mood: 'normal' | 'hungry' = 'normal',
) {
  if (!s.egg) drawEyes(g, s, eyes);
  const my = s.eyeY + s.eyeH + 2;
  if (look.beak) {
    rect(g, s.cx - 1, my, 3, 1, 'orange');
    dot(g, s.cx, my + 1, 'orange');
    dot(g, s.cx, my, 'goldDark');
  } else if (look.wideMouth) {
    rect(g, Math.round(s.cx) - 3, my, 7, 1, 'mouth');
    dot(g, Math.round(s.cx) - 4, my + 1, 'mouth');
    dot(g, Math.round(s.cx) + 4, my + 1, 'mouth');
  } else {
    const mouth = mood === 'hungry' ? 'tiny' : s.mouth;
    if (mouth === 'tiny') {
      rect(g, s.cx - 1, my, 2, 1, 'mouth');
    } else if (mouth === 'smile') {
      dot(g, s.cx - 2, my, 'mouth');
      rect(g, s.cx - 1, my + 1, 2, 1, 'mouth');
      dot(g, s.cx + 2, my, 'mouth');
    } else if (mouth === 'open') {
      ellipse(g, s.cx, my + 1, 2, 1.6, 'mouth');
    }
  }
  if (s.blush) {
    dot(g, Math.round(s.cx - s.eyeDX - 3), my - 1, 'blush');
    dot(g, Math.round(s.cx - s.eyeDX - 3), my, 'blush');
    dot(g, Math.round(s.cx + s.eyeDX + 3), my - 1, 'blush');
    dot(g, Math.round(s.cx + s.eyeDX + 3), my, 'blush');
  }
  if (look.fangs) {
    dot(g, Math.round(s.cx) - 2, my + 1, 'highlight');
    dot(g, Math.round(s.cx) + 2, my + 1, 'highlight');
  }
}

function drawSparkle(g: Grid, x: number, y: number, k: PaletteKey) {
  dot(g, x, y - 1, k);
  rect(g, x - 1, y, 3, 1, k);
  dot(g, x, y + 1, k);
}

/* ------------------------------- 장비 ------------------------------- */

function headTop(s: StageSpec) {
  return s.cy - s.ry;
}

function drawHat(g: Grid, s: StageSpec, id: string) {
  if (s.egg) return;
  const top = headTop(s);
  const cx = s.cx;
  if (id === 'beanie') {
    ellipse(g, cx, top + 3, s.rx * 0.78, 4.2, 'mint', false);
    rect(g, cx - s.rx * 0.82, top + 5, s.rx * 1.64, 2, 'mintDark');
    ellipse(g, cx, top - 1, 2, 1.8, 'cream');
    rect(g, cx - s.rx * 0.82, top + 5, s.rx * 1.64, 1, 'ink2');
  } else if (id === 'crown') {
    const w = Math.round(s.rx * 1.5);
    const x = cx - Math.floor(w / 2);
    rect(g, x, top + 1, w, 3, 'gold');
    rect(g, x, top + 3, w, 1, 'goldDark');
    for (let i = 0; i < 3; i++) {
      const px = x + 1 + Math.round((i * (w - 3)) / 2);
      rect(g, px, top - 1, 2, 2, 'gold');
      dot(g, px, top - 2, 'gold');
    }
    dot(g, cx, top + 1, 'red');
    dot(g, cx - Math.floor(w / 2) + 2, top + 1, 'mint');
    dot(g, cx + Math.floor(w / 2) - 2, top + 1, 'mint');
  } else if (id === 'wizard') {
    const brimY = top + 2;
    ellipse(g, cx, brimY + 1, s.rx * 1.02, 2.6, 'purple');
    rect(g, cx - s.rx * 1.02, brimY + 2, s.rx * 2.04, 1, 'purpleDark');
    for (let i = 0; i < 9; i++) {
      const w = Math.max(1, Math.round(7 - i * 0.75));
      rect(g, cx - Math.floor(w / 2) + (i > 5 ? 1 : 0), brimY - i, w, 1, 'purple');
    }
    dot(g, cx + 2, brimY - 5, 'gold');
    dot(g, cx - 2, brimY - 3, 'gold');
    rect(g, cx - s.rx * 0.9, brimY + 5, s.rx * 1.8, 1, 'gold');
  } else if (id === 'rainbowCrown') {
    const w = Math.round(s.rx * 1.62);
    const x = cx - Math.floor(w / 2);
    const colors: PaletteKey[] = ['red', 'orange', 'gold', 'mint', 'sky', 'purple'];
    for (let i = 0; i < w; i++) {
      rect(g, x + i, top + 1, 1, 3, colors[Math.floor((i / Math.max(1, w - 1)) * colors.length)]);
    }
    rect(g, x, top + 4, w, 1, 'goldDark');
    for (let i = 0; i < 3; i++) {
      const px = x + 1 + Math.round((i * (w - 3)) / 2);
      rect(g, px, top - 1, 2, 2, colors[Math.min(colors.length - 1, i * 2 + 1)]);
      dot(g, px, top - 2, 'gold');
    }
    drawSparkle(g, cx + Math.round(w / 2) + 2, top + 2, 'gold');
  }
}

function drawFaceItem(g: Grid, s: StageSpec, id: string) {
  if (s.egg) return;
  const ey = s.eyeY;
  const cx = s.cx;
  if (id === 'glasses') {
    for (const sign of [-1, 1]) {
      const ex = Math.round(cx + sign * s.eyeDX);
      rect(g, ex - 3, ey - 1, 7, 1, 'ink2');
      rect(g, ex - 3, ey + s.eyeH, 7, 1, 'ink2');
      rect(g, ex - 3, ey, 1, s.eyeH, 'ink2');
      rect(g, ex + 3, ey, 1, s.eyeH, 'ink2');
      dot(g, ex - 2, ey, 'sky');
      dot(g, ex + 2, ey + s.eyeH - 1, 'sky');
    }
    rect(g, cx - 1, ey + 1, 3, 1, 'ink2');
  } else if (id === 'sunglasses') {
    for (const sign of [-1, 1]) {
      const ex = Math.round(cx + sign * s.eyeDX);
      rect(g, ex - 3, ey - 1, 7, s.eyeH + 1, 'black');
      dot(g, ex - 2, ey, 'gray');
      dot(g, ex - 1, ey, 'gray');
    }
    rect(g, cx - 1, ey, 3, 1, 'black');
  } else if (id === 'star') {
    drawSparkle(g, Math.round(cx + s.eyeDX + 1), ey - 4, 'gold');
    drawSparkle(g, Math.round(cx - s.eyeDX - 4), ey - 4, 'gold');
  }
}

function drawNeck(g: Grid, s: StageSpec, id: string) {
  if (s.egg) return;
  const ny = s.cy + s.ry - 4;
  const cx = s.cx;
  if (id === 'scarf') {
    rect(g, cx - s.rx * 0.75, ny, s.rx * 1.5, 3, 'red');
    rect(g, cx - s.rx * 0.75, ny + 2, s.rx * 1.5, 1, 'redDark');
    rect(g, cx + s.rx * 0.35, ny + 3, 3, 4, 'red');
    dot(g, cx + s.rx * 0.35 + 1, ny + 6, 'redDark');
  } else if (id === 'bell') {
    rect(g, cx - s.rx * 0.7, ny + 1, s.rx * 1.4, 1, 'purpleDark');
    ellipse(g, cx, ny + 3, 2, 1.8, 'gold');
    dot(g, cx, ny + 3, 'goldDark');
    dot(g, cx, ny + 5, 'goldDark');
  } else if (id === 'bowtie') {
    rect(g, cx - 4, ny + 1, 3, 2, 'pink');
    rect(g, cx + 2, ny + 1, 3, 2, 'pink');
    rect(g, cx - 1, ny + 1, 2, 2, 'pinkDark');
  }
}

function drawBack(g: Grid, s: StageSpec, id: string) {
  if (s.egg) return;
  const cx = s.cx;
  const cy = s.cy;
  if (id === 'wings') {
    for (const sign of [-1, 1]) {
      const bx = cx + sign * (s.rx - 1);
      for (let i = 0; i < 3; i++) {
        ellipse(g, bx + sign * (3 + i * 1.4), cy - 4 + i * 2.6, 3.4 - i * 0.5, 2.4, i === 1 ? 'sky' : 'cream');
      }
    }
  } else if (id === 'cape') {
    for (let i = 0; i < 10; i++) {
      const w = s.rx * 1.7 + i * 0.5;
      rect(g, cx - w / 2, cy - 4 + i, w, 1, i > 7 ? 'purpleDark' : 'purple');
    }
  }
}

export type EyeMode = 'open' | 'closed' | 'happy';

export function drawPet(
  stage: number,
  equipped: Equipped,
  eyes: EyeMode = 'open',
  mood: 'normal' | 'hungry' = 'normal',
  look: SpeciesLook = DEFAULT_LOOK,
  opts: { angry?: boolean } = {},
): Grid {
  const s = shapedSpec(STAGES[Math.max(0, Math.min(STAGES.length - 1, stage))], look);
  const g = grid(40, 40);
  if (equipped.back) drawBack(g, s, equipped.back);
  if (s.egg) {
    drawEgg(g, s, look);
  } else {
    drawExtras(g, s, look, 'back');
    if (stage >= 2) drawTail(g, s, stage, look);
    if (stage >= 3) drawArms(g, s, look);
    if (s.tuft) tuft(g, s, s.tuft, look);
    drawEars(g, s, look);
    bodyShape(g, s, look);
    if (look.antlers) drawAntlers(g, s);
    if (stage >= 2) drawFeet(g, s, stage >= 4, look);
    if (look.shape === 'float') floatBottom(g, s, look);
    drawExtras(g, s, look, 'front');
  }
  outline(g);
  drawFace(g, s, opts.angry ? 'angry' : eyes, look, mood);
  if (!s.egg) drawMarks(g, s, look);
  if (equipped.neck) drawNeck(g, s, equipped.neck);
  if (equipped.hat) {
    drawHat(g, s, equipped.hat);
    // 모자 실루엣에도 외곽선을 입힙니다(이미 채워진 픽셀은 그대로 유지).
    outline(g);
  }
  if (equipped.face) drawFaceItem(g, s, equipped.face);
  if (s.sparkle) {
    drawSparkle(g, s.cx - s.rx - 2, s.cy - s.ry + 4, 'yellow');
    drawSparkle(g, s.cx + s.rx + 2, s.cy - 2, 'yellow');
    dot(g, s.cx + s.rx + 3, s.cy - s.ry + 6, 'highlight');
  }
  if (mood === 'hungry' && !s.egg) {
    // 배고픈 땀방울
    ellipse(g, s.cx + s.rx + 1, s.cy - s.ry + 6, 1.2, 1.8, 'sky');
    dot(g, s.cx + s.rx + 1, s.cy - s.ry + 4, 'skyDark');
  }
  return g;
}

/** 상점/장비함에 쓰는 아이템 아이콘 (22x22, 크림색 카드 위에 그림) */
export function drawItemIcon(id: string): Grid {
  const item = grid(22, 22);
  const s: StageSpec = {
    ...STAGES[2],
    cx: 11,
    cy: 14.5,
    rx: 7,
    ry: 4.6,
    earGap: 5,
    earW: 4,
    earH: 5,
    earInner: false,
    eyeDX: 3.2,
    eyeY: 13.5,
    eyeW: 2,
    eyeH: 2,
  };
  const isBack = ['wings', 'cape'].includes(id);
  if (!isBack) {
    // 머리 실루엣을 먼저 그려 장비가 어디에 쓰이는지 보이게 합니다.
    ellipse(item, s.cx - s.earGap, s.cy - s.ry + 0.5, 2.4, 3, 'bodyShade');
    ellipse(item, s.cx + s.earGap, s.cy - s.ry + 0.5, 2.4, 3, 'bodyShade');
    ellipse(item, s.cx, s.cy, s.rx, s.ry, 'bodyShade');
    rect(item, Math.round(s.cx - s.eyeDX) - 1, s.eyeY, 2, 2, 'eye');
    rect(item, Math.round(s.cx + s.eyeDX) - 1, s.eyeY, 2, 2, 'eye');
  }
  if (['beanie', 'crown', 'wizard', 'rainbowCrown'].includes(id)) {
    drawHat(item, s, id);
  } else if (['glasses', 'sunglasses', 'star'].includes(id)) {
    drawFaceItem(item, s, id);
  } else if (['scarf', 'bell', 'bowtie'].includes(id)) {
    drawNeck(item, s, id);
  } else if (isBack) {
    drawBack(item, s, id);
  }
  outline(item, 'ink');

  const g = grid(22, 22);
  // 카드(배경판)
  rect(g, 3, 1, 16, 20, 'ink2');
  rect(g, 1, 3, 20, 16, 'ink2');
  rect(g, 3, 2, 16, 18, 'cream');
  rect(g, 2, 3, 18, 16, 'cream');
  for (let i = 0; i < item.px.length; i++) {
    if (item.px[i] !== 0) g.px[i] = item.px[i];
  }
  return g;
}

export function drawFoodIcon(kind: 'apple' | 'candy' | 'cake'): Grid {
  const g = grid(22, 22);
  if (kind === 'apple') {
    ellipse(g, 11, 13, 6, 6, 'red');
    ellipse(g, 9, 11, 1.6, 2, 'highlight');
    rect(g, 11, 5, 1, 3, 'brown');
    ellipse(g, 14, 7, 2.4, 1.6, 'green');
  } else if (kind === 'candy') {
    drawSparkle(g, 11, 12, 'yellow');
    ellipse(g, 11, 12, 4.5, 4.5, 'yellow');
    ellipse(g, 11, 12, 3, 3, 'orange');
    rect(g, 4, 11, 3, 2, 'pink');
    rect(g, 15, 11, 3, 2, 'pink');
    dot(g, 10, 10, 'highlight');
    dot(g, 11, 10, 'highlight');
  } else {
    rect(g, 5, 12, 12, 6, 'cream');
    rect(g, 5, 12, 12, 2, 'pink');
    rect(g, 4, 17, 14, 2, 'brownLight');
    dot(g, 8, 15, 'red');
    dot(g, 12, 15, 'red');
    rect(g, 11, 7, 1, 5, 'mint');
    dot(g, 11, 6, 'red');
  }
  outline(g);
  return g;
}
