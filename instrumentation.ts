export async function register() {
  if (process.env.NODE_ENV === 'development') {
    const { server } = await import('./src/mocks/server');
    server.listen();
  }
}
