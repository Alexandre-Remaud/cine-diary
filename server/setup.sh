#!/bin/bash
# Prepares a new Ubuntu server to host several sites. Can be run again at any time.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)

[ "$(id -u)" = 0 ] || { echo "Run it with sudo" >&2; exit 1; }
# shellcheck source=/dev/null
. /etc/os-release
[ "$ID" = ubuntu ] || { echo "Made for Ubuntu, not $ID" >&2; exit 1; }

# Passwords are turned off below: without a key, the server would be out of reach
user=${SUDO_USER:-root}
home=$(getent passwd "$user" | cut -d: -f6)
if [ "$user" = root ] || ! grep -qE '^(ssh|ecdsa|sk)-' "$home/.ssh/authorized_keys" 2>/dev/null; then
  echo "Log in as a normal user with an SSH key first (ssh-copy-id), then run it with sudo" >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq docker.io docker-compose-v2 ufw unattended-upgrades restic curl jq

echo '== SSH: keys only, never as root'
# The first value read wins: this file must come before the one of the hosting provider
cat > /etc/ssh/sshd_config.d/00-keys-only.conf <<'CONF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
CONF
mkdir -p /run/sshd
sshd -t
systemctl try-reload-or-restart ssh

echo '== Firewall: SSH and the web only'
ufw default deny incoming
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443
ufw --force enable

echo '== Security updates every night, with a restart when one needs it'
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
CONF
cat > /etc/apt/apt.conf.d/52restart <<'CONF'
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
CONF

echo '== Docker and Caddy'
systemctl enable --now docker
if [ ! -e /etc/docker/daemon.json ]; then
  mkdir -p /etc/docker
  echo '{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" } }' \
    > /etc/docker/daemon.json
  systemctl restart docker
fi
# With IPv6, else all its visitors would come from the same address for the rate limits
docker network inspect web >/dev/null 2>&1 || docker network create --ipv6 web
mkdir -p /srv/sites /srv/caddy/etc/sites
cp "$here/caddy/compose.yaml" /srv/caddy/
cp "$here/caddy/etc/Caddyfile" /srv/caddy/etc/
docker compose --project-directory /srv/caddy up -d

echo '== The site command and its timers'
install -m 755 "$here/site" /usr/local/bin/site
timer() { # name, command, schedule
  printf '[Unit]\nAfter=docker.service network-online.target\nWants=network-online.target\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/site %s\n' "$2" \
    > "/etc/systemd/system/$1.service"
  printf '[Timer]\nOnCalendar=%s\nRandomizedDelaySec=20\n[Install]\nWantedBy=timers.target\n' "$3" \
    > "/etc/systemd/system/$1.timer"
}
timer site-update update '*:0/2'
timer site-backup backup '*:15'
timer site-watch watch '*:*'
timer site-upkeep upkeep '05:00'
systemctl daemon-reload
systemctl enable --now site-update.timer site-backup.timer site-watch.timer \
  site-upkeep.timer

echo 'Ready. Keep this session open, and check that a new one still opens with your key.'
