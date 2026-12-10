#!/usr/bin/env python3
"""Restore exact frozen raw CSV bytes in an *ephemeral* GitHub Actions checkout.

Git normalizes CRLF record boundaries in the tracked CSVs. This script only
restores the byte representation proven by SHA-256 to equal the frozen dataset
release. It does not change CSV field values, the release manifest, any score,
or any committed file; it refuses to run outside GitHub Actions.
"""
import hashlib
import os
from pathlib import Path
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from ci_data_preflight import with_windows_record_endings  # noqa: E402


def main():
    if os.getenv("GITHUB_ACTIONS") != "true" or not os.getenv("RUNNER_TEMP"):
        raise SystemExit("Refusing to modify raw files outside an ephemeral GitHub Actions runner.")
    raw = ROOT / "data" / "raw"
    release = ROOT / "data" / "processed" / "dataset_release.txt"
    frozen = re.findall(r"sha256: ([0-9a-f]{64})", release.read_text(encoding="utf-8"))
    if len(frozen) < 2:
        raise SystemExit("Frozen release lacks the two expected SHA-256 hashes.")
    sources = (raw / "species_directsource.csv", raw / "sources_list.csv")
    repairs = []
    for path, expected in zip(sources, frozen):
        original = path.read_bytes()
        actual = hashlib.sha256(original).hexdigest()
        if actual == expected:
            print(f"UNCHANGED {path.name}: already matches frozen release")
            continue
        restored, record_count = with_windows_record_endings(original)
        candidate = hashlib.sha256(restored).hexdigest()
        if candidate != expected:
            raise SystemExit(f"REFUSED {path.name}: line-ending-only candidate does not match frozen release hash")
        repairs.append((path, original, restored, record_count))
    # Prepare *all* replacements before writing any of them.
    backup_dir = Path(os.environ["RUNNER_TEMP"]) / "original_git_normalized_raw"
    backup_dir.mkdir(parents=True, exist_ok=True)
    for path, original, restored, count in repairs:
        (backup_dir / path.name).write_bytes(original)
        path.write_bytes(restored)
        print(f"CI-ONLY FROZEN-BYTE RESTORATION {path.name}: {count} record boundaries, verified SHA-256")
    print(f"Original checkout bytes backed up outside repository at {backup_dir}")
    print("This step never commits, pushes, or updates the frozen data release or generated scores.")


if __name__ == "__main__":
    main()
