# vibetodolist ERD (Entity-Relationship Diagram)

```mermaid
erDiagram
    users ||--o{ todos : "owns"

    users {
        UUID id PK "DEFAULT gen_random_uuid()"
        VARCHAR(100) email UK "UNIQUE, NOT NULL"
        CHAR(60) password "NOT NULL, bcrypt"
        VARCHAR(50) name "NOT NULL"
        TIMESTAMPTZ created_at "DEFAULT NOW()"
    }

    todos {
        UUID id PK "DEFAULT gen_random_uuid()"
        UUID user_id FK "NOT NULL, ON DELETE CASCADE"
        VARCHAR(200) title "NOT NULL"
        VARCHAR(1000) description "NULLABLE"
        DATE due_date "NULLABLE"
        BOOLEAN completed "DEFAULT false"
        TIMESTAMPTZ created_at "DEFAULT NOW()"
        TIMESTAMPTZ updated_at "DEFAULT NOW()"
    }
```

## 관계

| From | To | 관계 | 설명 |
|------|-----|------|------|
| users | todos | 1:N | 한 사용자가 여러 할일을 소유 |

## 제약조건 요약

| 테이블 | 컬럼 | 제약조건 | 상세 |
|--------|------|----------|------|
| users | id | PRIMARY KEY | UUID, 자동생성 |
| users | email | UNIQUE, NOT NULL | 시스템 전체 고유 |
| users | password | NOT NULL | bcrypt hash (cost 12) |
| users | name | NOT NULL | 필수 입력 |
| todos | id | PRIMARY KEY | UUID, 자동생성 |
| todos | user_id | FOREIGN KEY | → users(id), ON DELETE CASCADE |
| todos | title | NOT NULL | 필수 입력 |
| todos | completed | DEFAULT | false |

## DDL (PostgreSQL 17)

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(100) UNIQUE NOT NULL,
    password CHAR(60) NOT NULL,
    name VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

CREATE TABLE todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(1000),
    due_date DATE,
    completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_todos_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX idx_todos_user_id ON todos(user_id);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_todos_updated_at
    BEFORE UPDATE ON todos
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```
