#!/usr/bin/env bash
# F0-TC-01: import headless phải thoát 0 và log không có ERROR (bỏ qua dòng từ addons/).
set -u
cd "$(dirname "$0")/.."
: "${GODOT_BIN:?Hay dat GODOT_BIN tro toi Godot 4.8}"
# Lần đầu import sinh .translation/.ctex; chạy hai lần để lần đo là trạng thái ổn định.
"$GODOT_BIN" --headless --path . --import > /dev/null 2>&1
log=$("$GODOT_BIN" --headless --path . --import 2>&1)
code=$?
errors=$(grep -a "ERROR" <<< "$log" | grep -v "addons/" || true)
if [ "$code" -ne 0 ] || [ -n "$errors" ]; then
  echo "LOI: import (ma $code):" >&2
  echo "$errors" >&2
  exit 1
fi
echo "OK: import sach"
