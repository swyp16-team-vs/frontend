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
3. `pnpm dev`의 MSW는 개발 모드 전용이다. 기존 auth/member 예시는 `/dev/api-test`, `/dev/member`에서 본다. 공개 사연은 `src/mocks/handlers/poll.ts`가 응답한다. 공유 dev 서버는 프로덕션 빌드로 실행된다.
4. 실 API가 나오면 같은 입력과 오류 상태를 재검증하고 가정·스키마·핸들러·테스트를 함께 맞춘다. 미연동 기능은 데모에서만 노출하거나 진입을 막는다. 기존 공통 호출과 세션 경계는 [API 가이드](frontend-api.md)를 따른다.

## 피드·작성·판결 (F-02·03·06·07·16)

- 피드는 개발·운영 모두 실제 사연만 최신순으로 보여 준다. 불러오지 못하면 오류와 다시 시도를 보인다. 예시 사연과 연습 판결은 13-79에서 지웠다. 예전 주소(`/polls/new?practice=1` 등)는 사연 올리기로 열린다.
- 첫 목록은 서버가 그리고 60초 동안 함께 쓴다. 브라우저가 같은 목록을 다시 읽어 「✓ 판결함」과 지금까지의 비율을 채운다. 이 기기에서 신고한 사연은 뺀다.
- 「판결 가능한 사연만」은 주소의 `?open=1`이다. 서버는 마감 사연만 빼 주므로 판결한 사연과 내 사연은 브라우저에서 뺀다. 그래서 한 쪽이 10개보다 적거나 비어 보일 수 있고, 비면 다음 쪽을 이어 읽는다.
- 목록은 10개씩 읽고, 끝에 한 화면만큼 가까워지면 다음 쪽을 아래에 이어 붙인다. 다음 쪽을 읽지 못하면 보이던 사연을 두고 「다시 시도」를 보인다. 커서는 주소에 남기지 않는다.
- 피드의 개수는 보이는 카드 수와 맞춘다. 이 기기에서 신고해 가린 사연은 늘 빼고, 필터를 켜면 실제로 판결할 수 있는 사연만 센다. 목록이 여러 쪽이면 브라우저가 끝까지 읽어 세고, 세지 못하면 필터에서는 개수를 숨긴다.
- 피드와 내 사연은 [BE #97](https://github.com/swyp16-team-vs/backend/pull/97)의 A:B 10점 비율을 쓴다. 정도형은 평균을 반올림한 값이며 판결 전에는 결과를 숨긴다.
- 로컬 피드는 목이 응답한다. 사연 40개가 10개씩 오고 마감·내 사연이 섞여 있다. 연애·가족은 빈 주제다. 이어 읽기 실패는 첫 목록이 나온 뒤 브라우저 개발자 도구에서 `cursor=` 요청을 막아 본다. 목을 고치면 `pnpm dev`를 다시 켜야 서버 쪽에도 반영된다.
- [사연 올리기](http://localhost:3000/polls/new)는 개발·운영 모두 실제로 등록한다. 로컬에서는 목이 응답한다.
- 하단 「판결」 탭은 개발·운영 모두 `/polls`다. 아직 판결하지 않은 실제 사연으로 이동하고, 없으면 「판결할 사연을 모두 봤어요」를 보인다. 이 안내는 화면을 떠나면 초기화돼, 목록에서 같은 사연을 누르면 판결 화면이 다시 나온다. 로컬에서는 목의 `msw-binary`·`msw-scale`부터 나오고 `msw-more-01`~`36`으로 이어진다. 마감·삭제·숨김 안내는 `/polls/msw-closed?ref=x`, `/polls/msw-deleted`, `/polls/msw-hidden`에서 본다.
- 새 사연은 이 기기에 한 건을 자동 저장한다(`localStorage`의 `poll:draft:v2`). 확인한 이유와 등록 키도 함께 남아 로그인하거나 새로고침해도 이어서 쓴다. 등록 성공, 새로 쓰기, 로그아웃, 탈퇴 때 지운다. 저장할 수 없는 브라우저면 로그인 전에 알린다.
- 비회원은 1단계를 적은 뒤 [다음]에서 로그인한다. [BE 로그인 복귀 계약](https://github.com/swyp16-team-vs/backend/blob/dev/src/main/java/com/swyp/vs/auth/service/KakaoAuthService.java)에 맞춰 `returnTo=/polls/new`를 사용한다. 취소하면 `?error=AUTH_KAKAO_CANCELLED`가 붙는다. 로컬에서 비회원 화면은 `localStorage.setItem('msw:guest', '1')`로 본다.
- 로컬 목에서는 제목에 `AI한도`·`AI실패`·`차단`·`무의미`를 넣어 각 오류를, 여섯 번째 등록에서 하루 한도를 본다. 정도형도 두 사람이 아니라 두 답만 받는다(BE에 답 한 쌍만 있다).
- 터치 회귀는 360px 폭에서 카드 제목을 오른쪽으로 밀어 B, 선택지 글자를 왼쪽으로 밀어 A가 선택되는지 확인한다. 세로 스크롤과 짧은 탭은 선택을 바꾸면 안 된다.
- 로그아웃은 성공 시 이 기기의 사연 초안을 지우고, 지우지 못하면 안내한다.

### AI 이유 생성 (F-03)

- [다음]을 누르면 바로 AI에 이유를 요청한다. 로컬 개발 모드에서는 MSW가 응답한다.
- 내용이 그대로면 「이전」에 다녀오거나 초안을 복원해도 AI를 다시 부르지 않는다. 실패하거나 한도를 넘으면 직접 적어 등록한다. 정도형은 공통 이유 6개다.
- 실제 등록과 생성 성공은 로그인이 필요해 개발 서버에서 따로 확인한다.

## 내 사연·신고·이벤트 (F-08·09·12·14)

- 하단 마이 → 진행 중 / 마감 → 관리하기. 첫 판결 전까지만 고칠 수 있다. 카테고리·기한만 바꾸면 이유를 유지하고, 제목·방식·선택지·설명을 바꾸면 이유를 다시 만든다. 삭제는 확인한 한 건만 지운다.
- 판결 메뉴와 결과에서 사연을 신고한다. 접수되면 이 기기의 상세·판결 탭·피드에서 가린다. 누적 숨김은 서버가 한다. 기타 의견은 결과 미리보기와 전체 목록에서 의견 publicId로 신고한다. 접수에 성공한 의견만 이 기기에서 가리며, 실패하면 선택을 유지한다.
- [화면 이벤트](../src/lib/analytics.ts)는 작성 시작, 사연 등록, 판결, 패스, 공유, 가입, 배지 열기 7종이다. 유효한 서버 그룹을 받은 뒤에는 `experiment_group`을 함께 보낸다. 그룹을 모르면 임의로 배정하지 않는다.
- GA4는 기본 비활성이다. 팀 속성의 웹 스트림에서 향상된 측정(페이지 이동·폼·외부 링크 등)을 끄고 개인정보 안내와 동의 범위를 확인한 뒤, 운영 GitHub Actions 변수 `PROD_NEXT_PUBLIC_GA_ID`에 측정 ID를 넣어 다시 빌드한다. 개발 서버와 추적 거부 브라우저에서는 로드하지 않는다. 운영 피드·마이 푸터에서 이용자가 선택해야 태그를 로드한다. 같은 곳에서 철회할 수 있다.
- 활성화 시 브라우저 네트워크에서 동의 전·철회 후 전송이 없는지, 동의 후에는 고정 주소와 서비스명만 들어가고 사연·ref·식별값이 들어가지 않는지 확인한다. GA4에서 이벤트 범위 맞춤 측정기준 `experiment_group`과 A/B 수신을 확인한다. 중단하려면 변수를 제거하고 재배포한다.

## 공통 화면

- 시트·대화상자를 연 채 뒤로 가면 맨 위 창만 닫힌다. [ModalOverlay](../src/components/ui/modal-overlay.tsx)를 쓰면 따로 할 일이 없고, Esc와 같은 규칙(`onDismiss('escape')`)을 따른다. 방문 기록은 [overlay-history](../src/components/ui/overlay-history.ts)가 맡는다. Next 라우터보다 먼저 등록돼야 해서 `instrumentation-client.ts`에서 부른다. 공유 링크의 결과처럼 사용자가 열지 않은 창은 기록을 쌓지 않는다.
- 페이지를 옮겨도 Next가 이전 화면을 지우지 않고 숨겨 둔다(`cacheComponents`). 화면 상태와 열린 창이 남으므로, 숨겨질 때 닫은 창을 다시 열지 않게 [dialog-session](../src/components/ui/dialog-session.ts)이 구별한다. 다시 열면 보이지 않는 창이 페이지 전체의 클릭을 막는다.
- [BE #110](https://github.com/swyp16-team-vs/backend/pull/110) 기준 첫 판결 카드의 한 줄 힌트는 공개 API의 `X-Experiment-Group`이 A일 때만 표시한다. B 또는 미배정은 숨긴다. 첫 조작 후 `court:hint-seen`으로 닫힘을 유지한다. 첫 방문 조작 안내(13-92)는 두 그룹에 공통이다. 로컬 목에서는 새 브라우저로 /polls/msw-binary(A), /polls/msw-scale(B)를 각각 확인한다.
- 사연 판결 화면(`/polls/{slug}`)에 처음 들어온 기기에는 GNB 「?」의 조작 안내가 자동으로 한 번 열린다(`localStorage`의 `guide:seen`). 다른 창이 열려 있으면 닫힌 뒤에 나온다. 피드·마이에서는 자동으로 열지 않는다.
- 불러오는 동안에는 [Skeleton](../src/components/ui/skeleton.tsx)으로 내용의 자리를 보여 준다. 문구는 화면 낭독기에만 읽힌다.
- 판결할 사연을 받지 못한 채 연결이 끊기면 「연결이 끊겼어요」를 보이고, 다시 연결되면 이어서 불러온다. 이미 받은 카드는 그대로 두고 토스트로 알린다.
- 없는 주소는 404다. 없는 사연(`/polls/{slug}`)은 화면이 먼저 전송돼 상태 코드가 200이고, 안내와 `noindex`만 들어간다.
- 비회원이 첫 판결을 마치고 결과를 떠날 때 로그인을 한 번 안내한다(`localStorage`의 `login:first-vote`). [모바일](qa/first-vote-390.png) · [PC](qa/first-vote-1280.png)에서 확인한 안내다. 이 기기의 비회원 첫 판결 후 30분 안에 로그인 또는 가입을 완료하면 계정당 한 번 연결할 수 있다. 자기 사연, 같은 사연에 이미 투표한 계정은 제외한다. 연속 판결 실적은 소급하지 않는다.
- 사연 등록·삭제와 회원 판결 후 프로필을 갱신한다. 사연 등록은 응답의 적립액을 쓴다. [BE #107](https://github.com/swyp16-team-vs/backend/pull/107)의 적립 알림은 로그인 확인 후, 회원 판결 직후, 마이 진입, 탭 복귀 시 수령한다. 총액 차이를 판결 포인트로 추정하지 않는다. [모바일](qa/points-390.png) · [PC](qa/points-1280.png)는 모의 판결 알림이다.
- 피드·마이 푸터와 가입 동의는 [PM 최종본](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1797682495515249)을 함께 사용한다. 2026년 12월 20일 시행본을 /legal/terms.pdf와 /legal/privacy.pdf에서 새 창으로 연다. 변경 시 공개 승인본과 배포 파일을 대조한다. 가입 동의 버전은 BE와 함께 확인한다. [로고와 공유 썸네일](https://swyp-web-16th.slack.com/archives/C0CH1EZLRV4/p1797693438701889)은 12월 20일 전달본이다.

## 마이 배지 (F-20)

- 팀 배심원 리그 시안 v14와 [BE #102](https://github.com/swyp16-team-vs/backend/pull/102) V17 고정 ID 순서로 배지 26종을 연결한다. 그림은 public/badges.svg에 획득·잠금 순으로 8열로 배치했다. [모바일](qa/badges-390.png) · [PC](qa/badges-1280.png)는 모의 회원 응답이다.
- 목록이 404이면 배지 섹션을 노출하지 않는다. 획득 알림 수령과 전체 보기 확인은 별도다. 잠금 상태에서는 힌트만 보여 준다. 개발·운영 배포 후 비회원 조회 401을 확인했다. 실제 회원의 첫 진입·재방문·전체 보기·중복 수령 방지는 개발 서버에서 확인이 필요하다.
- [BE #103](https://github.com/swyp16-team-vs/backend/pull/103) 배포 완료. 공유 링크로 다른 사람이 판결하면 사연 작성자에게 +2점(사연당 10건까지), 사연 10표 달성 시 작성자에게 +10점(한 번)을 비동기로 지급한다. 로그인한 공유자는 여러 사연을 합쳐 유입 10표를 모으면 공유 메신저 배지를 받는다. 실제 판결에 ref를 전달하고 첫 판결 로그인에 fromFirstVote를 전달한다. 포인트와 획득 배지는 서버 값을 따른다.

## 디자인과 공통 코드

- [디자인 시스템](../DESIGN_SYSTEM.md), [토큰](../tokens/tokens.css), [공통 UI](../src/components/ui), 같은 도메인의 컴포넌트 순으로 찾는다. 필터는 SelectionChip, 실행은 Button, 확인은 ConfirmDialog, 선택·결과는 BottomSheet를 먼저 검토한다. 링크 이동은 링크 의미를 유지한다.
- 화면 하나에 필요한 조합은 `src/components/<도메인>`에 둔다. 두 화면에서 **동작과 접근성까지** 같거나 디자인 시스템이 공통으로 지정했을 때만 UI로 올린다. 스타일만 비슷하면 토큰을 공유한다. 공통 UI가 API·라우터·로그인 상태를 직접 알지 않게 한다.
- 계산은 먼저 도메인의 순수 함수로 둔다. 입력·출력·오류 규칙이 같은 다른 도메인에서도 쓰면 `src/lib`로 추출한다. React 상태나 구독이 필요할 때만 훅으로 만든다. 화면마다 다른 의미를 불리언 옵션으로 계속 늘리지 않는다.
- 공통 변경자는 기존 사용처와 새 화면을 함께 확인한다. 선택·비활성·키보드·오류 복구, 모바일·PC, 테마를 확인하고 재현 가능한 예시는 `/dev/common-ui`에 보강한다. 구현과 명세가 충돌하면 차이와 결정이 필요한 한 가지를 PR에 남긴다.

### 화면 검증 자료

[13-77 판결·결과](qa/13-77) · [13-78 사연 올리기](qa/13-78) · [13-79 피드](qa/13-79) · [13-80 공통 화면](qa/13-80). [피드 시안 01](https://www.figma.com/design/7TmzP3trZSz3aUaSpZUELa/?node-id=165-9924)을 참고했다. 현재 피드 화면은 주제를 하나만 고른다. 지운 체험판의 화면 기록은 [poll-journey](qa/poll-journey)에 있다.
