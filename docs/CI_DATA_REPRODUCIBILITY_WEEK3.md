# Week 3 — CI Data and Backend Reproducibility Review

**Date:** 10 December 2026  
**Branch:** `week3-consultation-revisions`  
**Status:** Investigation required; do not claim all-backend pass.

## Observed GitHub Actions evidence

The first whole-backend GitHub Actions test run (job from workflow run `48464565233`) finished with **428 passed, 16 failed, 49 errors, 543 skipped**. The checkout did not contain all derived data that the local prototype normally uses. Numerous errors reported `FileNotFoundError` on `data/processed/scores/site_scores.csv` (an ignored generated artifact). Other failures included missing SQLite database files, missing `data/processed/scores/pair_table_hard.csv.gz`, generated manual mismatch, and an expected species dataset release hash (`34964a09fe44`) differing from a computed hash (`51d87d5d7c67`). There were also Node-wrapper test failures requiring inspection.

These are **observations of the GitHub runner environment**. They do not demonstrate that all 16 failures are caused by the same missing artifact, nor that the live integrated prototype is defective. Do not attribute the failures to algorithmic errors without a reproduction using the required data.

## Safe next steps for the system team

1. **Record the exact source dataset release.** Compare raw species file/source list SHA-256 with the frozen documented release. Do not overwrite raw files or revise the expected hash merely to get a passing test.
2. **Provide the required derived data to the verification environment.** Rebuild with the documented pipeline (`python scripts/rebuild_scores.py`) only when required raw and spatial input files are present; the pipeline may require other untracked or locally supplied artifacts. Preserve version and provenance and use temporary paths/test copies.
3. **Inspect `data/processed/` requirements.** Make an explicit manifest of ignored score tables, pair tables, model files, spatial rasters and SQLite databases used by tests. Large files and sensitive field records must **not** be committed to Git just to make CI pass.
4. **Regenerate and compare the user guide.** Run `node scripts/build_user_guide.mjs --check` against the repository. If stale, regenerate in a separate review commit, inspect wording differences and approve before committing.
5. **Run baseline checks by classification:** frontend Node tests, build/lint; backend tests that use synthetic/temp fixtures; then backend integration tests against an independently prepared versioned dataset. Report skipped/deselected counts explicitly.
6. **Check platform differences** between Ubuntu CI and the historically documented Python/Node Windows development environment. Avoid silently mutating test assertions to fit a new platform.
7. **Confirm real field-data privacy and backup** before involving any monitoring database in CI. No real observations should be uploaded to public GitHub Actions artifacts.
8. **Re-run full checks only after inputs are verified.** Archive reproducible commands, environment versions and complete status in the Week 3 consultation evidence.

## Frontend evidence

At the review-branch GitHub Actions run `48464789540`, the all-module frontend Node run reported **112 passed, 0 failed** (as distinct from the nine focused report tests), and production build and lint passed. The nine focused tests are included among the all-module suite and must not be double-counted.

## Methodological note for Chapter 4

The Random Forest is trained to reproduce **expert-rule suitability scores**, not survival outcomes. High agreement with the rule labels and passing software tests do not validate tree survival. Field-survival data and approved expert ground truth remain outstanding. Accordingly, describe backend CI, experimental model evaluation, and field outcomes as three separate evidence streams.

## Integration gate

Do **not** merge into `deploy-sandbox` or deploy on CI-only evidence. Require passing relevant tests with controlled inputs, desktop/mobile visual checks, permissions review, and group/adviser signoff first.

## Read-only automated preflight (added in the review branch)

`python scripts/ci_data_preflight.py` now checks existence of the critical generated score table, hard-mode pair table, local SQLite database and dataset release manifest, then recomputes the combined SHA-12 from the two raw species CSV inputs. It **does not** write files, resolve any discrepancy automatically, manufacture missing observations, or convert absent data to passed tests. It runs before the backend suite in the GitHub workflow; a diagnostic preflight succeeding does not mean backend tests succeed.

In the frozen `v1.0-review` release, the recorded combined hash is `34964a09fe44`. Earlier full CI identified a computed `51d87d5d7c67`; investigate the raw input provenance and differences rather than updating the recorded release to match without validation. Full CI must remain marked failing until required inputs and substantive failures are resolved.

## Additional investigation — 10 December 2026

- **Generated guide drift fixed in the review branch.** Regenerated `docs/USER_GUIDE.md` using the repository's actual `node scripts/build_user_guide.mjs` source. The output contains 104 tour steps and 56 FAQ answers. Replaced the temporary CI diff diagnostic with `node scripts/build_user_guide.mjs --check` so future drift is detected without changing the checkout.
- **Backend Node runtime pinned.** Some Python tests execute the Node runner as a subprocess. The backend CI job now uses `actions/setup-node@v4` and Node.js 22 to match the successfully verified frontend job; these subprocess tests still need a fresh result before counting as passed.
- **Provenance discrepancy persists.** Read-only preflight on the completed CI runner found `scores/site_scores.csv` and `scores/pair_table_hard.csv.gz` missing, and the combined current raw hash `51d87d5d7c67` versus the recorded frozen `34964a09fe44`. The raw file content and historical release must be reconciled with verifiable evidence before rebuilding scores. No source file or hash expectation was changed.

## Frozen release hash mismatch resolved as CSV record line endings (verified in CI)

The read-only reconstruction check **matched both frozen raw-file SHA-256 hashes exactly** without modifying a single field or quoted multiline value:

| File | Git-normalized raw SHA-256 | Reconstructed frozen SHA-256 | LF record boundaries changed |
| --- | --- | --- | ---: |
| `species_directsource.csv` | `a900e42f58d4c9c33be16d879dbc5cdf106cf4e9e5fd0e105808b00b759f5851` | `13787b81cf3de9503a51defd5d977c7ce683686d41aaeaabe1f0889b86f9d8ec` | 45 |
| `sources_list.csv` | `0235a2c02acc1ac62c75e683ebc3cd27915b329d2aa0e0dd06eceef5fa716de1` | `88edfb30b9dc92c6020d4991636ce608a252f18f01d7edeb6c59e9dd06210e23` | 46 |

Thus the different `51d87d5d7c67` composite SHA from clean Git checkouts is explained by automatic LF normalization, **not a demonstrated content change**. The original release's combined hash `34964a09fe44` remains the frozen reference.

`scripts/restore_frozen_csv_ci.py` now offers an **ephemeral CI-only**, SHA-verified restoration of original CRLF record boundaries on the runner's working copies. The script refuses to run outside GitHub Actions, aborts without writing if either reconstructed file fails the exact frozen hash, and backs up the normalized originals outside the checkout. No commit contains replacement raw files, and the frozen dataset/research scores are not edited. The CI job verifies the hashes again after restoration. **Passing source-hash checks does not imply that the ignored score database or model artifacts are present, nor that the full backend suite passed.**

## Latest verified whole-backend CI snapshot — 10 December 2026

GitHub Actions run `48467925299`, after installing the frontend packages in the separate backend runner, returned **437 passed, 7 failed, 49 errors, 543 skipped**. This is an improvement from 435/9/49/543; both previously failing Python-launched Node test wrappers now pass. Full frontend regression, production build and lint also passed in that run.

The seven remaining failures are concentrated in generated score/soil/pH integration artifacts, hard-mode pair table, and a stale generated `docs/FIELD_PACK_FILIPINO_REVIEW.md`. The 49 errors overwhelmingly report missing `data/processed/scores/site_scores.csv` from the clean GitHub checkout. This is still a **failed whole-backend suite**; do not treat the number of passing tests as overall system completion.

Next safe tasks: regenerate the Filipino review document from `fieldpack/strings.js` and inspect the diff; then prepare a versioned, reproducible derived-data build or authorized test fixture strategy for the ignored score artifacts. Do not commit private field records, change frozen research values, or blanket-skip failures.

## Filipino field-pack review re-synchronization — 10 December 2026

- Regenerated `docs/FIELD_PACK_FILIPINO_REVIEW.md` from the authoritative bilingual `fieldpack/strings.js` using `python scripts/export_field_pack_strings.py`. The generated document replaces a stale/encoding-drifted copy; the underlying translations and research data were not changed.
- Replaced the one-off CI capture step with `python scripts/export_field_pack_strings.py --check` to reject future drift.
- In CI run `48468748034`, running the generator before the test temporarily resolved the review-file mismatch, leaving **438 passed, 6 failed, 49 errors, 543 skipped**. A fresh run without generation is required to confirm the committed document matches the source.
- No synthesized score tables have been created. The 49 errors still require reproducible provision of ignored score artifacts; other remaining failures must be evaluated individually.
