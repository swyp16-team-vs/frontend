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
