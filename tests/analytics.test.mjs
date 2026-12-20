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
