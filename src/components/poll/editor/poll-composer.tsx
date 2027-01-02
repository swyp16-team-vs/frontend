'use client';

// 새 사연 올리기. 입력 화면은 고치기와 같고 로그인·초안·등록만 여기서 정한다.
import { track } from '@/lib/analytics';
import { pointText } from '@/lib/points';
import { useRouter, useSearchParams } from 'next/navigation';
import { startTransition, useEffect, useId, useRef, useState } from 'react';
import { buildKakaoStartUrl } from '@/api/auth/api';
import { ApiError } from '@/api/error';
import { useCreatePoll } from '@/api/member/queries';
import {
  blankForm,
  createRequest,
  draftText,
  isBlank,
  requestFor,
  restoreComposer,
  type ComposerDraft,
} from '@/api/poll/create';
import { composerKey } from '@/api/poll/draft';
import { hasPrivateInfo, reasonPayload } from '@/api/poll/edit';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { useAccount } from '../../member/use-account';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { useToast } from '../../ui/toast';
import { useShareLink } from '../share-link';
import { Preview } from './fields';
import { EditorFrame } from './frame';
import { useStoryEditor } from './use-story-editor';

// 저장을 막아 둔 브라우저면 false다. 작성은 계속할 수 있다.
function store(text: string | null) {
  try {
    if (text === null) localStorage.removeItem(composerKey);
    else localStorage.setItem(composerKey, text);
    return true;
  } catch {
    return false;
  }
}

function createError(error: unknown) {
  if (!(error instanceof ApiError)) return '연결이 끊겼어요. 다시 시도해 주세요.';
  switch (error.code) {
    case 'MODERATION_PROFANITY_DETECTED':
      return '욕설이나 혐오 표현이 들어 있어요. 고친 뒤 다시 올려 주세요.';
    case 'MODERATION_MEANINGLESS_CONTENT':
      return '내용을 이해하기 어려워요. 고민을 조금 더 자세히 적어 주세요.';
    case 'COMMON_REQUEST_IN_PROGRESS':
      return '사연을 올리고 있어요. 잠시 후 다시 시도해 주세요.';
  }
  if (error.status === 429) return '요청이 많아요. 잠시 후 다시 시도해 주세요.';
  return '사연을 올리지 못했어요. 다시 시도해 주세요.';
}

type Loaded = { draft: ComposerDraft | null; storable: boolean; id: number };

export function PollComposer() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // 라우터가 이전 화면을 숨겨 둘 수 있어, 다시 열 때마다 저장된 초안부터 시작한다.
  useEffect(() => {
    let draft: ComposerDraft | null = null;
    let storable = true;
    try {
      const raw = localStorage.getItem(composerKey);
      draft = restoreComposer(raw);
      localStorage.setItem(composerKey, raw ?? '');
      if (!draft) localStorage.removeItem(composerKey);
    } catch {
      storable = false;
    }
    startTransition(() => setLoaded((last) => ({ draft, storable, id: (last?.id ?? 0) + 1 })));
  }, []);

  if (!loaded)
    return (
      <p role="status" className="sr-only">
        초안을 확인하고 있어요.
      </p>
    );
  return (
    <Composer
      key={loaded.id}
      draft={loaded.draft}
      storable={loaded.storable}
      onReset={() => {
        store(null);
        setLoaded({ ...loaded, draft: null, id: loaded.id + 1 });
      }}
    />
  );
}

type Dialog = 'login' | 'reset' | 'publish' | 'limit' | null;

function Composer({
  draft,
  storable,
  onReset,
}: {
  draft: ComposerDraft | null;
  storable: boolean;
  onReset: () => void;
}) {
  const titleId = useId();
  const router = useRouter();
  const cancelled = useSearchParams().get('error') === 'AUTH_KAKAO_CANCELLED';
  const account = useAccount();
  const create = useCreatePoll();
  const receipt = useToast();
  const started = useRef(false);
  const [request, setRequest] = useState(draft?.request ?? null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [done, setDone] = useState<{ slug: string; privacyWarning: boolean } | null>(null);
  const editor = useStoryEditor({
    start: () => ({
      form: draft?.form ?? blankForm(),
      slots: draft?.slots ?? [],
      generatedFor: draft?.generatedFor ?? '',
      aiTitle: draft?.aiTitle ?? '',
    }),
    titleByAi: true,
    needsReasons: () => true,
    explain(error) {
      if (!(error instanceof ApiError && error.status === 401)) return createError(error);
      setDialog('login');
      return '';
    },
  });
  const { form, slots, generatedFor, aiTitle, stale, valid, setProblem, reject } = editor;

  useEffect(() => {
    if (done) return;
    store(isBlank(form) ? null : draftText({ form, slots, generatedFor, aiTitle, request }));
  }, [form, slots, generatedFor, aiTitle, request, done]);

  const login = () => location.assign(buildKakaoStartUrl({ returnTo: '/polls/new' }));

  async function next() {
    if (!valid() || !(await editor.passesTextCheck())) return;
    // AI 제목과 이유는 회원만 만들 수 있다. 확인 중이면 서버의 401로 판단한다.
    if (account.status === 'guest') setDialog('login');
    else editor.openReasons();
  }

  async function review() {
    if (!valid()) return;
    if (!stale) setDialog('publish');
    else if (await editor.passesTextCheck()) void editor.generate();
  }

  async function publish() {
    setProblem('');
    const sending = requestFor(request, createRequest(form, reasonPayload(slots)), () =>
      crypto.randomUUID(),
    );
    // 응답을 받기 전에 새로고침해도 같은 키로 다시 보내도록 먼저 저장한다.
    setRequest(sending);
    store(draftText({ form, slots, generatedFor, aiTitle, request: sending }));
    try {
      const result = await create.mutateAsync(sending);
      store(null);
      setDone(result);
      track('poll_created');
      if (result.reward?.earnedPoints) {
        receipt[0](pointText(result.reward.earnedPoints, '사연 등록'));
      }
      setDialog(null);
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      if (error instanceof ApiError && error.status === 401) setDialog('login');
      else if (code === 'POLL_DAILY_LIMIT_EXCEEDED') setDialog('limit');
      else {
        setDialog(null);
        if (code === 'COMMON_IDEMPOTENCY_KEY_REUSED') setRequest(null);
        if (!reject(error)) setProblem(createError(error));
      }
    }
  }

  const story = [form.optionA, form.optionB, form.body];
  const inStory = dialog === 'publish' && hasPrivateInfo(story);
  const warn =
    inStory ||
    (dialog === 'publish' && hasPrivateInfo([form.title, ...slots.map(({ body }) => body)]));

  return (
    <main
      className="poll-composer"
      onInput={() => {
        if (!started.current) {
          track('poll_write_start');
          started.current = true;
        }
      }}
    >
      <EditorFrame
        title="사연 올리기"
        titleId={titleId}
        heading="h1"
        editor={editor}
        story={{
          loginNote: account.status === 'guest' && (
            <div className="edit-login">
              <b>다음 단계부터 로그인이 필요해요</b>
              {storable
                ? '여기서 쓴 내용은 저장돼서 로그인한 뒤 이어서 쓸 수 있어요.'
                : '이 브라우저에는 쓰던 내용을 저장할 수 없어요. 먼저 로그인하고 써 주세요.'}
              <button type="button" onClick={() => (storable ? login() : setDialog('login'))}>
                먼저 로그인하기
              </button>
            </div>
          ),
          aiNote:
            '몇대몇은 생성형 AI를 사용해요. 올린 사연으로 AI가 제목, 이유 선택지와 AI 판결을 만들어요.',
          restored: (
            <>
              {cancelled && (
                <p className="edit-hint" role="status">
                  로그인을 취소했어요. 이어서 적을 수 있어요.
                </p>
              )}
              {draft && (
                <p className="edit-hint edit-restored">
                  임시저장한 내용을 불러왔어요
                  <button type="button" onClick={() => setDialog('reset')}>
                    새로 쓰기
                  </button>
                </p>
              )}
            </>
          ),
        }}
        loadingNote="제목과 이유 선택지를 만들고, 배심원이 헷갈릴 만한 곳을 살펴봐요"
        limitNote="직접 고쳐서 올려 주세요. AI 이유는 하루 15번까지 만들 수 있어요."
        nextLabel={
          account.status === 'guest' ? '로그인하고 제목·이유 만들기' : '다음: 제목과 이유 확인'
        }
        confirmLabel="등록하기"
        onClose={() => router.push('/')}
        onNext={next}
        onConfirm={review}
      />
      {editor.toast}
      <ConfirmDialog
        open={dialog === 'login'}
        eyebrow="로그인"
        title="사연을 올리려면 로그인이 필요해요"
        description={
          storable
            ? '다음 단계에서 AI가 제목과 이유 선택지를 만들어요. 쓰던 내용은 그대로 저장해 뒀어요. 판결과 둘러보기는 로그인 없이 계속할 수 있어요.'
            : '이 브라우저에는 쓰던 내용을 저장할 수 없어요. 로그인하면 내용이 사라지니 먼저 복사해 주세요.'
        }
        cancelLabel="나중에 할게요"
        confirmLabel="카카오로 로그인"
        onClose={() => setDialog(null)}
        onConfirm={login}
      />
      <ConfirmDialog
        open={dialog === 'reset'}
        title="새로 쓸까요?"
        description="임시저장한 내용은 지워져요."
        cancelLabel="이어서 쓰기"
        confirmLabel="새로 쓰기"
        onClose={() => setDialog(null)}
        onConfirm={onReset}
      />
      <ConfirmDialog
        open={dialog === 'publish'}
        eyebrow="등록 전 확인"
        title="사연을 등록할까요?"
        cancelLabel={warn ? '고치러 가기' : '다시 볼게요'}
        confirmLabel={warn ? '그래도 등록하기' : '등록하기'}
        loading={create.isPending}
        onClose={(reason) => {
          if (create.isPending) return;
          setDialog(null);
          if (inStory && reason === 'cancel') editor.setStep('form');
        }}
        onConfirm={publish}
      >
        {warn && (
          <p className="edit-warn" role="alert">
            개인정보(전화번호, 주민등록번호 등) 형식의 내용이 들어 있어요.
          </p>
        )}
        <Preview form={form} full />
        <p className="edit-dialog-note">
          배심원에게는 내가 A인지 B인지 보이지 않아요. 내 사연에는 투표할 수 없어요. 등록하면 AI
          판결이 바로 만들어져 나에게 먼저 보여요.
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'limit'}
        eyebrow="오늘 올린 사연 5건"
        title="오늘은 사연을 5건까지 올릴 수 있어요"
        description="내일 다시 올려 주세요. 판결과 둘러보기는 계속할 수 있어요."
        cancelLabel={null}
        confirmLabel="확인"
        onClose={() => setDialog(null)}
        onConfirm={() => setDialog(null)}
      />
      {done && <Done {...done} receipt={receipt} onClose={() => router.push('/me/polls')} />}
      <WelcomeModal />
    </main>
  );
}

function Done({
  slug,
  privacyWarning,
  receipt,
  onClose,
}: {
  slug: string;
  privacyWarning: boolean;
  receipt: ReturnType<typeof useToast>;
  onClose: () => void;
}) {
  const [showToast, toast] = receipt;
  const [sharing, share] = useShareLink(slug, showToast);
  return (
    <ConfirmDialog
      open
      eyebrow="등록 완료"
      title="사연을 올렸어요"
      description={
        '링크를 친구에게 보내면 판결이 더 빨리 모여요. 결과는 마이의 내 사연에서 볼 수 있어요.' +
        (privacyWarning ? ' 개인정보가 들어 있는지 한 번 더 확인해 주세요.' : '')
      }
      cancelLabel="닫기"
      confirmLabel="내 사연 링크 복사"
      loading={sharing}
      onClose={onClose}
      onConfirm={share}
    >
      {toast}
    </ConfirmDialog>
  );
}
