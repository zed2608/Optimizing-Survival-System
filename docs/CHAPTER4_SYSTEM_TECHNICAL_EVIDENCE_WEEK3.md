# Chapter 4 technical evidence — working draft for documentation team
**Status:** Draft for internal thesis checking, 10 December 2026. **Do not treat this as adviser-approved text or measured field-survival evidence.** Sources: repository README, `docs/RF_SOURCE.md`, `docs/PLANTING_BLOCKS.md`, `docs/SLOPE_RULE.md`, `docs/WEEK3_SYSTEM_UPDATE.md`. All results are as documented by the project; new full-suite verification remains pending.

## Project Description
Optimizing Survival is a spatial decision-support prototype for community-led urban greening in San Mateo, Rizal. It combines species-site scoring, planting-purpose weights, constrained matching of species/planting blocks to map cells, campaign planning, field kits, planting progress, and monitoring reports. The intended users include MENRO and community planting teams. It is a **planning and monitoring support tool**, not a validated prediction of actual tree survival.

## Development Discussion
The project represents the municipality in approximately 100 m grid cells and compares eligible sites with 45 species. Its dataset release is labeled `v1.0-review` and is not independently signed off. Expert-derived ecological rules calculate `s_rule` on a 0–1 scale; an out-of-fold Random Forest **regressor** learns those rule scores and produces `s_prob`, which is the normal source of suitability `S`. The system falls back to rules when RF scores are unavailable and provides a warning on `/health`. Hard restrictions still apply. Species-purpose score `P` combines with suitability as `W = S × P`, with ineligible pairs excluded when `S < 0.50`. Matching assigns suitable species/blocks to sites using the Hungarian algorithm; the implementation also provides comparison methods.

**Research interpretation:** the RF is trained using rule-produced targets, *not independently labeled tree-survival observations*. Excellent agreement with those targets is evidence of rule approximation, **not observed survival predictive validity**. The manuscript should not report the rule-proxy performance as empirical survival accuracy.

## Project Structure
- `api_v2.py`: FastAPI endpoints for current prototype.
- `pipeline/`: species and spatial data processing, expert-rule scoring, RF training, purpose scores, matching, planting plan generation, land-cover/soil processing.
- `frontend/src/new/`: React + Leaflet user interface, map layers, planning, assistant, campaign report, monitoring.
- `data/raw/`: cited species/source inputs. `data/processed/`: generated datasets (some ignored by Git), benchmark outputs, model scores.
- `data/field/`: local field-check records; database must be backed up separately.
- `tests/`: backend and regression suites. `frontend/src/new/*.test.mjs`: selected UI/logic tests.
- `docs/`: research assumptions, source documentation, methods, guides and technical handoff.

## Project Capabilities and Limitations
**Capabilities:** compare species by location and purpose; generate plans in points or planting blocks; provide field kit files; record verification/planting events; show progress, top-up and monitoring; export a campaign report as CSV. The bounded Ask assistant retrieves supported species, planting-month, and current plan information; it is **not a generative AI system**.

**Limitations:** coarsely located 100 m grid cells, provisional ecological weights, uncertain/scanned soil layer, incomplete zoning and soil data, offline tile/forecast availability, unvalidated planting-month windows, partially provisional source citations, signed-off field validation outstanding, and no independent multi-season survival dataset. User-entered field-check attribution is typed name only (no account authentication). The field observations demonstrated in tests are synthetic and must be labeled accordingly. Planting-block spacing and usable share need professional confirmation.

## Project Evaluation — Summary of Results
Source-reported (not re-executed in this document):
- Rules-versus-RF, five spatial folds: MAE approximately **0.0006**, R² approximately **0.9998**, measuring prediction of **rule-derived suitability targets**.
- RF and rule plans differ on some chosen squares; RF plans showed less than 0.05% loss of total rule-weighted score `W` in the documented whole-municipality benchmark, not a field-outcome comparison.
- Prior selected backend verification: **249 passed, 22 skipped**; prior frontend verification: **132 passed**; prior browser smoke tests covered selected desktop/mobile flows. These were completed before the latest report fixes.
- Reporting edge cases: **nine** focused scenarios were reported passing in an isolated Node execution. Full suite, production build and current browser checks are **not yet independently re-executed** after the latest changes.
- A review-branch workflow `.github/workflows/week3-review.yml` is configured to attempt frontend tests/build/lint and backend tests. GitHub status must be checked before stating it passed.

**Missing evaluation:** local field-based survival observations, outcome-ground-truth validation, representative user study/acceptance, current CI, final cross-device tests, and agriculturist confirmation.

## Computing Standards
For thesis discussion, distinguish **implemented controls** from **standards compliance claims**. The repository documents deterministic dataset hashing, coordinates in UTM Zone 51N / EPSG:32651, reproducible test scenarios, safe CSV output, data-availability labels, and input-handling practices. Do not claim conformance to ISO, IEEE, WCAG or data-protection certification without a documented audit.

## Modern Tools / Technique Applied / Development Tools
- Techniques: spatial grid preprocessing, expert-rule suitability, RF regression with grouped spatial out-of-fold evaluation, weighted bipartite/Hungarian assignment, optional spatial clustering tie-break, constrained planting-block layout, tracked field events.
- Tools: Python pipeline, FastAPI API, React/Vite, JavaScript, Leaflet mapping, Node test runner, pytest, GitHub version control. External tile and forecast providers require internet access.
- Research methods: compare RF against expert rules and other models only on their actually evaluated target; report planning/matching benchmarks separately from real-world survival.

## Tradeoffs
- RF closely copies expert-rule labels but does **not** inject new survival knowledge; consider interpretability of the rules against the limited gain from the RF regressor.
- 100 m cells make a municipality-scale assessment feasible but cannot replace onsite planting-location checks.
- Hungarian assignment seeks strong total `W`, while field feasibility, regional constraints, and compactness remain important.
- Block planning approximates realistic tree quantities but assumes provisional spacing and 60% usable area.
- Satellite/forecast layers enrich planning but may be missing without internet or valid coverage.

## Multiple Constraints
Hard: allowed/flagged zones, elevation/slope hard stops, `S >= 0.50` eligibility, site usability/recorded field exclusions, one assignment per cell, species/purpose caps where applicable. Soft/graded: slope tolerance margin, wetness/soil/elevation scoring, purpose scoring, seasonal/rainfall warnings, and tiny spatial tie-break. For user-specified species counts, the regular diversity caps are warned about rather than enforced. Clearly distinguish *restrictions enforced by code* from *human approvals still required*, especially forest-reserve permissions.

## System evidence to attach before submission
1. Versioned screenshot of map overview, Simple/Detailed toggle, planting window and species card.
2. RF/rules source `/health` response (with dataset version and fallback status), withholding credentials.
3. One non-sensitive example plan showing requested/assigned/confirmed numbers.
4. Report tab and CSV sample with missing field observations clearly labeled.
5. Current CI job logs (or the explicit “not yet run” status), and local command outputs for backend, frontend, build and lint.
6. Record of any field validation, with explicit consent/data provenance; do not substitute synthetic records.
7. Adviser and instructor review notes/signatures on the **official forms only**, not fabricated in this draft.

## Outstanding confirmation
- Confirm report presentation, whether users expect a generative/NLP assistant, Filipino support, satellite credentials, and acceptable user-access controls.
- Have licensed expert/adviser confirm slope/spacing/weight choices and data restrictions.
- Run full regression and UI checks after the new commits; integrate only with group approval.
