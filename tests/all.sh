#!/bin/bash
# Every check of the admin site, in two lanes side by side. Usage: bash tests/all.sh
cd "$(dirname "$0")/.." || exit 2
out=$(mktemp -d)
lane() { # name, then the tests, each with its arguments
  local name=$1 t log; shift
  for t in "$@"; do
    log="$out/$t"
    if node tests/$t > "$log" 2>&1; then echo "passed  $t"; else echo "FAILED  $t"; sed "s/^/  [$t] /" "$log"; echo "$t" >> "$out/failed-$name"; fi
  done
}
lane laptop parts.js draws.js pages.js {site,teams,clear,send,finance,twin,person,view,team}.js\ laptop &
lane phone app.js {site,teams,clear,send,finance,twin,person,view,team}.js\ phone &
wait
if compgen -G "$out/failed-*" > /dev/null; then echo; echo 'Failed:'; cat "$out"/failed-*; exit 1; fi
echo 'all passed'
