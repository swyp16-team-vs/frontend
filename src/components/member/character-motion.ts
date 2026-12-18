// 디자인 시안의 캐릭터 움직임. 보이는 캐릭터만 0.7~2.2초마다 하나씩 무작위로 움직인다.
// 부위는 character.tsx의 data-part로 찾는다.
const random = (min: number, max: number) => min + Math.random() * (max - min);
const side = () => (Math.random() < 0.5 ? -1 : 1);

const P = 'perspective(260px) ';
const SPRING = 'cubic-bezier(.3,.7,.3,1)';

type Frame = [transform: string, offset?: number];

function animate(
  elements: Iterable<Element>,
  frames: Frame[],
  duration: number,
  easing = 'ease-in-out',
) {
  const keyframes = frames.map(([transform, offset]) =>
    offset === undefined ? { transform } : { transform, offset },
  );
  for (const element of elements) element.animate(keyframes, { duration, easing });
}

const parts = (svg: SVGSVGElement, name: string) => svg.querySelectorAll(`[data-part="${name}"]`);

// 지금 보이는 표정 안의 부위만 움직인다.
function faceParts(svg: SVGSVGElement, name: string) {
  return svg.querySelectorAll(`g[data-face="${svg.dataset.face ?? '0'}"] [data-part="${name}"]`);
}

const faceTimers = new WeakMap<SVGSVGElement, ReturnType<typeof setTimeout>>();

export function showFace(svg: SVGSVGElement, face: number) {
  clearTimeout(faceTimers.get(svg));
  svg.dataset.face = String(face);
}

function blinkOnce(svg: SVGSVGElement, duration: number) {
  animate(
    faceParts(svg, 'eyes'),
    [['scaleY(1)'], ['scaleY(.08)', 0.45], ['scaleY(1)']],
    duration,
    'linear',
  );
}

const actions = {
  blink(svg) {
    blinkOnce(svg, random(130, 170));
    if (Math.random() < 0.22) setTimeout(() => blinkOnce(svg, 140), 220);
  },
  look(svg) {
    const x = random(-1, 1);
    const y = random(-0.6, 0.4);
    const hold = random(600, 1400);
    const duration = hold + 650;
    const start = 240 / duration;
    const end = (240 + hold) / duration;
    const rest = 'translate(0,0)';
    const pupil = `translate(${2 * x}px,${1.4 * y}px)`;
    const face = `translate(${2.4 * x}px,${1.1 * y}px)`;
    animate(
      faceParts(svg, 'pupil'),
      [[rest], [pupil, start * 0.5], [pupil, end], [rest]],
      duration,
      SPRING,
    );
    animate(
      parts(svg, 'face'),
      [[rest], [face, start], [face, end], [rest]],
      duration,
      'cubic-bezier(.3,.7,.3,1.1)',
    );
    animate(
      [svg],
      [
        [P + 'rotateY(0) rotateX(0)'],
        [P + `rotateY(${20 * x}deg) rotateX(${-10 * y}deg)`, start * 1.2],
        [P + `rotateY(${17 * x}deg) rotateX(${-8 * y}deg)`, end],
        [P + `rotateY(${-2 * x}deg)`, end + (1 - end) * 0.6],
        [P + 'rotateY(0) rotateX(0)'],
      ],
      duration + 120,
      SPRING,
    );
  },
  peek(svg) {
    const sweep = (move: (value: number) => string): Frame[] => [
      [move(0)],
      [move(-1), 0.25],
      [move(-1), 0.42],
      [move(1), 0.62],
      [move(1), 0.8],
      [move(0)],
    ];
    animate(
      [svg],
      sweep((v) => P + `rotateY(${20 * v}deg)`),
      1500,
    );
    animate(
      faceParts(svg, 'pupil'),
      sweep((v) => `translateX(${2 * v}px)`),
      1500,
    );
  },
  roll(svg) {
    const s = side();
    const path = [
      [0, 0],
      [0, -2],
      [2 * s, -1.2],
      [2 * s, 1],
      [0, 1.6],
      [-1.6 * s, 0.4],
      [0, 0],
    ];
    animate(
      faceParts(svg, 'pupil'),
      path.map(([x, y]) => [`translate(${x}px,${y}px)`]),
      random(900, 1200),
    );
  },
  talk(svg) {
    const count = 2 + Math.floor(random(0, 2));
    const frames: Frame[] = [['scale(1,1)']];
    for (let i = 0; i < count; i++) {
      frames.push([`scale(${random(0.82, 0.95)},${random(1.25, 1.5)})`]);
      frames.push([`scale(${random(1, 1.08)},${random(0.7, 0.85)})`]);
    }
    frames.push(['scale(1,1)']);
    animate(faceParts(svg, 'mouth'), frames, count * 240);
  },
  grin(svg) {
    animate(
      faceParts(svg, 'mouth'),
      [['scale(1,1)'], ['scale(1.22,1.12)', 0.25], ['scale(1.18,1.08)', 0.75], ['scale(1,1)']],
      random(900, 1300),
      'cubic-bezier(.3,.7,.3,1.2)',
    );
  },
  hop(svg) {
    hop(svg);
  },
  bounce(svg) {
    hop(svg);
    setTimeout(() => hop(svg), 330);
  },
  nod(svg) {
    animate(
      [svg],
      [
        [P + 'rotateX(0)'],
        [P + 'rotateX(18deg)', 0.3],
        [P + 'rotateX(-6deg)', 0.6],
        [P + 'rotateX(12deg)', 0.8],
        [P + 'rotateX(0)'],
      ],
      700,
    );
  },
  tilt(svg) {
    const d = side();
    animate(
      [svg],
      [
        [P + 'rotate(0)'],
        [P + `rotate(${6 * d}deg) skewX(${-4 * d}deg) rotateY(${14 * d}deg)`, 0.3],
        [P + `rotate(${5 * d}deg) skewX(${-3 * d}deg) rotateY(${12 * d}deg)`, 0.72],
        [P + `rotate(${-1.4 * d}deg)`, 0.87],
        [P + 'rotate(0)'],
      ],
      random(1000, 1400),
      SPRING,
    );
  },
  stretch(svg) {
    animate(
      parts(svg, 'body'),
      [
        ['scale(1,1)'],
        ['scale(.93,1.09)', 0.35],
        ['scale(.95,1.07)', 0.6],
        ['scale(1.05,.95)', 0.8],
        ['scale(1,1)'],
      ],
      random(1100, 1400),
    );
  },
  shuffle(svg) {
    const d = side();
    const x = random(4, 7) * d;
    animate(
      [svg],
      [
        [P + 'translate(0,0) rotateY(0)'],
        [P + `translate(${x * 0.5}px,-3px) rotateY(${18 * d}deg) rotate(${3 * d}deg)`, 0.18],
        [P + `translate(${x}px,0) rotateY(${14 * d}deg)`, 0.32],
        [P + `translate(${x}px,0) rotateY(${10 * d}deg)`, 0.5],
        [P + `translate(${x * 0.5}px,-3px) rotateY(${-14 * d}deg) rotate(${-3 * d}deg)`, 0.68],
        [P + 'translate(0,0) rotateY(-6deg)', 0.84],
        [P + 'translate(0,0) rotateY(0)'],
      ],
      random(1100, 1400),
    );
  },
  swap(svg) {
    swapFace(svg, random(1300, 2800));
  },
} satisfies Record<string, (svg: SVGSVGElement) => void>;

export type Motion = keyof typeof actions;

// 값이 클수록 자주 나온다.
const WEIGHTS: Record<Motion, number> = {
  blink: 16,
  look: 12,
  peek: 8,
  roll: 6,
  talk: 10,
  grin: 9,
  hop: 7,
  bounce: 4,
  nod: 6,
  tilt: 8,
  stretch: 4,
  swap: 22,
  shuffle: 8,
};
export const MOTIONS = Object.keys(WEIGHTS) as Motion[];

function hop(svg: SVGSVGElement, big = false) {
  const duration = big ? 480 : 400;
  animate(
    parts(svg, 'body'),
    [
      ['translateY(0) scale(1,1)'],
      ['translateY(0) scale(1.12,.88)', 0.16],
      [`translateY(${big ? -11 : -5}px) scale(.92,1.1)`, 0.42],
      ['translateY(0) scale(1.08,.92)', 0.66],
      ['translateY(0) scale(.98,1.02)', 0.84],
      ['translateY(0) scale(1,1)'],
    ],
    duration,
    'ease-out',
  );
  animate(
    parts(svg, 'shadow'),
    [
      ['scale(1)'],
      ['scale(1.1)', 0.16],
      [`scale(${big ? 0.66 : 0.84})`, 0.42],
      ['scale(1.06)', 0.66],
      ['scale(1)'],
    ],
    duration,
    'ease-out',
  );
}

// 다른 표정을 잠깐 보여 주고 기본 표정으로 돌아온다.
function swapFace(svg: SVGSVGElement, duration: number) {
  const current = Number(svg.dataset.face ?? 0);
  const others = Array.from(svg.querySelectorAll('[data-face]'), (_, i) => i).filter(
    (i) => i && i !== current,
  );
  showFace(svg, others[Math.floor(Math.random() * others.length)]);
  hop(svg);
  blinkOnce(svg, 150);
  faceTimers.set(
    svg,
    setTimeout(() => showFace(svg, 0), duration),
  );
}

export function playMotion(svg: SVGSVGElement, motion: Motion) {
  actions[motion](svg);
}

function pickMotion() {
  let left = Math.random() * MOTIONS.reduce((sum, name) => sum + WEIGHTS[name], 0);
  return MOTIONS.find((name) => (left -= WEIGHTS[name]) < 0) ?? 'blink';
}

export function startMotion(svg: SVGSVGElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let timer: ReturnType<typeof setTimeout>;

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
    },
    { threshold: 0.3 },
  );
  observer.observe(svg);

  function loop() {
    if (visible && !document.hidden && !reduced.matches) playMotion(svg, pickMotion());
    timer = setTimeout(loop, random(700, 2200));
  }
  timer = setTimeout(loop, random(200, 1800));

  // 왕관이나 라디오 버튼이 캐릭터를 덮고 있어 감싼 요소에서 누름을 받는다.
  const target = svg.parentElement;
  function press() {
    if (reduced.matches) return;
    hop(svg, true);
    actions.grin(svg);
    swapFace(svg, 1500);
  }
  target?.addEventListener('pointerdown', press, { passive: true });

  return () => {
    clearTimeout(timer);
    observer.disconnect();
    target?.removeEventListener('pointerdown', press);
    showFace(svg, 0);
  };
}
