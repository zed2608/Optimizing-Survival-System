#!/usr/bin/env python3
"""Read-only preflight for reproducible CI datasets and generated artifacts.

Does not generate, mutate, or approve research data. Prints missing inputs and
the current raw-file combined SHA without changing frozen release expectations.
"""
from pathlib import Path
import hashlib
import os
import re

ROOT = Path(__file__).resolve().parents[1]
PROCESSED = Path(os.environ.get("OS_DATA_DIR") or ROOT / "data" / "processed")
RAW = ROOT / "data" / "raw"
REQUIRED = (
    "scores/site_scores.csv",
    "scores/pair_table_hard.csv.gz",
    "optimizing_survival.db",
    "dataset_release.txt",
)
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def with_windows_record_endings(raw):
    """Reconstruct only CSV record boundaries as CRLF; preserve quoted multiline text.

    This is a forensic hash comparison, not a data migration or an input to scoring.
    """
    result = bytearray()
    quoted = False
    changes = 0
    i = 0
    while i < len(raw):
        b = raw[i]
        if b == 34:
            if quoted and i + 1 < len(raw) and raw[i + 1] == 34:
                result.extend(b'""')
                i += 2
                continue
            quoted = not quoted
        if b == 10 and not quoted and (i == 0 or raw[i - 1] != 13):
            result.extend(b"\\r\\n")
            changes += 1
        else:
            result.append(b)
        i += 1
    return bytes(result), changes


def check_release_line_endings(first, second, release):
    """Compare original and lossless record-ending reconstructions with frozen hashes."""
    from re import search
    text = release.read_text(encoding="utf-8")
    recorded = re.findall(r"sha256: ([0-9a-f]{64})", text)
    if len(recorded) < 2:
        print("Cannot extract the two frozen raw SHA-256 values; provenance remains unresolved.")
        return
    for path, expected in zip((first, second), recorded):
        original = path.read_bytes()
        candidate, boundaries = with_windows_record_endings(original)
        actual = hashlib.sha256(original).hexdigest()
        candidate_sha = hashlib.sha256(candidate).hexdigest()
        print(f"{path.name}: actual SHA-256 {actual}; expected {expected}; record boundaries normalized {boundaries}")
        print(f"  CRLF-record-only reconstruction SHA-256: {candidate_sha}")
        print(f"  LINE_ENDING_ONLY_MATCH: {candidate_sha == expected}")
    print("This comparison never writes or replaces any research data.")

def main():
    print("=== Backend reproducibility preflight (read-only) ===")
    print(f"processed directory: {PROCESSED}")
    missing = []
    for item in REQUIRED:
        path = PROCESSED / item
        present = path.is_file()
        print(f"{'PRESENT' if present else 'MISSING'} {item}")
        if not present:
            missing.append(item)
    sp, sources = RAW / "species_directsource.csv", RAW / "sources_list.csv"
    if sp.is_file() and sources.is_file():
        first, second = digest(sp), digest(sources)
        combined = hashlib.sha256((first + "\n" + second).encode("ascii")).hexdigest()[:12]
        print(f"current raw combined SHA-12: {combined}")
        release = PROCESSED / "dataset_release.txt"
        if release.is_file():
            text = release.read_text(encoding="utf-8")
            release_match = re.search(r"combined[^\n]*?(?:[a-f0-9]{12})", text, flags=re.I)
            print("raw hashes match release record:", str(first in text and second in text))
            if release_match:
                print("release hash line:", release_match.group(0))
            if first not in text or second not in text:
                print("WARNING: source/release hash mismatch. Investigate provenance; do not silently rewrite.")
                check_release_line_endings(sp, sources, release)
    else:
        print("WARNING: raw species input files are missing.")
    if missing:
        print("DATA PREREQUISITES INCOMPLETE — dataset-dependent backend tests are not reproducible in this checkout.")
        print("Do not infer that missing files are code defects or that skipped tests passed.")
    print("=== End preflight ===")

if __name__ == "__main__":
    main()
