# 몇대몇 디자인 시스템 패키지 (12/3)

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

`pnpm dev`를 실행하고 [공통 UI 예제](http://localhost:3000/dev/common-ui)를 열면 A/B 선택, 판결 이유 칩, 판결 제출 확인, 결과 바텀시트를 볼 수 있다. 제출 오류 재현을 켜면 확인 모달에서 선택을 유지하고 다시 시도할 수 있다. 예제는 개발 서버에서만 열린다.

`SelectionChip`은 `@/components/ui/selection-chip`에서 가져온다. 필터에는 기본 톤을, 판결 이유에는 `tone="side-a"` 또는 `tone="side-b"`를 쓴다. 호출 화면에서 `selected`와 `onClick`을 전달해 단일·복수 선택을 제어한다.
