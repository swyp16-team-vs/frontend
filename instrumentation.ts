export async function register() {
  // msw/node는 Node.js 전용 — Edge 런타임에서는 실행하지 않음
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NODE_ENV === 'development') {
    const { server } = await import('./src/mocks/server');
    server.listen({
      onUnhandledFrame({ frame, defaults }) {
        // /api/v1/* 경로만 경고 — 외부 요청(telemetry, npm 등)은 무시
        if ('request' in frame) {
          const url = new URL((frame.request as Request).url);
          if (
            (url.hostname === 'localhost' || url.hostname === '127.0.0.1') &&
            url.pathname.startsWith('/api/v1/')
          ) {
            defaults.warn();
          }
        }
      },
    });
  }
}
