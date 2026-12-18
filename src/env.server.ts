import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z.object({
  BACKEND_INTERNAL_URL: z.url(),
});

// 배포된 서버의 공개 조회는 브라우저와 같은 /api ingress를 사용한다.
// 주입된 클러스터 주소로는 운영·개발 모두 조회에 실패했다.
// 요청 Host나 사용자 입력으로 서버의 목적지를 정하지 않도록 아는 주소만 적는다.
const PUBLIC_ORIGINS = ['https://judgevs.com', 'https://dev.judgevs.com'];

// 그 밖에는 실행할 때 주입한 값을 쓴다. 페이지 모듈을 수집하는 빌드에서는 읽지 않는다.
export function getServerEnv() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site && PUBLIC_ORIGINS.includes(site)) return { BACKEND_INTERNAL_URL: site };
  return serverEnvSchema.parse({
    BACKEND_INTERNAL_URL: process.env.BACKEND_INTERNAL_URL,
  });
}
