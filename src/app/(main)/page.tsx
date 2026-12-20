import { ServiceFooter } from '@/components/ui/service-footer';
import { Navigation } from '@/components/poll/navigation';
import { categorySchema } from '@/api/poll/schema';
import { LoginModal } from '@/components/auth/loginModal';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { WithdrawnDialog } from '@/components/member/withdrawn-dialog';
import { PollFeed } from '@/components/poll/feed';
import { FeedLoading } from '@/components/poll/loading';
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
      <Suspense fallback={<FeedLoading />}>
        <FeedContent searchParams={searchParams} />
      </Suspense>
      <ServiceFooter />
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
      <Suspense fallback={<FeedLoading />}>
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
