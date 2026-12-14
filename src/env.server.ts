import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z.object({
  BACKEND_INTERNAL_URL: z.url(),
});

// k3s가 컨테이너 실행 시 주입하므로 페이지 모듈을 수집하는 빌드에서는 읽지 않는다.
export function getServerEnv() {
  return serverEnvSchema.parse({
    BACKEND_INTERNAL_URL: process.env.BACKEND_INTERNAL_URL,
  });
}
