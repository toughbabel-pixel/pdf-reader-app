# PDF Reader + RAG Chatbot System Architecture

## 1) Complete System Architecture

### High-level goals
- Multi-tenant, secure PDF library with fast upload/reading.
- RAG-first chat that only answers from user-owned documents.
- Modular services that can scale independently.

### Logical architecture

```text
[Next.js Frontend]
  ├─ Auth UI (signup/login)
  ├─ Library Dashboard
  ├─ PDF Reader + Highlight Layer
  └─ Chat Sidebar
          |
          v
[API Gateway / BFF (Express)]
  ├─ Auth Module (JWT)
  ├─ Upload API (signed URL)
  ├─ Library API
  ├─ Chat API (streaming)
  └─ Webhook/Event API (processing status)
          |
          +------------------------------+
          |                              |
          v                              v
[PostgreSQL]                       [Object Storage (S3)]
(users, docs, pages, chunks,       (original PDFs, optional
jobs, chat history, refs)          rendered page artifacts)
          |
          v
[Queue: BullMQ/SQS]
          |
          v
[Document Processing Workers]
  ├─ PDF text extraction (pdf-parse)
  ├─ Page segmentation + chunking
  ├─ Embedding generation
  └─ Vector upsert + metadata enrichment
          |
          v
[Vector DB: Pinecone/Weaviate/Chroma]
          |
          v
[RAG Chat Service]
  ├─ Query rewrite / safety filters
  ├─ Hybrid retrieval (vector + keyword)
  ├─ Context builder w/ page refs
  └─ LLM answer generation (OpenAI/Claude)
```

### Deployment architecture (scalable)
- **Frontend**: Next.js on Vercel or containerized on Kubernetes.
- **API**: Node/Express stateless pods behind load balancer.
- **Workers**: Separate autoscaling worker deployment for ingestion.
- **Databases**:
  - PostgreSQL (managed, read replicas for analytics/reporting).
  - Vector DB managed service (Pinecone recommended for scale).
- **Storage**: S3 with private buckets + presigned URLs.
- **Queue**: SQS (cloud) or Redis/BullMQ (self-managed).
- **Observability**: OpenTelemetry + centralized logs + metrics dashboards.

### Data flow
1. User signs up/logs in and receives JWT.
2. User uploads PDF via presigned S3 URL.
3. API writes `document` row with `processing_status=queued`, enqueues job.
4. Worker downloads PDF, extracts per-page text, chunks text.
5. Worker generates embeddings and upserts chunks to vector DB with metadata (`docId`, `page`, `chunkId`, `userId`).
6. Reader loads PDF from secure URL and fetches processing/page metadata.
7. User asks question; chat service retrieves top-k chunks from that document only.
8. LLM answers with citations/page refs from retrieved metadata.

### Security model
- JWT auth + refresh tokens.
- Row-level authorization checks on all APIs (`userId` ownership).
- S3 bucket private, short-lived presigned URLs.
- Server-side mime validation + antivirus scan hook for uploads.
- Prompt injection mitigation by strict system prompt + context-only policy.
- PII-safe logging and secrets via managed secret store.

---

## 2) Recommended Folder Structure

```text
pdf-reader-app/
├─ apps/
│  ├─ web/                          # Next.js frontend
│  │  ├─ src/
│  │  │  ├─ app/
│  │  │  ├─ components/
│  │  │  │  ├─ reader/
│  │  │  │  ├─ chat/
│  │  │  │  ├─ library/
│  │  │  │  └─ auth/
│  │  │  ├─ features/
│  │  │  ├─ lib/
│  │  │  └─ hooks/
│  │  └─ public/
│  ├─ api/                          # Express API
│  │  ├─ src/
│  │  │  ├─ modules/
│  │  │  │  ├─ auth/
│  │  │  │  ├─ documents/
│  │  │  │  ├─ uploads/
│  │  │  │  ├─ chat/
│  │  │  │  └─ users/
│  │  │  ├─ middleware/
│  │  │  ├─ services/
│  │  │  ├─ adapters/
│  │  │  ├─ config/
│  │  │  └─ index.ts
│  └─ worker/                       # ingestion + embeddings workers
│     ├─ src/
│     │  ├─ jobs/
│     │  ├─ processors/
│     │  ├─ services/
│     │  └─ index.ts
├─ packages/
│  ├─ shared-types/
│  ├─ shared-config/
│  ├─ ui/
│  └─ eslint-config/
├─ infra/
│  ├─ terraform/
│  ├─ docker/
│  └─ k8s/
├─ docs/
│  ├─ system-architecture.md
│  ├─ api-spec.md
│  └─ runbooks/
└─ README.md
```

---

## 3) API Endpoints

### Auth
- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

### Uploads & Documents
- `POST /api/v1/uploads/presign`
  - Input: `{ fileName, mimeType, size }`
  - Output: `{ uploadUrl, key, expiresAt }`
- `POST /api/v1/documents`
  - Input: `{ title, storageKey }`
  - Creates document and queues processing.
- `GET /api/v1/documents`
  - List user library with processing status.
- `GET /api/v1/documents/:id`
  - Document details + processing state.
- `GET /api/v1/documents/:id/pages/:pageNumber`
  - Optional page text/highlight anchor map.
- `DELETE /api/v1/documents/:id`

### Chat (RAG)
- `POST /api/v1/chat/sessions`
  - Create session per document.
- `GET /api/v1/chat/sessions/:id/messages`
- `POST /api/v1/chat/sessions/:id/messages`
  - Input: `{ message }`
  - Output (stream): `{ answer, citations: [{page, chunkId, quote}] }`

### Processing webhooks/events (internal)
- `POST /internal/v1/documents/:id/processing-complete`
- `POST /internal/v1/documents/:id/processing-failed`

---

## 4) Database Schema (Relational + Vector)

### PostgreSQL tables
- `users`
  - `id (uuid, pk)`
  - `email (unique)`
  - `password_hash`
  - `created_at`, `updated_at`

- `documents`
  - `id (uuid, pk)`
  - `user_id (fk users.id)`
  - `title`
  - `storage_key`
  - `file_size`
  - `page_count`
  - `processing_status (queued|processing|ready|failed)`
  - `created_at`, `updated_at`

- `document_pages`
  - `id (uuid, pk)`
  - `document_id (fk documents.id)`
  - `page_number`
  - `char_count`
  - `text_excerpt`

- `document_chunks`
  - `id (uuid, pk)`
  - `document_id (fk documents.id)`
  - `page_number`
  - `chunk_index`
  - `content`
  - `token_count`
  - `vector_id` (id in vector DB)

- `chat_sessions`
  - `id (uuid, pk)`
  - `user_id`
  - `document_id`
  - `created_at`

- `chat_messages`
  - `id (uuid, pk)`
  - `session_id`
  - `role (user|assistant|system)`
  - `content`
  - `citations_json`
  - `created_at`

- `processing_jobs`
  - `id (uuid, pk)`
  - `document_id`
  - `status`
  - `error_message`
  - `attempt`
  - `started_at`, `finished_at`

### Vector DB record metadata
- `vector_id`
- `document_id`
- `user_id`
- `page_number`
- `chunk_index`
- `text`
- `token_count`

**Query filter must include:** `user_id` and `document_id`.

---

## 5) Frontend Component Structure

### Routes
- `/auth/login`, `/auth/signup`
- `/library`
- `/reader/[documentId]`

### Core components
- `AuthForm`
- `LibraryGrid`
- `UploadDropzone`
- `DocumentCard`
- `PdfReaderShell`
  - `Toolbar`
  - `PageViewport`
  - `TextLayer`
  - `CitationHighlightLayer`
- `ChatSidebar`
  - `MessageList`
  - `MessageInput`
  - `CitationChip`

### State strategy
- React Query for server state (documents/messages/status).
- Lightweight local state (Zustand/Context) for reader UI controls.
- SSE/WebSocket or fetch streaming for chat responses.

---

## 6) Implementation Roadmap

### Phase 1 — Foundation
- Monorepo setup + linting + type safety.
- Auth module (JWT, protected routes).
- Library and upload flow with S3 presigned URLs.

### Phase 2 — Processing pipeline
- Queue + worker service.
- PDF parsing with per-page extraction.
- Chunking strategy (e.g., 500–800 tokens, overlap 80–120).
- Embeddings + vector upsert.

### Phase 3 — RAG chat MVP
- Retrieval filtered by `user_id` + `document_id`.
- Prompt template enforcing context-only answers.
- Citations in response payload.
- Reader + chat sidebar integration.

### Phase 4 — UX refinement
- Click citation => jump to page + highlight quoted text.
- Streaming responses and optimistic UI.
- Better empty/error states and retry flows.

### Phase 5 — Production hardening
- Observability dashboards + SLOs.
- Rate limits, abuse protection, audit logs.
- Background reindexing/versioned embeddings.

---

## 7) Performance Optimization Strategies

### Ingestion pipeline
- Async queue decouples upload from processing latency.
- Batch embedding requests to reduce API overhead.
- Parallel page extraction for large PDFs (bounded concurrency).

### Retrieval + chat latency
- Pre-filter vectors by `document_id`, `user_id`.
- Use top-k + reranking only when needed.
- Cache document-level retrieval summaries for repeated queries.
- Stream model output token-by-token.

### Frontend performance
- Virtualized page rendering for long PDFs.
- Lazy-load pages and thumbnails.
- Debounce chat input operations and avoid rerender storms.

### Scalability patterns
- Stateless API pods with horizontal autoscaling.
- Separate autoscaling policies for API and worker queues.
- Read replicas for heavy dashboard reads.
- Circuit breakers/fallbacks for model/vector provider outages.

### Reliability / quality
- Idempotent job processing with dedupe keys.
- Dead-letter queue for failed processing jobs.
- Trace IDs across upload -> processing -> chat request path.
- Regression tests for chunking and citation accuracy.

---

## Recommended Tech Choices (pragmatic default)
- **Frontend**: Next.js App Router + React Query + Tailwind.
- **Backend**: Express + TypeScript + Zod validation.
- **Queue**: BullMQ (Redis) for simplicity; SQS at larger scale.
- **DB**: PostgreSQL + Prisma.
- **Vector DB**: Pinecone (managed, strong operational simplicity).
- **AI**: OpenAI text-embedding model + GPT/Claude answer model.
- **Storage**: S3 + CloudFront private access patterns.

This architecture gives clean module boundaries and an incremental path from MVP to enterprise-grade scale without major rewrites.
