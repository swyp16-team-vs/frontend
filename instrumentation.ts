export async function register() {
  // msw/node는 Node.js 전용 — Edge 런타임에서는 실행하지 않음
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NODE_ENV === 'development') {
    const { server } = await import('./src/mocks/server');
    server.listen();
  }
}
