# AGENTS.md — 몇대몇 작업 규칙

이 저장소에서 UI 코드를 쓰거나 고칠 때 아래 규칙을 지켜 주세요. 자세한 내용은 `DESIGN_SYSTEM.md`, 값은 `tokens/`가 원본이에요.

작업에 맞는 절차만 읽어요. [개발](.agents/skills/vs-develop/SKILL.md) · [디자인 검수](.agents/skills/vs-design/SKILL.md) · [QA](.agents/skills/vs-qa/SKILL.md)

## 협업과 PR

- [README](README.md)에서 실행·인계·배포 절차를, [서비스 문서](docs/service.md)에서 기능 결정·디자인·공통화 기준을 확인해요. 각 도구별로 규칙을 복사하지 않아요.
- 먼저 현재 브랜치·diff·열린 PR을 확인하고 다른 작업자의 변경을 보존해요. 진행 중인 일은 PR 본문에, 바뀐 계약은 담당 문서와 테스트에 같은 PR로 반영해요.
- 공통 UI·도메인 함수·기존 훅을 먼저 찾아요. 미확정 API는 개발용 목으로 격리하고 실서비스 응답과 구별해요. 미검증 상태를 완료로 표시하지 않아요.
- 작업 브랜치를 dev에 직접 합치지 않아요. 병합과 배포는 각각 요청 범위와 대상 커밋을 확인해요.

- 작업을 시작하기 전에 티켓, 담당 화면, 대상 브랜치를 확인해요. 공통 컴포넌트나 토큰처럼 두 작업이 쓰는 파일을 바꿀 때는 담당자에게 영향 범위와 병합 순서를 먼저 공유해요.
- 티켓마다 작업 브랜치를 쓰고 팀 `main`으로 PR을 열어요. PR 본문에 티켓, 변경 범위, 검증 결과, API·환경변수 영향을 적어요.
- 화면을 바꾸면 기준 Figma 프레임과 구현 화면을 같은 폭에서 비교해요. 모바일과 PC 증거, 영향받는 로딩·오류·키보드 동작, 남은 차이를 PR에 기록해요.
- 커밋은 Husky의 lint-staged와 Conventional Commits 검사를 거쳐요. PR 전에는 `pnpm check`와 `pnpm build`를 실행해요.
- 화면·배포·공통 기반처럼 검증 방법이 다른 변경은 PR을 나눠요. 병합 전에 다른 팀원 한 명이 변경 내용과 검증을 확인해요.
- API와 화면을 연결할 때는 [프런트엔드 API 연동 가이드](docs/frontend-api.md)에서 명세 행, 연결할 BE PR과 공통 호출 경로를 먼저 확인해요. PR에는 목 응답으로 확인한 동작과 실제 dev API로 확인한 동작을 적어요.

## 반드시

- 색·반경·여백·크기·글자 크기는 `tokens/tokens.css`의 CSS 변수(또는 `tailwind.preset.js`)만 써요. hex·px를 직접 쓰지 않아요.
- 회색은 `--color-text-1~4`, `--color-line*`, `--color-fill-*`만 써요. 새 회색을 만들지 않아요.
- A편은 왼쪽·`--color-brand-a`(코랄), B편은 오른쪽·`--color-brand-b`(코발트)예요. 비율은 늘 A:B 순서예요.
- 고르는 요소(칩·필터)는 `--radius-full`, 실행 버튼은 `--radius-md`(8px), 카드·시트·모달은 `--radius-xl`(16px)이에요. 상단 GNB·하단 탭만 `--radius-bar`(24px)예요.
- 선택 표시: 안 고름은 `--color-fill-soft`, 고름은 `--color-selected-bg` + `--color-selected-text`예요. 편 색 이유 칩을 고르면 `--color-brand-a-sel`/`b-sel` 바탕에 흰 글자예요. 라디오 동그라미는 쓰지 않아요.
- 누를 수 있는 요소의 터치 영역은 44px 이상이에요(`--size-hit`).
- 아이콘만 있는 버튼에는 `aria-label`을 달아요. 선택 상태는 `aria-pressed`/`aria-checked`로 표시해요.
- `prefers-reduced-motion: reduce`에서는 이동 애니메이션을 꺼요.
- 라이트·다크는 `[data-theme]` 속성으로 바꾸고, 설정이 없으면 기기 설정을 따라요.

## 모달·시트

- 고르는 메뉴(⋯, 신고 이유, 필터)는 아래 시트로 만들어요. ✕ 없이 하단 「닫기」나 버튼으로 닫아요.
- 확인·알림·동의는 가운데 대화상자로 만들어요. ✕ 없이 「취소(왼쪽, 회색) | 하는 일(오른쪽, 검정)」이에요.
- 삭제·탈퇴·신고 버튼만 `--color-status-danger`(빨강)예요.
- 긴 시트(결과, 내 사연 관리, 배지)는 오른쪽 위 ✕ + 위쪽 손잡이예요.
- 들어가는 화면은 왼쪽 위 ←, 덮는 화면은 오른쪽 위 ✕예요. 머리 제목은 `title-sm`(18px)이에요.

## 하지 말 것

- 결과를 「유죄·틀림·정답」처럼 판정하는 문구. 「같은 생각 / 다른 생각」으로 써요.
- 「정도 0~10」, 「기한 종료」, 「NOW」 같은 옛 문구. 「정도형」, 「마감」, 「진행 중」으로 써요.
- 피드에 판결 방식 필터나 정렬(마감순·인기순)을 추가하는 것. 피드는 최신순 고정이에요.
- 공유할 때 클립보드를 몰래 덮어쓰는 것. 공유 버튼은 링크를 복사하고 「링크를 복사했어요」를 꼭 띄워요. 기기 공유창은 띄우지 않아요.
- 마감 사연의 연습 판결을 실제 결과·포인트·기록에 넣는 것.

## 문구 형식

- 남은 시간: 칩은 「41분」「D-5」, 문장은 「마감까지 41분」.
- 포인트: 「+12 포인트 (이유)」로 토스트를 띄우면 동전 아이콘이 자동으로 붙어요.
- 존댓말 해요체, 짧게 써요.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
