# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**vibetodolist** - 인증 기반 개인 일정관리(Todo) 웹 애플리케이션. 프로젝트 기획서는 `vibetodolist/ss.md`에 정의되어 있다.

# 반드시 준수할 것 
- 모든 대화는 한국어로 진행 
- 오버엔지니어링 금지

### 핵심 기능 요구사항
- 회원가입 및 로그인 (인증 기반)
- 인증된 사용자만 할일 CRUD (추가/조회/수정/삭제/완료처리)
- 할일 등록 시 마감일 설정
- 마감일이 지난 할일의 시각적 구분

## Tech Stack

- **Backend**: Node.js 18+ (RESTful API)
- **Frontend**: React 18+ with TypeScript (strict mode)
- **Database**: PostgreSQL
- **Package Manager**: npm
- **Build Tool**: Vite

## Project Structure

```
vibetodolist/           # 메인 프로젝트 디렉토리
├── .claude/agents/     # 11개의 전문 서브에이전트 정의 (backend, frontend, api-designer 등)
├── .gitignore
└── ss.md               # 프로젝트 기획서 (한국어)
```

> 현재 초기 기획 단계이며 실제 소스코드는 아직 작성되지 않았다. 도메인 정의서를 `docs/1-domain-definition.md`에 작성하는 것이 첫 번째 과제다.

## Agent Architecture

`.claude/agents/` 디렉토리에 11개의 전문 서브에이전트가 정의되어 있다. 주요 에이전트:
- **backend-developer**: 서버 API, 인증, DB 스키마
- **frontend-developer**: React UI 컴포넌트, 상태 관리
- **api-designer**: REST API 설계, OpenAPI 스펙
- **postgres-pro**: PostgreSQL 설계 및 최적화
- **business-analyst**: 요구사항 분석, 도메인 정의

각 에이전트 파일에 역할별 체크리스트와 품질 기준이 명시되어 있으므로 관련 작업 시 해당 에이전트 정의를 참고할 것.

## Development Standards

- TypeScript strict mode (`noImplicitAny`, `strictNullChecks`)
- RESTful API with proper HTTP semantics
- OWASP 보안 가이드라인 준수
- WCAG 2.1 AA 접근성 준수
- 한국어 사용자 대상 UI
