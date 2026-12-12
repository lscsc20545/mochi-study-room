import { useEffect, useRef } from 'react';
import {
  TREE_SLOTS,
  ornamentById,
  placedCountOf,
  treeStageOf,
  type OrnamentDef,
} from '../game/tree';
import type { TreeState, TreeTheme } from '../game/types';

function drawStarPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerR: number, innerR: number) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

export function drawOrnament(
  ctx: CanvasRenderingContext2D,
  def: OrnamentDef,
  x: number,
  y: number,
  r: number,
  t: number,
  silhouette = false,
) {
  ctx.save();
  ctx.translate(x, y);
  const fill = silhouette ? '#334155' : def.color;
  const accent = silhouette ? '#475569' : def.accent;

  if (!silhouette && def.kind === 'top') {
    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  switch (def.id) {
    case 'gold-star': {
      const pulse = 1 + Math.sin(t * 3.5) * 0.05;
      ctx.scale(pulse, pulse);
      drawStarPath(ctx, 0, 0, 5, r * 1.25, r * 0.55);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.stroke();
      break;
    }
    case 'snow-crown': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.6);
      ctx.lineTo(-r * 0.85, -r * 0.55);
      ctx.lineTo(-r * 0.3, 0);
      ctx.lineTo(0, -r * 0.9);
      ctx.lineTo(r * 0.3, 0);
      ctx.lineTo(r * 0.85, -r * 0.55);
      ctx.lineTo(r, r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -r * 0.9, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'angel-ribbon': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(-r * 0.65, -r * 0.1, r * 0.65, r * 0.42, -0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.65, -r * 0.1, r * 0.65, r * 0.42, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fill;
      ctx.fillRect(-r * 0.45, r * 0.15, r * 0.28, r * 0.85);
      ctx.fillRect(r * 0.17, r * 0.15, r * 0.28, r * 0.85);
      break;
    }
    case 'candy-cane': {
      ctx.lineCap = 'round';
      ctx.strokeStyle = fill;
      ctx.lineWidth = r * 0.55;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, r * 0.85);
      ctx.lineTo(r * 0.2, -r * 0.25);
      ctx.arc(-r * 0.18, -r * 0.25, r * 0.38, 0, Math.PI, true);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = r * 0.22;
      ctx.setLineDash([r * 0.32, r * 0.32]);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'red-ribbon': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(-r * 0.55, 0, r * 0.55, r * 0.36, -0.25, 0, Math.PI * 2);
      ctx.ellipse(r * 0.55, 0, r * 0.55, r * 0.36, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'gold-bell': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.55, Math.PI, 0);
      ctx.lineTo(r * 0.82, r * 0.55);
      ctx.lineTo(-r * 0.82, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, r * 0.65, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'snowflake': {
      ctx.strokeStyle = fill;
      ctx.lineWidth = Math.max(1.8, r * 0.2);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
        ctx.stroke();
      }
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'gingerbread': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, -r * 0.42, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-r * 0.48, -r * 0.05, r * 0.96, r * 0.85, r * 0.25);
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(-r * 0.14, -r * 0.48, r * 0.08, 0, Math.PI * 2);
        ctx.arc(r * 0.14, -r * 0.48, r * 0.08, 0, Math.PI * 2);
        ctx.arc(0, r * 0.22, r * 0.1, 0, Math.PI * 2);
        ctx.arc(0, r * 0.52, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'snowman': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, r * 0.35, r * 0.52, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.35, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.35);
        ctx.lineTo(r * 0.42, -r * 0.28);
        ctx.lineTo(0, -r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-r * 0.14, -r * 0.44, r * 0.07, 0, Math.PI * 2);
        ctx.arc(r * 0.14, -r * 0.44, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'stocking': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-r * 0.35, -r * 0.7, r * 0.65, r * 1.1, r * 0.2);
      ctx.roundRect(-r * 0.35, r * 0.15, r * 1.05, r * 0.55, r * 0.26);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-r * 0.42, -r * 0.82, r * 0.8, r * 0.32, r * 0.12);
      ctx.fill();
      break;
    }
    case 'rudolph': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0.1 * r, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = fill;
      ctx.lineWidth = r * 0.18;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.4);
      ctx.lineTo(-r * 0.65, -r * 0.92);
      ctx.moveTo(r * 0.35, -r * 0.4);
      ctx.lineTo(r * 0.65, -r * 0.92);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, r * 0.24, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'heart': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.78);
      ctx.bezierCurveTo(-r * 1.15, r * 0.1, -r * 0.85, -r * 0.85, 0, -r * 0.25);
      ctx.bezierCurveTo(r * 0.85, -r * 0.85, r * 1.15, r * 0.1, 0, r * 0.78);
      ctx.fill();
      break;
    }
    case 'teddy': {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(-r * 0.5, -r * 0.52, r * 0.28, 0, Math.PI * 2);
      ctx.arc(r * 0.5, -r * 0.52, r * 0.28, 0, Math.PI * 2);
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.18, r * 0.32, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'gift-red':
    case 'gift-green':
    case 'gift-purple': {
      const w = r * 1.65;
      const h = r * 1.35;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, r * 0.18);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-r * 0.18, -h / 2, r * 0.36, h);
      ctx.fillRect(-w / 2, -r * 0.18, w, r * 0.32);
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -h / 2 - r * 0.12, r * 0.28, r * 0.18, -0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.28, -h / 2 - r * 0.12, r * 0.28, r * 0.18, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      // 방울 오너먼트 (red-ball, gold-ball, mint-ball, pink-ball)
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-r * 0.2, -r * 1.0, r * 0.4, r * 0.26);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0.05 * r, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(-r * 0.28, -r * 0.22, r * 0.22, r * 0.13, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

/** 장식함·트레이·모달에서 쓰는 미니 아이콘 */
export function OrnamentIcon({
  ornamentId,
  size = 44,
  silhouette = false,
}: {
  ornamentId: string;
  size?: number;
  silhouette?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const def = ornamentById(ornamentId);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !def) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawOrnament(ctx, def, size / 2, size / 2, size * 0.34, 0, silhouette);
  }, [def, size, silhouette]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size, display: 'block', flexShrink: 0 }}
      aria-label={def?.name ?? ornamentId}
    />
  );
}

const THEME_BG: Record<TreeTheme, [string, string, string]> = {
  midnight: ['#0b132b', '#1c2541', '#1b263b'],
  snowy: ['#1e3a5f', '#2b5876', '#3a6ea5'],
  cozy: ['#2d1b2e', '#4a2535', '#3b1f2b'],
  aurora: ['#071925', '#0f3443', '#1d2b53'],
};

interface TreeCanvasProps {
  tree: TreeState;
  editing: boolean;
  selectedSlotId: string | null;
  selectedOrnamentId?: string | null;
  onSelectSlot: (slotId: string) => void;
  onMoveOrnament?: (fromSlotId: string, toSlotId: string) => void;
  onSurpriseEvent?: (message: string) => void;
  stageLabel: string;
  placedCount: number;
}

interface SurpriseEventState {
  kind: 'santa' | 'rudolph' | 'gift';
  startedAt: number;
  duration: number;
  side: -1 | 1;
  tapped: boolean;
  /** 마지막 화면 좌표(터치 판정용) */
  hitX: number;
  hitY: number;
  hitR: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface DragState {
  pointerId: number;
  fromSlotId: string;
  ornamentId: string;
  kind: 'top' | 'branch' | 'base';
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  dragging: boolean;
  hoverSlotId: string | null;
}

export function TreeCanvas({
  tree,
  editing,
  selectedSlotId,
  selectedOrnamentId = null,
  onSelectSlot,
  onMoveOrnament,
  onSurpriseEvent,
  stageLabel,
  placedCount,
}: TreeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const eventRef = useRef<SurpriseEventState | null>(null);
  const nextEventAtRef = useRef<number>(0);
  const burstsRef = useRef<BurstParticle[]>([]);
  const stateRef = useRef({ tree, editing, selectedSlotId, selectedOrnamentId });
  stateRef.current = { tree, editing, selectedSlotId, selectedOrnamentId };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;

    // 고정 별/눈송이 시드
    const stars = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73 + 17) % 100) / 100,
      y: ((i * 41 + 11) % 58) / 100,
      r: 0.9 + (i % 3) * 0.65,
      phase: i * 0.8,
    }));
    const snow = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 53 + 7) % 100) / 100,
      y: ((i * 29 + 3) % 100) / 100,
      speed: 0.04 + (i % 5) * 0.015,
      r: 1.4 + (i % 3) * 0.9,
      drift: (i % 7) - 3,
    }));

    const render = (now: number) => {
      const t = now / 1000;
      const { tree: curTree, editing: isEdit, selectedSlotId: selId, selectedOrnamentId: selOrnId } = stateRef.current;
      const drag = dragRef.current;
      const selOrnDef = selOrnId ? ornamentById(selOrnId) : undefined;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(300, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const placedTotal = placedCountOf(curTree);
      const stage = treeStageOf(placedTotal).stage;

      // 1. 배경 그라데이션
      const [c1, c2, c3] = THEME_BG[curTree.theme] ?? THEME_BG.midnight;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, c1);
      bg.addColorStop(0.68, c2);
      bg.addColorStop(1, c3);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 4단계 또는 오로라 테마: 오로라 파동
      if (stage >= 4 || curTree.theme === 'aurora') {
        ctx.save();
        const aura = ctx.createLinearGradient(0, h * 0.08, w, h * 0.42);
        aura.addColorStop(0, 'rgba(45, 212, 191, 0.04)');
        aura.addColorStop(0.45, 'rgba(52, 211, 153, 0.22)');
        aura.addColorStop(0.75, 'rgba(167, 139, 250, 0.18)');
        aura.addColorStop(1, 'rgba(45, 212, 191, 0.04)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.34);
        for (let px = 0; px <= w; px += 20) {
          const py = h * 0.2 + Math.sin(px * 0.015 + t * 0.9) * 18;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(w, h * 0.42);
        ctx.lineTo(0, h * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 2. 밤하늘 별 + 초승달 + 먼 겨울 숲 실루엣
      for (const s of stars) {
        const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
        ctx.fillStyle = `rgba(255, 251, 235, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // 따뜻한 달빛
      ctx.save();
      const moonX = w * 0.84;
      const moonY = h * 0.16;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 34);
      moonGlow.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
      moonGlow.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(moonX + 5, moonY - 3, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 먼 배경 겨울 소나무 실루엣
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      const bgTrees = [0.08, 0.17, 0.82, 0.92];
      for (let i = 0; i < bgTrees.length; i++) {
        const bx = w * bgTrees[i];
        const by = h * 0.86;
        const bh = 38 + (i % 2) * 14;
        ctx.beginPath();
        ctx.moveTo(bx, by - bh);
        ctx.lineTo(bx + 16, by);
        ctx.lineTo(bx - 16, by);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. 바닥 눈 언덕 + 트리 그림자
      const snowHill = ctx.createLinearGradient(0, h * 0.78, 0, h);
      if (curTree.theme === 'cozy') {
        snowHill.addColorStop(0, '#5c3330');
        snowHill.addColorStop(1, '#3b1f22');
      } else {
        snowHill.addColorStop(0, 'rgba(226, 232, 240, 0.34)');
        snowHill.addColorStop(1, 'rgba(148, 163, 184, 0.16)');
      }
      ctx.fillStyle = snowHill;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.96, w * 0.65, h * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4단계 황금 후광
      if (stage >= 4) {
        const halo = ctx.createRadialGradient(w * 0.5, h * 0.48, 20, w * 0.5, h * 0.48, w * 0.46);
        halo.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
        halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, w, h);
      }

      // 4. 트리 스커트(빨간 러그 + 금색 테두리) & 나무 기둥
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.885, w * 0.3, h * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.87, w * 0.27, h * 0.044, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();

      const trunkGrad = ctx.createLinearGradient(w * 0.45, 0, w * 0.55, 0);
      trunkGrad.addColorStop(0, '#451a03');
      trunkGrad.addColorStop(0.5, '#78350f');
      trunkGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = trunkGrad;
      ctx.beginPath();
      ctx.roundRect(w * 0.455, h * 0.74, w * 0.09, h * 0.135, 6);
      ctx.fill();

      // 5. 3단 풍성한 크리스마스 트리 본체 (물결 솔잎 끝단)
      const tiers = [
        { topY: 0.46, botY: 0.79, halfW: 0.34, dark: '#14532d', mid: '#166534', scallops: 7 },
        { topY: 0.30, botY: 0.61, halfW: 0.27, dark: '#166534', mid: '#15803d', scallops: 6 },
        { topY: 0.16, botY: 0.42, halfW: 0.19, dark: '#15803d', mid: '#22c55e', scallops: 5 },
      ];
      for (const tier of tiers) {
        const grad = ctx.createLinearGradient(w * 0.5, h * tier.topY, w * 0.5, h * tier.botY);
        grad.addColorStop(0, tier.mid);
        grad.addColorStop(1, tier.dark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * tier.topY);
        ctx.quadraticCurveTo(
          w * (0.5 + tier.halfW * 0.55),
          h * (tier.topY + (tier.botY - tier.topY) * 0.6),
          w * (0.5 + tier.halfW),
          h * tier.botY,
        );
        // 아래쪽 솔잎 물결
        const leftX = w * (0.5 - tier.halfW);
        const rightX = w * (0.5 + tier.halfW);
        const segW = (rightX - leftX) / tier.scallops;
        for (let i = tier.scallops - 1; i >= 0; i--) {
          const sx1 = leftX + (i + 1) * segW;
          const sx0 = leftX + i * segW;
          const midX = (sx0 + sx1) / 2;
          ctx.quadraticCurveTo(midX, h * (tier.botY + 0.036), sx0, h * tier.botY);
        }
        ctx.quadraticCurveTo(
          w * (0.5 - tier.halfW * 0.55),
          h * (tier.topY + (tier.botY - tier.topY) * 0.6),
          w * 0.5,
          h * tier.topY,
        );
        ctx.closePath();
        ctx.fill();

        // 2단계 이상: 가지 끝에 소복이 쌓인 눈
        if (stage >= 2) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
          ctx.beginPath();
          ctx.ellipse(w * (0.5 - tier.halfW * 0.78), h * (tier.botY - 0.008), w * 0.045, 4.5, -0.2, 0, Math.PI * 2);
          ctx.ellipse(w * (0.5 + tier.halfW * 0.78), h * (tier.botY - 0.008), w * 0.045, 4.5, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. 1단계 이상: 전구 가랜드
      if (stage >= 1) {
        const garlands = [
          { y1: 0.34, y2: 0.38, x1: 0.38, x2: 0.62, count: 6 },
          { y1: 0.51, y2: 0.56, x1: 0.31, x2: 0.69, count: 8 },
          { y1: 0.69, y2: 0.75, x1: 0.24, x2: 0.76, count: 10 },
        ];
        const bulbColors =
          stage >= 3
            ? ['#fde047', '#fb7185', '#38bdf8', '#4ade80', '#f472b6']
            : ['#fef08a', '#fde047', '#fed7aa'];
        for (let gi = 0; gi < garlands.length; gi++) {
          const g = garlands[gi];
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(w * g.x1, h * g.y1);
          ctx.quadraticCurveTo(w * 0.5, h * (g.y2 + 0.03), w * g.x2, h * g.y1);
          ctx.stroke();

          for (let i = 0; i < g.count; i++) {
            const u = i / (g.count - 1);
            const bx = w * (g.x1 + (g.x2 - g.x1) * u);
            const sag = Math.sin(u * Math.PI) * 0.042;
            const by = h * (g.y1 + sag);
            const twinkle = 0.55 + 0.45 * Math.sin(t * 3.8 + i * 1.1 + gi * 2);
            const col = bulbColors[(i + gi) % bulbColors.length];
            ctx.fillStyle = col;
            ctx.globalAlpha = twinkle;
            ctx.beginPath();
            ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = twinkle * 0.32;
            ctx.beginPath();
            ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }

      // 7. 슬롯 및 배치된 장식 그리기
      const baseR = Math.max(12, Math.min(18, w * 0.044));
      const highlightKind = drag?.dragging
        ? drag.kind
        : selOrnDef?.kind ?? (selId && curTree.placed[selId] ? TREE_SLOTS.find((s) => s.id === selId)?.kind : undefined);

      for (const slot of TREE_SLOTS) {
        const sx = slot.x * w;
        const sy = slot.y * h;
        const ornamentId = curTree.placed[slot.id];
        const isSelected = selId === slot.id;
        const isDragSource = drag?.dragging && drag.fromSlotId === slot.id;
        const isDragHover = drag?.dragging && drag.hoverSlotId === slot.id;
        const isValidTarget = Boolean(highlightKind && slot.kind === highlightKind && slot.id !== selId && !isDragSource);

        if (isEdit || isSelected || drag?.dragging) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, baseR * 1.2, 0, Math.PI * 2);
          if (isDragHover || isSelected) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.6;
            ctx.stroke();
          } else if (isValidTarget) {
            const pulse = 0.45 + 0.35 * Math.sin(t * 5);
            ctx.fillStyle = `rgba(94, 234, 212, ${(pulse * 0.28).toFixed(2)})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(94, 234, 212, ${pulse.toFixed(2)})`;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (!ornamentId) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+', sx, sy + 0.5);
          }
          ctx.restore();
        }

        if (ornamentId && !isDragSource) {
          const def = ornamentById(ornamentId);
          if (def) {
            const r = slot.kind === 'top' ? baseR * 1.18 : slot.kind === 'base' ? baseR * 1.1 : baseR * 0.95;
            drawOrnament(ctx, def, sx, sy, r, t, false);
          }
        }
      }

      // 드래그 중인 장식을 손가락/커서 위치에 표시
      if (drag?.dragging) {
        const def = ornamentById(drag.ornamentId);
        if (def) {
          ctx.save();
          ctx.globalAlpha = 0.92;
          drawOrnament(ctx, def, drag.curX, drag.curY, baseR * 1.25, t, false);
          ctx.restore();
        }
      }

      // 8. 2단계 이상 또는 눈 오는 숲 테마: 내리는 눈송이
      if (stage >= 2 || curTree.theme === 'snowy') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (const flake of snow) {
          const fy = ((flake.y + t * flake.speed) % 1) * h;
          const fx = ((flake.x + Math.sin(t * 0.8 + flake.drift) * 0.02 + 1) % 1) * w;
          ctx.beginPath();
          ctx.arc(fx, fy, flake.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 9. 산타·루돌프·깜짝 선물 소소한 이벤트
      if (nextEventAtRef.current === 0) {
        nextEventAtRef.current = t + 3.5; // 첫 이벤트는 3.5초 뒤 등장
      }
      if (!eventRef.current && t >= nextEventAtRef.current) {
        const kinds: Array<'santa' | 'rudolph' | 'gift'> = ['santa', 'rudolph', 'gift'];
        const pick = kinds[Math.floor(Math.random() * kinds.length)];
        eventRef.current = {
          kind: pick,
          startedAt: t,
          duration: pick === 'santa' ? 9.5 : 8.5,
          side: Math.random() < 0.5 ? -1 : 1,
          tapped: false,
          hitX: -999,
          hitY: -999,
          hitR: 28,
        };
      }

      const ev = eventRef.current;
      if (ev) {
        const elapsed = t - ev.startedAt;
        const p = elapsed / ev.duration;
        if (p >= 1) {
          eventRef.current = null;
          nextEventAtRef.current = t + 5 + Math.random() * 6;
        } else if (ev.kind === 'santa') {
          // 하늘 위를 가로지르는 산타와 루돌프 썰매 (전신 + 선물 보따리 + 금빛 고삐)
          const dir = ev.side;
          const sx = dir === 1 ? -55 + (w + 110) * p : w + 55 - (w + 110) * p;
          const sy = h * 0.14 + Math.sin(p * Math.PI * 3) * 8;
          ev.hitX = sx + dir * 6;
          ev.hitY = sy;
          ev.hitR = 36;

          ctx.save();
          ctx.translate(sx, sy);
          if (dir === -1) ctx.scale(-1, 1);

          // 반짝이는 별가루 꼬리
          for (let i = 1; i <= 7; i++) {
            ctx.fillStyle = `rgba(254, 240, 138, ${(0.62 - i * 0.075).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(-26 - i * 8, Math.sin(t * 7 + i) * 3.5, 2.6 - i * 0.25, 0, Math.PI * 2);
            ctx.fill();
          }

          // 금빛 고삐
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(6, -1);
          ctx.quadraticCurveTo(18, 3, 28, -2);
          ctx.stroke();

          // 썰매 뒤 선물 보따리
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(-18, -7, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(-20, -14, 4, 3);

          // 썰매 본체 & 날
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.roundRect(-24, -4, 30, 12, 5);
          ctx.fill();
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(-24, -4, 30, 2.5);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-26, 11);
          ctx.lineTo(10, 11);
          ctx.quadraticCurveTo(16, 11, 16, 5);
          ctx.stroke();

          // 산타 할아버지 (얼굴 + 수염 + 빨간 모자 + 흰 방울)
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(-4, -9, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-3, -6, 4.2, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(-9, -11);
          ctx.lineTo(-4, -19);
          ctx.lineTo(1, -11);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-4, -19, 2.1, 0, Math.PI * 2);
          ctx.fill();

          // 하늘을 달리는 전신 루돌프
          const legSwing = Math.sin(t * 14) * 4;
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(23, 3);
          ctx.lineTo(20 - legSwing, 10);
          ctx.moveTo(31, 3);
          ctx.lineTo(34 + legSwing, 10);
          ctx.stroke();
          // 몸통
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.ellipse(27, 1, 9, 5.2, -0.08, 0, Math.PI * 2);
          ctx.fill();
          // 목 & 머리
          ctx.beginPath();
          ctx.arc(35, -5, 5, 0, Math.PI * 2);
          ctx.fill();
          // 뿔
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(34, -9);
          ctx.lineTo(32, -15);
          ctx.moveTo(36, -9);
          ctx.lineTo(39, -15);
          ctx.stroke();
          // 반짝이는 빨간 코
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(40.5, -5, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (ev.kind === 'rudolph') {
          // 트리 옆 눈밭을 아장아장 걸어 나오는 전신 아기 루돌프
          const walkIn = p < 0.25 ? p / 0.25 : p > 0.78 ? (1 - p) / 0.22 : 1;
          const isWalking = p < 0.25 || p > 0.78;
          const step = isWalking ? Math.sin(t * 14) * 4.5 : 0;
          const jump = ev.tapped ? Math.abs(Math.sin(t * 15)) * 12 : 0;
          const rx = ev.side === 1 ? w * 0.94 - walkIn * (w * 0.14) : w * 0.06 + walkIn * (w * 0.14);
          const ry = h * 0.80 - jump;
          const faceDir = ev.side === 1 ? -1 : 1; // 트리를 바라보는 방향
          ev.hitX = rx;
          ev.hitY = ry - 8;
          ev.hitR = 32;

          ctx.save();
          ctx.translate(rx, ry);
          // 바닥 그림자
          ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.beginPath();
          ctx.ellipse(0, 14 + jump * 0.5, 15, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          if (faceDir === -1) ctx.scale(-1, 1);

          // 네 다리 (걷기 모션)
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-7, 4);
          ctx.lineTo(-8 - step, 13);
          ctx.moveTo(-2, 4);
          ctx.lineTo(-2 + step, 13);
          ctx.moveTo(5, 4);
          ctx.lineTo(5 - step, 13);
          ctx.moveTo(9, 4);
          ctx.lineTo(10 + step, 13);
          ctx.stroke();

          // 통통한 몸통 + 하얀 배 + 꼬리
          ctx.fillStyle = '#a16207';
          ctx.beginPath();
          ctx.ellipse(0, 1, 13, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.ellipse(1, 3.5, 8, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // 짧은 꼬리
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.arc(-13, -1, 3.2, 0, Math.PI * 2);
          ctx.fill();

          // 빨간 목도리 (살짝 펄럭임)
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.roundRect(4, -7, 10, 4.5, 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(5, -4);
          ctx.lineTo(1 + Math.sin(t * 6) * 2, 3);
          ctx.lineTo(5, 3);
          ctx.closePath();
          ctx.fill();

          // 머리 + 귀
          ctx.fillStyle = '#b45309';
          ctx.beginPath();
          ctx.arc(10, -11, 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(3, -15, 4.5, 2.5, -0.5, 0, Math.PI * 2);
          ctx.fill();

          // 가지 뻗은 뿔
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(7, -19);
          ctx.lineTo(4, -29);
          ctx.moveTo(5.5, -24);
          ctx.lineTo(1, -26);
          ctx.moveTo(12, -19);
          ctx.lineTo(15, -29);
          ctx.moveTo(13.5, -24);
          ctx.lineTo(18, -26);
          ctx.stroke();

          // 초롱초롱한 눈
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(13, -12.5, 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(13.6, -13.2, 0.8, 0, Math.PI * 2);
          ctx.fill();

          // 발광하는 빨간 코
          const noseGlow = 0.65 + 0.35 * Math.sin(t * 8);
          ctx.fillStyle = `rgba(239, 68, 68, ${(noseGlow * 0.35).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(19.5, -10, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(19.5, -10, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (ev.kind === 'gift') {
          // 트리 옆 바닥에 몰래 놓인 입체 깜짝 선물 상자
          const pop = Math.min(1, p / 0.15);
          const bounce = Math.abs(Math.sin(t * 5)) * 4;
          const wobble = Math.sin(t * 6) * 0.08;
          const gx = ev.side === 1 ? w * 0.84 : w * 0.16;
          const gy = h * 0.84 - bounce;
          ev.hitX = gx;
          ev.hitY = gy;
          ev.hitR = 30;

          ctx.save();
          // 바닥 그림자
          ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
          ctx.beginPath();
          ctx.ellipse(gx, h * 0.84 + 13, 16, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.translate(gx, gy);
          ctx.scale(pop, pop);
          ctx.rotate(wobble);
          // 상자 본체
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.roundRect(-14, -8, 28, 21, 4);
          ctx.fill();
          // 뚜껑
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.roundRect(-16, -13, 32, 7, 3);
          ctx.fill();
          // 황금 리본 띠 & 매듭
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-3, -13, 6, 26);
          ctx.fillRect(-14, 0, 28, 5);
          ctx.beginPath();
          ctx.ellipse(-6, -16, 6, 3.5, -0.35, 0, Math.PI * 2);
          ctx.ellipse(6, -16, 6, 3.5, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 10. 이벤트 터치 시 반짝이 파티클
      if (burstsRef.current.length > 0) {
        const nextBursts: BurstParticle[] = [];
        for (const b of burstsRef.current) {
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.08;
          b.life += 1 / 60;
          if (b.life < b.maxLife) {
            ctx.save();
            ctx.globalAlpha = 1 - b.life / b.maxLife;
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            nextBursts.push(b);
          }
        }
        burstsRef.current = nextBursts;
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const findSlotAt = (clientX: number, clientY: number, kindFilter?: 'top' | 'branch' | 'base') => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    let bestId: string | null = null;
    let bestDist = 34; // 픽셀 단위 넉넉한 터치 판정
    for (const slot of TREE_SLOTS) {
      if (kindFilter && slot.kind !== kindFilter) continue;
      const sx = slot.x * rect.width;
      const sy = slot.y * rect.height;
      const d = Math.hypot(sx - px, sy - py);
      if (d < bestDist) {
        bestDist = d;
        bestId = slot.id;
      }
    }
    return bestId;
  };

  const spawnBurst = (x: number, y: number) => {
    const colors = ['#fde047', '#fb7185', '#38bdf8', '#4ade80', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
      const spd = 1.4 + Math.random() * 2.4;
      burstsRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.2,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        size: 2.2 + Math.random() * 2.2,
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // 1) 산타·루돌프·깜짝 선물 이벤트 터치 먼저 확인
    const ev = eventRef.current;
    if (ev && !ev.tapped && Math.hypot(ev.hitX - px, ev.hitY - py) <= ev.hitR) {
      ev.tapped = true;
      spawnBurst(ev.hitX, ev.hitY);
      const messages = {
        santa: '산타 할아버지가 반짝이는 응원을 보냈어요!',
        rudolph: '빨간 코 루돌프가 트리가 정말 예쁘대요!',
        gift: '깜짝 선물 상자에서 별빛이 터졌어요!',
      };
      onSurpriseEvent?.(messages[ev.kind]);
      if (ev.kind === 'gift') {
        eventRef.current = null;
        nextEventAtRef.current = performance.now() / 1000 + 6;
      }
      return;
    }

    // 2) 트리 슬롯 터치/드래그 처리
    const hitId = findSlotAt(e.clientX, e.clientY);
    if (!hitId) return;
    const placedId = tree.placed[hitId];
    const slot = TREE_SLOTS.find((s) => s.id === hitId);

    if (placedId && slot && onMoveOrnament) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // 일부 모바일 브라우저 예외 무시
      }
      dragRef.current = {
        pointerId: e.pointerId,
        fromSlotId: hitId,
        ornamentId: placedId,
        kind: slot.kind,
        startX: px,
        startY: py,
        curX: px,
        curY: py,
        dragging: false,
        hoverSlotId: null,
      };
    } else {
      onSelectSlot(hitId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas || drag.pointerId !== e.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    drag.curX = px;
    drag.curY = py;
    if (!drag.dragging && Math.hypot(px - drag.startX, py - drag.startY) >= 14) {
      drag.dragging = true;
    }
    if (drag.dragging) {
      const hover = findSlotAt(e.clientX, e.clientY, drag.kind);
      drag.hoverSlotId = hover && hover !== drag.fromSlotId ? hover : null;
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLCanvasElement>, cancelled = false) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    try {
      if (canvas && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    dragRef.current = null;
    if (cancelled) return;
    if (drag.dragging && drag.hoverSlotId && onMoveOrnament) {
      onMoveOrnament(drag.fromSlotId, drag.hoverSlotId);
    } else {
      // 드래그 거리가 짧거나 다른 슬롯 위에 놓지 않았으면 일반 탭 선택으로 처리
      onSelectSlot(drag.fromSlotId);
    }
  };

  return (
    <div className="tree-stage-wrap">
      <canvas
        ref={canvasRef}
        className="tree-canvas"
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, false)}
        onPointerCancel={(e) => finishPointer(e, true)}
        aria-label="크리스마스 트리 꾸미기 캔버스"
      />
      <div className="tree-badge-top">
        <span className="chip mint">{stageLabel}</span>
        <span className="chip gold">장식 {placedCount} / {TREE_SLOTS.length}</span>
      </div>
    </div>
  );
}
