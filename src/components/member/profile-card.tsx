'use client';

import { useRef, useState } from 'react';
import type { MemberProfile } from '@/api/member/types';
import { CharacterPicker } from './character-picker';
import { Crown } from './crown';
import { ProfileTile } from './profile-avatar';
import { LEVELS, levelProgress, toImageId } from './profile-constants';
import './profile-card.css';

const points = (value: number) => value.toLocaleString('ko-KR') + 'P';

export function ProfileCard({ profile }: { profile: MemberProfile['data'] }) {
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const { nickname, level, levelName, totalPoints, imgProfile } = profile;
  const image = toImageId(imgProfile);
  const { percent, next } = levelProgress(profile);

  return (
    <section className="my-section profile-card" aria-label="프로필">
      <div className="profile-main">
        <ProfileTile image={image} level={level} />
        <div className="profile-info">
          <p className="profile-level">
            Lv.{level} {levelName}
          </p>
          <div className="profile-name">
            <h2>{nickname}</h2>
            <button
              type="button"
              ref={editButton}
              aria-label="캐릭터 바꾸기"
              aria-haspopup="dialog"
              onClick={() => setEditing(true)}
            >
              <span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 20h4L19 9l-4-4L4 16z" />
                  <path d="M13.5 6.5l4 4" />
                </svg>
              </span>
            </button>
          </div>
          <div
            className="profile-bar"
            role="progressbar"
            aria-label="다음 레벨까지 진행률"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <i style={{ inlineSize: percent + '%' }} />
          </div>
          <p className="profile-next">
            <b>{points(totalPoints)}</b>
            {next ? (
              <>
                {' '}
                · {next.name}까지 <b>{points(next.remaining)}</b>
              </>
            ) : (
              ' · 7단계를 모두 모았어요'
            )}
          </p>
        </div>
      </div>
      <ol className="profile-levels" aria-label="면류관 7단계">
        {LEVELS.map(({ short }, i) => {
          const step = i + 1;
          return (
            <li
              key={short}
              data-locked={step > level}
              aria-current={step === level ? 'step' : undefined}
            >
              <Crown level={step} />
              {short}
              {step > level && <span className="sr-only"> 잠김</span>}
            </li>
          );
        })}
      </ol>
      {editing && (
        <CharacterPicker
          current={image}
          level={level}
          returnFocusRef={editButton}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
