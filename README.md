# SKYLINE — Airline Tycoon

1992년 서울을 허브로 시작하는 브라우저 기반 항공사 경영 시뮬레이션입니다.

## Cloudflare Pages

- Production branch: `main`
- Framework preset: `None`
- Build command: 비워 둠
- Build output directory: `dist`

## 로그인과 클라우드 저장

Supabase 이메일 로그인 링크를 사용합니다. 플레이어의 저장 데이터는 로그인한 계정만 읽고 변경할 수 있도록 행 단위 보안(RLS)을 적용했습니다.

Supabase 대시보드의 **Authentication → URL Configuration**에서 다음을 등록하세요.

- Site URL: `https://skyline-airways.pages.dev`
- Redirect URL: `https://skyline-airways.pages.dev/**`

저장 테이블과 보안 정책의 원본은 `supabase/migrations/20261130000000_create_game_saves.sql`에 있습니다.
