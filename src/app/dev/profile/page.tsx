import { notFound } from 'next/navigation';
import { journeyEnabled } from '@/components/poll/journey/enabled';
import { ProfileExample } from './profile-example';

export const metadata = { title: '프로필 확인', robots: { index: false } };

export default function ProfileExamplePage() {
  if (!journeyEnabled) notFound();
  return <ProfileExample />;
}
