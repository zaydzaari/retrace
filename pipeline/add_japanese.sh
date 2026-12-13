#!/usr/bin/env bash
# After 01b_commons.py has downloaded: filter the new Japanese photos, append them, analyse only the new ones,
# rebuild the benchmark memories and re-run the benchmark. Existing photos keep their numbers.
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONIOENCODING=utf-8
PY=.venv/Scripts/python.exe
echo "== filter"; ONLY=commons SUFFIX=_commons KEEP=99999 $PY -u 02_filter.py
echo "== merge";  CAP=${CAP:-2000} $PY -u 02c_merge.py
echo "== analyse"; $PY -u 03_analyze.py
echo "== memories"; $PY -u 04_memories.py
cd ../web
echo "== benchmark"; npm run bench
echo "== example candidates (Japanese)"; SRC=wc npx tsx src/bench/pickExample.ts | head -40
echo "== all done"
