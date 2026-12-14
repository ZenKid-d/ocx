#!/usr/bin/env bash
# Updates packaging/aur for a released ocx version: rewrites pkgver and both
# architecture checksums from the GitHub release archives.
set -euo pipefail

VERSION="${1:?usage: update.sh <version, e.g. 2.5.1-ocx.2>}"
cd "$(dirname "$0")"

PKGVER="${VERSION//-/_}"
BASE="https://github.com/ZenKid-d/ocx/releases/download/v${VERSION}"

hash() {
  local asset="$1"
  local file
  file="$(mktemp)"
  curl -fsSL -o "$file" "$BASE/$asset"
  sha256sum "$file" | cut -d' ' -f1
  rm -f "$file"
}

X64="$(hash ocx-linux-x64.tar.gz)"
ARM64="$(hash ocx-linux-arm64.tar.gz)"

python3 - "$VERSION" "$PKGVER" "$X64" "$ARM64" <<'PY'
import re
import sys
from pathlib import Path

version, pkgver, x64, arm64 = sys.argv[1:5]
pkgbuild = Path("PKGBUILD")
text = pkgbuild.read_text()
text = re.sub(r"^_pkgver=.*$", f"_pkgver={version}", text, flags=re.M)
text = re.sub(r"^pkgver=.*$", f"pkgver={pkgver}", text, flags=re.M)
text = re.sub(r"^sha256sums_x86_64=.*$", f"sha256sums_x86_64=('{x64}')", text, flags=re.M)
text = re.sub(r"^sha256sums_aarch64=.*$", f"sha256sums_aarch64=('{arm64}')", text, flags=re.M)
pkgbuild.write_text(text)

srcinfo = Path(".SRCINFO")
lines = srcinfo.read_text().splitlines()
out = []
for line in lines:
    key = line.strip().split(" = ")[0]
    if key == "pkgver":
        out.append(f"\tpkgver = {pkgver}")
    elif key == "source_x86_64":
        out.append(f"\tsource_x86_64 = https://github.com/ZenKid-d/ocx/releases/download/v{version}/ocx-linux-x64.tar.gz")
    elif key == "source_aarch64":
        out.append(f"\tsource_aarch64 = https://github.com/ZenKid-d/ocx/releases/download/v{version}/ocx-linux-arm64.tar.gz")
    elif key == "sha256sums_x86_64":
        out.append(f"\tsha256sums_x86_64 = {x64}")
    elif key == "sha256sums_aarch64":
        out.append(f"\tsha256sums_aarch64 = {arm64}")
    else:
        out.append(line)
srcinfo.write_text("\n".join(out) + "\n")
print(f"updated packaging/aur to {pkgver}")
PY
