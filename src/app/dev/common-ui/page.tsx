import { notFound } from 'next/navigation';
import { CommonUiExample } from './common-ui-example';

export default function CommonUiPage() {
  if (process.env.NODE_ENV !== 'development') notFound();

  return <CommonUiExample />;
}
