import 'server-only';
import { z } from 'zod';

export const serverEnv = z
  .object({
    BACKEND_INTERNAL_URL: z.url(),
  })
  .parse({
    BACKEND_INTERNAL_URL: process.env.BACKEND_INTERNAL_URL,
  });
