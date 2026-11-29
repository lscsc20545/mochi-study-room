import { useEffect, useRef } from 'react';
import type { PetType } from '../game/pets';

const COLORS: Record<PetType, string[]> = {
  불: ['#ffab5e', '#ef7d94', '#ffd166'],
  물: ['#a9dcff', '#5b8def', '#cdefff'],
  풀: ['#7ecb6a', '#8fe3c0', '#d9e8b2'],
  별: ['#ffd166', '#ffe08a', '#fff6e3'],
  달: ['#c6c0d4', '#b79cff', '#ffe9a8'],
  바람: ['#ffffff', '#8fe3c0', '#a9dcff'],
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
}

const ANCHOR = {
  enemy: { x: 0.28, y: 0.26 },
  me: { x: 0.28, y: 0.74 },
};

/** 공격자에서 대상으로 날아가는 기술 + 피격 파티클 */
export function BattleFx({
  trigger,
  type,
  from,
  target,
  moveIndex,
}: {
  trigger: number;
  type: PetType;
  from: 'me' | 'enemy';
  target: 'me' | 'enemy';
  moveIndex: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const parts = useRef<Particle[]>([]);

  useEffect(() => {
    if (trigger === 0) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const start = { x: w * ANCHOR[from].x, y: h * ANCHOR[from].y };
    const end = { x: w * ANCHOR[target].x, y: h * ANCHOR[target].y };
    const colors = COLORS[type] ?? COLORS['별'];
    const beam = moveIndex === 1;
    const travel = beam ? 0.18 : 0.34;
    parts.current = [];
    let burst = false;

    const spawnBurst = () => {
      for (let i = 0; i < 26; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 30 + Math.random() * 110;
        parts.current.push({
          x: end.x + (Math.random() - 0.5) * 24,
          y: end.y + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed * 0.6,
          vy: type === '불' ? -Math.abs(Math.sin(angle)) * speed : Math.sin(angle) * speed * 0.6,
          life: 1,
          max: 0.45 + Math.random() * 0.35,
          size: type === '바람' ? 4 : 2 + Math.round(Math.random() * 2),
          color: colors[i % colors.length],
        });
      }
    };

    const shape = (x: number, y: number, size: number, color: string, alpha: number) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      if (type === '물') {
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (type === '별' || type === '달') {
        ctx.fillRect(Math.round(x) - size, Math.round(y), size * 3, size);
        ctx.fillRect(Math.round(x), Math.round(y) - size, size, size * 3);
      } else if (type === '바람') {
        ctx.fillRect(Math.round(x) - 3, Math.round(y), size * 2, 1);
      } else {
        ctx.fillRect(Math.round(x), Math.round(y), size, size);
      }
    };

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      ctx.clearRect(0, 0, w, h);

      if (elapsed < travel) {
        const t = elapsed / travel;
        if (beam) {
          const steps = 10;
          for (let i = 0; i < steps; i++) {
            const k = (i / steps) * t;
            const px = start.x + (end.x - start.x) * k;
            const py = start.y + (end.y - start.y) * k;
            shape(px, py, 4, colors[i % colors.length], 0.9 - i * 0.05);
          }
        } else {
          const px = start.x + (end.x - start.x) * t;
          const py = start.y + (end.y - start.y) * t - Math.sin(t * Math.PI) * 8;
          shape(px, py, type === '바람' ? 3 : 5, colors[0], 1);
          shape(px + 2, py + 2, 2, colors[1], 0.7);
        }
      } else if (!burst) {
        burst = true;
        spawnBurst();
      }

      parts.current = parts.current.filter((p) => p.life > 0);
      for (const p of parts.current) {
        p.life -= dt / p.max;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (type === '불' ? -18 : type === '바람' ? 0 : 55) * dt;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        if (type === '바람') ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, 1);
        else if (type === '물') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      if (elapsed < travel + 0.8) raf = requestAnimationFrame(loop);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [trigger, type, from, target, moveIndex]);

  return <canvas ref={ref} className="battle-fx" width={180} height={100} aria-hidden />;
}
