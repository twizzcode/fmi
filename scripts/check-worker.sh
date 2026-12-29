#!/usr/bin/env bash
set -euo pipefail

base=${1:-https://fmiunnes.com}
admin=${2:-}
curl -fsS --max-time 30 "$base/" >/dev/null
curl -fsS --max-time 30 "$base/berita" >/dev/null
curl -fsS --max-time 30 "$base/galeri-fmiunnes" >/dev/null
curl -fsS --max-time 30 "$base/api/auth/get-session" | grep -qx 'null'
for _ in 1 2 3; do
  status=$(curl -sS --max-time 30 -o /dev/null -w '%{http_code}' "$base/api/news/worker-smoke-check-missing")
  test "$status" = 404
done
status=$(curl -sS --max-time 30 -X POST -o /dev/null -w '%{http_code}' "$base/api/admin/storage/upload")
test "$status" = 401
if [[ -n "$admin" ]]; then
  redirect=$(curl -sS --max-time 30 -o /dev/null -w '%{redirect_url}' "$admin/")
  [[ "$redirect" == 'https://fmiunnes.com/login?redirectTo='* ]]
fi
printf '%s\n' 'Worker smoke checks passed.'
