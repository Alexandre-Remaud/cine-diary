#!/bin/bash
# Runs the browser tests on the production image behind Caddy, as on the server, with an empty
# database and a fake TMDB. HTTPS is needed: the browser refuses the session cookie without it.
# Usage: IMAGE=cinediary cypress/run.sh [open]
set -euo pipefail
cd "$(dirname "$0")/.."

NAME=cinediary-e2e
PORT=5011
TMDB_PORT=5012
URL=https://localhost:$PORT

cleanup() {
  local status=$?
  [ "$status" = 0 ] || docker logs "$NAME" || true
  kill "$tmdb" 2>/dev/null || true
  docker rm -fv "$NAME" "$NAME-caddy" >/dev/null 2>&1 || true
  docker network rm "$NAME" >/dev/null 2>&1 || true
}
PORT=$TMDB_PORT node cypress/fake-tmdb.mjs &
tmdb=$!
trap cleanup EXIT

docker network create "$NAME" >/dev/null
# With the same restrictions as in server/cinediary/compose.yaml
docker run -d --name "$NAME" --network "$NAME" --network-alias cinediary \
  --add-host host.docker.internal:host-gateway \
  -e TMDB_API_KEY=unused -e "TMDB_API_URL=http://host.docker.internal:$TMDB_PORT" \
  -e "APP_URL=$URL" \
  -v /data -v /backups --read-only --tmpfs /tmp --cap-drop ALL \
  --security-opt no-new-privileges:true "${IMAGE:-cinediary}" >/dev/null
# Caddy makes its own certificate for localhost
docker run -d --name "$NAME-caddy" --network "$NAME" -p "127.0.0.1:$PORT:$PORT" \
  -e "CADDYFILE=$(sed "s#^HOST#$URL#" ../server/cinediary/site.caddy)" caddy:2 \
  sh -c 'echo "$CADDYFILE" > /etc/caddy/Caddyfile && exec caddy run --config /etc/caddy/Caddyfile' \
  >/dev/null

for _ in {1..60}; do
  health=$(docker inspect -f '{{.State.Health.Status}}' "$NAME")
  [ "$health" != healthy ] || break
  sleep 1
done
[ "$health" = healthy ] || { echo 'The app does not start' >&2; exit 1; }

CYPRESS_BASE_URL=$URL
CYPRESS_INVITATION=$(docker exec "$NAME" node dist/invite.js | grep '^https')
export CYPRESS_BASE_URL CYPRESS_INVITATION
pnpm exec cypress "${1:-run}" --e2e
