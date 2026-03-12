# AI PDF Library

Production-ready starter for a PDF library with RAG chat:
- Frontend: Next.js + React + Tailwind
- Backend: Node.js + Express
- Database: PostgreSQL
- Vector DB: Pinecone
- AI: OpenAI
- PDF parsing: pdf-parse
- Auth: JWT

## Project Structure

```text
ai-pdf-library/
├── frontend
├── backend
├── database
├── scripts
└── .env.example
```

## 1) Setup

1. Copy envs:
   ```bash
   cp .env.example .env
   ```
2. Create PostgreSQL database and run schema:
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   ```

## 2) Run backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on `http://localhost:4000`.

## 3) Run frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`.

## API Endpoints
- `POST /auth/signup`
- `POST /auth/login`
- `POST /upload`
- `GET /documents`
- `POST /chat`

## Notes
- `POST /upload` accepts a PDF file and stores metadata/content in PostgreSQL and vectors in Pinecone.
- `POST /chat` is RAG-based and restricted by `user_id` + `document_id` filters.
- For local-only storage, uploads are written under `backend/uploads`.
