#!/usr/bin/env bash
# Downloads CC-CEDICT (CC BY-SA 4.0, MDBG) into .tmp/ for the build. Not committed; only derived glosses are.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .tmp
curl -fsSL -o .tmp/cedict_1_0_ts_utf-8_mdbg.txt.gz https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz
ls -l .tmp/cedict_1_0_ts_utf-8_mdbg.txt.gz
