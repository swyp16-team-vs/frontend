'use client';

// 내 사연 수정. 입력 화면은 사연 올리기와 같고 저장 규칙만 여기서 정한다.
import { useQueryClient } from '@tanstack/react-query';
import { type RefObject, useId, useState } from 'react';
import { ApiError } from '@/api/error';
import { queryKeys } from '@/api/keys';
import { useEditPoll } from '@/api/member/queries';
import {
  durationPassed,
  editChanges,
  hasPrivateInfo,
  reasonPayload,
  toEditForm,
} from '@/api/poll/edit';
import { getMyPoll } from '@/api/poll/manage';
import type { MyPollDetail } from '@/api/poll/schema';
import { Preview } from '../poll/editor/fields';
import { EditorFrame } from '../poll/editor/frame';
import { useStoryEditor } from '../poll/editor/use-story-editor';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { ModalOverlay } from '../ui/modal-overlay';

// 더는 고칠 수 없는 오류. 수정 화면을 닫고 시트로 돌아간다.
const BLOCKED: Record<string, string> = {
  POLL_HAS_VOTES: '그사이 판결이 시작돼서 고칠 수 없어요',
  POLL_ALREADY_CLOSED: '판결이 끝난 사연은 고칠 수 없어요',
  POLL_NOT_EDITABLE: '운영진이 검토 중인 사연이라 고칠 수 없어요',
  POLL_NOT_FOUND: '지금은 볼 수 없는 사연이에요',
  POLL_DELETED: '지운 사연이에요',
};

function saveError(error: unknown) {
  if (!(error instanceof ApiError)) return '연결이 끊겼어요. 다시 시도해 주세요.';
  if (error.status === 401) return '로그인이 끝났어요. 다시 로그인해 주세요.';
  if (error.status === 429) return '요청이 많아요. 잠시 후 다시 시도해 주세요.';
  switch (error.code) {
    case 'MODERATION_PROFANITY_DETECTED':
      return '쓸 수 없는 표현이 있어요. 고친 뒤 다시 저장해 주세요.';
    case 'MODERATION_MEANINGLESS_CONTENT':
      return '내용을 이해하기 어려워요. 조금 더 자세히 적어 주세요.';
    default:
      return '저장하지 못했어요. 다시 시도해 주세요.';
  }
}

function blockedBy(poll: MyPollDetail) {
  if (poll.canEdit) return null;
  if (poll.voteCount > 0) return BLOCKED.POLL_HAS_VOTES;
  return poll.closed ? BLOCKED.POLL_ALREADY_CLOSED : BLOCKED.POLL_NOT_EDITABLE;
}

export function PollEditor({
  poll,
  returnFocusRef,
  onClose,
  onDone,
}: {
  poll: MyPollDetail;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  // 저장했거나 더는 고칠 수 없을 때 안내 문구와 함께 닫는다.
  onDone: (message: string) => void;
}) {
  const titleId = useId();
  const queryClient = useQueryClient();
  const edit = useEditPoll(poll.slug);
  const [now] = useState(() => Date.now());
  const [before] = useState(() => toEditForm(poll));
  const [dialog, setDialog] = useState<'save' | 'discard' | null>(null);
  const editor = useStoryEditor({
    start: () => ({ form: before, slots: [], generatedFor: '' }),
    needsReasons: (form) => editChanges(before, form).contentChanged,
    // AI 횟수를 쓰기 전에 그사이 판결이 시작됐는지 본다.
    async beforeGenerate(signal) {
      const fresh = await getMyPoll(poll.slug);
      if (signal.aborted) return false;
      queryClient.setQueryData(queryKeys.me.poll(poll.slug), fresh);
      const blocked = blockedBy(fresh);
      if (blocked) onDone(blocked);
      return !blocked;
    },
    explain: (error) => (error instanceof ApiError && BLOCKED[error.code]) || saveError(error),
  });
  const { form, slots, stale, valid, showToast, setProblem, reject } = editor;
  const { patch, contentChanged, changed } = editChanges(before, form);

  async function next() {
    if (!valid()) return;
    if (!changed) showToast('바뀐 내용이 없어요');
    else if (!contentChanged) setDialog('save');
    else if (await editor.passesTextCheck()) editor.openReasons();
  }

  async function review() {
    if (!valid()) return;
    if (!changed) showToast('바뀐 내용이 없어요');
    else if (!stale) setDialog('save');
    else if (await editor.passesTextCheck()) void editor.generate();
  }

  async function save() {
    setProblem('');
    try {
      const { privacyWarning, aiVerdictStatus } = await edit.mutateAsync(
        contentChanged ? { ...patch, reasonOptions: reasonPayload(slots) } : patch,
      );
      onDone(
        privacyWarning
          ? '고쳤어요. 개인정보가 들어 있는지 한 번 더 확인해 주세요'
          : contentChanged
            ? aiVerdictStatus !== 'FAILED'
              ? '고쳤어요. AI 판결을 새로 만들고 있어요'
              : '고쳤어요. AI 판결 없이 진행돼요'
            : '고쳤어요. 이유 선택지와 AI 판결은 그대로예요',
      );
    } catch (error) {
      const blocked = error instanceof ApiError && BLOCKED[error.code];
      if (blocked) {
        onDone(blocked);
        return;
      }
      setDialog(null);
      if (!reject(error)) setProblem(saveError(error));
    }
  }

  function close() {
    if (edit.isPending) return;
    if (changed) setDialog('discard');
    else onClose();
  }

  const warn =
    dialog === 'save' &&
    hasPrivateInfo([
      form.title,
      form.optionA,
      form.optionB,
      form.body,
      ...slots.map(({ body }) => body),
    ]);

  return (
    <>
      <ModalOverlay
        open
        placement="full"
        onDismiss={close}
        returnFocusRef={returnFocusRef}
        aria-labelledby={titleId}
      >
        <EditorFrame
          title="사연 고치기"
          titleId={titleId}
          editor={editor}
          story={{
            aiNote:
              poll.aiVerdictRetriesRemaining > 0
                ? '몇대몇은 생성형 AI를 사용해요. 올린 사연으로 AI가 이유 선택지와 AI 판결을 만들어요.'
                : 'AI 판결을 만들 수 있는 횟수를 모두 썼어요. 내용을 수정하면 AI 판결 없이 진행돼요.',
            durationNote: '기한은 처음 올린 시각부터 계산돼요.',
            isDurationPassed: (hours) => durationPassed(poll.createdAt, hours, now),
          }}
          loadingNote="바뀐 내용에 맞춰 이유 선택지를 만들고 있어요"
          limitNote="직접 고쳐서 저장해 주세요. AI 이유는 하루 15번까지 만들 수 있어요."
          confirmLabel="고친 내용 저장하기"
          onClose={close}
          onNext={next}
          onConfirm={review}
        />
        {editor.toast}
      </ModalOverlay>
      <ConfirmDialog
        open={dialog === 'save'}
        eyebrow={contentChanged ? '등록 전 확인' : '수정 확인'}
        title={contentChanged ? '고친 내용으로 바꿀까요?' : '바꾼 내용으로 저장할까요?'}
        cancelLabel={warn ? '고치러 가기' : '다시 볼게요'}
        confirmLabel={warn ? '그래도 저장하기' : contentChanged ? '고친 내용 저장하기' : '저장하기'}
        loading={edit.isPending}
        onClose={() => {
          if (!edit.isPending) setDialog(null);
        }}
        onConfirm={save}
      >
        {warn && (
          <p className="edit-warn" role="alert">
            개인정보(전화번호, 주민등록번호 등) 형식의 내용이 들어 있어요.
          </p>
        )}
        <Preview form={form} full={contentChanged} />
        <p className="edit-dialog-note">
          {contentChanged
            ? '배심원에게는 내가 A인지 B인지 보이지 않아요. 내 사연에는 투표할 수 없어요. ' +
              (poll.aiVerdictRetriesRemaining > 0
                ? '등록하면 AI 판결이 바로 만들어져 나에게 먼저 보여요.'
                : '수정하면 AI 판결 없이 진행돼요.')
            : `이유 선택지와 AI 판결은 그대로 두고 바로 저장해요.${patch.duration ? ' 판결 기한은 처음 올린 시각부터 다시 계산돼요.' : ''}`}
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'discard'}
        title="고친 내용을 버릴까요?"
        description="저장하지 않은 내용은 사라져요."
        cancelLabel="계속 고치기"
        confirmLabel="나가기"
        onClose={() => setDialog(null)}
        onConfirm={onClose}
      />
    </>
  );
}
