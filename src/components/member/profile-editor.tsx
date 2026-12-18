'use client';

import { type CSSProperties, type RefObject, useId, useState } from 'react';
import { ApiError } from '@/api/error';
import { useChangeProfileImage, useConfirmNickname, useDrawNickname } from '@/api/member/queries';
import type { MemberProfile } from '@/api/member/types';
import { Button } from '../ui/button';
import { ModalOverlay } from '../ui/modal-overlay';
import { Character } from './character';
import { ProfileTile } from './profile-avatar';
import { CHARACTERS, IMAGE_IDS, toImageId } from './profile-constants';
import './profile-editor.css';

const MESSAGES: Record<string, string> = {
  MEMBER_NICKNAME_CANDIDATES_EXHAUSTED: '지금은 뽑을 수 있는 닉네임이 없어요.',
  MEMBER_NICKNAME_ALREADY_IN_USE: '다른 회원이 먼저 사용한 닉네임이에요. 다시 뽑아 주세요.',
  MEMBER_NICKNAME_CONFIRMATION_INVALID: '사용할 수 없는 닉네임이에요. 다시 뽑아 주세요.',
};

function message(error: Error, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 401) return '로그인이 끝났어요. 다시 로그인해 주세요.';
  return MESSAGES[error.code] ?? fallback;
}

type ProfileEditorProps = {
  profile: MemberProfile['data'];
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
};

export function ProfileEditor({ profile, returnFocusRef, onClose }: ProfileEditorProps) {
  const titleId = useId();
  const savedImage = toImageId(profile.imgProfile);
  const [image, setImage] = useState(savedImage);
  const [nickname, setNickname] = useState(profile.nickname);
  const draw = useDrawNickname();
  const confirm = useConfirmNickname();
  const change = useChangeProfileImage();
  const saving = confirm.isPending || change.isPending;

  const error = draw.error
    ? message(draw.error, '닉네임을 뽑지 못했어요. 다시 시도해 주세요.')
    : confirm.error
      ? message(confirm.error, '닉네임을 바꾸지 못했어요. 다시 시도해 주세요.')
      : change.error
        ? (confirm.isSuccess ? '닉네임은 바꿨어요. ' : '') +
          message(change.error, '캐릭터를 바꾸지 못했어요. 다시 시도해 주세요.')
        : null;

  function close() {
    if (!saving) onClose();
  }

  function redraw() {
    confirm.reset();
    draw.mutate(undefined, { onSuccess: ({ data }) => setNickname(data.nickname) });
  }

  // 두 API로 나뉘어 있어 바뀐 것만 차례로 보낸다. 하나만 성공하면 다음 저장에서는 남은 것만 보낸다.
  async function save() {
    draw.reset();
    try {
      if (nickname !== profile.nickname) await confirm.mutateAsync({ nickname });
      if (image !== savedImage) await change.mutateAsync(image);
    } catch {
      return; // 오류는 위의 error로 보여 준다.
    }
    onClose();
  }

  return (
    <ModalOverlay
      open
      placement="center"
      onDismiss={close}
      returnFocusRef={returnFocusRef}
      aria-labelledby={titleId}
    >
      <div className="ui-overlay-confirm profile-editor">
        <div className="ui-overlay-scroll-body">
          <h2 id={titleId} tabIndex={-1} data-overlay-initial-focus="">
            프로필 바꾸기
          </h2>
          <ProfileTile image={image} level={profile.level} />

          <h3>닉네임</h3>
          <div className="editor-name">
            <b aria-live="polite">{nickname}</b>
            <button type="button" disabled={draw.isPending || saving} onClick={redraw}>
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
                  <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                {draw.isPending ? '뽑는 중' : '다시 뽑기'}
              </span>
            </button>
          </div>

          <fieldset className="editor-characters" disabled={saving}>
            <legend>캐릭터</legend>
            {IMAGE_IDS.map((id) => (
              <label key={id} style={{ '--avatar-bg': CHARACTERS[id].background } as CSSProperties}>
                <input
                  type="radio"
                  name="character"
                  value={id}
                  checked={id === image}
                  // 모달의 Tab 순서에는 고른 항목만 넣고, 나머지는 방향키로 옮긴다.
                  tabIndex={id === image ? 0 : -1}
                  onChange={() => setImage(id)}
                />
                <Character image={id} />
                {CHARACTERS[id].name}
              </label>
            ))}
          </fieldset>
        </div>
        {error && (
          <p className="my-alert editor-alert" role="alert">
            {error}
          </p>
        )}
        <div className="editor-actions">
          <Button variant="secondary" disabled={saving} onClick={close}>
            닫기
          </Button>
          <Button loading={saving} disabled={draw.isPending} onClick={() => void save()}>
            저장하기
          </Button>
        </div>
      </div>
    </ModalOverlay>
  );
}
