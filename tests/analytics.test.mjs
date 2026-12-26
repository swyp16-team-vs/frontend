import assert from 'node:assert/strict';
import test from 'node:test';
import { track } from '../src/lib/analytics.ts';

test('운영 동의 후에만 고정된 이벤트를 보내고 사연 주소와 내용을 제외한다', () => {
  const calls = [];
  const client = {
    location: {
      origin: 'https://dev.judgevs.com',
      href: 'https://judgevs.com/polls/private?ref=hidden',
    },
    navigator: {},
    gtag: (...args) => calls.push(args),
  };
  globalThis.window = client;
  try {
    track('poll_created');
    client.location.origin = 'https://judgevs.com';
    track('signup_completed');
    client.judgevsAnalyticsConsent = true;
    track('free text');
    track('vote_submitted');
    client.navigator.doNotTrack = '1';
    track('poll_created');
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1], 'vote_submitted');
    assert.doesNotMatch(JSON.stringify(calls), /private|hidden|ref=/);
  } finally {
    delete globalThis.window;
  }
});

test('서버가 배정한 A와 B만 이벤트에 포함하고 동의 철회 후 중지한다', async () => {
  const saved = process.env.NEXT_PUBLIC_GA_ID;
  process.env.NEXT_PUBLIC_GA_ID = 'G-TEST123456';
  const store = new Map();
  const scripts = [];
  globalThis.window = { location: { origin: 'https://judgevs.com' }, navigator: {} };
  globalThis.document = {
    createElement: () => ({}),
    head: { appendChild: (el) => scripts.push(el) },
  };
  globalThis.localStorage = {
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
  try {
    const api = await import('../src/lib/analytics.ts?configured');
    api.syncTag();
    assert.equal(scripts.length, 0);
    api.receiveGroup('invalid');
    assert.equal(api.getGroup(), undefined);
    api.setConsent(true);
    api.syncTag();
    assert.equal(scripts.length, 1);
    assert.equal(window.dataLayer[2][2].send_page_view, false);
    api.receiveGroup('A');
    api.track('vote_submitted');
    api.receiveGroup('B');
    api.receiveGroup(null);
    api.track('poll_passed', { pass_method: 'button', slug: 'private' });
    api.setConsent(false);
    api.track('badge_opened');
    assert.deepEqual(
      window.dataLayer
        .filter((args) => args[0] === 'event')
        .map((args) => args[2].experiment_group),
      ['A', 'B'],
    );
    const passed = window.dataLayer.find((args) => args[1] === 'poll_passed')[2];
    assert.equal(passed.pass_method, 'button');
    assert.equal('slug' in passed, false);
    assert.equal(window['ga-disable-G-TEST123456'], true);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.localStorage;
    if (saved === undefined) delete process.env.NEXT_PUBLIC_GA_ID;
    else process.env.NEXT_PUBLIC_GA_ID = saved;
  }
});
