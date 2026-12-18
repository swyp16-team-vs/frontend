# 몇대몇 프런트엔드

[서비스 흐름·Slack 결정·Figma·공통화 기준](docs/service.md) · [API 명세와 분담](docs/frontend-api.md) · [작업 규칙](AGENTS.md) · [개발 서버](https://dev.judgevs.com) · [배포 이력](https://github.com/swyp16-team-vs/frontend/actions/workflows/fe-checks.yml)

## 에이전트로 작업하기

이 레포를 작업 폴더로 열고 티켓·화면·원하는 결과를 알려준다. 예를 들어 “공유 링크로 들어온 사용자가 없는 사연에서 피드로 복귀할 수 있는지 모바일과 PC에서 검증해 줘.” 공통 지침은 [AGENTS.md](AGENTS.md)에 있다.

- [vs-develop](.agents/skills/vs-develop/SKILL.md) — 기능 구현과 목 → 실제 API 전환
- [vs-design](.agents/skills/vs-design/SKILL.md) — Figma 비교와 공통 UI 판단
- [vs-qa](.agents/skills/vs-qa/SKILL.md) — 사용자 경로별 회귀와 배포 확인

[Codex](https://developers.openai.com/codex/skills/)와 [Antigravity](https://antigravity.google/docs/skills/)는 `.agents/skills`에서 읽는다. [Claude Code](https://code.claude.com/docs/en/skills)는 `.claude/skills`에서 같은 폴더를 링크한다. 자동 검색이나 심볼릭 링크가 지원되지 않는 환경에서는 위 파일을 직접 읽도록 요청한다.

## 처음 실행하기

Node 22 최신 패치와 package.json에 고정한 pnpm을 사용한다. `.env.local`이 없다면 `.env.example`을 복사하고 로컬 BE 주소를 맞춘다. 실제 인증 정보는 커밋하지 않는다.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

[로컬 홈](http://localhost:3000)에서 시작한다. 개발 모드에서는 MSW가 인증·회원·피드·판결에 응답한다. 개발 서버에서 실제 응답을 확인하려면 `pnpm smoke:dev`를 실행한다.

## 둘이서 한 작업을 이어가는 방법

1. **시작** — 뤼이도 FE 티켓과 열린 PR을 확인한다. `pnpm team:status`는 로그인된 GitHub CLI로 FE·BE 열린 PR, main/dev 차이와 최근 dev 실행을 읽는다. CLI가 없으면 [FE PR](https://github.com/swyp16-team-vs/frontend/pulls), [BE PR](https://github.com/swyp16-team-vs/backend/pulls), 배포 이력을 연다. 최신 main에서 작업 브랜치를 만들고 겹치는 파일이 있으면 Draft PR에 담당·선행 PR을 적는다.
2. **개발** — 한 PR에 독립적으로 확인할 수 있는 동작 하나를 담는다. 예를 들어 공통 칩을 먼저 병합하고 투표 화면과 작성 화면에서 각각 사용한다. 바뀐 동작은 `tests/*.test.mjs`에 정상·경계·실패 중 필요한 예시로 남긴다. 순수 로직은 Node 테스트, 서버 렌더링과 상호작용은 실제 화면에서 확인한다.
3. **검증** — 커밋 시 Husky가 스테이징한 파일과 커밋 메시지를 검사하고 푸시 전에는 테스트만 실행한다. PR 전에는 `pnpm check`(ESLint·Next 타입 생성·TypeScript·테스트)와 `pnpm build`를 실행한다. [CI](.github/workflows/fe-checks.yml)는 main·dev 대상 PR 및 dev 푸시에서 같은 검사를 수행한다.
4. **인계** — [PR 본문](.github/pull_request_template.md)에 검증한 범위와 다음 한 가지를 남긴다. 예시 — “목 응답으로 제출 실패 후 선택 유지 확인. BE 투표 API가 dev에 올라오면 같은 사연으로 중복 제출 확인.” 담당자가 바뀌면 티켓에 PR을 연결하고 같은 PR 본문을 최신화한다. 채팅이나 개인 계획 파일에만 결정을 남기지 않는다.

### 무엇을 언제 갱신하나

- 담당·진행·막힌 일은 티켓과 PR에서 관리한다. 병합·배포 여부는 GitHub에서 확인한다. 레포에 별도 일일 현황표를 두지 않는다.
- 기능 결정·Figma가 바뀌면 [서비스 문서](docs/service.md)의 해당 문장을 근거 링크와 함께 교체한다. API가 바뀌면 [명세표](docs/frontend-api.md)의 해당 행에 확인 시점과 차이를 남기고 스키마·목·테스트를 함께 맞춘다.
- 공통 UI·토큰은 디자인 문서와 예제를, 작업 명령은 이 README와 관련 훅·CI를 같은 PR에서 갱신한다. 변하지 않은 문서는 손대지 않는다. 공개 레포에 채팅 원문, 개인 정보, 초대 링크, 인증값을 올리지 않는다.

### dev 배포

main 병합만으로 배포되지 않는다. 배포 담당 한 명이 승인된 커밋과 현재 dev의 차이를 확인한다. 아래는 origin이 팀 레포일 때의 예시다. dev에만 있는 커밋이 있으면 중단하고 차이를 PR로 조율한다.

```sh
git fetch origin main dev
candidate=$(git rev-parse origin/main)
git log --oneline origin/dev.."$candidate"
git merge-base --is-ancestor origin/dev "$candidate" && git push origin "$candidate":refs/heads/dev
```

[Actions](https://github.com/swyp16-team-vs/frontend/actions/workflows/fe-checks.yml)에서 같은 SHA의 검사와 DEV Deployment 두 작업을 확인한다. `pnpm smoke:dev`로 상태·목록 API·전체/우정/판결 가능 피드를 읽고 변경한 화면도 확인한다. PR에 실행 링크와 실측 결과를 남긴다. 빌드 실패 시 기존 배포를 확인하고, rollout 실패 시 [CD 워크플로](.github/workflows/cd.yml)의 실행 로그에서 자동 복구 결과를 먼저 확인한다. 회귀는 원인 변경을 되돌리는 PR을 검증한 뒤 재배포한다. 강제 푸시는 하지 않는다.

`NEXT_PUBLIC_SITE_URL`은 빌드에 필요하다. `BACKEND_INTERNAL_URL`은 k3s 런타임에 주입하므로 서버 요청 시 검증한다([복구 PR #16](https://github.com/swyp16-team-vs/frontend/pull/16)). 운영과 공유 dev의 공개 조회는 주입한 주소 대신 같은 도메인의 `/api`로 연결한다(dev는 [#17](https://github.com/swyp16-team-vs/frontend/pull/17), 운영은 13-79 후속 수정). 내부 경로 복원 전에는 실제 Pod에서 동일한 응답을 확인한다.

## 디자인 시스템

- `DESIGN_SYSTEM.md` — 규칙 문서 (사람용)
- `AGENTS.md` — AI 코딩 도구용 규칙 요약 (저장소 루트에 두기)
- `tokens/tokens.json` — W3C 디자인 토큰 + Tokens Studio 테마 (Figma 연동)
- `tokens/core.json`, `light.json`, `dark.json` — 세트별 원본 (Style Dictionary용)
- `tokens/tokens.css` — 바로 쓰는 CSS 변수 (라이트·다크·기기 설정)
- `tokens/tailwind.preset.js` — Tailwind 쓰는 경우

Figma: Tokens Studio 플러그인 → Tools → Load from file → `tokens.json` → Themes에서 Light/Dark → Export to Figma(Variables).

## FE 컨테이너 실행

k3s 노드의 CPU 아키텍처에 맞춰 이미지를 빌드한다. 아래 명령은 Linux x86_64 예시다.

```sh
docker build --platform linux/amd64 -t mdd-frontend:local .
docker run --rm -p 127.0.0.1:3000:3000 mdd-frontend:local
```

컨테이너는 비루트 사용자로 포트 3000에서 실행된다. Kubernetes Service는 포트 3000으로 연결하고 startup·readiness probe는 `GET /healthz`의 HTTP 200을 확인한다. 이 경로는 Next.js 프로세스만 확인한다. 배포 이후에는 외부 HTTPS 주소와 BE 경로까지 별도로 점검한다.

## API 연동

[프런트엔드 API 연동 가이드](docs/frontend-api.md)에서 Notion 명세 목록, 공통 호출 규칙, 배심원·작성자 화면의 연동 순서를 확인할 수 있다.

## 공통 UI 예제

`pnpm dev`를 실행하고 [공통 UI 예제](http://localhost:3000/dev/common-ui)를 열면 A/B 선택, 판결 이유 칩, 판결 제출 확인, 결과 바텀시트를 볼 수 있다. 제출 오류 재현을 켜면 확인 모달에서 선택을 유지하고 다시 시도할 수 있다. 예제는 로컬 `pnpm dev`에서 확인한다.

`SelectionChip`은 `@/components/ui/selection-chip`에서 가져온다. 필터에는 기본 톤을, 판결 이유에는 `tone="side-a"` 또는 `tone="side-b"`를 쓴다. 호출 화면에서 `selected`와 `onClick`을 전달해 단일·복수 선택을 제어한다.
