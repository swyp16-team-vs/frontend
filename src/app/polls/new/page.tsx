import { Suspense } from 'react';
import { NewStory } from '@/components/poll/editor/new-story';
import { GnbHeader } from '@/components/ui/gnb-header';

export const metadata = { title: '사연 올리기', robots: { index: false } };

export default function NewStoryPage() {
  return (
    <Suspense fallback={<p>초안을 확인하고 있어요.</p>}>
      <NewStory header={<GnbHeader />} />
    </Suspense>
  );
}
