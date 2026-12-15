#!/usr/bin/env bash
# F0-TC-23: runner phải trả mã khác 0 khi có test đỏ. Script trả 0 nếu đúng như vậy.
set -u
cd "$(dirname "$0")/.."
: "${GODOT_BIN:?Hay dat GODOT_BIN tro toi Godot 4.8}"
./tools/run_tests.sh res://tools/fixtures/failing_test > /dev/null 2>&1
code=$?
rm -rf reports
if [ "$code" -ne 0 ]; then
  echo "OK: runner phat hien test do (ma thoat $code)"
  exit 0
fi
echo "LOI: runner tra 0 tren fixture test do" >&2
exit 1
