#!/usr/bin/env sh
set -eu

pnpm install --frozen-lockfile
rm -f .antelope/dev.json

backend=
frontend=

stop() {
  trap '' INT TERM
  for pid in $backend $frontend; do
    kill "$pid" 2>/dev/null || true
  done
  wait
  exit "$1"
}
trap 'stop 0' INT TERM

./node_modules/.bin/ajs project run -w &
backend=$!

backend_ready() {
  node -e 'const [{ port }] = require("./.antelope/dev.json").servers.api.endpoints; fetch(`http://127.0.0.1:${port}/`).then((r) => process.exit(r.status === 503 ? 1 : 0), () => process.exit(1))'
}

until [ -f .antelope/dev.json ] && backend_ready; do
  kill -0 "$backend" 2>/dev/null || exit 1
  sleep 1
done

./node_modules/.bin/ajs dms dev &
frontend=$!

while kill -0 "$backend" 2>/dev/null && kill -0 "$frontend" 2>/dev/null; do
  sleep 1
done
echo "The backend or the dashboard exited, so the container stops." >&2
stop 1
