#!/usr/bin/env bash
# F0-TC-24/25: lint src/ và tests/ phải sạch; fixture sai quy ước phải bị bắt (mã khác 0).
set -u
cd "$(dirname "$0")/.."
lint=".venv/bin/gdlint"
fmt=".venv/bin/gdformat"
[ -x "$lint" ] && [ -x "$fmt" ] || { echo "Chua cai gdtoolkit: python3.11 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt" >&2; exit 1; }
dirs=()
for d in src tests; do [ -d "$d" ] && dirs+=("$d"); done
"$lint" "${dirs[@]}" || { echo "LOI: gdlint tren src/tests" >&2; exit 1; }
"$fmt" --check "${dirs[@]}" || { echo "LOI: gdformat --check tren src/tests" >&2; exit 1; }
out=$("$lint" tools/fixtures/lint_bad.gd 2>&1)
if [ $? -eq 0 ] || ! grep -q "function-name" <<< "$out"; then
  echo "LOI: gdlint khong bat dung loi function-name tren fixture lint_bad.gd:" >&2
  echo "$out" >&2
  exit 1
fi
echo "OK: lint sach, fixture bi bat dung mong doi"
