#!/bin/sh
# Default DATABASE_URL if not set
export DATABASE_URL="${DATABASE_URL:-file:/app/data/audio.db}"
# Ensure data directory exists
mkdir -p /app/data /app/uploads 2>/dev/null || true
# Run prisma db push to ensure schema is synced, then start the server
npx prisma db push --skip-generate
node server.js
