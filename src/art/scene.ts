/** 모찌의 방 배경 (논리 120x80 픽셀) — 코드로 그리는 도트 배경, 테마 지원 */
import { grid, rect, ellipse, dot, toCanvas, type Grid, type PaletteKey } from './pixel.ts';
import type { RoomTheme } from '../game/types';

export const SCENE = { w: 120, h: 80, petFeetY: 64, petCenterX: 60 };

interface RoomPalette {
  wall: PaletteKey;
  wallDark: PaletteKey;
  wallLight: PaletteKey;
  floor: PaletteKey;
  floorDark: PaletteKey;
  sky: PaletteKey;
  skyDark: PaletteKey;
  skyMid: PaletteKey;
  skyMidDark: PaletteKey;
  hillFar: PaletteKey;
  hillNear: PaletteKey;
  orb: PaletteKey;
  orbMask: PaletteKey | null;
  curtain: PaletteKey;
  curtainDark: PaletteKey;
  petals: boolean;
}

const PALETTES: Record<RoomTheme, RoomPalette> = {
  night: {
    wall: 'wall',
    wallDark: 'wallDark',
    wallLight: 'wallLight',
    floor: 'floor',
    floorDark: 'floorDark',
    sky: 'sky',
    skyDark: 'skyDark',
    skyMid: 'purple',
    skyMidDark: 'purpleDark',
    hillFar: 'greenDark',
    hillNear: 'green',
    orb: 'moon',
    orbMask: 'purple',
    curtain: 'pink',
    curtainDark: 'pinkDark',
    petals: false,
  },
  day: {
    wall: 'wallDay',
    wallDark: 'wallDayDark',
    wallLight: 'wallDayLight',
    floor: 'floorDay',
    floorDark: 'floorDayDark',
    sky: 'skyDay',
    skyDark: 'skyDayDark',
    skyMid: 'sky',
    skyMidDark: 'skyDark',
    hillFar: 'greenDark',
    hillNear: 'green',
    orb: 'sun',
    orbMask: null,
    curtain: 'mint',
    curtainDark: 'mintDark',
    petals: false,
  },
  sakura: {
    wall: 'roseWall',
    wallDark: 'roseWallDark',
    wallLight: 'roseWallLight',
    floor: 'roseFloor',
    floorDark: 'roseFloorDark',
    sky: 'roseSky',
    skyDark: 'roseSkyDark',
    skyMid: 'petal',
    skyMidDark: 'petalDark',
    hillFar: 'greenDark',
    hillNear: 'green',
    orb: 'cream',
    orbMask: 'roseSky',
    curtain: 'petal',
    curtainDark: 'petalDark',
    petals: true,
  },
  star: {
    wall: 'starWall',
    wallDark: 'starWallDark',
    wallLight: 'starWallLight',
    floor: 'starFloor',
    floorDark: 'starFloorDark',
    sky: 'starSky',
    skyDark: 'starSkyDark',
    skyMid: 'purpleDark',
    skyMidDark: 'starSkyDark',
    hillFar: 'purpleDark',
    hillNear: 'purple',
    orb: 'moon',
    orbMask: 'starSky',
    curtain: 'purple',
    curtainDark: 'purpleDark',
    petals: true,
  },
};

export function roomGrid(theme: RoomTheme = 'night'): Grid {
  const p = PALETTES[theme] ?? PALETTES.night;
  const g = grid(SCENE.w, SCENE.h);

  // 벽 + 몰딩
  rect(g, 0, 0, SCENE.w, 58, p.wall);
  rect(g, 0, 0, SCENE.w, 3, p.wallDark);
  rect(g, 0, 3, SCENE.w, 1, p.wallLight);
  // 벽지 점무늬
  for (let y = 8; y < 54; y += 8) {
    for (let x = 6; x < SCENE.w; x += 12) {
      dot(g, x + ((y / 8) % 2 === 0 ? 0 : 6), y, p.wallLight);
    }
  }

  // 창문
  rect(g, 74, 5, 37, 30, 'brown');
  rect(g, 76, 7, 33, 26, p.skyDark);
  rect(g, 77, 8, 31, 24, p.sky);
  // 창 안쪽 하늘
  rect(g, 77, 8, 31, 10, p.skyMidDark);
  rect(g, 77, 12, 31, 6, p.skyMid);
  // 해/달
  ellipse(g, 99, 14, 4, 4, p.orb);
  if (p.orbMask) ellipse(g, 101, 12, 3, 3, p.orbMask);
  // 별
  dot(g, 83, 11, 'star');
  dot(g, 88, 15, 'star');
  dot(g, 94, 10, 'star');
  dot(g, 105, 17, 'star');
  dot(g, 80, 17, 'star');
  // 언덕
  ellipse(g, 88, 32, 14, 4, p.hillFar);
  ellipse(g, 103, 33, 12, 3.5, p.hillNear);
  if (p.petals) {
    for (let i = 0; i < 10; i++) {
      dot(g, 80 + ((i * 7) % 27), 12 + ((i * 5) % 16), 'cream');
    }
  }
  // 창틀
  rect(g, 92, 8, 1, 24, 'brown');
  rect(g, 77, 19, 31, 1, 'brown');
  rect(g, 76, 33, 33, 1, 'brown');
  // 커튼
  rect(g, 72, 4, 3, 32, p.curtain);
  rect(g, 72, 4, 1, 32, p.curtainDark);
  rect(g, 110, 4, 3, 32, p.curtain);
  rect(g, 112, 4, 1, 32, p.curtainDark);
  rect(g, 71, 3, 5, 2, p.curtainDark);
  rect(g, 109, 3, 5, 2, p.curtainDark);

  // 책장
  rect(g, 5, 9, 30, 36, 'brownDark');
  rect(g, 7, 11, 26, 32, p.wallDark);
  for (const shelfY of [22, 32, 41]) rect(g, 7, shelfY, 26, 1, 'brownLight');
  const books: [number, number, number, 'red' | 'mint' | 'sky' | 'gold' | 'pink' | 'purple' | 'green' | 'orange'][] = [
    [8, 15, 7, 'red'],
    [11, 14, 8, 'mint'],
    [14, 16, 6, 'sky'],
    [17, 15, 7, 'gold'],
    [20, 13, 9, 'purple'],
    [23, 16, 6, 'pink'],
    [26, 15, 7, 'green'],
    [29, 14, 8, 'orange'],
    [8, 26, 5, 'sky'],
    [12, 25, 7, 'gold'],
    [16, 27, 5, 'red'],
    [19, 26, 6, 'mint'],
    [23, 25, 6, 'purple'],
    [27, 27, 5, 'pink'],
    [8, 35, 6, 'gold'],
    [13, 34, 7, 'green'],
    [18, 36, 5, 'red'],
    [22, 35, 6, 'sky'],
    [26, 34, 6, 'purple'],
  ];
  for (const [x, y, h, color] of books) {
    rect(g, x, y, 2, h, color);
    dot(g, x, y + h - 1, p.wallDark);
  }

  // 액자
  rect(g, 40, 8, 16, 13, 'brown');
  rect(g, 41, 9, 14, 11, 'cream');
  rect(g, 41, 15, 14, 5, 'mint');
  ellipse(g, 48, 13, 2.5, 2.5, 'gold');
  rect(g, 42, 17, 5, 1, 'mintDark');
  rect(g, 49, 16, 4, 2, 'mintDark');

  // 바닥
  rect(g, 0, 56, SCENE.w, 24, p.floor);
  rect(g, 0, 56, SCENE.w, 2, p.wallLight);
  for (let x = 10; x < SCENE.w; x += 20) rect(g, x, 58, 1, 22, p.floorDark);
  for (const y of [63, 71]) rect(g, 0, y, SCENE.w, 1, p.floorDark);

  // 러그
  const rugRing: PaletteKey = theme === 'day' ? 'mintDark' : theme === 'sakura' ? 'petalDark' : 'purpleDark';
  const rugInner: PaletteKey = theme === 'day' ? 'mint' : theme === 'sakura' ? 'pink' : 'purple';
  rect(g, 26, 62, 68, 1, p.floorDark);
  ellipse(g, SCENE.petCenterX, 69, 30, 7.5, rugRing);
  ellipse(g, SCENE.petCenterX, 69, 26, 6, rugInner);
  ellipse(g, SCENE.petCenterX, 69, 20, 4, p.wallLight);
  for (let a = 0; a < 8; a++) {
    const angle = (a / 8) * Math.PI * 2;
    dot(g, Math.round(SCENE.petCenterX + Math.cos(angle) * 23), Math.round(69 + Math.sin(angle) * 5), rugRing);
  }

  // 화분
  rect(g, 102, 47, 9, 8, 'brown');
  rect(g, 101, 46, 11, 2, 'brownLight');
  rect(g, 102, 54, 9, 1, 'brownDark');
  ellipse(g, 106, 43, 4.6, 3.6, 'green');
  ellipse(g, 102, 41, 2.8, 3, 'greenDark');
  ellipse(g, 110, 42, 2.6, 2.8, 'green');
  dot(g, 104, 42, 'greenDark');
  dot(g, 108, 44, 'greenDark');

  return g;
}

const cache = new Map<string, HTMLCanvasElement>();

export function roomCanvas(scale: number, theme: RoomTheme = 'night'): HTMLCanvasElement {
  const key = `${theme}:${scale}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = toCanvas(roomGrid(theme), scale);
  cache.set(key, c);
  return c;
}
