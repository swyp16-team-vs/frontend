// 창이 열려 있는 동안 방문 기록을 하나만 쌓아, 뒤로 가면 페이지 대신 맨 위 창이 닫히게 한다.
// 주소가 같은 이동이라 Next 라우터에는 알리지 않는다(알리면 진행 중인 화면 이동이 취소된다).
const MARK = 'overlay';

type State = Record<string, unknown> | null;
type Url = string | URL | null | undefined;
type Browser = {
  history: Pick<History, 'state' | 'pushState' | 'replaceState' | 'go'>;
  location: Pick<Location, 'href'>;
  navigator: { userActivation?: { hasBeenActive: boolean } };
  addEventListener: (
    type: 'popstate',
    listener: (event: Pick<Event, 'stopImmediatePropagation'>) => void,
  ) => void;
};

// go()는 나중에 끝난다. 그때까지 popstate가 오지 않으면 포기한다.
const MOVE_MS = 500;

export function createOverlayHistory({ history, location, navigator, addEventListener }: Browser) {
  const push = history.pushState.bind(history);
  const replace = history.replaceState.bind(history);
  const marked = () => !!(history.state as State)?.[MARK];

  const stack: { dismiss: () => void }[] = [];
  // 지금 있는 곳이 창을 위해 쌓은 기록인지, 그 기록이 바로 앞에 남아 있는지.
  let onMark = marked();
  let ahead = false;
  let href = location.href;
  let moving: ReturnType<typeof setTimeout> | undefined;
  let waiting: (() => void)[] = [];
  let scheduled = false;

  function write(kind: 'push' | 'replace', data: State, url: Url) {
    // 되돌리는 중에 쓰면 엉뚱한 기록에 남는다. 도착한 뒤에 쓴다.
    if (moving) {
      waiting.push(() => write(kind, data, url));
      return;
    }
    const same = new URL(url ?? location.href, location.href).href === location.href;
    if (onMark && same && kind === 'replace') {
      replace({ ...data, [MARK]: true }, '', url);
      return;
    }
    const clean = data && { ...data };
    if (clean) delete clean[MARK];
    // 창에서 다른 화면으로 가면 쌓아 둔 기록 자리를 쓴다.
    if (kind === 'push' && !onMark) push(clean, '', url);
    else replace(clean, '', url);
    if (kind === 'push' || !same) ahead = false;
    onMark = false;
    href = location.href;
  }

  function arrive() {
    clearTimeout(moving);
    moving = undefined;
    const writes = waiting;
    waiting = [];
    writes.forEach((run) => run());
    schedule();
  }

  function go(delta: 1 | -1) {
    moving = setTimeout(() => {
      ahead = false;
      if (delta === -1) {
        const rest = { ...(history.state as State) };
        delete rest[MARK];
        replace(rest, '');
        onMark = false;
      }
      arrive();
    }, MOVE_MS);
    history.go(delta);
  }

  function settle() {
    scheduled = false;
    if (moving) return;
    if (stack.length === 0) {
      if (onMark) go(-1);
    } else if (!onMark) {
      // 새로 쌓으면 사용자가 누르지 않은 기록이라 브라우저가 건너뛸 수 있어, 남은 것을 다시 쓴다.
      if (ahead) go(1);
      else {
        push({ ...(history.state as State), [MARK]: true }, '');
        onMark = true;
      }
    }
  }
  // 한 창이 닫히며 다른 창이 열리는 동안에는 움직이지 않는다.
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(settle, 0);
  }

  history.pushState = (data, _unused, url) => write('push', data, url);
  history.replaceState = (data, _unused, url) => write('replace', data, url);

  // window의 이벤트는 등록한 순서대로 불린다. instrumentation-client.ts가 Next보다 먼저 이 파일을 부른다.
  addEventListener('popstate', (event) => {
    const was = onMark;
    const same = location.href === href;
    onMark = marked();
    href = location.href;
    ahead = same && was && !onMark;
    if (same && (moving || was !== onMark)) event.stopImmediatePropagation();
    if (moving) {
      arrive();
      return;
    }
    if (ahead) stack.at(-1)?.dismiss();
    schedule();
  });
  if (onMark) schedule();

  return {
    // 창을 연다. 돌려준 함수로 닫는다.
    open(dismiss: () => void) {
      // 공유 링크의 결과처럼 사용자가 열지 않은 창에서는 뒤로 가기가 그대로 이전 화면으로 간다.
      if (navigator.userActivation?.hasBeenActive === false) return () => {};
      const entry = { dismiss };
      stack.push(entry);
      schedule();
      return () => {
        const index = stack.indexOf(entry);
        if (index < 0) return;
        stack.splice(index, 1);
        schedule();
      };
    },
  };
}

export const overlayHistory =
  typeof window === 'undefined'
    ? null
    : createOverlayHistory({
        history: window.history,
        location: window.location,
        navigator: window.navigator,
        addEventListener: window.addEventListener.bind(window),
      });
