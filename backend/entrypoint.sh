#!/bin/sh
i=0
until alembic upgrade head; do
  i=$(expr $i + 1)
  if [ $i -ge 60 ]; then
    echo "alembic failed after retries"
    exit 1
  fi
  echo "DB not ready – retrying alembic in 2s (attempt $i)"
  sleep 2
done
uvicorn app.main:app --host 0.0.0.0 --port 8000