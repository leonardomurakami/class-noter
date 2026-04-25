#!/bin/sh
set -e

echo "Applying database schema via Prisma..."
npx prisma db push --accept-data-loss

echo "Starting NGINX reverse proxy..."
nginx

echo "Starting Next.js Server..."
exec npm start
