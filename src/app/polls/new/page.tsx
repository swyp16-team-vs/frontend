import { GnbHeader } from '@/components/ui/gnb-header';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { StoryJourney } from '@/components/poll/journey/story-journey';
import { journeyEnabled } from '@/components/poll/journey/enabled';

export const metadata = { title: '사연 올리기', robots: { index: false } };

export default function NewStoryPage() {
  if (!journeyEnabled) notFound();
  return (
    <Suspense fallback={<p>초안을 확인하고 있어요.</p>}>
      <StoryJourney header={<GnbHeader />} />
    </Suspense>
  );
}
