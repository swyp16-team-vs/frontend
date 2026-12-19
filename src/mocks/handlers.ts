import { aiHandlers } from './handlers/ai';
import type { RequestHandler } from 'msw';
import { authHandlers } from './handlers/auth';
import { memberHandlers } from './handlers/member';
import { moderationHandlers } from './handlers/moderation';
import { pollHandlers } from './handlers/poll';

// 화면별 작업 티켓에서 핸들러를 추가합니다
export const handlers: RequestHandler[] = [
  ...aiHandlers,
  ...authHandlers,
  ...memberHandlers,
  ...moderationHandlers,
  ...pollHandlers,
];
