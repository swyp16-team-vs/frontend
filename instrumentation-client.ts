// popstate는 등록한 순서대로 불린다. Next 라우터보다 먼저 등록해야 창을 닫는 뒤로 가기를 가로챌 수 있다.
import './src/components/ui/overlay-history';
// 설치할 수 있다는 브라우저의 알림은 화면이 준비되기 전에 올 수 있다.
import './src/components/pwa/install-store';
