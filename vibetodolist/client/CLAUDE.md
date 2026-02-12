# CLAUDE.md — vibetodolist Frontend

## 개요

vibetodolist의 프론트엔드. Vite + React 19 + TypeScript (strict mode) 기반 SPA.

## 기술 스택

| 영역 | 기술 | 버전 |
|------|------|------|
| 프레임워크 | React | 19.2 |
| 빌드 도구 | Vite | 7.3 |
| 언어 | TypeScript | 5.9 (strict mode) |
| 라우팅 | react-router-dom | 7.13 |
| HTTP 클라이언트 | axios | 1.13 |
| 린팅 | ESLint + typescript-eslint + react-hooks | 9.x |

## 주요 명령어

```bash
npm run dev      # 개발 서버 (Vite, HMR)
npm run build    # tsc -b && vite build
npm run lint     # ESLint 실행
npm run preview  # 빌드 결과 미리보기
```

## 디렉토리 구조

```
client/src/
├── api/
│   └── client.ts           # axios 인스턴스, 인터셉터 (토큰 자동 갱신)
├── components/
│   └── AuthGuard.tsx        # PrivateRoute / PublicRoute 인증 가드
├── pages/
│   ├── LoginPage.tsx        # 로그인 페이지
│   ├── RegisterPage.tsx     # 회원가입 페이지 (실시간 유효성 검증)
│   └── TodoPage.tsx         # 할일 메인 페이지 (구현 진행 중)
├── App.tsx                  # BrowserRouter + Routes 설정
├── App.css                  # 컴포넌트 스타일 (auth, todo)
├── index.css                # 글로벌 리셋 + 기본 스타일
└── main.tsx                 # 엔트리포인트 (StrictMode)
```

## 라우팅

| 경로 | 컴포넌트 | 가드 | 설명 |
|------|----------|------|------|
| `/login` | LoginPage | PublicRoute | 인증 시 `/`로 리다이렉트 |
| `/register` | RegisterPage | PublicRoute | 인증 시 `/`로 리다이렉트 |
| `/` | TodoPage | PrivateRoute | 미인증 시 `/login`으로 리다이렉트 |
| `*` | - | - | `/`로 리다이렉트 |

## 인증 구조

- **accessToken** (15분): localStorage에 저장, API 요청 시 `Authorization: Bearer` 헤더 자동 첨부
- **refreshToken** (7일): localStorage에 저장, accessToken 만료 시 자동 갱신
- **user**: `{ id, email, name }` 객체를 localStorage에 JSON 직렬화 저장
- **로그아웃**: localStorage에서 `accessToken`, `refreshToken`, `user` 삭제 후 `/login` 이동

### 토큰 자동 갱신 (`api/client.ts`)

401 TOKEN_EXPIRED 응답 수신 시:
1. `refreshToken`으로 `POST /api/auth/refresh` 호출
2. 새 `accessToken` 저장
3. 원래 요청 재시도 (`_retry` 플래그로 무한 루프 방지)
4. refresh도 실패하면 전체 토큰 삭제 후 `/login` 이동

## API 연동

- **Base URL**: `VITE_API_URL` 환경변수 또는 기본값 `http://localhost:3000/api`
- **에러 응답 형식**: `{ error: { code: string, message: string } }` — message를 UI에 직접 표시

### 사용 중인 API

| 메서드 | 경로 | 사용처 |
|--------|------|--------|
| POST | `/auth/register` | RegisterPage |
| POST | `/auth/login` | LoginPage |
| POST | `/auth/refresh` | api/client.ts 인터셉터 |
| GET | `/todos` | TodoPage (미구현) |
| POST | `/todos` | TodoPage (미구현) |
| PUT | `/todos/:id` | TodoPage (미구현) |
| PATCH | `/todos/:id/complete` | TodoPage (미구현) |
| DELETE | `/todos/:id` | TodoPage (미구현) |

## 스타일 컨벤션

- CSS 클래스 기반 (CSS Modules 미사용)
- 글로벌 스타일: `index.css` (리셋, body, #root)
- 컴포넌트 스타일: `App.css` (`.auth-*`, `.todo-*`, `.form-group`, `.error-message`)
- 주요 색상: `#4a90d9` (primary), `#c62828` (error), `#2e7d32` (success)
- 반응형 기준: 모바일 ~768px / 데스크톱 768px~

## 유효성 검증 규칙 (RegisterPage)

| 필드 | 규칙 | 피드백 |
|------|------|--------|
| 이메일 | `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | ✓/✗ 실시간 표시 (onBlur 후) |
| 비밀번호 | 8자 이상 + 영문+숫자 | 두 규칙 각각 ✓/✗ 표시 |
| 이름 | trim() 후 1자 이상 | ✗ 표시 |
| 제출 버튼 | 전체 통과 시 활성화 | disabled 속성 |

## TypeScript 설정

- `strict: true` (noImplicitAny, strictNullChecks 등 전부 활성)
- `noUnusedLocals: true`, `noUnusedParameters: true`
- `verbatimModuleSyntax: true` — `import type` 구문 필수
- `erasableSyntaxOnly: true`
- target: ES2022, module: ESNext, jsx: react-jsx

## 구현 현황

- [x] T-FE-01: 프로젝트 설정
- [x] T-FE-02: API 클라이언트 + 토큰 자동 갱신
- [x] T-FE-03: 라우팅 + 인증 가드
- [x] T-FE-04: 회원가입 페이지
- [x] T-FE-05: 로그인 페이지
- [ ] T-FE-06: 할일 목록 조회
- [ ] T-FE-07: 할일 추가
- [ ] T-FE-08: 할일 수정
- [ ] T-FE-09: 할일 완료 토글
- [ ] T-FE-10: 할일 삭제
