import { Suspense } from 'react';
import { PollComposer } from '@/components/poll/editor/poll-composer';

export const metadata = { title: '사연 올리기', robots: { index: false } };

export default function NewStoryPage() {
  return (
    <Suspense fallback={<p>초안을 확인하고 있어요.</p>}>
      <PollComposer />
    </Suspense>
  );
}
