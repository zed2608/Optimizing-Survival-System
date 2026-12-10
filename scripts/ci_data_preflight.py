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
    else:
        print("WARNING: raw species input files are missing.")
    if missing:
        print("DATA PREREQUISITES INCOMPLETE — dataset-dependent backend tests are not reproducible in this checkout.")
        print("Do not infer that missing files are code defects or that skipped tests passed.")
    print("=== End preflight ===")

if __name__ == "__main__":
    main()
