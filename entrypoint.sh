#!/bin/sh
set -e

# 1. Create target folder if missing
mkdir -p /app/data

# 2. Copy the seed DB ONLY if no DB exists yet in the volume
if [ ! -f /app/data/dashmyb.db ]; then
  echo "=> No database found in volume. Copying seed database..."
  cp /app/db-seed/dashmyb.db /app/data/dashmyb.db
  echo "=> Database successfully seeded!"
else
  echo "=> Existing database found in volume. Skipping seed."
fi

# 3. Start the Next.js server
exec "$@"
