import { useMemo } from 'react';
import { roomCanvas } from '../art/scene';
import type { RoomTheme } from '../game/types';

/** 방 테마 미리보기 (3:2 비율 유지) */
export function RoomThumb({ theme, width = 132 }: { theme: RoomTheme; width?: number }) {
  const source = useMemo(() => roomCanvas(2, theme), [theme]);
  return (
    <canvas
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
      style={{ width, height: Math.round((width * 2) / 3), borderRadius: 4, border: '2px solid #3b2b40' }}
    />
  );
}
