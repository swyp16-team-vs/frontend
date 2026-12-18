'use client';

import { type CSSProperties, type RefObject, useState } from 'react';
import { ApiError } from '@/api/error';
import { useChangeProfileImage } from '@/api/member/queries';
import { BottomSheet } from '../ui/bottom-sheet';
import { Button } from '../ui/button';
import { Character } from './character';
import { ProfileTile } from './profile-avatar';
import { CHARACTERS, IMAGE_IDS, type ImageId } from './profile-constants';
import './character-picker.css';

type CharacterPickerProps = {
  current: ImageId;
  level: number;
  returnFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

export function CharacterPicker({ current, level, returnFocusRef, onClose }: CharacterPickerProps) {
  const [picked, setPicked] = useState(current);
  const change = useChangeProfileImage();
  const expired = change.error instanceof ApiError && change.error.status === 401;

  function close() {
    if (!change.isPending) onClose();
  }
  function save() {
    if (picked === current) onClose();
    else change.mutate(picked, { onSuccess: onClose });
  }

  return (
    <BottomSheet
      open
      title="캐릭터 바꾸기"
      closePlacement="none"
      returnFocusRef={returnFocusRef}
      onClose={close}
      footer={
        <>
          {change.isError && (
            <p className="my-alert" role="alert">
              {expired
                ? '로그인이 끝났어요. 다시 로그인해 주세요.'
                : '캐릭터를 바꾸지 못했어요. 다시 시도해 주세요.'}
            </p>
          )}
          <div className="picker-actions">
            <Button variant="secondary" disabled={change.isPending} onClick={close}>
              취소
            </Button>
            <Button loading={change.isPending} onClick={save}>
              저장하기
            </Button>
          </div>
        </>
      }
    >
      <div className="picker-preview">
        <ProfileTile image={picked} level={level} />
      </div>
      <fieldset className="picker-options" disabled={change.isPending}>
        <legend>캐릭터</legend>
        {IMAGE_IDS.map((id) => (
          <label key={id} style={{ '--avatar-bg': CHARACTERS[id].background } as CSSProperties}>
            <input
              type="radio"
              name="character"
              value={id}
              checked={id === picked}
              // 시트의 Tab 순서에는 고른 항목만 넣고, 나머지는 방향키로 옮긴다.
              tabIndex={id === picked ? 0 : -1}
              onChange={() => setPicked(id)}
            />
            <Character image={id} />
            {CHARACTERS[id].name}
          </label>
        ))}
      </fieldset>
    </BottomSheet>
  );
}
