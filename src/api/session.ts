// 로그인 상태는 BE가 refresh 응답 본문으로 주는 access token으로만 확인할 수 있다.
// 토큰은 탭 메모리에만 두고 저장소에 남기지 않는다.
type Failure = { status: number; body: unknown };

type SessionOptions = {
  send: (path: string, init: RequestInit) => Promise<Response>;
  // 탭끼리 refresh가 겹치면 BE가 재사용으로 보고 회원의 모든 세션을 끊는다. 한 번에 하나만 보낸다.
  lock: <T>(run: () => Promise<T>) => Promise<T>;
  fail: (failure: Failure) => Error;
};

// 서버가 발급한 sub는 탭 내 계정 변경 감지에만 쓴다. 권한 판정은 서버에서 한다.
function subject(token: string): string | undefined {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { sub } = JSON.parse(atob(payload));
    return typeof sub === 'string' ? sub : undefined;
  } catch {
    return undefined;
  }
}

export function createSession({ send, lock, fail }: SessionOptions) {
  // undefined는 아직 확인 전, null은 비회원이다.
  let token: string | null | undefined;
  let member: string | undefined;
  let refreshing: Promise<string | null> | null = null;

  async function failure(response: Response) {
    return fail({ status: response.status, body: await response.json().catch(() => ({})) });
  }

  async function rotate(): Promise<string | null> {
    const response = await send('/auth/refresh', { method: 'POST', keepalive: true });
    // 401은 로그인하지 않은 상태, 403은 세션을 쓸 수 없는 주소(로컬 등)다.
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok) throw await failure(response);
    const body = (await response.json()) as { data?: { accessToken?: unknown } };
    const next = body.data?.accessToken;
    if (typeof next !== 'string' || !next) throw fail({ status: 502, body: {} });
    const current = subject(next);
    if (member && member !== current) {
      // 다른 탭에서 계정을 바꿨다면 이 화면의 요청을 새 계정으로 재전송하지 않는다.
      throw fail({ status: 401, body: { code: 'ACCOUNT_CHANGED' } });
    }
    member = current;
    return next;
  }

  function refresh() {
    refreshing ??= lock(rotate)
      .then((next) => (token = next))
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  function call(path: string, init: RequestInit | undefined, bearer?: string | null) {
    const headers = new Headers(init?.headers);
    if (bearer) headers.set('Authorization', 'Bearer ' + bearer);
    return send(path, { ...init, headers });
  }

  async function request(path: string, init?: RequestInit): Promise<Response> {
    // 로그인·로그아웃 요청은 쿠키로 처리한다. 진행 중인 갱신이 끝난 뒤 보낸다.
    if (path.startsWith('/auth/')) {
      await refreshing?.catch(() => null);
      const response = await call(path, init, token);
      if (!response.ok) throw await failure(response);
      return response;
    }

    const checkedNow = token === undefined;
    const used = checkedNow ? await refresh() : token;
    let response = await call(path, init, used);
    if (response.status === 401 && !(checkedNow && used === null)) {
      // 기다리는 동안 다른 요청이 갱신했으면 그 토큰을 쓴다.
      const next = token && token !== used ? token : await refresh();
      if (next) response = await call(path, init, next);
    }
    if (!response.ok) throw await failure(response);
    return response;
  }

  return { request };
}
