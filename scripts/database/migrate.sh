#!/usr/bin/env bash

# Exit on error
set -e

echo "Starting database migration..."

if [ "$NODE_ENV" = "production" ]; then
  echo "Running in production mode. Applying migrations..."
  npx prisma migrate deploy
else
  echo "Running in development mode. Running migrations..."
  npx prisma migrate dev
fi

echo "Database migration completed successfully."
