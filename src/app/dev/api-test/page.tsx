import { notFound } from 'next/navigation';
import { ApiTestRunner } from './api-test-runner';

export const instant = false;

export default function ApiTestPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <ApiTestRunner />;
}
