import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z.object({
  BACKEND_INTERNAL_URL: z.url(),
});

// k3s가 컨테이너 실행 시 주입하므로 페이지 모듈을 수집하는 빌드에서는 읽지 않는다.
export function getServerEnv() {
  // 공유 dev의 공개 조회는 브라우저와 동일한 /api ingress를 사용한다.
  // 요청 Host나 사용자 입력으로 서버의 목적지를 정하지 않는다.
  if (process.env.NEXT_PUBLIC_SITE_URL === 'https://dev.judgevs.com') {
    return { BACKEND_INTERNAL_URL: 'https://dev.judgevs.com' };
  }
  return serverEnvSchema.parse({
    BACKEND_INTERNAL_URL: process.env.BACKEND_INTERNAL_URL,
  });
}
