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

## 개발용 피드·작성·공유·판결 (F-02·03·06·07·16)

- 로컬 `pnpm dev` 또는 개발 사이트 주소로 빌드한 환경에서 [사연 작성](http://localhost:3000/polls/new)과 [판결 연습](http://localhost:3000/polls/new?practice=1)을 연다. 운영 빌드에는 연습 진입을 노출하지 않는다.
- 하단 「판결」 탭은 개발·운영 모두 `/polls`다. 아직 판결하지 않은 실제 사연으로 이동하고, 없으면 「판결할 사연을 모두 봤어요」를 보인다. 로컬에서는 목의 `msw-binary`·`msw-scale`이 나온다. 마감·삭제·숨김 안내는 `/polls/msw-closed?ref=x`, `/polls/msw-deleted`, `/polls/msw-hidden`에서 본다. 연습 판결은 예시 피드의 카드와 위 주소로만 들어간다.
- 피드는 공개 API 응답을 우선한다. 개발 환경의 첫 페이지가 비어 있으면 여섯 주제의 예시 24개 중 해당 주제를 보여 준다. API 실패 시에는 오류와 재시도를 유지한다. 예시 카드는 고정 ID로 열고 실제 사연은 기존 상세 화면으로 이동한다.
- 작성 중 같은 탭에 초안 한 건을 보관한다. 다시 열거나 로그인 취소로 돌아오면 복원된다. 새로 쓰기 또는 로그아웃으로 지운다. 저장소를 쓸 수 없으면 이동 전에 경고하고 카카오 이동을 숨긴다.
- 카카오 로그인은 공유 dev 빌드에서만 작성 화면에 표시한다. [BE 로그인 복귀 계약](https://github.com/swyp16-team-vs/backend/blob/dev/src/main/java/com/swyp/vs/auth/service/KakaoAuthService.java)에 맞춰 `returnTo=/polls/new`를 사용한다. 취소 시 `?error=AUTH_KAKAO_CANCELLED`가 붙는다. 초안 복원이 로그인 성공을 의미하지 않는다.
- [기능명세](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1796316880951379)의 입력 기준으로 제목·카테고리·선택지를 채우고 다음 → 이유 확인하기 → 이유 수정 → 배심원 화면 보기를 선택한다. 본인 투표가 허용되는 실제 사연이 아니라 역할을 전환해 보는 미리보기다.
- 사연 메뉴에서 다음 제출 오류를 켜고 판결 → 제출 → 다시 시도를 확인한다. 다음 사연으로 이동하면 정도형도 확인할 수 있다. 결과는 고정된 예시 20명에 선택 한 건을 합산한다. 좌우로 밀거나 버튼·슬라이더로 선택한 뒤 확인해야 제출된다. 예시와 공유 사연은 같은 탭에서 다시 열면 결과를 볼 수 있다. 배심원 미리보기에는 기록을 남기지 않는다.
- 터치 회귀는 360px 폭에서 카드 제목을 오른쪽으로 밀어 B, 선택지 글자를 왼쪽으로 밀어 A가 선택되는지 확인한다. 세로 스크롤과 짧은 탭은 선택을 바꾸면 안 된다. 공유 시트에서 취소할 때 클립보드가 유지되는지도 확인한다.
- 작성 화면에서 이유 확인 → 사연 올리기 → 친구에게 판결 부탁하기 → 공유하기를 누른다. 이 탭에 여러 건을 보관한다. 실제 로그아웃 훅은 성공 시 이 탭의 초안·사연·판결·가림 기록을 정리하고 실패 시 탭 닫기를 안내한다. API 테스트의 모의 로그아웃은 이 데이터를 지우지 않는다. 기기 공유를 우선하고 지원하지 않으면 링크를 복사한다. 실패하면 직접 복사할 수 있다.
- 공유 링크는 다른 브라우저에서도 열리도록 사연과 이유를 URL 조각(`#v1.`)에 담는다. 암호화되지 않아 방문 기록과 받은 사람에게 남는다. 테스트 문구만 사용한다. 링크를 회수할 수 없고 긴 링크는 메신저에서 잘릴 수 있다. 판결과 기타 의견은 링크에 넣지 않는다. AI·마감 시간·집계는 예시이며 사용자의 판결을 다른 사람과 합산하지 않는다.
- [API 표](frontend-api.md)의 사연 등록·텍스트 검사·투표·패스·결과가 확정되면 예시를 교체한다. 실제 등록 성공 후 초안 삭제, 공유 링크 발급, 작성자·마감·중복 판결 제한과 서버 집계는 실제 연동 단계에서 확인한다.

### AI 이유 생성 (F-03)

- 이유 확인하기 → AI로 이유 만들기 → 생성하기를 선택해야 분석 요청을 보낸다. 공유 dev 빌드에서는 실제 서버로 제목·선택지·설명을 보낸다. 개인정보를 빼고 테스트 문구만 쓴다. 로컬 개발 모드에서는 MSW가 응답한다.
- 예시 이유로 계속할 수도 있다. 생성 후 남은 횟수를 보여 주고 실패하면 편집한 이유를 유지한다. 정도형은 5:5를 포함해 공통 이유를 고른다. [양자택일](qa/poll-journey/390reasons.png) · [정도형](qa/poll-journey/1280reasons.png)은 테스트 응답으로 확인한 화면이다.
- 생성한 이유는 초안과 공유 링크에 포함된다. AI 판결, 등록, 투표 집계는 계속 예시다. 로그인 왕복 및 실제 생성 성공은 별도 확인이 필요하다.

## 내 사연·신고·이벤트 (F-08·09·12·14)

[12월 15일 회의](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1797335626346049) 기준으로 dev에서 화면을 검증하고, 실제 쓰기는 [API 표](frontend-api.md)와 BE 구현이 일치하면 연결한다.

- 하단 마이 → 진행 중 / 마감 → 관리하기. 공개 피드에 실데이터가 있어도 접근할 수 있다. 첫 판결 전까지 카테고리·기한만 고치면 이유를 유지하고 제목·방식·선택지·설명 변경 시 예시 이유를 다시 검토한다. 새 글의 초안과 수정 내용은 분리한다. 다건 목록은 별도 v2 키에 저장한다. 이전 버전의 한 건은 기존 키에서 별도로 읽고 수정·삭제한다. 읽지 못하면 원본을 보존하고 새 목록과 별도로 안내한다. 기존 단건 데이터는 등록 시각이 없어 마감일을 추정하지 않는다.
- 삭제는 확인한 한 건만 지운다. 이미 보낸 체험 링크는 수정·삭제해도 그대로다. 실제 연동 시 서버에서 작성자, 투표 수, 마감, 삭제·비공개 상태를 다시 확인한다. 체험판은 다른 탭의 투표나 신고를 집계하지 않는다.
- 판결 메뉴와 결과에서 사연 신고, 결과의 예시 의견에서 의견 신고를 선택한다. 사유를 고른 뒤 가리면 이 탭에서만 해당 대상이 사라진다. 저장 실패 시 선택을 유지한다. 실제 접수, 중복 판정, 누적 숨김, 권리침해 처리 및 글쓴이의 ‘신고로 비공개된 사연’ 표시는 서버 계약이 필요하다.
- [화면 이벤트](../src/components/poll/journey/events.ts)는 개발 화면의 `poll:demo` 브라우저 이벤트다. 이벤트명·조작 방식·체험 여부만 사용한다. GA 측정 ID와 수집 동의, 이벤트 이름을 확인할 때까지 외부로 보내지 않는다. 공유 주소에 사연이 있으므로 자동 페이지 조회와 URL 수집을 켜지 않는다. 데모 수치를 실제 판결·등록 지표에서 제외한다.
- [내 사연](qa/poll-journey/390mine.png) · [관리](qa/poll-journey/390manage.png) · [신고](qa/poll-journey/390report.png) · [PC 다크 모드](qa/poll-journey/1280manage.png)

## 디자인과 공통 코드

- [디자인 시스템](../DESIGN_SYSTEM.md), [토큰](../tokens/tokens.css), [공통 UI](../src/components/ui), 같은 도메인의 컴포넌트 순으로 찾는다. 필터는 SelectionChip, 실행은 Button, 확인은 ConfirmDialog, 선택·결과는 BottomSheet를 먼저 검토한다. 링크 이동은 링크 의미를 유지한다.
- 화면 하나에 필요한 조합은 `src/components/<도메인>`에 둔다. 두 화면에서 **동작과 접근성까지** 같거나 디자인 시스템이 공통으로 지정했을 때만 UI로 올린다. 스타일만 비슷하면 토큰을 공유한다. 공통 UI가 API·라우터·로그인 상태를 직접 알지 않게 한다.
- 계산은 먼저 도메인의 순수 함수로 둔다. 입력·출력·오류 규칙이 같은 다른 도메인에서도 쓰면 `src/lib`로 추출한다. React 상태나 구독이 필요할 때만 훅으로 만든다. 화면마다 다른 의미를 불리언 옵션으로 계속 늘리지 않는다.
- 공통 변경자는 기존 사용처와 새 화면을 함께 확인한다. 선택·비활성·키보드·오류 복구, 모바일·PC, 테마를 확인하고 재현 가능한 예시는 `/dev/common-ui`에 보강한다. 구현과 명세가 충돌하면 차이와 결정이 필요한 한 가지를 PR에 남긴다.

### 작성·판결 화면 검증 자료

[모바일 피드](qa/poll-journey/390home.png) · [PC 다크 피드](qa/poll-journey/1280home.png) · [공유](qa/poll-journey/390share.png) · [모바일 작성](qa/poll-journey/390write.png) · [양자택일](qa/poll-journey/390vote.png) · [결과](qa/poll-journey/390result.png) · [PC 정도형 분포](qa/poll-journey/1280scale.png). [피드 시안 01](https://www.figma.com/design/7TmzP3trZSz3aUaSpZUELa/?node-id=165-9924)과 페이지 모음의 02 판결 기본 화면을 참고했다. [모바일 필터](qa/poll-journey/390filter.png) · [PC 필터](qa/poll-journey/1280filter.png) · [PC 판결](qa/poll-journey/1280vote.png). 피드의 사연 올리기 버튼으로 작성에 들어가며 마이 탭은 내 사연 관리로 연결한다. 현재 목록 API는 단일 주제만 받는다. 판결 가능한 사연만 보기는 참여 여부를 확인할 수 있는 예시에서만 제공한다. 실제 사연의 참여 수와 비율은 API 제공 전까지 표시하지 않는다. 로그인 후 복귀와 나머지 화면의 원본 대조는 별도 확인이 필요하다.
