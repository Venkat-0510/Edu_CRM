#!/usr/bin/env bash

# Exit on error
set -e

echo "Seeding the database..."
npx prisma db seed
echo "Seeding completed successfully."