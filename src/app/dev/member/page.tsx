import { notFound } from 'next/navigation';
import { MemberExample } from './member-example';

export const instant = false;

export default function MemberDevPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <MemberExample />;
}
