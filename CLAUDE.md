@AGENTS.md

## 티켓 워크플로우

뤼이도로 티켓을 관리하고, `/vs:*` 명령으로 작업 흐름을 따른다.

| 명령                      | 설명                                      |
| ------------------------- | ----------------------------------------- |
| `/vs:start {티켓} "요약"` | 티켓 작업 시작, 브랜치 생성, PLAN.md 작성 |
| `/vs:save`                | 스테이징 검사 + 커밋, PLAN.md 진행 체크   |
| `/vs:dev`                 | 검증 + main 대상 PR 생성                  |
| `/vs:done`                | 병합 및 완료 조건 확인                    |
| `/vs:status`              | 현재 작업 진행률                          |
| `/vs:assign {티켓}`       | 이전 작업 이어받기                        |

### 뤼이도 워크스페이스

| 항목              | 값                                           |
| ----------------- | -------------------------------------------- |
| 워크스페이스      | `80W5NUoImv_NGoH0OYHN-` (스위프 웹 16기 3팀) |
| 팀                | `nUPbO8eSB3oA0bPAtpPUp`                      |
| Backend 프로젝트  | `ypw5uvHfEVgRYY6HsTG7B`                      |
| Frontend 프로젝트 | `JziZ_CCD7G4i0DkMIFsnF`                      |

이 저장소에서 티켓을 생성할 때는 **Frontend 프로젝트** 아래에 만든다.

### 구조

- `.claude/docs/{TICKET}/PLAN.md` — 작업 중 계획 (로컬, gitignore)
- 팀 인계는 뤼이도와 PR 본문에 남긴다.
- `.claude/templates/PLAN.md` — PLAN 템플릿
