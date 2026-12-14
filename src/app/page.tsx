import { LoginModal } from '@/components/auth/loginModal';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { buildKakaoStartUrl } from '@/api/auth/api';

export const instant = false;

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ loginError?: string }>;
}) {
  const { loginError } = await searchParams;

  return (
    <>
      {/* TODO: 피드 구현 */}
      <main style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
        <p style={{ color: '#888', fontSize: '0.875rem' }}>피드 (TODO)</p>
        <a
          href={buildKakaoStartUrl()}
          style={{
            display: 'inline-block',
            marginTop: '1rem',
            padding: '12px 20px',
            background: '#FEE500',
            borderRadius: '8px',
            fontWeight: 600,
            fontSize: '0.9375rem',
            textDecoration: 'none',
            color: '#000',
          }}
        >
          카카오로 로그인하기
        </a>
      </main>

      {loginError !== undefined && <LoginModal error={loginError || null} />}
      <WelcomeModal />
    </>
  );
}
