#!/bin/bash
# Loses a server and gets its data back, with the real `site` command. It writes in /srv and /etc:
# only for the throwaway machines of the CI.
# Usage: sudo CI=true IMAGE=cinediary server/test-recovery.sh
set -euo pipefail
cd "$(dirname "$0")"

if [ "${CI:-}" != true ] || [ -e /srv/sites ]; then
  echo 'Only on a new machine of the CI' >&2
  exit 1
fi
REGISTRY=localhost:5555
dir=/srv/sites/cinediary

apt-get install -yq restic >/dev/null
docker run -d --name registry -p 127.0.0.1:5555:5000 registry:2 >/dev/null
docker tag "${IMAGE:-cinediary}" "$REGISTRY/cinediary:main"
docker push -q "$REGISTRY/cinediary:main"

# What setup.sh does, without the settings of the machine
install -m 755 site /usr/local/bin/site
docker network create web >/dev/null
mkdir -p /srv/sites /srv/caddy/etc/sites
cp caddy/compose.yaml /srv/caddy/
cp caddy/etc/Caddyfile /srv/caddy/etc/
# Nobody visits it, and the machines of the CI already use the port 443
printf 'services:\n  caddy:\n    ports: !reset []\n' > /srv/caddy/compose.override.yaml
docker compose --project-directory /srv/caddy up -d --wait

from=$(mktemp -d)
cp cinediary/* "$from/"
echo "$REGISTRY/cinediary:main" > "$from/image"
add() { sed 's/.*/unused/' "$from/env.example" | site add cinediary cinediary.localhost "$from"; }
app() { docker exec cinediary-app-1 "$@"; }
count() { site run cinediary count | grep '^users '; }

add
app node -e "
  require('better-sqlite3')('/data/cinediary.db')
    .prepare('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)')
    .run('a@test.fr', 'unused', 0)"
# The app makes a copy when it starts
docker restart cinediary-app-1 >/dev/null
for _ in {1..30}; do
  [ ! -e "$dir/backups/.last-success" ] || break
  sleep 1
done

printf '%s\n' RESTIC_REPOSITORY=/srv/storage RESTIC_PASSWORD=unused > /etc/restic.env
RESTIC_PASSWORD=unused restic init --repo /srv/storage
site backup

echo '== The copy is restored next to the site, and nothing is left of it'
site restore-test cinediary
[ "$(count)" = 'users 1' ]
if ls -d /srv/restore-test.* 2>/dev/null || docker ps -a --format '{{.Names}}' | grep restore-test; then
  echo 'The second site was not removed' >&2
  exit 1
fi

echo '== The server is lost, and installed again'
docker rm -f cinediary-app-1 >/dev/null
mv "$dir" /srv/lost
add
[ "$(count)" = 'users 0' ]
# Must not send the copy of an empty database
site backup
site recover cinediary
site restore cinediary "$(basename "$(ls "$dir"/backups/*.db)")"
[ "$(count)" = 'users 1' ]
echo 'The account is back'
