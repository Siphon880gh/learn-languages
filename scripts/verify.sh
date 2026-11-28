#!/usr/bin/env bash
# Full local check: PHP lint on 7.4 and 8.x, unit tests, data check, and the browser smoke on 7.4 and 8.x.
# Override the PHP list with PHP_BINS="/path/php7:/path/php8".
set -euo pipefail
cd "$(dirname "$0")/.."

DEFAULT_BINS="/Applications/MAMP/bin/php/php7.4.33/bin/php:/Applications/MAMP/bin/php/php8.1.13/bin/php:/Applications/MAMP/bin/php/php8.2.0/bin/php:$(command -v php || true)"
IFS=':' read -r -a BINS <<< "${PHP_BINS:-$DEFAULT_BINS}"

found=()
for bin in "${BINS[@]}"; do
  [ -n "$bin" ] && [ -x "$bin" ] || continue
  v=$("$bin" -r 'echo PHP_VERSION;')
  echo "== php -l on PHP $v"
  for f in index.php lib/*.php tests/*.php; do "$bin" -l "$f" >/dev/null; done
  echo "   ok"
  found+=("$bin")
done
[ "${#found[@]}" -gt 0 ] || { echo "no PHP found"; exit 1; }

echo "== data check"
node scripts/build-data.mjs --check

echo "== unit tests"
PHP_BINS="$(IFS=:; echo "${found[*]}")" npm test --silent

first="${found[0]}"
last="${found[${#found[@]}-1]}"
echo "== browser smoke on $("$first" -r 'echo PHP_VERSION;')"
PHP_BIN="$first" node scripts/smoke.mjs
if [ "$last" != "$first" ]; then
  echo "== browser smoke on $("$last" -r 'echo PHP_VERSION;')"
  PHP_BIN="$last" node scripts/smoke.mjs
fi
echo "== all checks passed"
