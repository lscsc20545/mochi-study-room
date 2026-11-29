import { useEffect, useMemo, useRef } from 'react';
import { drawPet, toCanvas, type Equipped, type EyeMode } from '../art/pixel';
import { SCENE, roomCanvas } from '../art/scene';
import { speciesById } from '../game/pets';
import type { RoomTheme } from '../game/types';

const SCALE = 4;
const W = SCENE.w * SCALE;
const H = SCENE.h * SCALE;

interface Heart {
  x: number;
  y: number;
  vy: number;
  life: number;
  hue: string;
}

const HEART_SHAPE = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha: number) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let row = 0; row < HEART_SHAPE.length; row++) {
    for (let col = 0; col < HEART_SHAPE[row].length; col++) {
      if (HEART_SHAPE[row][col] === '#') {
        ctx.fillRect(x + col * size, y + row * size, size, size);
      }
    }
  }
  ctx.globalAlpha = 1;
}

const DUST = [
  { x: 22, y: 18, p: 0, s: 0.0006 },
  { x: 34, y: 40, p: 2.1, s: 0.0004 },
  { x: 88, y: 44, p: 1.2, s: 0.0005 },
  { x: 68, y: 12, p: 3.4, s: 0.0007 },
  { x: 14, y: 46, p: 4.2, s: 0.00045 },
];

interface Props {
  stage: number;
  equipped: Equipped;
  onPet?: () => void;
  jumpToken?: number;
  className?: string;
  showBadge?: { stage: string; idle: string };
  theme?: RoomTheme;
  mood?: 'normal' | 'hungry';
  species?: string;
}

export function PetCanvas({
  stage,
  equipped,
  onPet,
  jumpToken = 0,
  className,
  showBadge,
  theme = 'night',
  mood = 'normal',
  species = 'mochi',
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hearts = useRef<Heart[]>([]);
  const happyUntil = useRef(0);
  const jumpUntil = useRef(0);

  const equipKey = [equipped.hat, equipped.face, equipped.neck, equipped.back].map((v) => v ?? '-').join('|');
  const look = useMemo(() => speciesById(species).look, [species]);
  const sprites = useMemo(() => {
    const equip: Equipped = {
      hat: equipped.hat,
      face: equipped.face,
      neck: equipped.neck,
      back: equipped.back,
    };
    const make = (eyes: EyeMode) => toCanvas(drawPet(stage, equip, eyes, mood, look), SCALE);
    return { open: make('open'), closed: make('closed'), happy: make('happy') };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, equipKey, mood, look]);

  useEffect(() => {
    if (jumpToken > 0) jumpUntil.current = performance.now() + 1100;
  }, [jumpToken]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const room = roomCanvas(SCALE, theme);
    let raf = 0;

    const loop = (t: number) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(room, 0, 0);

      // 창가 먼지
      for (const d of DUST) {
        const wob = Math.sin(t * d.s * 6 + d.p) * 3;
        const rise = ((t * d.s) % 1) * 10;
        const alpha = 0.25 + 0.3 * Math.sin(t * 0.002 + d.p);
        ctx.globalAlpha = Math.max(0.08, alpha);
        ctx.fillStyle = '#fff3c9';
        ctx.fillRect(Math.round((d.x + wob) * SCALE), Math.round((d.y - rise) * SCALE), SCALE, SCALE);
        ctx.globalAlpha = 1;
      }

      const happy = t < happyUntil.current;
      const jumping = t < jumpUntil.current;
      const bob = Math.round(Math.sin(t / 560) * 1.3);
      const jump = jumping ? -Math.round(Math.abs(Math.sin((t % 700) / 700 * Math.PI * 2)) * 5) : 0;
      const eyes: EyeMode = happy ? 'happy' : t % 5200 < 130 ? 'closed' : 'open';
      const sprite = sprites[eyes];

      // 그림자
      ctx.fillStyle = 'rgba(10, 7, 16, 0.34)';
      const shrink = jumping ? 0.75 : 1;
      ctx.beginPath();
      ctx.ellipse(
        SCENE.petCenterX * SCALE,
        (SCENE.petFeetY + 2) * SCALE,
        12 * SCALE * shrink,
        3.2 * SCALE * shrink,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      const x = (SCENE.petCenterX - 20) * SCALE;
      const y = (SCENE.petFeetY - 36 + bob + jump) * SCALE;
      ctx.drawImage(sprite, Math.round(x), Math.round(y));

      // 하트 파티클
      const next: Heart[] = [];
      for (const h of hearts.current) {
        h.y -= h.vy;
        h.life -= 1;
        if (h.life > 0) {
          const lifeRatio = Math.min(1, h.life / 18);
          drawHeart(ctx, h.x * SCALE, h.y * SCALE, 2, h.hue, 0.2 + lifeRatio * 0.8);
          next.push(h);
        }
      }
      hearts.current = next;

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [sprites, theme]);

  const handlePet = (event: React.PointerEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const px = ((event.clientX - rect.left) / rect.width) * SCENE.w;
      const py = ((event.clientY - rect.top) / rect.height) * SCENE.h;
      const colors = ['#ff9ec7', '#ffd166', '#7fe0b0', '#b79cff'];
      for (let i = 0; i < 3; i++) {
        hearts.current.push({
          x: px + (Math.random() - 0.5) * 8,
          y: py + (Math.random() - 0.5) * 4,
          vy: 0.35 + Math.random() * 0.35,
          life: 60 + Math.random() * 20,
          hue: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }
    happyUntil.current = performance.now() + 1300;
    onPet?.();
  };

  return (
    <div className={`pet-stage ${className ?? ''}`} onPointerDown={handlePet}>
      <canvas ref={canvasRef} width={W} height={H} />
      {showBadge && (
        <>
          <div className="stage-badge">{showBadge.stage}</div>
          <div className="stage-idle">{showBadge.idle}</div>
        </>
      )}
    </div>
  );
}

interface PortraitProps {
  stage: number;
  equipped: Equipped;
  size?: number;
  happy?: boolean;
  mood?: 'normal' | 'hungry';
  species?: string;
  angry?: boolean;
}

/** 방 배경 없이 펫만 보여주는 초상화 */
export function PetPortrait({
  stage,
  equipped,
  size = 120,
  happy = false,
  mood = 'normal',
  species = 'mochi',
  angry = false,
}: PortraitProps) {
  const look = speciesById(species).look;
  const canvas = useMemo(
    () => toCanvas(drawPet(stage, equipped, happy ? 'happy' : 'open', mood, look, { angry }), 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stage, equipped.hat, equipped.face, equipped.neck, equipped.back, happy, mood, look, angry],
  );
  return (
    <canvas
      ref={(node) => {
        if (!node) return;
        node.width = canvas.width;
        node.height = canvas.height;
        const ctx = node.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, node.width, node.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(canvas, 0, 0);
      }}
      style={{ width: size, height: size }}
    />
  );
}
