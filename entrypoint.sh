#!/bin/sh
set -e

case "${DATABASE_URL:-}" in
  *[![:space:]]*) exec "$@" ;;
esac

mkdir -p /app/data

if [ ! -f /app/data/dashmyb.db ]; then
  # Publish a complete seed file without overwriting a database another startup created.
  seed=$(mktemp /app/data/.dashmyb-seed.XXXXXX)
  trap 'rm -f "$seed"' EXIT
  cp /app/db-seed/dashmyb.db "$seed"
  if ln -T "$seed" /app/data/dashmyb.db 2>/dev/null; then
    echo "=> Database successfully seeded!"
  elif [ ! -f /app/data/dashmyb.db ]; then
    echo "=> Could not initialize /app/data/dashmyb.db" >&2
    exit 1
  fi
  rm -f "$seed"
  trap - EXIT
fi

exec "$@"
