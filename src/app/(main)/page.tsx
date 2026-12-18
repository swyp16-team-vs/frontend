import { Navigation } from '@/components/poll/navigation';
import { categorySchema } from '@/api/poll/schema';
import { LoginModal } from '@/components/auth/loginModal';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { WithdrawnDialog } from '@/components/member/withdrawn-dialog';
import { PollFeed } from '@/components/poll/feed';
import { Suspense } from 'react';

export const instant = false;

export default function Home({
  searchParams,
}: {
  searchParams: Promise<{
    loginError?: string | string[];
    category?: string | string[];
    cursor?: string | string[];
    open?: string | string[];
  }>;
}) {
  return (
    <main className="service-home">
      <Suspense fallback={<p role="status">사연을 불러오는 중이에요.</p>}>
        <FeedContent searchParams={searchParams} />
      </Suspense>
      <Navigation active="피드" />
    </main>
  );
}

async function FeedContent({ searchParams }: Pick<PageProps<'/'>, 'searchParams'>) {
  const { loginError, category, cursor, open } = await searchParams;
  const filter = categorySchema.safeParse(category);
  return (
    <>
      {typeof loginError === 'string' && <LoginModal error={loginError || null} />}
      <WelcomeModal />
      <WithdrawnDialog />
      <Suspense fallback={<p role="status">사연을 불러오는 중이에요.</p>}>
        <PollFeed
          filter={{
            category: filter.data,
            open: open === '1',
            cursor: typeof cursor === 'string' ? cursor : undefined,
          }}
        />
      </Suspense>
    </>
  );
}
