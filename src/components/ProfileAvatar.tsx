import { DECK_COLOR_HEX } from '../game/data';
import type { Profile } from '../game/types';

export function ProfileAvatar({
  emoji,
  color,
  size = 40,
  active = false,
}: {
  emoji: string;
  color: Profile['color'];
  size?: number;
  active?: boolean;
}) {
  const hex = DECK_COLOR_HEX[color] ?? DECK_COLOR_HEX.mint;
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.52),
        background: `${hex}22`,
        borderColor: active ? hex : `${hex}77`,
        boxShadow: active ? `0 0 0 2px ${hex}55` : undefined,
      }}
    >
      {emoji}
    </span>
  );
}
