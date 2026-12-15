#!/usr/bin/env bash
# The ship gate: run before any hosting or POSTING.md; paste its output in the reply. Exit 1 = do not ship.
# Picture checks include sharp/blocky/banded per shot (scripts/sharp_check.py against the posted Shamshan v5), Love Dec 16.
exec python3 "$(cd "$(dirname "$0")/.." && pwd)/scripts/ship_gate.py" "$@"
