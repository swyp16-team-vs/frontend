import type { CSSProperties } from 'react';
import { Character } from './character';
import { Crown } from './crown';
import { CHARACTERS, type ImageId } from './profile-constants';
import './profile-avatar.css';

type AvatarProps = { image: ImageId; level?: number };

function tile(image: ImageId, style?: CSSProperties) {
  return { '--avatar-bg': CHARACTERS[image].background, ...style } as CSSProperties;
}

// 카드·고르기 화면용 네모 타일. level이 없으면 왕관 없이 보여 준다.
export function ProfileTile({ image, level }: AvatarProps) {
  return (
    <span className="profile-tile" style={tile(image)}>
      <Character image={image} className="profile-tile-character" />
      {level && <Crown level={level} className="profile-tile-crown" />}
    </span>
  );
}

// 헤더용 동그라미. 테두리 고리는 다음 레벨까지의 진행률이다.
export function ProfileRing({
  image,
  level,
  percent,
}: Required<AvatarProps> & { percent: number }) {
  return (
    <span className="profile-ring" style={tile(image)}>
      <svg className="profile-ring-gauge" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.5" className="profile-ring-track" />
        {percent > 0 && (
          <circle
            cx="18"
            cy="18"
            r="15.5"
            pathLength="100"
            className="profile-ring-value"
            strokeDasharray={percent + ' 100'}
          />
        )}
      </svg>
      <Character image={image} className="profile-ring-character" />
      <Crown level={level} className="profile-ring-crown" />
    </span>
  );
}
