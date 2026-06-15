#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> Starting ChromaDB..."
docker compose up -d

echo "==> Waiting for ChromaDB to be ready..."
sleep 3

echo "==> Starting backend..."
cd "$ROOT/backend"
npm install --legacy-peer-deps
node src/server.js &
BACKEND_PID=$!

echo "==> Starting frontend..."
cd "$ROOT/frontend"
npm install --legacy-peer-deps
npm run dev

# If frontend exits (e.g. Ctrl+C), also stop the backend
kill $BACKEND_PID 2>/dev/null || true
