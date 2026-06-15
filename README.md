# Resume Screener

AI-powered resume screening using Google Gemini + ChromaDB for semantic search.

## Stack

- **Backend**: Node.js, Express
- **AI**: Google Gemini 2.0 Flash (analysis) + Gemini Embeddings (vector search)
- **Vector DB**: ChromaDB (via Docker)
- **File Parsing**: pdf-parse (PDF), mammoth (DOCX), fs (TXT)
- **Frontend**: React + Vite

## Prerequisites

- Node.js 18+
- Docker (for ChromaDB)
- A Google AI API key — get one at [aistudio.google.com](https://aistudio.google.com)

## Setup

**1. Clone and configure environment**

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and add your key:

```
GOOGLE_API_KEY=your_key_here
```

**2. Start everything**

```bash
bash start.sh
```

This will:
- Start ChromaDB in Docker on port 8000
- Install backend dependencies and start the API server
- Install frontend dependencies and start the dev server

## URLs

| Service  | URL                       |
|----------|---------------------------|
| Frontend | http://localhost:5173      |
| API      | http://localhost:3001      |
| ChromaDB | http://localhost:8000      |

## API Reference

### `POST /api/analyze`

Upload a resume and analyze it against a job description.

**Form data:**
- `resume` — PDF, DOCX, or TXT file
- `jobDescription` — plain text job description

**Response:**
```json
{
  "candidateName": "john_doe",
  "score": 82,
  "analysis": "## Candidate Profile Summary\n..."
}
```

### `GET /api/analyses`

List all stored candidate analyses (deduplicated by candidate name).

### `POST /api/query`

Semantic search over stored analyses.

**Body:**
```json
{ "question": "React developer with 3+ years and TypeScript experience" }
```

### `GET /health`

Health check — returns `{ "status": "ok" }`.
