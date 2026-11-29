// 게임 아트(코드로 그린 도트)를 PNG로 내보냅니다. 캔버스 문서/에셋 공유용.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { drawPet, drawFoodIcon, drawItemIcon, grid, toCanvas } from '../src/art/pixel.ts';
import { roomGrid } from '../src/art/scene.ts';
import { PET_SPECIES } from '../src/game/pets.ts';

const OUT = 'art';

// Node에는 document가 없으므로 toCanvas 대신 격자를 raw RGBA로 변환합니다.
const HEX_CACHE = new Map();

function hexToRgb(hex) {
  if (!HEX_CACHE.has(hex)) {
    HEX_CACHE.set(hex, [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ]);
  }
  return HEX_CACHE.get(hex);
}

async function gridPng(g, scale, file) {
  const palette = await import('../src/art/pixel.ts');
  const keys = Object.keys(palette.PAL);
  const colors = ['#000000', ...keys.map((k) => palette.PAL[k])];
  const buf = Buffer.alloc(g.w * g.h * 4);
  for (let i = 0; i < g.px.length; i++) {
    const v = g.px[i];
    const o = i * 4;
    if (v === 0) continue;
    const [r, gg, b] = hexToRgb(colors[v]);
    buf[o] = r;
    buf[o + 1] = gg;
    buf[o + 2] = b;
    buf[o + 3] = 255;
  }
  await sharp(buf, { raw: { width: g.w, height: g.h, channels: 4 } })
    .resize(g.w * scale, g.h * scale, { kernel: 'nearest' })
    .png()
    .toFile(`${OUT}/${file}`);
  return `${OUT}/${file}`;
}

await mkdir(OUT, { recursive: true });

// 1) 펫 5단계 스프라이트 시트
const stages = [0, 1, 2, 3, 4];
const stageCells = stages.map((s) => drawPet(s, {}));
const sheet = grid(40 * stageCells.length, 40);
stageCells.forEach((cell, index) => {
  const offX = index * 40;
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const v = cell.px[y * 40 + x];
      if (v !== 0) sheet.px[y * sheet.w + offX + x] = v;
    }
  }
});
await gridPng(sheet, 6, 'pet-stages.png');

// 2) 장비 4종 착용 모습
const equipped = grid(40 * 4, 40);
[
  { hat: 'beanie' },
  { face: 'glasses' },
  { neck: 'scarf' },
  { back: 'wings', hat: 'crown' },
].forEach((eq, index) => {
  const cell = drawPet(3, eq);
  const offX = index * 40;
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const v = cell.px[y * 40 + x];
      if (v !== 0) equipped.px[y * equipped.w + offX + x] = v;
    }
  }
});
await gridPng(equipped, 6, 'pet-equipment.png');

// 3) 방 배경(테마별)
await gridPng(roomGrid('night'), 6, 'room.png');
await gridPng(roomGrid('day'), 6, 'room-day.png');
await gridPng(roomGrid('sakura'), 6, 'room-sakura.png');

// 4) 아이템/음식 아이콘
const icons = ['beanie', 'crown', 'wizard', 'glasses', 'sunglasses', 'star', 'scarf', 'bell', 'bowtie', 'wings', 'cape'];
const iconSheet = grid(22 * icons.length, 22);
icons.forEach((id, index) => {
  const cell = drawItemIcon(id);
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 22; x++) {
      const v = cell.px[y * 22 + x];
      if (v !== 0) iconSheet.px[y * iconSheet.w + index * 22 + x] = v;
    }
  }
});
await gridPng(iconSheet, 4, 'item-icons.png');

const foods = ['apple', 'candy', 'cake'];
const foodSheet = grid(22 * foods.length, 22);
foods.forEach((id, index) => {
  const cell = drawFoodIcon(id);
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 22; x++) {
      const v = cell.px[y * 22 + x];
      if (v !== 0) foodSheet.px[y * foodSheet.w + index * 22 + x] = v;
    }
  }
});
await gridPng(foodSheet, 4, 'food-icons.png');

// 5) 한 장 요약(방 + 펫) — 캔버스 대표 이미지
const hero = roomGrid('night');
const pet = drawPet(3, { hat: 'crown', face: 'glasses', neck: 'scarf' });
for (let y = 0; y < 40; y++) {
  for (let x = 0; x < 40; x++) {
    const v = pet.px[y * 40 + x];
    if (v !== 0) {
      const gx = 60 - 20 + x;
      const gy = 64 - 36 + y;
      if (gx >= 0 && gy >= 0 && gx < hero.w && gy < hero.h) hero.px[gy * hero.w + gx] = v;
    }
  }
}
await gridPng(hero, 6, 'hero-room.png');

// 6) 도감 친구들 (종족별 모습)
const speciesSheet = grid(40 * PET_SPECIES.length, 40);
PET_SPECIES.forEach((pet, index) => {
  const cell = drawPet(3, {}, 'open', 'normal', pet.look);
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const v = cell.px[y * 40 + x];
      if (v !== 0) speciesSheet.px[y * speciesSheet.w + index * 40 + x] = v;
    }
  }
});
await gridPng(speciesSheet, 5, 'pet-collection.png');

// 참고용 빈 격자(린트 방지)
void grid;
await writeFile(`${OUT}/README.txt`, 'scripts/export-art.mjs 로 생성되는 도트 아트 미리보기 이미지입니다.\n');
console.log('아트 내보내기 완료:', OUT);
