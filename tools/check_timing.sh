#!/usr/bin/env bash
# F0-TC-29 (NFR1): tổng thời gian các testsuite trong JUnit XML mới nhất phải < 60 giây.
set -u
cd "$(dirname "$0")/.."
xml=$(ls -d reports/report_*/results.xml 2>/dev/null | tail -1)
[ -n "$xml" ] || { echo "Khong co JUnit XML trong reports/" >&2; exit 1; }
total=$(grep -oE '<testsuite [^>]*time="[0-9.]+"' "$xml" | grep -oE 'time="[0-9.]+"' | grep -oE '[0-9.]+' | paste -sd+ - | bc)
echo "Tong thoi gian test: ${total}s"
awk -v t="$total" 'BEGIN{exit !(t<60)}'
