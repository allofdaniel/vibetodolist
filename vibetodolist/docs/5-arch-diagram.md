# vibetodolist 기술 아키텍처 다이어그램

## 1. 시스템 아키텍처 개요

3-tier 구조로 클라이언트, 서버, 데이터베이스 간의 통신 흐름을 표현한다.

```mermaid
graph LR
    subgraph 클라이언트
        A[React 19 + TypeScript<br/>Vite 빌드<br/>반응형 UI]
    end

    subgraph 서버
        B[Node.js + Express<br/>RESTful API<br/>JWT 인증 미들웨어]
    end

    subgraph 데이터베이스
        C[(PostgreSQL 17<br/>pg 라이브러리)]
    end

    A -- "HTTP 요청<br/>Authorization: Bearer token" --> B
    B -- "JSON 응답" --> A
    B -- "SQL 쿼리" --> C
    C -- "결과 반환" --> B
```

## 2. API 엔드포인트 구조

인증이 필요 없는 공개 API와 JWT 미들웨어가 적용되는 보호 API를 구분한다.

```mermaid
graph TB
    CLIENT[클라이언트] --> API["/api"]

    API --> AUTH["/api/auth<br/>🔓 공개"]
    API --> TODOS["/api/todos<br/>🔒 JWT 인증 필요"]

    AUTH --> REG["POST /register<br/>회원가입"]
    AUTH --> LOGIN["POST /login<br/>로그인 → JWT 발급"]

    TODOS --> MW{{"JWT 미들웨어"}}
    MW --> GET["GET /<br/>목록 조회"]
    MW --> POST["POST /<br/>할일 추가"]
    MW --> PUT["PUT /:id<br/>할일 수정"]
    MW --> PATCH["PATCH /:id/complete<br/>완료 토글"]
    MW --> DELETE["DELETE /:id<br/>할일 삭제"]
```

## 3. 인증 흐름

회원가입부터 인증된 API 요청까지의 전체 시퀀스를 표현한다.

```mermaid
sequenceDiagram
    participant C as 클라이언트(React)
    participant S as 서버(Express)
    participant D as DB(PostgreSQL)

    Note over C,D: 회원가입
    C->>S: POST /api/auth/register {email, password, name}
    S->>S: bcrypt로 비밀번호 해싱
    S->>D: INSERT INTO users
    D-->>S: 사용자 생성 완료
    S-->>C: 201 Created

    Note over C,D: 로그인
    C->>S: POST /api/auth/login {email, password}
    S->>D: SELECT * FROM users WHERE email
    D-->>S: 사용자 정보 반환
    S->>S: bcrypt.compare 비밀번호 검증
    S->>S: JWT 토큰 생성 (24시간 유효)
    S-->>C: 200 OK {token}
    C->>C: localStorage에 토큰 저장

    Note over C,D: 인증된 API 요청
    C->>S: GET /api/todos (Authorization: Bearer token)
    S->>S: JWT 미들웨어 - 토큰 검증
    S->>D: SELECT * FROM todos WHERE user_id
    D-->>S: 할일 목록 반환
    S-->>C: 200 OK {todos}

    Note over C: 로그아웃
    C->>C: localStorage에서 토큰 삭제
```

## 4. ER 다이어그램

users와 todos 테이블의 관계 및 컬럼 정의를 표현한다.

```mermaid
erDiagram
    users {
        UUID id PK
        VARCHAR email "UNIQUE, 100자"
        CHAR password "60자, bcrypt"
        VARCHAR name "50자"
        TIMESTAMP created_at
    }

    todos {
        UUID id PK
        UUID user_id FK
        VARCHAR title "200자"
        VARCHAR description "1000자, nullable"
        DATE due_date "nullable"
        BOOLEAN completed "default false"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    users ||--o{ todos : "1:N (ON DELETE CASCADE)"
```

## 5. 프론트엔드 화면 흐름

3개 화면 간의 네비게이션과 조건부 라우팅을 표현한다.

```mermaid
graph TD
    START((진입)) --> CHECK{토큰 존재?}

    CHECK -- "없음" --> LOGIN["/login<br/>로그인 화면"]
    CHECK -- "있음" --> MAIN["/<br/>할일 메인 화면"]

    LOGIN -- "회원가입 링크 클릭" --> REGISTER["/register<br/>회원가입 화면"]
    REGISTER -- "가입 완료 / 로그인 링크" --> LOGIN

    LOGIN -- "로그인 성공" --> MAIN
    MAIN -- "로그아웃" --> LOGIN
```
