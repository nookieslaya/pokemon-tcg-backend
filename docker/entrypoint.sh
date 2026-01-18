#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS:-1}" = "1" ]; then
  attempts="${DB_WAIT_ATTEMPTS:-10}"
  delay="${DB_WAIT_DELAY_MS:-3}"
  count=1

  echo "Running Prisma migrations..."
  until npx prisma migrate deploy; do
    if [ "$count" -ge "$attempts" ]; then
      echo "Migrations failed after ${attempts} attempts." >&2
      exit 1
    fi
    echo "Database not ready (attempt ${count}/${attempts}), retrying in ${delay}s..."
    count=$((count + 1))
    sleep "$delay"
  done
fi

exec node src/server.js
