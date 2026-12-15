#!/usr/bin/env bash
# Chạy gdUnit4 headless trên một thư mục res:// (mặc định res://tests).
# Khác runtest.sh: thoát khác 0 nếu không có test nào chạy (gdUnit4 trả 0 trong ca đó).
set -u
cd "$(dirname "$0")/.."
: "${GODOT_BIN:?Hay dat GODOT_BIN tro toi Godot 4.8}"
target="${1:-res://tests}"
rm -rf reports
# --fixed-fps 60: mỗi frame = đúng 1 tick vật lý (1/60 s), chạy nhanh hơn thời gian thật và tất định.
./addons/gdUnit4/runtest.sh --headless --ignoreHeadlessMode --fixed-fps 60 --add "$target"
code=$?
xml=$(ls -d reports/report_*/results.xml 2>/dev/null | tail -1)
if [ "$code" -eq 0 ]; then
  if [ -z "$xml" ] || ! grep -Eq '<testsuites [^>]*tests="[1-9]' "$xml"; then
    echo "run_tests: khong co test nao chay hoac thieu JUnit XML" >&2
    exit 2
  fi
fi
exit "$code"
