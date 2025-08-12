#!/usr/bin/env bash
set -euo pipefail

mode="${1:-exec}"

case "$mode" in
  exec) docker-compose exec backend pytest -q ;;
  run)  docker-compose run --rm backend pytest -q ;;
  local) (cd backend && pytest -q) ;;
  *) echo "Usage: scripts/test.sh [exec|run|local]"; exit 1 ;;
esac