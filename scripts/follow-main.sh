#!/usr/bin/env bash
# Keeps a local checkout on the latest `main` and runs `bun dev` from it.
# Every INTERVAL seconds it fetches origin; when main moved it fast-forwards, reinstalls
# dependencies if bun.lock changed, and restarts `bun dev`. Run it from the checkout:
#   scripts/follow-main.sh            (checks every 10 s)
#   INTERVAL=30 scripts/follow-main.sh --port 4800   (extra arguments go to `bun dev`)
# It only fast-forwards: with local changes or a diverged branch it says so and waits.
set -u
cd "$(dirname "$0")/.."
INTERVAL="${INTERVAL:-10}"
BRANCH="${BRANCH:-main}"
dev_pid=""

stop_dev() {
  if [ -n "$dev_pid" ] && kill -0 "$dev_pid" 2>/dev/null; then
    kill "$dev_pid" 2>/dev/null
    # `bun dev` starts children: stop them too so the port is free again.
    pkill -P "$dev_pid" 2>/dev/null
    wait "$dev_pid" 2>/dev/null
  fi
  dev_pid=""
}

start_dev() {
  bun dev "$@" &
  dev_pid=$!
}

trap 'stop_dev; exit 0' INT TERM

git checkout -q "$BRANCH" || { echo "Cannot switch to $BRANCH."; exit 1; }
git pull -q --ff-only origin "$BRANCH" || echo "Could not fast-forward now; starting from what is here."
bun install --frozen-lockfile
echo "Following origin/$BRANCH at $(git rev-parse --short HEAD). Press Ctrl+C to stop."
start_dev "$@"

while true; do
  sleep "$INTERVAL"
  git fetch -q origin "$BRANCH" 2>/dev/null || continue
  local_sha=$(git rev-parse HEAD)
  remote_sha=$(git rev-parse "origin/$BRANCH")
  [ "$local_sha" = "$remote_sha" ] && continue
  if ! git merge -q --ff-only "origin/$BRANCH" 2>/dev/null; then
    echo "origin/$BRANCH moved but it cannot be fast-forwarded (local changes or commits). Waiting."
    continue
  fi
  echo "New commit $(git rev-parse --short HEAD): $(git log -1 --format=%s)"
  if ! git diff --quiet "$local_sha" HEAD -- bun.lock; then
    echo "bun.lock changed: installing."
    bun install --frozen-lockfile
  fi
  stop_dev
  AGENTCONTROL_NO_OPEN=1 start_dev "$@"
done
