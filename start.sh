#!/bin/sh
# Run prisma db push to ensure schema is synced, then start the server
npx prisma db push --skip-generate
node server.js
