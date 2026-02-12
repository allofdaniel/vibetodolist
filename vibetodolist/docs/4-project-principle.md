# vibetodolist - 프로젝트 구조 설계 원칙

## 1. 공통 최상위 원칙

### 1.1. 단일 책임 원칙 (SRP)
- 모든 모듈, 클래스, 함수는 하나의 명확한 책임만 가져야 한다.
- 변경 사유는 오직 하나여야 하며, 코드 수정 시 다른 부분에 영향을 최소화한다.

### 1.2. 개방-폐쇄 원칙 (OCP)
- 확장에는 열려 있어야 하고, 수정에는 닫혀 있어야 한다.
- 새로운 기능 추가 시 기존 코드를 수정하지 않고 확장할 수 있도록 설계한다.

### 1.3. 관심사 분리 (SoC)
- 서로 다른 기능이나 책임을 논리적으로 분리하여 코드의 결합도를 낮춘다.
- 각 컴포넌트는 자신의 역할에만 집중하도록 설계한다.

### 1.4. DRY (Don't Repeat Yourself)
- 중복 코드를 피하고, 공통 로직은 재사용 가능한 형태로 추상화한다.
- 유지보수성을 높이고 오류 발생 가능성을 줄인다.

### 1.5. KISS (Keep It Simple, Stupid)
- 가능한 한 간단하고 명확한 구조를 유지한다.
- 과도한 추상화나 복잡한 설계를 피하고 실용적인 해결책을 선택한다.

### 1.6. YAGNI (You Aren't Gonna Need It)
- 현재 필요한 기능만 구현하고, 미래에 필요할지도 모르는 기능은 구현하지 않는다.
- 불필요한 복잡성과 낭비를 방지한다.

## 2. 의존성/레이어 원칙

### 2.1. 의존성 주입 (DI)
- 모듈 간의 의존성을 느슨하게 유지하기 위해 의존성 주입을 사용한다.
- 테스트 용이성과 유연한 구조를 위해 외부에서 의존성을 주입받도록 설계한다.

### 2.2. 의존성 역전 원칙 (DIP)
- 고수준 모듈은 저수준 모듈에 의존해서는 안 되며, 추상화에 의존해야 한다.
- 인터페이스를 통해 구현체를 분리하여 유연한 구조를 유지한다.

### 2.3. 레이어 아키텍처
- Presentation Layer (UI/Controller): 사용자 인터페이스 및 요청 처리
- Service Layer (Business Logic): 핵심 비즈니스 로직 처리
- Data Access Layer (Repository): 데이터베이스 접근 및 쿼리 실행
- 각 레이어는 아래 레이어에만 의존하며, 역방향 의존성은 허용하지 않는다.

### 2.4. 프론트엔드 아키텍처
- Component 기반 아키텍처: 기능 단위로 컴포넌트를 분리
- Container/Presentational 패턴: 데이터 처리 로직과 UI 표현 로직 분리
- 상태 관리는 Context API 또는 전역 상태 관리 라이브러리를 활용

### 2.5. 백엔드 아키텍처
- RESTful API 설계: HTTP 메서드와 URI 구조를 REST 원칙에 따라 설계
- 미들웨어 패턴: 인증, 로깅, 오류 처리 등을 미들웨어로 분리
- 데이터베이스 접근은 Repository 패턴을 통해 추상화

## 3. 코드/네이밍 원칙

### 3.1. 변수/함수 네이밍
- 의미를 명확히 전달하는 이름을 사용 (예: `getUserById` 대신 `fetchUserById`)
- 불용어(의미 없는 단어)는 피하고, 목적을 명확히 드러내는 이름을 사용
- Boolean 타입 변수는 `is`, `has`, `can`, `should` 등의 접두사를 사용

### 3.2. 상수 네이밍
- 상수는 대문자와 언더스코어를 사용 (예: `MAX_RETRY_COUNT`)
- 환경 변수나 설정 값은 명확한 그룹화와 접두어 사용 (예: `JWT_SECRET_KEY`)

### 3.3. 파일/디렉토리 네이밍
- 파일명은 kebab-case 사용 (예: `user-service.ts`, `auth-middleware.ts`)
- 디렉토리명은 소문자와 하이픈 사용 (예: `api-routes`, `utils`)
- 관련 파일은 같은 디렉토리에 그룹화 (예: `components/user-form/`)

### 3.4. API 엔드포인트 네이밍
- 명사 중심의 복수형 사용 (예: `/api/users`, `/api/todos`)
- 동사 대신 HTTP 메서드를 활용 (GET/POST/PUT/PATCH/DELETE)
- 계층 구조는 슬래시로 표현 (예: `/api/users/{id}/todos`)

### 3.5. TypeScript 타입 네이밍
- 인터페이스는 PascalCase 사용 (예: `UserInterface`, `TodoItem`)
- 타입 정의는 `I` 접두사 없이 명확한 이름 사용
- 제네릭 타입은 의미 있는 이름 사용 (T, U보다는 RequestType, ResponseData)

## 4. 테스트/품질 원칙

### 4.1. 테스트 주도 개발 (TDD)
- 테스트 코드를 먼저 작성하고, 이를 통과하는 실제 코드를 구현
- Red-Green-Refactor 사이클을 따르며 개발 진행

### 4.2. 단위 테스트
- 각 함수, 메서드, 컴포넌트의 기능을 독립적으로 테스트
- 코드 커버리지는 최소 80% 이상 유지
- Mock 객체를 적절히 활용하여 외부 의존성 분리

### 4.3. 통합 테스트
- 여러 모듈 간의 상호작용을 테스트
- API 엔드포인트와 데이터베이스 연결 테스트 포함
- 실제 데이터베이스 또는 인-메모리 데이터베이스 사용

### 4.4. E2E 테스트
- 실제 사용자 시나리오 기반의 테스트
- 사용자 플로우 전체를 검증 (회원가입 → 로그인 → 할일 생성 등)
- Cypress, Playwright 등의 도구 활용

### 4.5. 코드 품질 관리
- ESLint와 Prettier를 사용한 코드 스타일 일관성 유지
- CI/CD 파이프라인에 코드 품질 검사 포함
- 코드 리뷰를 통한 품질 보증 및 지식 공유

### 4.6. 성능 테스트
- API 응답 시간 모니터링 (목표: 95% 이상 요청이 200ms 이내 응답)
- 데이터베이스 쿼리 최적화 및 인덱스 활용
- 프론트엔드 번들 크기 최적화

## 5. 설정/보안/운영 원칙

### 5.1. 환경 변수 관리
- 민감한 정보(API 키, 데이터베이스 비밀번호 등)는 환경 변수로 관리
- `.env` 파일은 `.gitignore`에 포함하여 Git에 커밋하지 않음
- 환경별 설정 파일 분리 (dev, staging, prod)

### 5.2. 보안 원칙
- 비밀번호는 bcrypt(cost: 12)로 해싱 저장
- JWT 토큰은 24시간 유효기간 설정, 보안 키는 환경 변수 사용
- SQL Injection 방지를 위해 파라미터화된 쿼리 사용
- XSS 방지를 위해 사용자 입력에 대한 적절한 이스케이프 처리

### 5.3. 로깅
- 중요 이벤트(로그인, 데이터 변경 등)에 대한 로그 기록
- 오류 발생 시 상세한 스택 트레이스 기록
- 민감한 정보(비밀번호 등)는 로그에 기록하지 않음

### 5.4. 오류 처리
- 예외 상황에 대한 적절한 오류 처리 및 사용자 친화적 메시지 제공
- 공통 오류 처리 미들웨어 구현
- 오류 코드와 메시지를 일관된 형식으로 정의

### 5.5. 데이터베이스 보안
- 데이터베이스 연결 시 SSL/TLS 사용
- 접근 권한 최소화 원칙 적용 (필요한 최소한의 권한 부여)
- 데이터베이스 백업 및 복구 절차 마련

### 5.6. 운영 환경
- Docker 컨테이너 기반 배포 고려
- 로드 밸런싱 및 오토 스케일링 준비
- 모니터링 및 알림 시스템 구축

## 6. 프론트엔드 디렉토리 구조

```
frontend/
├── public/                 # 정적 자산 (이미지, 아이콘 등)
├── src/
│   ├── components/         # 재사용 가능한 UI 컴포넌트
│   │   ├── common/         # 공통 컴포넌트 (Button, Input 등)
│   │   ├── layout/         # 레이아웃 컴포넌트 (Header, Sidebar 등)
│   │   └── modules/        # 기능별 컴포넌트 (AuthForm, TodoItem 등)
│   ├── pages/              # 라우팅되는 페이지 컴포넌트
│   │   ├── AuthPage/       # 인증 관련 페이지 (Login, Register)
│   │   └── TodoPage/       # 할일 관련 페이지
│   ├── hooks/              # 커스텀 React Hooks
│   ├── services/           # API 호출 로직
│   ├── utils/              # 유틸리티 함수
│   ├── types/              # TypeScript 타입 정의
│   ├── contexts/           # React Context
│   ├── styles/             # 전역 스타일 및 테마
│   └── App.tsx             # 루트 컴포넌트
├── tests/                  # 테스트 파일
│   ├── unit/               # 단위 테스트
│   ├── integration/        # 통합 테스트
│   └── e2e/                # E2E 테스트
├── package.json
└── tsconfig.json
```

## 7. 백엔드 디렉토리 구조

```
backend/
├── src/
│   ├── controllers/        # 요청 처리 로직 (MVC Controller)
│   │   ├── auth-controller.ts
│   │   └── todo-controller.ts
│   ├── routes/             # API 라우팅 정의
│   │   ├── auth-routes.ts
│   │   └── todo-routes.ts
│   ├── middleware/         # 미들웨어 로직
│   │   ├── auth-middleware.ts
│   │   ├── validation-middleware.ts
│   │   └── error-handler.ts
│   ├── services/           # 비즈니스 로직
│   │   ├── auth-service.ts
│   │   └── todo-service.ts
│   ├── repositories/       # 데이터베이스 접근 로직
│   │   ├── user-repository.ts
│   │   └── todo-repository.ts
│   ├── models/             # 데이터 모델 정의
│   │   ├── user-model.ts
│   │   └── todo-model.ts
│   ├── utils/              # 유틸리티 함수
│   │   ├── jwt-utils.ts
│   │   ├── bcrypt-utils.ts
│   │   └── validation-utils.ts
│   ├── config/             # 환경 설정
│   │   └── database-config.ts
│   ├── types/              # TypeScript 타입 정의
│   ├── validations/        # 입력 검증 로직
│   │   ├── auth-validation.ts
│   │   └── todo-validation.ts
│   └── app.ts              # 애플리케이션 진입점
├── tests/                  # 테스트 파일
│   ├── unit/               # 단위 테스트
│   ├── integration/        # 통합 테스트
│   └── fixtures/           # 테스트 데이터
├── migrations/             # 데이터베이스 마이그레이션
├── package.json
└── tsconfig.json
```