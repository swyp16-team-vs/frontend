// 몇대몇 Tailwind 프리셋 — tokens.css의 CSS 변수를 그대로 가리켜요.
// 사용: tailwind.config.js 에서 presets: [require('./tokens/tailwind.preset.js')]
// [확인 필요] FE가 Tailwind를 쓰지 않으면 이 파일은 무시하고 tokens.css만 쓰면 돼요.
const v = (name) => `var(--${name})`;

module.exports = {
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        a: {
          DEFAULT: v('color-brand-a'),
          sel: v('color-brand-a-sel'),
          text: v('color-a-text'),
          tint: v('color-a-tint'),
          axis: v('color-a-axis'),
        },
        b: {
          DEFAULT: v('color-brand-b'),
          sel: v('color-brand-b-sel'),
          text: v('color-b-text'),
          tint: v('color-b-tint'),
          axis: v('color-b-axis'),
        },
        stage: v('color-bg-stage'),
        arena: v('color-bg-arena'),
        surface: { DEFAULT: v('color-surface'), 2: v('color-surface-2') },
        ink: v('color-ink'),
        text: {
          1: v('color-text-1'),
          2: v('color-text-2'),
          3: v('color-text-3'),
          4: v('color-text-4'),
          disabled: v('color-text-disabled'),
        },
        line: { DEFAULT: v('color-line'), strong: v('color-line-strong') },
        fill: {
          soft: v('color-fill-soft'),
          'soft-2': v('color-fill-soft-2'),
          strong: v('color-fill-strong'),
        },
        selected: { DEFAULT: v('color-selected-bg'), text: v('color-selected-text') },
        now: { bg: v('color-now-bg'), text: v('color-now-text') },
        soon: { bg: v('color-soon-bg'), text: v('color-soon-text') },
        done: v('color-done-bg'),
        danger: v('color-status-danger'),
        scrim: v('color-scrim'),
      },
      fontFamily: {
        sans: v('font-family-body'),
        num: v('font-family-num'),
      },
      fontSize: {
        'num-lg': ['44px', { lineHeight: '48px', letterSpacing: '-0.02em' }],
        'title-lg': ['24px', { lineHeight: '32px', fontWeight: '800', letterSpacing: '-0.025em' }],
        'title-md': ['20px', { lineHeight: '28px', fontWeight: '800', letterSpacing: '-0.025em' }],
        'title-sm': ['18px', { lineHeight: '26px', fontWeight: '800', letterSpacing: '-0.025em' }],
        'title-xs': ['16px', { lineHeight: '24px', fontWeight: '800', letterSpacing: '-0.025em' }],
        'body-reading': [
          '16px',
          { lineHeight: '26px', fontWeight: '450', letterSpacing: '-0.025em' },
        ],
        body: ['16px', { lineHeight: '24px', letterSpacing: '-0.025em' }],
        'card-title': [
          '15px',
          { lineHeight: '22px', fontWeight: '800', letterSpacing: '-0.025em' },
        ],
        label: ['14px', { lineHeight: '20px', fontWeight: '700', letterSpacing: '-0.025em' }],
        'label-sm': ['13px', { lineHeight: '18px', fontWeight: '700', letterSpacing: '-0.025em' }],
        caption: ['12px', { lineHeight: '16px', fontWeight: '600', letterSpacing: '-0.01em' }],
        chip: ['11px', { lineHeight: '14px', fontWeight: '700', letterSpacing: '-0.01em' }],
      },
      borderRadius: {
        xs: v('radius-xs'),
        sm: v('radius-sm'),
        md: v('radius-md'),
        lg: v('radius-lg'),
        xl: v('radius-xl'),
        full: v('radius-full'),
        bar: v('radius-bar'),
      },
      spacing: {
        1: v('space-1'),
        2: v('space-2'),
        3: v('space-3'),
        4: v('space-4'),
        5: v('space-5'),
        6: v('space-6'),
        8: v('space-8'),
        10: v('space-10'),
        12: v('space-12'),
        gutter: v('space-gutter'),
        hit: v('size-hit'),
        nav: v('size-nav'),
      },
      height: {
        'btn-lg': v('size-btn-lg'),
        'btn-md': v('size-btn-md'),
        'btn-sm': v('size-btn-sm'),
      },
      transitionDuration: {
        fast: v('duration-fast'),
        base: v('duration-base'),
        slow: v('duration-slow'),
        sheet: v('duration-sheet'),
      },
      transitionTimingFunction: {
        out: v('easing-out'),
        'in-out': v('easing-in-out'),
        sheet: v('easing-sheet'),
      },
      boxShadow: { xs: v('shadow-xs'), lg: v('shadow-lg') },
      backdropBlur: { glass: v('blur-glass') },
      maxWidth: { content: v('size-content-max') },
    },
  },
};
