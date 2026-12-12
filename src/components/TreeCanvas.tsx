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
  stageLabel: string;
  placedCount: number;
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
  stageLabel,
  placedCount,
}: TreeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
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

      // 2. 밤하늘 별
      for (const s of stars) {
        const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
        ctx.fillStyle = `rgba(255, 251, 235, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. 바닥 눈 언덕
      ctx.fillStyle = curTree.theme === 'cozy' ? '#4a2e2b' : '#dbeafe';
      ctx.globalAlpha = curTree.theme === 'cozy' ? 0.9 : 0.22;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.96, w * 0.62, h * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // 4단계 황금 후광
      if (stage >= 4) {
        const halo = ctx.createRadialGradient(w * 0.5, h * 0.48, 20, w * 0.5, h * 0.48, w * 0.46);
        halo.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
        halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, w, h);
      }

      // 4. 나무 기둥 + 러그
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.87, w * 0.28, h * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5c3a21';
      ctx.beginPath();
      ctx.roundRect(w * 0.455, h * 0.74, w * 0.09, h * 0.13, 6);
      ctx.fill();

      // 5. 3단 크리스마스 트리 본체
      const tiers = [
        { topY: 0.46, botY: 0.79, halfW: 0.34, dark: '#14532d', mid: '#166534' },
        { topY: 0.30, botY: 0.61, halfW: 0.27, dark: '#166534', mid: '#15803d' },
        { topY: 0.16, botY: 0.42, halfW: 0.19, dark: '#15803d', mid: '#22c55e' },
      ];
      for (const tier of tiers) {
        const grad = ctx.createLinearGradient(w * 0.5, h * tier.topY, w * 0.5, h * tier.botY);
        grad.addColorStop(0, tier.mid);
        grad.addColorStop(1, tier.dark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * tier.topY);
        ctx.quadraticCurveTo(w * (0.5 + tier.halfW * 0.55), h * (tier.topY + (tier.botY - tier.topY) * 0.6), w * (0.5 + tier.halfW), h * tier.botY);
        ctx.quadraticCurveTo(w * 0.5, h * (tier.botY + 0.045), w * (0.5 - tier.halfW), h * tier.botY);
        ctx.quadraticCurveTo(w * (0.5 - tier.halfW * 0.55), h * (tier.topY + (tier.botY - tier.topY) * 0.6), w * 0.5, h * tier.topY);
        ctx.closePath();
        ctx.fill();

        // 2단계 이상: 가지 끝에 눈이 소복이 쌓임
        if (stage >= 2) {
          ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
          ctx.beginPath();
          ctx.ellipse(w * (0.5 - tier.halfW * 0.78), h * (tier.botY - 0.01), w * 0.045, 4, -0.2, 0, Math.PI * 2);
          ctx.ellipse(w * (0.5 + tier.halfW * 0.78), h * (tier.botY - 0.01), w * 0.045, 4, 0.2, 0, Math.PI * 2);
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

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hitId = findSlotAt(e.clientX, e.clientY);
    if (!hitId) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const placedId = tree.placed[hitId];
    const slot = TREE_SLOTS.find((s) => s.id === hitId);

    if (placedId && slot && onMoveOrnament) {
      canvas.setPointerCapture(e.pointerId);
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
    if (!drag.dragging && Math.hypot(px - drag.startX, py - drag.startY) >= 8) {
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
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    if (cancelled) return;
    if (drag.dragging) {
      if (drag.hoverSlotId && onMoveOrnament) {
        onMoveOrnament(drag.fromSlotId, drag.hoverSlotId);
      }
    } else {
      onSelectSlot(drag.fromSlotId);
    }
  };

  return (
    <div className="tree-stage-wrap">
      <canvas
        ref={canvasRef}
        className="tree-canvas"
        style={{ touchAction: editing ? 'none' : 'pan-y' }}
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
