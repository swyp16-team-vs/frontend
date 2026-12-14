# 몇대몇 · 화면을 만들기 전에

익명 사연에 사람들이 배심원으로 참여하고 사람과 AI의 판결을 비교하는 서비스다. 아래는 **기획 기준**이다. 구현과 배포 여부는 [PR](https://github.com/swyp16-team-vs/frontend/pulls?q=is%3Apr+sort%3Aupdated-desc), [배포 이력](https://github.com/swyp16-team-vs/frontend/actions/workflows/fe-checks.yml), [API 가이드](frontend-api.md)를 따로 확인한다.

## 사용자 흐름

- **T1 공유 유입** — 링크로 사연을 읽고 로그인 없이 판결한다. 첫 판결 직후의 로그인 진입과 일반 로그인을 구별하고, 복귀 경로와 공유 유입을 유지한다.
- **T2 탐색** — 피드에서 카테고리와 사연을 고른다. 양자택일은 A/B, 정도형은 0~10이다. 사유 선택·기타 의견·패스, 사람의 비율 또는 분포와 AI 판결 비교, 다음 사연까지 이어진다. 기타 의견 답글·공감은 12/4 범위에서 제외됐다.
- **T3 작성** — 비회원도 작성을 시작한다. 로그인 전후 초안을 유지하고 AI 이유를 검토·수정한 뒤 기한(기본 24시간)을 정해 등록한다. 작성자는 AI 판결을 보고 링크를 공유한다.

## 결정과 근거

- **기능** — [12/4 PRD와 범위 변경](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796316880951379), [12/8 기능명세 v1.19 공지](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796706982416599), [UT·출시 준비](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796550517716409). 새 작업은 [팀 Slack](https://app.slack.com/client/T0CDUKUEQLV/C0CH1EZLRV4)에서 후속 결정을 먼저 확인한다.
- **디자인** — [12/8 Figma](https://www.figma.com/file/7TmzP3trZSz3aUaSpZUELa?node-id=0:1), [인수인계](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796688416781959), [명세와 다른 부분](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796712154751629), [토큰 원본 공유](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796302275176219). 작업할 프레임의 직접 링크를 PR에 남긴다. 접근이 안 되면 대조하지 못한 부분을 표시한다.
- **연동** — [공유·첫 투표·로그인 논의](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1795952003892749), [12/10 API·렌더링 논의](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796885824168149), [Notion 명세표](https://app.notion.com/p/42fa92424a8d80cca23ec31a0bfa1d05?v=e02a92424a8d82c09b248840cc49ce05). 메서드·필드·인증은 해당 행과 BE 구현을 대조한다.
- **FE 카카오톡 요약** — [렌더링 시안](https://claude.ai/artifact/Tf61VBQBZexn9KxpDqrJzg#screens)은 화면 구조 참고용이다. 명세 누락 가능성이 있어 동작 확정 근거로 쓰지 않는다. 공통 API·인증·회원을 먼저 통합하고 명세를 정리해 화면별로 연결하기로 했다. [기반 #12](https://github.com/swyp16-team-vs/frontend/pull/12) · [선택 칩 #13](https://github.com/swyp16-team-vs/frontend/pull/13) · [조회 #14](https://github.com/swyp16-team-vs/frontend/pull/14) · [명세 #15](https://github.com/swyp16-team-vs/frontend/pull/15).

## 백엔드를 기다리는 동안

1. 티켓에서 한 흐름을 고르고 [명세 행](frontend-api.md), [BE PR](https://github.com/swyp16-team-vs/backend/pulls), dev 응답을 각각 확인한다. 예를 들어 빈 목록 200은 목록 연결만 증명한다. 상세·투표·집계 성공은 별도로 확인한다.
2. 명세가 있는 부분은 `src/api/<도메인>`의 타입과 Zod 스키마에 맞춰 [MSW](../src/mocks/handlers.ts)에 예시를 등록한다. 성공·빈 값·실패 후 재시도를 재현한다. 확정 전이면 화면 가까운 fixture로 격리하고 PR에 가정과 교체 조건을 남긴다. 실제 요청 실패를 가짜 성공으로 바꾸지 않는다.
3. `pnpm dev`의 MSW는 개발 모드 전용이다. 기존 auth/member 예시는 `/dev/api-test`, `/dev/member`에서 본다. 공개 사연 조회에는 별도 BE 또는 해당 핸들러가 필요하다. 공유 dev 서버는 프로덕션 빌드로 실행된다.
4. 실 API가 나오면 같은 입력과 오류 상태를 재검증하고 가정·스키마·핸들러·테스트를 함께 맞춘다. 미연동 기능은 데모에서만 노출하거나 진입을 막는다. 기존 공통 호출과 세션 경계는 [API 가이드](frontend-api.md)를 따른다.

## 디자인과 공통 코드

- [디자인 시스템](../DESIGN_SYSTEM.md), [토큰](../tokens/tokens.css), [공통 UI](../src/components/ui), 같은 도메인의 컴포넌트 순으로 찾는다. 필터는 SelectionChip, 실행은 Button, 확인은 ConfirmDialog, 선택·결과는 BottomSheet를 먼저 검토한다. 링크 이동은 링크 의미를 유지한다.
- 화면 하나에 필요한 조합은 `src/components/<도메인>`에 둔다. 두 화면에서 **동작과 접근성까지** 같거나 디자인 시스템이 공통으로 지정했을 때만 UI로 올린다. 스타일만 비슷하면 토큰을 공유한다. 공통 UI가 API·라우터·로그인 상태를 직접 알지 않게 한다.
- 계산은 먼저 도메인의 순수 함수로 둔다. 입력·출력·오류 규칙이 같은 다른 도메인에서도 쓰면 `src/lib`로 추출한다. React 상태나 구독이 필요할 때만 훅으로 만든다. 화면마다 다른 의미를 불리언 옵션으로 계속 늘리지 않는다.
- 공통 변경자는 기존 사용처와 새 화면을 함께 확인한다. 선택·비활성·키보드·오류 복구, 모바일·PC, 테마를 확인하고 재현 가능한 예시는 `/dev/common-ui`에 보강한다. 구현과 명세가 충돌하면 차이와 결정이 필요한 한 가지를 PR에 남긴다.
