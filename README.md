# 몇대몇 디자인 시스템 패키지 (12/3)

- `DESIGN_SYSTEM.md` — 규칙 문서 (사람용)
- `AGENTS.md` — AI 코딩 도구용 규칙 요약 (저장소 루트에 두기)
- `tokens/tokens.json` — W3C 디자인 토큰 + Tokens Studio 테마 (Figma 연동)
- `tokens/core.json`, `light.json`, `dark.json` — 세트별 원본 (Style Dictionary용)
- `tokens/tokens.css` — 바로 쓰는 CSS 변수 (라이트·다크·기기 설정)
- `tokens/tailwind.preset.js` — Tailwind 쓰는 경우

Figma: Tokens Studio 플러그인 → Tools → Load from file → `tokens.json` → Themes에서 Light/Dark → Export to Figma(Variables).
