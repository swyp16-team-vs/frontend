'use client';

import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { journeyEnabled } from '../journey/enabled';
import { StoryJourney } from '../journey/story-journey';
import { PollComposer } from './poll-composer';

// 체험판 주소(연습 판결·체험 공유·체험 내 사연)는 개발 환경에만 남아 있다. 13-79에서 지운다.
export function NewStory({ header }: { header: ReactNode }) {
  const params = useSearchParams();
  const demo = ['practice', 'shared', 'mine'].some((key) => params.get(key) === '1');
  return journeyEnabled && demo ? <StoryJourney header={header} /> : <PollComposer />;
}
