import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignupForm } from './signupForm';

export const instant = false;

export default async function SignupKakaoPage() {
  const cookieStore = await cookies();
  if (!cookieStore.has('kakao_signup')) redirect('/login');
  return <SignupForm />;
}
