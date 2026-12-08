#!/bin/sh
set -eu
mkdir -p /data/files /data/state
if [ ! -f /data/files/.seeded ] && [ -f /app/seed.enc ]; then
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
    -in /app/seed.enc -out /tmp/seed.tgz -pass env:WORKSPACE_AUTH_PASSWORD
  tar -xzf /tmp/seed.tgz -C /data/files
  rm -f /tmp/seed.tgz
  touch /data/files/.seeded
fi
if [ -f /app/screenshot-intake.enc ]; then
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
    -in /app/screenshot-intake.enc -out /tmp/screenshot-intake.json -pass env:WORKSPACE_AUTH_PASSWORD
  SCREENSHOT_INTAKE_JSON=/tmp/screenshot-intake.json python /app/screenshot_intake.py || echo "LinkedIn screenshot intake migration skipped" >&2
  rm -f /tmp/screenshot-intake.json
fi
exec python hosted.py
