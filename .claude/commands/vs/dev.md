# /vs:dev $ARGUMENTS

작업 브랜치에서 검증하고 팀 `main` 대상 PR을 준비한다. 이 명령은 배포하지 않는다.

1. AGENTS.md와 README의 협업 절차를 읽고 티켓, 브랜치, 기존 PR, 변경 범위를 확인한다.
2. `pnpm check`와 `pnpm build`가 통과하면 승인된 작업 브랜치만 push한다.
3. 기존 PR을 갱신하거나 .github/pull_request_template.md로 main 대상 PR을 연다. 인자는 제목 보충 설명이다.
4. 티켓에 PR 링크와 남은 검증을 남긴다. 접근할 수 없으면 PR에 인계한다. dev 승격은 병합 후 별도 배포 요청에서만 진행한다.
