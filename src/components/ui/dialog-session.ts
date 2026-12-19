// showModal로 연 창 하나. 우리가 닫은 것과 브라우저가 닫은 것(안드로이드의 뒤로 가기)을 구별한다.
// close 이벤트는 close()보다 늦게 온다. 그사이 화면이 바뀌면 Next가 이전 화면을 지우지 않고 숨겨 두는데,
// 그때 창을 다시 열면 보이지 않는 창이 페이지 전체의 클릭을 막는다.
type Dialog = Pick<HTMLDialogElement, 'open' | 'showModal' | 'close'>;

export function openDialog(dialog: Dialog) {
  let released = false;
  dialog.showModal();
  return {
    // 우리가 닫지 않았는데 닫혀 있으면 다시 연다.
    reopen() {
      if (released || dialog.open) return false;
      dialog.showModal();
      return true;
    },
    release() {
      released = true;
      dialog.close();
    },
  };
}
