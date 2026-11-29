import { useMemo } from 'react';
import { drawFoodIcon, drawItemIcon, toCanvas, type Grid } from '../art/pixel';

export function CanvasBox({
  source,
  size,
  className,
}: {
  source: HTMLCanvasElement;
  size: number;
  className?: string;
}) {
  return (
    <canvas
      className={className}
      ref={(node) => {
        if (!node) return;
        if (node.width !== source.width) node.width = source.width;
        if (node.height !== source.height) node.height = source.height;
        const ctx = node.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, node.width, node.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(source, 0, 0);
      }}
      style={{ width: size, height: size }}
    />
  );
}

export function GridSprite({ grid, size, className }: { grid: Grid; size: number; className?: string }) {
  const source = useMemo(() => toCanvas(grid, 1), [grid]);
  return <CanvasBox source={source} size={size} className={className} />;
}

export function ItemIcon({ id, size = 56 }: { id: string; size?: number }) {
  const source = useMemo(() => toCanvas(drawItemIcon(id), 1), [id]);
  return <CanvasBox source={source} size={size} />;
}

export function FoodIcon({ id, size = 44 }: { id: 'apple' | 'candy' | 'cake'; size?: number }) {
  const source = useMemo(() => toCanvas(drawFoodIcon(id), 1), [id]);
  return <CanvasBox source={source} size={size} />;
}
