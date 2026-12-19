import test from 'node:test';
import assert from 'node:assert/strict';
import { openDialog } from '../src/components/ui/dialog-session.ts';

// 브라우저처럼 close 이벤트를 나중에 보낸다.
function fakeDialog() {
  const dialog = {
    open: false,
    onclose: () => {},
    showModal: () => (dialog.open = true),
    close() {
      dialog.open = false;
      setTimeout(() => dialog.onclose(), 0);
    },
  };
  return dialog;
}
const tick = () => new Promise((done) => setTimeout(done, 5));

test('화면을 옮기며 닫은 창은 늦게 온 close 이벤트에도 다시 열리지 않는다', async () => {
  const dialog = fakeDialog();
  const session = openDialog(dialog);
  let reopened;
  dialog.onclose = () => (reopened = session.reopen());
  session.release();
  await tick();
  assert.equal(reopened, false);
  assert.equal(dialog.open, false);
});

test('브라우저가 마음대로 닫은 창은 다시 연다', async () => {
  const dialog = fakeDialog();
  const session = openDialog(dialog);
  let reopened;
  dialog.onclose = () => (reopened = session.reopen());
  dialog.close();
  await tick();
  assert.equal(reopened, true);
  assert.equal(dialog.open, true);
});

test('닫았다가 다시 연 창에 앞 창의 close 이벤트가 와도 그대로 둔다', async () => {
  const dialog = fakeDialog();
  let session = openDialog(dialog);
  let reopened;
  dialog.onclose = () => (reopened = session.reopen());
  session.release();
  session = openDialog(dialog);
  await tick();
  assert.equal(reopened, false);
  assert.equal(dialog.open, true);
});
