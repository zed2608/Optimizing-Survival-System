# Week 3 system and programming — technical checking handoff

Date: 10 December 2026. Base: integrated `deploy-sandbox`, commit `5a165a3`. Review branch: `week3-consultation-revisions`. This is a technical progress record, not an approved or signed consultation form.

## Changes prepared for review

- Planting-window labels now distinguish the start and end of the planned planting activity. Both compact and large month indicators show Jan–Dec abbreviations, retain visual season/window markers, and provide accessible wording. Guide/tour wording is aligned.
- Map-view control displays the active Simple or Detailed mode; the existing basemap, optional layers, and legend controls are retained.
- An Ask button opens a planting-assistant prototype within Help. It looks up current API species records, planting months, current-window season status, recorded elevation/slope ranges, and the loaded plan's planned counts. It provides the source basis and handles unavailable records, ambiguous names and unsupported questions. It does not invoke an LLM, predict survival, infer a site recommendation, or create/modify a plan.
- Regression test now covers the existing fifth benchmark method (spatial pass) in every purpose/layout combination, including hard-constraint violations and non-increasing same-species cluster counts. No matching, RF, suitability, or survival algorithms were altered.

## Verification

- Production frontend build: passed (Vite chunk-size warning remains).
- New assistant tests: 7 passed.
- All frontend tests: 128 passed, 1 existing theme-lint failure (fixed dark map-loading colors in the base branch). A forced test-run exit was used because an existing test process did not finish naturally.
- Targeted ESLint on updated/new standalone UI and assistant files: passed.
- Selected backend suites (API season, matching, survival, RF source, score sites): 101 passed, 21 skipped; warnings remain. The original stale benchmark expectation was 24 rows although the existing implementation generates 30; test corrected and strengthened.
- Live local API smoke check: /health returned HTTP 200; /species returned 45 records and Narra's stored months 5;6;7.
- Browser end-to-end check: not completed; the local Chromium wrapper had no browser binary. Verify visual layout, mobile, assistant interaction, map switching and compact month labels on a working browser before approval.

## Existing spatial benchmark (rules-source regression, 300 requested trees per scenario)

| Purpose | Point layout same-species neighbour counts, before → after |
| --- | ---: |
| Urban | 27 → 14 |
| Planting | 22 → 6 |
| Watershed | 40 → 10 |

Block scenarios had 0 → 0 recorded cluster counts; all six spatial scenarios had zero recorded hard-constraint violations. These are algorithmic benchmark results on the packaged dataset, not field-survival measurements; the test configuration uses rules-source suitability rather than RF. Do not present these as empirical survival improvements.

## Demo / checking sequence

1. Open the integrated prototype from this review branch; choose planned planting dates and inspect the Jan–Dec strip.
2. Switch Simple / Detailed map modes and inspect the layer options.
3. Open Ask and try “When can I plant Narra?”, “How many species are in the dataset?”, and “Summarize my planting plan.” Create/load a plan first for the last question.
4. Demonstrate an existing report export and survival monitoring where those are available. Identify planned trees versus actual dated field observations.
5. Request adviser approval for the assistant's limited scope, RF-vs-rules reporting, any further interface work, and field-validation plan.

## Remaining

- Browser verification and group review before merging or deploying.
- Confirm whether the adviser expects generative AI/NLP beyond this bounded lookup, and whether to support Filipino queries or selected-location retrieval.
- Confirm satellite credentials/data availability, export/report requirements, and survival field data. Do not imply deployment or completed field validation.
- Align manuscript Chapter 4 with actual code: RF agreement with expert-rule targets is not validation of real-world survival; describe spatial penalty, hard constraints, planting layouts, testing setup and limitations accurately.
- Obtain the required adviser/instructor signatures on the actual submission documents. No signature or percentage is asserted by this note.

## Follow-up verification and reporting — 10 December 2026

- Added a **Report** section to a saved plan. It displays requested trees, assigned trees, confirmed planted trees, latest recorded observations, threshold coverage, and long-term monitoring limitations. The CSV export preserves missing values as "Not recorded" and protects spreadsheet cells from formula injection.
- Corrected the existing report endpoint's requested-tree count: previously it represented the assigned count, which could understate an unmet request. Points-mode plans explicitly report confirmed-planted counts as unavailable, not zero.
- Corrected the map-loading theme colors to follow the active theme; the two older Node test wrappers now request TAP output explicitly for compatibility with current Node.
- Updated the guided tour and manual for the new plan report section.
- Final selected Python regression suite: **249 passed, 22 skipped, 0 failed** (86 warnings, including existing dependency and NaN warnings). This is a selected suite, not the entire repository.
- Final frontend suite: **132 passed, 0 failed**; production build and targeted lint passed.
- Browser smoke tests using a local Chromium executable and the packaged default RF score source: desktop and mobile assistant, live 45-species query, Narra planting months, Simple/Detailed map switches, Jan–Dec planting-window labels, saved plan opening, Report tab, downloadable CSV, and Survival tab all passed. The test plan contained 60 requested trees and 60 assigned trees across 7 blocks. The default /health source was RF (no fallback).
- Separate browser and API tests used a clearly named synthetic campaign with a confirmed-planted block and a synthetic survival observation. Reported counts and the threshold evaluation matched the test inputs. **These are test records, not actual survival findings.** No changes were made to live deployment or real field records.
- Imagery tiles from external providers were not comprehensively validated; mobile assistant layout was checked, not every screen. Group review, approved field data, satellite credentials and the adviser/instructor signatures remain pending.

### Reproduction before checking

Open a saved campaign under Campaign Logs → open its plan → Report, then Download report (CSV). For a campaign with no confirmed planting, the report must show zero confirmed trees in blocks mode and unavailable survival observations. For points mode, confirmed-planted counts are unavailable. Do not enter demo observations into the live system.

### Additional report accuracy fix — 10 December 2026

- A campaign with zero checked blocks now explicitly reports **No field observations recorded for confirmed blocks**, rather than suggesting field observations exist because an empty monitoring summary object was returned.
- Alive/dead counts remain **Not recorded** until there is at least one checked block. The report also shows **Not recorded** for a missing plan ID.
- Three focused automated regression cases were added covering zero checked blocks, actual observed counts, and absent plan identifiers. These additions require a fresh CI/local test run before being claimed as passed.
- All changes remain on the review branch; integrated `deploy-sandbox` and manuscript are unchanged.

### Focused regression execution — 10 December 2026

- Reproduced the current `planReport.js` module and its six `planReport.test.mjs` scenarios in an isolated Node.js 22 environment (the local test copy uses the `.mjs` extension for module loading). All **6 passed, 0 failed**.
- Scope is limited to report formatting, monitoring status, null handling, and CSV serialization. It does **not** revalidate the complete 132-test frontend suite, Python backend suites, production build, or live browser UI after the final three commits.
- Review branch is still isolated from `deploy-sandbox`; no merge or deployment was performed.

### Additional report hardening — 10 December 2026

- Report formatting now tolerates an incomplete campaign-report payload by displaying unavailable fields as **Not recorded** instead of crashing.
- A threshold rate or pass/fail result is **not presented as evaluated** unless at least one confirmed block has recorded field observations. The provisional policy threshold itself remains visible, without being misrepresented as an achieved survival result.
- Unparseable checked-block counts cannot incorrectly signal completed monitoring.
- Added three focused regression tests (nine report scenarios in total). These latest three cases have **not yet been executed against the complete GitHub checkout**; no workflow runs or commit status checks are presently recorded for the review branch's recent tip. Full end-to-end verification remains outstanding.
- No field data, RF model, allocation algorithm, integrated branch, or deployment was changed.

### Focused nine-test verification — 10 December 2026

- Reproduced the review-branch `planReport.js` logic and all nine `planReport.test.mjs` test scenarios in an isolated local Node environment. Result: **9 passed, 0 failed**.
- This focused check is not a full repository checkout, CI pipeline, frontend production build, API integration test, or live browser verification; these remain pending for the latest branch tip.

### CI verification and reproducibility findings — 10 December 2026

- Added GitHub Actions workflow `.github/workflows/week3-review.yml` and corrected five React Fast Refresh lint errors by isolating survival labels in `frontend/src/new/survivalLabels.js` (used by `SurvivalPanel.jsx` and `PlantingHistoryCard.jsx`). Follow-up frontend CI passed **nine focused report tests**, **production build**, and **ESLint on src/new**.
- Expanded CI to run all `frontend/src/new/*.test.mjs` files. Latest frontend run passed **112 Node tests (0 failed)**, as well as nine focused tests, production build and lint. The two Node runs overlap; do not add their counts together.
- First full backend CI run: **428 passed, 16 failed, 49 errors, 543 skipped**. The major reproducibility blocker is missing ignored/generated `data/processed/scores/site_scores.csv` and related database/model/pair artifacts in fresh CI checkout. Additional failures include out-of-date `docs/USER_GUIDE.md` and a mismatch between expected release hash and a freshly reconstructed one. Investigate provenance, not blanket-skip failures or alter expectations to make CI green.
- Backend remains **not green**. Previous selected 249 backend passes do not establish full regression. Browser/mobile E2E, external imagery, real field validation, adviser/instructor acceptance, and integration/deployment remain pending. `deploy-sandbox` is unchanged.

### Backend source-integrity and CI environment improvements — 10 December 2026

- Regenerated `docs/USER_GUIDE.md` directly from the tour/FAQ generator and enforced parity in CI.
- Confirmed the frozen species and source CSV SHA-256 values are reproduced **exactly** when only Git-normalized LF record separators are reconstructed as original CRLF (45 and 46 record separators respectively). This establishes that `51d87d5d7c67` from a fresh checkout was a line-ending artifact, not evidence of changed species content.
- Added a hash-gated restoration confined to temporary GitHub Actions runner copies; verified `34964a09fe44` after restoration. Committed raw CSV files and dataset release remain unchanged.
- Following that correction and the documentation/runtime improvements, complete backend CI reached **434 passed, 10 failed, 49 errors, 543 skipped** on an earlier run. The missing ignored score files remain the dominant blocker.
- Replaced the deployment import-scan regex with Python AST import detection, and declared Starlette (directly imported by API) in deployment dependencies. Next backend CI reported **435 passed, 9 failed, 49 errors, 543 skipped**, showing the dependency check was resolved.
- Added frontend package installation to backend CI for Python-invoked Node regression tests; verification of this newest change must be read from its own GitHub Actions run. Do not claim complete backend pass.

### Additional development pass — Week 3, 10 December 2026

- **Generated Filipino field-pack review synchronized.** Rebuilt `docs/FIELD_PACK_FILIPINO_REVIEW.md` exactly from `fieldpack/strings.js` and made the GitHub Actions backend job check it with `python scripts/export_field_pack_strings.py --check`. No application translations were rewritten.
- **CI verification:** GitHub Actions run `48468998352` confirmed the generated-review check passes; full frontend Node tests, production build, and dashboard lint pass. The whole-backend suite now reports **438 passed, 6 failed, 49 errors, 543 skipped**, versus the earlier **437 passed, 7 failed, 49 errors, 543 skipped**. The resolved failure was documentation drift, not scientific validation.
- **Remaining blockers:** six backend failures and 49 errors, principally caused by missing git-ignored generated `data/processed/scores/` artifacts, associated soil/pH integration prerequisites, and hard-slope pair tables. The correct source/rebuild path and version provenance must be established before rerunning as an acceptance test.
- Do not claim a full-backend pass, real field validation, new tree-survival outcomes, or approved integration. This branch is for review only.
