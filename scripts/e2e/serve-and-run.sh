#!/bin/bash
# usage: run.sh script.py args...   (serves ./out on :8123 for the duration)
cd "$(dirname "$0")/../../out" && python3 -m http.server 8123 >/dev/null 2>&1 &
SP=$!; sleep 1; python3 "$@"; kill $SP 2>/dev/null
