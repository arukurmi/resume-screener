# Resume Screener

AI-powered resume screening using Google Gemini + ChromaDB for semantic search.

## Stack

- **Backend**: Node.js, Express
- **AI**: Google Gemini 1.5 Flash (analysis) + Gemini Embeddings (vector search)
- **Vector DB**: ChromaDB (via Docker)
- **File Parsing**: pdf-parse (PDF), mammoth (DOCX)

## Setup

### 1. Start ChromaDB

```bash
docker-compose up -d
```

### 2. Install dependencies

```bash
cd backend
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Add your GOOGLE_API_KEY
```

### 4. Run the backend

```bash
npm run dev
```

Server starts on `http://localhost:3001`.

## API

### `POST /api/analysis/upload`

Upload resumes and analyze against a job description.

**Form fields:**
- `resumes` — one or more PDF/DOCX files (max 20)
- `jobDescription` — plain text job description

**Response:**
```json
{
  "results": [
    {
      "filename": "john_doe.pdf",
      "analysis": {
        "score": 82,
        "skills_match": ["React", "Node.js", "TypeScript"],
        "missing_skills": ["GraphQL"],
        "experience_years": 4,
        "summary": "Strong frontend candidate with relevant stack experience.",
        "recommendation": "Strong Fit"
      }
    }
  ]
}
```

### `POST /api/query`

Semantic search over stored resumes.

**Body:**
```json
{ "query": "senior React developer with TypeScript", "topK": 5 }
```

### `GET /api/query/all`

List all stored resumes.

### `GET /health`

Health check.
