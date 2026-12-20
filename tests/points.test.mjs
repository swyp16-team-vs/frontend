import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePointText, pointText, pointMessages } from '../src/lib/points.ts';

test('포인트 문구만 포인트와 이유로 나눈다', () => {
  assert.equal(pointText(9, '판결'), '+9 포인트 (판결)');
  assert.deepEqual(parsePointText(pointText(1200, '사연 등록')), {
    amount: '+1,200 포인트',
    reason: '사연 등록',
  });
  assert.equal(parsePointText('링크를 복사했어요'), null);
});

const item = (actionType, points) => ({ actionType, points });
const message = (...items) => ({ totalPoints: items.reduce((sum, i) => sum + i.points, 0), items });
const claim = (...toasts) => pointMessages({ data: { toasts } });

test('행동별 합계와 적립 순서를 지키고 같은 액수도 각각 표시한다', () => {
  const vote = message(item('VOTE_REASON', 2), item('VOTE', 5));
  assert.deepEqual(
    claim(
      message(item('FIRST_ATTENDANCE', 30)),
      vote,
      vote,
      message(item('SHARE_INFLOW', 2)),
      message(item('POLL_VOTES_10', 10)),
    ),
    [
      '+30 포인트 (첫 출석)',
      '+7 포인트 (판결)',
      '+7 포인트 (판결)',
      '+2 포인트 (공유 유입)',
      '+10 포인트 (내 사연 10표)',
    ],
  );
});
test('등록·회수·잘못된 합계는 건너뛰고 유효한 다음 알림은 유지한다', () => {
  assert.deepEqual(claim(), []);
  assert.deepEqual(
    claim(
      message(item('FIRST_POLL', 30)),
      message(item('POLL_REGISTRATION', 20)),
      message(item('POLL_REGISTRATION_REVOKED', -20)),
      { totalPoints: 8, items: [item('VOTE', 5)] },
      message(item('NEW_ACTION', 9)),
    ),
    ['+9 포인트 (활동 보상)'],
  );
});
