#!/usr/bin/env bash
# F0-TC-31 (BR6): .godot-version là nguồn duy nhất của phiên bản Godot.
set -u
cd "$(dirname "$0")/.."
ver=$(tr -d '[:space:]' < .godot-version)
mm=$(grep -oE '^[0-9]+\.[0-9]+' <<< "$ver")
[ -n "$mm" ] || { echo "LOI: .godot-version khong hop le: '$ver'" >&2; exit 1; }
feat=$(grep -E '^config/features=' project.godot | grep -oE '"[0-9]+\.[0-9]+"' | tr -d '"' | head -1)
if [ "$feat" != "$mm" ]; then
  echo "LOI: config/features='$feat' khac major.minor cua .godot-version='$mm'" >&2
  exit 1
fi
ci=.github/workflows/ci.yml
if [ -f "$ci" ]; then
  grep -q '\.godot-version' "$ci" || { echo "LOI: $ci khong tham chieu .godot-version" >&2; exit 1; }
  if grep -qE "[^0-9.]${ver//./\\.}([^0-9]|$)|godot[-_ ]version: *['\"]?[0-9]" "$ci"; then
    echo "LOI: $ci chep cung so phien ban Godot" >&2
    exit 1
  fi
else
  echo "LUU Y: chua co $ci, phan kiem CI se chay sau T6" >&2
fi
echo "OK: phien ban khop ($ver)"
