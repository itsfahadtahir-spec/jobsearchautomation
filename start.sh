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
exec python hosted.py
