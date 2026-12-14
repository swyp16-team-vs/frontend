import { redirect } from 'next/navigation';

export const instant = false;

// 백엔드가 OAuth 에러 시 /login?error=... 으로 리다이렉트함
// 에러 코드를 쿼리로 넘겨 피드 페이지의 로그인 모달에서 처리
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  redirect(error ? `/?loginError=${error}` : '/');
}
