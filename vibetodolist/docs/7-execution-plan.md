# vibetodolist 실행계획

## 문서 정보

| 항목 | 내용 |
|------|------|
| 작성일 | 2026-02-11 |
| 참조 문서 | [도메인 정의서](./1-domain-definition.md), [PRD](./2-PRD.md), [사용자 시나리오](./3-user-scenario.md), [ERD](./4-erd.md), [아키텍처](./5-arch-diagram.md) |
| 일정 | 3일 (금요일 오후 출시) |

---

## 일정 개요

| 일차 | 영역 | 작업 범위 |
|------|------|-----------|
| Day 1 | DB + Backend | DB 스키마, Express 프로젝트 설정, 인증 API, 할일 CRUD API |
| Day 2 | Frontend | React 프로젝트 설정, 인증 화면, 할일 메인 화면 |
| Day 3 | 통합 | 프론트-백 연동, 기한초과 UI, 반응형, 버그 수정 |

---

## Phase 1: 데이터베이스 (Day 1 오전)

### T-DB-01: PostgreSQL 데이터베이스 생성

**설명**: vibetodolist용 데이터베이스를 생성한다.

**작업 내용**
1. `vibetodolist` 데이터베이스 생성
2. 접속 정보 `.env` 파일에 기록

**완료 조건**
- [x] `vibetodolist` 데이터베이스 생성 완료
- [x] `.env`에 `DATABASE_URL` 설정 완료
- [x] `psql`로 접속 확인

**의존성**
- [x] 없음 (최초 작업)

---

### T-DB-02: users 테이블 생성

**설명**: 사용자 인증을 위한 users 테이블을 생성한다.

**작업 내용**
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(100) UNIQUE NOT NULL,
    password CHAR(60) NOT NULL,
    name VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_users_email ON users(email);
```

**완료 조건**
- [x] users 테이블 생성 확인
- [x] email UNIQUE 제약조건 동작 확인
- [x] idx_users_email 인덱스 생성 확인

**의존성**
- [x] T-DB-01 완료

---

### T-DB-03: todos 테이블 및 트리거 생성

**설명**: 할일 관리를 위한 todos 테이블과 updated_at 자동갱신 트리거를 생성한다.

**작업 내용**
```sql
CREATE TABLE todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(1000),
    due_date DATE,
    completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_todos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_todos_user_id ON todos(user_id);
```
- `update_updated_at_column()` 트리거 함수 생성
- `trigger_todos_updated_at` 트리거 생성

**완료 조건**
- [x] todos 테이블 생성 확인
- [x] FK 제약조건 동작 확인 (존재하지 않는 user_id 삽입 시 에러)
- [x] ON DELETE CASCADE 동작 확인
- [x] UPDATE 시 updated_at 자동 갱신 확인
- [x] idx_todos_user_id 인덱스 생성 확인

**의존성**
- [x] T-DB-02 완료

---

### T-DB-04: DB 마이그레이션 스크립트 작성

**설명**: T-DB-02, T-DB-03의 SQL을 하나의 마이그레이션 파일로 정리한다.

**작업 내용**
- `server/db/init.sql` 파일에 전체 DDL 통합
- npm script로 실행 가능하게 구성

**완료 조건**
- [x] `init.sql` 파일 작성 완료
- [x] 빈 DB에서 스크립트 실행 시 모든 테이블/인덱스/트리거 생성 확인

**의존성**
- [x] T-DB-02, T-DB-03 완료

---

## Phase 2: 백엔드 (Day 1)

### T-BE-01: Express 프로젝트 초기 설정

**설명**: Node.js + Express 백엔드 프로젝트를 생성하고 기본 구조를 잡는다.

**작업 내용**
1. `server/` 디렉토리 생성, `npm init`
2. 의존성 설치: `express`, `pg`, `bcrypt`, `jsonwebtoken`, `cors`, `dotenv`
3. 디렉토리 구조 설정:
   ```
   server/
   ├── db/
   │   ├── init.sql
   │   └── pool.js          # pg Pool 설정
   ├── middleware/
   │   └── auth.js           # JWT 검증 미들웨어
   ├── routes/
   │   ├── auth.js           # 인증 라우트
   │   └── todos.js          # 할일 라우트
   ├── .env
   ├── package.json
   └── index.js              # 엔트리포인트
   ```
4. `.env`에 `DATABASE_URL`, `JWT_SECRET`, `PORT` 설정

**완료 조건**
- [x] `npm install` 에러 없이 완료
- [x] `node index.js`로 서버 기동 확인
- [x] pg Pool로 DB 연결 확인
- [x] CORS 설정 완료 (프론트엔드 origin 허용)

**의존성**
- [x] T-DB-01 완료

---

### T-BE-02: 회원가입 API

**설명**: `POST /api/auth/register` 엔드포인트를 구현한다.

**작업 내용**
- 요청 body: `{ email, password, name }`
- 입력 검증: email RFC 5322, password 8자+ 영문+숫자, name 1~50자 공백불가
- email 소문자 정규화
- bcrypt(cost 12) 해싱
- users 테이블 INSERT
- 성공: `201 { user: { id, email, name } }` (password 미포함)
- 에러: `400 INVALID_INPUT`, `409 EMAIL_DUPLICATE`

**완료 조건**
- [x] 유효한 입력 → 201 응답, password 필드 미포함 (AC-01, AC-02)
- [x] DB에 bcrypt 해시 저장 확인 (AC-03)
- [x] 대문자 이메일 → 소문자 정규화 저장 (AC-04)
- [x] 중복 이메일 → 409 EMAIL_DUPLICATE (AC-05)
- [x] 이메일 형식 오류 → 400 (AC-06)
- [x] 비밀번호 8자 미만 → 400 (AC-07)
- [x] 비밀번호 영문만/숫자만 → 400 (AC-08)
- [x] 이름 공백만 → 400 (AC-09)
- [x] 필수 필드 누락 → 400 (AC-10)

**의존성**
- [x] T-BE-01, T-DB-02 완료

---

### T-BE-03: 로그인 API

**설명**: `POST /api/auth/login` 엔드포인트를 구현한다.

**작업 내용**
- 요청 body: `{ email, password }`
- email 소문자 정규화 후 DB 조회
- bcrypt.compare로 비밀번호 검증
- JWT 토큰 발급 (payload: `{ userId }`, 유효기간: 24h)
- 성공: `200 { token, user: { id, email, name } }`
- 에러: `401 AUTH_FAILED` (이메일/비밀번호 구분 없이 동일 메시지)

**완료 조건**
- [x] 올바른 인증 → 200 + JWT 토큰 + 사용자 정보 (AC-11)
- [x] JWT에 userId 클레임 포함 (AC-12)
- [x] JWT 유효기간 24시간 (AC-13)
- [x] 미등록 이메일 → 401 AUTH_FAILED (AC-14)
- [x] 비밀번호 불일치 → 401 AUTH_FAILED, AC-14와 동일 메시지 (AC-15)
- [x] 대소문자 무관 로그인 (AC-16)

**의존성**
- [x] T-BE-01, T-DB-02 완료

---

### T-BE-04: JWT 인증 미들웨어

**설명**: `/api/todos/*` 경로에 적용할 JWT 검증 미들웨어를 구현한다.

**작업 내용**
- `Authorization: Bearer {token}` 헤더에서 토큰 추출
- JWT 검증 (서명, 만료)
- 검증 성공 시 `req.userId`에 사용자 ID 저장
- 에러: `401 TOKEN_EXPIRED` (만료), `401 TOKEN_INVALID` (유효하지 않음)

**완료 조건**
- [x] Authorization 헤더 없이 호출 → 401 (AC-49)
- [x] 만료된 토큰 → 401 TOKEN_EXPIRED (AC-50)
- [x] 변조된 토큰 → 401 TOKEN_INVALID (AC-51)
- [x] 유효한 토큰 → req.userId 설정 후 next() (AC-52)
- [x] `/api/auth/*`에는 미적용 (AC-53)

**의존성**
- [x] T-BE-03 완료 (JWT 발급 로직 필요)

---

### T-BE-05: 할일 추가 API

**설명**: `POST /api/todos` 엔드포인트를 구현한다.

**작업 내용**
- 요청 body: `{ title, description?, dueDate? }`
- 입력 검증: title 1~200자 공백불가, description 최대 1000자, dueDate YYYY-MM-DD
- todos 테이블 INSERT (user_id = req.userId, completed = false)
- 성공: `201 { todo: {...} }`

**완료 조건**
- [x] title만으로 생성 → 201 (AC-20)
- [x] 전체 필드 입력 생성 → 201 (AC-21)
- [x] completed = false 초기화 (AC-22)
- [x] userId가 로그인 사용자와 일치 (AC-23)
- [x] title 누락 → 400 (AC-24)
- [x] title 공백만 → 400 (AC-25)
- [x] title 201자 이상 → 400 (AC-26)
- [x] dueDate 잘못된 형식 → 400 (AC-27)
- [x] 미인증 → 401 (AC-28)

**의존성**
- [x] T-BE-04, T-DB-03 완료

---

### T-BE-06: 할일 목록 조회 API

**설명**: `GET /api/todos` 엔드포인트를 구현한다.

**작업 내용**
- `WHERE user_id = req.userId`로 본인 할일만 조회
- 각 할일에 기한초과 여부 계산: `dueDate < 서버 현재 날짜 && completed == false`
- 성공: `200 { todos: [...] }`

**완료 조건**
- [x] 본인 할일만 반환 (AC-29)
- [x] 기한초과 할일에 구분 정보 포함 (AC-30)
- [x] 완료된 할일도 포함 (AC-31)
- [x] 할일 없을 때 빈 배열 반환 (AC-32)
- [x] 미인증 → 401 (AC-33)

**의존성**
- [x] T-BE-04, T-DB-03 완료

---

### T-BE-07: 할일 수정 API

**설명**: `PUT /api/todos/:id` 엔드포인트를 구현한다.

**작업 내용**
- 요청 body: `{ title?, description?, dueDate? }`
- 소유권 검증: todo.user_id === req.userId
- 전달된 필드만 UPDATE
- 성공: `200 { todo: {...} }`

**완료 조건**
- [x] title만 수정 → 200 (AC-34)
- [x] description + dueDate 동시 수정 → 200 (AC-35)
- [x] updatedAt 자동 갱신 (AC-36)
- [x] 타인의 할일 → 403 FORBIDDEN (AC-37)
- [x] 존재하지 않는 할일 → 404 TODO_NOT_FOUND (AC-38)
- [x] title 공백만 → 400 INVALID_INPUT (AC-39)

**의존성**
- [x] T-BE-04, T-DB-03 완료

---

### T-BE-08: 할일 완료 토글 API

**설명**: `PATCH /api/todos/:id/complete` 엔드포인트를 구현한다.

**작업 내용**
- 소유권 검증
- completed 값 반전 (true ↔ false)
- 성공: `200 { todo: {...} }`

**완료 조건**
- [x] false → true 토글 (AC-40)
- [x] true → false 토글 (AC-41)
- [x] updatedAt 자동 갱신 (AC-42)
- [x] 타인의 할일 → 403 FORBIDDEN (AC-43)

**의존성**
- [x] T-BE-04, T-DB-03 완료

---

### T-BE-09: 할일 삭제 API

**설명**: `DELETE /api/todos/:id` 엔드포인트를 구현한다.

**작업 내용**
- 소유권 검증
- 물리 삭제 (DELETE FROM todos)
- 성공: `204 No Content`

**완료 조건**
- [x] 본인 할일 삭제 → 204 (AC-44)
- [x] 삭제 후 목록에서 미포함 (AC-45)
- [x] 타인의 할일 → 403 FORBIDDEN (AC-46)
- [x] 존재하지 않는 할일 → 404 TODO_NOT_FOUND (AC-47)
- [x] 이미 삭제된 할일 → 404 (AC-48)

**의존성**
- [x] T-BE-04, T-DB-03 완료

---

## Phase 3: 프론트엔드 (Day 2)

### T-FE-01: React 프로젝트 초기 설정

**설명**: Vite + React 19 + TypeScript 프로젝트를 생성하고 기본 구조를 잡는다.

**작업 내용**
1. `client/` 디렉토리에 Vite 프로젝트 생성
2. 의존성 설치: `react-router-dom`, `axios`
3. 디렉토리 구조:
   ```
   client/src/
   ├── api/
   │   └── client.ts         # axios 인스턴스 (baseURL, 인터셉터)
   ├── components/
   ├── pages/
   │   ├── LoginPage.tsx
   │   ├── RegisterPage.tsx
   │   └── TodoPage.tsx
   ├── App.tsx                # 라우팅 설정
   └── main.tsx
   ```
4. TypeScript strict mode 설정
5. API base URL을 환경변수로 설정

**완료 조건**
- [x] `npm run dev`로 개발 서버 기동 확인
- [x] TypeScript strict mode 컴파일 에러 없음
- [x] 라우팅: `/login`, `/register`, `/` 접근 확인

**의존성**
- [x] 없음 (백엔드와 독립적으로 시작 가능)

---

### T-FE-02: API 클라이언트 및 인증 관리

**설명**: axios 인스턴스와 토큰 기반 인증 관리를 구현한다.

**작업 내용**
- axios 인스턴스 생성 (baseURL: `/api`)
- 요청 인터셉터: localStorage에서 토큰 읽어 `Authorization: Bearer` 헤더 자동 추가
- 응답 인터셉터: 401 응답 시 토큰 삭제 후 `/login`으로 리다이렉트
- 로그인/로그아웃 시 localStorage 토큰 관리

**완료 조건**
- [x] 토큰 저장/삭제/읽기 동작 확인
- [x] 요청 헤더에 Bearer 토큰 자동 포함
- [x] 401 응답 시 토큰 삭제 및 리다이렉트

**의존성**
- [x] T-FE-01 완료

---

### T-FE-03: 라우팅 및 인증 가드

**설명**: 인증 상태에 따른 페이지 접근 제어를 구현한다.

**작업 내용**
- react-router-dom으로 3개 경로 설정
- 미인증 시 `/` → `/login` 리다이렉트
- 인증 시 `/login`, `/register` → `/` 리다이렉트

**완료 조건**
- [x] 토큰 없이 `/` 접근 → `/login`으로 이동 (AC-19)
- [x] 토큰 있으면 `/login` 접근 → `/`로 이동
- [x] 로그아웃 후 뒤로가기 → `/login`으로 이동 (S-20)

**의존성**
- [x] T-FE-02 완료

---

### T-FE-04: 회원가입 페이지

**설명**: `/register` 경로의 회원가입 폼을 구현한다.

**작업 내용**
- 이메일, 비밀번호, 이름 입력 필드
- 실시간 유효성 검증 (이메일 형식, 비밀번호 8자+영문+숫자, 이름 공백불가)
- 유효성 미충족 시 제출 버튼 비활성화
- API 호출 후 성공 시 `/login`으로 이동
- 에러 메시지 표시 (중복 이메일 등)
- 로그인 페이지 링크

**완료 조건**
- [x] 실시간 이메일 형식 검증 (S-03)
- [x] 실시간 비밀번호 규칙 검증 (S-03)
- [x] 실시간 이름 공백 검증 (S-03)
- [x] 유효하지 않은 입력 시 버튼 비활성화
- [x] 가입 성공 → 로그인 페이지 이동
- [x] 중복 이메일 에러 메시지 표시 (S-02)
- [x] 로그인 페이지 링크 동작

**의존성**
- [x] T-FE-02, T-FE-03 완료

---

### T-FE-05: 로그인 페이지

**설명**: `/login` 경로의 로그인 폼을 구현한다.

**작업 내용**
- 이메일, 비밀번호 입력 필드
- 로그인 성공 시 토큰 저장 후 `/`로 이동
- 에러 메시지 표시
- 회원가입 페이지 링크

**완료 조건**
- [x] 로그인 성공 → 토큰 저장 + 메인 이동 (AC-11)
- [x] 로그인 실패 → 에러 메시지 표시 (S-04)
- [x] 회원가입 링크 동작

**의존성**
- [x] T-FE-02, T-FE-03 완료

---

### T-FE-06: 할일 메인 페이지 - 목록 조회

**설명**: `/` 경로에서 할일 목록을 표시한다.

**작업 내용**
- 페이지 진입 시 `GET /api/todos` 호출
- 할일 목록 렌더링 (title, description, dueDate, completed)
- 상태별 시각 구분:
  - 미완료: 기본 스타일
  - 기한초과: 빨간 계열 강조
  - 완료: 취소선 + 흐린 색상
- 빈 목록 시 안내 메시지
- 헤더에 사용자 이름 + 로그아웃 버튼

**완료 조건**
- [x] 할일 목록 정상 렌더링
- [x] 기한초과 할일 빨간 계열 강조 (AC-30, S-10)
- [x] 완료 할일 취소선 + 흐린 색상
- [x] 빈 목록 안내 메시지 (AC-32)
- [x] 로그아웃 동작 (AC-17, AC-18)

**의존성**
- [x] T-FE-02, T-FE-03 완료

---

### T-FE-07: 할일 메인 페이지 - 추가

**설명**: 할일 추가 폼을 구현한다.

**작업 내용**
- 제목 (필수), 설명 (선택), 마감일 (선택) 입력 필드
- 클라이언트 유효성 검증 (title 1~200자)
- 추가 성공 시 목록에 즉시 반영

**완료 조건**
- [x] 제목만으로 할일 추가 가능 (AC-20)
- [x] 전체 필드 입력 추가 가능 (AC-21)
- [x] 추가 후 목록에 즉시 반영
- [x] title 빈값 제출 방지

**의존성**
- [x] T-FE-06 완료

---

### T-FE-08: 할일 메인 페이지 - 수정

**설명**: 할일 수정 기능을 구현한다.

**작업 내용**
- 수정 버튼 클릭 → 인라인 편집 또는 모달
- 기존 값 표시, 변경 후 저장
- 수정 성공 시 목록 즉시 반영

**완료 조건**
- [x] 수정 폼에 기존 값 표시 (S-11)
- [x] 제목/설명/마감일 수정 가능 (AC-34, AC-35)
- [x] 수정 후 목록 즉시 반영

**의존성**
- [x] T-FE-06 완료

---

### T-FE-09: 할일 메인 페이지 - 완료 토글

**설명**: 체크박스 클릭으로 완료/미완료를 전환한다.

**작업 내용**
- 체크박스 클릭 시 `PATCH /api/todos/:id/complete` 호출
- 완료 시 취소선 + 흐린 색상 적용
- 미완료 전환 시 기본 스타일 복귀
- 기한초과 할일 완료 시 기한초과 스타일 해제 (S-14)

**완료 조건**
- [x] 미완료 → 완료 토글 (AC-40)
- [x] 완료 → 미완료 토글 (AC-41)
- [x] 토글 후 스타일 즉시 변경
- [x] 기한초과 할일 완료 시 빨간 스타일 해제 (S-14)

**의존성**
- [x] T-FE-06 완료

---

### T-FE-10: 할일 메인 페이지 - 삭제

**설명**: 할일 삭제 기능을 구현한다.

**작업 내용**
- 삭제 버튼 클릭 → 확인 후 `DELETE /api/todos/:id` 호출
- 삭제 성공 시 목록에서 즉시 제거

**완료 조건**
- [x] 삭제 확인 절차 존재 (S-15)
- [x] 삭제 후 목록에서 즉시 제거 (AC-45)

**의존성**
- [x] T-FE-06 완료

---

## Phase 4: 통합 및 마무리 (Day 3)

### T-INT-01: 프론트엔드-백엔드 연동 테스트

**설명**: 전체 흐름을 브라우저에서 수동 테스트한다.

**작업 내용**
- S-01 (Happy Path) 전체 흐름 수동 테스트
- 회원가입 → 로그인 → 할일 추가/조회/수정/완료/삭제 → 로그아웃

**완료 조건**
- [x] S-01 전체 18단계 정상 동작
- [x] 인증 에러 시나리오 확인 (S-04, S-07)
- [x] 기한초과 표시 확인 (S-10)
- [x] 로그아웃 후 접근 차단 확인 (S-20)

**의존성**
- [x] Phase 2, Phase 3 전체 완료

---

### T-INT-02: 반응형 UI 확인

**설명**: 모바일/데스크톱 환경에서 UI를 검증한다.

**작업 내용**
- 브레이크포인트 768px 기준 테스트
- 모바일 뷰: 입력 폼, 목록, 버튼 터치 영역 확인
- 데스크톱 뷰: 레이아웃 확인

**완료 조건**
- [x] 모바일(~768px) 레이아웃 정상
- [x] 데스크톱(768px~) 레이아웃 정상
- [x] 모든 버튼/링크 터치/클릭 가능

**의존성**
- [x] T-FE-06~10 완료

---

### T-INT-03: 에러 처리 및 UX 점검

**설명**: 에러 상태와 로딩 상태의 사용자 경험을 점검한다.

**작업 내용**
- API 호출 중 로딩 상태 표시
- 네트워크 에러 시 메시지 표시 (S-16)
- 서버 검증 에러 메시지 표시 (S-17)

**완료 조건**
- [x] API 호출 중 로딩 인디케이터 표시
- [x] 에러 발생 시 사용자 친화적 메시지 표시
- [x] 서버 에러 응답 메시지가 UI에 정상 표시

**의존성**
- [x] T-INT-01 완료

---

## Task 의존성 요약

```
T-DB-01 → T-DB-02 → T-DB-03 → T-DB-04
              ↓
         T-BE-01 → T-BE-02 (회원가입)
                 → T-BE-03 (로그인) → T-BE-04 (JWT 미들웨어)
                                           ↓
                                     T-BE-05 (추가)
                                     T-BE-06 (조회)
                                     T-BE-07 (수정)
                                     T-BE-08 (토글)
                                     T-BE-09 (삭제)

T-FE-01 → T-FE-02 → T-FE-03 → T-FE-04 (회원가입)
                             → T-FE-05 (로그인)
                             → T-FE-06 (목록) → T-FE-07 (추가)
                                              → T-FE-08 (수정)
                                              → T-FE-09 (토글)
                                              → T-FE-10 (삭제)

Phase 2 + Phase 3 → T-INT-01 → T-INT-02
                             → T-INT-03
```

---

## AC 추적 매트릭스

| AC | Task | AC | Task |
|----|------|----|------|
| AC-01~10 | T-BE-02, T-FE-04 | AC-29~33 | T-BE-06, T-FE-06 |
| AC-11~16 | T-BE-03, T-FE-05 | AC-34~39 | T-BE-07, T-FE-08 |
| AC-17~19 | T-FE-03, T-FE-06 | AC-40~43 | T-BE-08, T-FE-09 |
| AC-20~28 | T-BE-05, T-FE-07 | AC-44~48 | T-BE-09, T-FE-10 |
| | | AC-49~53 | T-BE-04 |
